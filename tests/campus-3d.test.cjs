const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const f of ['three.min','route','school','campus','walk','hallway','plateau-data','landmarks',
    'locations-3d','world-3d','campus-3d'])require('../'+f+'.js');
const L=JohokuLocations3D,W=JohokuWalk;
const spot=id=>L.ground(W.spots.find(p=>p.id===id));
function campus(options={}){
  const w=JohokuWorld3D.builder(),scene=new THREE.Scene(),signs=[],planes=[];
  const poly=w.poly,quad=w.quad,panels=new Set();
  w.poly=(...args)=>{planes.push(args);poly(...args);};
  w.quad=(...args)=>{panels.add(args[4]);quad(...args);};
  w.sign=(x,y,z,l,h,label)=>signs.push(label);
  // Keep the mesh checks independent of the browser's shadow atlas.
  w.shade=()=>{};
  JohokuCampus3D.build(w,options);
  const layer=w.finish(scene);
  scene.updateMatrixWorld(true);
  function sample(x,y,height,dx=0,dy=0,dz=-1){
    const cast=new THREE.Raycaster(new THREE.Vector3(x,height,y),new THREE.Vector3(dx,dz,dy));
    const hit=cast.intersectObjects(layer.root.children.filter(m=>m.visible))[0];
    assert.ok(hit,'no surface under '+[x,y]);
    const g=hit.object.geometry;
    return {height:hit.point.y,distance:hit.distance,color:new THREE.Color().fromBufferAttribute(g.attributes.color,hit.face.a),
      occlusion:g.attributes.cutProfile.getX(hit.face.a)};
  }
  return {layer,signs,planes,panels,sample,under:(x,y,height=2)=>sample(x,y,height)};
}

test('the PLATEAU school roof keeps its real courtyard; the gate, towers and wings bear distinct names',()=>{
  const {planes,signs,layer}=campus();
  const roof=L.roof();
  const plane=planes.find(([ring,,color,surface,holes])=>ring.length===roof.outline.length&&holes?.length);
  assert.ok(plane);
  assert.deepEqual(plane[0],roof.outline);
  assert.deepEqual(plane[4],roof.holes);
  assert.ok(Math.abs(plane[1]-JohokuPlateau.school.h)<.01);
  for(const label of ['J-Poku Gakuen','J-Poku','中学棟','高校棟','共通棟','講堂','柔道場','剣道場','弓道場'])
    assert.ok(signs.includes(label),label);
  for(const m of layer.root.children){
    const g=m.geometry;
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    assert.ok(g.attributes.normal.array.every(Number.isFinite));
  }
  layer.dispose();
});

test('the stepped school wings enclose planted courts and the glazed bridge clears the walk below',()=>{
  const {under,layer}=campus();
  const top=(x,y)=>under(x*L.unit,y*L.unit,32);
  const junior=top(52,266).height;
  assert.ok(top(54,314).height<junior-2,'lower link leaves three taller sides around the junior court');
  for(const [x,y] of [[81,314],[311,321]]){
    const crown=top(x,y).height;
    assert.ok(crown>2&&crown<junior,'courtyard planting, open to the sky');
  }
  assert.ok(top(180,338).height>top(214,327).height+2,'the gym rises above its common-wing terrace');
  const hall=top(357,477);
  assert.ok(hall.color.b>.5&&hall.color.r>.5,'pale metal roof over the auditorium');
  const terrace=top(136,324);
  assert.ok(terrace.height>3.28&&terrace.height<4,'outside edge of the glass bridge');
  assert.ok(top(136,310).height>6.5);
  const lintel=top(266,243);
  assert.ok(lintel.height>6.5&&lintel.height<8,'beam spanning the stair columns');
  assert.equal(lintel.occlusion,2,'the lintel and the columns use the same cutaway');
  assert.ok(top(266,254).height<4,'daylight still reaches the open landing');
  layer.dispose();
});

test('the clock tower carries the school crest on the gate-facing side',t=>{
  const crest={id:'crest',naturalWidth:370,complete:true};
  const previous=globalThis.document;
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  globalThis.document={getElementById:id=>id==='crest'?crest:null};
  const {signs,layer}=campus();
  assert.ok(signs.includes(crest));
  layer.dispose();
});

test('the entry lane, entrances and overhead bridges leave two metres for the walking character',()=>{
  const {under,layer}=campus();
  for(const id of ['gate','junior','common','senior','budo','kendo','basketball','tennis','hall','clock','car','office','archery','field']){
    const p=spot(id);
    assert.ok(Math.abs(under(p.x,p.y).height)<.09,id);
  }
  for(let y=539;y>401;y--){
    const p=L.ground({x:304,y});
    assert.ok(Math.abs(under(p.x,p.y).height)<.09,'gate approach '+y);
  }
  for(const [x,y,w,h] of JohokuCampus.site.bridges){
    const p=L.ground({x:x+w/2,y:y+h/2});
    assert.ok(Math.abs(under(p.x,p.y).height)<.09);
  }
  layer.dispose();
});

test('narrow paved lanes stay outside the sports fence, with trees beyond the west path',()=>{
  const {layer,under}=campus();
  const [[east,south],[west]]=JohokuCampus.site.outline,u=L.unit;
  for(const [x,y] of [[east*u-2,132*u],[248*u,south*u-2],[west*u+2,205*u]]){
    const road=under(x,y);
    assert.ok(road.height>-.3&&road.height<0&&Math.abs(road.color.r-road.color.b)<.022,'pavement below school level');
    assert.equal(W.walkable(x/u,y/u),false,'scenery cannot extend the walkable area');
  }
  const heights=Array.from({length:24},(_,i)=>under(west*u+7,(95+i*6)*u,12).height);
  assert.ok(heights.filter(z=>z>2).length>=5,'a line of trees by the pitch');
  for(const id of ['south','west']){
    const p=spot(id);
    assert.ok(Math.abs(under(p.x,p.y,9).height)<.05,id+' stays clear');
  }
  layer.dispose();
});

test('all twenty stair treads meet the landing, overlooking handball, football and rugby on dirt',()=>{
  const {under,layer,signs}=campus();
  const {steps,ground,courts}=JohokuCampus.site;
  for(let i=0;i<20;i++){
    const p=L.ground({x:steps.x+steps.w/2,y:steps.y+(i+.5)*steps.h/20});
    assert.ok(Math.abs(under(p.x,p.y,p.lift+1.9).height-p.lift)<.01,'tread '+i);
  }
  const p=spot('passage');
  assert.ok(Math.abs(under(p.x,p.y,p.lift+1.9).height-p.lift)<.01);
  for(const label of ['ハンドボール部','サッカー部','ラグビー部'])assert.ok(signs.includes(label),label);
  for(const court of Object.values(courts)){
    const {x,y}=L.ground({x:court.x+court.w*.3,y:court.y+court.h*.71});
    const {color}=under(x,y);
    assert.ok(color.r>color.g&&color.g>color.b,'shared earthen ground');
    assert.ok(court.x>=ground.x&&court.y>=ground.y);
  }
  layer.dispose();
});

test('the festival paint appears on the landing and the parked vehicle persists after the story changes its finish',()=>{
  const a=campus(),b=campus({festival:true,charred:true});
  assert.ok(!a.signs.includes('J北祭')&&b.signs.includes('J北祭'));
  assert.ok(!b.signs.some(s=>s.includes('上板橋')),'the ticket on the landing conceals the station');
  JohokuLandmarks.stationMosaic(1,(u,v,color)=>assert.ok(b.panels.has(color),'the ticket keeps a mosaic'));
  const {x,y,w,h}=W.car;
  const p=L.ground({x:x+w/2,y:y+h/2});
  const white=a.under(p.x,p.y,3),charred=b.under(p.x,p.y,3);
  assert.ok(white.height>1.4&&charred.height>1.1);
  assert.ok(white.color.r>charred.color.r*3);
  a.layer.dispose();b.layer.dispose();
});

test('the 高３ Pajero has a raised replacement bonnet but a still-blackened roof',()=>{
  const {under,layer}=campus({charred:true,repairing:true});
  const {x,y,w,h,angle}=W.car,p=L.ground({x:x+w/2,y:y+h/2});
  const center=dy=>under(p.x-dy*Math.sin(angle),p.y+dy*Math.cos(angle),3);
  const bonnet=center(1.54),roof=center(-1.1);
  assert.ok(bonnet.height>1.8,'the bonnet must be visibly propped open');
  assert.ok(bonnet.color.r>roof.color.r*3,'replacement panels stand out against the remaining soot');
  layer.dispose();
});

test('the art crew paints on flat tarps between the columns, leaving the crossing open',()=>{
  const {under,layer}=campus({festival:true});
  const {x,y,lift}=spot('passage'),back=y+JohokuCampus.site.atrium.h*L.unit/2;
  const paint=(dx,dy)=>under(x+dx,y+dy,lift+2.75);
  for(const dy of [-1,0,1,back-y-.87]){
    assert.ok(paint(0,dy).height<lift+.025,'the banner is on the ground, not an upright wall');
  }
  const navy=paint(-2.8,-1).color,blue=paint(-4.07,0).color,gold=paint(1.35,-.91).color;
  assert.ok(navy.b>navy.r*3&&blue.b>navy.b*2,'navy cloth over brighter blue tarps');
  assert.ok(gold.r>gold.g&&gold.g>gold.b*2,'painted moon');
  // The large hand-painted lettering is separate geometry from the printed sign.
  const gap=paint(-2.94,-.28).color,stem=paint(-1.99,.13).color;
  assert.ok(gap.b>gap.r*3&&stem.r>stem.b*2,'the J on the cloth has an open left and an ivory downstroke');
  for(const [a,b] of [[x-3.5,back-.58],[x+JohokuCampus.site.atrium.w*L.unit/2-.5,back-1.32]]){
    const bag=under(a,b,lift+.88);
    assert.ok(bag.height>lift+.35&&bag.height<lift+.68&&bag.color.r<.08,'dark school bags');
    assert.equal(W.walkable(a/L.unit,b/L.unit),false,'bags stay in the existing wall margin');
  }
  layer.dispose();
});

test('the permanent landing has paired red pavers, a silver drain and two crossing concrete braces',()=>{
  const {under,sample,layer}=campus();
  const {x,y,lift}=spot('passage'),back=y+JohokuCampus.site.atrium.h*L.unit/2;
  const paving=under(x+.1,y+.1,lift+.7).color;
  assert.ok(paving.r>paving.g*2&&paving.g>paving.b);
  const drain=under(x,y-(back-y)+.24,lift+.7).color;
  assert.ok(drain.g>.41&&Math.abs(drain.r-drain.g)<.08,'silver transverse grate');
  for(const offset of [-1.7,1.7])for(const z of [.92,2.42]){
    const brace=sample(x+offset,back-1,lift+z,0,1,0);
    assert.ok(brace.distance<.74&&brace.color.r>.36,'full X over the rear wall');
  }
  layer.dispose();
});

test('the proper auditorium entrance, gate stripe and office sculpture group distinguish the approaches',()=>{
  const {sample,under,signs,layer}=campus();
  assert.ok(signs.includes('J北講堂'));
  const gate=spot('gate');
  const band=sample(gate.x+4,gate.y+.7,1.23,0,-1,0).color;
  assert.ok(band.g>.16&&band.b>band.r*2,'turquoise gate band');
  const front=JohokuCampus.site.buildings.hall.x*L.unit,mid=spot('hall').y;
  const stone=sample(front-1,mid,3.43,1,0,0).color;
  assert.ok(stone.r>stone.g*2.5&&stone.r>stone.b*1.65,'burgundy lintel');
  const stonework=sample(front-1,mid-2,.91,1,0,0).color;
  assert.ok(stonework.r>stonework.g*2.5,'no protruding window sill through the entrance');
  for(const s of [-1,1]){
    const rail=under(front-1.75,mid+s*3.375,1.3);
    assert.ok(rail.height>.75&&rail.height<1.12,'paired metal handrails');
    const handle=sample(front-1,mid+s*.26,1.08,1,0,0);
    assert.ok(handle.distance<.61&&handle.color.g>.35,'paired door pulls');
  }
  const door=W.fixtures.doors.find(p=>p.id==='office');
  for(const dx of [-7,-5.2]){
    const x=door.x*L.unit+dx*Math.cos(door.angle)-.51*Math.sin(door.angle);
    const y=door.y*L.unit+dx*Math.sin(door.angle)+.51*Math.cos(door.angle);
    const bust=under(x,y,2.4);
    assert.ok(bust.height>1.75&&bust.color.g>bust.color.r*1.3,'patinated bronze on the plinth');
    assert.equal(W.walkable(x/L.unit,y/L.unit),false,'sculpture stays off the path');
  }
  layer.dispose();
});

test('the planters, benches, signboards and entrance supports sit on their walking obstacles',()=>{
  const {under,layer}=campus();
  const f=W.fixtures;
  for(const [kind,items] of Object.entries({trees:f.trees,benches:f.benches,boards:f.boards,
      signs:f.signs,hedges:f.hedges,columns:f.columns})){
    for(const [x,y] of items){
      const p=L.ground({x,y});
      assert.equal(W.walkable(x,y),false,kind+' collision '+[x,y]);
      // The centre of a bench lies in the gap between two wood slats.
      assert.ok([0,.04,-.04].some(offset=>under(p.x+offset,p.y+offset,p.lift+4).height>p.lift+.065),
        kind+' visible at '+[x,y]);
    }
  }
  layer.dispose();
});

test('camera cuts the overhead storeys wide, keeps the stairs intact and only clips a car directly in front',()=>{
  const {under,layer}=campus();
  const p=spot('passage');
  // The landing itself is open to the sky. The obstructing wing is between
  // the elevated camera and the landing, seven metres along the sightline.
  const wing=under(p.x+7*.32,p.y+7,30);
  assert.equal(wing.occlusion,1,'upper school roof');
  assert.ok(wing.height>10);
  assert.equal(under(p.x,p.y,4).occlusion,2,'landing');
  assert.equal(under(266*L.unit,226*L.unit,3).occlusion,2,'steps');
  const {x,y,w,h}=W.car;
  assert.equal(under((x+w/2)*L.unit,(y+h/2)*L.unit,3).occlusion,2,'parked car');
  const q=spot('field');
  assert.equal(under(q.x,q.y).occlusion,0,'cutaway settings are scoped to the block');
  layer.dispose();
});

test('a horizontal key across the landing reaches the opposite door at the live isometric view angle',()=>{
  for(const [from,to,dx] of [['common','senior',1],['senior','common',-1]]){
    const trip=W.create(W.upper[from]);
    const input=JohokuWorld3D.direction(dx,0);
    let reached;
    for(let i=0;i<240&&!reached;i++){
      reached=trip.step(L.unit/60,input);
      assert.ok(W.onLanding(trip.actor),'a horizontal key must not lead the player down the steps');
    }
    assert.equal(reached,to);
    assert.equal(trip.near.id,to);
  }
  const turn=W.create(W.spots.find(s=>s.id==='passage'));
  for(let i=0;i<170;i++)turn.step(L.unit/60,JohokuWorld3D.direction(0,-1));
  assert.ok(turn.actor.y<220,'a deliberate turn still descends the stairs');
  for(let i=0;i<170;i++)turn.step(L.unit/60,JohokuWorld3D.direction(0,1));
  assert.equal(turn.near.id,'passage','walking back up the same treads returns to the landing');
  assert.equal(L.lift(turn.actor),3.4);
});

test('clubs leave the pitch on foot, stay clear through a long fight and turn back smoothly on withdrawal',()=>{
  const trip=W.create(),other=W.create();
  function frame(time,fight,walk=trip){
    const pupils={};
    JohokuCampus3D.practice(walk,time,fight,(key,q,look,dir)=>pupils[key]={...q,...look,dir});
    return pupils;
  }
  const before=frame(0,false);
  assert.equal(Object.keys(before).length,24);
  assert.deepEqual(frame(0,true),before,'nobody jumps away on the first frame');
  let previous=before;
  for(let tick=1;tick<=18*60;tick++){
    const time=tick/60,fight=time<13||time>=14&&time<15;
    const now=frame(time,fight);
    for(const [key,a] of Object.entries(previous)){
      const b=now[key],dx=b.x-a.x,dy=b.y-a.y;
      assert.ok(Math.hypot(dx,dy)<.125,key+' teleported at '+time);
      if(Math.hypot(dx,dy)>.005){
        assert.ok(b.moving&&dx*Math.cos(b.dir)+dy*Math.sin(b.dir)>0,key+' faces the run');
      }
      if(time>=1.8&&time<13){
        const p=L.worldToPitch(b);
        assert.ok(Math.abs(p.x-480)>=610||Math.abs(p.y-332)>=360,key+' reentered the fight');
      }
    }
    if(tick===11*60){
      assert.equal(now.rugby6.moving,false,'watches from the sideline');
      const normal=frame(time,false,other);
      assert.deepEqual(now.handball3,normal.handball3,'unaffected lanes keep practising');
      assert.equal(normal.rugby6.moving,true,'independent campus visits never share a crowd');
    }
    if(tick===13*60+30)assert.ok(now.rugby6.y>previous.rugby6.y,'heads back');
    if(tick===14*60+30)assert.ok(now.rugby6.y<previous.rugby6.y,'turns back for the rematch');
    previous=now;
  }
  assert.equal(previous.rugby6.y,before.rugby6.y);
  assert.equal(previous.rugby6.moving,true,'resumes practice');
});

test('a fight at the far courts makes only the nearby runners and spectators give way',()=>{
  const frame=(trip,t,fighting)=>{
    const actors={};
    JohokuCampus3D.practice(trip,t,fighting,(id,point,look,dir)=>actors[id]={...point,...look,dir});
    return actors;
  };
  for(const id of ['soccer0','rugby8','handball4','rugby6']){
    const trip=W.create({x:296.5,y:151}),center=W.create(trip.actor);
    frame(trip,0,true);frame(center,0,true);
    let last=frame(trip,2,true)[id];
    const spot=L.plan(last);
    assert.ok(W.walkable(spot.x,spot.y));
    Object.assign(trip.actor,spot);
    let moved=false;
    for(let i=1;i<=4*60;i++){
      const time=2+i/60,active=i<=120;
      const pupils=frame(trip,time,active),normal=frame(center,time,active);
      const a=pupils[id],d=Math.hypot(a.x-last.x,a.y-last.y);
      assert.ok(d<.125,id+' must not jump from its lane');
      if(d>.005)assert.ok(a.moving&&(a.x-last.x)*Math.cos(a.dir)+(a.y-last.y)*Math.sin(a.dir)>0,id+' faces its movement');
      const plan=L.plan(a);
      assert.ok(W.onField(plan)&&W.walkable(plan.x,plan.y),id+' stays on the field');
      if(active&&a.run)moved=true;
      if(i===60){
        assert.ok(Math.hypot(a.x-spot.x*L.unit,a.y-spot.y*L.unit)>2.5,id+' leaves the player space to fight');
        assert.ok(moved,id+' runs aside on foot');
      }
      const far=id==='soccer0'?'rugby8':'soccer0';
      assert.deepEqual(pupils[far],normal[far],'a distant lane keeps training');
      if(i===240)assert.deepEqual(a,normal[id],'return to the same drill after combat');
      last=a;
    }
  }
});

test('a handball player can dodge sideways when the other side is blocked by the steps',()=>{
  function runner(trip,time){
    let pose;
    JohokuCampus3D.practice(trip,time,true,(id,point)=>{if(id==='handball4')pose=L.plan(point);});
    return pose;
  }
  const trip=W.create({x:296.5,y:151}),other=W.create(trip.actor);
  runner(trip,0);runner(other,0);
  const crossing=runner(other,4);
  for(let n=-120;n<=60;n++){
    Object.assign(trip.actor,{x:crossing.x+21*n/60,y:crossing.y,dir:0,moving:true});
    const foot=runner(trip,4+n/60);
    assert.ok(W.onField(foot)&&W.walkable(foot.x,foot.y));
    assert.ok(Math.hypot(foot.x-trip.actor.x,foot.y-trip.actor.y)>5,'step out of the lane before the runner arrives');
  }
  // The adjacent drill eventually crosses the corner of the stairwell.
  JohokuCampus3D.practice(other,4,true,(id,point)=>{
    if(id==='handball5')Object.assign(other.actor,L.plan(point));
  });
  for(let n=1;n<=120;n++)JohokuCampus3D.practice(other,4+n/10,true,(id,point)=>{
    if(id==='handball5'){
      const p=L.plan(point);
      assert.ok(W.onField(p)&&W.walkable(p.x,p.y),'the moving lane stays clear of the stair rail');
    }
  });
});

test('walking into the auditorium opens only its roof and returns it on exit',()=>{
  const {layer,under}=campus(),d=JohokuWalk.fixtures.doors.find(d=>d.id==='hall');
  const x=d.x*L.unit+3,y=d.y*L.unit;
  const height=under(x,y,19).height;
  assert.ok(height>9);
  layer.select('hall');
  assert.ok(under(x,y,19).height<.25);
  const school=JohokuCampus.site.buildings.junior;
  assert.ok(under((school.x+2)*L.unit,(school.y+2)*L.unit,20).height>8);
  layer.select();
  assert.equal(under(x,y,19).height,height);
  layer.dispose();
});

test('two pairs of outdoor baskets sit inside a mesh fence with an open path at court level',()=>{
  const {sample,under,signs,layer}=campus();
  const b=JohokuCampus.site.basketball;
  assert.ok(signs.includes('屋外バスケットコート'));
  const center=L.ground({x:b.x+b.w/2,y:b.y+b.h/2});
  for(const side of [1,-1])for(const end of [1,-1]){
    const x=center.x+side*b.w*L.unit/4,y=center.y+end*(b.h/2-3)*L.unit;
    assert.ok(under(x,y,5).height>3,'an overhead support for every basket');
  }
  const edge=(b.x+b.w)*L.unit;
  assert.ok(under(edge,center.y,4).height<.09,'no post or wire across entrance');
  assert.ok(sample(edge,center.y-4,5).height>2.4,'perimeter top rail');
  layer.dispose();
});

test('the forecourt and office path remain paved above the recessed court by the archery range',()=>{
  const {under,layer}=campus(),u=L.unit;
  const {tennis,buildings:{archery}}=JohokuCampus.site;
  const [x,y,w,h]=tennis.find(([,y])=>y>archery.y);
  const tile=under(195.5*u,420.5*u),court=under((x+w/4)*u,(y+h/2)*u);
  assert.ok(tile.height<.02&&tile.color.r>tile.color.g,'the old net is now on the paved side');
  assert.ok(court.height<-.10&&Math.abs(L.lift({x:x+w/4,y:y+h/2})-court.height)<.04);
  assert.ok(under((x+w)*u,(y+h/2)*u,1.5).height>.5,'look across the retaining wall from the paved path');
  layer.dispose();
});
