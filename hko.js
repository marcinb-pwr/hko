#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const {gzipSync} = require('node:zlib');
const Books = require('./lib/books');
const Concepts = require('./lib/concepts');
const Graph = require('./lib/graph');
const Routes = require('./lib/routes');
const path = require('node:path');
const {parseArgs} = require('node:util');
const HKO = require('./lib/core');
const Library = require('./lib/library');
const Learner = require('./lib/profile');
const schema = require('./schema/pack.schema.json');

const here = file => path.join(__dirname, file);
const read = file => fs.readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
const pretty = value => JSON.stringify(value, null, 2);
const help = `HKO · learning paths (Node 20+)

node hko.js serve --model MODEL
node hko.js list
node hko.js methods
node hko.js route tides --type calculate
node hko.js books
node hko.js concepts "gravity"
node hko.js study "violin"
node hko.js route "violin" --level 3 --json
node hko.js route "Amati" --prepare --profile progress.json
node hko.js graph "violin" --json
node hko.js find "ocean tides"
node hko.js read astronomy-2e/m59775
node hko.js next "How do plants generate oxygen?" --level 3 --known water
node hko.js plan "How do plants generate oxygen?" --level 3
node hko.js plan fusion --level 4 --also investing:2 --known ratio,ledger --json
node hko.js outline "How can I negotiate a salary?" --type perform
node hko.js prompt "How do eclipses work?" --context "Explain to a 10-year-old"
node hko.js generate "How do eclipses work?" --model MODEL > eclipse.local.json
node hko.js validate [draft.json]
node hko.js plan charts --pack examples/charts.json
node hko.js build [output.html] [--pack draft.json]
node hko.js audit /path/to/master.json
node hko.js search "photosynthesis" --library /path/to/master.json
node hko.js outline "Why do leaves release oxygen?" --library master.json --topic BIO-PHOTOSYN-007

--type selects a method for an outline or concept application. Use methods to see all choices.
--profile progress.json reads local evidence. --level 1..5 defaults to 3 unless saved. --per-session sets the number of uncredited skills per study session. Repeat --also goal:level to combine goals.
For a concept, route or a matching plan/next uses --level 1..3 (Recall, Distinguish, Apply). --prepare includes optional broader terms. --known accepts source entry IDs.
--library reads an optional legacy master locally. --pack previews a draft.
Only generate and the optional draft and tutor buttons in serve contact an API. It requires OPENAI_API_KEY and an explicit --model.
prompt and generate include up to eight matching old records if you supply --library.`;

let reference;
function load(file, extra, unlinked=false) {
  const packs = fs.readdirSync(here('data/packs')).filter(f => f.endsWith('.json')).sort()
    .map(f => json(here('data/packs/' + f)));
  const topics = file ? Library.project(json(file)) : [];
  const db = HKO.catalog(packs, topics, schema);
  if (!reference) {
    const books = fs.readdirSync(here('data/books')).filter(f=>f.endsWith('.json')).sort()
      .map(f=>json(here('data/books/'+f)));
    const references=fs.readdirSync(here('data/references')).filter(f=>f.endsWith('.json')).sort()
      .map(f=>json(here('data/references/'+f)));
    require('./lib/errata').applyErrata(books,references,json(here('data/errata.json')));
    reference = Books.index(books,db.domains,json(here('data/classification.json')));
    reference.concepts=Concepts.index(reference,references,db.domains,json(here('data/comparisons.json')),
      json(here('data/field-notes.json')));
  }
  if (!unlinked && !reference.graph) {
    const rows=fs.readdirSync(here('data/graph')).filter(f=>f.endsWith('.jsonl')).sort()
      .flatMap(f=>read(here('data/graph/'+f)).trim().split('\n').map(line=>JSON.parse(line)));
    reference.graph=Graph.index(reference,db.domains,rows,json(here('data/bridges.json')));
    reference.teaching=Routes.index({...db,reference},json(here('data/teaching.json')));
  }
  db.reference = reference;
  for (const s of db.skills.values()) for (const id of s.readings || [])
    HKO.assert(reference.sections.has(id),'Unknown reading '+id);
  return extra ? HKO.preview(db,json(extra)) : db;
}

function build(db) {
  const data = JSON.stringify({schema, packs:db.packs, topics:db.topics.size ? [...db.topics.values()] : []})
    .replace(/</g, '\\u003c');
  const files = {'EXPERIMENTS':'lib/experiments.js', 'METHODS':'lib/methods.js', 'STYLE':'web/style.css', 'CORE':'lib/core.js', 'LIBRARY':'lib/library.js', 'PROFILE':'lib/profile.js', 'BOOKS':'lib/books.js', 'CONCEPTS':'lib/concepts.js', 'GRAPH':'lib/graph.js', 'ROUTES':'lib/routes.js', 'CUBE':'lib/cube.js', 'GUIDE':'web/cube.js', 'METHODVIEW':'web/methods.js', 'APP':'web/app.js'};
  const corpus = gzipSync(JSON.stringify({books:db.reference.books,classification:db.reference.classification,
    notes:db.reference.concepts.notes,references:db.reference.concepts.references,comparisons:db.reference.concepts.comparisons,
    teaching:db.reference.teaching.data,graph:[...db.reference.graph.nodes.values()],bridges:db.reference.graph.bridges}),{level:9}).toString('base64');
  return read(here('web/template.html')).replace(/@@([A-Z]+)@@/g, (_,tag) =>
    tag === 'METHODDATA' ? JSON.stringify(HKO.methods.data).replace(/</g,'\\u003c') :
    tag === 'DATA' ? data : tag === 'CORPUS' ? corpus : read(here(files[tag])));
}

async function generate(db, prompt, model, key, request = fetch, expectedMethod) {
  HKO.assert(model && key, 'Set OPENAI_API_KEY and choose --model before generating a paid draft.');
  const response = await request('https://api.openai.com/v1/responses', {
    method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + key},
    signal:AbortSignal.timeout(180000),
    body:JSON.stringify({model, store:false, max_output_tokens:12000, input:prompt, text:{format:{type:'json_object'}}})
  });
  HKO.assert(response.ok, 'Generation failed (HTTP ' + response.status + '). No pack installed.');
  const body = await response.json();
  HKO.assert(body.status === 'completed', 'Generation incomplete. No pack installed.');
  const content = body.output.flatMap(o => o.content || []).filter(c => c.type === 'output_text');
  HKO.assert(content.length, 'No JSON text returned.');
  const pack = JSON.parse(content.map(c => c.text).join(''));
  HKO.assert(!pack.error,'Draft declined. Try a safe educational question.');
  HKO.preview(db, pack);
  HKO.assert(pack.goals.length===1 && pack.goals[0].method,'Generated drafts need one classified goal');
  if(expectedMethod) HKO.assert(pack.goals[0].method===expectedMethod,'The draft changed the requested teaching method.');
  return pack;
}

function resolveGoal(db, query) {
  return HKO.exact(db,query);
}

async function run(args) {
  const {values:v, positionals:[cmd, ...rest]} = parseArgs({args, allowPositionals:true, options:{
    prepare:{type:'boolean'}, level:{type:'string'}, known:{type:'string'}, 'per-session':{type:'string',default:undefined}, also:{type:'string',multiple:true},
    pack:{type:'string'}, profile:{type:'string'}, json:{type:'boolean'}, context:{type:'string'}, library:{type:'string'},
    model:{type:'string'}, topic:{type:'string'}, type:{type:'string'}, help:{type:'boolean'}
  }});
  if (!cmd || v.help || cmd === 'help') return help;
  const query = rest.join(' ').trim();
  if (cmd === 'audit') return pretty(Library.audit(Library.project(json(query))));
  const db = load(v.library, v.pack || (cmd === 'validate' && query));
  if (cmd === 'serve') {
    const {serve} = require('./lib/server');
    const origin=process.env.HKO_SITE_ORIGIN;
    HKO.assert(!origin || (!v.library && !v.pack),'Use the public catalog for a shared web server.');
    return serve({db,html:build(db),model:v.model,key:process.env.OPENAI_API_KEY,generate,
      origin,token:process.env.HKO_ACCESS_TOKEN,maxCalls:Number(process.env.HKO_MAX_CALLS ?? 20)});
  }
  if (cmd === 'validate') {
    const links = [...db.skills.values()].flatMap(s => s.relatedTopics || []);
    if (v.library) for (const id of links) HKO.assert(db.topics.has(id),'Unknown legacy ID ' + id);
    for (const g of db.goals.values()) {
      let size = 0;
      for (let level=1;level<=5;level++) {
        const p = HKO.plan(db,[{id:g.id,level}]);
        HKO.assert(p.steps.length > size, g.id + ': level ' + level + ' adds no new skill');
        size = p.steps.length;
      }
    }
    return pretty({goals:db.goals.size, levels:db.goals.size*5, skills:db.skills.size,
      methods:Object.fromEntries(HKO.methods.ids.map(id=>[id,{
        skills:[...db.skills.values()].filter(s=>s.method===id).length,
        applications:db.reference.teaching.data.practice.filter(e=>[e,...(e.variants||[])].some(item=>item.method===id)).length
      }])),
      teaching:{checks:db.reference.teaching.data.checks.length,checkEntries:db.reference.teaching.checks.size,
        applications:db.reference.teaching.data.practice.reduce((n,e)=>n+1+(e.variants?.length || 0),0),applicationEntries:db.reference.teaching.practice.size,
        skills:db.reference.teaching.data.skills.length,skillEntries:db.reference.teaching.skills.size},
      reference:db.reference.counts, concepts:db.reference.concepts.counts, graph:db.reference.graph.counts, domains:db.domains.size, sources:db.sources.size, legacyReferences:links.length,
      legacyReferencesChecked:Boolean(v.library)});
  }
  if (cmd === 'methods') return v.json?pretty(HKO.methods.data):
    HKO.methods.ids.map(id=>id+' · '+HKO.methods.get(id).label+' · '+HKO.methods.get(id).product).join('\n');
  if (cmd === 'books') return pretty(db.reference.books.map(b=>({
    id:b.slug,domain:b.domain,title:b.title,chapters:b.chapters.length,
    sections:b.chapters.reduce((n,c)=>n+c.sections.length,0)
  })));
  if (cmd === 'list') return [...db.goals.values()].map(g => g.id + ' · ' + g.question).join('\n');
  if (cmd === 'build') {
    const dest = query || 'HKO.html';
    HKO.assert(/\.html$/i.test(dest),'Choose an .html output');
    HKO.assert(query || (!v.library && !v.pack),'Use an explicit output such as preview.local.html for private data.');
    fs.writeFileSync(dest,build(db));
    return 'Built ' + dest;
  }
  HKO.assert(query, 'Supply a question or goal ID. See node hko.js help.');
  HKO.guard(query);
  if(v.type!==undefined) HKO.methods.get(v.type);
  if (cmd === 'concepts' || cmd === 'study' || cmd === 'graph') {
    const index=db.reference.concepts;
    const matches=cmd==='concepts' ? index.search(query,20) : index.exact(query);
    if (cmd==='concepts' || matches.length!==1) {
      if (v.json) return pretty(cmd==='concepts' ? matches : {status:matches.length?'choose':'unmatched',matches});
      const rows=matches.map(r=>r.id+' · '+r.term+' · '+r.path.join(' / ')+' · '+r.title+' / '+r.context).join('\n');
      return (cmd==='study' && matches.length ? 'Choose the intended meaning and use its ID with study.\n' : '')+
        (rows || 'No concept match. Try concepts with a shorter phrase.');
    }
    const id=matches[0].id;
    const node=db.reference.graph.read(id);
    if (cmd==='graph') return v.json ? pretty(node) : [node.term+' · '+node.summary,
      node.path.join(' / '),node.chain.map(id=>index.byId.get(id).term).join(' → '),
      ...(node.scope || node.why?[node.scope || node.why]:[]),
      ...node.links.map(l=>Graph.kinds[l.kind]+' · '+l.term+' · '+l.id+(l.question?' · '+l.question:''))].join('\n');
    const p=v.profile ? Learner.validate(json(v.profile)) : Learner.empty();
    const result=Routes.study(db,p,id,v.type ?? Routes.suggestedMethod(db,id,query)), relations=index.related(id);
    if (v.json) return pretty({...result,relations,node});
    const r=result.entry;
    return ['# '+r.term+' · '+r.context,node.path.join(' / ')+' · '+node.summary, ...result.tasks.map((t,i)=>
      '- ['+(i<result.done?'x':' ')+'] '+t.title+' · '+(t.method?result.method.label+' · ':'')+t.task+' '+t.check+
      (t.transfer?'\n  - New case · '+t.transfer.task+'\n  - '+t.transfer.answer:'')+
      (t.compareWith?[t.compareWith,...(t.compareAlso || [])].map(ref=>
        '\n  - '+ref.term+' · '+ref.definition+' ('+ref.url+')').join(''):'')),
      '',r.definition,...(r.correction?['HKO clarification · '+r.correction.note+' '+r.correction.evidence]:[]),
      r.title+' · '+r.credit+' '+r.url+' · '+r.licenseUrl].join('\n');
  }
  if (cmd === 'find') {
    const rows=db.reference.search(query,12).map(({section,...r})=>r);
    return v.json ? pretty(rows) : rows.map(r=>r.id+' · '+r.chapter+' / '+r.title).join('\n') || 'No reference match';
  }
  if (cmd === 'read') {
    const section=db.reference.sections.get(query);
    HKO.assert(section,'No such book/section ID. Use find first.');
    const book=db.reference.shelves.get(section.book);
    return pretty({...section,attribution:book.rights,license:Books.license,sourceTitle:book.title});
  }
  // A label shared across sources needs an explicit choice of meaning.
  const askForConcept=['plan','next'].includes(cmd) && !resolveGoal(db,query) && !v.topic &&
    Routes.canonical(db,query).length===1;
  if(cmd==='route' || askForConcept) {
    const {entries,exact}=Routes.matches(db,query);
    if(!exact || entries.length!==1) {
      const matches=entries.map(({id,term,path,title,context})=>({id,term,path,title,context}));
      if(v.json) return pretty({status:matches.length?'choose':'unmatched',matches});
      return matches.length?'Choose a meaning by its source ID.\n'+matches.map(x=>
        x.id+' · '+x.term+' · '+x.path.join(' / ')+' · '+x.title+' / '+x.context).join('\n'):
        'No concept match. Try a shorter phrase or use outline for an open question.';
    }
    const p=v.profile ? Learner.validate(json(v.profile)) : Learner.empty(), id=entries[0].id;
    const saved=p.lastPlan?.id===id?p.lastPlan:null;
    HKO.assert(!v.also,'Choose a single concept for a study route.');
    if(v['per-session']) p.perSession=Number(v['per-session']);
    if(v.known) for(const k of v.known.split(',')) {
      HKO.assert(db.reference.graph.nodes.has(k),'Unknown concept '+k);
      (p.study ||= {})[k]=Math.max(1,p.study[k] || 0);
      if(p.reviewTerms) delete p.reviewTerms[k];
    }
    const route=Routes.plan(db,id,p,{level:Number(v.level ?? saved?.level ?? 3),prepare:v.prepare ?? saved?.prepare,method:v.type ?? Routes.suggestedMethod(db,id,query) ?? saved?.method});
    if(cmd==='next') {
      const a=route.recommendation;
      return v.json?pretty(a):a?[a.term+' · '+a.title,a.why,...(a.method?[a.method.label,a.method.product]:[]),a.task,a.check,...(a.transfer?[a.transfer.task,a.transfer.answer]:[]),a.url].join('\n\n'):'Your selected outcome is complete.';
    }
    return v.json?pretty(route):Routes.markdown(db,route);
  }
  if (cmd === 'plan' || cmd === 'next') {
    const goal = resolveGoal(db,query);
    if (!goal || (v.type && v.type!==goal.method)) {
      const o = Library.outline(db,query,v.topic,v.type);
      const matches=db.reference.search(query,4);
      const readings=matches.map(({section,...r})=>r);
      const entries=Routes.matches(db,query).entries;
      const recommendation=db.reference.recommend(query,matches);
      const concepts=entries.map(({id,term,title,context})=>({id,term,title,context}));
      const r=recommendation;
      const start=r ? '## Suggested exercise · OpenStax / '+r.book+' / '+r.title+'\n\n'+r.why+'\n\n'+r.task+
        '\n\nOpen the section with \x60node hko.js read '+r.id+'\x60.' :
        'No close exercise found. Name one specific outcome and a subject, or use prompt to draft a path.';
      const list=concepts.length ? '\n\n## Study a concept\n\n'+concepts.map(c=>
        '- '+c.term+' · '+c.title+' / '+c.context+' · '+ '\x60node hko.js study '+c.id+'\x60').join('\n') : '';
      let suggested=recommendation, intro=start;
      if (!recommendation && entries.length && db.reference.concepts.exact(query).length) {
        intro='Choose a meaning to practice from its source.';
        if (entries.length===1) {
          const p=v.profile ? Learner.validate(json(v.profile)) : Learner.empty();
          const s=db.reference.concepts.study(entries[0].id,p);
          suggested=s.next ? {kind:'concept',id:s.entry.id,title:s.entry.term,task:s.next.task,url:s.entry.url} : null;
          intro=s.next ? s.next.task : 'You have completed this concept check.';
        }
      }
      if (cmd==='next') return v.json ? pretty(suggested) : intro+list;
      return v.json ? pretty({status:'outline', ...o,readings,concepts,recommendation:suggested}) :
        (goal?'A different outcome was selected. Showing its practice outline.':'No authored path matched.')+'\n\n' + intro + list + '\n\n' + Library.worksheet(o) +
        (readings.length ? '\n## Possible reading in the local library\n\n'+readings.map(r=>
          '- ['+r.title+']('+r.url+') · \x60node hko.js read '+r.id+'\x60').join('\n') : '');
    }
    const profile = v.profile ? Learner.validate(json(v.profile)) : Learner.empty();
    if (v['per-session']) profile.perSession = Number(v['per-session']);
    if (v.known) for (const id of v.known.split(',')) {
      HKO.assert(db.skills.has(id),'Unknown skill ' + id);
      Learner.record(profile,id,'passed');
    }
    const selections = [{id:goal.id,level:Number(v.level ?? profile.levels[goal.id] ?? 3)}, ...(v.also || []).map(x => {
      const [id,level] = x.split(':');
      return {id, level:Number(level)};
    })];
    const p = Learner.curriculum(db,selections,profile);
    if (cmd==='next') {
      const r=p.recommendation;
      if (v.json) return pretty(r);
      if (!r) return 'All skills for the selected goals are covered.';
      return [r.title,r.why,...HKO.methods.skillLines(db.skills.get(r.id)),r.task,'Check your work · '+db.skills.get(r.id).passCriterion].join('\n\n');
    }
    return v.json ? pretty(p) : HKO.markdown(db,p,profile.evidence);
  }
  if (cmd === 'outline') {
    const o = Library.outline(db,query,v.topic,v.type);
    return v.json ? pretty(o) : Library.worksheet(o);
  }
  const candidates = db.topics.size ? Library.index([...db.topics.values()])(query) : [];
  if (cmd === 'search') return pretty({goals:HKO.matches(db,query).map(h => h.goal.id), candidates});
  if (cmd === 'prompt' || cmd === 'generate') {
    const prompt = Library.brief(db, query, candidates, v.context, v.type);
    return cmd === 'prompt' ? prompt : pretty(await generate(db,prompt,v.model,process.env.OPENAI_API_KEY,fetch,Library.selection(db,query,v.type).id));
  }
  throw Error('Unknown command. See node hko.js help.');
}
if (require.main === module) {
  run(process.argv.slice(2)).then(console.log, error => { console.error(error.message); process.exitCode = 1; });
}
module.exports = {run, load, resolveGoal, build, generate};
