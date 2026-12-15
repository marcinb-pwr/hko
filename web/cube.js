'use strict';
// A single worked solve. Browsing a diagram never records learner evidence.
const CubeGuide=(()=>{
  const {face,lessons,setup}=CubeLesson;
  const colors={Y:'#ffe15f',R:'#e5574b',O:'#ff983b',W:'#f9faf7',B:'#4181dd',G:'#29b78a'};
  const names={Y:'Yellow',W:'White',O:'Orange',B:'Blue',G:'Green',R:'Red'};
  const sides={U:'top',R:'right',L:'left',D:'bottom',B:'back',F:'front'};
  const center=(state,key)=>names[face(state,key)[4]];
  const titleOf=(state,key)=>sides[key]+' face · '+center(state,key)+' center';
  function stickers(state,key,transform,active,mark){
    const tiles=face(state,key).split('').map((code,i)=>{
      const x=i%3*32,y=Math.floor(i/3)*32;
      const spot=mark && ((key==='F' && i===5) || (key==='R' && i===3));
      return '<rect x="'+(x+1.4)+'" y="'+(y+1.4)+'" width="29.2" height="29.2" rx="4" fill="'+colors[code]+'"/>'+
        (spot?'<circle cx="'+(x+16)+'" cy="'+(y+16)+'" r="12" stroke="#142d37" stroke-width="2.5" fill="none"/>':'')+
        '<text x="'+(x+16)+'" y="'+(y+21)+'" font-size="14" font-weight="700" fill="#132832">'+code+'</text>';
    }).join('');
    return '<g transform="'+transform+'"><title>'+titleOf(state,key)+'</title>'+
      '<rect x="-1" y="-1" width="98" height="98" rx="5" fill="#132832" stroke="'+(key===active?'#ffcd68':'#132832')+'" stroke-width="3"/>'+tiles+'</g>';
  }
  function diagram(s,m,flat,mark){
    const active=m?.[0];
    const layout=flat?{U:'translate(118 21)',L:'translate(6 147)',F:'translate(118 147)',
      R:'translate(230 147)',B:'translate(342 147)',D:'translate(118 273)'}:
      {U:'matrix(.99 .42 -.72 .50 86 8)',F:'matrix(.99 .42 0 1.03 16.88 56)',R:'matrix(.72 -.50 0 1.03 111.92 96.32)'};
    const keys=Object.keys(layout);
    const description=keys.map(f=>titleOf(s,f)+', rows '+face(s,f).match(/.{3}/g).map(r=>r.split('').map(v=>names[v]).join(' ')).join(', ')).join('. ');
    return '<svg class="cube-diagram" role="img" aria-label="'+description+'" viewBox="0 0 '+(flat?'444 377':'200 207')+'" text-anchor="middle">'+
      keys.map(k=>stickers(s,k,layout[k],active,mark)+(flat?'<text x="48" y="-7" fill="#ebf6f2" font-size="14" transform="'+layout[k]+'">'+sides[k]+'</text>':'')).join('')+'</svg>';
  }
  function instruction(s,m){
    if(m==='y2') return 'Turn the entire cube halfway around. Keep the top color up and bring the back to the front.';
    if(m==='x2') return 'Flip the entire cube forward twice by a quarter turn. Yellow goes underneath and blue comes to the front.';
    const dir=m[1]==='2'?'halfway around':m[1]==='′'?'a quarter turn counterclockwise':'a quarter turn clockwise';
    return 'Look straight at the '+sides[m[0]]+' face ('+center(s,m[0]).toLowerCase()+' center). Turn it '+dir+'.';
  }
  function mount(host,skill) {
    const start=lessons.findIndex(l=>l.skill===skill);
    let at=Math.max(0,start), step=0, flat=false;
    const select=host.querySelector('select'), panel=host.querySelector('.cube-panel');
    select.innerHTML=lessons.map((l,i)=>'<option value="'+i+'">'+(i+1)+' · '+l.title+'</option>').join('');
    const prev=host.querySelector('[data-cube="back"]'), next=host.querySelector('[data-cube="next"]');
    function show(){
      const l=lessons[at],s=l.states[step],m=l.moves[step],last=at===lessons.length-1;
      select.value=String(at);
      host.querySelector('.cube-case').textContent=l.help;
      host.querySelector('.cube-hint').textContent=l.watch;
      const folded=host.querySelector('[data-cube="view"]');
      folded.textContent=flat?'Show 3D view':'Show all six faces';
      folded.setAttribute('aria-pressed',String(flat));
      prev.disabled=!at && !step;
      next.textContent=m?'Do '+m+' →':last?'Replay solve ↺':'Next stage →';
      const arrow=!m?'✓':m.length===1?'↻':m[1]==='′'?'↺':'↔';
      const title=m?'Turn '+(step+1)+' of '+l.moves.length:'Checkpoint '+(at+1)+' of '+lessons.length;
      const tip=m?instruction(s,m):l.check;
      host.querySelector('.cube-note').textContent=title+'. '+tip;
      panel.innerHTML='<div class="cube-views '+(flat?'flat':'')+'">'+diagram(s,m,flat,!at && !step)+
        '<div class="cube-prompt"><span>'+title+'</span><strong>'+(m?m+'  ':'')+arrow+'</strong><p>'+tip+'</p></div></div>'+
        '<div class="cube-colors">'+center(s,'U')+' up · '+center(s,'F')+' front · '+center(s,'R')+' right</div>'+
        '<div class="cube-turns">'+l.moves.map((v,i)=>'<span class="'+(step===i?'live':step>i?'past':'')+'">'+v+'</span>').join('')+'</div>';
    }
    select.onchange=()=>{at=Number(select.value);step=0;show();};
    host.onclick=e=>{
      const dir=e.target.closest('[data-cube]')?.dataset.cube;
      if(!dir) return;
      if(dir==='back'){
        if(step) step--;
        else if(at) step=lessons[--at].moves.length;
      } else if(dir==='restart') step=0;
      else if(dir==='view') flat=!flat;
      else if(step<lessons[at].moves.length) step++;
      else {step=0; at=(at+1)%lessons.length;}
      show();
    };
    show();
  }
  function html(){
    return `<section class="cube-guide" aria-label="Worked 3 by 3 solve">
      <div class="spread"><b>Follow one complete solve</b><button type="button" class="plain" data-cube="view" aria-pressed="false">Show all six faces</button></div>
      <select aria-label="Jump to a cube stage"></select>
      <p class="cube-hint"></p><div class="cube-panel"></div>
      <div class="cube-note" aria-live="polite" aria-atomic="true"></div>
      <div class="cube-actions"><button type="button" class="light" data-cube="back">← Back</button>
        <button type="button" class="plain" data-cube="restart">Reset stage</button>
        <button type="button" class="primary" data-cube="next"></button></div>
      <details><summary>My cube looks different</summary><p class="cube-case"></p>
        <p>Choose the first unfinished stage above. Follow the color pattern on your own cube. You may need a different number of turns.</p></details>
      <details><summary>Start from the same scramble</summary><p>Use a solved 3×3 with yellow up, green in front and orange on the right. Keep the same front for this setup.</p>
        <p class="cube-code">${setup}</p><p>R right · L left · F front · B back · U top · D bottom. Look directly at that side. A letter alone means clockwise, ′ means counterclockwise and 2 means halfway around. Lowercase x and y turn the whole cube.</p>
        <p>Sticker letters are color initials. If your color layout differs, use the three center positions to match the pattern. You can also follow the diagrams without a physical cube.</p></details>
    </section>`;
  }
  return {mount,html};
})();
