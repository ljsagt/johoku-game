const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const f of ['route','school','campus','walk','hallway','walk-art','locations-3d','combat','encounters'])require('../'+f+'.js');
const W=JohokuWalk,L=JohokuLocations3D,C=JohokuCombat,E=JohokuEncounters;
const views=[['3D',L.pitch],['classic',JohokuWalkArt.pitch]];
function match(pitch,kind='relay',items={}){
  const a={x:296,y:151,dir:0,moving:false,phase:0},space=E.field(pitch,a);
  const year={soccer:3,relay:4,turf:6}[kind];
  const profile={...JohokuSchool.fresh(),hp:2000,maxHp:2000,year,...items};
  const fight=C.create({year,kind,profile,space});
  return {a,space,profile,fight};
}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const opponents=f=>f.frame.people.filter(p=>p.actor.resolve).map(p=>p.actor);

for(const [name,pitch] of views){
  test(name+': a sidestep from the first opponent, all three sports and the far goal stay in play',()=>{
    const {a,space,fight}=match(pitch);
    const stops=[[296,171],[228,124],[362,100],[405,78],[266,208],[192,202]];
    for(const [x,y] of stops){
      const target=pitch.locate({x,y});
      for(let i=0;i<600&&gap(fight.player,target)>.5;i++){
        fight.step(1/30,{target,run:true});
        assert.ok(space.sync(),'the ground is walkable throughout the route');
        assert.ok(W.onField(a),'retreated en route to '+x+','+y);
      }
      assert.ok(gap(a,{x,y})<.2,'reached '+x+','+y);
      assert.equal(fight.status,'playing');
    }
    for(const [x,y] of [[158,100],[421,122],[210,65],[325,235],[265,225]]){
      const q={x,y};
      assert.ok(!W.onField(q),'can leave via paths or the staircase');
      assert.ok(!pitch.near(q),'a deliberate exit must not retrigger the encounter');
    }
  });

  test(name+': turning toward a tree cannot cancel the fight or put a runner behind a solid obstacle',()=>{
    const {a,space,fight}=match(pitch);
    const tree={x:403,y:224};
    assert.equal(W.walkable(tree.x,tree.y),false);
    Object.assign(fight.player,pitch.locate({x:403,y:215,dir:0,phase:0}));
    for(let i=0;i<80;i++){
      fight.step(1/60,{target:pitch.locate(tree)});
      assert.ok(space.sync());
      assert.ok(W.onField(a));
      assert.ok(W.walkable(a.x,a.y));
    }
    assert.ok(a.y>218 && a.y<224);
  });
  test(name+': the rugby coach cannot pull a pupil into the obstacle beside the stairs',()=>{
    const {space,fight,profile}=match(pitch);
    for(const actor of opponents(fight))actor.silence=60;
    fight.step(6.01);
    const boss=fight.frame.people.find(p=>p.chief).actor;
    Object.assign(boss,space.fromCampus({x:245,y:216}),{wait:0});
    Object.assign(fight.player,space.fromCampus({x:243,y:221}));
    const before=profile.hp;
    fight.step(.01);
    assert.ok(profile.hp<before&&boss.counter.id==='press','the hold actually landed');
    for(let i=0;i<30;i++){
      fight.step(1/60);
      const {x,y}=space.toCampus(fight.player);
      assert.ok(W.walkable(x,y)&&space.sync(),'the grip and release must leave both maps walkable');
    }
  });
  test(name+': a repositioned player is pursued and can be hit well beyond the old classroom rectangle',()=>{
    for(const kind of ['soccer','relay','turf']){
      const {space,fight,profile}=match(pitch,kind);
      const target=pitch.locate({x:381,y:108});
      let reached=false,hit=false,charge=false;
      for(let i=0;i<30*28;i++){
        fight.step(1/30,{target,run:true});
        assert.ok(space.sync());
        if(gap(fight.player,target)>1)continue;
        const boss=fight.frame.people.find(p=>p.chief)?.actor;
        if(boss && gap(boss,target)<260)reached=true;
        if(reached&&profile.hp<profile.maxHp)hit=true;
        if(boss?.cast?.type==='dash'){
          assert.ok(boss.cast.length>0&&boss.cast.length<=317);
          assert.ok(gap(boss.cast.target,boss.cast)>0);
          charge=true;
        }
      }
      assert.ok(reached&&hit,kind+' must pursue and fight');
      if(kind!=='soccer')assert.ok(charge,kind+' dash visible and forward');
    }
  });
}

test('the railway club and a soccer kick start where the player is fighting',()=>{
  for(const id of ['railway','soccer']){
    const {fight}=match(L.pitch,'relay',{membership:id});
    const target=L.pitch.locate({x:229,y:118});
    Object.assign(fight.player,target);
    const foe=opponents(fight)[0];
    Object.assign(foe,{x:target.x-140,y:target.y,silence:10});
    const before=foe.resolve;
    assert.ok(fight.act('special'));
    if(id==='railway'){
      fight.step(1.43);
      assert.ok(foe.resolve<before-35,'both passes must reach the target');
    }else{
      const path=fight.frame.effects.find(x=>x.type==='skill'||x.type==='trail');
      assert.ok(path.tx<target.x-100,'the trail travels toward the chosen opponent');
    }
  }
});

test('losing WebGL near the far goal must preserve the same player, position and fight',()=>{
  const {space,fight,a}=match(L.pitch);
  Object.assign(fight.player,L.pitch.locate({x:202,y:120,dir:1,phase:.3}));
  assert.ok(space.sync());
  const start={...a};
  for(const [,pitch] of [...views].reverse()){
    space.reproject(pitch);
    assert.ok(space.sync());
    assert.ok(gap(start,a)<1e-5);
    assert.ok(gap(space.toCampus(fight.player),a)<1e-5);
    assert.ok(gap(space.fromCampus(a),fight.player)<1e-5);
  }
});

test('both views meet the same rivals on the same patch of dirt, including ticket gates and retired opponents',()=>{
  const classic=JohokuWalkArt.pitch;
  for(const a of [{x:310,y:196},{x:296.5,y:151},{x:276,y:151},{x:296,y:164},{x:331,y:109}]){
    assert.equal(classic.near(a),L.pitch.near(a),'no early engagement at '+JSON.stringify(a));
    assert.deepEqual(classic.locate(a),L.pitch.locate(a),'travel and attack distances use the same metres');
  }
  for(const target of [...C.fieldRivals('relay'),{x:146,y:326},{x:531,y:410},{x:822,y:223}]){
    const here=classic.plan(target);
    assert.ok(gap(here,L.pitch.plan(target))<1e-6,'the same feet and ticket positions');
    const trip=W.create(here);
    const space=E.field(classic,trip.actor);
    const actor={...target,retired:1};
    const [fallen]=E.fallen({frame:{people:[{actor,appearance:{kind:'enemy'}}]}},space);
    assert.ok(gap(fallen,L.pitch.plan(target))<1e-6);
  }
});

test('the 2D field camera keeps one projection for walking, melee and the ticket challenge',()=>{
  const classic=JohokuWalkArt.pitch;
  for(const [w,h] of [[1070,645],[518,980],[1250,525]]){
    const a={x:305,y:166},here=classic.locate(a),cam=classic.camera(a,w,h);
    const center=cam.project(here);
    assert.ok(gap(center,{x:w*.5,y:h*.6})<1e-5,'no jump when combat starts');
    for(const [x,y] of [[1,0],[0,1],[-1,-1],[1,-1]]){
      const d=classic.direction(x,y),at={x:here.x+143*d.x,y:here.y+143*d.y},pixel=cam.project(at);
      assert.ok(Math.abs(Math.hypot(d.x,d.y)-1)<1e-6);
      assert.ok(Math.abs((pixel.x-center.x)*y-(pixel.y-center.y)*x)<1e-6,'held directions continue on-screen');
      assert.ok((pixel.x-center.x)*x+(pixel.y-center.y)*y>0);
      assert.ok(gap(cam.point(pixel.x,pixel.y),at)<1e-5,'a ground touch goes to those exact feet');
    }
  }
});
