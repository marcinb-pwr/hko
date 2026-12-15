'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {load,run}=require('../hko');
const core=require('../lib/core');
const learner=require('../lib/profile');
const routes=require('../lib/routes');
const library=require('../lib/library');
const {methods,experiments}=core;
const db=load();
const {teaching,concepts}=db.reference;
const tides=concepts.exact('tides')[0].id;
const plan=(p,method,level=3)=>routes.plan(db,tides,p,{method,level});
const correct=s=>s.quiz.options.flatMap((o,i)=>o.correct?[i]:[]);

test('the method vocabulary is identical in data, authoring, practice and saved profiles',()=>{
  const keys=methods.ids;
  assert.deepEqual(require('../schema/methods.schema.json').required,keys);
  assert.deepEqual(db.schema.$defs.method.enum,keys);
  assert.deepEqual(require('../schema/teaching.schema.json').properties.practice.items.properties.method.enum,keys);
  assert.deepEqual(require('../schema/profile.schema.json').properties.lastPlan.properties.method.enum,keys);
  assert.deepEqual(Object.keys(library.formats),keys);
  const skills=[...db.skills.values()];
  assert.deepEqual(new Set(skills.map(s=>s.method)),new Set(keys));
  assert.equal(new Set(skills.map(s=>s.example.prompt)).size,skills.length);
  for(const s of skills) {
    assert.equal(s.example.steps.length,methods.get(s.method).parts.length);
    assert.notEqual(core.normalize(s.example.prompt),core.normalize(s.check));
    assert.ok(s.sources.length>0);
  }
  for(const g of db.goals.values()) {
    const path=learner.curriculum(db,[{id:g.id,level:5}],learner.empty());
    const set=new Set(path.steps.map(s=>s.skill.method));
    assert.ok(set.size>1 && set.has(g.method));
    assert.equal(path.recommendation.method.id,path.steps[0].skill.method);
    assert.ok(core.markdown(db,path).includes(path.steps[0].skill.example.prompt));
  }
});

test('open questions have editable, inspectable outcomes without credit or invented facts',async()=>{
  for(const [text,method] of [
    ['Classify the sounds in this recording','distinguish'],
    ['Why does a wheel turn?','explain'],
    ['Calculate the average pace','calculate'],
    ['How do I tie my shoelaces?','perform'],
    ['Should I build a greenhouse?','decide'],
    ['Prove the sum is even','prove'],
    ['Evaluate the evidence for the claim','evaluate'],
    ['Design a chair','create'],
    ['How do I diagnose an uneven stitch?','diagnose']
  ]) {
    const o=library.outline(db,text);
    assert.equal(o.type,method,text);
    assert.equal(o.choice.basis,'wording');
    assert.ok(o.choice.cue && o.method.rubric && o.tasks.length===5);
    assert.equal(o.chain.length,0);
    assert.ok(library.worksheet(o).includes(o.method.parts[1].prompt));
  }
  assert.equal(library.selection(db,'a jazz song').basis,'default');
  assert.equal(library.selection(db,'古典诗歌').basis,'default');
  assert.equal(library.selection(db,'fermat').basis,'authored');
  assert.ok(library.selection(db,'Should I design a chair?').alternatives.includes('create'));
  const selected=JSON.parse(await run(['outline','a jazz song','--type','perform','--json']));
  assert.equal(selected.choice.basis,'selected');
  assert.equal(selected.method.id,'perform');
  assert.match(library.brief(db,'a jazz song',[],'','perform'),/Set goal.method to perform/);
  assert.throws(()=>library.outline(db,'idea',null,'constructor'),/Unknown teaching/);
  assert.throws(()=>library.outline(db,'how to commit fraud',null,'decide'),/Outside/);
});

test('drafts cannot substitute a choice quiz for a performance or silently drop a worked case',()=>{
  const draft=()=>structuredClone(require('../examples/charts.json'));
  for(const change of [
    p=>{p.skills[1].quiz.credit='recognition';},
    p=>{delete p.skills[2].example;},
    p=>{p.skills[1].example.prompt=p.skills[1].check;},
    p=>{p.skills[1].example.steps.length=2;},
    p=>{p.skills[1].experiment='loss-limit';},
    p=>{p.goals[0].method='diagnose';},
    p=>{delete p.goals[0].method;}
  ]) {
    const pack=draft();
    change(pack);
    assert.throws(()=>core.preview(db,pack));
  }
  const old=draft();
  for(const s of old.skills) {
    delete s.method;delete s.example;
    if(s.quiz)delete s.quiz.credit;
  }
  delete old.goals[0].method;
  assert.ok(core.preview(db,old).goals.has('charts'));
  assert.ok(!methods.recognizes(old.skills[1]));
  for(const change of [
    p=>{delete p.practice[0].transfer;},
    p=>{p.practice[0].variants[0].method=p.practice[0].method;},
    p=>{p.practice[0].transfer.task=p.practice[0].task;}
  ]){
    const t=structuredClone(teaching.data);
    change(t);
    assert.throws(()=>routes.index(db,t));
  }
});

test('a passed diagnostic and a legacy quiz record leave the independent task open',()=>{
  for(const id of ['cross','riff','real','flt-story']) {
    const p=learner.empty(), s=db.skills.get(id);
    assert.ok(learner.grade(p,s,correct(s)));
    assert.ok(!learner.infer(db,p).direct.has(id));
    assert.equal(p.evidence[id].quizPassed,true);
    p.evidence[id].state='checked';
    assert.ok(!learner.infer(db,p).direct.has(id));
    assert.equal(learner.infer(db,p).via.size,0);
    for(const entry of teaching.data.skills.find(a=>a.skill===id)?.entries || [])
      assert.equal(routes.progress(db,p,entry).done,0);
    learner.record(p,id,'passed');
    assert.ok(learner.infer(db,p).direct.has(id));
  }
  const p=learner.empty(), claim=db.skills.get('flt-state');
  assert.ok(learner.grade(p,claim,correct(claim)));
  assert.ok(learner.infer(db,p).direct.has('flt-state'));
  assert.ok(!learner.infer(db,p).via.has('scope'));
  assert.throws(()=>learner.grade(p,claim,[0,0]));
});

test('the same meaning supports separate applied outcomes and shared preparation',async()=>{
  const p=learner.empty();
  const a=plan(p,'explain'), b=plan(p,'calculate');
  assert.deepEqual(a.steps,b.steps);
  assert.equal(a.depth,b.depth);
  assert.deepEqual(a.availableMethods,['explain','calculate','evaluate','decide']);
  assert.ok(routes.grade(db,p,tides,correct({quiz:teaching.checks.get(tides)})));
  const calc=plan(p,'calculate');
  assert.equal(calc.remaining,1);
  assert.match(calc.recommendation.task,/4.8 m/);
  assert.match(calc.recommendation.transfer.answer,/3.6 m/);
  assert.equal(calc.recommendation.method.id,'calculate');
  assert.equal(plan(p,'prove').worked,false);
  assert.equal(plan(p,'prove').recommendation.transfer,undefined);
  assert.match(routes.markdown(db,calc),/3.6 m/);
  routes.complete(db,p,tides,3,'calculate');
  assert.equal(plan(p,'calculate').remaining,0);
  assert.equal(plan(p,'decide').remaining,1);
  assert.equal(plan(p,'explain',2).remaining,0);
  assert.equal(routes.study(db,p,tides,'calculate').next,null);
  assert.equal(routes.study(db,p,tides,'decide').next.method,'decide');
  assert.match(plan(p,'explain').recommendation.task,/markers/);
  routes.complete(db,p,tides,3,'decide');
  routes.reopen(db,p,tides,'calculate');
  assert.equal(plan(p,'calculate').remaining,1);
  assert.equal(plan(p,'decide').remaining,0);
  assert.deepEqual(p.evidence,{});
  assert.equal(routes.progress(db,p,a.steps[0].id).done,0);
  p.lastPlan={id:tides,method:'calculate',level:3,prepare:false};
  assert.deepEqual(learner.validate(JSON.parse(JSON.stringify(p))),p);
  const legacy={...learner.empty(),study:{[tides]:3}};
  assert.equal(plan(legacy).remaining,0);
  assert.equal(plan(legacy,'evaluate').remaining,1);
  routes.complete(db,legacy,tides,3,'evaluate');
  assert.deepEqual(legacy.applications[tides],['explain','evaluate']);
  assert.throws(()=>plan(p,'invalid'));
  assert.throws(()=>learner.validate({...p,applications:{[tides]:['create','create']}}));
  const result=JSON.parse(await run(['route','tides','--type','decide','--json']));
  assert.equal(result.method,'decide');
  assert.match(result.sessions.flat().at(-1).task,/field class/);
  assert.match(await run(['study','tides','--type','evaluate']),/storm/);
});

test('every worked variation is available from the correct meaning with its own transfer case',()=>{
  const seen=new Set(),profiles=new Set();
  for(const [id,index] of teaching.applications) {
    const p=learner.empty();
    for(const [method,e] of index) {
      seen.add(method);
      const r=routes.plan(db,id,p,{method});
      const t=r.sessions.flat().at(-1);
      assert.equal(t.task,e.task);
      assert.equal(t.check,e.answer);
      assert.deepEqual(t.transfer,e.transfer);
      assert.ok(t.worked);
      assert.equal(t.method.id,method);
      assert.equal(t.id,id);
      for(const a of r.sessions.flat()) routes.complete(db,p,a.id,a.stage,a.method?.id);
    }
    assert.equal(p.applications[id].length,index.size);
    profiles.add(id);
  }
  assert.deepEqual(seen,new Set(methods.ids));
  assert.equal(profiles.size,teaching.practice.size);
  assert.equal(routes.suggestedMethod(db,tides,'Calculate tides'),'calculate');
  assert.equal(routes.suggestedMethod(db,tides,'Create a song about tides'),undefined);
});

test('the two interactive models isolate relative pull and independent budget constraints',()=>{
  for(let n=0;n<=3;n++){
    const results=[3,7,10,12].map(g=>experiments.tide(g,n).map(x=>x.relative));
    for(const row of results) assert.deepEqual(row,[n?-n:0,0,n]);
  }
  assert.throws(()=>experiments.tide(2,3));
  assert.equal(experiments.budget(4000,20).available,5000);
  assert.deepEqual(experiments.budget(4000,20).cases,[
    {amount:2000,loss:400,funded:true,within:true},
    {amount:5000,loss:1000,funded:true,within:false}
  ]);
  assert.equal(experiments.budget(4000,25).cases[0].within,true);
  assert.equal(experiments.budget(4500,5).cases[1].funded,false);
  assert.equal(experiments.budget(4500,5).cases[1].within,true);
  assert.throws(()=>experiments.budget(-1,5));
});

test('new worked activities keep earlier comparison credit separate by method and source',()=>{
  const id='physics-m54271-00e13ed7af55', p={...learner.empty(),study:{[id]:3}};
  assert.equal(concepts.preferred(id),'calculate');
  assert.equal(routes.progress(db,p,id,'distinguish').done,3);
  assert.equal(routes.progress(db,p,id).done,2);
  assert.ok(concepts.study(id,p).next.worked);
  assert.equal(routes.plan(db,id,p).recommendation.stage,3);
  routes.complete(db,p,id,3,'calculate');
  assert.deepEqual(p.applications[id],['distinguish','calculate']);
  const other=teaching.practice.get(id).entries.find(k=>k!==id);
  assert.ok(other);
  assert.equal(routes.progress(db,p,other).done,0);
  assert.equal(routes.plan(db,id,p).remaining,0);
});

test('worked practice reaches every field and all problem and transfer prompts are distinct',()=>{
  const fields=new Set(), prompts=new Set();
  for(const record of teaching.data.practice) {
    for(const id of record.entries) fields.add(concepts.byId.get(id).path[0]);
    for(const activity of [record,...(record.variants || [])]) {
      for(const task of [activity.task,activity.transfer.task]) {
        assert.ok(!prompts.has(task.trim()),'Repeated prompt for '+record.entries[0]);
        prompts.add(task.trim());
      }
    }
  }
  assert.deepEqual(fields,new Set([...db.domains.values()].filter(d=>!d.parent).map(d=>d.label)));
});
