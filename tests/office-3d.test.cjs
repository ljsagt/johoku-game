const {test}=require('node:test');
const assert=require('node:assert/strict');
globalThis.window=globalThis;
require('../three.min.js');
// Exercise the real display and combat pipeline with just the GPU stubbed out.
globalThis.THREE={...THREE};
for(const file of ['world-3d','people','people-3d','school','office','office-3d','route','campus','walk',
  'hallway','locations-3d','rooms-3d','combat-3d','scene-3d'])require('../'+file+'.js');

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
  function frame(inside,y=0,x=0,time=1,w=1280,h=720,dread=0,marked=false,rise=0){
    const actor={x,y,dir:-Math.PI/2,phase:1,moving:false};
    view.draw(renderer,{inside,actor,seats:inside?seats:[],length:inside?7:10,time,dread,marked,rise},p,w,h);
    const models=scene.children.filter(m=>m.isSkinnedMesh&&m.visible);
    return {scene,camera,models,project:(x,y,z)=>new THREE.Vector3(x,y,z).project(camera)};
  }
  return {frame,signs,g,p};
}

function duel(t){
  const {signs,g,p}=setup(t),events={};
  const renderer=THREE.WebGLRenderer;
  let scene,camera;
  THREE.WebGLRenderer=class{
    shadowMap={};
    setSize(){}
    dispose(){}
    render(world,cam){
      scene=world;camera=cam;scene.updateMatrixWorld();camera.updateMatrixWorld();
    }
  };
  const screen=JohokuScene3D.create({getContext:()=>({}),addEventListener:(name,fn)=>events[name]=fn});
  t.after(()=>{screen.select('classic');THREE.WebGLRenderer=renderer;});
  const player={x:480,y:440},boss={x:565,y:198,resolve:180,max:180,slot:0};
  const people=[{actor:player,appearance:{kind:'hero',year:6,pose:'guard',dir:-1.24}},
    {actor:boss,appearance:{kind:'teacher',coach:'turf',pose:'guard',dir:1.9},chief:true}];
  const fight={player,frame:{leader:'肉',people,time:1,effects:[],loot:[],shots:[]}};
  const encounter={office:true,...JohokuOffice.floor};
  const office=JohokuOffice.create();
  office.actor.y=-office.length;office.enter();office.actor.y=-2;
  function frame(battle,w=1280,h=720){
    assert.ok(screen.uses('office'));
    g.canvas={width:w,height:h};
    screen.draw(g,w,h,{view:'office',office,p,now:2,...(battle?{encounter,fight}:{})});
    const models=scene.children.filter(m=>m.isSkinnedMesh&&m.visible);
    return {scene,camera,models};
  }
  return {screen,frame,signs,player,boss,encounter,events,office,fight};
}

test('the altered school rules fill the front wall and both rows train only during the office battle',t=>{
  const getSeat=t.mock.method(JohokuOffice.floor,'teacher');
  const {frame,signs,office,fight}=duel(t);
  const read=battle=>{
    getSeat.mock.resetCalls();
    const {scene}=frame(battle);
    const flag=scene.getObjectByName('office-banner');
    assert.ok(flag?.material.map&&flag.geometry.parameters.width>5,'a wide fabric banner belongs to the room');
    assert.ok(flag.position.z<-9&&flag.position.y>2);
    return getSeat.mock.calls.map(c=>c.result).filter(a=>a.workout).map(a=>a.rep);
  };
  assert.deepEqual(read(false),[]);
  assert.deepEqual(signs.filter(s=>['体','ばつ','服従','筋トレ'].includes(s)),['体','ばつ','服従','筋トレ']);
  assert.deepEqual(signs.filter(s=>['着実','自主','勤勉'].includes(s)),['着実','自主','勤勉']);
  const first=read(true);
  assert.equal(first.length,5);
  fight.frame.time+=.48;
  assert.notDeepEqual(first,read(true),'sample the duel clock even if the wall clock stays still');
  office.result={};
  assert.deepEqual(read(true),[]);
});

test('during the final approach the desks move with their seated teachers and 肉 steps out before the cut',t=>{
  const {frame}=setup(t);
  const row=rise=>frame(true,-1-rise,0,1,1280,720,0,false,rise);
  const start=row(0),desk=seats[0];
  const mentor=start.models.find(m=>m.position.x===desk.x&&m.position.z===desk.y);
  const meshes=[];
  start.scene.traverseVisible(m=>{if(m.geometry?.attributes.finishUV)meshes.push(m);});
  const top=x=>new THREE.Raycaster(new THREE.Vector3(x,.8,desk.y),new THREE.Vector3(0,-1,0))
    .intersectObjects(meshes,false)[0]?.object;
  const table=top(desk.x);
  for(const rise of [.3,.66,1,0]){
    const {models,camera}=row(rise),x=desk.x-.59*rise;
    assert.ok(camera.isPerspectiveCamera&&models.length===7);
    assert.ok(Math.abs(mentor.position.x-x)<.001&&top(x)===table,'the same desk follows the model');
    assert.ok(Math.abs(table.position.x+.59*rise)<.001);
    if(rise===1)assert.ok(models.some(m=>Math.hypot(m.position.x-.85,m.position.z+6.84)<.001));
  }
});

test('opening speech and the longest attack dock leave both ends of the duel tappable',t=>{
  const {screen,frame,office}=duel(t);
  for(const [w,h,top,bottom] of [[1060,596,.26,.76],[524,787,.34,.60],[931,525,.2,.62],[550,1190,.23,.76]]){
    office.hud={top,bottom};frame(true,w,h);
    assert.ok(screen.project({x:480,y:540}).y<=bottom*h+.01,'nearest feet clear the dock');
    assert.ok(screen.project({x:565,y:198},2.11).y-25>=top*h-.01,'speech clears the name and HP bar');
  }
});

test('a short landscape view keeps the entire banner in frame along with the closest playable point',t=>{
  const {frame,office,screen}=duel(t);
  const w=1060,h=525;
  office.hud={top:.1,bottom:.68};
  const {scene,camera}=frame(true,w,h);
  const banner=scene.getObjectByName('office-banner');
  const seals=scene.getObjectByName('paper-seals').geometry.getAttribute('position');
  for(let i=0;i<seals.count;i++){
    if(Math.abs(seals.getX(i))<2.8&&seals.getY(i)>1.55&&seals.getZ(i)<-9.5)
      assert.ok(seals.getZ(i)<banner.position.z,'loose seals must hang behind the crossed-out rules');
  }
  const upper=banner.position.clone();
  upper.y+=banner.geometry.parameters.height/2;
  assert.ok((1-upper.project(camera).y)*h/2>=5,'leave a margin above the gold rail');
  assert.ok(screen.project({x:480,y:540}).y<=office.hud.bottom*h+.01,'the player stays clear of the dock');
});

test('the final objective highlights the office door without an automatic itinerary',t=>{
  const {g,p}=setup(t),world=JohokuWorld3D,display=world.display;
  t.after(()=>{world.display=display;});
  world.display=()=>({start:(w,h,p,turn,span)=>world.camera(w,h,p,span,turn),layer(){},person(){},render(){}});
  const view=JohokuScene3D.create({getContext:()=>({}),addEventListener(){}});
  const hall=JohokuHall.fromEntrance('common','office'),labels=[];
  g.canvas={width:1000};g.measureText=()=>({width:100});
  g.fillText=text=>{if(text===JohokuHall.staffroom.label)labels.push(g.fillStyle);};
  view.uses('corridor');
  for(const stage of [1,2,3])view.draw(g,1000,650,{p:{...JohokuSchool.fresh(),...p,stage},view:'corridor',hall,now:1});
  assert.deepEqual(labels,['#91e3ba','#91e3ba','#ffdc8c']);
});

test('when 肉 leaves his desk the same room opens overhead, with a clear aisle between five seated witnesses',t=>{
  const {screen,frame,signs,player,boss,encounter}=duel(t);
  const before=frame(false),shadow=before.scene.getObjectByName('watcher');
  assert.ok(before.camera.isPerspectiveCamera);
  assert.deepEqual(screen.point(123,254),{x:123,y:254},'a tap still advances through the doorway');
  const {scene,models,camera}=frame(true);
  assert.ok(camera.isOrthographicCamera&&camera.position.y>10);
  assert.equal(scene.getObjectByName('watcher'),shadow,'the walk and fight share the stained blackboard');
  assert.equal(models.length,7,'the coach and pupil each appear once');
  const at=({x,y})=>models.find(m=>Math.hypot(m.position.x-x,m.position.z-y)<.01);
  assert.ok(at(encounter.toOffice(player))&&at(encounter.toOffice(boss)));
  const desks=[];
  scene.traverseVisible(m=>{if(m.geometry?.attributes.finishUV)desks.push(m);});
  for(const seat of seats){
    const {x,y}=JohokuOffice.floor.desk(seat);
    const coach=at({x,y});
    if(seat.coach==='turf')assert.equal(coach,undefined);
    else assert.ok(before.models.includes(coach),'keep '+seat.coach+' on his own desk');
    const ray=new THREE.Raycaster(new THREE.Vector3(x,.8,y),new THREE.Vector3(0,-1,0));
    assert.ok(Math.abs(ray.intersectObjects(desks,false)[0]?.point.y-.76)<.001,seat.coach);
  }
  assert.ok(signs.includes('17 ＋ 6 ＝ 21')&&signs.includes('記 録 簿'));
  for(const x of [-2,0,2])for(const z of [-7.14,-5.5,-4.25,-2,0]){
    const sight=new THREE.Raycaster(new THREE.Vector3(x,.1,z),camera.getWorldDirection(new THREE.Vector3()).negate(),0,12);
    assert.equal(sight.intersectObjects(desks,false).length,0,'no desk, light or ceiling obscures '+x+', '+z);
  }
  assert.ok(frame(false).models.some(m=>m.position.x===2.25),'another visit restores the original seating');
});

test('the office duel uses live combat targets and reversible floor taps after rotation and context restoration',t=>{
  const {screen,frame,signs,boss,encounter,events}=duel(t);
  for(const [w,h] of [[1280,720],[390,844],[844,390],[320,480]]){
    const {camera}=frame(true,w,h);
    const picked=(a,z=0)=>{
      const {x,y}=screen.project(a,z),p=encounter.toOffice(a);
      const q=new THREE.Vector3(p.x,z,p.y).project(camera);
      assert.ok(Math.hypot(x-(1+q.x)*w/2,y-(1-q.y)*h/2)<.001,'combat overlay follows WebGL');
      assert.ok(x>0&&x<w&&y>0&&y<h,JSON.stringify({w,h,x,y}));
      return screen.point(x,y);
    };
    assert.deepEqual(picked(boss,.82),{x:boss.x,y:boss.y-23},'pick the standing coach, not the floor behind him');
    assert.ok(signs.includes('肉'),'the fight paints its leader label');
    assert.deepEqual(screen.point(0,0),{x:280,y:183},'a tap beyond the desks must leave a reachable destination');
    assert.deepEqual(screen.point(w,h),{x:680,y:540},'the near wall stops movement on a tall phone too');
    for(const a of [{x:280,y:183},{x:280,y:540},{x:680,y:540},{x:548,y:364}]){
      const b=picked(a);
      assert.ok(Math.hypot(b.x-a.x,b.y-a.y)<.001);
    }
    const u=screen.project({x:280,y:183}),v=screen.project({x:680,y:183});
    assert.ok(Math.abs(u.y-v.y)<.001&&u.x<v.x,'holding right walks horizontally');
    const down=screen.project({x:280,y:283});
    assert.ok(Math.abs((v.x-u.x)/4-(down.y-u.y))<.001,'a sidestep and a retreat cover equal screen distances');
    const chalk=new THREE.Vector3(-.51,1.36,-10.18).project(camera);
    assert.ok(chalk.y<1,'leave the 17 ＋ 6 ＝ 21 clue on screen');
    assert.ok(screen.project({x:480,y:540}).y<h*.8,'the exit end of the aisle stays above the controls');
    events.webglcontextlost({preventDefault(){}});
    assert.equal(screen.uses('office'),false);
    events.webglcontextrestored();
  }
});

test('the perspective stays behind the pupil and keeps the door and the final desk visible on wide and tall phones',t=>{
  const {frame,signs}=setup(t);
  for(const [w,h] of [[1280,720],[844,390],[390,844],[768,1024]]){
    for(const inside of [false,true])for(const step of [0,.5,1])for(const x of (inside?[-1.1,0,1.1]:[-.93,0,.93])){
      const y=-step*(inside?7:10);
      const {camera,project,models}=frame(inside,y,x,1,w,h);
      assert.ok(camera.isPerspectiveCamera&&camera.position.z>y&&camera.position.y<2.6);
      assert.equal(camera.aspect,w/h);
      assert.equal(models.length,inside?7:1,'the teachers stay on the far side of the door');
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
    assert.ok(!signs.includes(JohokuSchool.teachers[coach]),'the desks have no nameplates');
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
