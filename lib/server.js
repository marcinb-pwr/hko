'use strict';

// Optional localhost bridge. No API key, notes or profile are embedded in HTML.
const http = require('node:http');
const Library = require('./library');
const {assert} = require('./core');

function createApp({db,html,model,key,generate}) {
  const search = Library.index([...db.topics.values()]);
  let busy = false;
  return http.createServer(async (req,res) => {
    const host = '127.0.0.1:' + req.socket.localPort;
    function send(code,body,type='application/json') {
      res.writeHead(code, {'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff'});
      res.end(body);
    }
    const error = (code,message) => send(code,JSON.stringify({error:message}));
    if (req.headers.host !== host) return error(403,'Unexpected host');
    if (req.method === 'GET' && req.url === '/') {
      const mode = model && key ? 'data-generate="yes"' : '';
      return send(200,html.replace('<body>','<body '+mode+'>'),'text/html');
    }
    if (req.method !== 'POST' || req.url !== '/draft') return error(404,'Unknown route');
    if (req.headers.origin !== 'http://'+host || req.headers['content-type'] !== 'application/json')
      return error(403,'Use the local app');
    if (!key || !model) return error(400,'Set OPENAI_API_KEY and --model to enable generation.');
    if (busy) return error(429,'A draft is being generated.');
    busy = true;
    try {
      let body = '';
      for await (const chunk of req.setEncoding('utf8')) {
        body += chunk;
        if (body.length > 12000) return error(413,'Shorten the question or context.');
      }
      const {idea,context,type} = JSON.parse(body);
      assert(typeof idea === 'string' && typeof context === 'string' &&
        Object.hasOwn(Library.formats,type),'Supply an idea and outcome type.');
      const prompt = Library.brief(db,idea,search(idea),context,type);
      const pack = await generate(db,prompt,model,key);
      send(200,JSON.stringify(pack));
    } catch (e) {
      error(422,e.message);
    } finally { busy = false; }
  });
}

function serve(options) {
  const server = createApp(options);
  return new Promise((resolve,reject) => {
    server.once('error',reject);
    server.listen(4173,'127.0.0.1',() => resolve('Open http://127.0.0.1:4173/ · ' +
      (options.key && options.model ? 'optional paid drafts enabled' : 'offline mode')));
  });
}
module.exports = {createApp,serve};
