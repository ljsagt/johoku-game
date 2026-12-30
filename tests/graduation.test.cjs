const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

function projection(){
  const art={};
  for(const id of ['arrivalArt','streetsArt'])art[id]={id,complete:true,naturalWidth:1536};
  const host={
    Path2D:class {},
    JohokuPeople:{draw(g,x,y,o){frame.people.push({x,y,...o});}},
    JohokuLandmarks:{
      blastAt:.7,blastEnd:3.2,
      drawCar(g,x,y,w,h,charred,repairing){frame.car={x,y,w,h,charred,repairing};},
      drawGateScene(g,opts){frame.blast=opts;}
    }
  };
  const gradient=()=>({addColorStop(){}});
  let frame,depth;
  const ctx=new Proxy({
    canvas:{ownerDocument:{getElementById:id=>art[id]}},
    save(){depth++;},restore(){assert.ok(--depth>=0);},
    createLinearGradient:gradient,createRadialGradient:gradient,
    fillText(label){frame.words.push(label);},
    drawImage(image){frame.images.push(image.id);}
  },{get:(target,key)=>target[key]??(()=>{})});
  runInNewContext(readFileSync(join(__dirname,'../graduation.js'),'utf8'),host);
  const {impact,end,draw}=host.JohokuFinale;
  return {art,impact,end,show(t,charred=true,place='graduation'){
    frame={people:[],words:[],images:[]};depth=0;
    draw(ctx,t,Object.freeze({year:6,face:4,outfit:'knit',bald:true,charred,place}));
    assert.equal(depth,0,'leave the certificate and dialogue in their original coordinates');
    return frame;
  }};
}

const hero=frame=>frame.people.find(p=>p.kind==='hero');
const coach=frame=>frame.people.find(p=>p.kind==='teacher');

test('the same gate coach pursues the graduate out of school without touching him',()=>{
  const {show,art}=projection();
  const waiting=show(-1),running=show(.88);
  assert.deepEqual(waiting.images,['arrivalArt']);
  assert.ok(hero(waiting).year===6&&hero(waiting).bald&&hero(waiting).outfit==='knit');
  assert.equal(coach(waiting).coach,'turf');
  assert.equal(hero(waiting).face,4);
  assert.equal(coach(waiting).pose,'whistle');
  assert.ok(hero(running).moving&&coach(running).moving);
  assert.ok(hero(running).x<hero(waiting).x&&coach(running).x<coach(waiting).x);
  assert.ok(hero(running).x+100<coach(running).x);
  art.arrivalArt.complete=false;
  assert.equal(show(-1).images.length,0,'never try to draw the gate before it loads');
});

test('on the public street two police officers separate the coach from the student and escort him away',()=>{
  const {show}=projection();
  const chase=show(2.43),caught=show(4.1),escort=show(5.3);
  assert.equal(hero(chase).face,4);
  assert.ok(chase.images.includes('streetsArt')&&chase.words.includes('警視庁'));
  assert.ok(hero(chase).moving&&coach(chase).moving&&hero(chase).x<coach(chase).x);
  assert.ok(!hero(caught).moving&&!coach(caught).moving);
  assert.equal(coach(caught).pose,'guard','bring both wrists forward for the cuffs');
  assert.equal(coach(escort).pose,'guard','keep the same pose while the police escort him');
  const officers=caught.people.filter(a=>a.kind==='passer').map(a=>a.x).sort((a,b)=>a-b);
  assert.ok(caught.words.filter(word=>word==='警察').length===2);
  assert.ok(hero(caught).x<officers[0]&&officers[0]<coach(caught).x&&coach(caught).x<officers[1]);
  assert.ok(coach(escort).moving&&coach(escort).x>coach(caught).x);
  assert.equal(hero(escort).x,hero(caught).x,'the graduate is free to stay behind');
  assert.deepEqual(show(2.43),chase,'repainting or seeking must not advance the chase');
});

test('only the unattended Pajero is left when the gate effect starts, and the wreck stays put',()=>{
  const {show,impact,end}=projection();
  assert.ok(impact>5.6&&end-impact>=2.5);
  for(const place of ['graduation','ending']){
    assert.ok(show(0,true,place).car.repairing,'the chase starts beside the partly repaired car');
    assert.ok(show(impact-.01,true,place).car.repairing,'replay the same repair state until the blast');
    assert.ok(!show(impact,true,place).blast.repairing);
  }
  for(const charred of [true,false]){
    const empty=show(impact-.4,charred);
    assert.ok(empty.images.includes('arrivalArt')&&!empty.blast);
    assert.equal(empty.car.charred,charred,'keep the result of the earlier school year');
    for(let i=-10;i<=80;i++){
      const frame=show(impact+i/30,charred);
      assert.equal(frame.people.length,0);
      if(i>=0){
        assert.ok(frame.blast.sugar&&frame.blast.time>=.7,'use only the empty gate explosion and wreck');
        assert.ok(!frame.blast.arrival);
      }
    }
  }
  assert.ok(show(end).blast.time>=3.2);
  assert.deepEqual(show(end),show(end+90),'no more action while reading the ending');
});
