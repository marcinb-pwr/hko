'use strict';

// Labels are search keys. The identity of a particular meaning includes its
// source. No dictionary relation or spelling match creates a skill edge.
const Concepts = ((core,books) => {
  const {normalize,assert} = core;
  const entryId = (section,c) => section.replace('/','-')+'-'+c.id;
  const keyOf = q => normalize(q).replace(/^(?:(?:what|who) (?:is|are)|explain|define|help me understand|i want to understand|meaning of|definition of|how (?:does|do)) (?:an? |the )?/,'').replace(/ works?$/,'');

  function index(bank, references, domains, comparisons=[], notes) {
    const byId=new Map(), labels=new Map(), aliases=new Map(), children=new Map();
    const counts={labels:0,definitions:0,sources:bank.books.length+references.length,
      multiSource:0,multiProvider:0,broader:0};
    function group(map,key,value) {
      if (!map.has(key)) map.set(key,[]);
      map.get(key).push(value);
    }
    function add(r) {
      r.domain=bank.classification.entries[r.id] || r.domain;
      const key=normalize(r.term);
      assert(key && r.definition.trim() && domains.has(r.domain) &&
        /^[a-z][a-z0-9-]{0,62}$/.test(r.id) && !byId.has(r.id),'Invalid concept '+r.id);
      byId.set(r.id,r);
      group(labels,key,r);
      for (const name of r.aliases) group(aliases,normalize(name),r);
      for (const broader of r.broader) {
        group(children,broader,r);
        counts.broader++;
      }
    }
    for (const r of bank.sections.values()) {
      const b=bank.shelves.get(r.book);
      for (const c of r.section.concepts) add({
        id:entryId(r.id,c),term:c.term,definition:c.definition,domain:r.domain,
        source:r.book,provider:'OpenStax',title:b.title,context:r.title,section:r.id,
        url:r.url,licenseUrl:books.license,license:b.license,credit:b.rights,
        aliases:[],broader:[],...(c.correction?{correction:c.correction}:{})
      });
    }
    const seen=new Set();
    for (const ref of references) {
      const wordnet=ref.id==='oewn';
      assert(ref.version===1 && (wordnet || ref.id==='eia') && !seen.has(ref.id) &&
        ref.license===(wordnet?'CC-BY-4.0':'US-Public-Domain') &&
        ref.licenseUrl===(wordnet?books.license:'https://www.eia.gov/about/copyrights_reuse.php'),
        'Unexpected dictionary or license '+ref.id);
      seen.add(ref.id);
      for (const e of ref.entries) {
        assert(wordnet ? /^oewn-\d{8}-n$/.test(e.id) :
          /^eia-[a-f0-9]{12}$/.test(e.id) && /^[A-Z]#[A-Za-z0-9_-]+$/.test(e.locator),
          'Bad source locator '+e.id);
        const url=wordnet ? 'https://en-word.net/id/'+e.id.slice(5) :
          'https://www.eia.gov/tools/glossary/index.php?id='+e.locator;
        add({...e,source:ref.id,provider:ref.provider,title:ref.title,credit:ref.credit,
          context:domains.get(e.domain)?.label,url,licenseUrl:ref.licenseUrl,license:ref.license});
      }
    }
    // Each original note carries a reading, distinct from an imported definition.
    if (notes) {
      assert(notes.version===1 && notes.entries?.length && notes.readings,'Invalid field notes');
      const used=new Set();
      for (const {id,term,domain,definition,reading} of notes.entries) {
        const s=notes.readings[reading];
        assert(/^hko-[a-z]/.test(id) && domain && s?.title?.trim() && /^[a-z]{2,3}(-[A-Za-z0-9]+)*$/.test(s.language||'') &&
          /^https:\/\/[^\s]+$/.test(s.url) && definition?.trim().length>=30,'Invalid field note '+id);
        used.add(reading);
        add({id,term,domain,definition,source:'hko-notes',provider:'HKO',title:'HKO field notes',
          credit:'Original HKO note · Further reading ('+s.language+')',context:s.title,url:s.url,
          readingLanguage:s.language,
          license:'Source notes',licenseUrl:'https://github.com/marcinb-pwr/hko/blob/main/docs/SOURCES.md#field-notes',
          aliases:[],broader:[]});
      }
      assert(Object.keys(notes.readings).every(k=>used.has(k)),'Unused field note reading');
      counts.sources++;
    }
    for (const id of Object.keys(bank.classification.entries)) assert(byId.has(id),'Unknown classification '+id);
    core.acyclic(byId,r=>r.broader,'broader term');
    const exercises=new Map();
    for (const problem of comparisons) {
      const [a,b]=problem.entries.map(id=>byId.get(id));
      assert(problem.entries.length===2 && a && b && a.provider!==b.provider &&
        normalize(a.term)===normalize(b.term) && problem.question && problem.answer,
        'Invalid source comparison '+problem.entries.join(' / '));
      for (const id of problem.entries) {
        assert(!exercises.has(id),'Duplicate comparison for '+id);
        exercises.set(id,problem);
      }
    }
    counts.labels=labels.size;
    counts.definitions=byId.size;
    for (const items of labels.values()) {
      if (new Set(items.map(r=>r.source)).size>1) counts.multiSource++;
      if (new Set(items.map(r=>r.provider)).size>1) counts.multiProvider++;
    }

    function exact(query) {
      if (byId.has(query)) return [byId.get(query)];
      for (const q of [normalize(query),keyOf(query)]) {
        const match=[...(labels.get(q)||[]),...(aliases.get(q)||[])];
        if (match.length) return [...new Set(match)];
      }
      return [];
    }
    function search(query,limit=12) {
      const q=keyOf(query);
      const result=new Set(exact(query));
      if (q.length>=2 && result.size<limit) {
        const matches=[];
        for (const [k,rows] of labels) {
          if (!k.startsWith(q) && !k.includes(' '+q)) continue;
          matches.push({rows,score:(k.startsWith(q)?0:1000)+k.length});
        }
        for (const hit of matches.sort((a,b)=>a.score-b.score)) {
          for (const row of hit.rows) result.add(row);
          if (result.size>=limit) break;
        }
      }
      return [...result].slice(0,limit);
    }
    function related(id) {
      const r=byId.get(id);
      assert(r,'Choose a source entry from the concept search.');
      const others=labels.get(normalize(r.term)).filter(x=>x.id!==id);
      const peers=r.section ? bank.sections.get(r.section).section.concepts
        .map(c=>byId.get(entryId(r.section,c))).filter(x=>x.id!==id) : [];
      return {others,broader:r.broader.map(k=>byId.get(k)),narrower:children.get(id)||[],peers};
    }
    // The basic application is a near-miss comparison. It carries no
    // claim that another kind of work was authored for this source.
    const preferred=id=>bank.teaching?.practice.get(id)?.method || 'distinguish';
    const legacyMethod=id=>bank.teaching?.data.legacyApplications?.[id] || 'distinguish';
    function study(id,profile={},method=preferred(id)) {
      const connections=related(id), r=byId.get(id);
      const done=core.methods.stage(profile,id,legacyMethod(id),method);
      const exercise=exercises.get(id);
      const pair=exercise ? byId.get(exercise.entries.find(key=>key!==id)) :
        connections.others.find(x=>x.source!==r.source && x.definition!==r.definition);
      const parent=connections.broader[0];
      const node=bank.graph?.nodes.get(id);
      const dependencies=!exercise && node ? node.requires.map(k=>byId.get(k)) : [];
      const [mapped,...compareAlso]=dependencies;
      const neighbor=exercise ? pair : mapped || parent || pair || connections.narrower[0] || connections.peers[0];
      const name='“'+r.term+'”';
      const compare=exercise ? exercise.question : mapped ? node.why : parent ? 'What makes '+name+' a kind of “'+parent.term+'”? Identify the more specific feature.' :
        pair ? 'Compare '+name+' here and in '+pair.title+'. Does it mean the same thing? Cite a detail from each definition.' :
        connections.narrower.length ? 'Explain why “'+neighbor.term+'” fits the broader idea of '+name+'.' :
        neighbor ? 'How is '+name+' different from “'+neighbor.term+'” in this section? Use a feature of each.' :
        'Explain '+name+' without using the term. Which detail from the source most limits when it applies?';
      const applied=bank.teaching?.applications.get(id)?.get(method);
      const application=applied?
        {method,worked:true,task:applied.task,check:applied.answer,transfer:applied.transfer,...(applied.experiment?{experiment:applied.experiment}:{})}:
        {worked:false,...core.methods.application(method,r.term)};
      const tasks=[
        {title:'Recall',task:node?.scope || 'Explain '+name+' in your own words. What feature would help someone recognize it?',
          check:'Compare with the source. Include the main idea and a distinguishing feature.'},
        {title:'Distinguish',task:compare,check:exercise?exercise.answer:mapped?
          'Connect '+dependencies.map(r=>'“'+r.term+'”').join(' and ')+' to '+name+'. Use a detail from each definition.':neighbor?'Point to evidence in both definitions. Explain the relationship or difference.':
          'Name the boundary and the words in the definition that support it.',...(neighbor?{compareWith:neighbor}:{}),...(compareAlso.length?{compareAlso}:{})},
        {title:'Apply',...application}
      ];
      return {entry:r,done,tasks,next:tasks[done] || null,method:core.methods.guide(method)};
    }
    function directory() {
      return [...labels.keys()].sort().map(key=>JSON.stringify({key,
        entries:labels.get(key).map(r=>r.id)})).join('\n')+'\n';
    }
    return {references,notes,comparisons,exercises,byId,labels,counts,search,exact,preferred,legacyMethod,study,related,directory};
  }
  return {index,entryId};
})(typeof module !== 'undefined' ? require('./core') : HKO,
   typeof module !== 'undefined' ? require('./books') : Books);
if (typeof module !== 'undefined') module.exports = Concepts;
