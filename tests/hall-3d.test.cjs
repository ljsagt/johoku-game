const test=require('node:test');
const assert=require('node:assert/strict');
for(const f of ['three.min','world-3d','route','school','campus','walk','hallway','locations-3d','hall-3d','rooms-3d'])require('../'+f+'.js');

test('the extra classroom depth fits between neighbouring rooms, halls, stairs and links on every floor',()=>{
  const H=JohokuHall,L=JohokuLocations3D;
  assert.equal(L.roomDepth,8.4);
  for(const wing of ['junior','common','senior'])for(let n=1;n<=(wing==='junior'?3:5);n++){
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
  const labels=[],subjects=[];
  for(const wing of ['junior','common','senior'])for(let level=1;level<=(wing==='junior'?3:5);level++){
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
      if(d.special)subjects.push(d.label);
      else if(d.year)labels.push(d.label);
    }
  }
  assert.equal(new Set(labels).size,45);
  assert.deepEqual(subjects,['書道室','美術室','中学美術室','第1化学室']);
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

test('the trees outside the common wing stay below the sightline across the pool and library',()=>{
  for(const floor of [1,2]){
    const heights=[];
    const w=new Proxy({}, {get:(_,key)=>(...args)=>{
      if(key==='local')return args[4]();
      if(key==='tree'&&args[2]===-.1)heights.push(args[3]);
    }});
    JohokuHall3D.build(w,JohokuHall.create(JohokuHall.floor('common',floor).label));
    assert.ok(heights.length&&Math.max(...heights)<=4.5,'keep the planting, clear the near edge of the room');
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
  for(const label of ['中1A組','中2E組','高1C組','高2E組','library','pool','nurse','gym']){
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
  // The two neighbouring rooms are on camera at the same time. Crossing
  // the range of the E prompt cannot put a second wall over either door.
  floor.select(doors.slice(0,2).map(d=>d.label));
  const visible=floor.root.children.filter(m=>m.visible);
  for(const [i,d] of doors.entries()){
    const ray=new THREE.Raycaster(new THREE.Vector3(d.x/75,1.24,d.y/75+.4),new THREE.Vector3(0,0,-1),0,.75);
    assert.equal(ray.intersectObjects(visible).length===0,i<2,d.label);
  }
  floor.dispose();
});

test('the upper door sign stays on the corridor wall and cannot float in the classroom cutaway',()=>{
  const hall=JohokuHall.create('中1C組');
  function signs(selection){
    const signs=[];
    const w=new Proxy({}, {get:(_,key)=>(...args)=>{
      if(key==='local')return args[4]();
      if(key==='when'&&args[0](selection))return args[1]();
      if(key==='sign'&&args[5]===hall.near.label)signs.push(args);
    }});
    JohokuHall3D.build(w,hall);
    return signs.length;
  }
  assert.equal(signs([hall.near.label]),1);
  assert.equal(signs(hall.near.label),0);
});

test('school lockers and glass display cases stay recessed and in place as classroom doors open',()=>{
  for(const label of ['中1C組','高1D組']){
    const hall=JohokuHall.create(label);
    const scene=new THREE.Scene(),world=JohokuWorld3D.builder();
    JohokuHall3D.build({...world,tree(){},sign(){},shade(){}},hall);
    const floor=world.finish(scene);
    scene.updateMatrixWorld();
    const {x,y,dx,dy}=hall.near;
    // The first 21 floor units border the walkable corridor. Fixtures
    // should end before that boundary even at the closest point of approach.
    const sample=key=>{
      floor.select(key);
      const visible=floor.root.children.filter(m=>m.visible);
      return [[3.2,.36],[3.2,1.15],[6.7,1.5]].map(([u,z])=>{
        const p=new THREE.Vector3(x/75-dy*u-dx*.4,z,y/75+dx*u-dy*.4);
        const ray=new THREE.Raycaster(p,new THREE.Vector3(dx,0,dy),0,.39);
        const d=ray.intersectObjects(visible)[0]?.distance;
        assert.ok(d>.4-21/75&&d<.30,[label,u,z,d]);
        return d;
      });
    };
    assert.deepEqual(sample([label]),sample([]));
    floor.dispose();
  }
});

test('a period classroom keeps its chalk work and pupils’ notebooks in the hall view and during lessons',()=>{
  for(const label of ['中1C組','高3I組']){
    const details=preview=>{
      const chalk=[],notes=[],bags=[];
      const w=new Proxy({
        local(x,y,z,a,fn){fn();},
        rod(a,b,r,color){if(a[2]>1&&r<.015&&color==='#edf1de')chalk.push([a,b]);},
        box(x,y,z,width,depth,h,color,yaw,material){
          if(width>.34&&depth>.23&&z>.72&&z<.74)notes.push([x,y,z]);
          if(h>.32&&z<.3&&color==='#25242a')bags.push([x,y,z]);
        }
      },{get:(o,k)=>o[k]||(()=>{})});
      JohokuRooms3D.build(w,JohokuHall.study(label),preview);
      assert.ok(chalk.length>=2,'a small chalk diagram belongs on the board');
      assert.ok(notes.length>=4&&bags.length>=4,'reading materials and ordinary dark bags');
      return {chalk,notes,bags};
    };
    assert.deepEqual(details(true),details(false));
  }
});

test('the whole pool corridor stays visible over the near wall, including pupils away from the player',()=>{
  const hall=JohokuHall.create('共通棟1階'),scene=new THREE.Scene(),world=JohokuWorld3D.builder();
  JohokuHall3D.build({...world,tree(){},sign(){},shade(){}},hall);
  const floor=world.finish(scene);
  scene.updateMatrixWorld();
  floor.select([]);
  const visible=floor.root.children.filter(o=>o.visible);
  const view=new THREE.Vector3(-.32,1.5,1).normalize();
  for(const x of [580,700,788,870,941,1110]){
    const eye=new THREE.Vector3(x/75,.28,(519-24)/75);
    assert.equal(new THREE.Raycaster(eye,view,0,3.8).intersectObjects(visible).length,0,'blocked near '+x);
  }
  const wall=(height,side)=>new THREE.Raycaster(new THREE.Vector3(700/75,height,400/75),new THREE.Vector3(0,0,side),0,1.75).intersectObjects(visible);
  assert.ok(wall(.1,1).length,'keep the floor boundary');
  assert.ok(wall(1.4,-1).length,'the back wall still carries the doors and displays');
  floor.dispose();
});

test('room partitions and courtyard corners do not break the cutaway on turns',()=>{
  for(const [label,points] of [
    ['共通棟1階',[[968,495],[1712,495]]],
    ['高2B組',[[-95,1132],[-95,1180],[4155,4182],[168,495]]]
  ]){
    const h=JohokuHall.create(label),scene=new THREE.Scene(),world=JohokuWorld3D.builder();
    const w={...world,tree(){},sign(){},shade(){}};
    JohokuHall3D.build(w,h);
    if(h.near?.year){
      const {origin,yaw}=JohokuLocations3D.classroom(h.near);
      w.local(origin.x,origin.y,0,yaw,()=>JohokuRooms3D.build(w,JohokuHall.study(label),'side'));
    }
    const floor=world.finish(scene);
    scene.updateMatrixWorld();
    floor.select([label]);
    const meshes=floor.root.children.filter(o=>o.visible);
    const view=new THREE.Vector3(-.32,1.53,1).normalize();
    for(const [x,y] of points){
      const ray=new THREE.Raycaster(new THREE.Vector3(x/75,.25,y/75),view,0,3.8);
      assert.equal(ray.intersectObjects(meshes).length,0,[label,x,y]);
    }
    floor.dispose();
  }
});

test('the open side of the common corridor shows the same library shelf and pool lanes up to entry',()=>{
  for(const [link,x,y,min,max] of [['library',185,305,1.7,2],['pool',480,350,.018,.08],['canteen',480,248,.66,.93]]){
    const service=JohokuHall.services[link];
    const h=JohokuHall.create(JohokuHall.floor(service.wing,service.floor).label);
    const d=h.doors.find(d=>d.link===link),scene=new THREE.Scene(),world=JohokuWorld3D.builder();
    JohokuHall3D.build({...world,tree(){},sign(){},shade(){}},h);
    const floor=world.finish(scene);
    scene.updateMatrixWorld();
    const q=JohokuLocations3D.classroom(d,false).to({x,y});
    const ray=new THREE.Raycaster(new THREE.Vector3(q.x,3,q.y),new THREE.Vector3(0,-1,0),0,4);
    const height=key=>{
      floor.select(key);
      return ray.intersectObjects(floor.root.children.filter(o=>o.visible))[0]?.point.y;
    };
    const z=height([]);
    assert.ok(z>=min&&z<=max,[link,z]);
    if(link!=='canteen')assert.ok(height(d.label)<.001,'the occupied room takes over without a duplicate');
    floor.dispose();
  }
});
