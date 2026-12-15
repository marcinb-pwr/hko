'use strict';
// A synthetic routing regression check. This measures data flow, not factual quality.
const {load,resolveGoal}=require('../hko');
const library=require('../lib/library');
const assert=require('node:assert/strict');
const db=load();
const prefixes=['Explain','How can I teach','What makes','Can I compare','Help me understand'];
const contexts=['in a small classroom','for a public exhibit','using an everyday example','visually','in another country'];
const records=[...db.reference.sections.values()];
let n=0;
for (let i=0;i<400;i++) {
  const section=records[Math.floor(i*records.length/400)];
  for (const prefix of prefixes) for (const context of contexts) {
    const idea=prefix+' '+section.title+' '+context+'?';
    assert.equal(resolveGoal(db,idea),null,idea);
    const result=library.outline(db,idea);
    assert.equal(result.tasks.length,5);
    assert.equal(result.idea,idea);
    n++;
  }
}
console.log(n+' synthetic input cases passed. No model calls or new curricula.');
