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
    for (const [key,l] of Object.entries(p.levels))
      assert(id(key) && Number.isInteger(l) && l >= 1 && l <= 5, 'Invalid saved level');
    for (const [key,e] of Object.entries(p.evidence)) {
      assert(id(key) && obj(e) && ['passed','checked','practice','untried'].includes(e.state) &&
        typeof e.note === 'string' && typeof e.at === 'string' && Number.isFinite(Date.parse(e.at)),
        'Invalid learner evidence for ' + key);
    }
    return p;
  }
  function record(p, id, state, note = p.evidence[id]?.note || '') {
    p.evidence[id] = {...p.evidence[id], state, note, at:new Date().toISOString()};
  }

  function infer(db, profile) {
    validate(profile);
    const direct = new Set(), via = new Map(), gaps = new Set();
    for (const [id,e] of Object.entries(profile.evidence)) {
      if (!db.skills.has(id)) continue; // Keep evidence for packs currently absent.
      if (e.state === 'passed' || e.state === 'checked') direct.add(id);
      if (e.state === 'practice') gaps.add(id);
    }
    for (const root of direct) {
      const seen = new Set();
      function visit(id) {
        if (seen.has(id) || gaps.has(id)) return;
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

  function curriculum(db, selections, profile) {
    const {direct, via, gaps} = infer(db,profile);
    const known = [...direct, ...via.keys()];
    const plan = core.plan(db, selections, known, {bypass:[],perSession:profile.perSession});
    for (const step of plan.steps) {
      const id = step.skill.id;
      step.credit = direct.has(id) ? profile.evidence[id].state : via.has(id) ? 'inferred' : gaps.has(id) ? 'practice' : 'untried';
      step.via = via.get(id) || [];
    }
    // Probe only meaningful goal performances, deepest first. Never walk
    // through every atomic prerequisite as a mandatory intake questionnaire.
    const probes = plan.goals.flatMap(g => g.levels.slice(0,g.level).reverse().flatMap(l => l.targets));
    plan.probes = [...new Set(probes)].filter(id => !known.includes(id) && !gaps.has(id));
    return plan;
  }
  function grade(p, skill, selected) {
    const opts = skill.quiz.options;
    const marks = new Set(selected);
    assert(marks.size && [...marks].every(i => Number.isInteger(i) && i >= 0 && i < opts.length),
      'Select at least one valid answer');
    const correct = opts.every((o,i) => o.correct === marks.has(i));
    const previous = p.evidence[skill.id] || {};
    record(p, skill.id, correct ? 'checked' : 'practice');
    const e = p.evidence[skill.id];
    if (!correct) e.missed = true;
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
  return {empty, validate, record, infer, curriculum, grade, milestones};
})(typeof module !== 'undefined' ? require('./core') : HKO);
if (typeof module !== 'undefined') module.exports = Learner;
