'use strict';

const Graph = ((core)=>{
  const {assert}=core;
  const kinds={requires:'Prerequisite',broader:'Broader concept',narrower:'More specific concept',
    compare:'Source comparison','same-label':'Same label in another field',
    'same-section':'From the same section','same-chapter':'From the same chapter',
    mentions:'Term appears in this definition','referenced-by':'Linked from',application:'Cross-field exercise'};

  function describe(n) {
    if (n.basis==='unknown') return 'Depth unknown';
    if (n.basis==='minimum') return 'Provisional depth ≥ '+n.depth;
    if (n.basis==='estimate') return 'Estimated depth '+n.depth;
    return 'Depth '+n.depth+(n.basis==='foundation'?' · foundation':'');
  }
  // Check direct dependencies once per node after cycle detection. A second
  // path to a shared ancestor is fine. An extra direct edge to it is redundant.
  function validateMapping(nodes) {
    const ancestors=new Map();
    function visit(id) {
      if(ancestors.has(id)) return ancestors.get(id);
      const n=nodes.get(id), indirect=new Set();
      assert(n.requires.length ? typeof n.why==='string' && n.why.trim().length>=16 :
        n.why===undefined,'Missing or unexpected rationale at '+id);
      assert(n.basis==='foundation' ? typeof n.scope==='string' && n.scope.trim().length>=16 :
        n.scope===undefined,'Missing or unexpected foundation task at '+id);
      for(const parent of n.requires) {
        assert(core.normalize(n.term)!==core.normalize(nodes.get(parent).term),
          'Check same-label prerequisite '+parent+' at '+id);
        for(const k of visit(parent)) indirect.add(k);
      }
      for(const parent of n.requires) assert(!indirect.has(parent),'Redundant prerequisite '+parent+' at '+id);
      const all=new Set([...indirect,...n.requires]);
      ancestors.set(id,all);
      return all;
    }
    for(const n of nodes.values()) if(n.requires.length || n.scope!==undefined || n.why!==undefined ||
      n.basis==='foundation') visit(n.id);
  }
  function index(bank,domains,rows,bridges) {
    const {byId}=bank.concepts, nodes=new Map(), incoming=new Map();
    const counts={nodes:0,links:0,crossField:0,crossFamily:0,crossFieldNodes:0,byKind:{},byBasis:{}};
    const path=d=>core.domainPath({domains},d);
    for(const node of rows) {
      const r=byId.get(node.id);
      assert(r && r.domain===node.domain && r.term===node.term && !nodes.has(node.id),'Stale concept '+node.id);
      assert(node.links.length && new Set(node.links.map(l=>l[1])).size===node.links.length,'Missing or repeated links '+node.id);
      nodes.set(node.id,node);
      r.depth=node.depth;
      r.depthBasis=node.basis;
      r.path=path(r.domain);
      counts.byBasis[node.basis]=(counts.byBasis[node.basis]||0)+1;
    }
    counts.nodes=nodes.size;
    assert(nodes.size===byId.size,'Run node scripts/connect.js to update the graph.');
    core.acyclic(nodes,n=>[...n.requires,...n.suggested],'concept depth');
    validateMapping(nodes);
    for (const n of nodes.values()) {
      const parents=[...n.requires,...n.suggested];
      const basis=n.requires.length ? 'mapped' : n.suggested.length ?
        (parents.some(k=>['minimum','unknown'].includes(nodes.get(k).basis))?'minimum':'estimate') :
        n.basis==='foundation'?'foundation':'unknown';
      assert(n.basis===basis && new Set(parents).size===parents.length &&
        (!n.requires.length || (!n.suggested.length && n.requires.every(id=>
          ['mapped','foundation'].includes(nodes.get(id).basis)))),'Check dependency basis at '+n.id);
      if (n.suggested.length) assert(n.suggested.length===1 && byId.get(n.id).broader[0]===n.suggested[0] &&
        !bank.concepts.exercises.has(n.id),'Unsupported preparation at '+n.id);
      const expected=parents.length ? 1+Math.max(...parents.map(id=>nodes.get(id).depth ?? 0)) :
        n.basis==='foundation'?0:null;
      assert(n.depth===expected && parents.every(k=>n.links.some(l=>l[1]===k)),'Check prerequisite depth at '+n.id);
      let cross=false;
      for(const [kind,id] of n.links) {
        const target=nodes.get(id);
        assert(target && n.id!==id && Object.hasOwn(kinds,kind),'Bad link at '+n.id);
        assert((kind==='requires')===n.requires.includes(id),'Check link kind at '+n.id);
        if (kind==='application') assert(bridges[n.domain]?.id===id && bridges[n.domain].question && n.domain!==target.domain,'Missing bridge '+n.id);
        if(!incoming.has(id)) incoming.set(id,[]);
        incoming.get(id).push(n.id);
        counts.links++;
        counts.byKind[kind]=(counts.byKind[kind]||0)+1;
        if(n.domain!==target.domain) {cross=true;counts.crossField++;}
        if(byId.get(n.id).path[0]!==byId.get(id).path[0]) counts.crossFamily++;
      }
      if (cross) counts.crossFieldNodes++;
    }
    function chain(id) {
      const n=nodes.get(id), parents=[...n.requires,...n.suggested];
      const longest=parents.sort((a,b)=>(nodes.get(b).depth ?? 0)-(nodes.get(a).depth ?? 0))[0];
      return [...(longest?chain(longest):[]),id];
    }
    function read(id) {
      const node=nodes.get(id);
      assert(node,'Unknown concept '+id);
      return {...node,path:byId.get(id).path,summary:describe(node),chain:chain(id),
        links:node.links.map(([kind,to])=>{
          const dest=byId.get(to);
          return {kind,id:to,term:dest.term,path:dest.path,crossField:node.domain!==dest.domain,
            ...(kind==='application'?{question:bridges[node.domain].question}:{})};
        }),incoming:incoming.get(id)||[]};
    }
    return {nodes,counts,read,bridges};
  }
  return {index,kinds,describe,validateMapping};
})(typeof module!=='undefined'?require('./core'):HKO);
if (typeof module!=='undefined') module.exports=Graph;
