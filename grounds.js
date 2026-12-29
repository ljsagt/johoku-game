// Four quiet stops on the campus map. Keep the landmarks above the dialogue.
(() => {
  'use strict';
  const ink = '#14273a', paper = '#fff8df', skin = '#ffc08d';
  let g, seed, backdrop, lastKind;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function gradient(x, y, x2, y2, ...colors) {
    const fill = g.createLinearGradient(x, y, x2, y2);
    colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c));
    return fill;
  }
  function wash(y, bottom, ...colors) { return gradient(0, y, 0, bottom, ...colors); }
  function box(color, x, y, w, h) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function oval(color, x, y, rx, ry, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }
  function path(points) {
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  }
  function poly(color, ...points) {
    path(points);
    g.fillStyle = color;
    g.fill();
  }
  function line(color, width, ...points) {
    path(points);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  function sign(str, x, y, size, color, width, serif = false) {
    g.font = 'bold ' + size + 'px ' + (serif
      ? '"Hiragino Mincho ProN","Yu Mincho",serif'
      : '"Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(str, x, y, width);
  }
  function arm(color, x, y, elbow, lift, hand, reach) {
    line(ink, 12, x, y, elbow, lift, hand, reach);
    line(color, 8.6, x, y, elbow, lift, hand, reach);
    line('#8a9aab79', 2, x-2, y, elbow-2, lift, hand-2, reach);
    oval(ink, hand, reach, 5.7, 5.3);
    oval(skin, hand, reach, 4.4, 4);
  }

  // x,y is the crown. Different poses share a school jacket or a white shirt.
  function pupil(x, y, scale, side, pose, variant, t = 0) {
    g.save();
    g.translate(x,y);
    g.scale(scale*side,scale);
    const shirt = variant % 2 === 1, glasses = variant === 2;
    const coat = shirt ? '#fffcf2' : '#213248', shade = shirt ? '#abc6d1' : '#122035';
    const seated = pose === 'read' || pose === 'lunch';
    const shift = Math.sin(t * 2.5 + variant + x) * 1.2;
    if (pose !== 'meal') {
      oval('#13273852',3,118,27,4);
      for (const s of [-1,1]) {
        const knee = seated ? 16+s*8 : s*9;
        const foot = knee+(seated ? 3 : 0);
        line(ink,15,s*8,70,knee,89,foot,113);
        line('#283648',11,s*8,70,knee,89,foot,113);
        line('#506078',1.7,s*8-3,77,knee-3,89,foot-3,110);
        oval('#122134',foot+3,115,10,4.3);
        line('#abb9bc',1.6,foot-4,117,foot+11,117);
      }
    }
    arm(shade,12,44,18,55,seated?25:17,seated?60:68);
    poly(ink,-17,74,-16,45,-8,35,9,34,17,42,17,73);
    poly(coat,-15,72,-14,46,-8,37,7,36,15,43,15,71);
    poly(shade,-15,71,-12,49,-3,63,14,69,14,72);
    line(ink,1.2,5,39,7,71);
    for (const v of [48,57,66]) oval(shirt ? '#8fa1b3' : '#efbe59',6+(v-48)*.08,v,1.45,1.45);
    poly(ink,-10,32,10,32,12,42,3,45,-9,41);
    poly(shirt ? '#d9e8ed' : '#30445a',-8,33,8,33,10,40,4,43,-8,39);
    line(paper,1.3,-7,35,3,39,9,36);
    g.save();
    g.translate(0,shift);
    if (pose === 'meal' || seated) g.rotate(.12);
    oval(ink,0,18,17.3,18);
    oval(skin,2,20,14.8,14.6);
    oval('#e98967',8,27,3.2,1.25);
    oval(ink,-12,23,5.5,5.3);
    oval(skin,-12,23,4,3.9);
    oval('#e88d63',-12,23,1.8,1.9);
    oval(ink,-2,9,16,8);
    poly(ink,-16,24,-19,13,-15,9,-20,5,-10,6,-13,0,-3,2,7,-1,15,5,19,15,
      12,12,9,16,6,11,1,17,0,13,-7,21,-10,18,-12,25);
    if (variant === 3) poly(ink,-5,4,-12,-5,0,0,6,-4,5,4);
    if (variant === 1) poly(ink,-18,10,-15,2,-8,1,4,-2,14,1,18,9,15,6,9,2,-3,7);
    line('#465972',3,-12,10,-6,6,0,5);
    line('#465972',1.7,4,5,8,7);
    const blink = (t + x*.03) % 3.8 < .105;
    for (const eye of [3,13]) {
      if (glasses) {
        oval(ink,eye,21,5.2,4.5);
        oval('#ffe5c2',eye,21,4,3.1);
      }
      oval(ink,eye,21,1.6,blink ? .62 : 2.3);
      if (!blink) oval('#fff7e4',eye-.4,20,.52,.61);
      line('#67433a',1.2,eye-2,16,eye+1,15.7);
    }
    if (glasses) {
      line(ink,1.5,-10,19,-1,20);
      line(ink,1.5,7,20,9,20);
    }
    line('#873f36',1.5,7,29,10,30,12,28.5);
    g.restore();
    if (pose === 'read') {
      poly('#163955',5,55,19,58,33,54,31,68,16,72,3,67);
      poly(paper,5,54,19,57,33,53,32,56,18,60,5,57);
      line('#d7ae63',1,11,61,15,62);
      arm(coat,-11,45,-8,62,7,65);
    } else if (pose === 'lunch') {
      box(ink,1,55,31,14);
      box('#b1392e',2,58,29,9);
      box('#fff3d0',3,53,27,6);
      for(const i of [17,22,27]) oval(i===22 ? '#9c5a2f' : '#467643',i,54,3,3);
      oval('#c13930',9,55,2.6,2.6);
      arm(coat,-11,44,-9,63,4,65);
    } else if (pose === 'meal') {
      const up = 5*Math.sin(t*2.3+x);
      arm(coat,-12,45,-10,62,6,48+up);
      for (const d of [-1,1]) line('#ac7440',1.7,-3,42+up+d*2.4,24,59+up+d);
    } else if (pose === 'sip') {
      arm(coat,-12,44,-4,63,19,40+shift);
      line(ink,12,16,37+shift,23,51+shift);
      line('#f5f1da',9,16,37+shift,23,51+shift);
      line('#087c7a',10,18,41+shift,21,47+shift);
      line('#f4fbdd',5,14,32+shift,16,36+shift);
    } else if (pose === 'buy') {
      arm(coat,-12,45,1,61,32,48+shift);
      oval('#c1882c',34,44+shift,4.9,2.3);
      oval('#ffdb71',34,43+shift,4.4,1.7);
    } else arm(coat,-12,45,-17,56,-16,69);
    g.restore();
  }

  // The window strips converge with the two walls. Vertical frames get closer
  // together as they recede, and every pane has its own curtains and reflection.
  function wing(x, end, roof, top, foot, base, floors, bays, shade = false, glassHall = false) {
    const X = u => x + (end-x)*u;
    const Y = (u,v) => (roof+(top-roof)*u)*(1-v)+(foot+(base-foot)*u)*v;
    const band = (a,b,y,h,c) => poly(c, X(a),Y(a,y), X(b),Y(b,y), X(b),Y(b,y+h), X(a),Y(a,y+h));
    const concrete = gradient(x,roof,end,base,...(shade?['#c3c6c5','#8d9da7']:['#fff9e9','#b5bfc2']));
    band(0,1,0,1,concrete);
    band(0,1,0,.011,'#fff8e8');
    band(0,1,.011,.009,'#4b536362');
    for (let i=0; i<floors; i++) {
      const low = i === floors-1 && glassHall;
      const y = (i+.24)/floors, h = (low ? .74 : .52)/floors;
      band(0,1,y-.15/floors,.88/floors,glassHall ? '#ae795d' : shade ? '#c4bea7' : '#eee0bb');
      band(0,1,y-.022,h+.042,'#f8f7e9');
      band(0,1,y,h,shade ? '#314357' : '#536779');
      for (let j = 0; j < bays; j++) {
        const u = j/bays, v = (j+1)/bays;
        const a = u*.62 + u*u*.38, b = v*.62 + v*v*.38, w = b-a;
        const c = rand();
        const pane = gradient(X(a),Y(a,y),X(b),Y(b,y+h),
          ...(low ? ['#45606c','#739485','#283636'] : shade ?
          ['#2b435a','#6989a2','#bacfce'] : ['#415970','#82a9c0','#dae7db']));
        band(a,b,y,h,pane);
        if (c < .48 && !low) {
          const far = a+w*(c+.31);
          band(a,far,y+h*.23,h*.77,'#efe9cd9b');
          for (let q=a; q<far; q+=w*.13) band(q,q+w*.044,y+h*.24,h*.74,'#4567833d');
        }
        if(c > .42) poly('#f6f9fa34',X(a),Y(a,y+h),X(a+.52*w),Y(a+.52*w,y),
          X(a+.87*w),Y(a+.87*w,y),X(a+.35*w),Y(a+.35*w,y+h));
        if (c>.63) band(a+w*.19,a+w*.72,y+.025,.006,'#fff9cdcc');
        band(a, a+w*.071,y,h,'#bac4c7');
        band(a, a+w*.026,y,h,'#fffcee');
        if (j%3===0) {
          band(a,a+w*.2,y-.23/floors,1/floors,concrete);
          band(a+w*.2,a+w*.25,y-.19/floors,.95/floors,'#44526146');
          oval('#596476a3',X(a+w*.09),Y(a,y-.084/floors),1,1);
        }
        if (!low && j%2) {
          oval('#5e6470',X(a+w*.5),Y(a,y-.08/floors),2.7,3.4);
          oval('#eff2ed',X(a+w*.48),Y(a,y-.094/floors),2.1,2.4);
        }
      }
      band(0,1,y,h*.08,'#24364874');
      band(0,1,y+h*.31,.009,'#d9e2df');
      band(0,1,y+h+.015,.012,'#22334777');
      band(0,1,y-.18/floors,.003,'#6270816b');
    }
    line('#5d6370',2,x,foot,end,base);
  }

  // Irregular bare limbs with a few remaining ochre leaves.
  function branch(x, y, length, angle, width, depth) {
    const dx = x+Math.sin(angle)*length, dy = y-Math.cos(angle)*length;
    const mx = (x+dx)/2+(rand()-.5)*length*.26;
    const my = (y+dy)/2+(rand()-.5)*length*.26;
    line('#382f31',width+1.4,x,y,mx,my,dx,dy);
    line('#695141',width,x,y,mx,my,dx,dy);
    if (depth>1) line('#a5805a',width*.24,x-width*.24,y,mx-width*.26,my,dx,dy);
    if (depth) {
      for (const side of [-1,1]) {
        branch(dx,dy,length*(.58+rand()*.26),angle+side*(.18+rand()*.5),width*.62,depth-1);
      }
      if (depth===3) branch(mx,my,length*.55,angle+(rand()-.5)*1.9,width*.38,depth-2);
    } else if (rand()<.53) {
      for (let i=0; i<5; i++) {
        oval(['#797446','#c99b53','#86603d'][i%3],dx+rand()*16-8,dy+rand()*14-7,4,1.8,rand()*3.1);
      }
    }
  }
  function hedge(x, y, w, h) {
    box('#2c4745',x,y,w,h);
    for (let i=0; i<w*h/20; i++) {
      const a = rand(), b = rand();
      oval(b < .27 ? '#899a55' : i%2 ? '#4b673e' : '#365944',
        x+a*w,y+b*h,rand()*6+2,2.7,rand()*3);
    }
  }
  function door(x, y) {
    box('#2633426b',x-6,y-33,106,123);
    box('#eee7d2',x-4,y-36,99,126);
    box(wash(y,y+90,'#203446','#657a7e','#2c4245'),x,y,91,89);
    for (const u of [0,18,45,72,90]) {
      box('#e0e2d9',x+u,y,2.5,89);
      box('#5a6469',x+u+2.5,y,.8,89);
    }
    for (const v of [15,79]) box('#e0e2d9',x,y+v,91,3);
    for (const u of [35,53]) line('#c1cfd5',2.5,x+u,y+43,x+u,y+57);
    // Both courtyard entrances have the same date set into a shallow gable.
    box('#cccac1',x-2,y-34,95,33);
    line('#8a8e90',1.2,x-2,y-8,x+16,y-8,x+16,y-16,x+45,y-30,x+75,y-16,x+75,y-8,x+93,y-8);
    sign('1989',x+45,y-10,14,'#434647',47);
  }

  function vendingMachine(x,y) {
    g.save();
    g.translate(x,y);
    poly('#25343c63',0,163,125,154,198,180,9,187);
    box('#243742',5,139,105,40);
    poly('#942d30',-12,12,0,0,0,171,-12,163);
    box(gradient(0,0,103,0,'#ede7d8','#fffef4','#d9dbcd'),0,0,112,170);
    box('#c23230',0,0,112,10);
    box('#f3694f',0,1,112,2);
    box('#687180',6,16,100,80);
    box(wash(18,95,'#edffff','#a8c5cc','#ebfdfa'),8,18,96,76);
    for (let row=0; row<3; row++) {
      const base = 36+row*25;
      for (let j=0; j<8; j++) {
        const x=14+j*12, h=12+(row+j)%2*4;
        const c = ['#dd352d','#faf2b6','#097e96','#335995','#68a04d','#efab38'][(j+row*2)%6];
        box('#adb1a7',x-3,base-h-1,6,h+1);
        box(c,x-4,base-h+1,8,h-1);
        box('#fffcf4c9',x-4,base-8,8,3);
        box('#fff9d493',x-3,base-h+2,1.6,h-3);
        oval('#174c59',x,base+4,3.2,1.6);
        oval('#7acdd4',x,base+3.7,1.9,1);
      }
      box('#20384e',8,base+7,96,2);
    }
    poly('#f5fffa47',12,78,33,18,55,18,28,95,12,95);
    box('#c02b2c',0,100,112,17);
    sign('つ め た い',36,108,11,paper,53);
    box('#294152',71,101,34,30);
    box('#060d1b',75,104,25,7);
    sign('100',88,108,7,'#ee8453',21);
    oval('#e7dabe',86,120,5,5);
    line(ink,2,86,117,86,123);
    box('#b2afa3',5,135,72,24);
    box('#102330',7,136,68,18);
    box('#365264',7,137,68,4);
    box('#7b8581',80,136,24,16);
    box('#213548',82,138,20,10);
    for(let i=0; i<3; i++) box('#a2a6a1',81,155+i*3,22,1);
    g.restore();
  }

  function juniorCourt() {
    box(wash(0,152,'#7dbada','#d9eff0','#fffadf'),0,0,960,600);
    // The central wing beyond the courtyard.
    wing(261,622,53,68,256,256,3,9,true);
    for (let x=302; x<619; x+=50) line('#84949a6e',1,x,53+(x-261)*.042,x,148);
    box('#344659',204,112,443,173);
    wing(211,649,100,107,283,284,2,10);
    box(wash(276,600,'#5d9458','#71ac69','#518365'),0,284,960,316);
    for(let i=0; i<4400; i++) {
      const x = rand()*960,y = 284+rand()*316;
      box(i%2 ? '#ecff9e30' : '#0d4d5936',x,y,1+rand()*3,rand()*1.6);
    }
    for(const v of [60,257,459,698,921]) line('#254b4542',1,470+(v-470)*.51,284,470+(v-470)*1.47,600);
    poly('#1c384f36',0,284,340,284,698,600,0,600);
    poly('#1f36574a',640,284,1000,284,960,600,837,600);
    wing(224,-8,71,-108,283,367,3,6,true);
    wing(620,970,66,-149,280,369,3,8);
    for (const s of [-1,1]) {
      const origin = s>0?638:212;
      poly('#b7bdbc',origin,282,origin+s*390,361,origin+s*390,372,origin,286);
      for(let i=0; i<13; i++) {
        const x=origin+s*i*31;
        box('#323e4e',x,284+i*6.8,4,1.8);
      }
    }
    door(294,193);
    // A rounded, glazed lobby below the upper walkway.
    const windows = [401,407,425,452,486,525,568,611,649,680];
    const bow = x => Math.sqrt(Math.max(0,1-((x-543)/144)**2));
    const upper = x => 196-14*bow(x), lower = x => 282+16*bow(x);
    const fascia = gradient(382,0,692,0,'#788993','#d9d7ca','#b8bdbd','#84929a');
    for (let i=1; i<windows.length; i++) {
      const x = windows[i-1], b = windows[i];
      const y=upper(x), yy=upper(b), bot=lower(x), end=lower(b);
      poly(fascia,x,y-28,b,yy-28,b,yy+3,x,y+3);
      line('#f8f5df',2,x,y-28,b,yy-28);
      line('#657483',1,x,y-37,b,yy-37);
      line('#657483',1.3,x,y-37,x,y-28);
      line('#454f6375',1,x,y-26,x,y);
      oval('#7f8a91',x+4,y-13,1.1,1.2);
      poly(wash(188,298,'#273b4b','#546e76','#7d9791','#384b4b'),x,y,b,yy,b,end,x,bot);
      if (i%2) poly('#edf8fd35',x,bot,b,yy+5,b,yy+42,x,bot+1);
      box('#263d44ad',x+1,250,b-x-1,bot-250);
      if (b-x>16) {
        if (i===4 || i===6) {
          pupil(x+15,228,.34,i===4?1:-1,'meal',i===4?3:2);
          box('#779c9b65',x,221,b-x,42);
        }
        box('#cec9a9',x+4,247,b-x-10,4);
        box('#fff9beaa',x+5,219,b-x-12,2.5);
        box('#48575e',x+7,252,3,bot-252);
        box('#90a5a7',b-10,252,2,bot-252);
      }
      line('#caccc5',3.7,x,y-1,x,bot);
      line('#eeeece',2.4,x,y+21,b,yy+21);
      line('#6e7371',4,x,bot,b,end);
      line('#dad4bf',1.8,x,bot-3,b,end-3);
    }
    line('#e4e4d3',4,680,168,680,284);
    for(let i=0; i<8; i++) {
      const x = 3+i*22;
      oval('#354740',x,235,37,85);
      oval('#607242',x-15,230,24,73);
      hedge(x-23,181,42,122);
    }
    poly('#1c374762',0,304,211,300,369,341,0,414);
    vendingMachine(123,146);
    box('#2b353a68',129,124,110,23);
    box('#fff2cc',125,122,110,21);
    sign('朝・昼休み・放課後',180,132,11,'#8c3728',101);
    box('#785338',53,191,54,49);
    box('#bf8950',56,193,49,43);
    box('#3e2b24',62,201,37,4);
    box('#faf3d6',58,212,45,15);
    sign('生徒の声',80,220,10,ink,41);
    for (const [x,y,c] of [[24,260,'#254d68'],[61,254,'#4c9bc4'],[98,248,'#afc4bc']]) {
      poly(c,x,y+20,x+34,y+19,x+32,y+78,x+4,y+78);
      box('#304a54',x-2,y+17,39,6);
      poly('#dbe2d7',x-2,y+17,x+6,y,x+32,y,x+37,y+17);
      oval('#162d43',x+17,y+9,11,5.5);
      box('#d7e2da',x+8,y+33,19,9);
      line('#19324265',2,x+4,y+77,x+32,y+77);
    }
    for (const [x,y,len,a] of [[-26,-31,83,1.96],[139,-30,47,2.36],[96,-35,102,1.72]]) {
      branch(x,y,len,a,10,4);
    }
    oval('#8e4426',161,324,6.2,2);
    oval('#ef9c58',161,323,6.2,1.7);
    for(let i=0;i<40;i++) {
      const x=rand()*360,y=343+rand()*222;
      oval('#294a4447',x,y,rand()*13+2,4,-.1);
    }
    for(const [x,y,w] of [[254,333,49],[710,326,52],[801,321,49]]) {
      poly('#183a4c59',x-13,y,x+14,y,x+w+30,y+12,x+w-13,y+16);
    }
    box(gradient(460,145,562,407,'#fffdb31a','#fff7cf00'),0,0,960,410);
  }

  function bench(x,y,k) {
    g.save();
    g.translate(x,y); g.scale(k,k);
    oval('#24304248',10,0,82,10);
    for(const s of [-1,1]) {
      line('#263948',6,53*s,-55,50*s,-29,49*s,-3);
      line('#485760',4,49*s,-28,54*s,-4);
    }
    for(const v of [-52,-42,-32]) {
      box('#5c3c2b',-65,v,130,10);
      box('#a27048',-64,v+1,128,6);
      box('#e3bb7a',-64,v,128,1.6);
      for(const s of [-1,1]) oval('#43332f',52*s,v+4,1.7,1.5);
    }
    for (let i=0; i<3; i++) {
      const size=64+i*3, v=-24+i*3;
      box('#5a382c',-size,v,2*size,7);
      box('#ce9c61',-size,v,2*size,2);
    }
    g.restore();
  }
  function umbrella(x,y,k) {
    g.save(); g.translate(x,y); g.scale(k,k);
    line('#394248',5,0,0,0,-100);
    line('#e9d397',1.5,-1,0,-1,-98);
    oval('#334637',0,-94,75,7);
    for (let j=0; j<6; j++) {
      const a=-79+j*26.5;
      poly(['#175453','#307165','#1b615b'][j%3],a,-94,0,-122,a+27,-94,a+14,-89);
      line('#a8b97d',.8,a,-94,0,-122);
    }
    oval('#223e36',0,-122,3.8,3.8);
    g.restore();
  }

  function seniorCourt() {
    box(wash(0,142,'#8bc8e0','#d7eced','#ffe8b6'),0,0,960,600);
    wing(300,674,66,57,254,253,3,10);
    door(324,166);
    const vanish=484;
    box(wash(252,600,'#efdfbc','#c9b49a','#897e77'),0,253,960,347);
    for(let y=253,row=0; y<600; row++) {
      const w = 18 + (y-253)*.29, h = w*.34;
      const first = Math.floor(-vanish/w)-1;
      for(let j=first; j<2-first; j++) {
        const x = vanish + w*(j+(row%2)*.5);
        const next = x+(x-vanish)*h/(y-191);
        poly(rand()<.5 ? '#734b4533' : '#fff5d02a',x,y,x+w,y,next+w*1.1,y+h,next,y+h);
        line('#714c3f63',w*.02,x,y,next,y+h);
        line('#fff3cc9c',w*.018,x+w*.023,y,next+w*.023,y+h);
      }
      line('#6f535951',w*.024,0,y,960,y);
      line('#fff1cc72',w*.02,0,y+1,960,y+1);
      y+=h;
    }
    poly('#122d4e35',0,253,374,253,138,600,0,600);
    poly('#24354468',649,252,960,252,960,600,831,600);
    wing(314,-10,61,-157,250,344,3,9);
    wing(652,968,49,-135,252,357,3,8,true,true);
    for (const s of [-1,1]) {
      const a=s>0?650:314, b=s>0?960:0;
      line('#d4d2bb',5,a,251,b,350);
      line('#484e54',2,a,256,b,358);
    }
    // Shrubs along the tall windows of the right wing.
    for (let j=0; j<9; j++) {
      const x=632+j*39, y=253+j*12;
      hedge(x,y-17-j*3.6,38,21+j*3.8);
      line('#6a6656',10,x-2,y+3,x+38,y+15);
      line('#c5c2a2',2.6,x-2,y-1,x+38,y+11);
    }
    g.save();g.translate(150,190);g.scale(.57,.57);vendingMachine(0,0);g.restore();
    for(const [x,y,k] of [[269,285,.89],[692,283,.81]]) {
      umbrella(x,y,k);
      bench(x,y,k*.83);
    }
    bench(84,351,1.22);
    bench(859,363,1.22);

    // Long shadows and the raised circular tree bed, with radial stone joints.
    poly('#25324b44',451,301,550,300,855,600,642,600);
    for (let j=0; j<14; j++) {
      const x=546+rand()*174,y=329+(x-546)*1.39;
      const side=j%2?-1:1, dx=x+side*(58+rand()*122);
      line('#1c294534',4+rand()*4,x,y,(dx+x)/2,y+54,dx,y+96);
      for (let i=0;i<5;i++) oval('#26365036',dx+rand()*32,y+77+rand()*28,8,3,.45);
    }
    oval('#162c454a',511,332,174,32);
    oval('#4b4b4a',491,324,134,27);
    box('#7c7462',357,300,268,24);
    oval('#817e6a',491,319,134,25);
    for(let i=0;i<=16;i++) {
      const a=i*Math.PI/16, x=491+134*Math.cos(a), y=299+25*Math.sin(a);
      line('#433f3aaa',1.3,x,y,x,y+20);
      line('#ede4c287',1.2,x+1.5,y,x+1.5,y+20);
    }
    oval('#574f49',491,302,136,25);
    oval('#d2c9aa',491,298,136,25);
    oval('#4a4031',491,298,116,20);
    for(let j=0;j<260;j++) {
      const a=rand()*Math.PI*2, b=Math.sqrt(rand());
      oval(['#715530','#ac8a4d','#56663d','#967451'][j%4],
        491+111*b*Math.cos(a),298+19*b*Math.sin(a),3.5,1.4,rand()*.55);
    }
    branch(478,178,77,-.68,20,5);
    branch(509,173,78,.81,18,5);
    branch(492,150,84,-.02,23,4);
    branch(483,135,68,-1.11,12,4);
    branch(511,120,83,1.2,13,4);
    const bark=gradient(449,0,534,0,'#68432c','#a68154','#71513a','#493e34','#3e332d');
    poly(bark,426,304,460,286,472,238,471,195,466,175,478,174,485,180,484,155,498,152,
      499,174,514,162,518,177,508,212,515,265,522,285,557,303,510,297,488,310,468,299);
    for (let j=0;j<19;j++) {
      const x=469+rand()*42;
      line(j%2 ? '#3329328f' : '#cba56b8c',1+rand()*2,x+(x-489)*.9,299,x,270,
        x+(rand()-.5)*10,238,x+rand()*6,202,x+rand()*9-6,173+rand()*18);
    }
    oval('#2e262774',490,220,6,13,.36);
    oval('#ab896e',491,219,2.6,8,.36);
    bench(489,373,1.22);
    for(let i=0;i<95;i++) {
      const x=rand()*958, y=349+rand()*252;
      oval('#65483388',x,y+1,4.6,1.9,x);
      oval(i%2 ? '#ac873d' : '#826142',x,y,4.6,1.6,x);
    }
  }

  function parquet() {
    box(wash(205,600,'#a88a61','#d9a863','#a67042'),0,205,960,395);
    for (let y=205, row=0; y<600; row++) {
      const w=(y-160)*.44, h=w*.32;
      for (let n=-Math.ceil(612/w)-1; n<364/w+2; n++) {
        const x=612+n*w;
        const base = x+n*h*.44;
        const v = (row+n)%2 === 0;
        const tile = (a,b,c,d,color) => {
          const x1=x+(base-x)*b, x2=x+(base-x)*d;
          const w1=w+h*.44*b, w2=w+h*.44*d;
          poly(color,x1+a*w1,y+h*b,x1+c*w1,y+h*b,x2+c*w2,y+h*d,x2+a*w2,y+h*d);
        };
        for (let i=0;i<5;i++) {
          const shade = ['#fff0ba46','#f4b14e3d','#95592b48','#76522b2e'][Math.floor(rand()*4)];
          const a=i/5;
          if(v) {
            tile(a,0,a+.2,1,shade);
            tile(a,0,a+.011,1,'#6643334d');
          } else {
            tile(0,a,1,a+.2,shade);
            tile(0,a,1,a+.024,'#ffeec180');
          }
        }
        line('#6e482957',1,x,y,base,y+h);
      }
      line('#86542e7d',.8,0,y,960,y);
      y+=h;
    }
    // Small broken reflections across the varnished wood.
    for (const ox of [33,97,201,425,675,816]) {
      for(let i=0;i<215;i++) {
        const y=228+rand()*372, k=(y-160)/310;
        const x=ox+(ox-520)*k*.3+(rand()-.5)*55*k;
        box('#fffde64a',x,y,6+rand()*38*k,1+rand()*2*k);
      }
    }
  }
  function chair(x,y,k) {
    g.save();
    g.translate(x,y);
    g.scale(k,k);
    for(const i of [-1,1]) {
      line('#455059',3.9,17*i,0,13*i,-31,14*i,-48);
      line('#b9bfb3',1.6,17*i-1,0,13*i-1,-31,14*i-1,-48);
    }
    oval('#6d5335',0,-28,21,6);
    oval('#b7af69',0,-30,21,5);
    poly('#76512c',-20,-54,20,-54,18,-43,-18,-43);
    poly('#c58d45',-19,-54,19,-54,17,-46,-17,-46);
    line('#edca7e',2,-18,-53,18,-53);
    g.restore();
  }
  function table(x,y,k,chairs=true) {
    g.save();
    g.translate(x,y);
    g.scale(k,k);
    oval('#46393b50',8,82,132,12);
    for(const i of [-1,1]) {
      for(const j of [-1,1]) {
        const a=i*(92+j*7), b=j*11;
        line('#39434a',5.7,a,b,a,71+b);
        line('#dddcc9',2.2,a-.8,b,a-.8,68+b);
        line('#666663',3,a,b+21,a-i*18,b+9);
      }
    }
    poly('#483632',-121,12,121,12,120,25,-120,25);
    box('#af713a',-120,18,240,4);
    poly(gradient(-100,0,83,0,'#ecc179','#ffe4a0','#e4aa5a'),-104,-13,104,-13,122,16,-122,16);
    line('#f9deb0',1.5,-121,16,121,16);
    for(const i of [-1,1]) {
      line('#925d32',1,-105*i,-13,-122*i,16);
      for(let n=0;n<7;n++) {
        const l=4.5*n-12;
        line('#a974394a',1,14*i+n,l,86*i,l);
      }
      if(chairs) chair(i*62,99,1.13);
    }
    g.restore();
  }
  function beam(x,y,w,h,near) {
    const side = near ? 18:8;
    box(wash(y,y+h,'#9a9c70','#d4d598','#eee6b5'),x,y,w,h);
    box(wash(y+h*.56,y+h,'#82cec3','#53aaa2','#448c86'),x,y+h*.56,w,h*.44);
    poly('#112f3854',x+w-side,y,x+w,y,x+w,y+h-7,x+w-side,y+h);
    for(let i=0;i<6;i++) {
      const a=x+(w-side)*i/6;
      box('#dcf6d65d',a,y+h*.56,.8,h*.44);
    }
    for(let i=1;i<9;i++) box('#d1ead366',x,y+h*(.56+i*.048),w,1);
    box('#206488',x,y+h*.43,w,h*.123);
    box('#5598a4',x,y+h*.43,w-side,h*.11);
    box('#174e71',x+3,y+h*.434,w-side-6,h*.102);
    if (near) sign('食 堂',x+(w-side)/2,y+h*.482,19,paper,w-side-10,true);
    else {
      oval('#e4f5dc',x+w*.4,y+h*.483,w*.16,w*.16);
      line('#518491',2,x+w*.34,y+h*.48,x+w*.45,y+h*.48);
    }
    box('#303d3f',x,y+h-4,w-2,5);
  }
  function canteen() {
    box(wash(0,242,'#cabc95','#e1ddb9','#8ba899'),0,0,960,600);
    parquet();
    // Window wall with waist-high mint panels and long, cool daylight.
    poly('#adca9c',0,39,431,116,431,206,0,324);
    const end = u => 429-429*(u*.44+u*u*.56);
    for(let i=0; i<13; i++) {
      const a=end(i/13), b=end((i+1)/13);
      const top=x=>70+x*.13, low=x=>249-x*.133;
      poly(wash(top(b),low(b),'#b0deec','#faf8dd','#94c4b1'),a,top(a),b,top(b),b,low(b),a,low(a));
      line('#677f84',3,a,top(a),a,low(a));
      line('#fffbe8',2,a-2,top(a),a-2,low(a));
      poly('#fffff066',a,top(a),b,low(b),b+5,low(b),a,top(a)+24);
      if(i%3===0) {
        box('#a5caba',a-7,top(a),8,low(a)-top(a)+14);
        box('#e4f6ca',a-9,top(a),3,low(a)-top(a)+14);
      }
    }
    line('#537577',3,0,251,429,195);
    line('#fffbe9',2.4,0,156,429,156);
    line('#5d654f',6,0,324,434,206);
    box('#89997f',420,124,540,84);
    box('#514e43',482,156,481,44);
    box('#f8edcb',488,154,475,5);
    box('#d8dbc6',482,186,480,27);
    for (let i=0; i<14; i++) {
      const x=492+i*34;
      box('#f3edd4',x,139,28,16);
      box(i%4 ? '#316374' : '#bd4c37',x+2,142,23,4);
      box('#a67c57',x+5,150,12,2);
      box('#aabfb7',x+3,168+4*(i%3),23,14);
      box('#475552',x+5,172+4*(i%3),18,5);
      box('#7b827d',x+19,187,2,24);
    }
    box('#465850',482,185,478,3);
    for(const x of [507,581,786,878]) pupil(x,170,.34,1,'talk',x%4);
    // Perspective ceiling grid and fluorescent strips between the green beams.
    poly(wash(0,138,'#d2c8ac','#eee6ce','#c8c395'),0,0,960,0,960,111,617,137,423,120,0,44);
    for(let x=-815; x<1980; x+=162) {
      const y=x<0?57:105;
      line('#957d5d57',1,x,0,615+(x-615)*.29,y+19);
    }
    for(const y of [14,45,69,88,101,111,119]) line('#7268543d',1,0,y-32,605,y+7,960,y-6);
    for(const [y,h] of [[117,11],[95,12],[60,16],[17,24]]) {
      box('#abc182',0,y,960,h);
      box('#879e66',0,y+h-3,960,5);
      box('#657a51',0,y+h+2,960,3);
      box('#dcdf9b',0,y,960,1.7);
      const length = h*7;
      for(let x=33; x<960; x+=length*1.75) {
        box('#dbe5bb',x,y+h+6,length,2);
        box('#fffbea',x,y+h+4,length,3);
      }
    }
    const glow = wash(0,77,'#fcf4bf00','#fff9db5c','#fffbd500');
    poly(glow,213,22,923,-43,955,27,213,92);
    line('#857e61',18,235,49,879,-10);
    line('#fff6d7',16,235,47,879,-12);
    line('#ffffff',10,235,47,879,-12);
    for(const [x,y,w,h] of [[455,125,27,104],[573,123,21,97],[737,121,29,110]]) beam(x,y,w,h);
    for (let n=0;n<3;n++) {
      const k=.35+n*.19, y=211+n*25;
      for(let x=275-n*158; x<1000; x+=k*279) {
        if (x>565&&x<705) continue;
        if(x<592||n===2) {
          pupil(x-53*k,y-67*k,.88*k,1,'meal',n);
          if(n!==1 && Math.abs(x+51*k-374)>58) pupil(x+51*k,y-65*k,.85*k,-1,'meal',n+1);
        }
        table(x,y,k);
      }
    }
    beam(324,91,46,185);
    beam(810,91,46,188);
    beam(127,35,82,308,true);
    poly('#e5fff221',0,233,116,212,449,401,0,431);
    table(66,325,1.02);
    table(842,303,1.1);
    table(883,442,1.64);
    table(162,479,1.88);
  }

  function lunch(t) {
    pupil(365,166,1.54,1,'meal',1,t);
    pupil(532,176,1.42,-1,'meal',2,t);
    table(447,279,1.6,false);
    for (const x of [353,541]) {
      oval('#64402f70',x,289,60,8);
      poly('#9e4b32',x-58,276,x+50,276,x+58,293,x-63,293);
      oval('#5e382c',x,285,45,5);
    }
    // A generous bowl of noodles and a lunch tray with rice and curry.
    oval('#e9e5d0',378,278,33,12);
    poly('#afc1bd',345,270,411,270,400,287,357,287);
    oval('#fff9dd',378,270,34,10);
    oval('#9d5325',378,270,30,7.5);
    for(let i=0; i<8; i++) {
      oval('#edbb53',359+i*5,269+i%2*2,6,1.6,.16*i);
      oval('#658039',354+i*6,269+3*Math.sin(i*1.7),2.5,1);
    }
    oval(paper,510,278,38,9);
    oval('#97441f',513,278,30,6);
    for(const x of [487,496,505]) oval('#fffbde',x,275,8,5);
    for(const x of [513,524,531]) box('#ee8a34',x,274,6,4);
    box('#ffffeb',310,251,21,31);
    poly('#ecf3e4',310,251,315,242,326,242,331,251);
    box('#2879a2',310,252,21,7);
    box('#2879a2',311,274,20,7);
    sign('牛乳',321,266,9,ink,19);
    for (const x of [573,593]) {
      box('#5ba8b1',x,259,16,22);
      oval('#d4fff5',x+8,259,8,2.3);
      line('#ebfff0',2,x+3,262,x+3,275);
    }
    for (let i=0;i<4;i++) {
      const v=(i*.28+t*.48)%1;
      const a=363+10*i+4*Math.sin(t*2+i);
      g.globalAlpha = (1-v)*.65;
      line('#fffdf2',2.7,a,261-v*29,a-3,256-v*29,a+2,247-v*29);
    }
    g.globalAlpha=1;
    for (const x of [355,539]) chair(x,422,1.76);
  }

  function walnut(x,y,w,h) {
    box(gradient(x,0,x+w,0,'#75462d','#a56838','#b87f43','#8f572e'),x,y,w,h);
    for(let v=0;v<h;v+=4) {
      const s=x+rand()*w*.55, a=y+v;
      line(rand()<.54?'#572a1e4c':'#ffe4ad39',1.4,s,a,s+w*.24,a-1,s+w*.45,a);
      if(v%112===0) {
        box('#593326a6',x,a,w,1.8);
        box('#ffc57d70',x,a+1.8,w,1.3);
      }
    }
    box('#341f2391',x+w-7,y,7,h);
    box('#f7c07473',x+2,y,2,h);
  }

  // A small stack of exercise books, each with a visible cloth spine.
  function notebooks(x, y, n) {
    for(let i=0;i<n;i++) {
      const a=x+Math.sin(i*3.8)*3,b=y-i*6.5;
      const c=['#16767f','#b44435','#483f69','#eda459'][i%4];
      box('#452e23',a,b,74,7.5);
      box(c,a,b,74,6.5);
      box('#eee1c7',a+8,b+.5,65,4.3);
      line('#aa967b',.75,a+18,b+2.7,a+73,b+2.7);
      poly(c,a,b,a+74,b,a+78,b-7,a+8,b-7);
      poly('#efe7d0',a+17,b-1,a+61,b-1,a+65,b-6,a+22,b-6);
    }
  }
  function penBox(x,y,c) {
    for(let j=0;j<11;j++) {
      const x1=x+3+j*3, x2=x1+(rand()-.5)*18,y2=y-15-rand()*22;
      line('#463b3c',4.4,x1,y+15,x2,y2);
      line(j%3?c:ink,3.5,x1,y+15,x2,y2);
      line('#f4e2cb',1.5,x2,y2+5,x2,y2+1);
    }
    box(gradient(x,0,x+36,0,'#5c7385','#c4d5ce','#729699'),x,y,36,33);
    box('#314759',x,y,36,3.4);
    box(paper,x+4,y+6,28,19);
    line(c,2.8,x+8,y+14,x+23,y+14);
    for(let j=0;j<4;j++) box('#3b465a48',x+6+j*7,y+27,4,5);
  }
  // Four samples hang behind the K312 service window, above the order forms.
  function uniformSample(x, label) {
    const shirt=label==='校章入りシャツ', knit=label==='指定セーター';
    const judo=label==='柔道着', kendo=label==='剣道着';
    const dark=knit||kendo;
    const rim=dark?'#111c31':'#647987', fold=dark?'#182b43':'#b6c5cb';
    const light=dark?'#49617e':'#fffffb';
    const cloth=dark?gradient(-34,0,35,0,fold,'#364d6b','#273d5b',fold):
      gradient(-36,0,34,0,fold,'#fffef8','#f6f6ee','#cdd9df');
    // Clip labels to the blind. The rail doubles as a row of hooks.
    g.save();g.translate(x,133);
    box('#31222c47',-53,-63,112,30);
    box('#fff8e1',-56,-66,112,30);
    box(dark?'#274460':'#a13c2f',-56,-66,112,3);
    for (const a of [-49,49]) oval('#b39972',a,-58,1.6,1.6);
    sign(label,0,-49,16,ink,101);
    line('#30292b',4,-6,-15,-5,-20,1,-23,6,-19,6,-13,0,-8,0,0);
    line('#d3dfdc',1.8,-6,-15,-5,-20,1,-23,6,-19,6,-13,0,-8,0,0);
    line('#573621',8,-38,17,0,-1,37,17);
    line('#e8b476',5,-38,16,0,-2,37,16);
    const cuff=kendo?67:shirt?56:99;
    for(const side of [-1,1]){
      g.save();g.scale(side,1);
      const edge=shirt||kendo?30:38;
      const sleeve=[24,11,40,14,47,24,56,cuff-3,edge,cuff+1,25,42];
      poly(cloth,...sleeve);line(rim,1.6,...sleeve);
      poly(fold,32,23,edge+7,cuff-4,edge,cuff,27,32);
      line(light,1.5,41,18,45,26,51,cuff-9);
      line(rim,1,edge,cuff-4,54,cuff-8);
      if(knit) {
        poly(fold,39,95,54,92,55,103,40,105);
        for(let n=41;n<55;n+=3) line(light,1,n,96,n+1,102);
      }
      g.restore();
    }
    const hem=knit?108:kendo?117:115;
    const body=[-34,14,-13,3,13,3,34,14,31,49,35,hem,0,hem+3,-35,hem,-31,49,-34,14];
    poly(cloth,...body);line(rim,1.6,...body);
    for (const side of [-1,1]) {
      poly(fold,side*33,hem-2,side*22,hem-1,side*29,65);
      line(light,1.2,side*26,19,side*30,46,side*24,69);
    }
    poly(rim,-15,4,-11,-4,11,-4,15,4,0,33);
    box('#dddecf',-6,1,12,4);
    if(shirt){
      line('#acb8bf',1.2,-2,13,-2,116);
      line('#fffffa',3,1,18,1,115);
      for(let y=26;y<=111;y+=16)oval(rim,1,y,1.3,1.3);
      for(const s of [-1,1]){
        poly('#fcffff',s*11,-4,s*18,7,s*10,23,0,14);
        line(rim,1.3,s*11,-4,s*18,7,s*10,23,0,14);
      }
      line('#8fa8b2',1.2,6,36,28,36,27,59,17,63,7,59,6,36);
      const crest=g.canvas?.ownerDocument?.getElementById('crest');
      if(crest?.naturalWidth){
        g.save();g.globalCompositeOperation='multiply';
        g.drawImage(crest,5,36,24,24);g.restore();
      }else sign('城北',17,49,9,ink,19,true);
    }else if(knit){
      for(let i=-28;i<30;i+=3) line('#92aaca30',1,i,23,i,96);
      line(rim,10,-16,4,0,36,16,4);
      line(light,3,-16,4,0,36,16,4);
      for(let y=49;y<95;y+=9) line('#ffffff15',1.8,-14,y,-11,y+3,-8,y);
      box(fold,-34,99,68,11);
      for(let i=-32;i<34;i+=3) line(light,1,i,100,i,108);
    }else{
      // Thick woven lapels, a knotted white belt and a pair of indigo ties.
      for(let i=-26;i<29;i+=4)for(let y=22;y<109;y+=5)
        line(judo?'#7989853b':'#7388a838',1.1,i,y,i+1.5,y+2);
      for(const s of [-1,1]){
        line(rim,13,s*12,1,-s*10,46,-s*28,70);
        line(judo?'#fdfcf2':'#253654',10,s*12,1,-s*10,46,-s*28,70);
        line(judo?'#d4d8d2':light,1.2,s*12,1,-s*10,46,-s*28,70);
      }
      if(judo){
        line(rim,15,-32,75,0,78,32,75);
        line('#faf8ea',11,-32,75,0,78,32,75);
        for(const s of [-1,1]){
          line(rim,11,0,78,s*15,90,s*19,103);
          line('#fffeef',8,0,78,s*15,90,s*19,103);
        }
        box(rim,-8,72,16,12);box('#f3f0dd',-7,73,14,9);
        box('#a53c31',22,107,9,4);
      }else{
        line(rim,5,-25,47,13,47,20,62);
        line('#6b849e',2,-25,46,13,46,20,61);
        line('#6b849e',2,13,46,21,41,26,45,13,46,9,63);
        for(const s of [-1,1])line(light,1.4,s*7,85,s*17,115,s*7,112);
        sign('城',24,90,9,'#d6b57c',10,true);
        sign('北',24,100,9,'#d6b57c',10,true);
      }
    }
    g.restore();
  }
  function counter() {
    box(wash(0,600,'#c3b9a5','#725449','#413037'),0,0,960,600);
    // The passage beyond the booth, with a partially open steel grille.
    poly('#433633',759,89,960,179,960,467,759,594);
    for(let x=815; x<960; x+=39) {
      box('#644733',x,180,31,279);
      box('#3e3032',x+8,199,3,260);
      box('#9e7152',x+37,184,2,277);
    }
    poly('#5c5d58',809,108,877,135,877,510,809,561);
    for(let i=0; i<30;i++) {
      const y=117+i*15;
      line('#202833',6,805,y,877,143+i*12.7);
      line('#bbafa087',1.3,806,y-2,877,141+i*12.7);
    }
    for(const x of [821,848,872]) box('#716c62',x,137,2,379);
    poly(wash(0,180,'#fff3da','#aaab9d'),0,0,960,0,960,164,745,70,0,62);
    for(let y=4;y<126;y+=7) for(let x=48; x<960; x+=8) {
      if(y>44 && x<731 || y>44+(x-730)*.44) continue;
      oval('#695c5344',x,y,.84,.84);
    }
    for(let i=0;i<6;i++) line('#7067598e',1.4,94+i*148,0,212+i*148,82);

    // Recessed shelves, folded sportswear and racks behind the service hatch.
    box(wash(74,296,'#e7d8b5','#ad9678'),166,40,541,320);
    box('#654633',184,87,384,190);
    for(let r=0;r<3;r++) {
      const y=120+54*r;
      box(wash(y-31,y+9,'#342c30','#a16b46'),194,y-34,362,51);
      for(let x=197; x<538;) {
        const w=15+rand()*21,h=27+rand()*14;
        const color=['#ae8c6d','#96694a','#c9b286','#655d4e'][Math.floor(rand()*4)];
        box(color,x,y+14-h,w,h);
        box('#f5e4bb',x+w*.16,y+14-h*.7,w*.68,9);
        box('#594c4b',x+w*.26,y+16-h*.7,w*.42,2);
        box('#d6c1aa',x,y+13-h,w,.9);
        x+=w+2;
      }
      box('#cea977',189,y+15,367,5);
      box('#4b3d31',191,y+20,365,3);
    }
    for(const x of [193,314,435,551]) box('#866348',x,92,5,163);
    box('#d8cdaf',567,75,138,183);
    box('#617475',573,138,121,94);
    for(let j=0;j<5;j++) {
      const y=222-j*16;
      box(['#6684a2','#c1d8d6','#263c53','#e2e0ce','#e8efea'][j],576,y-14,102,14);
      box('#fffffa69',578,y-14,96,2);
      line('#29354069',1.5,578,y-3,668,y-3);
      poly('#d4e7ea6e',586,y,601,y-12,607,y-12,594,y);
    }
    // Canvas blind, roller and pull chain below the fluorescent light.
    box('#60524b',161,31,556,17);
    box('#fffbd9',181,47,502,5);
    box(wash(46,112,'#b4ab92','#e6e1cf','#fffbe7','#d4cfbc'),162,49,541,61);
    for(let x=167;x<690;x+=4) box('#7c746a19',x,52,.7,56);
    box('#8a796a',163,109,537,4);
    box('#eee1cd',163,109,537,1);
    box('#37312747',161,113,549,5);
    for(let y=45;y<217;y+=4) oval('#fff9d9',685,y,1.5,1.5);
    box('#606061',682,213,6,18);
    box('#241e2c60',185,117,500,159);
    box('#5d4e46',182,111,501,7);
    box('#e9eeee',182,112,501,2);
    ['校章入りシャツ','指定セーター','柔道着','剣道着'].forEach((label,i)=>uniformSample(249+i*121,label));
    // Sliding trays on the counter.
    box(wash(280,600,'#afa381','#d7ccb0','#d0c2a0','#988b73'),159,289,555,311);
    for (const x of [197,357,520,671]) box('#555a53',x,327,3,273);
    poly('#f3efe1',163,276,699,276,742,319,151,319);
    for(let i=0;i<59;i++) {
      const x=179+rand()*523,y=283+rand()*29;
      line('#abab9061',1,x,y,x+rand()*20,y);
    }
    box('#4b3d36',150,315,595,13);
    box('#2a3139',150,317,596,6);
    box('#d9ddcc',150,315,595,2.3);
    box('#73644c78',150,328,592,13);
    notebooks(206,289,4);
    notebooks(250,297,3);
    // A creased paper bag and pen cups sit just below the samples.
    g.save();g.translate(87,77);g.scale(.75,.75);
    oval('#5848396f',360,304,45,6);
    poly('#ae9983',337,229,393,234,398,303,324,303);
    poly('#e4dbc7',328,233,381,230,397,241,396,304,383,298,326,299);
    poly('#fffcf1',327,232,381,232,383,301,325,303);
    poly('#fcf2df',323,229,383,229,386,239,324,241);
    line('#baa68f',1,325,241,385,239);
    line('#cdbba1',1,385,242,389,282,384,300);
    line('#ad5540',2,330,282,379,282);
    sign('城　北',354,271,14,'#8f4438',47,true);
    g.restore();
    g.save();g.translate(173,87);g.scale(.7,.7);
    penBox(545,253,'#af4037');
    penBox(582,253,'#1e6d86');
    penBox(620,253,'#f2b441');
    g.restore();
    box('#263f43',408,283,94,22);
    box('#286b65',410,280,90,18);
    box('#fff7df',416,285,79,15);
    sign('消しゴム',455,293,13,'#334b56',74);
    for(let i=0; i<6; i++) {
      const x=412+14*i;
      box('#ede9db',x,262,12,18);
      box(i%3?'#336182':'#bd493a',x,266,12,13);
      box('#f6f2da',x+1,269,10,2.6);
    }
    oval('#604635',610,301,54,9);
    oval('#1e7468',609,299,54,9);
    oval('#104b4e',609,299,47,6);
    for(const x of [585,603]) {
      oval('#7b5435',x,299,8,3);
      oval('#e7ad4f',x,298,7.5,2.4);
    }
    walnut(-18,0,204,600);
    walnut(695,45,123,555);
    poly('#403c38',0,480,810,480,960,408,960,600,0,600);
    poly(wash(492,600,'#7e7d76','#aba38a'),0,496,810,496,960,425,960,600,0,600);
    for(let n=-5;n<=5;n++) line('#5547437d',1.6,451+n*103,496,451+n*160,600);
    line('#514b428c',2,0,557,960,557);
    poly('#3924323e',266,495,631,495,709,587,292,600);
    poly('#643e29',181,0,698,32,698,48,181,14);
    line('#f0ca8f',3,181,2,703,34);
    line('#3b3339',5,180,14,702,46);
    line('#ddc598',2,183,16,700,47);
    // Square, close-grained timber plaque, with the room number on the wall above.
    box('#291f2366',49,143,113,113);
    box('#704025',42,135,112,112);
    box(wash(136,244,'#eed393','#cf9258','#f0bf74'),44,136,108,107);
    for(let j=0;j<38;j++) {
      const y=138+j*2.7;
      line(j%3?'#67311454':'#ffecb678',1.2,45,y,71,y+Math.sin(j*.5),102,y,151,y+Math.cos(j*.7));
    }
    sign('売 店',98,190,31,'#30241e',93);
    sign('K312',120,30,16,'#321f17',50);
    line('#60361c',2,0,28,180,44);
    line('#e9ac7066',1,0,30,180,46);
    box('#653c2e84',717,64,81,76);
    box('#fff8e6',715,60,81,76);
    line('#b94230',1.4,721,90,789,90);
    sign('制服のご注文',755,78,13,'#9a3025',71);
    sign('お直しも',755,105,13,ink,68);
    sign('承ります',755,122,13,ink,63);
    // Order slips and the two steel writing desks, tucked up to the hatch.
    for (const x of [237,426]) {
      for(const s of [21,152]) {
        line('#45484b',12,x+s,420,x+s,596);
        line('#a8a799',10,x+s,419,x+s,588);
        line('#dad5c3',2,x+s-3,423,x+s-3,589);
      }
      box('#4c4e4c',x+11,402,153,41);
      box(wash(406,440,'#57564d','#aaa594','#a29e8c'),x+13,405,149,36);
      box('#dedacf',x+31,417,32,14);
      sign('城北学園',x+47,425,7,'#545451',28);
      for(const a of [20,154]) oval('#666459',x+a,419,2,2.5);
      box('#794129',x,399,175,10);
      poly('#cf9456',x,401,x+10,379,x+167,379,x+175,401);
      line('#f3cc87',3,x+2,401,x+175,401);
      poly('#7549357a',x+27,396,x+32,382,x+111,382,x+109,396);
      poly('#fff5da',x+25,394,x+30,381,x+109,381,x+107,394);
      for(const y of [384,388,392])line('#938b6a',.8,x+36,y,x+101,y);
      line('#938b6a',.8,x+55,384,x+53,392);
      line('#58402d99',4,x+89,396,x+138,386);
      line('#263a4a',3,x+88,394,x+137,384);
      line('#fff9df',1.1,x+126,385,x+133,384);
    }
  }

  function paint(ctx, kind) {
    g = ctx;
    seed = 4528;
    g.save();
    g.lineJoin = g.lineCap = 'round';
    if (kind === 'junior') juniorCourt();
    if (kind === 'senior') seniorCourt();
    if (kind === 'canteen') canteen();
    if (kind === 'counter') counter();
    g.restore();
  }

  function draw(ctx, kind, time = 0) {
    if (!['junior','senior','canteen','counter'].includes(kind)) return;
    const doc = ctx.canvas?.ownerDocument;
    if (doc) {
      const k = Math.min(2, Math.max(1, Math.ceil(Math.abs(ctx.getTransform().a))));
      if (!backdrop || lastKind !== kind || backdrop.width !== k * 960) {
        backdrop = doc.createElement('canvas');
        backdrop.width = k * 960;
        backdrop.height = k * 600;
        const layer = backdrop.getContext('2d');
        layer.scale(k, k);
        paint(layer, kind);
        lastKind = kind;
      }
      ctx.drawImage(backdrop, 0, 0, 960, 600);
    } else paint(ctx, kind);
    g = ctx;
    g.save();
    g.lineJoin = g.lineCap = 'round';
    if (kind === 'junior') {
      pupil(268,205,1.08,-1,'buy',2,time);
      pupil(707,216,.92,1,'sip',3,time);
      pupil(795,211,.93,-1,'talk',0,time);
      for(let i=0; i<8; i++) oval(i===Math.floor(time*2)%8 ? '#ffffc0' : '#84ffff',137+i*12,186,1.75,1);
      const glint = 6*Math.max(0,Math.sin(time*2.1))**8;
      line('#ffffd9',1.7,158,322-glint,158,322+glint);
      line('#fff1ae',1.5,158-glint,322,158+glint,322);
    } else if (kind === 'senior') {
      pupil(246,199,.74,1,'talk',1,time);
      pupil(288,201,.72,-1,'talk',0,time);
      pupil(680,192,.77,-1,'read',2,time);
      pupil(446,220,1.26,1,'read',2,time);
      pupil(541,224,1.23,-1,'lunch',1,time);
      for (let i=0; i<4; i++) {
        const t = (time*.107+i*.27)%1;
        oval('#a97d38',228+i*163+23*Math.sin(t*12),96+243*t,4.7,1.8,t*17);
      }
    } else if (kind === 'canteen') lunch(time);
    else pupil(736,149,3.18,-1,'buy',2,time);
    g.restore();
  }
  window.JohokuGrounds = { draw };
})();
