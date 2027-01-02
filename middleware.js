import {createHmac,randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';

// No matcher. The static game, explicit index path and save API share one gate.
export const config={runtime:'nodejs'};
const derive=promisify(scrypt);
const lifetime=30*24*60*60;
const attempts=new Map();
const noStore={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
const sign=(value,key)=>createHmac('sha256',key).update(value).digest();

function admitted(request,key){
  const cookies=request.headers.get('cookie')||'';
  const match=/(?:^|;\s*)__Host-jpoku-entry=([0-9]{10}\.[a-f0-9]{32})\.([a-f0-9]{64})(?:;|$)/.exec(cookies);
  if(!match||Number(match[1].slice(0,10))<=Date.now()/1000)return false;
  return timingSafeEqual(sign(match[1],key),Buffer.from(match[2],'hex'));
}

// Bound repeated, memory-intensive checks per warm instance, like the save login.
function throttled(ip){
  const now=Date.now();
  for(const [id,slot] of attempts)if(slot.until<=now)attempts.delete(id);
  if(!attempts.has(ip)){
    if(attempts.size>=2048)return true;
    attempts.set(ip,{until:now+60000,count:0});
  }
  return ++attempts.get(ip).count>10;
}

function entrance(message='',status=200,head=false){
  return new Response(head?null:`<!doctype html>
<html lang="ja"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>入校受付 ｜ J北学園</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:24px 16px;
  color:#f6eace;background:radial-gradient(ellipse at 50% 24%,#263232 0,transparent 63%) no-repeat #0c1114;
  font:16px/1.6 "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif}
main{width:min(100%,398px);padding:32px clamp(22px,7vw,40px) 36px;text-align:center;
  background:repeating-linear-gradient(115deg,#fff1c902 0 1px,transparent 1px 5px),linear-gradient(#292521,#161616);
  border:1px solid #b89355;outline:1px solid #77613a;outline-offset:-6px;box-shadow:0 20px 65px #0009}
svg{width:74px;display:block;margin:auto;color:#dfba76}
h1,button{font-family:"Hiragino Mincho ProN","Yu Mincho",serif}
h1{margin:6px 0 0;font-size:32px;line-height:1.4;letter-spacing:.12em;text-indent:.12em}
.sub{display:flex;align-items:center;gap:10px;color:#d8bb85;font-size:13px;letter-spacing:.12em;margin:6px 0 27px}
.sub:before,.sub:after{content:"";height:1px;background:#786244;flex:1}
form{text-align:left}
label{font-size:14px;font-weight:bold}
input,button{width:100%;min-height:48px;border-radius:3px}
input{margin:6px 0 0;font-size:18px;background:#100f0e;color:#fff5e3;border:1px solid #9b825e;padding:10px 14px}
button{margin-top:18px;font-size:18px;letter-spacing:.15em;text-indent:.15em;color:#ffedc8;font-weight:bold;
  background:linear-gradient(#973b2b,#661f18);border:1px solid #dab574;box-shadow:inset 0 0 0 2px #471911;cursor:pointer}
button:hover{filter:brightness(1.15)}
:focus-visible{outline:2px solid #f5cc82;outline-offset:3px}
p{font-size:13px;line-height:1.65;margin:12px 0 0;color:#c8bfae}
[role=alert]{color:#ffb49a}
@media(max-height:500px){body{padding:10px}main{padding-block:18px}svg{display:none}.sub{margin-bottom:10px}h1{font-size:23px}}
</style></head><body><main>
<svg viewBox="0 0 84 76" fill="none" stroke="currentColor" aria-hidden="true">
<path d="M42 3Q56 11 67 11V32Q66 53 42 67Q18 53 17 32V11Q28 11 42 3Z" stroke-width="2"/>
<path d="M42 8Q52 14 62 15V32Q61 49 42 61Q23 49 22 32V15Q32 14 42 8Z"/>
<path fill="currentColor" d="M38 20H54V22Q50 22 50 25V42C50 56 30 54 30 45C30 40 37 40 37 45Q36 51 41 49Q44 47 44 42V25Q44 22 38 22Z"/>
<path d="M6 26Q5 54 33 67M78 26Q79 54 51 67M2 35L8 41L13 33M6 47L14 51L16 43M13 58L22 60L22 53M82 35L76 41L71 33M78 47L70 51L68 43M71 58L62 60L62 53" stroke-width="2"/>
</svg>
<h1>J北学園</h1><div class="sub">仁義なき六年間</div>
<form action="/" method="post">
<label for="password">入校パスワード</label>
<input type="password" id="password" name="password" required maxlength="128" autocomplete="current-password" autocapitalize="none" aria-describedby="notice">
<p id="notice"${message?' role="alert"':''}>${message||'ゲーム内のアカウントとは別のパスワードです。'}</p>
<button type="submit">校門を開く</button>
</form></main></body></html>`,{status,headers:{...noStore,'Content-Type':'text/html; charset=utf-8',
    'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    'Referrer-Policy':'same-origin'}});
}

export default async function middleware(request){
  // Store only a salt, password verifier and independent cookie key in Vercel.
  const settings=/^([a-f0-9]{32}):([a-f0-9]{64}):([a-f0-9]{64})$/.exec(process.env.JPOKU_GATE||'');
  if(!settings)return new Response('入校受付を準備しています。',{status:503,headers:noStore});
  const [,salt,hash,key]=settings;
  const url=new URL(request.url);
  if(request.method==='POST'&&url.pathname==='/'){
    if(request.headers.get('origin')!==url.origin||!['same-origin',null].includes(request.headers.get('sec-fetch-site')))
      return new Response(null,{status:403,headers:noStore});
    if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('content-type')||''))
      return new Response(null,{status:415,headers:noStore});
    if(Number(request.headers.get('content-length'))>2048)return new Response(null,{status:413,headers:noStore});
    const ip=request.headers.get('x-real-ip')||'unknown';
    if(throttled(ip))return entrance('しばらく待ってから、もう一度お試しください。',429);
    const value=new URLSearchParams(await request.text()).get('password');
    if(!value||value.length>128||!timingSafeEqual(await derive(value,salt,32),Buffer.from(hash,'hex')))
      return entrance('パスワードが違います。もう一度入力してください。',401);
    attempts.delete(ip);
    const ticket=Math.floor(Date.now()/1000+lifetime)+'.'+randomBytes(16).toString('hex');
    const cookie='__Host-jpoku-entry='+ticket+'.'+sign(ticket,key).toString('hex');
    return new Response(null,{status:303,headers:{...noStore,Location:'/',
      'Set-Cookie':cookie+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+lifetime}});
  }
  // Equivalent to Vercel next(). Do not consume a signed-in player's save body.
  if(admitted(request,key))return new Response(null,{headers:{'x-middleware-next':'1'}});
  if(url.pathname.startsWith('/api/')||!['GET','HEAD'].includes(request.method))
    return Response.json({error:'session'},{status:401,headers:noStore});
  return entrance('',200,request.method==='HEAD');
}
