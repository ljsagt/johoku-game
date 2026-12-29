const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { join } = require('node:path');

const host = {window:{}};
runInNewContext(readFileSync(join(__dirname, '../people.js'), 'utf8'), host);
const {bagStyle} = host.window.JohokuPeople;

test('close combat moves both arms, renders distinct implements and keeps chalk out of the fists', () => {
  const scene = {window:{}, Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname, '../people.js'), 'utf8'), scene);
  function pose(melee, swing, punchSide = 1, martial = '') {
    const moves = [], drawing = [];
    const canvas = new Proxy({
      canvas:{},
      createLinearGradient: () => ({addColorStop() {}}),
      translate(x,y) { moves.push([x,y]); },
      stroke() { drawing.push(this.strokeStyle); }
    }, {get: (target,key) => target[key] ?? (() => {})});
    scene.window.JohokuPeople.draw(canvas,0,0,{kind:'hero',height:70,pose:'attack',dir:.35,
      melee, swing, punchSide, martial});
    assert.ok(moves.flat().every(Number.isFinite));
    return {moves, drawing};
  }
  const styles = new Set();
  for(const id of ['fists','wipe','ruler','broom','bag']) {
    const contact = pose(id,.38);
    assert.ok(!contact.drawing.includes('#ffefd0'), id + ' should have no chalk in its hand');
    assert.notDeepEqual(contact.moves,pose(id,.9).moves, id + ' should retract after contact');
    styles.add(JSON.stringify(contact.drawing));
  }
  assert.equal(styles.size,5,'each held weapon gets its own drawing');
  assert.notDeepEqual(pose('fists',.38,-1).moves,pose('fists',.38,1).moves,'alternate fists');
  assert.notDeepEqual(pose('fists',.38,1,'kendo'),pose('broom',.38,1,'kendo'),'a uniform cannot override the weapon');
});

test('the hero carries a nylon backpack with the school uniform and a long-handled bag with unofficial clothes', () => {
  assert.equal(bagStyle({kind:'hero'}), 'backpack');
  for (const outfit of ['standard', 'schoolKnit', 'crestShirt'])
    assert.equal(bagStyle({kind:'hero', outfit}), 'backpack', outfit);
  for (const outfit of ['shirt', 'knit'])
    assert.equal(bagStyle({kind:'hero', outfit}), 'satchel', outfit);
});

test('lost bags, martial arts and people outside the student body never show a school bag', () => {
  for (const kind of ['student', 'hero', 'enemy']) {
    for (const outfit of ['standard', 'knit'])
      assert.equal(bagStyle({kind, outfit, hasBag:false}), '', kind);
    for (const martial of ['kendo', 'judo', 'shorinji'])
      assert.equal(bagStyle({kind, martial}), '', martial);
  }
  for (const kind of ['visitor', 'clerk', 'passer', 'teacher', 'rival'])
    assert.equal(bagStyle({kind}), '', kind);
});

test('most boys wear backpacks, especially those with glasses and in the selected class', () => {
  const boys = Array.from({length:48}, (_,variant) => variant);
  const count = (group, honors=false) => group.filter(variant =>
    bagStyle({kind:'student', variant, honors}) === 'backpack').length;
  const ordinary = count(boys);
  assert.ok(ordinary >= boys.length*.75 && ordinary <= boys.length*.85);
  assert.ok(count(boys, true) > ordinary);
  const glasses = boys.filter(variant => [1,2,4].includes(variant%6));
  assert.ok(count(glasses)/glasses.length > ordinary/boys.length);
  for (const variant of boys) {
    const boy = {kind:'student', variant};
    assert.ok(['satchel','backpack'].includes(bagStyle(boy)));
    assert.equal(bagStyle({...boy, outfit:'shirt'}), bagStyle(boy), 'the hero changing shirt cannot dress the whole class');
    assert.equal(bagStyle({...boy, kind:'enemy'}), bagStyle(boy), 'a schoolmate keeps his bag in a scuffle');
  }
});

test('the graduation photo has two shoulder pairs, a teacher with a whistle and three rows of five helpers', () => {
  const actors = [];
  const scene = {
    document: {getElementById: () => ({naturalWidth:1})},
    JohokuPeople: {draw(g,x,y,options) { actors.push({x,y,...options}); }}
  };
  runInNewContext(readFileSync(join(__dirname, '../landmarks.js'), 'utf8'), scene);
  const canvas = new Proxy({createLinearGradient: () => ({addColorStop() {}})},
    {get: (target,key) => target[key] ?? (() => {})});
  scene.JohokuLandmarks.drawGateScene(canvas, {outfit:'knit'});
  const graduates = actors.filter(a => a.pose === 'graduate').sort((a,b) => a.x-b.x);
  assert.equal(graduates.length, 4);
  assert.ok(graduates.every(a => !bagStyle(a)), 'leave both hands free for the photo');
  const [left, hero, friend, right] = graduates;
  assert.equal(hero.kind, 'hero');
  assert.equal(left.friend.x, hero.x);
  assert.equal(right.friend.x, friend.x);
  assert.equal(actors.filter(a => a.kind==='teacher' && a.pose==='whistle').length, 1);
  const helpers = actors.filter(a => a.kind==='student' && a.y>200 && a.pose!=='graduate');
  assert.equal(helpers.length, 15, 'reflections in the car do not count in the roll call');
  const rows = [0,5,10].map(i => helpers.slice(i,i+5));
  for (const row of rows) assert.equal(new Set(row.map(a => a.x)).size, 5);
  for (const i of [0,1]) {
    assert.ok(Math.max(...rows[i].map(a => a.y)) < Math.min(...rows[i+1].map(a => a.y)));
    assert.ok(Math.max(...rows[i].map(a => a.height)) < Math.min(...rows[i+1].map(a => a.height)));
  }
});
