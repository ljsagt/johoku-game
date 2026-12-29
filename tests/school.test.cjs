const test = require('node:test');
const assert = require('node:assert/strict');
require('../route.js');
require('../school.js');
const S = globalThis.JohokuSchool, R = globalThis.JohokuRoute;

test('the six screen puzzle changes only neighbours, never connects the right edge to the next row', () => {
  assert.equal(S.flipScreens(0,0),0b001011);
  assert.equal(S.flipScreens(0,2),0b100110);
  assert.equal(S.flipScreens(0,3),0b011001);
  for(let n=0;n<6;n++)assert.equal(S.flipScreens(S.flipScreens(33,n),n),33);
  for(const [pattern,solution] of [[63,[2,3]],[5,[0,1,3]]]){
    assert.equal(solution.reduce(S.flipScreens,pattern),0);
  }
});

test('a first sparring win signs the club up early without advancing the year or repeating the prize', () => {
  const p=S.fresh();
  for (const id of ['judo','kendo','shorinji']) {
    const before=p.money;
    assert.equal(S.signClub(p,id),true);
    assert.ok(p.sparred.includes(id));
    assert.equal(p.club,id);
    assert.equal(p.ally,S.martial[id].name);
    assert.equal(p.money,before+50);
    assert.equal(S.signClub(p,id),false);
    assert.equal(p.money,before+50);
    assert.equal(p.stage,0);
    assert.deepEqual(p.practiced,[]);
  }
  assert.deepEqual(S.restore(JSON.parse(JSON.stringify(p))).sparred,p.sparred);
  const old=S.fresh();delete old.sparred;
  assert.deepEqual(S.restore(old).sparred,[]);
});

test('saved alliances keep Yosuke and display the current 選抜クラス name', () => {
  const original={...S.fresh(),year:3,club:'study',ally:'進学クラス'};
  const restored=S.restore(original);
  assert.equal(restored.ally,'選抜クラス');
  assert.equal(restored.club,'study');
  assert.deepEqual(S.restore(restored),restored);
});

test('the three classroom quests and a lost bag use the year and Latin homeroom letter', () => {
  const rooms=S.stages.flat().filter(s=>s.kind==='classroom').map(s=>s.label);
  assert.deepEqual(rooms,['中1A組','中3F組　選抜クラス','高2C組']);
  const old=S.fresh();
  old.practiced=['中一・五組','中三・六組','高二・七組','高三・九組','高3I組'];
  old.bag={food:2,kind:'classroom',label:'高三・八組'};
  delete old.clothes;
  const next=S.restore(old);
  assert.deepEqual(next.practiced,['中1E組','中3F組','高2G組','高3I組']);
  assert.equal(next.bag.label,'高3H組');
  assert.deepEqual(next.clothes,[]);
  assert.deepEqual(S.restore(next),next);
});

test('the school booth sells four pieces of school clothing, separate from cafeteria meals and sweets', () => {
  assert.deepEqual(S.goods.counter.map(g=>g.name),['校章入りシャツ','指定セーター','柔道着','剣道着']);
  const p=S.fresh();
  p.money=2000;p.hp=30;
  for(const item of S.goods.counter){
    const cash=p.money;
    assert.equal(S.buy(p,'counter',item.id),true);
    assert.equal(S.buy(p,'counter',item.id),false,'a second set would charge the same student twice');
    assert.equal(p.money,cash-item.price);
    assert.ok(p.clothes.includes(item.id));
  }
  assert.equal(p.hp,30);
  assert.equal(p.bento,3);
  assert.equal(p.treats,0);
  assert.equal(S.buy(p,'counter','bento'),false);
  assert.equal(S.buy(p,'canteen','judoGi'),false);
  const q=S.restore(JSON.parse(JSON.stringify(p)));
  for(const dress of ['crestShirt','schoolKnit']){
    S.prepare(q,dress);
    assert.equal(q.outfit,dress);
    assert.equal(S.favor(q),0);
    assert.equal(S.inspect(q,()=>0).caught,false);
  }
  const newPupil=S.fresh();
  S.prepare(newPupil,'schoolKnit');
  assert.equal(newPupil.outfit,'standard','only buyers have the official knitwear');
});

test('cafeteria tickets, vending drinks and street purchases each affect only their own inventory', () => {
  const p=S.fresh();
  assert.equal(S.buy(p,'vending','sportsDrink'),false,'do not spend money at full health');
  assert.equal(S.buy(p,'canteen','bento'),true);
  assert.equal(p.bento,4);
  assert.equal(p.money,380);
  p.hp=60;
  assert.equal(S.buy(p,'vending','tea'),true);
  assert.ok(p.hp>60&&p.hp<100);
  assert.equal(S.buy(p,'vending','bento'),false);
  assert.equal(p.bento,4);
  assert.equal(p.treats,0);
  assert.equal(p.snackYear,0);
  assert.equal(S.buy(p,'canteen','lunch',()=>.5),true);
  assert.equal(p.hp,100);
  assert.equal(S.buy(p,'lawson','rice'),true);
  assert.equal(p.bento,5);
  p.money=0;
  const snapshot=JSON.stringify(p);
  for (const [place,goods] of Object.entries(S.goods)) for(const item of goods) assert.equal(S.buy(p,place,item.id),false);
  assert.equal(JSON.stringify(p),snapshot);
});

test('an admission starts without a preset name and carries the chosen name to graduation', () => {
  const p = S.fresh();
  assert.equal(p.name, '');
  p.name = S.pupilName('　城北  太郎  ');
  assert.equal(p.name, '城北 太郎');
  for (let year = 1; year < 7; year++) {
    for (const stage of S.stages[year - 1]) S.win(p, stage.kind);
    if (year < 6) {
      S.homeward(p);
      p.m = 0;
      S.nextYear(p);
    }
  }
  assert.equal(p.place, 'graduation');
  assert.equal(S.restore(JSON.parse(JSON.stringify(p))).name, '城北 太郎');
});

test('the senior calculus lecture only starts in 高3I組 and adds no battle or reward', () => {
  assert.deepEqual(S.stages.slice(0,5).flat().filter(s=>s.kind==='physics'),[]);
  const p={...S.fresh(),year:6,place:'corridor',won:9};
  const before={...p};
  assert.equal(S.nextStage(p).room,'高3I組');
  assert.equal(S.nextStage(p).kind,'physics');
  S.win(p,'physics');
  assert.deepEqual(p,{...before,stage:1,place:'campus'});
  assert.equal(S.nextStage(S.restore(p)).kind,'turf');
  S.win(p,'physics');
  assert.deepEqual(p,{...before,stage:1,place:'campus'},'repeating the class cannot skip the final battle');
  S.win(p,'turf');
  assert.equal(p.won,10);
  assert.equal(S.nextStage(S.restore(p)),null);
});

test('the extra class does not revive the boss or displace a lost bag in older saves', () => {
  for (const place of ['graduation','ending']) {
    const p=S.restore({...S.fresh(),year:6,place,stage:1,won:10});
    assert.equal(S.nextStage(p),null);
    assert.equal(p.place,place);
  }
  const p={...S.fresh(),year:6,stage:0,won:9};
  S.lose(p,'turf');
  const saved=S.restore(p);
  assert.equal(S.nextStage(saved).kind,'turf');
  S.recover(saved);
  assert.equal(S.nextStage(saved).label,'土のグラウンド');
});

test('the last roll call takes place on the old dirt field', () => {
  assert.equal(S.stages[5].at(-1).label, '土のグラウンド');
});

test('the school sports notice foreshadows two missing students without naming the final adviser early', () => {
  const notice=S.stages[3][0].line;
  assert.match(notice,/６人×２組/);
  assert.match(notice,/計10名/);
  assert.doesNotMatch(notice,/肉/);
  assert.match(S.stages[5].at(-1).line,/スポーツ大会/);
});

test('admission accepts Japanese, including a supplementary kanji, but rejects blank or overlong names', () => {
  for (const bad of [null, 123, '　 \t', '\u200B', '一二三四五六七八九十百']) assert.equal(S.pupilName(bad), '');
  assert.equal(S.pupilName('𠮷田一二三四五六七八'), '𠮷田一二三四五六七八');
  assert.equal(S.pupilName('カ\u3099ク'), 'ガク');
});

test('an earlier save can be named without resetting a rare use or granting a second lawyer', () => {
  const p = S.fresh();
  delete p.name;
  delete p.outfit;
  Object.assign(p, {year: 4, lawUsed: true, place: 'campus', money: 731});
  const old = S.restore(p);
  assert.equal(old.name, '');
  assert.equal(old.outfit, 'standard');
  assert.equal(old.year, 4);
  assert.equal(old.money, 731);
  assert.equal(old.lawUsed, true);
  for (const data of [null, {}, {...p, year: 8}, {...p, version: 2}, {...p, stage: -1}, {...p, place:'fight'}, {...p, owned: 'invalid'}])
    assert.equal(S.restore(data), null);
});

test('walking can take every bend with cardinal keys and cannot cut across a building', () => {
  const p=S.fresh();
  for (const sign of [1,-1]) {
    p.direction=sign;
    for(let n=0;n<2400;n++) {
      const ahead=R.at(p.m+sign*.7);
      const x=Math.abs(ahead.dx)>Math.abs(ahead.dy) ? Math.sign(ahead.dx) : 0;
      R.walk(p,{x:x*sign,y:x?0:Math.sign(ahead.dy)*sign},.45);
      const here=R.position(p);
      assert.ok(R.near(here.x,here.y).offset<=4.01);
      if(p.m===(sign>0?R.length:0)) break;
    }
    assert.equal(p.m,sign>0?R.length:0);
  }
});

test('click navigation and express travel cannot jump over a story encounter in either direction', () => {
  const p=S.fresh();
  for(const sign of [1,-1]) {
    p.direction=sign;
    p.m=sign>0?0:R.length;
    p.shopStop=p.trip;
    p.threat=310;
    const goal={m:sign>0?R.length:0,side:0};
    const event=S.travel(p,{goal},900);
    assert.equal(event,'rival');
    assert.equal(p.m,310);
    S.avoid(p,'help');
    assert.equal(S.travel(p,{goal},900),sign>0?'gate':'station');
    assert.equal(p.m,goal.m);
  }
});

test('the shops are between landmarks 6 and 7 on the school side, accessible from both directions', () => {
  const p=S.fresh();
  const [six,seven]=R.stops.slice(4,6);
  for (const shop of R.shops) {
    assert.ok(six.x<shop.x && shop.x<seven.x);
    assert.ok(shop.y>six.y+(seven.y-six.y)*(shop.x-six.x)/(seven.x-six.x));
  }
  for (const sign of [1,-1]) {
    p.trip++;
    p.direction=sign;
    p.threat=null;
    p.m=sign>0?0:R.length;
    const goal={m:sign>0?R.length:0,side:0};
    assert.equal(S.travel(p,{goal},900),'sweets');
    assert.ok(p.m>seven.m,'access via the crosswalk side');
    p.shopStop=p.trip;
    assert.equal(S.travel(p,{goal},900),sign>0?'gate':'station');
  }
});

test('a snack is bought and eaten on the spot, with a shared break bonus once per grade', () => {
  const p=S.fresh();
  p.hp=30;
  p.money=5;
  assert.equal(S.snack(p,0),false);
  assert.equal(p.hp,30);
  p.money=200;
  assert.equal(S.snack(p,0),true);
  assert.equal(p.money,200-S.snacks[0].price);
  assert.equal(p.maxHp,105);
  assert.ok(p.hp>30);
  S.snack(p,1);
  assert.equal(p.maxHp,105);
  assert.equal(p.treats,2);
});

test('station, railway, 17 m dogleg, Kawagoe highway and front gate remain in walking order both ways', () => {
  assert.ok(R.length > 800 && R.length < 850);
  assert.deepEqual(R.stops.map(a=>a.key), ['station','crossing','turn','school','highway','signal','gate']);
  assert.ok(Math.abs(R.stops[3].m - R.stops[2].m - 17) < 2);
  for (let m=0;m<R.length;m+=1.75) {
    const pos=R.at(m);
    assert.ok(Math.abs(R.near(pos.x,pos.y).m - m)<.01);
  }
  assert.equal(R.at(-9).m,0);
  assert.equal(R.at(1e5).m,R.length);
  assert.equal(R.next(0,1).key,'crossing');
  assert.equal(R.next(R.length,-1).key,'signal');
});

test('only untidy arrivals get scolded, confiscation lasts until home and can be avoided', () => {
  const p=S.fresh();
  assert.equal(S.inspect(p).scolded,true);
  assert.equal(p.phone,'held');
  assert.equal(p.place,'walk','inspection leaves the pupil free in the forecourt');
  assert.equal(p.evidence.length,1);
  S.homeward(p);
  assert.equal(p.direction,-1);
  assert.equal(p.phone,'hidden');
  const q=S.fresh();
  S.prepare(q);
  assert.equal(S.inspect(q).scolded,false);
  assert.equal(q.phone,'hidden');
});

test('a tidy school uniform is safe, other shirts and knitwear trade a better impression for a real inspection risk', () => {
  for(const id of ['standard','shirt','knit']){
    const p=S.fresh();
    const {risk,favor}=S.styles[id];
    S.prepare(p,id);
    assert.equal(p.outfit,id);
    assert.equal(p.phone,'hidden');
    const checked=S.inspect(p,()=>0);
    assert.equal(checked.caught,id!=='standard');
    assert.equal(checked.phone,false);
    assert.equal(favor>0,id!=='standard');
    assert.equal(risk>0,id!=='standard');
    assert.ok(risk<1);
    const lucky=S.fresh();
    S.prepare(lucky,id);
    assert.equal(S.inspect(lucky,()=>risk).scolded,false);
    assert.equal(JSON.parse(JSON.stringify(p)).outfit,id);
  }
});

test('switching outfits uses the current style and never stacks affection', () => {
  const p=S.fresh();
  for(let i=0;i<3;i++)S.prepare(p,'knit');
  assert.equal(S.favor(p),2);
  S.prepare(p,'shirt');
  assert.equal(S.favor(p),1);
  S.prepare(p,'standard');
  assert.equal(S.favor(p),0);
});

test('extortion is optional, never repeats within a trip, never creates a debt or targets a real school', () => {
  const p=S.fresh();
  S.rollEvent(p,()=>0.9);
  assert.equal(p.threat,null);
  S.rollEvent(p,()=>.1);
  assert.ok(p.threat>120 && p.threat<R.length-70);
  p.money=20;
  S.avoid(p,'pay');
  assert.equal(p.money,0);
  assert.equal(p.threat,null);
  S.rollEvent(p,()=>.1);
  S.avoid(p,'help');
  assert.ok(p.evidence.includes('witness'));
});

test('rare command responds to a PE teacher only, and proof and exhaustion survive replay', () => {
  const p=S.fresh();
  for(const k of ['poster','witness','witness']) S.evidence(p,k);
  assert.equal(S.canCall(p,true),false);
  S.evidence(p,'pages');
  assert.equal(S.canCall(p,false),false);
  assert.equal(S.canCall(p,true),true);
  assert.equal(S.call(p,{canLawyer:true,act:()=>false}),false);
  assert.equal(p.lawUsed,false);
  assert.equal(S.call(p,{canLawyer:true,act:n=>n==='lawyer'}),true);
  assert.equal(S.canCall(JSON.parse(JSON.stringify(p)),true),false);
  S.lose(p,'soccer');
  assert.equal(S.canCall(p,true),false);
});

test('only the fictional PE opponents have three distinct orders to challenge', () => {
  for(const id of ['recruit','dojo','soccer','turf','practice']) {
    const questions=S.orders[id];
    assert.equal(questions.length,3);
    assert.equal(new Set(questions.map(q=>q[0])).size,3);
    for(const [order,reason,other] of questions){
      assert.ok(order && reason && other);
      assert.notEqual(reason,other);
    }
  }
  for(const id of ['relay','pool','student'])assert.equal(S.orders[id],undefined);
  assert.ok(S.orders.turf[2][1].includes('17'));
  const [claim,reply]=S.orders.turf[1];
  assert.match(claim,/17＋6.*21/);
  assert.ok(reply.includes(String(17+6)));
});

test('loss causes school-bag recovery and shaving, without erasing skills or allowing double refunds', () => {
  const p=S.fresh();
  p.equipped='ruler'; p.owned.push('ruler'); p.ability=[1,0,1];
  const before=p.money, food=p.bento;
  S.lose(p,'soccer');
  assert.ok(p.bald && p.bag && p.money < before);
  assert.equal(p.equipped,'ruler');
  assert.deepEqual(p.ability,[1,0,1]);
  assert.equal(p.place,'nurse');
  S.recover(p);
  assert.equal(p.bento,food);
  S.recover(p);
  assert.equal(p.bento,food);
});

test('all six years finish without a date, a random encounter, an arcade win or using a lawyer', () => {
  const p=S.fresh();
  const events=[];
  for(let year=1;year<=6;year++){
    assert.equal(p.year,year);
    S.prepare(p); S.inspect(p);
    for(let n=0;S.nextStage(p)&&n<6;n++){
      const stage=S.nextStage(p);
      events.push(stage.kind);
      S.begin(p,stage.kind);
      S.win(p,stage.kind);
    }
    assert.equal(S.nextStage(p),null);
    if(year<6){ S.homeward(p); S.nextYear(p); }
  }
  assert.equal(events.filter(x=>x==='festival').length,1);
  for(const k of ['pool','soccer','dojo','relay','turf','sugar']) assert.ok(events.includes(k));
  assert.equal(p.evidence.length,3);
  assert.equal(p.place,'graduation');
  assert.equal(p.lawUsed,false);
  assert.equal(p.year,6);
});
