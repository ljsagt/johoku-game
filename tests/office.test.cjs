const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const f of ['route','school','campus','walk','hallway'])require('../'+f+'.js');
const H=JohokuHall;
test('each old rule stays visible below its replacement, crossed out twice in red',()=>{
  require('../office.js');
  const words=new Map(),slashes=[];
  let start,end;
  const g=new Proxy({
    createLinearGradient(){return {addColorStop(){}};},
    fillText(s,x,y){words.set(s,{x,y});},
    moveTo(x,y){start={x,y};},lineTo(x,y){end={x,y};},
    stroke(){if(this.strokeStyle==='#c83628')slashes.push([start,end]);}
  },{get:(o,k)=>o[k]??(()=>{})});
  JohokuOffice.banner(g);
  assert.ok(!words.has('体罰')&&words.has('体')&&words.has('ばつ'),'the first slogan has been corrected by hand');
  assert.ok(words.get('体').x<words.get('ばつ').x&&words.get('ばつ').x<words.get('服従').x);
  for(const [old,rule] of [['着実','体'],['自主','服従'],['勤勉','筋トレ']]){
    assert.ok(words.has(old)&&words.has(rule),old+' → '+rule);
    const {x,y}=words.get(old);
    assert.ok(y>words.get(rule).y);
    const hits=slashes.filter(([a,b])=>a.x<x&&b.x>x&&Math.abs((a.y+b.y)/2-y)<29);
    assert.equal(hits.length,2,old);
    assert.notEqual(hits[0][0].y,hits[1][0].y,'two distinct lines');
  }
});

test('walk in from the atrium and turn right by the B stair, across from the infirmary',()=>{
  const h=H.fromEntrance('common','atrium');
  const side=h.doors.find(d=>d.link==='office');
  assert.equal(side?.label,'体育科教員室');
  assert.equal(side.floor,2);
  assert.ok(side.x<h.actor.x&&side.x>h.doors.find(d=>d.link==='library').x);
  assert.equal(side.dy,-1,'facing west from the atrium, right is north');
  assert.equal(h.doors.find(d=>d.link==='nurse').dy,1);
  h.approach(side.label,true);
  let entered;
  for(let i=0;i<400&&!entered;i++)entered=h.step(1/60,{run:true});
  assert.equal(entered,side);
  for(const room of ['共通棟1階','共通棟3階','中1A組','高2C組'])
    assert.ok(!H.create(room).doors.some(d=>d.link==='office'));
});

test('the side passage is walked both ways, with the office door a separate decision',()=>{
  require('../office.js');
  const trip=JohokuOffice.create();
  const events=[];
  const walk=(x=0,y=0,n=400)=>{
    for(let i=0;i<n;i++){
      const v=trip.step(1/60,x,y,s=>events.push(s));
      if(v)return v;
    }
  };
  assert.equal(trip.inside,false);
  assert.equal(trip.seats.length,0);
  trip.go(-1);
  walk(0,0,30);
  assert.ok(trip.actor.y<0&&trip.actor.y>-3);
  const progress=trip.actor.y;
  walk(1,0,100);
  assert.equal(trip.actor.y,progress,'steering cancels automatic walking');
  assert.ok(trip.actor.x<=.93);
  trip.go(-1);
  walk();
  assert.equal(trip.actor.y,-10);
  assert.ok(trip.near&&!trip.inside);
  assert.ok(events.includes('foot')&&events.includes('rattle'));
  trip.enter();
  assert.equal(trip.actor.y,0);
  assert.ok(trip.inside);
  assert.deepEqual(trip.seats.map(s=>s.coach),['mentor','pool','soccer','dojo','kendo','turf']);
  for(const seat of trip.seats.slice(0,4)){
    assert.ok(trip.seats.some(s=>s.y===seat.y&&s.x===-seat.x),'the first two rows still face each other across the aisle');
  }
  assert.ok(trip.seats.every(s=>JohokuSchool.teachers[s.coach]&&Math.abs(s.x)>.8));
  walk(0,-1);
  assert.equal(trip.actor.y,-7);
  assert.ok(trip.near);
  assert.ok(events.includes('scrape'));
  trip.go(1);
  walk(0,0,17);
  trip.stop();
  const stop=trip.actor.y;
  walk(0,0,60);
  assert.equal(trip.actor.y,stop,'a pause must not keep pushing the pupil toward the exit');
  assert.equal(walk(0,1),'door');
  assert.ok(!trip.inside&&!trip.seats.length);
  assert.ok(trip.near);
  trip.go(1);
  assert.equal(walk(),'exit');
});

test('the unseen walker takes one more step after the pupil stops and a single whistle comes through the door',()=>{
  require('../office.js');
  const visit=JohokuOffice.create(),sounds=[];
  const walk=(frames,y)=>{while(frames-->0)visit.step(1/60,0,y,s=>sounds.push(s));};
  walk(80,-1);
  assert.ok(sounds.filter(s=>s==='foot').length>=3);
  assert.ok(!sounds.includes('echo'));
  walk(60,0);
  assert.equal(sounds.filter(s=>s==='echo').length,1);
  walk(370,-1);
  walk(60,1);
  walk(80,-1);
  assert.equal(sounds.filter(s=>s==='distant').length,1);
  visit.enter();
  walk(360,-1);
  assert.equal(sounds.filter(s=>s==='distant').length,1);
});

function officeSounds(...cues){
  const scope={window:{}};
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../sounds.js'),'utf8'),scope);
  const rate=24000,heard=[],bus={};
  const play=scope.window.JohokuSounds.create({
    currentTime:10,sampleRate:rate,
    createBuffer(n,size){
      const data=new Float32Array(size);
      return {numberOfChannels:n,getChannelData:()=>data};
    },
    createBufferSource(){
      return {playbackRate:{},connect(dest){assert.equal(dest,bus);},start(){heard.push(this.buffer.getChannelData(0));}};
    }
  },bus);
  for(const cue of cues)play(cue);
  assert.equal(heard.length,cues.length);
  const peak=a=>a.reduce((max,v)=>Math.max(max,Math.abs(v)),0);
  return {rate,heard,peak};
}

test('the distant sounds stay quieter than the dry steps and have an audible decay',()=>{
  const {rate,heard,peak}=officeSounds('foot','echo','distant','ledger');
  for(const voice of heard.slice(1)){
    assert.ok(peak(voice)>.01&&peak(voice)<peak(heard[0]));
    assert.ok(peak(voice.slice(.16*rate))>.0001);
    assert.ok(peak(voice.slice(-120))<.002);
  }
});

test('the cry behind the door cuts through the footsteps, then dies away on the effects bus',()=>{
  const {rate,heard:[cry,step,door],peak}=officeSounds('scream','foot','door');
  assert.ok(peak(cry)>peak(step)&&peak(cry)<peak(door),'startling without a loud spike');
  assert.ok(peak(cry.slice(0,.12*rate))>.025,'the pupil cries out as soon as the handle turns');
  assert.ok(peak(cry.slice(.4*rate,.65*rate))>.01,'a sustained voice, distinct from the short whistle');
  assert.ok(cry.length<1.5*rate&&peak(cry.slice(-.03*rate))<.001,'leave the corridor quiet again');
});

test('the curse follows the visitor back to the bend, never into the next visit',()=>{
  require('../office.js');
  const trip=JohokuOffice.create(),sounds=[];
  function walk(y,n){
    for(let i=0;i<n;i++){
      const result=trip.step(1/60,0,y,cue=>sounds.push(cue));
      assert.ok(trip.dread>=0&&trip.dread<=1);
      if(result)return result;
    }
  }
  assert.equal(trip.marked,false);
  trip.closeBook();
  assert.equal(trip.marked,false,'the register is still inside');
  const early=trip.dread;
  walk(-1,137);
  assert.ok(trip.dread>early+.6);
  walk(-1,220);
  assert.ok(trip.dread<.25,'nothing remains in the glass');
  assert.ok(sounds.includes('drip')&&sounds.includes('breath'));
  trip.enter();
  trip.closeBook();
  assert.equal(trip.marked,false,'walk all the way to the last desk');
  walk(-1,320);
  assert.ok(trip.dread>.85);
  assert.equal(trip.marked,false);
  trip.closeBook();
  assert.equal(trip.marked,true);
  const n=sounds.length;
  assert.equal(walk(1,320),'door');
  assert.ok(sounds.slice(n).includes('rattle'),'lockers answer the register');
  assert.ok(trip.marked&&trip.dread>=.7);
  assert.equal(walk(1,400),'exit');
  assert.equal(JohokuOffice.create().marked,false);
});

test('the old electrical hum is a single quiet loop and is released when leaving or pausing',()=>{
  const scope={window:{}};
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../sounds.js'),'utf8'),scope);
  const rate=24000,heard=[],ended=[];
  const context={currentTime:3,sampleRate:rate,
    createBuffer(n,size){
      const data=new Float32Array(size);
      return {numberOfChannels:n,getChannelData:()=>data};
    },
    createGain(){return {gain:{setTargetAtTime(){}},connect(){}};},
    createBufferSource(){
      return {playbackRate:{},connect(){},start(){heard.push(this);},stop(t){ended.push(t);}};
    }
  };
  const play=scope.window.JohokuSounds.create(context);
  play.hum(false);
  assert.equal(heard.length,0);
  play.hum(true);
  for(let i=0;i<90;i++)play.hum(true);
  assert.equal(heard.length,1);
  assert.ok(heard[0].loop);
  const pcm=heard[0].buffer.getChannelData(0);
  const level=pcm.reduce((peak,v)=>Math.max(peak,Math.abs(v)),0);
  assert.ok(level>.005&&level<.055);
  assert.ok(Math.abs(pcm[0]-pcm.at(-1))<.001);
  play.hum(false);play.hum(false);
  assert.equal(ended.length,1);
  assert.ok(ended[0]>=3&&ended[0]<=3.3);
  play.hum(true);
  assert.equal(heard.length,2);
  assert.equal(heard[0].buffer,heard[1].buffer);
});

test('the guide to 肉 ends on the normal side of the bend and cannot open the staffroom',()=>{
  const target=H.staffroom;
  const h=H.create('高3I組');
  assert.equal(H.nextDoor(h,target).delta,-1);
  const lobby=H.fromEntrance('common','atrium');
  const {door}=H.nextDoor(lobby,target);
  assert.equal(door.link,'office');
  assert.equal(door.label,JohokuSchool.stages[5].at(-1).label);
  lobby.approach(door.label,false);
  for(let i=0;i<400;i++)assert.ok(!lobby.step(1/60,{run:true}));
  assert.equal(lobby.near,door);
  const trip=JohokuOffice.create();
  trip.enter();
  assert.ok(!trip.inside&&!trip.atDesks,'the bend is not the room');
  const step=()=>trip.step(1/60,0,-1,()=>{});
  for(let i=0;i<360;i++)step();
  assert.ok(trip.near&&!trip.atDesks,'standing outside the door never starts a fight');
  trip.enter();
  assert.ok(trip.inside&&!trip.atDesks);
  for(let i=0;i<90;i++)step();
  assert.ok(trip.atDesks,'the teacher waits for the pupil to reach the first desks');
});

test('five witnesses work out to the fight clock, without coming down from the desks or joining the fight',()=>{
  const trip=JohokuOffice.create(),{floor}=JohokuOffice;
  trip.actor.y=-trip.length;trip.enter(true);
  const exercises=new Set();
  for(const seat of trip.seats){
    assert.equal(floor.teacher(seat,1).workout,undefined,'even fully parted desks must wait for the duel');
    const first=floor.teacher(seat,1,0);
    if(seat.coach==='turf'){
      assert.equal(first.workout,undefined,'肉 is fighting');
      continue;
    }
    exercises.add(first.workout);
    const reps=Array.from({length:81},(_,i)=>floor.teacher(seat,1,i/20));
    assert.ok(reps.every(a=>a.pose==='perched'&&a.x===first.x&&a.y===first.y&&a.rep>=0&&a.rep<=1));
    const lift=reps.map(a=>a.rep);
    assert.ok(Math.max(...lift)-Math.min(...lift)>.95,'each witness must complete a full repetition');
    assert.deepEqual(floor.teacher(seat,1,0),first,'rendering cannot advance the clock');
  }
  assert.deepEqual(exercises,new Set(['curl','press']));
});

test('only the last visit parts the desks and brings 肉 down to the aisle',()=>{
  require('../office.js');
  const {floor}=JohokuOffice;
  for(const final of [false,true]){
    const trip=JohokuOffice.create(),sounds=[];
    trip.actor.y=-trip.length;
    trip.enter(final);
    assert.equal(trip.rise,0);
    const chief=trip.seats.find(s=>s.coach==='turf'),side=trip.seats[0];
    assert.equal(floor.teacher(chief,0).pose,'perched');
    assert.equal(floor.desk(side,0).x,side.x);
    const step=n=>{for(let i=0;i<n;i++)trip.step(1/60,0,-1,s=>sounds.push(s));};
    step(48);
    const middle=trip.rise;
    assert.ok(final?middle>0&&middle<1:middle===0);
    if(final){
      assert.ok(floor.desk(side,middle).x<side.x);
      assert.ok(floor.teacher(chief,middle).y>chief.y);
    }
    step(42);
    assert.equal(trip.rise,final?1:0);
    assert.equal(sounds.filter(s=>s==='scrape').length,final?1:0);
    const actors=trip.seats.map(s=>floor.teacher(s,trip.rise));
    assert.equal(actors.filter(a=>a.pose==='perched').length,final?5:6);
    if(final){
      const landing=actors.find(a=>a.coach==='turf');
      assert.deepEqual(floor.fromOffice(landing),{x:565,y:198});
      assert.equal(floor.desk(side,1).x,-2.84);
      trip.step(2,0,1,()=>{});
      assert.ok(!trip.inside&&trip.rise===0,'nothing changes before a fresh visit');
    }
  }
});
