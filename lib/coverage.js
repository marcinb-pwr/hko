'use strict';
// A meaning has one depth band. Practice and checks are independent subsets.
const Coverage = (()=>{
  const bands={base:'Base',one:'1',two:'2',middle:'3–4',deep:'5+',estimate:'Provisional',unknown:'Unknown'};
  const columns={all:'Meanings',...bands,worked:'Worked',check:'Checks'};
  function band(n){
    if(n.basis==='unknown')return 'unknown';
    if(n.basis==='minimum'||n.basis==='estimate')return 'estimate';
    if(n.basis==='foundation')return 'base';
    if(n.basis!=='mapped'||!Number.isInteger(n.depth)||n.depth<1)throw Error('Invalid depth '+n.id);
    return n.depth===1?'one':n.depth===2?'two':n.depth<5?'middle':'deep';
  }
  function analyze(parents,items,worked,checks){
    const groups=new Map(['all',...Object.keys(parents)].map(id=>[id,{id,children:[],direct:[],rows:[]}]));
    for(const [id,parent] of Object.entries(parents)) groups.get(parent).children.push(id);
    for(const n of items){
      groups.get(n.domain).direct.push(n);
      for(let d=n.domain;d;d=parents[d])groups.get(d).rows.push(n);
    }
    function matches(n,key){
      if(key==='all')return true;
      if(key==='worked')return worked.has(n.id);
      if(key==='check')return checks.has(n.id);
      return key===band(n);
    }
    function counts(rows){
      const counts=Object.fromEntries(Object.keys(columns).map(k=>[k,0]));
      for(const row of rows){
        counts.all++;counts[band(row)]++;
        if(worked.has(row.id))counts.worked++;
        if(checks.has(row.id))counts.check++;
      }
      return counts;
    }
    return {groups,matches,counts};
  }
  return {analyze,band,columns,bands};
})();
if(typeof module!=='undefined')module.exports=Coverage;
