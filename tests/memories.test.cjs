const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

function projection() {
  const art={};
  for(const id of ['lessonArt','pitchArt','streetsArt','staffArt'])
    art[id]={id,complete:true,naturalWidth:id==='staffArt'?570:1586};
  const gradient=()=>({addColorStop(){}});
  let frame, points, depth;
  const ctx=new Proxy({
    canvas:{ownerDocument:{getElementById:id=>art[id]}},
    save(){depth++;},restore(){assert.ok(--depth>=0);},
    createLinearGradient:gradient,createRadialGradient:gradient,
    fillText(label){frame.words.push(label);},
    drawImage(image,...rect){frame.images.push([image.id,...rect]);},
    beginPath(){points=[];},moveTo(x,y){points=[[x,y]];},lineTo(x,y){points.push([x,y]);},
    stroke(){
      if(this.lineWidth<7 || points.length!==2)return;
      const [[x,y],[u,v]]=points;
      if(Math.hypot(u-x,v-y)>220)frame.posts.push([Math.abs(u-x),Math.abs(v-y)]);
    }
  },{get:(target,key)=>target[key]??(()=>{})});
  const host={
    Path2D:class {},
    JohokuPeople:{draw(g,x,y,o){frame.people.push({x,y,...o});}},
    JohokuLandmarks:{draw(g,key){frame.shops.push(key);}}
  };
  runInNewContext(readFileSync(join(__dirname,'../memories.js'),'utf8'),host);
  return {art,show(kind,t,p={year:1}){
    frame={words:[],images:[],posts:[],people:[],shops:[]}; depth=0;
    host.JohokuMemories.draw(ctx,kind,t,p);
    assert.equal(depth,0,'do not shift the dialogue or next scene');
    return frame;
  }};
}

test('the first-year experiment uses the white jacket portrait and a single brief chalk puff',()=>{
  const {show,art}=projection();
  const before=show('chemistry',.65),impact=show('chemistry',1.62);
  assert.ok(before.images.some(([id])=>id==='lessonArt'));
  assert.ok(before.words.includes('72℃'),'read the thermometer before the question');
  const teacher=impact.images.find(([id])=>id==='staffArt');
  assert.ok(teacher && teacher[2]>=0 && teacher[2]+teacher[4]<=570,'only the top portrait');
  assert.ok(impact.people.some(a=>a.kind==='student' && a.year===1));
  assert.ok(impact.words.some(label=>label.includes('金の家くん')));
  assert.ok(impact.words.includes('ポワッ'));
  for(const shot of [before,show('chemistry',2.8),show('chemistry',12)])
    assert.ok(!shot.words.includes('ポワッ'),'do not replay the incident while the reader waits');
  art.staffArt.complete=false;
  assert.ok(!show('chemistry',.2).images.some(([id])=>id==='staffArt'));
  art.staffArt.complete=true;
  assert.ok(show('chemistry',.25).images.some(([id])=>id==='staffArt'));
});

test('both rugby uprights tip on the dirt once, then the coach stops beside the fallen boy',()=>{
  const {show}=projection();
  const first=show('rugby',.55),contact=show('rugby',1.8),help=show('rugby',4.25);
  assert.ok(first.images.some(([id])=>id==='pitchArt'));
  assert.ok(first.posts.filter(([w,h])=>w<10&&h>245).length>=2);
  assert.ok(contact.posts.some(([w,h])=>w>150 && h>100));
  assert.ok(help.posts.filter(([w,h])=>w>220&&h<25).length>=2);
  const coach=f=>f.people.find(a=>a.kind==='teacher');
  assert.ok(coach(contact).moving || coach(help).x>coach(first).x+90);
  assert.equal(!!coach(help).moving,false);
  assert.deepEqual(show('rugby',12).posts,help.posts,'reading time must not reset the poles');
});

test('the older boy closes the gap at the two stores while the hero keeps his school bag and outfit',()=>{
  const {show}=projection();
  const p={year:2,outfit:'knit',bald:true};
  const first=show('omura',.25,p),close=show('omura',1.9,p);
  assert.ok(close.images.some(([id])=>id==='streetsArt'));
  assert.ok(close.words.includes('川島商店') && close.shops.includes('lawson'));
  assert.ok(close.words.includes('コロッケ'),'the answer is on the shop window behind the senior');
  function distance(frame) {
    const me=frame.people.find(a=>a.kind==='hero');
    const senior=frame.people.find(a=>a.height>=200 && a.year>p.year);
    assert.ok(me.hasBag && me.bald && me.outfit==='knit' && me.year===2);
    return Math.abs(me.x-senior.x);
  }
  assert.ok(distance(first)-distance(close)>75);
  assert.equal(distance(show('omura',12,p)),distance(close));
});
