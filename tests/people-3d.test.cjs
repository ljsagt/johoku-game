const {test}=require('node:test');
const assert=require('node:assert/strict');
globalThis.window=globalThis;
require('../people.js');
require('../people-3d.js');
require('../three.min.js');

function crowd(options){
  const scene=new THREE.Scene(),people=JohokuPeople3D.create(scene,options);
  function frame(...group){
    people.begin();
    const hits=group.map((p,i)=>people.person({key:i,x:3,y:7,dir:Math.PI/2,...p}));
    people.end();
    scene.updateMatrixWorld(true);
    return hits;
  }
  const bodies=()=>scene.children.filter(m=>m.isSkinnedMesh&&m.visible);
  const bone=name=>bodies()[0].skeleton.getBoneByName(name).getWorldPosition(new THREE.Vector3());
  return {scene,people,frame,bodies,bone};
}

test('a classroom crowd shares one contact-shadow batch, without a draw call for every limb or button',()=>{
  const {scene,frame,bodies,people}=crowd();
  const pupils=Array.from({length:20},(_,i)=>({kind:'student',x:i,variant:i,year:1+i%6,honors:true}));
  frame(...pupils);
  assert.equal(bodies().length,pupils.length);
  assert.ok(scene.children.length<=pupils.length+1);
  const shadow=scene.children.find(m=>m.isInstancedMesh);
  assert.ok(shadow.count>=pupils.length*2);
  const models=bodies();
  for(const b of models){
    assert.ok(b.receiveShadow&&!b.castShadow);
    assert.ok(b.geometry.index.count>2000&&b.geometry.index.count<40000);
    for(const field of Object.values(b.geometry.attributes))assert.ok(field.array.every(Number.isFinite));
  }
  frame(...pupils.map(p=>({...p,dir:1,phase:.4,moving:true,t:1})));
  assert.ok(bodies().every((b,i)=>b===models[i]),'turning and walking reuse the same skins');
  frame({kind:'hero'});
  assert.equal(bodies().length,1,'the crowd cannot follow the player into an empty room');
  people.dispose();
  assert.equal(scene.children.length,0);
});

test('one camera sees a boy grow, but entering a battle or climbing a stair never rescales him twice',()=>{
  const {frame,bodies,people}=crowd({realtimeShadows:true});
  function stand(options){
    frame({kind:'hero',...options});
    const m=bodies()[0];
    assert.ok(m.castShadow);
    const box=new THREE.Box3().setFromObject(m,true);
    return {sole:box.min.y,height:box.max.y-box.min.y,width:box.max.x-box.min.x};
  }
  const first=stand({year:1}),last=stand({year:6});
  assert.ok(last.height/first.height>1.11&&last.height/first.height<1.2);
  assert.ok(last.width/first.width>last.height/first.height,'shoulders develop over six school years');
  for(const year of [1,6]){
    const top=stand({h:1.62,year,lift:3.6,climbing:true});
    assert.ok(Math.abs(top.sole-3.6)<.015&&Math.abs(top.height-1.62)<.045,JSON.stringify(top));
  }
  people.dispose();
});

test('both fists reach full extension at combat contact, return to guard and keep a foot planted in eight directions',()=>{
  const {frame,bone,people}=crowd();
  for(const dir of Array.from({length:8},(_,i)=>i*Math.PI/4))for(const punchSide of [-1,1]){
    const shot=swing=>{
      const [hand]=frame({kind:'hero',outfit:'knit',pose:'attack',melee:'fists',dir,punchSide,swing});
      assert.ok(hand&&Number.isFinite(hand.lift));
      return {hand,feet:[bone('left shoe'),bone('right shoe')]};
    };
    const rest=shot(0),load=shot(.09),contact=shot(.32),recovery=shot(.65),finish=shot(1);
    const advance=p=>(p.hand.x-rest.hand.x)*Math.cos(dir)+(p.hand.y-rest.hand.y)*Math.sin(dir);
    assert.ok(advance(contact)>.33&&advance(contact)>advance(recovery));
    assert.ok(advance(load)<advance(recovery)&&advance(recovery)>0);
    assert.ok(Math.abs(advance(finish))<.001);
    assert.ok(rest.feet.some((a,i)=>a.distanceTo(contact.feet[i])<.005));
    assert.ok(punchSide*((contact.hand.x-3)*Math.sin(dir)-(contact.hand.y-7)*Math.cos(dir))>0);
  }
  people.dispose();
});

test('the four coaches have individually sculpted heads with depth, and every tool swings from the hand',()=>{
  const {frame,bodies,people}=crowd();
  const widths=new Set();
  for(const coach of ['recruit','dojo','turf','physics']){
    frame({kind:'teacher',coach});
    const m=bodies()[0],{position,skinIndex}=m.geometry.attributes;
    const index=m.skeleton.bones.indexOf(m.skeleton.getBoneByName('head'));
    const skull=new THREE.Box3();
    for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===index)skull.expandByPoint(m.getVertexPosition(i,new THREE.Vector3()));
    const size=skull.getSize(new THREE.Vector3()).multiply(m.scale);
    assert.ok(size.z>.15&&size.x>.13&&size.y>.18&&size.y<.36,JSON.stringify(size));
    widths.add(size.x.toFixed(3));
  }
  assert.equal(widths.size,4);
  const tools=new Set();
  for(const melee of ['fists','wipe','ruler','broom','bag']){
    const shot=swing=>frame({kind:'hero',melee,pose:'attack',swing})[0];
    assert.ok(shot(.38).y>shot(0).y+.17,melee);
    tools.add(bodies()[0].geometry.index.count);
  }
  assert.equal(tools.size,5);
  people.dispose();
});

test('the lifted foot changes on alternating steps and the body settles into a classroom chair',()=>{
  const {frame,bone,bodies,people}=crowd();
  const walk=phase=>{
    frame({kind:'student',year:2,moving:true,phase,climbing:true});
    return bone('left shoe').y-bone('right shoe').y;
  };
  assert.ok(walk(0)>.12);
  assert.ok(walk(Math.PI)<-.12);
  const standing=bone('waist').y;
  frame({kind:'student',year:2,pose:'sit',hasBag:false});
  assert.ok(bone('waist').y<standing-.23);
  assert.ok(bone('left shoe').z>bone('waist').z+.2);
  for(const martial of ['shorinji','judo','kendo']){
    frame({kind:'enemy',year:4,pose:'attack',swing:.4,martial});
    const extent=new THREE.Box3().setFromObject(bodies()[0],true);
    assert.ok(extent.max.y>1.4&&extent.min.y>=-.02);
  }
  people.dispose();
});
