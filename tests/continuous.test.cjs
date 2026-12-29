const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['school','campus','walk','walk-art','hallway','combat'])require('../'+file+'.js');
const S=JohokuSchool,H=JohokuHall,W=JohokuWalk,C=JohokuCombat,P=JohokuWalkArt.pitch;

test('the outdoor encounter preserves position, facing and gait on the campus even at a phone aspect ratio',()=>{
  const trip=W.create(W.spots.find(s=>s.id==='field'));
  for(const [w,h] of [[930,630],[580,990],[1300,490]]){
    for(const [x,y] of [[243,209],[302,148],[280,161],[354,124]]){
      Object.assign(trip.actor,{x,y,phase:.55,moving:true,dir:-2.3});
      const a={...trip.actor};
      const local=P.locate(a), camera=P.camera(a,w,h);
      assert.ok(Math.abs((local.x-camera.x)*camera.zoom-w*.5)<.001);
      assert.ok(Math.abs((local.y-camera.y)*camera.zoom-h*.6)<.001);
      P.sync(trip.actor,local);
      for(const key of ['x','y','phase','dir'])assert.ok(Math.abs(trip.actor[key]-a[key])<.001,key);
      assert.equal(trip.actor.moving,true);
    }
  }
  assert.equal(P.near(W.spots.find(s=>s.id==='field')),true);
  for(const id of ['junior','senior','budo','gate','passage','common','car'])assert.equal(P.near(W.spots.find(s=>s.id===id)),false);
});

test('an armband student tapped from outside the field stays at that spot until the player approaches',()=>{
  const t=W.create({x:310,y:211}),w=1024,h=730;
  assert.ok(!P.near(t.actor));
  for(const kind of ['soccer','relay','turf']){
    const team=C.fieldRivals(kind);
    assert.equal(team.length,kind==='soccer'?3:4);
    const cam=P.camera(t.actor,w,h);
    const battle=C.create({kind,profile:S.fresh(),year:kind==='soccer'?3:kind==='relay'?4:6,
      space:{actor:P.locate(t.actor),outdoor:true}});
    for(const rival of team){
      const {x,y}=rival;
      assert.ok(battle.isEnemy(x,y-33));
      const a={};
      assert.ok(P.sync(a,rival));
      assert.ok(P.near(a));
    }
    const front=team[1];
    const point=JohokuWalkArt.point(t,w,h,(front.x-cam.x)*cam.zoom,(front.y-cam.y-35)*cam.zoom,team);
    assert.equal(point.rival,front);
    assert.ok(t.go(point));
    assert.equal(t.goal.rival,front);
  }
  assert.equal(C.fieldRivals('classroom').length,0);
});

test('the pupil can walk out instead of hitting an invisible pitch wall, without loading another room',()=>{
  const trip=W.create({x:302,y:148});
  const space={actor:P.locate(trip.actor),outdoor:true};
  const battle=C.create({profile:{...S.fresh(),hp:400},kind:'turf',year:6,space});
  assert.equal(battle.player,space.actor);
  battle.step(1.6,{y:1,run:true});
  assert.ok(battle.player.y>544);
  assert.equal(P.far(battle.player),true);
  const g=canvas();
  let rooms=0;
  globalThis.JohokuRooms={draw(){rooms++;}};
  globalThis.JohokuPeople={draw(){}};
  battle.draw(g,0,960,0,600);
  assert.equal(rooms,0);
});

function canvas(){
  return new Proxy({measureText(){return {width:60};},createLinearGradient(){return {addColorStop(){}};}},
    {get:(o,k)=>o[k]??(()=>{})});
}

// Look at the actual walk renderer, with a camera wide enough to see both
// sidelines. Remove foreground walls so a missing pupil cannot pass as a runner.
// Share the context, like the renderer's persistent campus canvas.
const pitchCanvas=canvas();
function observePitch({profile=S.fresh(),rivals=[],lettering=[]}={}){
  const g=pitchCanvas,origin=P.locate({x:0,y:0});
  g.canvas={ownerDocument:{getElementById(){},createElement(){return {getContext:()=>g};}}};
  g.fillText=text=>lettering.push(text);
  g.createImageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
  g.createRadialGradient=g.createLinearGradient;
  const roof={left:0,right:3300,top:0,bottom:2500,opacity:()=>1,covers:()=>false,surface:{}};
  globalThis.JohokuBuildings={heights:{},volumes:()=>[roof],draw(){}};
  globalThis.JohokuLandmarks={drawCar(){}};
  return (trip,time,action=null,album=false,underRoof=false)=>{
    const people=new Map();
    roof.covers=()=>underRoof;
    g.drawImage=image=>{if(image===roof.surface)people.set('roof',true);};
    globalThis.JohokuPeople={draw(ctx,x,y,{kind,variant,dir,phase,moving,year}){
      const id=kind==='student'?variant:kind+variant;
      assert.ok(!people.has(id),'each pupil should be painted only once');
      people.set(id,{x:x+origin.x,y:y+origin.y,dir,phase,moving,year});
    }};
    if(album)JohokuWalkArt.overview.draw(g,trip,time,1,false,profile);
    else JohokuWalkArt.draw(g,4900,5900,trip,profile,time,'field',0,action,rivals);
    return people;
  };
}

const tracks=[0,1,2,3,4,5,6,7,8,19,20,21,25,26,27,28,29];
const match={player:{},draw(){}};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const atField=()=>W.create({x:291,y:154});

test('outdoor hero and rivals keep their grade as they enter play and the spectators have stable ages',()=>{
  const profile=S.fresh(),trip=atField(),rivals=C.fieldRivals('relay');
  const frame=observePitch({profile,rivals});
  const first=frame(trip,2);
  assert.equal(first.get('hero0').year,1);
  profile.year=6;
  const last=frame(trip,3);
  assert.equal(last.get('hero0').year,6);
  for(const rival of rivals)assert.equal(last.get('enemy'+rival.variant).year,6);
  const ages=new Set();
  for(let i=0;i<31;i++){
    assert.equal(first.get(i).year,last.get(i).year);
    ages.add(last.get(i).year);
  }
  assert.equal(ages.size,6);
  assert.equal(frame(trip,3,null,true).get('hero0').year,6);
});

test('the stairs lead straight to handball with soccer on the left and rugby on the right',()=>{
  const frame=observePitch(),trip=atField();
  for(const time of [0,1.5,4.5,9.5]){
    const players=frame(trip,time);
    for(const [id,rect] of [
      ['soccer',[178,111,278,176]],['rugby',[286,111,402,176]],['handball',[221,182,311,220]]
    ]){
      const [left,back,right,front]=rect;
      const onCourt=tracks.filter(index=>{
        const p={};
        return P.sync(p,players.get(index))&&p.x>left&&p.x<right&&p.y>back&&p.y<front;
      });
      assert.ok(onCourt.length>=3,id+' club should train inside the lines');
    }
  }
});

test('the stair treads lift the walker and every painted step remains a valid touch destination',()=>{
  const frame=observePitch(),trip=atField();
  const levels=new Set();
  for(let i=0;i<=8;i++){
    const x=266,y=220+19*i/8;
    Object.assign(trip.actor,{x,y});
    const spot=frame(trip,i).get('hero0');
    const lift=Math.round(P.locate(trip.actor).y-spot.y);
    levels.add(lift);
    assert.equal(lift,Math.round(i*23/8));
    for(const [w,h] of [[390,844],[1280,800]]){
      const cam=P.camera(trip.actor,w,h);
      const picked=JohokuWalkArt.point(trip,w,h,(spot.x-cam.x)*cam.zoom,(spot.y-cam.y)*cam.zoom);
      assert.ok(distance(picked,{x,y})<.5,'screen-to-ground inverse on step '+i);
    }
  }
  assert.equal(levels.size,9);
});

test('the three school doors are signed on the ground and each practice area has a team sign',()=>{
  const lettering=[],frame=observePitch({lettering}),trip=atField();
  frame(trip,1,null,true);
  lettering.length=0;
  frame(trip,1);
  for(const label of ['中学棟 入口','共通棟 入口','高校棟 入口','サッカー部','ラグビー部','ハンドボール部'])
    assert.ok(lettering.includes(label),label);
});

test('the moon and ticket painting appears on the landing in the festival year only, including in the album',()=>{
  const profile=S.fresh(),lettering=[],frame=observePitch({profile,lettering}),trip=atField();
  for(const album of [false,true]){
    for(const year of [3,4,5,4]){
      profile.year=year;
      lettering.length=0;
      frame(trip,1,null,album);
      assert.equal(lettering.includes('城北祭'),year===4,'avoid baking festival art into a shared ground');
      assert.equal(lettering.includes('上板橋'),year===4);
    }
  }
});

test('both ends of the enlarged passage sign remain tappable beyond the school roofs',()=>{
  const trip=atField(),map=JohokuWalkArt.overview;
  for(const x of [1170,2140]){
    assert.equal(map.point(trip,x,1152+64-164,5.25).id,'passage','a nearby building cannot steal the tap');
  }
});

test('album visitors can tap the painted ticket or steps without moving the live character',()=>{
  const trip=atField(),map=JohokuWalkArt.overview;
  for(const [x,y] of [[279,252],[266,229]]){
    assert.equal(map.point(trip,x*6,y*4-164,1.85).id,'passage');
    assert.equal(trip.actor.y,154);
    assert.equal(trip.pick(x,y).id,undefined,'on foot the same tap remains a walk command');
  }
});

test('track pupils run to the nearest sideline and watch, leaving the entire fighting area clear',()=>{
  const frame=observePitch();
  for(const start of [0,3.8,7.4]){
    const trip=atField(), before=frame(trip,start);
    const first=frame(trip,start,match);
    let last=first;
    for(const i of tracks)assert.deepEqual(first.get(i),before.get(i),'do not cut to a cleared field');
    for(let k=1;k<=36;k++){
      const now=frame(trip,start+k/20,match);
      for(const i of tracks){
        const a=last.get(i),b=now.get(i);
        assert.ok(b,'the spectator cannot simply disappear');
        assert.ok(P.sync({},b),'exit route avoids physical obstructions for pupil '+i);
        assert.ok(distance(a,b)<50,'moves continuously at 20fps');
        if(distance(a,b)>1&&b.moving){
          assert.ok(Math.cos(b.dir)*(b.x-a.x)+Math.sin(b.dir)*(b.y-a.y)>0,'runs facing the correct way');
          assert.notEqual(a.phase,b.phase,'feet follow motion');
        }
      }
      last=now;
    }
    const watching=frame(trip,start+32,match);
    for(const i of tracks){
      const p=last.get(i);
      assert.ok(p.x < -65 || p.x > 1025 || p.y > 710,'no spectator body in the playable area: '+i);
      if(i<9||i>=27)assert.equal(p.x<0,before.get(i).x<480,'take the near side');
      const onCampus={};
      assert.ok(P.sync(onCampus,p),'a spectator stands on walkable ground');
      if(i<9||i>=27){
        const {ground}=JohokuCampus.site;
        const inset=Math.min(onCampus.x-ground.x,ground.x+ground.w-onCampus.x);
        assert.ok(inset>0&&inset<13,'spectators stand on the outside track clear of nets and goal posts');
      }
      assert.equal(p.moving,false);
      assert.ok(Math.cos(p.dir)*(480-p.x)+Math.sin(p.dir)*(332-p.y)>0,'watch the game');
      assert.deepEqual(p,watching.get(i),'stay off until the encounter ends');
    }
    assert.notDeepEqual(first.get(9),watching.get(9),'the walk to the forecourt carries on');
  }
});

test('withdrawal, a quick rematch, the album, and a second save never jump or share a crowd',()=>{
  const frame=observePitch(),trip=atField(),other=atField();
  const before=frame(trip,4);
  frame(trip,4,match);
  const mid=frame(trip,4.72,match);
  assert.ok(distance(mid.get(3),before.get(3))>20);
  const stopped=frame(trip,4.72);
  for(const i of tracks)assert.deepEqual(stopped.get(i),mid.get(i),'no snap when withdrawing');
  const back=frame(trip,5);
  assert.ok(distance(back.get(3),before.get(3))<distance(mid.get(3),before.get(3)));
  const again=frame(trip,5,match);
  for(const i of tracks)assert.deepEqual(again.get(i),back.get(i));
  const side=frame(trip,7,match);
  assert.deepEqual(frame(trip,7,null,true),frame(other,7,null,true),'album keeps normal practice');
  const fresh=frame(other,7);
  assert.deepEqual(frame(other,7,{draw(){}}),fresh,'high-school ticket trial is not a fight');
  assert.notDeepEqual(side.get(0),fresh.get(0),'no state leaks to another pupil');
  const release=frame(trip,7);
  for(const i of tracks)assert.deepEqual(release.get(i),side.get(i));
  const leaving=frame(trip,7.55);
  const moving=tracks.filter(i=>leaving.get(i).moving);
  assert.ok(moving.length>0&&moving.length<tracks.length,'spectators drift back in small groups');
  const after=frame(trip,11),running=frame(trip,11.5);
  assert.ok(after.get(0).moving&&distance(after.get(0),running.get(0))>2);
  assert.ok(!after.get(27).moving&&distance(after.get(27),side.get(27))>200);
});

test('a roof crossing the running group clips only covered pixels, not the whole pupil at once',()=>{
  const frame=observePitch(),trip=atField();
  // Rebuild the perspective layer after viewing a map so the mock roof is active.
  frame(trip,0,null,true);
  frame(trip,1,match);
  const depth=[...frame(trip,1.85,match,false,true).keys()];
  assert.ok(depth.includes('roof'));
  for(const i of tracks){
    assert.ok(depth.includes(i),'a foot behind the roof cannot make the pupil disappear');
    assert.ok(depth.indexOf(i)<depth.indexOf('roof'),'paint spectators behind the school wing');
  }
});

test('the same student keeps his spot and uses the classroom aisles while the other students approach',()=>{
  const space=H.study('中1A組');
  Object.assign(space.actor,{x:148,y:403,dir:.5,phase:1.5});
  const a={...space.actor};
  const profile={...S.fresh(),hp:1000,maxHp:1000,chalk:1};
  const battle=C.create({profile,kind:'classroom',year:1,label:space.label,space});
  assert.ok(battle.player===space.actor);
  for(const k in a)assert.equal(space.actor[k],a[k],k);
  const free=(x,y)=>y<=220||y>=498||space.desks.every(d=>Math.abs(x-d.x)>=70);
  let desks=0;
  globalThis.JohokuRooms={draw(){}};
  globalThis.JohokuHallArt={desk(){desks++;}};
  globalThis.JohokuPeople={draw(g,x,y,who){assert.ok(free(x,y),[who.kind,x,y].join(' '));}};
  const g=canvas();
  for(let i=0;i<360;i++){
    battle.step(1/60,{target:{x:812,y:376}});
    assert.ok(free(space.actor.x,space.actor.y));
    if(i%4===0)battle.draw(g);
  }
  assert.ok(desks>=36*90);
  assert.ok(Math.abs(battle.player.x-812)<1&&Math.abs(battle.player.y-376)<1);
  battle.act('board');
  battle.step(4);
  assert.ok(Math.hypot(battle.player.x-480,battle.player.y-155)<27);
  assert.equal(profile.chalk,12);
});

test('a short final step out of an aisle cannot strand a fighter on the way to the board',()=>{
  const space=H.study('中2E組');
  Object.assign(space.actor,{x:642,y:214.001});
  const profile={...S.fresh(),year:2,chalk:1};
  const battle=C.create({profile,kind:'classroom',year:2,practice:true,label:space.label,space});
  battle.act('board');
  battle.step(1.6);
  assert.equal(profile.chalk,12);
  assert.ok(Math.hypot(battle.player.x-480,battle.player.y-155)<27);
});

test('older pupils start in open aisles, never on the two outer columns of desks',()=>{
  const space=H.study('高3A組');
  const profile={...S.fresh(),hp:1000,maxHp:1000};
  const fight=C.create({profile,kind:'classroom',year:1,seniorYear:6,label:space.label,space});
  const side=[];
  globalThis.JohokuRooms={draw(){}};
  globalThis.JohokuHallArt={desk(){}};
  globalThis.JohokuPeople={draw(g,x,y,who){
    if(who.kind==='enemy'&&y>300){
      side.push(x);
      assert.ok(space.desks.every(d=>Math.abs(x-d.x)>=70));
    }
  }};
  fight.draw(canvas());
  assert.equal(side.length,2);
  assert.ok(side.some(x=>x<200)&&side.some(x=>x>760));
});
