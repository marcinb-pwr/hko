'use strict';

// Study routes operate on source meanings. Only the authored skill planner can
// award skill credit. Neither a route nor an optional check changes that graph.
const Routes=((core,learner)=>{
  const {assert,normalize}=core;
  const levels=['Recall','Distinguish','Apply'];

  function index(db,data) {
    const checks=new Map(), skills=new Map(), practice=new Map(), names=new Set();
    function attach(map,record) {
      assert(record.entries?.length,'Missing teaching target');
      for(const id of record.entries) {
        assert(db.reference.concepts.byId.has(id) && !map.has(id),'Unknown or duplicate teaching target '+id);
        map.set(id,record);
      }
    }
    for(const s of data.skills) {
      assert(db.skills.has(s.skill) && db.skills.get(s.skill).status!=='draft' && s.why?.trim(),'Missing skill rationale');
      attach(skills,s);
    }
    for(const q of data.checks) {
      assert(/^[a-z][a-z0-9-]{0,62}$/.test(q.id) && !names.has(q.id) && q.question?.trim(),'Invalid check '+q.id);
      names.add(q.id);
      const right=q.options.filter(o=>o.correct).length;
      assert(right>=2 && right<q.options.length && q.options.length<=6 &&
        new Set(q.options.map(o=>normalize(o.text))).size===q.options.length &&
        q.options.every(o=>o.text.trim() && typeof o.correct==='boolean' && o.feedback.trim()),'Invalid options '+q.id);
      attach(checks,q);
    }
    const applications=new Map();
    for(const record of data.practice) {
      const byMethod=new Map();
      for(const exercise of [record,...(record.variants || [])]) {
        assert(exercise.task?.trim() && exercise.answer?.trim(),'Missing worked application');
        assert(core.methods.has(exercise.method) && exercise.transfer?.task?.trim() &&
          exercise.transfer.answer?.trim() && normalize(exercise.task)!==normalize(exercise.transfer.task),
          'Each application needs a method and a distinct transfer task');
        assert(core.experiments.compatible(exercise.experiment,exercise.method),'Incompatible exercise');
        assert(!byMethod.has(exercise.method),'Duplicate method on an application');
        byMethod.set(exercise.method,exercise);
      }
      attach(practice,record);
      for(const id of record.entries) applications.set(id,byMethod);
    }
    for(const [id,method] of Object.entries(data.legacyApplications || {}))
      assert(db.reference.concepts.byId.has(id) && core.methods.has(method),'Bad legacy application '+id);
    return {checks,skills,practice,applications,data};
  }

  // A phrase inside a longer question offers a choice. Only an unambiguous
  // exact match may open a route without the user choosing a source.
  function canonical(db,text) {
    const exact=db.reference.concepts.exact(text);
    const query=' '+normalize(text)+' ';
    return exact.some(r=>r.id===text || query.includes(' '+normalize(r.term)+' '))?exact:[];
  }
  function matches(db,text,limit=8) {
    const idx=db.reference.concepts;
    const exact=idx.exact(text);
    if(exact.length) return {exact:true,entries:exact};
    const words=normalize(text).split(' ').slice(0,100);
    const stop=new Set(('using between where about would should different difference example learn explain '+
      'compare describe answer questions understand better first help happens changes change example '+
      'different examples system things every subject why does have make work works create').split(' '));
    const groups=[];
    for(let i=0;i<words.length;i++) {
      for(let n=Math.min(6,words.length-i);n>=1;n--) {
        const part=words.slice(i,i+n).join(' ');
        if(n===1 && (part.length<5 || stop.has(part))) continue;
        const entries=idx.labels.get(part);
        if(!entries) continue;
        groups.push({entries,n});
        i+=n-1;
        break;
      }
    }
    groups.sort((a,b)=>b.n-a.n);
    const all=new Set();
    for(let i=0;i<limit && all.size<limit;i++)
      for(const g of groups) if(g.entries[i]) all.add(g.entries[i]);
    return {exact:false,entries:[...all].slice(0,limit)};
  }

  // Keep the source identity fixed. Suggest a different task only when
  // an author supplied that activity for this exact meaning.
  function suggestedMethod(db,id,idea) {
    const choice=core.methods.suggest(normalize(idea));
    if(choice.basis==='wording' && db.reference.teaching.applications.get(id)?.has(choice.id))
      return choice.id;
  }
  function progress(db,p,id,method=db.reference.concepts.preferred(id)) {
    const {checks,skills}=db.reference.teaching;
    if(p.reviewTerms?.[id]) return {done:0,credit:'review',detail:'You asked to revisit this meaning.'};
    const study=core.methods.stage(p,id,db.reference.concepts.legacyMethod(id),method), q=checks.get(id);
    if(study<3 && q && p.checkedTerms?.[id]===q.id)
      return {done:2,credit:'check',detail:'You passed the optional check for this meaning.'};
    if(study) return {done:study,credit:'self',detail:'You marked '+levels[study-1].toLowerCase()+' complete for this meaning.'};
    const match=skills.get(id);
    if(match && learner.credited(db,p,match.skill))
      return {done:1,credit:'skill',via:match.skill,detail:match.why+' From “'+db.skills.get(match.skill).title+'”.'};
    return {done:0,credit:null,detail:''};
  }

  function study(db,p,id,method) {
    const evidence=progress(db,p,id,method);
    const practice=db.reference.concepts.study(id,p,method);
    return {...practice,evidence,done:evidence.done,next:practice.tasks[evidence.done] || null};
  }

  function plan(db,id,p=learner.empty(),options={}) {
    learner.validate(p);
    const {concepts,graph,teaching}=db.reference;
    const target=graph.nodes.get(id), level=options.level ?? 3;
    assert(target,'Choose a source meaning for your path.');
    const preferred=concepts.preferred(id), method=options.method ?? preferred;
    const guide=core.methods.guide(method);
    const availableMethods=[...(teaching.applications.get(id)?.keys() || [])];
    const worked=availableMethods.includes(method);
    assert(Number.isInteger(level) && level>=1 && level<=3,'Choose a concept outcome from 1 to 3.');
    const available=target.suggested.length>0;
    const prepare=available && options.prepare===true;
    const deps=n=>prepare ? [...n.requires,...n.suggested] : n.requires;
    const order=[], table=new Map(), active=new Set();
    function visit(key,child) {
      const n=graph.nodes.get(key);
      if(!table.has(key)) {
        const r=concepts.byId.get(key);
        const row={id:key,term:n.term,domain:n.domain,path:r.path,source:r.title,url:r.url,
          depth:n.depth,basis:n.basis,requires:deps(n),for:[],level:key===id?level:1,
          ...(n.scope?{scope:n.scope}:{}),
          ...progress(db,p,key,key===id?method:undefined)};
        table.set(key,row);
        for(const parent of deps(n)) visit(parent,n);
        order.push(row);
      }
      if(child) {
        const suggested=child.suggested.includes(key);
        table.get(key).for.push({id:child.id,term:child.term,suggested,why:suggested?
          'Compare “'+child.term+'” with its broader category “'+n.term+'” in the source.':child.why});
      }
    }
    visit(id);
    // Keep an ancestor active if even one uncovered branch needs it.
    // A personal review request also survives a cut above that ancestor.
    function need(key) {
      if(active.has(key)) return;
      active.add(key);
      const row=table.get(key);
      if(!row.done) row.requires.forEach(need);
    }
    need(id);
    for(const row of order) if(row.credit==='review') need(row.id);
    const activities=[];
    for(const row of order) {
      const complete=row.done>=row.level;
      // Surface a known starting point beside the first task that uses it.
      // It gets no credit. Targeting it or requesting review makes it a task.
      row.state=complete?'done':!active.has(row.id)?'skipped':
        row.basis==='foundation' && row.id!==id && row.credit!=='review'?'reference':
        row.requires.some(key=>['waiting','ready'].includes(table.get(key).state))?'waiting':'ready';
      if(row.state==='reference') row.detail='Available as a refresher. No progress is assumed.';
      if(row.state==='skipped') row.detail='A later step already has evidence. You can reopen this foundation.';
      const reason=row.for.find(x=>active.has(x.id) && !table.get(x.id).done) || row.for[0];
      row.why=reason ? 'For “'+reason.term+'” · '+reason.why :
        row.credit==='review'?row.detail:'Your goal is to '+levels[level-1].toLowerCase()+' this meaning.';
      row.refreshers=row.requires.filter(k=>table.get(k).state==='reference');
      if(!['ready','waiting'].includes(row.state)) continue;
      const tasks=concepts.study(row.id,p,row.id===id?method:undefined).tasks;
      for(let i=row.done;i<row.level;i++) {
        const {title,task,check,compareWith,compareAlso}=tasks[i];
        activities.push({id:row.id,term:row.term,stage:i+1,title,task,check,why:row.why,url:row.url,refreshers:i===0?row.refreshers:[],
          ...(i===2?{method:guide,worked,...(worked?{transfer:tasks[i].transfer,...(tasks[i].experiment?{experiment:tasks[i].experiment}:{})}:{})}:{}),
          ...(compareWith?{compareWith:compareWith.id}:{}),
          ...(compareAlso?{compareAlso:compareAlso.map(r=>r.id)}:{})});
      }
    }
    const sessions=[];
    for(let i=0;i<activities.length;i+=p.perSession) sessions.push(activities.slice(i,i+p.perSession));
    const next=activities[0] || null;
    const optional=teaching.checks.get(id);
    return {status:'concept',id,term:target.term,level,outcome:levels[level-1],prepare,available,
      method,preferred,guide,worked,availableMethods,
      depth:target.depth,basis:target.basis,steps:order,sessions,recommendation:next,
      remaining:activities.length,covered:order.filter(r=>r.state==='done').length,
      skipped:order.filter(r=>r.state==='skipped').length,references:order.filter(r=>r.state==='reference').length,
      check:optional && table.get(id).done<Math.min(level,2)?optional.id:null};
  }

  function complete(db,p,id,stage,method=db.reference.concepts.preferred(id)) {
    core.methods.get(method);
    assert(db.reference.graph.nodes.has(id) && stage===progress(db,p,id,method).done+1 && stage<=3,'Complete the current activity first.');
    if(stage===3) {
      const done=core.methods.completed(p,id,db.reference.concepts.legacyMethod(id));
      (p.applications ||= {})[id]=[...done,method];
    }
    (p.study ||= {})[id]=stage;
    if(p.reviewTerms) delete p.reviewTerms[id];
  }
  function reopen(db,p,id,method=db.reference.concepts.preferred(id)) {
    assert(db.reference.graph.nodes.has(id),'Unknown meaning');
    core.methods.get(method);
    const remaining=core.methods.completed(p,id,db.reference.concepts.legacyMethod(id)).filter(k=>k!==method);
    if(remaining.length) {
      (p.applications ||= {})[id]=remaining;
      return;
    }
    if(p.applications) delete p.applications[id];
    if(p.study) delete p.study[id];
    if(p.checkedTerms) delete p.checkedTerms[id];
    (p.reviewTerms ||= {})[id]=true;
  }
  function grade(db,p,id,marks) {
    const q=db.reference.teaching.checks.get(id);
    assert(q && Array.isArray(marks) && marks.length>0 && new Set(marks).size===marks.length &&
      marks.every(i=>Number.isInteger(i) && i>=0 && i<q.options.length),'Choose one or more answers.');
    const pass=q.options.every((o,i)=>o.correct===marks.includes(i));
    if(pass) {
      (p.checkedTerms ||= {})[id]=q.id;
      if(p.reviewTerms) delete p.reviewTerms[id];
    }
    return pass;
  }
  // Count only activities before the target in a default plan. An inline
  // refresher or an optional comparison never qualifies a plan on its own.
  function sequences(db) {
    const result=new Map();
    for(const node of db.reference.graph.nodes.values()) {
      if(!node.requires.length) continue;
      const r=plan(db,node.id);
      const prior=r.remaining-levels.length;
      if(prior>0) result.set(node.id,{prior,check:Boolean(r.check),worked:r.worked,...(r.worked?{methods:r.availableMethods}:{})});
    }
    return result;
  }
  function markdown(db,route) {
    const lines=['# '+route.term+' · '+route.outcome,'',route.steps.at(-1).path.join(' / '),
      '','Self-study · '+route.remaining+' activities left · '+route.covered+' covered · '+route.skipped+' skipped',''];
    if(route.level===3) lines.push('Application · '+route.guide.label+' · '+
      (route.worked?'Worked problem and transfer task':'Independent practice with a general rubric'),'',route.guide.product,'');
    if(route.basis==='unknown') lines.push('No prerequisites have been established for this meaning.','');
    if(route.available) lines.push(route.prepare?'Includes optional broader terms.':'Optional broader terms are omitted.','');
    for(const step of route.steps) {
      const r=db.reference.concepts.byId.get(step.id);
      const skip=['skipped','reference'].includes(step.state);
      lines.push('## '+step.term+(step.state==='reference'?' · optional refresher':skip?' · skipped':''),'',step.why,'');
      if(step.detail) lines.push(step.detail,'');
      if(skip && step.scope) lines.push(step.scope,'');
      if(!skip) {
        for(const [i,t] of db.reference.concepts.study(step.id,{},step.id===route.id?route.method:undefined).tasks.slice(0,step.level).entries()){
          lines.push('- ['+(step.done>i?'x':' ')+'] '+t.title+' · '+t.task,'  - '+t.check);
          if(t.method) {
            for(const p of route.guide.parts) lines.push('  - '+p.label+' · '+p.prompt);
            if(t.transfer) lines.push('  - New case · '+t.transfer.task,'  - Check · '+t.transfer.answer);
          }
          if(t.compareWith) for(const ref of [t.compareWith,...(t.compareAlso || [])])
            lines.push('  - Compare with ['+ref.term+']('+ref.url+')');
        }
      }
      if(r.correction) lines.push('','[HKO clarification]('+r.correction.evidence+') · '+r.definition);
      lines.push('','['+(r.source==='hko-notes'?r.context:r.title)+']('+r.url+') · '+r.credit+' · ['+r.license+']('+r.licenseUrl+')','');
    }
    return lines.join('\n');
  }
  return {levels,index,canonical,matches,suggestedMethod,plan,study,progress,complete,reopen,grade,markdown,sequences};
})(typeof module!=='undefined'?require('./core'):HKO,typeof module!=='undefined'?require('./profile'):Learner);
if(typeof module!=='undefined') module.exports=Routes;
