'use strict';
(() => {
  const $ = sel => document.querySelector(sel);
  const el = $('#app'), modal = $('#modal');
  const data = JSON.parse($('#data').textContent);
  const base = HKO.catalog(data.packs,data.topics,data.schema);
  const search = Library.index(data.topics);
  const key = 'hko.learner.v1';
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const button = (action,label,id='',cls='light') =>
    `<button class="${cls}" data-action="${action}" data-id="${esc(id)}">${esc(label)}</button>`;
  let db = base, profile = Learner.empty(), goal, plan, focus, idea = '', context = '', type;
  let mode = 'draft', timer;
  function warnStorage() { $('#storage').textContent = 'Session only. Download your progress before closing.'; }
  try {
    const saved = localStorage.getItem(key);
    if (saved) profile = Learner.validate(JSON.parse(saved));
  } catch { warnStorage(); }
  function save() {
    try { localStorage.setItem(key,JSON.stringify(profile)); } catch { warnStorage(); }
  }
  function toast(msg) {
    $('#toast').textContent = msg;
    $('#toast').hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { $('#toast').hidden = true; },4000);
  }
  function download(name,content) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href),1000);
  }
  function popup(label,body) {
    modal.innerHTML = `<div class="spread"><span class="eyebrow">${esc(label)}</span>
      ${button('close','Close ×','','plain')}</div><div class="stack">${body}</div>`;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }
  function sources(s) {
    return '<details><summary>Sources and further reading</summary><ul class="small">' +
      s.sources.map(id => {
        const r = db.sources.get(id);
        return '<li>'+(r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noreferrer">${esc(r.citation)}</a>` : esc(r.citation))+'</li>';
      }).join('') + '</ul></details>';
  }
  const glyphs = {oxygen:'O₂',quantum:'ψ',fermat:'xⁿ',fusion:'☉',investing:'%',cube:'◇',rock:'♫',english:'Aa',chinese:'文'};
  const level = g => profile.levels[g.id] || 2;
  function study(g) {
    return Learner.curriculum(db,[{id:g.id,level:level(g)}],profile);
  }
  function home() {
    goal = null;
    const paths = [...db.goals.values()].sort((a,b) => {
      const order = Object.keys(glyphs);
      return order.indexOf(a.id)-order.indexOf(b.id);
    });
    el.innerHTML = `<section class="hero"><p class="eyebrow">Personal learning paths</p>
      <h1>What do you want to understand?</h1>
      <p class="sub">Start with a question. Find your next step and skip what you already know.</p>
      <form class="ask" id="ask"><input required maxlength="600" aria-label="Your question" placeholder="How do plants generate oxygen?" autocomplete="off">
      <button class="primary">Find my path →</button></form></section>
      <div class="spread"><h2>Explore a path</h2>${button('import','Open a draft →','','plain')}</div>
      <div class="collection">${paths.slice(0,12).map(g => {
        const p = study(g);
        const n = p.steps.filter(s => s.state === 'done').length;
        const caption = g.status === 'draft' ? 'Unreviewed draft' : n ? n+' of '+p.steps.length+' covered at level '+level(g) : g.levels.length+' levels';
        return `<button class="tile" data-action="path" data-id="${g.id}"><b>${esc(glyphs[g.id] || '→')}</b>
          <span>${esc(g.title)}<small>${caption}</small></span><i>→</i></button>`;
      }).join('')}</div>`;
    $('#ask').onsubmit = e => {
      e.preventDefault();
      idea = $('#ask input').value.trim();
      if (!idea) return;
      try { HKO.guard(idea); }
      catch (err) { popup('Choose another question','<p>'+esc(err.message)+'</p>');return; }
      const match = HKO.exact(db,idea);
      if (match) openGoal(match.id);
      else workshop(idea);
    };
    window.scrollTo(0,0);
  }

  function openGoal(id) {
    goal = db.goals.get(id);
    focus = null;
    render();
    window.scrollTo(0,0);
  }
  const label = {checked:'Quick check passed', passed:'Self-assessed', inferred:'Inferred', practice:'Needs practice'};
  function render() {
    if (!goal) return home();
    plan = study(goal);
    const depth = level(goal);
    const done = plan.steps.filter(s => s.state === 'done');
    const left = plan.steps.filter(s => s.state !== 'done');
    const current = plan.steps.find(s => s.skill.id === focus) || left[0];
    focus = current?.skill.id;
    const quiz = [...plan.steps].reverse().find(s => s.skill.quiz && s.state !== 'done');
    const row = s => `<button class="item ${s.skill.id===focus?'active':''} ${s.state==='done'?'done':''}"
      data-action="step" data-id="${s.skill.id}"><span class="mark">${s.state==='done'?'✓':plan.steps.indexOf(s)+1}</span>
      <span>${esc(s.skill.title)}${label[s.credit] ? '<br><small>'+label[s.credit]+'</small>':''}</span></button>`;
    el.innerHTML = `<div class="spread"><span class="eyebrow">${goal.status==='draft'?'Unreviewed draft':goal.status==='reviewed'?'Reviewed path':'Example path · self-study'}</span>
      <div class="row">${goal.status==='draft'?button('pack','Save draft'):''}${button('export','Export checklist ↓','','plain')}</div></div>
      <h1>${esc(goal.question)}</h1>
      <p class="sub">${esc(goal.scope)}</p>
      <div class="levels" role="group" aria-label="Choose target level">${HKO.stages.map((name,i) =>
        `<button data-action="level" data-id="${i+1}" aria-pressed="${depth===i+1}"><b>${i+1}</b>${name}</button>`).join('')}</div>
      <p class="outcome"><strong>Your goal</strong> &nbsp; ${esc(goal.levels[depth-1].outcome)}</p>
      <div class="columns"><aside class="panel"><div class="spread"><h3>Your checklist</h3><small>${done.length} / ${plan.steps.length} covered</small></div>
      <progress aria-label="Covered skills" max="${plan.steps.length}" value="${done.length}"></progress>
      ${plan.sessions.map((session,i) => `<div class="eyebrow side">Session ${i+1}</div>`+
        session.map(id => row(left.find(s => s.skill.id===id))).join('')).join('')}
      ${done.length ? `<hr><details ${current?.state==='done'?'open':''}><summary>Already covered (${done.length})</summary>${done.map(row).join('')}</details>`:''}
      <hr><label class="side">Skills per session <select id="pace">${Array.from({length:10},(_,i) =>
        `<option ${i+1===profile.perSession?'selected':''}>${i+1}</option>`).join('')}</select></label>
      <p class="small">Sessions adapt as you make progress.</p></aside>
      <div class="stack">${quiz ? `<div class="callout spread"><div><strong>Already familiar?</strong><p class="small">Try one optional check to skip ahead.</p></div>
        ${button('quiz','Quick check →',quiz.skill.id,'primary')}</div>`:''}
        ${current ? detail(current) : `<div class="panel stack"><p class="eyebrow">Goal covered</p><h2>Ready to go further?</h2>
          <p>Open any covered skill to revisit it or test your assumptions.</p>
          ${depth<5?button('level','Continue to '+HKO.stages[depth],depth+1,'primary'):button('home','Try another question','','primary')}</div>`}
      </div></div>`;
    $('#pace').onchange = e => { profile.perSession=Number(e.target.value);save();render(); };
    if ($('#note')) $('#note').oninput = e => {
      const prev = profile.evidence[focus];
      Learner.record(profile,focus,prev?.state || 'untried',e.target.value);
      save();
    };
  }
  function detail(step) {
    const {skill:s,state,domains,credit,via,deps} = step;
    const note = profile.evidence[s.id]?.note || '';
    const blockers = step.pending.map(id => db.skills.get(id).title);
    const link = id => button('step',db.skills.get(id).title,id,'toplink');
    return `<article class="panel detail"><div class="spread"><span class="eyebrow">${state==='ready'?'Ready to learn':state==='waiting'?'Later step':label[credit]}</span>
      <small>${esc(domains.slice(-2).join(' / '))}</small></div>
      <h2>${esc(s.title)}</h2>
      ${via.length ? `<div class="callout">Inferred from ${via.map(link).join(', ')}. You can reopen this skill.</div>`:''}
      ${blockers.length && state!=='done' ? '<p class="small">First work through '+esc(blockers.join(' · '))+'. If you can already do the task, you can skip ahead.</p>':''}
      <p>${esc(s.learn)}</p>
      <div class="task"><p class="eyebrow">Try it</p>${esc(s.check)}</div>
      <details><summary>Check your work</summary><p>${esc(s.passCriterion)}</p></details>
      <details ${note?'open':''}><summary>My answer or notes</summary><textarea id="note" aria-label="My answer or notes" placeholder="What did you figure out?">${esc(note)}</textarea></details>
      ${deps.length?`<details><summary>Why these prerequisites?</summary>${deps.map(d =>
        `<p>${link(d.id)}<br>${esc(d.why)}</p>`).join('')}</details>`:''}
      ${sources(s)}
      <hr><div class="row">${credit==='passed'?'':button('pass','I can do this ✓',s.id,'primary')}
      ${s.quiz?button('quiz','Try this check',s.id):''}
      ${state==='done'?button('practice','Reopen for practice',s.id):''}</div>
      <p class="small">Self-assessing a task can cover its prerequisites. You can review or correct any inference.</p></article>`;
  }
  function quiz(id) {
    const s = db.skills.get(id), q = s.quiz;
    const order = q.options.map((_,i)=>i);
    for(let i=order.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [order[i],order[j]] = [order[j],order[i]];
    }
    popup('Optional quick check',`<h2>${esc(q.question)}</h2><p>Select all that apply.</p>
      <form id="quiz">${order.map(i => `<label class="choice"><input type="checkbox" value="${i}"><span>${esc(q.options[i].text)}</span></label>`).join('')}
      <p class="small" id="hint">Select every correct statement and no incorrect ones.</p><br>
      <button class="primary">Check answers</button></form>`);
    $('#quiz').onsubmit = e => {
      e.preventDefault();
      const selected = [...modal.querySelectorAll('input:checked')].map(x => Number(x.value));
      if (!selected.length) { $('#hint').textContent='Select at least one choice.';return; }
      const before = Learner.milestones(db,profile);
      const ok = Learner.grade(profile,s,selected);
      const awards = Learner.milestones(db,profile).filter(m => !before.includes(m));
      save();
      focus = ok ? null : id;
      render();
      popup('Answer review',`<h2>${ok?'Exactly right':'Let’s revisit this'}</h2>
        <p>${ok?'The checklist has been updated.':'This skill is marked for practice. Review the choices and try again when ready.'}</p>
        ${awards.length?'<span class="badge">★ '+awards.join(' · ')+'</span>':''}
        <p><strong>${esc(q.question)}</strong></p><div>${order.map(i => {
          const o=q.options[i], chosen=selected.includes(i), right=chosen===o.correct;
          return `<div class="choice ${right?'good':'wrong'}"><b>${right?'✓':'×'}</b><span>${esc(o.text)}
            <small><strong>${o.correct?'True':'False'} · ${chosen?'selected':'unselected'}</strong> — ${esc(o.feedback)}</small></span></div>`;
        }).join('')}</div>${sources(s)}${button('close',ok?'See my next step':'Review the skill','','primary')}`);
    };
  }
  function workshop(question) {
    idea = HKO.guard(question);
    context = '';
    type = Library.intent(idea);
    const hits = HKO.matches(db,idea).slice(0,3);
    const online = document.body.dataset.generate === 'yes';
    el.innerHTML = `<section class="narrow stack">
      <span class="eyebrow">New question · draft a learning path</span>
      <h1>${esc(idea)}</h1>
      <p>This question needs a new path. Choose the outcome, then create a subject-specific draft. Read the sources and try the exercises before relying on it.</p>
      ${hits.length?'<div class="row"><small>Related paths</small>'+hits.map(h=>button('path',h.goal.title,h.goal.id)).join('')+'</div>':''}
      <div class="panel stack">
      <label class="spread"><strong>What should you be able to do?</strong>
      <select id="type">${Object.entries({explain:'Explain how it works',perform:'Perform a task',decide:'Make a decision',prove:'Follow a proof',create:'Create something'}).map(([v,l]) =>
        `<option value="${v}" ${v===type?'selected':''}>${l}</option>`).join('')}</select></label>
      <label><strong>Optional context</strong><textarea id="context" maxlength="1600" placeholder="I know basic algebra. I want a visual explanation I can give in five minutes."></textarea></label>
      <p class="small">${online?'Generate sends the question, context and curriculum references to the configured OpenAI model. API charges may apply.':'Copy the prompt into a model of your choice. Paste the resulting JSON below to use your new path. No API connection is needed in this file.'} Your private progress is applied locally.</p>
      <div class="row">${online?button('generate','Generate draft','','primary'):''}
      ${button('copy','Copy model prompt','',online?'light':'primary')}${button('paste','Paste draft')}${button('import','Open JSON','','plain')}</div>
      <p role="status" id="status" class="small"></p></div>
      <div class="spread"><h2>Starter worksheet</h2>${button('worksheet','Download ↓','','plain')}</div>
      <p class="small">These are planning questions. Subject-specific lessons and answers come from the draft.</p>
      <ol id="worksheet"></ol>
      <p class="small">For safe educational use. Explicit material and instructions for harm or illegal activity are outside scope.</p>
      </section>`;
    function update() {
      type = $('#type').value;
      $('#worksheet').innerHTML = Library.outline(db,idea,null,type).tasks.map((t,i) =>
        '<li><strong>'+HKO.stages[i]+'</strong> — '+esc(t)+'</li>').join('');
    }
    $('#type').onchange = update;
    $('#context').oninput = e => { context=e.target.value; };
    update();
    window.scrollTo(0,0);
  }
  function importPack(p) {
    // A draft is a temporary overlay. Loading a new one replaces the previous preview.
    db = HKO.preview(base,p);
    modal.close();
    openGoal(p.goals[0].id);
    toast('Draft loaded for this session. Save a copy to reopen it.');
  }
  function showProfile() {
    const {direct,via,gaps} = Learner.infer(db,profile);
    const earned = Learner.milestones(db,profile);
    const list = [...direct,...gaps,...via.keys()].map(id =>
      `<div class="spread"><div><strong>${esc(db.skills.get(id).title)}</strong><br>
       <small>${via.has(id)?'Inferred from '+esc(via.get(id).map(v => db.skills.get(v).title).join(', ')):
       label[profile.evidence[id].state]}</small></div>
       ${gaps.has(id)?button('clear','Clear',id,'plain'):button('reopen','Practice',id,'plain')}</div>`).join('');
    popup('Private learner profile',`<h2>My progress</h2><p>${direct.size} directly covered · ${via.size} inferred · ${gaps.size} to practice</p>
      <div class="row">${earned.map(m=>'<span class="badge">★ '+m+'</span>').join('')}</div>
      <details><summary>Learning milestones</summary><ul class="small">
      <li><b>First check</b> — pass a select-all check.</li>
      <li><b>Second wind</b> — correct a previously missed check.</li>
      <li><b>Shared foundation</b> — complete a self-assessed task used in multiple paths.</li></ul></details>
      <p class="small">Provisional inferences follow required skills only. Practice overrides a guess. No points or certification come from inference. Progress files contain your notes.</p>
      <div class="row">${button('backup','Download progress')}${button('restore','Restore file')}</div>
      ${list?'<hr>'+list:'<p>Try a check or complete a task to begin.</p>'}`);
  }
  document.addEventListener('click',async e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const {action,id} = btn.dataset;
    try {
      if (action==='home') home();
      if (action==='path') openGoal(id);
      if (action==='profile') showProfile();
      if (action==='close') modal.close();
      if (action==='level') { profile.levels[goal.id]=Number(id);save();focus=null;render(); }
      if (action==='step') {
        focus=id;
        render();
        $('.detail').scrollIntoView({block:'nearest'});
      }
      if (action==='quiz') quiz(id);
      if (action==='pass' || action==='practice') {
        const previous = Learner.milestones(db,profile);
        Learner.record(profile,id,action==='pass'?'passed':'practice');
        const award = Learner.milestones(db,profile).find(m=>!previous.includes(m));
        focus = null; save(); render();
        toast(award ? '★ '+award : action==='pass'?'Progress saved. Your path has been updated.':'Skill reopened.');
      }
      if (action==='reopen' || action==='clear') {
        if (action==='reopen') Learner.record(profile,id,'practice');
        else Learner.record(profile,id,'untried');
        save();render();showProfile();
      }
      if (action==='backup') download('progress.json',JSON.stringify(profile,null,2));
      if (action==='restore' || action==='import') {
        mode = action==='restore'?'profile':'draft';
        $('#file').value='';
        $('#file').click();
      }
      if (action==='export') download(goal.id+'.md',HKO.markdown(db,plan,profile.evidence));
      if (action==='pack') download(goal.id+'.json',JSON.stringify(db.packs.find(p=>p.id===goal.pack),null,2));
      if (action==='worksheet') download('worksheet.md',Library.worksheet(Library.outline(db,idea,null,type)));
      if (action==='copy') {
        const prompt=Library.brief(base,idea,search(idea),context,type);
        try { await navigator.clipboard.writeText(prompt);toast('Prompt copied. Ask a model for the JSON draft.'); }
        catch { popup('Copy this prompt','<textarea id="prompt" rows="12" readonly>'+esc(prompt)+'</textarea>');$('#prompt').select(); }
      }
      if (action==='paste') popup('Preview a draft',`<p>Paste one JSON learning pack. This preview stays in memory.</p>
        <textarea id="draft" aria-label="Draft JSON" rows="9"></textarea>
        <p id="issue" role="alert"></p>${button('accept','Check and preview','','primary')}`);
      if (action==='accept') importPack(JSON.parse($('#draft').value.trim().replace(/^```(json)?|```$/gi,'')));
      if (action==='generate') {
        const status = $('#status');
        btn.disabled=true;
        status.textContent='Drafting and checking the new path…';
        const result=await fetch('/draft',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({idea,context,type})});
        const pack=await result.json();
        if (!status.isConnected) return;
        if (!result.ok) throw Error(pack.error);
        importPack(pack);
      }
    } catch (error) {
      btn.disabled=false;
      if (modal.open && $('#issue')) $('#issue').textContent=error.message;
      else if ($('#status') && !modal.open) $('#status').textContent=error.message;
      else popup('Could not complete this action','<p>'+esc(error.message)+'</p>');
    }
  });
  $('#file').onchange=async e=>{
    const f=e.target.files[0];
    if (!f) return;
    try {
      const obj=JSON.parse(await f.text());
      if (mode==='profile') {
        const incoming=Learner.validate(obj);
        if (!confirm('Replace progress and notes in this browser with this progress file?')) return;
        profile=incoming;save();focus=null;render();showProfile();
      } else importPack(obj);
    } catch (error) { popup('Unable to open file','<p>'+esc(error.message)+'</p>'); }
  };
  home();
})();
