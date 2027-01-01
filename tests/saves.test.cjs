const test = require('node:test');
const assert = require('node:assert/strict');
require('../school.js');
require('../saves.js');
const S=globalThis.JohokuSchool;
const {create,key}=globalThis.JohokuSaves;
const pupil=name=>({...S.fresh(),name});
function device(){
  const items=new Map();
  return {get length(){return items.size;},getItem:id=>items.get(id)??null,key:i=>[...items.keys()][i],
    setItem:(id,text)=>items.set(id,text),removeItem:id=>items.delete(id)};
}
const noNetwork=()=>{throw Error('unexpected network call');};
function fakeServer(){
  const accounts=new Map();
  let current=null;
  const api=async(action,data)=>{
    if(action==='login'){
      current=data.username;
      if(!accounts.has(current))accounts.set(current,new Map());
    }else if(action==='logout')current=null;
    if(!current)return {user:null,slots:[]};
    const slots=accounts.get(current);
    if(action==='write'){
      if(data.account!==current)throw {code:'account'};
      const old=slots.get(data.id);
      if(old&&old.nonce===data.nonce)return {slot:structuredClone(old)};
      if(data.version!==(old?.version||0))throw {code:'conflict',slot:structuredClone(old)};
      const slot={id:data.id,updated:Date.now(),nonce:data.nonce,version:data.version+1,profile:structuredClone(data.profile)};
      slots.set(data.id,slot);
      return {slot};
    }
    return {user:{id:current,username:current},slots:structuredClone([...slots.values()])};
  };
  return {api,accounts};
}
const login=(book,username='A')=>book.connect('login',{username});

test('the first local slot keeps the original key, new games never overwrite it and each slot can resume',()=>{
  const storage=device(),book=create(storage,noNetwork);
  assert.deepEqual(book.slots(),[]);
  book.start();book.save(pupil('太郎'));
  const original=storage.getItem(key);
  assert.equal(JSON.parse(original).name,'太郎');
  const first=book.slots()[0].id;
  book.start();book.save(pupil('次郎'));
  assert.equal(storage.getItem(key),original);assert.equal(book.slots().length,2);
  const reopened=create(storage,noNetwork);
  assert.equal(reopened.open().name,'次郎');
  const p=reopened.open(first);
  p.money=290;reopened.save(p);
  assert.equal(create(storage,noNetwork).open().money,290);
  assert.equal(reopened.slots().find(slot=>slot.id!==first).profile.name,'次郎');
});
test('unreadable legacy data stays intact and stale tabs cannot roll back the same slot',()=>{
  const storage=device();storage.setItem(key,'broken');
  const a=create(storage,noNetwork);
  assert.equal(a.open(),null);assert.equal(a.issue,'corrupt');
  a.start();a.save(pupil('A'));
  assert.equal(storage.getItem(key),'broken');
  const b=create(storage,noNetwork);const old=b.open();
  const p=a.open();p.day++;a.save(p);
  old.money++;b.save(old);
  assert.equal(b.issue,'stale');
  assert.equal(create(storage,noNetwork).open().day,p.day);
});
test('only an explicit import copies a guest game to a new cloud slot and logout leaves local saves alone',async()=>{
  const storage=device(),{api,accounts}=fakeServer(),book=create(storage,api);
  book.start();book.save(pupil('旧名'));
  const original=storage.getItem(key);
  await login(book);assert.deepEqual(book.slots(),[]);
  const first=book.locals()[0];
  book.start();book.save(first.profile);
  assert.ok(await book.flush());
  assert.equal(accounts.get('A').size,1);
  await book.connect('logout');
  assert.equal(book.user,null);assert.equal(book.open().name,'旧名');
  assert.equal(storage.getItem(key),original);
});
test('a dropped connection recovers only for the right user, including after tab closure',async()=>{
  const storage=device(),{api,accounts}=fakeServer();
  const offline=async(action,data)=>{if(action==='write')throw {code:'network'};return api(action,data);};
  const book=create(storage,offline);
  await login(book);
  book.start();book.save(pupil('保留'));
  assert.equal(await book.flush(),false);
  assert.equal(book.pending,1);
  assert.equal(create(storage,noNetwork).open(),null);
  const other=create(storage,api);await login(other,'B');
  assert.equal(other.pending,0);assert.deepEqual(other.slots(),[]);
  const restored=create(storage,api);await login(restored);
  assert.equal(restored.open().name,'保留');
  assert.ok(await restored.flush());
  assert.equal(accounts.get('A').size,1);assert.equal(accounts.get('B').size,0);
  assert.equal(storage.length,0);
});
test('an expired session or account change retains the draft instead of attaching it to the wrong player',async()=>{
  const storage=device(),{api,accounts}=fakeServer();
  const first=create(storage,api);await login(first);
  first.start();first.save(pupil('太郎'));
  await login(create(storage,api),'B');
  assert.equal(await first.flush(),false);assert.equal(first.issue,'account');
  assert.equal(first.pending,1);assert.equal(accounts.get('B').size,0);
  const renewed=create(storage,api);await login(renewed);
  assert.ok(await renewed.flush());assert.equal(accounts.get('A').size,1);
});
test('updating a list opened by another player never silently switches an old tab to the new account',async()=>{
  const {api}=fakeServer(),a=create(device(),api),b=create(device(),api);
  await login(a);a.start();a.save(pupil('先の人'));await a.flush();
  await login(b,'B');b.start();b.save(pupil('後の人'));await b.flush();
  await assert.rejects(a.connect('session'),{code:'changed'});
  assert.equal(a.user,null);assert.deepEqual(a.slots(),[]);
  await login(a);assert.equal(a.open().name,'先の人');
  await a.connect('session');assert.equal(a.open().name,'先の人');
  await b.connect('logout');
  await assert.rejects(a.connect('session'),{code:'changed'});
  assert.equal(a.user,null);assert.deepEqual(a.slots(),[]);
});
test('a full device keeps warning about the unsaved game after a different slot saves successfully',()=>{
  const storage=device(),book=create(storage,noNetwork),set=storage.setItem;
  const first=book.start(),a=pupil('残したい記録');
  storage.setItem=()=>{throw Error('quota');};
  book.save(a);assert.equal(book.localOK,false);
  storage.setItem=set;
  book.start();book.save(pupil('二人目'));assert.equal(book.localOK,false);
  book.save(book.open(first));assert.equal(book.localOK,true);
  assert.equal(create(storage,noNetwork).open(first).name,a.name);
});
test('a browser without randomUUID can still create separate slots with valid IDs',()=>{
  const ctx={JohokuSchool:S,crypto:{getRandomValues:bytes=>crypto.getRandomValues(bytes)}};
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../saves.js'),'utf8'),ctx);
  const book=ctx.JohokuSaves.create(device(),noNetwork);
  for(const name of ['一人目','二人目','三人目']){book.start();book.save(pupil(name));}
  assert.equal(book.slots().length,3);
  for(const slot of book.slots().filter(s=>s.id!=='first'))
    assert.match(slot.id,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
});
test('if a device advances a stale version, both branches are kept and further saves follow the new branch',async()=>{
  const {api,accounts}=fakeServer();
  const a=create(device(),api),b=create(device(),api);
  await login(a);a.start();a.save(pupil('同名'));await a.flush();await login(b);
  const left=a.open(),right=b.open();
  left.money=100;right.money=200;
  a.save(left);await a.flush();
  b.save(right);await b.flush();
  assert.equal(b.forked,true);assert.equal(b.slots().length,2);
  right.money=300;b.save(right);await b.flush();
  assert.deepEqual([...accounts.get('A').values()].map(s=>s.profile.money),[100,300]);
});
test('a checkpoint made while uploading is sent with the acknowledged version, once',async()=>{
  const {api,accounts}=fakeServer();
  let release,block=true;
  const slow=async(action,data)=>{
    if(action==='write'&&block){block=false;await new Promise(resolve=>release=resolve);}
    return api(action,data);
  };
  const book=create(device(),slow);await login(book);
  const p=pupil('太郎');book.start();book.save(p);
  const save=book.flush();
  await Promise.resolve();
  p.money=110;book.save(p);p.money=120;book.save(p);
  release();
  assert.ok(await save);
  const entries=[...accounts.get('A').values()];
  assert.equal(entries.length,1);assert.equal(entries[0].version,2);
  assert.equal(entries[0].profile.money,120);assert.equal(book.pending,0);
});
test('repeating a successful upload after losing the response does not create a second slot',async()=>{
  const storage=device(),{api,accounts}=fakeServer();
  const first=create(storage,async(action,data)=>{
    const result=await api(action,data);
    if(action==='write')throw {code:'network'};
    return result;
  });
  await login(first);first.start();first.save(pupil('太郎'));
  assert.equal(await first.flush(),false);
  const again=create(storage,api);await login(again);await again.flush();
  assert.equal(accounts.get('A').size,1);assert.equal(again.forked,false);
  assert.equal(storage.length,0);
});

test('a player can sign back in on the same page when a cookie expired, without revealing another player’s draft',async()=>{
  const storage=device(),{api,accounts}=fakeServer();
  const book=create(storage,api);
  await login(book);book.start();book.save(pupil('一人目'));
  await login(create(storage,api),'B');
  assert.equal(await book.flush(),false);
  await login(book,'B');
  assert.equal(book.pending,0);assert.deepEqual(book.slots(),[]);
  await login(book,'A');
  assert.ok(await book.flush());assert.equal(accounts.get('A').size,1);
  assert.equal(accounts.get('B').size,0);
});
test('being out of local space never turns off stale-tab protection during recovery',()=>{
  const storage=device(),first=create(storage,noNetwork);
  const p=pupil('元の記録');first.start();first.save(p);
  const second=create(storage,noNetwork),q=second.open();
  const set=storage.setItem;
  storage.setItem=()=>{throw Error('quota');};
  p.money=100;first.save(p);assert.equal(first.localOK,false);
  storage.setItem=set;q.money=145;second.save(q);
  p.money=110;first.save(p);
  assert.equal(first.issue,'stale');assert.equal(create(storage,noNetwork).open().money,145);
});
test('a lost response followed by more play on the same device stays in one slot after a reload',async()=>{
  const storage=device(),{api,accounts}=fakeServer();
  const flaky=async(action,data)=>{
    const reply=await api(action,data);
    if(action==='write')throw {code:'network'};
    return reply;
  };
  const first=create(storage,flaky);await login(first);
  const p=pupil('再開');first.start();first.save(p);await first.flush();
  p.money=220;first.save(p);
  const next=create(storage,api);await login(next);
  assert.equal(next.open().money,220);
  assert.ok(await next.flush());
  assert.equal(accounts.get('A').size,1);
  assert.equal([...accounts.get('A').values()][0].profile.money,220);
});
test('a malformed draft remains recoverable outside the queue and never blocks good slots',async()=>{
  const storage=device(),{api,accounts}=fakeServer();
  const bad=key+'.pending.A.incomplete';
  storage.setItem(bad,JSON.stringify({id:'bad',nonce:'incomplete',profile:pupil('破損'),account:'A'}));
  const book=create(storage,api);await login(book);
  assert.equal(book.pending,0);
  book.start();book.save(pupil('正常'));await book.flush();
  assert.equal(accounts.get('A').size,1);assert.ok(storage.getItem(bad));
});
test('if a recovered branch also changed elsewhere, choose a fresh id and stop retrying the old branch',async()=>{
  const {api}=fakeServer();
  const ids=[];
  const stale=async(action,data)=>{
    if(action==='write'&&ids.length<3){
      ids.push(data.id);
      if(ids.length<3)throw {code:'conflict',slot:{id:data.id,profile:pupil('別の自分'),version:8}};
    }
    return api(action,data);
  };
  const book=create(device(),stale);await login(book);
  book.start();book.save(pupil('再開'));await book.flush();
  assert.equal(new Set(ids).size,3);
});

function timedBook(){
  const delays=[];
  const ctx={JohokuSchool:S,crypto,clearTimeout(){},setTimeout(fn,ms){return delays.push(ms);}};
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../saves.js'),'utf8'),ctx);
  const {api}=fakeServer();
  return {api,delays,book:ctx.JohokuSaves.create(device(),api)};
}

test('changing either attack, the melee choice or the pupil face immediately schedules cross-device sync',async()=>{
  const {api,book,delays}=timedBook(),p=pupil('太郎');
  await login(book);book.start();book.save(p);await book.flush();
  for(const [field,value] of [['weapon',3],['melee','ruler'],['rightAction','bag'],['face',4]]){
    p.money++;book.save(p);
    assert.equal(delays.at(-1),15000);
    p[field]=value;book.save(p);
    assert.equal(delays.at(-1),0,field);
    await book.flush();
  }
  const other=create(device(),api);await login(other);
  const q=other.open();
  assert.deepEqual([q.weapon,q.melee,q.rightAction,q.face],[3,'ruler','bag',4]);
});

test('admissions and the diploma sync between devices even when the last battle number never changes',async()=>{
  const {api,book,delays}=timedBook();
  const p={...pupil('卒業生'),year:6,stage:S.stages[5].length,place:'graduation',application:'choose'};
  await login(book);book.start();book.save(p);await book.flush();
  for(const step of ['rewrite','result','ceremony','diploma']){
    if(step==='diploma')p.place='ending';
    else if(step==='ceremony')delete p.application;
    else p.application=step;
    delays.length=0;
    book.save(p);
    assert.equal(delays.at(-1),0,step);
    await book.flush();
    const other=create(device(),api);await login(other);
    const restored=other.open();
    assert.equal(restored.application,p.application);
    assert.equal(restored.place,p.place);
  }
});

test('slot numbers still identify same-name pupils when the last played order changes',async()=>{
  for(const online of [false,true]){
    const storage=device(),{api}=fakeServer();
    const book=create(storage,api);
    if(online)await login(book);
    const first=book.start();book.save(pupil('同じ名前'));await book.flush();
    const second=book.start();book.save(pupil('同じ名前'));await book.flush();
    const p=book.open(first);p.day++;p.rightAction='broom';book.save(p);await book.flush();
    const again=create(storage,api);if(online)await login(again);
    assert.equal(again.slots().find(s=>s.id===first).number,1);
    assert.equal(again.slots().find(s=>s.id===second).number,2);
    assert.equal(again.open(first).rightAction,'broom');
    assert.equal(again.open(second).rightAction,'chalk');
  }
});
