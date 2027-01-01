const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');

const source=readFileSync(join(__dirname,'../music.js'),'utf8');
function load(clock={}){
  const env={window:{},...clock};
  runInNewContext(source,env);
  return env.window.JohokuMusic;
}

test('the encounter, not the map, decides when the battle score plays',()=>{
  const {cue}=load();
  for(const map of ['road','north','walk','corridor','study','sweets']){
    assert.equal(cue(map),'explore');
    assert.equal(cue(map,{},null),'battle');
    assert.equal(cue(map,null,{kind:'turf'}),'explore','a stage alone is not a fight');
  }
  assert.equal(cue('walk',{},{kind:'relay',coach:'turf'}),'battle');
  assert.equal(cue('office',{},{kind:'turf'}),'final');
  assert.equal(cue('memory',null,null,{battle:true}),'battle');
  assert.equal(cue('memory',null,null,{battle:false}),'explore');
  assert.equal(cue('study',null,{kind:'exam',exam:'physics'}),'explore','no MD puzzle interrupts exploration');
  assert.equal(cue('preparation'),'festival');
  assert.equal(cue('festival'),'festival');
  assert.equal(cue('arcade'),'arcade');
  assert.equal(cue('title'),'title');
  assert.equal(cue('album'),'title');
  assert.equal(cue('graduation'),'graduation');
  assert.equal(cue('ending'),'graduation');
});

test('every instrumental loop has stereo sound, headroom and continuous bar boundaries',()=>{
  const {render,titles}=load(),signatures=new Set();
  for(const id of ['title','explore','battle','final','festival','arcade','graduation']){
    assert.ok(titles[id],id);
    const track=render(id);
    let peak=0,power=0,frames=0,width=0,last=null,signature=0;
    for(let i=0;i<=track.bars;i++){
      const [l,r]=track.next();
      assert.ok(l.length>track.rate*.7&&l.length===r.length);
      if(last)assert.ok(Math.abs(l[0]-last[0])<.055&&Math.abs(r[0]-last[1])<.055,id+' at bar '+i);
      last=[l[l.length-1],r[r.length-1]];
      let sum=0;
      for(let j=0;j<l.length;j++){
        peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]));
        sum+=l[j]**2+r[j]**2;
        width+=(l[j]-r[j])**2;
      }
      assert.ok(sum/l.length>1e-6,id+' has a silent bar '+i);
      if(i===0)signature=sum;
      power+=sum;
      frames+=l.length;
    }
    const rms=Math.sqrt(power/(frames*2));
    assert.ok(peak<.7&&rms>.012&&rms<.10,id+' peak '+peak+' rms '+rms);
    assert.ok(width>power*.005,id+' lacks stereo space');
    assert.ok(frames/track.rate>(id==='explore'?60:12),id+' loop is too short');
    signatures.add(signature);
  }
  assert.equal(signatures.size,7);
});

test('composing music cannot advance the random generator used for encounters',()=>{
  const {render}=load({Math:Object.assign(Object.create(Math),{random(){throw Error('shared randomness');}})});
  const a=render('battle'),b=render('battle');
  for(let i=0;i<3;i++)assert.deepEqual(a.next(),b.next());
});

test('the playback clock schedules across frames, retires old sources and loops the chosen local audio only on walks',()=>{
  const timers=new Map(),started=[];
  let serial=0;
  const music=load({
    setTimeout(fn,delay){timers.set(++serial,{fn,delay});return serial;},
    clearTimeout(id){timers.delete(id);}
  });
  const ctx={
    state:'running',currentTime:1,destination:{},
    createGain:()=>({connect(){},disconnect(){},gain:{value:1,cancelScheduledValues(){},setTargetAtTime(n){this.value=n;}}}),
    createBuffer:(n,len,rate)=>({duration:len/rate,getChannelData:()=>new Float32Array(len)}),
    createBufferSource:()=>({connect(bus){this.bus=bus;},disconnect(){},start(at,offset){this.at=at;this.offset=offset;started.push(this);},stop(at){this.stopAt=at;}})
  };
  const score=music.create(ctx);
  score.play('explore');
  for(let i=0;i<60;i++)score.play('explore');
  assert.equal(started.length,1,'moving through doors must not re-trigger the opening');
  const [id,timer]=timers.entries().next().value;
  timers.delete(id);
  ctx.currentTime+=timer.delay/1000;
  timer.fn();
  assert.equal(started.length,2);
  assert.ok(Math.abs(started[1].at-started[0].at-started[0].buffer.duration)<1e-5);
  score.play('battle');
  assert.ok(started.slice(0,2).every(s=>s.stopAt<=ctx.currentTime+1));
  assert.equal(timers.size,1);
  const own={duration:30,numberOfChannels:1,getChannelData:()=>new Float32Array([.57,.25])};
  score.local(own);
  assert.notEqual(started.at(-1).buffer,own,'the fight always owns its music');
  score.play('explore');
  assert.equal(started.at(-1).buffer,own);
  assert.equal(started.at(-1).loop,true);
  assert.ok(started.at(-1).bus.gain.value<.15,'loud local recordings should not overwhelm the next fight');
  score.local({duration:30,numberOfChannels:1,getChannelData:()=>new Float32Array([.025,.042])});
  assert.ok(started.at(-1).bus.gain.value>.7,'a quiet local instrumental should remain audible');
  assert.equal(timers.size,0);
  score.local(null);
  assert.notEqual(started.at(-1).buffer,own);
  score.play(null);
  assert.equal(timers.size,0);
  assert.ok(started.every(s=>Number.isFinite(s.stopAt)));

  // Returning right before a downbeat still requires the next bar to be ready.
  score.play('explore');
  const span=started.at(-1).buffer.duration;
  ctx.currentTime+=span-.004;
  score.play('battle');
  const count=started.length;
  score.play('explore');
  assert.equal(started.length-count,2,'a 4ms tail leaves no time to wait for the normal timer');
  assert.ok(Math.abs(started.at(-1).at-ctx.currentTime-.004)<.00001);

  // Advancing the visual loop late must not advance the musical playhead through silence.
  const [late,callback]=timers.entries().next().value;
  timers.delete(late);
  ctx.currentTime=started.at(-1).at+span+.45;
  callback.fn();
  ctx.currentTime+=.2;
  score.play('battle');
  score.play('explore');
  assert.ok(Math.abs(started.at(-1).offset-.2)<.001);
});
