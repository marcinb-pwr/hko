'use strict';
// A reproducible view of the cross-family edges, with no external chart service.
const fs=require('node:fs');
const path=require('node:path');
const {load}=require('../hko');
const {topOf}=require('./connect');
const db=load(), {nodes,counts}=db.reference.graph;
const stats=db.reference.concepts.counts;
const write=(file,contents)=>fs.writeFileSync(path.join(__dirname,'..',file),contents);
const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const fmt=n=>n.toLocaleString('en-US');
const fields=[
  ['science','Natural sciences','#67dbbb'],['language','Language','#81bce7'],['education','Education','#c4a4ec'],
  ['society','Society','#edab71'],['humanities','Humanities','#ffc96b'],['arts','Arts','#ed8b88'],
  ['practice','Practical skills','#dc97ce'],['agriculture','Food & farming','#b2d572'],['health','Health','#76d1ca'],
  ['engineering','Engineering','#6eaafa'],['computing','Computing','#ab9df3'],['math','Mathematics','#7cd7e4'],
  ['inquiry','Evidence','#d1d2aa']
].map(([id,name,color],i)=>({id,name,color,count:0,adjacent:{},i}));
const family=id=>fields.find(f=>f.id===topOf(db,id));
for (const n of nodes.values()) {
  const a=family(n.domain);
  a.count++;
  for(const [,id] of n.links){
    const b=family(nodes.get(id).domain);
    if(a===b) continue;
    a.adjacent[b.id]=(a.adjacent[b.id]||0)+1;
    b.adjacent[a.id]=(b.adjacent[a.id]||0)+1;
  }
}
const PI=Math.PI, turn=PI*2/fields.length;
const round=n=>+n.toFixed(2);
const xy=(a,r)=>[round(384+Math.cos(a)*r),round(328+Math.sin(a)*r)];
const point=(a,r)=>xy(a,r).join(' ');
const angle=f=>-PI/2+turn*f.i;
const arc=(a,b,r)=>'M'+point(a,r)+' A'+r+' '+r+' 0 0 1 '+point(b,r);
const data=fields.map(f=>({...f,label:db.domains.get(f.id).label}));
function chart(interactive) {
  let defs='',ribbons='',arcs='',labels='';
  for(const f of fields) {
    const a=angle(f);
    for(const g of fields.slice(f.i+1)){
      const n=f.adjacent[g.id]||0;
      if(!n)continue;
      const b=angle(g), id='flow'+f.i+'x'+g.i, [x1,y1]=xy(a,180),[x2,y2]=xy(b,180);
      defs+=`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop stop-color="${f.color}"/><stop offset="1" stop-color="${g.color}"/></linearGradient>`;
      const size=Math.max(1,Math.ceil(Math.sqrt(n)/1.9));
      const span=Math.min(.37,.017*Math.sqrt(n));
      let strands='';
      for(let j=0;j<size;j++){
        const s=(j-(size-1)/2)/size, alpha=a+span*s, beta=b-span*s;
        strands+=`<path d="M${point(alpha,189)} C${point(alpha,57+22*s)} ${point(beta,57+22*s)} ${point(beta,189)}"/>`;
      }
      ribbons+=`<g class="flow" data-ends="${f.id} ${g.id}" fill="none" stroke="url(#${id})" stroke-width="${n<5?.8:1.55}" opacity="${n<5?.28:.65}"><title>${escape(f.name)} and ${escape(g.name)} · ${fmt(n)} links</title>${strands}</g>`;
    }
    const [x,y]=xy(a,241), side=Math.cos(a), anchor=Math.abs(side)<.16?'middle':side<0?'end':'start';
    const dx=anchor==='middle'?0:side<0?-5:5,dy=Math.sin(a)<-.9?-10:Math.sin(a)>.9?9:-2;
    const label=escape(f.name);
    let ticks='';
    const rays=5+Math.round(Math.sqrt(f.count)/4);
    for(let i=0;i<rays;i++) {
      const t=a+(.395*(i+.5)/rays-.1975);
      const h=7+(i*11%9)+Math.min(11,Math.sqrt(f.count)/6);
      ticks+=`<path d="M${point(t,202)} L${point(t,202+h)}" stroke="${f.color}" opacity="${i%4===0?.85:.45}" stroke-width="1.7" />`;
    }
    const group=interactive?`role="button" aria-label="Explore ${label}" tabindex="0" data-field="${f.id}"`:'';
    arcs+=`<g class="sector" ${group}><title>${label} · ${fmt(f.count)} source entries</title>
      <path d="${arc(a-.21,a+.21,194)}" stroke="${f.color}" stroke-width="7" stroke-linecap="round" fill="none"/>${ticks}
      <circle cx="${xy(a,194)[0]}" cy="${xy(a,194)[1]}" r="6" fill="#10232a" stroke="${f.color}" stroke-width="3"/>
      <path d="${arc(a-.23,a+.23,204)}" stroke="transparent" stroke-width="62" fill="none"/></g>`;
    labels+=`<g class="field-label" ${interactive?'data-field="'+f.id+'"':''} text-anchor="${anchor}" font-family="Arial, sans-serif">
      <text x="${x+dx}" y="${y+dy}" font-size="17" font-weight="600" fill="${f.color}">${label}</text>
      <text x="${x+dx}" y="${y+dy+19}" font-size="14" fill="#a3bdc2">${fmt(f.count)}</text></g>`;
  }
  return `<defs>${defs}</defs><circle cx="384" cy="328" r="189" fill="#0c2027" stroke="#23434b"/>
    <circle cx="384" cy="328" r="232" fill="none" stroke="#6b9299" stroke-dasharray="1 9" opacity=".5"/>
    ${ribbons}${arcs}${labels}
    <g text-anchor="middle" pointer-events="none">
      <circle cx="384" cy="328" r="70" fill="#0e242b" stroke="#88acb1" stroke-width=".8"/>
      <circle cx="384" cy="328" r="65" fill="none" stroke="#24424b"/>
      <text id="map-count" x="384" y="331" font-family="Georgia, serif" font-size="33" fill="#fff6df">${fmt(stats.labels)}</text>
      <text id="map-unit" x="384" y="352" font-family="Arial, sans-serif" font-size="10" letter-spacing="2" fill="#a3d8d0">TERMS</text>
    </g>`;
}
const font='Arial, sans-serif';
const hero=`<svg xmlns="http://www.w3.org/2000/svg" width="1300" height="580" viewBox="0 0 1300 580" role="img" aria-labelledby="headline desc">
<title id="headline">HKO · The knowledge atlas</title>
<desc id="desc">${fmt(stats.labels)} terms and ${fmt(counts.links)} connections. Lines join fields of knowledge that reference each other. Counts by field include distinct meanings.</desc>
<rect width="1300" height="580" rx="26" fill="#0d2128"/>
<g transform="translate(66 62)" stroke="#77ddc2" stroke-width="3" fill="#77ddc2"><path d="M0 0L42 25V0L0 25Z" fill="none"/>
<circle r="5"/><circle cx="42" cy="25" r="5"/><circle cx="42" r="5"/><circle cy="25" r="5"/><circle cx="21" cy="12.5" r="6" fill="#edab71" stroke="none"/></g>
<g font-family="${font}">
<text x="127" y="84" font-size="25" font-weight="700" fill="#fff4dd" letter-spacing="3">HKO</text>
<text x="64" y="196" font-family="Georgia, serif" font-size="78" fill="#fff6e5" letter-spacing="-3">The knowledge</text>
<text x="64" y="277" font-family="Georgia, serif" font-style="italic" font-size="88" fill="#7cdfbf" letter-spacing="-3">atlas</text>
<text x="66" y="344" fill="#c6d6d8" font-size="24">Start with a question. Follow the links.</text>
<text x="66" y="380" fill="#c6d6d8" font-size="24">Find what to learn next.</text>
<path d="M66 423H552" stroke="#37525a"/>
${[[66,stats.labels,'TERMS'],[246,counts.links,'LINKS'],[414,stats.sources,'SOURCES']].map(([x,n,k])=>`<text x="${x}" y="479" font-size="36" font-family="Georgia, serif" fill="#fff4df">${fmt(n)}</text><text x="${x}" y="507" font-size="13" letter-spacing="2" fill="#89adad">${k}</text>`).join('')}
</g><g transform="translate(555 -22) scale(.95)">${chart(false)}</g></svg>`;
const v=db.reference.concepts.exact('violin')[0];
const violin=db.reference.graph.read(v.id);
const steps=violin.chain.map(k=>nodes.get(k));
if(steps.length!==4 || !violin.links.some(l=>l.kind==='application' && l.term==='sound'))
  throw Error('Update the illustrated violin example to match the graph.');
const depth=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1240 386" width="1240" height="386" role="img" aria-label="Prerequisites of the violin concept. Musical instrument, stringed instrument, bowed stringed instrument, violin. Sound is a cross-field exercise.">
<rect width="1240" height="386" rx="22" fill="#f3f4ea"/>
<g font-family="${font}" fill="#173f3a">
<text x="48" y="57" font-size="17" font-weight="700" letter-spacing="2">A PATH THROUGH THE GRAPH</text>
<text x="48" y="109" font-size="38" font-family="Georgia, serif">What makes a violin a violin?</text>
<path d="M100 222H896" stroke="#307e71" stroke-width="3"/>
${steps.map((s,i)=>{
 const x=[100,338,586,838][i];
 return `<g transform="translate(${x},222)"><circle r="25" fill="${i===3?'#1a6056':'#daf0df'}" stroke="#277467" stroke-width="2"/>
 <text y="7" font-size="21" text-anchor="middle" fill="${i===3?'white':'#1a6056'}">${s.depth}</text>
 <text x="${i===0?-50:0}" y="${i%2===0?65:-52}" text-anchor="${i===0?'start':'middle'}" font-size="21" font-weight="600">${escape(s.term)}</text>
 ${i<3?'<path d="M134 -6L144 0L134 6" stroke="#277467" stroke-width="3" fill="none"/>':''}</g>`;
}).join('')}
<path d="M865 222 Q965 222 1027 150" fill="none" stroke="#be693e" stroke-dasharray="6 6" stroke-width="3"/>
<circle cx="1044" cy="136" r="17" fill="#edaf7d" stroke="#be693e" stroke-width="2"/>
<text x="1044" y="91" text-anchor="middle" fill="#904b2d" font-size="22" font-weight="700">sound</text>
<text x="1044" y="186" font-size="16" fill="#904b2d">Physics</text>
<path d="M48 343H92" stroke="#277467" stroke-width="3"/><text x="110" y="349" font-size="17">Prerequisite · the number gives its depth</text>
<path d="M524 343H568" stroke="#be693e" stroke-dasharray="5 5" stroke-width="3"/><text x="586" y="349" font-size="17">Cross-field exercise · no change to depth</text></g></svg>`;
fs.mkdirSync(path.join(__dirname,'..','assets'),{recursive:true});
write('assets/atlas.svg',hero+'\n');
write('assets/depth.svg',depth+'\n');
const questions=Object.fromEntries(Object.entries(db.reference.graph.bridges).map(([field,b])=>[field,b.question]));
const sequences=require('../lib/routes').sequences(db);
const methods=Object.fromEntries(Object.entries(require('../data/methods.json')).map(([id,m])=>[id,m.label]));
// A worked problem can be useful with no previous activities. Keep the two
// directories distinct and send only question text to the atlas.
const {teaching,concepts}=db.reference;
const practice=Object.fromEntries([...teaching.applications].map(([id,items])=>{
  const r=concepts.byId.get(id);
  const source=r.title+(r.section||r.source==='hko-notes'?' · '+r.context:'');
  return [id,{source,prior:sequences.get(id)?.prior || 0,check:teaching.checks.has(id),worked:true,
    methods:[...items.keys()],tasks:Object.fromEntries([...items].map(([key,item])=>[key,item.task]))}];
}));
const parents=Object.fromEntries([...db.domains].map(([id,d])=>[id,d.parent||'all']));
const world=require('../data/world.json');
const languageFeatures=Object.fromEntries(Object.entries(require('../data/languages.json').features).map(([k,f])=>[f.concept,k]));
const payload={parents,world,languageFeatures,checks:[...teaching.checks.keys()],fields:data,questions,methods,practice,plans:Object.fromEntries(sequences),domains:Object.fromEntries([...db.domains].map(([id,d])=>[id,corePath(id)])),counts,stats};
function corePath(id){return require('../lib/core').domainPath(db,id);}
write('index.html',fs.readFileSync(path.join(__dirname,'..','web','atlas.html'),'utf8')
  .replace('@@MAP@@',()=>chart(true)).replace('@@DATA@@',()=>JSON.stringify(payload).replace(/</g,'\\u003c'))
  .replaceAll('@@WORKED@@',fmt(teaching.applications.size)).replaceAll('@@PLANS@@',fmt(sequences.size)).replaceAll('@@TERMS@@',fmt(stats.labels)).replaceAll('@@SOURCES@@',fmt(stats.sources)).replaceAll('@@LINKS@@',fmt(counts.links)));
