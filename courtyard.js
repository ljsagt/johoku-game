// Views from inside the gates, drawn at 960 × 600 above the dialogue.
(() => {
  'use strict';
  const tau = Math.PI * 2;
  let g, backdrop, lastKind, seed;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function gradient(x, y, x2, y2, ...colors) {
    const fill = g.createLinearGradient(x, y, x2, y2);
    colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c));
    return fill;
  }
  function box(c, x, y, w, h) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }
  function oval(c, x, y, w, h, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, w, h, angle, 0, tau);
    g.fillStyle = c;
    g.fill();
  }
  function path(points) {
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  }
  function poly(c, ...points) {
    path(points);
    g.fillStyle = c;
    g.fill();
  }
  function line(c, size, ...points) {
    path(points);
    g.strokeStyle = c;
    g.lineWidth = size;
    g.stroke();
  }

  // Staggered rectangles get shorter and narrower in the distance.
  function pavers(top, shade) {
    box(gradient(0, top, 0, 600, ...(shade ? ['#baa493','#776561','#3d3439'] :
      ['#e8d8bf','#caa994','#ae9285'])), 0, top, 960, 600 - top);
    const origin = shade ? 487 : 305;
    const joint = shade ? '#30263370' : '#71595b30';
    for (let y = top, row = 0; y < 601; row++) {
      const z = 0.16 + (y - top) / 274;
      const h = 25 * z, w = (shade ? 49 : 35) * z;
      const skew = (row % 2) / 2;
      for (let n = Math.floor(-origin/w)-1; n < (980-origin)/w; n++) {
        const x = origin + (n + skew) * w, xx = x + (x - origin) * h / (z * 274);
        poly(rand() < .5 ? '#fff4cd13' : '#301f3521', x, y, x+w, y, xx+w*1.091, y+h, xx, y+h);
        line(joint, z*1.65, x, y, xx, y+h);
        line('#ffffe436', z, x+z, y, xx+z, y+h);
      }
      line(joint, 1.7*z, 0, y, 960, y);
      line('#fff6d737', z, 0, y+z, 960, y+z);
      y += h;
    }
  }
  function bare(x, y, len, angle, depth) {
    const dx = x + len * Math.sin(angle), dy = y - len * Math.cos(angle);
    line(depth > 3 ? '#473f48' : '#5c5058', .75 + depth * depth * .33, x, y, dx, dy);
    if (!depth) return;
    for (const s of [-1,1]) bare(dx, dy, len * (.57 + .26 * rand()), angle + s * (.15 + .52 * rand()), depth-1);
    if (depth === 4) bare(dx, dy, len*.9, -.1, depth-1);
  }
  function snow(x, y, length, h) {
    for (let i = 0; i < length; i += 5) {
      const dy = rand()*h*.55, w = 4 + rand()*10, r = h*(.55+rand()*.38);
      oval('#adc9df', x+i, y+dy+2, w+1, r);
      oval('#f5fcff', x+i, y+dy, w, r);
    }
  }
  function wing() {
    // Bands follow the chamfered end of the wing into the long east elevation.
    const cuts = [[410,139,342],[451,101,344],[590,49,352],[985,-31,374]];
    for (let i = 1; i < cuts.length; i++) {
      const [a,top,foot] = cuts[i-1], [b,end,base] = cuts[i];
      const Y = (u, v) => (top+(end-top)*u)*(1-v)+(foot+(base-foot)*u)*v;
      function band(l, r, y, h, c) {
        const x = a+(b-a)*l, right = a+(b-a)*r;
        poly(c, x,Y(l,y), right,Y(r,y), right,Y(r,y+h), x,Y(l,y+h));
      }
      band(0,1,0,1,gradient(a,top,b,base, ...(i === 1 ? ['#e2d7be','#969fa9'] :
        i === 2 ? ['#e8e1d1','#a9b3be'] : ['#cbd2ce','#909fad'])));
      const count = [0,3,6,12][i];
      for (let level = 0; level < 4; level++) {
        const v = .073 + level*.25;
        const door = level === 3 && i === 2, h = door ? .177 : .132;
        const glass = gradient(a,Y(0,v),a,Y(0,v+h), ...(door ? ['#172735','#3f4f57'] :
          ['#253e59','#628099','#a7c5d5']));
        band(.001,.999,v-.008,h+.029,'#dce1e1');
        band(0,1,v,h,glass);
        band(0,1,v,h*.21,'#132c4548');
        for (let j = 0; j < count; j++) {
          const u = j/count, du=1/count;
          band(u,u+du,v,h,rand()<.48?'#7ea4ba42':'#28486352');
          if (rand()<.47) {
            const x = a+(b-a)*u;
            poly('#d3ecf047', x,Y(u,v+h), x+(b-a)*du*.69,Y(u+du*.69,v),
              x+(b-a)*du*.93,Y(u+du*.93,v), x+(b-a)*du*.22,Y(u+du*.22,v+h));
          }
          if (rand()<.37) band(u+.08*du,u+.48*du,v+.014,.006,'#fffadaaa');
          band(u,u+.08*du,v,h,'#b2bdc5');
          band(u,u+.036*du,v,h,'#f8f6e7');
          if (level < 3) {
            const x = a+(b-a)*(u+.45*du);
            oval('#768391',x,Y(u+.45*du,v-.036),1.6,1.65);
          }
        }
        band(0,1,v+h*.42,.006,door?'#657b81':'#c6d3da');
        band(0,1,v+h+.014,.012,'#4a5b6d55');
        band(0,1,v-.068,.004,'#73818e64');
        band(0,1,v-.064,.005,'#ede9d89a');
      }
      band(0,1,0,.012,'#f0efdf');
      band(0,1,.012,.008,'#778f9c');
      line('#657b8d',1.35,a,top-8,b,end-8);
      for(let j=0; j<count; j++) {
        const x = a+(b-a)*j/count, y = Y(j/count,0);
        line('#758996',1,x,y-8,x,y+2);
      }
    }
    for(const [l,w,t,b] of [[407,22,138,344],[562,83,66,357],[846,35,21,368]]) {
      poly('#64798c93',l+w,t-7,l+w+17,t+2,l+w+17,b,l+w,b);
      poly(gradient(l,0,l+w,0,'#e1e0d2','#b4bfc6','#dbe0d5'),l,t,l+w,t-9,l+w,b,l,b-4);
      for (let i=1;i<=4;i++) {
        const y = t+i*(b-t)/4;
        line('#8998a866',1.4,l,y-7,l+w,y-14+i);
        for (const x of [l+5,l+w-6]) oval('#778592',x,y-20,1.35,1.4);
      }
    }
    for(let n=0;n<8;n++) {
      const x=678+n*39,y=359+2.1*n,h=74+rand()*24;
      box('#394745',x-4,y-h,8,h);
      oval('#283f42',x,y-h*.62,21,h*.55);
      for(let j=1;j<6;j++) {
        oval('#304c48',x,y-j*h*.18,18,10);
        oval('#5b6655',x-7,y-j*h*.18-3,10,5);
      }
      snow(x-13,y-h-6,20,2.5);
    }
    for(const [x,y,len] of [[330,341,90],[360,347,95],[569,357,146],[667,368,187],[877,380,106]])
      snow(x,y,len,3.5);
  }
  function clockFace() {
    const x=239,y=102;
    poly('#3842576e',233,398,245,395,677,578,648,578);
    oval('#403942',x,397,13,5);
    box(gradient(231,0,245,0,'#604b43','#452f34','#151d2c'),x-6,y-48,12,344);
    oval('#271f2c',x+6,y+2,43,47);
    oval('#583d39',x,y,43,47);
    oval('#eadcbf',x,y,39,43);
    oval('#dedfdb',x,y,37,41);
    g.save();
    g.translate(x,y);
    g.scale(.92,1);
    g.textAlign='center';
    g.textBaseline='middle';
    g.font='bold 10px Georgia,serif';
    for(let j=0;j<60;j++){
      const a=j*tau/60, k=j%5===0;
      const u=Math.sin(a),v=-Math.cos(a);
      line('#293346',k?1.6:.7,39*u,39*v,(k?35:37)*u,(k?35:37)*v);
      if(k){g.fillStyle='#34425a';g.fillText(String(j/5||12),28*u,28*v);}
    }
    line('#263244',4,-16,9,0,0,0,-29);
    line('#b04a3d',1.4,-2,-4,11,31);
    oval('#352e39',0,0,3,3);
    g.restore();
  }
  function winter() {
    box(gradient(0,0,0,335,'#6da7d6','#c3ddf5','#fff6dc'),0,0,960,339);
    pavers(326,false);
    box('#b1bac5',102,221,315,112);
    box('#ebeae1',102,219,315,6);
    for(let j=0;j<4;j++)for(let i=0;i<14;i++)box('#758ca1',108+i*22,233+24*j,18,13);
    for(let i=0;i<7;i++) {
      const x=6+i*56;
      bare(x,335,37+rand()*22,rand()*.28-.14,5);
      snow(x-22,336,43,3);
    }
    wing();
    poly('#46516a45',0,334,118,338,882,593,438,599);
    bare(69,390,98,.23,6);
    snow(45,391,90,5);
    clockFace();
    poly('#4547599a',0,389,255,440,375,600,0,600);
    for(let n=0;n<86;n++){
      const x=(n*117)%283,y=404+x*.22+rand()*32;
      oval(rand()>.38?'#283f46':'#425656',x,y,34,32);
      if(n%3)snow(x-2,y-30,16,5);
    }
    for(let i=0;i<30;i++)snow(291+i*4,460+i*5,22,4+rand()*7);
    // Winter bench with slatted seat and two cast iron feet.
    for (const x of [32,213]) line('#252e3d',11,x,586-x*.18,x+8,555-x*.18,x-2,528-x*.18);
    for (let i=0;i<6;i++){
      const y=512+i*11;
      line('#2e2930',11,-10,y,238+5*i,y-46);
      line('#72624f',8,-10,y-1,238+5*i,y-47);
      line('#ad9274',1.5,-10,y-4,238+5*i,y-50);
    }
    const sunlight = g.createRadialGradient(49,204,5,49,204,318);
    sunlight.addColorStop(0,'#fffdf2');
    sunlight.addColorStop(.23,'#fff6cf9e');
    sunlight.addColorStop(1,'#fff3e500');
    box(sunlight,0,0,380,534);
    oval('#fffdf4',49,204,23,23);
  }
  function coveredWalk() {
    box(gradient(0,53,0,313,'#81b5db','#e4f4f5','#fff7d8'),0,0,960,600);
    box('#c7c9bc',165,212,277,84);
    for(let i=0;i<16;i++)for(let j=0;j<3;j++)box('#648297',173+i*16,219+j*24,13,15);
    for(let i=0; i<25; i++){
      const x=i*44+rand()*20, h=49+rand()*61;
      box('#464e43',x,292-h,5,h);
      for(let j=0;j<14;j++){
        const z=rand();
        oval(j<8?'#516b54':j%3?'#849661':'#a7b070',x+(rand()-.46)*z*50,299-h+z*44,6+z*13,13);
      }
    }
    box('#478a8260',0,198,960,100);
    box('#328278',0,281,960,17);
    for(let x=0;x<960;x+=6)line('#9bb99877',.7,x,198,x,295);
    for(let y=198;y<290;y+=5)line('#46686347',.7,0,y,960,y);
    for(let x=27;x<960;x+=126)line('#3a6860',2.4,x,188,x,296);
    box(gradient(0,296,0,393,'#d4a674','#edd3a5'),0,296,960,144);
    for(let j=0;j<1420;j++)box(j%2?'#9e6b4837':'#fff5cd6b',960*rand(),297+rand()*112,2+rand()*6,1);
    for(const x of [55,237,426,609,793,990])line('#fff7df',2.2,411+(x-411)*.38,302,x,395);
    line('#fff8de',2.4,0,315,960,315);
    line('#fff8de',3.1,0,361,960,361);
    for(const x of [303,754]){
      for(let i=0;i<=16;i++)line('#fdf6dfad',1,x+i*4,288,x+i*4+10,326);
      for(let j=0;j<=10;j++)line('#fdf6dfad',1,x+j,288+j*3.8,x+j+64,288+j*3.8);
      for(const c of ['#af443c','#fff9dc']){
        g.setLineDash(c==='#af443c'?[]:[6,6]);
        line(c,3,x,326,x,288,x+64,288,x+64,326);
      }
      g.setLineDash([]);
    }
    for (const [x,y] of [[391,324],[425,319],[469,331],[511,318],[595,319],[840,334]]){
      const side=x%2?1:-1;
      line('#77694455',3,x-14,y+4,x+6,y);
      line('#303747',3,x-5,y,x,y-10,x+7,y-1);
      line('#9b6e51',3,x-side*9,y-14,x,y-20,x+side*10,y-23);
      box(x%3?'#e8e7db':'#2b486d',x-4,y-21,9,12);
      oval('#383548',x,y-24,4,4.6);
    }
    // Near the building there is an abrupt transition to deep shade.
    pavers(392,true);
    poly('#271e285c',0,423,760,394,953,413,960,600,0,600);
    poly('#f7daa866',869,392,960,392,960,480);
    box('#302c2b',0,463,960,11);
    for(let x=0;x<960;x+=6)line('#826e63',1.2,x,464,x-2,473);
    line('#d0b18d',1,0,474,960,474);
    bare(868,392,86,-.23,5);
    bare(565,393,49,.18,4);
    for(let i=0;i<90;i++)oval('#64664868',873+rand()*128-66,152+rand()*98,10,5);
    // Receding ceiling joints, recessed lights and transverse beams.
    box(gradient(0,0,0,178,'#756152','#988270','#d6b797'),0,0,960,167);
    for(let x=-460;x<1480;x+=132)line('#5244387d',1.3,x,0,453+(x-453)*.38,167);
    for(const y of [19,82,118,141,157])line('#51413291',1.15,0,y,960,y);
    for(const x of [112,373,627,874]) {
      oval('#564c46',x,96,10,4);
      oval('#e3c9a6',x,97,7,2);
    }
    for(const [y,h] of [[7,38],[157,25]]){
      box(gradient(0,y,0,y+h,'#938173','#736255','#857061'),0,y,960,h);
      box('#4d3d36',0,y+h,960,7);
      box('#cdb59632',0,y+h+7,960,4);
      line('#b19b7f',2,0,y,960,y);
    }
    for(const [x,r,y,b] of [[224,37,176,403],[654,35,176,402],[35,93,16,555]]) {
      const fill = gradient(x-r,0,x+r,0,'#302830','#55483e','#7a6353','#98816d','#554843');
      oval('#28222b6b',x,b,r*1.35,12);
      oval(fill,x,b,r,r*.18);
      box(fill,x-r,y,r*2,b-y);
      oval('#3f3731',x,y,r,r*.16);
      box(gradient(0,y,0,b,'#30242999','#ecce9e05','#d9b59420'),x-r,y,r*2,b-y);
      for(let i=0;i<410;i++)box(i%2?'#ebe4b921':'#362e3226',x-r+rand()*2*r,y+rand()*(b-y),1.4,1.5);
      line('#39313775',1,x-r,(y+b)/2,x,(y+b)/2+3,x+r,(y+b)/2);
    }
    box(gradient(0,0,0,400,'#2a223b30','#3a323700','#fff0bb0c'),0,0,960,398);
  }
  function lettering(text,x,y,size,c) {
    g.fillStyle=c;
    g.font='bold '+size+'px "Hiragino Mincho ProN",serif';
    g.textAlign='center';
    g.textBaseline='middle';
    g.fillText(text,x,y);
  }

  // Two vanishing points keep the paving, tree pits and shadows on one plane.
  function plazaPoint(u,v) {
    const a=.017*u, b=.019*v, z=1-a-b;
    return [(475+820*(a-b))/z,155+161/z];
  }
  function plazaPaving() {
    box(gradient(0,235,260,600,'#b99075','#bd8d70','#926751'),0,233,960,367);
    for(let v=-77;v<36;v++){
      for(let i=-65;i<34;i++) {
        const u=i*.75+(v%2)*.375;
        const z=1-.017*u-.019*v;
        if(z<.31||z>2.13)continue;
        const p=plazaPoint(u,v);
        if(p[0]<-86||p[0]>1050)continue;
        const q=plazaPoint(u+.75,v),r=plazaPoint(u+.75,v+1),s=plazaPoint(u,v+1);
        poly(['#fdc99242','#682d2735','#f9e4c239','#753f3f39','#8e5c4031'][Math.floor(rand()*5)],
          ...p,...q,...r,...s);
        line('#62424356',.58/z,...q,...p,...s);
      }
    }
    for(let i=-16;i<21;i+=5)
      line('#f6d8a94f',2.7,...plazaPoint(i,-15),...plazaPoint(i,31-i*.89));
    for(let i=0;i<3700;i++){
      const x=960*rand(),y=240+rand()*360;
      box(i%2?'#52343630':'#ffedcd35',x,y,rand()*2.8,1);
    }
    poly('#31304443',0,244,252,246,322,280,162,327,0,339);
    poly('#3d344025',0,362,134,451,323,600,0,600);
  }

  function plazaTower() {
    // Window bands turn the corner behind the narrow clock face.
    for(const [l,r,top,bottom] of [[-16,160,92,261],[298,428,89,239]]){
      box(gradient(l,top,l,bottom,'#e1ded1','#c0c8c8','#8895a0'),l,top,r-l,bottom-top);
      box('#faf4da',l,top,r-l,4);
      for(let row=0;row<4;row++){
        const y=top+15+row*35;
        box('#e2ddcc',l,y-3,r-l,27);
        box(gradient(0,y,0,y+20,'#37495b','#758fa4','#c7d5d1'),l,y,r-l,21);
        for(let x=l+6;x<r-4;x+=14) {
          if(rand()<.33)box('#efe6ce76',x+2,y+2,9,18);
          box('#eae7dd',x,y,1.6,21);
        }
        box('#dfe3d7',l,y+7,r-l,1.2);
        box('#65757d',l,y+23,r-l,2);
      }
    }
    poly('#25334556',315,87,345,89,354,232,315,244);
    line('#636c7b',1,170,28,170,4);
    poly('#586171',139,58,173,22,282,35,319,65,319,242,210,263,139,257);
    poly(gradient(166,38,164,258,'#f1f2e6','#deded4','#abacaf'),
      139,57,172,23,207,55,207,261,139,255);
    poly(gradient(208,54,311,252,'#d1d5d3','#abb4be','#8495a0'),
      207,54,319,63,319,242,207,261);
    poly(gradient(218,24,217,65,'#465366','#33374a'),171,22,283,34,320,64,207,55);
    for(let i=1;i<16;i++){
      const x=171+i*7;
      line('#f2f0da32',.9,x,23+i*.74,x+35,55+i*.55);
    }
    line('#faf8e9',2,138,57,171,22,207,55);
    line('#656675',1.3,172,29,199,55,146,57,172,29);
    box('#324255',168,36,8,18);
    for(let i=0;i<4;i++)box('#7e8584',168,38+i*4,8,1);
    for(let j=0;j<=4;j++) {
      const y=57+j*49;
      line('#61718781',1,139,y,207,y-1+j*1.2,319,64+j*44.5);
      line('#f6f7f452',1,139,y+1,207,y+j*1.2,319,65+j*44.5);
    }
    for(const x of [147,197,212,311]){
      line('#7985947d',.9,x,x>207?65:57,x,x>215?243:254);
      for(let y=61;y<250;y+=24)oval('#45536647',x+2,y,1,1);
    }
    box('#a36952',164,95,16,160);
    box('#725346',164,95,3,160);
    for(let y=98;y<247;y+=43){
      box('#1e3444',164,y,16,21);
      for(let j=0;j<3;j++){
        box('#c3cfce',164,y+6*j,16,1.6);
        box('#53708b',166,y+6*j+2,12,3);
      }
    }
    oval('#d0d3cc',172,75,17,17);
    for(let j=0;j<12;j++){
      const a=tau*j/12, dx=Math.sin(a),dy=Math.cos(a);
      line('#2b3344',j%3===0?2.2:1.45,172+dx*11,75+dy*11,172+dx*15,75+dy*15);
    }
    line('#2e3242',2.4,165,70,172,75,177,65);
    oval('#484954',172,75,1.6,1.6);
    const crest=g.canvas.ownerDocument.getElementById('crest');
    if(crest?.complete&&crest.naturalWidth) {
      g.save();
      g.globalCompositeOperation='multiply';
      g.drawImage(crest,232,73,60,63);
      g.restore();
    }else lettering('J北',262,105,22,'#344557');
    lettering('J-Poku',262,140,16,'#354052');
    line('#faf8e0',2,206,56,206,259);
    poly('#2e3b5447',319,137,311,157,289,246,319,242);
  }

  function plazaHall() {
    // Sunlit standing seams above the red brick auditorium.
    for(const x of [438,463,490,895]){
      const y=x>800?96:108;
      box('#989796',x,y,17,38);
      box('#dbd9ca',x+4,y+1,13,35);
      box('#fbefcf',x-1,y-2,19,3);
    }
    poly('#5e5553',334,155,487,118,487,221,334,249);
    poly(gradient(0,110,0,161,'#fffdf0','#dfdbd1','#fff3da'),333,151,487,115,968,104,968,159);
    for(let i=0;i<89;i++) {
      const a=i/88;
      line('#9c968f94',1.15,335+634*a,151+8*a,487+480*a,115-11*a);
      line('#ffffffb8',1,337+634*a,151+8*a,489+480*a,115-11*a);
    }
    line('#fffff1',2,334,151,487,115,968,104);
    const Y=(x,v)=>152+.012*(x-334)+v*(95+.067*(x-334));
    const band=(c,l,r,t,b)=>poly(c,l,Y(l,t),r,Y(r,t),r,Y(r,b),l,Y(l,b));
    band(gradient(334,169,960,273,'#704339','#a8624a','#8e4c3c'),334,966,0,1);
    for(let j=0;j<29;j++){
      const v=j/29;
      line('#f8bf8652',.85,334,Y(334,v),966,Y(966,v));
      for(let x=334;x<957;){
        const w=8+(x-334)*.008;
        const l=x+(j%2?w*.5:0);
        band(rand()<.5?'#5c36353a':'#f0ba6e18',l,l+w-1,v,v+.03);
        line('#e9b08752',.8,l,Y(l,v),l,Y(l,v+.034));
        x+=w;
      }
    }
    band('#45293070',334,966,0,.05);
    line('#754639',4,334,153,964,161);
    line('#ffedd0',2,333,151,964,159);
    for(let i=0,x=358;x<960;i++) {
      const w=40+i*2.7;
      const l=x+4,r=x+w-5;
      band('#472f3075',x-1,x+w-1,.214,.951);
      band('#cfb591',x,x+w-3,.22,.93);
      band('#776057',l,r,.22,.90);
      for(let j=0;j<7;j++) {
        const a=l+(r-l)*j/7;
        band(j%2?'#a58772':'#977860',a,a+(r-l)/7,.416,.721);
      }
      for(const t of [.232,.682]){
        const glass=gradient(l,Y(l,t),l,Y(l,t+.186),'#222936','#45525c','#9a9d94');
        band(glass,l,r,t,t+.186);
        if(i%3===1)band('#eed4aa44',l+1,l+(r-l)*.5,t+.02,t+.18);
        for(let j=0;j<=4;j++) {
          const a=l+(r-l)*j/4;
          band('#dbc6ab',a,a+1.3,t,t+.19);
        }
        band('#f5e5cd',l-1,r+2,t+.18,t+.196);
        band('#281e267f',l,r,t,t+.035);
      }
      x+=w;
    }
    poly('#70403863',334,247,960,297,960,335,586,297,318,260);
    // The covered entrance and its broad stone steps project into the courtyard.
    poly('#43343a72',718,318,788,262,960,278,960,354);
    poly('#dfcaac',714,314,789,266,965,275,965,348);
    for(let j=0;j<6;j++) {
      const x=765-8*j,y=283+5*j;
      poly('#8d8277',x,y,966,y+27,966,y+34,x-7,y+6);
      poly('#e2dac7',x,y,966,y+27,966,y+30,x-6,y+3);
      line('#fffbe5',1.75,x-6,y+3,966,y+31);
    }
    poly('#33292c',800,217,965,222,965,284,800,266);
    for(let x=805;x<965;x+=28){
      const y=243+(x-805)*.09;
      box('#675343',x,y,26,25);
      box('#26353d',x+1,y,23,24);
      box('#acaf95',x+3,y+1,18,2);
    }
    poly('#ceab85',765,282,801,264,966,281,966,310);
    poly('#54373658',783,274,801,264,966,281,966,297);
    for(const x of [782,928]){
      const y=230+(x-782)*.055;
      const h=54+(x-782)*.084;
      box('#683936',x,y,17,h);
      box('#a55d47',x+2,y,13,h-1);
      for(let j=0;j<h/4;j++)box('#e6a98054',x+2,y+4*j,13,1);
      poly('#64363672',x,y+h,x+16,y+h,x+52,y+h+9,x+34,y+h+9);
    }
    poly('#40373c',766,207,802,196,967,201,967,227);
    poly('#9b4d3c',772,211,963,222,963,254,772,242);
    for(let j=0;j<8;j++) {
      const y=211+3.9*j;
      line('#e1976963',.9,772,y,966,y+11);
      for(let x=776+j%2*5;x<961;x+=11)box('#e1976959',x,y+(x-772)*.057,1,3);
    }
    line('#543e44',5,765,207,964,218);
    line('#f5e6cb',2,765,204,964,215);
    line('#633627',3,773,243,960,255);
    box('#7a6d64',829,248,15,43);
    box('#f5efe2',832,247,13,43);
    for(let y=255;y<272;y+=5)box('#495560',836,y,5,2);
    poly('#6753474d',844,290,867,294,855,295,832,290);
  }

  function plazaGarden() {
    // Low beds, benches and clipped hedges run along the foot of the hall.
    for(const [x,y,w] of [[324,250,54],[454,264,65],[596,278,95]]) {
      poly('#564d47',x,y,x+w,y+w*.1,x+w,y+w*.1+12,x,y+12);
      poly('#837465',x+w,y+w*.1,x+w+24,y+w*.1-11,x+w+24,y+w*.1+1,x+w,y+w*.1+12);
      line('#f4d2a0',2,x,y,x+w,y+w*.1,x+w+24,y+w*.1-11);
      poly('#294636',x+4,y-14,x+w-2,y-14+w*.1,x+w-2,y+w*.1-2,x+4,y-2);
      poly('#506540',x+4,y-14,x+29,y-25,x+20+w,y-25+w*.1,x+w-2,y-14+w*.1);
      for(let i=0;i<110;i++) {
        const a=rand()*(w-9),b=rand()*14;
        oval(i%3?'#7c874741':'#b8ac6269',x+22+a-b,y-23+b+a*.1,3,1.6);
      }
    }
    for(const [x,y] of [[386,256],[524,269]]) {
      const w=x===386?65:73;
      for(const a of [0,w-6])box('#393136',x+a,y+a*.1,5,10);
      for(let j=0;j<3;j++) {
        line('#54372a',3,x+5-j*2,y+j*2,x+w+5-j*2,y+j*2+w*.1);
        line('#bf8353',1,x+5-j*2,y+j*2-1,x+w+5-j*2,y+j*2+w*.1-1);
      }
    }
    for(const u of [-16,-11,-6,-1,4,12.5]) {
      const [x,y]=plazaPoint(u,0), z=1/(1-.017*u);
      const frame=(c,w,h)=>poly(c,...plazaPoint(u-w,-h),...plazaPoint(u+w,-h),
        ...plazaPoint(u+w,h),...plazaPoint(u-w,h));
      frame('#725747',.83,1.65);
      frame('#e5ddc9',.8,1.55);
      frame('#463b32',.68,1.22);
      for(let j=0;j<22;j++)oval('#a7946157',...plazaPoint(u+rand()-.5,rand()*1.9-.95),1.7,1);
      g.save();
      g.translate(x,y);g.scale(z,z);
      const h=63+rand()*20;
      line('#3c2c365c',2.6,0,0,h,h*.26);
      for(let j=0;j<18;j++)oval(j%2?'#826133ac':'#efb45291',
        rand()*86-27,rand()*25-11,1+rand()*2,.9,rand()*tau);
      for(const side of [-1,1]){
        line('#796042',1.4,side*11,1,0,-h*.49);
        line('#d5b580',.8,side*11,0,0,-h*.49);
      }
      line('#584239',2.5,0,1,.4,-h*.4,-2,-h*.66,1,-h);
      line('#bca576',.9,-.7,-2,-.3,-h*.4,-2.9,-h*.66,.3,-h);
      line('#413632',3,-3,-h*.45,3,-h*.45);
      for(let j=0;j<16;j++){
        const side=j%2?1:-1, a=j/16;
        const y=-h*(.35+a*.62+rand()*.05), dx=(4+rand()*15)*(1-a*.67)*side;
        const top=y-5-rand()*15;
        line('#39243a55',1,-y,-y*.26,-top+dx*.42,-top*.26+dx*.27);
        line('#554739',1.1-a*.52,-1,y,dx*.73,y-6,dx,top);
        line('#7f6045',.8,dx*.74,y-6,dx*1.34,top+4,dx*1.26,top-5);
        if(rand()<.38){
          oval('#91773d',dx,top,1.7,3,side*.4);
          oval('#bc994e',dx*1.27,top-4,1.6,2.5,-side*.7);
        }
      }
      g.restore();
    }
  }

  function plaza() {
    box(gradient(0,0,0,156,'#83b8dc','#c9e3ed','#fff1d9'),0,0,960,264);
    for(const [x,y,w] of [[23,53,104],[381,23,115],[554,61,155],[849,29,128]]) {
      for(let j=0;j<52;j++){
        const a=(rand()-.5)*w*2;
        oval('#fffdf237',x+a,y+rand()*17+Math.abs(a)*.045,11+rand()*34,2+rand()*9);
      }
    }
    box('#a5a391',0,117,960,131);
    for(let i=0;i<49;i++) {
      const x=420+rand()*550,y=102+rand()*27;
      const c=['#805a40','#665b44','#475e4c','#6f7244'][i%4];
      oval(c,x,y,11+rand()*15,11+rand()*10);
      for(let j=0;j<35;j++){
        const a=x+rand()*40-20,b=y-rand()*18;
        oval(c,a,b,3+rand()*5,3+rand()*3);
        oval('#e2b76b38',a-2,b-2,4,2.5);
      }
    }
    plazaPaving();
    plazaTower();
    plazaHall();
    plazaGarden();
    // A few remaining ochre leaves against the light on the near edge.
    g.save();
    g.translate(-17,490);
    line('#483833',17,0,0,28,-145,20,-218,32,-286);
    line('#84664a',5,4,0,31,-145,24,-219,36,-286);
    bare(31,-280,55,.1,4);
    for(let i=0;i<10;i++) {
      const y=-64-i*21,x=i<3?4:25;
      const tip=70+rand()*72,top=y-27-rand()*58;
      line('#514035',6-i*.36,x,y,tip*.62,y-26,tip*.8,top+21,tip,top);
      for(let j=0;j<16;j++) {
        const a=j/16,l=tip*a,r=y+(top-y)*a;
        const u=l+rand()*35-17,v=r-rand()*27;
        line('#61503b',1.3,l,r,u,v);
        const col=['#475236','#666637','#968049','#aea55b'][j%4];
        for(let k=0;k<13;k++)oval(col,u+rand()*22-10,v+rand()*18-9,2+rand()*3,2+rand()*2,rand()*tau);
      }
    }
    g.restore();
    const glow=g.createRadialGradient(23,5,10,23,5,410);
    glow.addColorStop(0,'#fffce6bc');
    glow.addColorStop(.55,'#fff3d32b');
    glow.addColorStop(1,'#fff0b700');
    box(glow,0,0,445,428);
    box(gradient(0,355,0,600,'#19213000','#251e347e'),0,355,960,245);
  }
  // The same ticket and moon pass from the ground sheet to the main façade.
  function banner() {
    box('#172945',0,0,180,149);
    box(gradient(4,0,175,145,'#296585','#0b3257','#16426b'),3,3,174,143);
    oval('#f4c548',121,42,34,34);
    for(let i=0;i<3;i++)box('#91bfd6',103-i*16,32+i*8,61+i*9,3);
    for(let i=0;i<15;i++)box('#fff8cf',13+i*9%56,17+(i*17)%46,i%2+1,i%3+1);
    g.save();g.translate(43,79);g.rotate(-.7);
    box('#ffdf92',-50,-13,98,27);
    for(const x of [-50,48])oval('#143657',x,0,4,4);
    for(let i=0;i<5;i++)box('#674133',23,-11+i*5,1,3);
    JohokuLandmarks.stationPrint(g,-11,1,2.55);
    g.restore();
    lettering('J北祭',109,109,33,'#061831');
    lettering('J北祭',107,106,33,'#fff8dc');
    for(let i=0;i<4;i++)box(i%2?'#e2eff321':'#091c3236',i*39+17,3,4,142);
    box('#e8b543',7,137,166,3);
  }
  function festivalPrep() {
    g.save();
    g.translate(0,-154);
    coveredWalk();
    g.restore();
    pavers(286,true);
    for(let j=0;j<14;j++){
      const x=151+j*52,y=245+(j%3)*2;
      line('#26303e',4,x-6,y-19,x-6,y-25,x+6,y-25,x+6,y-19);
      box('#151e30',x-17,y-20,34,22);
      box(j%3?'#2f4050':'#684045',x-15,y-16,30,13);
      box('#bcbfc1',x-7,y-14,4,6);
    }
    poly('#1e5e95',61,325,606,238,951,453,424,596,0,455);
    g.save();
    g.transform(2.88,-.38,1.52,1.88,68,320);
    banner();
    g.restore();
    for(let j=0;j<5;j++) {
      const x=710+j*31,y=333+(j%3)*24;
      const c=['#e1b037','#ab4634','#1c4775','#e1d7bb','#f6cf47'][j];
      box('#d1c6ac',x-11,y,22,25);
      box(c,x-11,y+4,22,14);
      oval('#fff4dc',x,y,12,6);
      oval(c,x,y,9,4);
    }
    function painter(x,y,k,hue) {
      g.save();
      g.translate(x,y);g.scale(k,Math.abs(k));
      oval('#111b2f66',0,24,44,13);
      box('#313449',-26,6,53,17);
      oval('#3d4c60',14,14,21,10,.23);
      box('#283346',-23,-27,41,39);
      poly(hue,-18,-49,4,-55,25,-41,19,1,-27,1);
      line('#f2c095',12,-14,-25,-11,-5,15,13);
      line('#f7cca3',9,19,-27,25,-4,47,1);
      line('#d4b68a',4,43,-3,60,12);
      line('#f4c548',7,57,10,66,19);
      oval('#f0b583',6,-53,22,24);
      oval('#152335',1,-64,26,23);
      poly('#152335',-20,-61,18,-67,29,-45,21,-49,10,-42,5,-52,-11,-40);
      oval('#182537',24,-49,2.2,3);
      g.restore();
    }
    painter(178,329,1.3,'#a44338');
    painter(672,320,-1.13,'#f5f1da');
    painter(821,307,-.88,'#31415d');
  }
  function festivalGate() {
    box(gradient(0,0,0,313,'#819fb5','#dbe2dd','#e7e4d2'),0,0,960,600);
    pavers(308,false);
    box('#8b9595',104,54,731,257);
    box('#bcc3be',109,56,724,252);
    for(let j=0;j<3;j++){
      const y=65+59*j;
      box('#dbc99f',109,y,724,19);
      box('#e2e4db',109,y+17,724,41);
      for(let i=0;i<26;i++) {
        const x=112+i*27.6;
        box(gradient(x,y+19,x,y+56,'#2b425d','#83a2b5'),x,y+19,25,35);
        box('#b4c3ca',x,y+32,25,1.6);
        if(i%5!==2)box('#cddce279',x+2,y+23,13,29);
        if(!(i%4))box('#fff4bd',x+6,y+22,12,2);
      }
    }
    box('#173042',340,235,290,75);
    for(let x=347;x<=607;x+=28){
      box('#53636a',x,260,24,49);
      box('#c9d1c8',x,260,1,49);
      if(x%3)box('#fff8cd',x+2,246,14,2);
    }
    box('#707981',306,236,357,7);
    box('#c1c2ba',298,218,371,17);
    for (const [x,title,c] of [[306,'鉄道研究部','#fff7df'],[339,'帰宅部','#37817d'],[603,'焼きそば','#ffefd6']]) {
      box(c,x,98,31,113);
      [...title].forEach((v,i)=>lettering(v,x+15.5,113+i*20,16,c==='#37817d'?'#ffffff':'#532e35'));
    }
    g.save();g.translate(393,85);g.scale(.91,.91);
    banner();g.restore();
    for(const x of [207,242,276,690,730,765]){
      box('#483d36',x-6,214,13,100);
      for(let j=0;j<5;j++){
        oval('#31473f',x,225+j*17,21,12);
        oval('#60714f',x-5,222+j*17,16,8);
      }
    }
    for(const side of [1,-1]){
      g.save();
      if(side===-1){g.translate(960,0);g.scale(-1,1);}
      bare(62,340,149,.02,5);
      for(let j=0;j<4;j++){
        const x=277-j*51,y=310+j*52;
        poly('#94342e',x-11,y,x,y-33,x+11,y);
        box('#ffedce',x-6,y-14,12,6);
        box('#442d34',x-15,y,30,5);
      }
      poly('#161d2c',82,480,82,99,173,17,226,25,226,64,174,99,174,480);
      poly('#224c71',86,475,86,100,177,21,224,24,224,57,164,100,164,475);
      poly('#efbe44',86,99,156,36,153,100);
      poly('#f7d470',86,474,164,400,164,437,126,474);
      for(const x of [108,119,130])box('#fff8df',x,135,3,267);
      g.restore();
    }
    box('#122236',153,13,654,68);
    box('#1c456c',157,16,646,58);
    oval('#f8c743',682,45,24,24);
    box('#80acc4',617,53,83,3);
    box('#80acc4',635,46,84,3);
    lettering('J 北 祭',482,50,43,'#06182d');
    lettering('J 北 祭',480,47,43,'#fff5d8');
    for(let i=0;i<12;i++){
      const y=309+(i%4)*17, x=(i%2?255:554)+(i*67)%156;
      JohokuPeople.draw(g,x,y,{height:42+(i%4)*8,kind:i%3?'student':'visitor',variant:i,dir:i%2?.56:2.8,t:3.1});
    }
    box('#263f4b',425,301,116,51);
    box('#af8757',428,308,110,42);
    box('#ece4cb',428,308,110,20);
    JohokuLandmarks.stationPrint(g,462,318,2.1);
    lettering('改札',511,319,14,'#213745');
    box('#27354a',445,336,77,6);
  }
  // The detailed plates already contain the destination and its reading.
  // Cover both in source coordinates while caching the scene, before zooming.
  function printedTicket(x,y,angle,w,h){
    g.save();
    g.translate(x,y);g.rotate(angle);g.scale(w/23,h/10);
    box('#f3d9a2',-11.5,-5,23,10);
    box('#203452',-11.5,-5,23,3.6);
    JohokuLandmarks.stationMosaic('kana',(u,v,color)=>box(color,u-11.5,v-4.7,1.06,1.06));
    JohokuLandmarks.stationPrint(g,0,1.8,1);
    g.restore();
  }
  function draw(ctx, kind, time=0, pupil={}) {
    if (!['clock','passage','preparation','arch','plaza'].includes(kind)) return;
    const k=Math.max(1,Math.min(2,Math.ceil(Math.abs(ctx.getTransform().a))));
    const plate=document.getElementById(kind==='arch'?'clubsArt':
      (kind==='clock'||kind==='plaza')?'seasonsArt':'summerArt');
    const art=plate?.complete&&plate.naturalWidth?plate:null;
    const scene=kind+(art?.naturalWidth||0);
    if (!backdrop || lastKind!==scene || backdrop.width!==960*k) {
      backdrop = ctx.canvas.ownerDocument.createElement('canvas');
      backdrop.width=960*k;backdrop.height=600*k;
      g=backdrop.getContext('2d');
      g.scale(k,k);
      g.lineJoin='round';
      seed=23714;
      if (art) {
        const half=art.naturalHeight/2;
        const y=kind==='clock'||kind==='preparation'?half:0;
        g.drawImage(art,0,y+2,art.naturalWidth,half-4,0,0,960,600);
        if(kind==='preparation'||kind==='arch'){
          g.save();g.scale(960/art.naturalWidth,600/(half-4));g.translate(0,-y-2);
          if(kind==='preparation')printedTicket(334,1232,-.765,196,71);
          else{
            printedTicket(505,215,-.56,80,40);
            printedTicket(549,426,0,74,34);
          }
          g.restore();
        }
      }
      else if (kind==='clock') winter();
      else if (kind==='plaza') plaza();
      else if (kind==='preparation') festivalPrep();
      else if (kind==='arch') festivalGate();
      else coveredWalk();
      lastKind=scene;
    }
    g=ctx;
    g.save();
    g.drawImage(backdrop,0,0,960,600);
    if (kind==='clock'){
      const t=Math.min(10,time), moving=t<10;
      for(const [index,x,y,h] of [[2,571,461,88],[1,755,478,101]]) {
        const cx=x-t*19, cy=y-t*4, size=h-t*3.8;
        poly('#3139507a',cx-9,cy,cx+7,cy-2,cx+size*2.3,cy+size*.82,cx+size*2.05,cy+size*.86);
        JohokuPeople.draw(ctx,cx,cy,{height:size,variant:index,dir:-2.3,moving,phase:t*5.6+index,t:time});
      }
    }else if(kind==='arch'){
      for(const [x,y,kind,dir] of [[406,462,'hero',-.23],[538,464,'visitor',2.82]]){
        poly('#1a181778',x-10,y-3,x+8,y-2,x-35,y+31,x-64,y+30);
        oval('#180e0ba8',x,y,18,4);
        const lead=kind==='hero';
        JohokuPeople.draw(g,x,y,{kind,dir,height:99,t:time,face:lead?pupil.face:undefined,makeover:lead&&pupil.makeover,
          bald:lead&&pupil.bald,outfit:lead?pupil.outfit:undefined});
      }
    }else if(kind==='passage'){
      const f=1-Math.exp(-time*1.1);
      const x=478-111*f, y=330+107*f, r=4+11*f;
      oval('#28182390',x+4,y+2,r*1.25,r*.39);
      g.translate(x,y-r-25*(1-f)*Math.abs(Math.sin(time*6)));
      g.rotate(-f*9.3);
      oval('#432e26',0,0,r+1,r+1);
      oval('#e08a42',0,0,r,r);
      oval('#faefc5',0,0,r*.69,r*.65);
      poly('#29546e',0,-r, r*.83,-r*.37, r*.45,r*.72, -r*.23,r*.15);
    }
    g.restore();
  }
  window.JohokuCourtyard = { draw };
})();
