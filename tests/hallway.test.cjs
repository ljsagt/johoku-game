const test = require('node:test');
const assert = require('node:assert/strict');
require('../route.js');
require('../school.js');
require('../campus.js');
require('../walk.js');
require('../hallway.js');
const {JohokuCampus:C, JohokuSchool:S, JohokuWalk:W, JohokuHall:H} = globalThis;

test('a short hallway loop counts real footsteps even when it ends near its origin',()=>{
  const hall=H.create('中1A組'),start=hall.position;
  let pupil;
  for(let i=0;i<360&&!pupil;i++){
    const x=i%120<60?-1:1;
    hall.step(1/60,{x,run:true});
    pupil=hall.challenge(1,()=>.12);
    assert.ok(Math.abs(hall.actor.x-start.x)<H.stride);
  }
  assert.ok(pupil,'the risk follows distance walked, not straight-line displacement');
});

test('following directions across a long hallway gives no progress toward an ambush',()=>{
  const hall=H.create('中1A組');
  hall.approach('中1E組',false);
  for(let i=0;i<650&&hall.goal;i++)hall.step(1/60,{run:true,guided:true});
  assert.ok(!hall.goal);
  for(let i=0;i<70;i++){
    hall.step(1/60,{x:1,run:true});
    assert.ok(!hall.challenge(1,()=>assert.fail('give the player a full bay on leaving the guide')));
  }
});

test('each homeroom has one fixed duty surname, independent of the visitor and of story characters', () => {
  const names=C.classrooms.map(r=>H.duty(r.label));
  assert.equal(new Set(names).size,45);
  for(const [i,r] of C.classrooms.entries()){
    assert.match(names[i],/^\p{Script=Han}{2}$/u);
    assert.notEqual(names[i],'小川');
    assert.equal(H.duty(H.create(r.label).near.label),names[i]);
    assert.equal(H.duty(H.study(r.label).label),names[i]);
  }
  assert.equal(H.duty('中3F組　選抜クラス'),H.duty('中3F組'));
  assert.equal(H.duty('高2C組　黒板'),H.duty('高2C組'));
  for(const label of ['別室','Ａ階段','ＰＣルーム','中1G組','卒業おめでとう',null])assert.equal(H.duty(label),'');
});

test('the higher-grade challenge warning excludes selected classes, peers, younger students and staircases', () => {
  for(let year=1;year<=6;year++){
    for(const r of C.classrooms){
      const door=H.create(r.label).near;
      assert.equal(H.senior(door,year),r.year>year&&r.tag!=='選抜クラス',r.label);
    }
    for(const door of [undefined,{label:'Ａ階段'},{link:'computer'}])assert.equal(H.senior(door,year),false);
  }
});

test('gate discipline is applied once without placing a pupil into a story or map', () => {
  const p = S.fresh();
  S.inspect(p);
  assert.equal(p.place,'walk');
  assert.equal(p.phone,'held');
  assert.equal(p.scolded,1);
  assert.equal(p.stage,0);
  assert.equal(S.restore(JSON.parse(JSON.stringify(p))).place,'walk');
  assert.ok(S.restore({...p,place:'campus'}),'older map saves still open');
  assert.ok(S.restore({...p,place:'corridor'}),'resuming outside a door must not start a fight');
});

test('all 45 numbered doorways use the same floor, lettering and order as the map', () => {
  assert.equal(C.classrooms.length,45);
  assert.equal(new Set(C.classrooms.map(r=>r.label)).size,45);
  const floors = [[3,3,3,3,3,2],[2,2,2,3,3,3],Array(6).fill(2),Array(9).fill(3),
                  [3,3,3,3,4,4,4,4,4],[4,4,4,4,4,4,4,5,5]];
  for (const [i,group] of floors.entries()) {
    for (const [j,floor] of group.entries()) {
      const label = C.label(i+1,j+1);
      const room = C.classrooms.find(r=>r.label===label);
      assert.equal(room.floor,floor,label);
      assert.equal(room.wing,i<2?'junior':'senior',label);
      assert.ok(C.diagram({wing:room.wing,floor}).includes('>'+label+'<'),label);
    }
  }
  assert.deepEqual(C.classrooms.filter(r=>r.year===1&&r.floor===3).map(r=>r.label),
                   ['中1E組','中1D組','中1C組','中1B組','中1A組']);
});

test('the art teacher and chemistry supplies each have a real classroom off a fifth-floor hall', () => {
  const actual=S.stages.flat().filter(s=>s.room).map(s=>s.room);
  assert.deepEqual(actual,['中1A組','中1B組','中1D組','中3F組','中3A組','美術室',
    '高2C組','第1化学室','高2C組','高2I組','高3I組','高3I組','高3I組']);
  for(const s of S.stages.flat()){
    if(s.room)assert.ok(H.room(s.room),s.room);
  }
  for(const [label,wing,marker] of [['美術室','common','studio'],['中学美術室','common','studio'],['第1化学室','senior','lab']]){
    const d=H.room(label);
    assert.equal(d.wing,wing);
    assert.equal(d.floor,5);
    assert.equal(H.duty(label),'');
    assert.equal(H.senior(d,1),false,'an art or science club is not an upper-class homeroom');
    assert.ok(C.diagram({wing,floor:5}).includes('>'+label+'<'));
    const h=H.create(label);
    assert.equal(h.near.label,label);
    assert.equal(H.nextDoor(h,d).door.label,label);
    assert.ok(H.study(label).desks.every(s=>s[marker]));
    assert.deepEqual(S.restore({...S.fresh(),place:'corridor',hall:h.position}).hall,h.position);
  }
});

test('campus resumption restores a traversable position but never a stale click destination', () => {
  const t=W.create({x:302,y:148});
  assert.equal(t.near.id,'field');
  assert.equal(t.goal,null);
  for(const invalid of [{x:50,y:300},{x:'101',y:62},{x:Infinity,y:5},null]){
    assert.equal(W.create(invalid).near.id,'gate');
  }
});

test('each door is reachable, approaching it stops short, and crossing it is a separate action', () => {
  require('../hallway.js');
  const H=globalThis.JohokuHall;
  for (const r of C.classrooms) {
    const h=H.create(r.label);
    assert.equal(h.near.label,r.label);
    for(let n=0;n<4;n++)assert.equal(h.step(.05,{x:0,y:0}),undefined);
    h.approach(r.label,false);
    for(let n=0;n<50;n++)assert.equal(h.step(.05,{x:0,y:0}),undefined);
    assert.equal(h.near.label,r.label);
    h.approach(r.label,true);
    let entered=[];
    for(let n=0;n<80;n++){
      const entry=h.step(.05,{x:0,y:0});
      if(entry)entered.push(entry.label);
    }
    assert.deepEqual(entered,[r.label]);
  }
});

test('walking away cancels entry, and arrow keys can cross the threshold without touch', () => {
  require('../hallway.js');
  const h=JohokuHall.create('中1A組');
  h.approach('中1B組',true);
  h.step(.04,{x:0,y:1});
  for(let i=0;i<120;i++)assert.equal(h.step(.04,{x:0,y:0}),undefined);
  assert.equal(h.near.label,'中1A組');
  let entered;
  for(let i=0;i<120&&!entered;i++)entered=h.step(.04,{x:0,y:-1});
  assert.equal(entered.label,'中1A組');
});

test('each staircase stays in its wing and returns to the same end of the passage', () => {
  require('../hallway.js');
  const H=JohokuHall;
  for (const r of C.classrooms) {
    const h=H.create(r.label);
    for (const label of ['Ａ階段','Ｂ階段']) {
      assert.equal(h.approach(label,true),true);
      let door;
      for(let i=0;i<900&&!door;i++)door=h.step(.05,{x:0,y:0});
      assert.equal(door.link,'stairs');
      assert.equal(door.label,label);
      for(const delta of [-1,1]){
        const dest=H.landing(door,delta);
        const floor=r.floor+delta;
        if(floor<1||floor>(r.wing==='junior'?3:5)){
          assert.equal(dest,null);
          continue;
        }
        const next=H.create(dest.label,dest);
        assert.equal(next.anchor.floor,floor);
        assert.equal(next.anchor.wing,r.wing);
        assert.equal(next.near.label,label);
        assert.equal(next.goal,null);
        assert.equal(next.step(.05,{x:0,y:0}),undefined);
      }
    }
  }
});

test('each step raises the feet in perspective, and climbing back down follows the same tread',()=>{
  require('../hall-art.js');
  for(let i=0;i<11;i++){
    const p=JohokuHallArt.stairPose({offset:i/11,up:true,velocity:1});
    const q=JohokuHallArt.stairPose({offset:(i+1)/11,up:true,velocity:1});
    const back=JohokuHallArt.stairPose({offset:i/11-1,velocity:-1});
    assert.ok(p.y>q.y&&p.z<q.z);
    assert.ok(Math.abs(back.y-p.y)<1e-6&&back.down&&!p.down);
  }
});

test('the computer room is the door between staircase A and 高3H組, with no new homeroom', () => {
  const h=JohokuHall.create('高3I組');
  assert.deepEqual(h.doors.filter(d=>d.year&&!d.special||d.link==='computer').map(d=>d.label),['ＰＣルーム','高3H組','高3I組']);
  assert.equal(h.doors[1].link,'computer');
  assert.equal(JohokuHall.create('中1A組').approach('別室',true),false);
});

test('all three buildings start at the front door, use real landings and keep the same stair end',()=>{
  for(const [wing,top] of [['junior',3],['common',5],['senior',5]]){
    let h=H.fromEntrance(wing);
    assert.equal(h.near.link,'exit');
    assert.equal(h.anchor.floor,1);
    for(let n=1;n<=top;n++){
      assert.equal(h.anchor.floor,n);
      assert.equal(h.anchor.wing,wing);
      const from=h.doors.at(-1);
      const to=H.landing(from,1);
      if(n===top){assert.equal(to,null);break;}
      const stairs=H.flight(from);
      stairs.go(1);
      for(let i=0;i<6;i++)assert.equal(stairs.step(.04,{}),undefined);
      const midway=stairs.offset;
      assert.ok(midway>0&&midway<1);
      stairs.step(.04,{y:1});
      assert.ok(stairs.offset<midway,'walk back against the guide');
      const rest=stairs.offset;
      stairs.step(.5,{});
      assert.equal(stairs.offset,rest,'releasing the key stops between landings');
      const restored=H.flight(from,rest);
      let delta;
      for(let i=0;i<130&&delta===undefined;i++)delta=restored.step(.03,{y:-1});
      assert.equal(delta,1);
      h=H.create(to.label,to);
      assert.equal(h.near.label,from.label);
    }
    const p=S.fresh();p.name='山田';p.place='corridor';p.hall=h.position;
    assert.deepEqual(S.restore(p).hall,p.hall);
  }
});

test('a first year can walk to the second floor nurse, the atrium or any class without using another classroom as a shortcut',()=>{
  for(const room of [...C.classrooms,...Object.values(H.services)]){
    const hall=H.fromEntrance(room.wing);
    if(room.floor!==1)assert.ok(!hall.doors.some(d=>d.label===room.label));
    const dest=H.create(H.floor(room.wing,room.floor).label);
    assert.ok(dest.doors.some(d=>d.label===room.label),room.label);
  }
  const h=H.fromEntrance('common','atrium');
  assert.equal(h.anchor.floor,2);
  assert.equal(h.near.link,'atrium');
  assert.equal(h.doors.find(d=>d.link==='nurse').label,'保健室');
  assert.equal(H.fromEntrance('senior','atrium').near.link,'atrium');
  assert.equal(H.room('共通棟2階'),undefined);
  assert.equal(H.floor('senior',6),undefined);
});

test('the common-wing through passage fits two full rooms and a short walk in either direction',()=>{
  for(const [from,to,x] of [['atrium','bridge',-1],['bridge','atrium',1]]){
    for(const input of [{x},{x,run:true},{},{run:true}]){
      const h=H.fromEntrance('common',from);
      const door=h.doors.find(d=>d.link===to);
      const [library,nurse]=['library','nurse'].map(id=>h.doors.find(d=>d.link===id));
      assert.ok(nurse.x-library.x>=10*H.scale,'the two service rooms must not overlap');
      assert.ok(h.distanceTo(H.inset(door,21))<=23*H.scale,'trim empty space at the ends, not the rooms');
      if(!input.x)h.approach(door.label,true);
      let crossed;
      const frames=60*(input.run?3.25:5.25);
      for(let i=0;i<frames&&!crossed;i++){
        const before=h.actor.x;
        crossed=h.step(1/60,input);
        assert.ok(Math.abs(h.actor.x-before)<10,'no jump on the way to the other wing');
      }
      assert.equal(crossed,door);
    }
  }
});

test('older common-wing saves keep the same door or stair and resuming twice does not shift the player',()=>{
  for(const [level,x,y,name] of [[1,0,400,'玄関'],[2,0,400,'中学棟へ'],[2,2250,400,'吹き抜け'],
    [2,800,489,'図書館'],[2,1660,489,'保健室'],[1,230,302,'Ａ階段'],[2,2020,309,'Ｂ階段'],[3,2020,400,'Ｂ階段']]){
    const label=H.floor('common',level).label;
    const saved={label,x,y};
    if(name.endsWith('階段'))saved.stair=level===3?-.4:.4;
    const p=Object.assign(S.fresh(),{name:'橋本',place:'corridor',hall:saved});
    const h=H.create(label,S.restore(p).hall);
    assert.equal(h.near?.label,name);
    assert.ok(h.walkable(h.actor.x,h.actor.y));
    assert.deepEqual(H.create(label,h.position).position,h.position);
  }
});

test('guidance walks through each intervening floor and leaves the last classroom threshold to the pupil',()=>{
  let h=H.fromEntrance('senior');
  const target=H.room('高3I組');
  for(let i=1;i<5;i++){
    const {door,delta}=H.nextDoor(h,target);
    assert.equal(door.link,'stairs');
    assert.equal(delta,1);
    assert.equal(door.floor,i);
    const to=H.landing(door,delta);
    h=H.create(to.label,to);
  }
  assert.equal(H.nextDoor(h,target).door.label,'高3I組');
  assert.equal(H.nextDoor(H.create('中1A組'),H.services.nurse).delta,-1);
  assert.equal(H.nextDoor(H.create('中1F組'),H.services.nurse).door.link,'bridge');
  assert.equal(H.nextDoor(H.create('中3F組'),{spot:'field'}).door.link,'atrium');
  assert.equal(H.nextDoor(H.fromEntrance('common'),{spot:'gate'}).door.link,'exit');
  const p=S.fresh();p.name='石井';p.place='corridor';
  p.hall={label:'共通棟2階',x:0,y:119,stair:.42};
  assert.deepEqual(S.restore(p).hall,p.hall);
  assert.equal(S.restore({...p,hall:{...p.hall,stair:4}}).hall.stair,undefined);
  assert.equal(S.restore({...p,hall:{...p.hall,label:'共通棟6階'}}).hall,undefined);
});

test('the junior third floor follows the two bends past the south and north stairs, never across the open courtyard',()=>{
  const h=H.create('中1E組');
  const {left,right,top,bottom,half}=h.layout;
  assert.equal(h.layout.loop,false);
  const row=y=>h.doors.filter(d=>d.y===y-half&&!d.link).sort((a,b)=>a.x-b.x).map(d=>d.label);
  assert.deepEqual(row(top),['中1E組','中1D組','中1C組','中1B組','中1A組']);
  assert.deepEqual(row(bottom),['別室','中2F組','中2E組','中2D組']);
  assert.equal(h.walkable(left,(top+bottom)/2),false,'no shortcut on the open end');
  h.approach('中2F組',false);
  let turns=0;
  for(let i=0;i<2400&&h.goal;i++){
    assert.equal(h.step(.025,{}),undefined,'do not drift into a classroom');
    const {x,y}=h.actor;
    assert.ok(h.walkable(x,y),[x,y]);
    if(y>top+half&&y<bottom-half){
      assert.ok(x>right-half,'must take the connecting side');
      turns=1;
    }else if(turns&&x<right-half&&y>bottom-half)turns=2;
  }
  assert.equal(turns,2);
  assert.equal(h.near.label,'中2F組');
  assert.ok(!h.goal);
});

test('corridor classmates keep the same year and stay on concrete, including in the turn beside a stair',()=>{
  for(const wing of ['junior','senior','common'])for(let n=1;n<=(wing==='junior'?3:5);n++){
    const h=H.create(H.floor(wing,n).label);
    const cast=h.pupils().map(a=>({...a}));
    assert.ok(cast.length,wing+n);
    for(let i=0;i<15;i++){
      for(let n=0;n<20;n++)h.movePupils(.05,true);
      const students=h.pupils();
      for(const [index,p] of students.entries()){
        assert.ok(h.walkable(p.x,p.y),[wing,n,p.x,p.y]);
        assert.equal(p.year,cast[index].year);
        assert.equal(p.variant,cast[index].variant);
      }
    }
  }
});

test('classmates actually walk along the hall at half a player stride or faster, including when giving way to a chase',()=>{
  const h=H.create('中2B組');
  const a=h.pupils()[0],first=a.phase;
  let walked=0,turns=0;
  for(let t=0;t<480;t++){
    const {x,y,moving}=a;
    if(t<240)h.step(1/60,{});else h.movePupils(1/60,true);
    const step=Math.hypot(a.x-x,a.y-y);
    assert.ok(step<4,'no teleport to the wall on a change of view');
    if(moving&&!a.moving)turns++;
    walked+=step;
  }
  assert.ok(walked/8>=170,walked);
  assert.ok(turns,'a brief pause at the turn');
  assert.ok(a.phase>first+50,'footsteps follow travelled distance');
});

test('a head-on run, tap or guided approach meets a real shoulder before the classmate steps aside',()=>{
  const gap=.68*H.scale;
  for(const route of ['keys','tap','guide']){
    const h=H.create('中1C組'),a=h.pupils()[0];
    const start={x:a.x+95,y:a.y};
    Object.assign(h.actor,start);
    if(route!=='keys')h.go(a.x-220,a.y);
    let paused=false,widest=0;
    for(let i=0;i<120;i++){
      const {x}=h.actor;
      h.step(1/60,{x:route==='keys'?-1:0,run:route!=='tap'});
      assert.ok(Math.hypot(a.x-h.actor.x,a.y-h.actor.y)>=gap-1e-7,route);
      widest=Math.max(widest,Math.abs(a.y-start.y));
      if(x===h.actor.x&&x>start.x-95)paused=true;
      if(h.actor.x<start.x-310)break;
    }
    assert.ok(paused,'a collision must briefly check the runner: '+route);
    assert.ok(h.actor.x<start.x-310,'the same walk continues after the sidestep: '+route);
    assert.ok(widest>gap,route);
  }
});

test('resuming at an occupied point keeps the hero on the saved spot and moves the classmate clear',()=>{
  const label='中1C組',spot=H.create(label).pupils()[0];
  const hall=H.create(label,spot);
  assert.equal(hall.actor.x,spot.x);
  assert.equal(hall.actor.y,spot.y);
  assert.ok(hall.pupils().every(a=>Math.hypot(a.x-spot.x,a.y-spot.y)>=.68*H.scale));
});

test('the junior second floor and senior floors have two ways around, with a stair at the same landing above',()=>{
  for(const wing of ['junior','senior']){
    for(let i=1;i<=(wing==='junior'?3:5);i++){
      const h=H.create(H.floor(wing,i).label);
      const {left,right,top,bottom,loop}=h.layout;
      assert.equal(loop,wing==='senior'||i===2);
      assert.equal(h.walkable(left,(top+bottom)/2),loop);
      assert.equal(h.walkable(right,(top+bottom)/2),true);
      assert.equal(h.walkable((left+right)/2,(top+bottom)/2),false);
      if(i>1)for(const stair of h.doors.filter(d=>d.link==='stairs')){
        const lower=H.landing(stair,-1);
        const a=H.create(lower.label,lower);
        assert.equal(a.near.label,stair.label);
        assert.deepEqual([a.near.x,a.near.y],[stair.x,stair.y]);
      }
    }
  }
  const h=H.create('高1B組');
  assert.deepEqual(new Set(h.doors.filter(d=>d.link==='stairs').map(d=>d.label)),new Set(['Ａ階段','Ｂ階段','Ｃ階段','Ｄ階段']));
  assert.ok(h.doors.find(d=>d.link==='canteen').x<h.doors.find(d=>d.label==='Ｄ階段').x);
  assert.ok(H.fromEntrance('common','bridge').doors.find(d=>d.link==='library').x<H.fromEntrance('common','atrium').doors.find(d=>d.link==='nurse').x);
});

test('old unrolled saves at a door or in a staircase migrate to the actual wall, and current saves round-trip',()=>{
  for(const [label,x,name] of [['中1A組',5*332,'中1A組'],['中1A組',7*332,'中2E組'],['高3I組',332,'ＰＣルーム'],['高3I組',4*332,'Ｂ階段'],['共通棟2階',0,'Ａ階段']]){
    const h=H.create(label,{x,y:119});
    assert.equal(h.near.label,name);
    assert.ok(h.walkable(h.actor.x,h.actor.y));
    const p=Object.assign(S.fresh(),{name:'岡田',place:'corridor',hall:h.position});
    const next=H.create(h.position.label,S.restore(p).hall);
    assert.deepEqual(next.position,h.position);
    assert.equal(next.near.label,name);
    assert.equal(next.goal,null);
  }
});

test('all floor routes, including side-facing doors, avoid cutting across the courtyard, and screen-independent picking uses the threshold',()=>{
  for(const wing of ['junior','common','senior'])for(let n=1;n<=(wing==='junior'?3:5);n++){
    const h=H.create(H.floor(wing,n).label);
    for(const d of h.doors.filter(d=>d.year||d.link)){
      assert.equal(h.pick(d.x,d.y),d);
      assert.ok(h.approach(d.label,false));
      for(let i=0;i<1200&&h.goal;i++){
        assert.equal(h.step(.042,{run:true}),undefined);
        assert.ok(h.walkable(h.actor.x,h.actor.y),d.label);
      }
      assert.equal(h.near,d,d.label);
      let entered;
      for(let i=0;i<80&&!entered;i++)entered=h.step(1/60,{x:d.dx,y:d.dy});
      assert.equal(entered,d,d.label);
    }
  }
});

test('every doorway belongs to one wall, with solid corridor floor up to the sill in both renderers',()=>{
  for(const wing of ['junior','senior','common'])for(let n=1;n<=(wing==='junior'?3:5);n++){
    const h=H.create(H.floor(wing,n).label);
    for(const d of h.doors){
      const walls=h.walls.filter(w=>w.doors.includes(d));
      assert.equal(walls.length,1,d.label);
      const [{x,y,dx,dy}]=walls;
      assert.equal(Math.abs((x-d.x)*dx+(y-d.y)*dy),0);
      const p=H.inset(d,15);
      assert.ok(h.slabs.some(r=>Math.abs(p.x-r.x)<=r.w/2&&Math.abs(p.y-r.y)<=r.d/2),d.label);
    }
  }
});

test('a pointer on the fallback floor selects the same door or corner seen after turning',()=>{
  require('../hall-art.js');
  const {project,point}=JohokuHallArt;
  for(const d of C.classrooms){
    const h=H.create(d.label);
    for(const [w,height] of [[1120,640],[580,1024]]){
      const door=project(h,w,height,h.near.x,h.near.y);
      const picked=point(h,w,height,door.x,door.y);
      assert.equal(picked.door,h.near);
      assert.ok(h.walkable(picked.x,picked.y),'a doorway can also be an escape target');
      const p=project(h,w,height,h.actor.x,h.actor.y),back=point(h,w,height,p.x,p.y);
      assert.ok(Math.hypot(back.x-h.actor.x,back.y-h.actor.y)<.001,d.label);
    }
  }
});

test('a Canvas pursuit keeps one hero, and a tap on the pursuing senior still reaches the combat hit box',()=>{
  for(const name of ['locations-3d','encounters','combat','combat-3d','hall-art'])require('../'+name+'.js');
  const painted=[],gradient=()=>({addColorStop(){}});
  const g=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},
    {get:(obj,key)=>obj[key]||(()=>{})});
  const old=[globalThis.document,globalThis.JohokuPeople];
  globalThis.document={getElementById:()=>({naturalWidth:1600}),createElement:()=>({getContext:()=>g})};
  globalThis.JohokuPeople={draw(g,x,y,look){painted.push({x,y,...look});}};
  try{
    for(const label of ['中2D組','高1A組','高3H組']){
      painted.length=0;
      const h=H.create(label),inside=H.study(label),profile=S.fresh();
      const e=JohokuEncounters.pursuit(inside,h,h.near);
      const f=JohokuCombat.create({kind:'classroom',profile,year:1,label,seniorYear:h.near.year,space:e});
      f.step(.5,{y:1});
      for(let i=0;i<300&&!f.frame.people.some(({actor:a})=>a!==f.player&&e.inHall(a));i++)f.step(1/60);
      JohokuHallArt.chase(g,980,660,h,profile,1.9,e,f);
      assert.equal(painted.filter(a=>a.kind==='hero').length,1);
      const foe=painted.find(a=>a.kind==='enemy');
      assert.ok(foe,label);
      const aim=e.fromHall(JohokuHallArt.point(h,980,660,foe.x,foe.y-61));
      assert.ok(f.isEnemy(aim.x,aim.y),[label,foe.x,foe.y]);
    }
  }finally{[globalThis.document,globalThis.JohokuPeople]=old;}
});

test('manual movement slides around the inner wall, a plain floor click never executes a door, and corner markers end pursuit',()=>{
  const h=H.create('中1A組');
  const {right,bottom,top}=h.layout;
  for(let i=0;i<100;i++)assert.equal(h.step(.02,{x:0,y:1}),undefined);
  assert.ok(h.actor.y<top+119);
  assert.equal(h.onCorner(h.actor),false);
  h.go(right,bottom);
  for(let i=0;i<450&&h.goal;i++)assert.equal(h.step(.03,{}),undefined);
  assert.ok(h.onCorner(h.actor));
  const d=h.doors.find(d=>d.label==='中2E組');
  h.go(d.x,d.y);
  for(let i=0;i<450&&h.goal;i++)assert.equal(h.step(.03,{}),undefined);
  assert.equal(h.near,d);
  assert.ok(h.actor.y>d.y);
});

test('classrooms share the right blackboard and lower door, while the dojo has its own entrance',()=>{
  const room=H.study('中1A組');
  assert.deepEqual(H.seating,{door:{x:158,y:568},threshold:{x:158,y:511},
    board:{x:872,y:353},exit:{x:158,y:526}});
  assert.equal(room.seating,H.seating);
  assert.deepEqual([room.actor.x,room.actor.y],[158,490]);
  assert.ok(Math.cos(room.actor.dir)>0&&Math.sin(room.actor.dir)<0);
  const dojo=H.study('柔道場','dojo');
  assert.equal(dojo.seating,undefined);
  assert.deepEqual([dojo.actor.x,dojo.actor.y],[480,450]);
});

test('all 45 classrooms have three clear aisles toward the right board, plus front, middle and rear crossings',()=>{
  for(const room of C.classrooms){
    const space=H.study(room.label);
    assert.equal(space.desks.length,16,room.label);
    assert.equal(space.desks.filter(d=>d.tile>=4).length,room.tag==='選抜クラス'?10:4);
    const files=[...new Set(space.desks.map(d=>d.x))];
    const rows=[...new Set(space.desks.map(d=>d.y))];
    assert.deepEqual(files,[246,400,622,776]);
    assert.deepEqual(rows,[185,285,421,521]);
    for(const y of rows)assert.deepEqual(space.desks.filter(d=>d.y===y).map(d=>d.x),files);
    for(const x of [130,158,511,870]){
      Object.assign(space.actor,{x,y:207});
      for(const dy of [1,-1]){
        for(let step=0;step<51;step++){
          space.step(.03,{x:0,y:dy});
          assert.equal(space.actor.x,x,'the whole aisle stays open');
        }
        assert.equal(space.actor.y,dy>0?528:170);
      }
    }
    for(const y of [235,353,471]){
      Object.assign(space.actor,{x:884,y});
      for(let i=0;i<131;i++)space.step(.03,{x:-1,y:0});
      assert.equal(space.actor.x,76);
      assert.equal(space.actor.y,y);
    }
  }
});

function crossesDesk(x,y){
  return (x>178&&x<468||x>554&&x<844)&&[185,285,421,521].some(row=>Math.abs(y-row)<36);
}

test('a diagonal tap can pass a rival through the middle crosswalk, without retreating to the board or last row',()=>{
  const lesson=H.study('中1B組');
  Object.assign(lesson.actor,{x:720,y:235});
  lesson.go(310,471,'left');
  let reached,middle=false;
  for(let n=0;n<500&&!reached;n++){
    reached=lesson.step(.03,{x:0,y:0});
    const {x,y}=lesson.actor;
    assert.ok(x>178&&x<844,'the central crossing is shorter');
    assert.equal(crossesDesk(x,y),false,[x,y]);
    if(y>321&&y<385&&x>=468&&x<=554)middle=true;
  }
  assert.equal(reached,'left');
  assert.ok(middle);
  assert.deepEqual([lesson.actor.x,lesson.actor.y],[310,471]);
});

test('the chalkboard and exit remain reachable from all four quadrants, and an assisted walk can be cancelled',()=>{
  const lesson=H.study('高2I組');
  for(const [x,y] of [[300,235],[710,471],[720,235],[290,471],[872,353],[158,511],[158,526]]){
    lesson.go(x,y,'there');
    let reached;
    for(let n=0;n<500&&!reached;n++){
      reached=lesson.step(.021,{});
      assert.equal(crossesDesk(lesson.actor.x,lesson.actor.y),false);
    }
    assert.equal(reached,'there');
    assert.deepEqual([lesson.actor.x,lesson.actor.y],[x,y]);
  }
  for(let n=0;n<25;n++)lesson.step(.04,{x:1,y:0});
  assert.equal(lesson.actor.x,178);
  lesson.go(870,183,'far');
  lesson.step(.04,{x:0,y:0});
  lesson.step(.04,{x:-1,y:0});
  const {x,y}=lesson.actor;
  for(let n=0;n<300;n++)assert.equal(lesson.step(.045,{}),undefined);
  assert.equal(lesson.actor.x,x);
  assert.equal(lesson.actor.y,y);
});

test('the final fraction of a step onto a desk corner never ends the walk early or wedges the player',()=>{
  const room=H.study('中2E組');
  for(const [start,desk,edge] of [[249-1e-12,284,249],[221+1e-12,185,221]]){
    for(const x of [178,468]){
      Object.assign(room.actor,{x,y:start});
      room.go(400,desk,'seat');
      let arrived;
      for(let i=0;i<240&&!arrived;i++){
        arrived=room.step(1/120,{});
        assert.equal(crossesDesk(room.actor.x,room.actor.y),false);
      }
      assert.equal(arrived,'seat');
      assert.equal(room.actor.y,edge);
      assert.equal(room.actor.x,400,'a corner is not the destination');
    }
  }
});

test('all 720 desk positions are reachable from the preceding desk without walking through a wall',()=>{
  for(const r of C.classrooms){
    const lesson=H.study(r.label);
    for(const desk of lesson.desks){
      lesson.go(desk.x,desk.y,'seat');
      let arrived;
      for(let i=0;i<500&&!arrived;i++){
        arrived=lesson.step(1/60,{});
        assert.equal(crossesDesk(lesson.actor.x,lesson.actor.y),false);
      }
      assert.equal(arrived,'seat');
      assert.equal(lesson.actor.x,desk.x);
      assert.equal(Math.abs(lesson.actor.y-desk.y),36);
    }
  }
});

test('after school the 選抜クラス has more pupils reading and more of them wear glasses', () => {
  const students=label=>JohokuHall.study(label).desks.filter(d=>d.tile>=4);
  const ordinary=students('中3B組'), selected=students('中3F組');
  const glasses=a=>a.filter(d=>d.tile===5||d.tile===6).length;
  assert.ok(selected.length>ordinary.length);
  assert.ok(glasses(selected)/selected.length>glasses(ordinary)/ordinary.length);
  assert.deepEqual(students('中3F組'),selected,'leaving the room should not move every classmate');
});

test('winning a bout frees the waiting spot until the training partner stands up for the rematch',()=>{
  for(const kind of ['judo','basket','kendo','archery']){
    const inside=H.study('練習',kind+'Match'),{partner}=inside;
    const clear=()=>inside.walkable(partner.x,partner.y);
    assert.equal(clear(),false);
    inside.setPartner(false);
    assert.equal(inside.partner,null);
    assert.equal(clear(),true);
    inside.setPartner(true);
    assert.equal(inside.partner,partner);
    assert.equal(clear(),false);
  }
});

test('take the shortest total walk to the science lab and back, including the corridor after the stairs',()=>{
  // B is closer on the 3rd floor and D on the 5th, but both require a
  // needless lap around the courtyard on the other floor.
  for(const [start,end] of [['高2C組','第1化学室'],['第1化学室','高2C組']]){
    let h=H.create(start);
    const stop=H.room(end);
    while(h.anchor.floor!==stop.floor){
      const {door,delta}=H.nextDoor(h,stop);
      assert.equal(door.label,'Ａ階段');
      const pos=H.landing(door,delta);
      h=H.create(pos.label,pos);
    }
    assert.equal(H.nextDoor(h,stop).door.label,end);
  }
});
