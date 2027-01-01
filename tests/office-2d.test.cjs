const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../school.js');
require('../office.js');
require('../office-2d.js');
require('../combat-3d.js');

const walk=JohokuOffice.create();
walk.actor.y=-walk.length;
walk.enter();
const seats=walk.seats,coaches=seats.map(a=>a.coach);
const p={name:'宮本',year:4,face:3,outfit:'knit',bald:true};

function frame(w,h,inside,y,x=0,time=1.2,visit={},player=p,fight){
  const actor={x,y,dir:-Math.PI/2,moving:true,phase:.8};
  const office={inside,length:inside?7:10,actor,seats:inside?seats:[],time,...visit};
  const before=JSON.stringify(office),people=[],labels=[],lights=[],bars=[],rings=[];
  let depth=0;
  const check=(...args)=>{for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n));};
  function gradient(...args){
    check(...args);
    return {addColorStop(pos,color){check(pos);lights.push(color);}};
  }
  const g=new Proxy({
    save(){depth++;},restore(){assert.ok(--depth>=0);},
    fillText(text,x,y,width){check(x,y,width);labels.push({text,x,y,width});},
    fillRect(x,y,w,h){check(x,y,w,h);if(this.fillStyle==='#e53d26')bars.push({x,y,w,h});},
    ellipse(x,y,...args){check(x,y,...args);this.oval={x,y};},
    stroke(){if(['#fff0b8','#ffd17a'].includes(this.strokeStyle))rings.push({...this.oval,color:this.strokeStyle});},
    createLinearGradient:gradient,createRadialGradient:gradient
  },{get:(obj,k)=>obj[k]??check});
  globalThis.JohokuPeople={draw:(g,x,y,look)=>{check(x,y,look.height);people.push({x,y,...look});}};
  if(fight)JohokuOffice2D.battle(g,w,h,office,player,fight,time);
  else JohokuOffice2D.draw(g,w,h,office,player);
  assert.equal(depth,0,'the walk back to the ordinary corridor must not inherit camera transforms');
  assert.equal(JSON.stringify(office),before,'the camera never changes a position or orders the roster in place');
  return {people,hero:people.find(a=>a.kind==='hero'),labels,lights,bars,rings};
}

function duel(makeover=false){
  const player={x:480,y:440},boss={x:565,y:198,resolve:75,max:100,slot:1};
  const people=[
    {actor:player,appearance:{kind:'hero',dir:-Math.PI/2,year:6,melee:'fists'}},
    {actor:boss,chief:true,appearance:{kind:'teacher',coach:'turf',dir:Math.PI/2,outfit:makeover?'stylish':undefined}}
  ];
  return {player,frame:{people,time:2,leader:'肉',focus:boss,makeover,shots:[],effects:[],loot:[]}};
}

test('the three replacement rules hang in front of the desks, with exercise confined to the duel',()=>{
  const words=f=>f.labels.filter(l=>['体','ばつ','服従','筋トレ'].includes(l.text)).map(l=>l.text);
  const walk=frame(1120,700,true,0);
  assert.deepEqual(words(walk),['体','ばつ','服従','筋トレ']);
  assert.deepEqual(walk.labels.filter(l=>['着実','自主','勤勉'].includes(l.text)).map(l=>l.text),['着実','自主','勤勉']);
  assert.deepEqual(words(frame(1120,700,false,-8)),[]);
  assert.ok(walk.people.every(a=>!a.workout));
  const fight=duel();
  const see=extra=>frame(1120,700,true,-2,0,1,extra,p,fight);
  const first=see({});
  assert.deepEqual(words(first),words(walk));
  const reps=f=>f.people.filter(a=>a.workout).map(a=>a.rep);
  assert.equal(reps(first).length,5);
  fight.frame.time+=.48;
  assert.notDeepEqual(reps(first),reps(see({})));
  assert.deepEqual(reps(see({result:{}})),[],'the roll call has ended');
});

test('肉 steps down from the last desk while the seated witnesses clear the aisle',()=>{
  // Keep the student still here so a change of depth can only come from the teacher.
  const views=[0,.55,1].map(rise=>frame(1120,700,true,-1.5,0,2,{rise}));
  const staff=coach=>views.map(f=>f.people.find(a=>a.coach===coach));
  const [start,step,end]=staff('turf');
  assert.equal(start.pose,'perched');
  assert.ok(step.moving&&step.phase>0&&step.y>start.y);
  assert.ok(end.pose!=='perched'&&!end.moving&&end.y>step.y);
  for(const coach of ['soccer','dojo']){
    const [first,middle,last]=staff(coach),side=coach==='soccer'?-1:1;
    assert.ok((middle.x-first.x)*side>0&&(last.x-middle.x)*side>0);
    assert.equal(last.pose,'perched');
  }
  for(const view of views){
    assert.equal(view.people.filter(a=>a.coach==='turf').length,1);
    assert.ok(view.labels.some(a=>a.text==='記録帳'));
  }
  assert.deepEqual(frame(1120,700,true,-1.5,0,2).people,views[0].people,'ordinary visits keep the old seating');
});

test('the opening line and a three-row dock leave both the boss label and the doorway visible',()=>{
  // A 320×480 viewport uses a 572×858 logical canvas.
  const w=572,h=858,hud={top:144/480,bottom:318/480-.06},fight=duel();
  fight.player.y=540;
  const {hero,labels}=frame(w,h,true,-2,0,2,{hud},p,fight);
  assert.ok(labels.findLast(a=>a.text==='肉').y-10>hud.top*h,'the speech does not cover the enemy label');
  assert.ok(hero.y<=hud.bottom*h+.01);
  const tap=JohokuOffice2D.point(w,h,duel(),hero.x,hero.y,hud);
  assert.ok(Math.abs(tap.y-540)<1e-6,'the last step is accessible above the buttons');
});

test('the nearest view of 肉 includes his head in the touch target',()=>{
  const fight=duel();
  fight.frame.focus.y=530;
  const view=frame(1120,700,true,-2,0,2,{},p,fight);
  const niku=view.people.find(a=>a.coach==='turf');
  const tap=JohokuOffice2D.point(1120,700,fight,niku.x,niku.y-niku.height*.94);
  assert.ok(tap.x===565&&tap.y>=530-85&&tap.y<=530+16);
});

for(const [w,h] of [[1120,700],[390,844],[844,390],[320,568]]){
  const view=fight=>frame(w,h,true,-2,0,2,{},p,fight);
  test(w+'×'+h+' keeps five spectators and the empty desk while 肉 fights on the office floor',()=>{
    const fight=duel(),before=JSON.stringify(fight),scene=view(fight);
    const {people,hero,labels,bars,rings}=scene;
    assert.equal(JSON.stringify(fight),before,'sorting by depth must not reorder the combat frame');
    assert.deepEqual(people.filter(a=>a.pose==='perched').map(a=>a.coach).sort(),coaches.filter(c=>c!=='turf').sort());
    assert.equal(people.length,7);
    assert.equal(people.at(-1),hero,'a pupil nearer the entrance paints over an approaching opponent');
    assert.equal(hero.melee,'fists');
    assert.ok(people.every(a=>a.x>0&&a.x<w&&a.y>a.height&&a.y<h));
    assert.ok(labels.some(a=>a.text==='17＋6＝21')&&labels.some(a=>a.text==='封'));
    assert.ok(labels.some(a=>a.text==='記録帳'),'the empty desk retains its register');
    const niku=people.find(a=>a.coach==='turf');
    assert.ok(niku.x>hero.x&&niku.y<hero.y&&niku.pose!=='perched');
    assert.deepEqual(rings.find(a=>a.color==='#fff0b8'),{x:niku.x,y:niku.y,color:'#fff0b8'},
      'the focused target ring remains at his feet');
    assert.ok(bars.some(a=>a.w===102*.75&&a.y<niku.y-niku.height&&a.y>0));
    const target=JohokuOffice2D.point(w,h,fight,niku.x,niku.y-niku.height*.85);
    assert.equal(target.x,565);
    assert.ok(target.y>=198-85&&target.y<=198+16,'a tap on the head selects the fighter');
    const reveal=view(duel(true));
    assert.equal(reveal.people.find(a=>a.coach==='turf').outfit,'stylish');
    assert.ok(reveal.labels.some(a=>a.text.includes('速さ1.5倍')));
    assert.deepEqual(reveal.rings,[{x:niku.x,y:niku.y,color:'#ffd17a'}],'only the new suit is spotlighted during the pause');
    assert.equal(reveal.bars.length,0,'the shared reveal pauses combat information');
  });
  test(w+'×'+h+' reads floor taps along the control axes even before the first fight paint',()=>{
    const fight=duel();
    const corners=[];
    for(const [x,y] of [[280,183],[680,183],[280,540],[680,540],[418,338]]){
      Object.assign(fight.player,{x,y});
      const {hero}=view(fight);
      corners.push(hero);
      const tap=JohokuOffice2D.point(w,h,duel(),hero.x,hero.y);
      assert.ok(Math.hypot(tap.x-x,tap.y-y)<1e-6);
      assert.ok(hero.y>hero.height&&hero.y<h*.8,'leave room for the attack dock');
    }
    assert.equal(corners[0].y,corners[1].y);
    assert.ok(corners[0].x<corners[1].x&&corners[0].y<corners[2].y);
  });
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

  test(w+'×'+h+' keeps six perched coaches in perspective when the door opens',()=>{
    const room=frame(w,h,true,0);
    const staff=room.people.filter(a=>a.kind==='teacher');
    assert.equal(staff.length,6);
    assert.deepEqual(staff.map(a=>a.coach).sort(),[...coaches].sort());
    for(const coach of coaches)assert.ok(!room.labels.some(a=>a.text===JohokuSchool.teachers[coach]),'the desks have no nameplates');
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
