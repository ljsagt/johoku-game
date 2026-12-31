const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

function projection() {
  const art={};
  for(const id of ['lessonArt','pitchArt','streetsArt','staffArt','englishArt','artClassArt'])
    art[id]={id,complete:true,naturalHeight:1024,naturalWidth:id==='staffArt'?570:1586};
  art.omuraArt={id:'omuraArt',complete:true,naturalWidth:1024,naturalHeight:1536};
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
    JohokuPeople:{draw(g,x,y,o){frame.people.push({x,y,...o});},
      englishFrames(g,x,y){frame.glasses.push([x,y]);}},
    JohokuLandmarks:{draw(g,key){frame.shops.push(key);}}
  };
  runInNewContext(readFileSync(join(__dirname,'../memories.js'),'utf8'),host);
  return {art,show(kind,t,p={year:1},action){
    frame={words:[],images:[],posts:[],people:[],shops:[],glasses:[]}; depth=0;
    host.JohokuMemories.draw(ctx,kind,t,p,action);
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
  assert.ok(impact.words.some(label=>label.includes('金家くん')));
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
  const {show,art}=projection();
  const p={year:2,face:2,outfit:'knit',bald:true};
  const first=show('omura',.25,p),close=show('omura',1.9,p);
  assert.ok(close.images.some(([id])=>id==='streetsArt'));
  assert.ok(close.words.includes('川島商店') && close.shops.includes('lawson'));
  assert.ok(close.words.includes('コロッケ'),'the answer is on the shop window behind the senior');
  function distance(frame) {
    const me=frame.people.find(a=>a.kind==='hero');
    const senior=frame.images.find(([id])=>id==='omuraArt');
    assert.ok(senior,'the full figure with his school bag must appear by the shop');
    const [,x,y,w,h]=senior;
    assert.ok(y>0&&y+h<600&&h>w&&h>=330,'show his face and bag together');
    assert.ok(!frame.people.some(a=>a.kind==='student'&&a.height>=200),'no second senior or backpack');
    assert.ok(me.hasBag && me.bald && me.outfit==='knit' && me.year===2);
    assert.equal(me.face,2);
    return Math.abs(me.x-x-w/2);
  }
  assert.ok(distance(first)-distance(close)>75);
  assert.equal(distance(show('omura',12,p)),distance(close));
  art.omuraArt.complete=false;
  assert.ok(show('omura',1.9,p).people.some(a=>a.kind==='student'&&a.height>=200&&!a.hasBag),
    'even an image loading failure must not leave the hero confronting thin air');
});

test('each approach to Omura has its own pose and the senior counters all three',()=>{
  const {show}=projection();
  for(const [move,pose] of [['punch','attack'],['block','guard'],['dodge','idle']]){
    const hero=t=>show('omura',t,{year:1},move).people.find(a=>a.kind==='hero');
    assert.equal(hero(.25).pose,pose);
    assert.ok(hero(.64).recoil>0,'a counter should visibly stagger the player even after a dodge');
  }
});

test('the two extra classes use distinct paintings, even when replaying the story',()=>{
  const {show,art}=projection();
  for(const [key,img] of [['english','englishArt'],['art','artClassArt']]){
    for(const t of [0,2,10]){
      const scene=show(key,t);
      assert.ok(scene.images.some(([id])=>id===img),key);
      assert.equal(scene.glasses.length,key==='english'?1:0,'only the English teacher wears glasses');
    }
    art[img].complete=false;
    assert.equal(show(key,0).glasses.length,0,'no floating frames over an empty board');
    assert.ok(show(key,0).words.includes(key==='english'?'イギリス最高':'フランシスコ・ザビエル'), 'fallback must still tell the joke');
  }
});
