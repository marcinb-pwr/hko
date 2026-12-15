#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const {gzipSync} = require('node:zlib');
const Books = require('./lib/books');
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
node hko.js books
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

--profile progress.json reads local evidence. --level 1..5 defaults to 3 unless saved. --per-session sets the number of uncredited skills per study session. Repeat --also goal:level to combine goals.
--library reads an optional legacy master locally. --pack previews a draft.
Only generate and the optional draft button in serve contact an API. It requires OPENAI_API_KEY and an explicit --model.
prompt and generate include up to eight matching old records if you supply --library.`;

let reference;
function load(file, extra) {
  const packs = fs.readdirSync(here('data/packs')).filter(f => f.endsWith('.json')).sort()
    .map(f => json(here('data/packs/' + f)));
  const topics = file ? Library.project(json(file)) : [];
  const db = HKO.catalog(packs, topics, schema);
  if (!reference) {
    const books = fs.readdirSync(here('data/books')).filter(f=>f.endsWith('.json')).sort()
      .map(f=>json(here('data/books/'+f)));
    reference = Books.index(books,db.domains);
  }
  db.reference = reference;
  for (const s of db.skills.values()) for (const id of s.readings || [])
    HKO.assert(reference.sections.has(id),'Unknown reading '+id);
  return extra ? HKO.preview(db,json(extra)) : db;
}

function build(db) {
  const data = JSON.stringify({schema, packs:db.packs, topics:db.topics.size ? [...db.topics.values()] : []})
    .replace(/</g, '\\u003c');
  const files = {'STYLE':'web/style.css', 'CORE':'lib/core.js', 'LIBRARY':'lib/library.js', 'PROFILE':'lib/profile.js', 'BOOKS':'lib/books.js', 'APP':'web/app.js'};
  const corpus = gzipSync(JSON.stringify(db.reference.books),{level:9}).toString('base64');
  return read(here('web/template.html')).replace(/@@([A-Z]+)@@/g, (_,tag) =>
    tag === 'DATA' ? data : tag === 'CORPUS' ? corpus : read(here(files[tag])));
}

async function generate(db, prompt, model, key, request = fetch) {
  HKO.assert(model && key, 'Set OPENAI_API_KEY and choose --model before generating a paid draft.');
  const response = await request('https://api.openai.com/v1/responses', {
    method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + key},
    signal:AbortSignal.timeout(180000),
    body:JSON.stringify({model, store:false, input:prompt, text:{format:{type:'json_object'}}})
  });
  HKO.assert(response.ok, 'Generation failed (HTTP ' + response.status + '). No pack installed.');
  const body = await response.json();
  HKO.assert(body.status === 'completed', 'Generation incomplete. No pack installed.');
  const content = body.output.flatMap(o => o.content || []).filter(c => c.type === 'output_text');
  HKO.assert(content.length, 'No JSON text returned.');
  const pack = JSON.parse(content.map(c => c.text).join(''));
  HKO.assert(!pack.error,'Draft declined. Try a safe educational question.');
  HKO.preview(db, pack);
  return pack;
}

function resolveGoal(db, query) {
  return HKO.exact(db,query);
}

async function run(args) {
  const {values:v, positionals:[cmd, ...rest]} = parseArgs({args, allowPositionals:true, options:{
    level:{type:'string'}, known:{type:'string'}, 'per-session':{type:'string',default:undefined}, also:{type:'string',multiple:true},
    pack:{type:'string'}, profile:{type:'string'}, json:{type:'boolean'}, context:{type:'string'}, library:{type:'string'},
    model:{type:'string'}, topic:{type:'string'}, type:{type:'string'}, help:{type:'boolean'}
  }});
  if (!cmd || v.help || cmd === 'help') return help;
  const query = rest.join(' ').trim();
  if (cmd === 'audit') return pretty(Library.audit(Library.project(json(query))));
  const db = load(v.library, v.pack || (cmd === 'validate' && query));
  if (cmd === 'serve') {
    const {serve} = require('./lib/server');
    return serve({db,html:build(db),model:v.model,key:process.env.OPENAI_API_KEY,generate});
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
      reference:db.reference.counts, domains:db.domains.size, sources:db.sources.size, legacyReferences:links.length,
      legacyReferencesChecked:Boolean(v.library)});
  }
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
  if (cmd === 'plan' || cmd === 'next') {
    const goal = resolveGoal(db,query);
    if (!goal) {
      const o = Library.outline(db,query,v.topic,v.type);
      const matches=db.reference.search(query,4);
      const readings=matches.map(({section,...r})=>r);
      const recommendation=db.reference.recommend(query,matches);
      const r=recommendation;
      const start=r ? '## Suggested exercise · OpenStax / '+r.book+' / '+r.title+'\n\n'+r.why+'\n\n'+r.task+
        '\n\nOpen the section with \x60node hko.js read '+r.id+'\x60.' :
        'No close exercise found. Name one specific outcome and a subject, or use prompt to draft a path.';
      if (cmd==='next') return v.json ? pretty(recommendation) : start;
      return v.json ? pretty({status:'outline', ...o,readings,recommendation}) :
        'No authored path matched.\n\n' + start + '\n\n' + Library.worksheet(o) +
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
      return [r.title,r.why,r.task,'Check your work · '+db.skills.get(r.id).passCriterion].join('\n\n');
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
    return cmd === 'prompt' ? prompt : pretty(await generate(db,prompt,v.model,process.env.OPENAI_API_KEY));
  }
  throw Error('Unknown command. See node hko.js help.');
}
if (require.main === module) {
  run(process.argv.slice(2)).then(console.log, error => { console.error(error.message); process.exitCode = 1; });
}
module.exports = {run, load, resolveGoal, build, generate};
