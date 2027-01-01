const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const f of ['three.min','route','school','campus','walk','hallway','locations-3d','world-3d','rooms-3d','encounters','scene-3d'])require('../'+f+'.js');
const V=JohokuScene3D,L=JohokuLocations3D,H=JohokuHall;
function roundTrip(v,a){
  const q=v.to(a),b=v.from(q);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-5,JSON.stringify([a,b]));
}
test('walking and fighting transform the same ground, at every door orientation',()=>{
  for(const label of ['中1A組','高2E組','高1A組','高3I組']){
    const hall=H.create(label),inside=H.study(label);
    const v=V.space({view:'study',inside,hall});
    roundTrip(v,inside.actor);roundTrip(v,{x:336,y:283});
    const battle=V.space({view:'study',inside,hall,fight:{player:inside.actor}});
    assert.deepEqual(battle.to(inside.actor),v.to(inside.actor));
    assert.equal(battle.turn,v.turn);
    const passage=V.space({view:'corridor',hall});
    assert.deepEqual(v.to({x:158,y:568}),passage.to(hall.near));
  }
});
test('gate, pitch and street encounter use the same metres and never recenter the player at battle start',()=>{
  const p=JohokuSchool.fresh();
  Object.assign(p,{m:JohokuRoute.length,side:0,direction:1});
  const road=V.space({view:'road',p});
  const trip=JohokuWalk.create();
  const walk=V.space({view:'walk',trip});
  const r=road.to(JohokuRoute.position(p)),w=walk.to(trip.actor);
  assert.ok(Math.hypot(r.x-w.x,r.y-w.y)<1e-6);
  p.m=418;
  const encounter=JohokuEncounters.road(p);
  const street=V.space({view:'road',p,encounter});
  roundTrip(street,encounter.actor);
  assert.deepEqual(street.to(encounter.actor),road.to(JohokuRoute.position(p)));
  const field=V.space({view:'walk',trip,fight:{player:{x:374,y:458}}});
  roundTrip(field,{x:312,y:480});
  const loc=field.to({x:374,y:458});
  L.pitch.sync(trip.actor,{x:374,y:458});
  assert.ok(Math.abs(walk.to(trip.actor).y-loc.y)<1e-6);
});
test('the same rugby teacher and name stay at the gate on approach, arrival and dismissal',t=>{
  require('../campus-3d.js');
  const W=JohokuWorld3D,display=W.display,people=[],labels=[],campuses=new Set();
  t.after(()=>{W.display=display;});
  W.display=()=>({
    start(w,h,p,turn,span){people.length=labels.length=0;return W.camera(w,h,p,span,turn);},
    person(a){people.push(a);},layer(id){if(id.startsWith('campus-'))campuses.add(id);},render(){}
  });
  const screen=V.create({getContext:()=>({}),addEventListener(){}});
  const ctx=new Proxy({canvas:{width:960},measureText:()=>({width:42}),fillText(s){labels.push(s);}},
    {get:(o,k)=>o[k]||(()=>{})});
  const p={...JohokuSchool.fresh(),face:3,m:JohokuRoute.length-3,threat:null};
  const trip=JohokuWalk.create(),gate=L.ground(trip.actor);
  let post;
  for(const [now,view,direction] of [[0,'road',1],[1,'walk',1],[3,'walk',1],[4,'road',-1],[6,'road',-1]]){
    p.direction=direction;p.charred=now>2;p.year=now<6?5:6;
    assert.ok(screen.uses(view));
    screen.draw(ctx,960,640,{view,p,now,trip:view==='walk'?trip:null,hero:{dir:0},rivals:[],crowd:{people:[]}});
    const teachers=people.filter(a=>a.kind==='teacher');
    assert.equal(people.find(a=>a.kind==='hero').face,p.face,'same face on the street and in the forecourt');
    assert.equal(teachers.length,1);
    const [{x,y,coach}]=teachers;
    assert.equal(coach,'turf');
    assert.ok(labels.includes('肉'));
    assert.ok(Math.hypot(gate.x-x,gate.y-y)<3,'must be standing next to the opening');
    post??={x,y};
    assert.deepEqual({x,y},post,'the camera turns, the teacher does not teleport');
  }
  assert.equal(campuses.size,3,'a cached wreck must not hide the new bonnet on the next school year’s approach');
});

test('no WebGL 2 keeps the original renderer available, without retrying the lost context every frame',()=>{
  let count=0;
  const canvas={getContext:()=>{count++;return null;},addEventListener(){},style:{}};
  const scene=V.create(canvas);
  assert.equal(scene.uses('title'),false);
  assert.equal(count,0);
  for(let i=0;i<4;i++)assert.equal(scene.uses('walk'),false);
  assert.equal(count,1);
});

test('choosing 2D releases the old 3D room and its drawing buffer, without disabling 3D for the next visit',()=>{
  const canvas={width:1280,height:800,addEventListener(){},getContext:()=>({})};
  const previous=JohokuWorld3D.display;
  let allocated=0,freed=0;
  JohokuWorld3D.display=()=>{allocated++;return {dispose:()=>freed++};};
  try{
    const scene=V.create(canvas,true);
    assert.equal(scene.uses('road'),false);
    assert.equal(allocated,0);
    for(let round=1;round<=2;round++){
      scene.select('auto');
      assert.ok(scene.uses('study'));
      scene.uses('title');
      assert.equal(allocated,round);
      assert.equal(freed,round-1,'a quick visit to the title may reuse the same 3D scene');
      scene.select('classic');
      assert.equal(freed,round);
      assert.ok(canvas.width*canvas.height<=1);
      assert.equal(scene.uses('study'),false);
      scene.select('classic');
      assert.equal(freed,round);
    }
  }finally{JohokuWorld3D.display=previous;}
});

test('losing WebGL reports a fallback once and restoring it lets the shell resize in place',()=>{
  const events={},changes=[];
  const canvas={addEventListener:(name,fn)=>events[name]=fn,getContext:()=>({})};
  const previous=JohokuWorld3D.display;
  let freed=0;
  JohokuWorld3D.display=()=>({dispose:()=>freed++});
  try{
    const scene=V.create(canvas,false,lost=>changes.push(lost));
    assert.ok(scene.uses('study'));
    let recoverable=false;
    events.webglcontextlost({preventDefault(){recoverable=true;}});
    assert.ok(recoverable);
    assert.equal(scene.uses('study'),false);
    assert.ok(canvas.hidden);
    events.webglcontextrestored();
    assert.deepEqual(changes,[true,false]);
    assert.equal(freed,1);
    assert.ok(scene.uses('study'));
    assert.equal(canvas.hidden,false);
  }finally{JohokuWorld3D.display=previous;}
});

test('the auditorium floor begins at its real west door on the forecourt, with the stage inside',()=>{
  const inside=JohokuRooms3D.visit('hall');
  const area=V.space({view:'study',inside});
  const portal=JohokuWalk.fixtures.doors.find(d=>d.id==='hall');
  const a=area.to({x:802,y:148});
  assert.ok(Math.abs(a.x-portal.x*L.unit)<1e-6&&Math.abs(a.y-portal.y*L.unit)<1e-6);
  const b=area.to({x:802,y:148+L.roomScale});
  assert.ok(Math.abs(b.x-a.x-1)<1e-6&&Math.abs(b.y-a.y)<1e-6);
  roundTrip(area,inside.actor);
});

test('running past a door does not replace a visible classroom or its occupants when the entry prompt goes away',t=>{
  const W=JohokuWorld3D,display=W.display,people=[],layers=[],labels=[];
  let hallSelection;
  t.after(()=>{W.display=display;});
  W.display=()=>({
    start(w,h,p,turn,span){people.length=layers.length=0;return W.camera(w,h,p,span,turn);},
    person(a){people.push(a);},layer(id,build,selection){
      layers.push(id);
      if(id.startsWith('hall-'))hallSelection=selection;
    },render(){}
  });
  const screen=V.create({getContext:()=>({}),addEventListener(){}});
  assert.ok(screen.uses('corridor'));
  const ctx=new Proxy({canvas:{width:1280},measureText:()=>({width:50}),fillText:text=>labels.push(text)},{get:(o,k)=>o[k]||(()=>{})});
  const hall=H.create('中1C組'),source=hall.actor.x;
  const draw=x=>{
    hall.actor.x=source+x;
    screen.draw(ctx,1280,800,{hall,view:'corridor',p:JohokuSchool.fresh(),now:2});
    assert.equal(new Set(people.map(a=>a.key)).size,people.length);
    assert.ok(layers.some(key=>key.startsWith('room/classroom/中1C組/')));
    return people.filter(a=>a.key.startsWith('seat:中1C組:')).map(a=>[a.key,a.x,a.y]);
  };
  const before=draw(0);
  assert.equal(before.length,4);
  for(const x of [101,104,250,440,104,101,0])assert.deepEqual(draw(x),before);
  // The camera sees the teaching face of the right-hand board both
  // from this corridor and after stepping through the sliding door.
  const inside=H.study('中1C組');
  for(const view of ['corridor','study']){
    screen.draw(ctx,1280,800,{hall,inside,view,p:JohokuSchool.fresh(),now:4});
    const front=screen.project({x:300,y:300}),back=screen.project({x:500,y:300});
    assert.ok(front.x<back.x&&front.y>back.y);
  }
  inside.armed=true;
  screen.draw(ctx,1280,800,{hall,inside,view:'study',p:JohokuSchool.fresh(),now:5});
  const door=screen.project(inside.entry.door,.18);
  assert.ok(screen.point(door.x,door.y).door,'the classroom door still takes taps');
  assert.ok(labels.includes('廊下へ')&&!labels.includes('黒板消し'),'a legacy trap flag never replaces the exit label');
  const pupil=screen.project(inside.actor);
  assert.ok(Math.abs(pupil.x-640)<128&&Math.abs(pupil.y-456)<128,JSON.stringify(pupil));
  assert.equal(hallSelection,inside.label);
  // A scuffle starting by the door must not change this viewpoint.
  const combat=globalThis.JohokuCombat3D;
  t.after(()=>{if(combat)globalThis.JohokuCombat3D=combat;else delete globalThis.JohokuCombat3D;});
  globalThis.JohokuCombat3D={draw(){}};
  screen.draw(ctx,1280,800,{hall,inside,view:'study',p:JohokuSchool.fresh(),now:5.1,fight:{player:inside.actor}});
  const onEntry=screen.project(inside.actor);
  assert.ok(Math.hypot(onEntry.x-pupil.x,onEntry.y-pupil.y)<.01);
  // An outdoor dojo never has a door on a previously visited classroom floor.
  const mat=H.study('柔道場','judoMatch');
  screen.draw(ctx,1280,800,{hall,inside:mat,view:'study',p:JohokuSchool.fresh(),now:6,fight:{player:mat.actor}});
  assert.ok(!layers.some(key=>key.startsWith('hall-')),'no previous hallway through the dojo wall');
});

test('the Shorinji practice mat still opens onto the physical 高2D組 doorway',()=>{
  const hall=H.create('高2D組');
  const team=JohokuSchool.martial.shorinji;
  const inside=H.study(team.label,'shorinjiMatch');
  const match=V.space({view:'study',inside,hall});
  assert.equal(match.door?.label,hall.near.label,'the map cannot index a room by its floor and classroom combined');
});
