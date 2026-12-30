const {test}=require('node:test');
const assert=require('node:assert/strict');
globalThis.window=globalThis;
for(const f of ['campus','hallway','rooms','hall-art'])require('../'+f+'.js');

// Trace the lightweight renderer without requiring a WebGL context or image decoder.
const calls=[],image={naturalWidth:960,naturalHeight:480,complete:true};
function canvas(){
  const target={getContext:()=>g};
  const g=new Proxy({canvas:target,createLinearGradient:gradient,createRadialGradient:gradient},{
    get:(o,k)=>o[k]||((...args)=>calls.push([k,...args]))
  });
  function gradient(){return {addColorStop(){}};}
  return target;
}
globalThis.document={createElement:canvas,getElementById:()=>image};
globalThis.JohokuPeople={draw:(g,x,y,s)=>calls.push(['person',x,y,s])};

test('the lightweight hall keeps lockers beside the homeroom and the green stair entry clear of taps',()=>{
  const h=JohokuHall.create('中1C組'),g=canvas().getContext('2d');
  calls.length=0;
  JohokuHallArt.draw(g,960,600,h,{year:1},0);
  assert.ok(calls.some(([op,tile])=>op==='drawImage'&&tile.width===216&&tile.height===124),
    'the cached bank of lockers fills the wall beside each classroom');
  JohokuHallArt.draw(g,960,600,JohokuHall.create('共通棟3階'),{year:1},0);
  assert.ok(calls.some(([op,x,y,w,h])=>op==='fillRect'&&w===196&&h===10),
    'the dark green header spans the landing');
  const pt=JohokuHallArt.project(h,960,600,h.near.x,h.near.y);
  assert.equal(JohokuHallArt.point(h,960,600,pt.x,pt.y).door,h.near);
});

test('lightweight desks put the book on the right and turn readers toward the blackboard',()=>{
  const g=canvas().getContext('2d');
  for(let tile=0;tile<8;tile++){
    calls.length=0;
    JohokuHallArt.desk(g,{x:400,y:285,tile});
    const axis=calls.find(([op])=>op==='setTransform')[1];
    assert.ok(calls.some(([op,x])=>op==='translate'&&x*axis===54),'desktop to the right of the seat');
    assert.ok(calls.some(([op,a])=>op==='rotate'&&a===Math.PI/2),'books face the sitter');
    const seated=calls.find(([op])=>op==='person');
    if(tile<4)assert.equal(seated,undefined);
    else assert.ok(Math.cos(seated[3].dir)>.95,'the seated pupil faces right too');
  }
});

test('the four walkable services keep the 3D threshold, furnishings and seated pupils in the lightweight view',()=>{
  for(const f of ['route','walk','locations-3d','rooms-3d'])require('../'+f+'.js');
  const g=canvas().getContext('2d');
  for(const [id,num,sign] of [['library',5,'新着図書'],['hall',9,'J北学園　講堂'],['junior',0,'中学棟の中庭'],['senior',0,'高校棟の中庭']]){
    const room=JohokuRooms3D.visit(id);
    calls.length=0;
    JohokuHallArt.study(g,room,{year:4},1);
    const text=calls.filter(c=>c[0]==='fillText');
    assert.ok(text.some(c=>c[1]===sign),id+' has its own background');
    assert.ok(text.some(c=>c[1]===(id==='hall'?'前庭へ':'廊下へ')&&c[2]===room.entry.door.x&&c[3]<room.entry.door.y),'sign over the actual exit');
    const seated=calls.filter(c=>c[0]==='person'&&c[3].pose==='sit');
    assert.equal(seated.length,num);
    for(const [i,a] of room.seated.entries()){
      const person=seated.find(c=>c[3].variant===i+2);
      assert.ok(person&&person[3].year===i%6+1&&person[3].dir===a.dir&&!person[3].hasBag);
      assert.ok(!room.walkable(a.x,a.y),'a chair must not obstruct the aisle');
    }
    for(const f of room.furniture)assert.ok(!room.walkable(f.x,f.y),'the painted furniture is the collision furniture');
    Object.assign(room.actor,{x:480,y:500});
    calls.length=0;
    JohokuHallArt.study(g,room,{year:4},2);
    assert.ok(calls.some(c=>c[0]==='translate'&&c[1]===480&&c[2]===500),'the player walks independently of static scenery');
    assert.ok(!calls.some(c=>c[0]==='person'&&c[3].pose==='sit'),'do not rebuild seats at every step');
  }
});

test('exploration and battle share a side board and near exit, while dialogue keeps its old framing',()=>{
  const g=canvas().getContext('2d'),label='中1C組';
  const room=JohokuHall.study(label);
  calls.length=0;
  JohokuHallArt.study(g,room,{year:1},0);
  const bg=calls.find(([op,img])=>op==='drawImage'&&img!==image)[1];
  assert.equal(calls.filter(([op,img])=>op==='drawImage'&&img!==bg&&img!==image).length,16);
  assert.ok(calls.some(([op,s,x,y])=>op==='fillText'&&s==='廊下'&&x===158&&y>=560));
  const board=calls.findIndex(([op,x,y])=>op==='translate'&&x>885&&y===353);
  assert.ok(board>=0&&calls[board+1][0]==='rotate'&&calls[board+1][1]===Math.PI/2,'board on the right wall');
  calls.length=0;
  JohokuRooms.draw(g,'classroom',{label,seating:true,armed:true});
  assert.ok(calls.some(([op,img])=>op==='drawImage'&&img===bg));
  assert.ok(!calls.some(([op])=>op==='setTransform'),'same cached backdrop at combat start');
  assert.ok(calls.some(([op,x,y])=>op==='translate'&&x===158&&y>530),'eraser at the near door');
  calls.length=0;
  JohokuRooms.draw(g,'classroom',{label,open:true});
  assert.ok(calls.some(([op,s,x])=>op==='fillText'&&s===label&&x===480),'front-facing dialogue board');
  assert.ok(!calls.some(([op,s])=>op==='fillText'&&s==='廊下'));
});
