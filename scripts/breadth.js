'use strict';

const {normalize}=require('../lib/core');
const {analyze,columns}=require('../lib/coverage');
const review=require('../data/field-review.json');
const {inquiries}=require('../data/world.json');
const site='https://marcinb-pwr.github.io/hko/';
const atlas=site+'#';

function report(db,rows=require('./field-review').inspect(db,review)){
  const {concepts,graph,teaching}=db.reference;
  const parents=Object.fromEntries([...db.domains].map(([id,d])=>[id,d.parent||'all']));
  const {groups,counts}=analyze(parents,graph.nodes.values(),teaching.practice,teaching.checks);
  const title=id=>db.domains.get(id)?.label||'All fields';
  const leaves=[...groups.values()].filter(g=>!g.children.length);
  const ready=g=>g.rows.filter(n=>n.basis==='mapped'&&n.depth>=2&&teaching.practice.has(n.id)).length;
  const size=status=>rows.filter(v=>v.status===status).length;
  const deep=rows.filter(v=>v.depth>=2).length;
  const lines=[
    '# Breadth and depth','',
    '[Explore the matrix]('+atlas+'coverage=all) · [Browse world histories]('+atlas+'world=memory) · [Compare languages]('+atlas+'languages=81A&compare=swa,jpn) · [See missing fields](#external-review)','',
    '## What can a learner do here?','',
    'A terminal field has no subfields in the current hierarchy. **'+leaves.filter(ready).length+' of '+leaves.length+' terminal fields** have at least one meaning with an explicit prerequisite chain of two or more edges, a worked problem and a follow-up case. **'+leaves.filter(g=>ready(g)===1).length+' have only one**. One path shows a learner where to begin. It says little about whether the field is well covered.','',
    'A term is a normalized label. A meaning is one definition. Depth is the longest chain of explicit prerequisites from a scoped starting point. Provisional includes estimates and lower bounds from optional reading. These and unknown meanings sit outside the numbered bands. Worked and Checks count overlapping sets of meanings. The last column counts meanings with both worked practice and mapped depth of at least two.','',
    'Each row includes its descendants. Siblings have disjoint meanings, but the same label can occur in several fields. A parent can also hold definitions directly. Choose a row to inspect individual cells.','',
    '| Field | Terms | '+Object.values(columns).join(' | ')+' | Worked at 2+ |',
    '|---|'+'---:|'.repeat(Object.keys(columns).length+2)];
  function visit(id,level){
    const g=groups.get(id),c=counts(g.rows);
    const distinct=new Set(g.rows.map(n=>normalize(n.term))).size;
    const label='['+title(id)+']('+atlas+'coverage='+id+')';
    lines.push('| '+(level<=1?'**'+label+'**':'↳ '.repeat(level-1)+label)+' | '+[distinct,...Object.values(c),ready(g)].join(' | ')+' |');
    for(const child of [...g.children].sort((a,b)=>title(a).localeCompare(title(b),'en')))visit(child,level+1);
  }
  visit('all',0);
  lines.push('','## Whose examples are included?','',
    'The explanations are in English. A topic can concern several communities, writing systems, places or periods. A textbook’s country of publication cannot establish the geography of a concept. These [selected inquiries](../data/world.json) link cases across the graph without duplicating definitions. They do not label every record.','',
    ...inquiries.map(q=>'- ['+q.question+']('+atlas+'world='+q.id+') '+q.cases.map(c=>c.context).join(' · ')),
    '','For another case, record the question, place or community, a period or other scope, a source-linked meaning, and a question the evidence can answer. Prefer community-authored accounts where available. Check names, transliterations and historical labels. Indicate where authorities disagree, keep present-day borders distinct from historical polities and avoid projecting a tradition onto every member of a group. Do not publish restricted community knowledge.','',
    '## External review','',
    '**'+size('example')+' worked examples · '+size('unmatched')+' unmatched · '+size('outside')+' outside scope.** The last full editorial pass was '+review.reviewedOn+'. [hko-breadth](../.github/agents/hko-breadth.agent.md) maintains the [review data](../data/field-review.json). [Check freshness or propose a change](SWARM.md#maintain-the-external-review).','',
    'This comparison uses '+rows.length+' named fields from [Eurostat’s ISCED-F 2013 codelist]('+review.url+'). ISCED-F classifies education programmes. It leaves out many ways people learn. The [pinned source](../data/isced-f.tsv) supplies English labels and codes. HKO chooses the examples, scope and next tasks. We select codes matching `F[0-9]{2}[1-7][1-7]`, drop the prefix and preserve leading zeros.','',
    'Each selected example opens a graph meaning. **Try it** opens the actual exercise and its follow-up in HKO. **'+deep+' of '+size('example')+'** have an explicit chain of two or more prerequisite steps. The others have shorter paths. Depth describes the example. One activity cannot establish the breadth of an entire programme. Every next task below remains open.','',
    'The report derives depth and practice from the current graph. Changes to the official list require a separate check. [GitHub checks](https://github.com/marcinb-pwr/hko/actions/workflows/checks.yml) compare the pinned copy with Eurostat on Mondays and on manual runs. A passing build alone does not renew the editorial review date.','');
  for(const [code,name] of Object.entries(review.broad).sort(([a],[b])=>a.localeCompare(b))){
    lines.push('### '+code+' · '+name,'','| Code | Education field | Example | Depth | Practice | Next task or scope |','|---|---|---|---:|---|---|');
    for(const row of rows.filter(r=>r.code.startsWith(code))){
      const {example:id,term,method,status}=row;
      const label=id?'['+term+']('+atlas+'node='+id+')':status==='outside'?'Outside scope':'**Unmatched**';
      const plan=id?'[Try it]('+site+'HKO.html#plan='+id+'&method='+method+')':'—';
      lines.push('| '+[row.code,row.name,label,row.depth??'—',plan,row.next||row.scope].join(' | ')+' |');
    }
    lines.push('');
  }
  lines.push('## Where to add depth next','',
    'Start with unmatched areas and fields with one worked path. Define a useful task, check the source and domain, then add only dependencies the task uses. Ask a second reviewer to test the answer on another case. Seek local or native-language sources and record whose perspective they express. An extra translation, spelling or WALS observation should never inflate the count of independent paths.','',
    '## Before comparing people and models','',
    'A small pilot can ask how often participants solve a specified unfamiliar problem. Choose the task, language, scoring rubric and transfer case first. Keep evaluation items separate from published examples and review translations for comparable demands. Report which tasks and communities were left out.','',
    'For humans, define a population, consent process and sampling frame. Report nonresponse, weighting, accessibility and uncertainty in aggregates. A self-selected set of visitors cannot stand in for a population. For a model, record the exact version, prompt, tools, date and repeated trials. Use the same task conditions where meaningful, score blind to origin, and flag possible training exposure. A text response cannot demonstrate a physical performance. No population data or model performance scores are collected here.','',
    'Generated by `node scripts/catalog.js` from the checked-in graph, teaching records and review data.');
  return lines;
}
module.exports={report};
