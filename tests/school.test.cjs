const test = require('node:test');
const assert = require('node:assert/strict');
// The server imports school.js on its own, without index.html or any browser globals.
require('../school.js');
const S = globalThis.JohokuSchool, R = globalThis.JohokuRoute;

test('Omura takes at most one hundred yen per save, separate from all other street encounters',()=>{
  for(const money of [0,46,100,1000]){
    const old={...S.fresh(),money,memories:['omura'],year:6,hp:1,ability:[70,70,70]};
    delete old.omuraPaid;
    const p=S.restore(old),before=structuredClone(p),loss=Math.min(money,100);
    assert.equal(S.omuraResult(p),loss);
    assert.deepEqual(p,{...before,money:money-loss,omuraPaid:true},'the event must not penalize progress or gear');
    const replay=S.restore(JSON.parse(JSON.stringify(p)));
    replay.money+=300;
    assert.equal(S.omuraResult(replay),0);
    assert.equal(replay.money,money-loss+300,'earning more later does not reset the encounter');
  }
});

function finish(p,stage){
  S.win(p,stage.kind,stage.exam);
}
function finishFirstYear(p){
  for(const stage of S.stages[0])finish(p,stage);
  S.homeward(p);S.nextYear(p);
}

test('the first classroom sets up the unwanted rugby signup before the player agrees to fight', () => {
  const opening=S.nextStage(S.fresh());
  assert.equal(opening.room,'中1A組');
  assert.equal(opening.name,'二宮先生の見学者名簿');
  for(const term of ['小川','ラグビー部','見学','名前','仮入部担当','二宮先生','ニノキン','全員入部'])assert.ok(opening.line.includes(term),term);
  assert.match(opening.line,/名簿を取り返そう/);
  assert.doesNotMatch(JSON.stringify([S.stages,S.snacks]),/オカ|腕章/);
});

test('legacy saves with just a classroom label still reopen at that doorway', () => {
  const p={...S.fresh(),place:'corridor',hall:{label:'高3I組'}};
  assert.deepEqual(S.restore(p).hall,{label:'高3I組'});
  assert.deepEqual(S.restore({...p,hall:{label:'中一・五組'}}).hall,{label:'中1E組'});
  for(const hall of [{label:'高3I組',x:12},{label:'高3I組',x:null,y:null},{label:'<b>'}]){
    assert.equal(S.restore({...p,hall}).hall,undefined);
  }
});

test('new pupils start unarmed and old saves keep their selected weapon without using an equipment slot', () => {
  const p=S.fresh();
  assert.equal(p.weapon,0);
  assert.equal(p.melee,'wipe');
  assert.deepEqual(p.weapons,['chalk','wipe','ruler','broom','bag']);
  for(const weapon of [1,3]){
    const old={...p,weapon};
    delete old.weapons;delete old.melee;
    assert.deepEqual(S.restore(old),{...p,weapon});
  }
  for(const melee of ['wipe','ruler','broom','bag']){
    const q=S.restore({...p,weapon:3,melee});
    finishFirstYear(q);
    assert.equal(q.year,2);
    assert.equal(q.equipped,'shield');
    assert.equal(q.weapon,3);
    assert.equal(q.melee,melee);
    assert.deepEqual(S.restore(JSON.parse(JSON.stringify(q))),q);
  }
});

test('right click defaults to owned chalk even when empty and never grants missing gear or locked techniques',()=>{
  const old=S.fresh();
  assert.equal(old.rightAction,'chalk');
  delete old.rightAction;
  old.chalk=0;
  assert.equal(S.restore(old).rightAction,'chalk');
  assert.equal(S.restore({...old,weapons:[]}).rightAction,'area');
  const p={...old,level:3,learned:['counter'],weapons:['chalk'],owned:['ruler']};
  for(const rightAction of ['counter','guard','ruler','constructor','<tag>',null,{},['chalk']]){
    assert.equal(S.restore({...p,rightAction}).rightAction,'area');
  }
});

test('right click can bind a weapon, current club or any learned technique independently of primary and quick slots',()=>{
  const p={...S.fresh(),weapon:3,melee:'broom',level:7,learned:Object.keys(S.techniques),technique:'combo',chalk:0};
  for(const id of ['area','special','fist',...p.weapons,...p.learned]){
    assert.equal(S.rightAction(p,id),id);
    const q=S.restore(JSON.parse(JSON.stringify({...p,rightAction:id})));
    assert.deepEqual([q.weapon,q.melee,q.technique,S.rightAction(q)],[3,'broom','combo',id]);
    assert.deepEqual(S.restore(q),q);
    S.join(q,'rugby');
    assert.equal(S.rightAction(q),id);
  }
});

test('a PE confiscation clears only weapon bindings and later pickups keep valid choices',()=>{
  for(const id of ['area','special','fist','guard','return',...S.fresh().weapons]){
    const p={...S.fresh(),weapon:3,melee:'bag',rightAction:id,level:4,learned:['guard','scatter','return']};
    const expected=p.weapons.includes(id)?'area':id;
    S.lose(p,'classroom','中1B組');
    assert.equal(p.rightAction,id);
    S.lose(p,'classroom','中1B組',true);
    assert.equal(p.rightAction,expected);
    p.place='campus';
    S.recover(p);
    S.arm(p,'bag');
    p.weapon=3;
    S.arm(p,'ruler');
    S.arm(p,'chalk');
    const q=S.restore(p);
    assert.deepEqual([q.weapon,q.melee,q.rightAction],[3,'bag',expected]);
  }
});

test('only a PE defeat confiscates weapons, and recovering the school bag or advancing a year cannot restore them', () => {
  const p={...S.fresh(),weapon:3,melee:'bag',owned:['ruler','disk'],equipped:'ruler',clothes:['kendoGi']};
  S.lose(p,'classroom','中1F組',true);
  const q=S.restore(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(q.bag,{kind:'classroom',label:'中1F組',food:3,confiscated:true});
  assert.deepEqual(q.weapons,[]);
  assert.deepEqual(q.owned,['ruler','disk']);
  assert.deepEqual(q.clothes,['kendoGi']);
  assert.equal(q.equipped,'ruler');
  assert.equal(q.weapon,0);
  assert.equal(q.melee,'wipe');
  assert.equal(q.chalk,0);
  S.recover(q);
  assert.equal(q.bento,3);
  finishFirstYear(q);
  assert.equal(q.year,2);
  assert.deepEqual(q.weapons,[]);
  assert.equal(q.chalk,0);
  assert.equal(S.arm(q,'ruler'),true);
  assert.equal(q.melee,'ruler');
  assert.equal(q.weapon,0,'picking something up does not force a switch');
  q.weapon=3;
  S.lose(q,'classroom','高2C組',false);
  assert.ok(!q.bag.confiscated);
  assert.deepEqual(q.weapons,['ruler']);
  assert.equal(q.chalk,0);
  assert.equal(S.arm(q,'constructor'),false);
  assert.equal(S.arm(q,'chalk'),true);
  assert.equal(q.chalk,12);
  q.chalk=1;
  S.arm(q,'chalk');
  assert.equal(q.weapon,3);
  assert.equal(q.chalk,12);
  assert.deepEqual(q.weapons,['ruler','chalk']);
  assert.deepEqual(S.restore(q),q);
});

test('cloud profiles preserve side quests, aliases, daily flags and positions across repeated restores', () => {
  const p={...S.fresh(),name:'𠮷田 太郎',year:5,stage:1,place:'corridor',day:13,trip:8,shopStop:8,
    m:R.shopTurn,side:-1.75,direction:-1,threat:331,phone:'held',firstAid:true,
    scolded:4,baldDays:2,bald:true,shaves:2,won:8,encounters:2,festival:'stars',
    treats:6,snackYear:4,arcadeWin:true,arcadeBest:820,owned:['box','disk'],equipped:'disk',
    practiced:['中3F組','高3I組'],clothes:['schoolKnit','judoGi'],outfit:'schoolKnit',
    sparred:['judo'],ability:[2,1,3],level:7,
    hall:{label:'高2G組',x:2355.5,y:81.4},outside:{x:304.8,y:539}};
  for(const [club,ally] of [['track','バスケ部'],['soccer','バドミントン部'],['rugby','アメフト部'],['judo','柔道部']]){
    const saved={...p,club,ally};
    assert.deepEqual(S.restore(S.restore(JSON.parse(JSON.stringify(saved)))),saved);
  }
  assert.equal(S.restore({...p,ally:'剣道部',club:'track'}).club,'kendo');
  assert.equal(S.restore({...p,hall:{...p.hall,label:'高二・七組'}}).hall.label,'高2G組');
});

test('saved markup, unknown IDs and nested objects cannot reach inventory, ally or lost-bag HTML', () => {
  const bad='<img>',obj={toString:null};
  const p=S.restore({...S.fresh(),name:bad,ally:bad,club:'constructor',outfit:obj,phone:bad,
    owned:[bad,'constructor','disk','disk',obj],equipped:bad,evidence:['pages',bad],
    ability:[2,bad,obj,5],bento:bad,points:bad,festival:obj,day:obj,extra:bad,
    weapons:[obj,'ruler',bad],weapon:2,melee:bad,practiced:['中1G組','高3I組',obj,bad],
    clothes:[obj,'judoGi',bad],sparred:[obj,'kendo',bad],outside:{x:9,y:22,html:bad},
    hall:{label:bad,x:42,y:95},bag:{food:1,kind:'dojo',label:bad,html:bad}});
  assert.ok(p);
  assert.equal(p.name,'');
  assert.equal(p.ally,'');
  assert.equal(p.club,'');
  assert.equal(p.outfit,'standard');
  assert.deepEqual(p.ability,[2,0,0]);
  assert.deepEqual(p.owned,['disk']);
  assert.equal(p.equipped,'');
  assert.ok(!('evidence' in p));
  assert.deepEqual(p.weapons,['ruler']);
  assert.equal(p.weapon,0);
  assert.equal(p.chalk,0);
  assert.equal(p.melee,'wipe');
  assert.deepEqual(p.clothes,['judoGi']);
  assert.deepEqual(p.sparred,['kendo']);
  assert.deepEqual(p.practiced,['高3I組']);
  assert.deepEqual(p.bag,{food:1,kind:'dojo',label:''});
  assert.deepEqual(p.outside,{x:9,y:22});
  assert.equal(p.hall,undefined);
  assert.equal(p.extra,undefined);
  assert.ok(!JSON.stringify(p).includes(bad));
  assert.deepEqual(S.restore(p),p);
});

test('a malformed nurse save cannot start a broken retrieval and invalid positions are discarded', () => {
  const p=S.fresh();
  for(const bag of [null,[],true,{kind:'constructor',food:1},{kind:'turf',food:'1'}]){
    assert.equal(S.restore({...p,place:'nurse',bag}),null);
  }
  const q=S.restore({...p,m:1e99,side:-1e99,threat:1e99,hall:{label:'高2A組',x:2,y:'3'},outside:{x:Infinity,y:31}});
  assert.equal(q.m,R.length);
  assert.equal(q.side,-4);
  assert.equal(q.threat,null);
  assert.equal(q.hall,undefined);
  assert.equal(q.outside,undefined);
});

test('old saves start with no disciplinary record and only a deliberate action increases ワル度', () => {
  const old=S.fresh();
  for(const key of ['bad','suspensions','summons','motherDue','styleYear','sampleYear','summonYear'])delete old[key];
  const p=S.restore(old);
  assert.equal(p.bad,0);
  assert.equal(p.suspensions,0);
  assert.equal(p.summons,0);
  assert.equal(p.motherDue,false);
  assert.equal(S.mischief(p,'style').used,false);
  assert.equal(S.mischief(p,'constructor').used,false);
  S.prepare(p,'shirt');
  assert.equal(p.bad,0);
  assert.equal(S.mischief(p,'style').gain,8);
  S.prepare(p,'knit');
  assert.equal(S.mischief(p,'style').used,false);
  assert.equal(S.mischief(p,'arcade').gain,5);
  assert.equal(S.mischief(p,'date').gain,12);
  assert.equal(p.bad,25);
  const q=S.restore(p);
  assert.equal(S.mischief(q,'style').used,false);
  assert.equal(S.inspect(q,()=>0).caught,true);
  assert.equal(q.scolded,1);
  assert.equal(q.bad,25,'the gate check does not count the outfit a second time');
});

test('a food sample can be taken once per grade, even at full HP, and stricter discipline costs days only', () => {
  const p=S.fresh();
  const first=S.mischief(p,'sample',()=>.5);
  assert.deepEqual(first,{used:true,gain:20,healed:0,caught:false,summoned:false});
  assert.equal(p.bento,3,'a full bag does not cancel the prank or add a fourth lunch');
  const q=S.restore(p);
  assert.equal(S.mischief(q,'sample').used,false);
  assert.deepEqual(q,p);
  finishFirstYear(q);
  q.hp=50;q.bad=60;q.bald=true;q.baldDays=3;q.bento=2;
  const day=q.day,lunch=q.bento;
  const second=S.mischief(q,'sample',()=>.5);
  assert.equal(second.caught,true);
  assert.equal(second.healed,30);
  assert.equal(q.bento,lunch+1);
  assert.equal(q.hp,80);
  assert.equal(q.bad,80);
  assert.equal(q.suspensions,1);
  assert.equal(q.day,day+3);
  assert.equal(q.bald,false);
  assert.equal(q.year,2);
  assert.equal(S.nextStage(q).kind,'pool');
  assert.deepEqual(S.restore(q),q);
});

test('a pending parent visit survives saving and can be resolved once without skipping the current event', () => {
  const p=S.fresh();
  for(let i=0;i<20;i++)S.mischief(p,'arcade',()=>.999);
  assert.equal(p.bad,100);
  assert.equal(p.summons,1);
  assert.equal(p.motherDue,true);
  const q=S.restore(p);
  assert.equal(S.meetMother(q),true);
  assert.equal(S.meetMother(q),false);
  assert.equal(q.day,2);
  assert.equal(q.motherDue,false);
  assert.equal(S.nextStage(q).kind,'classroom');
  assert.equal(S.mischief(q,'arcade',()=>0).summoned,false);
  finishFirstYear(q);
  assert.equal(S.mischief(q,'arcade',()=>.999).summoned,true);
  assert.equal(q.bad,100);
  assert.equal(q.summons,2);
  assert.equal(S.restore({...p,bad:500}).bad,100);
});

test('the gate uses the displayed risk and visible phones are always confiscated', () => {
  for(const [bad,shirt,knit] of [[0,.15,.27],[100,.70,.90]]){
    const p={...S.fresh(),bad};
    assert.equal(S.risk(p,'shirt'),shirt);
    assert.equal(S.risk(p,'knit'),knit);
    for(const id of ['standard','schoolKnit','crestShirt'])assert.equal(S.risk(p,id),0);
    S.prepare(p,'knit');
    p.phone='visible';
    const report=S.inspect(p,()=>.5);
    assert.equal(report.caught,bad===100);
    assert.equal(p.phone,'held');
    assert.equal(p.scolded,1);
  }
});

test('the six screen puzzle changes only neighbours, never connects the right edge to the next row', () => {
  assert.equal(S.flipScreens(0,0),0b001011);
  assert.equal(S.flipScreens(0,2),0b100110);
  assert.equal(S.flipScreens(0,3),0b011001);
  for(let n=0;n<6;n++)assert.equal(S.flipScreens(S.flipScreens(33,n),n),33);
  for(const [pattern,solution] of [[63,[2,3]],[5,[0,1,3]]]){
    assert.equal(solution.reduce(S.flipScreens,pattern),0);
  }
});

test('the kendo adviser introduces his own club, leaving the senior as the practice opponent',()=>{
  assert.match(S.clubs.kendo.line,/顧問のヒャックマン/);
  assert.equal(S.martial.kendo.name,'剣道部');
});

test('the coach tips give no false promise of a floor warning at close range',()=>{
  for(const style of ['judo','shorinji']){
    assert.doesNotMatch(S.martial[style].hint,/赤い円/);
    assert.match(S.martial[style].hint,/予告なし/);
  }
  for(const hint of [S.martial.kendo.hint,S.stages[1][2].hint,S.stages[4].find(s=>s.exam==='geography').hint]){
    assert.match(hint,/予告なし/);
    assert.match(hint,/帯/,'the distant lunge and rifle can still be sidestepped');
  }
});

test('a first sparring win signs the club up early without advancing the year or repeating the prize', () => {
  const p=S.fresh();
  for (const id of ['judo','kendo','shorinji','basket','archery']) {
    const before=p.money;
    assert.equal(S.signClub(p,id),true);
    assert.ok(p.sparred.includes(id));
    const bonus=id==='basket'?'track':id; // The existing basketball alliance grants track's quick step.
    assert.equal(p.club,bonus);
    assert.equal(p.ally,S.martial[id].name);
    assert.equal(S.restore(JSON.parse(JSON.stringify(p))).club,bonus,'return to the same ally after changing devices');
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

test('lunch purchases must fit in full before either shop can charge the pupil',()=>{
  for(const [place,id,held] of [['canteen','bento',3],['canteen','double',3],['canteen','double',2],['lawson','rice',3]]){
    const p={...S.fresh(),hp:30,bento:held};
    const item=S.goods[place].find(g=>g.id===id);
    assert.equal(S.canBuy(p,place,item),false,'disable the unavailable item even when HP is low');
    assert.equal(S.buy(p,place,id),false);
    assert.deepEqual([p.bento,p.money],[held,500]);
  }
  const p={...S.fresh(),bento:1};
  assert.equal(S.buy(p,'canteen','double'),true);
  assert.deepEqual([p.bento,p.money],[3,300]);
  p.hp=40;
  assert.equal(S.buy(p,'canteen','lunch'),true,'a full bag still allows eating at the counter');
});

test('cafeteria tickets, vending drinks and street purchases each affect only their own inventory', () => {
  const p=S.fresh();
  p.bento=1;
  assert.equal(S.buy(p,'vending','sportsDrink'),false,'do not spend money at full health');
  assert.equal(S.buy(p,'canteen','bento'),true);
  assert.equal(p.bento,2);
  assert.equal(p.money,380);
  p.hp=60;
  assert.equal(S.buy(p,'vending','tea'),true);
  assert.ok(p.hp>60&&p.hp<100);
  assert.equal(S.buy(p,'vending','bento'),false);
  assert.equal(p.bento,2);
  assert.equal(p.treats,0);
  assert.equal(p.snackYear,0);
  assert.equal(S.buy(p,'canteen','lunch',()=>.5),true);
  assert.equal(p.hp,100);
  assert.equal(S.buy(p,'lawson','rice'),true);
  assert.equal(p.bento,3);
  p.money=0;
  const snapshot=JSON.stringify(p);
  for (const [place,goods] of Object.entries(S.goods)) for(const item of goods) assert.equal(S.buy(p,place,item.id),false);
  assert.equal(JSON.stringify(p),snapshot);
});

test('an admission starts without a preset name and carries the chosen name to graduation', () => {
  const p = S.fresh();
  assert.equal(p.name, '');
  p.name = S.pupilName('　J北  太郎  ');
  assert.equal(p.name, 'J北 太郎');
  for (let year = 1; year < 7; year++) {
    for (const stage of S.stages[year - 1]) finish(p,stage);
    if (year < 6) {
      S.homeward(p);
      p.m = 0;
      S.nextYear(p);
    }
  }
  assert.equal(p.place, 'graduation');
  assert.equal(S.restore(JSON.parse(JSON.stringify(p))).name, 'J北 太郎');
});

test('the senior calculus lecture only starts in 高3I組 and adds no battle or reward', () => {
  assert.deepEqual(S.stages.slice(0,5).flat().filter(s=>s.kind==='physics'),[]);
  const p={...S.fresh(),year:6,place:'corridor',won:9};
  const before={...p};
  assert.equal(S.nextStage(p).room,'高3I組');
  assert.equal(S.nextStage(p).kind,'physics');
  S.win(p,'physics');
  assert.deepEqual(p,{...before,stage:1});
  assert.equal(S.nextStage(S.restore(p)).exam,'physics');
  S.win(p,'physics');
  assert.deepEqual(p,{...before,stage:1},'repeating the class cannot skip the final battle');
  assert.equal(S.nextStage(p).exam,'physics','the practical follows the lecture in the same classroom');
  S.win(p,'exam','physics');
  assert.equal(S.nextStage(S.restore(p)).exam,'yosan');
  S.win(p,'exam','physics');
  assert.equal(S.nextStage(p).exam,'yosan','a repeated physics victory must not clear homeroom');
  S.win(p,'exam','yosan');
  assert.equal(S.nextStage(p).kind,'turf');
  S.win(p,'turf');
  assert.equal(p.won,10);
  assert.equal(p.application,'choose','beating the final coach opens the university form before the ceremony');
  for(const step of ['choose','rewrite','result']){
    assert.equal(S.restore({...p,application:step}).application,step);
  }
  assert.equal(S.restore({...p,application:'made-up'}).application,undefined);
  assert.equal(S.restore({...p,place:'ending'}).application,undefined,'a diploma is never sent back to admissions');
  assert.equal(S.nextStage(S.restore(p)),null);
});

test('the extra class does not revive the boss or displace a lost bag in older saves', () => {
  for (const place of ['graduation','ending']) {
    const p=S.restore({...S.fresh(),year:6,place,stage:1,won:10});
    assert.equal(S.nextStage(p),null);
    assert.equal(p.place,place);
    assert.equal(p.application,undefined,'pre-existing graduation checkpoints still play as saved');
  }
  const p={...S.fresh(),year:6,stage:0,won:9};
  S.lose(p,'turf');
  const saved=S.restore(p);
  assert.equal(S.nextStage(saved).kind,'turf');
  S.recover(saved);
  assert.equal(S.nextStage(saved).label,'体育科教員室');
});

test('肉 is the relay opponent and returns for the last roll call in the staffroom', () => {
  const duels=S.stages.flat().filter(s=>S.teachers[s.coach]==='肉');
  assert.deepEqual(duels,[S.stages[3][0],S.stages[5].at(-1)]);
  assert.equal(duels[0].kind,'relay');
  assert.match(duels[0].label,/ラグビー場/);
  assert.doesNotMatch(JSON.stringify(duels),/根上先生/);
  assert.equal(duels[1].kind,'turf','keep the stage ID used by old saves');
  assert.equal(duels[1].label,'体育科教員室');
  assert.match(S.stages[5].at(-2).ending,/共通棟.*体育科教員室/);
});

test('the last roll call recalls the two missing runners from the first match', () => {
  const notice=S.stages[3][0].line;
  assert.match(notice,/６人×２組/);
  assert.match(notice,/計10名/);
  assert.match(notice,/肉/);
  assert.match(S.stages[5].at(-1).line,/スポーツ大会/);
});

test('admission accepts Japanese, including a supplementary kanji, but rejects blank or overlong names', () => {
  for (const bad of [null, 123, '　 \t', '\u200B', '一二三四五六七八九十百']) assert.equal(S.pupilName(bad), '');
  assert.equal(S.pupilName('𠮷田一二三四五六七八'), '𠮷田一二三四五六七八');
  assert.equal(S.pupilName('カ\u3099ク'), 'ガク');
});

test('an earlier save can be named without resetting the grade or pocket money', () => {
  const p = S.fresh();
  delete p.name;
  delete p.outfit;
  Object.assign(p, {year: 4, place: 'campus', money: 731});
  const old = S.restore(p);
  assert.equal(old.name, '');
  assert.equal(old.outfit, 'standard');
  assert.equal(old.year, 4);
  assert.equal(old.money, 731);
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

test('the half-length commute keeps the station, railway, 17 m dogleg, highway and gate in walking order', () => {
  assert.ok(R.length>390&&R.length<450);
  assert.equal(R.segments.length,31,'keep every bend, including the small ones');
  const metres=R.points.slice(1).reduce((n,[x,y],i)=>n+Math.hypot(x-R.points[i][0],y-R.points[i][1]),0);
  assert.ok(Math.abs(metres-R.length)<.001,'the actual street geometry must be shorter');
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
  assert.ok(!('evidence' in p),'inspection no longer awards a poster');
  S.homeward(p);
  assert.equal(p.direction,-1);
  assert.equal(p.phone,'hidden');
  const q=S.fresh();
  S.prepare(q);
  assert.equal(S.inspect(q).scolded,false);
  assert.equal(q.phone,'hidden');
});

test('only a real morning confiscation chooses one of five lines, separately from outfit risk',()=>{
  const remarks=['おい、そのポケット。放課後まで預かるぞ','かっこいいメカ','独裁寡頭制','警察呼ばれたら','カノジョでもいるのか？'];
  for(const [i,text] of remarks.entries()){
    const p={...S.fresh(),outfit:'shirt',phone:'visible'};
    const rolls=[.999,(i+.5)/5];
    const {remark,caught}=S.inspect(p,()=>rolls.shift());
    assert.equal(caught,false);
    assert.ok(remark?.includes(text),text);
    assert.equal(rolls.length,0);
    assert.equal(p.phone,'held');
    assert.equal(p.scolded,1);
    S.inspect(p,()=>assert.fail('no second confiscation while on campus'));
  }
  const p=S.fresh();
  S.prepare(p);
  let rolls=0;
  assert.ok(!S.inspect(p,()=>{rolls++;return .5;}).remark);
  assert.equal(rolls,1,'a concealed phone only gets the ordinary outfit check');
});

test('the gate checks a visible phone each morning, never on campus or on the return trip',()=>{
  const p={...S.fresh(),bad:55,weapon:3,melee:'ruler'};
  for(let year=1;year<=6;year++){
    assert.equal(p.year,year);
    assert.equal(p.phone,'visible');
    const {money,bad,weapons,melee}=p;
    assert.equal(S.inspect(p).phone,true);
    assert.equal(p.scolded,year);
    const saved=S.restore(JSON.parse(JSON.stringify(p)));
    assert.equal(saved.phone,'held');
    assert.deepEqual([saved.money,saved.bad,saved.weapons,saved.melee],[money,bad,weapons,melee]);
    const again={...saved,phone:'visible',tidy:false};
    const before={...again};
    assert.equal(S.inspect(again).phone,false);
    assert.deepEqual(again,before,'walking back to the gate is not another arrival');
    for(const stage of S.stages[year-1])finish(p,stage);
    if(year===6)break;
    S.homeward(p);
    const goingHome={...p};
    assert.equal(S.inspect(p).scolded,false);
    assert.deepEqual(p,goingHome,'passing the teacher at dismissal does not restart school');
    S.nextYear(p);
  }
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
  assert.equal(p.threat,null);
  assert.equal(p.encounters,2);
});

test('old saves discard retired commands and trap equipment, keeping the hand-held eraser and class progress',()=>{
  const p={...S.fresh(),year:5,stage:1,weapon:3,melee:'wipe',rightAction:'wipe',owned:['stamp']};
  const legacy={...p,owned:['eraser','stamp'],equipped:'eraser',
    evidence:['poster','witness','pages'],lawUsed:true,psyWins:3};
  const restored=S.restore(legacy);
  for(const key of ['evidence','lawUsed','psyWins']){
    assert.ok(!(key in p),key);
    assert.ok(!(key in restored),key);
  }
  assert.deepEqual(restored,p);
  assert.deepEqual(S.restore(restored),p);
  assert.equal(S.restore({...legacy,equipped:'stamp'}).equipped,'stamp');
});

test('the ethics class still awards money and growth without granting a door trap',()=>{
  const p={...S.fresh(),year:5};
  const {money,level,points}=p;
  assert.equal(S.win(p,'classroom'),'');
  assert.deepEqual([p.money,p.level,p.points],[money+100,level+1,points+1]);
  assert.deepEqual(p.owned,[]);
  assert.equal(S.gear.eraser,undefined);
  assert.equal(S.award(p,'eraser'),'');
  assert.ok(p.weapons.includes('wipe'));
  assert.equal(S.nextStage(p).kind,'lab');
});

test('admission, first victories, practicals and next year all respect the same three-lunch limit',()=>{
  const p=S.fresh();
  assert.equal(p.bento,3);
  S.win(p,'classroom');
  assert.equal(p.bento,3);
  S.win(p,'exam','mentor');
  assert.equal(p.bento,3);
  p.bento=0;
  finishFirstYear(p);
  assert.equal(p.bento,3,'a new school year replenishes lunches');
  p.bento=1;
  S.win(p,'pool');
  assert.equal(p.bento,2,'the first fight still awards one lunch when there is room');
});

test('old saves, repeated defeats and recovery cannot stockpile more than three lunches',()=>{
  const p=S.restore({...S.fresh(),bento:10,bag:{kind:'pool',food:7}});
  assert.deepEqual([p.bento,p.bag.food],[3,3]);
  S.lose(p,'pool');
  assert.deepEqual([p.bento,p.bag.food],[0,3]);
  p.bento=2;
  S.recover(p);
  assert.deepEqual([p.bento,p.bag],[3,null],'the bag may only refill free slots');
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

test('all six years finish without a date, a random encounter, an arcade win or collecting evidence', () => {
  const p=S.fresh();
  const events=[];
  for(let year=1;year<=6;year++){
    assert.equal(p.year,year);
    S.prepare(p); S.inspect(p);
    for(let n=0;S.nextStage(p)&&n<6;n++){
      const stage=S.nextStage(p);
      events.push(stage.kind);
      finish(p,stage);
    }
    assert.equal(S.nextStage(p),null);
    if(year<6){ S.homeward(p); S.nextYear(p); }
  }
  assert.equal(events.filter(x=>x==='festival').length,1);
  for(const k of ['pool','soccer','dojo','relay','turf','sugar']) assert.ok(events.includes(k));
  assert.ok(!('evidence' in p));
  assert.equal(p.place,'graduation');
  assert.equal(p.year,6);
});

test('techniques have their own points and each advanced move follows its matching starting move',()=>{
  const p=S.fresh();
  assert.equal(S.unspent(p),0);
  assert.equal(S.learn(p,'combo'),false);
  p.level=2;p.points=1;
  assert.equal(S.learn(p,'hook'),false);
  assert.ok(S.learn(p,'combo'));
  assert.equal(S.unspent(p),0);
  assert.equal(S.learn(p,'guard'),false);
  p.level++;
  assert.equal(S.learn(p,'counter'),false);
  assert.ok(S.learn(p,'hook'));
  assert.equal(p.technique,'hook');
  assert.equal(S.unspent(p),0);
  assert.ok(S.learn(p,'combo'),'can re-equip without paying twice');
  assert.deepEqual(p.learned,['combo','hook']);
  assert.equal(p.technique,'combo');
  assert.equal(p.points,1);
  assert.equal(S.learn(p,'constructor'),false);
  p.level=60;
  assert.equal(S.unspent(p),4);
  for(const id of ['guard','counter','scatter','return'])assert.ok(S.learn(p,id));
  assert.equal(S.unspent(p),0);
  assert.deepEqual(S.restore(p).learned,p.learned);
  assert.equal(S.restore(p).technique,'return');
});
test('old players keep earned levels while unknown, unearned or out-of-order techniques and stories are ignored',()=>{
  const p={...S.fresh(),level:3};
  for(const k of ['learned','technique','memories'])delete p[k];
  const old=S.restore(p);
  assert.equal(S.unspent(old),2);
  assert.deepEqual(old.learned,[]);
  assert.deepEqual(old.memories,[]);
  const q=S.restore({...p,learned:['return','guard','guard','toString','counter','scatter'],technique:'return',
    memories:['omura','english','rugby','rugby','unexpected','chemistry','art','art']});
  assert.deepEqual(q.learned,['guard','counter']);
  assert.equal(q.technique,'counter');
  assert.deepEqual(q.memories,['omura','english','rugby','chemistry','art']);
});

test('each student keeps his own face through school, old or malformed records keep the original',()=>{
  const p=S.fresh();
  assert.equal(p.face,0);
  for(let face=0;face<5;face++){
    const loaded=S.restore({...p,face,year:6,bald:true});
    assert.equal(loaded.face,face);
    assert.equal(loaded.bald,true);
  }
  for(const face of [undefined,5,-1,3.5,'1',{},[1],null])assert.equal(S.restore({...p,face}).face,0);
});

test('a voluntary high-school makeover keeps the selected face and raises ワル度 only once',()=>{
  const young={...S.fresh(),year:4};
  assert.equal(S.mischief(young,'makeover').used,false);
  assert.equal(S.restore({...young,makeover:true}).makeover,false);
  for(const face of [0,1,2,3,4]){
    const p={...S.fresh(),year:5,face,bald:true,baldDays:1};
    assert.equal(S.mischief(p,'makeover').used,false,'wait until the haircut has grown out');
    p.bald=false;p.baldDays=0;
    assert.equal(S.mischief(p,'makeover').gain,10);
    assert.equal(S.mischief(p,'style').used,false,'a neat collar never counts as an illicit shirt');
    const q=S.restore({...p,year:6});
    assert.equal(q.face,face);
    assert.equal(q.makeover,true);
    assert.equal(S.favor(q),1);
    assert.equal(S.mischief(q,'makeover').used,false);
    S.prepare(q,'knit');
    assert.equal(S.favor(q),3);
    assert.equal(S.mischief(q,'style').gain,8);
    assert.equal(q.bad,18);
    assert.equal(S.favor({...q,bald:true}),2);
  }
  const senior={...S.fresh(),year:5,bad:98};
  assert.equal(S.mischief(senior,'makeover').gain,2);
  assert.ok(senior.motherDue,'the standard discipline rules apply');
});
