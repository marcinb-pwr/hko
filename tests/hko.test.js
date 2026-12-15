'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {load, run, build, resolveGoal, generate} = require('../hko');
const core = require('../lib/core');
const learner = require('../lib/profile');
const library = require('../lib/library');
const {createApp} = require('../lib/server');
const charts = require('../examples/charts.json');
const db = load();
const curriculum = (id,level,profile=learner.empty()) => learner.curriculum(db,[{id,level}],profile);
const ids = plan => plan.steps.map(s => s.skill.id);

test('short questions route to their intended paths', () => {
  const cases = {
    'How to build clean and sustainable fusion?':'fusion',
    'why last fermat theorem works':'fermat',
    'how quantum cryptography works':'quantum',
    'how to long-term invest given finite assets':'investing',
    'how plants are generating oxygen':'oxygen',
    'how to solve rubik cube':'cube',
    'what makes a good hard rock song':'rock',
    'english tenses':'english',
    'why there are so many letters in chinese':'chinese'
  };
  for (const [q,id] of Object.entries(cases)) assert.equal(resolveGoal(db,q)?.id,id);
});

test('novel ideas get an honest outline, no automatic keyword substitution', async () => {
  for (const q of ['How can I tell if a chart is misleading?', 'jazz fusion',
    'How do I invest in myself?', 'How do rainbows form?', '古典诗歌', 'Should I build a greenhouse?']) {
    assert.equal(resolveGoal(db,q),null);
    const result = JSON.parse(await run(['plan',q,'--json']));
    assert.equal(result.status,'outline');
    assert.equal(result.tasks.length,5);
    assert.ok(result.tasks[0].includes(q));
  }
  assert.equal(library.intent('how to balance on skates'),'perform');
  assert.equal(library.intent('should I use public transport'),'decide');
  assert.equal(library.intent('how do I prove this identity'),'prove');
  assert.equal(library.intent('design a chair'),'create');
  assert.equal(library.intent('why does it snow'),'explain');
});

test('every level adds work, prerequisites precede use, and sessions contain no duplicate skills', () => {
  for (const goal of db.goals.values()) {
    let last = [];
    for (let level=1;level<=5;level++) {
      const p=curriculum(goal.id,level), steps=ids(p);
      assert.deepEqual(steps.slice(0,last.length),last);
      assert.ok(steps.length > last.length);
      assert.equal(new Set(steps).size,steps.length);
      assert.deepEqual(p.sessions.flat(),steps);
      assert.ok(p.next.length);
      for (const [i,s] of p.steps.entries()) {
        for (const dep of s.deps) assert.ok(steps.slice(0,i).includes(dep.id));
      }
      last=steps;
    }
  }
  assert.throws(()=>curriculum('fusion',6),/level/);
});

test('joint plans share a foundation once and respect prior evidence across subjects', () => {
  const p=learner.empty();
  learner.record(p,'respire','passed');
  const q=learner.curriculum(db,[{id:'investing',level:5},{id:'fusion',level:3}],p);
  const links=q.steps.filter(s=>s.skill.id==='ledger');
  assert.equal(links.length,1);
  assert.equal(links[0].neededFor.length,2);
  assert.deepEqual(links[0].via,['respire']);
  assert.ok(!q.sessions.flat().includes('ledger'));
  assert.equal(p.evidence.ledger,undefined);
  assert.ok(!learner.infer(db,p).via.has('power'));
});

test('a practice flag wins over a downstream pass and inference is reversible', () => {
  const p=learner.empty();
  learner.record(p,'coupling','passed');
  assert.equal(curriculum('oxygen',2,p).sessions.length,0);
  learner.record(p,'atoms','practice');
  assert.deepEqual(curriculum('oxygen',2,p).next,['atoms']);
  learner.record(p,'coupling','practice');
  assert.ok(!learner.infer(db,p).via.has('leaf'));
  assert.throws(()=>learner.validate({...p,perSession:0}),/Session/);
});

test('select-all questions require exactly the right choices and provide specific feedback', () => {
  for (const s of db.skills.values()) {
    if (!s.quiz) continue;
    const p=learner.empty(), opts=s.quiz.options;
    const yes=opts.flatMap((o,i)=>o.correct?[i]:[]), all=opts.map((_,i)=>i);
    assert.ok(opts.every(o=>o.feedback.trim()));
    assert.throws(()=>learner.grade(p,s,[]));
    assert.equal(learner.grade(p,s,yes.slice(1)),false);
    assert.equal(learner.grade(p,s,all),false);
    assert.equal(p.evidence[s.id].state,'practice');
    assert.equal(learner.grade(p,s,yes.reverse()),true);
    const recognition=s.quiz.credit==='recognition';
    assert.equal(p.evidence[s.id].quizPassed,true);
    assert.equal(p.evidence[s.id].state,recognition?'checked':'untried');
    assert.equal(learner.infer(db,p).direct.has(s.id),recognition);
    assert.deepEqual(learner.milestones(db,p),['First check','Second wind']);
  }
  const p=learner.empty();
  learner.record(p,'ledger','passed');
  assert.deepEqual(learner.milestones(db,p),['Shared foundation']);
});

test('an unpublished tenth path can be loaded without changing the catalog', () => {
  const extra=core.preview(db,charts);
  assert.equal(db.goals.has('charts'),false);
  assert.equal(resolveGoal(extra,'misleading chart').id,'charts');
  assert.equal(core.plan(extra,[{id:'charts',level:5}]).steps.length,7);
  assert.ok(library.brief(db,'reading charts',[]).includes('passCriterion'));
});

test('reject invalid, broken, circular, off-scope and misleadingly labeled drafts', () => {
  const reject = (change,pattern) => {
    const p = structuredClone(charts);
    change(p);
    assert.throws(()=>core.preview(db,p),pattern);
  };
  reject(p=>delete p.skills[0].check,/missing check/);
  reject(p=>p.skills[0].requires[0].id='missing',/unknown missing/);
  reject(p=>p.skills[0].requires[0].id='chart-base',/cycle/);
  reject(p=>p.skills[0].id='ratio',/Duplicate/);
  reject(p=>p.domains[0].parent='visualization',/cycle/);
  reject(p=>p.sources[0].url='file:local',/invalid format/);
  reject(p=>p.skills[0].sources=['imaginary'],/missing source/);
  reject(p=>p.status='reviewed',/draft/);
  reject(p=>p.skills[1].quiz.options.forEach(o=>o.correct=true),/distractor/);
  reject(p=>p.goals[0].title='NSFW',/Outside/);
  assert.throws(()=>library.brief(db,'how to commit fraud',[]),/Outside/);
  assert.doesNotThrow(()=>library.brief(db,'how to recognize fraud',[]));
});

test('alternative prerequisites favor known routes and never imply both', () => {
  const pack=structuredClone(charts);
  pack.skills[0].requires[0].alternatives=['exponents'];
  const alt=core.preview(db,pack);
  const p=learner.empty();
  learner.record(p,'chart-read','passed');
  assert.equal(learner.infer(alt,p).via.size,0);
  learner.record(p,'exponents','passed');
  const result=learner.curriculum(alt,[{id:'charts',level:1}],p);
  assert.deepEqual(ids(result),['exponents','chart-read']);
});

test('legacy projection strips unrelated fields, preserves any and ignores similarity scores', () => {
  const topic=(id,requirements=[])=>({id,label:id,scope:'example',domain:'Test',tier:1,context_tags:[],requirements,x:33});
  const topics=library.project({topics:[topic('A'),topic('B'),topic('C',[{any:['A','B']}])],
    hiddenConnections:{edges:[{sourceId:'C',similar:[{targetId:'A',score:1}]}]}});
  const old={topics:new Map(topics.map(t=>[t.id,t]))};
  assert.equal(topics[0].x,undefined);
  assert.equal(library.audit(topics).requirementReferences,2);
  assert.equal(library.index(topics)('B')[0].id,'B');
  const o=library.outline(old,'test','C');
  assert.deepEqual(o.chain.map(t=>t.id),['C']);
  assert.deepEqual(o.options[0].chooseOne,['A','B']);
  assert.throws(()=>library.project({topics:[topic('C',['D'])]}),/unknown/);
});

test('model integration accepts a valid mock response and rejects incomplete or malformed responses', async () => {
  const reply=(obj,status='completed')=>async (url,options)=>{
    assert.equal(url,'https://api.openai.com/v1/responses');
    assert.equal(JSON.parse(options.body).store,false);
    return {ok:true,json:async()=>({status,output:[{content:[{type:'output_text',text:JSON.stringify(obj)}]}]})};
  };
  assert.deepEqual(await generate(db,'JSON','mock','fake',reply(charts)),charts);
  await assert.rejects(generate(db,'JSON','mock','fake',reply({})),/draft/);
  await assert.rejects(generate(db,'JSON','mock','fake',reply(charts,'incomplete')),/incomplete/);
  await assert.rejects(generate(db,'JSON','mock','',reply(charts)),/OPENAI/);
});

test('local app keeps the key server-side and requires a same-origin request for a draft',async t=>{
  let calls=0;
  const server=createApp({db,html:build(db),model:'mock',key:'dont-embed',
    generate:async (_db,prompt)=>{calls++;assert.ok(!prompt.includes('private-note'));return charts;}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port;
  const result=await (await fetch(url)).text();
  assert.ok(!result.includes('dont-embed'));
  const post=origin=>fetch(url+'/draft',{method:'POST',headers:{origin,'Content-Type':'application/json'},
    body:JSON.stringify({idea:'read a chart',context:'',type:'explain',evidence:'private-note'})});
  assert.equal((await post('https://example.org')).status,403);
  assert.equal((await post(url)).status,200);
  assert.equal(calls,1);
});

test('published browser file is reproducible and includes no old archive by default', () => {
  assert.equal(db.topics.size,0);
  // Different Node releases can use different zlib encoders.
  const shipped = fs.readFileSync(require.resolve('../HKO.html'),'utf8');
  function unpack(html) {
    const encoded = /id="corpus">([^<]+)<\/script>/.exec(html)[1];
    return html.replace(encoded,()=>require('node:zlib').gunzipSync(Buffer.from(encoded,'base64')).toString());
  }
  assert.ok(unpack(build(db)) === unpack(shipped), 'Run node hko.js build to refresh the app');
  const pack=structuredClone(charts);
  pack.skills[0].learn='</script><div>example</div>';
  assert.ok(!build(core.preview(db,pack)).includes(pack.skills[0].learn));
});

test('all books resolve to pinned revisions, credits, well-formed records and usable answers', () => {
  const sources=require('../scripts/books.lock.json');
  assert.equal(db.reference.books.length,sources.length);
  for (const b of db.reference.books) {
    const row=sources.find(row=>row.slug===b.slug);
    assert.deepEqual([b.repository,b.commit,b.domain],[row.repository,row.commit,row.domain]);
    assert.match(b.creditsModule,/^m\d+$/);
    for(const ch of b.chapters) for(const s of ch.sections) {
      const reading=db.reference.sections.get(b.slug+'/'+s.id);
      assert.ok(reading.url.includes(b.commit));
      assert.ok(s.summary || s.excerpt || s.concepts.length);
      for(const check of s.checks) assert.ok(check.answer || check.options[check.correctIndex]);
    }
  }
  assert.ok(db.reference.counts.concepts>7000);
  assert.ok(db.reference.counts.checks>600);
});

test('open-ended retrieval ranks the relevant section without creating prerequisite edges', async () => {
  const examples={'ocean tides':'Ocean Tides and the Moon','Python lists':'List basics',
    'Newton’s second law':"Newton's Second Law",'photosynthesis':'Overview of Photosynthesis'};
  for (const [query,title] of Object.entries(examples)) assert.equal(db.reference.search(query)[0].title,title);
  assert.deepEqual(db.reference.search('fusion jazz'),[]);
  const plan=JSON.parse(await run(['plan','How do ocean tides work?','--json']));
  assert.equal(plan.status,'outline');
  assert.equal(plan.readings[0].id,'astronomy-2e/m59789');
  assert.match(library.brief(db,'ocean tides',[]),/astronomy-2e\/m59789/);
  const section=JSON.parse(await run(['read',plan.readings[0].id]));
  assert.match(section.section.summary,/Moon/);
  assert.equal(db.skills.has(section.id),false);
  for (const s of db.skills.values()) for (const id of s.readings||[]) assert.ok(db.reference.sections.has(id));
});

