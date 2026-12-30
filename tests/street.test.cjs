const test=require('node:test');
const assert=require('node:assert/strict');
require('../route.js');
require('../landmarks.js');
require('../school.js');
const R=JohokuRoute,S=JohokuSchool;
const profile=extra=>({...S.fresh(),name:'田中',threat:null,rivalType:'bullies',...extra});
const checkpoint=p=>S.restore(JSON.parse(JSON.stringify(p)));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('a lateral step follows both bends at the school without jumping across another walker',()=>{
  for(const side of [-4,-2.7,0,2.7,4]){
    for(const s of R.segments){
      const before=R.position({m:s.m-.01,side}),after=R.position({m:s.m+.01,side});
      assert.ok(distance(before,after)<.05,'a bend at '+s.m+' must be continuous');
    }
    for(let m=0;m<R.length;m+=.4){
      const pos=R.position({m,side}),point=R.goal(pos.x,pos.y);
      assert.ok(Math.abs(point.m-m)<1e-6&&Math.abs(point.side-side)<1e-6,
        'the projected floor point must map back to the correct shoulder at '+m);
    }
  }
});

test('only beating the two bullies clears their memory, even after a safe leg, a new grade, and an adult fight',()=>{
  let p=profile({m:310,threat:310,money:501,stage:S.stages[0].length});
  p.hp=0;
  assert.equal(S.streetResult(p,'lost'),251);
  assert.equal(p.money,250);
  assert.equal(p.encounters,1);
  assert.equal(p.threat,null);
  assert.ok(p.hp>0&&p.hp<p.maxHp);
  assert.equal(p.bento,3);
  assert.equal(p.bag,null);
  assert.equal(p.shaves,0);
  assert.equal(S.streetResult(p,'lost'),0,'a resumed result must never take money twice');
  assert.equal(p.money,250);
  S.homeward(p);S.rollEvent(p,()=>.99);
  assert.equal(p.threat,null);
  p=checkpoint(p);
  S.nextYear(p);
  assert.equal(p.year,2);
  assert.equal(p.targeted,true);
  S.rollEvent(p,()=>.65);
  assert.equal(p.rivalType,'adult');
  assert.ok(p.threat>0);
  p=checkpoint(p);
  assert.equal(p.rivalType,'adult');
  S.streetResult(p,'won');
  S.rollEvent(p,()=>.4);
  assert.ok(p.threat,'the risk stays elevated until an actual victory over the bullies');
  assert.equal(p.rivalType,'bullies');
  S.streetResult(p,'won');
  p=checkpoint(p);
  assert.equal(p.targeted,false);
  assert.ok(p.evidence.includes('witness'));
  S.homeward(p);
  assert.equal(p.rivalType,'yield');
  p=checkpoint(p);
  const goal={m:0,side:0};
  p.shopStop=p.trip;
  assert.equal(S.travel(p,{goal},1000),'yield');
  assert.equal(S.travel(p,{goal},1000),'station','a single reprimand is enough');
  S.rollEvent(p,()=>.4);
  assert.equal(p.threat,null);
});

test('escaping keeps cash, an adult cannot collect it, and old saves start at ordinary risk',()=>{
  const p=profile({threat:170,m:170});
  delete p.rivalType;delete p.targeted;delete p.giveWay;
  const q=checkpoint(p);
  assert.equal(q.rivalType,'bullies');
  assert.equal(q.targeted,false);
  assert.equal(S.streetResult(q,'escaped'),0);
  assert.equal(q.targeted,true);
  assert.equal(q.money,500);
  S.rollEvent(q,()=>.65);
  assert.equal(q.rivalType,'adult');
  q.hp=0;
  assert.equal(S.streetResult(q,'lost'),0);
  assert.equal(q.money,500);
  assert.ok(q.hp>0&&q.targeted);
  q.money=0;
  S.rollEvent(q,()=>.07);
  assert.equal(S.streetResult(q,'lost'),0);
  assert.equal(q.money,0);
});

test('the four-percent adult chance is separate from reputation and the configured peaceful playtests',()=>{
  for(const targeted of [true,false]){
    const p=profile({targeted});
    const counts={adult:0,bullies:0};
    for(let i=0;i<100;i++){
      S.rollEvent(p,()=>(i+.5)/100);
      if(p.threat!==null)counts[p.rivalType]++;
    }
    assert.deepEqual(counts,{adult:4,bullies:targeted?50:28});
    for(const rng of [.53,.99]){
      S.rollEvent(p,()=>rng);
      assert.equal(p.threat,null);
    }
  }
});

test('express trips in either direction keep shop, rival and arrival order without overlapping any pedestrian',()=>{
  require('../street.js');
  for(const sign of [-1,1]){
    const p=profile({m:sign===1?0:R.length,direction:sign,threat:343});
    const crowd=JohokuStreet.crowd(),seen=[];
    assert.equal(crowd.people.length,60);
    for(let i=0;i<530;i++){
      const event=crowd.travel(1/60,p,{goal:{m:sign===1?R.length:0,side:0}},165/60);
      const here=R.position(p);
      for(const actor of crowd.people)assert.ok(distance(here,actor)>=.62,'express walk still has solid bodies');
      if(!event)continue;
      seen.push(event);
      if(event==='sweets')p.shopStop=p.trip;
      else if(event==='rival')S.streetResult(p,'escaped');
      else break;
    }
    assert.deepEqual(seen,sign===1?['rival','sweets','gate']:['sweets','rival','station']);
  }
});

test('a sprint cannot tunnel through an oncoming walker, who steps aside and keeps walking',()=>{
  require('../street.js');
  const p=profile(),crowd=JohokuStreet.crowd();
  crowd.step(0,p);
  const person=crowd.people.find(a=>a.m>50&&a.m<80);
  const start={...person};
  p.m=person.m-2;p.side=person.side;
  const goal={m:start.m+10,side:start.side};
  assert.equal(crowd.travel(1/60,p,{goal},9),'');
  assert.ok(p.m<person.m,'swept collision stops in front, even with a long frame');
  for(let i=0;i<180;i++){
    crowd.travel(1/60,p,{goal},.23);
    assert.ok(distance(R.position(p),person)>=.62);
    assert.ok(crowd.people.includes(person),'the pedestrian must not disappear on contact');
  }
  assert.ok(p.m>start.m);
  assert.ok(person.moving);
});

test('during a street fight passers-by keep clear without disappearing or becoming targets',()=>{
  require('../street.js');
  const p=profile(),crowd=JohokuStreet.crowd();
  crowd.step(0,p);
  const actor=crowd.people.find(a=>a.m>185&&a.m<212);
  p.m=actor.m;
  for(let i=0;i<60;i++)crowd.step(1/60,p,true);
  assert.equal(crowd.people.length,60);
  assert.ok(crowd.people.every(a=>['passer','student'].includes(a.kind)));
  assert.ok(Math.abs(actor.side)>=3.55);
});

function roadFrame(loaded=false){
  const {runInNewContext}=require('node:vm');
  const {readFileSync}=require('node:fs');
  const actors=[],text=[],fills=new Set();
  const gradient=()=>({addColorStop(){}});
  function createElement(){
    const canvas={ownerDocument:{getElementById(id){if(loaded&&id==='streetsArt')return {naturalWidth:1536};}}},alpha=[];
    const ctx=new Proxy({
      globalAlpha:1,save(){alpha.push(this.globalAlpha);},restore(){this.globalAlpha=alpha.pop();},
      canvas,createLinearGradient:gradient,createRadialGradient:gradient,
      getTransform:()=>({a:1}),createPattern:()=>({setTransform(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      measureText:()=>({width:48}),fillText(msg){text.push(msg);},
      fillRect(){fills.add(this.fillStyle);}
    },{get:(target,k)=>target[k]??(()=>{})});
    canvas.getContext=()=>ctx;
    return canvas;
  }
  const world={
    JohokuRoute:R,JohokuLandmarks:{...JohokuLandmarks,draw(g,k,x,y){if(k==='station')JohokuLandmarks.draw(g,k,x,y);},drawCar(){}},document:{createElement},DOMMatrix:class{scale(){}},
    JohokuPeople:{apparentHeight:o=>o.height,draw(ctx,x,y,o){actors.push({...o,alpha:ctx.globalAlpha});}}
  };
  runInNewContext(readFileSync(require.resolve('../town.js'),'utf8'),world);
  const ctx=createElement().getContext('2d');
  return {actors,text,fills,draw:(p,hero,mode='road')=>world.JohokuTown.draw(ctx,960,640,p,mode,hero)};
}

for(const [mode,loaded] of [['road',false],['road',true],['north',true]]){
  test('classic station masks the name and its reading, keeping the exit legible: '+mode+(loaded?'':' before images load'),()=>{
    const {text,fills,draw}=roadFrame(loaded);
    draw(profile({m:0,direction:1}),{time:0,dir:1.2,crowd:{people:[]}},mode);
    assert.ok(!text.some(line=>line.includes('カミイタバシ')),'the small reading must also be masked');
    if(mode==='north')assert.ok(text.some(line=>line.includes('北口')));
    else assert.ok(text.includes('駅')&&text.includes('南口'));
    assert.ok(!text.some(label=>['上','板','橋'].includes(label)));
    const colors=new Set();
    JohokuLandmarks.stationMosaic('kana',(u,v,color)=>colors.add(color));
    assert.ok(colors.size>=3&&[...colors].every(color=>fills.has(color)),'keep visible mosaic tiles instead of erasing the reading');
  });
}

test('the classic street shows 肉 at the gate on the way in and on the way home',()=>{
  const {actors,text,draw}=roadFrame();
  for(const direction of [1,-1]){
    actors.length=text.length=0;
    draw(profile({m:R.length-2,direction}),{time:0,dir:1.2,crowd:{people:[]}});
    assert.equal(actors.find(a=>a.kind==='teacher')?.coach,'turf');
    assert.ok(text.some(s=>s.includes('肉')));
  }
});

test('the 2D road keeps the same pedestrians, enemy positions and dash warning through combat',()=>{
  const {actors,text,draw}=roadFrame();
  const p=profile({m:204,threat:204,rivalType:'adult'}),foot=R.position(p);
  const walker={...R.position({m:208,side:2.5}),m:208,kind:'student',variant:18,year:4,dir:0};
  const hero={time:0,phase:0,dir:1.23,crowd:{people:[walker]}};
  const paint=()=>draw(p,hero);
  paint();
  assert.equal(actors.length,3,'a hero, the one supplied walker and an adult');
  assert.equal(actors.find(a=>a.variant===18)?.year,4);
  const cast={type:'dash',text:'どこ見て歩いてんだ！',dir:Math.PI,length:264,x:612,y:332};
  const player={x:480,y:332};
  const enemy={x:612,y:332,resolve:55,max:90,cast};
  const frame={people:[
    {actor:player,appearance:{kind:'hero',pose:'attack',dir:0,year:1,melee:'fists',swing:.6}},
    {actor:enemy,appearance:{kind:'passer',pose:'guard',dir:Math.PI}}
  ],time:.2,effects:[],shots:[]};
  hero.encounter={toStreet:a=>({x:foot.x+(a.x-480)/66,y:foot.y+(a.y-332)/66})};
  hero.fight={player,frame};
  actors.length=0;
  paint();
  assert.equal(actors.length,3,'the preview and idle hero must give way to their active poses');
  const actor=actors.find(a=>a.kind==='hero'),opponent=actors.find(a=>a.kind==='passer');
  assert.equal(actor.swing,.6);
  assert.ok(Math.abs(opponent.x-actor.x-32)<1e-6,'the enemy is two actual street metres away');
  assert.equal(actors.find(a=>a.kind==='student').y,walker.y*11.5);
  assert.ok(text.includes(cast.text));
  enemy.x=480;enemy.y=421;
  actors.length=0;
  paint();
  const occluder=actors.find(a=>a.kind==='passer');
  assert.ok(occluder.alpha>0&&occluder.alpha<1,'the hero stays visible behind a nearer fighter');
});

test('oncoming pedestrians choose a free shoulder even at the inside of a sharp corner',()=>{
  require('../street.js');
  for(const [sign,side,speed] of [[1,-2.5,164],[-1,2.5,15]]){
    const p=profile({m:sign===1?0:R.length,direction:sign,side});
    p.shopStop=p.trip;
    const crowd=JohokuStreet.crowd(),goal={m:sign===1?R.length:0,side};
    let wait=0;
    for(let i=0;i<3600;i++){
      const prev=p.m;
      const event=crowd.travel(1/30,p,{goal},speed/30);
      if(event)break;
      wait=p.m===prev?wait+1:0;
      assert.ok(wait<45,'the walkway must reopen at '+p.m);
      const pos=R.position(p);
      assert.ok(crowd.people.every(a=>distance(a,pos)>=.62));
    }
    assert.equal(p.m,goal.m);
  }
});
