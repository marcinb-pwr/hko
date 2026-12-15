'use strict';
// Generate the human-readable provenance and coverage reports from the shipped graph.
const fs=require('node:fs');
const path=require('node:path');
const Books=require('../lib/books');
const {load}=require('../hko');
const db=load();
const write=(name,lines)=>fs.writeFileSync(path.join(__dirname,'..','docs',name),lines.join('\n')+'\n');
const {counts,books,concepts}=db.reference;
const stats=concepts.counts;
fs.writeFileSync(path.join(__dirname,'..','data','concepts.jsonl'),concepts.directory());
const sources=[
  '# Library sources and attribution','',
  'Selected material from **OpenStax, Rice University and the credited authors of each book**. '+
  'The text in [data/books](../data/books) and its embedded copy in HKO.html are adapted from the specific revisions listed below under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). '+
  'The license applies to these excerpts. This notice does not apply a blanket license to the software or other contributions. OpenStax has not endorsed this project.','',
  'Each book links to its local records. The other links lead to its original author credits, source tree and license at the pinned revision. These revisions predate changes to some live textbook licenses. Do not assume a current web edition has the same terms.','',
  '| Book | Chapters | Sections | Definitions | Objectives | Answered questions | Credits and source |',
  '|---|---:|---:|---:|---:|---:|---|'
];
for(const b of books) {
  const sections=b.chapters.flatMap(ch=>ch.sections),count=k=>sections.reduce((n,s)=>n+s[k].length,0);
  const url='https://github.com/'+b.repository;
  sources.push('| ['+b.title+'](../data/books/'+b.slug+'.json) | '+[b.chapters.length,sections.length,count('concepts'),count('objectives'),count('checks')].join(' | ')+
    ' | [Authors]('+Books.source(b,b.creditsModule)+') · ['+b.date+']('+url+'/tree/'+b.commit+') · [License]('+url+'/blob/'+b.commit+'/LICENSE) |');
}
sources.push('| **Total** | '+[counts.chapters,counts.sections,counts.concepts,counts.objectives,counts.checks].join(' | ')+' | |','',
  '## What changed','',
  'HKO selects chapters, headings, objectives, glossary definitions, summaries or short explanatory paragraphs, and some exercises with answers. It normalizes spacing and strips markup, omits figures, tables, formulas, footnotes and some sensitive material, and converts letter answers into zero-based indices. A summary may be a single paragraph or bullet. '+
  'These are extracts. A missing qualifier or context can change the meaning. The original book and module remain the authority for checking an excerpt. Repeated terms retain their separate meanings and source locations.','',
  '## Corrections and clarifications','',
  'The [correction records](../data/errata.json) follow a [schema](../schema/errata.schema.json) and preserve the original wording, a replacement, a reason and a link to the relevant evidence. HKO applies each correction before building the study materials and graph. The raw imports remain unchanged. A change to an original definition stops the build until the correction is checked again.','',
  '| Meaning | Imported source | HKO clarification | Evidence |',
  '|---|---|---|---|',
  ...[...concepts.byId.values()].filter(r=>r.correction).map(r=>
    '| '+r.term+' | ['+r.title+']('+r.url+') | '+r.correction.note+' | [Read]('+r.correction.evidence+') |'),'',
  '## Reproduce the selection','',
  'Use [the lock file](../scripts/books.lock.json) to check out each repository at its recorded commit. Put the files under a local source directory with the prefix openstax/osbooks- removed from each folder name. The two history volumes share one checkout. For example, the astronomy collection should be at SOURCE_DIR/astronomy/collections/astronomy-2e.collection.xml.','',
  '```sh','python3 scripts/import_books.py SOURCE_DIR regenerated.local.books',
  'diff -qr data/books regenerated.local.books','npm run refresh','node --test','```','',
  'Use Python 3.10+ and Node 20+. The importer reads local XML and checks both the repository license header and the collection license. Verify the commit of each checkout separately. Never silently refresh to a new license or overwrite a reviewed source. The program has no network dependency.');
sources.push('','## Additional references','',
  'The [supplemental records](../data/references/) use a separate [schema](../schema/reference.schema.json). Each definition links back to a source entry. The authors and organizations listed below have not reviewed or endorsed HKO.','');
for (const r of concepts.references) {
  sources.push('### '+r.title,'',r.credit+' '+r.entries.length+' definitions. [Original]('+r.source+') · [Reuse terms]('+r.licenseUrl+').','');
}
sources.push('Open English Wordnet is a lexical reference. The broader-term links are its direct hypernyms, filtered to selected noun families. Cite John P. McCrae, Alexandre Rademaker, Francis Bond, Ewa Rudnicka and Christiane Fellbaum, [English WordNet 2019](https://aclanthology.org/2019.gwc-1.31/). The 2026 distribution supplies the senses here. The selection preserves up to three alternate names per entry. See the [original license and attribution](https://github.com/globalwordnet/english-wordnet).','',
  'The energy glossary has US-specific definitions, including regulatory and historical ones. The selected paragraphs retain the original wording, with markup removed and whitespace normalized. Material with external links and incomplete entries is excluded. The source does not give a single publication date for these entries.','',
  'The [importer](../scripts/import_references.py) expects the Wordnet XML gzip download saved as SOURCE_DIR/oewn.xml.gz and the 26 [EIA glossary pages](https://www.eia.gov/tools/glossary/index.php?id=A) with the id parameter from A to Z saved under SOURCE_DIR/eia/A.html through Z.html. The [source lock](../scripts/references.lock.json) pins the raw SHA-256 digests. A changed live page requires inspection before refreshing its recorded hash. All study features work using the committed records without fetching any pages.','',
  '```sh','python3 -B scripts/import_references.py SOURCE_DIR regenerated.local.references','diff -qr data/references regenerated.local.references','npm run refresh','node --test','```');
sources.push('','## Field notes','',
  'The '+concepts.notes.entries.length+' [original HKO explanations](../data/field-notes.json) form one editorial collection. Their links point to background reading. The examples, prerequisites and exercises are HKO judgments. A linked reading does not imply review, endorsement or independent confirmation. The licenses on imported extracts do not extend to these notes.','',
  'The language tag identifies the background reading. Explanations and activities are in English.','',
  ...Object.values(concepts.notes.readings).map(s=>'- '+s.language+' · ['+s.title+']('+s.url+')'));
const languages=require('../data/languages.json');
sources.push('','## Language comparisons','',
  'Dryer, Matthew S. & Haspelmath, Martin (eds.) 2013. [The World Atlas of Language Structures Online](https://wals.info/). Leipzig, Max Planck Institute for Evolutionary Anthropology. [CLDF release '+languages.release+'](https://doi.org/'+languages.doi+') · [Pinned source]('+languages.source+') · [CC BY 4.0]('+languages.license+').','',
  'The [comparison data](../data/languages.json) select ten features and keep the WALS variety names and macroareas as published. An entry can be a particular variety. Names reflect the source edition, including historical terms. Geographical labels are broad groupings for this dataset. They are unsuitable for assigning identities to people.','',
  'Each feature links to a teaching concept, chapter author and code key. Each variety retains its WALS ID, label, area, Glottocode where supplied and recorded values. Each value array contains the code, the original bibliographic keys if supplied, and an optional comment. The WALS value link joins the feature ID and variety ID with a hyphen. The [source bibliography]('+languages.source.replace('/tree/','/blob/')+'/cldf/sources.bib) resolves the keys. The underlying data may use working categories or omit references for some entries.','',
  'A missing value may reflect scope, applicability or missing evidence. Read each chapter’s sampling and coding rules. The signed-language feature uses its own sample. Counts of observations are separate from dictionary definitions and do not estimate numbers of speakers.','',
  ...Object.entries(languages.features).map(([k,f])=>'- '+f.author+' · ['+k+' '+f.title+'](https://wals.info/chapter/'+k.slice(0,-1)+')'),
  '','To reproduce from the pinned checkout, use the exact CSV bytes including line endings. The importer verifies each SHA-256 digest and needs only the Python standard library.','',
  '```sh','python3 -B scripts/import_languages.py PATH_TO_WALS > languages.local.json','diff -u data/languages.json languages.local.json','```','',
  '## Education categories','',
  'Source of the [field names and codes](../data/field-review.json) is [Eurostat, ISCED-F 2013]('+require('../data/field-review.json').url+'). The [selection and interpretation](BREADTH.md#external-review) are HKO’s own. See [Eurostat copyright and reuse](https://ec.europa.eu/eurostat/about-us/policies/copyright).');
write('SOURCES.md',sources);
write('BREADTH.md',require('./breadth').report(db));
const graph=db.reference.graph.counts, basis=graph.byBasis, teaching=db.reference.teaching;
const rows=[...db.reference.graph.nodes.values()];
const lessons=require('../lib/routes').sequences(db);
const sequences=rows.filter(n=>lessons.has(n.id));
const distinct=nodes=>new Set(nodes.map(n=>require('../lib/core').normalize(n.term))).size;
const mapped=rows.filter(n=>n.basis==='foundation' || n.basis==='mapped');
const across=n=>n.requires.filter(id=>concepts.byId.get(id).path[0]!==concepts.byId.get(n.id).path[0]).length;
const summarize=nodes=>[nodes.length,nodes.filter(n=>n.basis==='foundation').length,
  nodes.filter(n=>n.requires.length).length,nodes.filter(n=>lessons.has(n.id)).length,
  nodes.filter(n=>n.suggested.length).length,nodes.filter(n=>n.basis==='unknown').length,
  nodes.reduce((sum,n)=>sum+across(n),0)].join(' | ');
const methods=require('../lib/methods');
const exercises=teaching.data.practice.flatMap(e=>[e,...(e.variants||[])]);
const multi=[...teaching.applications.values()].filter(m=>m.size>1).length;
const skills=[...db.skills.values()];
// Weight by actual prerequisite uses, excluding optional links and foundations.
const uses=new Map();
for(const n of rows) for(const id of n.requires) uses.set(id,(uses.get(id)||0)+1);
const targets=rows.filter(n=>n.basis==='mapped');
const covered=n=>teaching.practice.has(n.id);
const weight=nodes=>nodes.reduce((sum,n)=>sum+(uses.get(n.id)||0),0);
function practiceSummary(nodes) {
  const withPractice=nodes.filter(covered);
  return [nodes.length,withPractice.length,nodes.length-withPractice.length,
    weight(nodes),weight(withPractice)].join(' | ');
}
const missing=targets.filter(n=>!covered(n));
const maxUses=missing.reduce((max,n)=>Math.max(max,uses.get(n.id)||0),0);
const lines=['# Coverage by field','',
  '[Breadth and depth by subfield](BREADTH.md) · [Review unmatched education fields](BREADTH.md#external-review) · [Explore the matrix](https://marcinb-pwr.github.io/hko/#coverage=all)','',
  'The [concept directory](../data/concepts.jsonl) groups '+stats.definitions+' source definitions into '+stats.labels+' distinct normalized labels from '+stats.sources+' sources. '+stats.multiSource+' labels occur in multiple sources, including '+stats.multiProvider+' across publishers. A shared spelling can hide different meanings. These counts do not measure independent confirmation.','',
  'The [graph](../data/graph/) contains '+graph.links+' directed links. '+graph.crossField+' go between different field IDs, including '+graph.crossFamily+' crossing top-level families. '+graph.crossFieldNodes+' definitions have at least one link to another field. The links include '+graph.byKind.requires+' mapped prerequisite edges and '+graph.byKind.application+' cross-field exercises. A source and target pair is counted once per direction.','',
  '**Depth coverage** · '+basis.foundation+' scoped foundations, '+basis.mapped+' other mapped definitions, '+basis.estimate+' estimates, '+(basis.minimum || 0)+' provisional lower bounds and '+basis.unknown+' unknown. The '+mapped.length+' mapped meanings span '+distinct(mapped)+' distinct labels. [Calculation and limitations](FRAMEWORK.md#the-concept-graph).','',
  '## Personalized study plans','',
  'Every source meaning supports a three-stage self-study plan. '+basis.mapped+' have explicit prerequisites and '+basis.foundation+' are mapped starting points. For '+((basis.estimate || 0)+(basis.minimum || 0))+' others the learner may opt into preparation using broader source categories. '+basis.unknown+' have no established prerequisite depth. Links inferred from wording stay outside depth calculations.','',
  'The [teaching material](../data/teaching.json) includes '+teaching.data.checks.length+' optional checks covering '+teaching.checks.size+' meanings, '+exercises.length+' worked applications for '+teaching.practice.size+' meanings, and '+teaching.data.skills.length+' links from authored skills to '+teaching.skills.size+' meanings. Some definitions use the same exercise. Other applications are general prompts with a self-check. [How a plan works](FRAMEWORK.md#personalized-concept-plans).','',
  '## Worked practice by field','',
  '[Browse worked problems](https://marcinb-pwr.github.io/hko/#practice=all) by field, activity and quick check. Each row counts source meanings with explicit prerequisites. The last two columns count how many times other meanings directly require one of these targets, grouped by the field of the prerequisite. A single prerequisite can support many plans. Foundations, optional reading and inferred links are excluded.','',
  '| Field | Mapped targets | With worked practice | Missing practice | Direct uses | Uses with practice |',
  '|---|---:|---:|---:|---:|---:|',
  ...children(undefined).map(d=>'| ['+d.label+'](https://marcinb-pwr.github.io/hko/#practice='+d.id+') | '+
    practiceSummary(targets.filter(n=>concepts.byId.get(n.id).path[0]===d.label))+' |'),
  '| **Total** | '+practiceSummary(targets)+' |','',
  (missing.length?'Of the '+missing.length+' targets still missing worked practice, '+missing.filter(n=>uses.has(n.id)).length+
    ' serve as prerequisites. The most frequently required gap has '+maxUses+' direct dependents. Run `node scripts/swarm.js gaps --limit 10` to see which additions would support the most other meanings. ':'')+
    'These counts measure the availability of exercises. Learner outcomes require separate evaluation.','',
  '## Teaching methods','',
  'The '+skills.length+' skill examples and '+exercises.length+' concept problems are separate collections. Every concept problem includes another case with feedback. '+multi+' source meanings offer more than one worked method. The rightmost column counts meanings in the plan directory. A meaning can appear in more than one row. General practice prompts are excluded. [How methods work](FRAMEWORK.md#teaching-methods).','',
  '| Method | Skill examples | Concept problems | Source meanings | Plans in directory |',
  '|---|---:|---:|---:|---:|',
  ...methods.ids.map(id=>'| ['+methods.get(id).label+'](https://marcinb-pwr.github.io/hko/#practice=all&method='+id+') | '+
    [skills.filter(s=>s.method===id).length,exercises.filter(e=>e.method===id).length,
     [...teaching.applications.values()].filter(m=>m.has(id)).length,
     [...lessons.values()].filter(p=>p.methods?.includes(id)).length].join(' | ')+' |'),'',
  '## Prerequisites by field','',
  '**'+sequences.length+' plans** include at least one prerequisite activity before the target for a new learner. These span '+distinct(sequences)+' distinct labels. They add '+[...lessons.values()].reduce((a,b)=>a+b.prior,0)+' activities across all default plans. Shared lessons count once per plan. Your progress can shorten a plan.','',
  'Each definition belongs to one of four groups. Foundations specify a starting task. Mapped targets list required concepts. Optional targets propose a broader category. Unknowns have no recorded starting point. The “With prior activity” column is a subset of mapped targets, excluding those with only inline refreshers. The last column counts direct prerequisite links to a different top-level field.','',
  '| Field | Definitions | Foundations | Mapped targets | With prior activity | Optional targets | Unknowns | Cross-field prerequisites |',
  '|---|---:|---:|---:|---:|---:|---:|---:|',
  ...children(undefined).map(d=>'| '+d.label+' | '+summarize(rows.filter(n=>concepts.byId.get(n.id).path[0]===d.label))+' |'),
  '| **Total** | '+summarize(rows)+' |','',
  '## Field breakdown','',
  'There are '+stats.broader+' explicit broader-term links. Counts below include descendants. Terms may occur in multiple domains. Skills and paths count authored curricula only. A zero indicates a gap.','',
  '| Domain | Book sections | All definitions | Distinct labels | Skills | Paths using a skill |','|---|---:|---:|---:|---:|---:|'];
const goalSkills=[...db.goals.keys()].map(id=>new Set(require('../lib/core').plan(db,[{id,level:5}]).steps.map(s=>s.skill.id)));
function visit(d,depth) {
  const below=id=>{
    for(let n=db.domains.get(id);n;n=db.domains.get(n.parent))if(n.id===d.id)return true;
    return false;
  };
  const sections=[...db.reference.sections.values()].filter(r=>below(r.domain));
  const records=[...concepts.byId.values()].filter(r=>below(r.domain));
  const terms=new Set(records.map(r=>require('../lib/core').normalize(r.term))).size;
  const skills=[...db.skills.values()].filter(s=>below(s.domain));
  const paths=goalSkills.filter(g=>skills.some(s=>g.has(s.id)));
  lines.push('| '+(depth?'↳ '.repeat(depth)+d.label:'**'+d.label+'**')+' | '+[sections.length,records.length,terms,skills.length,paths.length].join(' | ')+' |');
  for(const child of children(d.id))visit(child,depth+1);
}
function children(parent){return [...db.domains.values()].filter(d=>d.parent===parent).sort((a,b)=>a.label.localeCompare(b.label,'en'));}
for(const root of children(undefined))visit(root,0);
lines.push('','Generated by `node scripts/catalog.js` from the checked-in graph. See [book and licensing details](SOURCES.md).');
write('COVERAGE.md',lines);
