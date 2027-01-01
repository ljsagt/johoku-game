const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['school','combat','combat-3d'])require('../'+file+'.js');

// All of these encounters use the same room coordinates and combat clock.
// Hold the escorts back so that a student's hit cannot masquerade as a teacher's.
const lessons={
  recruit:['classroom',1],mentor:['classroom',1,'mentor'],english:['classroom',1,'english'],
  pool:['pool',2],dojo:['dojo',2],kendo:['kendoMatch',2,'kendo'],
  proof:['classroom',3],math:['classroom',3,'math'],soccer:['soccer',3],
  relay:['relay',4],artist:['classroom',4,'artist'],magara:['classroom',5],
  geography:['classroom',5,'geography'],physics:['classroom',6,'physics'],yosan:['classroom',6,'yosan'],turf:['turf',6]
};
function duel(id,space){
  const [kind,year,exam]=lessons[id];
  const profile={...JohokuSchool.fresh(),year,hp:500,maxHp:500};
  const game=JohokuCombat.create({kind,year,exam,profile,space});
  if(!game.frame.people.some(p=>p.chief)){
    for(const {actor} of game.frame.people.slice(1))actor.silence=60;
    game.step(6.01);
  }
  const {actor:boss,appearance}=game.frame.people.find(p=>p.chief);
  const coach=id==='relay'?'turf':id;
  assert.equal(appearance.coach,id==='geography'?'':coach);
  assert.equal(game.frame.leader,JohokuSchool.teachers[coach]);
  function place(range){
    Object.assign(boss,{x:380,y:353,wait:0});
    Object.assign(game.player,{x:380+range,y:353});
    game.step(1/60);
  }
  return {profile,game,boss,place};
}

const contacts={
  recruit:'wipe', mentor:'fists', english:'slap', pool:'twist', dojo:'throw', kendo:'men',
  proof:'fists', math:'kick', soccer:'kick', relay:'press', artist:'ruler', magara:'fists',
  geography:'saber', physics:'kick', yosan:'fists', turf:'press'
};
const attacks={
  recruit:'odor', mentor:'handball', english:'word', pool:'kickboard', dojo:'belt', kendo:'dash',
  proof:'pen', math:'desk', soccer:'notebook', relay:'dash', artist:'halo', magara:'logic',
  geography:'rifle', physics:'lambda', yosan:'survey', turf:'dash'
};

test('the new signatures keep the opposite moves and pair one shout with one instant kick',()=>{
  for(const [id,near,far] of [
    ['recruit','黒板消しアタック','脇の匂い'],
    ['magara','痛くも痒くもない格闘','論理破綻している理詰め'],
    ['yosan','プラスα','アンケート'],
    ['math','恫喝暴行','机投げ'],
    ['english','イギリス式ハリテ','だからダメなんだよ']
  ]){
    const {game,place,profile}=duel(id);
    assert.deepEqual([game.moves.near,game.moves.far],[near,far]);
    const before=profile.hp;
    place(78);
    const contact=game.frame.people.find(p=>p.chief);
    if(id==='math')assert.match(contact.call,/うるさい/);
    assert.ok(before>profile.hp);
    const after=profile.hp;
    game.step(.72);
    assert.equal(profile.hp,after,'one contact, no separate shout damage');
  }
});

test('the handbook covers each hostile teacher once, including both school years of the rugby coach',()=>{
  const teachers=new Set(JohokuSchool.stages.flat().filter(s=>s.coach&&s.exam!=='literature').map(s=>s.coach));
  assert.deepEqual(new Set(Object.keys(JohokuCombat.teacherMoves)),teachers);
  for(const id of Object.keys(lessons)){
    const {game}=duel(id);
    assert.equal(game.moves,JohokuCombat.teacherMoves[id==='relay'?'turf':id]);
    assert.ok(game.moves.near&&game.moves.far&&game.moves.near!==game.moves.far);
  }
});

test('every close attack lands on the first frame without a warning and repeats the same move',()=>{
  for(const [id,expected] of Object.entries(contacts)){
    const {game,boss,profile,place}=duel(id);
    for(let i=0;i<4;i++){
      const before=profile.hp;
      place(78);
      const {appearance}=game.frame.people.find(p=>p.chief);
      assert.ok(!boss.cast&&!game.frame.shots.length&&profile.hp<before,id+' contact '+i+' must be instant');
      assert.equal(appearance.melee,expected,id+' close attack '+i);
      assert.equal(appearance.pose,expected==='kick'?'kick':'attack');
      for(const world of [false,true]){
        const {labels,warnings}=render(game,world);
        assert.equal(warnings,0,id+' floor forecast, 3D='+world);
        assert.ok(!labels.includes(game.moves.far),id);
      }
      game.step(.82); // Wait out invincibility but not the next AI decision.
    }
  }
});

test('repeated ranged turns keep the same named pattern even after a contact hit',()=>{
  for(const [id,expected] of Object.entries(attacks)){
    const {game,boss,place}=duel(id);
    const signature=[];
    for(let turn=0;turn<3;turn++){
      place(78);
      game.step(.82);
      place(id==='artist'?158:211);
      const shot=boss.cast;
      assert.equal(shot?.type,expected,id+' ranged turn '+turn);
      assert.equal(shot.text,game.moves.far,id+' must announce the move listed in the handbook');
      signature.push([shot.text,shot.radius,shot.glyph,shot.rays?.length]);
      game.player.y+=145;
      game.step(shot.end-game.frame.time+.87);
      if(boss.weak>game.frame.time)game.step(boss.weak-game.frame.time+.01);
    }
    assert.deepEqual(signature,[signature[0],signature[0],signature[0]],id);
  }
});

test('instructors lock their own long-range moves onto the floor, leaving a way to dodge',()=>{
  for(const [id,type] of Object.entries(attacks))for(const evade of [true,false]){
    const {game,boss,profile,place}=duel(id);
    place(id==='artist'?158:id==='turf'?139:211);
    const move=boss.cast;
    assert.equal(move?.type,type,id);
    const oldDelay={kickboard:.8,handball:1.16,belt:.76,logic:1.15,pen:1.18}[type]|| (id==='kendo'?.68:1.04);
    assert.ok(Math.abs(move.end-move.start-oldDelay*.7)<1e-6,id+' releases after 70% of the previous warning');
    for(const world of [false,true])
      assert.ok(render(game,world).warnings>0,id+' ranged move needs a visible warning, 3D='+world);
    assert.ok(!move.rays||move.rays.length<=(id==='english'?5:3),'no radial projectile curtain');
    if(evade){
      if(type==='pen')game.player.y+=42;
      else if(type==='halo')game.player.x=boss.x+71;
      else game.player.y+=150;
    }
    game.step(move.end-game.frame.time+.99);
    assert.equal(profile.hp===500,evade,id+' '+type+' dodge='+evade);
  }
});

test('Ninomiya swings a real eraser and leaves a single puff of chalk at contact',()=>{
  const {game,place}=duel('recruit');
  place(78);
  const puff=game.frame.effects.filter(f=>f.type==='powder');
  assert.equal(puff.length,1);
  const {appearance}=game.frame.people.find(p=>p.chief);
  assert.equal(appearance.melee,'wipe');
  assert.ok(Math.abs(appearance.swing-.32)<.06,'the arm is already out at contact');
  game.step(.12);
  for(const world of [false,true]){
    const {labels,powder}=render(game,world);
    assert.ok(labels.includes('黒板消しアタック'));
    assert.ok(powder>4,'visible chalk flecks in both views');
  }
  game.step(.7);
  assert.ok(!game.frame.effects.some(f=>f.type==='powder'),'the cloud clears, it is not a trap');
});

test('Magara barely hurts anyone in person but changes his mind at the wall and hits on the return',()=>{
  const close=duel('magara');
  close.place(78);
  assert.equal(close.profile.hp,499);
  assert.ok(!close.boss.cast);
  assert.match(close.game.hint,/壁/);
  for(const hit of [true,false]){
    const {game,boss,profile}=duel('magara');
    Object.assign(boss,{x:620,y:274,wait:0});
    Object.assign(game.player,{x:799,y:342});
    game.step(.01);
    const [ray]=boss.cast.rays;
    assert.ok(ray.bounce);
    assert.equal(ray.bounce.x,895);
    const {x,y,dir}=ray.bounce;
    const d=150;
    Object.assign(game.player,{x:x+d*Math.cos(dir),y:y+d*Math.sin(dir)+(hit?0:-70)});
    game.step(boss.cast.end-game.frame.time+.15);
    for(const world of [false,true])assert.ok(render(game,world).labels.includes('ある'));
    const [claim]=game.frame.shots;
    game.step((claim.range+40)/Math.hypot(claim.vx,claim.vy));
    for(const world of [false,true])assert.ok(render(game,world).labels.includes('ない'));
    game.step(.55);
    assert.equal(profile.hp<500,hit);
    assert.ok(game.frame.shots.every(s=>!s.bounce),'the claim reverses exactly once');
  }
});

test('Yosan adds the displayed α to the same punch without a second contact or red forecast',()=>{
  const {game,profile,place}=duel('yosan');
  assert.ok(!game.isTeacher);
  assert.equal(game.frame.people.length,2,'a single homeroom teacher, no classroom squad');
  for(const alpha of [1,2,3,1]){
    const hp=profile.hp;
    place(78);
    for(const world of [false,true]){
      const {labels,warnings}=render(game,world);
      assert.ok(labels.includes('プラスα　α＝'+alpha));
      assert.equal(warnings,0);
    }
    assert.equal(hp-profile.hp,Math.round((9+alpha)*1.3));
    game.step(.82);
    assert.equal(hp-profile.hp,Math.round((9+alpha)*1.3));
  }
});

test('the questionnaire flies down the marked aisle and switches its checked answer each time',()=>{
  const {game,profile,boss,place}=duel('yosan');
  for(const yes of [true,false]){
    place(211);
    const {rays,text,end}=boss.cast;
    assert.equal(text,'アンケート');
    assert.equal(rays.length,1);
    game.player.y+=84;
    game.step(end-game.frame.time+.28);
    const [form]=game.frame.shots;
    assert.equal(form.yes,yes);
    assert.ok(form.x>rays[0].x&&Math.abs(form.y-rays[0].y)<1,'a sidestep must not be tracked');
    for(const world of [false,true]){
      const {labels}=render(game,world);
      assert.ok(labels.includes('はい')&&labels.includes('いいえ'));
    }
    game.step(1.28);
    assert.equal(profile.hp,500,'both choices are avoidable');
  }
});

test('Chousa throws three litmus strips down the marked parallel lanes',()=>{
  const {boss,game,place}=duel('proof');
  place(226);
  assert.equal(boss.cast.text,'リトマス紙３枚');
  assert.match(game.hint,/リトマス紙/);
  const {rays,end}=boss.cast;
  assert.equal(rays.length,3);
  assert.equal(new Set(rays.map(r=>r.dir)).size,1);
  assert.equal(new Set(rays.map(r=>r.y)).size,3);
  game.player.y+=42;
  game.step(end-game.frame.time+.1);
  const strips=game.frame.shots;
  assert.equal(strips.length,rays.length);
  strips.forEach((shot,i)=>{
    const {x,y,dir}=rays[i];
    assert.ok(Math.hypot(shot.x-x,shot.y-y)>20,'the strips advance');
    assert.ok(Math.abs((shot.x-x)*Math.sin(dir)-(shot.y-y)*Math.cos(dir))<1e-6,
      'each pen travels down its own original lane, even at a slight angle');
  });
});

test('three strips fit even at the classroom wall and one still follows the original aim',()=>{
  for(const [x,y,tx,ty] of [[77,349,132,163],[76,172,215,305],[875,527,697,480],[85,176,289,176]]){
    const {game,boss}=duel('proof');
    Object.assign(boss,{x,y,wait:0});
    Object.assign(game.player,{x:tx,y:ty});
    game.step(.01);
    const {dir,rays}=boss.cast;
    assert.equal(rays.length,3);
    const offsets=rays.map(ray=>{
      assert.ok(ray.x>=65&&ray.x<=895&&ray.y>=161&&ray.y<=544&&ray.range>0);
      return (ray.y-ty)*Math.cos(dir)-(ray.x-tx)*Math.sin(dir);
    }).sort((a,b)=>a-b);
    assert.ok(offsets.some(n=>Math.abs(n)<1e-6),'one lane targets the pupil');
    for(const i of [1,2])assert.ok(Math.abs(offsets[i]-offsets[i-1]-84)<1e-6,'keep both gaps dodgeable');
  }
});

test('肉 pulls the pupil in at contact, but only a tackle from outside reach paints a lane',()=>{
  const {game,boss,profile,place}=duel('turf');
  place(78);
  const pose=()=>game.frame.people.find(p=>p.chief).appearance;
  assert.ok(!boss.cast&&profile.hp<500,'a contact attack has no wind-up');
  assert.equal(pose().melee,'press');
  assert.equal(pose().pose,'attack');
  assert.equal(game.act('fire'),false,'the pupil cannot swing while pinned');
  game.step(.3,{x:1});
  assert.ok(game.player.x-boss.x<55,'pull in, without a judo throw');
  assert.equal(game.frame.people[0].appearance.thrown,undefined);
  for(const world of [false,true])assert.ok(render(game,world).labels.includes('胸筋で圧迫！'));
  game.step(.6);
  assert.ok(game.act('fire'),'the grip releases before the next command');
  place(211);
  assert.equal(boss.cast?.type,'dash');
  assert.match(boss.cast.text,/点呼タックル/);
  game.step(boss.cast.end-game.frame.time+.06);
  assert.equal(pose().melee,'tackle');
  for(const world of [false,true])assert.ok(render(game,world).labels.includes('17＋6＝21！'));
  game.step(.6);
  assert.ok(boss.weak>game.frame.time,'the coach is still vulnerable at the end of his tackle');
});

test('point-blank pressure can still force a rugby miscount and a counterattack opening',()=>{
  const {game,boss}=duel('turf');
  boss.resolve=boss.max/2;
  for(let i=0;i<1200&&!boss.weak;i++){
    Object.assign(game.player,{x:boss.x+(boss.x<480?70:-70),y:boss.y});
    game.step(1/60);
  }
  assert.ok(boss.weak>game.frame.time);
});

test('the new rugby warnings match their hit zones and can be dodged on both maps',()=>{
  for(const [turn,name] of [[1,'三連パス'],[2,'連帯責任']])for(const evade of [false,true]){
    const {game,profile,boss,place}=duel('turf');
    Object.assign(boss,{stylish:true,turn});
    place(205);
    const cast=boss.cast;
    assert.equal(cast.text,name);
    for(const world of [false,true]){
      const {labels,warnings}=render(game,world);
      assert.ok(labels.includes(name)&&warnings>0,name+' must remain visible, 3D='+world);
    }
    if(evade)game.step(.68,{y:-1});
    game.step(cast.end-game.frame.time+.05);
    if(turn===1){
      assert.equal(game.frame.shots.length,3);
      for(const world of [false,true]){
        const {ovals}=render(game,world);
        assert.equal(ovals.filter(([w,h])=>w===20&&h===12).length,3,'three separate rugby balls');
      }
      game.step(.8);
    }
    assert.equal(profile.hp<500,!evade,name+' only hurts pupils still in the marked area');
  }
});

test('the makeover frame presents the jacket without frozen damage numbers, then continues the same attack',()=>{
  const {game,boss,profile,place}=duel('turf');
  profile.weapon=1;
  place(139);
  const count=boss.cast;
  boss.resolve=boss.max/2+1;
  assert.ok(game.act('fire'));
  const chief=()=>game.frame.people.find(a=>a.chief).appearance;
  assert.equal(chief().outfit,'stylish');
  assert.equal(game.makeover,true,'suppress the foot marker over the jacket');
  assert.equal(chief().pose,'idle');
  assert.equal(chief().dir,Math.PI/2);
  const presented=render(game,true).labels;
  assert.ok(presented.some(label=>label.includes('1.5倍')));
  assert.ok(!presented.some(label=>label.startsWith('−')));
  game.step(1/60);
  assert.equal(game.makeover,false);
  assert.equal(boss.cast,count,'the pause keeps the original attack and dodge window');
  assert.ok(render(game,true).labels.includes(count.text));
});

// Single out a player so a second team member cannot hide a missed tackle.
function facePlayer(kind,sport,range=180,lane){
  const profile={...JohokuSchool.fresh(),hp:500,maxHp:500};
  const game=JohokuCombat.create({kind,year:lessons[kind][1],profile,space:{outdoor:true,lane}});
  for(const {actor} of game.frame.people.slice(1))actor.silence=60;
  const member=()=>game.frame.people.find(p=>p.appearance.sport===sport);
  const {actor}=member();
  Object.assign(actor,{x:378,y:350,wait:0,silence:0});
  Object.assign(game.player,{x:378+range,y:350});
  game.step(.01);
  return {game,profile,actor,member};
}

test('rugby players commit to the announced tackle, without triggering the coach’s miscount',()=>{
  for(const kind of ['relay','turf'])for(const dodge of [true,false]){
    const {game,profile,actor,member}=facePlayer(kind,'rugby');
    const cast=actor.cast;
    assert.equal(cast?.type,'dash');
    assert.match(cast.text,/タックル/);
    assert.ok(cast.length>180&&cast.end-cast.start>.5);
    if(dodge)game.player.y+=90;
    game.step(cast.end-game.frame.time+.15);
    assert.equal(member().appearance.melee,'tackle');
    assert.ok(actor.x>cast.x+70&&Math.abs(actor.y-cast.y)<2,'the locked lane does not follow the pupil');
    assert.equal(profile.hp,500,'no hit before contact');
    game.step(.43);
    assert.equal(profile.hp===500,dodge);
    assert.ok(!actor.weak&&!game.frame.effects.some(f=>f.text==='２人足りない！'));
    assert.equal(game.frame.shots.length,0);
  }
});

test('soccer players kick a single dodgeable ball, already at their feet in either view',()=>{
  for(const kind of ['soccer','relay'])for(const dodge of [true,false]){
    const {game,profile,actor,member}=facePlayer(kind,'soccer');
    const cast=actor.cast;
    assert.equal(cast?.type,'ball');
    assert.equal(cast.text,'シュート！','club members still announce their own shot');
    assert.equal(cast.rays.length,1);
    for(const world of [false,true])
      assert.ok(render(game,world).ovals.some(([x,y])=>x===13&&y===13));
    if(dodge)game.player.y+=90;
    game.step(cast.end-game.frame.time+.15);
    assert.equal(member().appearance.pose,'kick');
    assert.deepEqual(game.frame.shots.map(s=>s.type),['ball']);
    assert.equal(game.frame.shots[0].source,actor);
    assert.equal(profile.hp,500);
    game.step(.5);
    assert.equal(profile.hp===500,dodge);
  }
  const {game,actor,member}=facePlayer('soccer','soccer',80);
  assert.equal(member().appearance.pose,'kick','kick immediately at close range');
  assert.ok(!actor.cast);
  assert.equal(game.frame.shots[0].type,'ball');
});

test('field obstacles stop tackles and shots where the forecast ends',()=>{
  for(const sport of ['rugby','soccer']){
    const {game,profile,actor}=facePlayer('relay',sport,180,()=>110);
    const cast=actor.cast;
    if(sport==='rugby')assert.equal(cast.length,110);
    else {
      const [ray]=cast.rays;
      assert.ok(Math.abs(Math.hypot(ray.x-cast.x,ray.y-cast.y)+ray.range-110)<1e-6);
    }
    game.step(cast.end-game.frame.time+.45);
    assert.equal(profile.hp,500);
    assert.equal(game.frame.shots.length,0);
    assert.ok(actor.x<=cast.x+110.01);
  }
});

test('a rush at a soccer player does not separate the planted foot from the pending shot',()=>{
  const {game,actor}=facePlayer('relay','soccer');
  const {x,y}=actor.cast;
  game.step(.57,{x:-1});
  assert.ok(actor.cast);
  assert.ok(Math.hypot(actor.x-x,actor.y-y)<1);
});

test('the late substitutes use the same sport for their uniform and attack',()=>{
  for(const kind of ['relay','turf']){
    const profile={...JohokuSchool.fresh(),hp:2000,maxHp:2000};
    const game=JohokuCombat.create({kind,year:lessons[kind][1],profile,space:{outdoor:true}});
    const played=new Set();
    for(let i=0;i<280;i++){
      game.step(.1);
      for(const {actor,appearance} of game.frame.people){
        if(actor.variant<4)continue;
        if(appearance.sport==='rugby'&&appearance.melee==='tackle' ||
           appearance.sport==='soccer'&&appearance.pose==='kick')played.add(actor.variant);
      }
    }
    assert.deepEqual([...played].sort(),kind==='relay'?[5]:[4,5]);
  }
});

test('肉 tackles in the relay but only the final tackle leaves him counting',()=>{
  const {game,boss,place}=duel('relay',{outdoor:true,lane:()=>223});
  place(211);
  const {text,end,length}=boss.cast;
  assert.match(text,/タックル/);
  assert.equal(length,223);
  for(const world of [false,true])assert.ok(render(game,world).labels.includes(text));
  game.step(end-game.frame.time+.1);
  assert.equal(game.frame.people.find(p=>p.chief).appearance.melee,'tackle');
  game.step(.6);
  assert.ok(!boss.weak&&!game.frame.effects.some(f=>f.text==='２人足りない！'));
  place(211);
  assert.equal(boss.cast.type,'dash');
});

test('Haruo repeats the kick and the marked notebook drop, with the complaint only a spoken line',()=>{
  const {game,boss,profile,place}=duel('soccer');
  for(let turn=0;turn<3;turn++){
    const hp=profile.hp;
    place(78);
    assert.ok(!boss.cast&&profile.hp<hp,'contact damage lands before any warning');
    assert.equal(game.frame.people.find(p=>p.chief).appearance.melee,'kick');
    for(const world of [false,true])assert.ok(render(game,world).labels.some(s=>s.includes('体罰')));
    game.step(.82);
    place(211);
    const {type,text,end}=boss.cast;
    assert.equal(type,'notebook');
    assert.match(text,/パワハラ/);
    for(const world of [false,true]){
      const {labels}=render(game,world);
      assert.ok(labels.includes(text)&&!labels.some(s=>s.includes('体罰')));
    }
    game.player.y+=150;
    game.step(end-game.frame.time+.1);
    assert.deepEqual(game.frame.shots,[],'no second volley');
    for(const world of [false,true])assert.ok(render(game,world).labels.includes('責任者を出せ！'));
    game.step(.8);
  }
});

test('the handball shove pushes the pupil away, while the physics kick also sends its teacher backwards',()=>{
  for(const id of ['mentor','physics'])for(const shield of [false,true]){
    const {game,profile,place,boss}=duel(id);
    if(shield){profile.owned.push('shield');profile.equipped='shield';}
    place(78);
    game.step(.18);
    assert.equal(game.player.x>470,!shield,id+' moves the pupil only when the hit lands');
    assert.equal(boss.x<370,id==='physics'&&!shield,'equal and opposite recoil belongs to physics');
  }
});

function render(game,world){
  globalThis.JohokuRooms={draw(){}};
  globalThis.JohokuPeople={draw(){}};
  const labels=[],onFloor=[],marks=[],lines=[],ovals=[],strips=[];
  const positions=new Map();
  let warnings=0,powder=0;
  const g=new Proxy({
    measureText:s=>({width:s.length*12}),
    createLinearGradient:()=>({addColorStop(){}}),
    createRadialGradient:()=>({addColorStop(){}}),
    fillText(s,x,y){labels.push(s);positions.set(s,{x,y});if(y>150)onFloor.push(s);},
    // The art teacher paints a gold band, stroked on the 2D map and filled in 3D.
    fill(){
      if(this.fillStyle==='#fffdf4')powder++;
      if(['#e22c1c45','#cb22192f','#ee331c25','#ec3b1c45','#de2d1c35','#ffa6274a'].includes(this.fillStyle))warnings++;},
    stroke(){if(['#9b1c1aa8','#b32014','#ec3b1c','#ffa6274a'].includes(this.strokeStyle))warnings++;},
    fillRect(x,y,w,h){if(w===34&&h===9)strips.push(this.fillStyle);},
    lineTo:(x,y)=>lines.push([x,y]),
    ellipse:(x,y,a,b)=>ovals.push([a,b])
  },{get:(o,k)=>o[k]??(()=>{})});
  if(world)JohokuCombat3D.draw({
    g,w:960,h:600,area:{to:p=>p},project:p=>p,scale:65,visible:()=>true,
    person(){},ring(){},tag(p,label,color,action){labels.push(label);marks.push(action);},hit(){}
  },{fight:game});
  else game.draw(g);
  return {labels,onFloor,positions,marks,lines,ovals,strips,warnings,powder};
}

test('a classroom warning names the ranged move above the teacher while dialogue covers the top panel',()=>{
  const seating={board:{x:888,y:350},door:{x:808,y:155},threshold:{x:808,y:190}};
  for(const id of ['recruit','proof','magara','yosan']){
    const {game,place}=duel(id,{seating});
    place(211);
    for(const world of [false,true]){
      const {onFloor}=render(game,world);
      assert.ok(onFloor.includes(game.moves.far),id+' needs a visible name below the opening conversation');
    }
  }
});

test('the eraser announcement leaves the pupil’s face and chalk puff visible even next to a wall',()=>{
  const seating={board:{x:888,y:350},door:{x:808,y:155},threshold:{x:808,y:190}};
  const {game,boss}=duel('recruit',{seating});
  Object.assign(game.player,{x:66,y:350});
  Object.assign(boss,{x:66,y:442,wait:0});
  game.step(1/60);
  for(const world of [false,true]){
    const {positions}=render(game,world);
    const {x,y}=positions.get(game.moves.near);
    assert.ok(x>=game.moves.near.length*(world?8.5:9.5),'keep every glyph within the viewport');
    if(!world)assert.ok(y<game.player.y-100,'the eraser name must sit above both heads');
  }
});

test('the teacher’s name and resolve bar clear the pupil when they exchange blows down the camera axis',()=>{
  const {game,boss}=duel('pool');
  const baseline=378,scale=61;
  const project=(p,z=0)=>({x:p.x,y:p.y-scale*z});
  for(const x of [480,700]){
    Object.assign(game.player,{x:480,y:baseline});
    Object.assign(boss,{x,y:baseline+66});
    let label,bar;
    const g=new Proxy({
      fillRect:(x,y,w)=>{if(w===106)bar=y;},
      fillText:(text,x,y)=>{if(text==='大塚先生')label=y;}
    },{get:(o,k)=>o[k]??(()=>{})});
    JohokuCombat3D.draw({g,w:960,h:600,area:{to:p=>p},project,scale,
      person(){},visible:()=>true,ring(){},hit(){}},{fight:game});
    assert.ok(label<bar);
    if(x===480)assert.ok(bar<project(game.player,1.9).y,'both faces must be visible');
    else assert.ok(Math.abs(bar-project(boss,2.11).y)<3,'side-by-side the bar follows the teacher');
  }
});

test('Sazae and Chousa speak on each strike without hiding the warning or borrowing each other’s lines',()=>{
  const calls=['イギリス最高！','フランス最高！','はい、いいかなー'];
  for(const id of ['english','proof','mentor']){
    const {game,boss,place}=duel(id);
    for(const [i,range] of [211,211,78,78].entries()){
      place(range);
      if(boss.cast){
        if(id==='english')assert.equal(boss.cast.rays.map(r=>r.glyph).join(''),'だからダメなんだよ');
        for(const world of [false,true])assert.ok(!render(game,world).labels.some(t=>calls.includes(t)));
        game.step(boss.cast.end-game.frame.time+.02);
      }
      for(const world of [false,true]){
        const spoken=render(game,world).labels.filter(t=>calls.includes(t));
        assert.deepEqual(spoken,id==='english'?[calls[i%2]]:id==='proof'?[calls[2]]:[],id+' '+range);
      }
      game.step(1.27);
      for(const world of [false,true])assert.ok(!render(game,world).labels.some(t=>calls.includes(t)));
    }
  }
});

test('both views draw the teacher’s equipment instead of a generic projectile dot',()=>{
  for(const id of ['recruit','mentor','pool','soccer','proof']){
    const {game,boss,place}=duel(id);
    place(211);
    const cast=boss.cast;
    game.step(cast.from?(cast.end-cast.start)/2:cast.end-game.frame.time+.12);
    for(const world of [false,true]){
      const {labels,lines,ovals,strips}=render(game,world);
      if(id==='mentor'){
        assert.match(cast.text,/ループシュート/);
        assert.ok(ovals.some(([x,y])=>x===y&&x>=12&&x<=16),'round handball');
        assert.ok(!ovals.some(([x,y])=>x===22&&y===11),'no laced rugby ball');
      }
      if(id==='recruit'){
        assert.equal(cast.text,'脇の匂い');
        assert.equal(game.frame.shots.length,1,'one travelling cloud');
        assert.ok(ovals.filter(([x,y])=>x>=10&&x<=25&&y>=9&&y<=20).length>=3,'a billowing cloud');
        assert.ok(!labels.includes('入'));
        assert.equal(game.frame.people.find(p=>p.chief).appearance.melee,'waft');
      }
      if(id==='soccer'){
        assert.equal(labels.filter(s=>s==='字').length,1,'one kanji book');
        assert.ok(labels.includes('十頁'));
      }
      if(id==='proof')assert.deepEqual(strips,['#ef5262','#497de5','#ef5262'],'red and blue litmus paper');
      if(id==='pool')assert.ok(lines.some(([x,y])=>x===-38&&y===17),'the kickboard leaves a wake');
    }
  }
});

test('Otsuka catches a sleeve on contact, turns the pupil briefly and releases held attacks',()=>{
  const {game,boss,profile,place}=duel('pool');
  place(78);
  const {hp}=profile;
  assert.ok(hp<500&&!boss.cast);
  assert.equal(game.frame.effects.filter(f=>f.text==='乳首捻り').length,1);
  for(const world of [false,true])assert.ok(render(game,world).labels.includes('乳首捻り'));
  const before={...game.player};
  game.step(.2,{fire:true});
  assert.equal(profile.hp,hp,'one contact only');
  assert.equal(game.frame.people[0].appearance.thrown,undefined,'the grip stays on the ground');
  assert.ok(Math.abs(game.player.y-before.y)>10,'turn sideways at the edge of the pool');
  assert.equal(game.act('fire'),false);
  game.step(.31,{fire:true});
  assert.ok([...game.frame.people].some(a=>a.actor===game.player&&a.appearance.pose==='attack'),'held attack resumes');
});

test('a blocked sleeve grab cannot drag the player or cancel the next attack',()=>{
  const {game,profile,place}=duel('pool');
  profile.owned.push('shield');
  profile.equipped='shield';
  place(78);
  game.step(.18);
  assert.equal(profile.hp,500);
  assert.equal(game.player.y,353);
  assert.ok(game.act('fire'));
});

test('optional chalk on the pool deck never takes the place of a fight objective',()=>{
  const {game,profile}=duel('pool');
  profile.chalk=0;
  profile.weapons=[];
  const {labels,marks}=render(game,true);
  assert.ok(labels.includes('チョーク補給'));
  assert.ok(marks.some(a=>a.board&&a.y<212));
  assert.ok(game.act('board'));
  game.step(3);
  assert.equal(profile.chalk,12);
  assert.ok(profile.weapons.includes('chalk'));
  assert.equal(game.status,'playing');
  assert.match(game.objective,/大塚先生/);
  assert.ok(!render(game,true).labels.includes('チョーク補給'));
});


test('a vertical claim riding the right wall still reaches and banks off the end wall',()=>{
  const {game,boss}=duel('magara');
  Object.assign(boss,{x:895,y:200,wait:0});
  Object.assign(game.player,{x:895,y:419});
  game.step(1/60);
  const [ray]=boss.cast.rays;
  assert.ok(ray.range>300);
  assert.equal(ray.bounce.y,544);
  assert.ok(ray.bounce.range>380);
});

test('the coach releases a lob with his arms at launch, not when it lands',()=>{
  for(const id of ['mentor','soccer']){
    const {game,boss,place}=duel(id);
    place(211);
    const pose=()=>game.frame.people.find(a=>a.chief).appearance;
    assert.equal(pose().melee,'throw');
    game.step(boss.cast.end-game.frame.time+.05);
    assert.equal(pose().melee,'');
  }
});

test('the shouted count is part of the tackle, with no separate area damage',()=>{
  const {game,boss,place,profile}=duel('turf');
  place(139);
  const {radius,end}=boss.cast;
  assert.equal(radius,0);
  game.player.y+=96; // Sidestep but stay within the old 156-radius shout.
  game.player.x=boss.x+78;
  game.step(end-game.frame.time+.08);
  assert.equal(game.frame.shots.length,0);
  assert.ok(game.frame.effects.some(fx=>fx.type==='shout'));
  for(const world of [false,true])render(game,world);
  game.step(.62);
  assert.equal(profile.hp,500,'a sidestep avoids the entire attack');
});
