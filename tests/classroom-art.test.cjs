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

test('lightweight desks put the book on the left and turn readers toward the blackboard',()=>{
  const g=canvas().getContext('2d');
  for(let tile=0;tile<8;tile++){
    calls.length=0;
    JohokuHallArt.desk(g,{x:400,y:285,tile});
    assert.ok(calls.some(([op,x])=>op==='translate'&&x===-27),'desktop to the left of the seat');
    assert.ok(calls.some(([op,a])=>op==='rotate'&&a===-Math.PI/2),'books face the sitter');
    const seated=calls.find(([op])=>op==='person');
    if(tile<4)assert.equal(seated,undefined);
    else assert.ok(Math.cos(seated[3].dir)<-.95,'the seated pupil faces left too');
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
  assert.ok(calls.some(([op,a])=>op==='rotate'&&a===-Math.PI/2),'board on the left wall');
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
