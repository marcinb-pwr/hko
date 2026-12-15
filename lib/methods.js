'use strict';

// The method describes the observable task. It is independent of the subject,
// graph depth and the learner. Author decisions take priority over query cues.
const Methods = ((data)=>{
  const ids=Object.keys(data);
  const has=id=>typeof id==='string' && Object.hasOwn(data,id);
  function get(id) {
    if(!has(id)) throw Error('Unknown teaching method. Choose '+ids.join(', '));
    return data[id];
  }
  const text=s=>typeof s==='string' && s.trim();
  for(const [id,m] of Object.entries(data)) {
    if(![m.label,m.product,m.task,m.rubric].every(text) || !m.task.includes('{term}') ||
      m.parts.length!==3 || !m.parts.every(p=>text(p.label) && text(p.prompt)) ||
      new Set(m.parts.map(p=>p.label)).size!==3 || m.levels.length!==5 || !m.levels.every(text))
      throw Error('Invalid teaching method '+id);
  }

  // Look for requested actions, not nouns such as "song" or "theorem".
  // Preserve competing cues. A bare topic carries no classification evidence.
  const cues=[
    ['decide',/\b(should (?:i|we)|which .{0,32} should|choose between|decide|worth it|best option|invest)\b/],
    ['diagnose',/\b(diagnose|debug|troubleshoot|what went wrong|why (?:doesn t|won t|isn t|didn t)|keeps? failing|fix|repair)\b/],
    ['prove',/\b(prove|disprove|proof|derive rigorously|show that|counterexample)\b/],
    ['calculate',/\b(calculate|compute|how many|how much|estimate the|solve for|work out the)\b/],
    ['evaluate',/\b(evaluate|audit|verify|assess|evidence for|credible|misleading|how reliable|is it true|reliable source)\b/],
    ['create',/\b(create|compose|design|write|draw|invent|sketch|revise)\b/],
    ['distinguish',/\b(tell .{0,32} apart|distinguish|classify|compare|difference between|recognize|identify|tell whether)\b/],
    ['explain',/\b(explain|why|how does|how do (?!i\b|we\b)|how is|how are|what causes|understand)\b/],
    ['perform',/\b(how to|how can i|how do i|how do we|practice|practise|perform|assemble|solve|build|play|make|use)\b/]
  ];
  function suggest(normalized) {
    const found=[];
    for(const [id,re] of cues) {
      const match=re.exec(normalized);
      if(match) found.push({id,cue:match[0],at:match.index});
    }
    const strong=found.filter(x=>x.id!=='perform');
    const lead=strong.find(x=>x.at===0 && ['decide','diagnose','explain','prove','calculate','create','evaluate','distinguish'].includes(x.id));
    const winner=lead || strong[0] || found[0];
    const id=winner?.id || 'explain';
    return {id,basis:winner?'wording':'default',cue:winner?.cue || '',
      alternatives:found.filter(x=>x.id!==id && (x.id!=='perform' || !x.cue.startsWith('how '))).map(x=>x.id)};
  }
  function guide(id) {
    const {label,product,parts,rubric}=get(id);
    return {id,label,product,parts,rubric};
  }
  function application(id,term) {
    const m=get(id);
    return {method:id,task:m.task.replace('{term}',()=> '“'+term+'”'),check:m.rubric};
  }
  // Before method-specific evidence, stage 3 meant the default application.
  // Keep the first two stages shared only within the same source meaning.
  function completed(p,id,preferred) {
    return p.applications?.[id] || (p.study?.[id]===3 ? [preferred] : []);
  }
  function stage(p,id,preferred,method=preferred) {
    return completed(p,id,preferred).includes(method)?3:Math.min(2,p.study?.[id] || 0);
  }
  function skillLines(s) {
    if(!s.method) return [];
    const m=get(s.method);
    return ['**'+m.label+'** · '+m.product,'Worked example · '+s.example.prompt,
      ...m.parts.map((p,i)=>p.label+' · '+s.example.steps[i]),
      'Your attempt · '+m.parts.map(p=>p.prompt).join(' ')];
  }
  // Old checks without an explicit assessment contract remain diagnostics.
  const recognizes=s=>s?.method==='distinguish' && s.quiz?.credit==='recognition';
  return {data,ids,has,get,guide,application,suggest,completed,stage,skillLines,recognizes};
})(typeof module!=='undefined'?require('../data/methods.json'):JSON.parse(document.querySelector('#methods').textContent));
if(typeof module!=='undefined') module.exports=Methods;
