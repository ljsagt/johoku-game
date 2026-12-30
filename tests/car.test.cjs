const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const {join} = require('node:path');

function forecourt(){
  const white = {naturalWidth:576,naturalHeight:384};
  const gradient = () => ({addColorStop(){}});
  function canvas(){
    const el = {};
    const ctx = new Proxy({
      canvas:el, createLinearGradient:gradient, createRadialGradient:gradient,
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
    }, {get:(target,k)=>target[k] ?? (()=>{})});
    el.getContext=()=>ctx;
    return el;
  }
  let actors, images;
  const screen=canvas().getContext('2d');
  screen.drawImage=(image,...bounds)=>images.push({image,bounds});
  const scene={
    document:{getElementById:id=>id==='suvArt'?white:{naturalWidth:960},createElement:canvas},
    JohokuPeople:{draw(ctx,x,y,options){actors.push(options);}}
  };
  runInNewContext(readFileSync(join(__dirname,'../landmarks.js'),'utf8'),scene);
  const {drawGateScene,blastAt,blastEnd}=scene.JohokuLandmarks;
  function frame(options){
    actors=[]; images=[];
    drawGateScene(screen,options);
    const vehicle=images.find(({bounds})=>bounds[2]===120 && bounds[3]===80);
    assert.ok(vehicle,'the Pajero stays in the frame');
    return {actors,car:vehicle.image,images};
  }
  return {white,frame,blastAt,blastEnd};
}

test('the sugar spell happens in an empty forecourt and blows up just once',()=>{
  const {white,frame,blastAt,blastEnd}=forecourt();
  const at=time=>frame({sugar:true,charred:true,time});
  assert.equal(at(0).actors.length,0,'no pupil or reflected face in the blast');
  assert.ok(blastEnd>blastAt && blastAt>0);
  assert.equal(at(blastAt-.01).car,white,'saving the choice must not skip the transformation');
  const peak=at(blastAt+.3), after=at(blastEnd+10);
  assert.equal(peak.actors.length,0);
  assert.notEqual(after.car,white);
  assert.ok(peak.images.length>after.images.length,'the burst disperses while the car stays');
  assert.equal(after.car,at(100).car);
});

test('a closer look at the car still shows the same rugby teacher on gate duty',()=>{
  const {frame}=forecourt();
  const atGate=frame({arrival:true,face:3});
  assert.equal(atGate.actors.find(a=>a.kind==='teacher')?.coach,'turf');
  assert.deepEqual(atGate.actors.filter(a=>a.kind==='hero').map(a=>a.face),[3,3],'reflection and pupil agree');
  assert.ok(!frame({face:3}).actors.some(a=>a.kind!=='hero'&&a.face===3),'no lookalikes in the class photo');
});

test('a repaired panel appears between blasts without repainting the original car or the graduation wreck',()=>{
  const {white,frame}=forecourt();
  const wreck=frame({arrival:true,charred:true}).car;
  assert.notEqual(wreck,white);
  const repair=frame({arrival:true,charred:true,repairing:true}).car;
  assert.notEqual(repair,wreck);
  assert.notEqual(repair,white);
  assert.equal(frame({arrival:true,charred:true,repairing:true}).car,repair);
  const photo=frame({charred:true});
  assert.equal(photo.car,wreck);
  assert.equal(photo.actors.filter(a=>a.pose==='graduate').length,4);
  assert.equal(frame({arrival:true}).car,white);
});

test('the gate sign and the car itself both lead to the vehicle in the current save',()=>{
  require('../campus.js');
  require('../walk.js');
  require('../walk-art.js');
  for(const [charred,repairing,name] of [[true,false,'黒焦げのパジェロ'],[true,true,'修理途中のパジェロ'],[false,false,'白いパジェロ']]){
    const trip=JohokuWalk.create(undefined,charred,repairing);
    const car=trip.spots.find(s=>s.id==='car');
    assert.equal(car.name,name);
    for(const [x,y] of [[245,165],[266,266]]){
      const target=JohokuWalkArt.point(trip,960,600,x,y);
      assert.equal(target,car);
      assert.ok(trip.go(target));
      assert.equal(trip.goal.name,car.name);
    }
  }
});

test('the single blast sounds immediately, leaves a quieter shower of candy, then fades out',()=>{
  const scene={window:{}};
  runInNewContext(readFileSync(join(__dirname,'../sounds.js'),'utf8'),scene);
  const heard=[], rate=44100;
  const play=scene.window.JohokuSounds.create({
    currentTime:0, sampleRate:rate,
    createBuffer(n,size){
      const channels=Array.from({length:n},()=>new Float32Array(size));
      return {numberOfChannels:n,getChannelData:i=>channels[i]};
    },
    createBufferSource(){
      return {playbackRate:{},connect(){},start(){heard.push(this.buffer.getChannelData(0));}};
    }
  });
  play('blast');play('blast');
  assert.equal(heard.length,1,'a second request in the same frame cannot double the volume');
  const peak=(from,to)=>heard[0].slice(from*rate,to*rate).reduce((n,s)=>Math.max(n,Math.abs(s)),0);
  assert.ok(peak(0,.1)>.09 && peak(0,2)<.22);
  assert.ok(peak(.65,1.05)>.001 && peak(.65,1.05)<peak(0,.1));
  assert.ok(peak(1.45,2)<.001);
});
