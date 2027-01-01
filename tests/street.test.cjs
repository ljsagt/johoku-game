const test=require('node:test');
const assert=require('node:assert/strict');
require('../route.js');
require('../landmarks.js');
require('../school.js');
const R=JohokuRoute,S=JohokuSchool;
const profile=extra=>({...S.fresh(),name:'田中',threat:null,rivalType:'bullies',...extra});
const checkpoint=p=>S.restore(JSON.parse(JSON.stringify(p)));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('the shorter road takes about half the time both ways without shrinking a shoulder, building or crosswalk',()=>{
  require('../street.js');
  assert.ok(Math.abs(R.stops[5].m-R.stops[4].m-73)<.1);
  assert.ok(Math.abs(R.shopTurn-R.stops[5].m-21.51)<.1);
  assert.ok(Math.abs(distance(...R.shops)-16.93)<.1);
  for(const direction of [-1,1]){
    const crowd=JohokuStreet.crowd(),p=profile({m:direction>0?0:R.length,direction});
    const goal={m:direction>0?R.length:0,side:0};
    let event,frames=0,stops=0;
    while(frames++<3300){
      event=crowd.travel(1/60,p,{goal},8.5/60);
      if(event==='sweets'){p.shopStop=p.trip;stops++;}
      else if(event)break;
    }
    assert.equal(event,direction>0?'gate':'station');
    assert.equal(stops,1);
    assert.ok(frames/60>45&&frames/60<53,frames/60+' seconds at the original walking speed');
    assert.ok(Math.abs(distance(R.position({m:p.m,side:-4}),R.position({m:p.m,side:4}))-8)<.001);
  }
});

test('a pre-shortcut checkpoint follows its original bend and pending rival, exactly once',()=>{
  const old=profile({direction:-1,side:1.7,threat:310});
  delete old.roadVersion;
  const stops=[0,134.32070947915187,258.55256260815486,275.86989496622897,454.53487702917255,527.531139580776,819.8147324919];
  for(const [m,now] of [...stops.map((m,i)=>[m,R.stops[i].m]),[549.0406837912769,R.shopTurn]]){
    const p=checkpoint({...old,m});
    assert.ok(Math.abs(p.m-now)<1e-7,m+' must remain at its landmark');
    assert.equal(p.side,1.7);
    assert.equal(p.direction,-1);
    assert.ok(p.threat>R.stops[3].m&&p.threat<R.stops[4].m);
    assert.deepEqual(checkpoint(p),p);
  }
  const active=checkpoint({...old,m:310});
  assert.equal(active.m,active.threat,'resuming actual combat must not skip it');
  assert.ok(active.m<260);
  const later=checkpoint({...old,m:650,threat:620});
  assert.ok(R.shopTurn<later.threat&&later.threat<later.m&&later.m<R.length);
  assert.equal(S.travel(later,{goal:{m:0,side:0}},500),'rival');
});

test('random encounters leave escape space before the station, shop and gate on both sides of the crossing',()=>{
  const p=profile(),spots=[];
  for(let i=0;i<=100;i++){
    const rolls=[.1,i/100];
    S.rollEvent(p,()=>rolls.shift());
    assert.ok(p.threat>30&&p.threat<R.length-28&&Math.abs(p.threat-R.shopTurn)>=28);
    spots.push(p.threat);
  }
  assert.ok(spots.some(m=>m<R.shopTurn)&&spots.some(m=>m>R.shopTurn),'the last residential street stays playable');
});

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
  assert.ok(p.giveWay,'the victory carries over to the next trip');
  assert.ok(!('evidence' in p),'a street victory no longer awards a witness');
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
    const p=profile({m:sign===1?0:R.length,direction:sign,threat:R.stops[3].m+25});
    const crowd=JohokuStreet.crowd(),seen=[];
    assert.ok(Math.abs(R.length/crowd.people.length-13.66)<.5,'preserve the original density after shortening the road');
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

test('a walker turning around at the gate or station lets a pupil finish the commute before changing sides',()=>{
  require('../street.js');
  for(const end of ['gate','station']){
    const gate=end==='gate',direction=gate?1:-1;
    const goal={m:gate?R.length:0,side:0};
    const p=profile({m:goal.m-direction*(gate?.43:.30),side:0,direction});
    const crowd=JohokuStreet.crowd(),turning=crowd.people[0];
    Object.assign(turning,{m:goal.m-direction*.1,side:direction*.65,direction:-direction});
    Object.assign(turning,R.position(turning));
    assert.ok(distance(R.position(p),turning)>=.68);
    let event;
    for(let i=0;i<20&&!event;i++){
      event=crowd.travel(.05,p,{goal},165*.05);
      assert.ok(distance(R.position(p),turning)>=.68,'no walking through the passer-by');
    }
    assert.equal(event,end,'do not leave the pupil stuck a step away from '+end);
    for(let i=0;i<140;i++)crowd.step(.05,p);
    assert.ok(turning.side*direction<0,'the walker changes sides once the way is clear');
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
  const count=crowd.people.length;
  for(let i=0;i<60;i++)crowd.step(1/60,p,true);
  assert.equal(crowd.people.length,count);
  assert.ok(crowd.people.every(a=>['passer','student'].includes(a.kind)));
  assert.ok(Math.abs(actor.side)>=3.55);
});

function roadFrame(loaded=false){
  const {runInNewContext}=require('node:vm');
  const {readFileSync}=require('node:fs');
  const actors=[],text=[],labels=[],fills=new Set(),cars=[],radial=[];
  const gradient=()=>({addColorStop(){}});
  function createElement(){
    const canvas={ownerDocument:{createElement,getElementById(id){if(loaded&&id==='streetsArt')return {naturalWidth:1536};}}},alpha=[];
    const ctx=new Proxy({
      globalAlpha:1,save(){alpha.push(this.globalAlpha);},restore(){this.globalAlpha=alpha.pop();},
      canvas,createLinearGradient:gradient,createRadialGradient(...args){radial.push(args);return gradient();},
      getTransform:()=>({a:1}),createPattern:()=>({setTransform(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      measureText:()=>({width:48}),fillText(msg,x,y){text.push(msg);labels.push({msg,x,y});},
      fillRect(){fills.add(this.fillStyle);}
    },{get:(target,k)=>target[k]??(()=>{})});
    canvas.getContext=()=>ctx;
    return canvas;
  }
  const world={
    JohokuRoute:R,JohokuSchool:S,JohokuLandmarks:{...JohokuLandmarks,draw(g,k,x,y){if(k==='station')JohokuLandmarks.draw(g,k,x,y);},
      drawCar(g,x,y,w,h,charred,repairing){cars.push({charred,repairing});}},document:{createElement},DOMMatrix:class{scale(){}},
    JohokuPeople:{apparentHeight:o=>o.height,draw(ctx,x,y,o){actors.push({...o,alpha:ctx.globalAlpha});}}
  };
  runInNewContext(readFileSync(require.resolve('../town.js'),'utf8'),world);
  const ctx=createElement().getContext('2d');
  return {actors,text,labels,fills,cars,radial,town:world.JohokuTown,draw:(p,hero,mode='road')=>world.JohokuTown.draw(ctx,960,640,p,mode,hero)};
}

test('passing the same blocks twice reuses the painted shadows while retaining the full-screen light',()=>{
  const {draw,radial}=roadFrame(true);
  const pass=m=>draw(profile({m}),{time:0,dir:1.2,crowd:{people:[]}});
  pass(156);pass(320);
  radial.length=0;
  pass(156);
  assert.ok(radial.length<=1,'rebuilding '+radial.length+' gradients at the crossing blocks the next frame in WebKit');
});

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

test('the elementary school keeps its number and a tiled place name on the classic route',()=>{
  const {text,fills,draw}=roadFrame(true);
  draw(profile({m:R.stops[3].m+20,direction:1}),{time:0,dir:1.2,crowd:{people:[]}});
  assert.ok(!text.some(s=>s.includes('上板橋')));
  assert.ok(text.includes('第四小学校'));
  JohokuLandmarks.stationMosaic(1,(u,v,color)=>assert.ok(fills.has(color),'the place name remains pixelated'));
});

test('from the street, only the sixth year sees the partly repaired car',()=>{
  const {cars,draw}=roadFrame();
  for(const year of [5,6])draw(profile({m:R.length-2,year,charred:true}),{time:0,dir:1.2,crowd:{people:[]}});
  assert.deepEqual(cars,[{charred:true,repairing:false},{charred:true,repairing:true}]);
});

test('the classic street shows 肉 at the gate on the way in and on the way home',()=>{
  const {actors,text,draw}=roadFrame();
  for(const direction of [1,-1]){
    actors.length=text.length=0;
    draw(profile({m:R.length-2,direction,face:4}),{time:0,dir:1.2,crowd:{people:[]}});
    assert.equal(actors.find(a=>a.kind==='hero')?.face,4);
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

test('on the classic road Omura remains solid and tappable from head to feet after closing to punch range',()=>{
  const {draw,actors,town,labels}=roadFrame();
  const p=profile({m:R.shopTurn,direction:-1}),at=R.position(p);
  const player={x:480,y:332},senior={x:542,y:334,resolve:91,max:180};
  const fight={player,frame:{time:3,people:[
    {actor:player,appearance:{kind:'hero',pose:'guard',dir:0,year:1}},
    {actor:senior,appearance:{kind:'enemy',omura:true,pose:'attack',dir:Math.PI,year:6,variant:5}}
  ],effects:[{x:player.x,y:player.y-32,text:'−14',age:0,life:.5}],shots:[]}};
  const encounter={omura:true,actor:player,
    toStreet:a=>({x:at.x+(a.x-player.x)/66,y:at.y+(a.y-player.y)/66}),
    fromStreet:a=>({x:player.x+(a.x-at.x)*66,y:player.y+(a.y-at.y)*66})};
  const walker={m:p.m,x:at.x+2.45,y:at.y+.6,kind:'passer',dir:.2,variant:19};
  draw(p,{time:3,dir:0,crowd:{people:[walker]},fight,encounter});
  const a=actors.find(a=>a.kind==='hero'),b=actors.find(a=>a.omura);
  assert.equal(b.alpha,1,'the senior is the target, not a translucent pedestrian');
  const passer=actors.find(u=>u.kind==='passer'&&u.variant===19);
  assert.ok(passer.alpha>0&&passer.alpha<1,'a bystander in front of the senior should not hide his punch');
  assert.ok(labels.find(l=>l.msg==='−14').y<a.y-84,'damage numbers float above both pupils and the resolve bar');
  const dx=b.x-a.x+.39*(b.y-a.y),dy=b.y-a.y;
  assert.ok(dx>=24&&dx<35,'keep two readable silhouettes without moving them out of reach');
  const foot=640*.53+dy;
  for(const y of [foot,foot-36,foot-65]){
    const hit=town.streetPoint(480+dx,y,encounter,fight);
    assert.deepEqual([hit.x,hit.y],[senior.x,senior.y]);
  }
  assert.ok(town.streetPoint(430,foot,encounter,fight).x<player.x,'paving remains walkable');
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
