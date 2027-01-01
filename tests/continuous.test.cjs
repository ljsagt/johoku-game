const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['route','school','campus','walk','walk-art','hallway','combat','landmarks','locations-3d','combat-3d'])require('../'+file+'.js');
const S=JohokuSchool,H=JohokuHall,W=JohokuWalk,C=JohokuCombat,P=JohokuWalkArt.pitch,A=JohokuWalkArt.artwork;

test('the outdoor encounter preserves position, facing and gait on the campus even at a phone aspect ratio',()=>{
  const trip=W.create(W.spots.find(s=>s.id==='field'));
  for(const [w,h] of [[930,630],[580,990],[1300,490]]){
    for(const [x,y] of [[243,209],[302,148],[280,161],[354,124]]){
      Object.assign(trip.actor,{x,y,phase:.55,moving:true,dir:-2.3});
      const a={...trip.actor};
      const local=P.locate(a), camera=P.camera(a,w,h);
      assert.ok(Math.abs(camera.project(local).x-w*.5)<.001);
      assert.ok(Math.abs(camera.project(local).y-h*.6)<.001);
      P.sync(trip.actor,local);
      for(const key of ['x','y','phase','dir'])assert.ok(Math.abs(trip.actor[key]-a[key])<.001,key);
      assert.equal(trip.actor.moving,true);
    }
  }
  assert.equal(P.near(W.spots.find(s=>s.id==='field')),true);
  for(const id of ['junior','senior','budo','gate','passage','common','car'])assert.equal(P.near(W.spots.find(s=>s.id===id)),false);
});

test('a club member tapped from outside the field stays at that spot until the player approaches',()=>{
  const t=W.create({x:305,y:166}),w=1024,h=730;
  assert.ok(!P.near(t.actor));
  for(const kind of ['soccer','relay','turf']){
    const team=C.fieldRivals(kind);
    assert.equal(team.length,kind==='soccer'?3:4);
    const cam=P.camera(t.actor,w,h);
    const battle=C.create({kind,profile:S.fresh(),year:kind==='soccer'?3:kind==='relay'?4:6,
      space:{actor:P.locate(t.actor),outdoor:true}});
    const clubs=team.map(a=>a.sport);
    if(kind==='relay')assert.deepEqual([...clubs].sort(),['handball','rugby','soccer','track']);
    else assert.ok(clubs.every(s=>s===(kind==='turf'?'rugby':'soccer')));
    for(const rival of team){
      const {x,y}=rival;
      const player=battle.frame.people.find(({actor:a})=>a.x===x&&a.y===y);
      assert.equal(player.appearance.sport,rival.sport,'keep the uniform seen before the first hit');
      assert.equal(player.appearance.hasBag,false);
      assert.ok(battle.isEnemy(x,y-33));
      const a={};
      assert.ok(P.sync(a,rival));
      assert.ok(P.near(a));
    }
    const front=team[1];
    const q=cam.project(front,.8);
    const point=JohokuWalkArt.point(t,w,h,q.x,q.y,team);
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
  for(let i=0;i<240;i++)battle.step(1/60,{y:1,run:true});
  assert.ok(battle.player.y>544);
  assert.equal(W.onField(P.plan(battle.player)),false);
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
function observePitch({profile=S.fresh(),rivals=[],lettering=[],cars=[]}={}){
  const g=pitchCanvas,origin=A.locate({x:0,y:0});
  g.canvas={ownerDocument:{getElementById(){},createElement(){return {getContext:()=>g};}}};
  g.fillText=text=>lettering.push(text);
  g.createImageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
  g.createRadialGradient=g.createLinearGradient;
  const roof={left:0,right:3300,top:0,bottom:2500,opacity:()=>1,covers:()=>false,surface:{}};
  globalThis.JohokuBuildings={heights:{},volumes:()=>[roof],draw(){}};
  JohokuLandmarks.drawCar=(g,x,y,w,h,charred,repairing)=>cars.push({charred,repairing});
  return (trip,time,action=null,album=false,underRoof=false)=>{
    const people=new Map();
    roof.covers=()=>underRoof;
    g.drawImage=image=>{if(image===roof.surface)people.set('roof',true);};
    globalThis.JohokuPeople={draw(ctx,x,y,{kind,variant,dir,phase,moving,year,coach,sport}){
      const id=kind==='student'?variant:kind+variant;
      assert.ok(!people.has(id),'each pupil should be painted only once');
      people.set(id,{x:x+origin.x,y:y+origin.y,dir,phase,moving,year,coach,sport});
    }};
    if(album)JohokuWalkArt.overview.draw(g,trip,time,1,profile.charred,profile);
    else JohokuWalkArt.draw(g,11200,13000,trip,profile,time,'field',0,action,rivals);
    return people;
  };
}

const tracks=[0,1,2,3,4,5,6,7,8,19,20,21,25,26,27,28,29];
const match={player:{},frame:{people:[],time:0,shots:[],effects:[],loot:[]}};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const atField=()=>W.create({x:291,y:154});

test('the four rugby runners keep their own kit when the drills move aside',()=>{
  const frame=observePitch(),trip=atField();
  for(const athletes of [frame(trip,1),frame(trip,1.2,match),frame(trip,3.4,match)]){
    const rugby=[...athletes].filter(([,u])=>u.sport==='rugby').map(([i])=>i);
    assert.deepEqual(rugby.sort(),[4,5,6,7]);
  }
});

test('the classic campus and album agree on the repairs, including after the final blast',()=>{
  const cars=[],profile={...S.fresh(),year:6,place:'walk',charred:true};
  const frame=observePitch({profile,cars});
  frame(W.create(),0);
  frame(W.create(),0,null,true);
  profile.place='ending';
  frame(W.create(),0,null,true);
  assert.deepEqual(cars,[true,true,false].map(repairing=>({charred:true,repairing})));
});

test('the classic campus keeps 肉 visibly posted at the gate even after the car quest',()=>{
  const lettering=[],profile={...S.fresh(),direction:-1,charred:true};
  const frame=observePitch({profile,lettering});
  const atGate=frame(W.create(),0);
  assert.equal(atGate.get('teacher0')?.coach,'turf');
  assert.ok(lettering.includes('肉'));
});

test('outdoor hero and rivals keep their grade as they enter play and the spectators have stable ages',()=>{
  const profile=S.fresh(),trip=atField(),rivals=C.fieldRivals('relay');
  const frame=observePitch({profile,rivals});
  const first=frame(trip,2);
  assert.equal(first.get('hero0').year,1);
  profile.year=6;
  const last=frame(trip,3);
  assert.equal(last.get('hero0').year,6);
  for(const rival of rivals){
    const opponent=last.get('enemy'+rival.variant);
    assert.equal(opponent.year,6);
    assert.ok(opponent.sport&&opponent.sport===rival.sport,'visible kits before a lightweight encounter');
  }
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
        const p=A.plan(players.get(index));
        return W.walkable(p.x,p.y)&&p.x>left&&p.x<right&&p.y>back&&p.y<front;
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
    const lift=Math.round(A.locate(trip.actor).y-spot.y);
    levels.add(lift);
    assert.equal(lift,Math.round(i*23/8));
    for(const [w,h] of [[390,844],[1280,800]]){
      const cam=P.camera(trip.actor,w,h);
      const picked=JohokuWalkArt.point(trip,w,h,w*.5,h*.6-lift*cam.zoom);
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
  const fills=new Set();
  pitchCanvas.fillRect=function(){fills.add(this.fillStyle);};
  for(const album of [false,true]){
    for(const year of [3,4,5,4]){
      profile.year=year;
      lettering.length=0;fills.clear();
      frame(trip,1,null,album);
      assert.equal(lettering.includes('J北祭'),year===4,'avoid baking festival art into a shared ground');
      assert.ok(!lettering.some(s=>s.includes('上板橋')));
      if(year===4)JohokuLandmarks.stationMosaic(1,(u,v,color)=>assert.ok(fills.has(color)));
    }
  }
  delete pitchCanvas.fillRect;
});

test('the painted ticket, banner and ticket counter hide both spellings even when the detailed artwork is loaded',()=>{
  const {runInNewContext}=require('node:vm');
  const {readFileSync}=require('node:fs');
  const g=canvas(),labels=[],guests=[];
  const art={naturalWidth:1122,naturalHeight:1402,complete:true};
  const document={getElementById:()=>art,createElement:()=>({getContext:()=>g})};
  const world={window:{},document,JohokuLandmarks,JohokuPeople:{draw(g,x,y,a){guests.push(a);}}};
  runInNewContext(readFileSync(require.resolve('../courtyard.js'),'utf8'),world);
  g.canvas={ownerDocument:document};
  g.getTransform=()=>({a:1});
  g.createRadialGradient=g.createLinearGradient;
  const tileCount=label=>{
    let n=0;
    JohokuLandmarks.stationMosaic(label,()=>n++);
    return n;
  };
  const colors=new Set();
  const count=[0,1,2,'kana'].reduce((n,id)=>n+tileCount(id),0);
  for(const id of [0,1,2,'kana'])JohokuLandmarks.stationMosaic(id,(u,v,color)=>colors.add(color));
  g.fillText=s=>labels.push(s);
  for(const complete of [true,false]){
    art.complete=complete;
    for(const kind of ['preparation','arch']){
      let tiles=0;
      g.fillRect=()=>{if(colors.has(g.fillStyle))tiles++;};
      guests.length=0;
      world.window.JohokuCourtyard.draw(g,kind,0,{face:2,bald:true});
      if(kind==='arch'){
        const hero=guests.find(a=>a.kind==='hero');
        assert.ok(hero.bald&&hero.face===2,'the pupil on the first festival screen matches the following scene');
        assert.ok(!guests.some(a=>a.kind==='visitor'&&a.face===2));
      }
      assert.ok(!labels.some(s=>/上板橋|カミイタバシ/.test(s)),kind);
      const expected=(kind==='arch'?2:1)*(complete?count:count-tileCount('kana'));
      assert.ok(tiles>=expected,kind+' must cover each occurrence on the poster and counter');
    }
  }
  assert.ok(labels.includes('改札'),'keep the ticket counter label');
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
        const at=A.plan(b);
        assert.ok(W.walkable(at.x,at.y),'exit route avoids physical obstructions for pupil '+i);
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
      const onCampus=A.plan(p);
      assert.ok(W.walkable(onCampus.x,onCampus.y),'a spectator stands on walkable ground');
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

test('a fight can reach either outside track without walking through a stationary spectator',()=>{
  const frame=observePitch();
  for(const i of [0,5]){
    const trip=atField();
    frame(trip,0,match);
    const watching=frame(trip,2,match),home=watching.get(i);
    Object.assign(trip.actor,A.plan(home));
    let prev=home;
    for(let n=1;n<=60;n++){
      const now=frame(trip,2+n/20,match).get(i);
      assert.ok(distance(now,prev)<18,'no jump in either direction');
      const foot=A.plan(now);
      assert.ok(W.onField(foot)&&W.walkable(foot.x,foot.y));
      if(n===20){
        assert.ok(distance(now,home)>40,'step away from the runner at the sideline');
        Object.assign(trip.actor,{x:291,y:154});
      }
      prev=now;
    }
    assert.deepEqual(prev,home,'watch from the same spot after the runner leaves');
  }
});

test('the lightweight view clears the sideline even at running speed',()=>{
  const frame=observePitch();
  for(const i of [0,5]){
    const trip=atField();
    frame(trip,0,match);
    const home=A.plan(frame(trip,2,match).get(i));
    // Begin just beyond the 22-unit sidestep radius at the shared court speed.
    for(let n=-50;n<=50;n++){
      Object.assign(trip.actor,{x:home.x,y:home.y+n*30/60,dir:Math.PI/2,moving:true});
      const time=3+n/60,person=frame(trip,time,match).get(i),foot=A.plan(person);
      assert.ok(W.onField(foot)&&W.walkable(foot.x,foot.y));
      assert.ok(distance(foot,trip.actor)>5,'leave room for the runner before he reaches the crowd');
      assert.deepEqual(frame(trip,time,match).get(i),person,'rendering a paused frame preserves the stride');
    }
  }
  const trip=atField();
  frame(trip,0,match);
  const home=A.plan(frame(trip,4,match).get(30));
  Object.assign(trip.actor,{x:home.x,y:home.y+4});
  for(let n=1;n<=180;n++){
    const foot=A.plan(frame(trip,4+n/10,match).get(30));
    if(n>5)assert.ok(distance(foot,trip.actor)>5,'the student pacing the back line stays clear on his next pass');
  }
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
  const free=(x,y)=>space.walkable(x,y);
  let desks=0,heroDrawn=false;
  globalThis.JohokuRooms={draw(g,room,options){assert.equal(options.seating,true);heroDrawn=false;}};
  globalThis.JohokuHallArt={desk(){assert.ok(!heroDrawn,'desks cannot paint over a fighter in an aisle');desks++;}};
  globalThis.JohokuPeople={draw(g,x,y,who){
    if(who.kind==='hero')heroDrawn=true;
    assert.ok(free(x,y),[who.kind,x,y].join(' '));
  }};
  const g=canvas();
  for(let i=0;i<360;i++){
    battle.step(1/60,{target:{x:105,y:353}});
    assert.ok(free(space.actor.x,space.actor.y));
    if(i%4===0)battle.draw(g);
  }
  assert.equal(desks,16*90,'the battle never adds back the two banks removed for the cross aisle');
  assert.ok(Math.abs(battle.player.x-105)<1&&Math.abs(battle.player.y-353)<1);
  battle.act('board');
  battle.step(4);
  assert.ok(Math.hypot(battle.player.x-space.seating.board.x,battle.player.y-space.seating.board.y)<27);
  assert.equal(profile.chalk,12);
});

test('a short final step out of an aisle cannot strand a fighter on the way to the board',()=>{
  const space=H.study('中2E組');
  Object.assign(space.actor,{x:511,y:321.001});
  const profile={...S.fresh(),year:2,chalk:1};
  const battle=C.create({profile,kind:'classroom',year:2,practice:true,label:space.label,space});
  battle.act('board');
  battle.step(2.2);
  assert.equal(profile.chalk,12);
  assert.ok(Math.hypot(battle.player.x-space.seating.board.x,battle.player.y-space.seating.board.y)<27);
});

test('older pupils and their leader start in open aisles, never on a desk',()=>{
  const space=H.study('高3A組');
  const profile={...S.fresh(),hp:1000,maxHp:1000};
  const fight=C.create({profile,kind:'classroom',year:1,seniorYear:6,label:space.label,space});
  const side=[];
  globalThis.JohokuRooms={draw(){}};
  globalThis.JohokuHallArt={desk(){}};
  globalThis.JohokuPeople={draw(g,x,y,who){
    if(who.kind==='enemy'){
      side.push(x);
      assert.ok(space.walkable(x,y),[x,y].join(','));
      assert.ok(space.desks.every(d=>Math.abs(x-d.x)>=68||Math.abs(y-d.y)>=36));
    }
  }};
  fight.draw(canvas());
  assert.equal(side.length,5);
  assert.ok(side.some(x=>x<200)&&side.some(x=>x>760));
});

test('from the back aisle use leads to the classroom board, never to a trap',()=>{
  const space=H.study('中2E組');
  Object.assign(space.actor,{x:870,y:235});
  const profile={...S.fresh(),year:2,hp:500,maxHp:500};
  const battle=C.create({profile,kind:'classroom',year:2,practice:true,label:space.label,space});
  profile.chalk=0;
  assert.ok(!battle.act('door')&&battle.act('use'));
  for(let i=0;i<300&&!profile.chalk;i++)battle.step(1/60);
  assert.equal(profile.chalk,12);
  assert.ok(Math.hypot(battle.player.x-space.seating.board.x,battle.player.y-space.seating.board.y)<27);
  assert.ok(space.walkable(battle.player.x,battle.player.y));
});

test('a held unarmed attack follows the rotated aisles through story and practice fights',()=>{
  // Story battles award a level per prior victory, with no need to spend points.
  for(const [label,year,level,practice] of [
    ['中1A組',1,1,false],['中3F組',3,4,false],['高2C組',5,7,false],
    ['中1A組',1,1,true],['高3A組',6,8,true]
  ]){
    const space=H.study(label);
    const profile={...S.fresh(),year,level,weapon:0,weapons:[],chalk:0};
    const battle=C.create({profile,kind:'classroom',year,practice,label:space.label,space});
    for(let i=0;i<60*30&&battle.status==='playing';i++){
      battle.step(1/30,{fire:true});
      if(!(i%6))for(const {actor} of battle.frame.people)assert.ok(space.walkable(actor.x,actor.y),[year,actor.x,actor.y].join(','));
    }
    assert.equal(battle.status,'won',space.label+' '+(practice?'practice':'story'));
    assert.equal(profile.weapon,0,'a chalk pickup should not switch out the fists');
  }
});

test('a full classroom fight creates room for the teacher’s signature shot even when the pupil holds attack',()=>{
  for(const [year,level,contact,type] of [[1,1,'wipe','odor'],[3,4,'fists','pen'],[5,7,'fists','logic']]){
    const lesson=S.stages[year-1][0],space=H.study(lesson.room);
    const profile={...S.fresh(),year,level};
    const game=C.create({kind:'classroom',year,label:lesson.room,space,profile});
    const seen=new Set();
    for(let tick=0;tick<30*35&&game.status==='playing';tick++){
      game.step(1/30,{fire:true,run:true});
      const teacher=game.frame.people.find(a=>a.chief);
      if(!teacher)continue;
      const {actor,appearance}=teacher;
      assert.ok(space.walkable(actor.x,actor.y),'teachers have to stay in a real aisle');
      if(['fists','kick','wipe'].includes(appearance.melee)){
        assert.equal(appearance.melee,contact,'changing distance cannot add another close attack');
        seen.add(appearance.melee);
      }
      for(const shot of game.frame.shots)if(shot.source===actor)seen.add(shot.type);
    }
    assert.deepEqual(seen,new Set([contact,type]),lesson.name+' must use just its two moves');
  }
});

test('Omura’s 3D damage numbers rise above his name while the hit spark stays on the punch',()=>{
  require('../encounters.js');
  const p=Object.assign(S.fresh(),{m:JohokuRoute.shopTurn,direction:-1});
  const encounter=JohokuEncounters.road(p,true),fight=C.create({profile:p,year:1,kind:'street',space:encounter});
  const frame=fight.frame,senior=frame.people[1].actor;
  const fx={type:'burst',x:senior.x,y:senior.y-34,age:0,life:.69,text:'−10',radius:40};
  frame.effects=[fx];
  const g=canvas(),labels={},sparks=[];
  g.fillText=(text,x,y)=>labels[text]=y;
  g.arc=(x,y)=>sparks.push(y);
  const project=(p,z=0)=>({x:p.x,y:360-z*45});
  JohokuCombat3D.draw({g,w:960,h:600,area:{to:p=>p},project,scale:55,
    visible:()=>true,person(){},ring(){},hit(){}
  },{fight:{player:fight.player,frame},encounter});
  assert.ok(labels[fx.text]<=labels['大村先輩']-20,'damage must not cover either face or the senior’s name');
  assert.ok(sparks.includes(project(fx,.87).y));
});

test('a stale trap option cannot draw a 3D trigger or drop an eraser on a student',()=>{
  require('../combat-3d.js');
  const space=H.study('中1A組'),g=canvas();
  const fight=C.create({profile:S.fresh(),kind:'classroom',year:1,label:space.label,space,armed:true});
  const line=[],drops=[];
  g.lineTo=(x,y)=>line.push({x,y});
  g.translate=(x,y)=>drops.push({x,y});
  const draw=()=>JohokuCombat3D.draw({
    g,w:960,h:600,area:{to:p=>p},project:p=>p,scale:65,visible:()=>true,
    person(){},ring(){},tag(){},hit(){}
  },{fight,inside:space});
  draw();
  const {threshold}=space.seating;
  const ring=line.filter(p=>Math.abs(Math.hypot(p.x-threshold.x,p.y-threshold.y)-85)<.001);
  assert.equal(ring.length,0);
  const visitor=fight.frame.people[1].actor;
  Object.assign(visitor,{x:128,y:461});
  fight.step(1/60);
  line.length=0;
  draw();
  assert.ok(!fight.frame.trap&&!fight.frame.effects.some(f=>f.type==='drop'));
  assert.equal(visitor.resolve,visitor.max);
});

test('the 3D fight shares the existing walker, timings and punch pose without ticking twice',()=>{
  const space=H.study('中1A組'),p=S.fresh();
  const fight=C.create({profile:p,kind:'classroom',year:1,label:space.label,space});
  const initial=fight.frame;
  assert.equal(initial.people[0].actor,space.actor);
  assert.equal(initial.people.length,3,'the protagonist and the two challenging pupils');
  assert.equal(initial.people[0].appearance.year,p.year);
  for(let i=0;i<120&&!fight.frame.people[0].appearance.swing;i++)fight.step(1/60,{fire:true});
  const first=fight.frame;
  assert.ok(first.people[0].appearance.swing>0);
  assert.equal(fight.frame.time,first.time);
  assert.deepEqual(fight.frame.people,first.people);
  fight.step(6);
  assert.ok(fight.frame.people.some(({appearance})=>appearance.coach==='recruit'));
});

test('club practice starts on the floor that the student entered and keeps both positions',()=>{
  for(const id of ['basket','archery','judo','kendo']){
    const team=S.martial[id],door=id==='basket'?H.create('共通棟3階').doors.find(d=>d.link==='gym'):null;
    const room=H.study(team.label,id+'Match',door);
    assert.equal(room.activity,id);
    assert.equal(room.entry,H.serviceEntry,'the opening in the back wall is the real exit');
    assert.equal(room.actor.x,room.entry.start.x);
    assert.equal(room.actor.y,room.entry.start.y);
    assert.equal(room.door,door);
    const target={x:240,y:440};
    room.go(target.x,target.y);
    for(let i=0;i<300;i++)room.step(1/60,{});
    assert.ok(Math.hypot(room.actor.x-target.x,room.actor.y-target.y)<5);
    const fight=C.create({kind:room.floor,year:1,label:room.label,space:room,profile:S.fresh()});
    assert.equal(fight.player,room.actor);
    const peer=fight.frame.people.find(a=>a.chief);
    assert.equal(peer.actor.x,room.partner.x);
    assert.equal(peer.actor.y,room.partner.y);
    assert.equal(peer.appearance.year,room.partner.year,'the same senior waits and fights');
    assert.equal(peer.appearance.variant,room.partner.variant);
    assert.ok(fight.objective.includes(team.name));
  }
});

test('a tap on a relay opponent still targets the rendered opponent instead of a checkpoint',()=>{
  const trip=atField(),profile={...S.fresh(),year:4};
  const people=[],labels=[],g=pitchCanvas,w=1080,h=680;
  const prepare=observePitch({profile,lettering:labels});
  prepare(trip,0);
  globalThis.JohokuPeople={draw(ctx,x,y,a){people.push({...a,x,y});}};
  const fight=C.create({kind:'relay',profile,year:4,space:{outdoor:true,actor:P.locate(trip.actor)}});
  const cam=P.camera(trip.actor,w,h);
  JohokuWalkArt.draw(g,w,h,trip,profile,1,'field',0,fight);
  for(const {actor} of fight.frame.people){
    const q=cam.project(actor);
    const painted=people.find(p=>p.kind===actor.kind&&p.variant===actor.variant);
    assert.ok(painted&&distance(q,painted)<.01,'fighters stand where the projected feet are');
    if(actor.kind!=='enemy')continue;
    const hit=P.point(trip.actor,w,h,q.x,q.y-45,fight);
    assert.ok(fight.isEnemy(hit.x,hit.y),'torso taps must still hit after projection');
  }
  assert.ok(!labels.some(s=>s.includes('改札')),'the relay should be the only activity on the pitch');
});
