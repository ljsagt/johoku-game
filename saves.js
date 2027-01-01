// The standalone game has independent local records. A signed-in game keeps
// only its not-yet-acknowledged checkpoints on the device, scoped to that account.
(() => {
  'use strict';
  const key='johoku.rokunen.v1',prefix=key+'.slot.';
  function id(){
    if(crypto.randomUUID)return crypto.randomUUID();
    // Older browsers can still provide random bytes for a version 4 UUID.
    const bytes=crypto.getRandomValues(new Uint8Array(16));
    bytes[6]=(bytes[6]&15)|64;
    bytes[8]=(bytes[8]&63)|128;
    const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
  }
  const newest=(a,b)=>b.updated-a.updated;
  const localKey=slot=>slot==='first'?key:prefix+slot;
  const queueKey=job=>key+'.pending.'+job.account+'.'+job.nonce;
  const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

  async function request(action,data){
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),22000);
    try{
      const response=await fetch('/api/saves',{
        method:'POST',credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',
        headers:{'Content-Type':'application/json','X-Johoku':'1'},signal:controller.signal,
        keepalive:action==='write',body:JSON.stringify({...data,action})
      });
      const result=await response.json();
      if(!response.ok)throw {code:result.error||'network',slot:result.slot};
      if(!result||!(action==='write'?result.slot:Array.isArray(result.slots)))throw {code:'network'};
      return result;
    }catch(e){throw e?.code&&typeof e.code==='string'?e:{code:'network'};}
    finally{clearTimeout(timeout);}
  }

  function create(storage,api=request,changed=()=>{}){
    const {restore}=globalThis.JohokuSchool;
    const cloud=new Map(),pending=new Map(),temporary=new Map();
    let user=null,active=null,last=null,issue='',forked=false,flight=null,timer=null;
    let localOK=!!storage;
    function keys(start){
      if(!storage)return [];
      const list=[];
      try{
        for(let i=0;i<storage.length;i++){
          const name=storage.key(i);
          if(name?.startsWith(start))list.push(name);
        }
      }catch{localOK=false;}
      return list;
    }
    function read(name){
      try{return storage?.getItem(name)??null;}
      catch{localOK=false;return null;}
    }
    function parse(raw){
      try{return JSON.parse(raw);}
      catch{return null;}
    }
    function locals(){
      const list=new Map();
      for(const slot of ['first',...keys(prefix).map(k=>k.slice(prefix.length))]){
        const name=localKey(slot),raw=read(name);
        if(raw===null)continue;
        const profile=restore(parse(raw));
        const number=slot==='first'?1:Number(read(key+'.number.'+slot))||list.size+1;
        if(profile)list.set(slot,{id:slot,number,profile,updated:Number(read(key+'.time.'+slot))||0,raw});
        else if(!user&&!issue)issue='corrupt';
      }
      for(const [slot,entry] of temporary)list.set(slot,entry);
      return [...list.values()].sort(newest);
    }
    // Number by creation order, then put the last checkpoint at the top.
    function slots(){
      return user?Array.from(cloud.values(),(slot,i)=>({...slot,number:i+1})).sort(newest):locals();
    }
    function open(slot){
      const list=slots();
      const entry=slot?list.find(s=>s.id===slot):list[0];
      active=entry?.id||null;
      last=user?JSON.stringify(entry?.profile):entry?.raw??null;
      if(issue==='stale')issue='';
      return entry?restore(entry.profile):null;
    }
    function start(){
      active=!user&&read(key)===null&&!temporary.has('first')?'first':id();
      last=null;
      if(issue==='stale'||issue==='corrupt')issue='';
      return active;
    }
    function schedule(delay){
      if(timer!==null&&delay>0)return;
      clearTimeout(timer);
      timer=setTimeout(flush,delay);
      timer.unref?.();
    }
    function queue(job,previous){
      pending.set(job.id,job);
      cloud.set(job.id,job);
      try{
        storage?.setItem(queueKey(job),JSON.stringify(job));
        if(previous&&job.nonce!==previous.nonce)storage?.removeItem(queueKey(previous));
      }catch{localOK=false;}
    }
    function drop(job){
      pending.delete(job.id);
      try{storage?.removeItem(queueKey(job));}catch{localOK=false;}
    }
    function save(profile){
      if(!active||issue==='stale')return;
      const raw=JSON.stringify(profile);
      if(raw===last&&(user||!temporary.has(active)))return;
      if(!user){
        const name=localKey(active);
        let persisted=temporary.has(active)?temporary.get(active).persisted:last;
        if(read(name)!==persisted){issue='stale';changed();return;}
        const updated=Math.max(Date.now(),(Number(read(key+'.latest'))||0)+1);
        const number=active==='first'?1:Number(read(key+'.number.'+active))||
          locals().reduce((next,s)=>Math.max(next,s.number+1),2);
        try{
          if(persisted===null&&active!=='first')storage.setItem(key+'.number.'+active,String(number));
          storage.setItem(name,raw);
          persisted=raw;
          storage.setItem(key+'.time.'+active,String(updated));
          storage.setItem(key+'.latest',String(updated));
          temporary.delete(active);localOK=!temporary.size;
        }catch{
          localOK=false;
          temporary.set(active,{id:active,number,profile:parse(raw),raw,updated,persisted});
          changed();
        }
        last=raw;
        return;
      }
      const previous=cloud.get(active);
      const job={account:user.id,id:active,nonce:id(),version:previous?.version||0,
        updated:Date.now(),profile:parse(raw)};
      // If a reply goes missing we must first retry the exact write, with the
      // same nonce. Otherwise our next checkpoint looks like another device.
      const prior=pending.get(active);
      if(prior?.previous||prior?.sent)job.previous=prior.previous||prior;
      queue(job,prior);
      last=raw;
      // Admissions, the ceremony and the diploma all share the final stage number.
      const milestone=!previous||previous.profile.outside?.disengaged!==profile.outside?.disengaged||
        (profile.place==='ending'&&previous.profile.place!==profile.place)||
        ['year','stage','application','bad','suspensions','motherDue','name','face','won','weapons','weapon','melee','rightAction','membership','entries','learned','technique','memories'].some(k=>
          JSON.stringify(previous.profile[k])!==JSON.stringify(profile[k]));
      if(!['account','session'].includes(issue))schedule(milestone?0:15000);
      changed();
    }
    // New checkpoints can arrive while the previous request is in flight.
    // Carry the returned version forward without dropping the newer snapshot.
    async function drain(){
      while(pending.size){
        const next=pending.values().next().value;
        const job=next.previous||next;
        if(!job.sent){job.sent=true;queue(next);}
        let slot;
        try{
          ({slot}=await api('write',job));
        }catch(error){
          if(error.code!=='conflict'){
            issue=error.code||'network';return false;
          }
          const current=pending.get(job.id);
          if(error.slot)cloud.set(job.id,error.slot);
          else cloud.delete(job.id);
          if(error.slot&&JSON.stringify(error.slot.profile)===JSON.stringify(current.profile)){
            drop(current);continue;
          }
          // Preserve both games. Reusing the draft nonce as the new slot ID
          // makes recovery of that same draft on reload deterministic.
          const branch={account:user.id,id:current.nonce,nonce:id(),version:0,updated:Date.now(),profile:current.profile};
          pending.delete(job.id);
          queue(branch,current);
          if(active===job.id)active=branch.id;
          forked=true;
          continue;
        }
        const current=pending.get(job.id);
        if(current===job){
          drop(job);cloud.set(slot.id,slot);
        }else{
          delete current.previous;
          current.version=slot.version;
          queue(current);
        }
      }
      issue='';
      return true;
    }
    function flush(){
      clearTimeout(timer);timer=null;
      if(flight)return flight;
      if(!user||!pending.size)return Promise.resolve(true);
      flight=drain().finally(()=>{
        flight=null;
        if(pending.size&&!['account','session','profile','slot'].includes(issue))schedule(30000);
        changed();
      });
      changed();
      return flight;
    }
    function draft(data){
      if(data?.account!==user.id||typeof data.id!=='string'||typeof data.nonce!=='string'||
        !uuid.test(data.id)||!uuid.test(data.nonce)||!Number.isSafeInteger(data.version)||data.version<0)return null;
      const profile=restore(data.profile);
      if(!profile?.name)return null;
      return {account:user.id,id:data.id,nonce:data.nonce,version:data.version,updated:Number(data.updated)||0,
        profile,sent:data.sent===true};
    }
    async function connect(action,data={}){
      if(user&&pending.size&&!await flush()){
        if(action!=='login'||!['account','session'].includes(issue))throw {code:issue};
        if(!localOK&&user.username.toLowerCase()!==data.username.normalize('NFKC').trim().toLowerCase())throw {code:'account'};
      }
      const refresh=action==='session'&&!!user;
      const result=await api(action,refresh||action==='logout'?{account:user.id}:data);
      // Another tab may have changed the shared login while this list was open.
      const switched=refresh&&user.id!==result.user?.id;
      clearTimeout(timer);timer=null;
      const unsynced=user&&user.id===result.user?.id?[...pending.values()]:[];
      pending.clear();
      user=switched?null:result.user;issue='';forked=false;active=null;last=null;cloud.clear();
      if(user){
        for(const slot of result.slots){
          const profile=restore(slot.profile);
          if(profile?.name)cloud.set(slot.id,{...slot,profile});
          else issue='corrupt';
        }
        const draftPrefix=key+'.pending.'+user.id+'.';
        for(const job of unsynced)queue(job);
        for(const name of keys(draftPrefix)){
          const data=parse(read(name));
          const job=draft(data);
          if(!job||queueKey(job)!==name){issue='corrupt';continue;}
          if(pending.get(job.id)?.nonce===job.nonce)continue;
          const previous=draft(data.previous);
          if(previous&&previous.id===job.id&&previous.version===job.version)job.previous=previous;
          if(pending.has(job.id)){
            const branch={account:user.id,id:job.nonce,nonce:id(),version:0,profile:job.profile,updated:job.updated};
            queue(branch,job);forked=true;continue;
          }
          queue(job);
        }
        if(pending.size)schedule(0);
      }
      changed();
      if(switched)throw {code:'changed'};
    }
    return {start,open,save,connect,flush,locals,slots,
      get user(){return user;},get pending(){return pending.size;},get issue(){return issue;},
      get active(){return active;},get syncing(){return !!flight;},get localOK(){return localOK;},
      get forked(){return forked;}};
  }
  globalThis.JohokuSaves={create,key};
})();
