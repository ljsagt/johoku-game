const test=require('node:test');
const assert=require('node:assert/strict');
require('../route.js');
require('../landmarks.js');
require('../three.min.js');
require('../world-3d.js');
require('../plateau-data.js');
require('../town-3d.js');
const R=JohokuRoute, city=JohokuPlateau;
const extent=(ring,axis)=>{
  const v=ring.map(p=>p[axis]);
  return Math.max(...v)-Math.min(...v);
};

test('the Itabashi extract uses real station roof surfaces and the school courtyard remains open',()=>{
  const {station,school}=city;
  assert.equal(city.year,2025);
  assert.deepEqual(city.meshes,[53395514,53395504]);
  assert.equal(station.name,'上板橋駅');
  assert.equal(station.id,'bldg_be321854-c779-4fd3-a94e-377ed2026b92');
  assert.equal(station.measured,11.87);
  assert.ok(station.roofs.length>1);
  assert.ok(new Set(station.roofs.flat().map(p=>p[2])).size>1,'do not replace the station roof with a flat cap');
  assert.equal(school.name,'私立J北中学校');
  assert.equal(school.id,'bldg_039b8b81-e955-422e-b3e1-9645dbb14804');
  assert.equal(school.measured,26.4);
  assert.equal(school.survey,2021);
  assert.equal(school.holes.length,1);
  const court=school.holes[0];
  assert.ok(Math.abs(extent(court,0)-20.6)<.3);
  assert.ok(Math.abs(extent(court,1)-27.9)<.3);
  assert.ok(Math.abs(extent(school.outline,0)-79.7)<.5);
  assert.ok(Math.abs(extent(school.outline,1)-79.5)<.5);
});

test('street data is clipped to the walk, covers both meshes and uses route metres',()=>{
  assert.ok(city.buildings.length>195&&city.buildings.length<600);
  assert.ok(city.roads.length>=45);
  for(const b of [city.station,city.school,...city.buildings]){
    assert.ok(b.h>0);
    assert.ok(b.outline.length>=3);
    for(const [x,y] of b.outline)assert.ok(x>0&&x<550&&y>-120&&y<900);
  }
  for(const stop of R.stops){
    const near=([x,y])=>Math.hypot(x-stop.x,y-stop.y)<42;
    assert.ok(city.buildings.some(b=>b.outline.some(near)),stop.name+' buildings');
    assert.ok(city.roads.some(poly=>poly.some(near)),stop.name+' roads');
  }
});

test('three-dimensional street includes labelled 1999 landmarks and only finite geometry',()=>{
  const calls={}, signs=[], roof=[], paints=new Set();
  function checkReading(){
    assert.ok(!signs.some(s=>s.includes('カミイタバシ')),'station reading must also be masked');
    const colors=new Set();
    JohokuLandmarks.stationMosaic('kana',(u,v,color)=>colors.add(color));
    assert.ok(colors.size>=3&&[...colors].every(c=>paints.has(c)),'station reading must still have its blocks of ink');
  }
  const world=new Proxy({}, {get:(_,key)=>(...args)=>{
    if(key==='local')return args[4]();
    if(key==='cutaway')return args[1]();
    if(key==='sign')signs.push(args[5]);
    if(key==='box')paints.add(args[6]);
    if(key==='tri')roof.push(...args.slice(0,3));
    calls[key]=(calls[key]||0)+1;
    for(const n of args.flat(2))if(typeof n==='number')assert.ok(Number.isFinite(n),key+' coordinates');
  }});
  JohokuTown3D.build(world);
  for(const name of ['川島商店','ローソン','上板橋第四小学校']){
    assert.ok(signs.some(s=>s.includes(name)),name+' should be visible without the guide');
  }
  for(const kanji of '上板橋')assert.ok(!signs.includes(kanji),'station kanji need a mosaic, not the bare raised glyph');
  assert.ok(signs.includes('駅')&&signs.includes('南口'),'the platform and exit remain readable');
  checkReading();
  assert.ok(signs.includes('TAXI'),'traffic waits at the Kawagoe road pedestrian crossing');
  assert.ok(signs.includes('J北学園'),'a school sign is visible from the far side of the road');
  assert.ok(calls.poly>=city.roads.length,'side streets beyond the walking lane are visible');
  assert.ok(calls.box>300&&calls.rod>20,'facades and overhead lines are modelled in 3D');
  assert.ok(city.station.roofs.every(face=>roof.some(p=>face.some(q=>p.every((v,i)=>v===q[i])))),
    'station roof facets must reach the renderer');
  signs.length=0;
  JohokuTown3D.plaza(world,'sweets');
  assert.ok(signs.includes('川島商店')&&signs.includes('ローソン'));
  signs.length=0;
  paints.clear();
  JohokuTown3D.plaza(world,'north');
  assert.ok(signs.includes('MAGIC')&&!signs.includes('ローソン'));
  assert.ok(signs.some(s=>s.includes('北口')));
  checkReading();
});
