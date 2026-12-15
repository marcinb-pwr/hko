'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {load,run} = require('../hko');
const core = require('../lib/core');
const learner = require('../lib/profile');
const cases = require('./next-cases.json');
const db = load();
const study = (id,level,p) => learner.curriculum(db,[{id,level}],p);

test('the first task matches the intended response to each learner scenario', () => {
  for (const c of cases) {
    const p=learner.empty();
    for (const id of c.known || []) learner.record(p,id,'passed');
    if (c.quiz) learner.grade(p,db.skills.get(c.quiz),c.marks);
    if (c.practice) learner.record(p,c.practice,'practice');
    const result=study(c.goal,c.level,p);
    assert.equal(result.recommendation?.id ?? null,c.next,c.case);
    assert.equal(result.sessions[0]?.[0] ?? null,c.next,c.case);
    assert.equal(result.next[0] ?? null,c.next,c.case);
  }
});

test('each level can be finished from a fresh profile or any answer subset on a check', t => {
  let starts=0,steps=0;
  function finish(id,level,p) {
    starts++;
    const seen=new Set();
    while (true) {
      const plan=study(id,level,p), r=plan.recommendation;
      if (!r) {
        assert.equal(plan.placement,null);
        assert.equal(plan.sessions.length,0);
        assert.ok(plan.steps.every(s=>s.state==='done'));
        return;
      }
      steps++;
      const step=plan.steps.find(s=>s.skill.id===r.id);
      assert.equal(step.state,'ready');
      assert.ok(!seen.has(r.id));
      seen.add(r.id);
      assert.ok(r.why && r.task===step.skill.check && r.outcome);
      assert.equal(r.id,plan.sessions[0][0]);
      assert.equal(r.id,plan.next[0]);
      assert.deepEqual(r.unlocks,plan.steps.filter(s=>s.state==='waiting' &&
        s.pending.length===1 && s.pending[0]===r.id).map(s=>s.skill.id));
      const ordered=new Set();
      for (const s of plan.steps) {
        assert.ok(s.deps.every(d=>ordered.has(d.id)));
        ordered.add(s.skill.id);
      }
      if (r.practiceTarget) assert.equal(plan.placement,null);
      learner.record(p,r.id,'passed');
    }
  }
  for (const id of db.goals.keys()) for (let level=1;level<=5;level++) {
    finish(id,level,learner.empty());
    for (const {skill} of study(id,level,learner.empty()).steps) {
      if (!skill.quiz) continue;
      const options=skill.quiz.options;
      for (let mask=1;mask<2**options.length;mask++) {
        const p=learner.empty();
        learner.grade(p,skill,options.flatMap((o,i)=>mask & (2**i) ? [i] : []));
        finish(id,level,p);
      }
    }
  }
  t.diagnostic(starts+' starting states · '+steps+' recommendations followed through to completion');
});

test('a missed check leads through the right branch and back to the original exercise', () => {
  const p=learner.empty(), sift=db.skills.get('sift');
  const plan=()=>study('quantum',2,p);
  assert.equal(plan().placement,'sift');
  learner.grade(p,sift,[2]);
  assert.deepEqual(p.evidence.sift.review,['bases']);
  assert.match(plan().recommendation.why,/Basis agreement/);
  assert.equal(plan().recommendation.kind,'prepare');
  assert.equal(plan().placement,null);
  assert.deepEqual(plan().sessions,[['bases','qkd-goal'],['sift']]);
  learner.record(p,'bases','passed');
  assert.equal(plan().recommendation.id,'qkd-goal');
  // A correct individual choice never silently earns a skill.
  assert.deepEqual(plan().recommendation.unlocks,['sift']);
  learner.record(p,'qkd-goal','passed');
  assert.equal(plan().recommendation.kind,'practice');
  assert.equal(plan().recommendation.id,'sift');
  assert.ok(learner.grade(p,sift,[2,1]));
  assert.equal(p.evidence.sift.review,undefined);
  assert.equal(plan().recommendation,null);
  assert.equal(p.evidence.sift.recovered,true);
});

test('combined goals keep practice in focus, ignore stale hints and share work once', () => {
  const p=learner.empty();
  const combined=()=>learner.curriculum(db,[{id:'oxygen',level:3},{id:'investing',level:2}],p);
  learner.grade(p,db.skills.get('real'),[1]);
  p.evidence.real.review=['atoms','unknown'];
  assert.equal(combined().recommendation.id,'ratio');
  learner.record(p,'ratio','passed');
  assert.equal(combined().recommendation.id,'compound');
  learner.record(p,'atoms','practice');
  assert.equal(combined().recommendation.id,'atoms');
  learner.record(p,'atoms','passed');
  assert.equal(combined().recommendation.id,'compound');
  assert.ok(!combined().sessions.flat().includes('atoms'));
});

test('an optional rating alone changes neither credit nor order, and preserves review evidence', () => {
  const p=learner.empty();
  const next=()=>study('fusion',2,p).recommendation.id;
  const first=next();
  learner.rate(p,first,'easy');
  assert.equal(p.evidence[first].state,'untried');
  assert.equal(next(),first);
  learner.grade(p,db.skills.get('plant-gain'),[2]);
  learner.rate(p,'plant-gain','hard');
  learner.rate(p,'plant-gain','useful');
  assert.equal(learner.validate(JSON.parse(JSON.stringify(p))).evidence['plant-gain'].fit,'useful');
  assert.equal(next(),'ratio');
  assert.equal(learner.infer(db,p).direct.size,0);
  assert.throws(()=>learner.rate(p,first,'invalid'));
  p.evidence[first].fit=false;
  assert.throws(()=>learner.validate(p));
  delete p.evidence[first].fit;
  p.evidence[first].review=['ratio','ratio'];
  assert.throws(()=>learner.validate(p));
});

test('new packs can only point choices to direct prerequisites', () => {
  const draft=structuredClone(require('../examples/charts.json'));
  const s=draft.skills[1];
  s.quiz.options[0].review='leaf';
  assert.throws(()=>core.preview(db,draft),/direct prerequisite/);
  s.quiz.options[0].review=s.requires[0].id;
  assert.doesNotThrow(()=>core.preview(db,draft));
});

test('the next command, full plan, JSON and Markdown exports share the same decision', async () => {
  const args=['oxygen','--level','3','--known','coupling'];
  const r=JSON.parse(await run(['next',...args,'--json']));
  assert.deepEqual(r,JSON.parse(await run(['plan',...args,'--json'])).recommendation);
  assert.equal(r.id,'compare');
  for (const cmd of ['plan','next']) {
    const text=await run([cmd,...args]);
    assert.ok(text.includes(r.task) && text.includes(r.why));
  }
  assert.equal(await run(['next','oxygen','--level','2','--known','coupling','--json']),'null');
});

test('new questions need a specific source match before getting a suggested exercise', async () => {
  for (const q of ['ocean tides','Python lists','opportunity cost','What is gravity?','What is a wave?']) {
    const plan=JSON.parse(await run(['plan',q,'--json']));
    const r=plan.recommendation;
    assert.equal(r.kind,'reading');
    assert.equal(plan.status,'outline');
    assert.ok(plan.readings.some(x=>x.id===r.id));
    const s=db.reference.sections.get(r.id).section;
    assert.ok(s.objectives.includes(r.objective) || s.concepts.some(c=>c.id===r.concept));
    assert.equal(db.skills.has(r.id),false);
  }
  assert.match(db.reference.recommend('opportunity cost').book,/Economics/);
  assert.match(await run(['next','How do ocean tides work?']),/Describe what causes tides on Earth/);
  for (const q of ['fusion jazz','acid','How to make good decisions','unlisted-xyzzy']) {
    assert.equal(db.reference.recommend(q),null);
    assert.equal(await run(['next',q,'--json']),'null');
  }
});

test('a named section keeps its source even if the same term occurs in another discipline', t => {
  let supported=0;
  const bank=db.reference;
  for (const source of bank.sections.values()) {
    const query='I want to understand '+source.title;
    const inferred=bank.recommend(query);
    if (inferred) assert.equal(inferred.id,source.id,source.title);
    const chosen=bank.recommend(query,[source]);
    if (!chosen) continue;
    assert.equal(chosen.id,source.id);
    const s=source.section;
    assert.ok(s.objectives.includes(chosen.objective) || s.concepts.some(c=>c.id===chosen.concept));
    supported++;
  }
  t.diagnostic(supported+' of '+bank.sections.size+' selected sections support a first exercise');
});

test('the explanation follows the same branch as the task when several choices are wrong', () => {
  const p=learner.empty();
  learner.grade(p,db.skills.get('sift'),[0]);
  assert.deepEqual(p.evidence.sift.review,['bases','qkd-goal']);
  const next=()=>study('quantum',2,p).recommendation;
  assert.equal(next().id,'bases');
  assert.ok(next().why.includes(db.skills.get('bases').title));
  learner.record(p,'bases','passed');
  assert.equal(next().id,'qkd-goal');
  assert.ok(next().why.includes(db.skills.get('qkd-goal').title));
});
