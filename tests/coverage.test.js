'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Coverage=require('../lib/coverage');
const {normalize}=require('../lib/core');
const {load}=require('../hko');
const {report}=require('../scripts/breadth');
const db=load(), {concepts,graph,teaching}=db.reference;
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const index=JSON.parse(read('index.html').match(/<script id="index" type="application\/json">(.*?)<\/script>/)[1]);
const {groups,counts,matches}=Coverage.analyze(index.parents,graph.nodes.values(),teaching.practice,teaching.checks);

test('the atlas partitions every meaning once and preserves definitions filed directly on parents',()=>{
  assert.equal(groups.size,db.domains.size+1);
  assert.equal(groups.get('all').rows.length,graph.nodes.size);
  assert.equal(new Set(groups.get('all').rows.map(n=>normalize(n.term))).size,concepts.counts.labels);
  assert.deepEqual(new Set(index.checks),new Set(teaching.checks.keys()));
  for(const [id,g] of groups){
    if(id!=='all')assert.equal(index.parents[id],db.domains.get(id).parent||'all');
    assert.equal(g.direct.length+g.children.reduce((sum,k)=>sum+groups.get(k).rows.length,0),g.rows.length,id);
    const c=counts(g.rows);
    assert.equal(Object.keys(Coverage.bands).reduce((s,k)=>s+c[k],0),c.all);
    for(const k of Object.keys(c))assert.equal(g.rows.filter(n=>matches(n,k)).length,c[k],id+' '+k);
    if(!g.children.length)assert.ok(g.rows.some(n=>n.basis==='mapped'&&n.depth>=2&&teaching.practice.get(n.id)?.transfer),id);
  }
  for(const basis of ['estimate','minimum'])assert.equal(Coverage.band({basis,depth:9}),'estimate');
  assert.equal(Coverage.band({basis:'unknown',depth:null}),'unknown');
  assert.equal(report(db).join('\n')+'\n',read('docs/BREADTH.md'));
});

test('each cross-cultural case has context, an existing meaning and two worked tasks',()=>{
  const world=require('../data/world.json');
  assert.deepEqual(index.world,world);
  assert.equal(world.explanationLanguage,'en');
  const ids=new Set();
  for(const q of world.inquiries){
    assert.ok(q.question && q.compare && q.cases.length>1 && !ids.has(q.id));
    ids.add(q.id);
    for(const c of q.cases){
      assert.ok(c.period && c.context && c.focus && concepts.byId.has(c.concept));
      const task=teaching.practice.get(c.concept);
      assert.ok(task?.answer && task.transfer.answer && task.task!==task.transfer.task,c.concept);
    }
  }
  for(const term of ['chinampas','chasquis','quipu']){
    const entries=concepts.exact(term);
    assert.ok(entries.length && entries.every(n=>n.domain!=='american-history'));
  }
  const plots=concepts.exact('chinampas');
  assert.ok(plots.find(n=>n.domain==='farming').correction.evidence.includes('fao.org'));
  assert.ok(plots.some(n=>n.domain==='anthropology'&&!n.correction));
});

test('WALS codes resolve to separate observations and graph activities',()=>{
  const data=require('../data/languages.json');
  const features=new Map(Object.entries(data.features));
  const seen=new Set(),areas=new Set();
  let total=0;
  for(const [id,lang] of Object.entries(data.languages)){
    areas.add(lang.area);
    assert.match(id,/^[a-z0-9]+$/);
    assert.ok(lang.name && lang.area && Object.keys(lang.values).length);
    for(const [key,[value,source]] of Object.entries(lang.values)){
      const f=features.get(key);
      assert.ok(f?.codes[value] && f.author && f.title);
      assert.equal(typeof source,'string');
      assert.equal(index.languageFeatures[f.concept],key);
      assert.ok(teaching.practice.has(f.concept));
      seen.add(key);
      total++;
    }
  }
  assert.equal(seen.size,10);
  assert.equal(areas.size,6);
  assert.equal(Object.keys(data.languages).length,1988);
  assert.equal(total,8477);
  const code=(id,f)=>data.features[f].codes[data.languages[id].values[f][0]];
  assert.equal(code('swa','81A'),'SVO');
  assert.equal(code('jpn','81A'),'SOV');
  assert.equal(code('ipi','139A'),'One');
  assert.equal(code('ipk','139A'),'None');
  assert.equal(data.languages.swa.values['139A'],undefined);
  assert.equal(concepts.counts.definitions,db.reference.counts.concepts+
    concepts.references.reduce((n,r)=>n+r.entries.length,0)+concepts.notes.entries.length);
});

test('each external education field is explicitly reviewed with an anchor, a gap or a scope decision',()=>{
  const {fields,broad}=require('../data/field-review.json');
  assert.equal(Object.keys(fields).length,80);
  for(const [code,row] of Object.entries(fields)){
    assert.match(code,/^\d\d[1-7][1-7]$/);
    assert.ok(broad[code.slice(0,2)] && row.name);
    assert.ok(['example','unmatched','outside'].includes(row.status));
    assert.equal(row.status==='example',!!row.example);
    if(row.example)assert.ok(concepts.byId.has(row.example),code);
    assert.ok(row.status==='outside'?row.scope:row.next);
  }
});
