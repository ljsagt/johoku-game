// Only server-side code imports this module. A browser never receives a store token.
'use strict';
const { randomUUID, randomBytes, createHash, scrypt, timingSafeEqual } = require('node:crypto');
const derive = require('node:util').promisify(scrypt);
require('../school.js');
const { restore } = globalThis.JohokuSchool;
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const hash=value=>createHash('sha256').update(value).digest('hex');
const secret=()=>randomBytes(32).toString('hex');
const lifetime=30*86400;
const guest={user:null,slots:[]};
const cookie=(value,age=lifetime)=>'__Host-johoku='+value+'; Path=/; Max-Age='+age+'; HttpOnly; Secure; SameSite=Strict';
const publicSlot=({id,profile,version,updated})=>({id,profile,version,updated});
function snapshot(account){
  return {user:{id:account.id,username:account.username},slots:account.slots.map(publicSlot)};
}
function credentials(body){
  if(typeof body.username!=='string'||typeof body.password!=='string')return;
  const username=body.username.normalize('NFKC').trim();
  if(!/^[\p{L}\p{N}_.-]{2,24}$/u.test(username)||!/^.{8,128}$/u.test(body.password))return;
  return {username,key:hash(username.toLowerCase())};
}
async function passwordKey(password,salt){
  return derive(password,Buffer.from(salt,'hex'),32,{N:131072,r:8,p:1,maxmem:192*1024*1024});
}
function readSession(cookies){
  const match=/(?:^|;\s*)__Host-johoku=([a-f0-9-]{36})\.([a-f0-9]{64})(?:;|$)/.exec(cookies);
  if(match&&uuid.test(match[1]))return {id:match[1],hash:hash(match[2])};
}

// Keep repeated sign-in attempts and simultaneous memory-hard password checks bounded per instance.
function handler(store,clock=Date.now){
  const attempts=new Map();
  let busy=0;
  function tooMany(ip){
    const now=clock();
    for(const [key,limit] of attempts)if(limit.until<=now)attempts.delete(key);
    if(!attempts.has(ip))attempts.set(ip,{until:now+60000,count:0});
    return ++attempts.get(ip).count>12||attempts.size>4096||busy>=4;
  }
  return async function saves(req,res){
    const send=(status,data)=>{
      res.statusCode=status;
      res.end(JSON.stringify(data));
    };
    const fail=(status,error)=>send(status,{error});
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    const h=req.headers;
    if(req.method!=='POST')return fail(405,'method');
    if(!h.host||h.origin!=='https://'+h.host||h['x-johoku']!=='1'||
       (h['sec-fetch-site']&&h['sec-fetch-site']!=='same-origin'))return fail(403,'origin');
    if(!/^application\/json(?:;|$)/i.test(h['content-type']))return fail(415,'format');
    let body;
    try{
      if(Number(h['content-length'])>16384)return fail(413,'size');
      body=req.body;
      if(typeof body==='string')body=JSON.parse(body);
      if(!body||typeof body!=='object')return fail(400,'format');
      if(Buffer.byteLength(JSON.stringify(body))>16384)return fail(413,'size');
    }catch{return fail(400,'format');}
    const {action}=body;
    try{
      if(action==='login'||action==='register'){
        const name=credentials(body);
        if(!name)return fail(400,'credentials');
        if(tooMany(h['x-vercel-forwarded-for']||req.socket?.remoteAddress||''))return fail(429,'rate');
        busy++;
        try{
          // Reserve names by compare-and-swap on an initialized index. Each player's
          // sessions and saves live in a different, randomly named private object.
          let index=await store.get('index');
          if(!index)return fail(503,'storage');
          const known=index.value[name.key];
          if(action==='register'&&known)return fail(409,'taken');
          const id=known||randomUUID();
          const path='players/'+id;
          let file=known?await store.get(path):null;
          if(known&&!file)return fail(503,'storage');
          const salt=file?.value.salt||randomBytes(16).toString('hex');
          const key=await passwordKey(body.password,salt);
          if(action==='login'&&(!known||!timingSafeEqual(key,Buffer.from(file.value.password,'hex'))))
            return fail(401,'credentials');
          const token=secret();
          const session={hash:hash(token),expires:clock()+lifetime*1000};
          const signed=account=>{
            res.setHeader('Set-Cookie',cookie(id+'.'+token));
            return send(200,snapshot(account));
          };
          if(!known){
            const account={id,username:name.username,salt,password:key.toString('hex'),sessions:[session],slots:[]};
            if(!await store.put(path,account))return fail(503,'storage');
            for(let i=0;i<4;i++){
              if(index.value[name.key])return fail(409,'taken');
              index.value[name.key]=id;
              if(await store.put('index',index.value,index.tag))return signed(account);
              index=await store.get('index');
            }
          }else{
            for(let i=0;i<4;i++){
              const account=file.value;
              account.sessions=account.sessions.filter(s=>s.expires>clock()).slice(-15);
              account.sessions.push(session);
              if(await store.put(path,account,file.tag))return signed(account);
              file=await store.get(path);
            }
          }
          return fail(503,'busy');
        }finally{busy--;}
      }
      if(!['session','write','logout'].includes(action))return fail(400,'action');
      const session=readSession(h.cookie);
      const invalid=()=>action==='session'?send(200,guest):fail(401,'session');
      if(!session)return invalid();
      if(action==='session'&&body.account!==undefined&&body.account!==session.id)return invalid();
      if(action!=='session'&&body.account!==session.id)return fail(403,'account');
      const path='players/'+session.id;
      for(let i=0;i<4;i++){
        const file=await store.get(path);
        const a=file?.value;
        if(!a||a.id!==session.id||!a.sessions.some(s=>s.hash===session.hash&&s.expires>clock()))return invalid();
        if(action==='session')return send(200,snapshot(a));
        if(action==='logout'){
          a.sessions=a.sessions.filter(s=>s.hash!==session.hash);
          if(!await store.put(path,a,file.tag))continue;
          res.setHeader('Set-Cookie',cookie('',0));
          return send(200,guest);
        }
        const {id,nonce,version}=body;
        if(typeof id!=='string'||typeof nonce!=='string'||!uuid.test(id)||!uuid.test(nonce)||
           !Number.isSafeInteger(version)||version<0)return fail(400,'slot');
        const profile=restore(body.profile);
        if(!profile?.name)return fail(400,'profile');
        const index=a.slots.findIndex(slot=>slot.id===id);
        const old=a.slots[index];
        // A response can be lost after a successful PUT. Retrying the same
        // operation must not create a duplicate or overwrite a subsequent save.
        if(old?.nonce===nonce)return send(200,{slot:publicSlot(old)});
        // A freshly opened old client knows the revision but drops the new
        // stage and distance markers. Fork it once. restore() upgrades both
        // markers, so remember the writer privately for its next autosave.
        const legacy=p=>p.curriculum!==profile.curriculum||p.roadVersion!==profile.roadVersion;
        const legacyWriter=legacy(body.profile);
        const downgrade=legacyWriter&&old&&!old.legacyWriter&&!legacy(old.profile);
        if((old?.version||0)!==version||downgrade)return send(409,{error:'conflict',slot:old?publicSlot(old):null});
        const slot={id,profile,version:version+1,updated:clock(),nonce};
        if(legacyWriter)slot.legacyWriter=true;
        if(old)a.slots[index]=slot;
        else a.slots.push(slot);
        if(await store.put(path,a,file.tag))return send(200,{slot:publicSlot(slot)});
      }
      return fail(503,'busy');
    }catch{return fail(503,'storage');}
  };
}
module.exports={handler};
