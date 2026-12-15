'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {load}=require('../hko');
const {createApp}=require('../lib/server');
const {lesson,explain}=require('../lib/tutor');
const db=load();
const token='local-test-only-'.repeat(3);
const id=db.reference.concepts.exact('violin')[0].id;
const question='What distinguishes this from other stringed instruments?';
const options={db,html:'<body><script>void 0</script></body>',model:'mock',key:'test-provider-key'};

test('proxy mode requires an exact HTTPS origin and an independent site code',()=>{
  const origin='https://example.org';
  assert.throws(()=>createApp({...options,origin}),/TOKEN/);
  assert.throws(()=>createApp({...options,origin,token,key:token}),/independently/);
  assert.throws(()=>createApp({...options,origin,token:'short'}),/independently/);
  assert.throws(()=>createApp({...options,origin:origin+'/app',token}),/HTTPS/);
  assert.throws(()=>createApp({...options,origin:'http://example.org',token}),/HTTPS/);
  assert.throws(()=>createApp({...options,maxCalls:0}),/HKO_MAX_CALLS/);
});

test('the tutor uses catalog sources, ignores extra private data and caps paid attempts',async t=>{
  const recorded=[];
  const server=createApp({...options,token,maxCalls:1,explain:async input=>{
    recorded.push(input);
    return 'A short illustration.';
  }});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port;
  const home=await fetch(url), html=await home.text();
  assert.ok(html.includes('data-locked="yes"') && !html.includes(token) && !html.includes(options.key));
  assert.match(home.headers.get('content-security-policy'),/script-src 'sha256-/);
  const post=(body={},headers={})=>fetch(url+'/explain',{method:'POST',
    headers:{origin:url,'Content-Type':'application/json',authorization:'Bearer '+token,...headers},
    body:JSON.stringify({id,question,...body})});
  assert.equal((await post({},{authorization:''})).status,401);
  assert.equal((await post({},{origin:'https://example.org'})).status,403);
  assert.equal((await post({id:'missing-concept'})).status,422);
  assert.equal((await post({question:'a'.repeat(601)})).status,422);
  assert.equal((await post({question:'a'.repeat(12001)})).status,413);
  assert.equal(recorded.length,0);
  const answer=await post({evidence:'private-note',material:'custom-injection'});
  assert.equal(answer.status,200);
  const reply=await answer.json();
  assert.equal(reply.answer,'A short illustration.');
  assert.equal(reply.sources[0].url,db.reference.concepts.byId.get(id).url);
  assert.equal(recorded[0],lesson(db,id,question).input);
  assert.doesNotMatch(recorded[0],/private-note|custom-injection/);
  assert.equal((await post()).status,429);
  assert.equal(recorded.length,1);
});

test('a provider response must be complete and short',async()=>{
  const input=lesson(db,id,question).input;
  const response=(status,text)=>async(url,request)=>{
    assert.equal(url,'https://api.openai.com/v1/responses');
    const sent=JSON.parse(request.body);
    assert.equal(sent.store,false);
    assert.equal(sent.input,input);
    assert.ok(sent.max_output_tokens<=1400);
    return {ok:true,json:async()=>({status,output:[{content:[{type:'output_text',text}]}]})};
  };
  const ask=mock=>explain(input,'mock','placeholder',mock);
  assert.equal(await ask(response('completed','An example.')),'An example.');
  await assert.rejects(ask(response('incomplete','short')),/Incomplete/);
  await assert.rejects(ask(response('completed','a'.repeat(6001))),/short/);
});
