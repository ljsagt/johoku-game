// Four quiet stops on the campus map. Keep the landmarks above the dialogue.
(() => {
  'use strict';
  const ink = '#151a20', paper = '#f8e9c9';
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
  function pool(color,x,y,w,h) {
    g.save();g.translate(x,y);g.scale(w,h);
    const light=g.createRadialGradient(0,0,0,0,0,1);
    light.addColorStop(0,color);light.addColorStop(1,color.slice(0,7)+'00');
    box(light,-1,-1,2,2);g.restore();
  }
  let grain, trees, mark, foliage;
  // The same dry bark and clipped shrubs appear on the walk outside. Isolate
  // one square at a time to keep the album's extra backing store small.
  function tree(tile,x,y,w,h,shadow=false) {
    if(!trees)return;
    if(!foliage){
      foliage=trees.ownerDocument.createElement('canvas');
      foliage.width=foliage.height=512;
    }
    const ctx=foliage.getContext('2d');
    const u=(tile%3)*512,v=tile<3?0:512;
    ctx.globalCompositeOperation='copy';
    ctx.drawImage(trees,u,v,512,512,0,0,512,512);
    ctx.globalCompositeOperation='destination-in';
    ctx.drawImage(trees,u,v,512,512,0,0,512,512);
    if(shadow) {
      ctx.globalCompositeOperation='source-in';
      ctx.fillStyle='#1420326f';ctx.fillRect(0,0,512,512);
    }
    g.drawImage(foliage,x-w*.49,y-h*(tile<4?.97:.89),w,h);
  }
  function patina() {
    if(!g.canvas?.ownerDocument)return;
    if(!grain){
      const doc=g.canvas.ownerDocument, speck=doc.createElement('canvas');
      grain=doc.createElement('canvas');grain.width=grain.height=384;
      speck.width=speck.height=192;
      const tile=speck.getContext('2d'),surface=grain.getContext('2d');
      const noise=tile.createImageData(192,192), pixels=noise.data;
      for(let j=0;j<pixels.length;j+=4){
        const light=rand()>.5;
        pixels[j]=light?255:20;pixels[j+1]=light?232:25;pixels[j+2]=light?193:28;
        pixels[j+3]=rand()*35;
      }
      tile.putImageData(noise,0,0);
      for(const [n,opacity] of [[1,.51],[2,.48],[6,.31],[24,.24],[48,.27]]){
        surface.globalAlpha=opacity;
        const size=Math.min(384,192*n);
        for(let i=0;i<384;i+=size)for(let j=0;j<384;j+=size)
          surface.drawImage(speck,0,0,size/n,size/n,i,j,size,size);
      }
    }
    box(g.createPattern(grain,'repeat'),0,0,960,600);
  }
  const contours = new Map();
  function shape(fill,d,stroke=ink,width=.74) {
    if (!contours.has(d)) contours.set(d,new Path2D(d));
    const p=contours.get(d);
    g.fillStyle=fill;g.fill(p);
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p);}
  }
  // The close-ups use the same high collar, brass buttons and long arms as
  // the outdoor pupils, with hands positioned for the book, coin or bowl.
  function face(variant,t) {
    const glasses=variant===2||variant===1, blink=(t+variant*.71)%3.8<.12;
    const skin=gradient(-5,4,10,-6,'#a45d3b','#d18a5a','#f0b67f','#f7cf9d');
    const hair=gradient(-7,-11,3,4,'#151413','#2a2b2c','#171a1d','#0b0d14');
    shape(skin,'M-8-5 Q-4-12 5-8 Q10-6 9 1 L10.2 4 9.4 4.8 Q10 10.5 5 10.4 Q-2 11-7 5Z','#5b3021');
    poly('#7c301f59',-4,2,-1,7,6,10,1,9.6,-4,7);
    poly('#74361e52',-6,-3,8,-5,8,1,4,-.1,-2,1);
    oval('#edaa7369',4,4.8,3,1.36);
    const styles=[
      'M-7 5 Q-11 1-10-5 Q-8-12-1-11 L-3-14 1-11 Q8-11 10-5 L10-2 5-2 5-3 2-2 -4-2 -5 0 -5 5Z',
      'M-7 5 Q-11-1-10-6 Q-8-11-2-11 Q8-13 10-5 L10-2 7-2 5-2 5-3 -4-2 -6 1 -5 5Z',
      'M-7 6 Q-10 3-10-5 Q-10-12 1-12 Q10-12 10-3 L11-2 7-2 5-2.3 3-2 2-2.7 1-2 -4-2 -5 4Z',
      'M-8 5 L-10-1 -9-6 -11-8 -7-7 -10-11 -5-9 Q-1-12 1-10 L6-11 6-10 11-6 10-3 6-4 5-3 1-3 -4-2 -5 4Z'
    ];
    shape(hair,styles[variant%4]);
    shape('#524b3b88','M-10-6 Q-7-11-2-11 Q-6-9-7-5 L-6-9Z',null);
    for(let j=0;j<5;j++){
      const x=j*2-8;
      line(j%2?'#ac997142':'#0a0c123d',.53,x-1,-4-Math.sin(j),x,-7,x+3,-10.2);
    }
    line('#b09f78',.55,-9,-6,-7,-9,-4,-10);
    line('#514d49',.47,2,-10.8,6,-9.3,8.6,-6.7);
    oval('#77422a',-5.7,2.7,2.5,3.5,-.3);
    oval('#dc935f',-5.6,2.7,1.94,2.95,-.3);
    line('#93472f',.62,-6.7,2,-5.8,1.1,-4.8,2.8,-5.3,4.1);
    for(const [x,r] of [[2.3,2.1],[7.7,1.15]]){
      oval('#77372147',x,1.5,r+.5,1.34);
      line('#3e261d',.72,x-r,-.28,x-.52,-.66,x+r,-.3);
      if(!blink){
        oval('#f6d3a1',x,1.79,r,.89);
        oval('#1c1411',x+.4,1.8,.78,.99);
        oval('#ffe5b9',x+.23,1.49,.22,.22);
      }
      line('#2b1a15',.56,x-r,1.66,x,blink?1.98:.86,x+r,1.45);
      if(glasses) {
        oval('#8fabb657',x,1.91,r+.76,variant===2?2.68:2.08);
        g.strokeStyle='#17191c';g.lineWidth=.69;g.stroke();
        line('#fbe9c9d4',.42,x-r*.73,1.97,x-.5,.41);
      }
    }
    if(glasses) {
      line('#262120',.6,-6,1,-.42,1.65);
      line('#262120',.58,5,1.3,6,1.35);
    }
    poly('#9f4d32',5.9,1.9,7.6,4.1,6.5,4.7,5.4,4.4);
    line('#ffdfa1',.51,6,2.2,6.7,4.1);
    line('#663021',.59,4.45,6.74,6.11,6.56,7.8,6.68);
    line('#f9bf83',.53,5.5,7.55,7.1,7.55);
  }
  function sleeve(a,b,u,v,w,cloth) {
    const length=Math.hypot(u-a,v-b);
    g.save();g.translate(a,b);g.rotate(Math.atan2(b-v,a-u)+Math.PI/2);
    const fill=gradient(-w,0,w,0,...cloth);
    g.beginPath();g.moveTo(-w,0);g.quadraticCurveTo(-w,-w*1.5,w,-w*.36);
    g.lineTo(w,length*.53);g.lineTo(w*.73,length);g.lineTo(-w*.86,length);g.closePath();
    g.fillStyle=fill;g.fill();g.strokeStyle=ink;g.lineWidth=.72;g.stroke();
    line(cloth[1],.56,-w*.86,0,-w*.63,length*.76,-w*.7,length-1.2);
    poly('#15191b49',-w*.79,length*.44,w*.82,length*.68,.6,length*.67);
    line(cloth[3],.61,-w*.67,length-2,w*.67,length-1);
    g.restore();
  }
  function arm(x,y,u,v,a,b,cloth) {
    sleeve(x,y,u,v,5.2,cloth);
    sleeve(u,v,a,b,4.4,cloth);
    oval('#58311e',a,b,3.95,3.1);
    oval(gradient(a,b-3,a,b+3,'#ffd29d','#cc8753','#985434'),a+.2,b-.15,3.51,2.75);
    line('#8b4b32',.48,a+1,b+1,a+2.7,b+.71);
    oval('#e6a36e',a-1,b-2,2.09,.97,-.24);
  }
  function pupil(x,y,scale,side,pose,variant,t=0) {
    g.save();g.translate(x,y);g.scale(scale*side,scale);
    const seated=pose==='read'||pose==='lunch',eating=pose==='meal';
    const shift=Math.sin(t*2.5+variant+x)*.59,shirt=variant%2===1;
    const wool=['#0c111a','#424c56','#19202b','#0b0e15'];
    const cloth=shirt?['#66665e','#fff4d8','#e3dfce','#a49f92']:wool;
    if(eating){
      pool('#171b2094',7,119,30,5);
      for(const s of [-1,1]) {
        sleeve(s*6,61,8+s*7,79,6.8,wool);
        sleeve(8+s*7,79,7+s*9,114,5.8,wool);
        oval('#141416',11+s*9,115,9.7,3.7);
      }
    }else{
      pool('#121619bf',6,118,31,5.3);
      if(!seated) {
        g.save();g.scale(side,1);
        poly('#171e2863',-8,119,13,117,76,133,83,132,96,137,89,140,69,137,58,139);
        g.restore();
      }
      for(const s of [1,-1]) {
        const knee=seated?18+s*8:s*8+2,foot=knee+(seated?2:s*2);
        const bend=seated?79:89;
        sleeve(s*6,61,knee,bend,7.2,wool);
        sleeve(knee,bend,foot,113,6.4,wool);
        line('#161922',1,knee-4,bend,knee+3,bend+3);
        g.save();g.translate(foot,113);
        shape(wash(-1,6,'#493a2e','#241d1b','#0e1014'),'M-5-.8 L4-1 7 2 Q14 2 12 5 L10 6 -5 6Z');
        line('#b5996a',.67,-4,.45,2,.35,6,2.3,10,2.7);
        line('#5e5951',.72,-4,5,11,5);
        g.restore();
      }
    }
    const reach=seated||eating;
    arm(8,31,15,45,reach?19:14,reach?54:63,cloth);
    const body=gradient(-14,30,13,39,...cloth);
    shape(body,'M-14 64 Q-12 44-15 32 L-12 27 -4 23 6 24 12 28 13 45 11 51 14 65 2 67 -14 65Z');
    poly('#1317254d',-12,47,0,51,-10,56,3,55,12,63,-12,65);
    line(cloth[1],.67,-12,28,-10,45,-12,62);
    line(cloth[3],.76,7,28,8,44,6,62);
    if(shirt) {
      line('#817b71',.57,-5,40,1,41,3,45,-5,45,-5,40);
      line('#f2f1e0',.62,-4,41,1,42);
      box('#191917',-13,62,26,3);box('#b8a583',4,62,5,2.4);
    }
    for(let i=0;i<5;i++) {
      const a=6+i*.22,b=33+i*6.76;
      oval(shirt?'#938a7a':'#694522',a,b,1.24,1.2);
      oval(shirt?'#fff9e4':'#d2a248',a-.1,b-.29,.87,.83);
      oval('#fff3c6',a-.29,b-.51,.32,.32);
    }
    box('#9a5235',-4,16,10,10);
    shape(cloth[2],'M-7 19 L4 22 8 20 9 26 6 29 -6 25Z');
    line('#fff2cb',.83,-6,20,4,23,8,21);
    if(shirt)poly('#f8edd4',-8,21,4,25,9,22,10,29,6,26,3,31);
    g.save();g.translate(reach?4:1,11.7+shift);
    g.rotate(reach?.135+shift*.015:shift*.009);
    face(variant,t+x*.29);
    g.restore();
    if(pose==='read'){
      poly('#263f4b',1,46,14,50,30,45,29,58,13,62,0,57);
      poly('#68533c',0,45,14,48,30,44,30,47,14,51,1,48);
      poly(paper,1,45,14,48,29,44,29,46,14,50,2,47);
      line('#ba8749',.67,6,50,12,52);
      arm(-10,31,-8,50,6,56,cloth);
    }else if(pose==='lunch'){
      box('#4d211b',0,48,31,10);box('#982f24',1,50,29,6);
      oval(paper,15,48,15,3.4);
      for(const i of [17,21,25])oval(i===21?'#97431e':'#587536',i,47,2.9,2.4);
      oval('#ad3021',9,47,2.8,2.2);
      arm(-10,31,-9,52,5,55,cloth);
    }else if(eating){
      // Tip the chopsticks down into the bowl, lift them to the mouth.
      const low=.5+.5*Math.sin(t*2.3+x),a=12-low*5,b=32+low*17;
      for(const d of [-1,1]){
        line('#624224',1.52,a-5,b+5-12*low+d,10+low*6,18+low*51+d*.25);
        line('#e3bd7c',.88,a-5,b+5-12*low+d,10+low*6,18+low*51+d*.25);
      }
      arm(-10,30,-6,46+6*low,a,b,cloth);
    }else if(pose==='sip'){
      arm(-10,31,-4,47,16,30+shift,cloth);
      line('#283331',8.2,13,25+shift,22,37+shift);
      line('#c0c9b7',6.4,13,25+shift,22,37+shift);
      line('#2b5d55',6.7,16,29+shift,19,33+shift);
      line('#ece8d0',3.4,10,20+shift,13,24+shift);
    }else if(pose==='buy'){
      arm(-10,31,0,48,25,43+shift,cloth);
      line('#d28a52',1.45,24,43+shift,30,42+shift,31,40+shift);
      oval('#763e24',27,40+shift,4.27,1.7);
      oval('#ddb162',27,39+shift,4.1,1.4);
      oval('#ffedac',26,38.8+shift,2.45,.49);
      line('#ffcf94',1.48,22,41+shift,25,40+shift);
    }else arm(-10,31,-15,48,-12,64,cloth);
    g.restore();
  }

  // The window strips converge with the two walls. Vertical frames get closer
  // together as they recede, and every pane has its own curtains and reflection.
  function wing(x, end, roof, top, foot, base, floors, bays, shade = false, glassHall = false) {
    const X = u => x + (end-x)*u;
    const Y = (u,v) => (roof+(top-roof)*u)*(1-v)+(foot+(base-foot)*u)*v;
    const band = (a,b,y,h,c) => poly(c, X(a),Y(a,y), X(b),Y(b,y), X(b),Y(b,y+h), X(a),Y(a,y+h));
    const concrete = gradient(x,roof,end,base,...(shade?['#a5b0a7','#829199','#62696d']:['#e5dec5','#d8c9a6','#a79c82']));
    band(0,1,0,1,concrete);
    band(0,1,0,.011,'#fff8e8');
    band(0,1,.011,.009,'#4b536362');
    for (let i=0; i<floors; i++) {
      const low = i === floors-1 && glassHall;
      const y = (i+.24)/floors, h = (low ? .74 : .52)/floors;
      band(0,1,y-.15/floors,.88/floors,glassHall?'#915f4c':shade?'#939188':'#d9c6a0');
      band(0,1,y-.22/floors,.12/floors,'#23263537');
      band(0,1,y-.018,h+.036,shade?'#727d7a':'#b8b7a8');
      band(0,1,y-.02,.006,'#e9dfc2');
      band(0,1,y-.01,.014,'#26302dc4');
      band(0,1,y,h,shade ? '#314357' : '#536779');
      for (let j = 0; j < bays; j++) {
        const u = j/bays, v = (j+1)/bays;
        const a = u*.62 + u*u*.38, b = v*.62 + v*v*.38, w = b-a;
        const c = rand();
        const pane = gradient(X(a),Y(a,y),X(b),Y(b,y+h),
          ...(low?['#1f2e34','#485656','#142025']:shade?
          ['#15262d','#354750','#677876']:['#26393f','#536e79','#a1ada4']));
        band(a,b,y,h,pane);
        // Blue sky and the opposite wall break into staggered reflections.
        const rise=(.52+.22*Math.sin(a*4.1+i*.3))*h;
        const horizon=y+rise;
        band(a,b,y,.22*h,'#a6c9ce23');
        band(a,b,horizon,.14*h,shade?'#b8ac8840':'#cfc1a452');
        band(a,b,horizon-.02*h,.02*h,'#dfdcc969');
        band(a,b,horizon+.14*h,.06*h,'#1923234d');
        band(a+w*.27,a+w*.34,horizon,.21*h,'#1a242734');
        if(c>.64)band(a,b,horizon+.21*h,.04*h,'#eee4b32b');
        if (c < .48 && !low) {
          const far = a+w*(c+.31);
          band(a,far,y+h*.23,h*.77,'#d5cab47b');
          for (let q=a; q<far; q+=w*.13) band(q,q+w*.044,y+h*.24,h*.74,'#4567833d');
        }
        if(c > .42) poly('#f6f9fa21',X(a),Y(a,y+h),X(a+.52*w),Y(a+.52*w,y),
          X(a+.87*w),Y(a+.87*w,y),X(a+.35*w),Y(a+.35*w,y+h));
        if (c>.63) band(a+w*.19,a+w*.72,y+.025,.006,'#fff9cdcc');
        band(a,a+w*.104,y,h,'#1b272982');
        band(a,a+w*.062,y,h,'#979c92');
        band(a,a+w*.022,y,h,shade?'#bac8be':'#efe3c3');
        if (j%3===0) {
          band(a,a+w*.2,y-.23/floors,1/floors,concrete);
          band(a+w*.2,a+w*.29,y-.19/floors,.95/floors,'#21293263');
          band(a,a+w*.035,y-.19/floors,.95/floors,'#efe4bd8c');
          oval('#596476a3',X(a+w*.09),Y(a,y-.084/floors),1,1);
        }
        if (!low && j%2) {
          oval('#5e6470',X(a+w*.5),Y(a,y-.08/floors),2.7,3.4);
          oval('#eff2ed',X(a+w*.48),Y(a,y-.094/floors),2.1,2.4);
        }
      }
      band(0,1,y,h*.12,'#13203099');
      band(0,1,y+h*.31,.012,'#1f282b82');
      band(0,1,y+h*.31,.006,shade?'#959e96':'#d8d3bb');
      band(0,1,y+h+.015,.015,'#18212ab5');
      band(0,1,y+h+.028,.022,'#3c36302a');
      band(0,1,y-.18/floors,.003,'#6270816b');
    }
    band(0,1,.96,.04,'#1e243078');
    for(const a of [.044,.80]){
      const w=.0048;
      band(a+w,a+w*4,0,1,'#1b1b2361');band(a,a+w*2.7,0,1,'#525853');
      band(a+w*.25,a+w*1.23,0,1,shade?'#929b93':'#d7ccae');
      for(let i=0;i<floors;i++)band(a-w*.5,a+w*3.2,(i+.86)/floors,.01,'#343b37');
    }
    line('#373837',3,x,foot,end,base);
  }

  function hedge(x,y,w,h) {
    box('#25322c',x,y+h*.38,w,h*.62);
    if(trees)tree(4,x+w*.48,y+h,w*1.47,h*1.84);
    else for(let i=0;i<w*h/12;i++)oval(i%2?'#4c5a37':'#77804b',x+rand()*w,y+rand()*h,4,2,rand()*3);
  }
  function door(x, y) {
    box('#2633426b',x-6,y-33,106,123);
    box('#eee7d2',x-4,y-36,99,126);
    box(wash(y,y+90,'#172330','#50666b','#253337','#191e20'),x,y,91,89);
    poly('#d9dfd623',x+5,y+66,x+42,y+5,x+55,y+5,x+23,y+66);
    box('#28221e54',x,y,91,11);
    for (const u of [0,18,45,72,90]) {
      box('#e0e2d9',x+u,y,2.5,89);
      box('#5a6469',x+u+2.5,y,.8,89);
    }
    for (const v of [15,79]) box('#e0e2d9',x,y+v,91,3);
    for (const u of [35,53]) line('#c1cfd5',2.5,x+u,y+43,x+u,y+57);
    // Both courtyard entrances have the same date set into a shallow gable.
    box(wash(y-34,y,'#cfc9b4','#bab69f','#8d8a7a'),x-2,y-34,95,33);
    line('#8a8e90',1.2,x-2,y-8,x+16,y-8,x+16,y-16,x+45,y-30,x+75,y-16,x+75,y-8,x+93,y-8);
    sign('1989',x+45,y-10,14,'#434647',47);
  }

  function vendingMachine(x,y) {
    g.save();
    g.translate(x,y);
    poly('#25343c63',0,163,125,154,198,180,9,187);
    box('#243742',5,139,105,40);
    poly('#942d30',-12,12,0,0,0,171,-12,163);
    pool('#120f10b8',66,176,95,15);
    box(gradient(0,0,108,112,'#ede7d8','#e9e2c9','#b3b3a1'),0,0,112,170);
    box('#55564e',1,0,1,170);box('#efe4c8',3,0,1,170);
    box('#c23230',0,0,112,10);
    box('#f3694f',0,1,112,2);
    box('#687180',6,16,100,80);
    box(wash(18,95,'#dee4da','#b4b7ac','#f2e7d2'),8,18,96,76);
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
    box(gradient(0,37,85,167,'#fff0ae13','#8d71411c','#100f17a1'),0,0,112,170);
    pool('#f1f7da3c',51,54,86,68);
    g.restore();
  }

  function juniorCourt() {
    box(wash(0,152,'#829fa7','#cfdbcf','#f5e6bb'),0,0,960,600);
    // The central wing beyond the courtyard.
    wing(261,622,53,68,256,256,3,9,true);
    for (let x=302; x<619; x+=50) line('#84949a6e',1,x,53+(x-261)*.042,x,148);
    box('#344659',204,112,443,173);
    wing(211,649,100,107,283,284,2,10);
    box(wash(276,600,'#464f38','#7f8b57','#828858','#666b43'),0,284,960,316);
    for(let i=0; i<4400; i++) {
      const x = rand()*960,y = 284+rand()*316;
      box(i%2 ? '#ecff9e30' : '#0d4d5936',x,y,1+rand()*3,rand()*1.6);
    }
    for(const v of [60,257,459,698,921]) line('#254b4542',1,470+(v-470)*.51,284,470+(v-470)*1.47,600);
    poly('#1b2d3b69',0,284,340,284,698,600,0,600);
    poly('#1b273966',640,284,1000,284,960,600,837,600);
    pool('#17221fb6',511,286,226,33);
    pool('#fee39846',626,427,298,139);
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
    g.save();path([402,189,520,182,680,190,679,284,515,298,403,283]);g.clip();
    g.globalAlpha=.21;tree(0,590,308,259,171);
    g.globalAlpha=1;box(wash(183,295,'#10232f85','#bacdcc0f','#12191f69'),402,182,280,120);
    line('#f1f5d170',1.35,404,224,529,216,682,224);
    g.restore();
    line('#d3cfb8',4,680,168,680,284);
    for(let i=0; i<8; i++) {
      const x = 3+i*22;
      hedge(x-23,166+i%2*8,57,139);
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
    if(trees){
      g.save();g.translate(-155,-103);g.rotate(2.25);
      tree(1,0,0,465,415);g.restore();
      g.save();g.translate(59,343);g.transform(.87,-.18,-1.25,-.64,0,0);
      tree(0,0,0,455,349,true);g.restore();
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
    poly('#161e2971',-48,-3,50,-3,100,14,-14,15);
    pool('#161915ac',10,0,82,10);
    for(const s of [-1,1]) {
      line('#263948',6,53*s,-55,50*s,-29,49*s,-3);
      line('#485760',4,49*s,-28,54*s,-4);
    }
    for(const v of [-52,-42,-32]) {
      box('#38271c',-65,v,130,10);
      box(gradient(-65,v,60,v+2,'#754625','#c58a4e','#74472c'),-64,v+1,128,6);
      for(let j=0;j<5;j++){
        const a=rand()*94-62;
        line('#472b1b6b',.5,a,v+2+rand()*4,a+11+rand()*16,v+2.7+rand()*4);
      }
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
    box(wash(0,142,'#9fb9c1','#d6daca','#efdfb9'),0,0,960,600);
    wing(300,674,66,57,254,253,3,10);
    door(324,166);
    const vanish=484;
    box(wash(252,600,'#c3a47e','#b7926d','#956e53','#694d3b'),0,253,960,347);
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
    poly('#16273857',0,253,374,253,138,600,0,600);
    poly('#15243676',649,252,960,252,960,600,831,600);
    pool('#ffe59342',463,384,277,183);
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
    g.save();g.translate(487,301);g.transform(.96,-.09,-.72,-.89,0,0);
    tree(0,0,0,592,510,true);
    g.restore();
    pool('#171617b6',492,334,226,49);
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
    pool('#1e1712c4',491,301,83,21);
    tree(0,491,300,611,490);
    bench(489,373,1.22);
    for(let i=0;i<95;i++) {
      const x=rand()*958, y=349+rand()*252;
      oval('#65483388',x,y+1,4.6,1.9,x);
      oval(i%2 ? '#ac873d' : '#826142',x,y,4.6,1.6,x);
    }
  }

  function parquet() {
    box(wash(205,600,'#685238','#b38653','#683f28'),0,205,960,395);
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
    for(let i=0;i<4;i++){
      const x=-104+i*91,y=331-i*25;
      poly(gradient(x,y,x+300,y+180,'#ffffce4e','#ffdc8f4a','#f6bc6601'),x,y,x+82,y-22,x+475,y+161,x+360,y+183);
      line('#28211945',4,x+2,y,x+332,y+167);
    }
    pool('#fff5bc52',373,366,454,86);
    poly('#15222c5c',845,205,960,205,960,600,763,600);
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
    pool('#20130b90',3,-1,34,6);
    for(const i of [-1,1]) {
      line('#455059',3.9,17*i,0,13*i,-31,14*i,-48);
      line('#b9bfb3',1.6,17*i-1,0,13*i-1,-31,14*i-1,-48);
    }
    oval('#54422f',0,-28,21,6);
    oval(gradient(-18,-30,17,-31,'#9e874c','#d1bb78','#bf9a59','#877341'),0,-30,21,5);
    line('#edd597',.86,-15,-26,-7,-25.5,6,-25.5);
    poly('#76512c',-20,-54,20,-54,18,-43,-18,-43);
    poly('#c58d45',-19,-54,19,-54,17,-46,-17,-46);
    line('#edca7e',2,-18,-53,18,-53);
    g.restore();
  }
  function table(x,y,k,chairs=true) {
    g.save();
    g.translate(x,y);
    g.scale(k,k);
    poly('#201c1e59',-100,67,97,66,179,103,-29,109);
    for(const x of [-93,93])line('#211b1a69',3.2,x,76,x+69,107);
    pool('#251a15b5',8,82,154,18);
    for(const i of [-1,1]) {
      for(const j of [-1,1]) {
        const a=i*(92+j*7), b=j*11;
        line('#39434a',5.7,a,b,a,71+b);
        line('#dddcc9',2.2,a-.8,b,a-.8,68+b);
        line('#171b1e',5.6,a,69+b,a,72+b);
        line('#80765d',.93,a-2,69+b,a+.5,69+b);
        line('#666663',3,a,b+21,a-i*18,b+9);
      }
    }
    poly('#483632',-121,12,121,12,120,25,-120,25);
    box('#af713a',-120,18,240,4);
    poly(gradient(-100,0,83,9,'#99613b','#e8b978','#cd9455','#b37843'),-104,-13,104,-13,122,16,-122,16);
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
    poly('#19262e61',x,y+h-3,x+w,y+h-3,x+w+58,y+h+31,x+30,y+h+30);
    box(wash(y,y+h,'#4f5945','#a4a77f','#e1d9b4'),x,y,w,h);
    box(wash(y+h*.56,y+h,'#79a699','#44877c','#2c554e'),x,y+h*.56,w,h*.44);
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
    g.save();
    path([0,69,428,125,428,193,0,250]);g.clip();
    g.globalAlpha=.72;
    tree(2,23,257,210,149);tree(0,102,242,202,192);
    tree(2,248,230,233,121);tree(1,334,225,165,134);
    g.globalAlpha=1;
    box(wash(77,248,'#ffe59c66','#e9f4da50','#58767342'),0,67,440,187);
    for(let i=0;i<13;i++){
      const a=end(i/13);
      line('#384847',3.2,a,63,a,255);line('#eee4bf',1.7,a-2,64,a-2,255);
    }
    g.restore();
    line('#537577',3,0,251,429,195);
    line('#fffbe9',2.4,0,156,429,156);
    line('#5d654f',6,0,324,434,206);
    box(wash(124,210,'#4b5d51','#909580','#5b695c'),420,124,540,84);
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
    poly(wash(0,138,'#70654c','#c0b998','#948c6f'),0,0,960,0,960,111,617,137,423,120,0,44);
    for(let x=-815; x<1980; x+=162) {
      const y=x<0?57:105;
      line('#957d5d57',1,x,0,615+(x-615)*.29,y+19);
    }
    for(const y of [14,45,69,88,101,111,119]) line('#7268543d',1,0,y-32,605,y+7,960,y-6);
    for(const [y,h] of [[117,11],[95,12],[60,16],[17,24]]) {
      box(wash(y,y+h,'#a4b878','#788c5b','#667a4c'),0,y,960,h);
      box('#364735',0,y+h-3,960,5);
      box('#263826',0,y+h+2,960,3);
      box(wash(y+h+5,y+h+14,'#12221870','#15242600'),0,y+h+5,960,9);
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
    line('#fffbe3',10,235,47,879,-12);
    pool('#fffac157',316,41,287,45);
    pool('#fff6b862',163,186,245,173);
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
    pupil(532,176,1.42,-1,'meal',0,t);
    table(447,279,1.6,false);
    for (const x of [353,541]) {
      oval('#64402f70',x,289,60,8);
      poly(gradient(x-58,282,x+51,283,'#7b321f','#be6841','#943d27','#692f20'),x-58,276,x+50,276,x+58,293,x-63,293);
      line('#ed9662',1,x-62,292,x+57,292,x+51,277);
      line('#471610',1.6,x-62,294,x+57,294);
      oval('#5e382c',x,285,45,5);
    }
    // A generous bowl of noodles and a lunch tray with rice and curry.
    oval('#49291ea1',383,287,28,5);
    oval('#80756a',378,286,20,5);
    oval(gradient(346,278,410,278,'#9d9184','#f1dfbf','#bbb5a0','#706757'),378,278,33,12);
    poly(gradient(346,278,410,278,'#9d9184','#f1dfbf','#bbb5a0','#706757'),345,270,411,270,400,286,357,286);
    line('#802e1f',1.5,348,277,352,279,365,282,382,283,400,281,407,278);
    oval('#fff9dd',378,270,34,10);
    oval('#9d5325',378,270,30,7.5);
    for(let i=0; i<8; i++) {
      oval('#edbb53',359+i*5,269+i%2*2,6,1.6,.16*i);
      oval('#658039',354+i*6,269+3*Math.sin(i*1.7),2.5,1);
    }
    oval('#60332082',516,284,39,7);
    oval(gradient(474,279,550,279,'#c3ac90','#fff0cd','#937d65'),510,281,38,9);
    oval(paper,510,278,38,9);
    oval('#97441f',513,278,30,6);
    for(const x of [487,496,505]) oval('#fffbde',x,275,8,5);
    for(const x of [513,524,531]) {
      oval('#7e341c',x+3,278,4,2);
      oval('#dc792d',x+2,276,3,2);
      line('#ffc570',.82,x+1,275,x+3,275);
    }
    box(gradient(310,250,331,250,'#d3c6a4','#fcf4da','#a89771'),310,251,21,31);
    poly('#ecf3e4',310,251,315,242,326,242,331,251);
    box('#2879a2',310,252,21,7);
    box('#2879a2',311,274,20,7);
    sign('牛乳',321,266,9,ink,19);
    for (const x of [573,593]) {
      box(gradient(x,259,x+16,259,'#385951','#88c0b8','#427470'),x,259,16,22);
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
    const rim=dark?'#121824':'#5b6668', fold=dark?'#141e2d':'#afb9b9';
    const light=dark?'#47546a':'#fff8df';
    const cloth=dark?gradient(-34,0,35,0,fold,'#364d6b','#273d5b',fold):
      gradient(-36,0,34,0,fold,'#fffef8','#f6f6ee','#cdd9df');
    // Clip labels to the blind. The rail doubles as a row of hooks.
    g.save();g.translate(x,133);
    pool('#17130fce',11,83,73,111);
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
    g.save();path(body);g.clip();
    for(const s of [-1,1]){
      poly('#111c2624',s*30,17,s*19,58,s*26,53,s*16,101,s*34,115);
      line('#ffffff31',1,s*19,57,s*26,45,s*17,98);
      poly('#18181919',s*31,84,s*4,92,s*21,84);
    }
    box(wash(0,121,'#211d1c54','#ecd8a006','#211f1e43'),-40,0,80,127);
    g.restore();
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
      }else sign('J北',17,49,9,ink,19,true);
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
        sign('J',24,90,9,'#d6b57c',10,true);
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
    pool('#ffeb9559',394,92,322,83);
    ['校章入りシャツ','指定セーター','柔道着','剣道着'].forEach((label,i)=>uniformSample(249+i*121,label));
    // Sliding trays on the counter.
    box(wash(280,600,'#afa381','#d7ccb0','#d0c2a0','#988b73'),159,289,555,311);
    for (const x of [197,357,520,671]) box('#555a53',x,327,3,273);
    poly(wash(276,319,'#878476','#e2d6b9','#c8c0a7'),163,276,699,276,742,319,151,319);
    pool('#201711c7',455,305,74,12);
    pool('#24130dc6',291,306,105,14);
    pool('#352313a1',603,309,73,13);
    for(let i=0;i<59;i++) {
      const x=179+rand()*523,y=283+rand()*29;
      line('#abab9061',1,x,y,x+rand()*20,y);
    }
    box('#4b3d36',150,315,595,13);
    box('#2a3139',150,317,596,6);
    box('#d9ddcc',150,315,595,2.3);
    box(wash(323,388,'#191617a6','#19161700'),150,324,592,65);
    poly('#38291b51',177,312,305,312,472,505,180,501);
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
    sign('J　北',354,271,14,'#8f4438',47,true);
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
    poly('#211b1a64',266,495,631,495,709,587,292,600);
    box(wash(478,550,'#18161696','#201e1d00'),0,478,810,74);
    poly('#211a1b45',0,0,180,14,180,109,0,59);
    poly('#f1c27c2d',0,62,181,113,181,477,0,365);
    poly('#372b2480',695,40,816,52,816,485,759,485,695,244);
    pool('#241715b0',715,507,92,41);
    poly('#643e29',181,0,698,32,698,48,181,14);
    line('#f0ca8f',3,181,2,703,34);
    line('#3b3339',5,180,14,702,46);
    line('#ddc598',2,183,16,700,47);
    // Square, close-grained timber plaque, with the room number on the wall above.
    box('#291f2396',49,143,113,113);
    box('#704025',42,135,112,112);
    box(wash(136,244,'#eed393','#cf9258','#f0bf74'),44,136,108,107);
    for(let j=0;j<38;j++) {
      const y=138+j*2.7;
      line(j%3?'#67311454':'#ffecb678',1.2,45,y,71,y+Math.sin(j*.5),102,y,151,y+Math.cos(j*.7));
    }
    sign('売 店',99,191,31,'#f0ce90',93,true);
    sign('売 店',98,190,31,'#30241e',93,true);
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
      poly('#1b171735',x+14,402,x+165,402,x+210,469,x+62,469);
      for(const s of [21,152]) {
        line('#45484b',12,x+s,420,x+s,596);
        line('#a8a799',10,x+s,419,x+s,588);
        line('#dad5c3',2,x+s-3,423,x+s-3,589);
      }
      box('#4c4e4c',x+11,402,153,41);
      box(wash(406,440,'#57564d','#aaa594','#a29e8c'),x+13,405,149,36);
      box('#dedacf',x+31,417,32,14);
      sign('J北学園',x+47,425,7,'#545451',28);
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
    patina();
    const outdoor=kind==='junior'||kind==='senior';
    if(outdoor) {
      pool('#ffe6a249',301,42,403,210);
      box(gradient(0,0,810,480,'#dbcaad17','#ffe5a707','#2535431f'),0,0,960,600);
    }else if(kind==='counter'){
      box(gradient(125,125,765,376,'#5d290d36','#facc7f0e','#2c302830'),0,0,960,600);
      pool('#fff6cd4f',381,51,277,61);
    }
    const shade=g.createRadialGradient(470,276,200,470,271,616);
    shade.addColorStop(0,'#10202a00');shade.addColorStop(1,'#11192582');
    box(shade,0,0,960,600);
    g.restore();
  }

  function draw(ctx, kind, time = 0) {
    if (!['junior','senior','canteen','counter'].includes(kind)) return;
    const doc = ctx.canvas?.ownerDocument;
    if (doc) {
      const k = Math.min(2, Math.max(1, Math.ceil(Math.abs(ctx.getTransform().a))));
      const sheet=doc.getElementById('treesArt'), badge=doc.getElementById('crest');
      const ready=sheet?.naturalWidth?sheet:null, logo=badge?.naturalWidth?badge:null;
      if (!backdrop || lastKind !== kind || backdrop.width !== k * 960 || trees!==ready || mark!==logo) {
        trees=ready;mark=logo;
        backdrop = doc.createElement('canvas');
        backdrop.width = k * 960;
        backdrop.height = k * 600;
        const layer = backdrop.getContext('2d');
        layer.scale(k, k);
        paint(layer, kind);
        lastKind = kind;
      }
      ctx.drawImage(backdrop, 0, 0, 960, 600);
    } else {trees=mark=null;paint(ctx,kind);}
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
      pupil(680,192,.77,-1,'read',0,time);
      pupil(437,239,1.31,1,'read',2,time);
      pupil(546,244,1.27,-1,'lunch',1,time);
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
