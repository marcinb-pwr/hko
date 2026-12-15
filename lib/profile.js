'use strict';

// A sparse set of learner → skill edges. Inference is recomputed, never saved
// as evidence. Unknown skills are not automatically treated as failures.
const Learner = ((core) => {
  const {assert} = core;
  function empty() {
    return {version:1, perSession:2, levels:{}, evidence:{}};
  }
  function validate(p) {
    const obj = x => x && typeof x === 'object' && !Array.isArray(x);
    const id = s => /^[a-z][a-z0-9-]{0,62}$/.test(s);
    assert(obj(p) && p.version === 1 && obj(p.levels) && obj(p.evidence), 'Expected a v1 HKO learner profile');
    assert(Number.isInteger(p.perSession) && p.perSession >= 1 && p.perSession <= 10, 'Session size must be 1–10');
    for (const key of ['checkedTerms','reviewTerms']) if (p[key]!==undefined)
      assert(obj(p[key]) && Object.entries(p[key]).every(([k,v])=>id(k) &&
        (key==='checkedTerms'?typeof v==='string' && id(v):v===true)),'Invalid concept evidence');
    if(p.applications!==undefined) {
      assert(obj(p.applications) && Object.entries(p.applications).every(([k,v])=>id(k) &&
        p.study?.[k]===3 && Array.isArray(v) && v.length && v.every(core.methods.has) && new Set(v).size===v.length),
        'Invalid method progress');
    }
    if(p.lastPlan!==undefined) {
      const r=p.lastPlan;
      assert(obj(r) && typeof r.id==='string' && id(r.id) && Number.isInteger(r.level) &&
        r.level>=1 && r.level<=3 && (r.method===undefined || core.methods.has(r.method)) && typeof r.prepare==='boolean','Invalid saved study plan');
    }
    if (p.study!==undefined) {
      assert(obj(p.study) && Object.entries(p.study).every(([key,n])=>
        id(key) && Number.isInteger(n) && n>=1 && n<=3),'Invalid concept progress');
    }
    for (const [key,l] of Object.entries(p.levels))
      assert(id(key) && Number.isInteger(l) && l >= 1 && l <= 5, 'Invalid saved level');
    for (const [key,e] of Object.entries(p.evidence)) {
      assert(id(key) && obj(e) &&
        (e.fit === undefined || ['easy','useful','hard'].includes(e.fit)) &&
        (e.review === undefined || (Array.isArray(e.review) && e.review.every(v=>typeof v==='string' && id(v)) &&
          new Set(e.review).size===e.review.length)) && ['passed','checked','practice','untried'].includes(e.state) &&
        typeof e.note === 'string' && typeof e.at === 'string' && Number.isFinite(Date.parse(e.at)),
        'Invalid learner evidence for ' + key);
    }
    return p;
  }
  function record(p, id, state, note = p.evidence[id]?.note || '') {
    const entry = {...p.evidence[id], state, note, at:new Date().toISOString()};
    delete entry.review;
    p.evidence[id] = entry;
  }

  function credited(db,profile,id) {
    const state=profile.evidence[id]?.state;
    return state==='passed' || (state==='checked' && core.methods.recognizes(db.skills.get(id)));
  }
  function infer(db, profile) {
    validate(profile);
    const direct = new Set(), via = new Map(), gaps = new Set();
    for (const [id,e] of Object.entries(profile.evidence)) {
      if (!db.skills.has(id)) continue; // Keep evidence for packs currently absent.
      if (credited(db,profile,id)) direct.add(id);
      if (e.state === 'practice') gaps.add(id);
    }
    for (const root of direct) {
      const seen = new Set();
      function visit(id) {
        if (seen.has(id) || gaps.has(id)) return;
        // A recognition check can support a prerequisite explanation, but it
        // does not demonstrate an independent performance on another task.
        if (profile.evidence[root].state==='checked' && !direct.has(id) &&
            !['distinguish','explain'].includes(db.skills.get(id).method)) return;
        seen.add(id);
        if (!direct.has(id)) {
          if (!via.has(id)) via.set(id,[]);
          via.get(id).push(root);
        }
        // Passing a task cannot tell us which alternative was used.
        for (const edge of db.skills.get(id).requires) if (!edge.alternatives) visit(edge.id);
      }
      visit(root);
    }
    return {direct, via, gaps};
  }

  // Choose the next *doable* task. A missed check can change order, never
  // requirements or credit. The same order drives the checklist and sessions.
  function prioritize(plan, profile) {
    const byId = new Map(plan.steps.map(s => [s.skill.id,s]));
    const targets = new Set(plan.goals.flatMap(g =>
      g.levels.slice(0,g.level).flatMap(l => l.targets)));
    const depth = s => Math.min(...s.neededFor.map(r=>r.level));
    const outstanding = plan.steps.filter(s => s.state !== 'done');
    if (!outstanding.length) {
      plan.recommendation = null;
      return;
    }
    const gaps = outstanding.filter(s => s.credit === 'practice').sort((a,b) =>
      a.pending.length === 0 && b.pending.length ? -1 :
      b.pending.length === 0 && a.pending.length ? 1 :
      Date.parse(profile.evidence[b.skill.id].at) - Date.parse(profile.evidence[a.skill.id].at));

    // Walk the selected dependency graph, so an unchosen alternative never
    // becomes a requirement. Ignore outdated or already satisfied hints.
    const order = new Map();
    function visit(id) {
      if (order.has(id)) return;
      const s = byId.get(id);
      const review = s.credit === 'practice' ? profile.evidence[id].review || [] : [];
      for (const hint of review) if (s.pending.includes(hint)) visit(hint);
      const deps=s.deps.map(d=>byId.get(d.id)).sort((a,b)=>depth(a)-depth(b));
      for (const dep of deps) visit(dep.skill.id);
      order.set(id,s);
    }
    for (const g of gaps) visit(g.skill.id);

    // Stay within the earliest unfinished milestone. Among peer tasks,
    // take an achievable outcome before starting a separate branch.
    outstanding.sort((a,b) => depth(a)-depth(b) ||
      Number(b.state==='ready' && targets.has(b.skill.id)) -
      Number(a.state==='ready' && targets.has(a.skill.id)));
    for (const s of outstanding) visit(s.skill.id);
    for (const s of plan.steps) visit(s.skill.id);
    Object.assign(plan,core.schedule([...order.values()],profile.perSession));

    const id = plan.next[0], step = byId.get(id);
    const milestone = step.neededFor.find(r => r.level === depth(step));
    const goal = plan.goals.find(g => g.id === milestone.goal);
    const exit = goal.levels[milestone.level-1];
    const dependents = plan.steps.filter(s => s.state!=='done' && s.pending.includes(id));
    const unlocks = dependents.filter(s=>s.pending.length===1).map(s=>s.skill.id);
    const dest = dependents[0];
    const bridge = dest?.deps.find(d => d.id===id);
    const gap = gaps[0];
    let kind, why;
    if (step.credit === 'practice') {
      kind='practice';
      why=step.deps.length ? 'This skill needs practice. Its prerequisites are covered, so try the task again.' :
        'This skill needs practice. Try the task again before moving on.';
    } else if (gap) {
      kind='prepare';
      const review = profile.evidence[gap.skill.id].review || [];
      const hint = review.find(h=>gap.pending.includes(h));
      const target = gap.deps.find(d=>d.id===hint);
      why=target ? 'Your answer suggests reviewing “'+byId.get(target.id).skill.title+'” for “'+gap.skill.title+'”. ' :
        'This helps you get back to “'+gap.skill.title+'”. ';
      why+=target?.id===id ? target.why : (bridge?.why || '');
    } else if (targets.has(id)) {
      kind='learn';
      why=step.deps.length ? 'You’ve covered the prerequisites for this task.' :
        (bridge?.why || 'You can start here without a prerequisite.');
    } else {
      kind='foundation';
      why=bridge ? 'This prepares you for “'+dest.skill.title+'”. '+bridge.why :
        'This is an uncovered foundation for your selected goal.';
    }
    plan.recommendation = {kind,id,title:step.skill.title,task:step.skill.check,
      ...(step.skill.method?{method:core.methods.guide(step.skill.method),example:step.skill.example}:{}),
      why:why.trim(), outcome:exit.outcome, unlocks, ...(gap ? {practiceTarget:gap.skill.id} : {})};
  }

  function rate(profile,id,fit) {
    assert(['easy','useful','hard'].includes(fit),'Invalid step feedback');
    if (!profile.evidence[id]) record(profile,id,'untried');
    profile.evidence[id].fit=fit;
  }

  function curriculum(db, selections, profile) {
    const {direct, via, gaps} = infer(db,profile);
    const known = [...direct, ...via.keys()];
    const plan = core.plan(db, selections, known, {bypass:[],perSession:profile.perSession});
    for (const step of plan.steps) {
      const id = step.skill.id;
      step.credit = direct.has(id) ? profile.evidence[id].state : via.has(id) ? 'inferred' : gaps.has(id) ? 'practice' : 'untried';
      step.via = via.get(id) || [];
    }
    prioritize(plan,profile);
    // Probe only meaningful goal performances, deepest first. Never walk
    // through every atomic prerequisite as a mandatory intake questionnaire.
    const probes = plan.goals.flatMap(g => g.levels.slice(0,g.level).reverse().flatMap(l => l.targets));
    plan.probes = [...new Set(probes)].filter(id => !known.includes(id) && !gaps.has(id));
    // A check is optional. Suppress the placement prompt during remediation.
    const quiz = plan.probes.find(id => db.skills.get(id).quiz && !profile.evidence[id]?.quizPassed);
    plan.placement = plan.recommendation?.practiceTarget ? null : quiz || null;
    return plan;
  }
  function grade(p, skill, selected) {
    const opts = skill.quiz.options;
    const marks = new Set(selected);
    assert(marks.size && marks.size===selected.length && [...marks].every(i => Number.isInteger(i) && i >= 0 && i < opts.length),
      'Select at least one valid answer');
    const correct = opts.every((o,i) => o.correct === marks.has(i));
    const previous = p.evidence[skill.id] || {};
    const success=previous.state==='passed'?'passed':core.methods.recognizes(skill)?'checked':'untried';
    record(p, skill.id, correct ? success : 'practice');
    const e = p.evidence[skill.id];
    if (!correct) {
      e.missed = true;
      // Retain suggested branches only. Never persist the raw answers.
      const review = opts.flatMap((o,i) => o.review && marks.has(i)!==o.correct ? [o.review] : []);
      if (review.length) e.review = [...new Set(review)];
    }
    if (correct) {
      e.quizPassed = true;
      if (previous.missed) e.recovered = true;
    }
    return correct;
  }
  function milestones(db,p) {
    const entries = Object.entries(p.evidence).filter(([id]) => db.skills.has(id));
    const earned = [];
    if (entries.some(([,e]) => e.quizPassed)) earned.push('First check');
    if (entries.some(([,e]) => e.recovered)) earned.push('Second wind');
    const shared = new Map();
    for (const goal of db.goals.values()) {
      const steps = core.plan(db,[{id:goal.id,level:5}]).steps;
      for (const {skill} of steps) shared.set(skill.id,(shared.get(skill.id)||0)+1);
    }
    if (entries.some(([id,e]) => e.state === 'passed' && shared.get(id)>1))
      earned.push('Shared foundation');
    return earned;
  }
  return {empty, validate, record, credited, rate, infer, curriculum, grade, milestones};
})(typeof module !== 'undefined' ? require('./core') : HKO);
if (typeof module !== 'undefined') module.exports = Learner;
