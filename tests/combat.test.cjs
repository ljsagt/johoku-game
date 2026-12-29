const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { join } = require('node:path');

const source = readFileSync(join(__dirname, '../combat.js'), 'utf8');
function fight(kind = 'classroom', year = 1, items = {}, practice = false, roomTag = '') {
  // Capture only what the renderer and the main game receive.
  const notices = [], actors = [], labels = [], sounds = [], numbers = [], rings = [];
  let room, origin, rotation, lane;
  const host = {
    JohokuRooms: { draw(ctx, scene, options) { room = { scene, ...options }; } },
    JohokuPeople: { draw(ctx, x, y, options) { actors.push({x, y, ...options}); } }
  };
  runInNewContext(source, host);
  const profile = {
    hp: 100, maxHp: 100, chalk: 12, bento: 3, level: year, weapon: 1, bald: false,
    equipped: '', owned: [], ability: [0,0,0], money: 100, club: '', ...items
  };
  const game = host.JohokuCombat.create({kind, year, label: '中1A組', profile, practice, roomTag,
    drawChief: () => labels.push('顧問の肖像'),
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
      if (x === 0 && y === -44 && height === 88) lane = {...origin, dir: rotation, width};
    },
    ellipse(x, y, rx, ry) { if (rx > 34 && ry < 18) rings.push({x, y}); },
    createLinearGradient() { return { addColorStop() {} }; }
  }, {get: (target, key) => target[key] ?? (() => {})});
  function view() {
    actors.length = labels.length = numbers.length = rings.length = 0;
    lane = null;
    game.draw(canvas);
    return { room, actors, labels, lane, numbers, rings };
  }
  function run(seconds, input = {}) {
    for (let frame = 0; frame < Math.round(30 * seconds); frame++) game.step(1 / 30, input);
  }
  return { game, profile, notices, run, view, sounds };
}

test('only a teacher encounter has the coach portrait, including during the countdown', () => {
  for (const [kind,year,expected] of [['classroom',1,true],['dojo',2,true],['turf',6,true],
    ['classroom',3,false],['relay',4,false],['pool',2,false],['kendoMatch',1,false]]) {
    const {view,run}=fight(kind,year);
    assert.equal(view().labels.includes('顧問の肖像'),expected,kind);
    run(6.1);
    assert.equal(view().labels.includes('顧問の肖像'),expected,kind);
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

test('the three club members take the floor themselves and cannot be dismissed with the lawyer', () => {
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

test('judo and kendo have different tells. Buying the matching uniform halves only the matching hit', () => {
  for(const style of ['judo','kendo']){
    function firstHit(clothes,dodge=false){
      const {profile,run,view}=fight(style+'Match',2,{clothes});
      const call=style==='judo'?'一本背負い':'踏み込み面';
      for(let tick=0;tick<100&&!view().labels.includes(call);tick++)run(1/30);
      assert.ok(view().labels.includes(call));
      assert.equal(!!view().lane,style==='kendo');
      assert.equal(profile.hp,100);
      run(1.3,dodge?{x:1}:{});
      return 100-profile.hp;
    }
    assert.equal(firstHit([],true),0);
    assert.equal(firstHit([style+'Gi'])*2,firstHit([]));
    assert.ok(firstHit([])>=18);
  }
});

test('the two Shorinji strikes are readable. A player can leave the second circle after the first', () => {
  for (const dodge of [false,true]) {
    const {profile,run,view}=fight('shorinjiMatch',2);
    for(let i=0;i<120&&profile.hp===100;i++)run(1/30);
    const before=profile.hp;
    assert.ok(before<100);
    assert.ok(view().labels.includes('連撃・二の手'));
    run(1,dodge?{x:-1}:{});
    assert.equal(profile.hp<before,!dodge);
  }
});

test('each combat club brings its own support, including the two-hit follow-up', () => {
  const j=fight('judoMatch',2,{club:'judo'});
  j.run(3);assert.ok(j.profile.hp<100,'an opponent cannot also cover the player');
  const teaching=fight('judoMatch',2,{club:'kendo'});
  assert.deepEqual(teaching.view().numbers.map(n=>n.text),['−30'],'kendo cuts resolve when a sparring partner enters, too');
  teaching.run(2.9);assert.equal(teaching.profile.hp,100);
  const fall=fight('kendoMatch',2,{club:'judo'});
  fall.run(2.5);assert.equal(fall.profile.hp,100);
  const pair=fight('judoMatch',2,{club:'shorinji'});
  pair.run(.9,{fire:true});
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

test('each weapon spends its own ammunition and empty chalk never blocks the eraser', () => {
  const { game, profile, run } = fight();
  assert.equal(game.act('fire'), true);
  assert.equal(profile.chalk, 11);
  run(1);
  profile.weapon = 2;
  assert.equal(game.act('fire'), true);
  assert.equal(profile.chalk, 8);
  run(1);
  profile.chalk = 2;
  assert.equal(game.act('fire'), false);
  profile.weapon = 3;
  assert.equal(game.act('fire'), true);
  assert.equal(profile.chalk, 2);
});

test('a teacher triggers the door trap on initial entry and on a later visit', () => {
  const { game, view, notices, run } = fight();
  assert.equal(game.act('door'), true);
  run(2.4);
  assert.ok(view().room.armed, 'the opening leaves enough time to reach the door');
  assert.equal(game.canLawyer, false);
  run(5);
  assert.equal(view().room.armed, false);
  assert.ok(notices.some(text => text.includes('沈黙')));
  assert.equal(game.canLawyer, true);
  const late = fight();
  late.run(8);
  late.game.act('door');
  late.run(6);
  assert.ok(late.notices.some(text => text.includes('沈黙')));
});

test('the legal option only withdraws orders from a teacher in play', () => {
  for (const [kind, year, title, teacher, practice] of [
    ['classroom',1,'仮入部主任',true], ['classroom',3,'代筆屋',false],
    ['classroom',5,'校正委員長',false], ['classroom',3,'巡回顧問',true,true],
    ['dojo',2,'怒号の顧問',true], ['soccer',3,'十頁大将',true],
    ['relay',4,'ゾノ',false], ['turf',6,'肉',false]
  ]) {
    const { game, run, view } = fight(kind, year, {}, practice);
    assert.equal(game.act('lawyer'), false);
    run(8);
    assert.ok([game.objective, ...view().labels].join('').includes(title));
    assert.equal(view().room.scene, ['soccer','relay'].includes(kind) ? 'turf' : kind);
    assert.equal(game.canLawyer, teacher);
    assert.equal(game.act('lawyer'), teacher);
    assert.equal(game.status, teacher ? 'won' : 'playing');
    assert.equal(game.act('lawyer'), false);
  }
});

test('the rugby adviser appears under his one-character nickname without an invented title', () => {
  const final=fight('turf',6);
  assert.ok(final.view().labels.includes('肉'));
  assert.ok(final.game.objective.startsWith('肉の'));
});

test('the three coaches keep their own silhouette in the fight, separate from patrol duty', () => {
  for(const [kind,year,role,patrol] of [['classroom',1,'recruit'],['dojo',2,'dojo'],['turf',6,'turf'],['classroom',1,'',true]]){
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

test('pool pickups and the board can be reached using only interact, without attacking', () => {
  const { game, profile, run, view } = fight('pool', 2);
  assert.equal(game.act('fire'), false);
  assert.equal(game.act('lawyer'), false);
  game.act('board');
  run(2, {fire: true});
  assert.equal(game.status, 'playing');
  assert.ok(view().actors.some(a => a.kind === 'teacher'));
  for (let i = 0; i < 5 && game.status === 'playing'; i++) {
    game.act('use');
    run(4, {fire: true});
  }
  assert.equal(game.status, 'won');
  assert.equal(profile.chalk, 12);
});

test('the inspector can interrupt a pickup until the patrol looks away', () => {
  const {game, run, profile} = fight('pool',2);
  game.act('use');
  run(1.1);
  assert.match(game.objective, /0 \/ 3/);
  run(2);
  assert.ok(profile.hp < 100);
  assert.match(game.objective, /1 \/ 3/);
});

test('touch targeting includes the armband and feet, never the hero or the pool inspector', () => {
  const {game, view} = fight();
  const student = view().actors.find(a => a.kind === 'enemy');
  assert.ok(game.isEnemy(student.x + 24, student.y - 52));
  assert.ok(game.isEnemy(student.x, student.y + 8));
  assert.equal(game.isEnemy(game.player.x, game.player.y), false);
  const pool = fight('pool', 2);
  const guard = pool.view().actors.find(a => a.kind === 'teacher');
  assert.equal(pool.game.isEnemy(guard.x, guard.y), false);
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

test('the door ambush keeps its landing clear of the student who set it', () => {
  const {game, view, run} = fight();
  game.act('door');
  run(6.3);
  const teacher = view().actors.find(a => a.kind === 'teacher');
  assert.ok(Math.abs(teacher.x - game.player.x) > 40);
});

test('loadout changes are visible in damage numbers, bounce count and the reach of a sweep', () => {
  function volley(equipped) {
    const f = fight('relay', 4, {equipped, weapon: 2});
    f.run(8.5);
    f.game.act('fire');
    return f.view().labels.filter(label => ['−32', '−40'].includes(label));
  }
  assert.deepEqual(volley(''), Array(3).fill('−32'));
  assert.deepEqual(volley('answer'), Array(5).fill('−32'));
  assert.deepEqual(volley('stamp'), Array(3).fill('−40'));
  for (const equipped of ['', 'ruler']) {
    const f = fight('classroom', 1, {equipped, weapon: 3});
    f.run(2.25);
    f.game.act('fire');
    assert.equal(f.view().labels.includes('−11'), equipped === 'ruler');
  }
});

test('the special eraser doubles the ambush and slippers soften the dojo shout', () => {
  function trap(equipped) {
    const f = fight('classroom', 1, {equipped});
    f.game.act('door');
    f.run(6.1);
    return Number(f.view().labels.find(x => /^−\d{3}/.test(x)).slice(1));
  }
  assert.equal(trap('eraser'), 2 * trap(''));
  const normal = fight('dojo',2);
  const slippers = fight('dojo',2,{equipped:'slipper'});
  normal.run(12);
  slippers.run(12);
  assert.ok(normal.profile.hp < slippers.profile.hp);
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

test('ten copybook pages and the final arithmetic mistake are readable combat events', () => {
  const soccer = fight('soccer',3);
  soccer.run(8.2);
  assert.equal(soccer.view().labels.filter(x => x === '字').length, 10);
  const final = fight('turf',6);
  final.run(12);
  assert.ok(final.view().labels.some(x => x.includes('計算ミス')));
  const aim = final.view().actors.find(a => a.kind === 'teacher');
  final.run(1/30, {fire:true, aim});
  assert.ok(final.view().labels.includes('−40'), 'the final boss takes double damage when short two players');
});

test('every story battle can be won even after expending the first twelve pieces of chalk', () => {
  for (const [kind, year] of [['classroom',1],['dojo',2],['classroom',3],['soccer',3],
    ['relay',4],['classroom',5],['turf',6]]) {
    const {game, profile, run} = fight(kind, year, {level: year + (year > 1 ? 1 : 0)});
    if (kind === 'classroom') game.act('door');
    let frame = 0;
    while (game.status === 'playing' && frame < 60 * 30) {
      if (profile.chalk === 0) profile.weapon = 3;
      if (profile.hp <= 49 && profile.bento) game.act('eat');
      run(1/30, {fire:true});
      frame++;
    }
    assert.equal(game.status, 'won', kind + year);
    assert.ok(frame > 20 * 30, 'even with sustained fire, leave time to see the boss attacks');
  }
});

function clearSquad(practice = false) {
  const f = fight('classroom', 3, {weapon:2}, practice);
  f.run(.8, {fire:true});
  const drops = f.view().actors.filter(a => a.pose === 'bow').sort((a,b) => a.variant - b.variant);
  assert.equal(drops.length, 3);
  f.run(.7);
  return {...f, drops};
}

test('each armband drops a visible pickup, collected only once by walking to it', () => {
  const {profile, run, view, drops} = clearSquad();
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
  assert.equal(profile.bento, 4);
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

test('a handball ally silences the first entrance without wasting a set door trap', () => {
  const plain = fight('dojo',2,{club:'hand'});
  plain.run(7);
  assert.ok(plain.view().labels.includes('沈黙'));
  plain.run(1.5);
  assert.ok(!plain.view().labels.includes('沈黙'));
  const trap = fight('classroom',1,{club:'hand'});
  trap.game.act('door');
  trap.run(11);
  assert.ok(trap.view().labels.includes('沈黙'));
  trap.run(2);
  assert.ok(!trap.view().labels.includes('沈黙'));
});

test('study allies extend the warning and give one more second to exploit the miscount', () => {
  const normal = fight('soccer',3), study = fight('soccer',3,{club:'study'});
  normal.run(8.2);
  study.run(8.2);
  assert.ok(!normal.view().labels.includes('一字につき十頁だ！'));
  assert.ok(study.view().labels.includes('一字につき十頁だ！'));
  function opening(club) {
    const f = fight('turf',6,{club});
    f.run(10);
    let frames = 0;
    for (let i = 0; i < 70; i++) {
      f.run(.1);
      if (f.view().labels.some(x => x.includes('計算ミス'))) frames++;
    }
    return frames;
  }
  assert.equal(opening('study') - opening(''), 10);
});

test('the final legal option needs both a witnessed mistake and at least half the resolve removed', () => {
  const untouched = fight('turf',6);
  untouched.run(12);
  assert.equal(untouched.game.canLawyer, false, 'seeing a mistake alone is insufficient');
  assert.equal(untouched.game.act('lawyer'), false);
  // A senior who spent all seven points on throwing can beat the count
  // by firing from the supply board and restocking during the wind-up.
  const f = fight('turf',6,{level:8,equipped:'stamp',ability:[0,7,0]});
  f.game.act('board');
  f.run(5.8,{fire:true});
  f.game.act('board');
  f.run(4.9,{fire:true});
  f.game.act('board');
  f.run(.4,{fire:true});
  const [, current, max] = /威勢　(\d+) \/ (\d+)/.exec(f.view().labels.join(' '));
  assert.ok(Number(current) * 2 <= Number(max));
  assert.equal(f.game.canLawyer, false, 'early damage cannot skip the first count');
  assert.equal(f.game.act('lawyer'), false);
  f.run(4);
  assert.equal(f.game.canLawyer, true, 'the opening stays unlocked after the double-damage window ends');
  assert.equal(f.game.act('lawyer'), true);
  assert.equal(f.game.status, 'won');
});

test('three valid objections settle every teacher battle without a shot or a cleared squad', () => {
  for (const [kind, year, practice] of [['classroom',1],['dojo',2],['soccer',3],
    ['turf',6],['classroom',5,true]]) {
    const {game, profile, run, view, notices} = fight(kind, year, {chalk:0}, practice);
    assert.equal(game.isTeacher, true);
    assert.equal(game.objected, 0);
    assert.equal(game.canObject, false);
    assert.equal(game.act('object'), false, 'no objection before the teacher arrives');
    run(6.2);
    assert.ok(view().actors.some(a => a.kind === 'enemy'));
    for (let count = 1; count <= 3; count++) {
      assert.equal(game.canObject, true);
      assert.equal(game.act('object'), true);
      assert.equal(game.objected, count);
      assert.equal(game.canObject, false);
      assert.equal(game.act('object'), false, 'double submission is ignored');
      if (count < 3) {
        assert.equal(game.status, 'playing');
        assert.equal(game.exposed, false);
        assert.ok(view().labels.some(t => t.includes('矛盾')));
        run(3);
        assert.equal(game.canObject, false);
        run(.5);
      }
    }
    assert.equal(game.status, 'won');
    assert.equal(game.exposed, true);
    assert.equal(game.isTeacher, true);
    assert.equal(game.canLawyer, false);
    assert.equal(profile.chalk, 0);
    assert.ok(view().labels.includes('号令大暴走'));
    assert.ok(notices.some(t => t.includes('撤回')));
  }
});

test('a visiting teacher in a student chapter and the pool inspector cannot be challenged', () => {
  for (const [kind, year] of [['classroom',3],['classroom',5],['relay',4],['pool',2]]) {
    const {game, run, view} = fight(kind, year);
    if (kind === 'classroom') game.act('door');
    run(6.3);
    if (kind !== 'relay') assert.ok(view().actors.some(a => a.kind === 'teacher'));
    assert.equal(game.isTeacher, false);
    assert.equal(game.canObject, false);
    assert.equal(game.act('object'), false);
    assert.equal(game.objected, 0);
    assert.equal(game.exposed, false);
  }
});

test('an incomplete objection does not replace another ending or resume after defeat', () => {
  const settled = fight(), lost = fight();
  for (const f of [settled,lost]) {
    f.run(7);
    assert.equal(f.game.act('object'), true);
  }
  assert.equal(settled.game.act('lawyer'), true);
  assert.equal(settled.game.exposed, false);
  lost.run(60);
  assert.equal(lost.game.status, 'lost');
  assert.equal(lost.game.exposed, false);
  assert.equal(lost.game.canObject, false);
  assert.equal(lost.game.act('object'), false);
});

test('a missed contradiction uses the same clock for the status label and the action button', () => {
  const f=fight();
  assert.equal(f.game.act('miss'),false);
  f.run(7);
  f.game.act('object');
  f.run(4);
  assert.equal(f.game.act('miss'),true);
  assert.equal(f.game.objected,1);
  assert.ok(!f.game.canObject && f.view().labels.some(label=>label.includes('あと')));
  assert.equal(f.game.act('object'),false);
  f.run(2.6);
  assert.ok(f.game.canObject && f.view().labels.some(label=>label.includes('指摘可')));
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
  assert.equal(f.profile.chalk, 12, 'the other armband is already in range but was not selected');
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

test('manual movement, board, door and stop each cancel an unfinished approach', () => {
  for (const choice of ['floor','keys','board','door','cancel']) {
    const f = distantShot();
    f.game.step(.02, {fire:true,aim:f.aim});
    if (choice === 'floor') f.run(.1, {target:Object.freeze({x:860,y:500})});
    else if (choice === 'keys') f.run(.1, {x:1});
    else assert.equal(f.game.act(choice), true, choice);
    f.run(2);
    assert.ok(!f.sounds.includes('chalk'), choice);
    assert.equal(f.profile.chalk,12);
    if (choice === 'door') assert.ok(f.view().room.armed);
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
      f.run(kind === 'relay' ? 7.1 : 9.9);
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
        hit ||= labels.includes('−14');
        f.run(1/30, {x:side});
      }
      assert.ok(charged);
      assert.equal(hit, side === 0, 'a timely sidestep escapes the charge');
    });
  }
}

test('only late relay and rugby battles get staggered reinforcements with time to react', () => {
  for (const [kind,year,practice] of [['relay',4],['turf',6],['classroom',5],['soccer',3],['turf',6,true]]) {
    const f = fight(kind,year,{hp:500,maxHp:500},practice);
    f.run(10);
    const arrivals = new Map(), attacks = new Map();
    for (let i = 0; i < 160; i++) {
      for (const a of f.view().actors) {
        if (a.kind !== 'enemy' || a.height === 73 || a.variant < 4) continue;
        if (!arrivals.has(a.variant)) arrivals.set(a.variant, i);
        if (a.pose === 'attack' && !attacks.has(a.variant)) attacks.set(a.variant, i);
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
