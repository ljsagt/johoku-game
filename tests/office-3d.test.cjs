const {test}=require('node:test');
const assert=require('node:assert/strict');
globalThis.window=globalThis;
for(const file of ['three.min','world-3d','people','people-3d','school','office','office-3d'])require('../'+file+'.js');

const visit=JohokuOffice.create();
visit.actor.y=-visit.length;visit.enter();
const {seats}=visit;
function setup(t){
  const signs=[];
  const gradient=()=>({addColorStop(){}});
  const g=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient,
    fillText(value){signs.push(value);}}, {get:(obj,k)=>obj[k]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>g}),getElementById:()=>null};
  const view=JohokuOffice3D.create(),p={name:'北野',year:6,face:2,tidy:true};
  let scene,camera;
  const renderer={render(world,cam){
    scene=world;camera=cam;scene.updateMatrixWorld();camera.updateMatrixWorld();
  }};
  t.after(()=>{view.dispose();delete globalThis.document;});
  function frame(inside,y=0,x=0,time=1,w=1280,h=720,dread=0,marked=false){
    const actor={x,y,dir:-Math.PI/2,phase:1,moving:false};
    view.draw(renderer,{inside,actor,seats:inside?seats:[],length:inside?7:10,time,dread,marked},p,w,h);
    const models=scene.children.filter(m=>m.isSkinnedMesh&&m.visible);
    return {scene,camera,models,project:(x,y,z)=>new THREE.Vector3(x,y,z).project(camera)};
  }
  return {frame,signs};
}

test('the perspective stays behind the pupil and keeps the door and the final desk visible on wide and tall phones',t=>{
  const {frame,signs}=setup(t);
  for(const [w,h] of [[1280,720],[844,390],[390,844],[768,1024]]){
    for(const inside of [false,true])for(const step of [0,.5,1])for(const x of (inside?[-1.1,0,1.1]:[-.93,0,.93])){
      const y=-step*(inside?7:10);
      const {camera,project,models}=frame(inside,y,x,1,w,h);
      assert.ok(camera.isPerspectiveCamera&&camera.position.z>y&&camera.position.y<2.6);
      assert.equal(camera.aspect,w/h);
      assert.equal(models.length,inside?9:1,'the teachers stay on the far side of the door');
      const pupil=project(x,1.54,y),goal=inside?project(0,1.45,-8.35):project(0,2.38,-10.7);
      for(const point of [pupil,goal])assert.ok(Math.abs(point.x)<.93&&Math.abs(point.y)<.97&&point.z<1,
        JSON.stringify({w,h,inside,x,y,point}));
    }
  }
  assert.ok(signs.includes('体育科教員室'));
});

test('each seated teacher has a desk directly under him and the shader, light and model resources stay local',t=>{
  const {frame,signs}=setup(t);
  const {scene,models}=frame(true);
  assert.ok(scene.fog);
  assert.ok(signs.includes('北野'),'the attendance book already contains the name chosen at admission');
  const desks=[],lamps=[];
  scene.traverse(m=>{
    if(m.geometry?.attributes.finishUV)desks.push(m);
    if(m.isPointLight)lamps.push(m);
    if(m.geometry)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
  });
  for(const {x,y} of seats){
    assert.ok(models.some(m=>Math.abs(m.position.x-x)<.01&&Math.abs(m.position.z-y)<.01));
    const ray=new THREE.Raycaster(new THREE.Vector3(x,.8,y),new THREE.Vector3(0,-1,0));
    const top=ray.intersectObjects(desks,false)[0]?.point.y;
    assert.ok(Math.abs(top-.76)<.001,'desk top at '+x+', '+y);
  }
  for(const {coach,x,y,dir} of seats){
    assert.ok(signs.includes(JohokuSchool.teachers[coach]));
    const behind=new THREE.Vector3(x-Math.cos(dir),.61,y-Math.sin(dir));
    const ray=new THREE.Raycaster(behind,new THREE.Vector3(0,-1,0));
    const seat=ray.intersectObjects(desks,false)[0]?.point.y;
    assert.ok(seat>.36&&seat<.5,'an empty chair stays behind '+coach);
  }
  const glow=lamps.map(light=>light.intensity);
  const next=frame(true,-2,.2,2);
  assert.ok(lamps.some((light,i)=>Math.abs(light.intensity-glow[i])>.01),'the fluorescent glow drifts');
  assert.ok(next.models.every(m=>models.includes(m)),'walking reuses the same teachers');
  let freed=0;
  for(const m of desks)m.geometry.addEventListener('dispose',()=>freed++);
  frame(false);
  assert.equal(freed,desks.length,'release the desks when backing out');
});

test('the passage and staffroom have missing ceiling panels, a loose fitting and layers of paper seals',t=>{
  const {frame,signs}=setup(t);
  for(const inside of [false,true]){
    const {scene}=frame(inside),masonry=[];
    scene.traverse(m=>{if(m.geometry?.attributes.finishUV)masonry.push(m);});
    const ceiling=x=>new THREE.Raycaster(new THREE.Vector3(x,2,-3.27),new THREE.Vector3(0,1,0))
      .intersectObjects(masonry,false)[0]?.point.y;
    assert.ok(ceiling(.33)>3.15&&ceiling(-1.1)<3,'a ragged hole reveals the space above the remaining tiles');
    const fixture=scene.getObjectByName('broken-fixture');
    assert.ok(Math.abs(fixture.rotation.z)>.1,'one end hangs lower than the other');
    const seals=scene.getObjectByName('paper-seals');
    assert.ok(signs.includes('封')&&seals.isMesh&&seals.material.map,'the seals share one textured mesh');
    const bounds=new THREE.Box3().setFromObject(seals);
    assert.ok(bounds.min.z<-10&&bounds.max.z>-3&&bounds.min.x<-1&&bounds.max.x>1,
      'seals follow walls along the path as well as the door and blackboard');
  }
});

test('shadows approach with dread and remain changed on the return trip without rebuilding the room',t=>{
  const {frame,signs}=setup(t);
  for(const inside of [false,true]){
    const enter=(dread,marked)=>frame(inside,-4,0,3,1000,700,dread,marked);
    const {scene,models}=enter(0,false);
    const shadow=scene.getObjectByName('watcher'),returning=scene.getObjectByName('marked-seals');
    assert.ok(shadow&&returning&&!returning.visible);
    const before=shadow.material.opacity;
    enter(1,false);
    assert.ok(shadow.material.opacity>before+.2,'the shadow becomes legible without moving the camera');
    const back=enter(0,true);
    assert.ok(returning.visible&&shadow.material.opacity>before+.2);
    assert.ok(signs.includes('北')&&signs.includes('野'),'the pupil’s name is written vertically on a seal');
    assert.ok(back.models.every(m=>models.includes(m)));
    assert.equal(scene.getObjectByName('watcher'),shadow);
    enter(0,false);
    assert.equal(returning.visible,false,'a fresh visit has no trace of opening the roll book');
  }
});

test('the wired glass is empty on first reaching it and occupied on the way back',t=>{
  const {frame}=setup(t);
  const door=JohokuOffice.create();
  const through=()=>frame(door.inside,door.actor.y,0,2,390,844,door.dread,door.marked)
    .scene.getObjectByName('watcher').material.opacity;
  door.actor.y=-4.1;
  assert.ok(through()>.5);
  door.actor.y=-10;
  assert.ok(through()<.03);
  door.enter();door.actor.y=-7;door.closeBook();door.actor.y=0;door.step(.01,0,1,()=>{});
  assert.ok(through()>.5);
});

test('a pupil hugging the right wall never disappears behind an open locker door',t=>{
  const {frame}=setup(t);
  const masonry=[];
  frame(false).scene.traverse(m=>{if(m.geometry?.attributes.finishUV)masonry.push(m);});
  for(const [w,h] of [[1120,660],[390,844]])for(const y of [-3.2,-3.8,-4.2,-4.7,-5.1]){
    const {camera}=frame(false,y,.93,1,w,h);
    for(const level of [1.55,1.23]){
      const sight=new THREE.Vector3(.93,level,y).sub(camera.position);
      const ray=new THREE.Raycaster(camera.position,sight.clone().normalize(),0,sight.length());
      assert.equal(ray.intersectObjects(masonry,false).length,0);
    }
  }
});
