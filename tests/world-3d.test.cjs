const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../three.min.js');
require('../world-3d.js');
const W=JohokuWorld3D;
test('world metres project to the same ground point for street, school steps and touch controls',()=>{
  for(const [width,height] of [[1280,800],[390,844],[768,1024],[1180,600]]){
    const cam=W.camera(width,height,{x:329,y:731,lift:1.2});
    for(const lift of [0,1.2,3.6])for(const [x,y] of [[329,731],[324,732],[330,729],[334.2,730.64]]){
      const p=cam.project(x,y,lift),q=cam.unproject(p.x,p.y,lift);
      assert.ok(Math.hypot(x-q.x,y-q.y)<.0001);
      const ndc=new THREE.Vector3(x,lift,y).project(cam.camera);
      assert.ok(Math.abs((1+ndc.x)*width/2-p.x)<.001);
      assert.ok(Math.abs((1-ndc.y)*height/2-p.y)<.001);
    }
    const p=cam.project(329,731,1.2);
    assert.ok(Math.abs(p.x-width*.5)<.01&&p.y>height*.45&&p.y<height*.66);
    const roof=cam.project(329,731,2.9);
    assert.ok(roof.y<p.y-27);
  }
});
test('the geometry builder keeps a courtyard open and leaves no undefined vertices at chunk boundaries',()=>{
  const scene=new THREE.Scene(), world=W.builder();
  world.poly([[0,0],[12,0],[12,14],[0,14]],0,'#a99876','brick',[[[1,1],[5,1],[5,10],[1,10]]]);
  const obj=world.finish(scene);
  let area=0;
  scene.traverse(m=>{
    if(!m.geometry)return;
    const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry;
    const a=g.getAttribute('position');
    for(let i=0;i<a.count;i+=3){
      const [p,q,r]=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(a,i+k));
      area+=new THREE.Triangle(p,q,r).getArea();
    }
  });
  assert.ok(Math.abs(area-(12*14-4*9))<.01);
  obj.dispose();assert.equal(scene.children.length,0);
});
test('an adjoining room uses the door as origin, and the front wall rotates with it',()=>{
  const w=W.builder(), scene=new THREE.Scene();
  w.local(3,20,1,Math.PI/2,()=>w.box(2,1,0,4,2,2,0xbababa));
  w.finish(scene);
  const b=new THREE.Box3().setFromObject(scene);
  assert.deepEqual(b.min.toArray(),[1,1,20]);
  assert.deepEqual(b.max.toArray(),[3,3,24]);
});

test('the dying trees have fine branching tips without conspicuous fruit-sized foliage',()=>{
  const scene=new THREE.Scene(),w=W.builder();
  globalThis.document={createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
  })})};
  try{w.tree(0,0,0,8,11,true);}finally{delete globalThis.document;}
  const built=w.finish(scene);
  let leafArea=0;
  for(const m of built.root.children){
    const g=m.geometry,uv=g.attributes.finishUV;
    if(!uv)continue;
    const xyz=g.attributes.position;
    for(let i=0;i<g.index.count;i+=3){
      const a=g.index.getX(i);
      if(uv.getZ(a)!==10)continue;
      const p=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(xyz,g.index.getX(i+j)));
      leafArea+=new THREE.Triangle(...p).getArea();
    }
  }
  assert.ok(leafArea<.14,'remaining leaves should cover very little of the canopy');
  built.dispose();
});

test('a portrait phone leaves room below the pupil for the four-line introduction and both rows of commands',()=>{
  const w=320,h=568;
  for(const span of [0,14]){
    const cam=W.camera(w,h,{x:0,y:0},span);
    const feet=cam.project(0,0),door=cam.project(-3.35,4.2);
    assert.ok(feet.y<.5*h&&feet.y>.41*h);
    if(span)assert.ok(door.y<310,'the near exit should be above the dialogue');
  }
});

test('the studio canvas uses the coloured sketch without applying the black crest mask',t=>{
  const source={id:'artClassArt'},crop=[704,193,301,428],calls=[];
  const prior=globalThis.document;
  t.after(()=>{if(prior)globalThis.document=prior;else delete globalThis.document;});
  const ctx={drawImage(...args){calls.push(args);}};
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  const world=W.builder();
  for(const x of [0,1])world.sign(x,0,2,.83,1.18,{id:'sketch',image:source,crop});
  assert.deepEqual(calls,[[source,...crop,0,0,256,64]],'share a single atlas slot');
  world.finish(new THREE.Scene()).dispose();
});

test('evicting a preview also releases the drawing surfaces behind the signs and shadows',t=>{
  const ctx={save(){},translate(){},scale(){},fillRect(){},fillText(){},restore(){},
    createRadialGradient(){return {addColorStop(){}};}};
  const prior=globalThis.document;
  t.after(()=>{if(prior)globalThis.document=prior;else delete globalThis.document;});
  const sheets=[];
  globalThis.document={createElement(name){
    assert.equal(name,'canvas');
    const el={getContext(){return ctx;}};
    sheets.push(el);
    return el;
  }};
  const world=W.builder();
  world.sign(0,0,2,1.2,.24,'高2C組','#fff','#111');
  world.shade(0,0,0,1,1);
  const result=world.finish(new THREE.Scene());
  assert.ok(sheets.length>=2&&sheets.every(el=>el.width*el.height>0));
  result.dispose();
  assert.ok(sheets.every(el=>el.width*el.height===0));
});

test('a steeper view opens the corridor while door taps follow the actual camera throughout entry',()=>{
  for(const overhead of [0,.5,1]){
    const p={x:11,y:6,overhead},cam=W.camera(517,908,p,0,W.hallTurn);
    const a=cam.project(p.x,p.y),b=cam.project(p.x+cam.s,p.y+cam.c);
    const rise=(b.y-a.y)/cam.scale;
    if(overhead===1)assert.ok(rise>.8,'look further down to see past the rail');
    if(!overhead)assert.ok(Math.abs(rise-Math.sin(.725))<.0001,'keep the outdoor camera');
    const point=new THREE.Vector3(p.x+1.7,.21,p.y+.8).project(cam.camera);
    const hit=cam.unproject((1+point.x)*517/2,(1-point.y)*908/2,.21);
    assert.ok(Math.hypot(hit.x-p.x-1.7,hit.y-p.y-.8)<.0001);
  }
});
