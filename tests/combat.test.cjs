const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { join } = require('node:path');

for(const file of ['route','school','campus','walk','hallway','locations-3d','office','encounters'])require('../'+file+'.js');
const source = readFileSync(join(__dirname, '../combat.js'), 'utf8');
function fight(kind = 'classroom', year = 1, items = {}, practice = false, roomTag = '', seniorYear, armed = false, space, roomYear) {
  // Capture only what the renderer and the main game receive.
  const notices = [], actors = [], labels = [], sounds = [], numbers = [], rings = [];
  let room, origin, rotation, lane, heroBar, makeovers=0;
  const host = {
    JohokuSchool,
    JohokuRooms: { draw(ctx, scene, options) { room = { scene, ...options }; } },
    JohokuPeople: { draw(ctx, x, y, options) { actors.push({x, y, ...options}); } }
  };
  runInNewContext(source, host);
  const profile = {
    hp: 100, maxHp: 100, chalk: 12, bento: 3, level: year, weapon: 1, bald: false,
    equipped: '', owned: [], ability: [0,0,0], money: 100, club: '', ...items
  };
  const label = space?.label || (seniorYear ? (seniorYear>3?'高'+(seniorYear-3):'中'+seniorYear)+(roomTag==='高入生'?'G組':'A組') : '中1A組');
  const game = host.JohokuCombat.create({kind, year, label, profile, practice, roomTag, roomYear, seniorYear, armed, space,
    drawChief: () => labels.push('顧問の肖像'),
    onMakeover: () => makeovers++,
    onToast: text => notices.push(text), onSound: key => sounds.push(key) });
  const canvas = new Proxy({
    measureText(str) { return {width: str.length * 16}; },
    fillText(str, x, y) {
      labels.push(String(str));
      if (/^−\d+$/.test(str)) numbers.push({text:str, x, y});
    },
    translate(x, y) { origin = {x, y}; },
    rotate(dir) { rotation = dir; },
    fillRect(x, y, width, height) {
      if (width===50 && height===4 && this.fillStyle==='#39312d') heroBar=x+25;
      if (x === 0 && y === -44 && height === 88) lane = {...origin, dir: rotation, width};
    },
    ellipse(x, y, rx, ry) { if (rx > 34 && ry < 18) rings.push({x, y}); },
    createLinearGradient() { return { addColorStop() {} }; }
  }, {get: (target, key) => target[key] ?? (() => {})});
  function view() {
    actors.length = labels.length = numbers.length = rings.length = 0;
    lane = heroBar = null;
    game.draw(canvas);
    return { room, actors, labels, lane, numbers, rings, heroBar };
  }
  function run(seconds, input = {}) {
    for (let frame = 0; frame < Math.round(30 * seconds); frame++) game.step(1 / 30, input);
  }
  return { game, profile, notices, run, view, sounds, get makeovers(){return makeovers;} };
}

test('only a teacher encounter has the coach portrait, including during the countdown', () => {
  for (const [kind,year,expected] of [['classroom',1,true],['dojo',2,true],['turf',6,true],
    ['classroom',3,true],['classroom',5,true],['relay',4,true],['pool',2,true],['kendoMatch',1,false]]) {
    const {view,run}=fight(kind,year);
    assert.equal(view().labels.includes('顧問の肖像'),expected,kind);
    run(6.1);
    assert.equal(view().labels.includes('顧問の肖像'),expected,kind);
  }
});

test('a classroom opponent never borrows the hero’s chosen face in combat',()=>{
  for(const face of [1,2,3,4]){
    const {actors}=fight('classroom',1,{face,bald:true}).view();
    assert.equal(actors.find(a=>a.kind==='hero').face,face);
    assert.ok(actors.every(a=>a.kind==='hero'||a.face!==face));
  }
});

test('the classroom roster determines uniform details in both practice and story, without changing the hero', () => {
  for(const practice of [false,true]){
    for(const tag of ['選抜クラス','普通教室','高入生']){
      const {actors}=fight('classroom',3,{},practice,tag).view();
      assert.ok(actors.some(a=>a.kind==='enemy'));
      for(const a of actors)assert.equal(!!a.honors,tag==='選抜クラス'&&a.kind==='enemy');
    }
  }
});

test('a higher ordinary class or high school entry group immediately confronts visitors, even on return', () => {
  for (const [roomTag,year,label] of [['普通教室',6,'高3A組'],['高入生',4,'高1G組']]) {
    for (let visit=0; visit<2; visit++) {
      const f = fight('classroom',1,{hp:400,maxHp:400,practiced:[label]},false,roomTag,year);
      const frame = f.view();
      assert.ok(f.game.isSenior);
      assert.equal(frame.room.label,label);
      assert.equal(frame.room.year,year);
      assert.match(f.game.objective,/先輩/);
      assert.doesNotMatch(f.game.objective,/登場まで/);
      assert.ok(frame.actors.filter(a=>a.kind==='enemy').length>=3);
      assert.equal(f.game.isTeacher,false);
      f.run(8);
      assert.ok(f.profile.hp<400);
      assert.equal(f.game.teacherPresent,false);
      assert.ok(!f.view().actors.some(a=>a.kind==='teacher'));
      assert.ok(!f.view().labels.includes('顧問の肖像'));
      for(const action of ['object','miss','lawyer','board']) assert.equal(f.game.act(action),false,action);
      assert.doesNotMatch(f.game.hint,/補給/);
      assert.equal(f.game.act('door'),false);
    }
  }
});

test('the senior encounter never overrides an honors room, own grade, younger grade, practice or another stage', () => {
  for(const [kind,year,practice,tag,seniorYear] of [
    ['classroom',1,false,'選抜クラス',3],['classroom',2,false,'普通教室',2],
    ['classroom',2,false,'普通教室',1],['classroom',1,true,'普通教室',6],
    ['classroom',1,false,'普通教室',undefined],['dojo',2,false,'',5]
  ]) {
    const f=fight(kind,year,{},practice,tag,seniorYear);
    assert.equal(f.game.isSenior,false);
    assert.equal(f.game.isTeacher,true,'the original battle remains intact');
  }
});

test('a senior rematch cannot be farmed for free chalk, healing, lunches, money or story progress', () => {
  const items={weapon:3,melee:'broom',hp:140,maxHp:200,bento:1,money:350,chalk:2,stage:0,won:0};
  const f=fight('classroom',1,items,false,'普通教室',2);
  assert.equal(f.profile.hp,140);
  assert.equal(f.profile.chalk,2);
  let retired=false;
  for (let i=0; i<250 && f.game.status==='playing'; i++) {
    f.run(.1,{fire:true});
    const frame=f.view();
    retired ||= frame.actors.some(a=>a.pose==='bow');
    assert.ok(!frame.labels.some(l=>l.includes('補給')||l.includes('弁当')||l.includes('円')||l.includes('チョーク×')));
  }
  assert.ok(retired);
  assert.equal(f.game.status,'won');
  for(const key of ['chalk','bento','money','stage','won'])assert.equal(f.profile[key],items[key],key);
  assert.ok(f.profile.hp<140);
});

test('a wider grade gap adds escorts and resolve, and an unprepared first year cannot just hold attack', () => {
  const near=fight('classroom',5,{weapon:0,level:6},false,'普通教室',6);
  const far=fight('classroom',1,{weapon:0},false,'普通教室',6);
  const resolve=f=>Number(f.view().labels.find(l=>l.startsWith('体力　')).split(' / ')[1]);
  assert.ok(resolve(far)>resolve(near));
  assert.ok(far.view().actors.length>near.view().actors.length);
  near.run(45,{fire:true});
  far.run(45,{fire:true});
  assert.equal(near.game.status,'won');
  assert.equal(far.game.status,'lost');
  assert.equal(far.game.teacherPresent,false);
});

test('every grade gap is winnable with the initial bag and lunch supply by focusing on the leader', () => {
  for(let year=1; year<6; year++) for(let seniorYear=year+1; seniorYear<=6; seniorYear++) {
    const f=fight('classroom',year,{weapon:3,melee:'bag'},false,'普通教室',seniorYear);
    const leader=f.view().actors.find(a=>a.kind==='enemy' && a.height===73);
    const held={fire:true,aim:{x:leader.x,y:leader.y-36}};
    for(let frame=0;frame<30*30 && f.game.status==='playing';frame++) {
      if(f.profile.hp<50 && f.profile.bento)f.game.act('eat');
      f.run(1/30,held);
    }
    assert.equal(f.game.status,'won',year+' visiting year '+seniorYear);
    assert.equal(f.profile.chalk,12);
  }
});

test('the senior marks the disputed seat in advance so a sidestep avoids the hit', () => {
  for(const dodge of [false,true]){
    const f=fight('classroom',1,{},false,'普通教室',2);
    const warning=()=>f.view().labels.includes('そこ、俺の席！');
    for(let i=0;i<180 && !warning();i++)f.run(1/30);
    assert.ok(warning());
    const before=f.profile.hp;
    f.run(1.1,dodge?{x:1}:{});
    assert.equal(f.profile.hp<before,!dodge);
  }
});

test('the three club members take the floor themselves and cannot be dismissed by a shortcut', () => {
  for (const [style,name] of [['judo','柔道部'],['kendo','剣道部'],['shorinji','少林寺拳法部']]){
    const {game,run,profile,view}=fight(style+'Match',2,{clothes:['judoGi','kendoGi']});
    const frame=view();
    assert.equal(frame.room.scene,style+'Match');
    assert.equal(frame.actors.length,2);
    assert.equal(frame.actors.find(a=>a.kind==='enemy').martial,style);
    if(style!=='shorinji')assert.equal(frame.actors.find(a=>a.kind==='hero').martial,style);
    assert.match(game.objective,new RegExp(name));
    assert.equal(game.isTeacher,false);
    run(8);
    assert.equal(game.act('object'),false);
    assert.equal(game.act('lawyer'),false);
    assert.ok(profile.hp<85,style+' is a credible threat even without an entourage');
    assert.equal(view().actors.length,2);
  }
});

test('standing still against a martial arts senior costs a beginner all their HP in ten seconds', () => {
  for (const club of ['judo', 'kendo', 'shorinji']) {
    const {profile,run} = fight(club+'Match',1);
    run(10);
    assert.equal(profile.hp,0,club);
  }
});

test('a throw is instant, a distant kendo rush shows a lane and the right uniform halves either hit', () => {
  for(const style of ['judo','kendo']){
    function firstHit(clothes,dodge=false){
      const {profile,run,view,game}=fight(style+'Match',2,{clothes});
      if(style==='kendo'){
        for(let i=0;i<100&&!view().lane;i++)run(1/30);
        assert.ok(view().lane && view().labels.includes('踏み込み面'));
        assert.equal(profile.hp,100);
        run(1.3,dodge?{x:1}:{});
      }else{
        for(let i=0;i<60&&profile.hp===100;i++){
          run(1/30,dodge?{x:1,run:true}:{});
          assert.ok(!game.frame.people[1].actor.cast);
        }
      }
      return 100-profile.hp;
    }
    assert.equal(firstHit([],true),0);
    assert.equal(firstHit([style+'Gi'])*2,firstHit([]));
    assert.ok(firstHit([])>=18);
  }
});

test('neither Shorinji hit announces itself, but backing off after the first still works', () => {
  for (const dodge of [false,true]) {
    const {profile,run,game}=fight('shorinjiMatch',2);
    const opponent=game.frame.people[1].actor;
    for(let i=0;i<120&&profile.hp===100;i++){
      run(1/30);
      assert.ok(!opponent.cast);
    }
    const before=profile.hp;
    assert.ok(before<100);
    for(let i=0;i<30;i++){
      run(1/30,dodge?{x:-1}:{});
      assert.ok(!opponent.cast);
    }
    assert.equal(profile.hp<before,!dodge);
  }
});

test('each combat club brings its own support, including the two-hit follow-up', () => {
  const j=fight('judoMatch',2,{club:'judo'});
  j.run(3);assert.ok(j.profile.hp<100,'an opponent cannot also cover the player');
  const teaching=fight('judoMatch',2,{club:'kendo'});
  assert.deepEqual(teaching.view().numbers.map(n=>n.text),['−30'],'kendo cuts resolve when a sparring partner enters, too');
  teaching.run(2);assert.equal(teaching.profile.hp,100);
  teaching.run(1);assert.ok(teaching.profile.hp<100,'practice resumes without an extra warning after the silence');
  const fall=fight('kendoMatch',2,{club:'judo'});
  fall.run(2.5);assert.equal(fall.profile.hp,100);
  const pair=fight('judoMatch',2,{club:'shorinji'});
  // A throw can delay the third hit until the pupil lands. Check the
  // follow-up at that third shot, not at a particular wall-clock time.
  for(let i=0;i<120&&pair.profile.chalk>9;i++)pair.run(1/60,{fire:true});
  assert.equal(pair.view().numbers.filter(n=>n.text==='−12').length,2);
  assert.equal(pair.profile.chalk,9,'the two assist hits do not cost extra chalk');
});

test('the PC reward cancels only the first order of an actual teacher and does not strand the rugby miscount', () => {
  const {game,run,view}=fight('turf',6,{equipped:'disk',hp:600,maxHp:600});
  let interrupted=0,seen=false,miscount=false;
  for(let tick=0;tick<780;tick++){
    run(1/30);
    const labels=view().labels;
    if(!seen&&labels.includes('号令を上書き！'))interrupted++;
    seen=labels.includes('号令を上書き！');
    if(labels.includes('２人足りない！'))miscount=true;
  }
  assert.equal(interrupted,1);
  assert.ok(miscount);
  assert.equal(game.isTeacher,true);
});

test('sound follows a successful action, never the button press or an unsuccessful attempt', () => {
  const {game,profile,sounds}=fight();
  assert.equal(game.act('eat'),false);
  assert.deepEqual(sounds,[]);
  assert.ok(game.act('fire'));
  assert.equal(game.act('fire'),false);
  assert.deepEqual(sounds,['chalk']);
  profile.hp=75;
  assert.ok(game.act('eat'));
  assert.deepEqual(sounds,['chalk','crunch']);
});

test('a click walks to the board, which refills even on a second visit', () => {
  const { game, profile, view, run } = fight('classroom', 1, {chalk: 0});
  assert.equal(game.act('board'), true);
  run(1.8);
  assert.ok(game.player.y < 200);
  assert.equal(profile.chalk, 12);
  const target = Object.freeze({x: -45, y: 583});
  run(2.8, {target});
  assert.equal(game.player.x, 65);
  assert.equal(game.player.y, 544);
  profile.chalk = 3;
  game.act('use');
  run(3);
  assert.equal(profile.chalk, 12);
  assert.equal(view().room.label, '中1A組');
});

test('a new floor tap dodges immediately even on the way to the board', () => {
  const {game,profile,run}=fight('classroom',1,{chalk:2});
  game.act('board');
  run(.1);
  const y=game.player.y;
  run(.22,{target:{x:850,y:534}});
  assert.ok(game.player.x>515&&game.player.y>y);
  run(2);
  assert.equal(profile.chalk,2,'the cancelled refill cannot teleport chalk into the bag');
});

test('chalk is the only ammunition and the retired ranged slot always falls back to fists', () => {
  const { game, profile, run } = fight();
  assert.equal(game.act('fire'), true);
  assert.equal(profile.chalk, 11);
  run(1);
  profile.weapon = 2;
  assert.equal(game.act('fire'), true);
  assert.equal(profile.weapon, 0);
  assert.equal(profile.chalk, 11);
  run(1);
  profile.weapon = 1;
  profile.chalk = 0;
  assert.equal(game.act('fire'), false);
  profile.weapon = 3;
  assert.equal(game.act('fire'), true);
  assert.equal(profile.chalk, 0);
});

test('the four melee choices have distinct names, tips and locked combat settings', () => {
  const host = {};
  runInNewContext(source, host);
  const menu = host.JohokuCombat.melee;
  assert.deepEqual(Object.keys(menu), ['wipe','ruler','broom','bag']);
  assert.deepEqual(Object.values(menu).map(m => m.name), ['黒板消し','長定規','掃除ほうき','通学カバン']);
  assert.ok(Object.isFrozen(menu) && Object.values(menu).every(m => m.hint && Object.isFrozen(m)));
});

test('melee attacks approach, strike and recover without spending chalk or throwing a projectile', () => {
  const hits = {}, power = {};
  for (const melee of ['fists','wipe','ruler','broom','bag']) {
    const f = fight('judoMatch', 1, {weapon: melee==='fists' ? 0 : 3, melee, chalk: 0});
    f.game.step(.1, {fire:true});
    assert.ok(f.game.player.y < 440, melee + ' closes the gap');
    assert.equal(f.view().numbers.length, 0, 'never hit from across the room');
    for (let i=0; i<40 && !f.view().numbers.length; i++) f.run(1/30, {fire:true});
    const {actors,numbers} = f.view();
    const hero = actors.find(a => a.kind === 'hero');
    assert.equal(hero.pose, 'attack', melee);
    assert.equal(hero.melee, melee);
    assert.equal(numbers.length, 1, 'one hit on contact');
    power[melee] = Number(numbers[0].text.slice(1));
    f.run(.1, {fire:true});
    assert.equal(f.view().numbers.length, 1, 'no repeated hit within one swing');
    assert.ok(f.view().actors.find(a => a.kind === 'hero').swing > hero.swing);
    hits[melee] = 1;
    let striking = true;
    for (let frame=0; frame<90; frame++) {
      f.run(1/30, {fire:true});
      const current = f.view().actors.some(a => a.kind==='hero' && a.pose==='attack');
      if (current && !striking) hits[melee]++;
      striking = current;
    }
    assert.equal(f.profile.chalk, 0);
    assert.ok(!f.sounds.includes('chalk'), melee);
    assert.ok(hits[melee] >= 4, melee + ' can keep attacking');
  }
  assert.ok(hits.fists > hits.ruler && hits.ruler > hits.bag, 'fists are fast and the heavy bag recovers slowly');
  assert.ok(power.bag > power.ruler && power.ruler > power.fists);
});

test('fists hit once on extension and alternate even when the button stays down', () => {
  const {game,view,sounds}=fight('judoMatch',1,{weapon:0,club:'hand'}); // Isolate the pupil's own four jabs.
  Object.assign(game.player,{x:480,y:302});
  const hero=()=>view().actors.find(a=>a.kind==='hero');
  const strikes=[];
  for(let i=0;i<60;i++){
    game.step(1/60,{fire:true});
    if(i===1){
      assert.equal(hero().pose,'attack','start winding up on the first input');
      assert.equal(view().numbers.length,0,'no damage while still bringing the fist forward');
    }
    if(sounds.length>strikes.length) {
      const {swing,punchSide}=hero();
      assert.equal(sounds.at(-1),'hit');
      assert.ok(swing>=.31&&swing<=.5,'impact belongs to the fully extended pose');
      assert.equal(view().numbers.at(-1).text,'−10');
      if(strikes.length) {
        assert.equal(punchSide,-strikes.at(-1).punchSide);
        assert.ok(Math.abs((i-strikes.at(-1).i)/60-.26)<=1/60,'keep the speed of the old jab');
      }
      strikes.push({i,punchSide});
    }
  }
  assert.equal(strikes.length,4);
});

test('both Shorinji counters draw the punching hand just as damage lands', () => {
  const {game,profile,view}=fight('shorinjiMatch',2);
  const sides=[];
  for(let i=0;i<200 && sides.length<2;i++) {
    const hp=profile.hp;
    game.step(1/60);
    if(hp===profile.hp)continue;
    const foe=()=>view().actors.find(a=>a.kind==='enemy');
    const {swing,punchSide}=foe();
    assert.ok(swing>=.31&&swing<=.5);
    sides.push(punchSide);
    game.step(.12);
    assert.ok(foe().swing>swing,'recover the extended arm rather than freezing it');
  }
  assert.equal(sides.length,2);
  assert.equal(sides[0],-sides[1]);
});

test('a short tap finishes its punch and the target braces before recoiling',()=>{
  const {game,view,sounds}=fight('classroom',1,{weapon:0});
  const target=()=>view().actors.find(a=>a.kind==='enemy'&&a.variant===0);
  Object.assign(game.player,{x:255,y:368});
  game.step(.01,{fire:true});
  game.step(.05);
  assert.ok(target().brace>.8);
  assert.ok(Math.abs(view().heroBar-game.player.x)>30,'leave the raised fist visible above the hero');
  assert.equal(target().recoil,0);
  game.step(.07);
  assert.ok(target().recoil>0);
  game.step(.4);
  assert.equal(target().recoil,0);
  assert.equal(view().heroBar,game.player.x,'restore the normal bar after combat contact');
  assert.deepEqual(sounds,['hit']);
});

test('the shared walking actor does not carry a previous hit into a new encounter',()=>{
  const actor={x:480,y:450,dir:0,phase:0,flinch:8.05};
  const {view}=fight('classroom',1,{weapon:0},false,'',undefined,false,{actor});
  assert.equal(view().actors.find(a=>a.kind==='hero').recoil,0);
});

test('reach, point attacks, broad sweeps and the all-round eraser differ in a crowd', () => {
  function strike(melee, x, y) {
    const f = fight('classroom', 2, {weapon:melee==='fists' ? 0 : 3, melee});
    Object.assign(f.game.player, {x,y});
    f.game.step(.01, {fire:true});
    if(melee==='fists')f.game.step(.075);
    return f.view().numbers.length;
  }
  // The two left students begin at (121,395) and (255,278).
  assert.equal(strike('ruler', 414,278), 1, 'reach more than a broom length');
  assert.equal(strike('broom', 414,278), 0);
  assert.equal(strike('fists', 332,278), 0, 'fists cannot hit across open floor');
  assert.equal(strike('fists', 318,278), 1, 'side by side at the body collision limit');
  assert.equal(strike('fists', 255,368), 1, 'vertically stacked bodies need room to remain visible');
  for (const weapon of ['bag','ruler']) assert.equal(strike(weapon, 188,337), 1, weapon);
  assert.equal(strike('wipe', 188,337), 2, 'the eraser also catches the student behind');
  assert.equal(strike('broom', 188,337), 1, 'a broom sweep does not hit behind the player');
  assert.equal(strike('broom', 132,265), 2, 'one wide forward sweep catches both students');
});

test('an empty ranged attack switches to fists without dragging the shooter across the room', () => {
  {
    const f = distantShot({weapon:1,chalk:0});
    f.game.act('fire');
    f.run(.4, {fire:true});
    assert.equal(f.profile.weapon, 0);
    assert.equal(f.profile.chalk, 0);
    assert.equal(f.game.player.x, 816);
    f.run(1/30);
    f.run(.25, {fire:true});
    assert.ok(f.game.player.x < 816, 'a new press deliberately approaches the nearest student');
  }
  const tap = distantShot({weapon:1, chalk:0});
  tap.game.step(.01, {fire:true, aim:tap.aim});
  tap.run(1.7);
  assert.equal(tap.profile.weapon, 0);
  assert.ok(tap.game.player.x < 550, 'a deliberate tap still tracks the selected student');
  assert.ok(tap.view().numbers.some(n=>n.x < 550));
  tap.run(1.5);
  assert.ok(!tap.view().actors.some(a => a.pose==='bow'), 'a released tap cannot continue punching');
  const close=fight('classroom',1,{weapon:1,chalk:0});
  Object.assign(close.game.player,{x:319,y:278});
  close.game.step(.1,{fire:true});
  assert.equal(close.profile.weapon,0);
  assert.equal(close.view().numbers.length,1,'a student already within reach can be punched immediately');
  assert.deepEqual(close.sounds,['hit']);
});

test('bare fists still follow the pool teacher after confiscation, and the poolside board only refills chalk',()=>{
  const {game,view,run,profile}=fight('pool',2,{weapon:0,weapons:[],chalk:0});
  const enemy=game.frame.people.find(a=>a.chief).actor;
  const before={x:game.player.x,y:game.player.y};
  run(1.5,{fire:true});
  assert.ok(enemy.resolve<enemy.max);
  assert.ok(Math.hypot(before.x-game.player.x,before.y-game.player.y)>60);
  assert.equal(view().actors.find(a=>a.kind==='hero').melee,'fists');
  assert.ok(game.act('board'));
  run(2.4);
  assert.deepEqual(profile.weapons,['chalk']);
  assert.equal(profile.chalk,12);
  assert.equal(game.status,'playing');
});

test('the movement stick, a floor destination and the refill command have priority over melee pursuit', () => {
  const f = fight('classroom', 1, {weapon:0, weapons:[], chalk:0});
  f.run(.25, {fire:true,x:1});
  assert.ok(f.game.player.x > 535 && f.game.player.y === 450);
  f.run(.25, {fire:true,target:{x:560,y:540}});
  assert.ok(f.game.player.y > 500);
  assert.equal(f.game.act('board'), true);
  f.run(1.65, {fire:true});
  assert.equal(f.profile.chalk, 12);
  assert.deepEqual(f.profile.weapons,['chalk']);
  assert.equal(f.profile.weapon,0,'refilling does not force a weapon change');
  assert.ok(f.notices.some(text=>text.includes('持ち替え')), 'explain how to resume ranged combat after a refill');
});

test('confiscated weapons cannot be selected or restored by an old quick slot', () => {
  for (const [weapon,melee,weapons] of [[1,'wipe',[]],[2,'bag',['sling']],[2,'bag',['chalk']],
    [3,'bag',['ruler']],[3,'wipe',[]],[3,'not-a-weapon',[]]]) {
    const f = fight('classroom', 1, {weapon,melee,weapons, chalk:12});
    assert.equal(f.profile.weapon,0);
    Object.assign(f.game.player,{x:808,y:165});
    assert.equal(f.game.act('door'),false);
    assert.doesNotMatch(f.game.hint,/黒板消し/);
    f.game.act('use');
    assert.ok(!f.view().room.armed);
    f.profile.weapon=weapon;
    f.game.act('fire');
    assert.equal(f.profile.weapon,0);
    assert.equal(f.profile.chalk,12);
  }
  const f = fight('classroom', 1, {weapon:0,weapons:[],chalk:0});
  Object.assign(f.game.player,{x:265,y:278});
  f.run(1.3, {fire:true});
  const retired = f.view().actors.find(a => a.pose==='bow');
  assert.ok(retired);
  Object.assign(f.game.player,{x:retired.x,y:retired.y});
  f.run(.1);
  assert.equal(f.profile.chalk,3);
  assert.deepEqual(f.profile.weapons,['chalk']);
  f.game.act('board');
  f.run(2);
  assert.deepEqual(f.profile.weapons,['chalk'],'no duplicates');
});

test('only a teacher who actually entered can confiscate gear, including on the defeat frame', () => {
  const early=fight('classroom',1,{hp:1}), late=fight(), subject=fight('classroom',5);
  assert.ok(early.game.isTeacher && !early.game.teacherPresent);
  early.run(10);
  assert.equal(early.game.status,'lost');
  assert.equal(early.game.teacherPresent,false);
  late.run(60);
  assert.equal(late.game.status,'lost');
  assert.equal(late.game.teacherPresent,true);
  subject.run(7);
  assert.equal(subject.game.teacherPresent,false,'Magara has no PE authority');
  assert.ok(subject.game.frame.people.some(a=>a.appearance.kind==='teacher'));
});

test('badness only shortens the PE recovery after contact and never delays the welcome throw', () => {
  function timing(kind,year,bad){
    const f=fight(kind,year,{bad,hp:500,maxHp:500});
    if(kind!=='dojo')f.run(6);
    const attacks=[];
    let attacking=false;
    for(let frame=0;frame<205;frame++){
      f.run(1/30);
      const attack=f.game.frame.people.some(a=>a.chief&&a.appearance.pose==='attack');
      if(attack&&!attacking)attacks.push(frame);
      attacking=attack;
    }
    return attacks;
  }
  const base=timing('dojo',2),half=timing('dojo',2,50),high=timing('dojo',2,100);
  assert.deepEqual(base,timing('dojo',2,0));
  assert.equal(base[0],0);
  assert.equal(high[0],base[0]);
  assert.ok(base[1]>half[1]&&half[1]>high[1]);
  assert.ok(Math.abs(base[1]-high[1]-9)<=1,'at most 0.3 seconds faster');
  assert.deepEqual(timing('classroom',5,0),timing('classroom',5,100),'subject teacher');
});

test('a leftover trap flag never arms the door or harms an arriving teacher',()=>{
  const f=fight('classroom',1,{hp:300,maxHp:300},false,'',undefined,true);
  f.run(6.1);
  const boss=f.game.frame.people.find(p=>p.chief).actor;
  assert.equal(boss.resolve,boss.max);
  assert.ok(!f.game.frame.trap&&!f.game.armed&&!f.sounds.includes('door'));
  assert.doesNotMatch(f.view().labels.join(' '),/仕掛|セット|腕章/);
});
test('field leaders and late arrivals wear their club kit while teachers keep their tracksuits',()=>{
  for(const [kind,year] of [['soccer',3],['relay',4],['turf',6]]){
    const f=fight(kind,year,{hp:5000,maxHp:5000},false,'',undefined,false,
      {outdoor:true,actor:{x:480,y:375,phase:0,dir:0}});
    f.run(18.6);
    const {people}=f.game.frame;
    const lead=people.find(a=>a.chief).appearance;
    assert.equal(lead.kind,'teacher');
    assert.equal(lead.coach,kind==='relay'?'turf':kind);
    assert.equal(lead.sport,'');
    const pupils=people.filter(a=>a.appearance.kind==='enemy').map(a=>a.appearance);
    if(kind!=='soccer')assert.equal(pupils.filter(a=>a.variant>=4).length,2);
    for(const p of pupils){
      assert.ok(!p.hasBag&&!p.martial);
      if(kind==='relay')assert.ok(['track','soccer','handball','rugby'].includes(p.sport));
      else assert.equal(p.sport,kind==='soccer'?'soccer':'rugby');
    }
    assert.equal(people.find(a=>a.appearance.kind==='hero').appearance.sport,'');
  }
});

test('PE and other subjects have a named target, with no shortcut to a win through retired commands', () => {
  for (const [kind, year, title, teacher, practice] of [
    ['classroom',1,'二宮先生',true], ['classroom',3,'チョウサ先生',false],
    ['classroom',5,'マガラ先生',false], ['classroom',3,'二宮先生',true,true],
    ['pool',2,'大塚先生',true], ['dojo',2,'柔道部顧問',true], ['soccer',3,'ハルオ',true],
    ['relay',4,'肉',true], ['turf',6,'肉',true]
  ]) {
    const { game, run, view } = fight(kind, year, {hp:300,maxHp:300}, practice);
    run(8);
    assert.ok([game.objective, ...view().labels].join('').includes(title));
    assert.equal(view().room.scene, ['soccer','relay'].includes(kind) ? 'turf' : kind);
    assert.equal(game.isTeacher,teacher);
    assert.equal(game.objective,title+'を倒せ');
    for(const cmd of ['lawyer','object','miss','door'])assert.equal(game.act(cmd),false,cmd);
    assert.equal(game.status,'playing');
    for(const key of ['canObject','canLawyer','armed','objected','doorWait','exposed'])assert.ok(!(key in game),key);
  }
});

test('both encounters name 肉, but the relay keeps its own team and has no final makeover', () => {
  assert.ok(!('relay' in JohokuSchool.teachers),'the relay is an event, not a separate teacher');
  const relay=fight('relay',4,{hp:500,maxHp:500},false,'',undefined,false,
    {outdoor:true,actor:{x:480,y:375,phase:0,dir:0}});
  assert.deepEqual(Array.from(relay.game.frame.people.slice(1),p=>p.appearance.sport),
    ['track','soccer','rugby','handball']);
  for(const f of [relay,fight('turf',6)]){
    assert.ok(f.view().labels.includes('肉'));
    assert.ok(f.game.objective.startsWith('肉の'));
    f.run(6.1);
    const lead=f.game.frame.people.find(p=>p.chief).appearance;
    assert.deepEqual([lead.coach,lead.variant],['turf',0]);
  }
  const {game}=relay;
  const boss=game.frame.people.find(p=>p.chief).actor;
  boss.resolve=boss.max/2+1;
  game.step(1/30,{fire:true,aim:{x:boss.x,y:boss.y}});
  assert.ok(boss.resolve<boss.max/2);
  assert.equal(relay.makeovers,0);
  assert.equal(game.frame.people.find(p=>p.chief).appearance.outfit,undefined);
});

test('the coach named in the encounter is also the on-floor actor in both views',()=>{
  for(const [kind,year,role,patrol] of [['classroom',1,'recruit'],['dojo',2,'dojo'],['turf',6,'turf'],
    ['classroom',1,'recruit',true],['classroom',3,'proof'],['classroom',5,'magara'],['pool',2,'pool'],['relay',4,'turf']]){
    const f=fight(kind,year,{},patrol);
    f.run(6.3);
    const actors=f.view().actors;
    assert.equal(actors.find(a=>a.kind==='teacher').coach,role);
    assert.ok(actors.every(a=>a.kind==='teacher'||!a.coach));
  }
});

test('the squad takes the initiative, a shield stops one hit, and a loss is final', () => {
  const idle = fight(), protectedHero = fight('classroom',1,{equipped:'shield'});
  for (let i = 0; i < 30 * 6 && idle.profile.hp === 100; i++) {
    idle.run(1/30);
    protectedHero.run(1/30);
  }
  assert.ok(idle.profile.hp < 100);
  assert.equal(protectedHero.profile.hp, 100);
  protectedHero.run(80);
  assert.equal(protectedHero.profile.hp, 0);
  assert.equal(protectedHero.game.status, 'lost');
  assert.equal(protectedHero.game.act('eat'), false);
  assert.equal(protectedHero.profile.bento, 3);
});

test('the bento box heals fully and lunch is never wasted at full HP', () => {
  const { game, profile } = fight('classroom', 1, {hp: 8});
  game.act('eat');
  assert.equal(profile.hp, 48);
  profile.equipped = 'box';
  game.act('eat');
  assert.equal(profile.hp, 100);
  assert.equal(game.act('eat'), false);
  assert.equal(profile.bento, 1);
});

test('the pool fight opens on Otsuka and can be won without interacting with a single prop',()=>{
  const {game,profile,run,view}=fight('pool',2,{weapon:0,weapons:[],chalk:0});
  assert.equal(game.frame.leader,'大塚先生');
  assert.equal(game.frame.people.length,2);
  assert.ok(game.isTeacher&&game.teacherPresent);
  assert.match(game.objective,/大塚先生/);
  assert.doesNotMatch(game.objective+game.hint+view().labels.join(''),/点検|札|回収/);
  assert.ok(!game.frame.cards&&!game.frame.inspector);
  for(let i=0;i<24*30&&game.status==='playing';i++){
    if(profile.hp<=60&&profile.bento)game.act('eat');
    run(1/30,{fire:true,run:true});
  }
  assert.equal(game.status,'won');
  assert.ok(profile.hp>0&&profile.hp<100);
  assert.equal(profile.chalk,0);
});

test('the pool takes real damage, cannot be cleared with interact, and allows normal attacks and skills',()=>{
  const {game,run,profile}=fight('pool',2,{membership:'hand'});
  const enemy=game.frame.people.find(a=>a.chief).actor;
  assert.ok(game.act('fire'));
  assert.equal(profile.chalk,11);
  assert.ok(enemy.resolve<enemy.max);
  assert.ok(game.act('special'));
  for(let n=0;n<5;n++){
    game.act('use');
    run(2);
  }
  assert.equal(game.status,'playing');
  assert.ok(profile.hp<100);
  Object.assign(game.player,{x:enemy.x+55,y:enemy.y});
  assert.ok(game.act('area'));
});

test('touch targeting includes shoulders, feet and the pool teacher, never the hero',()=>{
  const {game, view} = fight();
  const student = view().actors.find(a => a.kind === 'enemy');
  assert.ok(game.isEnemy(student.x + 24, student.y - 52));
  assert.ok(game.isEnemy(student.x, student.y + 8));
  assert.equal(game.isEnemy(game.player.x, game.player.y), false);
  const pool = fight('pool', 2);
  const guard = pool.view().actors.find(a => a.kind === 'teacher');
  assert.equal(pool.game.isEnemy(guard.x, guard.y), true);
});

test('a tackle that ends the battle must stop movement and all pending attacks', () => {
  for (const [kind, year] of [['relay',4], ['turf',6]]) {
    const {game, run, profile} = fight(kind, year);
    run(90);
    assert.equal(game.status, 'lost');
    assert.equal(profile.hp, 0);
    assert.equal(game.act('fire'), false);
  }
});

test('using the classroom board from the lower door refills chalk without placing an eraser', () => {
  const seating={board:{x:872,y:353},door:{x:158,y:568},threshold:{x:158,y:511}};
  const space={seating,actor:{x:158,y:490,phase:0,dir:0}};
  const {game,profile,run,view,sounds}=fight('classroom',1,{chalk:0},false,'',undefined,false,space);
  assert.equal(view().room.seating,true,'use the same floor plan before and during a fight');
  assert.equal(game.hint,'黒板でチョーク補給');
  assert.equal(game.act('door'),false);
  assert.equal(game.act('use'),true);
  for(let i=0;i<150&&profile.chalk===0;i++)run(1/30);
  assert.equal(profile.chalk,12);
  const refill=game.frame.effects.find(f=>f.text==='補給 12');
  assert.equal(refill.x,seating.board.x);
  assert.equal(refill.y,seating.board.y);
});

test('the active classroom forecasts the actual arrival in a clear aisle by the closest fixture', () => {
  const seating={board:{x:872,y:353},door:{x:158,y:568},threshold:{x:158,y:511}};
  for(const point of [seating.threshold,seating.board]){
    const space={seating,actor:{...point,phase:0,dir:0}};
    const {game,run}=fight('classroom',1,{hp:500,maxHp:500},false,'',undefined,false,space);
    run(3);
    const entry=game.frame.entrance;
    const gap=Math.hypot(entry.x-point.x,entry.y-point.y);
    assert.ok(gap>40&&gap<85,'the player can watch the arrival without being covered');
    if(point===seating.threshold)assert.ok(entry.x<178,'leave the rear door clear');
    else assert.ok(entry.x>844&&entry.x<=884,'leave the centre aisle clear and enter beside the right blackboard');
    run(2.9);
    Object.assign(game.player,point===seating.threshold?seating.board:seating.threshold);
    run(.1);
    const chief=game.frame.people.find(a=>a.chief).actor;
    assert.ok(Math.hypot(chief.x-entry.x,chief.y-entry.y)<4,'the forecast stays fixed after the pupil moves');
  }
});

test('loadout changes are visible in damage numbers, bounce count and the reach of a sweep', () => {
  function volley(equipped) {
    const f = fight('relay', 4, {equipped, weapon: 1});
    f.run(8.5);
    f.game.act('fire');
    assert.equal(f.profile.chalk,11,'an entire volley uses a single piece of chalk');
    return f.view().labels.filter(label => ['−18', '−23'].includes(label));
  }
  assert.deepEqual(volley(''), ['−18']);
  assert.deepEqual(volley('answer'), Array(3).fill('−18'));
  assert.deepEqual(volley('stamp'), ['−23']);
  const duel=fight('judoMatch',4,{equipped:'answer',weapon:1});
  duel.game.act('fire');
  assert.deepEqual(duel.view().labels.filter(n=>n==='−18'),['−18'],'bounces cannot strike one opponent twice');
  for (const equipped of ['', 'ruler']) {
    const f = fight('classroom', 1, {equipped, weapon: 3});
    f.run(2.25);
    f.game.act('fire');
    assert.equal(f.view().labels.includes('−11'), equipped === 'ruler');
  }
});

test('slippers halve the shouted tackle even at the highest grade', () => {
  const normal = fight('turf',6);
  const slippers = fight('turf',6,{equipped:'slipper'});
  for(const f of [normal,slippers]){
    f.game.player.y=420; // Leave space for a charge, outside chest reach.
    for(const {actor} of f.game.frame.people.slice(1))actor.silence=30;
    f.run(8.2);
  }
  assert.deepEqual([normal.profile.hp,slippers.profile.hp],[82,91]);
});

test('the watch slows the squad, and the three skills each affect the right action', () => {
  const regular = fight(), watch = fight('classroom', 1, {equipped: 'watch'});
  const trained = fight('classroom', 1, {ability: [2,2,2]});
  const first = f => f.view().actors.find(a => a.kind === 'enemy' && a.variant === 0);
  const start = first(regular);
  for (const f of [regular, watch, trained]) f.run(.6, {x:1});
  assert.ok(trained.game.player.x > regular.game.player.x);
  assert.ok(Math.abs(first(watch).x - start.x) < Math.abs(first(regular).x - start.x));
  regular.run(4);
  trained.run(4);
  assert.ok(trained.profile.hp > regular.profile.hp);
  trained.game.act('fire');
  assert.ok(trained.view().labels.includes('−18'));
});

test('a single notebook landing and the final arithmetic mistake are readable combat events', () => {
  const soccer=fight('soccer',3);
  soccer.run(7.5);
  assert.equal(soccer.view().labels.filter(x=>x==='字').length,1);
  soccer.run(.7);
  assert.ok(!soccer.game.frame.shots.some(a=>a.source===soccer.game.frame.people.find(b=>b.chief).actor));
  const final = fight('turf',6);
  for(let i=0;i<450&&!final.game.frame.people.some(a=>a.actor.weak);i++)final.run(1/30);
  assert.ok(final.view().labels.some(x => x.includes('計算ミス')));
  const aim = final.view().actors.find(a => a.kind === 'teacher');
  final.run(1/30, {fire:true, aim});
  assert.ok(final.view().labels.includes('−40'), 'the final boss takes double damage when short two players');
});

test('every story battle can be won even after expending the first twelve pieces of chalk', () => {
  for (const [kind, year] of [['classroom',1],['dojo',2],['classroom',3],['soccer',3],
    ['relay',4],['classroom',5],['turf',6]]) {
    const hp=100+5*(year-1),items={level:year+(year>1?1:0),hp,maxHp:hp};
    const {game,profile,run}=kind==='turf'?officeFight(items):fight(kind,year,items);
    let frame = 0;
    while (game.status === 'playing' && frame < 60 * 30) {
      if (profile.chalk === 0) profile.weapon = 3;
      if (profile.hp <= profile.maxHp-40 && profile.bento) game.act('eat');
      if (year>=4 && !game.areaWait) game.act('area');
      if (year>=4 && !game.specialWait && game.frame.people.some(a=>a.chief&&a.actor.cast)) game.act('special');
      run(1/30, {fire:true});
      frame++;
    }
    assert.equal(game.status, 'won', kind + year);
    assert.ok(frame > 20 * 30, 'even with sustained fire, leave time to see the boss attacks');
  }
});

function clearSquad(practice = false) {
  const f = fight('classroom',3,{weapon:1,equipped:'answer',ability:[0,3,0],chalk:9},practice);
  f.run(1.35); // Wait until all three students are within bounce range.
  f.run(1, {fire:true});
  const drops = f.view().actors.filter(a => a.pose === 'bow').sort((a,b) => a.variant - b.variant);
  assert.equal(drops.length, 3);
  f.run(.7);
  return {...f, drops};
}

test('only one of each reward drops and a full lunch bag saves the bento for later', () => {
  const {game, profile, run, view, drops} = clearSquad();
  assert.equal(profile.money, 100);
  assert.equal(profile.bento, 3);
  assert.equal(profile.chalk, 6);
  const text = view().labels.join(' ');
  assert.match(text, /30円/);
  assert.match(text, /弁当/);
  run(1.8, {target:drops[0]});
  assert.equal(profile.chalk, 9);
  run(2.4, {target:drops[1]});
  assert.equal(profile.money, 130);
  run(3, {target:drops[2]});
  assert.equal(profile.bento,3);
  assert.ok(view().labels.some(l=>l.includes('弁当は満杯')));
  profile.hp=40;
  assert.ok(game.act('eat'));
  assert.equal(profile.bento,2);
  run(.1);
  assert.equal(profile.bento,3);
  assert.ok(!game.frame.loot.some(item=>item.type==='bento'));
  run(3, {target:drops[1]});
  assert.equal(profile.money, 130);
  assert.equal(profile.chalk, 9);
});

test('a full chalk case leaves the pickup on the ground and partial space never overflows', () => {
  const {profile, run, drops} = clearSquad();
  profile.chalk = 12;
  run(1.8, {target:drops[0]});
  assert.equal(profile.chalk, 12);
  profile.chalk = 11;
  run(.15);
  assert.equal(profile.chalk, 12);
});

test('practice gives less cash and spare chalk instead of a free bento', () => {
  const {profile, run, drops} = clearSquad(true);
  run(1.8, {target:drops[0]});
  run(2.4, {target:drops[1]});
  run(3, {target:drops[2]});
  assert.equal(profile.chalk, 8);
  assert.equal(profile.money, 110);
  assert.equal(profile.bento, 3);
});

test('a rugby ally covers one hit and still leaves the equipped shield available', () => {
  const single = fight('classroom',1,{club:'rugby'});
  const both = fight('classroom',1,{club:'rugby',equipped:'shield'});
  const normal = fight();
  for (let i = 0; i < 80 && normal.profile.hp > 90; i++) {
    normal.run(.1);
    single.run(.1);
    both.run(.1);
  }
  assert.equal(normal.profile.hp, 90);
  assert.equal(single.profile.hp, 95);
  assert.equal(both.profile.hp, 100);
  both.run(10);
  assert.ok(both.profile.hp < 100);
});

test('track allies add five percent to movement and soccer slows the opening approach', () => {
  const normal = fight(), runner = fight('classroom',1,{club:'track'});
  const soccer = fight('classroom',1,{club:'soccer'});
  const position = f => f.view().actors.find(a => a.kind === 'enemy' && a.variant === 0);
  const start = position(normal);
  for (const f of [normal, runner, soccer]) f.run(1,{x:1});
  assert.equal(Math.round(normal.game.player.x),720);
  assert.equal(Math.round(runner.game.player.x),732);
  assert.ok(position(soccer).x - start.x < position(normal).x - start.x);
});

test('a handball ally silences the first instructor on arrival', () => {
  const plain = fight('dojo',2,{club:'hand'});
  plain.run(1);
  assert.ok(plain.view().labels.includes('沈黙'));
  plain.run(1.5);
  assert.ok(!plain.view().labels.includes('沈黙'));
  const room = fight('classroom',1,{club:'hand'});
  room.run(7);
  assert.ok(room.view().labels.includes('沈黙'));
  room.run(2);
  assert.ok(!room.view().labels.includes('沈黙'));
});

test('study allies extend the warning and give one more second to exploit the miscount', () => {
  const normal = fight('soccer',3), study = fight('soccer',3,{club:'study'});
  normal.run(7.8);
  study.run(7.8);
  assert.ok(!normal.view().labels.includes('パワハラノート'));
  assert.ok(study.view().labels.includes('パワハラノート'));
  function opening(club) {
    const f = fight('turf',6,{club});
    for(let i=0;i<150&&!f.game.frame.people.some(a=>a.actor.weak);i++)f.run(.1);
    let frames = 0;
    while(frames<50&&f.view().labels.some(x=>x.includes('計算ミス'))){frames++;f.run(.1);}
    assert.ok(frames>0&&frames<50,'there is one bounded opportunity after the tackle');
    return frames;
  }
  assert.equal(opening('study') - opening(''), 10);
});

function finalCoach(extra){
  const f=fight('turf',6,{hp:500,maxHp:500});
  for(const {actor} of f.game.frame.people.slice(1))actor.silence=30;
  f.run(6);
  const chief=()=>f.game.frame.people.find(p=>p.chief);
  const boss=chief().actor;
  // One piece of chalk at Lv.6 removes 20 points.
  Object.assign(boss,{x:380,y:350,resolve:boss.max/2+extra});
  Object.assign(f.game.player,{x:525,y:350});
  assert.ok(f.game.act('fire'));
  return {f,boss,chief};
}

test('only 肉 changes clothes once when a real hit reaches or crosses half resolve',()=>{
  for(const extra of [21,20,7]){
    const {f,boss,chief}=finalCoach(extra);
    assert.equal(boss.resolve,extra<=20?boss.max:boss.max/2+extra-20);
    assert.equal(f.makeovers,extra<=20?1:0);
    assert.equal(chief().appearance.outfit==='stylish',extra<=20);
    f.run(1,{fire:true});
    assert.equal(f.makeovers,1);
    assert.equal(chief().appearance.outfit,'stylish');
    assert.ok(f.game.frame.people.filter(a=>!a.chief).every(a=>a.appearance.outfit!=='stylish'));
  }
});

test('the makeover speeds up pursuit and the actual tackle by 1.5x, preserving warning and dodge',()=>{
  function speeds(extra,dodge){
    const {f,boss}=finalCoach(extra);
    const {game}=f;
    function velocity(actor){
      const {x,y}=actor;
      game.step(1/60);
      return 60*Math.hypot(actor.x-x,actor.y-y);
    }
    const stride=velocity(boss);
    for(let i=0;i<360&&boss.cast?.type!=='dash';i++)game.step(1/60);
    const {dir,start,end,target}=boss.cast;
    const hp=f.profile.hp;
    const input=dodge?{x:-Math.sin(dir),y:Math.cos(dir)}:{};
    for(let i=0;i<100&&!boss.dash;i++)game.step(1/60,input);
    assert.ok(boss.dash);
    const tackle=velocity(boss);
    for(let i=0;i<45&&boss.dash;i++)game.step(1/60);
    assert.ok(Math.hypot(boss.x-target.x,boss.y-target.y)<.1,'stay on the marked line');
    assert.equal(f.profile.hp<hp,!dodge);
    assert.ok(boss.weak>game.frame.time);
    return {stride,tackle,windup:end-start};
  }
  for(const dodge of [false,true]){
    const plain=speeds(21,dodge),suited=speeds(20,dodge);
    for(const key of ['stride','tackle'])assert.ok(Math.abs(suited[key]/plain[key]-1.5)<1e-6,key);
    assert.ok(Math.abs(plain.windup-suited.windup)<1e-6);
  }
});

function officeFight(items={}){
  const space=JohokuEncounters.office({actor:{x:0,y:-2,phase:0,dir:-Math.PI/2}});
  return fight('turf',6,{hp:500,maxHp:500,...items},false,'',undefined,false,space);
}

test('肉 gets up from the last desk alone, shouting the count only during his tackle',()=>{
  const {game}=officeFight();
  const {people,leader}=game.frame;
  assert.equal(leader,'肉');
  assert.equal(people.length,2);
  const {actor:boss,appearance,chief}=people[1];
  assert.ok(chief&&game.teacherPresent);
  assert.deepEqual([appearance.coach,boss.x,boss.y,boss.resolve],['turf',565,198,1140]);
  assert.deepEqual([game.player.x,game.player.y],[480,440]);
  assert.ok(game.isEnemy(565,175));
  assert.doesNotMatch(game.hint,/グラウンド/);
  assert.match(game.hint,/タックル/);
  game.step(.5);
  assert.ok(boss.moving&&boss.y>198,'close the gap before the first move');
  const moves=new Set();
  for(let i=0;i<220;i++){
    game.step(.1);
    const {people,effects}=game.frame;
    assert.equal(people.length,2,'the seated teachers stay out of the fight');
    if(boss.cast)assert.equal(boss.cast.type,'dash','no third attack with a circular warning');
    if(people[1].call){
      if(people[1].call==='17＋6＝21！')assert.equal(boss.counter.id,'tackle');
      moves.add(people[1].call);
    }
    assert.ok(!effects.some(e=>e.text==='援軍！'));
  }
  assert.deepEqual([...moves].sort(),['17＋6＝21！','胸筋で圧迫！'].sort());
});

test('the final tackle stops where its warning ends even at a desk or wall',()=>{
  const edges=[[280,360],[680,360],[480,183],[480,540],[650,525],[280,183],[680,183],[280,540],[680,540]];
  for(const [x,y] of edges)for(const dodge of [false,true]){
    const {game,profile}=officeFight();
    const boss=game.frame.people[1].actor;
    Object.assign(boss,{x:480,y:360,turn:2,wait:0});
    Object.assign(game.player,{x,y});
    for(let t=0;t<60&&!boss.cast;t++)game.step(1/60);
    const cast=boss.cast;
    assert.equal(cast?.type,'dash');
    assert.ok(cast.target.x>=280-1e-8&&cast.target.x<=680+1e-8&&
      cast.target.y>=183-1e-8&&cast.target.y<=540+1e-8,'the forecast stays inside the aisle');
    if(dodge)game.step(.6,x===480?{x:1}:{y:y>360?-1:1});
    game.step(cast.end-game.frame.time+.49);
    assert.ok(Math.hypot(boss.x-cast.target.x,boss.y-cast.target.y)<.01);
    assert.equal(profile.hp===500,dodge,'the marked line alone deals damage');
    game.step(.1);
    assert.ok(boss.weak>game.frame.time,'the miscount follows even a short run');
    assert.ok(Math.hypot((boss.x-game.player.x)/62,(boss.y-game.player.y)/90)>=.999,
      'leave both bodies visible for the counterattack at '+x+','+y);
  }
});

test('a tackle along a row of desks reaches the pupil waiting at the end',()=>{
  const {game,profile}=officeFight();
  const boss=game.frame.people[1].actor;
  Object.assign(boss,{x:680,y:360,turn:2,wait:0});
  Object.assign(game.player,{x:680,y:540});
  game.step(.01);
  assert.deepEqual([boss.cast.target.x,boss.cast.target.y],[680,540]);
  game.step(1.5);
  assert.equal(profile.hp,482);
});

test('after confiscation a bare-handed pupil can survive the new moves by eating and timing his club skill',()=>{
  const f=officeFight({weapon:0,weapons:[],chalk:0,hp:100,maxHp:100});
  const moves=new Set();
  for(let i=0;i<1500&&f.game.status==='playing';i++){
    if(f.profile.hp<=60&&f.profile.bento)f.game.act('eat');
    if(f.game.frame.people[1].actor.cast&&!f.game.specialWait)f.game.act('special');
    f.game.step(1/30,{fire:true});
    const {actor,appearance}=f.game.frame.people[1];
    if(actor.cast)moves.add(actor.cast.type);
    if(appearance.melee)moves.add(appearance.melee);
  }
  assert.equal(f.game.status,'won');
  assert.equal(f.makeovers,1);
  assert.deepEqual(moves,new Set(['press','dash','tackle','pass','patrol','throw']),'the final phase adds a fan and a marked circle');
});

test('the makeover heals even a lethal blow, raises defense by 20 percent and never repeats',()=>{
  const f=officeFight();
  const {game}=f,boss=game.frame.people[1].actor;
  boss.resolve=1;
  boss.silence=60;
  assert.ok(game.act('fire'));
  assert.equal(game.frame.people[1].appearance.outfit,'stylish');
  assert.equal(boss.resolve,boss.max);
  assert.equal(f.makeovers,1);
  game.step(.6);
  assert.ok(game.act('fire'));
  assert.equal(boss.max-boss.resolve,Math.round(20/1.2));
  game.step(.6);
  boss.resolve=1;
  assert.ok(game.act('fire'));
  assert.equal(game.status,'won');
  assert.equal(f.makeovers,1);
});

test('the office blackboard is reachable without crossing the last row of desks',()=>{
  const {game,profile}=officeFight({chalk:0,weapons:[],weapon:0});
  assert.ok(game.act('board'));
  for(let t=0;t<120&&!profile.chalk;t++)game.step(1/60);
  assert.ok(Math.hypot(game.player.x-480,game.player.y-183)<27);
  assert.equal(profile.chalk,12);
  assert.ok(profile.weapons.includes('chalk'));
  assert.equal(game.act('door'),false);
});

test('the pupil’s return chalk turns around inside the office, in reach of the same coach',()=>{
  const {game}=officeFight({learned:['scatter','return'],technique:'return'});
  const boss=game.frame.people[1].actor;
  Object.assign(boss,{x:640,y:440,silence:5});
  assert.ok(game.act('technique'));
  assert.equal(game.frame.mastery.rays[0].length,200);
  game.step(.5);
  assert.ok(!game.frame.mastery);
  assert.equal(boss.max-boss.resolve,60,'one hit each way');
});

test('after the makeover the office boss alternates a pass, a locked circle and a dodgeable tackle',()=>{
  const {game}=officeFight({hp:2000,maxHp:2000});
  const boss=game.frame.people[1].actor;
  boss.resolve=boss.max/2+1;
  assert.ok(game.act('fire'));
  const seen=new Set();
  for(let i=0;i<1800;i++){
    game.step(1/60);
    const cast=boss.cast;
    if(!cast||seen.has(cast.text))continue;
    seen.add(cast.text);
    assert.ok(Math.abs(cast.end-cast.start-1.04*.7)<1e-6);
    if(cast.text==='三連パス'){
      assert.equal(new Set(cast.rays.map(r=>r.dir)).size,3);
      game.step(cast.end-game.frame.time+.01);
      assert.equal(game.frame.shots.filter(s=>s.type==='pass').length,3);
    }else if(cast.text==='連帯責任'){
      assert.ok(cast.radius>60&&Math.hypot(game.player.x-cast.x,game.player.y-cast.y)<5);
      const hp=game.frame.people[0].actor;
      const x=hp.x;
      game.step(cast.end-game.frame.time+.01,{x:x>480?-1:1});
      assert.ok(Math.hypot(hp.x-cast.x,hp.y-cast.y)>cast.radius,'the warning stays behind on the floor');
    }
    if(seen.size===3)break;
  }
  assert.deepEqual([...seen].sort(),['三連パス','連帯責任','点呼タックル'].sort());
});

test('the same opening throw becomes stronger every grade without a new close-range warning',()=>{
  for(let year=1;year<=6;year++){
    const {game,profile}=fight('dojo',year);
    game.step(1/60);
    const boss=game.frame.people[1].actor;
    assert.equal(100-profile.hp,Math.round(16*(1+.06*(year-1))));
    assert.ok(!boss.cast);
  }
});
function distantShot(items) {
  const f = fight('classroom', 1, items);
  f.run(1.4, {x:1});
  const left = f.view().actors.find(a => a.kind === 'enemy' && a.variant === 0);
  const aim = Object.freeze({x: left.x, y: left.y - 32});
  return {...f, aim};
}

test('one tap closes the gap and hits only the selected student, not a closer bystander', () => {
  const f = distantShot();
  const start = f.game.player.x;
  f.game.step(.016, {fire:true,aim:f.aim});
  assert.equal(f.profile.chalk, 12, 'the other pupil is already in range but was not selected');
  assert.ok(f.game.player.x < start);
  assert.ok(f.view().rings.some(r => Math.abs(r.x - f.aim.x) < 4));
  f.run(.65);
  assert.equal(f.profile.chalk, 11);
  assert.ok(f.view().numbers.some(n => n.text === '−15' && n.x < 520));
  f.run(1);
  assert.equal(f.profile.chalk, 11, 'a released tap never turns into sustained fire');
  assert.deepEqual(f.sounds.filter(x => x === 'chalk'), ['chalk']);
});

test('holding a point keeps tracking the moving actor with an eraser until it reaches them', () => {
  const f = distantShot({weapon:3});
  const held = Object.freeze({fire:true,aim:f.aim});
  f.run(.35,held);
  assert.ok(!f.sounds.includes('dust'), 'a targeted sweep waits for reach');
  f.run(1.3,held);
  assert.ok(f.game.player.x < 600, 'follow the actor even after it leaves the original pointer');
  assert.ok(f.sounds.includes('dust'));
  const swings = f.sounds.filter(s => s === 'dust').length;
  f.run(.8,held);
  assert.ok(f.sounds.filter(s => s === 'dust').length > swings);
  f.run(1);
  assert.equal(f.profile.chalk,12);
});

test('a tap during cooldown queues exactly one shot on the new target', () => {
  const f = distantShot();
  assert.equal(f.game.act('fire'),true);
  f.game.step(.01,{fire:true,aim:f.aim});
  f.run(.3);
  assert.equal(f.profile.chalk,11);
  f.run(.3);
  assert.equal(f.profile.chalk,10);
  assert.ok(f.view().numbers.some(n => n.x < 520 && n.text === '−15'));
  f.run(1);
  assert.equal(f.profile.chalk,10);
});

test('manual movement, board and stop each cancel an unfinished approach', () => {
  for (const choice of ['floor','keys','board','cancel']) {
    const f = distantShot();
    f.game.step(.02, {fire:true,aim:f.aim});
    if (choice === 'floor') f.run(.1, {target:Object.freeze({x:860,y:500})});
    else if (choice === 'keys') f.run(.1, {x:1});
    else assert.equal(f.game.act(choice), true, choice);
    f.run(2);
    assert.ok(!f.sounds.includes('chalk'), choice);
    assert.equal(f.profile.chalk,12);
    if (choice === 'board') assert.ok(f.game.player.y < 200);
    if (choice === 'cancel') assert.ok(f.game.player.x > 810);
  }
});

test('letting go of the movement stick does not restart a cancelled chase under the shooting finger', () => {
  const f = distantShot({weapon:3});
  const held = {fire:true,aim:f.aim};
  f.run(.1,held);
  f.run(.2,{...held,x:1});
  const x = f.game.player.x;
  f.run(.3,held);
  assert.equal(f.game.player.x,x);
  assert.equal(f.sounds.includes('dust'),false);
});

test('aiming during manual travel does not steal movement or spend ammo on the wrong actor', () => {
  const f = distantShot();
  const target = Object.freeze({x:888,y:500});
  f.run(.55,{target,fire:true,aim:f.aim});
  assert.equal(f.game.player.x,target.x);
  assert.equal(f.game.player.y,target.y);
  assert.equal(f.profile.chalk,12);
  const close = f.view().actors.find(a => a.kind === 'enemy' && a.variant === 1);
  f.run(.1,{x:-1, fire:true,aim:close});
  assert.ok(f.game.player.x < 888);
  assert.equal(f.profile.chalk,11, 'an in-range aimed shot still works while moving');
  const empty = distantShot({chalk:0});
  empty.run(.4,{fire:true,aim:empty.aim});
  assert.equal(empty.game.player.x,816,'do not walk up to an enemy with an empty chalk case');
});

test('an empty point and the attack button still fire immediately without auto-walking', () => {
  for (const aim of [null, {x:45, y:182}]) {
    const f = distantShot();
    f.game.step(1/30,{fire:true,aim});
    assert.equal(f.game.player.x,816);
    assert.equal(f.profile.chalk,11);
  }
});

// Read the same painted lane and character positions that a player sees.
for (const [kind, year] of [['relay',4],['turf',6]]) {
  for (const side of [0,-1,1]) {
    test(kind + ' stays on its telegraphed line ' + (side ? 'while sidestepping ' + side : 'when standing still'), () => {
      const f = fight(kind, year);
      // A teammate hitting first would grant invincibility during the charge.
      for(const {actor} of f.game.frame.people.slice(1))actor.silence=30;
      for(let i=0;i<360&&!f.game.frame.people.some(a=>a.chief&&a.actor.cast?.type==='dash');i++)
        f.run(1/30);
      const lane = f.view().lane;
      assert.ok(lane);
      const c = Math.cos(lane.dir), s = Math.sin(lane.dir);
      let charged = false, hit = false;
      for (let frame = 0; frame < 49; frame++) {
        const {actors, labels} = f.view();
        const chief = actors.find(a => a.height === 73);
        const dx = chief.x - lane.x, dy = chief.y - lane.y;
        const along = dx*c + dy*s, across = dy*c - dx*s;
        if (charged && chief.pose !== 'attack') break;
        assert.ok(Math.abs(across) < .1, 'no crowd push or wall slide across the marked line');
        assert.ok(along >= -.1 && along <= lane.width + .1, 'the charge cannot outlast its painted endpoint');
        charged ||= chief.pose === 'attack';
        hit ||= labels.includes('−'+Math.round(14*(1+.06*(year-1))));
        f.run(1/30, {x:side});
      }
      assert.ok(charged);
      assert.equal(hit, side === 0, 'a timely sidestep escapes the charge');
    });
  }
}

test('the track starters and both waves enter on dirt, clear of the projected high school roof', () => {
  const scene={};
  for(const file of ['campus','walk','walk-art','buildings'])
    runInNewContext(readFileSync(join(__dirname,'../'+file+'.js'),'utf8'),scene);
  const {pitch,artwork}=scene.JohokuWalkArt;
  const {ground,buildings:{senior}}=scene.JohokuCampus.site;
  const west=artwork.locate(senior), east=artwork.locate({x:senior.x+senior.w,y:senior.y});
  const height=scene.JohokuBuildings.heights.senior;
  function onDirt(foe) {
    const pt={};
    assert.ok(pitch.sync(pt,foe) && pt.x>ground.x && pt.x<ground.x+ground.w &&
      pt.y>ground.y && pt.y<ground.y+ground.h, 'the pupil must be inside the actual ground');
    // Walkability alone misses the roof. Check the lower right corner of the tap area.
    const dot=artwork.locate(pt),edge=dot.x+34-west.x;
    const roof=west.y-height+edge*(east.y-west.y)/(east.x-west.x);
    assert.ok(edge<0 || dot.y+16<roof,'the school roof obscures rival '+foe.variant);
  }
  for(const [kind,year] of [['relay',4],['turf',6]]) {
    const match=()=>fight(kind,year,{hp:3000,maxHp:3000},false,'',undefined,false,
      {outdoor:true,actor:pitch.locate({x:296.5,y:151,dir:0,phase:0})});
    const f=match(), starters=f.view().actors.filter(a=>a.kind==='enemy');
    assert.equal(starters.length,4);
    for(const a of starters) {
      onDirt(a);
      const d=Math.hypot(a.x-f.game.player.x,a.y-f.game.player.y);
      assert.ok(d>180,'no free melee hits at the opening');
      assert.equal(d>360,a.variant>=2,'the two outside runners start beyond ordinary chalk range');
      for(const b of starters) if(a!==b)
        assert.ok(Math.abs(a.x-b.x)>68 || Math.abs(a.y-b.y)>92,'independent tap areas');
    }
    const blocked=match();
    for(const [variant,delay] of [[4,13.5],[5,5]]) {
      f.run(delay);
      const arrival=battle=>battle.view().actors.find(a=>a.kind==='enemy'&&a.variant===variant);
      const first=arrival(f);
      onDirt(first);
      // Occupy the usual entry point just before this wave comes in.
      blocked.run(delay-.1);
      const player=blocked.game.player;
      Object.assign(player,{x:first.x,y:first.y});
      blocked.run(.1);
      const other=arrival(blocked);
      onDirt(other);
      assert.ok(Math.hypot(player.x-other.x,player.y-other.y)>120,'never spawn inside the player');
    }
  }
});

test('only late relay and rugby battles get staggered reinforcements with time to react', () => {
  for (const [kind,year,practice] of [['relay',4],['turf',6],['classroom',5],['soccer',3],['turf',6,true]]) {
    const f = fight(kind,year,{hp:500,maxHp:500},practice);
    f.run(10);
    const arrivals = new Map(), attacks = new Map();
    for (let i = 0; i < 160; i++) {
      for (const a of f.view().actors) {
        if (a.kind !== 'enemy' || a.height === 73 || a.variant < 4) continue;
        if (!arrivals.has(a.variant)) arrivals.set(a.variant, i);
        if ((a.pose === 'attack' || a.pose === 'kick') && !attacks.has(a.variant)) attacks.set(a.variant, i);
      }
      f.run(.1);
    }
    if (!practice && (kind === 'relay' || kind === 'turf')) {
      assert.ok(arrivals.size >= 2 && arrivals.size <= 3);
      assert.equal(arrivals.size,attacks.size);
      let prev = -20;
      for (const [id, at] of arrivals) {
        assert.ok(at - prev >= 15, 'arrive one at a time');
        assert.ok(attacks.get(id) - at >= 12, 'never attack on entry');
        prev = at;
      }
    } else assert.equal(arrivals.size,0);
  }
});

test('opponents keep their own grade in senior rooms, practice, club matches and field battles', () => {
  for(const [kind,year,expected,practice,senior,roomYear] of [
    ['classroom',1,6,false,6], ['classroom',5,2,true,undefined,2],
    ['classroom',3,3], ['judoMatch',1,2], ['kendoMatch',3,4], ['shorinjiMatch',6,6],
    ['relay',4,4], ['turf',6,6]
  ]) {
    const f=fight(kind,year,{},practice,'普通教室',senior,false,undefined,roomYear);
    const {actors}=f.view();
    assert.equal(actors.find(a=>a.kind==='hero').year,year);
    const foes=actors.filter(a=>a.kind==='enemy');
    assert.ok(foes.length && foes.every(a=>a.year===expected),kind);
    if(kind==='turf'){
      f.run(6.1);
      assert.equal(f.view().actors.find(a=>a.kind==='teacher').year,undefined);
    }
  }
});

test('age affects appearance only, keeping the full field touch target and foot position', () => {
  for (const year of [1,6]) {
    const space={actor:{x:480,y:332},outdoor:true};
    const f=fight('turf',year,{},false,'',undefined,false,space);
    const a=f.view().actors.find(a=>a.kind==='enemy' && a.variant===0);
    assert.deepEqual([a.x,a.y,a.year],[255,278,year]);
    assert.equal(f.game.isEnemy(a.x,a.y-76),true);
    assert.equal(f.game.isEnemy(a.x,a.y-77),false);
    assert.equal(f.game.isEnemy(a.x,a.y+16),true);
    assert.equal(f.game.isEnemy(a.x,a.y+17),false);
  }
});

test('the geography practical is optional and only replaces the 中1C組 practice opponent',()=>{
  const room={label:'中1C組'};
  const extra=fight('classroom',1,{},true,'',undefined,false,room);
  const {game,view,run}=extra;
  assert.equal(game.isTeacher,false,'no PE punishments or legal shortcuts in social studies');
  assert.equal(game.frame.leader,'ガンダム');
  assert.equal(game.frame.people.length,2);
  assert.equal(view().actors.find(a=>a.kind==='cartographer').height,85);
  assert.equal(fight('classroom',1,{},false,'',undefined,false,room).game.frame.leader,'二宮先生');
  assert.equal(fight('classroom',1,{},true).game.frame.leader,'二宮先生');
  run(7);
  assert.equal(game.frame.people.length,2,'no PE teacher enters during geography');
  assert.ok(!game.act('object')&&!game.act('lawyer'));
});

test('the rifle locks a lane, the saber cuts instantly and neither hits twice on the afterglow',()=>{
  for(const [weapon,range] of [['rifle',385],['saber',100]])for(const dodge of [true,false]){
    const {game,profile,view,run}=fight('classroom',1,{},true,'',undefined,false,{label:'中1C組'});
    const boss=game.frame.people.find(a=>a.chief)?.actor;
    assert.ok(boss,'the geography teacher is already in the room');
    const side=boss.x<480?1:-1;
    Object.assign(game.player,{x:boss.x+side*range,y:boss.y});
    if(weapon==='saber'){
      for(let i=0;i<30;i++){
        run(1/30);
        assert.ok(!boss.cast);
      }
      if(dodge)game.player.y+=boss.y<350?166:-166;
      run(.1);
      if(dodge){
        assert.equal(boss.cast?.type,'rifle','back off before the strike to force a ranged shot');
        assert.equal(profile.hp,100);
        continue;
      }
      assert.ok(!boss.cast);
      assert.ok(!view().labels.includes('ビームサーベル'));
      assert.ok(game.frame.effects.find(e=>e.type===weapon)?.path.length>10);
    }else{
      for(let i=0;i<70&&!boss.cast;i++)run(1/30);
      const cast=boss.cast,dir=cast.dir;
      assert.equal(cast.type,'rifle');
      assert.ok(cast.end-cast.start>=.72,'give the player time to leave the danger area');
      assert.ok(view().labels.includes('ビームライフル'));
      if(dodge)game.player.y+=boss.y<350?166:-166;
      run(.42);
      assert.equal(boss.cast.dir,dir);
      assert.equal(profile.hp,100);
      run(cast.end-game.frame.time+.075);
      assert.equal(game.frame.effects.find(e=>e.type===weapon)?.dir,dir);
    }
    const pose=game.frame.people.find(a=>a.chief).appearance;
    assert.equal(pose.beam,weapon);
    assert.equal(pose.pose,'attack');
    assert.equal(profile.hp===100,dodge,weapon);
    const after=profile.hp;
    run(.4);
    assert.equal(profile.hp,after);
  }
});

test('the gym and range keep both walking anchors, show different attacks and allow a sidestep',()=>{
  for(const [kind,move,team] of [['basketMatch','three','バスケ部'],['archeryMatch','arrow','弓道部']]){
    for(const dodge of [true,false]){
      const actor={x:180,y:327,dir:0,phase:0},partner={x:693,y:314};
      const {game,profile,view,run}=fight(kind,2,{},false,'',undefined,false,{actor,partner});
      assert.equal(game.player,actor);
      assert.ok(game.objective.includes(team));
      const boss=game.frame.people.find(a=>a.chief).actor;
      assert.deepEqual([boss.x,boss.y],[partner.x,partner.y]);
      assert.equal(game.frame.people.find(a=>a.chief).appearance.sport,kind.slice(0,-5));
      for(let i=0;i<120&&!boss.cast;i++)game.step(1/60);
      assert.equal(boss.cast?.type,move);
      if(move==='three')assert.ok(game.frame.people.find(a=>a.chief).appearance.charge>0,
        'the first arc frame must release the ball in the senior’s hands');
      view();
      assert.equal(profile.hp,100);
      run(1.14,dodge?{y:1}:{});
      assert.equal(profile.hp===100,dodge,move);
    }
  }
});

test('defeated classmates stay down at the drop point without taking aim away from live opponents',()=>{
  const {game,view,run,drops}=clearSquad();
  const points=actors=>actors.map(({x,y,variant})=>[x,y,variant]).sort((a,b)=>a[2]-b[2]);
  const check=()=>{
    const down=view().actors.filter(a=>a.pose==='down');
    assert.deepEqual(points(down),points(drops));
    const frame=game.frame;
    assert.equal(frame.people.filter(p=>p.appearance.pose==='down').length,3);
    for(const {actor,appearance} of frame.people)if(actor.retired!=null){
      assert.equal(appearance.moving,false);
      assert.equal(appearance.melee,'');
      assert.equal(game.isEnemy(actor.x,actor.y-23),false);
      assert.notEqual(frame.focus,actor);
    }
  };
  check();
  run(1.6,{x:1});
  check();
});

test('Hata’s flashcards leave one HP on the first fatal blow only when equipped',()=>{
  const plain=fight('classroom',1,{hp:2,owned:['flashcards']});
  const dozing=fight('classroom',1,{hp:2,equipped:'flashcards'});
  for(let n=0;n<300&&plain.game.status==='playing';n++){
    plain.run(1/30);
    dozing.run(1/30);
  }
  assert.equal(plain.game.status,'lost');
  assert.equal(dozing.profile.hp,1);
  assert.equal(dozing.game.status,'playing');
  assert.ok(dozing.view().labels.some(label=>label.includes('あと５分')));
  dozing.run(15);
  assert.equal(dozing.game.status,'lost');
});

test('the judo fan is alone by the entrance and throws on the first frame, with no countdown or red warning',()=>{
  for(const clothes of [[],['judoGi']]){
    const actor={x:802,y:188,phase:0,dir:2.2};
    const {game,profile,view}=fight('dojo',2,{clothes},false,'',undefined,false,{actor,partner:{x:520,y:337}});
    assert.equal(game.player,actor);
    assert.equal(game.frame.leader,'柔道部顧問');
    assert.ok(game.teacherPresent);
    assert.equal(game.frame.people.length,2,'no roster of unrelated students ahead of the instructor');
    assert.doesNotMatch(game.objective,/登場/);
    game.step(1/60);
    const {actor:boss,appearance}=game.frame.people.find(p=>p.chief);
    assert.equal(appearance.kind,'teacher');
    assert.equal(appearance.coach,'dojo');
    assert.equal(appearance.martial,'judo');
    assert.equal(appearance.melee,'throw');
    assert.ok(!boss.cast && !game.frame.entrance && !game.frame.shots.length);
    assert.doesNotMatch(view().labels.join(''),/ジャミ|静かに|登場まで/);
    const dealt=100-profile.hp;
    assert.ok(dealt>0);
    if(clothes.length)assert.ok(Math.abs(dealt*2-fightOpening())<=1,'armor is applied before rounding');
    game.step(.52);
    assert.ok(actor.x<boss.x && actor.y>boss.y,'throw onto the mat, not through the exit');
    assert.equal(100-profile.hp,dealt,'one opening attack, no extra hit from the animation');
  }
  function fightOpening(){
    const f=fight('dojo',2);
    f.game.step(1/60);
    return 100-f.profile.hp;
  }
});

test('an opening block prevents both the damage and the judo displacement',()=>{
  for(const items of [{equipped:'shield'},{equipped:'disk'},{club:'kendo'},{club:'hand'},{club:'judo'}]){
    const {game,profile}=fight('dojo',2,items);
    const {x,y}=game.player;
    game.step(.55);
    assert.equal(profile.hp,100);
    assert.deepEqual([game.player.x,game.player.y],[x,y]);
    game.step(4.5);
    assert.ok(profile.hp<100,'the first block must not block every later throw');
  }
});

test('close combat skips targeting frames for students, pedestrians, martial artists and patrols',()=>{
  for(const [kind,practice,street] of [['classroom',false],['classroom',true],['street',false,true],
      ['judoMatch'],['shorinjiMatch'],['kendoMatch']]){
    const space=street?{actor:{x:480,y:300,dir:0,phase:0},spawns:[{x:410,y:300}],adult:true}:undefined;
    const {game,profile}=fight(kind,1,{club:'study'},practice,'',undefined,false,space);
    if(practice)game.step(6.1);
    const {actor}=game.frame.people.find(p=>practice?p.chief:p.actor!==game.player);
    actor.wait=0;
    Object.assign(actor,{x:400,y:326,dir:0,cast:null});
    Object.assign(game.player,{x:472,y:326});
    const hp=profile.hp;
    game.step(1/60);
    assert.ok(!actor.cast,kind+' shows a warning despite being within contact distance');
    assert.ok(profile.hp<hp,kind+' should have already landed its hit');
    const after=profile.hp;
    game.step(.2);
    assert.equal(profile.hp,after);
    assert.ok(game.frame.people.every(a=>Number.isFinite(a.appearance.charge)));
  }
});

test('tapping a foot ring at close quarters keeps priority over a second body in front',()=>{
  const {game}=fight();
  const [hero,back,front]=game.frame.people.map(p=>p.actor);
  Object.assign(back,{x:hero.x+62,y:hero.y});
  Object.assign(front,{x:back.x+17,y:back.y+54});
  game.step(1/60,{fire:true,aim:{x:back.x,y:back.y}});
  assert.equal(game.frame.focus,back);
  assert.equal(front.resolve,front.max);
});

test('the pupil cannot attack mid-throw, but a held attack resumes on landing',()=>{
  for(const weapon of [0,1,3]){
    const {game,profile}=fight('dojo',2,{weapon,melee:'bag',membership:'home',chalk:12,level:4});
    const teacher=game.frame.people.find(p=>p.chief).actor;
    const before=teacher.resolve;
    game.step(.03);
    for(const id of ['fire','secondary','area','special','technique'])assert.equal(game.act(id),false,id);
    game.step(.34,{fire:true});
    assert.equal(teacher.resolve,before);
    assert.equal(profile.chalk,12);
    assert.ok(game.frame.people[0].appearance.thrown>0);
    game.step(.62,{fire:true});
    assert.ok(teacher.resolve<before,'do not require releasing and re-pressing after landing');
  }
});

test('a trained sixth-year can finish judo sparring with fists between instant throws',()=>{
  for(const fps of [30,60]){
    const actor={x:802,y:188,phase:0,dir:Math.PI*.7};
    const {game,profile}=fight('judoMatch',6,
      {level:14,weapon:0,ability:[3,0,0],equipped:'stamp',owned:['stamp']},
      false,'',undefined,false,{actor,partner:{x:520,y:337}});
    let tossed=false;
    for(let i=0;game.status==='playing'&&i<fps*18;i++){
      game.step(1/fps,{fire:i>=fps*.25});
      if(game.frame.people[0].appearance.thrown>0)tossed=true;
    }
    assert.ok(tossed&&profile.hp<100,'the sparring partner must get a throw in');
    assert.equal(game.status,'won','the pupil needs time for a counterattack after landing');
  }
});
