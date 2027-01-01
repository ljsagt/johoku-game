const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { join } = require('node:path');

const host = {window:{}};
runInNewContext(readFileSync(join(__dirname, '../people.js'), 'utf8'), host);
const {bagStyle} = host.window.JohokuPeople;

// Battles need the right turn. A teacher at the board uses his own dialogue
// portrait, including the glasses, profile and shirt already painted there.
function staffScene() {
  const scene = {window:{}, Path2D:class {}};
  for(const file of ['people.js','scenery.js'])
    runInNewContext(readFileSync(join(__dirname, '..', file),'utf8'), scene);
  const photos = [], images = {}, board = [], lenses=[];
  images.headsArt={id:'headsArt',complete:true,naturalWidth:1536,naturalHeight:1536};
  images.lessonArt={id:'lessonArt',complete:true,naturalWidth:1586,naturalHeight:992};
  images.sazaeArt={id:'sazaeArt',complete:true,naturalWidth:512,naturalHeight:512};
  for(const id of ['staffArt','staffRightArt']) images[id] = {id,complete:true,naturalWidth:570,naturalHeight:1140};
  const doc = {getElementById:id=>images[id],createElement:()=>({getContext:()=>g})};
  const gradient = () => ({addColorStop() {}});
  const g = new Proxy({
    canvas:{ownerDocument:doc}, imageSmoothingQuality:'low', createLinearGradient:gradient, createRadialGradient:gradient,
    fillText(text,x,y) { board.push({text,x,y}); },
    roundRect(x,y,w,h,r){lenses.push({x,y,w,h,r});},
    drawImage(img,x,y,w,h) {
      if (img===images.lessonArt) {
        assert.ok(img.complete && img.naturalWidth);
        board.push({text:'room',x,y,w,h});
        return;
      }
      if (!images[img.id]) return;
      assert.ok(img.complete && img.naturalWidth);
      if(img===images.headsArt) {
        assert.equal(w,96);assert.equal(h,96);
        assert.ok(x>=0&&y>=0&&x+w<=1536&&y+h<=1536);
        photos.push([img.id,y/96*16+x/96]);
        return;
      }
      if(img===images.sazaeArt) {
        assert.deepEqual([x,y,w,h],[0,0,512,512],'use the tattooed portrait, never the pedestrian sheet');
        photos.push([img.id,0]);
        return;
      }
      assert.ok(x>=0 && y>=0 && x+w<=570 && y+h<=1140);
      assert.ok(h>300 && y+h<=(Math.floor(y/570)+1)*570,'a single head, not the adjacent teacher');
      photos.push([img.id,Math.floor(y/570)]);
    }
  },{get:(target,key)=>target[key]??(()=>{})});
  return {images,photos,board,lenses,
    actor:options=>scene.window.JohokuPeople.draw(g,0,0,{kind:'teacher',...options}),
    lesson:(kind,step)=>scene.window.JohokuScenery.draw(g,kind,0,false,step)
  };
}

test('the three teachers keep their own turntables and the judo coach never borrows Jami’s face',()=>{
  const {actor,images,photos}=staffScene();
  for(const [row,coach] of ['recruit','math','turf'].entries()){
    for(const pose of ['guard','attack']){
      for(let i=0;i<32;i++){
        const dir=Math.PI/2-i*Math.PI/16;
        actor({coach,dir,pose});
        assert.deepEqual(photos.pop(),['headsArt',64*row+i+(pose==='attack'?32:0)]);
      }
    }
  }
  actor({coach:'turf',dir:Math.PI/2,pose:'attack',melee:'press',swing:.54,outfit:'stylish'});
  assert.deepEqual(photos.pop(),['headsArt',160],'the makeover keeps the same expression and viewing angle');
  actor({coach:'dojo',martial:'judo'});
  actor({coach:'soccer'});
  actor({coach:'turf',kind:'student'});
  images.headsArt.complete=false;
  actor({coach:'turf',dir:Math.PI/2});
  assert.deepEqual(photos,[],'use the drawn head until all angles are ready');
});

test('all three lessons put their own writing on the same classroom background, including after a late decode',()=>{
  const {lesson,images,board} = staffScene();
  images.lessonArt.complete=false;
  lesson('science');
  assert.equal(board.some(item=>item.text==='room'),false);
  images.lessonArt.complete=true;
  for(const [kind,required] of [['science',['光の反射','入射角＝反射角']],['physics',['EINSTEIN','T は一定','−λT']],['english',['I','We','Dover']]]) {
    board.length=0;
    lesson(kind);
    assert.deepEqual(board.shift(),{text:'room',x:0,y:0,w:960,h:600});
    for(const label of required)assert.ok(board.some(item=>item.text===label),label);
    assert.ok(board.every(({x,y})=>x>184&&x<674&&y>104&&y<227),'text belongs on the blackboard');
  }
});

test('the senior blackboard changes with the class, keeping the last joke out of the album',()=>{
  const {lesson,board,photos}=staffScene();
  function chalk(step){
    board.length=0;
    lesson('physics',step);
    assert.deepEqual(photos.pop(),['staffRightArt',1],'keep the same physics teacher as the dialogue');
    return board.slice(1).map(p=>p.text);
  }
  assert.deepEqual(chalk(-1),[],'let the room fall silent before writing anything');
  const intro=chalk(0);
  assert.ok(intro.includes('ENSTEIN')&&!intro.join('').includes('λ'));
  const pause=chalk(1);
  assert.ok(pause.includes('EINSTEIN')&&pause.includes('−□t')&&!pause.join('').includes('λ'));
  const restored=chalk(2);
  assert.ok(restored.includes('−λt')&&restored.includes('−λT')&&restored.includes('λ'));
  assert.deepEqual(chalk(3),['∫','T','0','ハッタリ','dt','=','アキ〇']);
  const [sign,top,bottom,...terms]=board.slice(1);
  assert.ok(top.y<sign.y&&bottom.y>sign.y,'T and zero belong above and below the integral');
  assert.ok(terms.every((t,i)=>t.x>(i?terms[i-1]:top).x&&t.x<550),'leave room for the pointer');
  assert.deepEqual(chalk(),restored,'the album shows the completed physics example');
});

test('both boards use the exact physics dialogue portrait even if it loads after the combat model', () => {
  const {lesson,images,photos} = staffScene();
  const teacher = images.staffRightArt;
  teacher.complete=false;teacher.naturalWidth=0;
  lesson('physics');
  assert.deepEqual(photos,[]);
  teacher.complete=true;teacher.naturalWidth=570;
  lesson('physics');
  lesson('physics');
  assert.deepEqual(photos,[['staffRightArt',1]],'invalidate the cached board once after the teacher loads');
  lesson('science');
  lesson('english');
  assert.deepEqual(photos,[['staffRightArt',1],['staffRightArt',1],['sazaeArt',0]],'three-dimensional combat faces must not replace the lecturer at either board');
});

test('only the fallback needs drawn frames, never overlay a second pair on Sazae’s tattooed face',()=>{
  const {images,lenses,lesson}=staffScene();
  lesson('physics');
  assert.equal(lenses.length,0,'leave the painted physics teacher alone');
  images.sazaeArt.complete=false;
  lesson('english');
  assert.equal(lenses.length,2);
  const [left,right]=lenses.splice(0);
  assert.ok(left.x+left.w<0&&right.x>0,'the bridge stays between the lenses');
  for(const {w,h,r} of [left,right])assert.ok(w>h&&r<h/4,'small square corners');
  images.sazaeArt.complete=true;
  lesson('english');
  lesson('english');
  assert.equal(lenses.length,0);
});

test('a small moving face does not sample the full-size sheet on browsers with only bilinear filtering',()=>{
  const scene = {window:{}, Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname, '../people.js'),'utf8'), scene);
  const atlas={complete:true,naturalWidth:1536,naturalHeight:1536};
  let draws=0;
  const doc={
    getElementById:()=>atlas,
    createElement:()=>({getContext:()=>({drawImage(){draws++;}})})
  };
  const g = new Proxy({
    canvas:{ownerDocument:doc}, getTransform:()=>({a:.33,b:0}),
    drawImage(img,x,y,w,h) {
      assert.ok(w<=24 && w>=12,'pre-filter to the face size');
      assert.equal(y,12*h,'use the physics teacher from the fourth set');
    }
  },{get:(target,key)=>target[key]??(()=>{})});
  scene.window.JohokuPeople.staffHead(g,'physics',30);
  assert.ok(draws>0);
  const first=draws;
  scene.window.JohokuPeople.staffHead(g,'physics',30);
  assert.equal(draws,first,'reuse the same reduced images on the next frame');
});

test('close combat moves both arms, renders distinct implements and keeps chalk out of the fists', () => {
  const scene = {window:{}, Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname, '../people.js'), 'utf8'), scene);
  function pose(melee, swing, punchSide = 1, martial = '') {
    const moves = [], drawing = [];
    const canvas = new Proxy({
      canvas:{},
      createLinearGradient: () => ({addColorStop() {}}),
      translate(x,y) { moves.push([x,y]); },
      stroke() { drawing.push(this.strokeStyle); }
    }, {get: (target,key) => target[key] ?? (() => {})});
    scene.window.JohokuPeople.draw(canvas,0,0,{kind:'hero',height:70,pose:'attack',dir:.35,
      melee, swing, punchSide, martial});
    assert.ok(moves.flat().every(Number.isFinite));
    return {moves, drawing};
  }
  const styles = new Set();
  for(const id of ['fists','wipe','ruler','broom','bag']) {
    const contact = pose(id,.38);
    assert.ok(!contact.drawing.includes('#ffefd0'), id + ' should have no chalk in its hand');
    assert.notDeepEqual(contact.moves,pose(id,.9).moves, id + ' should retract after contact');
    styles.add(JSON.stringify(contact.drawing));
  }
  assert.equal(styles.size,5,'each held weapon gets its own drawing');
  assert.notDeepEqual(pose('fists',.38,-1).moves,pose('fists',.38,1).moves,'alternate fists');
  assert.notDeepEqual(pose('fists',.38,1,'kendo'),pose('broom',.38,1,'kendo'),'a uniform cannot override the weapon');
});

test('Omura holds one satchel below the waist while guarding, moving and striking with his free hand',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  function draw(pose,melee,dir=Math.PI/2){
    const handles=[];
    let origin;
    const g=new Proxy({createLinearGradient:()=>({addColorStop(){}}),
      translate(x,y){origin={x,y};},
      stroke(){if(this.strokeStyle==='#4c535a')handles.push(origin);}
    },{get:(o,k)=>o[k]??(()=>{})});
    const fist=scene.window.JohokuPeople.draw(g,0,0,{kind:'enemy',variant:5,year:6,omura:true,
      punchSide:-1,height:120,moving:true,phase:.7,swing:.32,dir,pose,melee});
    assert.equal(handles.length,1,'only one set of handles');
    assert.ok(handles[0].y>-65&&handles[0].y<-38,'keep the handles at his side, not on his shoulder');
    if(dir===Math.PI/2)assert.ok(handles[0].x>12,'left hand carries the bag');
    return fist;
  }
  draw('guard','');
  draw('attack','tackle');
  assert.ok(draw('attack','fists').x<0,'right hand punches');
  assert.ok(draw('attack','fists',0).x>40,'a full punch in profile');
});

test('opponents keep their own sleeves and bags without red armbands or white chevrons', () => {
  const scene={window:{}, Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname, '../people.js'), 'utf8'), scene);
  function badges(kind, dir, opts={}) {
    let count=0, path=[];
    const canvas = new Proxy({
      canvas:{}, createLinearGradient:()=>({addColorStop(i,c){if(c==='#ff5827')count++;}}),
      moveTo(x,y){path=[[x,y]];},
      lineTo(x,y){path.push([x,y]);},
      stroke(){
        if (this.strokeStyle!=='#f7e8bf' || path.length!==3) return;
        const [left,tip,right]=path;
        // The former white V appeared on both sleeves and the rear pocket.
        if (this.lineWidth*69/120>=1.6 && right[0]-left[0]>=8 &&
            left[1]===right[1] && tip[1]>left[1]+2 && tip[0]===(left[0]+right[0])/2) count++;
      }
    }, {get:(target,key)=>target[key] ?? (()=>{})});
    scene.window.JohokuPeople.draw(canvas,0,0,{kind,dir,height:69,...opts});
    return count;
  }
  for(const dir of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
    for(const kind of ['student','hero','teacher']) assert.equal(badges(kind,dir),0,kind);
    for(const martial of ['kendo','judo','shorinji']) assert.equal(badges('enemy',dir,{martial}),0,martial);
    for(const pose of ['guard','attack','down']) {
      for(const kind of ['enemy','rival'])assert.equal(badges(kind,dir,{pose,hasBag:false}),0,kind+' '+pose);
    }
  }
  for(const variant of [0,5]) assert.equal(badges('enemy',-Math.PI/2,{variant}),0,'keep the backpack and satchel plain');
  assert.equal(badges('enemy',-Math.PI/2,{variant:5,omura:true}),0,'Omura wears no club insignia');
  for(const sport of ['soccer','rugby','track','handball']){
    assert.equal(badges('enemy',-Math.PI/2,{sport}),0,sport);
    assert.equal(badges('student',-Math.PI/2,{sport}),0,'spectators never wear enemy colours');
  }
});

test('perched PE teachers leave their shoes dangling above the floor and follow the player with just their heads',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  for(const coach of ['mentor','pool','soccer','dojo','kendo','turf']){
    const offsets=[],colors=new Set();
    const g=new Proxy({createLinearGradient:()=>({addColorStop(i,color){colors.add(color);}}),
      translate(x,y){offsets.push([x,y]);},
      fill(){colors.add(this.fillStyle);},stroke(){colors.add(this.strokeStyle);}},
      {get:(target,k)=>target[k]??(()=>{})});
    scene.window.JohokuPeople.draw(g,0,0,{kind:'teacher',height:120,coach,dir:Math.PI/2,pose:'perched'});
    for(const s of [-1,1]){
      assert.ok(offsets.some(([x,y])=>x*s>8&&x*s<20&&y<-16&&y>-29),coach+' has two suspended shoes');
    }
    assert.ok(!colors.has('#d9994f'),'the shinai stays out of the office');
  }
  const {actor,photos}=staffScene();
  for(const gaze of [-1,1])actor({coach:'turf',pose:'perched',dir:Math.PI/2,gaze});
  assert.equal(photos.length,2);
  assert.notEqual(photos[0][1],photos[1][1],'the portrait follows the player across the row');
});

test('the five seated coaches lift two dumbbells by the handles without leaving their desks',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  function draw(coach,dir,workout,rep){
    const plates=[],joints=[];
    let center;
    const g=new Proxy({createLinearGradient:()=>({addColorStop(){}}),
      translate(x,y){joints.push([x,y]);},
      ellipse(x,y){center=[x,y];},
      fill(){if(this.fillStyle==='#dbe9eb')plates.push(center);}},
      {get:(target,k)=>target[k]??(()=>{})});
    scene.window.JohokuPeople.draw(g,0,0,{kind:'teacher',height:120,pose:'perched',coach,dir,workout,rep});
    if(!workout||coach==='turf')return assert.equal(plates.length,0,'the room is still before the duel and the boss has no weights');
    assert.equal(plates.length,4,'one pair of metal plates per hand');
    return [0,2].map(i=>{
      const [x,y]=plates[i].map((a,j)=>(a+plates[i+1][j])/2);
      assert.ok(joints.some(([xx,yy])=>Math.hypot(x-xx,y-yy)<1e-6),'grip stays inside the fist');
      return y;
    });
  }
  for(const [i,coach] of ['mentor','pool','soccer','dojo','kendo'].entries()){
    const dir=i%2?Math.PI-.36:.36;
    draw(coach,dir);
    for(const move of ['curl','press']){
      const [low,mid,high]=[0,.5,1].map(rep=>draw(coach,dir,move,rep));
      for(const arm of [0,1]){
        assert.ok(low[arm]>mid[arm]&&mid[arm]>high[arm]&&low[arm]-high[arm]>22,'both arms make a visible stroke');
        assert.ok(move==='curl'?high[arm]>-108:high[arm]<-122,'a curl stops below the face; a press clears the head');
      }
    }
  }
  draw('turf',Math.PI/2,'press',1);
});

test('the lightweight subject teachers retain their classroom or dojo details as they turn',()=>{
  const {actor,photos}=staffScene();
  actor({coach:'physics',dir:Math.PI/2,pose:'attack'});
  assert.deepEqual(photos.pop(),['headsArt',224],'fourth sculpted head, lowered for a charge');
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  function clothes(coach,dir){
    const colors=new Set(),rings=[];
    const g=new Proxy({createLinearGradient:()=>({addColorStop(i,color){colors.add(color);}}),
      fill(){colors.add(this.fillStyle);},
      ellipse(x,y,w,h){if(w>9&&y<-12&&h<6)rings.push([x,y,w,h]);},
      stroke(){colors.add(this.strokeStyle);}},
      {get:(target,k)=>target[k]??(()=>{})});
    scene.window.JohokuPeople.draw(g,0,0,{kind:'teacher',coach,dir,pose:'guard',martial:coach==='dojo'?'judo':''});
    return {colors,rings};
  }
  for(const dir of [Math.PI/2,-Math.PI/2,0]){
    const artist=clothes('artist',dir),english=clothes('english',dir),master=clothes('kendo',dir);
    assert.ok(artist.rings.length>english.rings.length,'only the art teacher has a halo');
    assert.ok(artist.colors.has('#14243d'),'navy quarter zip');
    assert.ok(english.colors.has('#745043'),'tweed jacket');
    assert.ok(master.colors.has('#d9994f'),'shinai');
    const judo=clothes('dojo',dir);
    assert.ok(judo.colors.has('#eae6da')&&judo.colors.has('#141318'),'white gi and black belt on both sides');
    assert.ok(judo.colors.has('#161821')&&!judo.colors.has('#535355'),'the reference shows a short black haircut');
    assert.ok(!judo.colors.has('#d9994f'),'no bamboo sword in the dojo');
  }
});

test('Yosan’s thicker, squarer frames grow vertically without widening his face',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  const lenses=[];
  let lens;
  const g=new Proxy({createLinearGradient:()=>({addColorStop(){}}),
    roundRect(x,y,w,h,r){lens={w,h,r};},
    stroke(){if(lens){lenses.push({...lens,weight:this.lineWidth});lens=null;}}},
    {get:(o,k)=>o[k]??(()=>{})});
  scene.window.JohokuPeople.draw(g,0,0,{kind:'teacher',coach:'yosan',dir:Math.PI/2});
  assert.equal(lenses.length,2);
  for(const {w,h,r,weight} of lenses){
    assert.ok(w>5.2&&w<5.35,'preserve the original width');
    assert.ok(Math.abs(h/3.32-1.2)<.03&&r<.6&&weight>1,'taller square lenses with substantial black rims');
  }
});

test('new instructors keep their own kit when turning, attacking and falling',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  function outfit(coach,dir,pose='guard',outfit='standard',melee='fists'){
    const colors=new Set();
    const g=new Proxy({createLinearGradient:()=>({addColorStop(i,c){colors.add(c);}}),
      fill(){colors.add(this.fillStyle);},stroke(){colors.add(this.strokeStyle);}},
      {get:(o,k)=>o[k]??(()=>{})});
    scene.window.JohokuPeople.draw(g,0,0,{kind:'teacher',coach,dir,pose,melee,swing:.32,outfit});
    return colors;
  }
  for(const [coach,details] of Object.entries({
    pool:['#14243d','#3ad7d2'],magara:['#14243d','#c9cbd1'],proof:['#65233d','#eae6da'],
    yosan:['#33363f','#969698'],
    mentor:['#14243d','#f7e8bf','#bf4d38']
  })){
    for(const colors of [outfit(coach,-Math.PI/2),outfit(coach,0),outfit(coach,0,'down'),
      outfit(coach,0,'attack')])
      for(const color of details)assert.ok(colors.has(color),coach+' wears '+color);
  }
  const pool=outfit('pool',Math.PI/2);
  assert.ok(!pool.has('#146899')&&pool.has('#929196'),'Otsuka’s greying temples are visible without goggles');
  assert.ok(outfit('mentor',Math.PI/2).has('#62251c'),'a smile at the pupil');
  assert.ok(outfit('proof',Math.PI/2).has('#17181d'),'square frames');
  for(const pose of ['guard','attack']){
    const ethics=outfit('magara',Math.PI/2,pose);
    assert.ok(ethics.has('#6b737d')&&ethics.has('#5c7691'),'thin oval rims and a slate-blue tie for the ethics teacher');
    assert.ok(!ethics.has('#17181d'),'do not borrow the chemistry teacher’s dark square glasses');
    const homeroom=outfit('yosan',Math.PI/2,pose);
    assert.ok(homeroom.has('#17181d')&&homeroom.has('#9b4448'),'the senior homeroom teacher has black frames and a muted red tie');
  }
  const eraser=outfit('recruit',0,'attack','standard','wipe');
  assert.ok(eraser.has('#ac6230')&&eraser.has('#295762'),'Ninomiya swings the wooden-backed felt eraser');
  assert.ok(!outfit('recruit',0,'attack','standard','waft').has('#295762'),'the other attack leaves his hand empty');
  for(const pose of ['guard','attack']){
    const front=outfit('english',Math.PI/2,pose);
    assert.ok(front.has('#17181d'),'Sazae keeps his dark square frames in combat');
    for(const ink of ['#233655','#b03232','#2b2027']){
      assert.ok(front.has(ink),'both forehead and cheek tattoos are visible from the front');
      assert.ok(!outfit('english',-Math.PI/2,pose).has(ink),'no tattoos on the back of the head');
    }
  }
  assert.ok(outfit('english',0).has('#2b2027')&&!outfit('english',Math.PI).has('#2b2027'),'only the teacher’s own right cheek bears the fleur-de-lis');
  for(const [dir,pose] of [[Math.PI/2,'guard'],[0,'attack'],[-Math.PI/2,'down']]){
    const colors=outfit('turf',dir,pose,'stylish','press');
    assert.ok(colors.has('#e7d7b6')&&colors.has('#14243d'),'ivory jacket and navy slacks survive the press and fall');
    assert.ok(colors.has('#65233d'),'burgundy shirt');
  }
  assert.ok(!outfit('turf',0).has('#e7d7b6'),'the opening phase keeps the dark tracksuit');
  assert.ok(!outfit('math',0,'guard','stylish').has('#e7d7b6'),'only the rugby coach changes clothes');
});

test('Kuramoto keeps his smile, wire glasses and schoolbook as he walks to class',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  for(const moving of [false,true]){
    const colors=new Set(),lenses=[];
    const g=new Proxy({createLinearGradient:()=>({addColorStop(i,c){colors.add(c);}}),
      fill(){colors.add(this.fillStyle);},stroke(){colors.add(this.strokeStyle);},
      ellipse(x,y,w,h){if(w>1.9&&w<2.6&&h>1.5&&h<2&&y>1&&y<3)lenses.push(x);}},
      {get:(o,k)=>o[k]??(()=>{})});
    const hit=scene.window.JohokuPeople.draw(g,0,0,{kind:'teacher',coach:'kuramoto',
      height:120,dir:Math.PI/2,moving,phase:1.45});
    assert.equal(hit,undefined,'no attack');
    assert.ok(colors.has('#51372b')&&colors.has('#eae6da'),'dark tweed, white shirt');
    assert.ok(colors.has('#f4f0df')&&colors.has('#535355'),'white and charcoal strands');
    assert.equal(lenses.length,2,'two small oval lenses');
    assert.ok(colors.has('#62251c'),'a smile');
    assert.ok(colors.has('#812a32')&&colors.has('#f0dca7'),'schoolbook cover and pages');
  }
});

test('the lightweight soccer coach keeps a maroon tracksuit as he turns and falls',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  function suit(options){
    let pieces=0;
    const g=new Proxy({createLinearGradient:()=>({addColorStop(i,color){if(color==='#7c173c')pieces++;}})},
      {get:(target,k)=>target[k]??(()=>{})});
    scene.window.JohokuPeople.draw(g,0,0,{kind:'teacher',variant:1,...options});
    return pieces;
  }
  for(const dir of [Math.PI/2,-Math.PI/2])for(const pose of ['guard','attack','down'])
    assert.ok(suit({coach:'soccer',dir,pose})>=5,'the jacket, sleeves and trousers share a colour');
  assert.equal(suit({coach:''}),0,'patrol');
  assert.equal(suit({kind:'enemy',sport:'soccer'}),0,'club member');
});

test('the lightweight field teams play in four different shirts',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  function fabric(sport){
    const shades=new Set();
    const g=new Proxy({createLinearGradient:()=>({addColorStop(i,color){shades.add(color);}})},
      {get:(target,k)=>target[k]??(()=>{})});
    scene.window.JohokuPeople.draw(g,0,0,{kind:'enemy',sport,pose:'attack',hasBag:false});
    return [...shades].join('/');
  }
  const colors=['soccer','rugby','track','handball'].map(fabric);
  assert.equal(new Set(colors).size,4);
  assert.ok(!colors.includes(fabric('')),'never a normal school uniform');
});

test('the lightweight team and Ogawa’s recollection share broad yellow hoops, even while turning or falling',()=>{
  const scene={Path2D:class {}};
  scene.window=scene;
  for(const file of ['people','memories'])
    runInNewContext(readFileSync(join(__dirname,'../'+file+'.js'),'utf8'),scene);
  const bands=[];
  const gradient=()=>({addColorStop(_,color){
    const rgb=parseInt(color.slice(1,7),16);
    if((rgb>>16)>220&&((rgb>>8)&255)>165&&(rgb&255)<70)this.yellow=true;
  }});
  const g=new Proxy({
    canvas:{ownerDocument:{getElementById:()=>null}},
    createLinearGradient:gradient,createRadialGradient:gradient,
    fillRect(x,y,w,h){if(this.fillStyle.yellow&&h>=6)bands.push(w>18?'torso':'sleeve');},
    stroke(){if(this.strokeStyle.yellow&&this.lineWidth>=10)bands.push('sleeve');}
  },{get:(target,key)=>target[key]??(()=>{})});
  for(const dir of [0,Math.PI/2,-Math.PI/2]){
    bands.length=0;
    scene.JohokuPeople.draw(g,0,0,{sport:'rugby',dir,moving:true,phase:.76});
    assert.deepEqual(bands.sort(),['sleeve','sleeve','torso','torso']);
  }
  for(const t of [.5,4.3]){
    bands.length=0;
    scene.JohokuMemories.draw(g,'rugby',t,{year:1});
    assert.equal(bands.filter(b=>b==='torso').length,12,'two hoops on each of the six boys');
    assert.equal(bands.filter(b=>b==='sleeve').length,12,'each player has two matching sleeves');
  }
});

test('the hero carries a nylon backpack with the school uniform and a long-handled bag with unofficial clothes', () => {
  assert.equal(bagStyle({kind:'hero'}), 'backpack');
  for (const outfit of ['standard', 'schoolKnit', 'crestShirt'])
    assert.equal(bagStyle({kind:'hero', outfit}), 'backpack', outfit);
  for (const outfit of ['shirt', 'knit'])
    assert.equal(bagStyle({kind:'hero', outfit}), 'satchel', outfit);
});

test('lost bags, martial arts and people outside the student body never show a school bag', () => {
  for (const kind of ['student', 'hero', 'enemy']) {
    for (const outfit of ['standard', 'knit'])
      assert.equal(bagStyle({kind, outfit, hasBag:false}), '', kind);
    for (const martial of ['kendo', 'judo', 'shorinji'])
      assert.equal(bagStyle({kind, martial}), '', martial);
  }
  for (const kind of ['visitor', 'clerk', 'passer', 'teacher', 'rival'])
    assert.equal(bagStyle({kind}), '', kind);
});

test('most boys wear backpacks, especially those with glasses and in the selected class', () => {
  const boys = Array.from({length:48}, (_,variant) => variant);
  const count = (group, honors=false) => group.filter(variant =>
    bagStyle({kind:'student', variant, honors}) === 'backpack').length;
  const ordinary = count(boys);
  assert.ok(ordinary >= boys.length*.75 && ordinary <= boys.length*.85);
  assert.ok(count(boys, true) > ordinary);
  const glasses = boys.filter(variant => [1,2,4].includes(variant%6));
  assert.ok(count(glasses)/glasses.length > ordinary/boys.length);
  for (const variant of boys) {
    const boy = {kind:'student', variant};
    assert.ok(['satchel','backpack'].includes(bagStyle(boy)));
    assert.equal(bagStyle({...boy, outfit:'shirt'}), bagStyle(boy), 'the hero changing shirt cannot dress the whole class');
    assert.equal(bagStyle({...boy, kind:'enemy'}), bagStyle(boy), 'a schoolmate keeps his bag in a scuffle');
  }
});

test('the graduation photo has two shoulder pairs, a teacher with a whistle and three rows of five helpers', () => {
  const actors = [];
  const scene = {
    document: {getElementById: () => ({naturalWidth:1})},
    JohokuPeople: {draw(g,x,y,options) { actors.push({x,y,...options}); }}
  };
  runInNewContext(readFileSync(join(__dirname, '../landmarks.js'), 'utf8'), scene);
  const canvas = new Proxy({createLinearGradient: () => ({addColorStop() {}})},
    {get: (target,key) => target[key] ?? (() => {})});
  scene.JohokuLandmarks.drawGateScene(canvas, {outfit:'knit'});
  const graduates = actors.filter(a => a.pose === 'graduate').sort((a,b) => a.x-b.x);
  assert.equal(graduates.length, 4);
  assert.ok(graduates.every(a => !bagStyle(a)), 'leave both hands free for the photo');
  const [left, hero, friend, right] = graduates;
  assert.equal(hero.kind, 'hero');
  assert.equal(left.friend.x, hero.x);
  assert.equal(right.friend.x, friend.x);
  assert.equal(actors.filter(a => a.kind==='teacher' && a.pose==='whistle').length, 1);
  const helpers = actors.filter(a => a.kind==='student' && a.y>200 && a.pose!=='graduate');
  assert.equal(helpers.length, 15, 'reflections in the car do not count in the roll call');
  const rows = [0,5,10].map(i => helpers.slice(i,i+5));
  for (const row of rows) assert.equal(new Set(row.map(a => a.x)).size, 5);
  for (const i of [0,1]) {
    assert.ok(Math.max(...rows[i].map(a => a.y)) < Math.min(...rows[i+1].map(a => a.y)));
    assert.ok(Math.max(...rows[i].map(a => a.height)) < Math.min(...rows[i+1].map(a => a.height)));
  }
});

test('the same boy grows through six grades, with small, stable differences between schoolmates', () => {
  const {apparentHeight} = host.window.JohokuPeople;
  const years = [1,2,3,4,5,6];
  const height = (year, kind, variant=0) => apparentHeight({height:100,year,kind,variant});
  for (const kind of ['hero','student','enemy','rival']) {
    const sizes=years.map(y=>height(y,kind));
    assert.ok(sizes.every((n,i)=>!i || n>sizes[i-1]), kind);
    assert.ok(sizes[5]/sizes[0]>1.11 && sizes[5]/sizes[0]<1.2, 'visible growth without a change in camera scale');
    assert.ok(sizes[1]-sizes[0]>sizes[5]-sizes[4], 'growth slows in the last years');
    assert.ok(sizes[2]<=100 && sizes[3]>=100, 'the original scale is near the middle grades');
    assert.equal(height(undefined,kind),100);
  }
  for (const kind of ['teacher','clerk','passer','visitor'])
    for (const y of years) assert.equal(height(y,kind,3),100, kind);
  for(const y of years) {
    const classmates=Array.from({length:12},(_,i)=>height(y,'student',i));
    assert.ok(new Set(classmates).size>=3);
    assert.ok(Math.max(...classmates)-Math.min(...classmates)<=3);
    classmates.forEach((n,i)=>{
      assert.equal(n,height(y,'enemy',i),'a fight does not change a schoolmate’s stature');
      assert.equal(height(y,'hero',i),height(y,'hero'),'a new outfit does not change the player’s height');
    });
  }
});

test('the five lightweight hero designs keep their own glasses and lose only their hair when shaved',()=>{
  const scene={window:{},Path2D:class {constructor(d){this.d=d;}}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  const draw=(face,bald=false,kind='hero',makeover=false)=>{
    const shapes=[],fills=[];
    const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),
      fill(path){if(path)shapes.push(path.d);fills.push(this.fillStyle);}
    },{get:(o,k)=>o[k]??(()=>{})});
    scene.window.JohokuPeople.draw(ctx,100,220,{kind,year:5,height:195,face,bald,makeover,dir:Math.PI/2});
    return {outline:shapes.join('/'),lenses:fills.filter(c=>c==='#75969f74').length};
  };
  const choices=[0,1,2,3,4];
  assert.equal(new Set(choices.map(face=>draw(face).outline)).size,5);
  for(const face of choices){
    for(const bald of [false,true])assert.equal(draw(face,bald).lenses,[0,3].includes(face)?2:0);
    assert.notEqual(draw(face).outline,draw(face,true).outline);
    const after=draw(face,false,'hero',true);
    assert.equal(after.lenses,0);
    assert.notEqual(after.outline,draw(face).outline,'the same boy now has a different hairstyle');
    assert.deepEqual(draw(face,true,'hero',true),draw(face,true),'a shave lasts even after a makeover');
  }
  assert.deepEqual(draw(),draw(0),'a legacy pupil keeps his original hair and glasses');
  assert.deepEqual(draw(4,false,'student'),draw(0,false,'student'));
});

test('the lightweight models show growth and individual teacher builds, anchored at the same shoes', () => {
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  const {draw,apparentHeight}=scene.window.JohokuPeople;
  function measure(year,options) {
    const opts={year,height:120,dir:Math.PI/2,...options};
    const shifts=[],scales=[];
    let shoulders,head;
    const ctx=new Proxy({
      canvas:{},
      translate(x,y) { shifts.push([x,y]); if(y < -100)head=scales.length; },
      scale(x,y) {scales.push([x,y]);},
      createLinearGradient(x,y,right,bottom) {
        // The jacket gradient runs across both shoulders in body coordinates.
        if(y===-88 && bottom===-80 && x===-right) shoulders=right-x;
        return {addColorStop(){}};
      }
    },{get:(target,key)=>target[key]??(()=>{})});
    draw(ctx,137,290,opts);
    assert.deepEqual(shifts[0],[137,290]);
    assert.equal(scales[0][1],apparentHeight(opts)/120);
    return {height:scales[0][1],shoulders,head:scales.slice(head).reduce((h,[,sy])=>h*sy,1)};
  }
  for(const options of [{kind:'hero'},{kind:'student'},{kind:'enemy',martial:'judo'}]){
    const first=measure(1,options),last=measure(6,options);
    assert.ok(last.shoulders>first.shoulders*1.1,'shoulders broaden relative to height');
    assert.ok(first.head>last.head*1.05,'head growth is slower than torso growth');
  }
  const patrol=measure(2,{kind:'teacher'}),jami=measure(3,{kind:'teacher',coach:'math'});
  const judo=measure(2,{kind:'teacher',coach:'dojo',martial:'judo'});
  assert.ok(jami.height<patrol.height*.95&&jami.height<judo.height*.95,'Jami is shorter on the same floor');
  assert.ok(jami.shoulders*jami.height>patrol.shoulders*patrol.height*1.1,'his jacket remains wider after scaling');
  assert.ok(judo.shoulders>patrol.shoulders*1.1,'the judo coach fills out his gi');
});

test('Jami strikes with his foot and throws with both hands; the judo coach pulls down into the mat',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  const g=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
  for(const dir of [0,Math.PI])for(const punchSide of [-1,1]){
    const move=(coach,melee,swing)=>scene.window.JohokuPeople.draw(g,0,0,
      {kind:'teacher',coach,pose:melee==='kick'?'kick':'attack',punchSide,dir,height:120,melee,swing});
    const kick=move('math','kick',.4),desk=move('math','throw',.4),toss=move('dojo','throw',.4);
    assert.ok(kick.x*Math.cos(dir)>34&&kick.y<-45,'the raised foot reaches in front of him');
    assert.ok(Math.abs(move('math','kick',1).x)<18,'the foot returns to guard');
    assert.ok(desk.y<kick.y-12&&desk.x*Math.cos(dir)>32,'the desk leaves the hands at chest height');
    assert.ok(toss.y>move('dojo','throw',.12).y+20,'the lapel grip is pulled down');
  }
});

test('both the punching hand and kicking foot track the aim of every human teacher',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  const g=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
  for(const coach of ['pool','magara','proof','mentor','recruit','english','dojo','kendo','math','soccer','artist','physics','yosan','turf']){
    for(const dir of [0,Math.PI])for(const punchSide of [-1,1]){
      const move=(melee,swing)=>scene.window.JohokuPeople.draw(g,0,0,
        {kind:'teacher',coach,pose:melee==='kick'?'kick':'attack',punchSide,dir,height:120,melee,swing});
      const kick=move('kick',.4),jab=move('fists',.32);
      assert.ok(kick.x*Math.cos(dir)>34&&kick.y<-45,coach+' kicks forward');
      assert.ok(jab.x*Math.cos(dir)>34&&jab.y<kick.y-10,coach+' punches at chest height');
      assert.ok(Math.abs(move('kick',1).x)<18&&Math.abs(move('fists',1).x)<30,coach+' recovers');
    }
  }
});

test('the chalk effect follows the leading edge of Ninomiya’s eraser in either direction',()=>{
  const {actor}=staffScene();
  for(const dir of [0,Math.PI]){
    const swingAt=swing=>actor({coach:'recruit',melee:'wipe',pose:'attack',swing,dir,height:120});
    const hit=swingAt(.32);
    assert.ok(hit&&hit.x*Math.cos(dir)>67,'the oversized eraser stays visible past his outstretched hand');
    assert.ok((hit.x-swingAt(1).x)*Math.cos(dir)>19,'the tool comes back into guard');
  }
});

test('the lightweight slap sweeps past the cheek and the waft raises the hand overhead',()=>{
  const {actor}=staffScene();
  for(const punchSide of [-1,1]){
    const hand=(coach,melee,swing,dir=Math.PI/2)=>actor({coach,melee,pose:'attack',punchSide,swing,dir,height:120});
    const contact=hand('english','slap',.32),sweep=hand('english','slap',.56);
    assert.ok((hand('english','slap',.12).x-contact.x)*punchSide>18,'the palm opens wide before crossing the face');
    assert.ok(contact&&sweep&&(contact.x-sweep.x)*punchSide>15,'the palm travels across the face');
    assert.ok(hand('english','slap',.32,0).x>42,'slap reaches the target in profile');
    const raised=hand('recruit','waft',.34),rest=hand('recruit','waft',1);
    assert.ok(raised&&rest&&raised.y<rest.y-20 && raised.y<-101,'wrist rises to the temple and falls back');
  }
});

test('the kendo teacher brings his shinai down from above for men and straight out for a thrust',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  const g=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
  for(const dir of [0,Math.PI]){
    const hit=(melee,swing)=>scene.window.JohokuPeople.draw(g,0,0,
      {kind:'teacher',coach:'kendo',pose:'attack',punchSide:-1,dir,height:120,melee,swing});
    const men=hit('men',.32),thrust=hit('fists',.32);
    assert.ok(men&&men.y<thrust.y-10,'start the hit above the line of a jab');
    assert.ok(men.x*Math.cos(dir)>30&&hit('men',.55).y>men.y+10,'follow through in front of the face');
    assert.ok(Math.abs(hit('men',1).x)<32,'bring both hands back');
  }
});

test('the lightweight throw rolls around the airborne hip, lands on the back and restores the guard',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  function roll(dir,thrown){
    const turns=[],moves=[];
    const g=new Proxy({createLinearGradient:()=>({addColorStop(){}}),
      translate(x,y){moves.push([x,y]);},rotate(a){turns.push(a);}
    },{get:(o,k)=>o[k]??(()=>{})});
    scene.window.JohokuPeople.draw(g,220,320,{kind:'hero',height:120,pose:'guard',dir,thrown});
    assert.deepEqual(moves[0],[220,320]);
    return {turn:turns[0],hip:-moves[1][1]};
  }
  for(const dir of [0,Math.PI]){
    const start=roll(dir,0),lift=roll(dir,.25),flip=roll(dir,.5),land=roll(dir,.75);
    assert.ok(lift.hip>85&&lift.turn*Math.cos(dir)>1,'rise towards the teacher');
    assert.ok(Math.cos(flip.turn)<-.95&&flip.hip>78,'inverted above the mat');
    assert.ok(land.hip>0&&land.hip<38&&Math.abs(Math.cos(land.turn))<.1);
    assert.deepEqual(roll(dir,1),start);
    assert.deepEqual(roll(dir),start);
  }
});

test('the lightweight geography suit keeps the same size, muzzle and blade contact timing',()=>{
  const {draw,apparentHeight}=host.window.JohokuPeople;
  const suit={kind:'cartographer',height:85,pose:'attack'};
  const senior=apparentHeight({height:85,year:6});
  for(const year of [1,6])assert.ok(Math.abs(apparentHeight({...suit,year})/senior-1.14)<.001);
  const ctx=new Proxy({canvas:{},createLinearGradient:()=>({addColorStop(){}})},
    {get:(o,k)=>o[k]??(()=>{})});
  const strike=(beam,dir,swing)=>draw(ctx,100,230,{...suit,beam,dir,swing});
  for(const dir of [0,1,2,3,4,5]){
    const shot=strike('rifle',dir,.32);
    assert.ok(Math.abs(shot.x-100-54*Math.cos(dir))<1);
    assert.ok(Math.abs(shot.y-230-54*Math.sin(dir)*.32+69)<1);
    assert.notDeepEqual(shot,strike('saber',dir,.32));
    assert.notDeepEqual(strike('saber',dir,.10),strike('saber',dir,.55));
  }
});

test('the geography teacher keeps her own face above the armour as the rifle gives way to the saber',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  const {draw}=scene.window.JohokuPeople;
  const portrait={complete:true,naturalWidth:512,naturalHeight:512};
  const ownerDocument={getElementById:id=>id==='geographyArt'?portrait:null};
  function paint(id,beam,pose='attack',dir=0){
    const paints=[],beams=[],heads=[];
    let start,end;
    const ctx=new Proxy({
      canvas:{id,width:102,height:124,ownerDocument},imageSmoothingQuality:'low',
      drawImage(img,...args){heads.push({img,end:args.length===8?args[0]+args[2]:img.naturalWidth});},
      createLinearGradient:()=>({addColorStop(){}}),
      moveTo(x){start=end=x;},lineTo(x){end=x;},
      fill(){paints.push(this.fillStyle);},
      stroke(){
        if(this.strokeStyle==='#ff5da7')beams.push([start,end]);
      }
    },{get:(o,k)=>o[k]??(()=>{})});
    draw(ctx,0,0,{kind:'cartographer',height:85,pose,dir,beam,swing:.32});
    if(dir===-Math.PI/2)assert.deepEqual(heads,[],'view the bob from behind');
    else assert.ok(heads.length&&heads.every(h=>h.img===portrait),'the only visible face is the teacher');
    if(!id&&dir===0&&pose!=='down')assert.ok(heads.every(h=>h.end<335),'the far cheek turns out of sight in profile');
    const colours=paints.filter(c=>/^#[a-f\d]{6}$/i.test(c)).map(c=>c.slice(1).match(/../g).map(n=>parseInt(n,16)));
    for(const [name,test] of [
      ['white shoulders',(r,g,b)=>Math.min(r,g,b)>225],
      ['red armour',(r,g,b)=>r>175&&g<90&&b<90],
      ['gold collar',(r,g,b)=>r>225&&g>158&&b<100],
      ['blue chest',(r,g,b)=>r<76&&b>140&&b>g*1.4]
    ])assert.ok(colours.some(rgb=>test(...rgb)),name+' on '+(id||beam));
    return beams;
  }
  for(const id of ['speaker','actor'])assert.deepEqual(paint(id,'saber'),[],'clear the face crop of both weapons');
  assert.deepEqual(paint('','rifle'),[]);
  for(const dir of [Math.PI/2,Math.PI,-Math.PI/2])paint('','rifle','guard',dir);
  const [[base,tip]]=paint('','saber');
  assert.ok(base<56&&tip>162,'the blade extends from the hand to its full reach');
  assert.deepEqual(paint('','saber','down'),[],'deactivate the blade on defeat');
});

test('the lightweight club partner carries a long curved bow or one regulation-sized basketball',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  function gear(sport,charge=0,dir=0){
    let path=[],span=0,balls=0;
    const ctx=new Proxy({
      canvas:{},createLinearGradient:()=>({addColorStop(){}}),
      moveTo(x,y){path=[y];},lineTo(x,y){path.push(y);},
      stroke(){if(path.length>=5)span=Math.max(span,Math.max(...path)-Math.min(...path));},
      ellipse(x,y,w,h){if(w===h&&w>7&&w<10)balls++;}
    },{get:(o,k)=>o[k]??(()=>{})});
    scene.window.JohokuPeople.draw(ctx,0,0,{kind:'enemy',variant:3,year:2,pose:'guard',sport,dir,charge});
    return {span,balls};
  }
  for(const dir of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    assert.ok(gear('archery',.8,dir).span>130,'bow tips remain visible after turning');
    assert.equal(gear('basket',0,dir).balls,1);
    assert.equal(gear('basket',.5,dir).balls,0,'no duplicate when the shot is in flight');
    assert.ok(gear('',0,dir).span<120);
  }
});

test('the lightweight down pose lies across the impact point and ignores lingering combat and idle ticks',()=>{
  const scene={window:{},Path2D:class {}};
  runInNewContext(readFileSync(join(__dirname,'../people.js'),'utf8'),scene);
  function trace(options){
    const points=[],stack=[];
    let m=[1,0,0,1,0,0];
    function map(x,y){return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];}
    function record(x,y){points.push(map(x,y));}
    const g=new Proxy({
      canvas:{},save(){stack.push(m);},restore(){m=stack.pop();},
      translate(x,y){m=[...m.slice(0,4),...map(x,y)];},
      scale(x,y){m=[m[0]*x,m[1]*x,m[2]*y,m[3]*y,m[4],m[5]];},
      rotate(t){
        const c=Math.cos(t),s=Math.sin(t),[a,b,d,e,x,y]=m;
        m=[a*c+d*s,b*c+e*s,d*c-a*s,e*c-b*s,x,y];
      },
      moveTo:record,lineTo:record,ellipse:record,createLinearGradient:()=>({addColorStop(){}})
    },{get:(o,k)=>o[k]??(()=>{})});
    const hit=scene.window.JohokuPeople.draw(g,0,0,{height:110,pose:'down',dir:0,...options});
    assert.equal(hit,undefined);
    assert.equal(stack.length,0);
    return points;
  }
  for(const actor of [{kind:'enemy',year:1},{kind:'teacher',coach:'math'},{kind:'teacher',coach:'dojo',martial:'judo'},{kind:'passer',variant:1},
    {kind:'visitor'},{kind:'cartographer'},{kind:'enemy',martial:'kendo'},{kind:'enemy',sport:'archery'}]){
    const points=trace(actor),x=points.map(p=>p[0]);
    assert.ok(Math.min(...x)<-30&&Math.max(...x)>30,'full body centred over the floor');
    assert.ok(points.every(p=>Math.abs(p[1])<53),'no upright limbs or suspended equipment');
    assert.deepEqual(trace({...actor,moving:true,t:3,phase:2,charge:.6,recoil:.7}),points);
  }
});
