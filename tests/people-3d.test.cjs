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

test('a late English portrait still reaches the rig, without tattooing a pedestrian',t=>{
  const portrait={complete:false,naturalWidth:0},painted=[];
  const grid=new Proxy({drawImage:img=>painted.push(img),createLinearGradient:()=>({addColorStop(){}})},
    {get:(o,k)=>o[k]??(()=>{})});
  globalThis.document={
    createElement:()=>({getContext:()=>grid}),
    getElementById:id=>id==='sazaeArt'?portrait:{complete:true,naturalWidth:512}
  };
  globalThis.location={protocol:'https:'};
  t.after(()=>{delete globalThis.document;delete globalThis.location;});
  const {frame,bodies,people}=crowd();
  t.after(()=>people.dispose());
  const teacher={kind:'teacher',coach:'english'};
  frame(teacher);
  assert.equal(bodies()[0].material.map,null,'do not freeze an incomplete sheet on first render');
  Object.assign(portrait,{complete:true,naturalWidth:512});
  frame(teacher,{kind:'passer',variant:4});
  assert.ok(painted.includes(portrait));
  const [staff,passer]=bodies().map(m=>m.geometry.attributes.uv);
  assert.notDeepEqual(staff.array.slice(0,2),passer.array.slice(0,2),'the two faces use different texture cells');
});

test('each admission face has its own skin, even when shaved, without replacing a classmate or recolouring clothes',()=>{
  const {frame,bodies,people}=crowd(),portraits=new Set();
  const hero=()=>bodies().find(m=>m!==neighbour);
  const skin=mesh=>{
    const {uv}=mesh.geometry.attributes;
    const cells=new Set();
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      if(u===.875&&v===.125)continue;
      assert.ok(u<.75||v>.25,'clothing still has a clean white texel');
      cells.add(Math.floor(u*8)+8*Math.floor((1-v)*8));
    }
    assert.ok(cells.size);
    return [...cells].join('/');
  };
  const pupil={kind:'student',key:'near',variant:1};
  frame(pupil);
  const neighbour=bodies()[0];
  for(let face=0;face<5;face++){
    const lead={kind:'hero',key:'player',year:3,face};
    frame({...pupil,face},lead);
    const standing=hero(),signature=skin(standing);
    portraits.add(signature);
    frame(pupil,{...lead,dir:2.4,moving:true});
    assert.equal(hero(),standing,'walking reuses the model for that slot');
    frame(pupil,{...lead,pose:'attack',melee:'fists',martial:'judo',bald:true});
    assert.notEqual(hero(),standing);
    if(face)assert.equal(skin(hero()),signature,'the haircut changes, the face stays');
    const adult={...lead,year:5,makeover:true};
    frame(pupil,adult);
    const neat=skin(hero());
    assert.notEqual(neat,signature,'no glasses baked into the new portrait');
    portraits.add(neat);
    frame(pupil,{...adult,bald:true});
    assert.notEqual(skin(hero()),neat);
    assert.ok(bodies().includes(neighbour),'face choice belongs to the player only');
  }
  assert.equal(portraits.size,10);
  people.dispose();
});

test('the rugby jersey carries two broad yellow hoops around a navy torso and a band on each moving sleeve',()=>{
  const {frame,bodies,people}=crowd();
  frame({kind:'student',sport:'rugby',year:4,moving:true,phase:.7});
  const player=bodies()[0],{position,color,skinIndex}=player.geometry.attributes;
  const yellow=[],navy=[];
  for(let i=0;i<position.count;i++){
    const [r,g,b]=[color.getX(i),color.getY(i),color.getZ(i)];
    const part=player.skeleton.bones[skinIndex.getX(i)].name;
    const point={part,y:position.getY(i),z:position.getZ(i)};
    if(r>.52&&g>.3&&b<.12)yellow.push(point);
    if(b>r*2&&b>g&&b>.024)navy.push(point);
  }
  for(const facing of [-1,1]){
    const side=p=>p.part==='waist'&&facing*p.z>8;
    for(const [low,high] of [[7,23],[28,43]]){
      const ys=yellow.filter(p=>side(p)&&p.y>=low&&p.y<=high).map(p=>p.y);
      assert.ok(Math.max(...ys)-Math.min(...ys)>=7,'broad, visible on the front and back');
    }
    assert.ok(navy.some(p=>side(p)&&p.y>20&&p.y<32),'navy between the hoops');
  }
  for(const part of ['left sleeve','right sleeve'])assert.ok(yellow.some(p=>p.part===part),part);
  people.dispose();
});

test('Omura keeps his satchel in his left hand and punches with his right',t=>{
  const {frame,bodies,bone,people}=crowd();
  t.after(()=>people.dispose());
  const student={kind:'enemy',variant:5,year:6,punchSide:-1,pose:'guard'};
  frame(student);
  const classmate=bodies()[0];
  function act(melee){
    frame({...student,omura:true,pose:melee?'attack':'guard',moving:true,phase:1.2,melee,swing:.32});
    const grip=bone('grip'),left=bone('left hand');
    assert.ok(grip.distanceTo(left)<.08&&grip.y<bone('waist').y,'carry by hand through every move');
    assert.ok(left.x>bone('waist').x+.2,'keep the satchel clear of both legs');
    return bone('right hand');
  }
  const guard=act('');
  assert.ok(act('fists').z>guard.z+.32,'only the free arm extends');
  act('tackle');
  assert.notEqual(bodies()[0],classmate,'Omura keeps his own black satchel and grip');
});

test('opponents on campus and the road wear no red armbands or matching bag patches',()=>{
  const {frame,bodies,people}=crowd();
  const teams=['soccer','rugby','track','handball'].map(sport=>({sport}));
  for(const look of [{variant:0},{variant:5},{variant:5,omura:true},{kind:'rival'},...teams]){
    frame({kind:'enemy',pose:'attack',...look});
    const m=bodies()[0],{position,color,skinIndex}=m.geometry.attributes;
    const sleeves=new Set();
    for(let i=0;i<position.count;i++){
      const part=m.skeleton.bones[skinIndex.getX(i)].name;
      if(look.sport&&part.endsWith('thigh')&&position.getY(i)>-12)
        assert.ok(color.getX(i)<=color.getZ(i)*2,'no exposed skin through the back of the waistband when lunging');
      if(part.endsWith('sleeve'))sleeves.add(part);
      else if(part!=='waist'&&part!=='grip')continue;
      assert.ok(!(color.getX(i)>.35&&color.getY(i)<.05&&color.getZ(i)<.05),part+' '+JSON.stringify(look));
    }
    assert.equal(sleeves.size,2,'both sleeves remain on the model');
  }
  people.dispose();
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

test('Jami stands shorter and broader than a patrol teacher, including in profile',()=>{
  const {frame,bodies,people}=crowd();
  const measure=coach=>{
    frame({kind:'teacher',coach});
    const bounds=new THREE.Box3().setFromObject(bodies()[0],true);
    assert.ok(Math.abs(bounds.min.y)<.015,'the shoes stay on the mat');
    return bounds.getSize(new THREE.Vector3());
  };
  const patrol=measure(''),jami=measure('math'),judo=measure('dojo');
  assert.ok(jami.y<patrol.y*.95&&jami.y<judo.y*.95,'distinctly shorter at the same zoom');
  assert.ok(jami.x>patrol.x*1.1,'broad shoulders');
  assert.ok(jami.z>patrol.z*1.08,'stockier from the side too');
  assert.ok(judo.x>patrol.x*1.1,'a broad shoulder line under the gi');
  people.dispose();
});

test('the maths teacher kicks along the aim line and both teachers follow through with a two-handed throw',t=>{
  const {frame,bodies,bone,people}=crowd();
  t.after(()=>people.dispose());
  for(const dir of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const punchSide of [-1,1]){
    const forward=p=>(p.x-3)*Math.cos(dir)+(p.z-7)*Math.sin(dir);
    const kick=swing=>{
      const [tip]=frame({kind:'teacher',coach:'math',dir,pose:'kick',melee:'kick',punchSide,swing});
      return {tip,heel:bone(punchSide===1?'left shoe':'right shoe'),support:bone(punchSide===1?'right shoe':'left shoe')};
    };
    const ready=kick(0),body=bodies()[0],strike=kick(.4),finish=kick(1);
    assert.ok(forward(strike.heel)>.77&&strike.heel.y>.74);
    assert.ok(strike.support.distanceTo(ready.support)<.001&&finish.heel.distanceTo(ready.heel)<.001);
    assert.ok(Math.abs(strike.tip.lift-strike.heel.y)<.1,'kick contact belongs at the foot, not the guarding hand');
    for(const coach of ['math','dojo']){
      const move=swing=>{
        frame({kind:'teacher',coach,dir,pose:'attack',melee:'throw',punchSide,swing});
        return ['left','right'].map(side=>bone(side+' hand'));
      };
      const start=move(.12),release=move(.4),end=move(1);
      if(coach==='math')assert.equal(bodies()[0],body,'changing attack keeps the same skin');
      for(let i=0;i<2;i++){
        assert.ok(forward(release[i])>forward(end[i])+.15,'both hands reach forward');
        if(coach==='dojo')assert.ok(start[i].y>release[i].y+.28,'turn the grip down towards the tatami');
        else assert.ok(start[i].y<release[i].y-.10,'lift the desk before letting go');
      }
    }
  }
});

test('hands and shoulders follow the sleeve grip, handball release and rugby tackle',t=>{
  const {frame,bone,people}=crowd();
  t.after(()=>people.dispose());
  const hands=(coach,melee,swing)=>{
    frame({kind:'teacher',coach,pose:'attack',melee,swing});
    return ['left hand','right hand'].map(bone);
  };
  const held=hands('pool','twist',.32),pulled=hands('pool','twist',.7);
  for(let i=0;i<2;i++){
    assert.ok(Math.abs(held[i].x-pulled[i].x)>.15,'both hands draw the sleeve to the side');
    assert.ok(held[i].z-pulled[i].z>.12,'the grip comes back toward the coach');
  }
  const [arm,free]=hands('mentor','throw',.4);
  assert.ok(arm.y>free.y+.25,'Muchio releases from one hand above the shoulder');
  const pupil={kind:'enemy',sport:'rugby',year:4,moving:true};
  frame(pupil);
  const before=bone('head');
  frame({...pupil,pose:'attack',melee:'tackle',swing:.46});
  assert.ok(bone('head').y<before.y-.16&&bone('head').z>before.z+.18,'drop the shoulders and drive forward');
});

test('Sazae follows his open palm across the target and Ninomiya raises one elbow to waft',t=>{
  const {frame,bone,bodies,people}=crowd();
  t.after(()=>people.dispose());
  for(const punchSide of [-1,1]){
    const side=punchSide<0?'right':'left';
    const play=(coach,melee,swing)=>{
      const [tip]=frame({kind:'teacher',coach,pose:'attack',melee,punchSide,swing});
      return {hand:bone(side+' hand'),elbow:bone(side+' cuff'),tip};
    };
    const impact=play('english','slap',.32),follow=play('english','slap',.56),recovered=play('english','slap',1);
    assert.ok((impact.hand.x-follow.hand.x)*punchSide>.22,'wrist crosses to the opposite cheek');
    assert.ok(impact.tip.lift>1.32 && impact.hand.z>recovered.hand.z+.35,'palm meets the face, then retracts');
    const lifted=play('recruit','waft',.34),lowered=play('recruit','waft',1);
    assert.ok(lifted.hand.y>1.45 && lifted.elbow.y>1.26,'expose the armpit at release');
    assert.ok((lifted.elbow.x-lowered.elbow.x)*punchSide>.14,'elbow swings out, then comes back');
    assert.equal(bodies().length,1);
  }
});

test('the makeover leaves the rugby coach’s head intact and he presses in with both arms in either outfit',t=>{
  const {frame,bodies,bone,people}=crowd();
  t.after(()=>people.dispose());
  function fabric(part){
    const mesh=bodies()[0],{color,skinIndex,uv}=mesh.geometry.attributes;
    const index=mesh.skeleton.bones.indexOf(mesh.skeleton.getBoneByName(part));
    const sample=[];
    for(let i=0;i<color.count;i++)if(skinIndex.getX(i)===index)
      sample.push(part==='head'?[uv.getX(i),uv.getY(i)]:color.getX(i));
    return sample;
  }
  const coach={kind:'teacher',coach:'turf'};
  // A white stripe on the tracksuit catches as much light as a whole ivory sleeve.
  const mean=a=>a.reduce((sum,n)=>sum+n,0)/a.length;
  frame(coach);
  const face=fabric('head'),jersey=fabric('left sleeve');
  for(const outfit of ['standard','stylish']){
    const press=swing=>{
      frame({...coach,outfit,pose:'attack',melee:'press',swing});
      return {span:bone('left hand').distanceTo(bone('right hand')),chest:bone('waist').z};
    };
    const open=press(.18),squeeze=press(.54),rest=press(1);
    assert.ok(open.span>squeeze.span+.42&&squeeze.span>.11,'the open arms close without crossing');
    assert.ok(squeeze.chest>rest.chest+.06,'the waist drives the press forward, then recovers');
    assert.deepEqual(fabric('head'),face);
    if(outfit==='stylish'){
      assert.ok(mean(fabric('left sleeve'))>mean(jersey)+.35,'the jacket is much lighter');
      assert.ok(Math.max(...fabric('left thigh'))<.08,'the trousers remain dark');
    }
  }
  frame(coach);
  assert.deepEqual(fabric('left sleeve'),jersey,'a new encounter starts in the tracksuit');
});

test('a judo throw rolls the same pupil over the shoulder, onto the mat and back into guard',t=>{
  const {frame,bodies,bone,people}=crowd();
  t.after(()=>people.dispose());
  for(const dir of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const actor={kind:'hero',year:2,dir,pose:'guard',lift:1.8};
    const at=thrown=>{
      frame({...actor,thrown});
      return {head:bone('head'),foot:bone('left shoe'),hip:bone('waist')};
    };
    const ready=at(),m=bodies()[0],up=at(.25),flip=at(.5),land=at(.75);
    assert.ok(up.hip.y>ready.hip.y+.38,'lifted above the thrower’s shoulder');
    assert.ok((up.head.x-up.hip.x)*Math.cos(dir)+(up.head.z-up.hip.z)*Math.sin(dir)>.32,'head leads');
    assert.ok(flip.foot.y>flip.head.y+.6,'feet clear the shoulder');
    assert.ok(land.hip.y<ready.hip.y-.32&&Math.abs(land.hip.y-land.head.y)<.19,'back on the tatami');
    assert.deepEqual(at(1),ready);
    assert.deepEqual(at(),ready,'the following frame has no residual spin');
    assert.equal(bodies()[0],m,'same clothes and skin throughout');
    if(dir===0)for(let i=0;i<=40;i++){
      at(i/40);
      const sole=new THREE.Box3().setFromObject(m,true).min.y-actor.lift;
      assert.ok(sole>-.025,'above the local mat at frame '+i+': '+sole);
    }
    for(const melee of ['bag','broom','ruler','wipe']){
      frame({...actor,melee,hasBag:false,thrown:.75});
      const floor=new THREE.Box3().setFromObject(bodies()[0],true).min.y-actor.lift;
      assert.ok(floor>-.025,melee+' stays in the raised hand above the mat: '+floor);
    }
  }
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
  for(const coach of ['recruit','math','turf','physics']){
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

test('Sazae’s square frames move with his head without adding glasses to the passer sharing his portrait',t=>{
  const {frame,bodies,people}=crowd();
  t.after(()=>people.dispose());
  const rims=actor=>{
    frame(actor);
    const m=bodies()[0],{position,color,skinIndex}=m.geometry.attributes;
    const points=[];
    for(let i=0;i<position.count;i++)if(m.skeleton.bones[skinIndex.getX(i)].name==='head'&&
      color.getX(i)<.01&&position.getZ(i)>8&&position.getY(i)>10&&position.getY(i)<14&&
      new THREE.Color().fromBufferAttribute(color,i).getHex()===0x15181d)
      points.push({x:position.getX(i),y:position.getY(i)});
    return points;
  };
  assert.equal(rims({kind:'passer',variant:4}).length,0);
  for(const pose of ['guard','attack','down']){
    const pair=rims({kind:'teacher',coach:'english',pose});
    for(const s of [-1,1])for(const x of [1.4,5.7]){
      const side=pair.filter(p=>Math.abs(p.x-s*x)<.9);
      assert.ok(side.some(p=>p.y>13.3)&&side.some(p=>p.y<11.1),'upper and lower corners of each lens');
    }
  }
});

test('subject teachers keep their own faces and equipment on the moving rig',()=>{
  const {frame,bodies,people}=crowd();
  function teacher(coach,pose){
    frame({kind:'teacher',coach,pose,swing:.5,dir:-1.7,variant:2,martial:coach==='dojo'?'judo':''});
    const m=bodies()[0],{position,skinIndex,uv,color}=m.geometry.attributes;
    const face=new Set(),points=[];
    for(let i=0;i<position.count;i++){
      const part=m.skeleton.bones[skinIndex.getX(i)].name,u=uv.getX(i),v=uv.getY(i);
      if(part==='head'&&(u!==.875||v!==.125))face.add(Math.floor(8*u)+8*Math.floor(8*(1-v)));
      points.push({part,x:position.getX(i),y:position.getY(i),z:position.getZ(i),
        r:color.getX(i),g:color.getY(i),b:color.getZ(i)});
    }
    return {face:[...face],points};
  }
  const literature=teacher('kuramoto','idle');
  assert.deepEqual(literature.face,[40],'own portrait, separate from the other teachers');
  const head=literature.points.filter(p=>p.part==='head');
  assert.ok(head.some(p=>p.y>19&&p.r>.63&&p.b>.5)&&head.some(p=>p.y>19&&p.r<.15),'salt and pepper hair');
  for(const side of [-1,1]){
    const lens=head.filter(p=>p.x*side>1&&p.x*side<6&&p.z>9&&p.r<.15);
    assert.ok(lens.some(p=>p.y>13.25)&&lens.some(p=>p.y<10.9),'small round spectacles');
  }
  assert.ok(literature.points.some(p=>p.part==='waist'&&p.r>.7&&p.g>.7&&p.b>.7),'white shirt');
  assert.ok(literature.points.some(p=>p.part==='left sleeve'&&p.r>.05&&p.r<.16&&p.g*2<p.r&&p.b<p.g),'dark brown jacket');
  assert.ok(literature.points.some(p=>p.part==='grip'&&p.r>.12&&p.r>p.g*5),'burgundy book cover');
  for(const pose of ['guard','attack','down']){
    const arts=teacher('artist',pose),english=teacher('english',pose),physics=teacher('physics',pose),master=teacher('kendo',pose);
    assert.equal(new Set([arts,english,physics,master].map(v=>v.face.join('/'))).size,4,'each teacher has his own face');
    const halo=arts.points.filter(p=>p.part==='head'&&p.y>27&&p.r>p.b*2&&p.g>p.b);
    for(const s of [-1,1])assert.ok(halo.some(p=>p.x*s>9)&&halo.some(p=>p.z*s>9),'the halo wraps around the head');
    assert.ok(arts.points.some(p=>p.part==='waist'&&p.b>p.r*3&&p.b>.035),'navy shirt');
    assert.ok(english.points.some(p=>p.part==='waist'&&p.r>p.g*2&&p.g>p.b),'brown tweed');
    const curls=english.points.filter(p=>p.part==='head'&&p.r<.15);
    assert.ok(curls.some(p=>p.y>28),'rolled crown');
    for(const s of [-1,1])assert.ok(curls.some(p=>p.x*s>11.5&&p.y>13),'a roll at each temple');
    assert.ok(master.points.some(p=>p.part==='grip'&&p.z>98),'bamboo sword attached to his hand');
    const band=master.points.filter(p=>p.part==='head'&&p.r>.72&&p.g>.65&&p.b>.5);
    assert.ok(band.some(p=>p.z<-12&&p.y>16),'white headband visible around the back of the hair');
    assert.ok(band.every(p=>p.z<7||p.y>16),'keep his eyes clear');
    assert.ok(master.points.some(p=>p.part==='left shin'&&p.b>p.r*2&&Math.abs(p.x)>11),'long indigo hakama');
    const coach=teacher('dojo',pose),math=teacher('math',pose);
    assert.notDeepEqual(coach.face,math.face,'the maths teacher and judo coach have distinct portraits');
    const crop=coach.points.filter(p=>p.part==='head'&&p.y>24);
    assert.ok(crop.length&&crop.every(p=>Math.max(p.r,p.g,p.b)<.08),'the judo coach has short black hair');
    assert.ok(math.face.every(cell=>[38,39,46,47].includes(cell)),'Jami retains the second sculpted texture');
    for(const part of ['waist','left sleeve','right sleeve','left thigh','right thigh'])
      assert.ok(coach.points.some(p=>p.part===part&&Math.min(p.r,p.g,p.b)>.4),'white gi on '+part);
    assert.ok(coach.points.some(p=>p.part==='waist'&&p.y>3&&p.y<11&&Math.abs(p.x)>16&&Math.max(p.r,p.g,p.b)<.03),
      'a black belt wraps all the way around the waist');
  }
  people.dispose();
});

test('teachers keep distinct equipment and portrait cells on the same combat rig',t=>{
  const {frame,bodies,bone,people}=crowd();
  t.after(()=>people.dispose());
  const faces=new Set(),width={};
  for(const coach of ['pool','magara','proof','mentor','soccer','yosan']){
    const actor={kind:'teacher',coach,dir:Math.PI/2};
    frame(actor);
    const m=bodies()[0],{position,color,uv,skinIndex}=m.geometry.attributes;
    width[coach]=bone('left sleeve').distanceTo(bone('right sleeve'));
    assert.ok(m.geometry.index.count<40000,'one compact skin, including accessories');
    const face=new THREE.Box2(),points=[];
    for(let i=0;i<position.count;i++){
      const part=m.skeleton.bones[skinIndex.getX(i)].name;
      const u=uv.getX(i),v=uv.getY(i);
      if(part==='head'&&(u!==.875||v!==.125))face.expandByPoint(new THREE.Vector2(u,v));
      points.push({part,x:position.getX(i),y:position.getY(i),z:position.getZ(i),
        r:color.getX(i),g:color.getY(i),b:color.getZ(i)});
    }
    assert.ok(!face.isEmpty()&&!face.containsPoint(new THREE.Vector2(.875,.125)));
    faces.add(face.getCenter(new THREE.Vector2()).toArray().join('/'));
    const head=points.filter(p=>p.part==='head');
    const sleeves=points.filter(p=>p.part.endsWith('sleeve'));
    if(coach==='pool'){
      assert.ok(!head.some(p=>p.y>14&&p.z>8&&p.b>.42&&p.g>.34&&p.r<.12),'keep the brow free of goggles');
      assert.ok(head.some(p=>p.y>13&&Math.abs(p.x)>7&&p.r>.18&&Math.abs(p.r-p.b)<.06),'greying temples');
    }
    if(coach==='magara'){
      assert.ok(sleeves.some(p=>p.b>p.r*3&&p.b>p.g),'navy blazer');
      const crown=head.filter(p=>p.y>19&&p.b>p.r*.85);
      assert.ok(crown.some(p=>p.r>.35)&&crown.some(p=>p.r<.07),'silver and dark strands across the short part');
      for(const side of [-1,1]){
        const rim=head.filter(p=>p.z>9&&p.x*side>2&&p.x*side<5&&p.b>p.r&&p.r>.09);
        assert.ok(rim.some(p=>p.y>13.4)&&rim.some(p=>p.y<10.6),'oval wire frames curve above and below both eyes');
      }
      assert.ok(points.some(p=>p.part==='waist'&&p.z>12&&p.y>20&&p.y<31&&Math.abs(p.x)<3&&p.b>p.g&&p.b>.15),
        'a blue tie lies on top of the shirt');
    }
    if(coach==='proof'){
      assert.ok(sleeves.some(p=>Math.min(p.r,p.g,p.b)>.57),'pale shirt sleeves');
      assert.ok(head.some(p=>p.z>9.5&&p.r<.06&&p.y>11&&p.y<14),'dark spectacle frames');
    }
    if(coach==='yosan'){
      assert.ok(sleeves.some(p=>p.r>.025&&p.b>p.r&&p.b<p.r*2),'charcoal jacket');
      assert.ok(points.some(p=>p.part==='waist'&&p.y>19&&p.z>12&&p.r>.22&&p.r>p.g*3),'muted red necktie');
      assert.ok(head.some(p=>p.y>18&&p.y<20&&p.z>7.8&&Math.abs(p.x)<1&&p.r<.05),'lower hairline over the brow');
      for(const side of [-1,1]){
        const rim=head.filter(p=>p.z>8&&p.x*side>2&&p.y>9&&p.y<15&&p.r<.015);
        const height=Math.max(...rim.map(p=>p.y))-Math.min(...rim.map(p=>p.y));
        assert.ok(Math.abs(height/3.2-1.2)<.04,'taller frames, including when the painting is still loading');
        assert.ok(rim.some(p=>p.x*side>4.5&&p.y>13.9)&&rim.some(p=>p.x*side>4.5&&p.y<10.5),'thick rectangular corners');
        assert.ok(head.some(p=>p.x*side>1.1&&p.x*side<1.5&&Math.abs(p.y-8.4)<.01&&p.z>9.78),'both sides of the wider nose have depth');
        assert.ok(head.some(p=>p.x*side>7&&p.y>11&&p.y<16&&p.b>.15&&p.r>.15),'grey at each temple');
      }
      assert.ok(head.some(p=>p.y>22&&p.r<.025),'black hair brushed back from the face');
    }
    if(coach==='mentor'){
      assert.ok(sleeves.some(p=>p.r>.4&&p.r>p.g*3),'red shoulder trim');
      const top=Math.max(...head.map(p=>p.y));
      for(const s of [-1,1])assert.ok(head.some(p=>p.y>=top-.8&&p.x*s>6&&p.r<.08),
        'the flat top stays broad on both sides');
    }
  }
  assert.equal(faces.size,6);
  assert.ok(width.soccer>width.pool&&width.soccer<width.mentor,'a fuller build for the soccer coach');
  assert.ok(width.magara>width.proof&&width.magara<width.soccer,'an ordinary build between the slim chemist and stocky coach');
});

test('Ninomiya’s eraser stays with the attacking hand and the contact point follows its felt end',t=>{
  const {frame,bodies,bone,people}=crowd();
  t.after(()=>people.dispose());
  for(const punchSide of [-1,1])for(const dir of [0,Math.PI/2,Math.PI]){
    const [hit]=frame({kind:'teacher',coach:'recruit',dir,pose:'attack',melee:'wipe',punchSide,swing:.32});
    assert.ok(bone('grip').distanceTo(bone(punchSide===1?'left hand':'right hand'))<.08);
    const tool=bodies()[0].skeleton.getBoneByName('grip');
    assert.ok(tool.scale.z>1.3,'the teacher’s eraser should be readable in a crowded classroom');
    const tip=tool.localToWorld(new THREE.Vector3(0,0,16.5));
    assert.ok(tip.distanceTo(new THREE.Vector3(hit.x,hit.lift,hit.y))<.02,'the contact must clear the knuckles');
  }
});

test('each human teacher alternates distinct high and low attacks without changing skins',t=>{
  const {frame,bodies,people}=crowd();
  t.after(()=>people.dispose());
  for(const coach of ['pool','magara','proof','mentor','recruit','english','dojo','kendo','math','soccer','artist','physics','yosan','turf']){
    const actor={kind:'teacher',coach,dir:Math.PI/2};
    frame(actor);
    const mesh=bodies()[0];
    for(const punchSide of [-1,1]){
      const jab=frame({...actor,punchSide,pose:'attack',melee:'fists',swing:.32})[0];
      const kick=frame({...actor,punchSide,pose:'kick',melee:'kick',swing:.4})[0];
      assert.ok(jab.y>7.58&&kick.y>7.77&&jab.lift>kick.lift+.17,coach+' changes striking height');
      assert.equal(bodies()[0],mesh,'same skin for both strikes');
    }
  }
});

test('the kendo teacher swings down through men and keeps both hands on the shinai, even for the regular thrust',t=>{
  const {frame,bodies,bone,people}=crowd();
  t.after(()=>people.dispose());
  for(const dir of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const stroke=(melee,swing)=>{
      const [hit]=frame({kind:'teacher',coach:'kendo',dir,pose:'attack',melee,punchSide:-1,swing});
      const grip=bodies()[0].skeleton.getBoneByName('grip');
      const h=bone('grip'),tip=grip.localToWorld(new THREE.Vector3(0,0,102));
      for(const hand of ['left hand','right hand']){
        const palm=bodies()[0].skeleton.getBoneByName(hand).localToWorld(new THREE.Vector3(0,-5.17,0));
        const local=grip.worldToLocal(palm);
        assert.ok(Math.hypot(local.x,local.y)<1.8&&Math.abs(local.z)<14,'both palms wrap the bamboo handle');
      }
      const reach=(tip.x-h.x)*Math.cos(dir)+(tip.z-h.z)*Math.sin(dir);
      return {hit,tip,reach};
    };
    const men=stroke('men',.32),finish=stroke('men',.55),thrust=stroke('fists',.32);
    assert.ok(men.hit.lift>thrust.hit.lift+.14&&finish.tip.y<men.tip.y-.45,'men follows through after contact');
    assert.ok(men.reach>.82&&thrust.reach>.94,'both strokes aim at the opponent');
  }
});

test('Kuramoto carries a schoolbook against his chest as he walks',t=>{
  const {frame,bone,people}=crowd();
  t.after(()=>people.dispose());
  for(const dir of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    for(const phase of [0,Math.PI/2,-Math.PI/2]){
      const [hit]=frame({kind:'teacher',coach:'kuramoto',dir,moving:phase!==0,phase});
      assert.equal(hit,undefined,'no attack');
      const book=bone('grip'),waist=bone('waist');
      assert.ok(book.distanceTo(bone('right hand'))<.1,'keep a hand wrapped around the cover');
      assert.ok(book.y>waist.y+.16&&book.y<waist.y+.37,'book is held at chest height');
      assert.ok((book.x-waist.x)*Math.cos(dir)+(book.z-waist.z)*Math.sin(dir)>.12,'book clears the shirt');
    }
  }
});

test('the soccer coach wears maroon and matches dialogue portrait 12, never the kendo master',()=>{
  const {frame,bodies,people}=crowd();
  for(const pose of ['guard','attack','down']){
    frame({kind:'teacher',coach:'soccer',variant:1,pose});
    const m=bodies()[0],{position,skinIndex,uv,color}=m.geometry.attributes;
    const face=new Set(),maroon=new Set();
    for(let i=0;i<position.count;i++){
      const part=m.skeleton.bones[skinIndex.getX(i)].name,u=uv.getX(i),v=uv.getY(i);
      if(part==='head'&&(u!==.875||v!==.125))face.add(Math.floor(4*u)+4*Math.floor(4*(1-v)));
      const r=color.getX(i),g=color.getY(i),b=color.getZ(i);
      if(r>.12&&r>b*2&&b>g*2)maroon.add(part);
    }
    assert.deepEqual([...face],[6],'the moustached portrait is reserved for the kendo master');
    for(const part of ['waist','left sleeve','right sleeve','left thigh','right thigh'])
      assert.ok(maroon.has(part),part);
  }
  people.dispose();
});

test('perched PE teachers sit on the 76cm desktop, legs clear of the lip, and follow the player without turning their bodies',()=>{
  const {frame,bone,bodies,people}=crowd();
  for(const coach of ['mentor','pool','soccer','dojo','kendo','turf']){
    const actor={kind:'teacher',coach,pose:'perched'};
    frame({...actor,gaze:-1});
    const mesh=bodies()[0],waist=bone('waist'),head=mesh.skeleton.getBoneByName('head');
    assert.ok(waist.y>.82&&waist.y<.89,coach+' has his hips just above the tabletop');
    for(const side of ['left','right']){
      const knee=bone(side+' shin'),foot=bone(side+' shoe');
      assert.ok(knee.z>waist.z+.3&&Math.abs(knee.y-waist.y)<.05,coach+' rests his thighs horizontally');
      assert.ok(foot.y>.3&&foot.y<.5&&Math.abs(knee.z-foot.z)<.09,coach+' lets both legs hang');
    }
    const {position,skinIndex}=mesh.geometry.attributes;
    let seat=Infinity;
    for(let i=0;i<position.count;i++){
      const point=mesh.localToWorld(mesh.getVertexPosition(i,new THREE.Vector3()));
      if(point.z<=waist.z+.13)seat=Math.min(seat,point.y);
      if(/shin|shoe/.test(mesh.skeleton.bones[skinIndex.getX(i)].name))
        assert.ok(point.z>waist.z+.13,coach+' clears the desk edge');
    }
    assert.ok(Math.abs(seat-.76)<.005,coach+' sits flush on the desk at '+seat);
    assert.ok(head.rotation.y<-.3);
    frame({...actor,t:3,gaze:1});
    assert.equal(bodies()[0],mesh);
    assert.ok(head.rotation.y>.3);
    assert.equal(waist.distanceTo(bone('waist')),0,'no walking or shifting while watching');
  }
  people.dispose();
});

test('both dumbbells move with the seated coaches, clear of the desktop, without changing the target or rebuilding a rig each rep',t=>{
  const {frame,bone,bodies,people}=crowd();
  t.after(()=>people.dispose());
  for(const coach of ['mentor','pool','soccer','dojo','kendo']){
    const seated={kind:'teacher',coach,pose:'perched',gaze:.6};
    frame(seated);
    const mesh=bodies()[0],anchors=['waist','head','left shoe','right shoe'],fixed=anchors.map(bone);
    function checkPlates(visible){
      assert.ok(bodies()[0]===mesh,'the same teacher must remain at his desk through the camera cut');
      const {position,skinIndex}=mesh.geometry.attributes;
      for(const side of ['left','right']){
        const bounds=new THREE.Box3();
        for(let i=0;i<position.count;i++)if(mesh.skeleton.bones[skinIndex.getX(i)].name===side+' dumbbell')
          bounds.expandByPoint(mesh.localToWorld(mesh.getVertexPosition(i,new THREE.Vector3())));
        assert.ok(!bounds.isEmpty());
        const span=bounds.getSize(new THREE.Vector3()).x;
        if(visible)assert.ok(span>.26&&bounds.getCenter(new THREE.Vector3()).distanceTo(bone(side+' hand'))<.07,
          'the full bar stays in the hand');
        else assert.ok(bounds.getSize(new THREE.Vector3()).length()<1e-6,'no dumbbells before or after the fight');
      }
    }
    checkPlates(false);
    for(const workout of ['curl','press']){
      let low,previous=0;
      for(const rep of [0,.25,.5,.75,1]){
        const [hit]=frame({...seated,workout,rep});
        assert.equal(hit,undefined,'only the boss fights');
        if(!rep)low=bone('left hand');
        checkPlates(true);
        for(const [i,name] of anchors.entries())
          assert.equal(fixed[i].distanceTo(bone(name)),0,'the exercise must not raise the seated body');
        for(const side of ['left','right']){
          const hand=bone(side+' hand'),elbow=bone(side+' cuff');
          assert.ok(hand.y>previous&&hand.y>fixed[0].y+.2,'both weights rise clear of the knees');
          assert.ok(hand.distanceTo(elbow)>.24&&hand.distanceTo(elbow)<.31,'keep forearm length');
          if(rep===1){
            assert.ok(hand.y-low.y>.18,'the repetition must read at a distance');
            assert.equal(hand.y>bone('head').y,workout==='press','only the overhead press goes above the head');
          }
        }
        previous=bone('left hand').y;
      }
    }
    frame(seated);
    checkPlates(false);
  }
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

test('practice partners keep their kit on the same rig and release only one ball or bowstring',()=>{
  const {frame,bone,bodies,people}=crowd();
  function gear(sport,charge=0,pose='guard'){
    frame({kind:'enemy',variant:3,year:2,sport,pose,charge});
    const model=bodies()[0],{position,skinIndex}=model.geometry.attributes;
    const grip=model.skeleton.bones.indexOf(model.skeleton.getBoneByName('grip'));
    const bounds=new THREE.Box3();
    for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===grip)
      bounds.expandByPoint(model.localToWorld(model.getVertexPosition(i,new THREE.Vector3())));
    return bounds.getSize(new THREE.Vector3());
  }
  const rest=gear('archery'),archer=bodies()[0];
  assert.ok(rest.y>1.8&&rest.y<2.3,'the asymmetric bow is taller than its archer');
  const hand=bone('left hand'),draw=bone('right hand');
  gear('archery',.95);
  assert.equal(bodies()[0],archer);
  assert.ok(bone('left hand').z>hand.z+.15&&bone('right hand').z<draw.z-.08,'the hands separate during the warning');
  assert.ok(bone('left hand').distanceTo(bone('grip'))<.08);
  assert.ok(bone('right hand').distanceTo(bone('nock'))<.08);
  gear('archery',0,'attack');
  assert.ok(bone('nock').distanceTo(bone('grip'))<.2,'the string has sprung forward on release');
  const ball=gear('basket'),player=bodies()[0];
  assert.ok(ball.x>.2&&ball.x<.27&&Math.abs(ball.x-ball.y)<.02);
  assert.ok(gear('basket',.4).length()<.01,'the arc now owns the ball');
  assert.equal(bodies()[0],player);
  assert.ok(gear('basket').x>.2);
  assert.equal(gear('').length(),0,'a regular pupil never inherits the previous partner’s equipment');
  people.dispose();
});

test('the geography teacher’s sculpted face and short bob share the rig with the shield and weapons',()=>{
  const {frame,bodies,people}=crowd();
  const draw=beam=>frame({kind:'cartographer',beam,charge:1});
  draw('rifle');
  const [model]=bodies();
  const {position,color,skinIndex,uv}=model.geometry.attributes;
  // Inspect the painted parts on the rig rather than the teacher's display name.
  function points(part,filter=()=>true){
    const joint=model.skeleton.bones.indexOf(model.skeleton.getBoneByName(part));
    const bounds=new THREE.Box3();
    for(let i=0;i<position.count;i++){
      if(skinIndex.getX(i)===joint&&filter(color.getX(i),color.getY(i),color.getZ(i)))
        bounds.expandByPoint(model.getVertexPosition(i,new THREE.Vector3()));
    }
    assert.ok(!bounds.isEmpty(),part);
    return bounds;
  }
  const red=(r,g,b)=>r>.46&&r>g*4&&r>b*3;
  const yellow=(r,g,b)=>r>.54&&g>.29&&b<.11;
  const width=b=>b.max.x-b.min.x, span=b=>b.max.distanceTo(b.min);
  const joint=model.skeleton.bones.indexOf(model.skeleton.getBoneByName('head'));
  const cheeks=new THREE.Box3();
  for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===joint&&uv.getX(i)!==.875){
    assert.ok(uv.getX(i)>=.375&&uv.getX(i)<=.5&&uv.getY(i)>=.25&&uv.getY(i)<=.375,
      'the geography portrait has its own atlas cell');
    if(Math.abs(position.getX(i))>7)assert.ok((uv.getX(i)-.4375)*position.getX(i)>0,
      'the portrait stays on its own side of the cheek near either ear');
    if(position.getZ(i)>0)cheeks.expandByPoint(new THREE.Vector3().fromBufferAttribute(position,i));
  }
  assert.ok(width(cheeks)>14&&cheeks.max.z-cheeks.min.z>9,'a curved face with a projecting nose');
  const bob=points('head',(r,g,b)=>Math.max(r,g,b)<.08);
  assert.ok(width(bob)>18&&bob.max.y-bob.min.y>21,'the bob comes down to the jaw');
  assert.ok(width(points('head'))<26,'the old helmet and antennae have gone');
  assert.ok(width(points('waist',yellow))>27,'paired chest vents');
  assert.ok(width(points('waist',(r,g,b)=>b>.35&&b>r*4&&b>g*2))>33,'blue breastplate');
  for(const leg of ['left','right'])assert.ok(points(leg+' shoe',red).max.y<=10,'red toes and soles below the ankle');
  for(const weapon of ['rifle','saber','rifle']){
    draw(weapon);
    assert.equal(bodies()[0],model);
    const shield=points('shield',red),cross=points('shield',yellow);
    assert.ok(shield.min.x>0&&shield.max.y-shield.min.y>63&&width(cross)>12);
    assert.equal(span(points('rifle'))>50,weapon==='rifle','the rifle cannot protrude through the sword');
    assert.equal(span(points('light blade'))>95,weapon==='saber');
    assert.equal(span(points('saber grip'))>15,weapon==='saber');
  }
  people.dispose();
});

test('the geography teacher towers just above a senior and carries both tools on one animated rig',()=>{
  const {frame,bone,bodies,people}=crowd();
  const size=()=>new THREE.Box3().setFromObject(bodies()[0],true);
  frame({kind:'student',year:6,hasBag:false});
  const senior=size().max.y;
  const render=opts=>frame({kind:'cartographer',year:1,pose:'guard',...opts})[0];
  render();
  const robot=bodies()[0],height=size().max.y;
  assert.ok(height/senior>1.11&&height/senior<1.17,'one size above a high-school senior');
  assert.ok(Math.abs(size().min.y)<.02);
  assert.ok(robot.geometry.index.count<40000);
  for(const f of Object.values(robot.geometry.attributes))assert.ok(f.array.every(Number.isFinite));
  for(const dir of [0,Math.PI/4,Math.PI/2,Math.PI,Math.PI*1.5]){
    const tip=(beam,swing)=>render({beam,dir,pose:'attack',swing});
    const shot=tip('rifle',.32);
    assert.ok(Math.abs(shot.x-3-1.05*Math.cos(dir))<.03);
    assert.ok(Math.abs(shot.y-7-1.05*Math.sin(dir))<.03);
    assert.ok(Math.abs(shot.lift-1.34)<.03);
    const before=tip('saber',.12),cut=tip('saber',.32),after=tip('saber',.55);
    const lateral=v=>(v.x-3)*Math.sin(dir)-(v.y-7)*Math.cos(dir);
    assert.ok(lateral(before)*lateral(after)<-.2,'the blade must cut across the aim line');
    assert.ok(Math.abs(lateral(cut))<.03);
    assert.ok(Math.hypot(cut.x-3,cut.y-7)>1.75);
    assert.equal(bodies()[0],robot,'switching attacks reuses the same skinned mesh');
  }
  // A tapered edge must not extend past the effect or out of the back of
  // the arm when the blade stretches to full length.
  const tip=render({beam:'saber',pose:'attack',swing:.32});
  const blade=robot.skeleton.bones.indexOf(robot.skeleton.getBoneByName('light blade'));
  const {position,skinIndex}=robot.geometry.attributes,points=new THREE.Box3();
  for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===blade){
    points.expandByPoint(robot.localToWorld(robot.getVertexPosition(i,new THREE.Vector3())));
  }
  // The blade starts at the hilt and reaches the same tip used by the attack effect.
  assert.ok(Math.abs(points.min.z-bone('grip').z-.138)<.02&&Math.abs(points.max.z-tip.y)<.02);
  render({moving:true,phase:Math.PI});
  assert.ok(bone('right shoe').y>bone('left shoe').y+.06);
  render({pose:'bow'});
  assert.ok(bone('head').y<height-.31);
  people.dispose();
});

test('downed figures rest across the impact point, with no walking, attacks or floating gear',()=>{
  const {frame,bodies,people}=crowd();
  const lift=1.7;
  for(const actor of [
    {kind:'enemy',year:1},{kind:'enemy',variant:5},{kind:'teacher',coach:'math'},{kind:'teacher',coach:'dojo',martial:'judo'},
    {kind:'passer',variant:1},{kind:'visitor'},{kind:'cartographer'},
    {kind:'enemy',martial:'kendo'},{kind:'enemy',sport:'archery'},{kind:'enemy',sport:'basket'}
  ]){
    const rest={...actor,lift,pose:'down',dir:0};
    frame({...rest,pose:'attack',swing:.32});
    const [hit]=frame(rest);
    assert.equal(hit,undefined,'no active hand or beam');
    const body=bodies()[0],bounds=new THREE.Box3().setFromObject(body,true);
    assert.ok(Math.abs(bounds.min.y-lift)<.02,'rests on the local floor');
    assert.ok(bounds.max.y-lift<.62,'no standing limbs or raised weapons');
    assert.ok(bounds.min.x<2.42&&bounds.max.x>3.58,'the body spans both sides of the impact');
    const joints=()=>body.skeleton.bones.map(b=>b.matrixWorld.toArray());
    const first=joints();
    frame({...rest,moving:true,run:true,phase:1,t:2,charge:.7,recoil:.8});
    assert.deepEqual(joints(),first,'neither idle breathing nor leftover attack state moves a downed actor');
    frame({...rest,pose:'idle'});
    assert.ok(new THREE.Box3().setFromObject(body,true).max.y>lift+1.3,'the same rig can stand again');
  }
  people.dispose();
});
