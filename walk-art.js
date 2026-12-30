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
    JohokuLandmarks.drawGlow(g,x,y,w,h,color);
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

  function court(x,y,w,h,lower) {
    const c='#fff5d3';
    box('#b69a72',x-6,y-6,w+12,h+12);
    box(lower?'#9a815a':'#637e6c',x,y,w,h);
    g.save();
    g.translate(x+w/2,y+h/2);
    if(w<h){g.rotate(Math.PI/2);[w,h]=[h,w];}
    box(lower?'#b49a70':'#4b6d64',-w*.43,-h*.4,.86*w,.8*h);
    border(c,-w*.43,-h*.4,.86*w,.8*h);
    border(c,-w*.43,-h*.31,.86*w,.62*h);
    border(c,-w*.23,-h*.31,.46*w,.62*h);
    line(c,2,-w*.23,0,w*.23,0);
    line('#183c4373',6,4,-h*.45,4,h*.45);
    line('#414752',4,0,-h*.46,0,h*.46);
    line(c,1,-1,-h*.46,-1,h*.46);
    g.restore();
  }
  function basketball(){
    const {x,y,w,h}=site.basketball;
    g.save();
    g.translate(x*6,y*4);g.scale(6,4);
    box('#547780',0,0,w,h);
    for(const cx of [w/4,3*w/4]){
      const d=w*.42,r=3.3;
      box('#618689',cx-d/2,5,d,h-10);
      border(cream,cx-d/2,5,d,h-10,.48);
      line(cream,.42,cx-d/2,h/2,cx+d/2,h/2);
      g.beginPath();g.arc(cx,h/2,r,0,Math.PI*2);g.stroke();
      for(const side of [0,1]){
        const t=side?h-5:5;
        border(cream,cx-4,t,8,side?-9:9,.45);
        g.beginPath();g.arc(cx,t,12,0,Math.PI,!!side);g.stroke();
      }
    }
    g.restore();
    for(const [x,y,dx,dy] of W.fixtures.mesh){
      const n=Math.ceil(Math.hypot(dx,dy)*.61);
      for(let i=0;i<=n;i++){
        const a=6*(x+dx*i/n),b=4*(y+dy*i/n);
        line(i%5?'#27483c61':'#204438',i%5?1:3,a,b,a,b-44);
      }
      for(const dz of [2,42])line('#364c42',2,x*6,y*4-dz,(x+dx)*6,(y+dy)*4-dz);
    }
    for(const [x,y,side] of W.fixtures.hoops){
      upright(x*6,y*4);
      line(ink,5,0,0,0,-65);
      box('#e5ddc7',-18,-78,36,22);border(ink,-18,-78,36,22);
      oval('#bb522e',0,-60-4*side,8,4);oval('#4a5a51',0,-60-4*side,6,2);
      g.restore();
    }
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
    // From the school steps, look across the handball goals to football on
    // the left and rugby on the right. All three use the same dirt surface.
    for(const [club,rect] of Object.entries(site.courts)){
      const l=(rect.x-x)*6,t=(rect.y-y)*4,cw=rect.w*6,ch=rect.h*4;
      g.save();g.translate(l,t);
      border(sand,0,0,cw,ch,2.8);
      line(sand,2.3,cw/2,0,cw/2,ch);
      if(club==='soccer'){
        g.beginPath();g.ellipse(cw/2,ch/2,58,40,0,0,2*Math.PI);g.stroke();
        oval(sand,cw/2,ch/2,3.4,2.2);
      }
      for(const sign of [1,-1]){
        g.save();g.translate(sign>0?0:cw,ch/2);
        if(club==='rugby'){
          for(const d of [19,148])line(sand,2,sign*d,-ch/2,sign*d,ch/2);
          g.setLineDash([11,8]);
          for(const d of [45,cw/2-66])line(sand,1.8,sign*d,-ch/2,sign*d,ch/2);
          g.setLineDash([]);
          const [dx,dy]=flat?[0,-114]:inverse(0,-114);
          const [u,v]=flat?[0,-49]:inverse(0,-49);
          g.translate(sign*19,0);
          for(const post of [-36,36]){
            line('#47372666',5,0,post,82,post+93);
            line('#555041',7,0,post,dx,post+dy);
            line('#faf3d7',4.5,-1,post,dx-1,post+dy);
            line('#334b41',10,0,post,dx*.18,post+dy*.18);
          }
          line('#5c5545',7,u,v-36,u,v+36);line('#fffae1',4,u,v-37,u,v+35);
        }else{
          const soccer=club==='soccer';
          if(soccer){
            border(sand,0,-77,96*sign,154,2.3);
            border(sand,0,-39,34*sign,78,2.3);
            oval(sand,sign*68,0,3,2);
          }else{
            for(const r of [53,73]){
              if(r===73)g.setLineDash([7,6]);
              g.beginPath();g.ellipse(0,0,r*1.45,r,0,sign>0?-1.57:1.57,sign>0?1.57:4.71);
              g.strokeStyle=sand;g.lineWidth=2;g.stroke();
            }
            g.setLineDash([]);
          }
          const z=soccer?52:43,half=soccer?30:23;
          const [upX,upY]=flat?[0,-z]:inverse(0,-z);
          poly('#4c362543',0,-half,0,half,36,half+53,36,53-half);
          const back=-sign*(soccer?30:22);
          for(let u=-half;u<=half;u+=5)line('#fff9dfa0',.9,upX,u+upY,back+upX,u+upY+12,back,u);
          for(let i=0;i<8;i++){
            const dx=back+upX*i/7,dy=(upY+12)*i/7;
            line('#fff5d295',.9,dx,dy-half,dx,dy+half);
          }
          const frame=[0,-half,upX,upY-half,upX,upY+half,0,half];
          line(soccer?'#77705c':'#742c20',5,...frame);
          if(!soccer)g.setLineDash([8,8]);
          line(sand,soccer?3.2:4,...frame);
        }
        g.restore();
      }
      // Painted team boards at the far touchline, clear of the running lanes.
      const label={soccer:'サッカー部',rugby:'ラグビー部',handball:'ハンドボール部'}[club];
      const bx=club==='handball'?cw*.72:cw*.38,half=label.length*7.5+7;
      g.save();g.translate(bx,-3);
      poly('#4b332853',-half,0,half,0,half+17,10,17-half,10);
      if(!flat)g.transform(1,0,1.5*s,c,0,0);
      box('#333734',-half,-21,2*half,21);
      box(club==='soccer'?'#264377':club==='rugby'?'#6d3127':'#275743',-half,-20,2*half,18);
      border('#e4cfa5',-half+2,-19,2*half-4,16,.8);
      letters('#fff1c9',label,0,-11,13);
      g.restore();
      g.restore();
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

  function vehicle(x,y,profile){
    g.save();g.translate(x,y);
    g.imageSmoothingQuality='high';
    JohokuLandmarks.drawCar(g,-78,-93,152,101,profile.charred,JohokuSchool.repairing(profile));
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
        for(let k=0;k<4;k++)letters('#e4c592','J北学園'[k],side+2,-73+k*8,8);
      }
    }
    if(main){
      box('#958b72',264,-65,195,72);
      box('#c2b99f',264,-63,195,54);
      for(let a=272;a<457;a+=35)box('#6d615434',a,-63,1,54);
      box('#5c5548',264,-65,195,6);box('#f4dba9',264,-68,195,4);
      g.font='bold 18px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
      g.fillStyle='#efe0b3';g.fillText('J-Poku Gakuen',362,-36);
      g.fillStyle='#342c25';g.fillText('J-Poku Gakuen',361,-37);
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

  function entryApron(x,y,w,name){
    g.save();g.translate(x,y);
    pool(0,2,w*.67,25,'#15212fba');
    for(let i=2;i>=0;i--){
      const spread=w/2+i*4,v=i*4;
      box('#3b3530',-spread,v,spread*2,4);
      box(i%2?'#b1a588':'#978871',-spread,v,spread*2,2.7);
      box('#ddc89d',-spread,v,spread*2,.65);
      for(let j=-2;j<3;j++)box('#3c38405a',j*31,v,1,3);
    }
    // Leave the middle of the doormat clear for the player's feet.
    box('#252520',-86,13,172,25);
    box('#24463e',-85,14,170,23);
    border('#d5bb8d',-83,15,166,21,1);
    letters('#f8edcb',name+' 入口',-44,26,12);
    for(const x of [35,58]){
      line('#f8edcb',3,x-8,29,x,21,x+8,29);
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

  // The top landing is one short flight above pitch level. Keep the camera
  // on the physical map, so the rise is visible in the pupil's foot position.
  const rise=23,treads=8;
  const on=(rect,x,y)=>x>=rect.x&&x<=rect.x+rect.w&&y>=rect.y&&y<=rect.y+rect.h;
  function floorPoint(x,y){
    const [u,v]=project(x,y),{steps,atrium}=site;
    if(on(atrium,x/6,y/4))return [u,v-rise];
    if(on(steps,x/6,y/4))return [u,v-Math.round((y/4-steps.y)*treads/steps.h)*rise/treads];
    return [u,v];
  }

  function coveredPassage(){
    const {steps,atrium}=site;
    const left=atrium.x*6,top=atrium.y*4,w=atrium.w*6,h=atrium.h*4;
    const l=steps.x*6,r=l+steps.w*6,foot=steps.y*4,run=steps.h*4;
    const up=height=>flat?[0,0]:inverse(0,-height);
    g.save();g.translate(...up(rise));
    box('#453a2e',left,top,w,h);
    for(let row=0;row<10;row++){
      for(let j=0;j<(row%2?14:13);j++){
        const x=left+25*j-(row%2)*12;
        const brick=['#966950','#986149','#865a47','#77503d'][(row*3+j*11)%4];
        box(brick,Math.max(left,x)+1,top+row*12+1,Math.min(left+w,x+25)-Math.max(x,left)-1,11);
      }
    }
    box('#18253369',left,top+3,w,h-3);
    for(const [x,end] of [[left,l],[r,left+w]]){
      box('#49443d',x,top-4,end-x,10);box('#b1ab9c',x,top-3,end-x,5);
      line('#d8caba',1,x,top-3,end,top-3);
    }
    // A ribbed strip across the edge of the landing.
    box('#27251f',l,top+3,r-l,8);
    for(let i=l+2;i<r-2;i+=6)box('#d9ac58',i,top+4,4,5);
    g.restore();
    for(let i=0;i<treads;i++){
      const y=foot+run*i/treads;
      g.save();g.translate(...up(rise*(i+.5)/treads));
      box(i%2?'#94897a':'#a19989',l,y,r-l,run/treads+1);
      box('#48443e',l,y,r-l,2.1);
      box('#e1d9bd',l,y+2,r-l,1.35);
      for(let j=1;j<4;j++)box('#5b55496e',l+(r-l)*j/4,y+3,1,run/treads-3);
      for(const x of [l+5,r-15])box('#dcb358',x,y+3,10,2);
      g.restore();
    }
    for(const x of [l,r]){
      const [tx,ty]=up(rise);
      line('#49382188',10,x+4,foot+3,x+tx+4,top+ty+3);
      line('#504e47',9,x,foot,x+tx,top+ty);
      line('#d2cabe',5,x,foot,x+tx,top+ty);
      if(flat)continue;
      const [dx,dy]=up(31);
      for(let i=0;i<=4;i++){
        const a=x+tx*i/4,b=foot+(run+ty)*i/4;
        line('#33332f',4,a,b,a+dx,b+dy);
        line('#dbd9c7',1.6,a-1,b,a+dx-1,b+dy);
      }
      line('#37352c',6,x+dx,foot+dy,x+dx+tx,top+ty+dy);
      line('#e6decc',2.5,x+dx,foot+dy-1,x+dx+tx,top+ty+dy-1);
    }
    if(flat)return;
    // Two round pillars frame the stair opening without blocking its centre.
    const y=top+23;
    for(const x of [left+13,left+w-13]){
      const [dx,dy]=up(rise);
      upright(x+dx,y+dy);
      oval('#171b22a0',6,0,21,7);
      const concrete=g.createLinearGradient(-15,0,15,0);
      concrete.addColorStop(0,'#807a69');concrete.addColorStop(.3,'#cec0a7');
      concrete.addColorStop(.65,'#a9a190');concrete.addColorStop(1,'#524e43');
      oval(concrete,0,-2,14,6);box(concrete,-14,-134,28,132);
      line('#2c2c2470',1,-13,-18,13,-18);
      box('#28261e55',-14,-134,28,18);
      g.restore();
    }
    const [dx,dy]=up(rise+146);
    g.save();g.translate(left+dx,y+dy);
    box('#696557',-3,-27,w+6,28);box('#a29882',-3,-27,w+6,3);
    for(let i=0;i<=w;i+=24)box('#514d40',i,-25,1,24);
    g.transform(1,0,1.5*s,c,0,0);
    box('#363632',-4,0,w+8,23);box('#9c9486',-4,0,w+8,20);
    box('#e8d6b5',-4,0,w+8,3);
    box('#2d3633',w/2-49,2,98,17);
    border('#bfac7b',w/2-49,2,98,17,.8);
    letters('#eadfc0','グラウンド',w/2,11,12);
    g.restore();
  }

  // Painted on the landing, matching the moon and ticket in the festival
  // scene. Unlike concrete, the banner is different from save to save.
  function festivalPaper(){
    const [x,y]=flat?[0,0]:inverse(0,-rise);
    g.save();g.translate(site.atrium.x*6+168+x,site.atrium.y*4+21+y);
    g.rotate(-.06);
    poly('#14151a9e',-7,-1,137,0,145,79,1,85);
    poly('#174679',-9,-3,136,-5,140,76,-5,80);
    box('#0c2342',0,0,130,73);
    for(let i=0;i<8;i++)box(i%2?'#244e7047':'#0c111d20',i*16+1,1,14,71);
    oval('#ebb12d',79,23,26,18);
    for(let i=0;i<3;i++)line('#47779f',1.8,52,21+i*4,106,21+i*4);
    line('#e2ad47',2.5,8,68,122,68);
    letters('#fff2d3','J北祭',89,53,18);
    g.save();g.translate(30,43);g.rotate(-.75);
    box('#e0b16e',-28,-8,56,16);
    for(const a of [-28,28])oval('#0c2342',a,0,3,3);
    JohokuLandmarks.stationPrint(g,0,0,1.8);
    g.restore();
    for(let i=0;i<3;i++){
      const u=-20-i%2*14,v=17+i*16;
      oval('#1117239c',u+4,v+6,11,4);box('#c5bb9f',u-6,v-2,12,10);
      box('#786744',u-6,v+5,12,2);oval('#ece4ce',u,v-2,7,5);
      oval(['#f6bd41','#113569','#ffffff'][i],u,v-2,5.5,3.5);
    }
    line('#e2b37f',2.4,-17,46,4,16);line('#f1c141',4.6,4,16,7,11);
    g.restore();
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
      for(let y=184;y<2270;y+=34){
        box(rand()>.5?'#67503823':'#e9c79830',x,y,51,33);
        box('#5e4d372d',x,y,1,34);box('#e3c7994e',x+1,y,1,33);
        box('#59453049',x,y,52,1);
      }
    }
    for(let n=0;n<130;n++){
      pool(100+rand()*2520,804+rand()*1340,82+rand()*286,50+rand()*96,rand()<.45?'#ffda912e':'#62452845');
    }
    paving();
    for(const [x,y,w,h,level] of site.tennis)court(x*6,y*4,w*6,h*4,level);
    for(const [x,y,w,h] of W.fixtures.courtWalls){
      const a=x*6,b=y*4,l=w*6,d=h*4;
      box('#463d32a6',a-6,b-1,l+11,d+8);
      box('#766956',a-4,b-11,l+8,d+14);
      box('#c7b69b',a-5,b-13,l+10,d+5);
      if(h)for(let i=7;i<d;i+=14)oval('#535835',a,b+i-13,6.1,9);
    }
    basketball();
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
    for(let x=115;x<2603;x+=75)if(x<372||x>540)tree(x,236,.70+rand()*.27,rand()<.65);
    for(let y=302;y<1740;y+=87)tree(103,y,1,rand()<.63);
    for(let y=315;y<2214;y+=76)if(y<697||y>966)tree(2580,y,.86,rand()<.70);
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
        entryApron(door.x*6,v,160,door.name);
      }
    }
    if(!flat)footing(site.office);
    const [,b,d,e]=site.office.map(xy);
    poly('#19243272',...e,...d,...b,b[0]+67,b[1]+109,d[0]+67,d[1]+109,e[0]+67,e[1]+109);
    line('#131c249a',11,...e,...d,...b);
    coveredPassage();
    if(flat)JohokuBuildings.draw(g,site);
    else{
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

  // Spectator routes are authored in pixels on the painted ground. They
  // stay independent of the metric coordinates used by both combat views.
  const [pitchX,pitchY]=project(291*6,154*4);
  const artwork={
    locate(a){
      const [x,y]=project(a.x*6,a.y*4);
      return {x:x-pitchX+480,y:y-pitchY+332};
    },
    plan(a){
      const [x,y]=inverse(a.x+pitchX-480,a.y+pitchY-332);
      return {x:x/6,y:y/4};
    }
  };
  const actions=new WeakMap();
  // Ease in on the approach to the dirt, even with no opponents present.
  // Foot positions, gates and attacks use this same camera from the first
  // step through the last hit and back to free exploration.
  function camera(a,w,h){
    const [x,y]=project(6*a.x,4*a.y),base=w<680?.97:1.18;
    const f=site.ground;
    const distance=Math.hypot(Math.max(0,f.x-a.x,a.x-f.x-f.w),Math.max(0,f.y-a.y,a.y-f.y-f.h));
    const t=Math.max(0,1-distance/54);
    const zoom=base*(1+1.08*t*t*(3-2*t));
    const left=x-w*.5/zoom,top=y-h*.6/zoom;
    function foot(p,z=0){
      const [u,v]=project(6*p.x,4*p.y);
      return {x:(u-left)*zoom,y:(v-top)*zoom-z*base*42};
    }
    return {
      x:left,y:top,zoom,base,scale:6*zoom/W.unit,foot,
      project(actor,z){return foot(pitch.plan(actor),z);},
      point(u,v){
        const [px,py]=inverse(u/zoom+left,v/zoom+top);
        return pitch.locate({x:px/6,y:py/4});
      }
    };
  }
  const pitch={
    ...W.fieldView(direction),camera,
    point(a,w,h,x,y,action){
      let best,score=-Infinity;
      for(const m of actions.get(action)||[]){
        const u=Math.abs(x-m.x)/m.w,v=Math.abs(y-m.y)/m.h;
        const value=m.priority-Math.hypot(u,v);
        if(u<=1&&v<=1&&value>score){best=m.target;score=value;}
      }
      return best||camera(a,w,h).point(x,y);
    }
  };

  // Presentation and hit testing share this one list. An off-screen destination
  // points along the route even when the player walks around the other wing.
  const offsetX={hall:34,car:-112,clock:-18,archery:58};
  const offsetY={gate:73,car:-78,hall:-103,clock:-168,archery:-74,west:-59,
    junior:-132,senior:-132,common:-132,budo:-131,kendo:-116,passage:-245};
  const entrance=W.spots.find(s=>s.id==='gate');
  let marked='';
  function labels(trip,w,h,cam,rivals){
    const all=[];
    const scale=w<690||h<460?1.14:1;
    for(const spot of trip.spots){
      const [px,py]=floorPoint(spot.x*6,spot.y*4);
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
      if(spot.id==='field'&&rivals.length){
        // Put the sign above the group instead of hiding a student's face.
        for(const r of rivals){
          const q=cam.project(r,.8);
          if(Math.abs(x-q.x)<half+26&&Math.abs(y-q.y)<67*scale)y=q.y-70*scale;
        }
        if(y<53)continue;
      }
      all.push({spot,x,y,quest,scale,half,arrow});
    }
    const quest=all.find(v=>v.quest);
    return all.filter(v=>!quest||v===quest||Math.abs(v.x-quest.x)>v.half+quest.half+9||Math.abs(v.y-quest.y)>49);
  }
  function point(trip,w,h,x,y,rivals=[]){
    const cam=camera(trip.actor,w,h);
    // As in the 3D view, a visible armband takes priority over a sign.
    let nearest,score=Infinity;
    for(const rival of rivals){
      const q=cam.project(rival,.8);
      const dx=(x-q.x)/(cam.base*22),dy=(y-q.y)/(cam.base*39);
      const d=Math.hypot(dx,dy);
      if(Math.abs(dx)<=1&&Math.abs(dy)<=1&&d<score){
        nearest={...pitch.plan(rival),rival};score=d;
      }
    }
    if(nearest)return nearest;
    for(const m of labels(trip,w,h,cam,rivals)){
      if(Math.abs(x-m.x)<=m.half+(m.quest?22:8)&&Math.abs(y-m.y)<=(m.quest?33:23)*m.scale)return m.spot;
    }
    const u=x/cam.zoom+cam.x,v=y/cam.zoom+cam.y;
    if(Math.abs(u-carX)<73&&Math.abs(v-carY+43+(u-carX)*.37)<34)return trip.spots.find(p=>p.id==='car');
    // Undo the apparent shortening of the flight before looking up the
    // target in the flat plan. Both the landing and the first step are usable.
    const [a,b]=inverse(u,v);
    const {steps,atrium}=site;
    const fraction=(b-steps.y*4)/(steps.h*4-c*rise);
    if(fraction>=0&&b<(atrium.y+atrium.h)*4){
      const offset=rise*Math.round(treads*Math.min(1,fraction))/treads;
      const [tx,ty]=inverse(u,v+offset);
      if(on(steps,tx/6,ty/4)||on(atrium,tx/6,ty/4))return trip.pick(tx/6,ty/4);
    }
    const [ax,ay]=project(trip.actor.x*6,trip.actor.y*4);
    if(exteriors)for(let i=exteriors.length-1;i>=0;i--){
      const wall=exteriors[i];
      if(wall.opacity(ax,ay)>.8&&wall.covers(u,v))return trip.spots.find(p=>p.id===wall.name);
    }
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

  // Pause only the track group's practice clock. Running the same route
  // backwards lets a withdrawal or quick rematch turn them around mid-stride.
  const practices=new WeakMap();
  function practice(trip,time,fighting){
    let p=practices.get(trip);
    if(!p){
      if(!fighting)return;
      p={clock:time,last:time,away:0,out:true};
      practices.set(trip,p);
    }
    const dt=time-p.last;
    if(dt>0){
      p.last=time;
      p.out=fighting;
      if(fighting)p.away=Math.min(1.8,p.away+dt);
      else{
        const remaining=p.away-dt*.68;
        p.away=Math.max(0,remaining);
        if(remaining<0)p.clock-=remaining/.68;
      }
    }
    return p;
  }
  const apron={19:[485,777],20:[525,776],21:[570,776],25:[30,805],26:[125,783]};
  function sideline(i,x){
    if(apron[i])return apron[i];
    // Keep the rows on the outer track beside the fight. Extending the
    // far goal line should not move the crowd across the projected arena.
    const slot=i<9?i:i-18,field=site.ground,left=x<480;
    const spot=artwork.locate({
      x:field.x+(left?3:field.w-11)+slot%2*7,
      y:field.y+field.h-(left?122-slot*7:115-slot*4.5)
    });
    return [spot.x,spot.y];
  }
  function makeWay(pupil,p){
    const i=pupil.variant,x=pupil.x-pitchX+480,y=pupil.y-pitchY+332;
    const [u,v]=sideline(i,x),dx=u-x,dy=v-y;
    const distance=Math.hypot(dx,dy*1.5),delay=(i*7%11)*.024;
    const t=Math.max(0,Math.min(1,(p.away-delay)/Math.min(1.55,.34+distance/610)));
    const travel=t*t*(3-2*t);
    // Approach the right touchline on a curve around the corner of the wing.
    const bend=u>1000&&x<701&&y>330;
    const arc=bend?travel*(1-travel):0;
    pupil.x+=dx*(travel-arc);pupil.y+=dy*(travel+arc);
    pupil.moving=t>0&&t<1;
    if(t===1)pupil.dir=Math.atan2(332-v,480-u)-angle;
    else if(t>0){
      const facing=bend?Math.atan2(dy*(1-travel),dx*travel):Math.atan2(dy,dx);
      pupil.dir=facing-angle+(p.out?0:Math.PI);
    }
    pupil.phase+=distance*travel/30;
  }

  // Use the shared fight frame for damage forecasts, loot, labels and hit
  // areas. Keep the painted students upright while the dirt turns below them.
  function playOnField(cam,w,h,trip,p,action,waypoint,time){
    const marks=[],fight=action.player?{player:action.player,frame:action.frame}:null;
    if(fight)fight.frame.people.sort((a,b)=>cam.project(a.actor).y-cam.project(b.actor).y);
    actions.set(action,marks);
    const hit=(q,w,h,target,priority=0)=>marks.push({x:q.x,y:q.y,w:w/2,h:h/2,target,priority});
    const visible=(q,r=0)=>q.x>=-r&&q.x<=w+r&&q.y>=-r&&q.y<=h+r;
    const ring=(q,color,r=.36)=>{
      if(!visible(q,45))return;
      g.beginPath();g.ellipse(q.x,q.y,cam.scale*r,cam.scale*r/1.5,0,0,2*Math.PI);
      g.strokeStyle='#170e0dbb';g.lineWidth=4;g.stroke();
      g.strokeStyle=color;g.lineWidth=1.8;g.stroke();
    };
    function person(key,plan,look,dir){
      const q=cam.foot(plan);
      if(!visible(q,160))return;
      const a={...look,height:(look.height||70)*cam.base,dir:dir+angle,t:time};
      if(key.startsWith('runner')){a.kind='student';a.hasBag=false;}
      pupilShadow(q.x,q.y,JohokuPeople.apparentHeight?.(a)??a.height,a.moving,a.phase);
      if(key==='hero')marker(q.x,q.y,time);
      JohokuPeople.draw(g,q.x,q.y,a);
    }
    function tag(q,text,color,t){
      const pos=cam.project(t);
      if(!visible(pos,100))return;
      g.textAlign='center';g.textBaseline='middle';
      JohokuErrands.drawItem(g,{...t,...pos},time,false,cam.foot(trip.actor),0,w);
      hit({x:pos.x,y:pos.y-23},120,118,t,4);
    }
    function pointer(q,color,target){
      const x=w*.5,y=h*.52,u=q.x-x,v=q.y-y;
      const t=Math.min(1,(x-38)/Math.abs(u),h*.28/Math.abs(v));
      if(t>=1)return;
      const tip={x:x+t*u,y:y+t*v};
      g.save();g.translate(tip.x,tip.y);g.rotate(Math.atan2(v,u));
      oval('#181311dc',0,0,17,17);
      poly(color,11,0,-8,-10,-4,0,-8,10);
      g.restore();hit(tip,55,55,target,2);
    }
    JohokuCombat3D.draw({g,w,h,area:{to:pitch.plan},scale:cam.scale,project:cam.project,
      person,visible,pointer,ring,hit,tag},{p,trip,fight,errand:fight?null:action,waypoint});
  }

  function draw(ctx,w,h,trip,profile,time,objective,albumScale=0,action=null,rivals=[],waypoint=null) {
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
    if(profile.year===4)festivalPaper();
    g.restore();
    // The cached courtyard can outlive a save slot. Draw the car separately
    // even in the album so it always reflects the selected student's year.
    if(album){
      upright(...carBase,.83);
      vehicle(0,0,profile);
      g.restore();
    }
    const visible=(x,y)=>x>=cam.x-98&&x<cam.x+w/cam.zoom+98&&y>=cam.y-86&&y<cam.y+h/cam.zoom+98;
    const place=album?(x,y)=>[x,y]:floorPoint;
    const [ax,ay]=place(a.x*6,a.y*4);
    const hero={...a,x:ax,y:ay};
    const sprite=album?1:cam.base/cam.zoom;
    const actors=[],spectators=[],practiceTime=!album&&practice(trip,time,!!action?.player);
    function pupil(x,y,dir,variant,moving,phase,teacher=false,track=false){
      const [u,v]=place(x,y);
      const student={x:u,y:v,dir,variant,moving,phase,teacher};
      const watching=track&&practiceTime.away>0;
      if(watching)makeWay(student,practiceTime);
      if(!teacher&&practiceTime&&(practiceTime.out&&(!track||practiceTime.away===1.8)||practiceTime.aside?.[variant])){
        const foot=artwork.plan({x:student.x-pitchX+480,y:student.y-pitchY+332});
        const side=W.sidestep(practiceTime,variant,a,foot.x,foot.y,time,!track);
        if(side){
          [student.x,student.y]=project(side.x*6,side.y*4);
          student.dir=side.dir;student.moving=side.moving;student.phase+=side.offset/4;
        }
      }
      if(watching){
        if(visible(student.x,student.y))spectators.push(student);
        return;
      }
      if(!visible(student.x,student.y))return;
      if(exteriors.some(w=>w.covers(student.x,student.y)&&w.opacity(ax,ay)>.65))return;
      actors.push(student);
    }
    // Football and rugby drills on the far side, handball below the steps.
    // The same students leave their practice areas when a fight starts.
    for(let i=0;i<31;i++){
      let x,y,dir,moving=true;
      const track=practiceTime&&(i<9||i in apron||i>=27&&i<=29);
      const clock=track?practiceTime.clock:time;
      const phase=clock*(i<9 ? .62 : .37)+i*95;
      if(i<9){
        const field=i<4?site.courts.soccer:i<8?site.courts.rugby:site.courts.handball;
        x=(field.x+field.w*(.5+Math.sin(phase)*.33))*6;
        y=(field.y+field.h*(.19+(i%4)*.205))*4;
        dir=Math.cos(phase)<0?Math.PI:0;
      }else if(i<13){
        const along=time*.39+(i<11?0:2.6);
        x=(i<11?1871:1949)+i%2*33+Math.cos(along)*24;
        y=1821+Math.sin(along)*169+9*(i%2);
        dir=Math.cos(along)<0?-1.57:1.57;
      }else if(i<16){
        x=[1752,1791,1773][i-13];y=[1766,1773,1808][i-13];
        dir=[.4,2.46,-1.5][i-13];moving=false;
      }else if(i<19){
        x=838;y=1210+Math.sin(phase)*272;
        dir=Math.cos(phase)<0?-1.57:1.57;
      }else if(i<22){
        // Leave the landing and both side doors clear.
        [x,y,dir]=[[1468,1048,-.54],[1526,1056,-1.7],[1546,984,1.4]][i-19];
        moving=false;
      }else if(i>=27&&i<=29){
        [x,y,dir]=[[1405,803,.08],[1782,808,3.05],[1672,782,1.62]][i-27];
        moving=false;
      }else{
        x=324+(i-22)*251;
        y=874+Math.sin(phase)*37;
        dir=i%2?1.5:-1.5;moving=false;
      }
      pupil(x,y,dir,i,moving,clock*(i<9?11:6)+i,false,track);
    }
    pupil(1897,2147,2.98,0,false,0,true);
    // On the way past a wing the roof can hide a runner's legs for a few
    // frames. Draw the group underneath it instead of culling whole sprites.
    if(spectators.length){
      shadows(spectators);
      spectators.sort((a,b)=>a.y-b.y);
      for(const u of spectators)person(u);
    }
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
    for(const {x,y,variant,sport} of rivals){
      const p=pitch.plan({x,y}),[u,v]=project(p.x*6,p.y*4);
      if(visible(u,v))actors.push({x:u,y:v,dir:1.7,variant,sport,phase:0,rival:true});
    }
    if(!action?.player)actors.push(hero);
    function shadows(group){
      for(const u of group){
        u.kind=u.rival?'enemy':u===hero?'hero':u.teacher?'teacher':'student';
        u.year=u===hero||u.rival?profile.year:u.teacher?undefined:1+u.variant%6;
        u.height=album?48:sprite*(u===hero?70:u.rival?69:u.teacher?75:69+u.variant%3);
        const height=JohokuPeople.apparentHeight?.(u)??u.height;
        pupilShadow(u.x,u.y,height,u.moving,u.phase);
      }
    }
    shadows(actors);
    if(!album){
      for(const a of trip.fallen||[]){
        const dir=Math.atan2(Math.sin(a.dir)/58,Math.cos(a.dir)/72)+angle;
        JohokuPeople.draw(g,...place(a.x*6,a.y*4),{...a,height:a.height*sprite,dir});
      }
      if(!action?.player){
        g.save();g.translate(ax,ay);g.scale(sprite,sprite);marker(0,0,time);g.restore();
      }
      if(visible(carX,carY))actors.push({x:carX,y:carY,car:true});
    }
    actors.sort((a,b)=>a.y-b.y);
    for(const u of actors){
      if(u.car){
        // When peeking past the bonnet, keep the student's feet in sight.
        if(ay>u.y-92&&Math.abs(ax-u.x)<61)g.globalAlpha=.49;
        vehicle(u.x,u.y,profile);g.globalAlpha=1;continue;
      }
      person(u);
    }
    function person(u){
      const here=u===hero;
      if(u.rival){
        oval('#b72b193b',u.x,u.y,17.5*sprite,6.5*sprite);
        g.strokeStyle='#fa704f';g.lineWidth=1.6;g.stroke();
      }
      const training=u.kind==='student'&&(u.variant<9||u.variant>=27&&u.variant<=29);
      JohokuPeople.draw(g,u.x,u.y,{kind:u.kind,year:u.year,
        sport:u.rival?u.sport:training&&u.variant>=4&&u.variant<8?'rugby':'',
        coach:u.teacher?'turf':'',pose:u.teacher?'whistle':u.rival?'guard':'idle',
        height:u.height,dir:u.dir+(album?0:angle),
        moving:u.moving,phase:u.phase,t:time,variant:u.variant||0,outfit:here?profile.outfit:'standard',
        face:here?profile.face:undefined,bald:here&&profile.bald,hasBag:here?!profile.bag:!training&&!u.rival});
      if(u.teacher&&!album){
        g.save();g.translate(u.x,u.y-u.height-24);nameplate({name:'肉'});g.restore();
      }
    }
    if(album){
      for(const [spot,x,y] of albumSigns){
        g.save();g.translate(x,y);g.scale(albumScale,albumScale);
        nameplate(spot,false,false);g.restore();
      }
      g.restore();return;
    }
    g.restore();
    if(action)playOnField(cam,w,h,trip,profile,action,waypoint,time);
    // Amber light catches the dust moving through a cooler edge vignette.
    g.save();g.translate(w*.49,h*.48);g.scale(w,h);
    const shade=g.createRadialGradient(0,0,.12,0,0,.72);
    shade.addColorStop(0,'#10192100');shade.addColorStop(.55,'#141a210f');shade.addColorStop(1,'#0e12199c');
    box(shade,-.51,-.49,1.03,1.04);
    g.restore();
    wind(time,cam,w,h);
    if(action)return;
    marked=objective;
    for(const m of labels(trip,w,h,cam,rivals)){
      g.save();g.translate(m.x,m.y);g.scale(m.scale,m.scale);
      nameplate(m.spot,trip.near===m.spot||trip.goal?.id===m.spot.id,m.quest,m.arrow);
      g.restore();
    }
  }

  // The album shows the complete plan between the two roads. The artwork,
  // building footprints and units are shared with the live walk.
  const albumSigns=[
    ['junior',480,1230],['senior',2140,1350],['common',1170,1350],
    ['budo',275,710],['kendo',275,381],['basketball',699,386],['tennis',702,667],['hall',2240,1900],['field',1700,292],
    ['office',1410,1940],['gate',1824,2224],['clock',1690,1590],['passage',1596,1152]
  ].map(([id,x,y])=>[W.spots.find(s=>s.id===id),x,y]);
  const overview={
    width,height:2181,
    draw(ctx,trip,time,scale,charred=false,profile={}){
      ctx.save();ctx.translate(-74,-206);
      draw(ctx,width+148,height+267,trip,{outfit:'standard',charred,year:profile.year,place:profile.place},time,null,scale);
      ctx.restore();
    },
    point(trip,x,y,scale){
      for(const [s,u,v] of albumSigns){
        if(Math.abs(x-u)<=scale*(s.name.length*9+16)&&Math.abs(y+164-v)<=scale*18)return s;
      }
      const u=x/6,v=(y+164)/4;
      if(on(site.atrium,u,v)||on(site.steps,u,v))return trip.spots.find(s=>s.id==='passage');
      return trip.pick(u,v);
    }
  };
  globalThis.JohokuWalkArt={draw,point,overview,direction,pitch,artwork};
})();
