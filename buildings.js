// Building layer for the campus walk. The caller owns the ground, gates and markers.
(() => {
  'use strict';
  const ink = '#1b3344', white = '#fff9e7', concrete = '#d5d5ce';
  let g, seed;

  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function box(x,y,w,h,color) {
    g.fillStyle = color;
    g.fillRect(x,y,w,h);
  }
  function border(x,y,w,h,color,width=1) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.strokeRect(x,y,w,h);
  }
  function wash(y,end,...colors) {
    const gradient = g.createLinearGradient(0,y,0,end);
    colors.forEach((c,i) => gradient.addColorStop(i/(colors.length-1),c));
    return gradient;
  }
  function path(p) {
    g.beginPath();
    g.moveTo(p[0],p[1]);
    for (let i=2;i<p.length;i+=2) g.lineTo(p[i],p[i+1]);
  }
  function poly(color,...p) {
    path(p);
    g.fillStyle = color;
    g.fill();
  }
  function line(color,width,...p) {
    path(p);
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  }
  function oval(x,y,rx,ry,color,angle=0) {
    g.beginPath();
    g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
    g.fillStyle = color;
    g.fill();
  }

  // Continuous transoms, drawn curtains, trees reflected near the base of the glass.
  function glass(x,y,w,h,count,dark=false) {
    const pitch = w/count;
    const blue = dark ? wash(y,y+h,'#192f42','#355466','#6c949b') :
      wash(y,y+h,'#456379','#88a9b7','#526978');
    const frame = dark ? '#93aaab' : '#eef1e7';
    box(x-1,y-1,w+2,h+2,ink);
    box(x,y,w,h,blue);
    for (let i=0;i<count;i++) {
      const left = x+i*pitch;
      const r = rand();
      if (!dark && r < .37) {
        box(left,y+h*.28,pitch,h*.72,'#eef0dc93');
        for (let j=1;j<pitch-1;j+=3.2) box(left+j,y+h*.28,1,h*.72,'#f8f5d58a');
      } else {
        if (r > .75) box(left,y,pitch,h,'#142b3e42');
        poly('#ffffff36',left+1,y+h,left+pitch*.61,y,left+pitch*.92,y,left+pitch*.3,y+h);
        poly('#253c413d',left,y+h,left,y+h*.8,left+pitch*.5,y+h*.68,left+pitch,y+h*.9,left+pitch,y+h);
      }
      box(left,y,1.6,h,frame);
    }
    box(x,y,w,2,'#11293a68');
    box(x,y+h*.27,w,1.4,frame);
    box(x,y+h,w,1.4,frame);
    box(x+w-1,y,1.4,h,frame);
  }

  function brick(x,y,w,h) {
    box(x,y,w,h,wash(y,y+h,'#92503d','#ad694d','#804432'));
    for (let j=0;j<h;j+=5) {
      box(x,y+j,w,1,'#f9dbac3b');
      for (let k=j%2?4:11;k<w-1;k+=13) {
        box(x+k,y+j,1,Math.min(5,h-j),'#4427225e');
        if (k>12 && j<h-5 && rand()<.35) box(x+k-12,y+j+1,12,3.8,'#48222622');
      }
    }
  }

  function wall(w,y,h,levels,bays,balcony=false) {
    box(0,y,w,h,'#455361');
    box(3,y,w-6,h-5,wash(y,y+h,'#c8c8bc','#f2eddb','#b5b7af'));
    const pitch = (w-14)/bays, row = (h-6)/levels;
    for (let j=0;j<levels;j++) {
      const top = y+j*row;
      box(6,top+1,w-12,row-2,j%2===0?'#ddceb6':'#d2cab8');
      for (let i=0;i<bays;i++) {
        const left = 7+i*pitch;
        box(left-1,top,7,row,'#e3e5df');
        box(left+5,top,2,row,'#989ea2');
        glass(left+8,top+6,pitch-13,Math.floor(row*.58),Math.max(3,Math.round(pitch/17)),j===levels-1);
        oval(left+pitch*.38,top+3,1.7,1.5,'#565751');
        oval(left+pitch*.38,top+2.2,1.5,.75,white);
      }
      box(3,top,w-6,2.5,white);
      box(4,top+2.5,w-8,2,'#2a343831');
      if (balcony && j<levels-1) {
        const x = 7+pitch*2, base = top + row;
        box(x,base-4,w-x-7,4,concrete);
        box(x,base,w-x-7,3,'#40515f6e');
        line('#3c505e',1.6,x,base-11,w-7,base-11);
        line('#fbf7e3',1.1,x,base-12,w-7,base-12);
        for (let a=x;a<w-7;a+=10) box(a,base-11,1.4,8,'#b7c3c3');
      }
    }
    box(0,y,w,5,'#768087');
    box(2,y,w-4,2,white);
    box(2,y+h-5,w-4,3,'#756e61');
  }

  function entrance(cx,base,w) {
    const x = cx-w/2, y = base-41;
    box(x-7,y-5,w+14,44,'#454c4b');
    glass(x,y,w,30,Math.round(w/16),true);
    for (const a of [x-5,x+w]) {
      box(a,y,6,31,'#eeece1');
      box(a+4,y,2,31,'#7a817f');
    }
    box(cx-2,y+6,4,24,'#c5cfcc');
    for (const d of [-5,5]) box(cx+d-1,y+17,2,8,white);
    box(x-10,y-9,w+20,11,'#3b4b54');
    box(x-10,y-9,w+20,6,'#8d9a9b');
    box(x-11,y-6,w+22,3,white);
    for (let j=0;j<3;j++) {
      box(x-7-j*3,y+29+j*4,w+14+j*6,4,'#8a8378');
      box(x-7-j*3,y+29+j*4,w+14+j*6,2.5,'#e9dfc9');
    }
  }

  // Flat concrete roofs. Raised fittings cast their shadows towards the lower right.
  function roof(w,h,tint='#a9b4b4') {
    box(0,0,w,h,ink);
    box(3,2,w-6,h-3,tint);
    for (let a=16;a<w-14;a+=29) {
      box(a,6,1.1,h-11,'#4c585f39');
      box(a+1,6,1.2,h-11,'#f3f7ea52');
    }
    for (let b=18;b<h-6;b+=48) box(5,b,w-10,1,'#3b474e36');
    for (let i=0;i<w*h/800;i++) {
      const x=9+rand()*(w-24),y=10+rand()*(h-20);
      box(x,y,1+rand()*6,1.8,i%2?'#42596524':'#ffffef42');
    }
    poly('#2e425349',5,6,w-6,6,w-6,17,18,17,18,h-7,5,h-7);
    border(4,4,w-8,h-8,'#727f84',6);
    border(4,3,w-8,h-8,'#ede8d8',4);
    border(7,6,w-14,h-14,'#ffffff8c',1.2);
  }

  function vent(x,y,n) {
    const w=n*30;
    poly('#233a4c53',x,y,x+w,y,x+w+10,y+12,x+w+10,y+38,x+10,y+38,x,y+28);
    line('#506168',4,x+w+10,y+3,x+w+10,y+25,x-6,y+25,x-6,y+6);
    line('#d1d6ce',2,x+w+9,y+3,x+w+9,y+24,x-6,y+24,x-6,y+6);
    box(x,y,w,30,'#677880');
    for (let i=0;i<n;i++) {
      const u=x+i*30;
      box(u+1,y+1,28,21,'#e5e4d6');
      box(u+1,y+22,28,7,'#8f999a');
      oval(u+15,y+11,10,8,'#425661');
      for (let j=0;j<6;j++) {
        const a=j*Math.PI/3;
        oval(u+15+Math.cos(a)*4.6,y+11+Math.sin(a)*3.8,4.6,1.8,'#859ba0',a);
      }
      oval(u+15,y+11,2.1,1.9,'#bed0ca');
      for(let j=0;j<5;j++) box(u+5+j*4,y+23,1.8,5,'#5c696b');
    }
  }

  function stairwell(x,y,w,h) {
    poly('#2a3b4f48',x,y,x+w,y,x+w+20,y+19,x+w+20,y+h+20,x+17,y+h+20,x,y+h);
    box(x,y,w,h,'#4b5c65');
    box(x+1,y+2,w-2,h-4,'#b9bbb3');
    box(x-2,y-2,w+4,h-22,'#e7e4d4');
    box(x+1,y+1,w-2,h-27,'#b9c6c5');
    for(let u=x+7;u<x+w-2;u+=11) box(u,y+1,1,h-27,'#869496');
    box(x,y+h-24,w,3,'#68747b');
    box(x+8,y+h-18,15,17,'#50656e');
    box(x+9,y+h-17,13,6,'#8aabad');
    if (w>51) glass(x+w-28,y+h-17,20,10,2,true);
  }

  function vending(x,y,accent) {
    box(x+4,y+4,22,40,'#2436425d');
    box(x,y,21,38,'#e3e0d6');
    box(x,y,21,5,accent);
    box(x+2,y+7,17,14,'#537078');
    for(let row=0;row<2;row++) for(let i=0;i<4;i++) {
      box(x+3+i*4,y+8+row*7,2.6,4.7,[white,'#f5bd4e',accent,'#90cfb0'][(i+row)%4]);
    }
    box(x+14,y+23,5,6,ink);
    box(x+3,y+31,14,4,'#2c424b');
  }

  function juniorCourt(w,h) {
    // Green courtyard and the rounded glazed bay at the end of the corridor.
    box(0,0,w,h,wash(90,h,'#426451','#6b9767','#89a977'));
    for(let i=0;i<375;i++) box(rand()*w,rand()*h,2,1,'#224f353f');
    wall(w,0,94,3,5);
    entrance(86,94,62);
    poly('#2a44545e',0,89,w,89,w,111,41,111,41,h,0,h);
    const cx=w*.67;
    oval(cx+4,101,73,18,'#16383b6e');
    for (let i=0;i<10;i++) {
      const a=i*Math.PI/10, b=(i+1)*Math.PI/10;
      const x=cx-66*Math.cos(a), end=cx-66*Math.cos(b);
      const y=61+Math.sin(a)*14;
      glass(x,y,end-x,32,1,true);
    }
    box(cx-66,54,132,14,'#7e8d90');
    oval(cx,68,66,13,'#adb2ab');
    oval(cx,55,68,16,'#eff0db');
    oval(cx,55,64,14,'#b0bcba');
    line('#758688',1.3,cx-50,53,cx+48,53);
    for(let i=0;i<7;i++) {
      const y=106+i*16;
      oval(17,y,15,14,'#354832');
      oval(14,y-4,12,12,'#597142');
      oval(11,y-7,8,7,'#88964f');
    }
    vending(35,111,'#b93930');
    vending(57,111,'#618690');
    for(let i=0;i<3;i++) {
      box(27+i*13,161,12,16,i?'#bfc9c4':'#385978');
      box(27+i*13,160,12,5,'#658699');
    }
  }

  function bench(x,y) {
    box(x+2,y+6,48,13,'#182e4054');
    box(x+3,y+4,4,12,ink);
    box(x+39,y+4,4,12,ink);
    box(x,y,46,11,'#573526');
    for(let i=0;i<3;i++) box(x,y+1+i*3.4,46,2.4,'#ac7651');
  }

  function seniorCourt(w,h) {
    // Stone paving and the raised circular tree bed, surrounded by benches.
    box(0,0,w,h,'#c2b199');
    for(let b=108;b<h;b+=10) {
      box(0,b,w,1,'#9f8b76');
      for(let a=(b%20?10:0);a<w;a+=21) box(a,b,1,10,'#ac9d87');
    }
    wall(w,0,115,4,8);
    entrance(w*.32,115,66);
    glass(w*.62,11,w*.22,99,7,true);
    for(let i=1;i<5;i++) box(w*.62,11+i*20,w*.22,2,white);
    poly('#2b3f5342',0,112,w,112,w,136,78,136,42,h,0,h);
    for (const x of [w*.26,w*.72]) {
      oval(x+18,176,36,12,'#25333953');
      box(x-2,125,4,45,ink);
      oval(x,132,35,11,'#264836');
      for (let k=0;k<8;k++) {
        const a=k*Math.PI/4, b=(k+1)*Math.PI/4;
        poly(k%2?'#27766b':'#335c57',x,118,x+35*Math.cos(a),130+10*Math.sin(a),x+35*Math.cos(b),130+10*Math.sin(b));
      }
      bench(x-21,168);
    }
    const x=w/2,y=h*.73;
    oval(x+18,y+9,107,40,'#192f3f42');
    for(let i=0;i<70;i++) {
      const a=i*2.4;
      oval(x+55+Math.cos(a)*85*rand(),y+28+Math.sin(a)*54*rand(),16,9,'#132d3912');
    }
    oval(x,y,85,39,'#636059');
    oval(x,y-7,85,38,'#e9e3cf');
    oval(x,y-8,76,32,'#705337');
    for(const d of [-1,1]) {
      bench(x+d*130-22,y-12);
      bench(x+d*182-22,y+18);
    }
    bench(x-23,y+18);
    poly('#433932',x-12,y-6,x-7,y-110,x+6,y-114,x+10,y-7);
    line('#896246',5,x-6,y-12,x-2,y-84);
    for(let i=0;i<13;i++) {
      const a=i*2.4, bx=x+Math.cos(a)*(48+rand()*44), by=y-104+Math.sin(a)*(25+rand()*25);
      const joint=x+(bx-x)*.54+rand()*11;
      line('#453832',4.7,x,y-42,joint,by+28,bx,by);
      line('#886844',2.1,x-4,y-47,joint-2,by+28,bx-3,by);
      for(let j=-1;j<=1;j++) {
        const ex=bx+j*19, ey=by-17-rand()*18;
        line('#54412d',1.8,bx,by,ex,ey);
        line('#54412d',1.1,ex,ey,ex+rand()*20-10,ey-13);
        for(let k=0;k<12;k++) oval(ex+rand()*34-17,ey+rand()*24-12,3+rand()*5,1.5+rand()*4,
          ['#627043','#465c3f','#849355','#ad944e'][Math.floor(rand()*4)],rand()*3);
      }
    }
  }

  function court(x,y,w,h,junior) {
    g.save();
    g.translate(x,y);
    border(0,0,w,h,'#e6e5d6',12);
    g.beginPath();
    g.rect(0,0,w,h);
    g.clip();
    if(junior) juniorCourt(w,h);
    else seniorCourt(w,h);
    // Only narrow returns are visible on the east and west elevations.
    for(let side=0;side<2;side++) {
      if(side) { g.translate(w,0); g.scale(-1,1); }
      poly(side?'#a1aaab':'#a8a294',0,0,16,39,16,h,0,h);
      for (let i=32;i<h-7;i+=28) {
        box(4,i,6,20,'#4b626e');
        box(7,i,1.5,20,'#ccd5cd');
      }
    }
    g.restore();
    border(x,y,w,h,'#52636c',2);
    line('#fbf7df',3,x-3,y+h+3,x+w+3,y+h+3,x+w+3,y-3);
  }

  function tower(x,base) {
    g.save();
    g.translate(x,base);
    poly('#223e5357',0,-178,72,-178,107,-151,103,-4,5,-4);
    box(-19,-161,94,160,'#eeeede');
    box(-19,-161,94,159,wash(-161,0,'#fffdf0','#e5e5df','#bdc7c9'));
    for(let i=1;i<=7;i++) box(-19,-162+i*22,93,1,'#7a888834');
    for(let i=1;i<6;i++) box(-19+i*16,-162,1,159,'#818e9033');
    poly('#b6c4c6',-58,0,-58,-160,-40,-189,-19,-160,-19,0);
    poly('#384353',-19,-160,-40,-189,56,-189,77,-160);
    line('#283846',2.2,-60,-159,-40,-190,56,-190,78,-159);
    for(let i=0;i<9;i++) line('#576470',1.1,-35+i*10,-187,-17+i*10,-162);
    line('#f5f5ea',2.2,-59,-159,-40,-188,-19,-159,76,-159);
    box(-41,-176,3,13,'#566470');
    box(-40,-214,1.6,25,'#707c84');
    oval(-39,-139,13.5,14.4,'#7a8187');
    oval(-39,-139,12.5,13.4,'#e8ebe1');
    for(let j=0;j<12;j++) oval(-39+10*Math.cos(j*.524),-139+11*Math.sin(j*.524),1,1,ink);
    line(ink,1.9,-46,-136,-39,-139,-39,-148);
    box(-46,-117,14,116,'#92583e');
    for(let i=0;i<4;i++) {
      box(-46,-114+i*29,14,12,'#294355');
      box(-46,-109+i*29,14,1.8,'#a3b8bd');
    }
    const crest=g.canvas?.ownerDocument?.getElementById('crest');
    if(crest?.complete && crest.naturalWidth) {
      g.save();
      g.globalCompositeOperation='multiply';
      g.drawImage(crest,3,-151,50,50);
      g.restore();
    } else {
      for(let j=0;j<8;j++) oval(28+13*Math.cos(j*.785),-126+15*Math.sin(j*.785),6,6,ink);
      oval(28,-126,8,9,ink);
    }
    g.font='bold 15px Georgia, serif';
    g.textAlign='center';
    g.fillStyle='#1e313d';
    g.fillText('J-Poku',28,-90,76);
    g.restore();
  }

  function classrooms(w,h,junior,door) {
    const edge=h-118;
    roof(w,edge,junior?'#91a6a4':'#aab6ba');
    for(const z of [edge-19,edge-14]) {
      line('#71858a',2.6,99,z,w-87,z);
      line('#dadecf',1.5,99,z-1.6,w-87,z-1.6);
    }
    for(let a=135;a<w-142;a+=55) box(a,edge-22,2.5,10,'#70828a');
    court(junior?76:97,junior?55:79,w-(junior?152:194),junior?215:314,junior);
    stairwell(20,21,junior?59:90,55);
    vent(w-154,17,4);
    vent(26,edge-54,3);
    vent(w-141,edge-56,3);
    for(let i=0;i<6;i++) {
      const u=w-50, v=77+i*32;
      box(u+5,v+5,26,18,'#2437443e');
      box(u,v,26,18,'#e5e3d5');
      glass(u+2,v+3,22,10,2);
    }
    wall(w,edge,118,4,junior?6:9,junior);
    entrance(door,h,junior?96:106);
    if (!junior) tower(261,h-2);
  }

  function common(w,h,door) {
    const edge=h-119;
    roof(w,edge,'#99a7a9');
    // The shared wing contains the gym: a high span of ribbed metal, with clerestories.
    box(37,48,w-60,335,'#5766756e');
    box(24,28,w-67,336,'#465d67');
    box(29,32,w-77,294,wash(32,326,'#dce4db','#b3c5c7','#859da5'));
    for(let x=35;x<w-48;x+=10) {
      box(x,32,1.5,294,'#657d8785');
      box(x+2,32,2,294,'#f9fbeb91');
    }
    for(let i=0;i<4;i++) {
      const top=64+66*i;
      box(58,top+6,w-140,23,'#33475377');
      box(53,top-3,w-140,24,'#d3dace');
      glass(55,top,w-145,15,24);
    }
    glass(37,330,w-96,26,25,true);
    for(let x=36;x<w-62;x+=70) box(x,327,4,34,concrete);
    box(27,324,w-70,4,white);
    stairwell(24,392,94,59);
    vent(w-173,404,4);
    vent(147,410,3);
    wall(w,edge,119,4,6);
    box(85,edge+59,w-173,29,'#8d5741');
    glass(90,edge+62,w-183,18,17);
    for(let i=0;i<16;i++) {
      const pitch=(w-180)/16, x=87+i*pitch;
      const top=edge+30+5*Math.sin(i/15*Math.PI);
      box(x,top-5,pitch+1,31,'#b7bdbb');
      box(x,top-5,pitch+1,2,white);
      glass(x+1,top,pitch-1,19,1);
    }
    entrance(door,h,103);
    vending(22,h-45,'#b94637');
    vending(45,h-45,'#468b9c');
  }

  function arts(w,h) {
    roof(w,h-98,'#b0a79b');
    stairwell(18,22,78,56);
    vent(w-142,23,4);
    for(let i=0;i<3;i++) {
      const y=103+i*43;
      box(38,y+3,w-62,33,'#46556257');
      box(31,y,w-62,26,'#f2e9cf');
      glass(34,y+2,w-68,20,12);
    }
    wall(w,h-98,98,3,4);
    for(let i=0;i<3;i++) box(w-56,h-94+i*31,32,28,'#a97c5f');
  }

  function gallery(x,y,w,h) {
    brick(x,y,w,h);
    const n=Math.floor(w/44), pitch=(w-12)/n;
    for(let i=0;i<n;i++) {
      const u=x+7+i*pitch;
      box(u,y+16,pitch-3,h-19,'#67372980');
      for (const v of [y+22,y+h-34]) {
        glass(u+4,v,pitch-10,23,3,true);
        box(u+2,v+24,pitch-6,2,'#c6aa85');
      }
      box(u+1,y+16,2,h-20,'#d18b62');
    }
    box(x,y,w,6,'#5e4033');
    box(x,y,w,2,white);
  }

  function auditorium(w,h,entry) {
    // The long western elevation is viewed from the main gate, to the left of the hall.
    const front=h-111;
    box(0,0,w,h,'#5e4038');
    gallery(0,front,w,h-front);
    g.save();
    g.transform(0,1,-.78,0,87,0);
    gallery(0,0,front,110);
    g.restore();
    const base=82;
    box(base,0,w-base,front,wash(0,front,'#e6e2d6','#fcf4df','#c3bcb0'));
    for(let x=base+7;x<w-3;x+=7) {
      box(x,1,1.6,front-1,'#a0a49e');
      box(x+1.6,1,1.7,front-1,'#fffceb');
    }
    box(base,front*.48,w-base,9,'#a8a9a4');
    box(base,front*.48,w-base,5,white);
    border(base+2,2,w-base-4,front-4,'#f9f4e3',3);
    box(base-4,0,6,front,'#7e827e');
    // Broad stair from the left path, with a low covered portico.
    box(0,entry-72,80,144,'#5b4038');
    for(let j=0;j<6;j++) {
      const y=entry-70+j*3;
      box(j*6,y,6,140-j*6,'#e5e0cf');
      box(j*6+4,y,2,140-j*6,'#a19688');
    }
    for(const d of [-54,45]) brick(27,entry+d,54,11);
    box(31,entry-58,53,116,'#773e31');
    box(31,entry-53,38,106,'#b66a4c');
    box(32,entry-46,40,92,'#402f32');
    for (let j=0;j<4;j++) {
      const y=entry-43+j*22;
      box(53,y,15,20,'#789298');
      box(57,y,2,20,'#d0d5be');
      box(51,y,2,20,'#274153');
    }
    box(30,entry-50,17,101,'#34424a');
    for (let j=0;j<9;j++) box(31,entry-47+j*11,14,1.5,'#65727b');
    box(28,entry-54,3,109,'#a49079');
    for(const d of [-56,56]) line('#535658',2.5,4,entry+d,38,entry+d*.83);
  }

  function trainingHall(w,h,archery) {
    const edge=h-(archery?76:98);
    const ridge=w*.47;
    box(0,0,w,h,ink);
    box(3,3,ridge-3,edge-3,archery?'#596e78':'#7e969b');
    box(ridge,3,w-ridge-3,edge-3,archery?'#3a505e':'#536c7a');
    for(let y=9;y<edge;y+=10) {
      line('#24394880',1.7,4,y,ridge,y-6,w-4,y);
      line('#d7e7df82',1.3,5,y+2,ridge,y-4,w-5,y+2);
    }
    box(ridge-6,1,13,edge,'#344653');
    box(ridge-5,1,8,edge,'#afc1c1');
    box(3,1,4,edge,'#d3d5ca');
    if (archery) {
      brick(2,edge,w-4,h-edge-2);
      box(10,edge+13,w-20,51,'#293844');
      for(let x=16;x<w-25;x+=30) {
        box(x,edge+14,4,48,'#976241');
        for(let j=0;j<5;j++) oval(x+16,edge+36,12-j*2,12-j*2,j%2?'#1b2a31':white);
      }
      box(1,edge-4,w-2,9,'#36444a');
    } else {
      for(let i=0;i<3;i++) {
        const y=48+i*103;
        box(43,y+8,w-71,36,'#1126384f');
        box(34,y,w-71,32,'#d1dacf');
        glass(38,y+3,w-79,20,12,true);
      }
      wall(w,edge,98,2,5);
      box(0,edge,w,8,'#465762');
      poly('#bdc6bf',7,edge+1,ridge,edge-25,w-6,edge+1);
      line('#344957',5,4,edge,ridge,edge-26,w-4,edge);
      for(let i=0;i<6;i++) box(ridge-23+i*8,edge-13,4,12,'#53636a');
      entrance(w/2,h,96);
    }
  }

  function walkway(x,y,w,h,vertical) {
    g.save();
    g.translate(x,y);
    if(vertical) {
      g.transform(0,1,-1,0,w,0);
      [w,h]=[h,w];
    }
    box(0,0,w,h,'#9da5a3');
    box(0,6,w,h-13,'#c8c4b6');
    for(let i=0;i<w;i+=21) box(i,9,1,h-18,'#6d7d7c83');
    for(let i=14;i<h-10;i+=20) box(0,i,w,1,'#67706e75');
    for(const a of [0,h-10]) {
      box(0,a,w,10,'#5f7078');
      box(0,a,w,4,'#e9ebdd');
      for(let u=3;u<w-5;u+=27) box(u,a,5,9,'#334857');
    }
    g.restore();
  }

  function administration(points) {
    // Map the roof to the oblique footprint, then project the brick elevations vertically.
    const [a,b,c,d]=points.map(([x,y])=>[x*6,y*4]);
    g.save();
    path([...a,...b,...c,...d]);
    g.closePath();
    g.clip();
    box(d[0],a[1],b[0]-d[0],c[1]-a[1],'#afac9c');
    g.save();
    g.transform((b[0]-a[0])/330,(b[1]-a[1])/330,(d[0]-a[0])/196,(d[1]-a[1])/196,...a);
    roof(330,196,'#a79d90');
    stairwell(60,22,71,56);
    vent(165,30,3);
    for(let i=0;i<2;i++) {
      const y=6+i*8;
      box(8,y,315,1.5,'#344955');
    }
    for(let x=12;x<325;x+=18) box(x,6,1.5,10,'#344955');
    g.restore();
    for(const [p,q,n] of [[d,c,7],[c,b,4]]) {
      const w=q[0]-p[0], height=76;
      g.save();
      g.transform(1,(q[1]-p[1])/w,0,1,p[0],p[1]-height);
      brick(0,0,w,height);
      box(0,0,w,3,'#623b31');
      box(0,3,w,2,'#d58a64');
      for(let j=0;j<n;j++) {
        if ((p===d && j===0) || (p===c && j===n-1)) continue;
        const x=(j+.5)*w/n-8;
        for(let row=0;row<2;row++) {
          const y=10+32*row;
          box(x-2,y-1,20,27,'#502f2a');
          glass(x,y,16,19,1,true);
          box(x,y+18,16,6,'#53706d');
          for(let i=1;i<4;i++) box(x+i*4,y+18,1,6,'#bcc8b856');
        }
      }
      if(p===c) box(0,0,w,height,'#2524383f');
      g.restore();
    }
    g.restore();
    line('#52382f',2,...a,...b,...c,...d,...a);
  }

  function draw(ctx,site) {
    g=ctx;
    seed=1941;
    g.save();
    g.lineJoin='round';
    g.lineCap='round';
    site.bridges.forEach(([x,y,w,h],i)=>walkway(x*6,y*4,w*6,h*4,i===1));
    for(const [name,r] of Object.entries(site.buildings)) {
      const x=r.x*6, y=r.y*4, w=r.w*6, h=r.h*4;
      g.save();
      g.translate(x,y);
      if(name==='junior') classrooms(w,h,true,w/2);
      if(name==='senior') classrooms(w,h,false,311*6-x);
      if(name==='common') common(w,h,209*6-x);
      if(name==='arts') arts(w,h);
      if(name==='budo'||name==='archery') trainingHall(w,h,name==='archery');
      if(name==='hall') auditorium(w,h,456*4-y);
      g.restore();
    }
    administration(site.office);
    g.restore();
  }

  // Outdoor architecture has real elevations. The floor plans remain the hit
  // geometry. Only the two sides facing the camera need windows and entrances.
  const heights = {junior:258,senior:283,common:240,arts:165,budo:162,hall:180,archery:112,office:133};

  function highWindow(x,y,w,h,sun) {
    const frames=Math.max(2,Math.round(w/23));
    const pitch=w/frames;
    box(x-2,y-1,w+4,h+3,'#2d2926');
    box(x,y,w,h,wash(y,y+h,'#283437','#3d5056',sun?'#667472':'#586664','#2a373c'));
    for(let i=0;i<frames;i++){
      const a=x+i*pitch,r=rand();
      if(r<.24){
        const u=r<.13?'#cbb79980':'#b6ad9870';
        box(a,y+h*.27,pitch,h*.73,u);
        for(let t=2;t<pitch;t+=3)box(a+t,y+h*.27,rand()*1.6,h*.7,'#28272345');
      } else if(r<.52){
        box(a,y,pitch,h,r<.34?'#1c242aba':'#29353786');
        box(a+3,y+h*.43,pitch-5,1.7,sun?'#fff3c384':'#cae3db4e');
        box(a+3,y+h*.43+2,pitch-5,2,'#fcdf945b');
      } else {
        poly('#bcd6d72c',a,y+h*.58,a+pitch*.4,y,a+pitch*.9,y,a+pitch*.23,y+h,a,y+h);
        for(let j=0;j<5;j++){
          const ht=rand()*h*.25;
          box(a+j*pitch/5,y+h-ht,pitch/5+1,ht,'#1b292c4b');
        }
      }
      box(a,y,2.8,h,'#131c1cc4');
      box(a,y,1.7,h,sun?'#dbc9a6':'#a9b7b0');
      if(r>.83)box(a+3,y+1,pitch-5,h-2,'#10202837');
    }
    box(x,y,w,h*.24,'#1d212c35');
    box(x,y,w,3.5,'#0d141bb0');
    box(x,y+h*.26,w,3,'#161b19');
    box(x,y+h*.25,w,1.5,sun?'#d8cfbc':'#bdc0af');
    box(x-3,y+h,w+6,5,'#3236378c');
    box(x-3,y+h,w+6,1.5,sun?'#eee4bf':'#babbaf');
  }
  function doors(center,width,sun,red) {
    const w=Math.min(143,width-23),x=center-w/2;
    box(x-12,-77,w+24,78,'#282b2a');
    box(x-7,-74,w+14,74,'#141d20');
    highWindow(x,-67,w,59,false);
    for(let i=0;i<5;i++){
      const u=x+w*i/4;
      box(u-2,-53,5,46,'#131c20');
      box(u-1,-53,2,46,'#81867a');
      if(i<4){
        box(u+2,-50,w/4-3,42,i===2?'#10191bda':'#1d2629a1');
        box(u+5,-22,w/4-10,12,'#2f3f3f');
        box(u+5,-21,w/4-10,1,'#68726d');
      }
    }
    for(const d of [-6,5]){
      box(center+d,-33,3,11,'#151b1d');
      box(center+d,-34,1.7,10,'#ddceaa');
    }
    for(const u of [x-11,x+w+3]){
      box(u,-72,9,70,sun?'#dccdab':'#908771');
      box(u+5,-72,4,70,'#4d504b');
      box(u,-14,9,14,'#64635a');
      box(u,-66,9,10,'#332e23');
      box(u+1,-66,7,7,'#f6d080');
      const lamp=g.createRadialGradient(u+4,-63,1,u+4,-63,30);
      lamp.addColorStop(0,'#ffde977f');lamp.addColorStop(1,'#ffb25200');
      box(u-26,-93,60,60,lamp);
    }
    for(let i=0;i<3;i++){
      box(x-12-i*3,-11+4*i,w+24+i*6,4,'#494139');
      box(x-12-i*3,-11+4*i,w+24+i*6,2.6,sun?'#d5c6ab':'#a39d88');
    }
    poly('#16212abc',x-9,-75,x+w+17,-75,x+w+26,-54,x+8,-54);
    const far=x+w+21;
    box(x-24,-81,w+45,10,red?'#593a29':'#52625c');
    box(x-24,-81,w+45,2.6,sun?'#e4cf9e':'#bbbba7');
    box(x-24,-74,w+45,1.5,'#202828');
    for(const u of [x-19,far-6])box(u,-78,2,6,'#393a2e');
    box(center-15,-67,30,4,'#b88549');
    box(center-12,-67,24,2,'#ffe39c');
  }

  function noticeBoard(x){
    box(x+5,-57,65,41,'#12171a75');
    box(x,-61,66,42,'#392c22');
    box(x+2,-58,62,37,'#4c5c4c');
    for(let i=0;i<6;i++){
      g.save();
      g.translate(x+6+i%3*18,-55+Math.floor(i/3)*16);g.rotate((rand()-.5)*.14);
      box(1,1,14,13,'#27201b');box(0,0,14,13,i%3?'#ccc1a3':'#ae997b');
      box(2,2,9,2,i===3?'#a4372a':'#625645');
      for(let j=0;j<3;j++)box(2,6+j*2,rand()*5+4,1,'#716655aa');
      g.restore();
    }
    box(x-3,-63,72,3,'#aa9d80');
    box(x,-61,66,3,'#201d1a99');
  }


  function elevation(name,w,h,door,sun) {
    const red=name==='hall'||name==='office'||name==='archery';
    const levels=red?2:name==='arts'?3:name==='budo'?2:4;
    const bays=Math.max(2,Math.round(w/(red?63:81)));
    const pitch=w/bays, row=(h-13)/levels;
    if(red) brick(0,-h,w,h);
    else box(0,-h,w,h,wash(-h,0,'#cdc4ad','#aaa590','#afa692','#736e62'));
    for(let j=0;j<levels;j++){
      const top=-h+5+j*row;
      const windowH=row*(red ? .57 : .60);
      const gap=red?pitch*.20:8;
      if(!red)box(2,top+1,w-4,row-3,wash(top,top+row,'#878579','#c6c4b3','#b4ad97'));
      for(let i=0;i<bays;i++){
        const a=i*pitch;
        if(name==='archery'&&j===1&&sun){
          box(a,top,pitch,row,'#181e1b');
          box(a,top,7,row,'#5f432b');
          box(a+7,top,2,row,'#ba8c50');
          box(a+9,top+row-5,pitch-9,5,'#876041');
        } else {
          highWindow(a+gap,top+8,pitch-2*gap,windowH,sun);
        }
        if(!red){
          box(a+1,top,7,row,'#cac9b9');
          box(a+1,top,1.8,row,'#e9e2c7');
          box(a+7,top,4,row,'#21282a40');
        } else{
          box(a+3,top,3,row,'#421a164d');
          box(a+1,top,1,row,'#dcad775e');
        }
        for(let k=0;k<6;k++){
          const u=a+rand()*pitch;
          box(u,top+row*.75,1+3*rand(),rand()*15,'#241b180e');
        }
      }
      box(0,top,w,6,'#23282a68');
      box(0,top,w,2,'#1c1e26a3');
      if(!red)box(0,top-3,w,3,sun?'#f3e5c3':'#ddd7c5');
      if(name==='junior' && j<levels-1){
        box(0,top+row-5,w,4,'#586560');
        box(0,top+row-6,w,2,'#f0dfba');
        for(let u=4;u<w;u+=13)box(u,top+row-19,1.5,13,'#e2dfc6');
        box(0,top+row-20,w,1.9,'#455459');
        box(1,top+row-21,w-2,.9,'#fff3d1');
      }
    }
    box(0,-h,w,6,'#35403e');
    box(0,-h,w,2.5,sun?'#ded5ba':'#bac3bd');
    for(let u=4;u<w-3;u+=pitch*3){
      box(u,-h+6,7,h-6,'#181f2358');
      box(u,-h+4,4,h-4,'#6c6d5f');
      box(u,-h+4,1.5,h-4,'#d9d0b2');
      for(let z=-h+37;z<0;z+=65)box(u-2,z,8,3,'#44453d');
    }
    box(0,-11,w,11,'#363633');
    box(1,-11,w-2,1,'#989481');
    box(0,-h,w,h,wash(-h,0,'#141e2b00','#17233323','#0f191f5e'));
    if(!sun)box(0,-h,w,h,'#14243251');
    if(door){
      doors(door,w,sun,red);
      if(door>200)noticeBoard(door-178);
      else if(name!=='senior')noticeBoard(door+111);
    }
    if(name==='common'&&door){
      g.save();g.translate(60,0);g.scale(1.66,1.66);
      vending(0,-38,'#98331a');vending(23,-38,'#435472');
      g.restore();
    }
    if(name==='senior'&&door){
      g.save();g.translate(282,0);g.scale(1.34,1.60);
      tower(0,0);g.restore();
    }
  }

  function roofDetail(name,w,h){
    const hall=name==='hall'||name==='budo'||name==='archery';
    roof(w,h,hall?'#8e8270':'#818883');
    if(name==='junior'||name==='senior'){
      const junior=name==='junior';
      court(w*.14,h*.12,w*.72,h*.63,junior);
      stairwell(20,21,59,55);vent(w-154,17,4);
      vent(26,h-54,3);vent(w-141,h-56,3);
    }else if(hall){
      const mid=w*.47;
      box(4,4,mid-4,h-8,'#888772');box(mid,4,w-mid-4,h-8,'#555c59');
      for(let v=10;v<h-14;v+=12){
        line('#35362e85',3,4,v,mid,v-8,w-4,v);
        line('#e6d7bba6',1.4,4,v-2,mid,v-10,w-4,v-2);
      }
      box(mid-6,3,8,h-6,'#b0aa94');box(mid+2,3,6,h-6,'#4b4f49');
    }else{
      stairwell(23,26,72,62);vent(w-138,22,3);
      for(let i=0;i<3;i++){
        const y=h*.4+i*h*.18;
        box(44,y+7,w-68,34,'#202b3057');
        box(37,y,w-68,26,'#bbb6a1');
        highWindow(40,y+3,w-75,17,true);
      }
    }
    box(0,0,w,h,'#25293126');
  }

  // Use the projected footprint, rather than a rectangular sprite, for tap and
  // cutaway tests. The visible near eave is a pair of linear segments.
  function boundsAt(foot,x){
    let high=Infinity,low=-Infinity;
    foot.forEach(([a,b],i)=>{
      const [u,v]=foot[(i+1)%foot.length];
      if(x<Math.min(a,u)||x>Math.max(a,u)||a===u)return;
      const y=b+(v-b)*(x-a)/(u-a);
      low=Math.max(low,y);high=Math.min(high,y);
    });
    return [high,low];
  }

  function volumes(doc,site,project,grain){
    const shapes={...site.buildings,office:{}};
    const volumes=[];
    seed=1941;
    for(const [name,rect] of Object.entries(shapes)){
      const h=heights[name];
      const {x,y,w:dx,h:dy}=rect;
      const corners=name==='office'?site.office:[[x,y],[x+dx,y],[x+dx,y+dy],[x,y+dy]];
      const foot=corners.map(([a,b])=>project(a*6,b*4));
      const left=Math.floor(Math.min(...foot.map(p=>p[0])))-2;
      const right=Math.ceil(Math.max(...foot.map(p=>p[0])))+2;
      const top=Math.floor(Math.min(...foot.map(p=>p[1])))-h-4;
      const bottom=Math.ceil(Math.max(...foot.map(p=>p[1])))+4;
      const surface=doc.createElement('canvas');
      surface.width=right-left;surface.height=bottom-top;
      g=surface.getContext('2d');
      g.lineJoin='round';g.lineCap='round';
      g.translate(-left,-top);
      // Use the school dimensions to measure the true width of a bay, then
      // project the roof and the two exterior walls from the same corner.
      const width=(a,b)=>Math.hypot((a[0]-b[0])*6,(a[1]-b[1])*6);
      const w=width(corners[1],corners[0]),depth=width(corners[3],corners[0])*2/3;
      const [a,b]=foot[0];
      g.save();
      g.transform((foot[1][0]-a)/w,(foot[1][1]-b)/w,(foot[3][0]-a)/depth,(foot[3][1]-b)/depth,a,b-h);
      roofDetail(name,w,depth);
      g.restore();
      for(let i=0;i<foot.length;i++){
        const j=(i+1)%foot.length;
        const [u,v]=foot[i], [l,m]=foot[j];
        if(u<=l)continue;
        const length=width(corners[i],corners[j]);
        g.save();
        g.transform((u-l)/length,(v-m)/length,0,1,l,m);
        const spot=JohokuWalk.spots.find(s=>s.id===name);
        let door=0;
        if(i===2&&['junior','senior','common','budo'].includes(name))door=(spot.x-x)*6;
        if(i===3&&name==='hall')door=(spot.y-y)*6;
        if(i===1&&name==='office')door=length*.5;
        elevation(name,length,h,door,i===3);
        g.restore();
      }
      g.globalCompositeOperation='source-atop';
      box(left,top,right-left,bottom-top,grain);
      g.globalCompositeOperation='source-over';
      volumes.push({
        name:name==='arts'?'common':name,surface,left,right,top,bottom,
        covers(x,y){
          const [hi,lo]=boundsAt(foot,x);
          return y>=hi-h && y<=lo;
        },
        opacity(x,y){
          const [hi,lo]=boundsAt(foot,x);
          const margin=Math.min(x-left,right-x,lo+6-y,y-hi+h+54);
          return 1-.88*Math.min(1,Math.max(0,margin/42));
        }
      });
    }
    return volumes.sort((a,b)=>a.bottom-b.bottom);
  }

  globalThis.JohokuBuildings={draw,volumes,heights};
})();
