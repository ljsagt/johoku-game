const {test}=require('node:test');
const assert=require('node:assert/strict');
globalThis.window=globalThis;
require('../people.js');
require('../people-3d.js');
require('../three.min.js');

function pupil(t){
  const scene=new THREE.Scene(),people=JohokuPeople3D.create(scene);
  t.after(()=>people.dispose());
  function frame(change){
    people.begin();
    people.person({x:0,y:0,dir:Math.PI/2,year:6,kind:'student',hasBag:false,...change});
    people.end();
    scene.updateMatrixWorld(true);
    return scene.children.find(m=>m.isSkinnedMesh);
  }
  const joint=name=>scene.children.find(m=>m.isSkinnedMesh).skeleton.getBoneByName(name).position.clone();
  const shadows=()=>scene.children.find(m=>m.isInstancedMesh).count;
  return {frame,joint,shadows};
}

test('Hata sleeps on the desk with a glint of drool beside his cheek, without changing seated classmates',t=>{
  const {frame,joint}=pupil(t);
  const book=frame({pose:'sit'}),head=joint('head'),hip=joint('waist');
  const drops=m=>{
    const {color}=m.geometry.attributes;
    return Array.from({length:color.count},(_,i)=>i).filter(i=>
      color.getX(i)<.45&&color.getY(i)>.48&&color.getZ(i)>.8);
  };
  assert.equal(drops(book).length,0);
  const sleeper=frame({pose:'sleep'});
  assert.ok(joint('waist').distanceTo(hip)<1,'remains seated');
  assert.ok(joint('head').y<head.y-14&&joint('head').z>40,'leans forward onto the desk');
  for(const side of ['left','right']){
    const hand=joint(side+' hand');
    assert.ok(hand.y>=75&&hand.y<89&&hand.z>=22&&hand.z<66,'arms folded on the tabletop');
  }
  const water=drops(sleeper);
  assert.ok(water.length>8,'sleeping pupil has a visible drop');
  for(const i of water){
    const point=sleeper.localToWorld(sleeper.getVertexPosition(i,new THREE.Vector3()));
    assert.ok(point.y>=.72&&point.y<.88&&point.z>.38&&point.z<.64,'drop stays by the mouth over the desk');
  }
  assert.equal(frame({pose:'sleep',t:.6}),sleeper,'breathing reuses the same geometry');
  assert.equal(drops(frame({pose:'sit'})).length,0,'the next reader has no drool');
});

test('Fukushima wears a dark robe over the white uniform and keeps his supporting foot planted during kicks',t=>{
  const {frame,joint,shadows}=pupil(t);
  const gi={martial:'shorinji',pose:'guard'};
  const ordinary=frame(gi),stance={...gi,robe:true};
  const monk=frame(stance);
  assert.notEqual(ordinary,monk,'robe must be distinct from the regular club uniform');
  const {skinIndex,position,color}=monk.geometry.attributes;
  const cloth=(part,lo,hi,shade)=>{
    let n=0;
    for(let i=0;i<position.count;i++)if(monk.skeleton.bones[skinIndex.getX(i)].name===part&&
      position.getY(i)>lo&&position.getY(i)<hi&&shade(color.getX(i),color.getY(i),color.getZ(i)))n++;
    return n;
  };
  assert.ok(cloth('waist',14,45,(r,g,b)=>Math.max(r,g,b)<.1)>32,'dark outer robe');
  assert.ok(cloth('left sleeve',-30,0,(r,g,b)=>Math.min(r,g,b)>.4)>25,'light sleeves underneath');
  for(const sign of [-1,1]){
    const side=sign===1?'left':'right',support=sign===1?'right':'left';
    const move=(pose,swing)=>{
      assert.equal(frame({...stance,punchSide:sign,pose,swing}),monk);
      return {foot:joint(side+' shoe'),other:joint(support+' shoe'),fist:joint(side+' hand'),shadows:shadows()};
    };
    const ready=move('guard',0),windup=move('kick',.2),strike=move('kick',.4),back=move('kick',1);
    assert.ok(windup.foot.y>ready.foot.y+18&&windup.foot.z<strike.foot.z-25,'knee rises before extension');
    assert.ok(strike.foot.y>78&&strike.foot.z>72,'extends to waist height');
    assert.ok(strike.fist.z<move('attack',.4).fist.z-25,'hands stay in guard during the kick');
    assert.ok(ready.other.distanceTo(strike.other)<.01,'the supporting foot stays in place');
    assert.equal(strike.shadows,ready.shadows-1,'the lifted foot leaves no contact mark on the floor');
    assert.ok(ready.foot.distanceTo(back.foot)<.01,'returns to stance');
    let knee=joint(side+' shin');
    for(let i=1;i<=60;i++){
      move('kick',i/60);
      const next=joint(side+' shin');
      assert.ok(next.distanceTo(knee)<10,'the knee does not flip as the foot passes hip level');
      knee=next;
    }
  }
});
