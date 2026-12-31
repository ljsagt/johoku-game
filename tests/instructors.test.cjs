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
function duel(id){
  const [kind,year,exam]=lessons[id];
  const profile={...JohokuSchool.fresh(),year,hp:500,maxHp:500};
  const game=JohokuCombat.create({kind,year,exam,profile});
  if(!game.frame.people.some(p=>p.chief)){
    for(const {actor} of game.frame.people.slice(1))actor.silence=60;
    game.step(6.01);
  }
  const {actor:boss,appearance}=game.frame.people.find(p=>p.chief);
  assert.equal(appearance.coach,id);
  assert.equal(game.frame.leader,JohokuSchool.teachers[id]);
  function place(range){
    Object.assign(boss,{x:380,y:353,wait:0});
    Object.assign(game.player,{x:380+range,y:353});
    game.step(1/60);
  }
  return {profile,game,boss,place};
}

test('every human combat instructor mixes contact punches and kicks without a ranged wind-up',()=>{
  for(const id of Object.keys(lessons)){
    const {game,boss,profile,place}=duel(id);
    const moves=[],sides=[];
    for(let i=0;i<(id==='kendo'||id==='dojo'?3:2);i++){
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
    if(id==='kendo')assert.equal(moves[0],'men');
    if(id==='math')assert.equal(moves[0],'kick');
  }
});

const attacks={
  recruit:'roster', mentor:'pass', english:'word', pool:'kickboard', dojo:'belt', kendo:'dash',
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

test('Saeki marks parallel lines, not one expanding fan from his feet',()=>{
  const {boss,game,place}=duel('proof');
  place(226);
  const {rays,end}=boss.cast;
  assert.equal(rays.length,3);
  assert.equal(new Set(rays.map(r=>r.dir)).size,1);
  assert.equal(new Set(rays.map(r=>r.y)).size,3);
  game.player.y+=42;
  game.step(end-game.frame.time+.1);
  const pens=game.frame.shots;
  assert.equal(pens.length,rays.length);
  pens.forEach((shot,i)=>{
    const {x,y,dir}=rays[i];
    assert.ok(Math.hypot(shot.x-x,shot.y-y)>20,'the pens advance');
    assert.ok(Math.abs((shot.x-x)*Math.sin(dir)-(shot.y-y)*Math.cos(dir))<1e-6,
      'each pen travels down its own original lane, even at a slight angle');
  });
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

test('the field coaches change move on their second ranged turn',()=>{
  for(const [id,second] of [['relay','baton'],['soccer','ball']]){
    const {game,boss,profile,place}=duel(id);
    place(211);
    assert.equal(boss.cast.type,attacks[id]);
    game.step(boss.cast.end-game.frame.time+.8);
    const hp=profile.hp;
    place(211);
    assert.equal(boss.cast.type,second);
    assert.equal(boss.cast.rays.length,1);
    game.step(boss.cast.end-game.frame.time+.05);
    assert.equal(game.frame.shots[0].type,second);
    assert.equal(game.frame.people.find(p=>p.chief).appearance.melee,id==='relay'?'throw':'kick');
    assert.equal(profile.hp,hp,'no hit before the shot reaches the player');
    game.step(.64);
    assert.ok(profile.hp<hp);
  }
});

function render(game,world){
  globalThis.JohokuRooms={draw(){}};
  globalThis.JohokuPeople={draw(){}};
  const labels=[],marks=[],lines=[],ovals=[];
  const g=new Proxy({
    measureText:s=>({width:s.length*12}),
    createLinearGradient:()=>({addColorStop(){}}),
    createRadialGradient:()=>({addColorStop(){}}),
    fillText:s=>labels.push(s),
    lineTo:(x,y)=>lines.push([x,y]),
    ellipse:(x,y,a,b)=>ovals.push([a,b])
  },{get:(o,k)=>o[k]??(()=>{})});
  if(world)JohokuCombat3D.draw({
    g,w:960,h:600,area:{to:p=>p},project:p=>p,scale:65,visible:()=>true,
    person(){},ring(){},tag(p,label,color,action){labels.push(label);marks.push(action);},hit(){}
  },{fight:game});
  else game.draw(g);
  return {labels,marks,lines,ovals};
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

test('both views draw the teacher’s equipment instead of a generic projectile dot',()=>{
  for(const id of ['recruit','mentor','pool','soccer','proof']){
    const {game,boss,place}=duel(id);
    place(211);
    const cast=boss.cast;
    game.step(cast.from?(cast.end-cast.start)/2:cast.end-game.frame.time+.12);
    for(const world of [false,true]){
      const {labels,lines,ovals}=render(game,world);
      if(id==='mentor')assert.ok(ovals.some(([x,y])=>x===22&&y===11),'oval rugby ball');
      if(id==='recruit')assert.equal(labels.filter(s=>s==='入').length,2,'two stamped forms');
      if(id==='soccer')assert.equal(labels.filter(s=>s==='字').length,1,'one kanji book');
      if(id==='proof')assert.equal(lines.filter(([x,y])=>x===19&&y===0).length,3,'three pen nibs');
      if(id==='pool')assert.ok(lines.some(([x,y])=>x===-38&&y===17),'the kickboard leaves a wake');
    }
  }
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
