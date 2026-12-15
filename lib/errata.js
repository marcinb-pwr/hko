'use strict';

const {assert}=require('./core');
const {entryId}=require('./concepts');

// Apply to freshly parsed imports before search, indexing and the offline build.
// Verify every match first so a changed upstream record cannot silently inherit a fix.
function applyErrata(books,references,errata) {
  assert(errata && typeof errata==='object' && !Array.isArray(errata),'Expected a correction map');
  const pending=new Set(Object.keys(errata)), updates=[];
  function prepare(id,record) {
    if(!Object.hasOwn(errata,id)) return;
    const {original,definition,note,evidence}=errata[id];
    assert(pending.delete(id) && typeof original==='string' && original===record.definition,
      'Stale or duplicate correction for '+id);
    assert(Object.keys(errata[id]).length===4 && typeof definition==='string' && definition.trim() && definition.trim()!==original.trim() &&
      typeof note==='string' && note.trim() && typeof evidence==='string' &&
      /^https:\/\/[^\s<>()[\]"]+$/.test(evidence) && URL.canParse(evidence),'Invalid correction for '+id);
    updates.push({record,definition,correction:{note,evidence}});
  }
  for(const book of books) for(const chapter of book.chapters) for(const section of chapter.sections)
    for(const entry of section.concepts) prepare(entryId(book.slug+'/'+section.id,entry),entry);
  for(const ref of references) for(const entry of ref.entries) prepare(entry.id,entry);
  assert(!pending.size,'Unknown correction target '+[...pending].join(', '));
  for(const {record,definition,correction} of updates) Object.assign(record,{definition,correction});
}

module.exports={applyErrata};
