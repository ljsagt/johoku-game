const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { handler } = require('../server/saves.js');
require('../saves.js');
const { fresh } = globalThis.JohokuSchool;

// Reads return independent copies. Only the first writer of the same revision wins.
function testServer(){
  const files=new Map([['index',{value:{},tag:randomUUID()}]]);
  let now=Date.now();
  const store={
    async get(name){return structuredClone(files.get(name));},
    async put(name,value,tag){
      if(files.get(name)?.tag!==tag)return false;
      files.set(name,{value:structuredClone(value),tag:randomUUID()});
      return true;
    }
  };
  const api=handler(store,()=>now);
  async function post(action,fields={},cookie='',headers={},method='POST'){
    const req={body:{action,...fields},method,headers:{
      host:'johoku.test',origin:'https://johoku.test','x-johoku':'1','content-type':'application/json',cookie,...headers
    }};
    const res={headers:{},setHeader(key,v){this.headers[key.toLowerCase()]=v;},end(data){this.data=JSON.parse(data);}};
    await api(req,res);
    assert.match(res.headers['cache-control'],/no-store/);
    return {status:res.statusCode,...res.data,cookie:res.headers['set-cookie']?.split(';')[0],headers:res.headers};
  }
  return {post,files,store,advance:ms=>now+=ms};
}
const alice={username:'帰宅部９９',password:'somethingsafe99'};
const bob={username:'別の部員',password:'justasecret77'};
const pupil=name=>({...fresh(),name});
const write=(who,name='太郎')=>({account:who.user.id,id:randomUUID(),version:0,nonce:randomUUID(),profile:pupil(name)});

test('registration issues an opaque secure cookie, stores no raw password or session and accepts normalized login names',async()=>{
  const {post,files}=testServer();
  const a=await post('register',alice);
  assert.equal(a.status,200);assert.deepEqual(a.slots,[]);
  assert.deepEqual(Object.keys(a.user).sort(),['id','username']);
  assert.equal(a.user.username,'帰宅部99');
  for(const attribute of ['__Host-','HttpOnly','Secure','SameSite=Strict','Path=/'])assert.ok(a.headers['set-cookie'].includes(attribute));
  const stored=JSON.stringify([...files]);
  for(const secret of [alice.password,a.cookie.split('.').pop()])assert.equal(stored.includes(secret),false);
  assert.equal((await post('register',{...alice,username:'帰宅部99'})).status,409);
  const login=await post('login',{...alice,username:' 帰宅部99 '});
  assert.deepEqual(login.user,a.user);assert.notEqual(login.cookie,a.cookie);
  const bad=await post('login',{...alice,password:'wrongpassword'});
  const unknown=await post('login',bob);
  assert.equal(bad.status,401);assert.equal(unknown.error,bad.error);
  assert.equal(bad.cookie,undefined);
});

test('a second browser sees every slot, even with duplicate character names, while another account sees none',async()=>{
  const {post}=testServer();
  const a=await post('register',alice);
  const one=write(a),two=write(a);
  one.profile.money=747;one.profile.bad=85;one.profile.weapons=[];one.profile.unknown='<tag>';
  one.profile.rightAction='ruler';
  Object.assign(two.profile,{face:3,weapon:3,melee:'bag',rightAction:'counter',learned:['guard','counter'],technique:'guard',level:3});
  for(const data of [one,two]){
    const result=await post('write',data,a.cookie);
    assert.equal(result.status,200);assert.equal(result.slot.version,1);
    assert.ok(!('unknown' in result.slot.profile));
  }
  const other=await post('login',alice);
  assert.equal(other.slots.length,2);
  const copy=other.slots.find(s=>s.id===one.id);
  assert.equal(copy.profile.money,747);assert.equal(copy.profile.bad,85);assert.deepEqual(copy.profile.weapons,[]);
  assert.equal(copy.profile.rightAction,'area');
  const peer=other.slots.find(s=>s.id===two.id).profile;
  assert.equal(peer.face,3);
  assert.deepEqual([peer.weapon,peer.melee,peer.rightAction,peer.technique],[3,'bag','counter','guard']);
  const b=await post('register',bob);
  assert.deepEqual(b.slots,[]);
  // A tab still showing Bob's slots must not receive Alice's records on refresh.
  assert.deepEqual((await post('session',{account:b.user.id},a.cookie)).slots,[]);
  assert.equal((await post('session',{account:a.user.id},a.cookie)).slots.length,2);
  assert.equal((await post('write',one,b.cookie)).status,403);
  assert.equal((await post('write',one)).status,401);
  assert.equal((await post('write',{...one,account:b.user.id,version:1},b.cookie)).status,409);
  assert.deepEqual((await post('session',{},b.cookie)).slots,[]);
});

test('a cloud write from the original street converts both distances once, even after another device saves',async()=>{
  const {post}=testServer(),a=await post('register',alice),old=write(a);
  const R=globalThis.JohokuRoute;
  delete old.profile.roadVersion;
  Object.assign(old.profile,{m:549.0406837912769,threat:640,side:-2});
  const created=await post('write',old,a.cookie);
  assert.equal(created.status,200);
  const b=await post('login',alice),p=globalThis.JohokuSchool.restore(b.slots[0].profile);
  assert.ok(p.m===R.shopTurn&&p.m<390);
  assert.ok(p.threat>p.m&&p.threat<R.length);
  assert.deepEqual(p,created.slot.profile);
  const again=await post('write',{...old,profile:p,nonce:randomUUID(),version:1},b.cookie);
  assert.deepEqual(again.slot.profile,p);
  const stale=await post('write',{...old,nonce:randomUUID(),version:2},a.cookie);
  assert.equal(stale.status,409,'once the new client takes over, do not shorten the same walk twice');
  assert.deepEqual(stale.slot,again.slot);
});

test('an older browser cannot turn the new Haruo checkpoint into a completed third year',async()=>{
  const {post}=testServer(),a=await post('register',alice),old=write(a);
  Object.assign(old.profile,{curriculum:2,year:3,stage:3,place:'walk'});
  const inserted=await post('write',old,a.cookie);
  assert.equal(inserted.status,200);
  const p=inserted.slot.profile;
  assert.equal(JohokuSchool.nextStage(p).exam,'math');
  JohokuSchool.win(p,'exam');
  const current=await post('write',{...old,profile:p,version:1,nonce:randomUUID()},a.cookie);
  assert.equal(current.status,200);
  assert.equal(JohokuSchool.nextStage(current.slot.profile).kind,'soccer');
  const stale=await post('write',{...old,profile:{...old.profile,stage:4},version:2,nonce:randomUUID()},a.cookie);
  assert.equal(stale.status,409);
  assert.deepEqual(stale.slot,current.slot);
});

test('an older browser reopening the latest save forks once instead of skipping the high-two sugar event',async()=>{
  const {post}=testServer(),a=await post('register',alice),first=write(a);
  Object.assign(first.profile,{year:5,stage:3,place:'corridor',hall:{label:'高2C組'},face:3,
    m:JohokuRoute.shopTurn,threat:390});
  const original=(await post('write',first,a.cookie)).slot;
  // A client without the Japanese lesson treats the same stage as a finished year.
  const peer=await post('login',alice);
  const book=JohokuSaves.create(null,async(action,body)=>{
    const result=await post(action,body,peer.cookie);
    if(result.error)throw {code:result.error,slot:result.slot};
    return result;
  });
  await book.connect('session');
  const p=book.open(first.id);
  p.curriculum=3;p.stage=5;p.entries=[[],[],[],[],['car','west'],[]];
  p.money--;book.save(p);
  assert.ok(await book.flush());
  assert.ok(book.forked,'the old client must keep its progress in a separate slot');
  const branch=book.active;
  assert.notEqual(branch,first.id);
  p.money--;book.save(p);
  assert.ok(await book.flush());
  assert.equal(book.active,branch,'the next autosave must reuse the fork');
  const {slots}=await post('session',{},a.cookie);
  assert.equal(slots.length,2);
  assert.deepEqual(slots.find(s=>s.id===first.id),original);
  assert.equal(JohokuSchool.nextStage(original.profile).kind,'sugar');
  const other=slots.find(s=>s.id===branch);
  assert.equal(other.profile.money,p.money);
  assert.equal(other.version,2);
  assert.deepEqual(Object.keys(other).sort(),['id','profile','updated','version']);
});

test('pre-migration cloud slots allow legacy checkpoints and retries until a new client saves',async()=>{
  const {post,files}=testServer(),a=await post('register',alice),b=await post('register',bob);
  const old=write(a);
  delete old.profile.curriculum;
  // Existing stored revisions predate the server's writer marker.
  files.get('players/'+a.user.id).value.slots.push({id:old.id,version:1,profile:old.profile,updated:1});
  const update={...old,profile:{...old.profile,money:461},version:1};
  const accepted=await post('write',update,a.cookie);
  assert.equal(accepted.status,200);
  assert.deepEqual((await post('write',update,a.cookie)).slot,accepted.slot);
  assert.equal((await post('write',update,b.cookie)).status,403);
  const current={...update,profile:accepted.slot.profile,version:2,nonce:randomUUID()};
  const latest=await post('write',current,a.cookie);
  assert.equal(latest.status,200);
  const conflict=await post('write',{...old,version:3,nonce:randomUUID()},a.cookie);
  assert.equal(conflict.status,409,'missing curriculum alone must protect the new slot');
  assert.deepEqual(conflict.slot,latest.slot);
});

test('different devices cannot roll back a newer save and a lost response can be retried once safely',async()=>{
  const {post}=testServer();
  const a=await post('register',alice),b=await post('login',alice);
  const first=write(a);
  const created=await post('write',first,a.cookie);
  const retry=await post('write',first,a.cookie);
  assert.deepEqual(retry.slot,created.slot);
  const branches=[a,b].map((u,i)=>post('write',{...first,version:1,nonce:randomUUID(),profile:pupil(i?'甲':'乙')},u.cookie));
  const both=await Promise.all(branches);
  assert.deepEqual(both.map(r=>r.status).sort(),[200,409]);
  const latest=both.find(r=>r.status===200).slot;
  assert.equal(latest.version,2);
  assert.deepEqual(both.find(r=>r.status===409).slot,latest);
  assert.equal((await post('write',first,a.cookie)).status,409);
  assert.deepEqual((await post('session',{},a.cookie)).slots,[latest]);
});

test('logout revokes just this device and an old tab cannot sign out another player',async()=>{
  const {post,advance}=testServer();
  const a=await post('register',alice),b=await post('login',alice);
  assert.equal((await post('logout',{account:randomUUID()},a.cookie)).status,403);
  const result=await post('logout',{account:a.user.id},a.cookie);
  assert.match(result.headers['set-cookie'],/Max-Age=0/);
  assert.equal((await post('session',{},a.cookie)).user,null);
  assert.equal((await post('write',write(a),a.cookie)).status,401);
  assert.deepEqual((await post('session',{},b.cookie)).user,a.user);
  advance(31*86400000);
  assert.equal((await post('session',{},b.cookie)).user,null);
});

test('malformed saves, markup and cross-origin requests fail without modifying any account',async()=>{
  const {post,files}=testServer();
  assert.equal((await post('register',alice,'',{},'GET')).status,405);
  for(const headers of [{origin:'https://evil.test'},{'x-johoku':''},{'sec-fetch-site':'cross-site'},{origin:'null'}])
    assert.equal((await post('register',alice,'',headers)).status,403);
  assert.equal((await post('register',alice,'',{'content-type':'text/plain'})).status,415);
  assert.equal((await post('register',{...alice,password:'tiny'})).status,400);
  assert.equal((await post('register',{...alice,username:'<b>hel</b>'})).status,400);
  const a=await post('register',alice),slot=write(a);
  const initial=JSON.stringify([...files]);
  for(const bad of [{id:'../../../etc'}, {nonce:1},{profile:null},{version:-1},{profile:pupil('<script>')},{profile:{name:'猫'}}])
    assert.equal((await post('write',{...slot,...bad},a.cookie)).status,400);
  assert.equal((await post('write',{...slot,padding:'x'.repeat(24000)},a.cookie)).status,413);
  assert.equal(JSON.stringify([...files]),initial);
});

test('conflicting registrations cannot replace the existing credentials',async()=>{
  const {post}=testServer();
  const names=[alice,{...alice,password:'anotherpassword'}];
  const results=await Promise.all(names.map(account=>post('register',account)));
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  const winner=results.findIndex(r=>r.status===200);
  assert.deepEqual((await post('login',names[winner])).user,results[winner].user);
  assert.equal((await post('login',names[1-winner])).status,401);
});

test('disconnected private storage never looks like a successful cloud save',async()=>{
  const {post,store}=testServer();
  const a=await post('register',alice);
  store.put=async()=>{throw Error('do not expose storage credentials');};
  const result=await post('write',write(a),a.cookie);
  assert.equal(result.status,503);assert.ok(!JSON.stringify(result).includes('credentials'));
});
