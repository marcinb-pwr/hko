'use strict';

// A section is a source record. Learning it and using it as a prerequisite
// are separate authoring decisions, never consequences of matching words.
const Books = ((core) => {
  const {assert,normalize,words} = core;
  const license = 'https://creativecommons.org/licenses/by/4.0/';
  const source = (book,id) =>
    'https://github.com/'+book.repository+'/blob/'+book.commit+'/modules/'+id+'/index.cnxml';
  const stem = token => token.length > 4 ? token.replace(/s$/,'') : token;
  const terms = text => new Set(words(text).map(stem));

  function index(books, domains, classification) {
    const sections = new Map(), shelves = new Map(), postings = new Map();
    const counts = {books:books.length, chapters:0, sections:0, concepts:0, objectives:0, checks:0};
    function add(id,text,weight) {
      for (const token of terms(text)) {
        if (!postings.has(token)) postings.set(token,new Map());
        const hits = postings.get(token);
        hits.set(id,Math.max(hits.get(id)||0,weight));
      }
    }
    function unique(records,context) {
      assert(new Set(records.map(r=>r.id)).size === records.length,'Duplicate IDs in '+context);
    }
    for (const b of books) {
      assert(b.version===1 && b.license==='CC-BY-4.0' && domains.has(b.domain) &&
        /^openstax\/osbooks-[a-z0-9-]+$/.test(b.repository) && /^[a-f0-9]{40}$/.test(b.commit) &&
        /^[a-z0-9-]+$/.test(b.slug) && !shelves.has(b.slug), 'Invalid book '+b.slug);
      shelves.set(b.slug,b);
      unique(b.chapters,b.slug);
      for (const ch of b.chapters) {
        const field=classification.chapters[b.slug]?.[ch.id];
        assert(domains.has(field),'Unclassified chapter '+b.slug+' / '+ch.title);
        counts.chapters++;
        for (const s of ch.sections) {
          const id=b.slug+'/'+s.id;
          assert(!sections.has(id) && /^m\d+$/.test(s.id) && s.title &&
            (s.summary || s.excerpt || s.concepts.length), 'Invalid section '+id);
          unique(s.concepts,id);
          unique(s.checks,id);
          for (const q of s.checks) assert(q.question && (q.answer ||
            (Number.isInteger(q.correctIndex) && q.options?.[q.correctIndex])), 'Missing answer in '+id);
          const rec = {id,book:b.slug,domain:field,chapterId:ch.id,chapter:ch.title,title:s.title,
            url:source(b,s.id),section:s};
          sections.set(id,rec);
          counts.sections++;
          counts.concepts+=s.concepts.length;
          counts.objectives+=s.objectives.length;
          counts.checks+=s.checks.length;
          add(id,b.title,2);
          add(id,s.title,10);
          add(id,ch.title,4);
          for (const c of s.concepts) {
            assert(c.term && c.definition, 'Empty definition '+id);
            add(id,c.term,8);
            add(id,c.definition,1);
          }
          add(id,s.objectives.join(' '),2);
          add(id,s.summary || s.excerpt || '',1);
        }
      }
    }

    const keywords = query => [...terms(query)].filter(w =>
      !['understand','explain','could','would','please','about','basic','basics'].includes(w));

    function search(query,limit=6) {
      if (sections.has(query)) return [sections.get(query)];
      const scores = new Map(), q=normalize(query);
      const important = keywords(query);
      const coverage = new Map(), anchors = new Set();
      for (const w of important) {
        const hits = postings.get(w);
        if (!hits) continue;
        const rarity=1+Math.log((sections.size+1)/(hits.size+1));
        for (const [id,weight] of hits) {
          if (weight>=2) anchors.add(id);
          scores.set(id,(scores.get(id)||0)+rarity*weight);
          coverage.set(id,(coverage.get(id)||0)+1);
        }
      }
      for (const [id,n] of scores) {
        const s=sections.get(id).section;
        const take = important.length === 2 && important.includes('human') ? 1 :
          Math.min(important.length, Math.max(2,Math.ceil(important.length/2)));
        if (!anchors.has(id) || coverage.get(id) < take) {
          scores.delete(id);
          continue;
        }
        const title=terms(s.title);
        const titleMatch = important.length && important.every(w=>title.has(w));
        const phrase = name => {
          const normalized=normalize(name);
          return normalized.length>2 && (' '+q+' ').includes(' '+normalized+' ');
        };
        if (titleMatch || phrase(s.title)) scores.set(id,n+120+40/Math.max(1,title.size));
        else if (s.concepts.some(c=>phrase(c.term))) scores.set(id,n+60);
      }
      const ranking=[...scores].sort(([a,x],[b,y])=>y-x||a.localeCompare(b));
      const threshold=Math.max(9,(ranking[0]?.[1]||0)*0.38);
      return ranking.filter(([,score])=>score>=threshold).slice(0,limit).map(([id])=>sections.get(id));
    }

    // A provisional exercise needs support at the level of a particular
    // objective or definition. Matching a book or chapter alone is too weak.
    function recommend(query, matches=search(query,4)) {
      const keys=keywords(query);
      if (!keys.length) return null;
      // Preserve a named section, especially when starting from the library.
      // An exercise in a different book can change the sense of the question.
      const name=normalize(query).replace(/^(?:i want to understand|how do i understand|help me understand|explain) /,'');
      const named=matches.filter(r=>[normalize(query),name].includes(normalize(r.title)));
      if (named.length>1) return null;
      if (named.length) matches=named;
      const overlap = text => {
        const part=terms(text);
        return keys.filter(w=>part.has(w)).length;
      };
      let best=null, score=0;
      for (const r of matches) {
        const s=r.section;
        const title=overlap(s.title);
        const exact=text=>terms(text).size===keys.length && overlap(text)===keys.length;
        const term=s.concepts.find(c=>exact(c.term));
        // A single broad word in several titles is ambiguous. For example,
        // “decisions” could refer to programming or management.
        if (keys.length===1 && matches.length>1 && !term && !exact(s.title)) continue;
        const objective=s.objectives.filter(o=>o.length<=230 && (named.length || overlap(o)>0))
          .sort((a,b)=>overlap(b)-overlap(a))[0];
        const support=objective ? overlap(objective) : 0;
        // A partial objective needs the rest of the topic in the section title
        // or the book title (e.g. "ocean tides" or "Python lists").
        const fits=objective && (s.summary || s.excerpt) &&
          (named.length || overlap([objective,s.title,shelves.get(r.book).title].join(' '))===keys.length);
        const concept=term || (named.length && !fits ? s.concepts[0] : null);
        if (!concept && !fits) continue;
        const rank=named.length + title + (concept ? 2*keys.length : 0) + (fits ? support : 0);
        if (rank<=score) continue;
        score=rank;
        const common={id:r.id,kind:'reading',title:r.title,url:r.url,book:shelves.get(r.book).title};
        if (fits && (!concept || (keys.length>1 && support===keys.length))) {
          let task=objective.replace(/^(Understand|Know)\b/,'Explain');
          if (!/[.!?]$/.test(task)) task+='.';
          best={...common,objective,
            task:task+' Then check your answer against the section.',
            why:'This section has a matching learning objective. Try it from memory after reading.'};
        } else {
          best={...common,concept:concept.id,
            task:'Explain “'+concept.term+'” in your own words and give one example. Reveal the definition and check what you missed.',
            why:term ? 'This section defines the term in context.' : 'Start with one of the definitions in this section.'};
        }
      }
      return best;
    }

    // Only a few matching facts and their provenance enter a drafting request.
    function context(query) {
      const q=terms(query);
      return search(query,3).map(r=>{
        const s=r.section;
        const concepts=s.concepts.filter(c=>[...terms(c.term)].some(w=>q.has(w))).slice(0,4);
        return {id:r.id,book:shelves.get(r.book).title,section:r.title,url:r.url,
          attribution:'OpenStax, Rice University and credited authors. Adapted under CC BY 4.0. '+license,
          overview:s.summary||s.excerpt,concepts};
      });
    }
    return {books,shelves,sections,counts,search,recommend,context,classification};
  }
  return {index,source,license};
})(typeof module !== 'undefined' ? require('./core') : HKO);
if (typeof module !== 'undefined') module.exports = Books;
