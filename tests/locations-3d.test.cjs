const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['three.min','world-3d','route','school','campus','walk','hallway','plateau-data','locations-3d'])require('../'+file+'.js');
const L=JohokuLocations3D;
const close=(a,b)=>assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-7,JSON.stringify([a,b]));
test('an arriving pupil finishes the measured commute at the same gate where the outdoor walk begins',()=>{
  close(L.street(JohokuRoute.at(JohokuRoute.length)),L.ground(JohokuWalk.spots.find(p=>p.id==='gate')));
  for(const {m} of JohokuRoute.stops)close(L.road(L.street(JohokuRoute.at(m))),JohokuRoute.at(m));
  const left=L.ground(JohokuCampus.site.courts.soccer);
  assert.ok(left.x<L.ground(JohokuCampus.site.courts.rugby).x);
  const steps=JohokuCampus.site.steps;
  assert.equal(L.lift({x:266,y:steps.y}),0);
  assert.ok(L.lift({x:266,y:239})>3);
});
test('ordinary, select and high-entry classrooms meet their door on every wall at one scale',()=>{
  const orientations=new Set();
  for(const room of JohokuCampus.classrooms){
    const hall=JohokuHall.create(room.label);
    const door=hall.doors.find(d=>d.label===room.label);
    const area=L.classroom(door);orientations.add(area.yaw);
    close(area.to({x:158,y:568}),L.hall(door));
    if(door.dy===-1)assert.equal(area.yaw,0,'no 180 degree spin from the long corridor');
    const a=area.to({x:158,y:568-L.roomScale});
    close(a,{x:door.x/75+door.dx,y:door.y/75+door.dy});
    for(const d of JohokuHall.study(room.label).desks)close(area.from(area.to(d)),d);
  }
  assert.ok(orientations.size>=3);
});
test('pitch encounters use real metre distances and do not move the pupil or the opponents',()=>{
  const p=L.pitch;
  for(const a of [{x:302,y:148},{x:291,y:154},{x:290,y:156}]){
    assert.ok(p.near(a));
    const round={};
    assert.ok(p.sync(round,p.locate(a)));
    close(round,a);
  }
  const a=L.pitchToWorld({x:480,y:332}),b=L.pitchToWorld({x:542,y:332});
  assert.ok(Math.abs(b.x-a.x-1)<.2);
  close(L.worldToPitch(a),{x:480,y:332});
});
test('a campus roof uses the actual outline and courtyard, leaving the playable passage open',()=>{
  const {outline,holes}=L.roof();
  assert.equal(outline.length,JohokuPlateau.school.outline.length);
  assert.equal(holes[0].length,JohokuPlateau.school.holes[0].length);
  assert.ok(holes[0].length>15);
});

test('a held direction across the first rugby tackle keeps the same screen bearing',()=>{
  const cam=JohokuWorld3D.camera(1280,800,{x:0,y:0});
  const start={x:480,y:332},world=L.pitchToWorld(start),a=cam.project(world.x,world.y);
  for(const [x,y] of [[0,1],[-1,0],[1,-1],[0,0]]){
    const v=L.pitch.direction(x,y);
    assert.ok(Math.abs(Math.hypot(v.x,v.y)-(x||y?1:0))<1e-6);
    const to=L.pitchToWorld({x:start.x+v.x*200,y:start.y+v.y*200});
    const b=cam.project(to.x,to.y);
    assert.ok(Math.abs((b.x-a.x)*y-(b.y-a.y)*x)<1e-6);
    if(x||y)assert.ok((b.x-a.x)*x+(b.y-a.y)*y>0);
  }
});
