'use strict';

// The Eurostat classification and HKO's editorial choices have different owners.
// This checker never rewrites an example, a date or the approved source snapshot.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file));
const source='https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/codelist/ESTAT/ISCEDF13?format=TSV&lang=en';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const ordered=obj=>Object.entries(obj).sort(([a],[b])=>a.localeCompare(b,'en'));
const present=s=>typeof s==='string' && !!s.trim() && !/[\n\r|]/.test(s);
function classification(bytes){
  const all=new Map(),broad={},fields={};
  for(const line of new TextDecoder('utf-8',{fatal:true}).decode(bytes).trimEnd().split(/\r?\n/)){
    const parts=line.split('\t');
    const [key,name]=parts;
    assert(parts.length===2 && key && present(name),'Invalid ISCED-F response, expected TSV');
    assert(!all.has(key),'Duplicate Eurostat code '+key);
    all.set(key,name);
    if(/^F\d{2}$/.test(key))broad[key.slice(1)]=name;
    if(/^F\d{2}[1-7][1-7]$/.test(key))fields[key.slice(1)]=name;
  }
  assert(all.has('TOTAL') && Object.keys(fields).length && Object.keys(broad).length,
    'No ISCED-F classification in response');
  return {broad,fields};
}
function differences(before,after){
  const diff=[];
  for(const group of ['broad','fields']){
    const a=before[group],b=after[group];
    for(const k of [...new Set([...Object.keys(a),...Object.keys(b)])].sort()){
      if(!Object.hasOwn(a,k))diff.push('Added '+k+' '+b[k]);
      else if(!Object.hasOwn(b,k))diff.push('Removed '+k+' '+a[k]);
      else if(a[k]!==b[k])diff.push('Renamed '+k+' '+a[k]+' → '+b[k]);
    }
  }
  return diff;
}
function compareSource(pinned,fresh){
  const changes=differences(classification(pinned),classification(fresh));
  if(changes.length)throw Error('Eurostat classification changed\n'+changes.join('\n'));
  if(digest(pinned)!==digest(fresh))
    throw Error('Eurostat file changed outside the selected code and label pairs. Inspect the raw diff before repinning.');
  return 'Eurostat matches the pinned codes, labels and SHA-256.';
}
function upstream(){
  // Fixed HTTPS endpoint, bounded request. Never fetch a URL from a proposed edit.
  try{
    return execFileSync('curl',['--disable','--fail','--silent','--show-error','--location',
      '--proto','=https','--max-time','35','--retry','2',source],{maxBuffer:1024*1024,timeout:120000});
  }catch{throw Error('Upstream unverified. Could not retrieve Eurostat ISCED-F. Retry the source check.');}
}
function inspect(db,review=require('../data/field-review.json'),bytes=read('data/isced-f.tsv')){
  assert.equal(review.url,source,'Unexpected classification URL');
  assert.equal(digest(bytes),review.sha256,'Check the pinned Eurostat SHA-256');
  const changes=differences(classification(bytes),{broad:review.broad,
    fields:Object.fromEntries(ordered(review.fields).map(([k,v])=>[k,v.name]))});
  assert(!changes.length,'Reconcile the ISCED-F review with the snapshot\n'+changes.join('\n'));
  assert(/^\d{4}-\d\d-\d\d$/.test(review.reviewedOn) && Number.isFinite(Date.parse(review.reviewedOn)) &&
    new Date(review.reviewedOn).toISOString().slice(0,10)===review.reviewedOn,'Invalid full review date');
  const {concepts,graph,teaching}=db.reference;
  return ordered(review.fields).map(([code,row])=>{
    assert(Object.hasOwn(review.broad,code.slice(0,2)),'Missing broad group for '+code);
    const {name,status,example,next,scope}=row;
    const keys={outside:['name','scope','status'],unmatched:['name','next','status'],
      example:['example','name','next','status']};
    assert(Object.hasOwn(keys,status),'Unexpected status for '+code);
    assert.deepEqual(Object.keys(row).sort(),keys[status],'Unexpected or missing fields for '+code);
    assert(present(status==='outside'?scope:next),'Missing next task or scope for '+code);
    const record={code,name,status,...(scope?{scope}:{next})};
    if(status!=='example')return record;
    const meaning=concepts.byId.get(example),node=graph.nodes.get(example),exercise=teaching.practice.get(example);
    assert(meaning && node,'Missing meaning for '+code+' · '+example);
    assert(exercise?.task && exercise.answer && exercise.transfer?.task && exercise.transfer.answer,
      'Missing worked example or transfer for '+code+' · '+example+'. Replace the anchor or reopen this field.');
    assert(['mapped','foundation'].includes(node.basis),'Unmapped anchor for '+code+' · '+example);
    const {term,domain,title,context,url,definition,readingLanguage,correction}=meaning;
    const {method,task,answer,transfer}=exercise;
    return {...record,example,term,domain,definition,depth:node.depth,check:teaching.checks.has(example),
      prerequisites:node.requires.map(id=>({id,term:graph.nodes.get(id).term})),reason:node.why||node.scope,
      reading:{title,context,url,language:readingLanguage||'en',correction},method,task,answer,transfer};
  });
}
function queue(records){
  return records.filter(r=>r.status!=='outside').sort((a,b)=>
    (a.depth??-1)-(b.depth??-1)||Number(!!a.check)-Number(!!b.check)||a.code.localeCompare(b.code));
}
function checkReport(lines,published){
  const expected=lines.join('\n')+'\n';
  assert(published===expected,'Stale docs/BREADTH.md. Run npm run refresh and review the diff.');
}
function run([command,code,...extra]){
  if(command==='source' && code===undefined){
    const pinned=read('data/isced-f.tsv');
    assert.equal(digest(pinned),require('../data/field-review.json').sha256,'Check pinned source integrity first');
    console.log(compareSource(pinned,upstream()));
    return;
  }
  const db=require('../hko').load(),records=inspect(db);
  if(command==='check' && code===undefined){
    checkReport(require('./breadth').report(db,records),read('docs/BREADTH.md').toString('utf8'));
    const count=status=>records.filter(r=>r.status===status).length;
    console.log(records.length+' education fields · '+count('example')+' worked examples · '+
      count('unmatched')+' unmatched · '+count('outside')+' outside scope. Local snapshot and report agree.');
  }else if(command==='queue' && code===undefined){
    for(const row of queue(records))
      console.log([row.code,row.name,row.example?'Depth '+row.depth:'Unmatched',row.next].join(' · '));
  }else if(command==='show' && /^\d{4}$/.test(code) && !extra.length){
    const record=records.find(r=>r.code===code);
    assert(record,'Unknown education field '+code);
    console.log(JSON.stringify(record,null,2));
  }else throw Error('Use check, source, queue or show CODE');
}
if(require.main===module){
  try{run(process.argv.slice(2));}
  catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={inspect,classification,differences,compareSource,queue,checkReport};
