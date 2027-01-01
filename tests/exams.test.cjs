const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['school','campus','walk','hallway','combat','combat-3d'])require('../'+file+'.js');
const subjects={
  mentor:[1,'ムチオ先生'],english:[1,'サザエ'],kendo:[2,'ヒャックマン'],math:[3,'ジャミ'],
  artist:[4,'ザビエル'],geography:[5,'ガンダム'],physics:[6,'ハッタリ先生'],yosan:[6,'ヨーサン先生']
};

function duel(exam,options={}){
  const [year]=subjects[exam],kind=exam==='kendo'?'kendoMatch':'classroom';
  const {label}=JohokuSchool.stages[year-1].find(s=>s.exam===exam);
  const inside=JohokuHall.study(label,kind);
  const space=inside.partner?{actor:inside.actor,partner:inside.partner}:inside;
  const profile={...JohokuSchool.fresh(),year,...options};
  const fight=JohokuCombat.create({exam,year,label,kind,space,profile});
  const boss=fight.frame.people.find(p=>p.chief)?.actor;
  function tell(){
    for(let n=0;n<420&&!boss?.cast;n++)fight.step(1/60);
    assert.ok(boss?.cast,exam+' must announce its attack');
    assert.ok(boss.cast.end-boss.cast.start>=.65*.7,'the shortened forecast is still visible before impact');
    return boss.cast;
  }
  return {fight,space,profile,boss,tell};
}

test('each scheduled practical starts with its instructor, never pupils or PE reinforcements',()=>{
  for(const [exam,[year,name]] of Object.entries(subjects)){
    const {fight,space,profile}=duel(exam,{hp:500,maxHp:500,bad:100});
    for(const seconds of [0,7,13]){
      fight.step(seconds);
      const {people,leader,entrance}=fight.frame;
      assert.equal(leader,name);
      assert.equal(people.length,2);
      assert.equal(people[0].actor,space.actor);
      assert.equal(people[0].appearance.year,year);
      assert.equal(entrance,undefined);
      const chief=people.find(p=>p.chief);
      assert.equal(chief.actor.kind,exam==='geography'?'cartographer':'teacher');
      if(exam!=='geography')assert.equal(chief.appearance.coach,exam);
      if(exam==='kendo')assert.equal(chief.appearance.martial,'kendo');
      assert.ok(!fight.isTeacher&&!fight.teacherPresent);
      assert.ok(!fight.act('object')&&!fight.act('lawyer'));
      assert.equal(profile.bad,100);
    }
  }
});

test('on entering a classroom the examiner starts in the open centre aisle, within sight on phones',()=>{
  for(const exam of ['mentor','english','math','artist','geography','physics','yosan']){
    const {fight,boss}=duel(exam);
    assert.ok(boss.x>468&&boss.x<554,exam+' must start clear of desk groups');
    assert.ok(Math.abs(boss.y-fight.player.y)<20,exam+' should not appear behind the top bar');
    assert.ok(Math.abs(boss.x-fight.player.x)>210,'leave room to sidestep');
  }
});

test('a first-year geography spar starts in view just like the later exam, even after exploring the room',()=>{
  const label=JohokuCombat.geographyRoom;
  for(const [x,y] of [[158,490],[872,353],[360,353],[647,353],[510,190],[510,353],[510,480]]){
    const space=JohokuHall.study(label);
    Object.assign(space.actor,{x,y});
    const fight=JohokuCombat.create({kind:'classroom',practice:true,year:1,label,space,profile:JohokuSchool.fresh()});
    const boss=fight.frame.people.find(p=>p.chief).actor;
    assert.equal(boss.kind,'cartographer');
    assert.ok(space.walkable(boss.x,boss.y),'no desk under the teacher');
    const left=Math.max(0,Math.min(x-300,360)); // narrowest 2D view follows the pupil
    assert.ok(boss.x-left>45&&boss.x-left<555,'teacher and label in the phone viewport');
    assert.ok(Math.hypot((boss.x-x)/96,(boss.y-y)/50)>1.95,'start outside the saber arc');
  }
});

test('a pupil with no gear, chalk or club can finish each practical with his fists',()=>{
  for(const exam of Object.keys(subjects)){
    const {fight,profile}=duel(exam,{weapons:[],weapon:0,chalk:0,bad:100});
    for(let f=0;f<35*30&&fight.status==='playing';f++){
      if(profile.hp<=60&&profile.bento)fight.act('eat');
      fight.step(1/30,{fire:true,run:true});
    }
    assert.equal(fight.status,'won',exam);
    assert.ok(profile.hp>0);
    assert.equal(profile.chalk,0);
    assert.equal(fight.frame.people[1].appearance.pose,'bow');
    assert.equal(fight.frame.shots.length,0);
  }
});

test('an instructor walking by the door remains unhurt until the player attacks',()=>{
  const {fight,boss,space}=duel('english');
  assert.ok(boss&&!fight.act('door'));
  Object.assign(boss,space.seating.threshold);
  fight.step(.02);
  assert.ok(!fight.armed&&boss.resolve===boss.max&&boss.silence===0);
  fight.step(8);
  assert.equal(fight.frame.people.length,2);
});

test('Sazae fires the three parts of the reprimand along the forecast fan',()=>{
  const {fight,tell}=duel('english');
  for(const count of [3,3]){
    const cast=tell();
    assert.equal(cast.text,'だからダメなんだよ');
    assert.equal(cast.rays.length,count);
    assert.equal(cast.rays[(count-1)/2].dir,cast.dir);
    for(const {dir,range} of cast.rays){
      const x=cast.x+Math.cos(dir)*range,y=cast.y+Math.sin(dir)*range;
      assert.ok(x>=64.99&&x<=895.01&&y>=160.99&&y<=544.01,'rays stop at the classroom wall');
    }
    fight.player.y=350;
    fight.step(cast.end-fight.frame.time+.02);
    const shots=fight.frame.shots;
    assert.deepEqual(shots.map(a=>a.dir),cast.rays.map(a=>a.dir));
    assert.deepEqual(shots.map(a=>a.glyph),['だから','ダメ','なんだよ']);
  }
});

test('at normal casting distance the safe dodge for the reprimand is outside the fan, not between rays',()=>{
  for(const outside of [false,true]){
    const {fight,tell,profile}=duel('english');
    const cast=tell();
    const dir=outside?cast.rays.at(-1).dir+.4:(cast.rays[1].dir+cast.rays[2].dir)/2;
    Object.assign(fight.player,{x:cast.x+132*Math.cos(dir),y:cast.y+132*Math.sin(dir)});
    const hp=profile.hp;
    fight.step(cast.end-fight.frame.time+.5);
    assert.equal(profile.hp===hp,outside);
    assert.match(fight.hint,/扇の外|背後/);
  }
});

test('the golden halo only hits the painted band, leaving the inside and outside safe',()=>{
  for(const place of ['inside','band','outside']){
    const {fight,tell,profile}=duel('artist');
    Object.assign(fight.player,{x:290,y:353});
    const cast=tell();
    assert.equal(cast.type,'halo');
    assert.ok(cast.inner>96&&cast.radius>cast.inner+40);
    const range={inside:85,band:(cast.inner+cast.radius)/2,outside:cast.radius+23}[place];
    Object.assign(fight.player,{x:cast.x-range,y:cast.y});
    fight.step(cast.end-fight.frame.time+.05);
    assert.equal(profile.hp<100,place==='band',place);
    assert.ok(fight.frame.effects.some(e=>e.type==='halo'));
  }
});

test('physics marks three rays, slows each wave exponentially and clears it at the announced range',()=>{
  const {fight,tell}=duel('physics');
  Object.assign(fight.player,{x:510,y:353});
  const cast=tell();
  assert.equal(cast.rays.length,3);
  assert.match(cast.text,/λ/);
  Object.assign(fight.player,{x:96,y:353});
  fight.step(cast.end-fight.frame.time+.03);
  const rays=fight.frame.shots;
  assert.deepEqual(rays.map(a=>a.dir),cast.rays.map(a=>a.dir));
  const middle=rays[1],speed=()=>Math.hypot(middle.vx,middle.vy);
  const initial=speed();
  fight.step(.5);
  assert.ok(Math.abs(speed()/initial-Math.exp(-.5))<1e-6);
  fight.step(1.7);
  assert.equal(rays.length,0,'no permanent stationary hazards');
  assert.ok(Math.abs(Math.hypot(middle.x-cast.x,middle.y-cast.y)-cast.rays[1].range)<.1);
});

test('the mandatory geography duel still switches between a fixed rifle lane and saber arc',()=>{
  const lesson=JohokuSchool.stages[4].find(s=>s.exam==='geography');
  assert.match(lesson.line,/RX-78-2/);
  assert.match(lesson.line,/ガンダム/);
  assert.doesNotMatch(lesson.line+lesson.ending,/地球儀/);
  for(const [weapon,range] of [['rifle',405],['saber',110]]){
    const {boss,fight,tell}=duel('geography');
    assert.ok(boss);
    Object.assign(fight.player,{x:boss.x-range,y:boss.y});
    if(weapon==='saber'){
      fight.step(1.1);
      assert.ok(!boss.cast);
      assert.ok(fight.frame.effects.some(e=>e.type==='saber'&&e.path.length>2));
    }else{
      const cast=tell();
      assert.equal(cast.type,weapon);
      assert.ok(cast.path.length>2);
    }
  }
  const {tell}=duel('kendo');
  const cast=tell();
  assert.equal(cast.text,'踏み込み面');
  assert.ok(cast.length>0);
});

test('both renderers show the actual danger lines, safe centre and released letters',()=>{
  globalThis.JohokuRooms={draw(){}};
  globalThis.JohokuPeople={draw(){}};
  globalThis.JohokuHallArt={desk(){}};
  for(const exam of ['english','physics','artist','math']){
    const {fight,space,tell}=duel(exam);
    const cast=tell(),lines=[],labels=[],timber=[];
    const g=new Proxy({
      measureText:s=>({width:s.length*12}),
      createLinearGradient:()=>({addColorStop(){}}),
      createRadialGradient:()=>({addColorStop(){}}),
      fill(){if(this.fillStyle==='#dda666')timber.push(lines.at(-1));},
      fillText:s=>labels.push(s),
      lineTo:(x,y)=>lines.push({x,y}),
      ellipse:(x,y,r)=>lines.push({x:x+r,y})
    },{get:(o,k)=>o[k]??(()=>{})});
    function render(world){
      lines.length=labels.length=timber.length=0;
      if(world)JohokuCombat3D.draw({
        g,w:960,h:600,area:{to:p=>p},project:p=>p,scale:65,visible:()=>true,
        person(){},ring(){},tag(){},hit(){}
      },{fight,inside:space});
      else fight.draw(g);
    }
    for(const world of [false,true]){
      render(world);
      assert.ok(labels.includes(cast.text));
      const point=(theta,r)=>lines.some(({x,y})=>Math.hypot(
        x-(world?cast.x:0)-r*Math.cos(theta),y-(world?cast.y:0)-r*Math.sin(theta))<.01);
      if(exam==='artist')assert.ok(point(0,cast.inner)&&point(0,cast.radius),'the centre is safe');
      else for(const {dir,range} of cast.rays)assert.ok(point(dir,range),exam+' forecast');
    }
    fight.step(cast.end-fight.frame.time+.04);
    for(const world of [false,true]){
      render(world);
      if(cast.glyph)assert.ok(labels.includes(cast.glyph));
      if(exam==='math'){
        const shot=fight.frame.shots[0];
        assert.equal(timber.length,1,'a single wooden desk must be visible on its real flight path');
        assert.ok(Math.hypot(timber[0].x-shot.x,timber[0].y-shot.y)<130);
      }
    }
  }
});

test('sidestepping after the tell avoids the first English and physics volleys, regardless of badness',()=>{
  for(const exam of ['english','physics'])for(const centre of [true,false])for(const dodge of [false,true]){
    const outcomes=[0,100].map(bad=>{
      const {fight,profile,tell}=duel(exam,{bad});
      // At the entrance the teacher fires across the desks. In the central aisle
      // the same teacher faces down the room, so sidestepping is along the other axis.
      if(centre)Object.assign(fight.player,{x:510,y:353});
      const cast=tell();
      if(dodge)fight.step(.52,centre?{x:1,run:true}:{y:-1,run:true});
      fight.step(cast.end-fight.frame.time+1.5);
      return profile.hp;
    });
    assert.equal(outcomes[0],outcomes[1]);
    assert.equal(outcomes[0]===100,dodge,exam+' dodge');
  }
});

test('Jami kicks at contact without a forecast and throws one real desk down a locked line from farther away',()=>{
  for(const sidestep of [true,false]){
    const {boss,fight,profile}=duel('math');
    assert.equal(fight.frame.leader,'ジャミ');
    assert.equal(fight.frame.people[1].appearance.coach,'math');
    assert.equal(fight.isTeacher,false,'no PE confiscation in maths');
    Object.assign(boss,{x:507,y:353,wait:0});
    Object.assign(fight.player,{x:594,y:353});
    fight.step(1/60);
    const pose=fight.frame.people[1].appearance;
    assert.equal(pose.pose,'kick');
    assert.equal(pose.melee,'kick');
    assert.ok(!boss.cast && !fight.frame.shots.length);
    assert.ok(profile.hp<100);
    const hp=profile.hp;
    fight.step(.7);
    assert.equal(profile.hp,hp);
    Object.assign(boss,{x:507,y:353,wait:0});
    Object.assign(fight.player,{x:842,y:353});
    fight.step(1/60);
    const cast=boss.cast;
    assert.equal(cast?.type,'desk');
    assert.equal(cast.rays.length,1);
    assert.match(cast.text,/机/);
    assert.ok(cast.end-cast.start>.55);
    const {dir}=cast.rays[0];
    if(sidestep)fight.player.y-=140;
    fight.step(cast.end-fight.frame.time+.08);
    const desks=fight.frame.shots;
    assert.equal(desks.length,1);
    assert.equal(desks[0].type,'desk');
    assert.equal(desks[0].dir,dir,'ducking does not cause the desk to change course');
    assert.equal(profile.hp,hp,'no damage before the desk arrives');
    fight.step(1.1);
    assert.equal(fight.frame.shots.length,0);
    assert.equal(profile.hp<hp,!sidestep);
  }
});

test('Kuramoto and the pupil stay standing, unhurt and unarmed throughout the combat cut-in',()=>{
  const lesson=JohokuSchool.stages[4].find(s=>s.exam==='literature');
  for(const skip of [false,true]){
    const space=JohokuHall.study(lesson.room,'classroom');
    const profile={...JohokuSchool.fresh(),year:5,hp:4,club:'hand',weapon:1,owned:['wipe','chalk'],bad:100};
    const saved=structuredClone(profile);
    const f=JohokuCombat.create({...lesson,kind:'classroom',year:5,profile,space,armed:true});
    const teacher=f.frame.people.find(a=>a.chief);
    assert.equal(teacher.appearance.coach,'kuramoto');
    const resolve=teacher.actor.resolve;
    assert.ok(f.friendly&&!f.armed&&!f.isEnemy(teacher.actor.x,teacher.actor.y));
    assert.match(f.objective,/国語/);
    let heardReply=false;
    for(let n=0;n<900&&f.status==='playing';n++){
      for(const cmd of ['fire','secondary','area','door','eat','special','technique','lawyer','object'])
        assert.equal(f.act(cmd,teacher.actor),false,cmd);
      if(skip&&[10,35].includes(n))assert.ok(f.act('listen'));
      f.step(1/60,{x:-1,fire:true,secondary:true,aim:teacher.actor});
      heardReply ||= f.reply;
      assert.ok(f.frame.people.every(a=>a.appearance.pose==='idle'&&!a.actor.cast&&!a.actor.retired));
      assert.equal(f.frame.shots.length+f.frame.effects.length,0);
      if(skip&&n===36)assert.fail('both lines were acknowledged');
    }
    assert.ok(heardReply);
    assert.equal(f.status,'won');
    assert.equal(teacher.actor.resolve,resolve);
    assert.deepEqual(profile,saved,'books, bento, chalk and HP are untouched');
  }
});

test('the 2D literature scene leaves the top of the phone screen to the dialogue',()=>{
  globalThis.JohokuRooms={draw(){}};
  globalThis.JohokuPeople={draw(){}};
  const readers=[];
  globalThis.JohokuHallArt={desk(ctx,desk,actor){if(actor)readers.push(actor.id);}};
  const space=JohokuHall.study('高2I組','classroom');
  const profile={...JohokuSchool.fresh(),year:5,hp:1,club:'track'};
  const lesson=JohokuCombat.create({exam:'literature',kind:'classroom',year:5,profile,space});
  const lines=[];
  let saves=0;
  const ctx=new Proxy({
    save(){saves++;},restore(){saves--;},fillText:s=>lines.push(s),
    measureText:s=>({width:s.length*12}),createLinearGradient:()=>({addColorStop(){}})
  },{get:(obj,k)=>obj[k]??(()=>{})});
  lesson.draw(ctx,0,570);
  assert.deepEqual(readers.sort(),['asako','chinri','kuramitsu','tamura'],'keep the four seated boys in class without dialogue labels');
  assert.deepEqual(lines,['倉本先生'],'keep the name above him without the duplicate combat panel or assist tip');
  assert.equal(saves,0,'the classroom camera should not move the next frame');
});
