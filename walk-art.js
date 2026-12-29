// The plan is 448 x 600 map units. A metre east–west is shown a little wider
// than a metre along the path into the school, as in the exterior building art.
(() => {
  'use strict';
  const site=JohokuCampus.site, W=JohokuWalk;
  const ink='#151919', cream='#f3e5bf';
  const width=2688,height=2400;
  // Rotate in metres, before compressing the north-south ground axis to 2/3.
  // The inverse also gives a unit direction for the keyboard on the same axes.
  const angle=-Math.PI/7.4, c=Math.cos(angle), s=Math.sin(angle);
  const project=(x,y)=>[x*c-1.5*y*s,x*s/1.5+y*c];
  const inverse=(x,y)=>[x*c+1.5*y*s,-x*s/1.5+y*c];
  const carBase=[W.car.x*6+43,W.car.y*4+47], [carX,carY]=project(...carBase);
  function direction(x,y){
    const [dx,dy]=inverse(x,y), len=Math.hypot(dx,dy*1.5)||1;
    return {x:dx/len,y:dy*1.5/len};
  }
  let g,seed,layer,crest,flat,grain,neighbourhood,exteriors;
  const xy=([x,y])=>[x*6,y*4];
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
    g.font='bold '+size+'px "Hiragino Mincho ProN","Yu Mincho",serif';g.fillStyle=c;g.fillText(text,x,y);
  }
  function pool(x,y,w,h,color){
    g.save();g.translate(x,y);g.scale(w,h);
    const a=g.createRadialGradient(0,0,0,0,0,1);
    a.addColorStop(0,color);a.addColorStop(1,color.slice(0,7)+'00');
    box(a,-1,-1,2,2);g.restore();
  }

  // A repeating multi-scale dry grain, baked into the ground and masonry once.
  function surfaceGrain(doc){
    const canvas=doc.createElement('canvas'), n=384;
    canvas.width=canvas.height=n;
    const ctx=canvas.getContext('2d');
    const img=ctx.createImageData(n,n), pixels=img.data;
    const field=new Float32Array(n*n);
    for(const [size,gain] of [[1,36],[4,25],[16,20],[64,32],[128,52]]){
      const m=n/size;
      const grid=Float32Array.from({length:m*m},()=>rand()-.5);
      for(let y=0;y<n;y++){
        const v=y/size, py=Math.floor(v), t=v-py;
        const j=py*m,k=((py+1)%m)*m;
        for(let x=0;x<n;x++){
          const u=x/size,l=Math.floor(u),r=(l+1)%m,f=u-l;
          const a=grid[j+l]+(grid[j+r]-grid[j+l])*f;
          const b=grid[k+l]+(grid[k+r]-grid[k+l])*f;
          field[y*n+x]+=gain*(a+(b-a)*t);
        }
      }
    }
    for(let i=0;i<field.length;i++){
      const f=field[i];
      pixels[4*i]=f>0?255:23;pixels[4*i+1]=f>0?223:24;pixels[4*i+2]=f>0?170:23;
      pixels[4*i+3]=Math.abs(f);
    }
    ctx.putImageData(img,0,0);
    return g.createPattern(canvas,'repeat');
  }
  // Flat plates (the album) and the rotated walk share one drawing. Compensate
  // for the camera on vertical details, so trunks and poles remain upright.
  function upright(x,y,scale=1){
    g.save();g.translate(x,y);
    if(!flat)g.transform(c,-s/1.5,1.5*s,c,0,0);
    g.scale(scale,scale);
  }
  function leaf(x,y,tone,scale){
    g.save();g.translate(x,y);g.rotate(rand()*Math.PI);g.scale(scale,scale);
    oval('#2d201b63',2,1,3.6,1);
    poly(tone,-4,0,-1,-1.7,2,-1,4,.4,0,1.5);
    line('#ffe1975e',.6,-3,0,2,.4);
    g.restore();
  }
  function litter(x,y,width,depth,n){
    const ochres=['#886039','#a7783e','#5e4b32','#c7964b','#9e6b32','#5c3f26'];
    for(let i=0;i<n;i++){
      const a=rand()*Math.PI*2,r=rand();
      leaf(x+Math.cos(a)*r*width,y+Math.sin(a)*r*depth,ochres[Math.floor(rand()*6)],.42+rand()*.87);
    }
  }
  let trees,treeShade;
  function foliage(doc,image){
    const atlas=doc.createElement('canvas');
    atlas.width=1536;atlas.height=1024;
    const a=atlas.getContext('2d');
    a.drawImage(image,0,0);
    // Thin out the soft halo on the cutouts so adjacent branches can overlap.
    a.globalCompositeOperation='destination-in';
    a.drawImage(image,0,0);
    trees=atlas;
    const shade=doc.createElement('canvas');
    shade.width=1536;shade.height=1024;
    const sh=shade.getContext('2d');
    sh.drawImage(trees,0,0);sh.globalCompositeOperation='source-in';
    sh.fillStyle='#0d1827a3';sh.fillRect(0,0,1536,1024);
    treeShade=shade;
  }
  function tree(x,y,scale,dry,kind){
    pool(x,y,53*scale,25*scale,'#1719188e');
    if(dry){
      box('#483b32',x-23,y-15,46,33);
      box('#c9b999',x-23,y-16,46,30);
      box('#52473a',x-20,y-13,40,24);
      for(let i=-16;i<19;i+=4)box('#28291f',x+i,y-12,2,22);
      litter(x,y,54,31,21);
    }
    if(!trees)return;
    const i=kind??(dry?(rand()<.8?0:1):(rand()<.8?2:3));
    const u=i%3*512,v=i<3?0:512;
    const height=(i<2?161:i<4?138:90)*scale;
    const width=height*(.80+rand()*.33);
    const top=-height*(i>=4 ? .90 : .975),left=-width*.49;
    upright(x,y);
    g.save();
    g.transform(.95,-.20,-1.13,-.51,0,0);
    g.globalAlpha=.85;
    g.drawImage(treeShade,u,v,512,512,left,top,width,height);
    g.restore();
    g.drawImage(trees,u,v,512,512,left,top,width,height);
    g.restore();
  }
  function fence(x,y,w,h) {
    box('#242e2b',x,y-5,w,5);
    for(let i=0;i<=w;i+=8){
      box('#172020',x+i,y-h,3,h);box('#9fa68d',x+i,y-h,.9,h-2);
    }
    for(const v of [8,h-6]){
      box('#172324',x,y-v,w,4);box('#708075',x,y-v,w,1);
    }
    for(let i=0;i<=w;i+=64){
      box(ink,x+i-1,y-h-4,6,h+6);box('#7f8980',x+i-1,y-h-4,1.4,h+3);
      box('#383e35',x+i-2,y-h-5,8,3);box('#c09b55',x+i-2,y-h-5,8,1);
    }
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
      // The net stands on the sideline. Its uprights must not lean with the
      // perspective of the ground, even on the opposite end of the court.
      g.save();g.translate(x,cy);
      const [upX,upY]=flat?[0,-58]:inverse(0,-58);
      poly('#4c362532',0,-33,0,33,36,82,36,16);
      const back=sign*27;
      for(let u=-33;u<=34;u+=6)line('#fff5d2c4',.9,upX,u+upY,back+upX,u+upY+16,back,u);
      for(let i=0;i<9;i++){
        const dx=back+upX*i/8,dy=(upY+16)*i/8;
        line('#fff5d29a',.85,dx,dy-33,dx,dy+33);
      }
      const edge=[0,-33,upX,upY-33,upX,upY+33,0,33];
      line('#772d1f',5,...edge);
      g.setLineDash([9,9]);line(sand,4,...edge);g.restore();
    }
    border(sand,708,64,755,405,3);
    border(sand,708,132,174,269,2);
    border(sand,1289,132,174,269,2);
    g.beginPath();g.ellipse(1085,267,106,72,0,0,Math.PI*2);g.stroke();
    line(sand,2,1085,64,1085,468);
    const [dx,dy]=flat?[0,-136]:inverse(0,-136);
    const [u,v]=flat?[0,-62]:inverse(0,-62);
    for(const x of [714,1456]){
      for(const y of [220,314]){
        line('#47372677',5,x,y,x+80,y+114);
        line('#555041',7,x,y,x+dx,y+dy);
        line('#faf3d7',4.5,x-1,y,x+dx-1,y+dy);
        line('#334b41',10,x,y,x+dx*.18,y+dy*.18);
      }
      line('#5c5545',7,x+u,220+v,x+u,314+v);
      line('#fffae1',4,x+u,219+v,x+u,313+v);
    }
    for(let x=0;x<a;x+=42)line('#352d2a59',3,x,-4,x+41,46);
    g.save();
    if(!flat)g.transform(1,0,1.5*s,c,0,0);
    fence(0,-4,a,59);
    for(let i=0;i<10;i++){
      const x=92+146*i;
      box('#35483d',x,-104,4,98);
      box('#6e7766',x,-104,1.4,98);
      box('#35473b',x-3,-16,10,16);
      if(i%4===0){
        box('#252d30',x-34,-114,75,23);
        for(let n=0;n<6;n++){
          box('#ede8d4',x-31+12*n,-110,9,15);
          box('#877d67',x-31+12*n,-110,9,3);
        }
      }
    }
    g.restore();g.restore();
  }


  // Continue the park and its service lane beyond the perimeter, including
  // the triangular areas introduced by the oblique camera on tall screens.
  function edgePattern(doc){
    const prev=g, tile=doc.createElement('canvas');
    tile.width=756;tile.height=584;
    g=tile.getContext('2d');
    box('#4a4d33',0,0,756,584);
    for(let i=0;i<72;i++)pool(rand()*756,rand()*584,52+rand()*153,69,'#80714771');
    for(let i=0;i<36000;i++){
      const x=rand()*756,y=rand()*584;
      box(i%2?'#171d1555':'#c6af6145',x,y,rand()*4+1,1);
    }
    // Wrap each crown over the tile edges. A staggered stand of trees hides
    // the join without a visible grid or a clipped canopy at the boundary.
    for(let i=0;i<92;i++){
      const x=rand()*756,y=i*584/92,scale=.50+rand()*.70;
      const kind=rand()<.18?0:rand()<.29?5:2;
      const state=seed;
      for(const dx of [0,x<378?756:-756]){
        for(const dy of [0,y<292?584:-584]){
          if(x+dx<-189||x+dx>945||y+dy<-106||y+dy>820)continue;
          seed=state;tree(x+dx,y+dy,scale,false,kind);
        }
      }
    }
    box(grain,0,0,756,584);
    g=prev;return g.createPattern(tile,'repeat');
  }

  function paving(){
    const swatches=['#885e46','#89624f','#97705c','#996f57','#a97e60','#926950','#976749','#a27559'];
    box('#594737',1040,1545,1590,730);
    for(let row=0;row<45;row++){
      const y=1545+row*16;
      for(let col=0;col<55;col++){
        const x=1040+col*30-(row%2)*15;
        box(swatches[Math.floor(rand()*swatches.length)],x+.5,y+.4,29.2,15.1);
        box('#ffd29142',x+1,y+.5,28,.95);
        box('#ffdd9724',x+.7,y+1,1,14);
        box('#20191a33',x+29,y+1,.7,14);
        for(let n=0;n<6;n++)box(rand()<.4?'#51382748':'#f3c68543',x+rand()*29,y+rand()*15,rand()*2+.75,1);
        if(rand()<.065)poly('#604a38aa',x+8,y,x+11,y+3,x+18,y,x+11,y-.5);
        if(rand()<.057)line('#37292067',.7,x+rand()*10,y,x+12,y+6,x+10,y+9,x+21,y+15);
      }
    }
    // Worn central route, parallel bronze drainage channels and pale doorsteps.
    for(const x of [1260,1498,1796,1970,2246]){
      box('#5b483d',x,1544,8,717);
      box('#d3a879',x+2,1544,2,717);
      for(let y=1544;y<2256;y+=28)box('#826c4a',x+2,y,5,2);
    }
    for(const y of [1605,1945,2190]){
      box('#524337',1040,y,1580,7);box('#c7a17e',1040,y,1580,1.5);
      for(let n=1040;n<2620;n+=8)box('#81735d',n,y+3,6,3);
    }
    for(let i=0;i<27;i++){
      pool(1830+rand()*160,1560+rand()*662,97+rand()*95,30+rand()*55,'#eed1961c');
    }
    for(let i=0;i<9;i++)litter(1475+rand()*810,1590+rand()*580,103,51,18);
  }

  function vehicle(x,y,car){
    g.save();g.translate(x,y);
    g.imageSmoothingQuality='high';
    if(car?.naturalWidth)g.drawImage(car,-78,-93,152,101);
    else{g.scale(1.22,1.22);JohokuLandmarks.draw(g,'suv',0,0);}
    g.restore();
  }

  function gate(u,v,name){
    const x=6*u,y=4*v,main=name==='正門',west=name==='西門';
    const opening=main?119:73;
    g.save();g.translate(x,y);
    if(west)g.rotate(Math.PI/2);
    box('#796951',-opening-30,-10,2*opening+60,67);
    for(let j=-opening;j<opening;j+=29){
      box('#bda983',j,-10,28,61);
      box('#d7c395',j,-10,28,1.5);
      box('#594a38',j,36,28,2);
    }
    for(const d of [-1,1]){
      const x=d*opening;
      for(let i=0;i<14;i++){
        const p=x+d*i*9;
        line('#17212c76',2.5,p,0,p+41,65);
      }
      poly('#18202a7a',x-19,0,x+19,0,x+75,80,x+38,80);
    }
    // Posts stand vertical, while the open railings follow each gate's wall.
    if(!flat)g.transform(1,0,west?c:s*1.5,west?-s*1.5:c,0,0);
    for(const d of [-1,1]){
      const side=opening*d;
      fence(d>0?side:side-145,0,145,main?72:46);
      if(main)for(let i=0;i<18;i++)poly('#232622',side+d*i*8-2.5,-72,side+d*i*8,-81,side+d*i*8+2.5,-72);
      const z=main?101:61;
      box('#595348',side-16,-z,36,z+7);
      box('#bdb397',side-12,-z,30,z+4);
      box('#e6d8b1',side-15,-z,5,z+3);
      for(let n=1;n<z/15;n++)box('#483b314c',side-13,-n*15,30,1);
      box('#494237',side-19,-z,42,7);box('#c7b596',side-19,-z-4,42,7);
      box('#ead2a3',side-19,-z-4,42,2);
      box('#655b49',side-17,-10,38,14);box('#95866d',side-17,-10,38,2);
      if(main){
        box('#4b483b',side-7,-82,18,44);box('#2e302a',side-6,-81,16,42);
        border('#d4ac65',side-4,-79,12,38,.8);
        for(let k=0;k<4;k++)letters('#e4c592','城北学園'[k],side+2,-73+k*8,8);
      }
    }
    if(main){
      box('#958b72',264,-65,195,72);
      box('#c2b99f',264,-63,195,54);
      for(let a=272;a<457;a+=35)box('#6d615434',a,-63,1,54);
      box('#5c5548',264,-65,195,6);box('#f4dba9',264,-68,195,4);
      g.font='bold 18px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
      g.fillStyle='#efe0b3';g.fillText('JOHOKU GAKUEN',362,-36);
      g.fillStyle='#342c25';g.fillText('JOHOKU GAKUEN',361,-37);
    }
    g.restore();
  }

  // A plinth is left in place when a wing fades. A player behind the
  // building can still read the exact walls they must walk around.
  function footing(corners){
    const p=corners.map(xy).flat();
    g.save();path(p);g.closePath();g.clip();
    const [x,y]=p;
    box('#29302f',x-212,y-42,1200,920);
    for(let i=-7;i<40;i++){
      box('#c9c6aa21',x+i*33,y-40,1,880);
      box('#c9c6aa21',x-210,y+i*23,1100,1);
    }
    path(p);g.closePath();g.lineWidth=24;g.strokeStyle='#524d41';g.stroke();
    g.lineWidth=16;g.strokeStyle='#ab9c80';g.stroke();
    g.lineWidth=5;g.strokeStyle='#675847';g.stroke();
    g.restore();
  }

  function entryApron(x,y,w){
    g.save();g.translate(x,y);
    pool(0,2,w*.67,25,'#15212fba');
    for(let i=2;i>=0;i--){
      const spread=w/2+i*4,v=i*4;
      box('#3b3530',-spread,v,spread*2,4);
      box(i%2?'#b1a588':'#978871',-spread,v,spread*2,2.7);
      box('#ddc89d',-spread,v,spread*2,.65);
      for(let j=-2;j<3;j++)box('#3c38405a',j*31,v,1,3);
    }
    for(const d of [-1,1]){
      line('#2528327f',4,d*w/2,2,d*w/2+27,37);
      line('#20262b',3,d*w/2,1,d*w/2,10);
      pool(d*w/2,3,31,14,'#fbba5f40');
    }
    g.restore();
  }

  function courtyardSeat(x,y){
    // Slatted wooden seat alongside the office. Legs and supports stand plumb.
    g.save();g.translate(x,y);
    pool(10,11,78,21,'#1d171474');
    poly('#1c1b2196',-44,15,56,15,67,25,-33,25);
    for(const d of [22,27])line('#1a172288',3,-31,d,71,d);
    const [dx,dy]=flat?[0,-17]:inverse(0,-17);
    for(const s of [-43,43]){
      line('#211b17b9',4,s,9,s+15,29);
      line('#242621',4,s,9,s+dx,9+dy);
      line('#171a1c',4,s,-8,s+dx*2,-8+dy*2);
      line('#ccc18b',1,s-1,-8,s-1+dx*2,-8+dy*2);
    }
    for(let i=0;i<5;i++){
      const u=dx-52,v=dy-10+i*4;
      box('#452b1d',u,v,104,3.4);
      box(i===4?'#734227':'#9b5e34',u,v,104,2.5);
      box('#e5b673',u,v,104,.7);
      for(const s of [-43,43])box('#473226',s+dx,v+1,1.7,1);
    }
    if(!flat)g.transform(1,0,1.5*s,c,0,0);
    for(const h of [-43,-36]){
      box('#48271d',-56,h,108,6);box('#926040',-56,h,108,5);
      box('#d69e5e',-56,h,108,.85);
      for(const s of [-43,43])box('#303329',s,h+2,1.7,1.5);
    }
    g.restore();
  }

  function coveredPassage(){
    // The ground entrance sits between the tall wings and the art rooms.
    const {x,y,w}=site.buildings.arts, left=x*6, right=(x+w)*6, bottom=y*4;
    box('#574f45',left,956,w*6,bottom-956);
    for(let j=0;j<9;j++){
      for(let i=0;i<13;i++)
        box(j%2===i%2?'#865947':'#97654f',left+2+i*24.6,957+j*13,23.7,12.2);
    }
    box('#18253386',left,978,w*6,bottom-978);
    for(const x of [left+11,(left+right)/2,right-11]){
      poly('#111a2294',x-10,981,x+10,978,x+96,1075,x+73,1078);
      upright(x,981);
      oval('#303333',0,0,14,7);
      box('#655e53',-13,-94,26,95);box('#c0b7a0',-12,-94,11,96);
      box('#a09781',-1,-94,7,95);box('#302f2b',11,-94,2,91);
      oval('#ded4bf',0,-94,13,6);oval('#918a7b',0,-94,10,4);
      g.restore();
    }
    // A shallow concrete canopy links the three columns to the wings.
    g.save();
    const [dx,dy]=inverse(0,-114);
    g.translate(left+dx,981+dy);
    box('#676455',-4,-36,w*6+8,36);
    box('#9b9886',-4,-35,w*6+8,3);
    for(let i=0;i<=w*6;i+=24){
      box('#4b4a40',i,-33,1,33);box('#8c8b7c',i+1,-33,1,33);
    }
    g.transform(1,0,1.5*s,c,0,0);
    box('#353338',-4,0,w*6+8,22);
    box('#978c7a',-4,0,w*6+8,20);
    box('#e3d8b7',-4,0,w*6+8,2.6);
    for(let i=31;i<w*6;i+=30){
      box('#796d5b',i,2,1,18);
      box('#665c53',i-7,13,2,2);
    }
    const mid=w*3;
    box('#2d3633',mid-49,3,98,16);
    border('#bfac7b',mid-49,3,98,16,.8);
    letters('#eadfc0','グラウンド',mid,11.5,12);
    g.restore();

    box('#342a22',left,1004,w*6,5);
    for(let i=0;i<35;i++)box('#a09174',left+3+i*9,1005,7,3);
  }

  function grounds(ctx,img,album){
    const doc=ctx.canvas.ownerDocument;
    if(!layer){
      layer=doc.createElement('canvas');
      layer.width=width+148;layer.height=height+267;
    }
    // Distant trees are baked upright for the current projection.
    if(flat!==album)neighbourhood=null;
    flat=album;
    g=layer.getContext('2d');
    g.save();
    g.clearRect(0,0,layer.width,layer.height);
    g.lineJoin='round';g.lineCap='round';
    seed=477;crest=img;
    if(!grain)grain=surfaceGrain(doc);
    if(!neighbourhood){
      seed=782;
      neighbourhood=edgePattern(doc);
    }
    seed=1941;
    g.translate(74,42);
    const edge=site.outline.map(xy).flat(),loop=[...edge,...edge.slice(0,2)];
    line('#5e533e',240,...loop);line('#524f44',207,...loop);
    line('#272d2e',191,...loop);line('#50504d',177,...loop);
    line('#c2ad80',125,...loop);line('#4c4d4c',122,...loop);
    line('#3e3b33',61,...loop);line('#b09e81',52,...loop);
    for(let x=1535;x<2604;x+=33){
      box('#453e35aa',x,2224,1,26);box('#e8d0a56a',x+1,2224,1,26);
    }
    for(let x=1580;x<2575;x+=283){
      box('#242c2d',x,2249,25,7);
      for(let u=1;u<25;u+=3)box('#7b8078',x+u,2249,1.5,6);
    }
    for(const [x,y] of [[1402,2213],[1934,2271],[2420,2275]]){
      oval('#222724',x,y,15,10);oval('#666455',x,y,12,8.5);
      for(let u=-7;u<=7;u+=3)line('#2d3534',1,x+u-3,y+5,x+u+4,y-5);
    }
    poly('#ae9875',...edge);
    g.save();path(edge);g.clip();
    for(let x=65;x<2610;x+=52){
      for(let y=286;y<2270;y+=34){
        box(rand()>.5?'#67503823':'#e9c79830',x,y,51,33);
        box('#5e4d372d',x,y,1,34);box('#e3c7994e',x+1,y,1,33);
        box('#59453049',x,y,52,1);
      }
    }
    for(let n=0;n<130;n++){
      pool(100+rand()*2520,804+rand()*1340,82+rand()*286,50+rand()*96,rand()<.45?'#ffda912e':'#62452845');
    }
    paving();
    for(const [x,y,w,h] of site.tennis)court(x*6,y*4,w*6,h*4);
    box('#676938',183,1544,455,201);
    for(let j=0;j<5;j++){
      const y=1564+j*39;
      line('#efe7c4b4',1,218,y,625,y);
      line('#25271690',5,209,y,230,y+15);
      upright(210,y);
      for(const d of [-1,1])line('#3d291c',2,d*6,0,d*3,-17);
      oval('#372b26',-1,-16,10,12);
      for(let r=11;r>=1;r-=2.5)oval(r%5===1?'#ebe3c9':'#233340',0,-16,r*.86,r);
      g.restore();
    }
    g.restore();
    line('#2f3730',10,...loop);line('#b4ab8e',2,...loop);
    for(let x=115;x<2603;x+=75)if(x<426||x>600)tree(x,320,.70+rand()*.27,rand()<.65);
    for(let y=390;y<1740;y+=87)tree(103,y,1,rand()<.63);
    for(let y=391;y<2214;y+=76)if(y<697||y>966)tree(2580,y,.86,rand()<.70);
    sportsField();
    for(let i=0;i<5;i++)tree(159+182*i,965,.87,true);
    for(let i=0;i<14;i++)litter(135+i*174,900+rand()*127,84,36,29);
    for(let i=0;i<7;i++)litter(157+i*184,1464+rand()*120,65,47,35);
    // Contact shadows at the wall joint deepen smoothly into the projected shade.
    for(const [id,b] of Object.entries(site.buildings)){
      const l=b.x*6,r=l+b.w*6,t=b.y*4,v=t+b.h*4;
      if(!flat)footing([[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]]);
      const h=flat?58:JohokuBuildings.heights[id];
      const dx=h*.59,dy=h*.84;
      poly('#20273975',l,v,r,v,r,t,r+dx,t+dy,r+dx,v+dy,l+dx,v+dy);
      for(const d of [46,24,13,6,2]){
        line('#131b2459',d,l,v,r,v,r,t);
      }
      if(!flat&&['junior','senior','common','budo'].includes(id)){
        const door=W.spots.find(s=>s.id===id);
        entryApron(door.x*6,v,160);
      }
    }
    if(!flat)footing(site.office);
    const [,b,d,e]=site.office.map(xy);
    poly('#19243272',...e,...d,...b,b[0]+67,b[1]+109,d[0]+67,d[1]+109,e[0]+67,e[1]+109);
    line('#131c249a',11,...e,...d,...b);
    if(flat)JohokuBuildings.draw(g,site);
    else{
      coveredPassage();
      for(const [u,v,w,h] of site.bridges){
        box('#929086',u*6,v*4,w*6,h*4);
        for(let k=0;k<w*6;k+=23)box('#403e3a73',u*6+k,v*4,1,h*4);
        box('#38332c8c',u*6,v*4,w*6,h*4);
      }
    }
    for(let i=0;i<5;i++)tree(i<2?1596:1646,1695+76*i,.93+i*.05,true);
    for(let i=0;i<2;i++)tree(1410+i*93,1717+i*42,.76+i*.12,true);
    courtyardSeat(1376,1807);
    courtyardSeat(1481,1869);
    upright(1658,1686);
    line('#121a236b',7,0,0,101,48);
    pool(101,48,25,9,'#1c2129b8');
    box('#191f20',-4,-110,8,110);box('#988d62',-3,-110,2,110);
    oval('#191f20',0,0,10,4);oval('#2d2c27',0,-110,21,22);
    oval('#a39365',0,-110,19,20);oval('#eddbb3',0,-110,16.7,17);
    for(let i=0;i<12;i++)oval('#38362c',Math.sin(i*.524)*14,-110+Math.cos(i*.524)*14,1,1);
    line('#292525',2,0,-122,0,-110,-6,-105);g.restore();
    upright(...carBase,flat ? .83 : 1);
    poly('#141b2879',-76,-15,-49,-42,61,-58,115,-12,6,26,-33,16);
    g.save();g.rotate(-.37);
    pool(3,-15,92,34,'#100e10f5');pool(12,-10,86,24,'#101215ec');
    g.restore();
    if(flat)vehicle(0,0,doc.getElementById('suvArt'));
    g.restore();
    for(const q of site.gates)gate(...q);
    for(let i=0;i<8;i++)tree(1536+i*147,2349,.96+rand()*.40,i%3!==1);
    // The double inscribed pillars are flanked by clipped hedges.
    for(const x of [1516,1574,2008,2068,2125,2184,2245]){
      tree(x,2223,.71+rand()*.11,false,x===1516?5:4);
    }
    g.globalCompositeOperation='source-atop';
    box(grain,-74,-42,layer.width,layer.height);
    g.restore();
    g=ctx;
    exteriors=flat?[]:JohokuBuildings.volumes(doc,site,project,grain);
  }

  function camera(a,w,h){
    const [x,y]=project(6*a.x,4*a.y),zoom=w<680 ? .97 : 1.18;
    return {x:x-w*.5/zoom,y:y-h*.6/zoom,zoom};
  }

  // Presentation and hit testing share this one list. An off-screen destination
  // points along the route even when the player walks around the other wing.
  const offsetX={hall:34,car:-112,clock:-18,archery:58};
  const offsetY={gate:73,car:-78,hall:-103,clock:-168,archery:-74,west:-59,
    junior:-132,senior:-132,common:-132,budo:-131};
  const entrance=W.spots.find(s=>s.id==='gate');
  let marked='';
  function labels(trip,w,h,cam){
    const all=[];
    const scale=w<690||h<460?1.14:1;
    for(const spot of W.spots){
      const [px,py]=project(spot.x*6,spot.y*4);
      const quest=spot.id===marked;
      const half=(spot.name.length*9+19)*scale;
      let x=(px-cam.x)*cam.zoom+(offsetX[spot.id]||0);
      let y=(py-cam.y)*cam.zoom+(offsetY[spot.id]||-82);
      let arrow=null;
      if(quest){
        const dx=x-w*.5,dy=y-h*.6;
        const edge=Math.min(1,(w*.5-half-36)/Math.abs(dx),(dy>0?h*.21:h*.36)/Math.abs(dy));
        if(edge<1){x=w*.5+dx*edge;y=h*.6+dy*edge;arrow=Math.atan2(dy,dx);}
      }
      if(x<0||x>w||y<22||y>h-22)continue;
      if(!quest)x=Math.max(half+7,Math.min(w-half-7,x));
      if(arrow!==null&&w<680&&x<w*.5){
        // Clear the car on a phone and return gradually as the gate recedes.
        const distance=Math.hypot(trip.actor.x-entrance.x,trip.actor.y-entrance.y);
        y+=Math.max(0,66-distance*3);
      }
      if(Math.abs(x-w*.5)<half+33&&Math.abs(y-h*.6+42)<77){
        if(!quest)continue;
        y=h*.6-137;
      }
      all.push({spot,x,y,quest,scale,half,arrow});
    }
    const quest=all.find(v=>v.quest);
    return all.filter(v=>!quest||v===quest||Math.abs(v.x-quest.x)>v.half+quest.half+9||Math.abs(v.y-quest.y)>49);
  }
  function point(trip,w,h,x,y){
    const cam=camera(trip.actor,w,h);
    for(const m of labels(trip,w,h,cam)){
      if(Math.abs(x-m.x)<=m.half+(m.quest?22:8)&&Math.abs(y-m.y)<=(m.quest?33:23)*m.scale)return m.spot;
    }
    const u=x/cam.zoom+cam.x,v=y/cam.zoom+cam.y;
    if(Math.abs(u-carX)<73&&Math.abs(v-carY+43+(u-carX)*.37)<34)return W.spots.find(p=>p.id==='car');
    const [ax,ay]=project(trip.actor.x*6,trip.actor.y*4);
    if(exteriors)for(let i=exteriors.length-1;i>=0;i--){
      const wall=exteriors[i];
      if(wall.opacity(ax,ay)>.8&&wall.covers(u,v))return W.spots.find(p=>p.id===wall.name);
    }
    const [a,b]=inverse(u,v);
    return trip.pick(a/6,b/4);
  }

  function nameplate(spot,active,quest,arrow=null){
    const half=spot.name.length*9+16;
    const accent=quest||active?'#efd085':'#b79b69';
    const shape=[-half+5,-15,half-5,-15,half,-10,half,10,half-5,15,-half+5,15,-half,10,-half,-10];
    g.save();g.translate(1,2);poly('#12121680',...shape);g.restore();
    poly(quest?'#4b1b18f5':active?'#3b3020ed':'#161b1ef0',...shape);
    g.closePath();g.strokeStyle=accent;g.lineWidth=1;g.stroke();
    line('#edce9b4f',.7,-half+5,-13,half-5,-13);
    for(const sign of [-1,1])poly(accent,sign*(half-9),0,sign*(half-7),-2,sign*(half-5),0,sign*(half-7),2);
    letters(active||quest?'#ffe8af':cream,spot.name,0,.6,16);
    if(!quest)return;
    g.save();g.translate(-half+5,-15);
    line('#3d281a',4,0,7,0,-18);line('#e9c678',2,-.5,5,-.5,-18);
    poly('#8e251d',1,-17,25,-13,18,-8,24,-3,1,-6);
    poly('#ef5335',1,-17,24,-13,10,-13,1,-8);
    line('#edbf6b',1,1,-17,24,-13,18,-8,24,-3,1,-6);
    g.restore();
    if(arrow!==null){
      g.save();
      const dx=Math.cos(arrow),dy=Math.sin(arrow);
      const d=Math.min(half/Math.abs(dx),15/Math.abs(dy))+11;
      g.translate(dx*d,dy*d);g.rotate(arrow);
      poly('#f2dc9e',9,0,-5,-7,-2,0,-5,7);g.closePath();
      g.strokeStyle='#482617';g.lineWidth=1.5;g.stroke();g.restore();
    }
  }

  function marker(x,y,t){
    g.save();g.translate(x,y);g.scale(1,.48);
    pool(0,0,40,40,'#f3ae4772');
    g.lineWidth=1.35;g.strokeStyle='#ffdc88';
    g.shadowColor='#402406';g.shadowBlur=2;
    g.beginPath();g.arc(0,0,21,0,Math.PI*2);g.stroke();
    for(let i=0;i<4;i++){
      g.rotate(Math.PI*.5);
      g.beginPath();g.arc(0,0,25,.14,1.43);g.stroke();
      const u=26+Math.sin(t*2.8);
      poly('#ffedb6',u-4,0,u,-3,u+5,0,u,3);
    }
    g.restore();
  }

  function pupilShadow(x,y,h,moving,phase){
    const step=moving?Math.sin(phase)*.11:0;
    pool(x,y+1,h*.35,h*.112,'#101216c9');
    g.save();g.translate(x,y);g.transform(.93,-.24,-1.07,-.51,0,0);g.scale(h,h);
    const d=.065+step;
    g.beginPath();
    g.moveTo(-d-.036,0);g.lineTo(-.126,-.43);g.lineTo(-.119,-.68);
    g.lineTo(-.175-step,-.45);g.lineTo(-.222-step,-.46);
    g.lineTo(-.162,-.774);g.lineTo(-.058,-.829);
    g.ellipse(0,-.90,.075,.093,0,2.55,6.94);
    g.lineTo(.158,-.782);g.lineTo(.202+step,-.476);g.lineTo(.165+step,-.456);
    g.lineTo(.10,-.66);g.lineTo(.117,-.43);g.lineTo(d+.042,0);
    g.lineTo(d-.049,0);g.lineTo(.015,-.35);g.lineTo(-d+.047,0);
    g.fillStyle='#151e2a70';g.fill();
    g.restore();
  }

  function wind(time,cam,w,h){
    // A few brittle leaves across the backlit pavement. Their phase depends
    // only on game time and world position, so camera panning does not reset it.
    for(let i=0;i<19;i++){
      const phase=time*(.043+i%3*.006)+i*.373;
      const t=phase-Math.floor(phase);
      const x=(1270+i*191.71+t*570+Math.sin(time*1.4+i)*38-cam.x)*cam.zoom;
      const y=(i*284.35%2170-330+t*293+Math.cos(time*2.7+i)*7-cam.y)*cam.zoom;
      if(x<0||x>w||y<0||y>h)continue;
      g.save();g.translate(x,y);g.rotate(phase*31+Math.sin(time*.8+i));
      g.scale(1.25*(.76+.5*Math.sin(time*1.6+i)),1);
      poly(i%2?'#dfaa57b3':'#a2692bbb',-5,.5,0,-2,5,0,2,2);
      line('#f7c7778c',.65,-5,0,3,0);g.restore();
    }
    for(let i=0;i<38;i++){
      const x=(i*169.31+time*(11+i%4)-cam.x*.36)%w;
      const y=(i*71.9+time*5+Math.sin(time*.68+i)*9-cam.y*.32)%h;
      oval('#f9ce765f',(x+w)%w,(y+h)%h,1.2+.5*Math.sin(time+i),1);
    }
  }

  function draw(ctx,w,h,trip,profile,time,objective,albumScale=0) {
    const doc=ctx.canvas.ownerDocument;
    const badge=doc.getElementById('crest'),treeSheet=doc.getElementById('treesArt');
    const img=badge?.naturalWidth?badge:null;
    if(treeSheet?.naturalWidth&&!trees){foliage(doc,treeSheet);neighbourhood=layer=null;}
    const album=albumScale>0;
    if(!layer||img!==crest||flat!==album)grounds(ctx,img,album);
    const a=trip.actor,cam=album?{x:-74,y:-42,zoom:1}:camera(a,w,h);
    g=ctx;g.save();g.scale(cam.zoom,cam.zoom);g.translate(-cam.x,-cam.y);
    g.save();
    if(!album)g.transform(c,s/1.5,-1.5*s,c,0,0);
    box(neighbourhood,-2300,-2200,width+4600,height+4400);
    g.drawImage(layer,-74,-42);
    g.restore();
    const visible=(x,y)=>x>=cam.x-98&&x<cam.x+w/cam.zoom+98&&y>=cam.y-86&&y<cam.y+h/cam.zoom+98;
    const place=album?(x,y)=>[x,y]:project;
    const [ax,ay]=place(a.x*6,a.y*4);
    const hero={...a,x:ax,y:ay};
    for(const wall of exteriors){
      if(wall.right<cam.x||wall.left>cam.x+w/cam.zoom||wall.bottom<cam.y||wall.top>cam.y+h/cam.zoom)continue;
      g.globalAlpha=wall.opacity(ax,ay);
      g.drawImage(wall.surface,wall.left,wall.top);
    }
    g.globalAlpha=1;
    if(!album&&trip.path.length){
      const trail=[a,...trip.path].flatMap(p=>place(p.x*6,p.y*4));
      g.save();g.setLineDash([.3,10]);g.lineCap='round';g.lineDashOffset=time*-12;
      line('#41251780',4,...trail);line('#ffda81',2.5,...trail);g.restore();
      const [x,y]=trail.slice(-2);
      pool(x,y,22,13,'#ffb8329a');
      poly('#ffe3a0',x,y-5,x+8,y,x,y+5,x-8,y);
    }
    const actors=[];
    function pupil(x,y,dir,variant,moving,phase,teacher=false){
      const [u,v]=place(x,y);
      if(!visible(u,v))return;
      if(exteriors.some(w=>w.covers(u,v)&&w.opacity(ax,ay)>.65))return;
      actors.push({x:u,y:v,dir,variant,moving,phase,teacher});
    }
    // Cross the forecourt in pairs. The track team runs intervals.
    for(let i=0;i<31;i++){
      let x,y,dir,moving=true;
      const phase=time*(i<9 ? .62 : .37)+i*95;
      if(i<9){
        x=1910+Math.sin(phase)*441;y=546+i*33;
        dir=Math.cos(phase)<0?Math.PI:0;
      }else if(i<13){
        const along=time*.39+(i<11?0:2.6);
        x=(i<11?1871:1949)+i%2*33+Math.cos(along)*24;
        y=1821+Math.sin(along)*169+9*(i%2);
        dir=Math.cos(along)<0?-1.57:1.57;
      }else if(i<16){
        x=[1752,1791,1773][i-13];y=[1766,1773,1808][i-13];
        dir=[.4,2.46,-1.5][i-13];moving=false;
      }else if(i<22){
        x=i<19?838:1498+(i-19)*85;
        y=i<19?1210+Math.sin(phase)*272:992+Math.sin(phase)*49;
        dir=Math.cos(phase)<0?-1.57:1.57;
      }else{
        x=324+(i-22)*251;
        // The group by the track leaves the overhead passage clear.
        y=(i===27||i===28?757:874)+Math.sin(phase)*37;
        dir=i%2?1.5:-1.5;moving=false;
      }
      pupil(x,y,dir,i,moving,time*(i<9?11:6)+i);
    }
    pupil(1897,2147,2.98,0,false,0,true);
    actors.push(hero);
    for(const u of actors){
      u.height=album?48:u===hero?70:u.teacher?75:68+u.variant%5;
      pupilShadow(u.x,u.y,u.height,u.moving,u.phase);
    }
    if(!album){
      marker(ax,ay,time);
      if(visible(carX,carY))actors.push({x:carX,y:carY,car:true});
    }
    actors.sort((a,b)=>a.y-b.y);
    for(const u of actors){
      if(u.car){
        // When peeking past the bonnet, keep the student's feet in sight.
        if(ay>u.y-92&&Math.abs(ax-u.x)<61)g.globalAlpha=.49;
        vehicle(u.x,u.y,doc.getElementById('suvArt'));g.globalAlpha=1;continue;
      }
      const here=u===hero;
      JohokuPeople.draw(g,u.x,u.y,{kind:here?'hero':u.teacher?'teacher':'student',
        height:u.height,dir:u.dir+(album?0:angle),
        moving:u.moving,phase:u.phase,t:time,variant:u.variant||0,outfit:here?profile.outfit:'standard',
        bald:here&&profile.bald,hasBag:!here||!profile.bag});
    }
    if(album){
      for(const [spot,x,y] of albumSigns){
        g.save();g.translate(x,y);g.scale(albumScale,albumScale);
        nameplate(spot,false,false);g.restore();
      }
      g.restore();return;
    }
    g.restore();
    // Amber light catches the dust moving through a cooler edge vignette.
    g.save();g.translate(w*.49,h*.48);g.scale(w,h);
    const shade=g.createRadialGradient(0,0,.12,0,0,.72);
    shade.addColorStop(0,'#10192100');shade.addColorStop(.55,'#141a210f');shade.addColorStop(1,'#0e12199c');
    box(shade,-.51,-.49,1.03,1.04);
    g.restore();
    wind(time,cam,w,h);
    marked=objective;
    for(const m of labels(trip,w,h,cam)){
      g.save();g.translate(m.x,m.y);g.scale(m.scale,m.scale);
      nameplate(m.spot,trip.near===m.spot||trip.goal?.id===m.spot.id,m.quest,m.arrow);
      g.restore();
    }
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
  globalThis.JohokuWalkArt={draw,point,overview,direction};
})();
