const test=require('node:test');
const assert=require('node:assert/strict');
const {randomBytes,scryptSync}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const origin='https://school.example';
const password=randomBytes(15).toString('base64')+'+&?=';
const salt=randomBytes(16).toString('hex');
const gate=[salt,scryptSync(password,salt,32).toString('hex'),randomBytes(32).toString('hex')].join(':');
let enter;
test.before(async()=>{
  process.env.JPOKU_GATE=gate;
  enter=(await import('../middleware.js')).default;
});
const visit=(path='/',options={})=>enter(new Request(origin+path,options));
const login=(value,site=origin)=>visit('/',{method:'POST',headers:{origin:site},body:new URLSearchParams({password:value})});
const cookieOf=response=>response.headers.get('set-cookie').split(';')[0];

test('no game HTML is returned from any entry point without the site password',async()=>{
  for(const path of ['/','/?next=elsewhere','/index.html','/johoku-game.html','/other']){
    const response=await visit(path);
    assert.match(response.headers.get('cache-control'),/no-store/);
    const body=await response.text();
    assert.match(body,/type="password"/);
    assert.match(body,/method="post"/i);
    assert.ok(!body.includes('JohokuSchool')&&!body.includes(password)&&!body.includes(gate));
    assert.ok(!response.headers.has('x-middleware-next'));
  }
  const head=await visit('/',{method:'HEAD'});
  assert.equal(await head.text(),'');
  assert.ok(!head.headers.has('x-middleware-next'));
  const html=readFileSync(join(__dirname,'../johoku-game.html'),'utf8');
  assert.ok(!html.includes('JPOKU_GATE')&&!html.includes('__Host-jpoku-entry'));
  const headers=require('../vercel.json').headers[0].headers;
  assert.match(headers.find(h=>h.key==='Content-Security-Policy').value,/form-action 'self'/);
  assert.match(headers.find(h=>h.key==='Cache-Control').value,/no-store/);
});

test('a game account alone does not open the site or its save API',async()=>{
  for(const path of ['/api/saves','/api/saves?x=1','/api/saves/']){
    const response=await visit(path,{method:'POST',headers:{cookie:'__Host-johoku=existing'},body:'{}'});
    assert.equal(response.status,401);
    assert.equal((await response.json()).error,'session');
    assert.equal(response.headers.get('location'),null);
  }
});

test('password submission is same-origin, exact and never reflected',async()=>{
  for(const [input,site,code] of [[password,'https://other.example',403],[password+' ',origin,401],['',origin,401]]){
    const response=await login(input,site);
    assert.equal(response.status,code);
    assert.ok(!response.headers.has('set-cookie'));
    assert.ok(!(await response.text()).includes(password));
  }
  assert.equal((await visit('/',{method:'POST',body:'password=X',headers:{origin}})).status,415);
});

test('the site cookie opens both the static game and the untouched save POST for 30 days',async t=>{
  const response=await login(password);
  assert.equal(response.status,303);
  assert.equal(response.headers.get('location'),'/');
  const header=response.headers.get('set-cookie');
  for(const attr of ['__Host-jpoku-entry=','HttpOnly','Secure','SameSite=Lax','Path=/','Max-Age=2592000'])assert.ok(header.includes(attr),attr);
  assert.ok(!header.includes('Domain=')&&!header.includes(password));
  for(const part of gate.split(':'))assert.ok(!header.includes(part));
  const cookie=cookieOf(response);
  for(const path of ['/','/index.html'])assert.equal((await visit(path,{headers:{cookie}})).headers.get('x-middleware-next'),'1');
  const request=new Request(origin+'/api/saves',{method:'POST',headers:{cookie:'__Host-johoku=existing; '+cookie},body:'{"action":"session"}'});
  assert.equal((await enter(request)).headers.get('x-middleware-next'),'1');
  assert.equal(request.bodyUsed,false);
  for(const bad of [cookie+'x',cookie.slice(0,-1)+(cookie.endsWith('0')?'1':'0'),cookie.replace('=', '=0'), 'other='+cookie]){
    assert.ok(!(await visit('/',{headers:{cookie:bad}})).headers.has('x-middleware-next'));
  }
  t.mock.method(Date,'now',()=>Date.parse('2099-01-01'));
  assert.ok(!(await visit('/',{headers:{cookie}})).headers.has('x-middleware-next'));
});

test('missing settings fail closed, and a new gate invalidates the previous cookie',async()=>{
  const cookie=cookieOf(await login(password));
  try{
    for(const value of ['', 'broken',gate.replace(/[^:]+$/,randomBytes(32).toString('hex'))]){
      process.env.JPOKU_GATE=value;
      const response=await visit('/',{headers:{cookie}});
      assert.ok(!response.headers.has('x-middleware-next'));
      if(!value.includes(':'))assert.equal(response.status,503);
    }
  }finally{process.env.JPOKU_GATE=gate;}
});

test('repeated guesses slow down on that source without locking out other players',async()=>{
  const attempt=ip=>visit('/',{method:'POST',headers:{origin,'x-real-ip':ip},body:new URLSearchParams({password:''})});
  for(let i=0;i<10;i++)assert.equal((await attempt('192.0.2.1')).status,401);
  assert.equal((await attempt('192.0.2.1')).status,429);
  assert.equal((await attempt('192.0.2.2')).status,401);
});
