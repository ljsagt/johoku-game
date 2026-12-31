const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../school.js');
require('../office.js');
require('../office-2d.js');

const walk=JohokuOffice.create();
walk.actor.y=-walk.length;
walk.enter();
const seats=walk.seats,coaches=seats.map(a=>a.coach);
const p={name:'宮本',year:4,face:3,outfit:'knit',bald:true};

function frame(w,h,inside,y,x=0,time=1.2,visit={},player=p){
  const actor={x,y,dir:-Math.PI/2,moving:true,phase:.8};
  const office={inside,length:inside?7:10,actor,seats:inside?seats:[],time,...visit};
  const before=JSON.stringify(office),people=[],labels=[],lights=[];
  let depth=0;
  const check=(...args)=>{for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n));};
  function gradient(...args){
    check(...args);
    return {addColorStop(pos,color){check(pos);lights.push(color);}};
  }
  const g=new Proxy({
    save(){depth++;},restore(){assert.ok(--depth>=0);},
    fillText(text,x,y,width){check(x,y,width);labels.push({text,x,y,width});},
    createLinearGradient:gradient,createRadialGradient:gradient
  },{get:(obj,k)=>obj[k]??check});
  globalThis.JohokuPeople={draw:(g,x,y,look)=>{check(x,y,look.height);people.push({x,y,...look});}};
  JohokuOffice2D.draw(g,w,h,office,player);
  assert.equal(depth,0,'the walk back to the ordinary corridor must not inherit camera transforms');
  assert.equal(JSON.stringify(office),before,'the camera never changes a position or orders the roster in place');
  return {people,hero:people.find(a=>a.kind==='hero'),labels,lights};
}

for(const [w,h] of [[1120,700],[390,844],[844,390],[320,568]]){
  test(w+'×'+h+' follows the student from behind while the door grows nearer',()=>{
    const start=frame(w,h,false,0),end=frame(w,h,false,-10);
    assert.ok(start.labels.some(a=>a.text.includes('保健体育階段')));
    for(const {hero,people} of [start,end]){
      assert.equal(people.length,1);
      assert.equal(hero.dir,-Math.PI/2);
      assert.equal(hero.face,p.face);
      assert.equal(hero.year,p.year);
      assert.equal(hero.outfit,p.outfit);
      assert.ok(hero.bald&&hero.moving&&hero.phase===.8);
      assert.ok(hero.x>0&&hero.x<w&&hero.y>hero.height&&hero.y<h);
    }
    const sign=f=>f.labels.find(a=>a.text==='体育科教員室');
    assert.ok(sign(end).width>sign(start).width*1.7);
    assert.ok(sign(end).x>0&&sign(end).x<w&&sign(end).y>0&&sign(end).y<h);
    for(const side of [-.93,.93]){
      const label=sign(frame(w,h,false,-10,side));
      assert.ok(label.x-label.width/2>0&&label.x+label.width/2<w,'keep the full sign visible along either wall');
    }
    assert.equal(start.hero.height,end.hero.height);
  });

  test(w+'×'+h+' keeps eight perched coaches in perspective when the door opens',()=>{
    const room=frame(w,h,true,0);
    const staff=room.people.filter(a=>a.kind==='teacher');
    assert.deepEqual(staff.map(a=>a.coach).sort(),[...coaches].sort());
    for(const coach of coaches)assert.ok(room.labels.some(a=>a.text===JohokuSchool.teachers[coach]));
    assert.ok(staff.every(a=>a.pose==='perched'&&a.x>0&&a.x<w&&a.y>0&&a.y<h));
    assert.ok(staff[0].height<staff.at(-1).height,'distant seats paint behind the first row');
    assert.ok(room.labels.some(a=>a.text==='17＋6＝21'));
    const end=frame(w,h,true,-7),near=end.people.find(a=>a.coach==='turf');
    assert.ok(end.labels.some(a=>a.text===p.name),'the roll book on the final desk names this pupil');
    assert.ok(near.height>staff.find(a=>a.coach==='turf').height);
    for(const x of [-1.1,1.1])for(const y of [-1.8,-3,-4.25,-6.5,-7]){
      const {hero}=frame(w,h,true,y,x);
      assert.ok(hero.x>0&&hero.x<w);
    }
  });
}

test('the front row turn their heads to follow the pupil down the aisle',()=>{
  const gaze=y=>frame(1120,700,true,y).people.find(a=>a.coach==='mentor').gaze;
  assert.ok(gaze(0)<0&&gaze(-2)>0);
});

test('the trailing camera stays on the aisle side of an ajar locker at the right wall',()=>{
  for(const [w,h] of [[1120,700],[390,844]]){
    for(const y of [0,-1.5,-3,-4]){
      const {hero,labels}=frame(w,h,false,y,.93);
      const door=labels.find(a=>a.text==='体育科教員室');
      // Recover the camera by intersecting rays at the 1.62 m sign and
      // 1.65 m pupil anchors, before the pupil sprite scales for age.
      const pupilScale=hero.height/1.65,signScale=door.width/1.62;
      const cameraX=(door.x+.93*pupilScale-hero.x)/(pupilScale-signScale);
      assert.ok(cameraX<1.02,'the open door extends to x=1.02 m');
    }
  }
});

test('cold lighting breathes with time without randomly changing on a paused frame',()=>{
  const view=t=>frame(960,600,false,-4,.4,t).lights;
  assert.deepEqual(view(3),view(3));
  assert.notDeepEqual(view(3),view(4));
});

for(const inside of [false,true]){
  const place=inside?'office':'hallway';
  test('the '+place+' becomes haunted without moving the pupil, door or teaching staff',()=>{
    const scene=(dread,marked=false)=>frame(390,844,inside,-4,0,1.3,{dread,marked});
    const still=scene(0),awake=scene(1),returning=scene(1,true);
    assert.notDeepEqual(awake.lights,still.lights,'the presence grows as the player approaches');
    assert.deepEqual(awake.people,still.people);
    assert.deepEqual(awake.people,returning.people);
    const seals=state=>state.labels.filter(a=>a.text==='封').length;
    assert.ok(seals(still)>1,'several old vertical seals mark the threshold');
    assert.ok(seals(returning)>seals(still),'more seals appear on the way back');
    const names=state=>state.labels.filter(a=>a.text===p.name).length;
    assert.ok(names(returning)>names(awake),'the name from the roll book now follows the player');
    const landmark=state=>state.labels.find(a=>a.text===(inside?'17＋6＝21':'体育科教員室'));
    assert.deepEqual(landmark(returning),landmark(still));
  });
  test('the '+place+' has no missing inscription for a character without a name',()=>{
    const view=frame(320,568,inside,inside?-7:-10,.93,4,{dread:1,marked:true},{year:2});
    assert.ok(view.labels.every(a=>typeof a.text==='string'&&a.text!=='undefined'));
    assert.ok(view.hero);
  });
}
