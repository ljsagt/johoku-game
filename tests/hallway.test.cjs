const test = require('node:test');
const assert = require('node:assert/strict');
require('../route.js');
require('../school.js');
require('../campus.js');
require('../walk.js');
require('../hallway.js');
const {JohokuCampus:C, JohokuSchool:S, JohokuWalk:W, JohokuHall:H} = globalThis;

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
      assert.equal(C.hit(room.x+5,room.y+9,i+1).label,label);
    }
  }
  assert.deepEqual(C.classrooms.filter(r=>r.year===1&&r.floor===3).map(r=>r.label),
                   ['中1E組','中1D組','中1C組','中1B組','中1A組']);
});

test('the lesson needs the exact classroom, including collecting the magic chalk and revisiting the 高2C組 blackboard', () => {
  const actual=S.stages.flat().filter(s=>s.room).map(s=>s.room);
  assert.deepEqual(actual,['中1A組','中1B組','中3F組','中3F組','高2C組','高2C組','高2C組','高3I組','高3I組']);
  for(const s of S.stages.flat()){
    if(s.room)assert.ok(C.classrooms.some(r=>r.label===s.room));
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
  assert.deepEqual(h.doors.map(d=>d.label),['Ａ階段','ＰＣルーム','高3H組','高3I組','Ｂ階段']);
  assert.equal(h.doors[1].link,'computer');
  assert.equal(JohokuHall.create('中1A組').approach('別室',true),false);
});

test('all three buildings start at the front door, use real landings and keep the same stair end',()=>{
  for(const [wing,top] of [['junior',3],['common',3],['senior',5]]){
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
  assert.equal(S.restore({...p,hall:{...p.hall,label:'共通棟5階'}}).hall,undefined);
});

test('each classroom has six files of desks from the windows to the wall, with five walkable aisles', () => {
  for(const room of C.classrooms){
    const space=JohokuHall.study(room.label);
    const files=[...new Set(space.desks.map(d=>d.x))].sort((a,b)=>a-b);
    const rows=[...new Set(space.desks.map(d=>d.y))].sort((a,b)=>a-b);
    assert.equal(files.length,6,room.label);
    assert.ok(files[0]-56>=22&&files[0]<80&&files[5]>880,'against the walls, clear of the window frame');
    assert.ok(rows.length>=6);
    for(const y of rows)assert.deepEqual(space.desks.filter(d=>d.y===y).map(d=>d.x),files);
    for(let i=0;i<files.length-1;i++){
      const x=(files[i]+files[i+1])/2;
      Object.assign(space.actor,{x,y:207});
      for(const dy of [1,-1]){
        for(let step=0;step<50;step++){
          space.step(.03,{x:0,y:dy});
          assert.equal(space.actor.x,x,'the whole aisle stays open');
        }
        assert.equal(space.actor.y,dy>0?528:170);
      }
    }
  }
});

test('aisles allow one pupil abreast, with shoulder clearance on both sides and a straight route from the door',()=>{
  const space=JohokuHall.study('中1A組');
  for(let i=0;i<24;i++)space.step(.03,{x:0,y:1});
  assert.ok(space.actor.y>350,'entry should line up with an aisle');
  for(const centre of [158,318,480,642,802]){
    const sides=[];
    for(const side of [-1,1]){
      Object.assign(space.actor,{x:centre,y:392});
      for(let i=0;i<15;i++)space.step(1/60,{x:side,y:0});
      sides.push(space.actor.x);
    }
    const width=sides[1]-sides[0];
    assert.ok(width>=20&&width<=30,'two pupils cannot stand side by side at '+centre+' with '+width+' units to spare');
    assert.equal((sides[0]+sides[1])/2,centre);
  }
});

test('a tap from any of the five aisles reaches the board and exit without crossing a desk', () => {
  const lesson=JohokuHall.study('中1B組');
  for (const [x,y,action] of [[790,520,'back'],[148,379,'left'],[812,375,'right'],[477,412,'middle'],
    [314,365,'second'],[646,325,'fourth'],
    [475,173,'board'],[216,193,'front'],[263,516,'rear'],[810,173,'exit']]){
    lesson.go(x,y,action);
    let reached;
    for(let n=0;n<500&&!reached;n++){
      reached=lesson.step(.03,{x:0,y:0});
      const {x:px,y:py}=lesson.actor;
      if(py>220&&py<498)assert.ok(lesson.desks.every(d=>Math.abs(px-d.x)>=70),[px,py]);
    }
    assert.equal(reached,action);
    assert.equal(lesson.actor.x,x);
    assert.equal(lesson.actor.y,y);
  }
});

test('manual walking stops at the desks, and cancels every leg of an assisted walk', () => {
  const lesson=JohokuHall.study('高2I組');
  lesson.actor.x=lesson.desks[2].x;
  for(let n=0;n<25;n++)lesson.step(.04,{x:0,y:1});
  assert.ok(lesson.actor.y<=245);
  lesson.go(140,522,'far');
  lesson.step(.04,{x:0,y:0});
  lesson.step(.04,{x:-1,y:0});
  const {x,y}=lesson.actor;
  for(let n=0;n<300;n++)assert.equal(lesson.step(.045,{x:0,y:0}),undefined);
  assert.equal(lesson.actor.x,x);
  assert.equal(lesson.actor.y,y);
});

test('tapping a desk finishes the turn even when the last step is a fraction short of its aisle',()=>{
  const room=H.study('中2E組');
  for(const [start,desk,edge] of [[632-1e-12,562,632],[652+1e-12,721,652]]){
    for(const y of [214,504]){
      Object.assign(room.actor,{x:start,y});
      room.go(desk,326,'seat');
      let arrived;
      for(let i=0;i<240&&!arrived;i++){
        arrived=room.step(1/120,{x:0,y:0});
        if(room.actor.y>214&&room.actor.y<504)assert.equal(room.actor.x,edge);
      }
      assert.equal(arrived,'seat');
      assert.equal(room.actor.y,326,'a corner is not the destination');
    }
  }
});

test('taps on outer desks stop beside the seats even when the wall is closest',()=>{
  const lesson=JohokuHall.study('中1A組');
  for(const x of [0,960,67,895]){
    lesson.go(x,376,'seat');
    let arrived;
    for(let i=0;i<500&&!arrived;i++)arrived=lesson.step(.03,{x:0,y:0});
    assert.equal(arrived,'seat');
    assert.equal(lesson.actor.y,376);
    assert.ok(x<480?lesson.actor.x>116:lesson.actor.x<844,'do not route through a wall');
    assert.ok(lesson.desks.every(d=>Math.abs(d.x-lesson.actor.x)>=70));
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
