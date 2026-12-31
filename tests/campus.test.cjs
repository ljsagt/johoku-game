const test=require('node:test');
const assert=require('node:assert/strict');
for(const id of ['campus','walk','hallway'])require('../'+id+'.js');
const {site,diagram,classrooms,tag,label}=JohokuCampus;
const H=JohokuHall;
const map=(wing='',floor=1,state={})=>diagram({wing,floor,...state});

test('the overlay is only a drawing and exposes no clickable map or movement command',()=>{
  const siteMap=map();
  assert.match(siteMap,/^<svg /);
  assert.doesNotMatch(siteMap,/onclick|data-i=|data-do=|<a |<button|<foreignObject|NaN|undefined/i);
  assert.equal(JohokuCampus.hit,undefined);
});

test('both teaching blocks, assembly hall, atrium, gates, facilities and outdoor sports have distinct labels',()=>{
  const svg=map();
  for(const name of ['中学棟','高校棟','共通棟','講堂','吹き抜け','弓道場','西門','南門','正門','管理棟',
      'バスケ','テニス','柔道場','剣道場','サッカー','ラグビー','ハンドボール','土のグラウンド'])
    assert.ok(svg.includes('>'+name+'<'),name);
  assert.equal(svg.split('>ハンドボール<').length,2);
});

test('from the shared stair, handball is nearest, soccer is left and rugby is right',()=>{
  const {courts,atrium,steps,buildings}=site;
  assert.equal(atrium.x,buildings.common.x+buildings.common.w);
  assert.equal(atrium.x+atrium.w,buildings.senior.x);
  assert.equal(steps.y+steps.h,atrium.y);
  assert.ok(courts.soccer.x+courts.soccer.w<courts.rugby.x);
  assert.ok(courts.rugby.y+courts.rugby.h<courts.handball.y);
  assert.equal(courts.handball.y+courts.handball.h,steps.y);
});

test('all 45 homerooms and services are on exactly their physical floors, including shared floors and spare rooms',()=>{
  const labels=[];
  for(const wing of ['junior','common','senior']){
    for(let f=1;f<=(wing==='junior'?3:5);f++){
      const svg=map(wing,f);
      const hall=H.create(H.floor(wing,f).label);
      for(const door of hall.doors){
        assert.ok(svg.includes('>'+door.label+'<'),wing+f+door.label);
      }
      const shown=[...svg.matchAll(/>([中高][123][A-I]組)</g)].map(m=>m[1]);
      assert.deepEqual(shown.slice().sort(),hall.doors.filter(a=>a.year&&!a.special).map(a=>a.label).sort());
      assert.ok(!/NaN|undefined/.test(svg));
      labels.push(...shown);
    }
  }
  assert.equal(new Set(labels).size,45);
  for(let y=1;y<=6;y++){
    const names=Array.from({length:y<=3?6:9},(_,i)=>label(y,i+1));
    assert.deepEqual(labels.filter(a=>a.startsWith(names[0].slice(0,2))).sort(),names);
  }
});

test('the floor split still follows the festival plan and the three later G classes are side rooms',()=>{
  for(const [name,f] of Object.entries({'中1F組':2,'中1A組':3,'中2E組':3,'高1I組':3,'高2A組':3,'高2G組':4,'高2I組':4,'高3H組':5,'高3I組':5}))
    assert.equal(H.room(name).floor,f,name);
  for(const [wing,f] of [['junior',2],['junior',3],['senior',2]]){
    const svg=map(wing,f);
    assert.ok(svg.includes('別室'));assert.doesNotMatch(svg,/中[123]G組/);
  }
  assert.ok(map('senior',5).includes('ＰＣルーム'));
  assert.ok(!map('senior',4).includes('ＰＣルーム'));
});

test('the selected and external-entry classes and completed practices are marked at their own doors',()=>{
  assert.deepEqual(classrooms.filter(d=>d.tag==='選抜クラス').map(d=>d.label).sort(),['中3F組','高1F組','高2I組','高3I組'].sort());
  assert.equal(tag(4,7),'高入生');
  assert.equal(tag(5,7),'普通教室');
  const page=map('senior',3,{practiced:['高1A組']});
  assert.equal((page.match(/>高入生</g)||[]).length,3);
  assert.equal((page.match(/>選抜</g)||[]).length,1);
  assert.equal((page.match(/>済</g)||[]).length,1);
});

test('the player and objective are independent markers, hidden on unrelated floors',()=>{
  const current=H.create('中1A組');
  const state={hall:current,actor:{x:83,y:380},target:'中1E組',objective:'junior'};
  for(const wing of ['', 'junior']){
    const svg=map(wing,3,state);
    assert.equal((svg.match(/class="here"/g)||[]).length,1);
    assert.equal((svg.match(/class="objective"/g)||[]).length,1);
  }
  assert.doesNotMatch(map('senior',4,state),/class="(here|objective)"/);
  assert.doesNotMatch(map('junior',2,state),/class="(here|objective)"/);
  assert.doesNotMatch(map('junior',3),/class="objective"/);
  const before=map('junior',3,state);
  current.actor.x+=175;
  assert.notEqual(map('junior',3,state),before,'changing position moves the marker');
});

test('every room and stair badge fits the overlay without overlapping another label',()=>{
  for(const wing of ['junior','common','senior'])for(let f=1;f<=(wing==='junior'?3:5);f++){
    const drawing=map(wing,f,{practiced:classrooms.map(d=>d.label)});
    const pattern=/<rect class="(room|facility|stair)" x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"\/>/g;
    const rects=[...drawing.matchAll(pattern)].map(a=>a.slice(2).map(Number));
    const doors=H.passage(H.floor(wing,f)).doors;
    assert.equal(rects.length,doors.length);
    for(const [i,[x,y,w,h]] of rects.entries()){
      const name=wing+f+doors[i].label;
      assert.ok(x>=3&&x+w<=557&&y>=3&&y+h<=507,name+' out of view');
      for(let j=0;j<i;j++){
        const [l,t,width,height]=rects[j];
        assert.ok(x>=l+width+2||x+w<=l-2||y>=t+height+2||y+h<=t-2,name+' overlaps '+doors[j].label);
      }
    }
  }
});

test('the southern strip keeps the proportions seen in the 2007 aerial view',()=>{
  const {ground,buildings:{budo},tennis:[t1],basketball:b}=site;
  // The outdoor wing is long, not a third squat school block. The tennis
  // pair reaches farther towards the classrooms than the blue courts do.
  assert.ok(budo.h>3.6*budo.w);
  assert.ok(t1[3]>b.h*1.15);
  assert.ok(ground.h/ground.w>.63&&ground.h/ground.w<.84);
  assert.ok(Math.abs(ground.y-b.y)<8);
  assert.ok(b.y+b.h<t1[1]&&t1[1]+t1[3]<site.buildings.junior.y);
  for(const key of ['soccer','rugby']){
    const c=site.courts[key];
    assert.ok(c.h>90&&c.y>=ground.y&&c.y+c.h<site.courts.handball.y);
  }
});
