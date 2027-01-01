const test = require('node:test');
const assert = require('node:assert/strict');
require('../campus.js');
require('../walk.js');
require('../walk-art.js');
const {walkable, create, spots} = globalThis.JohokuWalk;

test('only actual free travel can draw a schoolmate, at the same distance on foot or running',()=>{
  const distances=[];
  for(const [dt,run] of [[1/60,false],[1/30,true],[1/120,true]]){
    const trip=create({x:142,y:340});
    let student;
    for(let i=0;i<600&&!student;i++){
      trip.step(dt,{x:0,y:-1,run});
      student=trip.challenge(3,()=>.12);
    }
    assert.ok(student&&student.year===3);
    distances.push((340-trip.actor.y)*JohokuWalk.unit);
    assert.ok(walkable(student.x,student.y));
    const gap=Math.hypot(student.x-trip.actor.x,student.y-trip.actor.y)*JohokuWalk.unit;
    assert.ok(gap>1.5&&gap<3.5,'the classmate is close but not already striking the player');
    for(let i=0;i<25;i++){
      trip.step(.02,{x:0,y:-1,run:true});
      assert.ok(!trip.challenge(3,()=>0),'no second ambush immediately after escaping');
    }
  }
  assert.ok(Math.min(...distances)>=15,'the walk starts in peace');
  assert.ok(Math.max(...distances)-Math.min(...distances)<1);
});

test('blocked movement, the sports ground, the stairs and a guided route never roll campus fights',()=>{
  const reject=()=>assert.fail('safe movement must not roll for a fight');
  for(const start of [undefined,{x:220,y:142},{x:266,y:226}]){
    const trip=create(start);
    for(let i=0;i<300;i++){
      trip.step(.02,{x:0,y:!start?1:i%24<12?1:-1,run:true});
      assert.ok(!trip.challenge(2,reject));
    }
  }
  for(const goal of [{x:142,y:180,guide:true},spots.find(p=>p.id==='junior')]){
    const trip=create();
    assert.ok(trip.go(goal));
    for(let i=0;i<1200&&trip.goal;i++){trip.step(.03,{});assert.ok(!trip.challenge(2,reject));}
    assert.ok(!trip.goal);
    for(let i=0;i<20;i++){trip.step(.02,{x:0,y:1});assert.ok(!trip.challenge(2,reject));}
  }
});

test('a free tap route rolls once per stretch, and a missed roll still allows later encounters',()=>{
  const trip=create({x:142,y:390});
  assert.ok(trip.go({x:142,y:170}));
  let rolls=0,student;
  for(let i=0;i<400&&trip.goal&&!student;i++){
    trip.step(1/60,{run:true});
    student=trip.challenge(1,()=>++rolls===1?.53:.12);
  }
  assert.ok(student&&rolls===2);
  assert.ok((390-trip.actor.y)*JohokuWalk.unit>=30,'no reroll on the next frame');
});

test('the stair has rails and walking from the upper landing follows the treads, never a side drop',()=>{
  const trip=create(spots.find(p=>p.id==='passage'));
  assert.equal(trip.actor.x,266);
  assert.ok(!walkable(249,233)&&!walkable(283,233));
  assert.ok(trip.go({x:222,y:229}));
  let lowest=Infinity;
  for(let i=0;trip.goal && i<120;i++){
    trip.step(.025,{x:0,y:0});
    const {x,y}=trip.actor;
    if(y>=220&&y<239&&lowest>=220)assert.ok(x>=250&&x<=282);
    lowest=Math.min(y,lowest);
  }
  assert.ok(!trip.goal&&lowest<220);
});

test('the covered passage starts in the recess under the common wing, off the dirt pitch', () => {
  const {ground,buildings:{arts}} = JohokuCampus.site;
  const door = spots.find(s=>s.id==='passage');
  assert.ok(door.y>ground.y+ground.h && door.y<arts.y);
  assert.ok(door.x>arts.x && door.x<arts.x+arts.w);
  assert.ok(walkable(door.x,door.y));
});

test('a label hidden behind the pupil cannot reopen the field during a ground tap', () => {
  const trip=create();
  trip.actor.x=302;trip.actor.y=148;
  const spot=JohokuWalkArt.point(trip,1000,625,500,264);
  assert.equal(spot.id,undefined);
  assert.ok(trip.go(spot));
  assert.equal(trip.step(.03,{x:0,y:0}),undefined);
  assert.ok(trip.actor.y<148);
});

test('the enlarged album signs respond even where they extend past the roof on a phone', () => {
  const trip=create(), map=JohokuWalkArt.overview;
  assert.equal(map.point(trip,480-196,1230-164,5.25).id,'junior');
  assert.equal(map.point(trip,1596+302,1152-164,5.25).id,'passage');
  assert.notEqual(map.point(trip,1596+302,1152-164,1.85).id,'passage');
  assert.equal(trip.near.id,'gate','paging through the album must not move the walker');
});

test('the same building outlines block walking in both directions, but not the covered passages', () => {
  for (const {x,y,w,h} of Object.values(JohokuCampus.site.buildings)) {
    assert.equal(walkable(x+w/2,y+h/2),false);
  }
  assert.equal(walkable(234,490),false,'rotated red-brick office');
  assert.equal(walkable(35,520),false,'outside the sloping boundary');
  assert.equal(walkable(138,308),true,'the covered way between wings');
  assert.equal(walkable(383,405),true,'the path behind the auditorium');
  assert.equal(walkable(227,135),true,'handball is on the dirt pitch');
});

test('every destination on the map is connected to every other, without walking through a building', () => {
  const trip=create();
  assert.equal(trip.near.id,'gate');
  for (const from of spots) {
    for (const dest of spots) {
      const a = trip.actor;
      a.x=from.x;a.y=from.y;
      assert.ok(trip.go(dest),from.id+' to '+dest.id);
      let arrived;
      for(let i=0;i<1500&&!arrived;i++) {
        const {x,y}=a;
        arrived=trip.step(.05,{x:0,y:0});
        assert.ok(walkable(a.x,a.y),'blocked '+dest.id);
        assert.ok(Math.hypot(a.x-x,a.y-y)<6,'no teleport');
      }
      assert.equal(arrived,dest.id,from.id+' to '+dest.id);
      assert.equal(trip.near.id,dest.id);
      assert.equal(trip.step(.02,{x:0,y:0}),undefined,'trigger a visit only once');
    }
  }
});

test('manual travel cancels directions, slides along walls and stays inside the gate', () => {
  const trip = create(), a = trip.actor;
  trip.go(spots.find(p=>p.id==='junior'));
  trip.step(.05,{x:0,y:1});
  assert.equal(trip.goal,null);
  for(let i=0;i<250;i++)trip.step(.05,{x:0,y:1});
  assert.ok(walkable(a.x,a.y) && a.y<556 && a.y>=538);
  a.x=304;a.y=470;
  for(let i=0;i<14;i++)trip.step(.05,{x:.97,y:-.24});
  assert.ok(walkable(a.x,a.y) && a.x<341 && a.y<469);
  assert.equal(trip.go({x:400,y:450}),false,'ground taps cannot target the auditorium roof');
  assert.equal(trip.go({x:304,y:538}),true,'the same tap can target a free paving stone');
  trip.stop();
  const stopped=a.x;
  trip.step(.05,{x:0,y:0});
  assert.equal(a.x,stopped);
});

test('the same building tapped after a viewport change still directs the student to its entrance', () => {
  const trip=create();
  for(const [id,b] of Object.entries(JohokuCampus.site.buildings)){
    const pick=trip.pick(b.x+b.w/2,b.y+b.h/2);
    assert.equal(pick.id,id==='arts'?'common':id);
  }
  assert.equal(trip.pick(234,489).id,'office');
  assert.equal(trip.pick(216,171).id,undefined);
});

test('arrow keys and a tap in the same direction agree after projecting the courtyard', () => {
  const {direction,point}=JohokuWalkArt;
  assert.deepEqual(direction(0,0),{x:0,y:0});
  const trip=create({x:233,y:150});
  for(const [w,h] of [[1100,655],[500,1100],[1392,610]]){
    for(const [u,v] of [[0,1],[0,-1],[1,0],[-1,0],[.707,.707]]){
      const {x,y}=direction(u,v);
      const a=point(trip,w,h,w*.5,h*.60), b=point(trip,w,h,w*.5+u*20,h*.60+v*20);
      assert.ok(Math.abs(Math.hypot(x,y)-1)<.001);
      const dx=b.x-a.x,dy=b.y-a.y;
      assert.ok(Math.abs(dx*y-dy*x)<.0001);
      assert.ok(dx*x+dy*y>0);
    }
  }
});

test('walking into a school entrance crosses it, while passing the door sideways remains outside',()=>{
  for(const id of ['junior','senior','common']){
    const door=spots.find(s=>s.id===id);
    const trip=create(door);
    assert.equal(trip.step(.035,{x:1,y:0}),undefined);
    assert.equal(trip.step(.035,{x:-1,y:0}),undefined);
    let reached;
    for(let i=0;i<15&&!reached;i++)reached=trip.step(1/60,JohokuWalkArt.direction(0,-1));
    assert.equal(reached,id);
    const other=create({...door,x:door.x+16});
    for(let i=0;i<15;i++)assert.equal(other.step(1/60,{x:0,y:-1}),undefined);
  }
});

test('the two second-floor entrances face each other across the landing, with room to turn towards the field',()=>{
  const atrium=spots.find(s=>s.id==='passage');
  for(const [wing,dx] of [['common',-1],['senior',1]]){
    const trip=create(atrium);
    const entry=JohokuWalk.upper[wing];
    assert.ok(walkable(entry.x,entry.y));
    assert.ok((entry.x-atrium.x)*dx>19);
    const posts=JohokuWalk.fixtures.columns.filter(([x,,,id,z])=>id==='passage'&&z&&(x-atrium.x)*dx>0);
    assert.equal(posts.length,2);
    assert.ok(posts.every(([x])=>Math.abs(x-entry.x)<.001),'enter between the canopy posts without walking past them');
    assert.equal(trip.pick(entry.x,entry.y).id,wing);
    let through;
    for(let i=0;i<32&&!through;i++)through=trip.step(1/60,JohokuWalkArt.direction(dx,0));
    assert.equal(through,wing);
    assert.equal(trip.near.id,wing);
    const crossing=create(entry);
    const other=JohokuWalk.upper[dx<0?'senior':'common'];
    assert.ok(crossing.go(other));
    for(let i=0;i<11;i++)assert.equal(crossing.step(.02,{x:0,y:0,run:true}),undefined);
    assert.equal(crossing.near.id,'passage','the landing, not the opposite wing, is reached first');
    assert.ok(crossing.go(spots.find(s=>s.id==='field')));
    for(let i=0;i<160 && crossing.goal;i++)through=crossing.step(.025,{x:0,y:0});
    assert.equal(through,'field');
  }
});

test('the physical school entrance, planters, signs and furniture keep clear paths to their named destinations',()=>{
  const fixed=[
    [322.4,539,'gate post'],[320,505,'tree'],[275,424,'bench'],
    [277.14,413,'clock post'],[289,393,'high school board'],[326,450,'hall sign'],
    [291,528.65,'visitor reception'],[296.4,395.55,'hedge'],[46+2.84/.29,210.66,'canopy column'],
    [248.17,242.58,'landing support'],[99,166,'tennis net'],[330,540,'boundary']
  ];
  for(const [x,y,name] of fixed)assert.ok(!walkable(x,y),name);
  for(const [x,y] of [[294.7,539],[313.3,539],[304,522],[281,413],[330,452],[266,242],[118,131]]){
    assert.ok(walkable(x,y),'leave room to approach '+[x,y]);
  }
  const trip=create();
  assert.equal(trip.pick(277.14,413).id,'clock');
  assert.equal(trip.pick(289,393).id,'senior');
  assert.equal(trip.pick(326,450).id,'hall');
  const p=trip.pick(320,505);
  assert.ok(!p.id&&walkable(p.x,p.y)&&Math.hypot(p.x-320,p.y-505)<6,'go to the shade, not through the trunk');
  assert.ok(trip.go(p));
});

test('all three car finishes share a rotated body, leaving the empty parking corners walkable',()=>{
  for(const [charred,repairing] of [[false,false],[true,false],[true,true]]){
    const trip=create(null,charred,repairing);
    for(const [x,y] of [[284,513.5],[278,510],[290,517]]){
      assert.equal(walkable(x,y),false,'body '+[x,y]);
      assert.equal(trip.pick(x,y).id,'car');
    }
    for(const [x,y] of [[274,521],[294,506],[299,509]])assert.equal(walkable(x,y),true,'free pavement '+[x,y]);
    assert.ok(trip.go(trip.pick(284,513.5)));
  }
});

test('holding up past the angled office corner clears the building at different frame rates',()=>{
  const length=Math.hypot(.32,1);
  const up={x:-.32/length,y:-1/length,run:true};
  for(const fps of [24,30,45,60,61,72,90,120]){
    const trip=create({x:276,y:496});
    for(let i=0;i<fps;i++){
      const {x,y}=trip.actor;
      trip.step(JohokuWalk.unit/fps,up);
      const dx=trip.actor.x-x,dy=trip.actor.y-y;
      assert.ok(Math.hypot(dx,dy)<=94*JohokuWalk.unit/fps+1e-8,'sliding must not teleport');
      for(let n=1;n<=10;n++)assert.ok(walkable(x+dx*n/10,y+dy*n/10),'never cut through the brick corner');
    }
    assert.ok(trip.actor.y<481,'the office should slide past at '+fps+' fps');
  }
});

test('running cannot skip a narrow post, and planning takes a tangent around the same obstacle',()=>{
  const trip=create({x:275,y:413});
  trip.step(.05,{x:1,y:0,run:true});
  assert.ok(trip.actor.x<277,'a long step cannot cross the clock');
  assert.ok(trip.go({x:285,y:413}));
  assert.ok(trip.path.length>1);
  for(let i=0;i<25&&trip.goal;i++){
    trip.step(.05,{x:0,y:0,run:true});
    assert.ok(walkable(trip.actor.x,trip.actor.y));
  }
  assert.equal(trip.actor.x,285);
});

test('old saves newly covered by a fixture resume beside it, with the camera and field state preserved',()=>{
  for(const [x,y] of [[320,505],[275,424],[289,393],[277.14,413],[330,542]]){
    const trip=create({x,y,disengaged:true});
    const d=Math.hypot(trip.actor.x-x,trip.actor.y-y);
    assert.ok(d>0&&d*JohokuWalk.unit<4&&walkable(trip.actor.x,trip.actor.y),'restore within four metres '+[x,y]);
    assert.equal(trip.goal,null);
    assert.equal(trip.disengaged,true);
    assert.ok(trip.go(spots.find(s=>s.id==='junior')));
  }
  assert.equal(create({x:50,y:300}).near.id,'gate','a genuine out-of-bounds save still resets');
});

test('walking right into the auditorium enters the hall, but walking past it or into a side wall does not',()=>{
  const door=spots.find(s=>s.id==='hall');
  for(const direction of [{x:1,y:0},{x:.952,y:-.305}]){
    const trip=create(door);
    let reached;
    for(let i=0;i<15&&!reached;i++)reached=trip.step(1/60,direction);
    assert.equal(reached,'hall');
    assert.equal(trip.near.id,'hall');
  }
  const pass=create(door),side=create({x:door.x,y:door.y+19});
  for(let i=0;i<15;i++){
    assert.equal(pass.step(.02,{x:0,y:1}),undefined);
    assert.equal(side.step(.02,{x:1,y:0}),undefined);
  }
});

test('the aerial plan places paired fenced basketball courts south of the tennis pair, by football and the dojo',()=>{
  const {basketball:b,tennis:[t1,t2],buildings:{budo},ground}=JohokuCampus.site;
  // The south gate is UP, so east lies to the left. These are the outdoor courts.
  assert.ok(budo.x+budo.w<b.x&&b.x+b.w<ground.x);
  assert.ok(t1[0]<t2[0]&&t1[1]===t2[1]&&t1[1]>b.y+b.h);
  const game=spots.find(s=>s.id==='basketball');
  assert.ok(game.x>b.x&&game.x<b.x+b.w&&game.y>b.y&&game.y<b.y+b.h);
  assert.ok(!walkable(b.x,game.y)&&!walkable(b.x+b.w,b.y+3),'chain link stops movement');
  assert.ok(walkable(b.x+b.w,b.y+b.h/2),'the court gate faces the pitches');
  assert.ok(!walkable(b.x+b.w/4,b.y+3),'hoop post');
  const trip=create({x:b.x+b.w+6,y:game.y});
  assert.ok(trip.go(game));
  assert.ok(trip.path.some(p=>Math.abs(p.y-(b.y+b.h/2))<5),'walk into the opening');
  assert.ok(walkable(118,131),'an old save at the previous court remains valid');
});

test('enter the adjacent judo and kendo halls on foot at different doors',()=>{
  for(const [id,title,x,y] of [['budo','柔道場',0,-1],['kendo','剣道場',-1,0]]){
    const p=spots.find(s=>s.id===id);
    assert.equal(p.name,title);
    const trip=create(p);
    let arrival;
    for(let i=0;i<8&&!arrival;i++)arrival=trip.step(.016,{x,y});
    assert.equal(arrival,id,title);
    const door=JohokuWalk.fixtures.doors.find(d=>d.id===id);
    assert.equal(door.title,title);
    assert.equal(trip.pick(door.x,door.y).id,id);
  }
});

test('the common entrance is paved all the way past the former net, with the side court behind a wall by archery',()=>{
  const door=spots.find(s=>s.id==='common');
  const trip=create({x:door.x,y:446});
  for(let y=402;y<=443;y+=3)for(const x of [195.5,door.x,door.x+9]){
    assert.ok(walkable(x,y),'clear paving at '+[x,y]);
    assert.notEqual(trip.pick(x,y)?.id,'tennis');
  }
  assert.ok(trip.go(door));
  assert.equal(trip.path.length,1,'no detour around a net to reach the common door');
  const {tennis,buildings:{archery}}=JohokuCampus.site;
  const [x,y,w,h]=tennis.find(([,y])=>y>archery.y);
  assert.ok(x>archery.x+archery.w&&x+w<door.x-14,'side court must end before the approach');
  assert.ok(!walkable(x+w,y+h/2)&&!walkable(x+w/3,y),'walls separate the lower playing area from the approach');
  assert.ok(!walkable(x+w/2,y+h/2)&&walkable(x+w/4,y+h/2),'the net belongs on the recessed court');
  assert.ok(trip.go({x:x+w/4,y:y+h/2}),'route around the retaining wall to the open end');
});

test('old saves on the newly separated court edge can still walk back to the entrance',()=>{
  const [x,y,w,h]=JohokuCampus.site.sideCourt;
  for(const start of [{x:x+w,y:y+h/2},{x:x+w/2,y}]){
    const trip=create(start);
    assert.ok(Math.hypot(trip.actor.x-start.x,trip.actor.y-start.y)<5);
    assert.ok(trip.go(spots.find(s=>s.id==='common')));
  }
});
