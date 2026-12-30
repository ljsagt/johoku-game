const test=require('node:test');
const assert=require('node:assert/strict');
require('../school.js');
require('../campus.js');
require('../walk.js');
const S=JohokuSchool;

test('a club gives a personal technique, independently of the ally sent to help',()=>{
  const p=S.fresh();
  assert.equal(p.membership,'home');
  assert.equal(S.signClub(p,'kendo'),true);
  const skills=new Set();
  for(const id of ['home','track','basket','soccer','badminton','tennis','hand','rugby','football','judo','kendo','shorinji','archery','chemistry','broadcast','railway']){
    const team=S.clubs[id];
    assert.ok(team.name&&team.skill&&team.desc&&team.line,id);
    skills.add(team.skill);
    assert.equal(S.join(p,id),true);
    const q=S.restore(p);
    assert.equal(q.membership,id);
    assert.equal(q.ally,'剣道部');
    assert.equal(q.club,'kendo');
  }
  assert.equal(skills.size,16);
  assert.equal(S.join(p,'study'),false);
  assert.equal(S.join(p,'constructor'),false);
  assert.equal(S.restore({...p,membership:'<img>'}).membership,'home');
});

test('all six grades need field work and a hands-on task before promotion, with two different stops and a lasting choice',()=>{
  let p=S.fresh();
  for(let year=1;year<=6;year++){
    S.inspect(p);
    const first=S.nextStage(p);
    S.win(p,first.kind);
    assert.equal(p.year,year);
    assert.equal(S.nextStage(p).kind,'rounds');
    const {stops}=S.nextStage(p);
    assert.equal(stops.length,3);
    for(const {id} of stops)assert.ok(JohokuWalk.spots.some(s=>s.id===id),id);
    const [a,b,c]=stops.map(s=>s.id);
    assert.equal(S.visit(p,'nevermind'),false);
    S.win(p,'rounds');
    assert.equal(S.nextStage(p).kind,'rounds','a location-free win cannot skip an investigation');
    assert.equal(S.visit(p,c),true);
    const q=JSON.parse(JSON.stringify(p));
    assert.equal(S.visit(p,c),false);
    assert.deepEqual(p,q,'same stop gives no repeated reward');
    assert.equal(S.nextStage(p).spot,a);
    p=S.restore(q);
    assert.deepEqual(p.entries[year-1],[c]);
    assert.equal(S.visit(p,a),true);
    assert.equal(S.visit(p,b),false);
    assert.equal(S.nextStage(p).kind,'errand');
    const snapshot=S.restore(p);
    S.homeward(snapshot);S.nextYear(snapshot);
    assert.equal(snapshot.year,year,'cannot advance by taking the train early');
    S.win(p,'errand');
    if(year!==1)S.win(p,S.nextStage(p).kind);
    assert.equal(S.nextStage(p),null);
    assert.deepEqual(S.restore(p).entries[year-1],[c,a]);
    if(year===5)assert.equal(p.charred,true);
    if(year<6){S.homeward(p);S.nextYear(p);}
  }
  assert.equal(p.place,'graduation');
  assert.equal(p.entries.flat().length,12);
  assert.equal(p.won,10,'evidence and errands do not count as battles');
  assert.equal(S.stages.flat().filter(i=>i.kind==='festival').length,1);
  assert.equal(S.stages.flat().length,23);
});

test('legacy saves at the end of a term and mid-retry do not repeat events or bring back the old weapon',()=>{
  const old={...S.fresh(),weapons:['sling','chalk'],weapon:2,place:'road',direction:-1};
  delete old.entries;
  delete old.membership;
  delete old.charred;
  for(let year=1;year<=6;year++){
    const p=S.restore({...old,year,stage:year===1?1:2});
    assert.equal(S.nextStage(p),null);
    assert.equal(p.weapon,0);
    assert.deepEqual(p.weapons,['chalk']);
    assert.equal(p.membership,'home');
    assert.equal(p.charred,year>=5);
    assert.deepEqual(S.restore(p),p);
  }
  const q=S.restore({...old,year:2,stage:1,place:'nurse',bag:{kind:'dojo',food:1}});
  assert.equal(S.nextStage(q).kind,'dojo');
  assert.match(S.nextStage(q).name,/ジャミ/,'old saves also introduce the coach by his nickname');
  assert.equal(S.nextStage(S.restore({...old,year:3,stage:1,place:'walk'})).kind,'soccer');
  assert.equal(S.nextStage(S.restore({...old,year:1,stage:0,place:'walk'})).kind,'classroom');
  assert.equal(S.restore({...old,year:4,stage:3}),null);
  assert.equal(S.restore({...S.fresh(),entries:[['<img>','budo','budo',{},11]]}).entries.flat().includes('<img>'),false);
});

test('the same gate tells the story of this save alone',()=>{
  const early=JohokuWalk.create({x:299,y:509}),late=JohokuWalk.create({x:299,y:509},true);
  assert.equal(late.near.name,'黒焦げのパジェロ');
  assert.equal(late.pick(280,510).name,late.near.name);
  assert.equal(late.spots.find(s=>s.id==='car').name,late.near.name);
  assert.equal(early.near.name,'白いパジェロ');
  assert.equal(JohokuWalk.spots.find(s=>s.id==='car').name,early.near.name);
});
