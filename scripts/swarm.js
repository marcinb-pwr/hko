'use strict';

// Local evidence for the host session. No model calls, writes or learner records.
const fs=require('node:fs');
const {parseArgs}=require('node:util');
const {load}=require('../hko');
const core=require('../lib/core');
const {assert,methods,guard}=core;
const Library=require('../lib/library');
const Routes=require('../lib/routes');
const {topOf}=require('./connect');
const {check,blind}=require('./proposal');

function candidate(r) {
  const {id,term,domain,path,title,context,definition,url}=r;
  return {id,term,domain,path,title,context,definition,url,...(r.correction?{correction:r.correction}:{})};
}

// A matching path can have a narrower scope than the term used to find it.
function brief(db,query,type) {
  assert(typeof query==='string' && query.trim() && query.length<=500,'Supply a short topic or question (up to 500 characters).');
  guard(query);
  const {concepts,graph,teaching}=db.reference;
  const goal=core.exact(db,query), exact=Routes.canonical(db,query);
  const choice=Library.selection(db,query,type);
  if(goal && choice.id===goal.method) {
    const {steps}=core.plan(db,[{id:goal.id,level:5}]);
    const sources=new Set(steps.flatMap(s=>s.skill.sources));
    return {status:'goal',goal,choice,
      skills:steps.map(({skill:s,deps})=>({id:s.id,title:s.title,domain:s.domain,method:s.method,
        requires:deps,depth:s.depth,sources:s.sources})),
      sources:[...sources].map(k=>db.sources.get(k)),otherMeanings:exact.map(candidate)};
  }
  if(exact.length>1) return {status:'choose',choice,meanings:exact.map(candidate)};
  if(exact.length===1 && !goal) {
    const r=exact[0], n=graph.read(r.id);
    // Keep an explicit action even when this particular lesson is missing.
    const suggested=choice.basis==='default'?concepts.preferred(r.id):choice.id;
    const available=[...(teaching.applications.get(r.id)?.keys() || [])];
    const describe=id=>candidate(concepts.byId.get(id));
    return {status:'concept',source:r,
      choice:choice.basis==='default'?{id:suggested,basis:available.length?'practice':'fallback'}:choice,
      method:methods.guide(suggested),available,worked:available.includes(suggested),
      quickCheck:teaching.checks.get(r.id)?.id || null,
      graph:{depth:n.depth,basis:n.basis,scope:n.scope,why:n.why,
        requires:n.requires.map(describe),optional:n.suggested.map(describe),
        explore:n.links.filter(l=>!n.requires.includes(l.id) && !n.suggested.includes(l.id)).slice(0,6)}};
  }
  const {entries}=Routes.matches(db,query);
  return {status:'open',choice,method:methods.guide(choice.id),
    candidates:entries.map(candidate),possibleGoals:core.matches(db,query).slice(0,3)
      .map(({goal:g})=>({id:g.id,question:g.question,scope:g.scope,method:g.method})),
    possibleReadings:db.reference.search(query,4).map(({id,title,url})=>({id,title,url})),
    outline:Library.outline(db,query,undefined,choice.id).tasks};
}

// Rank direct use in explicit prerequisites. A mention or an optional category
// never increases this count. Field selection includes its entire subtree.
function gaps(db,{field,limit=8}={}) {
  assert(Number.isInteger(limit) && limit>0 && limit<=50,'Choose a limit from 1 to 50.');
  assert(field===undefined || db.domains.has(field),'Unknown HKO field ID. See data/packs/fields.json.');
  const {graph,teaching}=db.reference, uses=new Map();
  for(const n of graph.nodes.values()) for(const id of n.requires) {
    if(!uses.has(id)) uses.set(id,[]);
    uses.get(id).push(n);
  }
  function inField(id) {
    if(field===undefined) return true;
    for(let d=db.domains.get(id);d;d=db.domains.get(d.parent)) if(d.id===field) return true;
    return false;
  }
  const rows=[];
  for(const n of graph.nodes.values()) {
    if(n.basis!=='mapped' || teaching.practice.has(n.id) || !inField(n.domain)) continue;
    const users=uses.get(n.id) || [], family=topOf(db,n.domain);
    rows.push({id:n.id,term:n.term,domain:n.domain,depth:n.depth,
      dependents:users.length,crossFamily:users.filter(x=>topOf(db,x.domain)!==family).length,
      examples:users.slice(0,3).map(x=>x.id)});
  }
  rows.sort((a,b)=>b.dependents-a.dependents || b.crossFamily-a.crossFamily || a.id.localeCompare(b.id,'en'));
  return {field:field ?? null,total:rows.length,missingPractice:rows.slice(0,limit)};
}

const usage=`node scripts/swarm.js brief [--type calculate] -- "average speed"
node scripts/swarm.js gaps [--field science] [--limit 5]
node scripts/swarm.js check examples/average-speed.json
node scripts/swarm.js blind examples/average-speed.json`;

function run(args) {
  const {positionals:[cmd,...rest],values:v}=parseArgs({args,allowPositionals:true,options:{
    type:{type:'string'},field:{type:'string'},limit:{type:'string'},help:{type:'boolean'}
  }});
  if(!cmd || v.help || cmd==='help') return usage;
  const flags=Object.keys(v);
  if(cmd==='brief' && flags.every(x=>x==='type')) return brief(load(),rest.join(' ').trim(),v.type);
  if(cmd==='gaps' && !rest.length && !flags.includes('type'))
    return gaps(load(),{field:v.field,limit:v.limit===undefined?undefined:Number(v.limit)});
  assert(['blind','check'].includes(cmd) && !flags.length && rest.length===1,usage);
  const draft=JSON.parse(fs.readFileSync(rest[0],'utf8'));
  const result=check(load(),draft);
  return cmd==='blind'?blind(draft):result;
}
if(require.main===module) {
  try {
    const value=run(process.argv.slice(2));
    console.log(typeof value==='string'?value:JSON.stringify(value,null,2));
  } catch(e) { console.error(e.message); process.exitCode=1; }
}
module.exports={brief,gaps,run};
