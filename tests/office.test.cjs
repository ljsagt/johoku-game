const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const f of ['route','school','campus','walk','hallway'])require('../'+f+'.js');
const H=JohokuHall;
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
  assert.equal(new Set(trip.seats.map(s=>s.coach)).size,8);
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

test('the distant sounds stay quieter than the dry steps and have an audible decay',()=>{
  const scope={window:{}};
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../sounds.js'),'utf8'),scope);
  const rate=24000,heard=[];
  const play=scope.window.JohokuSounds.create({
    currentTime:10,sampleRate:rate,
    createBuffer(n,size){
      const data=new Float32Array(size);
      return {numberOfChannels:n,getChannelData:()=>data};
    },
    createBufferSource(){
      return {playbackRate:{},connect(){},start(){heard.push(this.buffer.getChannelData(0));}};
    }
  });
  for(const sound of ['foot','echo','distant','ledger'])play(sound);
  assert.equal(heard.length,4);
  const peak=a=>a.reduce((max,v)=>Math.max(max,Math.abs(v)),0);
  for(const voice of heard.slice(1)){
    assert.ok(peak(voice)>.01&&peak(voice)<peak(heard[0]));
    assert.ok(peak(voice.slice(.16*rate))>.0001);
    assert.ok(peak(voice.slice(-120))<.002);
  }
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
    assert.equal(actors.filter(a=>a.pose==='perched').length,final?7:8);
    if(final){
      const landing=actors.find(a=>a.coach==='turf');
      assert.deepEqual(floor.fromOffice(landing),{x:565,y:198});
      assert.equal(floor.desk(side,1).x,-2.84);
      trip.step(2,0,1,()=>{});
      assert.ok(!trip.inside&&trip.rise===0,'nothing changes before a fresh visit');
    }
  }
});
