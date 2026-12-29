// Local HTTPS fixture. Test cookies with real browser rules and the same server
// function as production. The optional integration run never opens the live index.
const { createServer } = require('node:https');
const { readFileSync } = require('node:fs');
const { randomUUID } = require('node:crypto');
const { handler } = require('../server/saves.js');
const { privateStore } = require('../server/private-store.js');
const headers=require('../vercel.json').headers[0].headers;
const html=readFileSync(__dirname+'/../johoku-game.html');
const [cert,key,mode]=process.argv.slice(2);
const files=new Map();
const memory={
  async get(k){return structuredClone(files.get(k));},
  async put(k,value,tag){
    if(files.get(k)?.tag!==tag)return false;
    files.set(k,{value:structuredClone(value),tag:randomUUID()});
    return true;
  }
};
const store=mode==='--private'?privateStore(undefined,'johoku-tests/'+randomUUID()):memory;
const api=handler(store);
const server=createServer({cert:readFileSync(cert),key:readFileSync(key)},async(req,res)=>{
  for(const {key,value} of headers)res.setHeader(key,value);
  if(req.url==='/api/saves'){
    let body='';
    for await(const chunk of req)body+=chunk;
    req.body=body;
    return api(req,res);
  }
  if(req.url!=='/'){res.writeHead(404);return res.end();}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  res.end(html);
});
store.put('index',{}).then(()=>{
  server.listen(0,'127.0.0.1',()=>console.log(server.address().port));
}).catch(()=>{console.error('Could not start test server');process.exitCode=1;});
