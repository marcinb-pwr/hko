'use strict';

// Always listen on loopback. A shared instance requires a trusted HTTPS
// reverse proxy, an exact public origin and a separate high-entropy access token.
const http = require('node:http');
const {timingSafeEqual,createHash}=require('node:crypto');
const Library = require('./library');
const Tutor = require('./tutor');
const {assert} = require('./core');

function createApp({db,html,model,key,generate,explain=Tutor.explain,origin,token,maxCalls=20}) {
  if (origin) {
    const site=new URL(origin);
    assert(site.protocol==='https:' && origin===site.origin,
      'HKO_SITE_ORIGIN must be an exact HTTPS origin without path or trailing slash.');
    assert(token,'Set a separate HKO_ACCESS_TOKEN before serving through a web proxy.');
  }
  if (token) assert(typeof token==='string' && /^[a-zA-Z0-9_-]{32,128}$/.test(token) &&
    token!==key && !token.startsWith('sk-'),'Use an independently generated access token of 32–128 URL-safe characters.');
  assert(Number.isSafeInteger(maxCalls) && maxCalls>=1 && maxCalls<=1000,'HKO_MAX_CALLS must be an integer from 1 to 1000.');
  const search = Library.index([...db.topics.values()]);
  const enabled=Boolean(model && key);
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(m=>"'sha256-"+createHash('sha256').update(m[1].replace(/\r\n?/g,'\n')).digest('base64')+"'");
  let busy=false, spent=0, recent=[];
  const authorized=req=>{
    if (!token) return true;
    const supplied=Buffer.from(req.headers.authorization || '');
    const expected=Buffer.from('Bearer '+token);
    return supplied.length===expected.length && timingSafeEqual(supplied,expected);
  };
  return http.createServer({requestTimeout:15000,headersTimeout:10000},async (req,res) => {
    const site=origin || 'http://127.0.0.1:'+req.socket.localPort;
    function send(code,body,type='application/json') {
      res.writeHead(code, {'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
        'Content-Security-Policy':"default-src 'none'; script-src "+scripts.join(' ')+"; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"});
      res.end(body);
    }
    const error = (code,message) => send(code,JSON.stringify({error:message}));
    if (req.headers.host !== new URL(site).host) return error(403,'Unexpected host');
    if (req.method==='GET' && req.url==='/') {
      const mode=enabled ? '<body data-generate="yes"'+(token?' data-locked="yes"':'')+'>' : '<body>';
      return send(200,html.replace('<body>',mode),'text/html');
    }
    if (req.method!=='POST' || !['/draft','/explain'].includes(req.url)) return error(404,'Unknown route');
    if (req.headers.origin!==site || req.headers['content-type']!=='application/json')
      return error(403,'Use the same HKO site.');
    if (!authorized(req)) return error(401,'A valid HKO access code is required.');
    if (!enabled) return error(400,'Model access is disabled.');
    if (Number(req.headers['content-length'])>12000) return error(413,'Shorten your request.');
    let start;
    try {
      let body='';
      for await (const chunk of req.setEncoding('utf8')) {
        body+=chunk;
        if (Buffer.byteLength(body)>12000) return error(413,'Shorten your request.');
      }
      const payload=JSON.parse(body);
      if (req.url==='/explain') {
        const {input,sources}=Tutor.lesson(db,payload.id,payload.question);
        start=async()=>({answer:await explain(input,model,key),sources});
      } else {
        const {idea,context,type}=payload;
        assert(typeof idea==='string' && idea.length<=600 && typeof context==='string' &&
          context.length<=1600 && typeof type==='string' && Object.hasOwn(Library.formats,type),'Invalid draft input.');
        const prompt=Library.brief(db,idea,search(idea),context,type);
        assert(prompt.length<=50000,'Draft too large.');
        start=()=>generate(db,prompt,model,key,fetch,type);
      }
    } catch {
      return error(422,'Choose a listed learning topic and a short, safe educational question.');
    }
    // Reserve capacity after parsing and before the first await. Failed calls
    // also consume the allowance. Limits are shared by all clients in this process.
    const now=Date.now();
    recent=recent.filter(t=>now-t<60000);
    if (spent>=maxCalls) return error(429,'This server has reached its model call limit.');
    if (busy || recent.length>=6) return error(429,'The tutor is busy. Please try again in a minute.');
    busy=true;
    recent.push(now);
    spent++;
    try {
      send(200,JSON.stringify(await start()));
    } catch {
      error(502,'The model could not return a usable response. No changes were made to your profile.');
    } finally { busy=false; }
  });
}

function serve(options) {
  const server=createApp(options);
  return new Promise((resolve,reject) => {
    server.once('error',reject);
    server.listen(4173,'127.0.0.1',() => resolve('Open '+(options.origin || 'http://127.0.0.1:4173')+'/ · '+
      (options.key && options.model ? 'optional paid drafts and tutor enabled' : 'offline mode')));
  });
}
module.exports={createApp,serve};
