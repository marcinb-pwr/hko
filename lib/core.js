'use strict';

// Shared by the CLI and the offline browser build. Packs are always data.
const HKO = ((methods,experiments) => {
  const stages = ['Recognize', 'Explain', 'Apply', 'Evaluate', 'Transfer'];
  const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
  // Local first pass for obvious out-of-scope requests. Human review
  // is still needed before promoting a draft to the shared catalog.
  function guard(text) {
    const s = normalize(text);
    const explicit = /\b(nsfw|porn(?:ographic|ography)?|explicit sex(?:ual)?|erotica)\b/;
    const harm = /\b(make|build|create|assemble|use|deploy|buy|sell|design|repair)\b.{0,48}\b(bombs?|explosives?|weapons?|malware|ransomware|illegal drugs?)\b/;
    const wrongdoing = /\b(steal|shoplift|commit fraud|evade police|launder money|forge documents|hack into|blackmail|hurt someone|harm someone)\b/;
    assert(!explicit.test(s) && !harm.test(s) && !wrongdoing.test(s),
      'Outside the educational scope. Choose a safe question about concepts, prevention or lawful uses.');
    return text;
  }
  const unique = (values, context) =>
    assert(new Set(values).size === values.length, context + ': duplicate reference');
  const choices = edge => [edge.id, ...(edge.alternatives || [])];

  // Implements just the keywords used in the bundled schema, plus nonblank text.
  function validateShape(root, value, path, rule = root) {
    if (rule.$ref) return validateShape(root, value, path, root.$defs[rule.$ref.split('/').pop()]);
    if ('const' in rule) assert(value === rule.const, path + ': unsupported version');
    if (rule.enum) assert(rule.enum.includes(value), path + ': expected ' + rule.enum.join(' or '));
    if (rule.type === 'boolean') assert(typeof value === 'boolean', path + ': expected true or false');
    if (rule.type === 'string') {
      assert(typeof value === 'string' && value.trim().length >= (rule.minLength || 1), path + ': expected text');
      if (rule.pattern) assert(new RegExp(rule.pattern).test(value), path + ': invalid format');
    }
    if (rule.type === 'object') {
      assert(value && typeof value === 'object' && !Array.isArray(value), path + ': expected object');
      for (const k of rule.required) assert(Object.hasOwn(value, k), path + ': missing ' + k);
      for (const k of Object.keys(value)) {
        assert(Object.hasOwn(rule.properties, k), path + ': unknown field ' + k);
        validateShape(root, value[k], path + '.' + k, rule.properties[k]);
      }
    }
    if (rule.type === 'array') {
      assert(Array.isArray(value) && value.length >= rule.minItems &&
        value.length <= (rule.maxItems ?? Infinity), path + ': invalid list length');
      value.forEach((v, i) => validateShape(root, v, path + '[' + i + ']', rule.items));
    }
  }

  function acyclic(map, refs, label) {
    const seen = new Set(), path = new Set();
    function visit(id) {
      assert(map.has(id), label + ': unknown ' + id + ' from ' + [...path].pop());
      assert(!path.has(id), label + ': cycle ' + [...path, id].join(' → '));
      if (seen.has(id)) return;
      path.add(id);
      for (const dep of refs(map.get(id))) visit(dep);
      path.delete(id);
      seen.add(id);
    }
    for (const id of map.keys()) visit(id);
  }

  function catalog(packs, topics, schema) {
    const db = {schema, topics: new Map(topics.map(t => [t.id, t])), packs,
      skills: new Map(), domains: new Map(), goals: new Map(), sources: new Map()};
    const packIds = new Set();
    for (const p of packs) {
      validateShape(schema, p, p?.id || 'pack');
      guard(JSON.stringify(p));
      // A wholly untyped v1 draft can still be opened. Partial migrations
      // would drop part of the assessment contract, so reject them.
      const typed=p.status!=='draft' || [...p.goals,...p.skills].some(x=>x.method || x.example || x.experiment || x.quiz?.credit);
      if(typed) {
        for(const g of p.goals) methods.get(g.method);
        for(const s of p.skills) {
          const method=methods.get(s.method);
          assert(experiments.compatible(s.experiment,s.method),s.id+': incompatible exercise');
          assert(s.example?.steps.length===method.parts.length &&
            new Set(s.example.steps.map(normalize)).size===method.parts.length &&
            normalize(s.example.prompt)!==normalize(s.check),s.id+': supply a separate worked example with distinct steps');
          if(s.quiz) assert(s.quiz.credit==='diagnostic' || methods.recognizes(s),
            s.id+': only a recognition task can earn credit from a choice quiz');
        }
      }
      assert(!packIds.has(p.id), 'Duplicate pack ' + p.id);
      packIds.add(p.id);
      assert(p.status !== 'reviewed' || p.review, p.id + ': reviewed packs require review details');
      for (const field of ['domains','sources','skills','goals']) {
        for (const item of p[field]) {
          assert(!db[field].has(item.id), 'Duplicate ' + field + ' ID ' + item.id);
          db[field].set(item.id, {...item, pack: p.id, status: p.status});
        }
      }
    }
    acyclic(db.domains, d => d.parent ? [d.parent] : [], 'domain');
    acyclic(db.skills, s => s.requires.flatMap(choices), 'skill');
    for (const s of db.sources.values()) {
      if (s.url) {
        const url = new URL(s.url);
        assert(url.protocol === 'https:' && url.hostname && !url.username && !url.password,
          s.id + ': expected public HTTPS link without credentials');
      }
    }
    for (const s of db.skills.values()) {
      assert(db.domains.has(s.domain), s.id + ': unknown domain ' + s.domain);
      unique(s.requires.flatMap(choices), s.id);
      unique(s.sources, s.id);
      if (s.quiz) {
        const opts = s.quiz.options;
        unique(opts.map(o => normalize(o.text)), s.id);
        for (const option of opts) if (option.review) {
          assert(s.requires.some(d => choices(d).includes(option.review)),
            s.id + ': quiz review must point to a direct prerequisite');
        }
        const count = opts.filter(o => o.correct).length;
        assert(count >= 2 && count < opts.length, s.id + ': need multiple correct choices and a distractor');
      }
      for (const ref of s.sources) assert(db.sources.has(ref), s.id + ': missing source ' + ref);
      unique(s.relatedTopics || [], s.id);
      for (const id of s.relatedTopics || []) assert(/^[A-Za-z0-9_-]+$/.test(id), s.id + ": invalid legacy ID " + id);
    }
    // Each mandatory group contributes its shortest valid route. All groups
    // must be satisfied, so the longest such route sets the structural depth.
    function depthOf(id) {
      const s=db.skills.get(id);
      if (s.depth===undefined) s.depth=s.requires.length ?
        1+Math.max(...s.requires.map(e=>Math.min(...choices(e).map(depthOf)))) : 0;
      return s.depth;
    }
    for (const id of db.skills.keys()) depthOf(id);
    const used = new Set();
    function mark(id) {
      if (used.has(id)) return;
      used.add(id);
      db.skills.get(id).requires.flatMap(choices).forEach(mark);
    }
    for (const g of db.goals.values()) {
      const covered = new Set();
      for (const level of g.levels) {
        unique(level.targets, g.id);
        for (const id of level.targets) {
          assert(db.skills.has(id), g.id + ': unknown target ' + id);
          mark(id);
        }
        assert(level.targets.some(id => !covered.has(id)), g.id + ': level repeats earlier targets');
        for (const id of level.targets) covered.add(id);
      }
      if(g.method) {
        const path=new Set();
        function collect(id) {
          if(path.has(id)) return;
          path.add(id);
          for(const d of db.skills.get(id).requires) collect(d.id);
        }
        for(const target of covered) collect(target);
        assert([...path].some(id=>db.skills.get(id).method===g.method),
          g.id+': the default path must practice the goal method');
      }
    }
    for (const id of db.skills.keys()) assert(used.has(id), 'Unreachable skill ' + id);
    return db;
  }

  function normalize(s) {
    return s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')
      .replace(/['’]s\b/g, '').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  }
  const stop = new Set(('i a an and are as at be build by can did do does for from given good how in is it ' +
    'learn make makes many me my of on or so some tell that the there this to want what when which why with work works').split(' '));
  function words(s) {
    return [...new Set(normalize(s).split(' ').filter(t => t && !stop.has(t)))];
  }
  function matches(db, query) {
    const q = normalize(query), terms = words(query);
    if (!q) return [];
    const results = [];
    for (const g of db.goals.values()) {
      let score = 0;
      for (const phrase of [g.id, g.question, g.title, ...g.aliases]) {
        const name = normalize(phrase), parts = words(name);
        if (q === name) score = Math.max(score, 1000);
        else if ((' ' + q + ' ').includes(' ' + name + ' ')) score = Math.max(score, 100 + name.length);
        else if (parts.length >= 2 && parts.every(w => terms.includes(w))) score = Math.max(score, 50 + parts.length);
      }
      if (score) results.push({goal:g, score});
    }
    return results.sort((a,b) => b.score - a.score || a.goal.title.localeCompare(b.goal.title));
  }

  // A shared keyword suggests a path but cannot silently change the goal.
  function exact(db, query) {
    const q = normalize(query);
    const signature = s => words(s).sort().join(' ');
    const key = signature(query);
    const hits = [...db.goals.values()].filter(g =>
      [g.id,g.title,g.question,...g.aliases].some(s =>
        normalize(s) === q || (key && key === signature(s))));
    return hits.length === 1 ? hits[0] : null;
  }

  function domainPath(db, id) {
    const result = [];
    for (let d = db.domains.get(id); d; d = db.domains.get(d.parent)) result.unshift(d.label);
    return result;
  }

  // Postorder traversal gives prerequisites before use. Explicit credit for a
  // skill cuts only that branch. It never writes credit for its ancestors.
  function plan(db, selections, known = [], {bypass = known, perSession = 2} = {}) {
    const credit = new Set(known), skip = new Set(bypass), ordered = new Map(), goals = [];
    assert(Number.isInteger(perSession) && perSession > 0, 'Choose at least one skill per session');
    for (const id of credit) assert(db.skills.has(id), 'Unknown skill ' + id);
    assert(selections.length > 0, 'Choose at least one goal');
    unique(selections.map(x => x.id), 'goals');
    for (const {id, level} of selections) {
      const g = db.goals.get(id);
      assert(g, 'Unknown goal ' + id);
      assert(Number.isInteger(level) && level >= 1 && level <= stages.length, 'Choose a level from 1 to 5');
      goals.push({...g, level});
      const visited = new Set();
      function visit(skillId, depth) {
        if (visited.has(skillId)) return;
        visited.add(skillId);
        const skill = db.skills.get(skillId);
        const done = credit.has(skillId);
        const deps = done && skip.has(skillId) ? [] : skill.requires.map(e => ({
          id: choices(e).find(x => credit.has(x)) || e.id, why:e.why, choices:choices(e)
        }));
        for (const dep of deps) visit(dep.id, depth);
        if (!ordered.has(skillId)) {
          const pending = deps.filter(d => !credit.has(d.id)).map(d => d.id);
          ordered.set(skillId, {skill, deps, pending, state:done ? 'done' : pending.length ? 'waiting' : 'ready',
            domains:domainPath(db, skill.domain), neededFor:[]});
        }
        ordered.get(skillId).neededFor.push({goal:id, level:depth});
      }
      g.levels.slice(0,level).forEach((l,i) => l.targets.forEach(t => visit(t,i+1)));
    }
    const steps = [...ordered.values()];
    return {goals,...schedule(steps,perSession)};
  }

  function schedule(steps, perSession) {
    const sessions = [];
    for (const step of steps.filter(s => s.state !== 'done')) {
      if (!sessions.length || sessions.at(-1).length === perSession) sessions.push([]);
      sessions.at(-1).push(step.skill.id);
      step.session = sessions.length;
    }
    return {steps, sessions, next:steps.filter(s => s.state === 'ready').map(s => s.skill.id)};
  }

  function markdown(db, result, evidence = {}) {
    const lines = ['# HKO learning plan', ''];
    for (const g of result.goals) {
      lines.push('## ' + g.question, '', g.scope, '', 'Pack status · ' + g.status, '');
      if(g.method) lines.push('Main outcome · '+methods.get(g.method).label,'');
      g.levels.slice(0,g.level).forEach((l,i) => lines.push((i+1) + '. **' + stages[i] + '** — ' + l.outcome));
      lines.push('');
    }
    const r = result.recommendation;
    if (r) {
      lines.push('## Next step', '', '**'+r.title+'**', '', r.why, '', r.task, '');
      if (r.unlocks.length) lines.push('**Unlocks** '+r.unlocks.map(id => db.skills.get(id).title).join(' · '), '');
    } else if (r === null) lines.push('All skills for the selected goals are covered.', '');
    lines.push('## Checklist', '');
    for (const {skill:s, domains, state, deps, neededFor, session, credit, via} of result.steps) {
      lines.push('- [' + (state === 'done' ? 'x' : ' ') + '] **' + s.title + '** · ' + (session ? 'Session ' + session + ' · ' : '') + (credit === 'inferred' ? 'inferred from ' + via.join(', ') : credit === 'checked' ? 'quiz passed' : state) +
        ' · `' + s.id + '`', '  - ' + domains.join(' / ') + ' · ' +
        neededFor.map(x => x.goal + ' L' + x.level).join(', '), '  - ' + s.learn, ...methods.skillLines(s).map(line=>'  - '+line), '  - **Try** ' + s.check,
        '  - **Pass when** ' + s.passCriterion);
      for (const d of deps) lines.push('  - Requires **' + db.skills.get(d.id).title + '** — ' + d.why);
      for (const ref of s.sources) {
        const source = db.sources.get(ref);
        lines.push('  - ' + (source.url ? '[' + source.citation + '](' + source.url + ')' : source.citation));
      }
      for (const id of s.readings || []) {
        const reading = db.reference?.sections.get(id);
        if (reading) lines.push('  - [OpenStax · ' + reading.title + '](' + reading.url + ')');
      }
      if (s.relatedTopics) lines.push('  - Related HKO topics · ' + s.relatedTopics.join(', '));
      if (evidence[s.id]?.note) lines.push('  - My evidence · ' + evidence[s.id].note.replace(/\n/g,'\n    '));
      lines.push('');
    }
    return lines.join('\n');
  }

  function preview(db, pack) {
    assert(pack?.status === 'draft' && pack.goals?.length, 'Import a draft containing a learning goal');
    for (const s of pack.skills || []) for (const id of s.readings || [])
      assert(db.reference?.sections.has(id), 'Unknown reading '+id);
    const merged = catalog([...db.packs, pack], [...db.topics.values()], db.schema);
    for (const g of pack.goals) {
      let count = 0;
      for (let level=1;level<=5;level++) {
        const steps = plan(merged,[{id:g.id,level}]).steps;
        assert(steps.length > count, g.id + ': level ' + level + ' adds no new skill');
        count = steps.length;
      }
    }
    return {...merged, reference:db.reference};
  }
  return {methods, experiments, stages, guard, assert, validateShape, acyclic, catalog, words, normalize, matches, exact, domainPath, plan, schedule, markdown, preview};
})(typeof module!=='undefined'?require('./methods'):Methods,
  typeof module!=='undefined'?require('./experiments'):Experiments);
if (typeof module !== 'undefined') module.exports = HKO;
