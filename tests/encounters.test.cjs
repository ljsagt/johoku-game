const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['route','school','campus','walk','hallway','locations-3d','office','combat','encounters']) require('../'+file+'.js');
const H=JohokuHall, E=JohokuEncounters, R=JohokuRoute;
function shake(adult=false,m=201,side=.25,direction=1){
  const p=Object.assign(JohokuSchool.fresh(),{m,direction,side,threat:m,rivalType:adult?'adult':'bullies'});
  const road=E.road(p);
  const fight=JohokuCombat.create({kind:'street',profile:p,year:1,space:road});
  return {p,road,fight};
}
test('the shakedown starts on the pavement with exactly two opponents, or one adult, never a teacher',()=>{
  for(const adult of [false,true]){
    const {road,fight,p}=shake(adult);
    const frame=fight.frame;
    const q=road.toStreet(fight.player);
    assert.ok(Math.hypot(q.x-R.position(p).x,q.y-R.position(p).y)<1e-6);
    assert.equal(frame.people.length,adult?2:3);
    assert.equal(fight.isTeacher,false);
    assert.equal(fight.act('board'),false);
    p.hp=p.maxHp=500;
    fight.step(9);
    assert.equal(fight.frame.people.length,adult?2:3);
    assert.equal(fight.teacherPresent,false);
    assert.ok(p.hp<500,'remaining in a marked attack lane costs HP');
  }
});
test('street encounters can be won bare-handed on both legs without loading a combat room',()=>{
  for(const [m,side] of [[R.stops[2].m-15,-2],[R.stops[3].m+18,.25],[R.stops[4].m-17,1.3],[R.shopTurn+31,-.5]])for(const direction of [-1,1])for(const adult of [true,false]){
    const {fight,p}=shake(adult,m,side,direction);
    for(let i=0;i<2400&&fight.status==='playing';i++)fight.step(1/60,{fire:true});
    assert.equal(fight.status,'won',[m,side,direction,adult,p.hp].join('/'));
  }
});
test('Omura blocks the way home in person, takes real hits and wins even against a fully trained pupil',()=>{
  for(const tactic of ['fists','run','chalk','counter','shield','flashcards','watch']){
    const p=Object.assign(JohokuSchool.fresh(),{direction:-1,m:R.shopTurn,side:0,rivalType:'adult'});
    if(!['fists','run'].includes(tactic))Object.assign(p,{
      year:6,level:10,ability:[5,5,5],hp:220,maxHp:220,equipped:tactic,club:'judo',
      learned:['counter'],technique:'counter',weapon:tactic==='chalk'?1:3,melee:'bag'
    });
    const space=E.road(p,true),fight=JohokuCombat.create({kind:'street',year:p.year,profile:p,space});
    assert.equal(fight.frame.leader,'大村先輩');
    assert.equal(fight.frame.people.length,2,'the senior alone, even on a road with an adult scheduled');
    assert.match(fight.objective,/大村先輩/);
    assert.doesNotMatch(fight.objective,/逃げ|退け/);
    const {actor:senior,appearance}=fight.frame.people[1];
    assert.equal(appearance.kind,'enemy');
    assert.equal(appearance.year,6);
    assert.equal(appearance.omura,true);
    assert.ok(fight.player.x-senior.x>155&&Math.abs(fight.player.y-senior.y)<35,
      'the senior approaches from the shop side, keeping both fighters visible in the shallow street camera');
    assert.ok(appearance.hasBag);
    let moved=false;
    for(let i=0;i<60*14&&fight.status==='playing';i++){
      if(p.year===6&&i%20===0){
        fight.act('special');fight.act('technique');fight.act('area');fight.act('eat');
      }
      fight.step(1/60,tactic==='run'?{x:1,y:-1,run:true}:{fire:true});
      assert.equal(space.escaped(fight.frame),false);
      assert.ok(senior.resolve>0,'no victory even for a lethal counter');
      if(Math.abs(p.m-R.shopTurn)>.6)moved=true;
    }
    if(tactic==='run')assert.ok(moved,'the player can still run');
    if(tactic==='fists'||tactic==='chalk')assert.ok(senior.resolve<senior.max,'attacking must connect');
    assert.equal(fight.status,'lost',tactic);
    assert.equal(p.hp,0);
    assert.equal(senior.counter.side,-1,'the hand carrying his school bag stays down');
    assert.ok(Math.hypot(senior.x-fight.player.x,senior.y-fight.player.y)<115,'the last punch must be within reach');
    assert.equal(p.money,500,'only the story settles the bill');
  }
});

test('a shoulder charge locks its heading and can be evaded sideways',()=>{
  const {fight,p}=shake(true);
  for(let frame=0;frame<180&&!fight.frame.people[1].actor.cast;frame++)fight.step(1/60);
  const foe=fight.frame.people[1].actor,{dir,end}=foe.cast;
  const hp=p.hp;
  let time=fight.frame.time;
  while(time<end+.48){
    fight.step(1/60,time<end?{x:-Math.sin(dir),y:Math.cos(dir)}:{});
    if(foe.cast)assert.equal(foe.cast.dir,dir);
    time+=1/60;
  }
  assert.equal(p.hp,hp);
});
test('escape uses separation and actual travel, not simply waiting or pushing the kerb',()=>{
  const {fight,road,p}=shake(false,384);
  fight.step(.5);
  assert.equal(road.escaped(fight.frame),false);
  const a=R.at(p.m);
  for(let i=0;i<150&&!road.escaped(fight.frame);i++)fight.step(.025,{x:-a.dx,y:-a.dy,run:true});
  assert.ok(road.escaped(fight.frame));
  assert.equal(fight.status,'playing');
});
function hallwayBout(label='中1A組',year=1){
  const hall=H.create(label),p={...JohokuSchool.fresh(),year,place:'corridor'},count=hall.pupils().length;
  let challenger;
  for(let i=0;i<330&&!challenger;i++){
    hall.step(1/60,{x:-1,run:true});
    challenger=hall.challenge(year,()=>0);
  }
  assert.ok(challenger,label);
  assert.equal(hall.pupils().length,count-1,'one real passer leaves the crowd');
  hall.stop();
  const encounter=E.corridor(hall,challenger);
  const fight=JohokuCombat.create({kind:'corridor',label:challenger.door.label,year,profile:p,space:encounter});
  return {hall,p,challenger,encounter,fight};
}
test('a corridor challenge starts where the pupil was standing and awards no lesson or teacher penalty',()=>{
  for(const [label,year] of [['中1A組',1],['中2D組',1],['高1G組',4],['高3B組',6]]){
    const {hall,p,challenger,encounter,fight}=hallwayBout(label,year);
    assert.equal(fight.player,hall.actor);
    assert.equal(fight.frame.people.length,2);
    const {actor,appearance,chief}=fight.frame.people[1];
    assert.ok(chief);
    assert.deepEqual([actor.x,actor.y,appearance.variant,appearance.year,appearance.phase],
      [challenger.x,challenger.y,challenger.variant,challenger.year,challenger.phase]);
    assert.ok(!fight.isTeacher&&!fight.teacherPresent);
    assert.equal(fight.act('board'),false);
    fight.step(6.5);
    assert.equal(fight.frame.people.length,2,'no teacher arrives after six seconds');
    assert.ok(p.hp<p.maxHp,'the student actually fights');
    fight.step(12,{fire:true,run:true});
    assert.equal(fight.status,'won');
    assert.equal(p.stage,0);
    const [down]=E.fallen(fight,encounter);
    assert.deepEqual([down.x,down.y,down.variant],[actor.x,actor.y,challenger.variant]);
    for(let i=0;i<130;i++){
      hall.step(1/60,{x:-1,run:true});
      assert.ok(!hall.challenge(year,()=>0),'the schoolmate gives us breathing room after a fight');
    }
  }
});

test('a long walk on the same floor can draw another student after a genuine break',()=>{
  const {hall,challenger}=hallwayBout();
  let next;
  for(let i=0;i<560&&!next;i++){
    hall.step(1/60,{x:i<230?-1:1,run:true});
    next=hall.challenge(1,()=>0);
  }
  assert.ok(next&&next!==challenger);
});

function campusBout(){
  const trip=JohokuWalk.create({x:142,y:370});
  const p={...JohokuSchool.fresh(),year:2,place:'walk'};
  let student;
  for(let i=0;i<240&&!student;i++){
    trip.step(.02,{x:0,y:-1,run:true});
    student=trip.challenge(p.year,()=>.12);
  }
  assert.ok(student);
  trip.stop();
  const space=E.field(JohokuLocations3D.pitch,trip.actor,student);
  const fight=JohokuCombat.create({kind:'campus',label:'中２',year:p.year,profile:p,space});
  return {p,trip,student,space,fight};
}

test('a random outdoor duel keeps both pupils on the path, and a win leaves the story untouched',()=>{
  const {p,trip,student,space,fight}=campusBout();
  assert.ok(space.outdoor&&space.challenger&&!fight.isTeacher);
  const [hero,classmate]=fight.frame.people.map(a=>a.appearance);
  assert.equal(classmate.year,hero.year);
  assert.equal(classmate.height,hero.height,'a classmate must not inherit a teacher-sized sprite for leading a duel');
  assert.equal(fight.frame.people.length,2);
  const foe=fight.frame.people[1].actor;
  for(const [a,b] of [[fight.player,trip.actor],[foe,student]]){
    const original=space.toCampus(a);
    assert.ok(Math.hypot(original.x-b.x,original.y-b.y)<1e-6);
  }
  assert.ok(!fight.act('board')&&!fight.act('use'),'no chalk board outside');
  for(let i=0;i<1200&&fight.status==='playing';i++){
    fight.step(1/60,{fire:true});
    assert.ok(space.sync());
    for(const a of [foe,fight.player]){
      const pos=space.toCampus(a);
      assert.ok(JohokuWalk.walkable(pos.x,pos.y));
    }
  }
  assert.equal(fight.status,'won');
  assert.ok(foe.retired>0&&p.stage===0&&p.won===0);
  const [fallen]=E.fallen(fight,space);
  assert.deepEqual({x:fallen.x,y:fallen.y},space.toCampus(foe));
  assert.equal(fallen.height,hero.height,'the pupil stays the same size when the duel ends');
});

test('the classmate follows a walkable detour when a campus bench divides the fighters',()=>{
  const trip=JohokuWalk.create({x:280,y:451});
  const student={x:270,y:451,year:2,variant:2,phase:0};
  assert.equal(JohokuWalk.clear(student,trip.actor),false,'the direct path cuts through the bench');
  const space=E.field(JohokuLocations3D.pitch,trip.actor,student);
  const profile={...JohokuSchool.fresh(),year:2,place:'walk'};
  const fight=JohokuCombat.create({kind:'campus',label:'中２',year:2,profile,space});
  const foe=fight.frame.people[1].actor;
  let last=student;
  for(let i=0;i<120&&!foe.strikes;i++){
    fight.step(1/60);
    const next=space.toCampus(foe);
    assert.ok(JohokuWalk.clear(last,next),'a chase must not clip through the bench');
    last=next;
  }
  assert.ok(foe.strikes&&last.x>275,'the classmate made it around to the player’s side');
});

test('a campus fight allows escape by running, and defeat preserves the right outdoor recovery point',()=>{
  const {p,trip,space,fight}=campusBout();
  const start={...trip.actor};
  assert.ok(!space.escaped());
  for(let i=0;i<600&&!space.escaped();i++){
    fight.step(1/60,{x:0,y:-1,run:true});
    space.sync();
  }
  assert.ok(space.escaped()&&fight.status==='playing');
  assert.ok(Math.hypot(trip.actor.x-start.x,trip.actor.y-start.y)*JohokuWalk.unit>=18);
  const loss=campusBout();
  loss.p.hp=1;
  loss.fight.step(6);loss.space.sync();
  assert.equal(loss.fight.status,'lost');
  const {x,y}=loss.trip.actor;
  loss.p.outside={x,y};
  JohokuSchool.lose(loss.p,'campus','',loss.fight.teacherPresent);
  const resumed=JohokuSchool.restore(loss.p);
  assert.equal(resumed.bag.kind,'campus');
  assert.deepEqual(resumed.outside,{x,y});
  assert.deepEqual(resumed.weapons,p.weapons);
});
test('leaving a hallway fight at a stair sends the same student back without a victory or a clone',()=>{
  const {hall,p,challenger,encounter,fight}=hallwayBout();
  assert.equal(encounter.escaped(),false);
  for(let i=0;i<420&&!encounter.escaped();i++){
    hall.movePupils(1/60,true);
    fight.step(1/60,{x:1,run:true});
    assert.ok(hall.walkable(hall.actor.x,hall.actor.y));
  }
  assert.ok(encounter.escaped());
  assert.equal(fight.status,'playing');
  const {actor}=fight.frame.people[1];
  encounter.returnToClass(fight.frame);
  const back=hall.pupils().filter(a=>a.variant===challenger.variant);
  assert.equal(back.length,1);
  assert.deepEqual([back[0].x,back[0].y],[actor.x,actor.y]);
  assert.deepEqual(back[0].returning,H.inset(challenger.door,21));
  assert.equal(p.stage,0);
});
test('hallway fights never roll while stationary, at entrance, on a door route or with younger or honours pupils',()=>{
  const h=H.create('中1A組'),reject=()=>assert.fail('this is a safe passage');
  for(let i=0;i<150;i++){h.step(1/60,{});h.challenge(1,reject);}
  for(let i=0;i<60;i++){h.step(1/60,{x:-1,run:true});h.challenge(1,reject);}
  h.approach('中1E組',true);
  for(let i=0;i<600&&h.goal;i++){
    if(!h.step(1/60,{run:true}))h.challenge(1,reject);
  }
  assert.ok(!h.goal);
  const pass=H.create('高3B組'),seen=new Set();
  for(let i=0;i<365;i++){
    pass.step(1/60,{x:-1,run:true});
    assert.ok(!pass.challenge(6,()=>{
      const a=pass.pupils().find(a=>Math.hypot(a.x-pass.actor.x,a.y-pass.actor.y)<150);
      assert.ok(a&&a.year===6&&!a.honors&&!seen.has(a),'one roll for each nearby eligible pupil');
      seen.add(a);
      return .99;
    }));
  }
  assert.ok(seen.size>0);
});
test('a hallway knockout saves the bag at the right classroom without confiscating weapons',()=>{
  const {p,challenger,fight}=hallwayBout();
  p.hp=1;
  const weapons=p.weapons.slice();
  fight.step(4);
  assert.equal(fight.status,'lost');
  JohokuSchool.lose(p,'corridor',challenger.door.label,fight.teacherPresent);
  const resumed=JohokuSchool.restore(p);
  assert.equal(resumed.place,'nurse');
  assert.equal(resumed.bag.kind,'corridor');
  assert.equal(resumed.bag.label,challenger.door.label);
  assert.deepEqual(resumed.weapons,weapons);
});

test('the doorway joins both walkers, then the seniors stop at the first bend or staircase',()=>{
  for(const label of ['中2D組','高1A組','高3H組']){
    const hall=H.create(label),inside=H.study(label),door=hall.near;
    const chase=E.pursuit(inside,hall,door);
    const p=JohokuSchool.fresh();
    const f=JohokuCombat.create({kind:'classroom',year:1,profile:p,label,seniorYear:door.year,space:chase});
    assert.equal(chase.outside,false);
    f.step(.5,{y:1});
    assert.equal(chase.outside,true);
    assert.equal(f.player,inside.actor);
    const hp=p.hp;
    for(let i=0;i<600&&!chase.escaped();i++){
      hall.movePupils(1/60,true);
      f.step(1/60,{...chase.direction(door.dy||0,-door.dx||0),run:true});
      assert.ok(hall.walkable(hall.actor.x,hall.actor.y));
    }
    assert.ok(chase.escaped(),label);
    assert.ok(p.hp<=hp);
  }
});

test('the Q destination reaches the lower door from each corner of every classroom and saves the same hall position',()=>{
  for(const {label} of JohokuCampus.classrooms){
    for(const [x,y] of [[130,180],[870,180],[130,521],[870,521]]){
      const hall=H.create(label),inside=H.study(label),door=hall.near;
      const chase=E.pursuit(inside,hall,door),a=inside.actor;
      assert.equal(chase.seating,inside.seating);
      Object.assign(a,{x,y});
      for(let i=0;i<400&&!chase.outside;i++){
        const p=chase.corner(a,H.seating.door),ox=a.x,oy=a.y;
        const len=Math.hypot(p.x-ox,p.y-oy);
        if(len<=4)Object.assign(a,p);
        else{a.x+=(p.x-ox)*4/len;a.y+=(p.y-oy)*4/len;}
        chase.slide(a,ox,oy);
        if(!chase.outside)assert.ok(inside.walkable(a.x,a.y));
      }
      assert.ok(chase.outside,[label,x,y]);
      assert.equal(hall.near,door);
      assert.deepEqual(H.create(label,hall.position).position,hall.position);
      for(const [dx,dy] of [[1,0],[0,1]]){
        const dir=chase.direction(dx,dy);
        const next=chase.toHall({x:a.x+dir.x,y:a.y+dir.y});
        assert.ok(Math.hypot(next.x-hall.actor.x-dx,next.y-hall.actor.y-dy)<1e-8,label);
      }
    }
  }
});

test('the south wall only opens at the door and does not flip the pupil’s lateral offset',()=>{
  for(const {label} of JohokuCampus.classrooms){
    const hall=H.create(label),inside=H.study(label),a=inside.actor;
    const chase=E.pursuit(inside,hall,hall.near);
    Object.assign(a,{x:511,y:531});
    chase.slide(a,511,526);
    assert.equal(chase.outside,false);
    assert.equal(a.y,528);
    const x=H.seating.door.x-28;
    Object.assign(a,{x,y:532});
    chase.slide(a,x,526);
    assert.ok(chase.outside);
    assert.ok(Math.abs(chase.fromHall(hall.actor).x-x)<1e-8,label);
  }
});

test('a dash toward the edge of the door must stop at the last desk before switching to the hall',()=>{
  const hall=H.create('高3A組'),inside=H.study(hall.near.label),a=inside.actor;
  const chase=E.pursuit(inside,hall,hall.near);
  Object.assign(a,{x:204,y:536});
  chase.slide(a,204,471);
  assert.equal(chase.outside,false);
  assert.equal(a.y,485);
  assert.ok(inside.walkable(a.x,a.y));
});

test('the same pursuing seniors turn around at the corner and walk back to their own door',()=>{
  for(const label of ['中2D組','中3A組','高2D組']){
    const hall=H.create(label),inside=H.study(label),door=hall.near;
    const chase=E.pursuit(inside,hall,door),p=JohokuSchool.fresh();
    const fight=JohokuCombat.create({kind:'classroom',year:1,profile:p,label,seniorYear:door.year,space:chase});
    for(let i=0;i<800&&!chase.escaped();i++){
      const input=chase.outside?{...chase.direction(-door.dy,door.dx),run:true}:{target:H.seating.door};
      hall.movePupils(1/60,true);
      fight.step(1/60,input);
      if(chase.outside)for(const a of hall.pupils()){
        assert.ok(Math.hypot(a.x-hall.actor.x,a.y-hall.actor.y)>=.68*H.scale-1e-7,
          'a classmate still has a body during a chase');
      }
    }
    assert.ok(chase.escaped(),label);
    const frame=fight.frame,profile=JSON.stringify(p);
    const seniors=frame.people.filter(({actor:a})=>a.resolve&&chase.inHall(a));
    const back=()=>hall.pupils().filter(a=>a.returning);
    chase.returnToClass(frame);
    assert.equal(back().length,seniors.length);
    for(const {actor,appearance} of seniors){
      const q=back().find(a=>a.variant===appearance.variant);
      assert.deepEqual([q.x,q.y,q.year],[chase.toHall(actor).x,chase.toHall(actor).y,door.year]);
    }
    const nearest=back().find(a=>Math.hypot(a.x-hall.actor.x,a.y-hall.actor.y)<4*H.scale);
    assert.ok(nearest,'turnaround must remain visible even to a sprinting player');
    const {x,y,dir}=nearest;
    for(let i=0;i<12;i++)hall.step(1/60,{});
    assert.ok(back().includes(nearest));
    assert.ok(Math.abs(nearest.dir-dir)>.12,'pause and turn towards the classroom before walking');
    assert.deepEqual([nearest.x,nearest.y],[x,y]);
    for(let i=0;i<1500&&back().length;i++){
      const before=back();
      hall.step(1/60,{});
      for(const a of before){
        assert.ok(hall.walkable(a.x,a.y));
        if(!back().includes(a))assert.ok(Math.hypot(a.x-door.x,a.y-door.y)<=25,'disappear only at own threshold');
      }
    }
    assert.equal(back().length,0,label);
    assert.equal(JSON.stringify(p),profile,'retreat has no combat or save consequences');
  }
});

test('returning chalk continues down the street past the old classroom bounds',()=>{
  const {fight,p}=shake(true);
  Object.assign(p,{level:3,learned:['scatter','return'],technique:'return'});
  // At this bend the road runs south-east. Both actors are on the
  // continuation of the same pavement, past the bottom of a classroom.
  const foe=fight.frame.people[1].actor;
  const approach=R.at(p.m);
  for(const [actor,d] of [[fight.player,340],[foe,500]]){
    actor.x=480+approach.dx*d;
    actor.y=332+approach.dy*d;
  }
  assert.ok(fight.player.y>544);
  const begin=foe.resolve;
  assert.equal(fight.act('technique'),true);
  fight.step(.25);
  assert.ok(foe.resolve<begin,'a target a few paces ahead is in throwing range');
});

test('a defeated field opponent stays in club colours when exploration resumes',()=>{
  const profile={...JohokuSchool.fresh(),year:3,hp:5000,maxHp:5000,ability:[60,60,60]};
  const space=E.field(JohokuLocations3D.pitch,{x:291,y:154,dir:0,phase:0});
  const fight=JohokuCombat.create({kind:'soccer',profile,year:3,space});
  for(let i=0;i<2400&&fight.status==='playing';i++)fight.step(1/60,{fire:true});
  assert.equal(fight.status,'won');
  const players=E.fallen(fight,space).filter(a=>a.kind==='enemy');
  assert.ok(players.length);
  assert.ok(players.every(a=>a.pose==='down'&&a.sport==='soccer'&&!a.hasBag));
});

test('a win leaves both bullies on the pavement, with no dependency on the former combat origin',()=>{
  const {road,fight}=shake(false,212,-2,1);
  for(let i=0;i<2400&&fight.status==='playing';i++)fight.step(1/60,{fire:true});
  assert.equal(fight.status,'won');
  const fallen=E.fallen(fight,road);
  assert.equal(fallen.length,2);
  for(const [i,a] of fallen.entries()){
    const pos=road.toStreet(fight.frame.people[i+1].actor);
    assert.deepEqual({x:a.x,y:a.y},pos);
    assert.equal(a.pose,'down');
    assert.equal(a.moving,false);
    assert.ok(!('resolve' in a||'cast' in a));
  }
});

test('winning by another means never knocks out someone who only stopped fighting',()=>{
  const frame={people:[{actor:{x:450,y:300,resolve:0,retired:0},appearance:{dir:1.2}},
    {actor:{x:600,y:315,resolve:0},appearance:{dir:0}}]};
  const fallen=E.fallen({frame});
  assert.equal(fallen.length,1);
  assert.equal(fallen[0].x,450);
});

test('the hall keeps a defeated pursuer at his exact world position but not anyone left inside',()=>{
  for(const label of ['中2D組','高2D組']){
    const hall=H.create(label),inside=H.study(label),door=hall.near;
    const chase=E.pursuit(inside,hall,door);
    const stepOut=a=>{
      Object.assign(a,{x:H.seating.door.x,y:533});
      chase.slide(a,a.x,524);
      assert.ok(chase.inHall(a));
    };
    stepOut(inside.actor);
    const actor={retired:1},appearance={dir:1.08,kind:'enemy'};
    stepOut(actor);
    const frame={people:[{actor,appearance},{actor:{x:422,y:312,retired:1},appearance}]};
    const group=E.fallen({frame},chase);
    assert.equal(group.length,1);
    const room=JohokuLocations3D.classroom(door);
    const a=room.to(actor),b=room.to({x:actor.x+Math.cos(appearance.dir),y:actor.y+Math.sin(appearance.dir)});
    const after=JohokuLocations3D.hall(group[0]);
    assert.ok(Math.hypot(after.x-a.x,after.y-a.y)<1e-7);
    assert.ok(Math.abs(group[0].dir-Math.atan2(b.y-a.y,b.x-a.x))<1e-7);
  }
});

test('the last duel starts where the pupil stood, in the aisle between the occupied desks',()=>{
  const visit={actor:{x:.47,y:-2,dir:-Math.PI/2,phase:3,moving:true}};
  const room=E.office(visit);
  assert.equal(room.office,true);
  assert.deepEqual(room.fromOffice(visit.actor),{x:527,y:440});
  assert.deepEqual(room.toOffice(room.actor),{x:.47,y:-2});
  assert.equal(room.actor.moving,false);
  for(const [x,y] of [[-2,-7.14],[2,0],[.85,-6.84],[0,-2.07]]){
    const pt=room.toOffice(room.fromOffice({x,y}));
    assert.ok(Math.hypot(pt.x-x,pt.y-y)<1e-6);
  }
  for(const d of [0,.7,Math.PI/2,Math.PI,-1.2,-Math.PI/2]){
    const a={x:480,y:360},n=room.lane(a,d);
    assert.ok(n>150&&n<300);
    const at=l=>({x:a.x+Math.cos(d)*l,y:a.y+Math.sin(d)*l});
    const tip=at(n),beyond=at(n+5);
    room.slide(tip);
    room.slide(beyond);
    assert.deepEqual(tip,at(n),'the telegraph must remain reachable');
    assert.notDeepEqual(beyond,at(n+5),'a charge stops before entering the rows of desks');
  }
  assert.equal(room.lane({x:680,y:360},Math.PI/2),180,'a charge along the wall stays in the aisle');
  for(const [x,y] of [[280,183],[680,540]]){
    Object.assign(room.actor,{x:2*x-480,y:2*y-360});
    room.slide(room.actor);
    assert.deepEqual([room.actor.x,room.actor.y],[x,y]);
  }
  assert.equal(visit.actor.y,-2,'combat coordinates never leak into the approach or saved hallway');
});

test('the office remains visible after victory, with no frozen damage, attack or pickup',()=>{
  const player={x:376,y:268},foe={x:388,y:187,retired:18,resolve:0};
  const fight={player,frame:{people:[
    {actor:player,appearance:{kind:'hero',pose:'attack',swing:.3}},
    {actor:foe,appearance:{kind:'teacher',coach:'turf',pose:'bow',outfit:'stylish'}}
  ],time:18,mastery:{rays:[]},hurt:true,effects:[{}],shots:[],loot:[{}]}};
  const last=E.officeResult(fight);
  assert.equal(last.player,player);
  assert.deepEqual(last.frame.people.map(a=>a.appearance.pose),['idle','down']);
  assert.equal(last.frame.people[1].appearance.outfit,'stylish');
  assert.equal(last.frame.people[1].actor,foe);
  assert.equal(last.frame.people[0].appearance.swing,0);
  assert.ok(!last.frame.hurt&&!last.frame.mastery);
  for(const key of ['effects','loot','shots'])assert.equal(last.frame[key].length,0);
});
