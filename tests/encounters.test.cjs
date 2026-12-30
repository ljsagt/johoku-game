const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['route','school','campus','walk','hallway','locations-3d','combat','encounters']) require('../'+file+'.js');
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
    assert.equal(fight.canLawyer,false);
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
