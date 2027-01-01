const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['three.min','route','school','campus','walk','hallway','world-3d','locations-3d','rooms-3d'])require('../'+file+'.js');
const H=JohokuHall,M=JohokuRooms3D;
test('every interactive classroom has 16 physical desks with a readable chalkboard, doorway and duty surname',()=>{
  for(const room of JohokuCampus.classrooms){
    const signs=[],tops=[],labels=[];
    const fake=new Proxy({sign(x,y,z,w,h,text){signs.push(text);},
      local(x,y,z,a,fn){fn();},box(x,y,z,w,d,h){if(w===1.02&&d===.52)tops.push([x,y]);}},
      {get:(o,k)=>o[k]||(()=>{})});
    M.build(fake,H.study(room.label));
    assert.equal(tops.length,16);
    assert.ok(signs.some(s=>s.includes(room.label)));
    assert.ok(signs.some(s=>s.includes(H.duty(room.label))));
  }
});
test('the reading room, auditorium and both courtyards have reachable aisles around their actual furniture',()=>{
  for(const id of ['library','hall','junior','senior']){
    const room=M.visit(id);
    assert.ok(room.walkable(room.actor.x,room.actor.y));
    for(const [x,y] of [[480,id==='hall'?234:200],[105,252],[815,475],[480,500],[802,173]]){
      room.go(x,y,'there');
      let arrived;
      for(let i=0;i<480&&!arrived;i++){
        arrived=room.step(.05,{});
        assert.ok(room.walkable(room.actor.x,room.actor.y),id);
      }
      assert.equal(arrived,'there',id);
    }
  }
});
test('ascending and descending use the same physical landing and adjacent 3.4m rise',()=>{
  assert.deepEqual(M.stepPoint(0),{x:0,y:0,lift:0});
  for(const sign of [-1,1]){
    const end=M.stepPoint(sign);
    assert.ok(Math.abs(end.lift-sign*3.4)<.01);
    for(let i=1;i<=20;i++)assert.ok(M.stepPoint(sign*i/20).lift*sign>M.stepPoint(sign*(i-1)/20).lift*sign);
  }
});
// Resolve the same nested placements as the renderer. Rotating the floor alone
// must never pass as turning a reader and his chair towards the right wall.
function classroomMesh(room,preview=false){
  const boxes=[],signs=[],levels=[];
  let x=0,y=0,z=0,a=0;
  const xy=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a)];
  const fake=new Proxy({
    local(u,v,h,angle,fn){
      levels.push([x,y,z,a]);[x,y]=xy(u,v);z+=h;a+=angle;
      fn();[x,y,z,a]=levels.pop();
    },
    sign(u,v,h,w,d,text){signs.push({p:xy(u,v),text});},
    box(u,v,h,w,d,t,color,angle=0,surface=''){
      const [l,r]=xy(u,v);
      const c=Math.abs(Math.cos(a+angle)),s=Math.abs(Math.sin(a+angle));
      boxes.push({x:l,y:r,z:z+h,w,d,t,color,surface,dx:w*c+d*s,dy:d*c+w*s});
    }
  },{get:(o,k)=>o[k]||(()=>{})});
  M.build(fake,room,preview);
  return {boxes,signs};
}
test('all four rows face the blackboard on the right, with seats behind the desks and the door on the near side',()=>{
  for(const preview of [false,true]){
    const room=H.study('中1D組'),{boxes,signs}=classroomMesh(room,preview);
    const tables=boxes.filter(b=>b.w===1.02&&b.z===.65);
    const seats=boxes.filter(b=>b.w===.482&&b.t===.164);
    assert.equal(tables.length,16);
    assert.equal(seats.length,16);
    assert.equal(new Set(tables.map(b=>b.y.toFixed(2))).size,4);
    const board=signs.find(s=>s.text.includes(room.label));
    assert.ok(board.p[0]>8.1&&Math.abs(board.p[1]+4.2)<.4);
    for(const [i,d] of room.desks.entries()){
      const x=(d.x-158)/96,y=(d.y-568)/50,table=tables[i],chair=seats[i];
      assert.ok(chair.x<x&&x<table.x,'desk must sit between the chair and the right wall');
      assert.ok(Math.abs(table.y-y)<.001&&Math.abs(chair.y-y)<.001);
      assert.ok(Math.abs(table.dx-.52)<.001&&Math.abs(table.dy-1.02)<.001);
      if(i%4<3)assert.ok(table.x+table.dx/2<seats[i+1].x-seats[i+1].dx/2);
    }
    assert.equal(boxes.filter(b=>b.w===.035&&b.t===.51).length,32);
    const lectern=boxes.filter(b=>b.w===1.3&&b.t===.08);
    assert.equal(lectern.length,1);
    assert.ok(lectern[0].x-lectern[0].dx/2>(884-158)/96);
    assert.ok(!boxes.some(b=>b.x< -1.52&&b.z+b.t>1&&b.y> -8&&b.y< -.25),'low rear wall leaves the left aisle visible');
  }
});

test('the art lesson keeps the same aisles and a studio assignment in both views of the classroom',()=>{
  const layout=H.study('高1A組');
  const tables=boxes=>boxes.filter(b=>b.w===1.02&&b.z===.65);
  for(const label of ['美術室','中学美術室'])for(const preview of [false,true]){
    const room={...layout,label,desks:layout.desks.map(d=>({...d,studio:true}))};
    const {boxes,signs}=classroomMesh(room,preview);
    assert.deepEqual(tables(boxes),tables(classroomMesh(layout,preview).boxes));
    assert.ok(signs.some(s=>s.text.includes(label)));
    assert.ok(signs.some(s=>s.text.includes('夜空')));
    assert.ok(!signs.some(s=>/日直|学級日誌/.test(s.text)));
    assert.ok(!boxes.some(b=>Math.abs(b.x)<b.dx/2+.51&&Math.abs(b.y)<b.dy/2+.2&&b.z+b.t>.05&&b.z<2.1),
      'art supplies leave the exit clear');
  }
});

test('chemistry benches stay in their bays and the sugar cubes rest on the front demonstration desk',()=>{
  const layout=H.study('高2C組');
  const room={...layout,label:'第1化学室',desks:layout.desks.map(d=>({...d,lab:true}))};
  for(const preview of [true,false]){
    const {boxes,signs}=classroomMesh(room,preview);
    assert.ok(signs.some(s=>s.text.includes('角砂糖')&&s.text.includes('糖結注意')));
    assert.ok(!signs.some(s=>/学級日誌|日直/.test(s.text)));
    const tables=boxes.filter(b=>b.w===1.02&&b.z===.65);
    assert.equal(tables.length,16);
    const cubes=boxes.filter(b=>b.w>.085&&b.w===b.t&&b.d===b.t&&b.z>.9&&b.z<1.2);
    assert.ok(cubes.length>=3);
    for(const b of cubes){
      assert.ok(Math.abs((158+b.x*96)-935)<15);
      assert.ok(Math.abs((568+b.y*50)-302)<24);
    }
  }
});

function furnishings(id,room=M.visit(id)){
  const boxes=[],rods=[],signs=[];
  const world=new Proxy({
    local(x,y,z,a,fn){fn();},
    box(x,y,z,w,d,h,color,yaw,material){boxes.push({x,y,z,w,d,h,color,material});},
    rod(a,b,r,color){rods.push({a,b,r,color});},
    sign(x,y,z,w,h,text){signs.push(text);}
  },{get:(o,k)=>o[k]||(()=>{})});
  M.build(world,room);
  return {room,boxes,rods,signs};
}

test('the two round paperback racks stay inside a shelf footprint, leaving both reading tables accessible',()=>{
  const {room,boxes,rods,signs}=furnishings('library');
  const discs=rods.filter(({a,b,r})=>r>.31&&a[0]===b[0]&&a[1]===b[1]&&b[2]-a[2]<.07);
  const centres=[...new Set(discs.map(({a})=>a[0]))];
  assert.equal(centres.length,2);
  for(const x of centres){
    const stack=discs.filter(({a})=>a[0]===x);
    assert.ok(stack.some(({a})=>a[2]<.2)&&stack.some(({b})=>b[2]>1.45));
    const {a:[,y],r}=stack[0];
    for(const s of [-1,1]){
      assert.equal(room.walkable(480+(x+s*r)*96,148+y*50),false);
      assert.equal(room.walkable(480+x*96,148+(y+s*r)*50),false);
    }
    const books=boxes.filter(b=>Math.hypot(b.x-x,b.y-y)<r&&b.h>.13&&b.h<.32);
    assert.ok(books.length>=50&&new Set(books.map(b=>b.color)).size>=6);
  }
  assert.ok(signs.some(text=>text.includes('図 書 館')));
  const tables=boxes.filter(b=>b.w>2&&b.d>.57&&b.z>.6&&b.z<.8&&b.material==='wood');
  assert.equal(tables.length,2);
  for(const b of tables){
    assert.ok(!room.walkable(480+b.x*96,148+b.y*50));
    assert.ok(room.walkable(480+b.x*96,148+b.y*50+48));
  }
});

test('the raised stage is blocked, but the front passage and the entire centre aisle remain open',()=>{
  const {room,boxes,rods,signs}=furnishings('hall');
  assert.equal(room.walkable(480,200),false);
  assert.ok(room.walkable(802,173));
  for(let x=50;x<=910;x++)assert.ok(room.walkable(x,234),x);
  for(let y=234;y<=544;y++)assert.ok(room.walkable(451,y),y);
  const tables=boxes.filter(b=>b.w>2.6&&b.y>1.4&&b.z>.6&&b.z<.82&&b.material==='wood');
  assert.equal(tables.length,8,'each bank of five chairs shares one long writing surface');
  for(const b of tables)for(const s of [-1,1]){
    assert.ok(!room.walkable(480+(b.x+s*b.w/2)*96,148+(b.y+s*b.d/2)*50));
  }
  assert.ok(signs.includes('J北'),'lectern crest');
  assert.ok(rods.filter(({a,b})=>a[2]>2.1&&b[2]>2.1&&a[1]>.3&&a[1]<.6).length>=24,'scalloped curtain trim');
  assert.ok(boxes.filter(b=>b.x>0&&b.y<1.34&&b.w<.08&&b.d>.08&&b.h<.045).length>=21,'piano keyboard');
});

test('fixtures leave all walkable aisles, mats and playing surfaces clear',()=>{
  for(const id of ['library','hall','dojo','kendoMatch','basketMatch','archeryMatch','pool']){
    const room=id==='library'||id==='hall'?M.visit(id):H.study('',id);
    const world=JohokuWorld3D.builder(),scene=new THREE.Scene();
    M.build({...world,shade(){},sign(){}},room);
    const built=world.finish(scene);
    for(const mesh of built.root.children){
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const h=p.getY(i);
        if(h<.045||h>1.8)continue;
        const x=802+p.getX(i)*96,y=148+p.getZ(i)*JohokuLocations3D.roomScale;
        assert.ok(!room.walkable(x,y),[id,x,y,h]);
        if(id==='hall'&&x>29&&x<716&&y<240)
          assert.ok(p.getZ(i)<=1.34001,'a step or prop extends beyond the stage');
      }
    }
    built.dispose();
  }
});

test('the classroom parquet and glazed sliding transom stay out of the doorway, library uses carpet',()=>{
  function fixture(room){
    const boxes=[],floors=[];
    const w=new Proxy({local(x,y,z,a,fn){fn();},box(...b){boxes.push(b);},
      quad(...q){floors.push(q);}}, {get:(o,k)=>o[k]||(()=>{})});
    M.build(w,room);
    return {boxes,floors};
  }
  const room=H.study('中1C組'),{floors}=fixture(room);
  const wood=floors.filter(q=>q[5]==='parquet');
  assert.equal(wood.length,1,'the square wood pattern covers the whole floor in one surface');
  assert.equal(Math.max(...wood[0].slice(0,4).map(p=>p[1])),JohokuLocations3D.roomDepth);
  const crosses=classroomMesh(room,true).boxes.filter(b=>Math.abs(b.x)<b.dx/2+.51&&Math.abs(b.y)<b.dy/2+.2);
  assert.ok(crosses.some(b=>b.z>2.3&&b.surface==='glass'));
  assert.ok(crosses.every(b=>b.z+b.t<=.05||b.z>2.1),'open doorway remains unobstructed');
  const library=fixture(M.visit('library'));
  assert.ok(library.floors.some(q=>q[5]==='carpet'));
  assert.ok(library.floors.every(q=>q[5]!=='parquet'));
});

test('each chair has a light steel back rail and desk hooks keep bags outside the aisle',()=>{
  const room=H.study('中1D組'),{boxes}=classroomMesh(room);
  assert.equal(boxes.filter(b=>b.surface==='metal'&&b.z>.79&&b.w>.48&&b.w<.56&&b.t<.05).length,16);
  const bags=boxes.filter(b=>b.color==='#25242a');
  assert.ok(bags.length>=4);
  for(const {x,y,dx:w} of bags){
    const u=x*96+158,v=y*JohokuLocations3D.roomScale+568;
    assert.ok(!room.walkable(u+w*48,v));
    assert.ok(u+w*48<960,'outer bags stay inside the wall');
  }
});

test('boys reading at tables or watching the stage occupy real seats away from all walking lanes',()=>{
  for(const id of ['hall','library']){
    const room=M.visit(id);
    assert.ok(room.seated?.length>=4,id);
    const chairs=[];
    const w=new Proxy({box(x,y,z,width,d,h,color){
      if(id==='library'?width===.416&&d===.293:color==='#953e38')
        chairs.push({x:480+x*96,y:148+y*JohokuLocations3D.roomScale});
    }},{get:(o,k)=>o[k]||((...args)=>{if(k==='local')args[4]();})});
    M.build(w,room);
    const filled=new Set();
    for(const a of room.seated){
      const k=chairs.findIndex(q=>Math.hypot(a.x-q.x,a.y-q.y)<.1);
      assert.ok(k>=0&&!filled.has(k),id+' '+JSON.stringify(a));
      filled.add(k);
      assert.equal(room.walkable(a.x,a.y),false);
      assert.equal(a.dir,id==='hall'||a.y>438?-Math.PI/2:Math.PI/2);
    }
  }
});

test('the room and the encounter give the same specific dojo name',()=>{
  for(const [floor,title] of [['dojo','柔道場'],['judoMatch','柔道場'],['kendoMatch','剣道場'],['shorinjiMatch','少林寺拳法部'],
    ['archeryMatch','弓道場'],['basketMatch','体育館'],['pool','温水プール']]){
    const signs=[];
    const fake=new Proxy({sign(x,y,z,w,h,text){signs.push(text.replace(/\s/g,''));},local(x,y,z,a,fn){fn();}},
      {get:(o,k)=>o[k]||(()=>{})});
    M.build(fake,H.study(title,floor));
    assert.ok(signs.includes(title),floor+': '+signs);
    assert.ok(!signs.includes('武道館'),'each room has its own name');
  }
});

test('indoor hoops face one another across a lined court under the yellow trusses',()=>{
  const {boxes,rods}=furnishings('gym',H.study('体育館','basketMatch'));
  const boards=boxes.filter(b=>b.z>2.5&&b.d>1.1&&b.w<.1&&b.h>.6);
  assert.equal(boards.length,2);
  assert.ok(boards[0].x*boards[1].x<0);
  assert.ok(boxes.some(b=>b.x>4.5&&b.y>3&&b.y<5&&b.z<=.6&&b.h+b.z>3.5),'the near goal needs a stand where the wall is cut away');
  assert.ok(rods.filter(r=>r.a[2]>3.8&&r.a[2]!==r.b[2]).length>=8,'braced rafters');
  assert.ok(boxes.some(b=>b.z<.04&&b.d>4&&b.w<.08&&b.material==='paint'),'centre line');
});

test('archers can see a complete row of raised targets beyond the shooting floor',()=>{
  const {rods,boxes}=furnishings('archery',H.study('弓道場','archeryMatch'));
  const targets=rods.filter(r=>r.r>.14&&r.a[1]<0&&r.b[1]>r.a[1]&&r.a[2]>.2);
  assert.equal(targets.length,9);
  assert.equal(new Set(targets.map(t=>t.a[0])).size,9);
  assert.ok(boxes.some(b=>b.material==='soil'&&b.w>4&&b.d>2),'open lane to the bank');
  assert.ok(rods.some(r=>r.a[1]>5&&r.b[2]-r.a[2]>2),'bows stand on the shooting floor, clear of the target lane');
});

test('the pool has four blue blinds reflected in the water, with eight roped lanes',()=>{
  const {boxes}=furnishings('pool',H.study('温水プール','pool'));
  const blue=boxes.filter(b=>{
    if(b.w<1||b.h<1)return false;
    const [r,g,v]=b.color.slice(1).match(/../g).map(s=>parseInt(s,16));
    return v>g*1.4&&v>r*2;
  });
  assert.equal(blue.length,4);
  assert.equal(boxes.filter(b=>b.d>5&&b.z<.05&&b.w<.1).length,7);
  assert.ok(boxes.some(b=>b.material==='glass'&&b.w>5&&b.d>4),'reflective surface');
});

test('the kendo hall has its own white court lines and bamboo swords by the wall',()=>{
  const {boxes,rods,signs}=furnishings('kendo',H.study('剣道場','kendoMatch'));
  assert.ok(signs.some(s=>s.replace(/\s/g,'')==='闘魂'),'the blue banner above the floor');
  assert.ok(boxes.filter(b=>b.material==='paint'&&b.d>4&&b.w<.08).length>=2);
  assert.ok(rods.filter(r=>r.b[2]-r.a[2]>1&&r.a[1]<.25).length>=4,'shinai rack');
});

test('judo practice and the main story share the pale mat, teal safety strip and high-windowed dojo',()=>{
  const room=classroomMesh(H.study('柔道場','dojo'));
  assert.deepEqual(classroomMesh(H.study('柔道場','judoMatch')),room);
  const {boxes}=room;
  const mats=boxes.filter(b=>b.surface==='carpet'&&b.z===0);
  assert.ok(mats.length>8,'individual padded tatami, not the outdoor ground material');
  const rows=new Set(mats.map(b=>b.y)),cols=new Set(mats.map(b=>b.x));
  const edge=(s,v)=>Math.min(...s)===v||Math.max(...s)===v;
  for(const m of mats){
    const [r,g,b]=m.color.slice(1).match(/../g).map(s=>parseInt(s,16));
    if(edge(rows,m.y)||edge(cols,m.x))assert.ok(g>r*2&&b>r*2,'blue-green perimeter');
    else assert.ok(r>=210&&g>=190&&b>130&&r>b,'cream centre');
  }
  const glass=boxes.filter(b=>b.surface==='glass'&&b.x < -8);
  assert.ok(glass.length>=3&&glass.every(b=>b.z>1),'raised glazing leaves room for the slatted wood wall below');
  assert.ok(boxes.some(b=>b.y<.5&&b.z>2&&b.d>.3&&b.w>1&&b.surface==='wood'),'the shrine sits on a high shelf');
});
