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
  const provisional=[...nodes.values()].find(x=>x.basis==='minimum' && x.depth===1);
  assert.ok(provisional.suggested.some(k=>nodes.get(k).depth===null));
  assert.equal(provisional.requires.length,0);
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
