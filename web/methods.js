'use strict';

// Only the authored example is revealed. A click here never records a pass.
// The scratchpad lasts until this page is closed or reloaded, separate from
// the profile, model context, notes and checklist exports.
function methodView(esc) {
  const attempts=new Map();
  const options=(ids,current)=>ids.map(id=>
    `<option value="${id}" ${id===current?'selected':''}>${esc(Methods.get(id).label)}</option>`).join('');
  function selector(r,showTask) {
    const general=Methods.ids.filter(id=>!r.availableMethods.includes(id));
    const list=(text,ids)=>ids.length?`<optgroup label="${text}">${options(ids,r.method)}</optgroup>`:'';
    const preview=r.worked?'Worked problem and a new case':'Independent practice · general rubric';
    const target=r.sessions.flat().find(a=>a.id===r.id && a.stage===3);
    return `<section class="method-choice">
      <label><strong>How would you like to apply it?</strong>
      <select id="application">${list('Worked problems',r.availableMethods)}${list('Independent practice',general)}</select></label>
      <div><p class="eyebrow">${preview}</p><p>${esc(r.guide.product)}</p>
      ${target && showTask?`<details><summary>Preview the task</summary><p>${esc(target.task)}</p>${experiment(target.experiment)}</details>`:''}</div>
    </section>`;
  }
  function model(s) {
    if(!s.method) return '';
    const m=Methods.get(s.method);
    return `<details class="model" data-method="${s.method}">
      <summary>Worked example · ${esc(m.label)}</summary>
      <p>${esc(s.example.prompt)}</p>
      <div class="model-steps">${m.parts.map((p,i)=>
        `<details><summary>${i+1} · ${esc(p.label)}</summary><p>${esc(s.example.steps[i])}</p></details>`).join('')}</div>
    </details>`;
  }
  function attempt(key,method) {
    if(!method)return '';
    const m=Methods.get(method);
    const name=key+':'+method;
    return `<details class="attempt" data-method="${method}"><summary>Work through it · ${esc(m.label)}</summary>
      <p>${esc(m.product)}</p>${m.parts.map((p,i)=>{
        const id=name+':'+i;
        return `<label><strong>${i+1} · ${esc(p.label)}</strong>${esc(p.prompt)}
          <textarea data-attempt="${esc(id)}" maxlength="1600" rows="2">${esc(attempts.get(id))}</textarea></label>`;
      }).join('')}
      <p class="small">Scratch work stays on this page until you reload or leave. It earns no credit.</p>
    </details>`;
  }
  document.addEventListener('input',e=>{
    if(e.target.matches('textarea[data-attempt]')) attempts.set(e.target.dataset.attempt,e.target.value);
  });
  function transfer(t) {
    if(!t?.transfer) return '';
    return `<details class="transfer"><summary>Try a new case</summary>
      <p>${esc(t.transfer.task)}</p>
      <details><summary>Check the new case</summary>
      <p>${esc(t.transfer.answer)}</p></details></details>`;
  }
  function worksheet(choice,type) {
    const m=Methods.get(type);
    const alternatives=choice.alternatives.map(id=>Methods.get(id).label);
    const reason=type!==choice.id?'You chose this outcome.':choice.basis==='wording'?
      'Suggested by “'+choice.cue+'”.'+(alternatives.length?' Also possible · '+alternatives.join(' or ')+'.':''):
      choice.basis==='authored'?'From the existing path.':'The question leaves the outcome open. You can change this starting point.';
    return `<p class="small">${esc(reason)}</p><p><strong>What to produce</strong> · ${esc(m.product)}</p>
      <p>${esc(m.rubric)}</p>`;
  }
  function experiment(key) {
    if(!key) return '';
    const tide=key==='relative-acceleration';
    const control=(name,label,min,max,step,v)=>`<label>${label}<input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-parameter="${name}"><output>${v}</output></label>`;
    return `<details class="experiment" data-experiment="${key}">
      <summary>${tide?'Explore the pull on each side':'Test the household’s limits'}</summary>
      <p>${tide?'All three markers accelerate toward the Moon. Predict what a rider on the center marker would see. Try changing the common pull, then the difference.':'A fictional household has 15,000, a bill of 6,000 and a loss limit of 500. Compare two amounts exposed to a hypothetical decline. When does each break a constraint?'}</p>
      ${tide?control('center','Common pull',3,12,1,10)+control('difference','Difference per side',0,3,1,1):
        control('reserve','Cash reserve',0,9000,500,4000)+control('decline','Decline (%)',0,40,5,20)}
      <div class="experiment-result" aria-live="polite"></div>
      <small>${tide?'Illustrative accelerations in arbitrary units. This model leaves out coastlines, ocean motion and the Sun.':'Meeting both limits in one stress case does not guarantee future safety. This example gives no personal financial advice.'}</small>
    </details>`;
  }
  function updateExperiment(panel) {
    const [a,b]=[...panel.querySelectorAll('input')].map(e=>{
      e.nextElementSibling.textContent=e.valueAsNumber.toLocaleString('en-US');
      return e.valueAsNumber;
    });
    let body;
    if(panel.dataset.experiment==='relative-acceleration') {
      const col=['Far side','Center','Near side'];
      const cells=Experiments.tide(a,b).map(({value,relative:r},i)=>
        `<div><b>${col[i]}</b><span>${value} →</span><strong>${r<0?'← ':''}${Math.abs(r)}${r>0?' →':''}</strong></div>`);
      body=`<p>Pull toward the Moon →</p><div class="markers">${cells.join('')}</div>
        <p>${b?'The lower row shows acceleration relative to the center. The two sides accelerate apart, even though all three pulls point right.':'The lower row is all zeros. Subtract the same pull from each marker and the stretching effect disappears.'}</p>`;
    } else {
      const {available,cases}=Experiments.budget(a,b);
      const n=v=>v.toLocaleString('en-US');
      body=`<p>Available after commitments · <b>${n(available)}</b></p>${cases.map(c=>{
        const why=[!c.funded?'Exceeds cash available':'',!c.within?'Exceeds loss limit':''].filter(Boolean);
        return `<div class="budget-row"><span>Expose ${n(c.amount)} · Lose ${n(c.loss)}</span><strong>${why.join(' · ') || 'Fits both limits'}</strong></div>`;
      }).join('')}`;
    }
    panel.querySelector('.experiment-result').innerHTML=body;
  }
  document.addEventListener('toggle',e=>{
    if(e.target.matches?.('[data-experiment]') && e.target.open) updateExperiment(e.target);
  },true);
  document.addEventListener('input',e=>{
    if(e.target.matches('input[data-parameter]')) updateExperiment(e.target.closest('[data-experiment]'));
  });
  return {options,selector,model,attempt,transfer,worksheet,experiment};
}
