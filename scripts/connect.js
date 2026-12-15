'use strict';
// Rebuild typed concept links from source records. Suggestions are never copied
// into the curriculum's mandatory skill graph.
const fs=require('node:fs');
const path=require('node:path');
const core=require('../lib/core');
const {normalize,assert}=core;
const authored=require('../data/dependencies.json');

const common=new Set(('also other through something anything often generally every especially under based proper physical external internal specific '
  +'all that their these where how either which there system normal power form same some possible general example first while since set way type process end point name used class particular '
  +'called known large small about single lower upper under taking action measure area body objects property public often right left place part parts order system theory total '
  +'work control person group human system number cause terms place case level value study change state side result range field operation object product using between complete standard unit '
  +'common language time mass program practice source period event position amount structure people development create matter simple high natural shape space members motion well note sound science scale size defined').split(' '));
const bridges=require('../data/bridges.json');
// Avoid assigning a sense to a generic single word outside its own field.
const specific=new Set(('computer electricity molecule hormone species investment petroleum currency atom '
  +'ecology photosynthesis molecule marketing gravity voltage wavelength inflation probability astronomy '
  +'consumer customer temperature sunlight electron incentive productivity microorganism algorithm oxygen '
  +'velocity precipitation ecosystem atmosphere telescope galaxy glacier planet amplitude triangle matrix '
  +'percentage measurement latitude longitude variable friction rotation science philosophy democracy '
  +'constitution entrepreneurship elasticity sediment enzyme glucose electron atom geology radiation '
  +'friction acceleration satellite amplitude temperature uncertainty viscosity profits unemployment '
  +'education evaporation climate economic inflation economics literacy nutrition').split(' '));
const rank={foundation:0,mapped:0,estimate:1,minimum:2,unknown:3};
function topOf(db,field) {
  while (db.domains.get(field).parent) field=db.domains.get(field).parent;
  return field;
}

function compute(db) {
  const idx=db.reference.concepts, entries=idx.byId;
  const nodes=new Map(), chapters=new Map(), reverse=new Map();
  function add(map,k,v) {
    if (!map.has(k)) map.set(k,[]);
    map.get(k).push(v);
  }
  for (const [id,r] of entries) {
    const ch=db.reference.sections.get(r.section);
    if (ch) add(chapters,r.source+'/'+ch.chapterId,r);
    nodes.set(id,{id,term:r.term,domain:r.domain,depth:null,basis:'unknown',
      requires:authored[id] || [],suggested:[],links:[]});
  }
  for(const [id,parents] of Object.entries(authored)) {
    assert(nodes.has(id) && new Set(parents).size===parents.length,'Invalid authored dependencies for '+id);
    for(const parent of parents) assert(Object.hasOwn(authored,parent),'Unscoped foundation '+parent);
  }
  core.acyclic(nodes,n=>n.requires,'concept dependency');
  function link(node,kind,id) {
    if (id===node.id || !id || node.links.some(l=>l[1]===id)) return;
    assert(nodes.has(id),'Unknown target '+id);
    node.links.push([kind,id]);
    add(reverse,id,node.id);
  }

  // Longer, literal phrases take priority. Prefer the same field or book
  // when a term is ambiguous. A reference across fields is a reading link.
  const concepts=idx.labels;
  function mentions(r) {
    const tokens=normalize(r.definition).split(' '), own=normalize(r.term);
    const matches=new Map();
    for(let i=0;i<tokens.length;i++) {
      for(let n=Math.min(5,tokens.length-i);n>0;n--) {
        const key=tokens.slice(i,i+n).join(' ');
        if (!concepts.has(key) || key.length<5 || common.has(key)) continue;
        if (key===own) {i+=n-1;break;}
        const all=concepts.get(key);
        const local=all.filter(t=>t.domain===r.domain);
        const same=all.filter(t=>t.source===r.source && (r.section || r.source==='eia'));
        const options=local.length ? local : same.length ? same : all;
        if(options.length>1 && new Set(options.map(a=>a.definition)).size>1) continue;
        const t=options[0];
        if (n===1 && t.domain!==r.domain && !specific.has(key)) continue;
        if (t.id!==r.id && !matches.has(t.id)) matches.set(t.id,{r:t,at:i,words:n});
        i+=n-1;
        break;
      }
    }
    return [...matches.values()].sort((a,b)=>b.words-a.words || a.at-b.at);
  }

  for (const r of entries.values()) {
    const node=nodes.get(r.id), {others,broader,narrower,peers}=idx.related(r.id);
    for (const dep of node.requires) link(node,'requires',dep);
    for (const t of broader) link(node,'broader',t.id);
    const pair=idx.exercises.get(r.id)?.entries.find(id=>id!==r.id);
    if (pair) link(node,'compare',pair);
    const candidates=mentions(r);
    const outside=candidates.find(x=>topOf(db,x.r.domain)!==topOf(db,r.domain));
    if (outside) link(node,'mentions',outside.r.id);
    for (const m of candidates.slice(0,3)) link(node,'mentions',m.r.id);
    for (const t of others.filter(t=>t.domain!==r.domain).slice(0,3)) link(node,'same-label',t.id);
    for (const t of narrower.slice(0,2)) link(node,'narrower',t.id);

    if (!Object.hasOwn(authored,r.id)) {
      // The practice exercise for a subtype asks learners to distinguish it
      // from its broader kind. The broader kind is a proposed study dependency.
      if (broader.length && !pair) node.suggested=broader.slice(0,2).map(t=>t.id);
      else {
        const dep=candidates.filter(m=>m.r.domain===r.domain && m.at<=12 && !m.r.broader.includes(r.id))
          .slice(0,2).map(m=>m.r.id);
        for (const id of dep) link(node,'mentions',id);
        node.suggested=dep;
      }
    }
    if (peers.length) link(node,'same-section',peers.find(t=>t.id>r.id)?.id || peers[0].id);
    const bridge=bridges[r.domain];
    if (bridge && !node.links.some(([,id])=>topOf(db,nodes.get(id).domain)!==topOf(db,node.domain)) &&
        (!node.links.length || ['instruments','textiles','art','athletics','end-use','architecture','meteorology','energy-economics','food','fossil-energy','renewables','electrical','grid','craft','programming'].includes(r.domain)))
      link(node,'application',bridge.id);

    if (!node.links.length && r.section) {
      const ch=chapters.get(r.source+'/'+db.reference.sections.get(r.section).chapterId);
      link(node,'same-chapter',ch.find(t=>t.id!==r.id)?.id);
    }
  }

  // Remove every speculative edge participating in a cycle. Authored cycles
  // already failed validation. The result is independent of traversal order.
  function reaches(id,goal,visited=new Set()) {
    if (id===goal) return true;
    if (visited.has(id)) return false;
    visited.add(id);
    const n=nodes.get(id);
    return [...n.requires,...n.suggested].some(k=>reaches(k,goal,visited));
  }
  const rejected=[];
  for(const n of nodes.values()) for(const p of n.suggested)
    if (reaches(p,n.id)) rejected.push([n,p]);
  for (const [n,p] of rejected) n.suggested=n.suggested.filter(k=>k!==p);
  const completed=new Set();
  function measure(id) {
    const n=nodes.get(id);
    if (completed.has(id)) return n;
    const parents=[...n.requires,...n.suggested].map(measure);
    if (parents.length) {
      n.depth=1+Math.max(...parents.map(p=>p.depth ?? 0));
      n.basis=n.requires.length ? 'mapped' : parents.some(p=>rank[p.basis]>=2) ? 'minimum' : 'estimate';
    } else if (Object.hasOwn(authored,id)) {
      n.basis='foundation';
      n.depth=0;
    }
    completed.add(id);
    return n;
  }
  for (const n of nodes.values()) {
    measure(n.id);
    if (!n.links.length) link(n,'referenced-by',reverse.get(n.id)?.[0]);
    if (!n.links.length) {
      const r=entries.get(n.id);
      link(n,'application',bridges[r.domain]?.id);
    }
    assert(n.links.length,'Unlinked concept '+n.id);
  }
  // Connect otherwise separate clusters through a named, cross-field exercise.
  // Never invent a prerequisite or attach an arbitrary neighboring record.
  const owner=new Map();
  function root(id) {
    if (!owner.has(id)) return id;
    const r=root(owner.get(id));
    owner.set(id,r);
    return r;
  }
  function join(a,b) { if (root(a)!==root(b)) owner.set(root(a),root(b)); }
  for(const n of nodes.values()) for(const [,id] of n.links) join(n.id,id);
  const size=new Map();
  for (const id of nodes.keys()) size.set(root(id),(size.get(root(id))||0)+1);
  const main=[...size].sort((a,b)=>b[1]-a[1])[0][0];
  for (const n of nodes.values()) {
    const id=bridges[n.domain]?.id;
    if (root(n.id)!==root(main) && id && root(id)!==root(n.id)) {
      link(n,'application',id);
      join(n.id,id);
    }
  }
  return nodes;
}

function files(db) {
  const output={};
  for (const n of compute(db).values()) {
    const filename=topOf(db,n.domain)+'.jsonl';
    output[filename]=(output[filename] || '')+JSON.stringify(n)+'\n';
  }
  return output;
}
if (require.main===module) {
  const db=require('../hko').load(undefined,undefined,true);
  const dir=path.join(__dirname,'..','data','graph');
  fs.mkdirSync(dir,{recursive:true});
  for (const [filename,content] of Object.entries(files(db)))
    fs.writeFileSync(path.join(dir,filename),content);
}
module.exports={compute,files,topOf};
