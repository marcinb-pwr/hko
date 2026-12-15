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

  function index(books, domains) {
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
        counts.chapters++;
        for (const s of ch.sections) {
          const id=b.slug+'/'+s.id;
          assert(!sections.has(id) && /^m\d+$/.test(s.id) && s.title &&
            (s.summary || s.excerpt || s.concepts.length), 'Invalid section '+id);
          unique(s.concepts,id);
          unique(s.checks,id);
          for (const q of s.checks) assert(q.question && (q.answer ||
            (Number.isInteger(q.correctIndex) && q.options?.[q.correctIndex])), 'Missing answer in '+id);
          const rec = {id,book:b.slug,domain:b.domain,chapter:ch.title,title:s.title,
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

    function search(query,limit=6) {
      if (sections.has(query)) return [sections.get(query)];
      const scores = new Map(), q=normalize(query);
      const important = [...terms(query)].filter(w=>!['understand','explain','could','would','please','about','basic','basics'].includes(w));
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
    return {books,shelves,sections,counts,search,context};
  }
  return {index,source,license};
})(typeof module !== 'undefined' ? require('./core') : HKO);
if (typeof module !== 'undefined') module.exports = Books;
