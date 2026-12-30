const test = require('node:test');
const assert = require('node:assert/strict');
require('../school.js');
require('../campus.js');
require('../hallway.js');
require('../errands.js');
require('../landmarks.js');

function lesson(year,name='鈴木'){
  const notes=[],sounds=[];
  const task=JohokuErrands.create({year,name,onToast:text=>notes.push(text),
    onSound:(cue,n)=>sounds.push([cue,n])});
  const active=()=>task.targets.filter(t=>t.active);
  const step=(point,seconds=1/60,moving=false)=>{
    const actor=Object.freeze({x:point.x,y:point.y,dir:0,moving});
    for(let t=0;t+1e-8<seconds;t+=1/60)task.step(1/60,actor);
  };
  return {task,notes,sounds,active,step};
}

test('three carbons belong to the named pupil, even when he shares a surname with a classmate',()=>{
  for(const name of ['鈴木','小川','長い苗字の生徒です']){
    const {task,notes,active,step}=lesson(1,name);
    assert.equal(active().length,3);
    assert.equal(task.targets.filter(t=>t.label===name).length,3);
    const wrong=task.targets.find(t=>t.label!==name);
    step(wrong,1);
    assert.equal(notes.length,1,'staying beside someone else’s form cannot repeat the warning');
    assert.equal(active().length,3);
    for(const form of active())step(form);
    assert.ok(task.done);
    assert.deepEqual(task.targets,[]);
  }
});

test('the quiet signal has advance notice and hurrying cannot deliver a tape during it',()=>{
  const {task,active,step}=lesson(2);
  const start={x:480,y:450};
  const [tape]=active();
  let warning=0;
  for(let i=0;i<350;i++){
    if(task.objective.includes('まもなく静座'))warning++;
    if(task.objective.startsWith('静座！'))break;
    step(start);
  }
  assert.ok(warning>=48,'leave at least 0.8s for a player to release the controls');
  assert.match(task.objective,/^静座！/);
  step(tape,.45,true);
  assert.equal(active().length,3);
  step(tape,1.5);
  assert.equal(active().length,2);
  for(const t of active())step(t);
  assert.equal(task.done,false,'the committee chair needs all three tapes');
  const [recipient]=active();
  assert.equal(recipient.label,'委員長');
  step(recipient);
  assert.ok(task.done);
});

test('touching a different envelope never opens it or loses one already returned',()=>{
  const {task,notes,active,step}=lesson(3);
  const first=active()[0];
  step(first);
  const next=active()[0];
  step(task.targets.find(t=>!t.active),.5);
  assert.equal(active()[0].label,next.label);
  assert.equal(task.targets.some(t=>t.label===first.label),false);
  assert.ok(notes.some(t=>t.includes('封')));
  for(let i=0;i<6&&!task.done;i++)step(active()[0]);
  assert.ok(task.done);
});

test('a moving station attendant knocks the ticket loose but completed gates stay punched',()=>{
  const {task,active,step}=lesson(4);
  const [first]=active();
  step(first);
  const second=active()[0];
  step({x:245,y:335},.05,true);
  const [ticket]=active();
  assert.equal(ticket.kind,'ticket');
  assert.notEqual(ticket.label,second.label);
  const labels=[],fills=new Set();
  const g=new Proxy({fillRect(){fills.add(this.fillStyle);},fillText:s=>labels.push(s),
    measureText:s=>({width:s.length*17}),createLinearGradient:()=>({addColorStop(){}})},
    {get:(obj,k)=>obj[k]??(()=>{})});
  globalThis.JohokuPeople={draw(){}};
  task.draw(g);
  assert.ok(labels.includes('落とした切符')&&!labels.some(s=>s.includes('上板橋')));
  JohokuLandmarks.stationMosaic(1,(u,v,color)=>assert.ok(fills.has(color),'the ticket retains its pixelated destination'));
  step(ticket);
  assert.equal(active()[0].label,second.label);
  step(second);step(active()[0]);
  assert.ok(task.done);
});

test('the cardboard gates are on visible dirt, never on a wing roof beyond the pitch',()=>{
  require('../walk.js');
  require('../walk-art.js');
  require('../buildings.js');
  const {pitch,artwork}=JohokuWalkArt;
  for(const target of lesson(4).task.targets){
    const point={};
    assert.ok(pitch.sync(point,{...target,dir:0}));
    const field=JohokuCampus.site.ground;
    assert.ok(point.x>=field.x&&point.x<=field.x+field.w&&point.y>=field.y&&point.y<=field.y+field.h);
    for(const wing of ['common','arts','senior']){
      const wall=JohokuCampus.site.buildings[wing];
      const dot=artwork.locate(point),a=artwork.locate(wall),b=artwork.locate({...wall,x:wall.x+wall.w});
      // The roof edge slopes up toward the right, so check the rightmost box.
      if(dot.x+66<a.x || dot.x-54>b.x)continue;
      const t=Math.min(1,(dot.x+66-a.x)/(b.x-a.x));
      const roof=a.y+(b.y-a.y)*t-JohokuBuildings.heights[wing];
      assert.ok(dot.y+14<roof,target.label+' would overlap '+wing);
    }
  }
});

test('the area attack must reach the pens, wrong timing repeats only the breached wave',()=>{
  const {task,notes,active,step}=lesson(5);
  const [ward]=active();
  assert.equal(task.act('area'),false,'walk to the board first');
  step(ward);
  assert.equal(task.act('area'),true);
  assert.equal(task.act('area'),false,'one strike per cooldown');
  assert.equal(task.done,false);
  step(ward,2.55);
  task.act('area');
  assert.match(task.objective,/2.*3/);
  step(ward,4.5);
  assert.ok(notes.some(t=>t.includes('もう一度')));
  assert.match(task.objective,/2.*3/);
  for(let i=0;i<100&&!task.done;i++){step(ward,.15);task.act('area');}
  assert.ok(task.done);
  assert.equal(task.act('area'),false);
});

test('listen to four desks, retrace the light, replay just the missing names after a mistake',()=>{
  const {task,sounds,active,step}=lesson(6);
  const [md]=active();
  step(md);
  const order=[];
  for(let i=0;i<300&&!active().length;i++){
    const lit=task.targets.find(t=>t.lit);
    if(lit && order.at(-1)!==lit.label)order.push(lit.label);
    step(md);
  }
  assert.equal(order.length,4);
  assert.equal(sounds.filter(([id,n])=>id==='chairs'&&n===1).length,4);
  assert.deepEqual(order.slice(-2),['48番','49番']);
  for(const seat of order.slice(0,2)){
    assert.equal(active()[0].label,seat);
    step(active()[0]);
  }
  const wrong=task.targets.find(t=>t.label==='49番');
  step(wrong,.45);
  assert.equal(active().length,0);
  step(wrong,3);
  assert.equal(active()[0].label,'48番','waiting beside a mistake cannot trigger endless repeats');
  step(active()[0]);step(active()[0]);
  assert.ok(task.done);
});

test('forms and envelopes are in the clear front and rear crossings beside the paired desks',()=>{
  for(const year of [1,3]){
    const {task}=lesson(year);
    assert.ok(task.targets.some(t=>t.x<178)&&task.targets.some(t=>t.x>844));
  }
});

test('the red pens approach the right blackboard on clear paths and start beyond the area attack',()=>{
  const {task,step,active}=lesson(5);
  const room=JohokuHall.study('高2C組');
  const [ward]=active();
  assert.deepEqual({x:ward.x,y:ward.y},room.seating.board);
  step(ward);
  const starts=new Set();
  for(let i=0;i<600&&!task.done;i++){
    const {pens,range}=task.frame;
    for(const p of pens){
      assert.ok(room.walkable(p.x,p.y),'every pencil tip must stay above a clear aisle');
      assert.ok(p.dx<0,'the ward on the right must be approached from inside the classroom');
      assert.ok(Math.hypot(p.dx,p.dy)>range);
      starts.add([p.dx,p.dy].join(','));
    }
    if(pens.length&&pens.every(p=>Math.hypot(p.x-ward.x,p.y-ward.y)<=range))task.act('area');
    step(ward);
  }
  assert.equal(starts.size,3);
  assert.ok(task.done);
});

test('the four graduation markers sit in the two aisles flanking the MiniDisc',()=>{
  const {task,step,active}=lesson(6);
  const [md]=active();
  step(md,4);
  const seats=task.targets;
  assert.equal(seats.length,4);
  assert.deepEqual([...new Set(seats.map(t=>t.x))].sort((a,b)=>a-b),[246,776]);
  assert.deepEqual([...new Set(seats.map(t=>t.y))].sort((a,b)=>a-b),[235,471]);
  assert.deepEqual([md.x,md.y],[511,353]);
});

test('all classroom errand markers can be reached exactly without projecting a tap out of a desk',()=>{
  for(const year of [1,3,5,6]){
    const {label}=JohokuSchool.stages[year-1].find(s=>s.kind==='errand');
    const room=JohokuHall.study(label);
    const {task,step}=lesson(year);
    const targets=task.targets;
    if(year===6){
      step(targets[0],4);
      targets.push(...task.targets);
    }
    for(const t of targets){
      assert.ok(room.walkable(t.x,t.y),[label,t.label,t.x,t.y]);
      room.go(t.x,t.y,'ready');
      let arrived;
      for(let i=0;i<400&&!arrived;i++)arrived=room.step(.025,{});
      assert.equal(arrived,'ready');
      assert.deepEqual([room.actor.x,room.actor.y],[t.x,t.y]);
    }
  }
});

test('the normal walker can finish every year without passing through the desks or leaving the room',()=>{
  for(const dt of [1/60,.05]){
    for(let year=1;year<=6;year++){
      const {label,floor}=JohokuSchool.stages[year-1].find(s=>s.kind==='errand');
      const space=JohokuHall.study(label,floor);
      const {task,active}=lesson(year);
      let aim;
      for(let i=0;i<70/dt&&!task.done;i++){
        const target=active()[0];
        if(target && (target.x!==aim?.x||target.y!==aim?.y)){
          aim=target;space.go(target.x,target.y);
        }
        space.step(dt,{x:0,y:0});
        task.step(dt,space.actor);
        const {x,y}=space.actor;
        assert.ok(x>=65&&x<=895&&y>=161&&y<=544,year);
        if(floor==='classroom')assert.ok(space.walkable(x,y),'keep the middle crosswalk and desk edges clear');
        if(year===5)task.act('area');
      }
      assert.ok(task.done,label+' '+task.objective);
      assert.equal(task.targets.length,0);
    }
  }
});

test('a camera resize only redraws the same clues, never collecting one or replaying its sound',()=>{
  let depth=0;
  const gradient=()=>({addColorStop(){}});
  const g=new Proxy({save(){depth++},restore(){depth--},createLinearGradient:gradient,
    createRadialGradient:gradient,measureText:s=>({width:s.length*17})},
    {get:(obj,key)=>obj[key]??(()=>{})});
  globalThis.JohokuPeople={draw(){}};
  for(let year=1;year<=6;year++){
    const {task,step,active,sounds}=lesson(year);
    step(active()[0]);
    const initial=[task.objective,task.hint,task.targets,sounds.length];
    task.draw(g);
    task.draw(g,534,415,110,442);
    assert.equal(depth,0);
    assert.deepEqual([task.objective,task.hint,task.targets,sounds.length],initial);
  }
});
