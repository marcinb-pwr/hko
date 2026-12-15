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

test('all direct sources are visible together and covered branches leave other work intact',()=>{
  const target=id('part-of-speech tagger'), program=id('program','programming');
  const tagger=id('tagger'), pos=id('part of speech');
  const p=Learner.empty(), fresh=Routes.plan(db,target,p);
  assert.deepEqual(graph.nodes.get(target).requires,[tagger,pos]);
  assert.equal(fresh.steps.filter(r=>r.id===id('grammatical category')).length,1);
  assert.equal(fresh.recommendation.id,program);
  Routes.complete(db,p,pos,1);
  const partial=Routes.plan(db,target,p);
  assert.equal(partial.recommendation.id,program);
  const shared=partial.steps.find(r=>r.id===id('grammatical category'));
  assert.ok(['waiting','ready'].includes(shared.state));
  assert.equal(partial.remaining,fresh.remaining-1);
  const task=concepts.study(target).tasks[1];
  assert.deepEqual([task.compareWith,...task.compareAlso].map(r=>r.id),[tagger,pos]);
  const activity=partial.sessions.flat().find(a=>a.id===target && a.stage===2);
  assert.deepEqual([activity.compareWith,...activity.compareAlso],[tagger,pos]);
  const md=Routes.markdown(db,partial);
  assert.ok(md.includes('Compare with [tagger]') && md.includes('Compare with [part of speech]'));
  const root=partial.steps.find(r=>r.term==='computer');
  assert.equal(root.state,'reference');
  assert.equal(concepts.study(root.id).tasks[0].task,root.scope);
  assert.ok(md.includes(root.scope));
  assert.equal(Routes.grade(db,p,target,[0,2]),true);
  assert.equal(Routes.plan(db,target,p).recommendation.stage,3);
  assert.equal(Routes.progress(db,p,program).done,0);
  assert.equal(Routes.progress(db,p,id('sense tagger')).done,0);
});

test('the plan directory counts only default routes with prior work',()=>{
  const sequences=Routes.sequences(db);
  assert.ok(sequences.size>1000);
  assert.ok(!sequences.has(strings) && !sequences.has(id('Amati')));
  assert.equal(sequences.get(violin).prior,2);
  const covered=new Set();
  for(const n of graph.nodes.values()) {
    assert.equal(sequences.has(n.id),n.basis==='mapped' && n.depth>1,n.id);
    if(!sequences.has(n.id)) continue;
    const seq=sequences.get(n.id);
    const fresh=Routes.plan(db,n.id);
    const work=fresh.steps.filter(r=>r.id!==n.id && ['ready','waiting'].includes(r.state));
    assert.equal(seq.prior,work.length);
    assert.equal(seq.check,teaching.checks.has(n.id));
    assert.equal(seq.worked,teaching.practice.has(n.id));
    covered.add(concepts.byId.get(n.id).path[0]);
  }
  assert.equal(covered.size,[...db.domains.values()].filter(d=>!d.parent).length);
});

test('source meanings separate nearby concepts in the new paths',()=>{
  const names=(term,field)=>Routes.plan(db,id(term,field)).steps.map(s=>s.term.toLowerCase());
  const biased=names('biased sample');
  assert.ok(biased.includes('sampling bias') && biased.includes('fallacy of weak induction'));
  const phonics=names('phonics');
  assert.ok(phonics.includes('teaching reading') && phonics.includes('phoneme'));
  for(const field of ['macroeconomics','personal-finance']) {
    const rates=names('real interest rate',field);
    assert.ok(rates.includes('inflation') && rates.includes('nominal interest rate'));
    assert.ok(!rates.includes('stock'));
  }
  const estimate=id('real interest rate','macroeconomics'), exact=id('real interest rate','personal-finance');
  const profile=Learner.empty();
  assert.equal(Routes.grade(db,profile,exact,[0,2]),true);
  assert.equal(Routes.progress(db,profile,estimate).done,0);
  assert.match(concepts.study(estimate).tasks[2].check,/approximation/);
  const music=names('seventh chord');
  assert.ok(music.includes('common chord') && music.includes('seventh'));
  for(const n of graph.nodes.values()) {
    if(!n.requires.length || concepts.exercises.has(n.id)) continue;
    const t=concepts.study(n.id).tasks[1];
    assert.deepEqual([t.compareWith,...(t.compareAlso || [])].map(r=>r.id),n.requires);
  }
});

test('plans join the relevant branches without routing through a second textbook definition',()=>{
  const terms=target=>Routes.plan(db,target).steps.map(s=>s.term);
  const ceiling=terms(id('price ceiling','microeconomics'));
  assert.ok(ceiling.includes('price control') && ceiling.includes('equilibrium price'));
  assert.ok(ceiling.includes('quantity supplied') && ceiling.includes('quantity demanded'));
  assert.equal(ceiling.filter(t=>t==='price').length,1);
  assert.deepEqual(terms(id('production','business')),['market','business','production']);
  assert.deepEqual(terms(id('production','microeconomics')),['firm','production']);
  const tide=Routes.plan(db,id('tides','planetary'));
  assert.equal(tide.recommendation.term,'gravity');
  assert.equal(tide.references,2);
  assert.ok(teaching.practice.has(tide.id));
  const recall=terms(id('retroactive interference','cognition'));
  assert.ok(recall.includes('memory') && !recall.includes('proactive interference'));
});

test('passing a check about ad frequency does not shorten the acoustics plan',()=>{
  const marketing=concepts.exact('frequency').find(n=>n.domain==='marketing' && teaching.checks.has(n.id));
  const sound=id('timbre','waves');
  const before=Routes.plan(db,sound);
  const vibration=before.steps.find(s=>s.term==='frequency');
  assert.ok(vibration && vibration.id!==marketing.id);
  const p=Learner.empty();
  assert.ok(Routes.grade(db,p,marketing.id,[0,3]));
  assert.match(Routes.plan(db,marketing.id,p).recommendation.task,/impressions/);
  assert.equal(Routes.progress(db,p,vibration.id).done,0);
  assert.deepEqual(Routes.plan(db,sound,p),before);
});
