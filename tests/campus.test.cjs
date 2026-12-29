const test = require('node:test');
const assert = require('node:assert/strict');
require('../campus.js');
const { hit, draw, label, tag } = globalThis.JohokuCampus;

test('the two teaching wings and the six grade tabs switch the floor plan', () => {
  assert.deepEqual(hit(82, 315, 5), { type: 'year', year: 1 });
  assert.deepEqual(hit(360, 315, 2), { type: 'year', year: 3 });
  for (let year = 1; year <= 6; year++) {
    assert.deepEqual(hit(501 + (year - 1) * 78, 47, 1), { type: 'year', year });
  }
  assert.equal(hit(0, 0, 1), null);
  assert.equal(hit(962, 380, 1), null);
});

test('common facilities can be visited independently of the selected year', () => {
  for (const selected of [1, 6]) {
    assert.deepEqual(hit(251, 292, selected), { type: 'shop' });
    assert.deepEqual(hit(251, 346, selected), { type: 'nurse' });
    assert.deepEqual(hit(183, 292, selected), { type: 'gym' });
  }
});

test('even on festival day the assembly hall is a separate visit from the open passage', () => {
  const ctx = new Proxy({}, {get: () => () => {}});
  for (const year of [1,3,4,6]) {
    draw(ctx,{year,selected:year,practiced:[],time:0});
    assert.deepEqual(hit(181,346,year),{type:'library'});
    assert.deepEqual(hit(375,482,year),{type:'hall'});
  }
  draw(ctx,{year:4,selected:4,practiced:[],stage:{kind:'festival'},time:0});
  assert.deepEqual(hit(375,482,4),{type:'hall'});
  assert.deepEqual(hit(260,261,4),{type:'stage'});
  assert.deepEqual(hit(290,193,4),{type:'field',court:'handball'});
});

test('from the shared stair, handball is nearest, soccer is left and rugby is right', () => {
  const {courts,atrium,steps,buildings}=JohokuCampus.site;
  assert.equal(atrium.x,buildings.common.x+buildings.common.w);
  assert.equal(atrium.x+atrium.w,buildings.senior.x);
  assert.equal(steps.y+steps.h,atrium.y);
  assert.ok(courts.soccer.x+courts.soccer.w<courts.rugby.x);
  assert.ok(courts.rugby.y+courts.rugby.h<courts.handball.y);
  assert.equal(courts.handball.y+courts.handball.h,steps.y);
  const ctx = new Proxy({}, { get: () => () => {} });
  draw(ctx, {year:1});
  assert.deepEqual(hit(266,254,1),{type:'passage'});
  for(const [court,r] of Object.entries(courts)){
    assert.deepEqual(hit(r.x+r.w/2,r.y+r.h/2,1),{type:'field',court});
  }
  for (const kind of ['relay','turf','soccer','pool']) {
    draw(ctx, { year: 6, stage: {kind} });
    assert.deepEqual(hit(290, 193, 6), {type: 'field',court:'handball'});
    assert.deepEqual(hit(...(kind === 'pool' ? [218, 236] : [307, 135]), 6), {type: 'stage'});
  }
});

test('the historical plan keeps the dojo by the south gate, canteen left and both distinct courtyards', () => {
  const words = [];
  const ctx = new Proxy({fillText(t){words.push(t);}}, {get: (o, k) => o[k] || (() => {})});
  draw(ctx,{year:4, selected:4});
  for(const name of ['武道館','西門','管理棟','弓道場','売店','← 食堂','講堂','体育館','南門','正門']) {
    assert.ok(words.includes(name),name);
  }
  assert.deepEqual(hit(58,165,4),{type:'judo'});
  assert.deepEqual(hit(310,554,4),{type:'walk'});
  assert.deepEqual(hit(540,478,4),{type:'canteen'});
  for (const [year,x,y] of [[1,618,400],[2,575,410],[3,660,335],[4,692,340],[5,708,245],[6,721,283]]) {
    assert.deepEqual(hit(x,y,year),{type:year<3?'junior':'senior'});
  }
  draw(ctx,{year:3,selected:3});
  assert.ok(words.includes('校務センター'));
  draw(ctx,{year:6,selected:6});
  assert.equal(hit(515,225,6),null,'adjoining high 2 classrooms are not extra practice rooms');
});

test('all 45 playable rooms use the same grade and letter on the map, in the list and on tap', () => {
  for (let year = 1; year <= 6; year++) {
    const grade = ['中1','中2','中3','高1','高2','高3'][year - 1];
    const expected = [...(year <= 3 ? 'ABCDEF' : 'ABCDEFGHI')].map(n => grade + n + '組');
    const written = [];
    const context = new Proxy({
      fillText(name,x,y) {
        if (!/^[中高][1-3][A-I]組$/.test(name)) return;
        if (name.startsWith(grade)) {
          written.push(name);
          assert.equal(hit(x,y,year)?.label,name);
        } else assert.equal(hit(x,y,year),null,'neighbouring classrooms are landmarks only');
      }
    }, { get: (obj, key) => obj[key] ?? (() => {}) });
    draw(context,{year,practiced:expected});
    assert.deepEqual(written.sort(),expected);
    assert.deepEqual(expected.map((_,i) => label(year,i+1)), expected);
    const labels = new Set();
    for (let y = 120; y < 545; y += 14) {
      for (let x = 462; x < 945; x += 20) {
        const result = hit(x, y, year);
        if (result?.type !== 'class') continue;
        assert.equal(result.year, year);
        labels.add(result.label);
      }
    }
    assert.deepEqual(labels, new Set(expected));
  }
});

test('the split floors match the map, without turning the neighbouring grades into practice rooms', () => {
  assert.equal(hit(884, 196, 1).label, '中1F組');
  assert.equal(hit(884, 196, 2), null);
  assert.equal(hit(884, 342, 1).label, '中1A組');
  assert.equal(hit(700, 465, 2).label, '中2E組');
  assert.equal(hit(607, 180, 4).label, '高1I組');
  assert.equal(hit(515, 167, 5).label, '高2A組');
  assert.equal(hit(515, 385, 5).label, '高2G組');
  assert.equal(hit(700, 385, 5).label, '高2I組');
  assert.equal(hit(884, 458, 6).label, '高3H組');
  assert.equal(hit(884, 509, 6).label, '高3I組');
});

test('students can orient themselves by the other grades on the shared floors', () => {
  for (const [year,expected] of [
    [1,['中2C組','中2A組','中2D組']],
    [2,['中1F組','中1E組','中1A組']],
    [4,['高2A組','高2B組','高2D組']],
    [5,['高1I組','高1F組','高1A組','高3A組','高3G組']],
    [6,['高2G組','高2H組','高2I組','高2E組']]
  ]) {
    const rooms = [];
    const ctx = new Proxy({fillText(name,x,y){
      if (x > 445 && y > 122 && y < 533 && hit(x,y,year) === null) rooms.push(name);
    }}, {get: (o,k) => o[k] || (() => {})});
    draw(ctx,{year});
    for (const name of expected) assert.ok(rooms.includes(name),name);
  }
});

test('the three later middle-school G rooms are unplayable side rooms in the 1999 intake', () => {
  for(const [year,x,y] of [[1,792,196],[2,515,465],[3,515,182]]) {
    const rooms = [];
    const ctx = new Proxy({fillText(name,u,v){
      if (Math.abs(u-x)<32 && Math.abs(v-y)<26) rooms.push(name);
    }}, {get: (o,k) => o[k] || (() => {})});
    draw(ctx,{year});
    assert.deepEqual(rooms,['別室']);
    assert.equal(hit(x,y,year),null);
  }
});

test('the fifth floor computer room is right of stair A and left of the two final classrooms', () => {
  const names = {};
  const ctx = new Proxy({fillText(name,x,y){names[name]=[x,y];}}, {get: (o,k) => o[k] || (() => {})});
  draw(ctx,{year:1,selected:6});
  assert.ok(names['Ａ階段'][0] < names['ＰＣルーム'][0]);
  assert.ok(names['ＰＣルーム'][0] < names['高3H組'][0]);
  assert.deepEqual(hit(...names['ＰＣルーム'],6),{type:'computer'});
  assert.deepEqual(hit(756,495,6),{type:'computer'});
  for(let year=1;year<6;year++)assert.notEqual(hit(756,495,year)?.type,'computer');
});

test('only the active story flag takes precedence over the map and it clears when the stage ends', () => {
  const context = new Proxy({
    createLinearGradient() { return { addColorStop() {} }; },
  }, { get: (obj, key) => obj[key] ?? (() => {}) });
  const scene = { year: 2, selected: 2, time: 0, practiced: [] };
  draw(context, { ...scene, stage: { kind: 'pool' } });
  assert.deepEqual(hit(218, 236, 2), { type: 'stage' });
  draw(context, { ...scene, stage: { kind: 'dojo' } });
  assert.equal(hit(218, 236, 2), null);
  assert.deepEqual(hit(66, 111, 2), { type: 'stage' });
  draw(context, { ...scene, stage: null });
  assert.equal(hit(66, 111, 2), null);
});

test('each advanced or high-entry heading sits inside the correct clickable room', () => {
  const seen = { '選抜': [], '高入生': [] };
  for (let year = 1; year <= 6; year++) {
    const context = new Proxy({
      fillText(text, x, y) {
        if (seen[text]) seen[text].push(hit(x, y, year)?.label);
      }
    }, { get: (obj, key) => obj[key] ?? (() => {}) });
    draw(context, { year });
  }
  assert.deepEqual(seen['選抜'], ['中3F組', '高1F組', '高2I組', '高3I組']);
  assert.deepEqual(seen['高入生'].sort(), ['高1G組', '高1H組', '高1I組']);
  assert.equal(tag(2,6),'普通教室');
  assert.equal(tag(3,6),'選抜クラス');
  assert.equal(tag(4,7),'高入生');
  assert.equal(tag(5,7),'普通教室');
  assert.equal(tag(6,9),'選抜クラス');
});

test('the dirt ground contains the only handball court, both goals and a separate story flag', () => {
  const labels = [], outlines = [];
  const context = new Proxy({
    fillText(name, x, y) { labels.push({ name, x, y }); },
    strokeRect(x, y, w, h) { outlines.push({ x, y, w, h }); }
  }, { get: (obj, key) => obj[key] ?? (() => {}) });
  draw(context, { year: 6, stage: { kind: 'turf' } });
  const insideGround = ({ x, y, w = 0, h = 0 }) => x >= 159 && x + w <= 420 && y >= 96 && y + h <= 234;
  assert.ok(labels.some(r => r.name === '土のグラウンド' && insideGround(r)));
  const courts = labels.filter(r => r.name === 'ハンドボール');
  assert.equal(courts.length, 1);
  const [label] = courts;
  assert.ok(insideGround(label), 'handball is part of the main ground, not a separate court by the dojo');
  const court = outlines.find(r => insideGround(r) && r.w < 150 && r.w > 75 &&
    label.x > r.x && label.x < r.x + r.w && label.y > r.y && label.y < r.y + r.h);
  assert.ok(court, 'the handball area has its own touchlines');
  for (const end of [court.x, court.x + court.w]) {
    assert.ok(outlines.some(r => insideGround(r) && r.w <= 12 && r.h >= 10 &&
      Math.abs(r.x + r.w / 2 - end) < 9 && Math.abs(r.y + r.h / 2 - label.y) < 4), 'a goal at each end');
  }
  assert.deepEqual(hit(label.x, label.y, 6), {type:'field',court:'handball'});
  assert.deepEqual(hit(307, 135, 6), { type: 'stage' });
  assert.ok(court.y > 135+29, 'the handball court is in front of the field flag');
});
