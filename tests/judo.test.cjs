const {test}=require('node:test');
const assert=require('node:assert/strict');
globalThis.window=globalThis;
require('../rooms.js');

const photos={
  archeryArt:{naturalWidth:1586,naturalHeight:992,complete:true},
  judoArt:{naturalWidth:1600,naturalHeight:1000,complete:true},
  budoArt:{naturalWidth:1122,naturalHeight:1402,complete:true}
};
const images=[],words=[],rects=[],ellipses=[],colors=new Set();
function canvas(){
  const gradient=()=>({addColorStop(_,color){colors.add(color);}});
  const g=new Proxy({
    createLinearGradient:gradient,createRadialGradient:gradient,
    drawImage(src,...coords){if(src.naturalWidth)images.push([src,...coords]);},
    fillText(str){words.push(str.replace(/\s/g,''));},
    fillRect(x,y,w,h){colors.add(this.fillStyle);rects.push([x,y,w,h,this.fillStyle]);},
    ellipse(x,y,w,h){ellipses.push([x,y,w,h]);}
  },{get:(o,k)=>o[k]||(()=>{})});
  return {getContext:()=>g};
}
globalThis.document={getElementById:id=>photos[id],createElement:canvas};
function draw(kind){
  images.length=words.length=rects.length=ellipses.length=0;
  colors.clear();
  JohokuRooms.draw(canvas().getContext('2d'),kind);
}

test('the judo visit uses the whole dedicated picture and leaves kendo on its own half of the old painting',()=>{
  draw('judo');
  assert.deepEqual(images,[[photos.judoArt,0,0,960,600]]);
  draw('kendo');
  assert.deepEqual(images,[[photos.budoArt,0,703,1122,697,0,0,960,600]]);
});

test('the archery album uses the full picture, but the playable range keeps its nine targets above the walking area',t=>{
  draw('archery');
  assert.deepEqual(images,[[photos.archeryArt,0,0,960,600]]);
  photos.archeryArt.complete=false;
  t.after(()=>{photos.archeryArt.complete=true;});
  for(const kind of ['archery','archeryMatch']){
    draw(kind);
    assert.deepEqual(images,[]);
    assert.ok(words.includes('弓道場'));
    const targets=ellipses.filter(([x,y,w,h])=>y<148&&w===8&&h===8);
    assert.equal(targets.length,9);
    assert.equal(new Set(targets.map(([x])=>x)).size,9);
  }
});

test('the gym and range are walkable arenas with a door and chalk at the same spots as the training matches',()=>{
  for(const kind of ['basketMatch','archeryMatch']){
    draw(kind);
    assert.deepEqual(images,[],kind+' must not paint the club photo over a playable floor');
    assert.ok(words.includes(kind==='basketMatch'?'体育館':'弓道場'));
    assert.ok(rects.some(([x,y,w,h])=>x<802&&x+w>802&&y+h===155&&h>100),'door threshold');
    assert.ok(rects.some(([x,y,w,h])=>x<=480&&x+w>=480&&y>=135&&h<=6),'chalk supply');
  }
});

test('four blue blinds reflect in the water without removing the order the player needs to erase',()=>{
  draw('pool');
  const blinds=rects.filter(([x,y,w,h,c])=>c==='#265db4'&&y<155);
  assert.equal(blinds.length,4);
  for(const [left] of blinds)
    assert.ok(rects.some(([x,y,w,h,c])=>x===left&&y>=212&&h>35&&c==='#244e9b80'));
  assert.ok(words.includes('本日の命令永久補習'));
});

test('the kendo floor faces the 闘魂 banner rather than the classroom blackboard',()=>{
  draw('kendoMatch');
  assert.ok(words.includes('闘魂'));
  assert.ok(words.includes('剣道場'));
  assert.ok(!words.includes('一意専心'));
});

test('the lightweight judo lesson, story and sparring share one dojo wall and two tatami colours',t=>{
  photos.judoArt.complete=false;
  t.after(()=>{photos.judoArt.complete=true;});
  for(const kind of ['judo','dojo','judoMatch']){
    draw(kind);
    assert.deepEqual(images,[],'a missing picture must not show the wrong sports hall');
    assert.ok(words.includes('柔道場'),kind+' has a wooden plaque for the room itself');
    assert.ok(colors.has('#228e84')&&colors.has('#eed7a1'),kind+' has a teal edge and a pale yellow practice area');
  }
  draw('kendoMatch');
  assert.ok(!words.includes('柔道場')&&!colors.has('#228e84'),'the neighbouring kendo room keeps its wood floor');
});
