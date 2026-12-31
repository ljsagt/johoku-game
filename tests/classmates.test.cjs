const test=require('node:test');
const assert=require('node:assert/strict');
require('../route.js');
require('../school.js');
require('../campus.js');
require('../hallway.js');
require('../icons.js');
const {JohokuHall:H,JohokuSchool:S,JohokuCampus:C}=globalThis;

test('the four boys sit through 高2I組 Japanese class and the aisle chase belongs to 高3I組 only',()=>{
  const rosters={
    '高2I組':['A子','チンリー','T村','K光'],
    '高3I組':['A子','達也','F島','K光','T村','畑']
  };
  for(const {label,year} of C.classrooms){
    const space=H.study(label);
    const boys=space.classmates||space.readers;
    if(!rosters[label]){assert.equal(boys,undefined);continue;}
    assert.deepEqual(boys.map(a=>a.name).sort(),rosters[label].sort());
    assert.ok(boys.every(a=>a.year===year&&a.kind==='student'&&a.honors));
    const seated=boys.filter(a=>a.seat!==undefined);
    assert.equal(seated.length,year===5?4:3);
    assert.equal(new Set(seated.map(a=>a.seat)).size,seated.length);
    for(const a of seated){
      const d=space.desks[a.seat];
      assert.ok(d.tile>=4&&a.y===d.y&&Math.abs(a.x-d.x)<24);
      assert.equal(a.pose,a.name==='畑'?'sleep':'sit');
    }
  }
});

test('the returning boys keep their faces and desks when they advance a year',()=>{
  const juniors=H.study('高2I組'),seniors=H.study('高3I組');
  const before=juniors.readers;
  assert.equal(before.find(a=>a.id==='chinri').name,'チンリー');
  for(const id of ['asako','tamura','kuramitsu']){
    const a=before.find(b=>b.id===id),b=seniors.classmates.find(c=>c.id===id);
    assert.equal(a.name,b.name);
    assert.equal(a.variant,b.variant);
    if(id!=='asako')assert.deepEqual([a.x,a.y],[b.x,b.y]);
  }
});

test('the two runners follow the same clear loop while Fukushima alternates strikes, kicks and mottos',()=>{
  const room=H.study('高3I組');
  const by=id=>room.classmates.find(a=>a.id===id);
  const a=by('asako'),s=by('tatsuya'),f=by('fukushima');
  assert.equal(f.martial,'shorinji');
  assert.equal(f.robe,true);
  const seen=new Set(),calls=[],trace=[],x0=a.x;
  for(let i=0;i<60*18;i++){
    const x=a.x,y=a.y;
    room.moveClassmates(1/60);
    assert.ok(room.walkable(a.x,a.y)&&room.walkable(s.x,s.y)&&room.walkable(f.x,f.y));
    assert.ok(Math.hypot(x-a.x,y-a.y)<6,'neither desks nor corners cause a teleport');
    assert.ok(Math.hypot(a.x-s.x,a.y-s.y)>60);
    if(Math.abs(a.x-x0)>200)seen.add('run');
    const line=s.say||a.say;
    if(line&&calls.at(-1)!==line)calls.push(line);
    if(f.swing>.35&&f.swing<.5)seen.add(f.pose+':'+f.say);
    trace.push({x:a.x,y:a.y});
    if(i>120)assert.ok(trace.slice(-120,-10).some(q=>Math.hypot(q.x-s.x,q.y-s.y)<6),
      'Tatsuya follows the route Asako just ran');
  }
  const lap=['ウフー','ウフフー','A子ー！','しつこい！'];
  assert.deepEqual(calls.slice(0,8),[...lap,...lap],'the three short calls and Asako’s reply repeat in order');
  for(const key of ['run','attack:拳禅一如','kick:力愛不二'])assert.ok(seen.has(key),key);
});

test('高2I組 has seated readers but no classmate prompts or conversations at their desks',()=>{
  const room=H.study('高2I組');
  assert.equal(room.classmates,undefined);
  assert.equal(room.approachClassmate,undefined);
  assert.equal(room.moveClassmates,undefined);
  for(const a of room.readers){
    room.go(a.x,a.y);
    for(let i=0;i<330&&room.goal;i++)assert.equal(room.step(1/60,{run:true}),undefined);
    assert.ok(!room.goal);
  }
});

test('高3I組 lets a tap lead to each boy on foot and cancels interrupted dialogue',()=>{
  const room=H.study('高3I組');
  for(const a of room.classmates){
    room.approachClassmate(a);
    let result;
    for(let i=0;i<330&&!result;i++){
      room.moveClassmates(1/60);
      result=room.step(1/60,{run:true});
      assert.ok(room.walkable(room.actor.x,room.actor.y));
    }
    assert.equal(result,a);
    const dist=Math.hypot(room.actor.x-a.x,room.actor.y-a.y);
    assert.ok(dist>=32&&dist<105,a.id+' within earshot');
  }
  room.approachClassmate(room.classmates[0]);
  assert.equal(room.step(.02,{x:1}),undefined);
  assert.ok(!room.goal);
});

test('a damp vocabulary deck is a real saveable item, with its own icon and no story requirement',()=>{
  const p=S.fresh();
  assert.equal(S.award(p,'flashcards'),'睡眠学習の単語帳');
  assert.match(JohokuIcon('flashcards'),/<svg/);
  const saved=S.restore(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(saved.owned,['flashcards']);
  assert.equal(saved.equipped,'flashcards');
  assert.equal(saved.stage,0);
});
