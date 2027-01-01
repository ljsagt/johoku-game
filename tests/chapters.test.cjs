const test=require('node:test');
const assert=require('node:assert/strict');
require('../school.js');
require('../campus.js');
require('../walk.js');
const S=JohokuSchool;

test('a club gives a personal technique, independently of the ally sent to help',()=>{
  const p=S.fresh();
  assert.equal(p.membership,'home');
  assert.equal(S.signClub(p,'kendo'),true);
  const skills=new Set();
  for(const id of ['home','track','basket','soccer','badminton','tennis','hand','rugby','football','judo','kendo','shorinji','archery','chemistry','broadcast','railway']){
    const team=S.clubs[id];
    assert.ok(team.name&&team.skill&&team.desc&&team.line,id);
    skills.add(team.skill);
    assert.equal(S.join(p,id),true);
    const q=S.restore(p);
    assert.equal(q.membership,id);
    assert.equal(q.ally,'剣道部');
    assert.equal(q.club,'kendo');
  }
  assert.equal(skills.size,16);
  assert.equal(S.join(p,'study'),false);
  assert.equal(S.join(p,'constructor'),false);
  assert.equal(S.restore({...p,membership:'<img>'}).membership,'home');
});

test('walk straight to each teacher, with a single battle instead of a collection loop in the same room',()=>{
  const roster=[
    ['二宮先生','ムチオ先生','サザエ'],['大塚先生','柔道部顧問','ヒャックマン'],
    ['チョウサ先生','ジャミ','ハルオ'],['肉','ザビエル',null],
    ['マガラ先生',null,'ガンダム','倉本先生',null],['ハッタリ先生','ハッタリ先生','ヨーサン先生','肉']
  ];
  const p=S.fresh();
  assert.equal(p.curriculum,7);
  assert.doesNotMatch(JSON.stringify(S.stages),/rounds|errand|代筆屋|校正委員長|点検主任|札を|テープ|聞き込み/);
  for(const [i,chapter] of S.stages.entries()){
    S.inspect(p);
    assert.equal(p.year,i+1);
    assert.equal(chapter.length,roster[i].length);
    for(const [j,lesson] of chapter.entries()){
      const name=roster[i][j];
      if(name){
        assert.equal(S.teachers[lesson.coach],name);
        assert.ok(lesson.name.startsWith(name),lesson.name);
        if(lesson.kind!=='physics')assert.ok(lesson.hint,lesson.name+' needs a tactic in the pause sheet');
      }
      assert.equal(S.nextStage(S.restore(p)),lesson);
      const snapshot=structuredClone(p);
      S.win(p,'rounds');S.win(p,'errand');S.win(p,'exam','unrelated');
      assert.deepEqual(p,snapshot,'the former objective and a wrong teacher cannot advance a class');
      S.homeward(snapshot);S.nextYear(snapshot);
      assert.equal(snapshot.year,p.year,'cannot advance by taking the train early');
      S.win(p,lesson.kind,lesson.exam);
      assert.equal(p.stage,j+1);
    }
    assert.equal(S.nextStage(p),null);
    if(i<5){S.homeward(p);S.nextYear(p);}
  }
  assert.equal(p.place,'graduation');
  assert.equal(p.won,10,'friendly classes and practice are not takedowns');
  assert.ok(p.maxHp>=125,'battle progress replaces the maximum HP previously earned by visiting landmarks');
  assert.equal(S.stages.flat().filter(i=>i.kind==='festival').length,1);
});

test('the handball lesson ends in 中1B組 before the English teacher gets his own joke',()=>{
  const [,handball,english]=S.stages[0];
  assert.equal(handball.room,'中1B組');
  assert.match(S.stages[0][0].hint,/黒板消しアタック.*脇の匂い/);
  assert.match(handball.line,/ハンドボール部.*ムチオ先生/);
  assert.match(handball.ending,/ムチオ先生/);
  assert.doesNotMatch(JSON.stringify(handball),/ラグビー|イギリス|パスは後ろ/);
  assert.deepEqual(S.stages.flat().filter(s=>JSON.stringify(s).includes('イギリス最高')),[english]);
  assert.match(english.line,/サザエ/);
  assert.equal(english.room,'中1D組');
  const [,dojo]=S.stages[1];
  assert.match(dojo.line,/^柔道部顧問「/);
  assert.equal(S.teachers.dojo,'柔道部顧問');
});

test('open the right door for each demonstration and award it only once',()=>{
  for(const [year,index,exam,destination] of [[1,1,'mentor','中1B組'],[1,2,'english','中1D組'],[2,2,'kendo','kendo'],[3,1,'math','中3A組'],[4,1,'artist','美術室'],[5,2,'geography','高2C組'],[6,1,'physics','高3I組'],[6,2,'yosan','高3I組']]){
    const p=S.restore({...S.fresh(),year,stage:index,bento:1,memories:['english','art'],sparred:['kendo']});
    const lesson=S.nextStage(p);
    assert.equal(lesson.kind,'exam');
    assert.equal(lesson.exam,exam);
    assert.equal(lesson.room||lesson.spot,destination);
    const q=S.restore(p);
    S.win(q,'classroom');S.win(q,'kendoMatch');S.win(q,'soccer');S.win(q,'festival');S.win(q,'turf');
    S.homeward(q);S.nextYear(q);
    assert.equal(q.year,year);
    assert.equal(S.nextStage(q),lesson);
    S.win(p,'exam',exam);
    assert.equal(p.bento,q.bento+1);
    assert.equal(S.restore(p).stage,index+1);
    S.win(p,'exam',exam);
    assert.equal(p.bento,q.bento+1,'cannot double-claim the demonstration');
  }
});

test('the pool, mat and 中3F組 each have one named opponent before the next teacher',()=>{
  const [pool,dojo,kendo]=S.stages[1], [chemistry,math,soccer]=S.stages[2];
  assert.equal(pool.kind,'pool');assert.match(pool.line,/大塚/);
  assert.equal(dojo.kind,'dojo');assert.match(dojo.line,/柔道が大好き/);
  assert.match(dojo.hint,/畳.*一本背負い/);
  assert.equal(kendo.exam,'kendo');
  assert.equal(chemistry.room,'中3F組');
  assert.equal(chemistry.coach,'proof');
  assert.match(chemistry.line,/化学のチョウサ先生.*はい、いいかなー.*ヨウスケ/);
  assert.match(chemistry.hint,/リトマス紙/);
  assert.equal(chemistry.drop,'answer','the third-year class still gives the checking skill');
  assert.doesNotMatch(JSON.stringify([S.teachers,S.stages]),/近藤|ドッジボール/);
  assert.equal(math.room,'中3A組');assert.equal(math.face,'math');
  assert.match(math.name,/ジャミ.*数学/);
  assert.match(math.line,/うるさい|静かにしろ/);
  assert.match(math.hint,/蹴り/);assert.match(math.hint,/机/);
  assert.match(math.ending,/俺「/);
  assert.match(soccer.line,/ハルオ/);
});

test('v4 players are sent to a real fight instead of resuming errands or repeating a completed teacher',()=>{
  const old={...S.fresh(),curriculum:4,entries:[[],['clock'],[],[],[],[]],place:'walk',money:621,hp:53,bento:7};
  const expected=[
    ['classroom','mentor','mentor','english',null],
    ['pool','dojo','dojo','dojo','dojo',null],
    ['classroom','math','math','math','soccer',null],
    ['relay','artist','artist','artist','festival',null],
    ['classroom','geography','geography','geography','literature','sugar',null],
    ['physics','physics-exam','physics-exam','physics-exam','turf',null]
  ];
  for(const [i,sequence] of expected.entries()){
    for(const [stage,key] of sequence.entries()){
      const p=S.restore({...old,year:i+1,stage});
      assert.equal(p.curriculum,7);
      const lesson=S.nextStage(p);
      assert.equal(lesson?.exam==='physics'?'physics-exam':lesson?.exam||lesson?.kind||null,key,i+1+'/'+stage);
      assert.deepEqual([p.money,p.hp,p.bento],[621,53,3],'migration caps legacy lunches without paying a second reward');
      assert.deepEqual(S.restore(p),p);
      if(i===1&&key==='dojo'){
        S.win(p,'dojo');
        assert.equal(S.nextStage(S.restore(p))?.exam,stage===4?undefined:'kendo','a previously cleared kendo fight stays cleared');
      }
    }
    assert.equal(S.restore({...old,year:i+1,stage:sequence.length}),null);
  }
});

test('a nurse retry and a completed third year migrate correctly even before the maths class existed',()=>{
  const old={...S.fresh(),curriculum:2,entries:[],place:'walk',year:3,stage:3};
  const pending=S.restore(old);
  assert.equal(S.nextStage(pending).exam,'math');
  assert.deepEqual(S.restore(pending),pending);
  S.win(pending,'exam','math');
  assert.equal(S.nextStage(S.restore(pending)).kind,'soccer');
  const cleared=S.restore({...old,stage:4,direction:-1,place:'road'});
  assert.equal(S.nextStage(cleared),null);
  S.nextYear(cleared);
  assert.equal(cleared.year,4);
  assert.equal(S.restore({...old,stage:5}),null);
  S.lose(old,'soccer','',true);
  const retry=S.restore(old);
  assert.equal(S.nextStage(retry).kind,'soccer');
  assert.deepEqual(retry.bag,old.bag);
  assert.deepEqual(retry.weapons,[]);
  S.recover(old);old.place='walk';
  const recovered=S.restore({...old,evidence:['poster','witness','pages']});
  assert.equal(S.nextStage(recovered).kind,'soccer','the old order still identifies a retry after bag recovery');
  assert.ok(!('evidence' in recovered),'only the converted stage is saved going forward');
  assert.deepEqual(S.restore(recovered),recovered);
  assert.equal(S.nextStage(S.restore({...old,evidence:'pages'})).exam,'math','invalid legacy flags never skip the lesson');
});

test('after ethics Chosa gives one sugar cube in the lab to carry until the car at the gate',()=>{
  const p={...S.fresh(),year:5};
  assert.equal(S.hasSugar(p),false);
  S.win(p,'classroom');
  assert.equal(S.nextStage(p).room,'第1化学室');
  assert.equal(S.nextStage(p).kind,'lab');
  const {money,won,level,points,bento}=p;
  S.win(p,'sugar');S.win(p,'exam','geography');
  assert.equal(p.charred,false);
  assert.equal(S.hasSugar(p),false);
  S.win(p,'lab');S.win(p,'lab');
  assert.deepEqual([p.money,p.won,p.level,p.points,p.bento],[money,won,level,points,bento]);
  assert.equal(S.hasSugar(S.restore(p)),true);
  assert.equal(S.nextStage(p).exam,'geography');
});

test('v5 saves pick up the missing lab trip after chemistry and never replay a completed exam or blast',()=>{
  for(const [stage,key] of ['classroom','lab','literature','sugar',null].entries()){
    const p=S.restore({...S.fresh(),year:5,curriculum:5,stage});
    const lesson=S.nextStage(p);
    assert.equal(lesson?.exam||lesson?.kind||null,key);
    assert.equal(p.charred,stage===4);
    assert.equal(S.hasSugar(p),stage===2||stage===3);
    assert.deepEqual(S.restore(p),p);
  }
  assert.equal(S.restore({...S.fresh(),year:5,curriculum:5,stage:5}),null);
});

test('geography leads to Kuramoto in 高2I組 before the magic at the parked car',()=>{
  const p=S.restore({...S.fresh(),year:5,stage:2,bento:1,place:'corridor',hall:{label:'高2C組'}});
  assert.equal(S.nextStage(p).exam,'geography');
  S.win(p,'exam','geography');
  const lesson=S.nextStage(p);
  assert.equal(lesson.kind,'exam');
  assert.equal(lesson.exam,'literature');
  assert.equal(lesson.face,'kuramoto');
  assert.equal(lesson.room,'高2I組');
  assert.equal(lesson.label,lesson.room);
  assert.match(lesson.name,/倉本先生の国語/);
  for(const name of ['A子','チンリー','T村','K光'])assert.ok(lesson.line.includes(name));
  assert.match(lesson.hint,/会話/);
  assert.doesNotMatch(JSON.stringify(lesson),/戦闘|対決|予告|攻撃|辞書|句読点|倒す/);
  assert.match(lesson.ending,/二十歳.*新宿.*ゴールデン街/);
  const before=S.restore(p);
  S.win(p,'exam','geography');
  S.win(p,'sugar');
  assert.deepEqual(p,before,'repeating geography or touching the old blackboard cannot clear Japanese');
  S.win(p,'exam','literature');
  assert.equal(p.bento,before.bento+1);
  assert.equal(S.nextStage(S.restore(p)).kind,'sugar');
  assert.equal(S.nextStage(p).spot,'car');
  assert.equal(S.nextStage(p).room,undefined);
  assert.equal(S.hasSugar(p),true);
  assert.equal(p.charred,false);
  S.win(p,'sugar');
  assert.equal(S.nextStage(S.restore(p)),null);
  assert.ok(p.charred);
  assert.equal(S.hasSugar(p),false);
});

test('the new lesson preserves earlier geography wins and completed years, including the car',()=>{
  for(const curriculum of [2,3]){
    const old={...S.fresh(),curriculum,entries:[],year:5,place:'walk'};
    for(const [stage,expected] of [[3,'geography'],[4,'literature']]){
      const p=S.restore({...old,stage});
      assert.equal(S.nextStage(p).exam,expected);
      assert.deepEqual(S.restore(p),p);
      assert.equal(p.charred,false);
    }
    const finished=S.restore({...old,stage:5,place:'road',direction:-1});
    assert.equal(finished.charred,true);
    assert.equal(S.nextStage(finished),null);
    assert.deepEqual(S.restore(finished),finished);
    assert.equal(S.restore({...old,stage:6}),null);
    S.nextYear(finished);
    assert.ok(S.repairing(finished));
    assert.equal(S.nextStage(finished).kind,'physics');
  }
  const prior={...S.fresh(),curriculum:3,entries:[],year:3,stage:4};
  assert.equal(S.nextStage(S.restore(prior)).kind,'soccer','the previous maths class stays completed');
});

test('a curriculum update preserves cleared years, teacher retries, and the previous path to graduation',()=>{
  const old=S.fresh();delete old.curriculum;old.entries=[];
  for(let year=1;year<=6;year++){
    const completed=S.restore({...old,year,stage:year===1?3:4,place:year===6?'ending':'walk'});
    assert.equal(S.nextStage(completed),null,year);
    assert.deepEqual(S.restore(completed),completed,'conversion is applied once');
    assert.equal(completed.charred,year>=5);
    if(year>1){
      const pending=S.restore({...old,year,stage:3});
      assert.equal(S.nextStage(pending).kind,year===2?'dojo':'exam');
    }
  }
  for(const [year,kind] of [[2,'dojo'],[3,'soccer'],[6,'turf']]){
    const retry=S.restore({...old,year,stage:3,place:'nurse',bag:{kind,food:1}});
    assert.equal(S.nextStage(retry).kind,kind);
    assert.deepEqual(S.restore(retry),retry);
  }
  assert.equal(S.restore({...old,year:2,stage:5}),null);
});

test('legacy saves at the end of a term and mid-retry do not repeat events or bring back the old weapon',()=>{
  const old={...S.fresh(),weapons:['sling','chalk'],weapon:2,place:'road',direction:-1};
  delete old.curriculum;delete old.entries;
  delete old.membership;
  delete old.charred;
  for(let year=1;year<=6;year++){
    const p=S.restore({...old,year,stage:year===1?1:2});
    assert.equal(S.nextStage(p),null);
    assert.equal(p.weapon,0);
    assert.deepEqual(p.weapons,['chalk']);
    assert.equal(p.membership,'home');
    assert.equal(p.charred,year>=5);
    assert.deepEqual(S.restore(p),p);
  }
  const q=S.restore({...old,year:2,stage:1,place:'nurse',bag:{kind:'dojo',food:1}});
  assert.equal(S.nextStage(q).kind,'dojo');
  assert.match(S.nextStage(q).name,/柔道部顧問/);
  assert.equal(S.nextStage(S.restore({...old,year:3,stage:1,place:'walk'})).exam,'math');
  assert.equal(S.nextStage(S.restore({...old,year:1,stage:0,place:'walk'})).kind,'classroom');
  assert.equal(S.restore({...old,year:4,stage:3}),null);
  assert.equal(S.restore({...S.fresh(),entries:[['<img>','budo','budo',{},11]]}).entries,undefined);
});

test('repairs start with 高３, without a new save flag, and end on graduation',()=>{
  const p=S.restore({...S.fresh(),year:5,stage:S.stages[4].length,place:'walk'});
  assert.ok(p.charred);
  assert.equal(S.repairing(p),false);
  S.homeward(p);S.nextYear(p);
  assert.equal(S.repairing(p),true);
  delete p.charred;
  for(const place of ['road','walk','graduation','ending']){
    const restored=S.restore({...p,place});
    assert.ok(restored.charred,'old saves still record the first blast');
    assert.equal(S.repairing(restored),place!=='ending',place);
  }
});

test('the same gate tells the story of this save alone',()=>{
  const early=JohokuWalk.create({x:299,y:509}),late=JohokuWalk.create({x:299,y:509},true);
  assert.equal(late.near.name,'黒焦げのパジェロ');
  assert.equal(late.pick(280,510).name,late.near.name);
  assert.equal(late.spots.find(s=>s.id==='car').name,late.near.name);
  assert.equal(early.near.name,'白いパジェロ');
  assert.equal(JohokuWalk.spots.find(s=>s.id==='car').name,early.near.name);
});

test('the ethics teacher mistakes a noise for a phone and fights rather than losing face',()=>{
  const [lesson,lab,geography,literature]=S.stages[4];
  assert.equal(S.teachers[lesson.coach],'マガラ先生');
  assert.equal(lesson.room,'高2C組');
  assert.match(lesson.line,/倫理.*携帯.*没収.*体育.*取られ.*舐められ/);
  assert.match(lesson.hint,/ある.*ない/);
  assert.equal(lab.room,'第1化学室');
  assert.equal(lab.kind,'lab');
  assert.equal(lab.face,'proof');
  assert.match(lab.line,/チョウサ先生.*角砂糖.*糖結注意/);
  for(const phone of ['held','hidden']){
    const p=S.restore({...S.fresh(),year:5,stage:0,phone});
    const before=p.phone;
    assert.equal(S.nextStage(p),lesson);
    S.win(p,'classroom');
    assert.equal(S.nextStage(S.restore(p)),lab);
    assert.equal(p.phone,before,'a mistaken confiscation must not change inventory');
  }
  assert.equal(geography.exam,'geography');
  assert.equal(literature.exam,'literature');
});

test('a new homeroom duel follows physics without sending former finalists back to class',()=>{
  const [,,homeroom,office]=S.stages[5];
  assert.equal(homeroom.exam,'yosan');
  assert.equal(homeroom.coach,'yosan');
  assert.equal(homeroom.face,'yosan');
  assert.match(homeroom.line,/担任.*数学.*ヨーサン先生.*悪さ.*あなたはクラスの害虫です/);
  assert.match(homeroom.hint,/プラスα.*アンケート/);
  assert.match(homeroom.ending,/無記名.*出席番号.*体育科教員室/);
  assert.equal(office.kind,'turf');
  for(const curriculum of [5,6]){
    const old={...S.fresh(),year:6,place:'corridor',curriculum};
    const fromPhysics=S.restore({...old,stage:1});
    assert.equal(S.nextStage(fromPhysics).exam,'physics');
    S.win(fromPhysics,'exam','physics');
    assert.equal(S.nextStage(S.restore(fromPhysics)),homeroom);
    const finalist=S.restore({...old,stage:2});
    assert.equal(S.nextStage(finalist),office);
    assert.deepEqual(S.restore(finalist),finalist);
    assert.equal(S.nextStage(S.restore({...old,stage:3})),null);
    assert.equal(S.restore({...old,stage:4}),null,'reject stages that never existed in that save format');
  }
});

test('the transfer student on the relay team is the same カノ who helps build the festival gates',()=>{
  const p=S.restore({...S.fresh(),year:4,stage:0,name:'直人'});
  const relay=S.nextStage(p);
  assert.equal(relay.kind,'relay');
  assert.match(relay.line,/同級生のカノ/);
  assert.match(relay.line,/ラグビー部顧問の肉/);
  assert.match(relay.label,/ラグビー/);
  assert.equal(S.teachers[relay.coach],'肉');
  assert.notEqual(S.teachers[relay.coach],S.teachers.mentor);
  p.stage=2;
  assert.match(S.nextStage(p).line,/同級生のカノ「/);
});
