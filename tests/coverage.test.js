'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Coverage=require('../lib/coverage');
const {normalize}=require('../lib/core');
const {load}=require('../hko');
const {report}=require('../scripts/breadth');
const {inspect,classification,compareSource,queue,checkReport}=require('../scripts/field-review');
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
  const pinned=classification(readBytes());
  assert.deepEqual(broad,pinned.broad);
  assert.deepEqual(Object.keys(fields).sort(),Object.keys(pinned.fields).sort());
  for(const [code,row] of Object.entries(fields)){
    assert.match(code,/^\d\d[1-7][1-7]$/);
    assert.ok(broad[code.slice(0,2)] && row.name);
    assert.ok(['example','unmatched','outside'].includes(row.status));
    assert.equal(row.status==='example',!!row.example);
    if(row.example)assert.ok(concepts.byId.has(row.example),code);
    assert.ok(row.status==='outside'?row.scope:row.next);
  }
});

function readBytes(){return fs.readFileSync(path.join(__dirname,'..','data','isced-f.tsv'));}
function fields(){return structuredClone(require('../data/field-review.json'));}

test('the external review uses live lesson data and links every example to the selected method',()=>{
  const records=inspect(db),text=read('docs/BREADTH.md').split('## External review\n')[1];
  assert.ok(text.includes(fields().reviewedOn));
  assert.equal(records.find(r=>r.code==='1031').status,'outside');
  assert.equal(records.find(r=>r.code==='0811').reading.correction.evidence.includes('fao.org'),true);
  assert.equal(records.find(r=>r.code==='0831').reading.language,'es');
  const links=text.split('\n').filter(line=>/^\| \d{4} \|/.test(line));
  assert.equal(links.length,records.length);
  for(const row of records){
    const link=links.find(line=>line.startsWith('| '+row.code+' |'));
    assert.ok(link?.includes(row.name));
    if(row.status!=='example'){
      assert.ok(!link.includes('#plan='));
      continue;
    }
    const node=graph.nodes.get(row.example);
    assert.ok(link.includes('#node='+row.example+')')&&link.includes(' | '+node.depth+' | '));
    assert.ok(link.includes('#plan='+row.example+'&method='+row.method+')'));
    assert.ok(teaching.applications.get(row.example).get(row.method).transfer.answer);
    assert.ok(row.answer && row.definition && row.transfer.answer && row.reason);
  }
  checkReport(report(db),read('docs/BREADTH.md'));
  assert.throws(()=>checkReport(report(db),text.replace('0831','0832')),/Stale docs/);
});

test('same-count changes, malformed downloads and unreviewed digest changes are visible',()=>{
  const bytes=readBytes(),tsv=bytes.toString('utf8');
  assert.match(compareSource(bytes,bytes),/matches/);
  const buffer=s=>Buffer.from(s);
  assert.throws(()=>compareSource(bytes,buffer(tsv.replace('F0831\t','F0832\t'))),/Added 0832/);
  assert.throws(()=>compareSource(bytes,buffer(tsv.replace('F0831\t','F0831\tRevised '))),/Renamed 0831/);
  assert.throws(()=>compareSource(bytes,buffer(tsv+'\n')),/outside the selected/);
  assert.throws(()=>classification(buffer('temporarily unavailable')),/Invalid ISCED/);
  assert.throws(()=>classification(buffer(tsv.trimEnd()+'\nF0831\tDuplicate')),/Duplicate/);
  const changed=fields();
  changed.fields['0831'].name='Unreviewed replacement';
  assert.throws(()=>inspect(db,changed),/Renamed 0831/);
  assert.throws(()=>inspect(db,fields(),buffer(tsv+'\n')),/SHA-256/);
});

test('a missing or unworked meaning cannot silently count as a reviewed example',()=>{
  const data=fields(),row=data.fields['0831'];
  row.example='hko-missing';
  assert.throws(()=>inspect(db,data),/Missing meaning for 0831/);
  row.example=[...graph.nodes.values()].find(n=>!teaching.practice.has(n.id)).id;
  assert.throws(()=>inspect(db,data),/Missing worked example or transfer for 0831/);
  row.status='unmatched';
  assert.throws(()=>inspect(db,data),/fields for 0831/);
  delete row.example;
  const todo=queue(inspect(db,data));
  assert.ok(todo.some(r=>r.code==='0831'&&r.status==='unmatched'));
  assert.equal(todo[0].status,'unmatched');
  assert.ok(!todo.some(r=>r.code==='1031'));
  row.next=' ';
  assert.throws(()=>inspect(db,data),/Missing next task/);
});

test('the history of exchange is independent of trade as a skilled occupation',()=>{
  const craft='oewn-00607485-n',commerce='introduction-business-m67729-ab27b729d9cc';
  const silk=concepts.exact('Silk Roads').find(r=>r.domain==='exchange');
  assert.ok(graph.nodes.get(silk.id).requires.includes(commerce));
  assert.ok(graph.nodes.get('oewn-00608890-n').requires.includes(craft));
  for(const n of graph.nodes.values())if(n.domain==='exchange')assert.ok(!n.requires.includes(craft),n.term);
});

