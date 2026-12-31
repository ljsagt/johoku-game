const test = require('node:test');
const assert = require('node:assert/strict');
require('../school.js');
require('../combat.js');

function duel(membership, kind='relay', options={}) {
  const profile={...JohokuSchool.fresh(), level:4, hp:350, maxHp:350, membership,
    weapons:[], weapon:0, chalk:0, ...options};
  const notices=[];
  const fight=JohokuCombat.create({profile,kind,year:4,label:'部活動',onToast:line=>notices.push(line)});
  const actors=[],labels=[];
  globalThis.JohokuRooms={draw(){}};
  globalThis.JohokuPeople={draw(g,x,y,options){actors.push({x,y,...options});}};
  const canvas=new Proxy({
    measureText(str){return {width:str.length*16};},
    fillText(str){labels.push(str);},
    createLinearGradient(){return {addColorStop(){}};}
  },{get:(target,key)=>target[key]??(()=>{})});
  function view() {
    labels.length=actors.length=0;
    fight.draw(canvas);
    return {actors, labels, hits:labels.filter(l=>/^−\d+$/.test(l)).map(l=>Number(l.slice(1)))};
  }
  function stand(x,y){Object.assign(fight.player,{x,y});}
  return {fight,profile,view,stand,notices};
}

test('all club choices provide an active move independent of the ally and confiscated weapons',()=>{
  assert.equal(Object.keys(JohokuSchool.clubs).length,16);
  for(const id of Object.keys(JohokuSchool.clubs)) {
    const {fight,stand,profile,view}=duel(id,'judoMatch',{club:'track'});
    stand(480,304);
    assert.equal(fight.specialWait,0,id);
    assert.equal(fight.act('special'),true,id);
    assert.equal(fight.specialWait,8,id);
    assert.equal(fight.act('special'),false,id);
    assert.equal(fight.areaWait,0,id);
    assert.ok(view().labels.includes(JohokuSchool.clubs[id].skill),id+' is named on screen');
    fight.step(1);
    assert.ok(fight.specialWait>6.99&&fight.specialWait<7.01,id);
    assert.equal(profile.chalk,0);
    assert.deepEqual(profile.weapons,[]);
    assert.equal(profile.club,'track');
  }
});

test('the common sweep hits surrounding students once, including those behind, and preserves its charge out of range',()=>{
  const {fight,stand,view}=duel('home');
  assert.equal(fight.act('area'),false);
  assert.equal(fight.areaWait,0);
  stand(188,337);
  assert.equal(fight.act('area'),true);
  assert.equal(fight.areaWait,5);
  assert.equal(fight.act('area'),false);
  assert.equal(view().hits.length,2);
  assert.equal(view().labels.filter(l=>l==='沈黙').length,2);
  assert.equal(fight.act('special'),true,'the two moves do not lock each other out');
  fight.step(.2);
  assert.equal(view().hits.length,2);
  fight.step(4.8);
  assert.equal(fight.areaWait,0);
  assert.ok(fight.specialWait>2.99);
});

test('pool combat allows both skills, but a resolved fight cannot spend a charge',()=>{
  const pool=duel('broadcast','pool');
  const chief=pool.fight.frame.people.find(a=>a.chief).actor;
  pool.stand(chief.x+60,chief.y);
  assert.equal(pool.fight.act('area'),true);
  assert.equal(pool.fight.act('special'),true);
  const {fight}=duel('home','relay',{hp:1});
  fight.step(8);
  assert.equal(fight.status,'lost');
  assert.equal(fight.act('area'),false);
  assert.equal(fight.act('special'),false);
  assert.equal(fight.areaWait,0);
  assert.equal(fight.specialWait,0);
});

test('home provides a short dodge while the track sprint increases speed only during its four seconds',()=>{
  const runner=duel('track'), normal=duel('home');
  runner.fight.act('special');
  for(const d of [runner,normal])d.fight.step(.5,{x:1});
  assert.ok(Math.abs(runner.fight.player.x-480-1.7*(normal.fight.player.x-480))<.01);
  for(const d of [runner,normal]){
    d.fight.step(4);
    d.stand(480,400);
    d.fight.step(.5,{x:1});
  }
  assert.equal(runner.fight.player.x,normal.fight.player.x);
  normal.fight.act('special');
  const hp=normal.profile.hp;
  normal.fight.step(1.79);
  assert.equal(normal.profile.hp,hp);
  normal.fight.step(5);
  assert.ok(normal.profile.hp<hp);
});

test('different court sports cover a lane, a four-way volley or a delayed landing zone',()=>{
  const soccer=duel('soccer'),shuttles=duel('badminton'),basket=duel('basket');
  soccer.stand(65,492); // The two students ahead lie on the same diagonal.
  assert.ok(soccer.fight.act('special'));
  assert.equal(soccer.view().hits.length,2);
  assert.ok(shuttles.fight.act('special'));
  assert.equal(shuttles.view().hits.length,4);
  assert.ok(basket.fight.act('special'));
  assert.equal(basket.view().hits.length,0);
  basket.fight.step(.5);
  assert.ok(basket.view().hits.length);
});

test('the archery shot gains power with distance, and a train can hit the same pupil just once on each leg',()=>{
  const arrow=x=>{
    const d=duel('archery','judoMatch');
    d.stand(x,212);
    assert.ok(d.fight.act('special'));
    const hits=d.view().hits;
    assert.equal(hits.length,1);
    return hits[0];
  };
  assert.ok(arrow(66)>arrow(365));
  for(const fps of [20,60,144]) {
    const d=duel('railway','judoMatch');
    d.stand(315,212);
    assert.ok(d.fight.act('special'));
    let count=0, previous=0;
    for(let i=0;i<fps*2;i++) {
      d.fight.step(1/fps);
      const hits=d.view().hits.filter(n=>n>25).length;
      count+=Math.max(0,hits-previous);
      previous=hits;
    }
    assert.equal(count,2,fps+' fps');
  }
});

test('handball targets the captain at distance and rugby only hits opponents in front',()=>{
  const hand=duel('hand','dojo');
  hand.fight.step(6.1);
  assert.ok(hand.fight.act('special'));
  const handFrame=hand.view();
  assert.equal(handFrame.hits.filter(n=>n>50).length,1);
  assert.ok(handFrame.labels.some(l=>/^威勢/.test(l)&&!l.includes('990 / 990')),'the leader took the hit');
  const rugby=duel('rugby');
  rugby.stand(188,337);
  assert.ok(rugby.fight.act('special'));
  assert.equal(rugby.view().hits.length,1,'the second pupil is behind the scrum');
  assert.equal(rugby.view().labels.filter(l=>l==='沈黙').length,1);
});

test('tennis returns incoming sheets and American football blocks one strike before normal damage resumes',()=>{
  const tennis=duel('tennis'),block=duel('football'),normal=duel('home');
  for(const d of [tennis,block,normal])d.fight.step(1.95);
  assert.ok(tennis.fight.act('special'));
  assert.ok(block.fight.act('special'));
  for(const d of [tennis,block,normal])d.fight.step(1.2);
  assert.ok(normal.profile.hp<350);
  assert.equal(tennis.profile.hp,350);
  assert.ok(tennis.view().hits.some(n=>n>30),'at least one incoming sheet was returned');
  assert.ok(block.profile.hp>normal.profile.hp,'the first hit was covered');
  block.fight.step(4);
  assert.ok(block.profile.hp<350,'one block is not a permanent shield');
});

test('judo needs contact, kendo interrupts a telegraph, and shorinji strikes three times rather than once per frame',()=>{
  const judo=duel('judo','judoMatch');
  assert.equal(judo.fight.act('special'),false);
  assert.equal(judo.fight.specialWait,0);
  judo.stand(480,304);
  assert.ok(judo.fight.act('special'));
  assert.equal(judo.view().hits.length,1);
  assert.ok(judo.view().hits[0]>95);
  const kendo=duel('kendo','kendoMatch');
  kendo.fight.step(.86);
  assert.ok(kendo.view().labels.includes('踏み込み面'));
  assert.ok(kendo.fight.act('special'));
  assert.ok(kendo.view().labels.includes('沈黙'));
  kendo.fight.step(.85);
  assert.equal(kendo.profile.hp,350);
  for(const fps of [20,60,144]) {
    const d=duel('shorinji','judoMatch');
    d.stand(480,304);
    assert.ok(d.fight.act('special'));
    assert.equal(d.view().hits.length,1);
    for(let frame=0;frame<fps/2;frame++)d.fight.step(1/fps);
    assert.equal(d.view().hits.length,3);
  }
});

test('chemistry leaves a stationary patch, and the broadcast interrupts a whole room without damaging it',()=>{
  const lab=duel('chemistry','judoMatch');
  lab.stand(480,305);
  lab.fight.act('special');
  assert.equal(lab.view().hits.length,1);
  lab.fight.step(.55);
  assert.equal(lab.view().hits.length,2);
  lab.stand(850,470);
  lab.fight.step(2.2);
  assert.equal(lab.view().hits.filter(n=>n<20).length,0,'the patch did not follow the player');
  const radio=duel('broadcast');
  radio.fight.step(1.95);
  assert.ok(radio.view().labels.includes('！'));
  assert.ok(radio.fight.act('special'));
  assert.equal(radio.view().labels.filter(l=>l==='沈黙').length,4);
  assert.equal(radio.view().hits.length,0);
  radio.fight.step(1.49);
  assert.equal(radio.profile.hp,350);
  assert.ok(!radio.view().labels.includes('！'));
});

test('a right-hand throw spends chalk without replacing the selected left weapon, even on empty hold',()=>{
  const {fight,stand,profile,notices}=duel('home','judoMatch',
    {weapons:['chalk','bag'],weapon:3,melee:'bag',rightAction:'chalk',chalk:1});
  stand(480,480);
  const held={fire:true,secondary:true,aim:{x:480,y:193}};
  fight.step(.04,held);
  assert.equal(profile.chalk,0);
  fight.step(.5,held);
  assert.equal(fight.player.y,480,'an empty right slot never starts a melee pursuit');
  assert.ok(notices.some(n=>n.includes('チョーク')));
  fight.step(.1);
  assert.equal(fight.frame.people[0].appearance.melee,'bag');
  assert.deepEqual([profile.weapon,profile.melee,profile.rightAction],[3,'bag','chalk']);
});

test('a released right tap finishes just one swing with the chosen tool and shares the normal attack cooldown',()=>{
  const {fight,stand,profile}=duel('home','judoMatch',
    {weapons:['bag','broom','chalk'],weapon:1,melee:'bag',rightAction:'broom',chalk:7});
  stand(480,520);
  const opponent=fight.frame.people[1].actor;
  const hp=opponent.resolve;
  fight.step(.016,{fire:true,secondary:true,aim:{x:opponent.x,y:opponent.y-30}});
  assert.equal(opponent.resolve,hp,'the broom is still out of reach');
  for(let i=0;i<60&&opponent.resolve===hp;i++)fight.step(1/30);
  assert.ok(opponent.resolve<hp);
  assert.equal(fight.frame.people[0].appearance.melee,'broom');
  assert.equal(fight.act('fire'),false,'alternating left and right cannot skip recovery');
  fight.step(1);
  assert.equal(profile.chalk,7);
  assert.equal(fight.act('fire'),true);
  assert.deepEqual([profile.weapon,profile.melee,profile.chalk,profile.rightAction],[1,'bag',6,'broom']);
});

test('right slot casts the chosen skill but keeps the keyboard technique and shares its cooldown',()=>{
  const {fight,stand,profile}=duel('home','judoMatch',
    {weapons:['chalk'],chalk:7,learned:['scatter','return','guard'],rightAction:'return',technique:'guard'});
  stand(480,404);
  assert.ok(fight.act('secondary',{x:480,y:190}));
  assert.equal(profile.chalk,6);
  assert.equal(fight.frame.mastery.id,'return');
  assert.equal(profile.technique,'guard');
  assert.equal(fight.act('technique'),false);
  for(const id of ['special','area']){
    profile.rightAction=id;
    stand(480,310);
    assert.ok(fight.act('secondary'));
    assert.equal(fight.act(id),false);
  }
});

test('holding a right-hand skill never repeats it as a free basic shot after the cast',()=>{
  const {fight,stand,profile}=duel('home','judoMatch',{rightAction:'area',weapon:0,chalk:0});
  stand(480,450);
  const target=fight.frame.people[1].actor,hp=target.resolve;
  assert.equal(fight.act('secondary'),false,'outside the radius');
  fight.step(.15,{fire:true,secondary:true,aim:{x:target.x,y:target.y-30}});
  assert.equal(target.resolve,hp);
  assert.equal(profile.chalk,0);
  assert.equal(fight.player.y,450);
});
