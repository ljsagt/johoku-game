// The plan is 448 x 600 map units. A metre east–west is shown a little wider
// than a metre along the path into the school, as in the exterior building art.
(() => {
  'use strict';
  const site=JohokuCampus.site, W=JohokuWalk;
  const ink='#12283a', cream='#fff6dc', gold='#efbd61';
  const width=2688,height=2400;
  let g,seed,layer,crest;
  const xy=([x,y])=>[x*6,y*4];
  const boxes=Object.values(site.buildings);
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function box(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function path(points){
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  }
  function line(c,w,...p){path(p);g.strokeStyle=c;g.lineWidth=w;g.stroke();}
  function poly(c,...p){path(p);g.fillStyle=c;g.fill();}
  function oval(c,x,y,a,b,th=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,th,0,Math.PI*2);g.fill();
  }
  function border(c,x,y,w,h,lw=2){g.strokeStyle=c;g.lineWidth=lw;g.strokeRect(x,y,w,h);}
  function letters(c,text,x,y,size){
    g.textAlign='center';g.textBaseline='middle';
    g.font='700 '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';g.fillStyle=c;g.fillText(text,x,y);
  }
  function tree(x,y,scale,dry){
    g.save();g.translate(x,y);g.scale(scale,scale);
    oval('#1f27383d',30,2,55,19,.45);
    if(dry){
      box('#c7bcae',-18,-9,36,21);box('#64493c',-15,-6,30,15);
      line('#594941',7,0,-1,4,-39,-1,-78);
      line('#b29774',1.8,-2,-1,2,-38,-2,-71);
      for(let j=0;j<9;j++){
        const d=j%2?-1:1, x=d*(19+rand()*29),y=-52-rand()*61;
        const a=y+20,b=x*.65;
        line('#52453e',j<3?3:2,3,-19-j*6,b,a,x,y);
        line('#574238',1.4,b,a,b-8*d,a-15,b-5*d,y-7);
        line('#4c4640',1.5,x*.8,y+11,x+d*8,y+3,x+d*13,y-11);
        if(j%3)oval(j%2?'#806734':'#a07c45',x,y,5.7,2.1,j*.6);
      }
    }else{
      box('#634c40',-5,-51,11,51);
      oval('#344a46',0,-55,37,43);
      for(let i=0;i<35;i++){
        const a=rand()*6.28,r=rand()*33;
        oval(['#44594b','#536647','#727a44','#8d914e'][Math.floor(i/9)],
          Math.cos(a)*r-i*.3,-52+Math.sin(a)*r-i*.72,9+9*rand(),8+rand()*8);
      }
    }
    g.restore();
  }
  function fence(x,y,w,h) {
    for(let i=0;i<w;i+=9) {
      box('#29464a',x+i,y-h,3,h);box('#a6b69a',x+i,y-h,1,h);
    }
    for(const v of [4,h-3])box('#244144',x,y-v,w,4);
    for(let i=0;i<=w;i+=74)box(ink,x+i,y-h-4,5,h+6);
  }
  function court(x,y,w,h) {
    const c='#fff5d3';
    box('#b69a72',x-6,y-6,w+12,h+12);
    box('#637e6c',x,y,w,h);
    g.save();
    g.translate(x+w/2,y+h/2);
    if(w<h){g.rotate(Math.PI/2);[w,h]=[h,w];}
    box('#4b6d64',-w*.43,-h*.4,.86*w,.8*h);
    border(c,-w*.43,-h*.4,.86*w,.8*h);
    border(c,-w*.43,-h*.31,.86*w,.62*h);
    border(c,-w*.23,-h*.31,.46*w,.62*h);
    line(c,2,-w*.23,0,w*.23,0);
    line('#183c4373',6,4,-h*.45,4,h*.45);
    line('#414752',4,0,-h*.46,0,h*.46);
    line(c,1,-1,-h*.46,-1,h*.46);
    g.restore();
  }
  function sportsField(){
    const {x,y,w,h}=site.ground;
    g.save();g.translate(x*6,y*4);
    const a=w*6,b=h*4,sand='#fff7e1';
    box('#836e58',-6,-6,a+12,b+12);
    box('#cfa477',0,0,a,b);
    for(let j=0;j<140;j++){
      const k=rand()*b;
      oval(j%2?'#75472c0b':'#fce3ac1a',rand()*a,k,rand()*67,rand()*11);
    }
    for(let j=0;j<7500;j++)box(j%3?'#82522d35':'#fff1c872',rand()*a,rand()*b,1+rand()*4,1.6);
    for(let i=0;i<3;i++){
      g.beginPath();
      g.roundRect(15+16*i,12+16*i,a-30-32*i,b-24-32*i,188-i*16);
      g.strokeStyle='#fffae39a';g.lineWidth=2;g.stroke();
    }
    // White chalk rather than green playing surfaces. One handball court on the left.
    const l=114, r=648, cy=171;
    border(sand,l,71,r-l,200,3);
    line(sand,2,(r+l)/2,71,(r+l)/2,271);
    for(const x of [l,r]){
      const sign=x===l?-1:1;
      g.beginPath();g.ellipse(x,cy,85,71,0,sign<0?-1.57:1.57,sign<0?1.57:4.71);
      g.strokeStyle=sand;g.lineWidth=2.5;g.stroke();
      box('#63565759',x-5,cy-32,39,76);
      for(let j=0;j<13;j++)line('#fff7ddbb',1,x,cy-39+j*6,x+27*sign,cy-21+j*6);
      for(let i=0;i<6;i++)line('#eae8cb',1,x+i*5*sign,cy-37+i*3,x+i*5*sign,cy+33+i*3);
      line('#b03c30',6,x,cy-39,x,cy+32);
      g.setLineDash([8,8]);line(sand,5,x,cy-39,x,cy+32);g.setLineDash([]);
    }
    border(sand,708,64,755,405,3);
    border(sand,708,132,174,269,2);
    border(sand,1289,132,174,269,2);
    g.beginPath();g.ellipse(1085,267,106,72,0,0,Math.PI*2);g.stroke();
    line(sand,2,1085,64,1085,468);
    for (const x of [714,1456]){
      for(const dy of [-47,47]){
        line('#54443055',5,x,267+dy,x+72,316+dy);
        line('#f7f3e3',6,x,267+dy,x,122+dy);
      }
      line('#fffae1',6,x,168,x,262);
    }
    fence(0,-4,a,54);
    for(let i=0;i<10;i++){
      const x=92+146*i;
      box('#365644',x,-104,4,98);
      box('#275940',x-3,-16,10,16);
      if(i%4===0){
        box('#3e5564',x-34,-114,75,23);
        for(let n=0;n<6;n++)box('#ede8d4',x-31+12*n,-110,9,15);
      }
    }
    g.restore();
  }

  function makeLayer(ctx,img){
    layer=ctx.canvas.ownerDocument.createElement('canvas');layer.width=width+148;layer.height=height+267;
    g=layer.getContext('2d');g.lineJoin='round';g.lineCap='round';seed=477;
    g.translate(74,42);
    crest=img;
    box('#78815e',-74,-42,layer.width,layer.height);
    const edge=site.outline.map(xy).flat();
    const lineLoop=[...edge,...edge.slice(0,2)];
    line('#cbbe9d',198,...lineLoop);
    line('#71787d',173,...lineLoop);
    line('#e5d1a3',151,...lineLoop);
    line('#83898b',146,...lineLoop);
    line('#b6b0a3',63,...lineLoop);
    // The road hugs the angled plot at the gate. Continue the pavement under
    // the controls on tall phones so the school doesn't end at a blank strip.
    for(let x=1535;x<2604;x+=37){
      box('#736e633f',x,2225,1,27);
      box('#e6deca80',x+1,2225,1,27);
    }
    for(let x=1580;x<2575;x+=283){
      box('#45494c',x,2249,25,7);
      for(let u=1;u<25;u+=3)box('#7b8078',x+u,2249,1.5,6);
    }
    for(const [x,y] of [[1402,2213],[1934,2271],[2420,2275]]){
      oval('#53565a',x,y,11,7);
      oval('#797973',x,y,9.5,5.5);
      for(let u=-4;u<=4;u+=4)line('#555353',1,x+u-3,y+3,x+u+4,y-3);
    }
    box('#9a907c',1532,2320,1068,44);
    for(let x=1532;x<2600;x+=33)box('#c1b7a3',x,2322,32,26);
    box('#3c4a47',1532,2352,1068,9);
    fence(1531,2355,1067,36);
    poly('#c8b598', ...edge);
    g.save();
    path(edge);g.clip();
    for(let x=85;x<2610;x+=60)box('#b499751f',x,200,1.6,2050);
    for(let y=320;y<2300;y+=42)box('#735a4326',60,y,2550,1.2);
    box('#c7b499',157,822,2370,128);
    // The brick entrance forecourt and the walkways use different sized pavers.
    for(let j=0;j<46;j++){
      const y=1538+16*j;
      for(let i=-1;i<50;i++){
        const x=1071+i*32+(j%2)*16;
        box(['#b18d79','#b69987','#b3917d','#c0a08c','#ac8877'][Math.floor(rand()*5)],x,y,31,15);
        box('#ffe7ce46',x+1,y,30,1.2);
      }
    }
    for(let x=1083;x<2410;x+=173)box('#593b3223',x,1538,3,710);
    for(let j=0;j<16;j++)box('#72514124',1884+j*3,1572,1,569);
    // Shadows sit beneath the façades.
    for(const {x,y,w,h} of boxes) {
      const l=x*6,r=l+w*6,b=(y+h)*4;
      poly('#25334542',l,b,r,b,r,y*4,r+56,y*4+52,r+56,b+52,l+56,b+52);
    }
    for(const [x,y,w,h] of site.tennis)court(x*6,y*4,w*6,h*4);
    box('#809067',183,1544,455,201);
    for(let j=0;j<5;j++){
      const y=1564+j*39;
      line('#eef0b9',1,218,y,625,y);
      oval('#efead8',210,y,11,12);
      for(let r=9;r>=2;r-=2.5)oval(r%5===4?'#304449':'#f4edd9',210,y,r,r);
    }
    g.restore();
    line('#243e3e',10,...lineLoop);
    line('#b8bdac',2,...lineLoop);
    for(let x=115;x<2603;x+=68)if(x<426||x>600)tree(x,320,.65+rand()*.29,rand()<.45);
    for(let y=390;y<1740;y+=76)tree(103,y,1,rand()<.4);
    for(let y=391;y<2214;y+=74)if(y<742||y>920)tree(2580,y,.86,rand()<.45);
    sportsField();
    for(let i=0;i<5;i++)tree(159+182*i,968,.88,true);
    JohokuBuildings.draw(g,site);
    const c=W.car;
    oval('#2a2c3c69',6*c.x+62,4*c.y+56,72,17,-.11);
    JohokuLandmarks.draw(g,'suv',6*c.x+60,4*c.y+64);
    for (let i=0;i<5;i++)tree(1646,1691+76*i,.85+i*.032,true);
    for(let j=0;j<2;j++){
      const x=1365+65*j,y=1823+48*j;
      box('#625449',x-15,y-34,31,40);box('#c9b89a',x-15,y-34,24,38);
      box('#f8e9ca',x-17,y-36,33,5);box('#675342',x-11,y-23,16,8);
      oval('#314d49',x,y-42,14,8);oval('#61806a',x-2,y-54,8,11);
    }
    box('#222d37',1687,1583,6,90);
    oval('#342e35',1691,1583,19,20);
    oval('#f9f2da',1690,1583,16,17);
    line('#17293e',2,1690,1571,1690,1583,1683,1588);
    for(const [u,v,name] of site.gates) {
      g.save();g.translate(u*6,v*4);
      const main=name==='正門',opening=main?113:73;
      if(name==='西門')g.rotate(.5*Math.PI);
      box('#ccc0a6',-opening,-14,2*opening,59);
      for(const s of [-1,1]){
        const side=opening*s;
        fence(s>0?side:side-122,0,122,50);
        if(main)for(let i=0;i<13;i++)poly(ink,side+s*i*9-3,-50,side+i*s*9,-60,side+i*s*9+3,-50);
        box('#747475',side-10,-63,24,70);
        box('#e4dfd0',side-10,-63,18,68);
        box('#fff9ed',side-12,-67,27,6);
      }
      if(main){
        box('#e4dfcf',241,-43,187,56);
        box('#f5eece',241,-47,187,6);
        letters(ink,'JOHOKU GAKUEN',334,-23,16);
      }
      g.restore();
    }
    for(let i=0;i<4;i++){
      const y=2362+i*93;
      for(let x=0;x<width+110;x+=67){
        if(x<1450||x>2020||y>2390)tree(x,y+rand()*35,.65+rand()*.46,i===0&&x%4===0);
      }
    }
    for(let x=0;x<width;x+=83)tree(x,146+rand()*34,.85+rand()*.35,x%3===1);
  }
  function camera(a,w,h){
    return {x:Math.round(Math.max(-74,Math.min(width+74-w,6*a.x-w*.5))),
      y:Math.round(Math.max(-42,Math.min(height+225-h,4*a.y-h*.57)))};
  }
  const labelPos=s=>[s.x*6+(s.id==='car'?-69:0),s.y*4+({gate:71,hall:-77,clock:-104,car:-90,archery:-69,west:-51}[s.id]||-71)];
  function labelVisible(s,actor,x,y){
    return Math.abs(actor.x*6-x)>=s.name.length*9+26||Math.abs(actor.y*4-38-y)>=57;
  }
  function point(trip,w,h,x,y){
    const c=camera(trip.actor,w,h);
    for(const s of W.spots){
      const [u,v]=labelPos(s);
      if(labelVisible(s,trip.actor,u,v)&&Math.abs(c.x+x-u)<s.name.length*9+23&&Math.abs(c.y+y-v)<23)return s;
    }
    return trip.pick((x+c.x)/6,(y+c.y)/4);
  }
  function nameplate(s,active,isQuest,[x,y]=labelPos(s)){
    const half=s.name.length*9+16;
    g.fillStyle='#17253753';g.fillRect(x-half+2,y-12,2*half,34);
    g.fillStyle=active?ink:isQuest?'#8b372d':'#fff2d9';
    g.strokeStyle=active?gold:isQuest?'#f6d4a2':ink;
    g.lineWidth=2;g.beginPath();g.roundRect(x-half,y-16,half*2,32,5);g.fill();g.stroke();
    letters(active?gold:isQuest?cream:ink,s.name,x,y+1,17);
    if(isQuest){
      box('#512727',x-half-7,y-30,4,42);
      poly('#f04c35',x-half-4,y-31,x-half+23,y-24,x-half-4,y-17);
    }
  }

  function draw(ctx,w,h,trip,profile,time,objective,albumScale=0) {
    const badge=ctx.canvas.ownerDocument.getElementById('crest');
    const img=badge?.naturalWidth?badge:null;
    if(!layer||img!==crest)makeLayer(ctx,img);
    const a=trip.actor,c=camera(a,w,h);
    g=ctx;
    g.save();
    box('#6e795f',0,0,w,h);
    g.translate(-c.x,-c.y);
    g.drawImage(layer,-74,-42);
    const pathVisible=(x,y)=>x>=c.x-88&&x<c.x+w+88&&y>c.y-40&&y<c.y+h+90;
    if(trip.path.length){
      const trail=[a,...trip.path].flatMap(p=>[p.x*6,p.y*4]);
      g.save();g.setLineDash([4,9]);g.lineCap='round';
      line('#68431f8f',6,...trail);line('#ffea97',3,...trail);g.restore();
      oval(ink,trip.goal.x*6,trip.goal.y*4,10,7);oval(gold,trip.goal.x*6,trip.goal.y*4,7,4);
    }
    // Seniors cross the forecourt in pairs. In the distance the track team runs intervals.
    const actors=[];
    for(let i=0;i<31;i++){
      let x,y,dir,moving=true;
      const phase=time*(i<9?.62:.37)+i*95;
      if(i<9){
        x=1910+Math.sin(phase)*441;y=546+i*33;
        dir=Math.cos(phase)<0?Math.PI:0;
      }else if(i<13){
        const along=time*.39+(i<11?0:2.6);
        x=(i<11?1829:1939)+i%2*33+Math.cos(along)*24;
        y=1821+Math.sin(along)*169+9*(i%2);
        dir=Math.cos(along)<0?-1.57:1.57;
      }else if(i<16){
        x=[1752,1791,1773][i-13];y=[1766,1773,1808][i-13];
        dir=[.4,2.46,-1.5][i-13];moving=false;
      }else if(i<22) {
        // The east passage ends at the recessed entrance to the arts wing.
        x=i<19?838:1498+(i-19)*85;
        y=i<19?1210+Math.sin(phase)*272:974+Math.sin(phase)*68;
        dir=Math.cos(phase)<0?-1.57:1.57;
      }else {
        x=324+(i-22)*251;
        y=874+Math.sin(phase)*37;dir=i%2?1.5:-1.5;moving=false;
      }
      if(pathVisible(x,y))actors.push({x,y,dir,moving,variant:i,phase:time*(i<9?11:6)+i});
    }
    const hero={...a,x:a.x*6,y:a.y*4};
    actors.push(hero);
    actors.sort((a,b)=>a.y-b.y);
    for(const u of actors){
      const here=u===hero, {x,y}=u;
      oval('#111d303d',x+11,y+3,24,7,.2);
      if(here) {
        oval(ink,x,y,23,10);oval(gold,x,y,21,8);oval('#b39666',x,y,16,5);
      }
      JohokuPeople.draw(g,x,y,{kind:here?'hero':'student',height:here?59:51,dir:u.dir,moving:u.moving,
        phase:u.phase,t:time,variant:u.variant||0,outfit:profile.outfit,bald:here&&profile.bald});
    }
    const x=hero.x,y=hero.y-74+Math.sin(time*4)*2;
    poly(ink,x-11,y,x+11,y,x,y+14);
    poly('#ffc453',x-8,y+2,x+8,y+2,x,y+11);
    if(albumScale)for(const [s,u,v] of albumSigns){
      g.save();g.translate(u,v);g.scale(albumScale,albumScale);
      nameplate(s,false,false,[0,0]);g.restore();
    }
    else for(const s of W.spots){
      const [u,v]=labelPos(s);
      if(pathVisible(u,v)&&labelVisible(s,a,u,v))
        nameplate(s,trip.near===s||trip.goal===s,s.id===objective);
    }
    g.restore();
  }
  // The album shows the complete plan between the two roads. The artwork,
  // building footprints and units are shared with the live walk.
  const albumSigns=[
    ['junior',480,1230],['senior',2140,1230],['common',1170,1270],
    ['budo',363,580],['hall',2240,1900],['field',1700,660],
    ['office',1410,1940],['gate',1824,2224],['clock',1690,1590],['passage',1540,968]
  ].map(([id,x,y])=>[W.spots.find(s=>s.id===id),x,y]);
  const overview={
    width,height:2181,
    draw(ctx,trip,time,scale){
      ctx.save();ctx.translate(-74,-206);
      draw(ctx,width+148,height+267,trip,{outfit:'standard'},time,null,scale);
      ctx.restore();
    },
    point(trip,x,y,scale){
      for(const [s,u,v] of albumSigns){
        if(Math.abs(x-u)<=scale*(s.name.length*9+16)&&Math.abs(y+164-v)<=scale*18)return s;
      }
      return trip.pick(x/6,(y+164)/4);
    }
  };
  globalThis.JohokuWalkArt={draw,point,overview};
})();
