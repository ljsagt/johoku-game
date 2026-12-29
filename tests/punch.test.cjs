const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const {join} = require('node:path');

const host={window:{}, Path2D:class {}};
runInNewContext(readFileSync(join(__dirname, '../people.js'),'utf8'),host);
function pose(dir,swing,punchSide,options={}) {
  const feet=[];
  const g=new Proxy({
    canvas:{},
    createLinearGradient:()=>({addColorStop(){}}),
    ellipse(x,y,rx,ry){if(rx===7.3&&ry===2.5)feet.push([x,y]);}
  },{get:(target,key)=>target[key]??(()=>{})});
  // The game uses the actual knuckles for its brief contact glint.
  const fist=host.window.JohokuPeople.draw(g,0,0,
    {kind:'hero',height:120,pose:'attack',melee:'fists',swing,punchSide,dir,...options});
  assert.equal(feet.length,2);
  assert.ok(fist&&Number.isFinite(fist.x)&&Number.isFinite(fist.y));
  return {fist,feet};
}

test('jab and cross travel toward the target in all eight directions and come back to guard',()=>{
  for(const options of [{},{outfit:'knit'},{kind:'enemy',martial:'shorinji'}])
    for(let i=0;i<8;i++)for(const side of [-1,1]){
      const dir=i*Math.PI/4;
      const [guard,chamber,extension,impact,release,rest]=
        [0,.1,.24,.38,.65,1].map(t=>pose(dir,t,side,options));
      const advance=p=>(p.fist.x-guard.fist.x)*Math.cos(dir)+(p.fist.y-guard.fist.y)*Math.sin(dir);
      assert.ok(advance(chamber)<advance(extension));
      assert.ok(advance(extension)<advance(impact));
      assert.ok(advance(impact)>20,'a rear or frontal punch must read even when foreshortened');
      assert.ok(advance(release)>0&&advance(release)<advance(impact));
      assert.ok(Math.abs(advance(rest))<.01,'recover the guard');
      assert.ok(impact.feet.some(p=>guard.feet.some(q=>p[0]===q[0]&&p[1]===q[1])),'keep a planted foot');
    }
});

test('the satchel never forces both punches to use the same hand',()=>{
  const a=pose(Math.PI/2,.38,-1,{outfit:'shirt'}).fist;
  const b=pose(Math.PI/2,.38,1,{outfit:'shirt'}).fist;
  assert.ok(a.x<0&&b.x>0);
});

test('students in an unarmed guard never draw a ruler in their raised hand',()=>{
  const strokes=[];
  const g=new Proxy({
    canvas:{}, createLinearGradient:()=>({addColorStop(){}}),
    stroke(){strokes.push(this.strokeStyle);}
  },{get:(target,key)=>target[key]??(()=>{})});
  for(const martial of ['','shorinji']) {
    host.window.JohokuPeople.draw(g,0,0,{kind:'enemy',pose:'guard',martial});
    assert.ok(!strokes.includes('#a12717'),'no red ruler graduations');
  }
});
