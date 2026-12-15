'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {load,run}=require('../hko');
const learner=require('../lib/profile');
const {files,topOf}=require('../scripts/connect');
const db=load();
const {concepts,graph}=db.reference;
const {nodes,counts}=graph;
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');

test('all definitions are classified, attributed, linked and reachable in either direction',()=>{
  assert.ok(concepts.counts.labels>10000);
  assert.equal(nodes.size,concepts.byId.size);
  assert.ok(counts.crossFamily>0 && counts.crossField>=counts.crossFamily);
  const seen=new Set(), todo=[concepts.exact('violin')[0].id];
  while(todo.length) {
    const id=todo.pop();
    if(seen.has(id)) continue;
    seen.add(id);
    const n=nodes.get(id), r=concepts.byId.get(id);
    assert.ok(n.links.length && db.domains.has(n.domain) && r.path.length,id);
    assert.ok(r.credit && r.definition && r.url.startsWith('https://') && r.licenseUrl,id);
    const info=graph.read(id);
    todo.push(...info.incoming,...info.links.map(l=>l.id));
    if(n.depth!==null) assert.equal(info.chain.length,n.depth+1);
    else assert.equal(n.basis,'unknown');
    for (const link of info.links.filter(l=>l.kind==='application')) {
      assert.ok(link.question && link.crossField);
      assert.ok(!n.requires.includes(link.id) && !n.suggested.includes(link.id));
    }
  }
  assert.equal(seen.size,nodes.size);
});

test('the mapped violin chain excludes the application to sound',async()=>{
  const n=JSON.parse(await run(['graph','violin','--json']));
  assert.equal(n.basis,'mapped');
  assert.equal(n.depth,3);
  assert.deepEqual(n.chain.map(id=>nodes.get(id).term),[
    'musical instrument','stringed instrument','bowed stringed instrument','violin']);
  assert.ok(n.links.some(l=>l.term==='sound' && l.crossField && l.kind==='application'));
  for(const s of db.skills.values()) {
    const depths=s.requires.map(dep=>Math.min(...[dep.id,...(dep.alternatives||[])].map(id=>db.skills.get(id).depth)));
    assert.equal(s.depth,depths.length?1+Math.max(...depths):0);
  }
});

test('practice is attached only to the chosen meaning and cannot confer skill credit',async()=>{
  const result=JSON.parse(await run(['study','memory','--json']));
  assert.equal(result.status,'choose');
  const [a,b]=result.matches;
  assert.notEqual(topOf(db,a.domain),topOf(db,b.domain));
  const p={...learner.empty(),study:{[a.id]:2}};
  assert.equal(concepts.study(a.id,p).next.title,'Apply');
  assert.equal(concepts.study(b.id,p).next.title,'Recall');
  assert.equal(learner.infer(db,p).direct.size,0);
  p.study[a.id]=3;
  assert.equal(concepts.study(a.id,p).next,null);
  p.study[a.id]=4;
  assert.throws(()=>learner.validate(p),/concept progress/);
  for(const {entries:[x,y],answer} of concepts.comparisons) {
    const task=concepts.study(x).tasks[1];
    assert.equal(task.compareWith.id,y);
    assert.equal(task.check,answer);
  }
});

test('the directory, graph shards and atlas agree with the source records',()=>{
  assert.ok(concepts.directory()===read('data/concepts.jsonl'),'Refresh the term directory');
  const shards=files(db);
  for(const [name,body] of Object.entries(shards)) assert.ok(body===read('data/graph/'+name),name);
  const html=read('index.html');
  assert.ok(!html.includes('@@'));
  const payload=JSON.parse(html.match(/<script id="index" type="application\/json">(.*?)<\/script>/)[1]);
  assert.equal(payload.fields.length,Object.keys(shards).length);
  assert.deepEqual(payload.stats,concepts.counts);
  assert.deepEqual(payload.counts,counts);
  const plans=require('../lib/routes').sequences(db);
  assert.deepEqual(payload.plans,Object.fromEntries(plans));
  assert.equal(Object.keys(payload.practice).length,db.reference.teaching.applications.size);
  assert.ok(html.includes('href="#practice=all"'));
  for(const [id,index] of db.reference.teaching.applications) {
    const p=payload.practice[id];
    assert.deepEqual(p.methods,[...index.keys()]);
    assert.equal(p.prior,plans.get(id)?.prior || 0);
    assert.equal(p.check,db.reference.teaching.checks.has(id));
    assert.ok(p.source.includes(concepts.byId.get(id).title));
    for(const [key,activity] of index) assert.equal(p.tasks[key],activity.task);
  }
  assert.ok(Object.values(payload.practice).some(p=>!p.prior));
  assert.ok(html.includes('Browse '+plans.size.toLocaleString('en-US')+' plans with prerequisites'));
  let total=0, links=0;
  for(const field of payload.fields) {
    assert.equal(field.count,shards[field.id+'.jsonl'].trim().split('\n').length);
    total+=field.count;
    links+=Object.values(field.adjacent).reduce((a,b)=>a+b,0);
  }
  assert.equal(total,nodes.size);
  assert.equal(links,counts.crossFamily*2);
  for(const name of ['atlas','depth']) {
    assert.ok(read('README.md').includes('assets/'+name+'.svg'));
    assert.ok(read('assets/'+name+'.svg').startsWith('<svg'));
  }
});

test('an optional comparison with an unknown endpoint has provisional depth',()=>{
  const {index}=require('../lib/graph');
  const domains=new Map([['test',{id:'test',label:'Example'}]]);
  const rows=[
    {id:'root',basis:'unknown',depth:null,suggested:[],links:[['narrower','child']]},
    {id:'child',basis:'minimum',depth:1,suggested:['root'],links:[['broader','root']]},
    {id:'leaf',basis:'minimum',depth:2,suggested:['child'],links:[['broader','child']]}
  ].map(n=>({...n,term:n.id,domain:'test',requires:[]}));
  const byId=new Map(rows.map(n=>[n.id,{...n,broader:n.suggested}]));
  const fixture={concepts:{byId,exercises:new Map()}};
  const graph=index(fixture,domains,rows,{});
  assert.equal(graph.read('leaf').summary,'Provisional depth ≥ 2');
  assert.deepEqual(graph.read('leaf').chain,['root','child','leaf']);
  assert.throws(()=>index(fixture,domains,[rows[0],{...rows[1],basis:'estimate'},rows[2]],{}),/dependency basis/);
});

test('scoped foundations and minimal direct links survive validation',()=>{
  const {validateMapping}=require('../lib/graph');
  const base={id:'a',term:'Alpha',requires:[],basis:'foundation',scope:'Recognize one example.'};
  const parent={id:'b',term:'Beta',requires:['a'],why:'Identify the first change.'};
  const child={id:'c',term:'Gamma',requires:['b'],why:'Identify the second change.'};
  const check=(a,b,c)=>validateMapping(new Map([a,b,c].map(n=>[n.id,n])));
  check(base,parent,child);
  assert.throws(()=>check({...base,scope:undefined},parent,child),/foundation task/);
  assert.throws(()=>check(base,{...parent,scope:base.scope},child),/foundation task/);
  assert.throws(()=>check(base,parent,{...child,requires:['a','b']}),/Redundant/);
  assert.throws(()=>check(base,parent,{...child,term:'BETA'}),/same-label/);
});

test('a correction is bound to the exact imported meaning before indexing',async()=>{
  const {applyErrata}=require('../lib/errata');
  const errata=require('../data/errata.json');
  const {lesson}=require('../lib/tutor');
  const {brief}=require('../scripts/swarm');
  for(const [id,{original,definition,note,evidence}] of Object.entries(errata)) {
    const r=concepts.byId.get(id);
    assert.equal(r.definition,definition);
    assert.deepEqual(r.correction,{note,evidence});
    assert.deepEqual(brief(db,id).source.correction,r.correction);
    const context=lesson(db,id,'Can you explain this meaning?');
    assert.equal(JSON.parse(context.input).material[0].definition,definition);
    assert.ok(context.sources.some(s=>s.url===evidence));
    if(r.section) {
      const row=db.reference.sections.get(r.section).section.concepts.find(x=>id.endsWith('-'+x.id));
      assert.equal(row.definition,definition);
      const raw=JSON.parse(read('data/books/'+r.source+'.json'));
      const section=raw.chapters.flatMap(ch=>ch.sections).find(s=>s.id===r.section.split('/')[1]);
      assert.equal(section.concepts.find(x=>x.id===row.id).definition,original);
    }
    assert.ok((await run(['study',id])).includes(evidence));
  }
  const correction={original:'first',definition:'updated',note:'Reason',evidence:'https://example.org/source'};
  const a={id:'a',definition:'first'}, b={id:'b',definition:'changed upstream'};
  const runFix=data=>applyErrata([],[{entries:[a,b]}],data);
  assert.throws(()=>runFix({a:correction,b:correction}),/Stale/);
  assert.equal(a.definition,'first');
  assert.throws(()=>runFix({missing:correction}),/Unknown/);
  assert.throws(()=>runFix({a:{...correction,evidence:'http://example.org'}}),/Invalid/);
});

test('classification and semiconductor carrier roles follow the selected sense',()=>{
  const sound=concepts.byId.get('psychology-2e-m82206-42e0313d8f0b');
  assert.equal(sound.domain,'linguistics');
  assert.equal(sound.source,'psychology-2e');
  const [donor]=concepts.exact('donor impurity'), [acceptor]=concepts.exact('acceptor impurity');
  assert.match(donor.definition,/supply an electron/);
  assert.match(acceptor.definition,/leaving a mobile hole/);
  const parents=id=>nodes.get(id).requires.map(k=>nodes.get(k).term);
  assert.ok(parents(acceptor.id).includes('hole'));
  assert.ok(parents(donor.id).includes('conduction band'));
  assert.deepEqual(parents(concepts.exact('p-n junction')[0].id),['n-type semiconductor','p-type semiconductor']);
  const routes=require('../lib/routes');
  assert.ok(routes.markdown(db,routes.plan(db,donor.id)).includes(donor.correction.evidence));
});
