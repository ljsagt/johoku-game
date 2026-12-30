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
test('no WebGL 2 keeps the original renderer available, without retrying the lost context every frame',()=>{
  let count=0;
  const canvas={getContext:()=>{count++;return null;},addEventListener(){},style:{}};
  const scene=V.create(canvas);
  assert.equal(scene.uses('title'),false);
  assert.equal(count,0);
  for(let i=0;i<4;i++)assert.equal(scene.uses('walk'),false);
  assert.equal(count,1);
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
