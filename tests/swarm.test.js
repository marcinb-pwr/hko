'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {load}=require('../hko');
const {sync,roles,skills}=require('../scripts/agents');
const {brief,gaps,run}=require('../scripts/swarm');
const {check,blind}=require('../scripts/proposal');
const speed=require('../examples/average-speed.json');
const charts=require('../examples/charts.json');
const db=load(), {concepts,graph,teaching}=db.reference;

test('host profiles and portable skills stay in sync',()=>{
  const result=sync();
  assert.equal(result.adapters,roles.length*3+skills.length);
  assert.deepEqual(result.updated,[]);
});

test('routing preserves goal scope, ambiguity, literal IDs and open questions',()=>{
  for(const g of db.goals.values()) {
    const b=brief(db,g.question);
    assert.equal(b.status,'goal');
    assert.equal(b.goal.id,g.id);
    assert.equal(b.choice.id,g.method);
    assert.ok(b.skills.length && b.sources.every(s=>s.citation));
  }
  assert.ok(brief(db,'photosynthesis').otherMeanings.length>1);
  assert.equal(brief(db,'cube','evaluate').status,'open');
  const meanings=brief(db,'average speed');
  assert.equal(meanings.status,'choose');
  assert.equal(meanings.meanings.length,2);
  assert.ok(meanings.meanings.some(r=>r.id===speed.target));
  assert.equal(brief(db,'power').status,'choose');
  const open=brief(db,'How do I build a rain garden for a school?');
  assert.equal(open.status,'open');
  assert.equal(open.choice.id,'perform');
  assert.equal(open.outline.length,5);
  assert.equal(open.source,undefined);
  assert.throws(()=>brief(db,'how to steal'),/educational scope/);
  assert.throws(()=>brief(db,'tides','fake'),/Unknown teaching method/);
  assert.throws(()=>run(['gaps','--profile','private.json']),/Unknown option/);
});

test('concept briefs separate method coverage, mapped parents and optional preparation',()=>{
  const b=brief(db,speed.target,'calculate');
  assert.equal(b.status,'concept');
  assert.equal(b.choice.basis,'selected');
  assert.equal(b.worked,false);
  assert.equal(b.source.id,speed.target);
  assert.ok(b.source.credit && b.source.url && b.source.license);
  assert.deepEqual(b.graph.requires.map(r=>r.id),graph.nodes.get(speed.target).requires);
  const optional=brief(db,'ocean');
  assert.equal(optional.graph.requires.length,0);
  assert.equal(optional.graph.optional.length,1);
  assert.equal(brief(db,'tides','calculate').worked,true);
  assert.equal(brief(db,'tides','create').worked,false);
});

test('gap ranking counts only direct mapped dependencies, including across fields',()=>{
  const result=gaps(db,{field:'science',limit:4});
  assert.equal(result.missingPractice.length,4);
  let prev=Infinity;
  for(const r of result.missingPractice) {
    const root=concepts.byId.get(r.id).path[0];
    assert.equal(root,db.domains.get('science').label);
    assert.equal(graph.nodes.get(r.id).basis,'mapped');
    assert.equal(teaching.practice.has(r.id),false);
    const users=[...graph.nodes.values()].filter(n=>n.requires.includes(r.id));
    assert.equal(r.dependents,users.length);
    assert.equal(r.crossFamily,users.filter(x=>concepts.byId.get(x.id).path[0]!==root).length);
    assert.ok(r.dependents<=prev);
    prev=r.dependents;
  }
  assert.throws(()=>gaps(db,{limit:0}),/limit/);
  assert.throws(()=>gaps(db,{field:'missing'}),/field ID/);
});

test('a concept draft reaches its new task without modifying the catalog',()=>{
  const before=JSON.stringify(teaching.data), draft=structuredClone(speed);
  const result=check(db,draft);
  assert.deepEqual(draft,speed);
  assert.equal(result.reviewRequired,true);
  assert.equal(result.after.quickCheck,draft.check.id);
  assert.deepEqual(result.after.available,['calculate']);
  const {priorRecall,afterQuiz}=result.scenarios;
  assert.notEqual(result.after.first.id,draft.target);
  assert.equal(priorRecall.first,draft.target);
  assert.ok(priorRecall.skipped>0);
  assert.equal(afterQuiz.stage,3);
  assert.equal(afterQuiz.task,draft.practice.task);
  assert.equal(result.after.order.at(-1).id,draft.target);
  assert.equal(result.after.order.find(s=>s.state==='ready').id,result.after.first.id);
  assert.deepEqual(result.edits.map(e=>e.add.entries),[[draft.target],[draft.target]]);
  assert.equal(JSON.stringify(teaching.data),before);
  assert.equal(concepts.study(draft.target,{},'calculate').tasks[2].worked,false);
  assert.equal(teaching.checks.has(draft.target),false);
  assert.equal(load().reference,db.reference);
});

test('a second method stays attached to its own meaning and rejects collisions',()=>{
  const draft={target:'physics-m54108-63e6ce93e1bc',practice:{
    method:'calculate',task:'Walk 3 m east, then 2 m west. Find the distance.',answer:'3 m + 2 m = 5 m.',
    transfer:{task:'Walk 3 m east and return to the start. Find the distance.',answer:'3 m + 3 m = 6 m.'}
  }};
  const result=check(db,draft);
  assert.equal(result.edits[0].variantOf,draft.target);
  assert.equal(result.edits[0].add.entries,undefined);
  assert.deepEqual(result.after.available,['distinguish','calculate']);
  draft.practice.method='distinguish';
  assert.throws(()=>check(db,draft),/Duplicate method/);
  const group=teaching.data.practice.find(r=>r.entries.length>1);
  assert.throws(()=>check(db,{...draft,target:group.entries[0]}),/shared across meanings/);
});

test('a proposed prerequisite uses the real depth calculation in isolation',()=>{
  const target='biology-2e-m66474-cbf73350941b';
  const dependency={requires:['physics-m54314-4b125ec99a74','chemistry-2e-m68674-0f82aca66af9'],
    why:'Identify consecutive matching points on a wave and measure their separation as a length.'};
  const source=concepts.byId.get(target);
  const proposal={target,dependency};
  const result=check(db,proposal);
  assert.equal(result.before.basis,'unknown');
  assert.equal(result.after.basis,'mapped');
  assert.equal(result.after.depth,1+Math.max(...dependency.requires.map(id=>graph.nodes.get(id).depth)));
  assert.equal(source.depth,null);
  assert.equal(graph.nodes.get(target).basis,'unknown');
  assert.throws(()=>check(db,{target:speed.target,dependency}),/explicit mapping/);
  assert.throws(()=>check(db,{target,dependency:{...dependency,requires:[target]}}),/cycle/);
  assert.throws(()=>check(db,{target,dependency:{...dependency,requires:['unknown-id']}}),/existing source/);
  assert.throws(()=>blind(proposal),/no exercise/);
});

test('a new pack must have one classified goal and five cumulative exits',()=>{
  const result=check(db,charts);
  assert.equal(result.kind,'pack');
  assert.equal(result.levels.length,5);
  for(let i=1;i<5;i++) assert.ok(result.levels[i].skills.length>result.levels[i-1].skills.length);
  assert.throws(()=>check(db,{...charts,status:'reviewed'}));
  const untyped=structuredClone(charts);
  delete untyped.goals[0].method;
  assert.throws(()=>check(db,untyped));
});

test('question packets allow only student-facing prompts and option text',()=>{
  const visible=blind(speed);
  assert.deepEqual(visible,{tasks:[speed.practice.task,speed.practice.transfer.task],
    quiz:{question:speed.check.question,options:speed.check.options.map(o=>o.text)}});
  const pack=blind(charts);
  assert.equal(pack.tasks.length,charts.skills.length);
  for(const [i,t] of pack.tasks.entries()) assert.equal(t.task,charts.skills[i].check);
  for(const d of [visible,pack]) assert.doesNotMatch(JSON.stringify(d),/"(answer|feedback|correct|review|example|passCriterion|target|sources)":/);
});

test('proposals reject unsafe, extraneous and malformed content',()=>{
  for(const edit of [
    d=>{d.target='bad-id';}, d=>{d.profile={};}, d=>{d.practice.entries=['other'];},
    d=>{d.practice.transfer.task=d.practice.task;}, d=>{d.check.options.forEach(o=>o.correct=true);},
    d=>{d.practice.method='invalid';}, d=>{d.practice.task='How to steal';},
    d=>{d.check.options[0].feedback='';}, d=>{d.practice.transfer.note='private';},
    d=>{d.check.options[1].text=d.check.options[0].text;}
  ]) {
    const d=structuredClone(speed);
    edit(d);
    assert.throws(()=>check(db,d));
  }
  assert.throws(()=>check(db,{target:speed.target}),/Empty proposal/);
});
