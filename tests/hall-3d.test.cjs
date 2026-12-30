const test=require('node:test');
const assert=require('node:assert/strict');
for(const f of ['three.min','world-3d','route','school','campus','walk','hallway','locations-3d','hall-3d'])require('../'+f+'.js');

test('the extra classroom depth fits between neighbouring rooms, halls, stairs and links on every floor',()=>{
  const H=JohokuHall,L=JohokuLocations3D;
  assert.equal(L.roomDepth,8.4);
  for(const wing of ['junior','common','senior'])for(let n=1;n<=(wing==='senior'?5:3);n++){
    const h=H.create(H.floor(wing,n).label);
    const boxes=h.slabs.map(r=>({...L.hall(r),w:r.w/H.scale,d:r.d/H.scale,name:'廊下'}));
    for(const door of h.doors){
      const {dx,dy,link,label:name}=door;
      if(!link||H.services[link]){
        const {to}=L.classroom(door);
        const a=to({x:0,y:148}),b=to({x:960,y:568});
        const w=Math.abs(a.x-b.x),d=Math.abs(a.y-b.y);
        assert.ok(Math.abs(Math.min(w,d)-L.roomDepth)<.001,name);
        boxes.push({name,x:(a.x+b.x)/2,y:(a.y+b.y)/2,w,d});
      }else{
        const [width,length]=link==='stairs'?[2.38,3.74]:link==='exit'?[4.54,8.5]:[3.08,20];
        const center=H.inset(door,-length/2*H.scale);
        boxes.push({name,...L.hall(center),w:dx?length:width,d:dy?length:width});
      }
    }
    for(const [i,a] of boxes.entries())for(const b of boxes.slice(i+1)){
      assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2-.001||Math.abs(a.y-b.y)>=(a.d+b.d)/2-.001,
        [wing,n,a.name,b.name]);
    }
  }
});

test('all 45 room signs, entrances, stairs and service names are part of their own wall geometry',()=>{
  const labels=[];
  for(const wing of ['junior','common','senior'])for(let level=1;level<=(wing==='senior'?5:3);level++){
    const h=JohokuHall.create(JohokuHall.floor(wing,level).label);
    const signs=[];
    const world=new Proxy({}, {get:(_,key)=>(...args)=>{
      if(key==='local')return args[4]();
      if(key==='when'&&args[0](''))return args[1]();
      if(key==='sign')signs.push(args[5]);
      for(const n of args.flat(2))if(typeof n==='number')assert.ok(Number.isFinite(n),key+' geometry');
    }});
    JohokuHall3D.build(world,h);
    for(const d of h.doors){
      assert.ok(signs.includes(d.label),d.label);
      if(d.year)labels.push(d.label);
    }
  }
  assert.equal(new Set(labels).size,45);
});

test('a landing or connecting passage continues at floor height beyond each entrance and bridge',()=>{
  for(const wing of ['junior','common','senior'])for(const level of [1,2]){
    const h=JohokuHall.create(JohokuHall.floor(wing,level).label);
    const scene=new THREE.Scene(),world=JohokuWorld3D.builder();
    JohokuHall3D.build({...world,sign(){},shade(){},tree(){}},h);
    const built=world.finish(scene);
    scene.updateMatrixWorld();
    const ray=new THREE.Raycaster();
    ray.far=.36;
    for(const d of h.doors.filter(d=>['exit','bridge','atrium'].includes(d.link))){
      const to=JohokuHall.inset(d,-2.8*JohokuHall.scale);
      ray.set(new THREE.Vector3(to.x/75,.2,to.y/75),new THREE.Vector3(0,-1,0));
      assert.ok(ray.intersectObjects(built.root.children.filter(m=>m.visible)).length,[wing,level,d.label]);
    }
    built.dispose();
  }
});

test('entering a courtyard keeps the surrounding trees in place',()=>{
  for(const wing of ['junior','senior']){
    const h=JohokuHall.fromEntrance(wing);
    const door=h.doors.find(d=>d.link===wing);
    const scenery=open=>{
      const trees=[];
      const w=new Proxy({}, {get:(_,key)=>(...args)=>{
        if(key==='local')return args[4]();
        if(key==='when'&&args[0](open?.label||''))return args[1]();
        if(key==='tree')trees.push(args);
      }});
      JohokuHall3D.build(w,h);
      return trees;
    };
    assert.deepEqual(scenery(door),scenery(null),wing);
  }
});

test('the active room owns both side partitions so a neighbouring classroom cannot hide the outer desks',()=>{
  for(const label of ['中1D組','高1B組']){
    const h=JohokuHall.create(label),door=h.near;
    const {to}=JohokuLocations3D.classroom(door);
    for(const open of [false,true]){
      const scene=new THREE.Scene(),world=JohokuWorld3D.builder();
      JohokuHall3D.build({...world,sign(){},shade(){},tree(){}},h);
      const built=world.finish(scene);
      if(open)built.select(door.label);
      scene.updateMatrixWorld();
      for(const side of [-1,1]){
        const q=to({x:480+side*461,y:368});
        const ray=new THREE.Raycaster(new THREE.Vector3(q.x,1.54,q.y),
          new THREE.Vector3(-door.dy*side,0,door.dx*side),0,.4);
        assert.equal(ray.intersectObjects(built.root.children.filter(m=>m.visible)).length===0,open,[label,side]);
      }
      built.dispose();
    }
  }
});

test('opening a room removes the actual sliding panels across the full doorway, including the angled side halls',()=>{
  const T=THREE;
  for(const label of ['中1A組','中2E組','高1C組','高2E組','library','pool','nurse']){
    const service=JohokuHall.services[label];
    const h=JohokuHall.create(service?JohokuHall.floor(service.wing,service.floor).label:label);
    const d=service?h.doors.find(d=>d.link===label):h.near;
    for(const open of [false,true]){
      const scene=new T.Scene(),world=JohokuWorld3D.builder();
      const dry={...world,sign(){},shade(){},tree(){}};
      JohokuHall3D.build(dry,h);
      const built=world.finish(scene);
      if(open)built.select(d.label);
      const ray=new T.Raycaster();
      ray.far=.84;
      scene.updateMatrixWorld();
      for(const v of [-.69,0,.69]){
        ray.set(new T.Vector3(d.x/75-d.dx*.42+d.dy*v,1.31,d.y/75-d.dy*.42-d.dx*v),new T.Vector3(d.dx,0,d.dy));
        const hits=ray.intersectObjects(built.root.children.filter(m=>m.visible));
        assert.equal(hits.length===0,open,[label,v,open]);
      }
      // A second, partly overlapping hall wall used to cut straight through
      // the blackboard and cover the library sign on the replacement wall.
      if(open)for(const v of [-1.39,-2.2,-3.8,-6.72,-8.1,1.13]){
        ray.set(new T.Vector3(d.x/75-d.dx*.37+d.dy*v,1.61,d.y/75-d.dy*.37-d.dx*v),new T.Vector3(d.dx,0,d.dy));
        assert.equal(ray.intersectObjects(built.root.children.filter(m=>m.visible)).length,0,[label,v]);
      }
      // The view rotates into each active room. Its facade must stay in
      // place below the cutaway, even when the desks behind it are replaced.
      if(h.anchor.floor>1){
        const beyond=JohokuLocations3D.roomDepth+.35;
        ray.set(new T.Vector3(d.x/75+d.dx*beyond-d.dy*2.6,-1.18,d.y/75+d.dy*beyond+d.dx*2.6),new T.Vector3(-d.dx,0,-d.dy));
        assert.ok(ray.intersectObjects(built.root.children.filter(m=>m.visible)).length,[label,open,'floor below']);
      }
      // Looking down past an outer wall on 3F or 4F should reach another
      // storey or the paved grounds below, never a gap in the world.
      const {left,right,bottom}=h.layout;
      ray.far=32;
      ray.set(new T.Vector3((left+right)/150,3,bottom/75+12),new T.Vector3(0,-1,0));
      assert.ok(ray.intersectObjects(built.root.children.filter(m=>m.visible)).length,label);
      built.dispose();
      assert.equal(scene.children.length,0);
    }
  }
});

test('running past five doors switches only those facades without rebuilding the floor or leaving an opening behind',()=>{
  const hall=JohokuHall.create('高1F組'),scene=new THREE.Scene();
  const world=JohokuWorld3D.builder();
  JohokuHall3D.build({...world,tree(){},sign(){},shade(){}},hall);
  const floor=world.finish(scene);
  scene.updateMatrixWorld();
  const meshes=floor.root.children.map(m=>m.geometry.uuid);
  const doors=hall.doors.filter(d=>d.year&&d.dy===-1);
  assert.equal(doors.length,5);
  for(const active of [...doors,null,doors[1]]){
    floor.select(active?.label);
    assert.deepEqual(floor.root.children.map(m=>m.geometry.uuid),meshes);
    const visible=floor.root.children.filter(m=>m.visible);
    for(const d of doors){
      const ray=new THREE.Raycaster(new THREE.Vector3(d.x/75,1.24,d.y/75+.4),new THREE.Vector3(0,0,-1),0,.75);
      assert.equal(ray.intersectObjects(visible).length===0,d===active,d.label);
    }
  }
  floor.dispose();
});
