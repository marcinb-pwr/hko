'use strict';
(() => {
  const $ = sel => document.querySelector(sel);
  const el = $('#app'), modal = $('#modal');
  const data = JSON.parse($('#data').textContent);
  const base = HKO.catalog(data.packs,data.topics,data.schema);
  const search = Library.index(data.topics);
  let bookQuery = '';
  async function loadBooks() {
    const bytes=Uint8Array.from(atob($('#corpus').textContent),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const corpus=await new Response(stream).json();
    base.reference=Books.index(corpus.books,base.domains,corpus.classification);
    base.reference.concepts=Concepts.index(base.reference,corpus.references,base.domains,corpus.comparisons);
    base.reference.graph=Graph.index(base.reference,base.domains,corpus.graph,corpus.bridges);
    db.reference=base.reference;
    if ($('#library-caption')) $('#library-caption').textContent=libraryCaption();
    if ($('#reading-next')) $('#reading-next').innerHTML=readingNext(idea);
    if (goal && !modal.open && !$('.detail')?.contains(document.activeElement)) render();
  }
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
  modal.addEventListener('close',()=>{ if (!modal.open) modal.replaceChildren(); });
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
  function libraryCaption() {
    const n=base.reference?.concepts?.counts;
    return n ? 'Explore '+n.labels.toLocaleString('en-US')+' concepts →' : 'Browse the library →';
  }
  function home() {
    $('#toast').hidden=true;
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
      ${location.hostname==='marcinb-pwr.github.io'?'<p class="small"><a href="./">← Explore the knowledge atlas</a></p>':''}
      <div class="spread"><h2>Explore a path</h2><button data-action="books" class="plain" id="library-caption">${libraryCaption()}</button></div>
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
    $('#toast').hidden=true;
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
    const next = plan.recommendation;
    const current = plan.steps.find(s => s.skill.id === focus) || plan.steps.find(s => s.skill.id === next?.id);
    focus = current?.skill.id;
    const quiz = plan.placement && plan.placement !== focus && focus === next?.id ? db.skills.get(plan.placement) : null;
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
      <div class="stack">${quiz ? `<div class="shortcut spread"><span class="small">Already familiar? Skip ahead with one optional check.</span>
        ${button('quiz','Quick check →',quiz.id,'plain')}</div>`:''}
        ${next && focus!==next.id ? button('step','← Back to my next step',next.id,'plain') : ''}
        ${current ? detail(current) : `<div class="panel stack"><p class="eyebrow">Goal covered</p><h2>Ready to go further?</h2>
          <p>Open any covered skill to revisit it or test your assumptions.</p>
          ${depth<5?button('level','Continue to '+HKO.stages[depth],depth+1,'primary'):button('home','Try another question','','primary')}</div>`}
      </div></div>`;
    $('#pace').onchange = e => { profile.perSession=Number(e.target.value);save();render(); };
    if ($('#note')) $('#note').oninput = e => {
      if (!profile.evidence[focus]) Learner.record(profile,focus,'untried');
      profile.evidence[focus].note=e.target.value;
      save();
    };
  }
  function feedback(step) {
    const id=step.skill.id, fit=profile.evidence[id]?.fit;
    const labels={useful:'Useful',easy:'Too easy',hard:'Too hard'};
    let help='';
    if (fit==='useful') help='Saved in My progress.';
    if (fit==='easy') help=plan.placement && plan.placement!==id ?
      'Try a harder check to skip ahead. '+button('quiz','Try the check →',plan.placement,'toplink') :
      'If your answer meets the criteria, choose “I can do this” to move on.';
    if (fit==='hard') help=step.deps.length ?
      'Reopen a skill for practice. '+step.deps.map(d=>button('practice',db.skills.get(d.id).title,d.id,'toplink')).join(' · ') :
      'Open “Check your work” for guidance, then try the exercise again with it closed.';
    return `<div class="fit"><div class="spread"><strong>Was this a useful next step?</strong>
      <div class="row">${Object.entries(labels).map(([v,l])=>
        `<button data-action="fit" data-id="${v}" aria-pressed="${fit===v}">${l}</button>`).join('')}</div></div>
      ${help?'<p class="small" role="status">'+help+'</p>':''}</div>`;
  }
  function detail(step) {
    const {skill:s,state,domains,credit,via,deps} = step;
    const note = profile.evidence[s.id]?.note || '';
    const blockers = step.pending.map(id => db.skills.get(id).title);
    const link = id => plan.steps.some(t=>t.skill.id===id) ?
      button('step',db.skills.get(id).title,id,'toplink') : esc(db.skills.get(id).title);
    const next=plan.recommendation?.id===s.id ? plan.recommendation : null;
    const header=next ? (next.kind==='practice'?'Next step · practice':'Your next step') :
      state==='ready'?'Ready to learn':state==='waiting'?'Later step':label[credit];
    return `<article class="panel detail"><div class="spread"><span class="eyebrow">${header}</span>
      <small>${esc(domains.slice(-2).join(' / '))} · Prerequisite depth ${s.depth}</small></div>
      <h2>${esc(s.title)}</h2>
      ${next ? `<div class="reason"><strong>Why now?</strong> ${esc(next.why)}
        ${next.unlocks.length ? '<p><strong>Unlocks</strong> '+esc(next.unlocks.map(id=>db.skills.get(id).title).join(' · '))+'</p>' : ''}</div>`:''}
      ${via.length ? `<div class="callout">Inferred from ${via.map(link).join(', ')}. You can reopen this skill.</div>`:''}
      ${blockers.length && state!=='done' ? '<p class="small">First work through '+esc(blockers.join(' · '))+'. If you can already do the task, you can skip ahead.</p>':''}
      <p>${esc(s.learn)}</p>
      <div class="task"><p class="eyebrow">Try it</p>${esc(s.check)}</div>
      <details><summary>Check your work</summary><p>${esc(s.passCriterion)}</p></details>
      <details ${note?'open':''}><summary>My answer or notes</summary><textarea id="note" aria-label="My answer or notes" placeholder="What did you figure out?">${esc(note)}</textarea></details>
      ${deps.length?`<details><summary>Why these prerequisites?</summary>${deps.map(d =>
        `<p>${link(d.id)}<br>${esc(d.why)}</p>`).join('')}</details>`:''}
      ${s.readings?.length && base.reference?'<details><summary>Read in the library</summary>'+
        s.readings.map(id=>'<p>'+button('read',base.reference.sections.get(id).title,id,'toplink')+'</p>').join('')+'</details>':''}
      ${sources(s)}
      ${s.status!=='draft' ? tutor(s.id) : ''}
      <hr><div class="row">${state==='done' && credit!=='inferred'?'':button('pass','I can do this ✓',s.id,'primary')}
      ${s.quiz?button('quiz','Try this check',s.id):''}
      ${state==='done'?button('practice','Reopen for practice',s.id):''}</div>
      <p class="small">Self-assessing a task can cover its prerequisites. You can review or correct any inference.</p>
      ${next?feedback(step):''}</article>`;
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
      focus = null;
      render();
      popup('Answer review',`<h2>${ok?'Exactly right':'Let’s revisit this'}</h2>
        <p>${ok?'The checklist has been updated.':'This skill is marked for practice. Review the choices and try again when ready.'}</p>
        ${awards.length?'<span class="badge">★ '+awards.join(' · ')+'</span>':''}
        <p><strong>${esc(q.question)}</strong></p><div>${order.map(i => {
          const o=q.options[i], chosen=selected.includes(i), right=chosen===o.correct;
          return `<div class="choice ${right?'good':'wrong'}"><b>${right?'✓':'×'}</b><span>${esc(o.text)}
            <small><strong>${o.correct?'True':'False'} · ${chosen?'selected':'unselected'}</strong> — ${esc(o.feedback)}</small></span></div>`;
        }).join('')}</div>${sources(s)}${button('close',plan.recommendation?'Next → '+plan.recommendation.title:'See my progress','','primary')}`);
    };
  }
  function conceptList(query,limit=8,exact=false) {
    const index=base.reference?.concepts;
    if (!index) return '';
    const items=exact ? index.exact(query).slice(0,limit) : index.search(query,limit);
    if (!items.length) return '';
    return `<section class="panel term-list"><div class="spread"><h3>Study a concept</h3><span class="small">Recall · Distinguish · Apply</span></div>
      ${items.map(termRow).join('')}</section>`;
  }
  function termRow(r) {
    return `<button data-action="term" data-id="${esc(r.id)}" class="term-link"><span>${esc(r.term)}
      <small>${esc(r.title)} · ${esc(r.context)}</small><small>${esc(r.path.join(' / '))} · ${esc(Graph.describe(base.reference.graph.nodes.get(r.id)))}</small></span><span>${profile.study?.[r.id]?profile.study[r.id]+'/3 ':''}→</span></button>`;
  }
  function termGraph(id) {
    const {concepts,graph}=base.reference;
    const node=graph.read(id), related=concepts.byId;
    const go=k=>button('term',related.get(k).term,k,'toplink');
    const trail=node.chain.length>1 ? `<p class="trail">${node.chain.map(k=>k===id?esc(node.term):go(k)).join(' → ')}</p>` : '';
    const explain={unknown:'Prerequisites have not been established for this meaning.',
      foundation:'A starting point in the current graph.',
      mapped:'One step above the deepest required concept. The chain shows a longest route.',
      estimate:'This estimate uses suggested prerequisites. They carry no credit.',
      minimum:'The proposed chain reaches an unassessed starting point. Its length is provisional.'};
    const items=node.links.map(l=>`<div class="edge">
      <small>${node.suggested.includes(l.id)?'Suggested prerequisite · ':''}${Graph.kinds[l.kind]}</small>
      <p>${go(l.id)}</p><small>${esc(l.path.join(' / '))}${l.crossField?' ↗':''}</small>
      ${l.question?'<p>'+esc(l.question)+'</p>':''}</div>`).join('');
    const back=node.incoming.filter(k=>!node.links.some(l=>l.id===k));
    return `<section class="graph"><p class="eyebrow">${esc(node.path.join(' / '))}</p>
      <p><strong>${esc(node.summary)}</strong> · ${esc(explain[node.basis])}</p>${trail}
      <details><summary>Explore connections (${node.links.length})</summary>${items}
        ${back.length ? `<p class="small">Also linked from ${back.slice(0,6).map(go).join(', ')}${back.length>6?' and '+(back.length-6)+' more':''}.</p>`:''}
      </details></section>`;
  }
  function studyTerm(id) {
    const index=base.reference.concepts;
    const {entry:r,tasks,done,next}=index.study(id,profile);
    const {others,broader,narrower,peers}=index.related(id);
    const definition=c=>`<p><b>${esc(c.term)}</b> · ${esc(c.definition)}</p>
      <p class="small">${esc(c.credit)} <a href="${esc(c.url)}" target="_blank" rel="noreferrer">${esc(c.title)} ↗</a>
      · <a href="${esc(c.licenseUrl)}" target="_blank" rel="noreferrer">${esc(c.license)}</a>
      ${c.section?button('read','Read the section',c.section,'toplink'):''}</p>`;
    const relation=(title,list,open=false)=>list.length?`<details ${open?'open':''}><summary>${title} (${list.length})</summary>
      ${list.map(termRow).join('')}</details>`:'';
    popup('Concept practice · '+base.domains.get(r.domain).label,`<h2>${esc(r.term)}</h2>
      <p class="small">${esc(r.title)} · ${esc(r.context)}${r.aliases.length?' · Also called '+esc(r.aliases.join(', ')):''}</p>
      ${termGraph(id)}
      <div class="stages">${tasks.map((t,i)=>`<span class="${done===i?'current':done>i?'finished':''}">${done>i?'✓':i+1} ${t.title}</span>`).join('')}</div>
      ${next?`<div class="task"><p class="eyebrow">${next.title}</p>${esc(next.task)}</div>`:'<p class="callout">All three practice steps are complete for this definition.</p>'}
      <details class="definition" ${next?'':'open'}><summary>${next?.compareWith?'Compare the definitions':'Reveal the definition'}</summary>
        ${definition(r)}${next?.compareWith?'<hr>'+definition(next.compareWith):''}
        ${next?`<p>${esc(next.check)}</p>`:''}</details>
      <div class="row">${next?button('advance','I can do this ✓',r.id,'primary'):''}${done?button('restart','Start again',id):''}
      ${button('term-path','Build a path',id,'plain')}</div>
      <p class="small">Progress records your own assessment of this meaning. It leaves curriculum credit unchanged.</p>
      ${tutor(id)}
      ${relation('Other definitions of this term',others,true)}
      ${relation('Broader concepts',broader,true)}${relation('More specific concepts',narrower)}
      ${relation('In the same section',peers)}`);
  }

  // Access codes are for this server only. They are read once per request.
  const accessInput=()=>document.body.dataset.locked==='yes' ?
    '<label><strong>HKO access code</strong><input class="access" type="password" maxlength="128" autocomplete="off" placeholder="Site code only"></label>' : '';
  async function askModel(path,body,container) {
    const headers={'Content-Type':'application/json'};
    if (document.body.dataset.locked==='yes') {
      const field=container.querySelector('.access');
      const code=field.value.trim();
      field.value='';
      if (!/^[a-zA-Z0-9_-]{32,128}$/.test(code) || code.startsWith('sk-'))
        throw Error('Enter the private HKO site code. Never enter your provider key here.');
      headers.Authorization='Bearer '+code;
    }
    const result=await fetch(path,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',credentials:'omit'});
    const response=await result.json();
    if (!result.ok) throw Error(response.error);
    return response;
  }
  function tutor(id) {
    if (document.body.dataset.generate!=='yes') return '';
    return `<details class="tutor"><summary>Ask the AI tutor</summary>
      <p class="small">Each question sends your text and the selected study material to OpenAI. Charges may apply. Leave out personal information. Answers can be wrong. Check the original source.</p>
      <form class="stack" data-lesson="${esc(id)}">
        <textarea required maxlength="600" aria-label="Ask the AI tutor" placeholder="Can you illustrate this with an everyday example?"></textarea>
        ${accessInput()}<button class="primary">Send question</button>
        <div class="reply" role="status"></div>
      </form></details>`;
  }
  document.addEventListener('submit',async e=>{
    const form=e.target;
    if (!form.matches('form[data-lesson]')) return;
    e.preventDefault();
    const button=form.querySelector('button'), output=form.querySelector('.reply');
    const question=form.querySelector('textarea').value.trim();
    if (!question || button.disabled) return;
    button.disabled=true;
    output.textContent='Thinking…';
    try {
      const answer=await askModel('/explain',{id:form.dataset.lesson,question},form);
      output.textContent=answer.answer;
      const list=document.createElement('p');
      list.className='small';
      list.textContent='Reference material · '+answer.sources.map(s=>s.title).join(' · ');
      output.append(list);
    } catch (error) { output.textContent=error.message; }
    finally { button.disabled=false; }
  });

  function resultList(query,limit=8,exclude) {
    const matches=base.reference.search(query,limit).filter(r=>r.id!==exclude);
    if (!matches.length) return '';
    return `<div class="panel"><div class="spread"><h3>From the library</h3><span class="small">Possible matches · available offline</span></div>
      ${matches.map(r=>`<hr><button class="toplink" data-action="read" data-id="${r.id}">${esc(r.title)} →</button>
        <p class="small">${esc(base.reference.shelves.get(r.book).title)} / ${esc(r.chapter)}</p>`).join('')}</div>`;
  }
  function browse() {
    if (!base.reference) return toast('The library is still loading. Try again in a moment.');
    goal=null;
    const bank=base.reference;
    el.innerHTML=`<section class="stack"><p class="eyebrow">Knowledge library · ${bank.concepts.counts.sources} sources</p>
      <h1>Explore the subjects</h1>
      <p class="sub">${bank.concepts.counts.labels.toLocaleString('en-US')} distinct terms · ${bank.concepts.counts.definitions.toLocaleString('en-US')} definitions · ${bank.counts.sections.toLocaleString('en-US')} textbook sections. Choose the meaning that fits your question.</p>
      <form class="ask" id="lookup"><input aria-label="Search books and concepts" placeholder="Search for gravity, violin, solar energy…" value="${esc(bookQuery)}">
      <button class="primary">Search</button></form>
      <div class="row"><small>Try</small>${['gravity','violin','glacier','solar energy','opportunity cost'].map(q=>button('lookup',q,q)).join('')}</div>
      <div id="results" class="stack"></div>
      <h2>Books</h2><div class="collection">${bank.books.map(b =>
        `<button class="tile" data-action="book" data-id="${b.slug}"><span>${esc(b.title)}<small>${esc(base.domains.get(b.domain).label)} · ${b.chapters.length} chapters</small></span><i>→</i></button>`).join('')}</div>
      <p class="small">Selected dictionary entries from <a href="https://en-word.net/" target="_blank" rel="noreferrer">Open English Wordnet</a> (CC BY 4.0) and the <a href="https://www.eia.gov/tools/glossary/" target="_blank" rel="noreferrer">U.S. Energy Information Administration</a> (public domain). Selected text adapted from OpenStax, Rice University and credited authors under <a href="${Books.license}" target="_blank" rel="noreferrer">CC BY 4.0</a>. Excerpts omit figures, math markup and some material. Check the original context before relying on an answer.</p></section>`;
    function lookup() {
      bookQuery = $('#lookup input').value.trim();
      try {
        HKO.guard(bookQuery);
        $('#results').innerHTML=bookQuery ? (conceptList(bookQuery,16)+resultList(bookQuery,10)) || '<p>No match. Try a shorter phrase.</p>' : '';
      } catch (e) { $('#results').textContent=e.message; }
    }
    $('#lookup').onsubmit=e=>{e.preventDefault();lookup();};
    lookup();
    window.scrollTo(0,0);
  }
  function attribution(b) {
    return `<p class="small">Selected text adapted from <em>${esc(b.title)}</em>, OpenStax, Rice University and
      <a href="${Books.source(b,b.creditsModule)}" target="_blank" rel="noreferrer">credited authors</a> ·
      <a href="${Books.license}" target="_blank" rel="noreferrer">CC BY 4.0</a> · source dated ${esc(b.date)}.
      Excerpts have been selected, reformatted and shortened. Examples and conclusions may depend on the original context.</p>`;
  }
  function book(slug) {
    const b=base.reference.shelves.get(slug);
    goal=null;
    el.innerHTML=`<section class="narrow stack">${button('books','← Library','','plain')}
      <h1>${esc(b.title)}</h1>${attribution(b)}
      ${b.chapters.map(ch=>`<details class="panel"><summary>${esc(ch.title)} · ${ch.sections.length}</summary>
        ${ch.sections.map(s=>'<p>'+button('read',s.title+' →',slug+'/'+s.id,'toplink')+'</p>').join('')}</details>`).join('')}</section>`;
    window.scrollTo(0,0);
  }
  function readSection(id) {
    const r=base.reference.sections.get(id), s=r.section, b=base.reference.shelves.get(r.book);
    const definition=c=>`<details><summary>${esc(c.term)}</summary><p>${esc(c.definition)}</p>
      ${button('term','Practice this definition →',Concepts.entryId(id,c),'toplink')}</details>`;
    const exercise=q=>`<div class="task stack"><p>${esc(q.question)}</p>
      ${q.options?'<ol type="A">'+q.options.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ol>':''}
      <details><summary>Compare with the source answer</summary>
      <p>${esc(q.answer || String.fromCharCode(65+q.correctIndex)+'. '+q.options[q.correctIndex])}</p></details></div>`;
    popup('Reading · '+b.title,`<h2>${esc(s.title)}</h2><p class="small">${esc(r.chapter)} · ${esc(id)}</p>
      ${s.summary||s.excerpt?'<p>'+esc(s.summary||s.excerpt)+'</p>':''}
      ${tutor(id)}
      ${s.objectives.length?'<h3>Learning objectives</h3><ul>'+s.objectives.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ul>':''}
      ${s.concepts.length?'<h3>Recall the definitions</h3><p class="small">Try to explain a term before revealing its meaning.</p>'+s.concepts.map(definition).join(''):''}
      ${s.checks.length?'<h3>Practice questions</h3>'+s.checks.map(exercise).join(''):''}
      <div class="row">${button('use','Build a path from this',id,'primary')}${button('book','Browse this book',r.book)}</div>
      <a href="${r.url}" target="_blank" rel="noreferrer">Original section →</a>${attribution(b)}`);
  }

  function readingNext(query,source) {
    const r=base.reference.recommend(query,source ? [source] : undefined);
    const results=resultList(query,4,r?.id);
    const terms=source?'':conceptList(query,5,true);
    if (!r) return (terms || '<p class="small">No close exercise found. Try a more specific subject or describe one thing you want to do below.</p>')+results;
    return terms+`<div class="panel stack"><p class="eyebrow">Suggested first exercise · ${esc(r.book)}</p>
      <h2>${esc(r.title)}</h2><p class="small">${esc(r.why)}</p>
      <div class="task">${esc(r.task)}</div>
      ${button('read','Read the section →',r.id,'primary')}
      <p class="small">Adapted from OpenStax · <a href="${Books.license}" target="_blank" rel="noreferrer">CC BY 4.0</a>. See the section for credits.</p>
      </div>${results?'<details><summary>More from the library</summary>'+results+'</details>':''}`;
  }

  function workshop(question,source) {
    $('#toast').hidden=true;
    idea = HKO.guard(question);
    context = '';
    type = Library.intent(idea);
    const hits = HKO.matches(db,idea).slice(0,3);
    const online = document.body.dataset.generate === 'yes';
    el.innerHTML = `<section class="narrow stack">
      <span class="eyebrow">New question · explore a topic</span>
      <h1>${esc(idea)}</h1>

      ${hits.length?'<div class="row"><small>Related paths</small>'+hits.map(h=>button('path',h.goal.title,h.goal.id)).join('')+'</div>':''}
      <div id="reading-next" class="stack">${base.reference ? readingNext(idea,source) : ''}</div>
      <div class="panel stack">
      <h2>Draft a full learning path</h2>
      <label class="spread"><strong>What should you be able to do?</strong>
      <select id="type">${Object.entries({explain:'Explain how it works',perform:'Perform a task',decide:'Make a decision',prove:'Follow a proof',create:'Create something'}).map(([v,l]) =>
        `<option value="${v}" ${v===type?'selected':''}>${l}</option>`).join('')}</select></label>
      <label><strong>Optional context</strong><textarea id="context" maxlength="1600" placeholder="I know basic algebra. I want a visual explanation I can give in five minutes."></textarea></label>
      <p class="small">${online?'Generate sends the question, context and curriculum references to the configured OpenAI model. API charges may apply.':'Copy the prompt into a model of your choice. Paste the resulting JSON below to use your new path. No API connection is needed in this file.'} Your private progress is applied locally.</p>
      ${online?accessInput():''}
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
    const practice=Object.keys(profile.study || {}).map(id=>base.reference?.concepts?.byId.get(id)).filter(Boolean);
    const rated = Object.values(profile.evidence).filter(e=>e.fit);
    const count = v => rated.filter(e=>e.fit===v).length;
    const list = [...direct,...gaps,...via.keys()].map(id =>
      `<div class="spread"><div><strong>${esc(db.skills.get(id).title)}</strong><br>
       <small>${via.has(id)?'Inferred from '+esc(via.get(id).map(v => db.skills.get(v).title).join(', ')):
       label[profile.evidence[id].state]}</small></div>
       ${gaps.has(id)?button('clear','Clear',id,'plain'):button('reopen','Practice',id,'plain')}</div>`).join('');
    popup('Private learner profile',`<h2>My progress</h2><p>${direct.size} directly covered · ${via.size} inferred · ${gaps.size} to practice</p>
      <div class="row">${earned.map(m=>'<span class="badge">★ '+m+'</span>').join('')}</div>
      ${rated.length ? `<div class="callout"><strong>${count('useful')} of ${rated.length} rated steps marked useful</strong>
        <p class="small">${count('easy')} too easy · ${count('hard')} too hard · Latest rating per skill, saved privately.</p></div>` : ''}
      ${practice.length?`<details><summary>Concept practice (${practice.length})</summary>${practice.map(termRow).join('')}</details>`:''}
      <details><summary>Learning milestones</summary><ul class="small">
      <li><b>First check</b> — pass a select-all check.</li>
      <li><b>Second wind</b> — correct a previously missed check.</li>
      <li><b>Shared foundation</b> — complete a self-assessed task used in multiple paths.</li></ul></details>
      <p class="small">Provisional inferences follow required skills only. Practice overrides a guess. No points or certification come from inference. Progress files contain your notes.</p>
      <div class="row">${button('backup','Download progress')}${button('restore','Restore file')}</div>
      ${list?'<hr>'+list:practice.length?'':'<p>Try a check or complete a task to begin.</p>'}`);
  }
  document.addEventListener('click',async e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const {action,id} = btn.dataset;
    try {
      if (action==='home') home();
      if (action==='books') browse();
      if (action==='lookup') {
        $('#lookup input').value=id;
        $('#lookup').requestSubmit();
      }
      if (action==='term') studyTerm(id);
      if (action==='advance' || action==='restart') {
        profile.study ||= {};
        if (action==='advance') profile.study[id]=Math.min(3,(profile.study[id]||0)+1);
        else delete profile.study[id];
        save();
        studyTerm(id);
        if ($('#results') && $('#lookup input').value.trim()) $('#lookup').requestSubmit();
      }
      if (action==='term-path') {
        const r=base.reference.concepts.byId.get(id);
        modal.close();
        workshop('I want to understand '+r.term);
        context='Use the sense from '+r.title+' in '+r.context+'. Source '+r.url;
        $('#context').value=context;
      }
      if (action==='read') readSection(id);
      if (action==='book') { modal.close();book(id); }
      if (action==='use') {
        modal.close();
        const r=base.reference.sections.get(id);
        workshop('I want to understand '+r.title,r);
        context='Start from '+r.title+' in '+base.reference.shelves.get(r.book).title+' ('+id+').';
        $('#context').value=context;
      }
      if (action==='path') openGoal(id);
      if (action==='profile') showProfile();
      if (action==='close') {
        modal.close();
        if (btn.classList.contains('primary') && goal) $('.columns>.stack').scrollIntoView({block:'start'});
      }
      if (action==='level') { profile.levels[goal.id]=Number(id);save();focus=null;render(); }
      if (action==='step') {
        focus=id;
        render();
        $('.detail').scrollIntoView({block:'nearest'});
      }
      if (action==='quiz') quiz(id);
      if (action==='fit') {
        Learner.rate(profile,focus,id);
        save();
        $('.fit').outerHTML=feedback(plan.steps.find(s=>s.skill.id===focus));
        $('.fit [aria-pressed=true]').focus({preventScroll:true});
        $('.fit').scrollIntoView({block:'nearest'});
      }
      if (action==='pass' || action==='practice') {
        const previous = Learner.milestones(db,profile);
        Learner.record(profile,id,action==='pass'?'passed':'practice');
        const award = Learner.milestones(db,profile).find(m=>!previous.includes(m));
        focus = null; save(); render();
        $('.columns>.stack').scrollIntoView({block:'start'});
        toast(award ? '★ '+award : action==='pass'?'Progress saved. Your path has been updated.':'Skill reopened.');
      }
      if (action==='reopen' || action==='clear') {
        if (action==='reopen') Learner.record(profile,id,'practice');
        else Learner.record(profile,id,'untried');
        focus=null;save();render();showProfile();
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
        const pack=await askModel('/draft',{idea,context,type},el);
        if (!status.isConnected) return;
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
  loadBooks().then(()=>{
    const params=new URLSearchParams(location.hash.slice(1));
    const id=params.get('term'), q=params.get('ask');
    if (id && base.reference.concepts.byId.has(id)) studyTerm(id);
    else if (q) {
      $('#ask input').value=q.slice(0,600);
      $('#ask').requestSubmit();
    }
  }).catch(()=>toast('The library needs a modern browser with gzip support. The paths still work.'));
})();
