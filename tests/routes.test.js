'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {load,run}=require('../hko');
const Routes=require('../lib/routes');
const Learner=require('../lib/profile');
const db=load();
const {graph,concepts,teaching}=db.reference;
const id=(name,domain)=>concepts.exact(name).find(r=>!domain || r.domain===domain).id;
const violin=id('violin'), bowed=id('bowed stringed instrument'), strings=id('stringed instrument');
const musical=id('musical instrument'), memory=id('memory','cognition'), ram=id('memory','computer-hardware');

test('all source meanings have an ordered plan that can be finished, even without mapped depth',t=>{
  let finished=0,activities=0;
  for(const node of graph.nodes.values()) {
    const p=Learner.empty(), target=node.id;
    let r=Routes.plan(db,target,p);
    const seen=new Set();
    for(const step of r.steps) {
      assert.ok(!seen.has(step.id) && step.requires.every(k=>seen.has(k)),target);
      assert.deepEqual(step.requires,graph.nodes.get(step.id).requires);
      assert.equal(step.state==='reference',step.basis==='foundation' && step.id!==target);
      seen.add(step.id);
    }
    assert.equal(r.steps.at(-1).id,target);
    if(node.basis==='unknown') assert.equal(r.steps.length,1);
    const before=r.sessions.flat();
    assert.equal(before.length,r.remaining);
    for(const a of before) {
      assert.ok(a.task && a.why && a.check && a.url.startsWith('https://'),target);
      assert.deepEqual(r.recommendation,a);
      assert.equal(r.steps.find(s=>s.id===a.id).state,'ready');
      Routes.complete(db,p,a.id,a.stage);
      activities++;
      r=Routes.plan(db,target,p);
    }
    assert.equal(r.recommendation,null,target);
    assert.equal(r.remaining,0);
    assert.equal(p.study[target],3);
    assert.deepEqual(p.evidence,{});
    finished++;
  }
  t.diagnostic(finished+' meanings completed in simulation · '+activities+' activities');
});

test('each mapped edge has a rationale and suggestions use a real source category',()=>{
  let mapped=0, suggested=0;
  for(const n of graph.nodes.values()) {
    if(n.requires.length) {
      assert.equal(n.basis,'mapped');
      assert.ok(n.why.length>=16);
      mapped+=n.requires.length;
    }
    if(n.suggested.length) {
      const prep=Routes.plan(db,n.id,Learner.empty(),{prepare:true});
      const earlier=new Set();
      for(const row of prep.steps) {
        assert.ok(row.requires.every(k=>earlier.has(k)));
        earlier.add(row.id);
      }
      assert.equal(n.suggested[0],concepts.byId.get(n.id).broader[0]);
      // Several branches can be longer in total than the deepest chain.
      const depths=new Map();
      for(const row of prep.steps) depths.set(row.id,row.requires.length?
        1+Math.max(...row.requires.map(id=>depths.get(id))):0);
      assert.equal(depths.get(n.id),prep.depth);
      suggested++;
    }
  }
  assert.equal(mapped,graph.counts.byKind.requires);
  assert.ok(mapped>500 && suggested>0);
});

test('subject meaning decides the chain and reading links never decide it',()=>{
  const names=(term,field)=>Routes.plan(db,id(term,field)).steps.map(s=>s.term.toLowerCase());
  assert.deepEqual(names('resistance','mechanics'),['force','resistance']);
  assert.ok(names('resistance','electromagnetism').includes('voltage'));
  assert.ok(!names('sound','hydrology').includes('wave'));
  assert.ok(names('sound','waves').includes('wave'));
  assert.ok(!names('photosynthesis','photosynthesis').includes('star'));
  assert.ok(!names('chord').includes('electromagnetic radiation'));
  assert.deepEqual(names('violin'),['musical instrument','stringed instrument','bowed stringed instrument','violin']);
  assert.deepEqual(names('memory','computer-hardware'),['computer','memory']);
  const amati=id('Amati');
  assert.equal(Routes.plan(db,amati).steps.length,1);
  assert.equal(Routes.plan(db,amati,Learner.empty(),{prepare:true}).steps.length,5);
});

test('basic facts are optional unless requested, and knowing a branch does not cover its siblings',()=>{
  const p=Learner.empty(), first=Routes.plan(db,violin,p);
  assert.equal(first.recommendation.id,strings);
  assert.deepEqual(first.recommendation.refreshers,[musical]);
  assert.equal(Routes.plan(db,musical,p).recommendation.id,musical);
  Routes.complete(db,p,bowed,1);
  const shorter=Routes.plan(db,violin,p);
  assert.equal(shorter.recommendation.id,violin);
  assert.equal(shorter.skipped,2);
  assert.deepEqual(Object.keys(p.study),[bowed]);
  Routes.reopen(db,p,musical);
  assert.equal(Routes.plan(db,violin,p).recommendation.id,musical);
  const other=Learner.empty();
  Routes.complete(db,other,id('sound','waves'),1);
  const pitch=Routes.plan(db,id('pitch','waves'),other);
  assert.equal(pitch.recommendation.term,'frequency');
  assert.equal(pitch.steps.filter(s=>s.term==='sound').length,1);
  const repeated=Routes.plan(db,id('mechanical energy'),Learner.empty());
  assert.equal(repeated.steps.filter(s=>s.term==='energy').length,1);
});

test('a passed skill may cover recall only for a matching meaning and review wins',()=>{
  const p=Learner.empty(), target=id('photosynthesis');
  Learner.record(p,'leaf','passed');
  const plan=Routes.plan(db,target,p);
  assert.equal(plan.steps.at(-1).credit,'skill');
  assert.equal(plan.recommendation.stage,2);
  assert.ok(plan.recommendation.why && plan.steps.at(-1).detail.includes(db.skills.get('leaf').title));
  assert.equal(Routes.plan(db,target,p,{level:1}).recommendation,null);
  Routes.reopen(db,p,target);
  assert.equal(Routes.plan(db,target,p).steps.at(-1).credit,'review');
  assert.equal(p.evidence.leaf.state,'passed');
  const inferred=Learner.empty();
  Learner.record(inferred,'water','passed');
  assert.equal(Routes.progress(db,inferred,target).done,0);
});

test('only an exact select-all answer skips recall and distinction for the selected meaning',t=>{
  let attempts=0;
  for(const [key,q] of teaching.checks) {
    for(let bits=1;bits<2**q.options.length;bits++) {
      const p=Learner.empty();
      const marks=q.options.flatMap((_,i)=>bits & (1<<i)?[i]:[]);
      const pass=q.options.every((o,i)=>o.correct===marks.includes(i));
      assert.equal(Routes.grade(db,p,key,marks),pass);
      assert.deepEqual(p.evidence,{});
      if(!pass) assert.deepEqual(p,Learner.empty());
      else {
        const plan=Routes.plan(db,key,p);
        assert.equal(plan.remaining,1);
        assert.equal(plan.recommendation.stage,3);
        assert.equal(plan.recommendation.id,key);
        assert.equal(plan.check,null);
      }
      attempts++;
    }
  }
  const p=Learner.empty();
  assert.throws(()=>Routes.grade(db,p,memory,[]));
  assert.throws(()=>Routes.grade(db,p,memory,[0,0]));
  assert.throws(()=>Routes.grade(db,p,memory,[8]));
  assert.equal(Routes.grade(db,p,memory,[0,1]),true);
  assert.equal(Routes.progress(db,p,ram).done,0);
  assert.equal(Routes.progress(db,p,memory).done,2);
  p.checkedTerms[memory]='obsolete-v1';
  assert.equal(Routes.progress(db,p,memory).done,0);
  t.diagnostic(attempts+' answer sets tested');
});

test('stored outcomes and exports respect the source meaning and contain no private notes',async()=>{
  const p=Learner.empty();
  p.lastPlan={id:violin,level:2,prepare:false};
  Learner.record(p,'leaf','passed','private example note');
  Routes.complete(db,p,strings,1);
  const copy=Learner.validate(JSON.parse(JSON.stringify(p)));
  const plan=Routes.plan(db,violin,copy,p.lastPlan);
  const md=Routes.markdown(db,plan);
  assert.match(md,/\[x\] Recall/);
  assert.match(md,/\[ \] Distinguish/);
  assert.doesNotMatch(md,/private example note|\[ \] Apply/);
  assert.throws(()=>Learner.validate({...copy,lastPlan:{id:violin,level:7,prepare:false}}));
  assert.throws(()=>Learner.validate({...copy,reviewTerms:{[violin]:false}}));
  assert.throws(()=>Learner.validate({...copy,checkedTerms:{[violin]:['a']}}));
  const result=async(...s)=>JSON.parse(await run([...s,'--json']));
  const route=await result('plan','What is a violin?');
  assert.equal(route.id,violin);
  assert.deepEqual(await result('next','violin'),route.recommendation);
  assert.equal((await result('route','violin','--known',bowed)).recommendation.id,violin);
  assert.equal((await result('route','memory')).status,'choose');
  assert.equal((await result('plan','memory')).concepts.length,2);
  assert.equal((await result('plan','jazz fusion')).status,'outline');
  assert.equal((await result('route','why does kinetic energy depend on speed?')).status,'choose');
  assert.equal((await result('route','unknownquux')).status,'unmatched');
  assert.equal((await result('route','Amati','--prepare')).prepare,true);
  await assert.rejects(run(['route','violin','--level','4']),/outcome/);
  await assert.rejects(run(['route','violin','--known','leaf']),/Unknown concept/);
});
