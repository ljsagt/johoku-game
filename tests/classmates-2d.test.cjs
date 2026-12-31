const {test}=require('node:test');
const assert=require('node:assert/strict');
globalThis.window=globalThis;
globalThis.Path2D=class { constructor(path){this.path=path;} };
for(const f of ['campus','hallway','people','hall-art'])require('../'+f+'.js');

// Trace the actual 2D rig and cached desk layers, without a GPU or image decoder.
function canvas(){
  const surface={feet:[],colors:[],images:[],getContext:()=>g};
  let anchor;
  const g=new Proxy({
    canvas:surface,createLinearGradient:()=>({addColorStop(){}}),
    drawImage(image){surface.images.push(image);},
    translate(x,y){anchor=[x,y];},
    fill(p){
      surface.colors.push(this.fillStyle);
      if(p?.path.startsWith('M-5 1 L5 .1 L10 2'))surface.feet.push(anchor);
    }
  },{get:(o,k)=>o[k]??(()=>{})});
  return surface;
}
globalThis.document={createElement:canvas,getElementById:()=>({naturalWidth:960,naturalHeight:480})};
globalThis.JohokuRooms={draw(){}};

test('named readers own their desks without replacing identical seats in the next classroom',()=>{
  const room=JohokuHall.study('高3I組'),poses=[],draw=JohokuPeople.draw;
  const people=['hata','kuramitsu','tamura','fukushima','asako','tatsuya'].map((id,variant)=>({
    id,variant,kind:'student',year:6,honors:true,hasBag:false,x:505,y:180+variant*47,dir:0,
    ...(variant<3?{seat:variant,pose:variant?'sit':'sleep'}:variant===3?
      {martial:'shorinji',robe:true,pose:'kick',swing:.4}:{moving:true,phase:1.3})
  }));
  room.classmates=people;
  for(const d of room.desks)d.tile=0;
  JohokuPeople.draw=(g,x,y,look)=>{poses.push(look);return draw(g,x,y,look);};
  function frame(errand){
    poses.length=0;
    const view=canvas();
    JohokuHallArt.study(view.getContext(),room,{year:6},2,errand);
    return view.images;
  }
  try{
    const first=frame();
    assert.equal(poses.length,7,'six distinct classmates and the player, no extra idle pair');
    assert.equal(poses.filter(a=>a.pose==='sit'&&a.honors).length,2);
    assert.equal(poses.filter(a=>a.moving&&!a.hasBag).length,2);
    assert.ok(poses.some(a=>a.pose==='kick'&&a.robe&&a.swing===.4&&a.martial==='shorinji'));
    assert.equal(new Set(first.slice(0,4)).size,4,'each seated pupil uses a separate cached desk');
    assert.ok(first[0].colors.includes('#82e7fc'),'the droplet lands only on the sleeping boy’s desk');
    assert.ok(first.slice(1).every(c=>!c.colors.includes('#82e7fc')));
    assert.equal(frame()[0],first[0],'no need to rebuild sleeping and reading poses each frame');
    assert.ok(frame({}).every(c=>c===first[3]),'keep the memory exercise visible');
    delete room.classmates;
    assert.ok(frame().every(c=>c===first[3]),'ordinary seats remain empty after leaving');
  }finally{JohokuPeople.draw=draw;}
});

test('a runner in the first aisle crosses behind the next row of desks, not over it',()=>{
  const room=JohokuHall.study('高3I組'),view=canvas(),draw=JohokuPeople.draw;
  const painted=[];
  JohokuPeople.draw=(g,x,y,look)=>{
    if(g.canvas===view&&look.moving)painted.push(view.images.length);
    return draw(g,x,y,look);
  };
  try{
    room.moveClassmates(.1);
    JohokuHallArt.study(view.getContext(),room,{year:6},.1);
    assert.deepEqual(painted,[4,4],'the first four desks are behind both boys, the others are in front');
  }finally{JohokuPeople.draw=draw;}
});

test('a robed pupil punches and kicks from guard, then brings his leg back to the same floor spot',()=>{
  function pose(pose,swing,punchSide,dir){
    const c=canvas();
    const fist=JohokuPeople.draw(c.getContext(),0,0,{kind:'student',height:120,
      pose,dir,swing,punchSide,martial:'shorinji',robe:true,hasBag:false});
    return {fist,feet:c.feet};
  }
  for(const side of [-1,1])for(const dir of [0,Math.PI]){
    const guard=pose('guard',0,side,dir),hit=pose('attack',.4,side,dir),kick=pose('kick',.4,side,dir);
    assert.ok(hit.fist&&hit.fist.x*Math.cos(dir)>40,'the fist extends well in front of the torso');
    assert.equal(kick.feet.length,2);
    assert.ok(kick.feet.some(([x,y])=>x*Math.cos(dir)>36&&y<-48),'raised foot reaches waist height');
    assert.ok(kick.feet.some(([x,y])=>guard.feet.some(([a,b])=>a===x&&b===y)),'one foot stays planted');
    assert.deepEqual(pose('kick',1,side,dir).feet,guard.feet);
  }
});
