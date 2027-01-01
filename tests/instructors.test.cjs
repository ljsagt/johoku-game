const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['school','combat','combat-3d'])require('../'+file+'.js');

// All of these encounters use the same room coordinates and combat clock.
// Hold the escorts back so that a student's hit cannot masquerade as a teacher's.
const lessons={
  recruit:['classroom',1],mentor:['classroom',1,'mentor'],english:['classroom',1,'english'],
  pool:['pool',2],dojo:['dojo',2],kendo:['kendoMatch',2,'kendo'],
  pe:['classroom',3],math:['classroom',3,'math'],soccer:['soccer',3],
  relay:['relay',4],artist:['classroom',4,'artist'],proof:['classroom',5],
  physics:['classroom',6,'physics'],turf:['turf',6]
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
  assert.equal(appearance.coach,coach);
  assert.equal(game.frame.leader,JohokuSchool.teachers[coach]);
  function place(range){
    Object.assign(boss,{x:380,y:353,wait:0});
    Object.assign(game.player,{x:380+range,y:353});
    game.step(1/60);
  }
  return {profile,game,boss,place};
}

test('ordinary human instructors mix contact punches and kicks without a ranged wind-up',()=>{
  for(const id of Object.keys(lessons)){
    if(id==='turf')continue; // The final coach uses his chest at close quarters.
    const {game,boss,profile,place}=duel(id);
    const moves=[],sides=[];
    for(let i=0;i<(['kendo','dojo','pool'].includes(id)?3:2);i++){
      const before=profile.hp;
      place(78);
      const {appearance}=game.frame.people.find(p=>p.chief);
      assert.ok(!boss.cast && !game.frame.shots.length && profile.hp<before,id+' should land a contact hit');
      moves.push(appearance.melee);
      if(['fists','kick'].includes(appearance.melee))sides.push(appearance.punchSide);
      assert.equal(appearance.pose,appearance.melee==='kick'?'kick':'attack');
      game.step(.82); // Recover from the hit, before the next decision.
    }
    assert.ok(moves.includes('fists')&&moves.includes('kick'),id+' '+moves);
    assert.equal(sides[0],-sides[1],id+' follows the lead strike with the opposite side');
    if(id==='dojo')assert.equal(moves[0],'throw');
    if(id==='pool')assert.equal(moves[0],'twist');
    if(id==='kendo')assert.equal(moves[0],'men');
    if(id==='math')assert.equal(moves[0],'kick');
  }
});

const attacks={
  recruit:'roster', mentor:'handball', english:'word', pool:'kickboard', dojo:'belt', kendo:'dash',
  pe:'dodge', math:'desk', soccer:'notebook', relay:'dash', artist:'halo', proof:'pen', physics:'lambda', turf:'shout'
};
test('instructors lock their own long-range moves onto the floor, leaving a way to dodge',()=>{
  for(const [id,type] of Object.entries(attacks))for(const evade of [true,false]){
    const {game,boss,profile,place}=duel(id);
    place(id==='artist'?158:id==='turf'?139:211);
    const move=boss.cast;
    assert.equal(move?.type,type,id);
    assert.ok(move.end-move.start>.6);
    assert.ok(!move.rays||move.rays.length<=3,'no radial projectile curtain');
    if(evade){
      if(type==='pen')game.player.y+=42;
      else if(type==='halo')game.player.x=boss.x+71;
      else game.player.y+=150;
    }
    game.step(move.end-game.frame.time+.99);
    assert.equal(profile.hp===500,evade,id+' '+type+' dodge='+evade);
  }
});

test('Kondo’s dodgeball follows a single bank shot and the rebound hits only its own lane',()=>{
  for(const hit of [true,false]){
    const {game,boss,profile}=duel('pe');
    Object.assign(boss,{x:620,y:274,wait:0});
    Object.assign(game.player,{x:799,y:342});
    game.step(.01);
    const [ray]=boss.cast.rays;
    assert.ok(ray.bounce);
    assert.equal(ray.bounce.x,895);
    const {x,y,dir}=ray.bounce;
    const d=150;
    Object.assign(game.player,{x:x+d*Math.cos(dir),y:y+d*Math.sin(dir)+(hit?0:-70)});
    game.step(boss.cast.end-game.frame.time+1.5);
    assert.equal(profile.hp<500,hit);
    assert.ok(game.frame.shots.every(s=>!s.bounce),'a rebounding ball never gets a second bounce');
  }
});

test('Chousa throws three litmus strips down the marked parallel lanes',()=>{
  const {boss,game,place}=duel('proof');
  place(226);
  assert.equal(boss.cast.text,'リトマス紙３枚！');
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

test('肉 uses chest pressure at point blank, then counts and tackles even if the pupil stays close',()=>{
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
  place(78);
  assert.equal(boss.cast?.type,'shout');
  for(const world of [false,true])assert.ok(render(game,world).labels.includes('17＋6＝21！'));
  game.step(boss.cast.end-game.frame.time+.04);
  assert.equal(game.frame.shots.length,0);
  game.step(.42);
  place(78);
  assert.equal(boss.cast?.type,'dash');
  assert.equal(boss.cast.text,'タックル！');
  game.step(boss.cast.end-game.frame.time+.06);
  assert.equal(pose().melee,'tackle');
  game.step(.6);
  assert.ok(boss.weak>game.frame.time,'the coach is still vulnerable at the end of his tackle');
});

test('constant point-blank pressure does not suppress the rugby miscount or legal route forever',()=>{
  const {game,boss}=duel('turf');
  boss.resolve=boss.max/2;
  for(let i=0;i<1200&&!game.canLawyer;i++){
    Object.assign(game.player,{x:boss.x+(boss.x<480?70:-70),y:boss.y});
    game.step(1/60);
  }
  assert.equal(game.canLawyer,true);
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

test('the field coaches change move on their second ranged turn',()=>{
  for(const [id,second] of [['relay','baton'],['soccer','complaint']]){
    const {game,boss,profile,place}=duel(id);
    place(211);
    assert.equal(boss.cast.type,attacks[id]);
    game.step(boss.cast.end-game.frame.time+.8);
    const hp=profile.hp;
    place(211);
    assert.equal(boss.cast.type,second);
    assert.equal(boss.cast.rays.length,id==='relay'?1:3);
    game.step(boss.cast.end-game.frame.time+.05);
    assert.equal(game.frame.shots[0].type,second);
    assert.equal(game.frame.people.find(p=>p.chief).appearance.melee,'throw');
    assert.equal(profile.hp,hp,'no hit before the shot reaches the player');
    game.step(.64);
    assert.ok(profile.hp<hp);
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
  assert.equal(boss.cast.type,'baton');
});

test('Haruo names instant contact hits without spending either ranged turn',()=>{
  const {game,boss,profile,place}=duel('soccer');
  for(const move of ['kick','fists']){
    const hp=profile.hp;
    place(78);
    assert.ok(!boss.cast&&profile.hp<hp,'contact damage lands before any warning');
    assert.equal(game.frame.people.find(p=>p.chief).appearance.melee,move);
    for(const world of [false,true])assert.ok(render(game,world).labels.includes('体罰'));
    game.step(.82);
    place(211);
    const {text,end}=boss.cast;
    assert.equal(text,move==='kick'?'パワハラ':'カスハラ');
    for(const world of [false,true]){
      const {labels}=render(game,world);
      assert.ok(labels.includes(text)&&!labels.includes('体罰'));
    }
    game.player.y+=150;
    game.step(end-game.frame.time+1.2);
  }
});

test('Haruo’s complaint stops at the field boundaries shown by the three warning lines',()=>{
  const {game,boss,profile,place}=duel('soccer',{outdoor:true,lane:(_,a)=>a<-.2?80:a>.2?140:110});
  boss.turn=1;
  place(211);
  assert.deepEqual(boss.cast.rays.map(r=>r.range),[80,110,140]);
  game.step(boss.cast.end-game.frame.time+.3);
  assert.deepEqual(game.frame.shots.map(s=>s.glyph),['任','者']);
  game.step(.4);
  assert.equal(profile.hp,500);
  assert.equal(game.frame.shots.length,0);
});

test('Haruo follows the falling notebook with three distinct, dodgeable complaint letters',()=>{
  for(const target of ['center','side','gap']){
    const {game,boss,profile,place}=duel('soccer');
    place(211);
    assert.equal(boss.cast.type,'notebook');
    assert.equal(boss.cast.text,'パワハラ');
    game.player.y+=150;
    game.step(boss.cast.end-game.frame.time+.8);
    place(211);
    const {rays,dir,end}=boss.cast;
    assert.deepEqual(rays.map(r=>r.glyph),['責','任','者']);
    assert.ok(rays[0].dir<dir&&rays[1].dir===dir&&rays[2].dir>dir);
    const aim=target==='side'?rays[2].dir:target==='gap'?(dir+rays[2].dir)/2:dir;
    Object.assign(game.player,{x:boss.x+211*Math.cos(aim),y:boss.y+211*Math.sin(aim)});
    game.step(end-game.frame.time+.36);
    assert.equal(profile.hp,500);
    assert.deepEqual(game.frame.shots.map(s=>s.glyph),['責','任','者']);
    for(const world of [false,true]){
      const {labels}=render(game,world);
      for(const text of ['責任者を出せ！','責','任','者'])assert.ok(labels.includes(text),text);
      assert.ok(!labels.includes('体罰'));
    }
    game.step(.55);
    assert.equal(profile.hp<500,target!=='gap',target);
    place(211);
    assert.equal(boss.cast.type,'notebook');
  }
});

function render(game,world){
  globalThis.JohokuRooms={draw(){}};
  globalThis.JohokuPeople={draw(){}};
  const labels=[],marks=[],lines=[],ovals=[],strips=[];
  const g=new Proxy({
    measureText:s=>({width:s.length*12}),
    createLinearGradient:()=>({addColorStop(){}}),
    createRadialGradient:()=>({addColorStop(){}}),
    fillText:s=>labels.push(s),
    fillRect(x,y,w,h){if(w===34&&h===9)strips.push(this.fillStyle);},
    lineTo:(x,y)=>lines.push([x,y]),
    ellipse:(x,y,a,b)=>ovals.push([a,b])
  },{get:(o,k)=>o[k]??(()=>{})});
  if(world)JohokuCombat3D.draw({
    g,w:960,h:600,area:{to:p=>p},project:p=>p,scale:65,visible:()=>true,
    person(){},ring(){},tag(p,label,color,action){labels.push(label);marks.push(action);},hit(){}
  },{fight:game});
  else game.draw(g);
  return {labels,marks,lines,ovals,strips};
}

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
        if(id==='english')assert.equal(boss.cast.glyph,i?'We':'I');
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
      if(id==='recruit')assert.equal(labels.filter(s=>s==='入').length,2,'two stamped forms');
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


test('a vertical dodgeball riding the right wall still reaches and banks off the end wall',()=>{
  const {game,boss}=duel('pe');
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

test('the last coach’s shout leaves fading sound waves and no bullets',()=>{
  const {game,boss,place}=duel('turf');
  place(139);
  const {radius,end}=boss.cast;
  game.step(end-game.frame.time+.08);
  assert.equal(game.frame.shots.length,0);
  assert.ok(game.frame.effects.some(fx=>fx.type==='shout'&&fx.radius===radius));
  for(const world of [false,true])render(game,world);
});
