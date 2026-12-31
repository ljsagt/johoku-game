const test=require('node:test');
const assert=require('node:assert/strict');
require('../school.js');
require('../combat.js');

const roots={hook:'combo',counter:'guard',return:'scatter'};
function encounter(id,{kind='classroom',positions,items={}}={}) {
  const profile={...JohokuSchool.fresh(),level:3,points:2,weapon:0,membership:'home',
    learned:[roots[id],id].filter(Boolean),technique:id,...items};
  // A fixed classroom layout lets individual rays reach different students.
  const space=positions && {
    actor:{x:400,y:340,phase:0,dir:0},
    slide(actor) {
      if(actor.kind==='enemy') [actor.x,actor.y]=positions[actor.variant];
    }
  };
  const sounds=[],labels=[],actors=[];
  const fight=JohokuCombat.create({kind,profile,year:3,label:'中3A組',space,onSound:id=>sounds.push(id)});
  if(space)fight.step(.01);
  globalThis.JohokuRooms={draw(){}};
  globalThis.JohokuPeople={draw(g,x,y,options){actors.push({x,y,...options});}};
  const ctx=new Proxy({
    measureText:str=>({width:str.length*16}),
    fillText:str=>labels.push(String(str)),
    createLinearGradient:()=>({addColorStop(){}})
  },{get:(target,key)=>target[key]??(()=>{})});
  function view(){
    actors.length=labels.length=0;
    fight.draw(ctx);
    return {hero:actors.find(a=>a.kind==='hero'),hits:labels.filter(l=>/^−\d+$/.test(l)),
      stopped:labels.filter(l=>l==='沈黙').length,labels:[...labels]};
  }
  return {fight,profile,view,sounds,use:()=>fight.act('technique')};
}

test('only a learned, equipped technique with its prerequisite can be used in a live encounter',()=>{
  for(const options of [{items:{learned:[]}},{items:{technique:''}},{items:{learned:['return']}},
    {items:{level:2}},{items:{technique:'unknown',learned:['unknown']}}]){
    const {fight,use,profile}=encounter('return',options);
    assert.equal(use(),false);
    assert.equal(fight.techniqueWait,0);
    assert.equal(profile.chalk,12);
  }
  const pool=encounter('guard',{kind:'pool'});
  assert.equal(pool.use(),true,'the pool is a normal teacher battle');
  const lost=encounter('guard',{kind:'judoMatch',items:{hp:1}});
  lost.fight.step(6);
  assert.equal(lost.fight.status,'lost');
  assert.equal(lost.use(),false);
});

test('each technique has its own charge, independent of club and area cooldowns',()=>{
  for(const id of ['combo','hook','guard','counter','scatter','return']){
    const {fight,use,profile}=encounter(id,{kind:'judoMatch'});
    Object.assign(fight.player,{x:480,y:304});
    const before=[...profile.learned];
    assert.equal(use(),true,id);
    assert.equal(fight.techniqueWait,roots[id]?5:3);
    assert.equal(use(),false,'a second press cannot consume resources');
    assert.equal(profile.chalk,['scatter','return'].includes(id)?11:12);
    assert.equal(profile.points,2);
    assert.deepEqual(profile.learned,before);
    assert.equal(fight.act('area'),true);
    assert.equal(fight.act('special'),true);
    fight.step(.5);
    assert.equal(fight.areaWait,4.5);
    assert.equal(fight.specialWait,7.5);
    assert.equal(fight.techniqueWait,roots[id]?4.5:2.5);
    fight.step(roots[id]?4.5:2.5);
    assert.equal(fight.techniqueWait,0);
  }
});

test('out-of-reach attacks and missing or confiscated chalk leave charges intact',()=>{
  for(const id of ['combo','hook','scatter','return']){
    const {fight,use,profile}=encounter(id,{kind:'judoMatch'});
    Object.assign(fight.player,{x:895,y:544});
    assert.equal(use(),false,id);
    assert.equal(fight.techniqueWait,0);
    assert.equal(profile.chalk,12);
  }
  for(const id of ['scatter','return'])for(const items of [{chalk:0},{weapons:[]}]){
    const {fight,use}=encounter(id,{kind:'judoMatch',items});
    assert.equal(use(),false);
    assert.equal(fight.techniqueWait,0);
  }
});

test('two alternating bare hands land exactly twice, even with no equipment or a simultaneous club move',()=>{
  const {fight,view,use,profile}=encounter('combo',{kind:'judoMatch',items:{weapons:[],chalk:0}});
  Object.assign(fight.player,{x:480,y:304});
  assert.ok(use());
  const first=view();
  assert.equal(first.hero.melee,'fists');
  assert.equal(first.hero.pose,'attack');
  assert.equal(first.hits.length,1);
  assert.ok(fight.act('special'));
  fight.step(.15);
  assert.equal(view().hits.length,1);
  fight.step(.02);
  const next=view();
  assert.equal(next.hero.punchSide,-first.hero.punchSide);
  assert.equal(next.hits.length,2);
  fight.step(.3);
  assert.equal(view().hits.length,2);
  assert.equal(profile.chalk,0);
});

test('the forward half-circle staggers multiple students but cannot strike behind the player',()=>{
  const d=encounter('hook',{positions:[[500,340],[400,458],[310,260]]});
  assert.ok(d.use());
  assert.equal(d.view().hits.length,2);
  assert.equal(d.view().stopped,2);
  d.fight.step(.7);
  assert.equal(d.view().stopped,0);
});

test('a technique pressed during the basic windup lets the jab connect before its own two hits',()=>{
  const d=encounter('combo',{kind:'judoMatch'});
  Object.assign(d.fight.player,{x:480,y:304});
  assert.ok(d.fight.act('fire'));
  assert.ok(d.use());
  assert.deepEqual(d.view().hits,[]);
  d.fight.step(.075);
  assert.deepEqual(d.view().hits,['−11']);
  d.fight.step(.05);
  const first=d.view().hero.punchSide;
  d.fight.step(.16);
  assert.deepEqual(d.view().hits,['−11','−23','−23']);
  assert.equal(d.view().hero.punchSide,-first);
});

test('parrying one incoming sheet reflects its nearby sender, while the upgraded counter stops the adjacent group',()=>{
  for(const [id,x,hits,stop] of [['guard',516,1,0],['guard',622,0,0],['counter',516,2,2]]){
    const d=encounter(id,{positions:[[x,340],[481,475],[680,190]]});
    d.fight.step(1.9);
    assert.ok(d.use());
    d.fight.step(x===622?1.1:.68);
    assert.equal(d.profile.hp,100);
    assert.equal(d.view().hits.length,hits);
    assert.equal(d.view().stopped,stop);
  }
});

test('guard can catch either instant hand and a counter interrupts the follow-up',()=>{
  for(const [id,delay,hp] of [['guard',.4,84],['guard',1,87],['counter',.4,100]]){
    const d=encounter(id,{kind:'shorinjiMatch'});
    d.fight.step(delay);
    assert.ok(d.use());
    d.fight.step(2.15-delay);
    assert.equal(d.profile.hp,hp,id+' at '+delay);
  }
  const early=encounter('guard',{kind:'shorinjiMatch',items:{club:'hand'}});
  assert.ok(early.use());
  early.fight.step(4.1);
  assert.equal(early.profile.hp,71,'the guard expires while the opponent is still silenced');
});

test('one piece splits into three diverging shots with travel time, one hit per student',()=>{
  const d=encounter('scatter',{positions:[[650,340],[690,238],[690,442]]});
  assert.ok(d.use());
  assert.equal(d.profile.chalk,11);
  d.fight.step(.15);
  assert.equal(d.view().hits.length,0);
  d.fight.step(.42);
  assert.equal(d.view().hits.length,3);
  assert.equal(d.profile.weapon,0,'throwing a technique keeps the selected weapon');
});

test('returning chalk pierces the line, once per enemy per leg even at the turnaround',()=>{
  for(const fps of [20,60,144]){
    const d=encounter('return',{positions:[[600,340],[740,340],[830,340]]});
    assert.ok(d.use());
    for(let i=0;i<Math.round(fps*.49);i++)d.fight.step(1/fps);
    assert.equal(d.view().hits.length,3,'outward at '+fps);
    for(let i=0;i<Math.round(fps*.31);i++)d.fight.step(1/fps);
    assert.equal(d.view().hits.length,6,'return at '+fps);
    assert.equal(d.profile.chalk,11);
  }
});

test('returning chalk turns at the classroom wall and stays in its original lane when the thrower moves',()=>{
  const d=encounter('return',{positions:[[400,210],[650,350],[700,420]]});
  assert.ok(d.use());
  d.fight.step(.34,{x:1});
  assert.ok(d.fight.player.x>465);
  assert.equal(d.view().hits.length,2);
});

test('a throw stops the rest of a flurry but cannot recall chalk already in flight',()=>{
  for(const id of ['combo','shorinji','return']){
    const profile={...JohokuSchool.fresh(),year:2,level:6,membership:'shorinji',
      learned:['combo','scatter','return'],technique:id==='shorinji'?'combo':id};
    const f=JohokuCombat.create({kind:'dojo',year:2,profile});
    const coach=f.frame.people.find(a=>a.chief).actor;
    // Start a skill a fraction of a second before the coach's second throw.
    f.step(1/60);
    // He mixes a punch and a kick between throws.
    for(let i=0;i<2;i++)f.step(coach.wait+.1);
    f.step(coach.wait-.07);
    const before=coach.resolve;
    assert.ok(f.act(id==='shorinji'?'special':'technique'),id);
    const first=coach.resolve;
    f.step(.35);
    assert.ok(f.frame.people[0].appearance.thrown>0);
    if(id==='return'){
      assert.equal(first,before);
      assert.ok(coach.resolve<first,'projectiles still travel independently');
    }else{
      assert.ok(first<before);
      assert.equal(coach.resolve,first,'no more '+id+' hits in the air');
      assert.ok((id==='combo'?f.techniqueWait:f.specialWait)>0,'interrupting is not a free recast');
      f.step(.45);
      assert.equal(coach.resolve,first,'no deferred hits on landing');
    }
  }
});
