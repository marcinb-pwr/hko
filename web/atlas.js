'use strict';
(()=>{
  const $=s=>document.querySelector(s);
  const {parents,world,languageFeatures,checks,fields,domains,stats,questions,methods,plans,practice}=JSON.parse($('#index').textContent);
  const entries=new Map(), incoming=new Map(), families=new Map(fields.map(f=>[f.id,f]));
  const map=$('#map'), section=$('#explore'), results=$('#results');
  const fmt=n=>n.toLocaleString('en-US');
  const normalize=s=>s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')
    .replace(/['’]s\b/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const labels={requires:'Prerequisite',mentions:'Mentioned in the definition',application:'Cross-field exercise',
    'same-label':'Another use of this term','same-section':'From the same section','same-chapter':'From the same chapter',
    narrower:'More specific concept',broader:'Broader concept',compare:'Compare sources','referenced-by':'Linked from'};
  const depth=n=>n.basis==='unknown'?'Depth unknown':n.basis==='minimum'?'Provisional depth ≥ '+n.depth:
    n.basis==='estimate'?'Estimated depth '+n.depth:'Depth '+n.depth;
  function element(tag,text='',cls=''){
    const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;
  }
  let loading,selected,serial=0;
  function load() {
    if (!loading) loading=Promise.all(fields.map(async f=>{
      const response=await fetch('data/graph/'+f.id+'.jsonl');
      if(!response.ok) throw Error();
      const records=(await response.text()).trim().split('\n').map(line=>JSON.parse(line));
      if(records.length!==f.count) throw Error();
      for(const row of records) entries.set(row.id,{...row,key:normalize(row.term),family:f.id});
    })).then(()=>{
      for(const row of entries.values()) for(const [kind,id] of row.links) {
        if(!incoming.has(id)) incoming.set(id,[]);
        incoming.get(id).push({kind,row});
      }
    }).catch(e=>{loading=null;throw e;});
    return loading;
  }
  function light(id){
    const f=families.get(id);
    for(const node of map.querySelectorAll('[data-field],.flow')){
      const hit=node.dataset.field===id || node.dataset.ends?.split(' ').includes(id);
      node.classList.toggle('faded',Boolean(f && !hit));
      node.classList.toggle('lit',Boolean(f && hit));
    }
    $('#map-count').textContent=fmt(f?f.count:stats.labels);
    $('#map-unit').textContent=f?'DEFINITIONS':'TERMS';
    $('#hint').textContent=f?f.label+' · '+fmt(Object.values(f.adjacent).reduce((a,b)=>a+b,0))+' links to other fields':'Select a field to explore its concepts';
    $('#reset').hidden=!selected;
  }
  for(const g of map.querySelectorAll('[data-field]')){
    const id=g.dataset.field;
    g.addEventListener('pointerenter',()=>light(id));
    g.addEventListener('pointerleave',()=>light(selected));
    g.addEventListener('focus',()=>light(id));
    g.addEventListener('blur',()=>light(selected));
    g.addEventListener('click',()=>show('field',id));
    g.addEventListener('keydown',e=>{ if(['Enter',' '].includes(e.key)){e.preventDefault();show('field',id);} });
  }
  function card(n,caption,task) {
    const b=element('button','','edge');
    b.append(element('span',caption),element('strong',n.term+' →'),
      element('small',domains[n.domain].join(' / ')+' · '+depth(n)));
    if(task) b.append(element('small',task));
    b.onclick=()=>show('node',n.id);
    return b;
  }
  function launch(text,hash,page='HKO.html'){
    const link=element('a',text+' →','cta');
    link.href=page+'#'+hash;
    results.append(link);
  }
  function pageCards(items,render,container=results){
    const grid=element('div','','cards');
    const more=element('button','Load more ↓','more');
    container.append(grid,more);
    let offset=0;
    more.onclick=()=>{
      for(const item of items.slice(offset,offset+12)) grid.append(render(item));
      offset+=12;more.hidden=offset>=items.length;
    };
    more.onclick();
  }
  function concept(n){
    selected=n.family;light(selected);
    $('#heading').textContent=n.term;
    $('#results-label').textContent=domains[n.domain].join(' / ');
    results.append(element('p',depth(n)+' · '+({
      foundation:'A starting point in the current graph.',mapped:'A longest prerequisite chain is shown below.',
      minimum:'This proposed chain ends at an unassessed foundation.',estimate:'This chain includes suggested prerequisites.',
      unknown:'Prerequisites have not been established for this meaning.'
    })[n.basis],'sub'));
    const chain=[n];
    let last=n;
    while(last.requires.length || last.suggested.length) {
      last=[...last.requires,...last.suggested].map(k=>entries.get(k)).sort((a,b)=>(b.depth||0)-(a.depth||0))[0];
      chain.unshift(last);
    }
    if(chain.length>1) {
      const row=element('div','','trail');
      for(const step of chain) {
        if(row.children.length) row.append(element('span','→'));
        const btn=element('button',step.term);
        btn.onclick=()=>show('node',step.id);
        row.append(btn);
      }
      results.append(row);
    }
    if(n.why || n.scope) results.append(element('p',n.why || n.scope,'sub'));
    launch('Study this meaning','term='+encodeURIComponent(n.id));
    launch('Build my plan','plan='+encodeURIComponent(n.id));
    if(languageFeatures[n.id])launch('Compare languages','languages='+languageFeatures[n.id],'');
    for(const topic of world.inquiries.filter(t=>t.cases.some(c=>c.concept===n.id)))
      launch('Compare historical and cultural cases','world='+topic.id,'');
    results.append(element('h3','Connected concepts'));
    const list=element('div','','cards');
    for(const [kind,id] of n.links){
      const other=entries.get(id);
      const caption=n.suggested.includes(id)?'Suggested prerequisite':labels[kind];
      list.append(card(other,caption+(other.family===n.family?'':' · '+families.get(other.family).name),
        kind==='application'?questions[n.domain]:''));
    }
    results.append(list);
    const back=(incoming.get(n.id)||[]).filter(({row})=>!n.links.some(([,id])=>id===row.id));
    if(back.length) {
      results.append(element('h3','Other concepts linking here · '+fmt(back.length)));
      back.sort((a,b)=>a.row.term.localeCompare(b.row.term,'en')||a.row.id.localeCompare(b.row.id,'en'));
      pageCards(back,({kind,row})=>card(row,kind==='requires'?'Requires this concept':'Linked from · '+families.get(row.family).name));
    }
  }
  function link(label,url,cls=''){
    const a=element('a',label,cls);
    a.href=url;
    return a;
  }
  function select(text,choices,chosen){
    const s=element('select');
    s.setAttribute('aria-label',text);
    for(const [key,value] of choices)s.add(new Option(value,key));
    if(choices.some(([key])=>chosen===key))s.value=chosen;
    return s;
  }
  function exploreTabs(active){
    const nav=element('div','','explorers tabs');
    for(const [key,title] of [['world=memory','World histories'],['languages=81A','Compare languages'],['coverage=all','Breadth & depth']]){
      const a=link(title,'#'+key);
      if(key.startsWith(active+'='))a.setAttribute('aria-current','page');
      nav.append(a);
    }
    results.append(nav);
  }
  function cultures(key){
    const topic=world.inquiries.find(t=>t.id===key)||world.inquiries[0];
    $('#heading').textContent=topic.question;
    $('#results-label').textContent='World histories · Comparative questions';
    exploreTabs('world');
    const choices=element('div','','trail topics');
    for(const t of world.inquiries){
      const a=link(t.question,'#world='+t.id);
      if(t===topic)a.setAttribute('aria-current','page');
      choices.append(a);
    }
    const grid=element('div','','cards');
    for(const c of topic.cases){
      const n=entries.get(c.concept);
      const block=element('article','','edge vignette');
      block.append(element('span',c.context+' · '+c.period),element('strong',n.term),
        element('p',c.focus),link('View connections','#node='+n.id),
        link(practice[n.id]?'Try the worked problem →':'Open study plan →','HKO.html#plan='+n.id));
      grid.append(block);
    }
    results.append(choices,element('p',topic.compare,'lead'),grid,
      element('p','Selected cases explained in English. A case illustrates a question within a particular context. It cannot represent a whole community.','sub'));
  }
  let coverageIndex;
  function coverage(key){
    const {groups,matches,counts}=coverageIndex ||= Coverage.analyze(parents,entries.values(),
      new Set(Object.keys(practice)),new Set(checks));
    const query=new URLSearchParams(location.hash.slice(1));
    const leaves=key==='leaves';
    const current=groups.get(key)||groups.get('all');
    const name=id=>id==='all'?'All fields':domains[id].at(-1);
    const label=leaves?'All terminal fields':name(current.id);
    const list=leaves?[...groups.values()].filter(g=>!g.children.length):
      current.children.map(id=>groups.get(id));
    list.sort((a,b)=>name(a.id).localeCompare(name(b.id),'en'));
    $('#heading').textContent='Breadth and depth';
    $('#results-label').textContent='Coverage · '+label;
    exploreTabs('coverage');
    const path=element('div','','trail crumbs');
    for(let id=current.id;id;id=parents[id])path.prepend(link(name(id),'#coverage='+id));
    path.append(link('All terminal fields','#coverage=leaves'));
    results.append(path,element('p','Select a field to drill down or a count to see the concepts. Depth is the longest chain of explicit prerequisites. Base is depth 0. Provisional and unknown meanings stay separate. Worked problems and checks overlap the depth columns.','sub'));
    const scroll=element('div','','depth-scroll');
    scroll.tabIndex=0;
    const table=element('table','','matrix'),thead=element('thead'),header=element('tr'),body=element('tbody');
    table.setAttribute('aria-label','Meanings by field and prerequisite depth');
    for(const title of ['Field','Terms',...Object.values(Coverage.columns)]){
      const th=element('th',title);th.scope='col';header.append(th);
    }
    thead.append(header);table.append(thead,body);scroll.append(table);
    const display=element('div','','selection');
    const row=(id,caption,rows,direct=false)=>{
      const tr=element('tr'),th=element('th'),numbers=counts(rows);
      th.scope='row';
      th.append(direct?document.createTextNode(caption):link(caption,'#coverage='+id));
      tr.append(th,element('td',fmt(new Set(rows.map(n=>n.key)).size)));
      for(const [k,v] of Object.entries(numbers)){
        const cell=element('td');
        if(v){
          const a=link(fmt(v),'#coverage='+id+'&band='+k+(direct?'&direct=1':''));
          a.setAttribute('aria-label',caption+' · '+Coverage.columns[k]+' · '+fmt(v));
          if(Object.hasOwn(Coverage.bands,k))cell.style.setProperty('--weight',String(0.06+0.46*v/rows.length));
          cell.append(a);
        } else cell.textContent='0';
        tr.append(cell);
      }
      body.append(tr);
    };
    if(leaves)results.append(element('p','Terminal fields have no subfields. This view excludes meanings filed directly under a parent.','sub'));
    else row(current.id,label,current.rows);
    if(!leaves&&list.length&&current.direct.length)row(current.id,'Directly here',current.direct,true);
    for(const g of list)row(g.id,name(g.id),g.rows);
    results.append(scroll,element('p','Terms count distinct labels within each row. Meanings count individual definitions, including homonyms. Shading shows the share of the row in each band.','sub'),
      link('Review gaps against 80 education fields →','https://github.com/marcinb-pwr/hko/blob/main/docs/BREADTH.md','inline'),display);
    const k=query.get('band');
    if(!leaves&&(Object.hasOwn(Coverage.columns,k)||!list.length)){
      const mode=Object.hasOwn(Coverage.columns,k)?k:'all';
      const direct=query.get('direct')==='1';
      const items=(direct?current.direct:current.rows).filter(n=>matches(n,mode));
      items.sort((a,b)=>Number(!!practice[b.id])-Number(!!practice[a.id])||a.key.localeCompare(b.key,'en'));
      const h=element('h3',label+(direct?' · Directly here':'')+' · '+Coverage.columns[mode]+' · '+fmt(items.length));
      display.append(h);
      pageCards(items,n=>card(n,practice[n.id]?'Worked problem':'Study this meaning',practice[n.id]&&Object.values(practice[n.id].tasks)[0]),display);
      if(k){h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView({block:'start'});}
    }
  }
  let languageData;
  async function languages(key,run){
    $('#heading').textContent='Compare languages';
    $('#results-label').textContent='Language typology · WALS Online';
    exploreTabs('languages');
    if(!languageData){
      const res=await fetch('data/languages.json');
      if(!res.ok)throw Error();
      languageData=await res.json();
    }
    if(run!==serial)return;
    const {features,languages}=languageData;
    const query=new URLSearchParams(location.hash.slice(1));
    const rows=Object.entries(languages).sort((a,b)=>a[1].name.localeCompare(b[1].name,'en'));
    const panels=element('div','','filters comparison'),output=element('div');
    const feature=select('Feature',Object.entries(features).map(([k,f])=>[k,f.title]),key);
    const areas=[...new Set(rows.map(([,r])=>r.area))].sort();
    const area=select('WALS macroarea',[['','All WALS areas'],...areas.map(a=>[a,a])],query.get('area'));
    const search=element('input');search.type='search';search.placeholder='Find a language or WALS ID';
    search.setAttribute('aria-label','Find a language or WALS ID');search.maxLength=80;
    search.value=(query.get('q')||'').slice(0,80);
    const values=select('Recorded value',[]),pair=element('div','','pair'),overview=element('div','','overview');
    panels.append(feature,area,values,search);
    results.append(element('p','Choose a feature, then compare any two entries. Missing observations stay blank. The WALS sample varies by feature and gives no population estimates.','sub'),panels,overview,pair,output);
    const shortcuts=element('div','','trail topics');
    shortcuts.append(element('span','Try a comparison','sub'),
      link('Swahili and Japanese','#languages=81A&compare=swa,jpn'),
      link('Hawaiian and Māori','#languages=89A&compare=haw,mao'),
      link('Adamorobe Sign Language and Kata Kolok','#languages=139A&compare=ada,kkl'));
    results.insertBefore(shortcuts,panels);
    const picks=(query.get('compare')||'').split(',').filter((id,i,all)=>Object.hasOwn(languages,id)&&all.indexOf(id)===i).slice(0,2);
    function options(chosen){
      const codes=features[feature.value].codes;
      values.replaceChildren(new Option('All recorded values',''),new Option('Include missing observations','any'),new Option('No observation in this extract','missing'));
      for(const [k,v] of Object.entries(codes))values.add(new Option(v,k));
      if(chosen==='missing'||chosen==='any'||Object.hasOwn(codes,chosen))values.value=chosen;
    }
    function sync(){
      const hash=new URLSearchParams({languages:feature.value});
      for(const [k,v] of [['area',area.value],['value',values.value],['q',search.value],['compare',picks.join(',')]])if(v)hash.set(k,v);
      history.replaceState(null,'','#'+hash);
    }
    function compare(){
      pair.replaceChildren();
      if(!picks.length)return;
      const grid=element('table','','compare-table'),head=element('tr');
      head.append(element('th','WALS feature'));
      for(const id of picks){
        const th=element('th'),remove=element('button',languages[id].name+' ×');
        remove.setAttribute('aria-label','Remove '+languages[id].name);
        remove.onclick=()=>{picks.splice(picks.indexOf(id),1);draw();};
        th.append(remove);head.append(th);
      }
      grid.append(head);
      for(const [k,meta] of Object.entries(features)){
        const tr=element('tr'),title=element('th');title.scope='row';
        title.append(link(meta.title,'#node='+meta.concept));tr.append(title);
        if(k===feature.value)tr.classList.add('current');
        for(const id of picks){
          const value=languages[id].values[k],td=element('td');
          if(value)td.append(link(meta.codes[value[0]],'https://wals.info/valuesets/'+k+'-'+id));
          else {td.textContent='—';td.setAttribute('aria-label','No observation in this extract');}
          tr.append(td);
        }
        grid.append(tr);
      }
      pair.append(element('p',picks.length===1?'Choose one more entry below. You can change the filters while keeping this one.':'Select a value to inspect the WALS record. Select a feature to study it.','sub'),grid);
    }
    function draw(update=true){
      if(update)sync();
      const f=feature.value,meta=features[f],q=normalize(search.value);
      const scoped=rows.filter(([id,r])=>(!area.value||area.value===r.area)&&(!q||normalize(r.name).includes(q)||q===id));
      const observed=scoped.filter(([,r])=>r.values[f]);
      const shown=values.value==='any'?scoped:values.value==='missing'?scoped.filter(([,r])=>!r.values[f]):
        observed.filter(([,r])=>!values.value||r.values[f][0]===values.value);
      overview.replaceChildren(link('Study '+entries.get(meta.concept).term+' →','#node='+meta.concept,'inline'),
        element('p',fmt(shown.length)+' shown · '+fmt(observed.length)+' recorded · '+fmt(scoped.length-observed.length)+' without a record for this feature in the current selection.','sub'),
        link(meta.author+' · WALS '+f+' ↗','https://wals.info/chapter/'+f.slice(0,-1),'inline'));
      compare();
      output.replaceChildren();
      if(!shown.length)output.append(element('p','No entries match. Try another feature, name or area.'));
      const total=element('p','Select up to two varieties. A dash means no observation in this extract.','sub');
      output.append(total);
      pageCards(shown,([id,r])=>{
        const item=element('article','','edge vignette'),v=r.values[f],chosen=picks.includes(id);
        const b=element('button',chosen?'Remove from comparison':picks.length===2?'Replace second entry':'Compare +');
        b.onclick=()=>{
          if(chosen)picks.splice(picks.indexOf(id),1);
          else picks.splice(Math.min(picks.length,1),1,id);
          draw();pair.scrollIntoView({block:'nearest'});
        };
        item.append(element('span',r.area+' · '+id),element('strong',r.name),element('p',v?meta.codes[v[0]]:'No observation'),b);
        if(v?.[2])item.append(element('small',v[2]));
        item.append(link('WALS record ↗','https://wals.info/'+(v?'valuesets/'+f+'-'+id:'languoid/lect/wals_code_'+id)));
        return item;
      },output);
    }
    options(query.get('value'));
    feature.onchange=()=>{options();draw();};
    area.onchange=values.onchange=search.oninput=()=>draw();
    draw(false);
    results.append(element('p','Dryer & Haspelmath (eds.), The World Atlas of Language Structures Online (2013). Selected features from CLDF v2020.6. Source names and areas follow this edition. One entry may represent a particular variety.','sub'),
      link('Attribution and data notes →','https://github.com/marcinb-pwr/hko/blob/main/docs/SOURCES.md#language-comparisons','inline'));
  }
  function termQuery(key) {
    const q=normalize(key);
    return q.replace(/^(?:(?:what|who) (?:is|are)|explain|define|help me understand|i want to understand|meaning of|definition of|how (?:does|do)) (?:an? |the )?/,'').replace(/ works?$/,'') || q;
  }
  // Match only the plan title and its explicit first-level prerequisites.
  // Shared labels can lead to different plans. Retain their source IDs.
  function relevance(n,query) {
    if(!query || n.key===query) return 0;
    if(n.key.startsWith(query)) return 1;
    if(n.key.includes(query)) return 2;
    return n.requires.some(id=>entries.get(id).key.includes(query))?3:-1;
  }
  function browse(key,type) {
    const worked=type==='practice', directory=worked?practice:plans;
    const all=[...entries.values()].filter(n=>Object.hasOwn(directory,n.id));
    const selectedField=families.has(key)?key:'all';
    const options=element('div','','filters');
    const select=element('select');
    select.setAttribute('aria-label','Filter plans by field');
    select.add(new Option('All fields · '+fmt(all.length),'all'));
    for(const f of [...fields].sort((a,b)=>a.label.localeCompare(b.label,'en'))) {
      const count=all.filter(n=>n.family===f.id).length;
      if(count) select.add(new Option(f.label+' · '+fmt(count),f.id));
    }
    select.value=selectedField;
    const filter=element('input'), params=new URLSearchParams(location.hash.slice(1));
    filter.type='search';
    filter.maxLength=160;
    filter.placeholder='Find a topic or prerequisite';
    filter.setAttribute('aria-label','Filter by topic or direct prerequisite');
    filter.value=(params.get('q')||'').slice(0,filter.maxLength);
    const method=element('select');
    method.setAttribute('aria-label','Filter by worked activity');
    method.add(new Option('All activities',''));
    for(const [id,title] of Object.entries(methods)){
      const count=all.filter(n=>directory[n.id].methods?.includes(id)).length;
      if(count) method.add(new Option(title+' · '+fmt(count),id));
    }
    method.value=Object.hasOwn(methods,params.get('method'))?params.get('method'):'';
    const label=element('label'), box=element('input');
    box.type='checkbox';
    box.checked=params.get('check')==='1';
    label.append(box,'With a quick check');
    options.append(filter,select,method,label);
    $('#heading').textContent=worked?'Worked problems':'Study plans';
    const text=worked?'Choose a meaning to open its plan. The Apply step has a worked answer and a new case to try. Some sources share a problem.':
      'Search titles or direct prerequisites. Choose an activity to see worked problems with a second case to try. All plans here include prior practice beyond optional refreshers.';
    const catalog=element('div');
    results.append(element('p',text,'sub'),options,catalog);
    const rank=n=>directory[n.id].check?0:directory[n.id].worked?1:2;
    const render=()=>{
      selected=families.has(select.value)?select.value:undefined;
      light(selected);
      catalog.replaceChildren();
      const query=termQuery(filter.value);
      const scores=new Map();
      const items=all.filter(n=>{
        if((selected && selected!==n.family) || (box.checked && !directory[n.id].check)) return false;
        if(method.value && !directory[n.id].methods?.includes(method.value)) return false;
        const score=relevance(n,query);
        scores.set(n,score);
        return score>=0;
      });
      items.sort((a,b)=>scores.get(a)-scores.get(b)||rank(a)-rank(b)||a.key.localeCompare(b.key,'en')||a.id.localeCompare(b.id,'en'));
      $('#results-label').textContent=fmt(items.length)+(worked?(items.length===1?' meaning':' meanings'):(items.length===1?' plan':' plans'))+' · '+(families.get(selected)?.name || 'All fields');
      if(!items.length) {
        const clear=element('button','Clear all filters','browse');
        clear.onclick=()=>{
          filter.value='';select.value='all';method.value='';box.checked=false;
          update();filter.focus();
        };
        catalog.append(element('p',worked?'No worked problems match these filters.':'No plans match these filters.','sub'),clear);
        if(query) {
          const search=element('a','Search the full atlas →','cta');
          search.href='#search='+encodeURIComponent(filter.value.trim());
          catalog.append(element('br'),search);
        }
        return;
      }
      pageCards(items,n=>{
        const link=element('a','','edge'), p=directory[n.id];
        const activity=method.value || (worked?p.methods[0]:'');
        link.href='HKO.html#plan='+n.id+(activity?'&method='+activity:'');
        const prior=p.prior?p.prior+' prior '+(p.prior===1?'activity':'activities'):'Start here';
        link.append(element('span',(worked?methods[activity]+' · ':'')+prior+
          (p.check?' · Quick check':'')+(!worked && p.worked?' · Worked example':'')),
          element('strong',n.term+' →'),element('small',domains[n.domain].join(' / ')));
        if(worked) {
          link.append(element('small',p.tasks[activity],'parents'),element('small',p.source));
        } else {
          link.append(element('small','Builds on '+n.requires.map(id=>entries.get(id).term).join(' · '),'parents'),
            element('small',n.why));
          if(p.methods) link.append(element('small',(activity?[activity]:p.methods).map(id=>methods[id]).join(' · '),'parents'));
        }
        return link;
      },catalog);
    };
    function update(){
      const hash=new URLSearchParams({[type]:select.value});
      if(filter.value.trim()) hash.set('q',filter.value.trim());
      if(method.value) hash.set('method',method.value);
      if(box.checked) hash.set('check','1');
      history.replaceState(null,'','#'+hash);
      render();
    }
    filter.oninput=method.onchange=select.onchange=box.onchange=update;
    render();
  }
  function list(type,key) {
    const query=termQuery(key);
    const f=families.get(key);
    const match=[...entries.values()].filter(n=>type==='field'?n.family===key:n.key.includes(query));
    const score=n=>type==='field'?(n.basis==='mapped'?0:n.basis==='foundation'?1:2):
      n.key===query?0:n.key.startsWith(query)?1:2;
    match.sort((a,b)=>score(a)-score(b)||a.key.localeCompare(b.key,'en')||a.id.localeCompare(b.id,'en'));
    $('#heading').textContent=type==='field'?f.label:'“'+key+'”';
    $('#results-label').textContent=fmt(match.length)+' matching definitions';
    if (!match.length) results.append(element('p','No term matched exactly. Open the question in HKO to look for readings or draft a learning path.','sub'));
    if(type==='field') {
      const count=match.filter(n=>Object.hasOwn(plans,n.id)).length;
      if(count) {
        const link=element('a','Browse '+fmt(count)+' plans with prerequisites →','browse');
        link.href='#plans='+key;
        results.append(link);
      }
    }
    if(type==='search') {
      const language=link('Look up a language →','#languages=81A&value=any&q='+encodeURIComponent(key),'inline');
      if(!match.length||match.some(n=>n.family==='language'||n.domain==='exchange')){
        const options=element('div','','trail');
        options.append(language);
        results.append(options);
      }
      const topics=world.inquiries.filter(t=>t.cases.some(c=>normalize(c.context).includes(query)));
      for(const topic of topics) launch(topic.question,'world='+topic.id,'');
      launch('Ask this question in HKO','ask='+encodeURIComponent(key));
      const count=Object.keys(plans).filter(id=>relevance(entries.get(id),query)>=0).length;
      const worked=Object.keys(practice).filter(id=>relevance(entries.get(id),query)>=0).length;
      if(worked) launch('Try worked problems','practice=all&q='+encodeURIComponent(key),'');
      if(count) launch('Browse '+fmt(count)+' related '+(count===1?'plan':'plans'),'plans=all&q='+encodeURIComponent(key),'');
    }
    pageCards(match,n=>card(n,fmt(n.links.length)+' linked '+(n.links.length===1?'concept':'concepts')));
  }
  async function show(type,key,remember=true) {
    if(!key) return;
    const run=++serial;
    if(remember) history.pushState(null,'','#'+type+'='+encodeURIComponent(key));
    selected=type==='field'?key:undefined;
    light(selected);
    section.hidden=false;
    $('#results-label').textContent='HKO · Atlas';$('#heading').textContent='Exploring the graph…';
    results.replaceChildren();
    section.scrollIntoView({block:'start'});
    try {
      await load();
      if(serial!==run) return;
      if(type==='coverage') coverage(key);
      else if(type==='world') cultures(key);
      else if(type==='languages') await languages(key,run);
      else if(type==='node') concept(entries.get(key));
      else if(type==='plans'||type==='practice') browse(key,type);
      else list(type,key);
    } catch {
      if(serial!==run) return;
      $('#heading').textContent='Open the self-contained library';
      results.replaceChildren();
      launch('Open HKO','');
    }
    if(!results.contains(document.activeElement))$('#heading').focus({preventScroll:true});
  }
  function close(remember=true) {
    serial++;section.hidden=true;selected=undefined;light();
    if(remember) history.pushState(null,'',location.pathname);
    window.scrollTo(0,0);
  }
  $('#search').onsubmit=e=>{
    e.preventDefault();
    const q=$('#query').value.trim();
    if(normalize(q))show('search',q);
  };
  document.querySelectorAll('[data-try]').forEach(b=>b.onclick=()=>{
    $('#query').value=b.dataset.try;show('search',b.dataset.try);
  });
  $('#reset').onclick=$('#close').onclick=()=>close();
  function restore(){
    const hash=new URLSearchParams(location.hash.slice(1));
    for(const type of ['node','field','search','plans','practice','coverage','world','languages'])if(hash.get(type)) return show(type,hash.get(type),false);
    if(!location.hash)close(false);
  }
  window.addEventListener('popstate',restore);
  restore();
})();
