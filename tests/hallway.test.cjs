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

test('the lesson needs the exact classroom, including the second visit to the 高2C組 blackboard', () => {
  const actual=S.stages.flat().filter(s=>s.room).map(s=>s.room);
  assert.deepEqual(actual,['中1A組','中3F組','高2C組','高2C組','高3I組']);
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
        if(floor<2||floor>(r.wing==='junior'?3:5)){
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

test('the computer room is the door between staircase A and 高3H組, with no new homeroom', () => {
  const h=JohokuHall.create('高3I組');
  assert.deepEqual(h.doors.map(d=>d.label),['Ａ階段','ＰＣルーム','高3H組','高3I組','Ｂ階段']);
  assert.equal(h.doors[1].link,'computer');
  assert.equal(JohokuHall.create('中1A組').approach('別室',true),false);
});

test('a tap from either side of the desks reaches the board and exit without crossing a desk', () => {
  const lesson=JohokuHall.study('中1B組');
  for (const [x,y,action] of [[790,520,'back'],[94,379,'left'],[862,375,'right'],[477,412,'middle'],
    [475,173,'board'],[216,193,'front'],[263,516,'rear'],[810,173,'exit']]){
    lesson.go(x,y,action);
    let reached;
    for(let n=0;n<500&&!reached;n++){
      reached=lesson.step(.03,{x:0,y:0});
      const {x:px,y:py}=lesson.actor;
      assert.ok(!(py>245&&py<495&&((px>151&&px<369)||(px>591&&px<809))),[px,py]);
    }
    assert.equal(reached,action);
    assert.equal(lesson.actor.x,x);
    assert.equal(lesson.actor.y,y);
  }
});

test('manual walking stops at the desks, and cancels every leg of an assisted walk', () => {
  const lesson=JohokuHall.study('高2I組');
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

test('after school the 選抜クラス has more pupils reading and more of them wear glasses', () => {
  const students=label=>JohokuHall.study(label).desks.filter(d=>d.tile>=4);
  const ordinary=students('中3B組'), selected=students('中3F組');
  const glasses=a=>a.filter(d=>d.tile===5||d.tile===6).length;
  assert.ok(selected.length>ordinary.length);
  assert.ok(glasses(selected)/selected.length>glasses(ordinary)/ordinary.length);
  assert.deepEqual(students('中3F組'),selected,'leaving the room should not move every classmate');
});
