// Non-interactive school scenes. The lower third may be covered by the dialogue.
(() => {
  'use strict';
  const ink = '#16191f', paper = '#fff2d0', gold = '#e9b969';
  let g, backdrop, lastKind, lastArt, lastTeacher, seed;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function box(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function wash(y, bottom, ...colors) {
    return tint(0,y,0,bottom,...colors);
  }
  function tint(x,y,u,v,...colors) {
    const gradient = g.createLinearGradient(x,y,u,v);
    colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
    return gradient;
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
  function oval(x, y, rx, ry, color, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }
  const contours=new Map();
  function shape(color, d) {
    if (!contours.has(d)) contours.set(d,new Path2D(d));
    g.fillStyle=color;
    g.fill(contours.get(d));
  }
  function pool(x,y,w,h,core,edge,tilt=0) {
    g.save();
    g.translate(x,y);
    g.rotate(tilt);
    g.scale(w,h);
    const fill=g.createRadialGradient(0,0,0,0,0,1);
    fill.addColorStop(0,core);
    fill.addColorStop(.48,edge);
    fill.addColorStop(1,'#00000000');
    box(-1,-1,2,2,fill);
    g.restore();
  }

  // Fine grain follows the long cut of a particular piece of varnished timber.
  function grain(x,y,w,h) {
    for (let i=0;i<h*1.2;i++) {
      const u=x+w*(.5+.48*Math.sin(i*41.3)), v=y+h*(i*.618%1);
      const length=(x+w-u)*(.3+.65*Math.cos(i*2)**2);
      line(i%4?'#351a0e38':'#ffd79450',.28+i%3*.15,u,v,u+length*.4,v+.6*Math.cos(i*.7),u+length,v);
    }
  }

  // A soft-sided shaft through a high window. The two bases may have
  // different widths as the projected light opens towards the viewer.
  function beam(x,y,w,u,v,width,color) {
    g.save();
    const rays=wash(y,v,'#fff9d400',color,'#fff0b400');
    for(let i=0;i<5;i++) {
      const d=i*3;
      poly(rays,x-d,y,x+w+d,y,u+width+d*2,v,u-d*2,v);
    }
    g.restore();
  }
  function writing(text, x, y, size, width, color, serif = false) {
    g.font = 'bold ' + size + 'px ' + (serif
      ? '"Hiragino Mincho ProN","Yu Mincho",serif'
      : '"Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(text, x, y, width);
  }

  function stage(crest) {
    box(0,0,960,600,wash(0,270,'#32231c','#855d3d','#5a3123','#482821'));
    for (let x = 0; x < 960; x += 20) {
      box(x,0,20,265,tint(x,0,x+20,0,'#220f0aa3','#b5844636','#b1815333','#4421134e'));
      box(x, 0, 1, 265, '#201b302b');
      box(x + 1, 0, 1, 261, '#f8df9526');
    }
    pool(480,18,164,74,'#ffd9844d','#d47f2725');
    for (const side of [-1, 1]) {
      g.save();
      if (side > 0) { g.translate(960, 0); g.scale(-1, 1); }
      poly(tint(0,0,113,21,'#2e2420','#6c513d','#978063','#665041'),0,0,113,0,113,242,0,318);
      poly('#95876f', 0, 0, 198, 0, 0, 59);
      line('#fff3d46a', 2, 0, 60, 199, 0);
      for (let i = 0; i < 5; i++) line('#70695c45', 1, i * 22, 58 - i * 6.4, i * 22, 318 - 15 * i);
      box(23, 177, 49, 95, '#604333');
      box(26, 181, 44, 91, '#9c7451');
      box(29, 185, 38, 28, '#374d54');
      box(46, 181, 2, 90, '#6f4a39');
      box(31, 162, 31, 11, '#266154');
      line('#cdfeda', 2.6, 37, 167, 57, 167, 54, 164);
      box(82, 86, 24, 65, '#403e3d');
      box(84, 87, 20, 62, ink);
      for (const y of [97,117,137]) {
        oval(94,y,7.6,8.3,wash(y-8,y+8,'#65605a','#1c1815','#584e45'));
        oval(94,y,4.2,4.8,'#141414');
      }
      box(22,175,51,104,wash(175,279,'#17141198','#29201f49','#0a0a0a82'));
      pool(47,166,35,18,'#86efcf8c','#71c58e32');
      g.restore();
    }
    if (crest) {
      // White difference inverts the crest even where Canvas filters are
      // unavailable. Screening then leaves the wood visible around the brass.
      const plaque=crest.ownerDocument.createElement('canvas');
      plaque.width=plaque.height=124;
      const badge=plaque.getContext('2d');
      badge.drawImage(crest,0,0,124,124);
      badge.globalCompositeOperation='difference';
      badge.fillStyle='#fff';
      badge.fillRect(0,0,124,124);
      badge.globalCompositeOperation='multiply';
      badge.fillStyle=wash(0,124,'#ffefbb','#daa451','#fee5a6');
      badge.fillRect(0,0,124,124);
      g.save();
      g.globalCompositeOperation = 'screen';
      g.drawImage(plaque,449,-1,62,62);
      g.restore();
    } else {
      oval(480, 30, 25, 21, '#534e37');
      writing('J北', 480, 31, 15, 40, gold, true);
    }
    box(115, 60, 730, 188, '#433333');
    box(124, 65, 712, 168, '#281f2b');
    // Back curtains, with deeper burgundy velvet in the wings and a woven border.
    for (let i = 0; i < 44; i++) {
      const x = 128 + i * 16;
      const wing = i < 7 || i >= 37;
      const dyes=wing?['#1c0911','#681922','#951d2c','#4b0c13','#220715']:['#100b10','#29151b','#45202a','#2f151e','#110c13'];
      box(x,69,16,156,tint(x,0,x+16,0,...dyes));
      const fold=i%4;
      line('#d4735333',.9,x+5,89,x+5+fold,169,x+3+fold,222);
      line('#10040955',1.3,x+13,87,x+15-fold,166,x+15,223);
      if (wing) box(x, 216, 16, 4, '#bd863e');
    }
    box(128,86,704,141,wash(86,227,'#10070af5','#1806072b','#3a091500','#10070a7c'));
    box(128, 66, 704, 27, wash(66, 93, '#532033', '#912b3f', '#641e31'));
    for (let x = 128; x < 827; x += 32) {
      poly('#6b2334', x, 89, x + 32, 89, x + 16, 102);
      line('#d39948', 3.6, x, 90, x + 16, 102, x + 32, 90);
      line('#ffdd7d', 1.7, x, 89, x + 16, 100, x + 32, 89);
      line(gold, 1.4, x, 82, x + 16, 94, x + 32, 82);
      line(gold, 1.3, x + 16, 102, x + 16, 107);
    }
    box(128, 69, 704, 2, '#ddad5e');
    box(128, 76, 704, 1, '#c88b50');
    poly(tint(120,225,850,225,'#53311f','#cf9b5b','#956437','#dc9c54','#4a2b1f'),131,225,829,225,853,251,107,251);
    grain(130,225,700,24);
    for (let i = 0; i < 31; i++) line('#75523891', 1.1, 132 + i * 23.2, 226, 109 + i * 24.7, 251);
    box(106, 248, 748, 20, '#5e352e');
    box(106, 248, 748, 4, '#edbe78');
    box(108, 253, 744, 10, '#926441');
    for (const x of [71, 847]) for (let i = 0; i < 4; i++) {
      box(x - i * 2, 246 + i * 6, 43 + i * 4, 6, '#654638');
      box(x - i * 2, 246 + i * 6, 43 + i * 4, 3.8, '#d0a36b');
    }
    // Projection screen and lectern.
    box(308, 93, 344, 135, '#14223253');
    box(313, 97, 334, 124, '#2e2933');
    box(318,102,324,114,wash(102,216,'#a1b8b9','#ebe7cc','#e2decb','#b2b4a4'));
    pool(472,158,162,59,'#ffffe47e','#fff6c848');
    box(306, 93, 348, 7, '#b3afa5');
    box(307, 93, 346, 2, paper);
    writing('学年集会', 480, 143, 36, 274, ink, true);
    line('#577582', 1.6, 389, 169, 571, 169);
    writing('本日の予定　手短に', 480, 190, 19, 265, '#284658');
    oval(252, 237, 45, 5, '#301d286e');
    box(219, 188, 61, 48, '#512d24');
    box(222, 189, 55, 46, '#936139');
    box(226, 196, 47, 34, '#754126');
    grain(228,197,43,31);
    box(215, 184, 69, 7, '#452727');
    box(215, 184, 69, 3, '#d6a360');
    box(216, 233, 67, 5, '#603628');
    line(ink, 2.7, 243, 184, 243, 169, 254, 163);
    line('#363841', 5, 253, 164, 261, 164);
    oval(262, 164, 3, 3, '#7f8889');
    beam(156,-28,21,196,265,140,'#ffda7e09');
    beam(791,-18,13,642,277,126,'#ffe3a607');
    for (const x of [247,712]) pool(x,225,125,55,'#ffc65255','#fca44620');
  }

  function listener(x, y, scale, summer = false, classroom = false, light = .4) {
    g.save();
    g.translate(x,y+rand()*4);
    g.scale(scale,scale);
    const fabric=Math.floor(rand()*4), style=Math.floor(rand()*5), tilt=rand()*4-2;
    const shade=summer?'#655a50':'#08080c';
    const cloth=summer?['#c8b8a4','#c8c4b8','#aaa8a0','#c4b498'][fabric]:
      ['#1d222a','#222a33','#2a3139','#16191d'][fabric];
    const rim=summer?(light>.5?'#fff9dc':'#d8d1ba'):(light>.5?'#ae8d65':'#595b59');
    g.rotate(.029*tilt);
    // The shoulder seams curve with the ribcage. The elbows rest on the table.
    shape(tint(-18,21,16,26,rim,cloth,cloth,shade),
      'M-13 37 C-15 31 -18 25 -20 20 Q-21 16 -15 13 L-6 10 L6 10 L14 13 Q20 15 19 22 L14 36 L12 43 L-14 43 Z');
    shape('#12141b65','M-16 15 Q-7 23 -14 33 L-19 22 Q-12 28 -16 15 M13 14 L18 18 L13 40 L10 36 Q15 22 13 14');
    shape('#1716165e','M-11 29 Q-6 32 10 27 Q3 33 -2 32 L6 35 L-8 33 M-13 21 L-5 24 L-12 24 M12 19 L7 27 L12 24');
    line(rim,.55,-18,18,-14,14,-7,12);
    line('#1719236b',.46,-12,17,-8,18,5,18,12,16);
    line('#fff2ce5e',.46,-11,17.6,-5,18.6,8,18.6);
    if (summer) {
      line('#52423366',.38,0,20,1,31);
      line('#fff5d775',.53,-1,19,0,31);
    }
    shape(tint(-5,6,5,13,'#efc58f','#bd845a','#754e37'),'M-5 4 L5 4 L6 13 L-6 13 Z');
    shape(wash(8,16,summer?'#58534c':'#090a0d',summer?'#e8dfcc':'#343942',shade),
      'M-6 9 Q-1 11 6 9 L7 13 Q1 16 -7 13 Z');
    line(summer?'#f9efce':'#d4be95',.58,-6,9,0,10.2,5,9);
    g.translate(tilt,classroom?1:0);
    g.rotate(tilt*(classroom ? .135 : .088));
    if (style===1) g.scale(.92,1.02);
    if (style===2) g.scale(1.09,.97);
    const skin=tint(-8,-3,8,6,'#ffcf93','#b77c52','#724537');
    oval(-7.4,3,1.9,2.85,skin,-.3);
    oval(7.4,3,1.8,2.85,skin,.3);
    line('#a45a34',.6,-8,2,-7.3,3,-7.5,4.5);
    const crown=style===0?'#443f39':style===2?'#25231f':'#20242c';
    const hair=tint(-7,-8,6,6,light>.56?'#c78b50':'#6a6360',crown,'#131217','#0a090a');
    shape(hair,'M-6 7 Q-10 1 -8 -5 C-5 -14 7 -12 8 -5 Q10 -1 6 7 L3 10 L0 9.4 L-4 9 Z');
    if(style===0) {
      oval(0,-1.4,7.9,9.5,tint(-7,-7,8,6,'#736252','#34302d','#191515'));
      shape('#ab6e48','M-6 7 Q0 9 6 7 L5 9 L-5 9 Z');
    }else if(style===1 || style===2) {
      shape(hair,'M-9 2 Q-10 -11 0 -11 Q10 -11 9 2 L7 5 L6 3 L5 7 L-6 7 L-6 3 L-7 5 Z');
      line('#cfb29073',.42,-6,6,-1,6.4,5.4,6);
    }else {
      shape(hair,'M-8 1 Q-9 -4 -7 -7 L-9 -6 Q-7 -10 -3 -10 L-5 -11 Q0 -12 3 -10 L3 -11 Q8 -10 9 -4 L8 -5 L8 1 Q6 -3 3 -5 Z');
      shape('#08080cbd','M-7 4 L-5 7 L-6 4 L-2 7 L1 4 L1 7 L6 3 L5 6 L7 4 L5 8 L4 10 L2 9.3 L0 10 L-2 9 L-5 10 Z');
    }
    for(let i=0;style!==0 && i<7;i++) {
      const x=-6+i*1.65;
      line(i%2?'#c0b08e32':'#0c0c1048',.43,x+tilt,-7+i*.13,x,-5+Math.cos(i+style),x-tilt*.6,-3+Math.sin(i+tilt));
    }
    if (style===4 || style===1 || style===2) {
      for(const s of [-1,1]) {
        line('#161511',1.1,s*10,-1,s*8,.5,s*7,2.5);
        line('#dfd9c9',.48,s*10,-1.6,s*8,.3,s*7,2.3);
        if(s*tilt>1)line('#cdc1a5',.68,s*9.8,-1,s*10.7,1,s*10,3);
      }
    }
    if (light>.5) {
      line('#ffd38c',.64,-8,0,-8,-3,-6,-7,-3,-9);
      pool(-6,-6,9,8,'#ffbf6538','#ffbf6516');
    }
    g.restore();
  }

  function hall(crest) {
    stage(crest);
    box(0,271,960,329,wash(270,600,'#3c2519','#734d32','#412d25','#221a1c','#130e12'));
    for(const x of [246,710])pool(x,282,128,51,'#f2b96764','#ffc36a21');
    for (let i = -16; i <= 16; i++) line('#301f234a', 1.3, 480 + i * 30, 271, 480 + i * 53, 600);
    for (const s of [-1, 1]) for (const i of [119, 160]) {
      line('#f1c585', 1.6, 480 + s * i, 271, 480 + s * i * 1.77, 600);
    }
    for (let row = 0; row < 8; row++) {
      const scale = 0.8 + row * 0.077;
      const y = 292 + row * 31 + row * row * 1.65;
      const step = 38.6 * scale;
      for (const block of [-1, 0, 1]) {
        const count = block ? 7 : 8, w = count * step;
        const x = 480 + block * step * 8.86 - w * 0.5;
        if (x > 960 || x + w < 0) continue;
        box(x - 4, y + 15, w + 8, 28 * scale, '#231a298c');
        for (const edge of [x + 4, x + w - 4]) box(edge, y + 9, 3.5, 27 * scale, '#433936');
        box(x, y + 2, w, 14, '#624b35');
        box(x,y-1,w,12*scale,wash(y,y+12*scale,'#91653c','#bc9055','#7e532f','#4b2c1a'));
        grain(x,y,w,10*scale);
        box(x,y-1,w,1.3,'#f1c688');
        for (let col = 0; col < count; col++) {
          const px = x + (col + 0.5) * step;
          if (rand() < 0.5) box(px - 17 * scale, y + 2, 11 * scale, 6 * scale, paper);
          listener(px,y+1,scale,false,false,Math.cos(row*.76+block*1.9-col*.16)*.7);
          const back = y + scale * 31;
          box(px - 14 * scale, back, 28 * scale, scale * 11, '#142b31');
          box(px-13*scale,back+1,26*scale,6*scale,wash(back,back+7*scale,'#4f614c','#25372d','#18221c'));
          line('#7a917c', 1.4, px - 11 * scale, back + 2, px + 10 * scale, back + 2);
        }
      }
    }
    g.save();
    g.globalCompositeOperation='multiply';
    box(0,267,960,333,wash(267,600,'#3528141f','#4131275e','#3b2a2ca3'));
    g.restore();
    beam(885,29,32,42,545,143,'#ffffde05');
    beam(102,66,12,702,521,118,'#ffefbf04');
  }

  const spines = [paper,'#374756','#883527','#5f684b','#c38939','#caba94',
    '#45675e','#62372a','#ad9e88','#7c857e','#322b30'];

  // Interpolate each shelf and the tops of the books between the uprights.
  function bookcase(x, top, base, end, farTop, farBase, rows) {
    const width = end - x, dx = (farTop - top) / width, dy = (farBase - base) / width;
    poly('#4c322a', x, top, end, farTop, end, farBase, x, base);
    const pitch = (base - top) / rows, distant = (farBase - farTop) / rows;
    const wood = wash(top, base, '#dda165', '#a4663e', '#754834');
    for (let i = 1; i <= rows; i++) {
      const y = top + i * pitch - 3, y2 = farTop + i * distant - 3;
      const slope = (y2 - y) / width;
      for (let u = 4; u < width - 5;) {
        const h = (pitch + (dy - dx) * u / rows) * (0.58 + rand() * 0.24);
        const b = Math.min(width - u - 2, Math.max(2.8, h * (0.12 + rand() * 0.25)));
        const foot = y + u * slope;
        const color = spines[Math.floor(rand() * spines.length)];
        box(x + u, foot - h, b - 0.45, h, color);
        box(x + u, foot - h, 0.9, h, '#fff9e076');
        box(x + u, foot - h * 0.8, b - 0.5, Math.max(1, h * 0.12), '#352d375e');
        if (b > 4) box(x + u + 0.6, foot - 6, b - 1.8, 4.3, '#fbeed8');
        if (b>5.3) {
          box(x+u+b-1.3,foot-h,.9,h,'#2017125c');
          for(let n=0;n<4;n++)box(x+u+b*.4,foot-h*.6+n*2,.95,1.2,'#18131088');
        }
        u += b;
      }
      // Shadow of the shelf above falls across the spines, deeper on the left.
      const t=y-pitch, t2=y2-distant;
      poly('#160e0d6e',x,t,end,t2,end,t2+distant*.28,x,t+pitch*.43);
      line('#2215158f',2,x,y-3,end,y2-3);
      line(wood, 4.5, x, y, end, y2);
      line('#ffd397', 1.3, x, y - 2, end, y2 - 2);
    }
    box(x, top, 5, base - top, wood);
    box(x + 1, top, 1.7, base - top, '#ffd293');
    line(wood, 6, x, top, end, farTop);
    line('#fed094', 1.4, x, top - 3, end, farTop - 3);
    box(end - 3, farTop, 3, farBase - farTop, wood);
  }

  function readingRoom() {
    box(0,0,960,600,tint(20,10,820,174,'#6a5d4d','#8d8878','#a49a84','#d5c299'));
    box(0,201,960,399,wash(201,600,'#3b4131','#90905a','#736c45','#373524'));
    // A strip of blue carpet marks the window carrels.
    poly('#435a63',686,214,960,230,960,600,774,600);
    for (let i = 0; i <= 9; i++) {
      const y = 216 + 15 * i + i * i * 3.6;
      line('#3648432b', 1.3, 0, y, 960, y);
      line('#edf4b933', 1, 0, y + 2, 960, y + 2);
    }
    for (let i = -10; i < 11; i++) {
      line('#3e514432', 1, 480 + i * 27, 209, 480 + i * 132, 600);
      line('#a5aeab55', 1.1, 480 + i * 32, 113, 480 + i * 101, 0);
    }
    for (let i = 0; i < 520; i++) box(rand() * 960, 245 + rand() * 355, 2.4, 1.1, '#2636391f');
    // Narrow fluorescent strips follow the one-point perspective of the ceiling.
    for (const y of [24, 73, 103]) {
      const scale = (151 - y) / 153;
      for (const i of [-3, -1, 1, 3]) {
        const x = 480 + 154 * i * scale, end = 480 + 154 * i * scale * 0.74;
        const len = scale * 35;
        poly('#a9aeaa', x - 21 * scale, y - 4, x + 21 * scale, y - 4, end + 14 * scale, y + len, end - 14 * scale, y + len);
        poly('#fffff0', x - 18 * scale, y - 1, x + 18 * scale, y - 1, end + 12 * scale, y + len, end - 12 * scale, y + len);
        line('#d4e4dc', 1.3, x, y, end, y + len);
      }
      if (y < 100) for (let j = 0; j < 4; j++) {
        box(480 - 21 * scale, y + j * 2.8, 42 * scale, 1.1, '#6b777a');
      }
    }
    // Recessed window wall. Sunlit foliage remains behind the frames.
    poly(wash(32,262,'#7c98a9','#b2cece','#f5eaca','#8c9674'),720,113,960,27,960,328,720,219);
    // The bronze window frames hold the view of a thin stand of trees.
    for(let n=0;n<12;n++) {
      const x=729+n*20, h=166+19*Math.sin(n*2.1);
      line('#635843',2.1,x,220,x-3,h+15,x+2,h-3);
      for(let i=0;i<7;i++){
        const v=h+i*5,u=x+Math.sin(i+n*3)*(9+i*3);
        line('#655b46',.8,x-1,v+10,u,v-6,u-2,v-15);
        for(let j=0;j<8;j++)oval(u+rand()*12-7,v-rand()*12,rand()*7,rand()*5,
          ['#5a6a45a1','#536242ac','#887634a8','#aaa6448c'][j%4]);
      }
    }
    for (const x of [723, 768, 827, 899, 960]) {
      const k = (x - 720) / 240;
      box(x - 6, 112 - 84 * k, 10, 111 + 193 * k, '#586e71');
      box(x - 3, 112 - 84 * k, 6, 111 + 193 * k, '#e2e5d8');
    }
    line('#fcffeb', 9, 720, 112, 960, 26);
    line('#788e91', 5, 720, 152, 960, 141);
    line('#fff9dd', 3.5, 720, 154, 960, 143);
    line('#9c7457', 9, 720, 217, 960, 291);
    line(paper, 5, 720, 215, 960, 289);
    for (let i = 0; i < 5; i++) {
      const x = 359 + i * 73;
      bookcase(x, 133, 228, x + 73, 133, 228, 5);
    }
    oval(556, 118, 13.5, 13.5, ink);
    oval(556, 118, 11.5, 11.5, paper);
    line(ink, 1.8, 550, 118, 556, 118, 556, 110);
    const edge = [-4, 120, 215, 288, 346, 396];
    for (let i = 0; i < edge.length - 1; i++) {
      const x = edge[i], end = edge[i + 1];
      bookcase(x, 50 + x * 0.207, 387 - x * 0.39, end, 50 + end * 0.207, 387 - end * 0.39, 7);
    }
    poly('#70412c', 196, 155, 317, 171, 317, 297, 196, 340);
    bookcase(178, 148, 338, 316, 172, 296, 5);
    box(162, 148, 19, 191, '#935b3c');
    box(164, 149, 5, 189, '#d49657');
    box(315, 171, 40, 125, '#b17447');
    box(319, 174, 32, 119, '#ce965f');
    box(318, 187, 34, 21, '#fff0c7');
    writing('文学', 335, 198, 12, 30, '#663e2e');
    box(161,148,20,193,tint(161,0,181,0,'#3b2014be','#db994259','#240f0aac'));
    grain(320,215,33,76);
    g.save();
    g.globalCompositeOperation='multiply';
    box(0,221,960,379,tint(50,265,841,329,'#24161bd4','#52504770','#6d635200'));
    g.globalCompositeOperation='screen';
    for(let i=0;i<4;i++) {
      const x=711+i*68,y=221+i*19;
      const sun=tint(x,y,x-490,y+158,'#fff2a881','#f8ca6674','#e7c17900');
      poly(sun,x,y,x+58,y+15,x-415,y+232,x-530,y+190);
    }
    g.restore();
  }

  // A side view shared by the readers and basketball players. All faces point
  // right in local coordinates, with a short school cut and visible ears.
  function profile(variant,glasses,sports=false) {
    const skin=tint(-8,6,7,-4,'#77402b','#b6734b','#d39a64','#ffe1a7');
    shape(skin,'M-8 -3 Q-5 -13 6 -8 Q10 -6 9 0 L11 3 L9 4 Q8 10 5 10 L-2 8 L-7 4 Z');
    shape('#703e2d66','M3 1 L7 2 L4 4 L7 8 L5 9 Q-1 9 -3 3 Z');
    const hair=tint(-6,6,1,-11,'#151318','#100f11','#252528','#464542');
    if (sports && variant===0) {
      shape(tint(-9,0,8,-8,'#191716','#292729','#605448'),
        'M-7 7 Q-12 -2 -7 -8 Q1 -14 9 -7 L8 -5 L1 -5 Q-3 1 -6 2 Z');
    } else {
      const cut=[
        'M-8 7 Q-13 -3 -8 -9 C-2 -15 10 -11 10 -3 L2 -3 L-1 3 L-4 0 L-5 7 Z',
        'M-8 7 Q-13 -4 -7 -9 Q0 -15 7 -9 Q11 -7 11 -2 L3 -2 L2 -4 L1 -1 L-2 3 L-5 2 L-5 7 Z',
        'M-7 8 Q-11 1 -9 -5 L-11 -4 Q-9 -10 -4 -10 L-6 -11 Q7 -14 10 -7 L9 -5 L11 -3 L5 -4 L6 -2 L0 -3 L-2 4 L-5 3 L-5 7 Z',
        'M-9 5 Q-14 -4 -8 -10 Q8 -16 11 -3 L8 -2 L3 -2 L0 -3 L-2 2 L-4 1 L-5 7 Z'
      ];
      shape(hair,cut[variant]);
      for(let i=0;i<7;i++) {
        const x=2*i-7;
        line(i%2?'#bca98549':'#17171970',.56,x-1,-9+Math.abs(x)*.32,x+.3,-7,x+.7,-4.8+Math.sin(i));
      }
      line('#d9c49e76',.67,1,-10,5,-9,8,-7);
    }
    oval(-3,2,1.9,2.65,'#bd7c51',-.37);
    line('#815336',.65,-4,1,-3,1,-2,3);
    line('#573223',.95,3,-1.3,6,-1.4,8,-.7);
    line('#231512',.87,4,1,6.4,1.45,7.8,1.15);
    oval(6.1,1.8,.78,.85,'#241817');
    line('#8c4632',.7,6.4,6.7,8.8,6.2);
    if(glasses) {
      line('#211f1f',1.1,-3,.3,3,1.2);
      line('#ccc7b1',.48,-3,-.07,3,.8);
      g.strokeStyle=sports?'#171718':'#3c3836';
      g.lineWidth=sports?1.16:.87;
      g.beginPath();g.ellipse(6.25,1.65,3.8,3.14,.12,0,Math.PI*2);g.stroke();
      line('#eddec0',.55,2.6,1.25,3.75,-.45,6,-1.14,9,-.44);
      line('#ffffd9',.73,7.8,.2,8.8,1.8);
      line('#433d35',.8,10,1,11,1.6);
    }
  }

  function reader(x, sign, variant) {
    g.save();
    g.translate(x,0);
    g.scale(sign,1);
    const uniform=variant===2;
    const shirt=uniform?['#14141a','#2c333c','#474747']:['#777069','#bebaaa','#f5edd4'];
    const shadow=uniform?'#080a10':'#605651';
    box(-22,-42,40,54,'#33332a');
    box(-20,-40,36,51,wash(-40,7,'#726039','#546247','#152218'));
    shape(tint(-21,-30,21,-22,...shirt),
      'M-22 3 Q-22 -12 -19 -24 Q-15 -45 6 -50 Q20 -43 23 -26 L23 5 Z');
    shape('#13101050','M-16 -4 Q-12 -19 -7 -30 Q-3 -22 -7 -16 L5 -23 Q-8 -8 13 -17 Q1 -7 13 -6 Z');
    line('#2b221852',1.3,7,-25,0,-12,13,-15);
    line('#f8dca749',1.3,-9,-14,-2,-11,6,-14);
    line(shadow,1,-11,-36,-4,-42,4,-44);
    poly('#a96442',1,-41,4,-52,16,-47,11,-37);
    poly(uniform?'#373e43':'#f8edcf',-.5,-48,11,-39,12,-31,-1,-37,-4,-43);
    line(shadow,.9,-3,-42,10,-35,15,-6);
    line('#fff4d649',.8,11,-35,14,-6);
    for(let i=0;i<4;i++)oval(11+i,-30+i*6,.98,1,uniform?gold:shadow);
    g.translate(7+variant*2.35,-54+(variant%2?1.5:-1.6));
    g.rotate(.41+variant*.103);
    g.scale(1.37,1.37);
    profile(variant,variant!==0);
    g.restore();
  }

  function notebook(sign, variant) {
    g.save();
    g.scale(sign, 1);
    poly('#964927', -24, 10, 29, 10, 37, 35, -30, 35);
    poly('#fcf8dd', -23, 9, 4, 9, 4, 33, -28, 32);
    poly('#fffef0', 4, 9, 29, 9, 35, 32, 4, 33);
    line('#abb9b9', 1.3, 4, 9, 4, 32);
    for (let i = 0; i < 5; i++) {
      const y = 13 + i * 3.6;
      line('#81989c', 0.95, -19 - i, y, -1, y);
      line(i === 2 ? '#eda328' : '#849ba5', i === 2 ? 2 : 1, 9, y, 25 + i, y);
    }
    const uniform = variant === 2;
    const hand=-9+variant*3,grip=14+variant*2;
    for(const side of [-1,1]) {
      const x=side*13,end=side*(side>0?23+variant:23+variant*2);
      const height=side>0?2+variant:8+variant;
      const reach=side>0?19-variant:hand;
      line('#3523204a',10,end+2,height+2,reach+2,grip+3);
      const skin=tint(end,height,reach,grip,'#935338','#e7b27f','#c38458');
      line(skin,7.6,end,height,reach,grip);
      const sleeve=tint(end-8,3,end+8,6,...(uniform?['#0a101a','#1c222d','#495055']:['#7b7063','#c1bcae','#fff6e2']));
      const cuff=x*.34+end*.66,cy=height*.66-9.5;
      line(skin,9,cuff,cy,end,height);
      line(sleeve,13,x,-30,cuff,cy);
      line('#25151065',1.2,cuff-4,cy+4,cuff+4,cy+2);
      line('#fff8e466',.8,cuff-4,cy+3,cuff+4,cy+1);
      line('#34231b3c',1.2,x-3,-29,cuff+3,-16,cuff-4,-18);
      if(uniform)line(sleeve,10,cuff,cy,end,height);
      if(uniform)line(sleeve,10,end,height,reach*.66+end*.34,grip-3);
      line('#1518194a',1.5,x-3,-30,x,-24,x+6,-22);
      oval(reach,grip,4.8,3.6,'#c68b5d',.3);
      for(let i=0;i<3;i++)line('#eabd8e',1.24,reach-3+i*1.5,grip,reach-3+i*1.8,grip+4);
    }
    line(ink,2.4,hand-8,grip-14,hand+5,grip+6);
    line('#dba552',1.4,hand-7,grip-13,hand-5,grip-10);
    line('#eac18a',2.56,hand-2,grip-2,hand+3,grip);
    box(-45, 22, 11, 13, '#6a4033');
    box(-45, 20, 11, 13, ['#375062', '#7b4036', '#4e725d', '#405172'][variant]);
    box(-42, 20, 1.4, 13, '#8aa9ae');
    g.restore();
  }

  function desk(x, y, scale, students, carrels = false) {
    const width = students.length * 108;
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    pool(width*.35,90,width*.84,32,'#1a110ed9','#18100fb8');
    poly('#180f1270',-93,112,1,62,width-4,64,width,92,width-135,142,-115,142);
    for (const px of [0, width - 11]) {
      box(px, 14, 12, 80, '#673921');
      box(px + 1, 23, 8, 71, '#ae6539');
    }
    box(3, 40, width - 6, 41, '#884c2e');
    box(6,52,width-12,29,wash(52,81,'#492918','#774528','#633319'));
    grain(7,54,width-14,26);
    if (carrels) box(-3, -38, width + 6, 41, '#a6633a');
    students.forEach((v, i) => reader(i * 108 + 54, i % 2 ? -1 : 1, v));
    box(-9, 40, width + 18, 10, '#693c2b');
    box(-9, 41, width + 18, 6, '#b87140');
    poly(tint(0,0,width,19,'#88502c','#b8743b','#da9654','#b7763e'),0,0,width,0,width+9,43,-9,43);
    grain(1,0,width-2,42);
    poly('#ffeb9a40',width*.52,0,width*.87,0,width*.62,43,width*.22,43);
    line('#ffce8c', 2, -8, 43, width + 8, 43);
    students.forEach((v, i) => {
      g.save();
      g.translate(i * 108 + 54, 0);
      notebook(i % 2 ? -1 : 1, v);
      g.restore();
    });
    if (carrels) for (let i = 0; i <= students.length; i++) {
      const x = i * 108;
      poly('#a45e39', x - 2, -54, x + 9, -54, x - 11, 4, x - 11, 44, x - 16, 44, x - 16, 1);
      poly(tint(x-11,0,x+11,4,'#704024','#955123','#cb8e48'),x+9,-54,x+11,0,x-11,43,x-11,3);
      line('#ffd18c', 3.2, x - 11, 43, x - 11, 3, x + 9, -54);
    }
    g.restore();
  }

  // The slim circular paperback racks have white disc tops and a wire lip on each tier.
  function rack(x, y, scale) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    oval(4, 1, 43, 12, '#192e373b');
    oval(0, -5, 31, 9, '#42535b');
    oval(0, -8, 30, 8, '#d8dbce');
    box(-5, -194, 10, 185, '#5f6867');
    box(-28, -192, 56, 166, '#596063');
    for (let i = 0; i < 5; i++) {
      const top = -194 + i * 34;
      for (const j of [-2, -1, 0, 1, 2]) {
        const col = j * (19.5 - Math.abs(j) * 3) - 8, row = top + 8 - j * j * 1.7;
        const color = spines[Math.floor(rand() * spines.length)];
        box(col, row, 16, 30, '#655756');
        box(col, row, 15, 29, color);
        box(col + 2, row + 2, 11, 5, paper);
        box(col + 3, row + 3, 9, 1.5, ink);
        if((i+j)%3===0) {
          oval(col+8,row+14,4.6,4.6,'#ffde97');
          poly('#2e3348',col+1,row+21,col+8,row+12,col+10,row+15,col+14,row+11,col+14,row+22);
        } else {
          box(col+2,row+10,11,12,'#f7eec853');
          for(let r=0;r<5;r++)box(col+3,row+11+r*2,4+rand()*5,.75,r===0?ink:'#4a302894');
        }
        box(col+1,row,.72,28,'#eec89162');
        line('#dce9e8', 1.2, col, row + 15, col, row + 29, col + 16, row + 29);
      }
      line('#dadfdc', 2.3, -35, top + 21, -15, top + 26, 15, top + 26, 35, top + 21);
    }
    box(-32,-190,64,163,tint(-32,0,32,0,'#14121493','#34231709','#ffe6b312','#23211b5c'));
    oval(0,-194,40,10.8,'#524e42');
    oval(0,-197,40,10.3,tint(-33,-198,40,-198,'#ada68f','#e8dec7','#fff4cc'));
    g.restore();
  }

  function library() {
    readingRoom();
    pool(900,135,235,175,'#fffae378','#fff1bc3a');
    // An empty chair just behind the revolving paperback racks.
    poly('#24171380',90,412,147,413,126,432,45,436);
    for(const x of [101,136])line('#39332b',3,x,369,x-2,416);
    box(94,353,48,26,wash(353,379,'#935634','#6e3d21'));
    grain(96,353,44,26);
    desk(393, 248, 0.67, [0, 1, 2]);
    desk(734, 273, 0.86, [1, 0], true);
    desk(184, 343, 1.09, [0, 3, 2]);
    rack(141, 397, 0.84);
    rack(65, 430, 0.96);
    desk(733, 410, 1.12, [0, 1], true);
    // A freestanding stack, looking past the magazines to the seats by the windows.
    poly('#190e1475',564,491,710,473,710,532,469,586,440,554);
    bookcase(564, 346, 530, 710, 346, 530, 5);
    box(634, 346, 6, 184, '#b47544');
    box(635, 346, 2, 184, '#e5ac6f');
    poly('#643c32', 572, 347, 590, 312, 683, 312, 695, 347);
    poly('#fff5d5', 591, 315, 681, 315, 692, 346, 580, 346);
    writing('静かに', 636, 332, 20, 89, '#a54530');
    rack(754, 616, 1.03);
    rack(864, 666, 1.18);
    // The nearest reader has his back to us, with baskets of books across the table.
    poly(wash(484,600,'#81431d','#bf8242','#9b602b'),62,493,475,493,526,600,10,600);
    grain(63,494,414,105);
    for (let i = 0; i < 4; i++) {
      const x = 68 + i * 103;
      box(x, 478, 91, 44, '#754634');
      for (let j = 0; j < 10; j++) {
        const h = 28 + rand() * 19, left = x + 3 + j * 8.6;
        const color = spines[Math.floor(rand() * spines.length)];
        box(left, 512 - h, 8, h, color);
        box(left + 1, 513 - h, 6, 4, paper);
        box(left + 2, 519 - h, 1.2, h / 2, '#55342487');
      }
      box(x, 505, 91, 16, '#cf8e55');
      box(x, 505, 91, 2, '#ffcb95');
      box(x + 27, 510, 37, 6, '#ffefd0');
    }
    poly(paper, 198, 534, 332, 534, 348, 593, 194, 593);
    for (let j = 0; j < 6; j++) box(215, 544 + j * 7, 104, 1.4, '#79a0ad');
    line('#462b1e4f',22,281,589,312,577,301,556);
    line(tint(277,587,319,549,'#855634','#fbcc95','#c48252'),18,278,585,310,573,302,554);
    line(ink,3.9,306,516,290,558);
    line('#f7c380',3.8,304,523,305,518);
    oval(299,545,11,9,'#c78356',.4);
    for(let j=0;j<3;j++)line('#f3be84',3.35,294+j,547-j*4,302+j*2,551-j*4);
    g.save();
    g.translate(237,517);
    g.scale(-3.6,3.6);
    listener(0,0,1,true,true,.84);
    g.restore();
    g.save();
    g.globalCompositeOperation='multiply';
    box(0,0,960,600,tint(0,410,910,196,'#271916a5','#78593671','#a1907333','#fffacb00'));
    g.globalCompositeOperation='screen';
    beam(827,107,37,65,640,215,'#ffdf9709');
    beam(947,122,81,309,697,154,'#fff1a90d');
    pool(944,178,167,205,'#ffffd95c','#ffdc7319');
    g.restore();
  }

  function parquet() {
    box(0,277,960,323,wash(277,600,'#6a432b','#b6733c','#d69750','#8c522c'));
    // Glossy strips of timber diverge towards the near edge of the court.
    const woods = ['#fff3b457','#f8e89531','#88432342','#f1aa4442','#8e461e57'];
    for (let i = 0; i < 92; i++) {
      const start = i * 10.5;
      const px = (u, v) => 384 + (start + u - 384) * (1 + v * 3.5);
      for (let a = 0; a < 1;) {
        const b = Math.min(1, a + (0.08 + rand() * 0.28) * (1 + a * 3.5));
        const y = 277 + a * 323, end = 277 + b * 323;
        const color = woods[Math.floor(rand() * woods.length)];
        poly(color, px(0,a), y, px(10.5,a), y, px(10.5,b), end, px(0,b), end);
        line('#64402751', 0.8, px(10.5,a), y, px(0,a), y, px(0,b), end);
        for (let j=0;j<9;j++) {
          const offset = rand() * 10;
          const mid=a+(b-a)*rand();
          line(j%3?'#532b1742':'#f9d89354',.25+rand()*.74,
            px(offset,a),y,px(offset+.25*Math.sin(i),mid),277+mid*323,px(offset,b),end);
        }
        a = b;
      }
    }
    const red = '#a02b36';
    poly(red, 40, 283, 45, 283, 447, 600, 421, 600);
    poly(red, 946, 326, 955, 326, 574, 600, 547, 600);
    poly(red, 182, 397, 178, 393, 791, 342, 796, 345);
    line(red, 2.4, 46, 289, 767, 305, 811, 341, 787, 344);
    line('#fff3bfcb', 2.5, 54, 346, 395, 328, 356, 293);
    line('#fff3bfd6', 3, 117, 570, 965, 436);
    // Long patches of window light follow the far wall down the varnish.
    g.save();
    g.globalCompositeOperation='multiply';
    box(0,277,960,323,wash(277,600,'#402628','#8b6160','#af9172','#594641'));
    g.globalCompositeOperation='screen';
    for(let i=0;i<5;i++) {
      const x=432+97*i;
      for(let row=0;row<3;row++) {
        const dx=149*row, y=299+i*4+row*81;
        const light=wash(y,y+90,'#ffefac60','#ffc96f3b','#f8b9632b');
        for(let j=0;j<3;j++) {
          const u=x-dx+j*34;
          g.globalAlpha=.55;
          poly(light,u,y,u+30,y+1,u-101,y+78,u-136,y+77);
          g.globalAlpha=.32;
          poly(light,u-2,y-3,u+33,y-2,u-96,y+80,u-139,y+81);
        }
      }
    }
    g.restore();
    // Broken vertical highlights from the banks of overhead lights.
    for (let i = 0; i < 26; i++) {
      const x = rand() * 990, y = 304 + rand() * 225;
      const width = 2 + (y - 285) * 0.033;
      g.save();
      g.translate(x, y);
      g.rotate(-0.11);
      g.scale(width * 3, 42 + width * 3);
      const reflection = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      reflection.addColorStop(0, '#fffff9a8');
      reflection.addColorStop(0.5, '#fffdfb44');
      reflection.addColorStop(1, '#fffffb00');
      oval(0, 0, 1, 1, reflection);
      g.restore();
      for (let j = 0; j < 20; j++) {
        const dy = (rand() - 0.5) * width * 8;
        oval(x+dy*.11,y+dy,(.23+rand())*width,.42+rand()*.68,'#fffce894');
      }
    }
  }

  function gymWalls() {
    for (const side of [-1, 1]) {
      const width = side === 1 ? 562 : 398;
      const x = t => 398 + side * width * t;
      const high = t => 161 - t * (side === 1 ? 91 : 61);
      const low = t => 280 + 25 * t;
      poly(wash(96,295,'#261a13','#785433','#412615'),x(0),155,x(1),high(1),x(1),low(1),x(0),low(0));
      for (let i = 0; i < 24; i++) {
        const t = i / 24;
        line('#422b2854', 1.3, x(0), high(0) * (1 - t) + low(0) * t, x(1), high(1) * (1 - t) + low(1) * t);
      }
      for(let i=0;i<62;i++) {
        const a=i/62,b=a+1/160;
        line(i%3?'#48261742':'#fac8891c',.8,x(a),high(a),x(a),low(a));
        line('#f1c58617',.68,x(b),high(b),x(b),low(b));
      }
      line('#301d13',4,x(0),low(0)-2,x(1),low(1)-2);
      line('#e6b77e',.85,x(0),low(0)-4,x(1),low(1)-4);
      const count = side === 1 ? 6 : 4;
      for (let i = 0; i < count; i++) {
        const a = Math.pow(i / count, 1.38), b = Math.pow((i + 1) / count, 1.38);
        const left = x(a) + side * 5, right = x(b) - side * 5;
        const top = t => side === 1 ? 192 - t * 54 : 210 - t * 14;
        const bottom = t => 244 + t * 2;
        line('#4f3930', 7, x(a), high(a), x(a), low(a));
        line('#d5a66b', 2, x(a) + 3, high(a), x(a) + 3, low(a));
        poly(wash(170,244,'#0e1517','#233035','#141f22'),left,top(a),right,top(b),right,bottom(b),left,bottom(a));
        for (let k = 0; k < 9; k++) {
          const t = a + (b - a) * k / 9, col = left + (right - left) * k / 9;
          const stripe=(right-left)/9;
          box(col,top(t),stripe,bottom(t)-top(t),tint(col,0,col+stripe,0,'#141c1b','#33413a','#111718'));
        }
        line('#ebcc9d', 2, left, top(a), right, top(b));
        if (side === 1) {
          const h1 = 13 + a * 16, h2 = 13 + b * 16;
          poly(wash(top(b),top(a)+h1,'#86999b','#e9e4cd','#b39c70'),left,top(a),right,top(b),right,top(b)+h2,left,top(a)+h1);
          pool((left+right)/2,top(b)+h2*.4,Math.abs(right-left)*.78,h2*2,'#fff4bf8c','#fbe78533');
          for (const v of [0.5, 1]) line('#e2e7d0', 2, left, top(a) + h1 * v, right, top(b) + h2 * v);
          for (let k = 0; k <= 3; k++) {
            const t = a + (b - a) * k / 3, col = left + (right - left) * k / 3;
            box(col - 1.3, top(t), 2.7, 13 + t * 16, '#f4ebce');
          }
        }
        if (i % 2 === 1) {
          const mid = x((a + b) * 0.5), h = 22 + i * 4;
          box(mid - h / 2, low(a) - h, h, h, '#473a30');
          box(mid-h/2+2,low(a)-h+2,h-4,h-2,tint(mid-h/2,0,mid+h/2,0,'#45291a','#895936','#512f21'));
          box(mid - h / 2 + 4, low(a) - h + 4, h - 8, h * 0.24, '#283f40');
          box(mid, low(a) - h, 2, h, '#462e24');
        }
        const glow = g.createRadialGradient(x(a), high(a), 0, x(a), high(a), 65);
        glow.addColorStop(0, '#ffefae7a');
        glow.addColorStop(1, '#ffefae00');
        oval(x(a), high(a), 65, 65, glow);
      }
      line('#2b3133', 7, x(0), 244, x(1), 249);
      line('#2b3133', 2, x(0), 236, x(1), 232);
      line('#bc9866', 1.4, x(0), 241, x(1), 246);
      for (let i = 0; i <= 27; i++) box(x(i / 27), 235 - i * 0.12, 1.2, 10 + i * 0.3, '#292f32');
    }
  }

  function gymRoof() {
    g.save();
    path([0, 0, 960, 0, 960, 71, 398, 162, 0, 101]);
    g.clip();
    box(0,0,960,165,wash(0,165,'#231e1b','#575247','#40382b'));
    for (let i = -70; i < 75; i++) {
      const x = 397 + i * 15;
      line('#38373473', 5, x, -2, 397 + i * 2.6, 162);
      line('#dcceaa40',2,x+4,-2,397+i*2.6,162);
    }
    for (const x of [-390, -120, 136, 365, 640, 920, 1230]) {
      line('#473424', 8, x, 0, 397 + (x - 397) * 0.16, 162);
      line('#d9a043', 5, x, 0, 397 + (x - 397) * 0.16, 162);
    }
    g.restore();
    for (const y of [164, 123, 61]) {
      for (const s of [-1, 1]) {
        const end = s === 1 ? 966 : -6;
        const top = x => y - Math.abs(x - 398) * 0.16;
        const height = 15 + (164 - y) * 0.08;
        for (let i = 0; i < 14; i++) {
          const x = 398 + (end - 398) * i / 14, next = x + (end - 398) / 14;
          line('#8d5720', 4.6, x, top(x) - height, (x + next) / 2, top((x + next) / 2), next, top(next) - height);
          line('#b78333',2.6,x,top(x)-height,(x+next)/2,top((x+next)/2),next,top(next)-height);
          line('#f3b658',.78,x+1,top(x)-height,(x+next)/2+1,top((x+next)/2));
          line('#402309',.95,x-1,top(x)-height+1,x-1,top(x));
        }
        for (const offset of [0, height]) {
          line('#6f4b22', 6, 398, y - offset, end, top(end) - offset);
          line('#e3a640', 4, 398, y - offset - 1, end, top(end) - offset - 1);
          line('#f4cc69', 1, 398, y - offset - 3, end, top(end) - offset - 3);
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      const y = [22, 71, 115, 150][i], r = 9 - i * 1.2;
      const spacing = [236, 181, 133, 84][i];
      for (let j = -4; j <= 5; j++) {
        const x = 405 + (j + 0.5) * spacing, h = y - Math.abs(j * spacing) * 0.092;
        if (x < -14 || x > 974 || h < -10) continue;
        const light = g.createRadialGradient(x, h, 1, x, h, r * 4.5);
        light.addColorStop(0, '#fffde9');
        light.addColorStop(0.28, '#c6e6ff96');
        light.addColorStop(1, '#afdaff00');
        line('#422f29', 1.6, x, h - 16, x, h - 3);
        oval(x, h - 3, r + 2, r * 0.56, '#96a0a1');
        oval(x, h, r * 4.5, r * 4.5, light);
        oval(x, h, r, r * 0.48, '#fffffb');
      }
    }
  }

  function hoop(x, y, size, side) {
    g.save();
    g.translate(x, y);
    g.scale(size * side, size);
    // The braces and transparent backboard are seen from the side, below the rim.
    line('#485146', 7, -138, -146, -31, -146);
    line('#e8b14f', 4, -138, -147, -31, -147);
    for (const px of [-113, -57]) {
      const roof = size < 0.5 ? (153 - 0.16 * (x - px * size - 398) - y) / size : -178;
      line('#805928', 5, px, -146, px, roof);
      line('#d5b579', 2, px + 2, -146, px + 2, roof);
    }
    for (const post of [-72, -41]) {
      line('#35444a', 6, post - 55, -146, post, -20, post, -142);
      line('#c5cbbb', 3.3, post - 55, -146, post, -20, post, -142);
      for (let h = 0; h < 4; h++) line('#becdc6', 2.5, post, -137 + h * 26, post - 32 + h * 7, -122 + h * 26, post, -111 + h * 26);
    }
    poly('#cbf2f38f', -82, -70, -29, -51, -29, 4, -82, 13);
    line('#304253', 8, -82, -70, -29, -51, -29, 4, -82, 13, -82, -70);
    line('#e6f0ea', 4.5, -82, -70, -29, -51, -29, 4, -82, 13, -82, -70);
    line('#fff9dc', 3.4, -63, -3, -63, -29, -46, -26, -46, -3, -63, -3);
    line('#d03e25', 5, -55, -2, -16, 0);
    line('#28536a', 4, -82, 17, -29, 7);
    oval(0, 0, 20, 4.2, '#752e23');
    oval(0, 1, 17.5, 2.7, '#cfa78c');
    g.restore();
  }

  function net(x, y, size, stretch = 1) {
    g.save();
    g.translate(x, y);
    g.scale(size, size * stretch);
    for (let i = -3; i <= 3; i++) {
      line('#fff8dcc8', 1.5, i * 6, 1, i * 5.1 + 3, 9, i * 4.5, 17, i * 4 + 2, 24, i * 3.6, 32);
      line('#fff8dca5', 1.2, i * 6, 1, i * 5 - 3, 9, i * 4.5, 17, i * 4 - 2, 24, i * 3.6, 32);
    }
    line('#ff6428', 3.4, -19, 0, -12, 3, 12, 3, 19, 0);
    line('#fff5db', 1.2, -10, 32, 10, 32);
    g.restore();
  }

  // Each pose is anchored at the shoe sole. The wrists follow the existing
  // shot, return pass and dribble at their original points of contact.
  function player(x, y, scale, side, white, pose, reach = 0) {
    const dribble=pose==='dribble',defend=pose==='defend',shoot=pose==='shoot';
    const lean=dribble?12:defend?5:shoot?1:6;
    const spread=defend?24:dribble?22:shoot?9:14;
    const bend=defend?10:dribble?7+reach*3:shoot?5*(1-reach):3;
    const shoulder=-74+bend, hip=-47+bend*.72;
    const head=shoulder-14, variant=Math.floor(x/3)%4;
    const jersey=white?['#746c61','#c2bcae','#fff5d9']:['#0b0e15','#192338','#38445c'];
    const trim=white?'#315063':'#e3d5b7';
    g.save();
    g.translate(x,y);
    g.scale(scale*side,scale);
    // Light from the high windows trails the shoes towards the opposite wing.
    const shadowX=-55*side;
    poly('#301d176c',-spread,-3,spread,0,shadowX+10,16,shadowX+9,23,shadowX-8,22,shadowX-11,15);
    pool(0,2,spread+17,4.8,'#2d2017b8','#29150f65');
    const reflection=wash(0,88,'#efe3be74','#6139214d',white?'#fffbde41':'#17253547','#361e1100');
    for(const s of [-1,1]) {
      const foot=s*spread;
      poly(reflection,foot-8,0,foot+8,0,6*s+7,39,lean+19,85,lean-16,85,6*s-6,39);
    }
    for(let i=0;i<8;i++)line('#ffdca32d',.95,-11-i,18+i*7,12+i,20+i*7);
    for(const s of [-1,1]) {
      const foot=s*spread, knee=foot*.54+6+bend*.72;
      const ankle=-7-(shoot && s<0?reach*4:0);
      const skin=tint(foot-5,-31,foot+6,-24,'#743c25','#c67942','#f7c480','#a45c2e');
      line(skin,9,s*7,hip,knee,-25+bend*.2);
      line(skin,6.6,knee,-25+bend*.2,foot,ankle);
      line('#7b482861',1.55,knee-3,-25,foot-3,-15,foot-2,ankle);
      line('#f4e7c5',7.8,foot*.76+knee*.24,ankle-7,foot,ankle);
      line(trim,1.22,foot*.76+knee*.24-3,ankle-6,foot*.76+knee*.24+3,ankle-6);
      g.save();
      g.translate(foot,ankle+7);
      g.rotate(s<0 && shoot ? reach*.36 : 0);
      shape(wash(-9,0,'#9c957e','#f6e8cb','#584338'),
        'M-4 -8 L1 -7 Q2 -9 5 -7 L8 -4 Q14 -4 13 -1 L12 0 L-4 0 Q-6 -3 -4 -8');
      line('#782e1e',1,-4,-1,12,-1);
      line('#162334',1.3,-2,-5,2,-3,8,-4);
      line('#fff5dd',1,3,-6,5,-5);
      g.restore();
    }
    g.save();
    g.translate(0,hip);
    const shorts=tint(-16,1,14,7,...jersey);
    const hem=spread*.34+9;
    poly(shorts,-11,-3,10,-3,hem+5,16,6,19,.5,9,-3,19,-hem,16);
    poly('#18161669',-10,0,10,0,4,6,11,14,0,8,-3,14,-1,4);
    line(trim,1.15,-hem+.5,14,-4,17);
    line(trim,1.15,6,17,hem+3,14);
    line(trim,.78,-10,0,-hem,15);
    g.restore();

    const nearX=dribble?47:shoot?32:defend?-37:34;
    const nearY=dribble?-59+reach*23:shoot?-65-reach*40:defend?-60:-70;
    for(const arm of [1,-1]) {
      const far=arm===1;
      if(!far) {
        line('#ae6b44',10,lean+2,head+3,lean,shoulder+5);
        const fabric=tint(lean-15,shoulder,-lean+17,hip,...jersey);
        poly(fabric,lean-15,shoulder+6,lean-12,shoulder+1,lean-4,shoulder-2,
          lean+2,shoulder+3,lean+8,shoulder-1,lean+13,shoulder+2,
          lean+15,shoulder+8,12,hip-3,14,hip+2,-13,hip+1,-11,hip-5);
        line(trim,1.36,lean-4,shoulder-2,lean+2,shoulder+3,lean+8,shoulder-1);
        line('#0b0f185c',2,-10,hip-4,lean+6,shoulder+17,2,hip-5);
        line('#ece7d24a',1.1,-11,hip-2,1,hip-3,8,hip-6);
        line('#100b0c88',1.1,-11,hip,12,hip+1);
        box(lean+3,shoulder+7,5.5,2.4,trim);
        g.save();
        g.translate(lean+3.7,head);
        g.rotate(shoot ? -.46*reach : dribble ? .23 : defend ? .04 : -.16);
        g.scale(.84,.84);
        profile(variant,variant===1||x===583,true);
        g.restore();
      }
      const sx=lean+arm*8,sy=shoulder+3;
      let ex=lean+(far?19:8),ey=-52;
      let hx=nearX+arm*3,hy=nearY+arm*2;
      if(shoot) {
        ex=18+reach*4+arm*4;ey=-50-reach*33;
      } else if(defend || (dribble&&far)) {
        ex=far?27:-24;ey=defend?-52:-57;
        hx=far?41:-36;hy=defend?-62:-49;
      } else if(dribble) {
        ex=24;ey=-49+reach*8;
      } else {
        ex=lean+(far?20:7);ey=-53+arm*3;
      }
      const skin=tint(ex,ey,hx,hy,'#9e562d','#cb824e','#e9a970');
      line(skin,7.5,sx,sy,ex,ey);
      line(skin,5.9,ex,ey,hx,hy);
      line('#6e412887',1.35,ex-2,ey+1,hx-1,hy+1);
      line('#f4c889b3',1.13,ex+2,ey-1,hx,hy-2.1);
      oval(hx,hy,3.1,3.35,'#d9996a');
      for(let j=0;j<3;j++)line('#ebae76',1.14,hx+j,hy-1,hx+(defend?arm:1)*(4.6+j*.75),
        hy+(shoot?-5.25+j*1.55:dribble?1+j*.9:-3+j*1.3));
      const endX=sx*.42+ex*.58,endY=sy*.42+ey*.58;
      line(tint(sx-5,sy,sx+7,sy+7,...jersey),11.5,sx,sy,endX,endY);
      line('#18181b45',1.2,endX-4,endY,endX+3,endY-2);
      line('#ddd3be77',.62,endX-4,endY+1,endX+3,endY-1);
    }
    g.restore();
  }

  function gym() {
    parquet();
    gymWalls();
    gymRoof();
    for (const x of [489,578,668,824,958]) {
      const y=190-(x-398)*.09;
      beam(x,y-25,23,x-340,430,144,'#fff8cd06');
      pool(x,y,118,50,'#ffedac2d','#efd88e19');
    }
    for (const [x,y,s] of [[479,232,0.27],[638,224,0.33],[859,184,0.7]]) {
      hoop(x, y, s, -1);
      net(x, y, s);
    }
    hoop(197, 170, 1, 1);
    for (const [x, y, scale, side, white] of [
      [38,307,0.48,1,false], [88,306,0.51,-1,true], [256,299,0.46,1,true],
      [301,297,0.44,-1,false], [478,289,0.38,1,false], [521,292,0.4,-1,true],
      [650,297,0.43,-1,false], [688,299,0.44,1,true], [904,310,0.56,-1,true], [945,313,0.54,-1,false]
    ]) player(x, y, scale, side, white, side > 0 ? 'defend' : 'catch');
    // A towel on a kit bag and two bottles beside the far sideline.
    oval(350, 307, 31, 4.7, '#60312660');
    line(ink, 2.5, 330, 295, 336, 287, 343, 287, 347, 296);
    box(322, 293, 34, 14, '#173739');
    box(323, 294, 31, 9, '#237b71');
    poly('#fefce9', 329, 292, 340, 292, 346, 301, 338, 304, 335, 297, 328, 297);
    for (const x of [361, 368]) {
      box(x, 294, 5, 13, '#275573');
      box(x + 1, 292, 3, 3, '#e6efe2');
      box(x, 298, 5, 3, '#f9e9b9');
    }
    player(583, 322, 0.95, 1, true, 'defend');
    player(159, 326, 0.95, 1, false, 'catch');
  }

  function basketball(x, y, r, spin) {
    oval(x, y, r + 1.4, r + 1.4, '#50271c');
    const light=g.createRadialGradient(x-r*.3,y-r*.4,0,x,y,r);
    light.addColorStop(0,'#ffb75c');
    light.addColorStop(.52,'#d87327');
    light.addColorStop(1,'#833418');
    oval(x,y,r,r,light);
    g.save();
    g.translate(x, y);
    g.rotate(spin);
    line('#64291c', 1.5, -r, 0, r, 0);
    line('#64291c', 1.5, 0, -r, 0, r);
    for (const s of [-1,1]) line('#64291c', 1.3, s * r * 0.65, -r * 0.75, s * r * 0.46, 0, s * r * 0.65, r * 0.75);
    g.restore();
    oval(x - r * 0.45, y - r * 0.5, r * 0.19, r * 0.1, '#fff0bb', -0.7);
  }

  function practice(time) {
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // Shot, rebound, chest pass and lift. Each free flight is a parabola.
    const t = time % 2.58;
    const lift = Math.max(0, 1 - t * 1.8, (t - 2.15) / 0.43);
    player(432, 325, 1.1, -1, true, 'shoot', lift);
    let x = 197, y = 258;
    if (t < 0.95) {
      const u = t / 0.95;
      x = 389 - u * 192;
      y = 203 - 33 * u - 402 * u * (1 - u);
    } else if (t < 1.23) {
      const u = (t - 0.95) / 0.28;
      y = 170 + 110 * u + 35 * u * u;
    } else if (t < 1.58) {
      const u = (1.58 - t) / 0.35;
      y = 258 + 57 * u * u;
    } else if (t >= 1.78 && t < 2.15) {
      const u = (t - 1.78) / 0.37;
      x += u * 192;
      y = 258 - 11 * u - 61 * u * (1 - u);
    } else if (t >= 2.15) {
      x = 389;
      y = 247 - 44 * lift;
    }
    oval(x, 325, 6 + y / 42, 2.5, '#5c382e61');
    basketball(x, y, 9, t * 6);
    net(197, 170, 1, 1 + Math.max(0, 0.23 - Math.abs(t - 1.02) * 2.4));
    const phase = (time % 0.72) / 0.72;
    const fall = Math.pow(1 - Math.abs(phase * 2 - 1), 2);
    player(779, 348, 1.36, -1, false, 'dribble', Math.min(1, fall * 1.7));
    oval(714, 348, 11 + 6 * fall, 4, '#4f2c2459');
    basketball(714, 274 + 60 * fall, 12, time * 4);
  }

  function classroom() {
    box(0,0,960,600,wash(0,315,'#726550','#c6b494','#7d6751'));
    box(0,262,960,338,wash(262,600,'#493322','#ad7641','#654127','#30221a'));
    for (let x = -600; x < 1530; x += 58) {
      line('#684334', 1.4, 409 + (x - 409) * 0.24, 262, x, 600);
      line('#ffd48077', 2, 413 + (x - 409) * 0.24, 262, x + 3, 600);
    }
    for (const y of [286,319,363,427,513]) box(0,y,960,1.2,'#462515b8');
    for(let i=0;i<330;i++) {
      const x=rand()*1950-440;
      line(i%3?'#eebc7f35':'#46190845',rand()+.25,409+(x-409)*.24,262,x,600);
    }
    // Left windows and three pleated cream curtains.
    poly(wash(42,404,'#ad9677','#dfc699','#885629','#472818'),0,23,160,80,160,267,0,412);
    poly(wash(67, 263, '#edf8f8','#c8e4e9','#80a7b6'), 0, 63, 146, 103, 146, 223, 0, 263);
    for (const x of [0,57,103,143]) {
      box(x, 58 + x * 0.28, 6, 207 - x * 0.56, '#7a8a8d');
      box(x + 2, 58 + x * 0.28, 3, 207 - x * 0.56, '#f9f7df');
    }
    line('#779197', 6, 0, 202, 146, 194);
    line('#f6f7e6', 3, 0, 204, 146, 196);
    line('#7e512f', 7, 0, 264, 146, 223);
    line('#986e4c', 8, 0, 410, 159, 263);
    line('#dfca9b', 2, 0, 397, 159, 256);
    for (const x of [13,43,73,103,133]) box(x, 264 - x * 0.27, 1.4, 134 - x * 0.61, '#dccaa950');
    for (const [x,w] of [[-4,43],[73,18],[120,26]]) {
      const top = 36 + x * 0.31, h = 263 - x * 0.66;
      box(x,top,w,h,'#b98652');
      for (let i = 0; i < w - 2; i += 7) {
        const fold=tint(x+i,0,x+i+8,0,'#987044','#f8d994','#fff9cc','#b9824a');
        poly(fold,x+i,top,x+i+8,top+1,x+i+12,h+top+i%4,x+i-1,h+top+i%4);
      }
    }
    // Opposite sliding door, transom windows and the notices at the front.
    poly('#b2a592', 803, 78, 960, 24, 960, 425, 803, 266);
    poly('#7c6046', 815, 133, 960, 102, 960, 417, 815, 274);
    for (let i = 0; i < 3; i++) {
      const x = [821,858,907,958][i], x2 = [858,907,958][i];
      const top = a => 131 - (a - 815) * 0.21;
      poly('#e9f0e8', x, top(x) - 28, x2 - 5, top(x2) - 28, x2 - 5, top(x2) - 4, x, top(x) - 4);
      poly('#ac835a', x, top(x) + 8, x2 - 4, top(x2) + 8, x2 - 4, x2 - 550, x, x - 550);
      poly('#68848b', x + 3, top(x) + 13, x2 - 8, top(x2) + 13, x2 - 8, 216 + i * 18, x + 3, 201 + i * 18);
      const sill=201+i*18;
      poly('#c1d2bf47',x+4,top(x)+14,x2-8,top(x2)+14,x2-8,sill-28,x+4,sill-4);
      line('#e3e5ce70',1.2,x+6,sill-11,x2-11,sill-30);
      line('#503a2a',1.4,x+3,sill,x2-8,sill+15,x2-8,top(x2)+13);
      box(x+5,228+i*16,3.5,19,'#382717');
      box(x+6,228+i*16,.8,18,'#d9c08a');
    }
    box(160,80,650,178,tint(160,110,800,201,'#e9d4aa','#968974','#af9a7d','#675447'));
    box(156,82,656,26,wash(82,108,'#37271ab7','#31282100'));
    box(156,196,656,64,wash(196,260,'#a87b50','#64432e','#3f291b'));
    grain(160,200,646,55);
    for(let x=175;x<804;x+=21)line('#26160e73',.8,x,201,x,255);
    box(157,196,653,5,wash(196,201,'#deb781','#5b351d','#422518'));
    box(156, 253, 655, 10, '#805140');
    box(695, 155, 101, 67, '#865941');
    box(698, 158, 95, 61, '#c89f70');
    for (let i = 0; i < 3; i++) {
      const x = 703 + i * 29;
      box(x, 164 + i * 3, 25, 39, i === 1 ? '#d8e6d5' : '#fffae5');
      box(x + 5, 169 + i * 3, 16, 4, i ? '#61738d' : '#b45b3d');
      for (let j = 0; j < 4; j++) box(x + 3, 181 + i * 3 + j * 4, 18, 1, '#899293');
    }
    oval(745, 120, 23, 23, '#a99885');
    oval(745, 118, 22, 22, ink);
    oval(745, 118, 19, 19, '#fffceb');
    for (let i = 0; i < 12; i++) oval(745 + 16 * Math.cos(i * 0.524), 118 + 16 * Math.sin(i * 0.524), 1.25, 1.25, ink);
    line(ink, 2.4, 735, 114, 745, 118, 750, 105);
    // Thick ceiling beams, with two double-tube pendant lights.
    poly(wash(0,83,'#413833','#978a72'),0,0,960,0,960,29,808,82,154,82,0,30);
    for (let i = 0; i < 280; i++) box(rand() * 960, rand() * 68, 2, 1, '#6e62571d');
    box(0,8,960,22,wash(8,30,'#776956','#8f7f6d','#392c23','#2e2923'));
    box(121,60,719,27,wash(60,87,'#968b72','#b8a185','#746853','#433528'));
    line('#aa7353', 5, 824, 86, 960, 43);
    for (const x of [221,633]) {
      for (const end of [-78,78]) {
        box(x + end - 2, 0, 3, 44, '#888884');
        box(x + end, 0, 1, 44, '#fff9e5');
      }
      box(x - 101, 42, 202, 19, '#8e908b');
      box(x - 99, 43, 198, 6, '#d8dbd8');
      for (const y of [51,58]) line('#ffffff', 5.3, x - 95, y, x + 95, y);
    }
    // Side lighting on the frosted glass and the wall opposite the windows.
    g.save();
    path([806,80,960,22,960,421,806,264]);g.clip();
    g.globalCompositeOperation='multiply';
    box(804,0,156,460,tint(808,83,950,344,'#ad9d86','#6c6560','#4c4443','#383333'));
    g.globalCompositeOperation='screen';
    poly('#ffe4a545',811,134,960,96,960,148,811,168);
    poly('#fed59a52',811,173,960,157,960,205,811,199);
    g.restore();
    for(const x of [221,633])pool(x,55,163,32,'#fff7ca56','#fff5d52a');
    pool(110,181,205,170,'#fff9c775','#ffdb8428');
    for (const y of [291,352,447]) {
      poly(tint(0,300,605,460,'#ffec9e91','#ffb73827','#ffaf3c00'),
        0,y,596,y+74,615,y+130,0,y+46);
    }
  }

  function blankBoard() {
    box(184,107,503,137,'#26191060');
    box(177,98,502,137,'#312015');
    box(180,101,496,131,tint(180,100,676,145,'#d69951','#714220','#ad7940','#56331d'));
    box(184,105,488,122,tint(184,110,651,220,'#364032','#1f3028','#243328','#141e1c'));
    box(184,105,488,16,wash(105,121,'#070905c0','#08070200'));
    for (const x of [181,675])for (const y of [102,230])oval(x,y,1.4,1.4,'#daba76');
    for(let i=0;i<118;i++) {
      const x=190+rand()*370,y=115+rand()*97;
      line(i%3?'#ecf4bb09':'#151c190f',2+rand()*5,x,y,x+35,y-3,x+98,y+rand()*7-4);
    }
    box(175, 226, 506, 6, '#a88b66');
    box(175, 226, 506, 2, '#ffe6ac');
    for (let i = 0; i < 280; i++) box(186 + rand() * 462, 109 + rand() * 115, rand() * 17, 1.4, '#efffe412');
    box(207, 216, 36, 10, '#29313a');
    box(209, 219, 32, 5, '#b87637');
    box(304, 223, 13, 3, '#f5f8e5');
    box(326, 223, 8, 3, '#fee486');
  }

  function lessonBoard(kind,step) {
    if (kind === 'physics' && step < 0) return;
    const white = '#f5f8e5', yellow = '#fee486';
    if (kind === 'science') {
      writing('光の反射', 298, 140, 38, 188, yellow, true);
      line(yellow, 2.4, 218, 163, 301, 162, 379, 164);
      writing('入射角＝反射角', 298, 190, 27, 194, white, true);
      // Both rays are at 45 degrees to the dashed normal through the mirror.
      writing('法線', 491, 120, 16, 42, white);
      writing('鏡', 423, 188, 18, 24, white);
      for (let y=134; y<200; y+=10) line(white,1.8,491,y,491,y+5);
      for (let x=415; x<575; x+=10) line('#c1d3ce',1.6,x,204,x-6,211);
      line(white,3.2,408,204,574,204);
      line(yellow,3.3,415,128,491,204,567,128);
      line(yellow,3.3,440,160,454,167,447,153);
      line(yellow,3.3,528,160,542,153,535,167);
      g.strokeStyle=white;
      g.lineWidth=2;
      for (const side of [-1,1]) {
        g.beginPath();
        g.arc(491,204,33,-Math.PI/2+side*.06,-Math.PI/2+side*Math.PI/4,side<0);
        g.stroke();
      }
    } else if (kind === 'physics' && step===3) {
      // A clean board for the last line. Keep the pointer to the right of the answer.
      writing('∫',211,168,72,38,white,true);
      writing('T',236,136,26,24,white,true);
      writing('0',232,198,24,22,white,true);
      writing('ハッタリ',307,169,34,114,white,true);
      writing('dt',387,169,37,37,white,true);
      writing('=',423,169,33,25,white,true);
      writing('アキ〇',490,169,36,101,yellow,true);
      line(yellow,2.3,442,194,496,193,541,195);
    } else if (kind === 'physics') {
      writing(step?'EINSTEIN':'ENSTEIN', 392, 133, 39, 314, yellow, true);
      line(yellow, 2.5, 298, 152, 379, 151, 482, 152);
      // A small light clock in the corner of the board.
      for (const y of [115,149]) line(white, 2, 203, y, 258, y);
      line(yellow, 2, 210, 147, 230, 116, 251, 147);
      line(white, 1.7, 230, 124, 230, 142);
      if(!step)writing('大学物理',392,186,29,170,white,true);
      else {
        // Leave the exponent blank until Tamura supplies the missing letter.
        writing('T は一定', 550, 142, 16, 74, white, true);
        writing('∫', 216, 184, 50, 34, white, true);
        writing('T', 234, 166, 20, 22, white, true);
        writing('0', 229, 206, 20, 21, white, true);
        writing('e', 262, 191, 34, 22, white, true);
        writing(step===1?'−□t':'−λt', 294, 177, 20, 55, white, true);
        writing('dt', 338, 191, 30, 39, white, true);
        if(step===2){
          writing('λ > 0', 550, 122, 18, 69, white, true);
          writing('=', 376, 191, 31, 28, white, true);
          writing('1−e', 426, 176, 28, 64, white, true);
          writing('−λT', 477, 167, 18, 59, white, true);
          line(white, 2.1, 396, 191, 505, 191);
          writing('λ', 451, 207, 28, 28, white, true);
        }
      }
    } else {
      writing('I', 262, 144, 52, 66, yellow, true);
      writing('We', 263, 192, 47, 98, white, true);
      line(yellow, 2, 244, 164, 281, 162);
      line(white, 2, 225, 212, 271, 210, 302, 211);
      // The coastlines around the Strait of Dover, with a ferry between them.
      line(white, 2.5, 342, 157, 371, 150, 407, 155, 443, 147, 469, 146, 493, 136, 480, 131, 493, 119, 483, 113);
      line(white, 2.5, 553, 144, 524, 152, 499, 164, 490, 187, 453, 196, 428, 210, 407, 206, 388, 194, 386, 210, 359, 219);
      writing('Dover', 418, 129, 20, 88, white, true);
      writing('Calais', 532, 192, 20, 80, white, true);
      for (let i = 0; i <= 5; i++) oval(481 + 3.4 * i, 142 + 4.4 * i, i % 5 ? 1.6 : 3.4, i % 5 ? 1.6 : 3.4, yellow);
      line(yellow, 2.6, 402, 174, 438, 174, 431, 182, 410, 182, 402, 174);
      line(yellow, 2, 412, 172, 412, 166, 426, 166, 426, 172);
      line(white, 1.7, 392, 186, 403, 184, 413, 187, 425, 185, 435, 188, 447, 185);
    }
    for (let i = 0; i < 900; i++) box(192 + rand() * 395, 113 + rand() * 106, rand() * 3, 0.8, '#1d463e5c');
  }

  // The fingers pass in front of the pointer. The wrist stays at the cuff
  // while the grip turns from the mirror to the missing letter.
  function pointer(tx,ty) {
    const length=Math.hypot(tx+52,ty-34);
    g.save();
    g.translate(-52,34);
    g.rotate(Math.atan2(34-ty,-52-tx));
    shape(tint(-3,-7,4,4,'#f6c18c','#c58251','#693c27'),
      'M-6 -2 Q-5 -6 -1 -5 L4 -2 Q7 -2 9 0 L7 5 Q3 4 0 5 Q-8 4 -6 -2Z');
    line('#291c17',2.3,-length,0,7,0);
    line('#e8c785',.87,-length,-.45,7,-.45);
    oval(-length,0,2.55,2.55,'#9a3221');
    oval(1-length,-.6,1.1,1.2,'#ef9060');
    for(let i=0;i<4;i++){
      const x=-5+i*2.5,y=i===3?1.1:i===1?0:.6;
      oval(x,y,1.64,3.25,'#6b3424',.16);
      oval(x-.18,y-.5,1.5,2.97,wash(y-3,y+3,'#ffc997','#c17a4e','#793b27'),.16);
      line('#75412d',.45,x-.9,y+.6,x+.6,y+.75);
    }
    shape(tint(-2,-5,2,0,'#ffe1a3','#ce8558','#965132'),
      'M-4 -5 Q-4 -6 -2 -6 L5 -3 L7 1 Q3 0 1 -2 L-3 -3 Q-4 -3 -4 -5Z');
    line('#ffe4be',.81,-3,-5,-1.5,-4.75);
    g.restore();
  }

  function lecturer(kind,step) {
    // The physics teacher also gives the first-year science lesson.
    const physics=kind!=='english', mirror=kind==='science';
    const lastLine=kind==='physics'&&step===3;
    const jacket=physics?'#aba8a5':'#473429', shade=physics?'#444653':'#1d1613', sun=physics?'#fcf1d9':'#8c6d51';
    // Small checks on the shirt, finer flecks on the English teacher's tweed.
    function cloth(fill, d, slope) {
      shape(fill,d);
      g.save();
      g.clip(contours.get(d));
      g.rotate(slope);
      for (let i=-63;i<80;i+=physics?1.85:1.34) {
        line(physics?'#17193499':'#ffe8ab29',physics?.84:.48,i,-4,i-.6,35,i+.42,54,i,82);
        line(physics?'#21284497':'#1d130f70',physics?.82:.52,-65,i,-23,i+.6,2,i,29,i-.8,84,i);
      }
      g.restore();
    }
    g.save();
    g.translate(629,145);
    g.scale(1.1,1.1);
    // Shadow of the pointer, coat and head on the board behind the teacher.
    shape('#100e1259','M1 92 L3 40 Q4 28 15 24 Q3 13 12 0 C27 -19 51 9 36 26 L48 32 L59 71 L39 97 Z');
    if (lastLine) line('#1c121252',4,-34,38,-75,46);
    else if (mirror) line('#1c121252',4,-34,38,-93,44);
    else line('#1c121252',4,-34,38,-110,8);
    for(const x of [-13,11])line('#191a22',14,x,77,x*1.3,114);
    const [tx,ty]=lastLine?[-76,42]:mirror?[-101,35.5]:physics?[-125.5,2.7]:[-112.7,12.7];
    const skin=tint(-18,0,12,10,'#ffe3ac','#cf9061','#80533b');
    cloth(tint(-33,36,-18,41,sun,jacket,shade),'M-14 18 Q-25 20 -29 36 L-30 43 L-35 56 Q-32 63 -25 58 L-12 39Z',.34);
    cloth(tint(-36,38,-47,46,sun,jacket,shade),'M-44 32 L-41 35 L-36 37 L-32 42 Q-27 43 -26 51 L-26 57 Q-28 63 -36 59 L-40 53 L-44 50 L-46 44 L-51 40Z',-.68);
    shape('#1616258c','M-30 43 L-23 31 L-27 42 L-23 40 L-29 47 L-37 43 L-31 44 Z');
    shape('#ffe7c745','M-42 41 L-35 45 L-38 45 L-33 52 L-43 44 Z');
    line('#e3ccb3',.85,-51,40,-44,32);
    line(shade,.79,-47,43,-40,35);
    line('#ffefd283',.86,-44,43,-39,36);
    pointer(tx,ty);
    const coat=physics?tint(-22,41,20,44,'#403733','#231f20','#141318','#1b191c','#0b0b0e')
      :tint(-25,37,27,52,sun,jacket,shade);
    const body='M-23 26 L-10 14 L6 14 L20 21 Q23 36 20 63 L24 98 L-21 98 L-22 69 L-21 62 L-23 46Z';
    if(physics)shape(coat,body);
    else cloth(coat,body,.12);
    shape('#201a163b','M19 31 L11 50 L16 67 L-9 77 L11 71 L6 93 L21 96 Z');
    shape(skin,'M-10 6 L6 7 L7 19 L-9 26 Z');
    if (physics) {
      // Continue the dark knitted vest below the portrait, tapering the folds
      // towards the side where the teacher tucks his arm against his waist.
      for (let i=-20;i<18;i+=1.12)
        line('#a6887014',.44,i,32,i+.7,49,i-1,63-i*.22,i+.2,77);
      shape('#0909127d','M-21 65 Q-3 64 14 54 L11 58 L-5 65 L10 62 L-12 70 Z');
      shape('#ffe1ad17','M-22 57 L-9 62 L-19 60 L-16 64 L-21 62 Z M-21 68 L-17 72 L3 65 L-15 73 L-21 73Z');
      shape('#05080c80','M14 29 Q10 39 16 50 L10 47 L17 55 L22 53 L20 30Z');
      line('#d5ab58',.73,2,41,4,38,7,38,8,40,7,41,4,41,6,39);
    } else {
      shape(wash(17,45,'#bca081','#fff3d9','#afa08b'),'M-15 18 L-8 23 L5 15 L-5 49 Z');
      shape(tint(-11,31,-5,32,'#261b19','#53382a','#1e1514'),'M-12 24 L-6 24 L-7 28 L-5 38 L-8 46 L-12 39 L-10 28 Z');
      for(const y of [31,35,39])line('#be916699',.87,-10,y,-7,y+1);
      line('#79614f',.88,-15,18,-10,28,-8,23,-4,27,5,15);
      shape(wash(12,23,'#2c190dda','#26120a14'),'M-15 13 L3 12 L7 17 L-9 24 L-17 19Z');
      line(shade,1.4,-16,19,-19,27,-15,28,-18,31,-7,53,10,28,6,26,12,22,7,16);
      line(sun,.7,-7,51,9,28,4,26,11,22);
      for (const y of [56,66,77]) oval(-7,y,1.3,1.4,'#b49156');
      line('#23171547',1.3,-9,53,-9,85);
    }
    cloth(tint(13,36,30,31,shade,jacket,sun,shade),'M14 27 Q17 19 22 23 Q26 25 26 34 L29 42 L29 48 Q32 53 30 59 L17 59 L19 51 Q16 48 17 44 L14 40Z',-.32);
    cloth(tint(23,51,28,61,sun,jacket,shade),'M11 59 L17 55 L19 52 Q23 48 29 52 Q34 59 26 62 L21 66 L15 70 L11 67 Z',1.04);
    shape('#070b156b','M17 44 L24 49 L18 47 L21 51 L30 48 L21 52 L17 55 L19 51 Z');
    line('#ffe8c479',.81,18,55,23,52,28,52);
    line(shade,.91,15,57,21,66);
    line('#fbe4c699',.7,16,57,22,65);
    if (!physics) {
      poly(tint(-21,55,12,55,'#8e3826','#492017','#76291e','#461716'),-24,49,-3,53,17,46,15,67,-3,76,-21,72);
      poly(wash(47,54,'#f7daa0','#af8660','#eecf9a'),-23,49,-3,53,17,46,17,50,-3,57,-23,53);
      line('#6c4228',.56,-23,51,-3,55,16,48);
      line('#eda26f',.68,-23,54,-3,58,16,51);
      line('#e6b059',1.4,-3,56,-3,73);
      line('#f6d8969e',.8,1,59,12,55);
    }
    shape('#0c090b73','M-1 67 L10 61 L21 66 L7 72 L1 71 Z');
    shape(tint(7,62,14,70,'#ebaa77','#bc7149','#673724'),
      'M1 65 L6 61 L11 58 L17 66 Q14 69 10 70 L5 70 Q1 69 1 65Z');
    for(let i=0;i<4;i++){
      const x=1+i*1.4,y=64+i*1.94;
      line('#69361f',2.35,x,y,x+4,y-2,x+6,y-2);
      line('#d08a60',1.64,x,y-.37,x+3,y-1.9,x+6,y-2.3);
      line('#fbc797',.67,x,y-.74,x+1.5,y-1.5);
    }
    if(physics) line('#fff4d8',1.52,-2,60,8,66);
    line('#915333',3.8,7,64,10,62,13,63);
    line('#e2a370',2.4,7,63,10,61,12,62);
    line('#ffdeac',.94,6.5,62.7,8,61.7);
    if(window.JohokuPeople?.staffHead(g,physics?'lecturer':'english',physics?39:36)) {
      if(physics)shape(wash(25,40,'#19141700','#191419bb','#17131700'),
        'M-23 25 L-9 27 L-5 34 L1 29 L13 25 L14 36 L-5 40 L-22 38Z');
    } else {
      g.rotate(physics ? .055 : -.025);
      lecturerFace(physics,skin);
    }
    g.restore();
    // Raised dais and the teacher's desk, flush with the front row.
    box(498,235,185,47,'#1f130ba1');
    box(494,233,185,48,wash(233,281,'#20120c','#744724','#522f1a','#281910'));
    grain(498,235,176,42);
    box(488,229,197,8,wash(229,237,'#d29c5b','#81502d','#492910'));
    box(488,230,197,1,'#dbad72');
    box(502,240,168,1,'#b27e4b');
    box(502,241,168,1,'#361f14');
    poly('#160f0cc4',494,229,586,229,577,232,513,232);
    box(503,223,33,7,'#24313f');
    box(503,225,31,3,'#c8b792');
    box(560,229,12,2,'#f1ddbd');
  }

  function lecturerFace(physics,skin) {
    // Light grazes the forehead and the upper rim of the glasses.
    shape(skin,'M-14 -4 Q-12 -17 -1 -17 Q13 -18 14 -4 L10 7 Q6 15 -4 17 Q-12 18 -13 10 L-14 5 Z');
    shape('#844b3359','M-4 2 L2 -1 L10 0 L10 10 L-4 17 L-11 16 L-5 13 L-3 10 L-6 7 Z');
    oval(10,3,3.1,4.1,'#be7a4d');
    line('#744022',1,11,1,9.5,2,10,4);
    const hair=tint(-13,-17,10,-1,'#906a43','#352923','#1c1719','#0e0e13');
    if (physics) {
      shape(hair,'M-14 -5 Q-14 -19 0 -19 C11 -19 17 -11 13 1 L11 0 L8 3 L7 -5 Q6 -12 2 -12 L-2 -14 Q-11 -17 -14 -5 Z');
      for(let i=0;i<6;i++)line('#e5b67348',.45,-12+i*1.4,-11-i*.74,-11+i*1.55,-14-i*.68);
      line('#b2693d6b',.48,-11,-8,-6,-9,-1,-8);
    } else {
      shape(hair,'M-15 -3 C-18 -17 -9 -21 -2 -19 Q14 -21 15 -9 L13 2 L10 0 L8 4 L6 -5 L1 -11 Q-6 -8 -11 -10 Z');
      for(let i=0;i<4;i++)line('#f7d6a541',.74,-13+i,-11-i,-6+i,-15-i,3+i,-14-i);
      for(let i=0;i<3;i++)line('#a7a19a85',.6,5+i*1.2,-7+i*.8,8+i*1.1,-2,8+i*.8,.9-i*.73);
      line('#82442985',.6,-11,-6,-6,-7,0,-6);
      line('#935434ad',.7,-3,3,.5,3,3,2);
      line('#7135218f',.75,-4,6,-1,9,-1,12);
    }
    for (const x of [-11,-1]) {
      line('#503321',1.3,x-2,-3,x,-3.8,x+3,-2.5);
      oval(x,.2,2.2,1.1,'#dfc9a9');
      line('#351d15',.85,x-2,.2,x,-.65,x+2,.3);
      oval(x-.6,.35,1.1,1.15,ink);
    }
    if (physics) {
      for (const x of [-11,-1]) {
        poly('#7163a12b',x-4,-2,x+4,-1,x+3,4,x-3,3);
        line('#ffe9c189',.64,x-4,-1,x-3,3,x+2,4,x+4,3,x+4,-1);
        line('#141828',1.1,x-4,1,x-4,-2,x+4,-1.3,x+4,0);
      }
      line(ink,1,-7,-1,-6,-1.7,-5,-1);
      line(ink,1.15,3,-1.2,10,-.8);
      line('#f9dfa9',.45,-15,-2,-12,-1.8);
    }else{
      g.save();g.scale(-1,1);
      window.JohokuPeople?.englishFrames(g,6,0,.24,0);
      g.restore();
    }
    line('#955932',1,-7,1,-9,5,-6,6,-5,5.5);
    shape('#682c22',physics?'M-10 10 Q-7 7 -3 10 Q-6 12 -10 10':'M-10 10 L-3 9 Q-6 15 -10 10');
    line('#eba473',.8,-9,11,-6,11.6);
    if(physics)oval(-10,14,.48,.5,'#5b3628');
  }

  function lessonSeat(x, y, scale) {
    // Each sill casts a strip of light across several desks, not just the floor.
    const light=Math.max(0,1-x/812)*(.6+.4*Math.cos((y-x*.205)*.079));
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    poly('#1a11138f',-20,12,20,9,55,39,12,47);
    for (const s of [-1,1]) {
      line('#282526',2.5,s*17,12,s*17,46);
      line('#a88052',.56,s*17-.6,12,s*17-.6,44);
    }
    box(-21, 11, 42, 7, '#744629');
    poly(wash(3,13,'#704025','#c28643','#976134'),-18,4,18,4,22,13,-22,13);
    grain(-18,4,36,9);
    line('#ffcc82', 1.5, -21, 13, 21, 13);
    box(-17, 6, 33, 6, '#fff6de');
    line('#778995', 0.7, -16, 8, 16, 8);
    if (rand() < 0.32) {
      box(-19,-6,4.3,15,tint(-19,0,-14.7,0,'#131925','#62717a','#2d373b','#16181a'));
      box(-19, -7, 4.3, 3.8, '#6d7d7f');
      box(-18, -2, 0.9, 9, '#a1afb7');
    } else {
      box(-19,7,10,3.8,rand()<.5?'#304761':'#403430');
      box(-18.5,7.5,8,.6,'#dfc9908f');
    }
    if (rand() < 0.7) {
      line(ink, 1.6, 17, 25, 19, 15, 22, 26);
      poly(ink, 13, 26, 21, 22, 24, 27, 23, 41, 16, 43, 13, 40);
      line('#3c4d62', 1.5, 17, 28, 21, 26, 22, 39);
    }
    listener(rand()*3-1.5,-rand()*4,1,rand()<.58,true,light);
    box(-15, 29, 30, 12, '#4c3730');
    box(-14,30,28,10,wash(30,40,'#945b31','#ac7240','#4c2b1a'));
    box(-14, 30, 28, 1.6, '#e9b573');
    for (const x of [-11, 11]) oval(x, 33, 0.9, 0.9, '#5a483a');
    if(light>.25)pool(-12,0,18,22,'#ffd88841','#ffcc810d');
    g.restore();
  }

  function lesson(kind,art,step) {
    if(art){
      g.drawImage(art,0,0,960,600);
      lessonBoard(kind,step);
      g.save();
      // The two front desks nearest the lecturer occlude the dais, including
      // the pupils' shoulders. Trace the six-seat plate in 960 × 600 units.
      g.clip(new Path2D('M450 85 H720 V270 L690 265 L687 261 C693 252 691 240 678 240 C666 240 663 251 670 263 L657 268 L638 269 L637 279 L637 289 H579 L576 269 L553 266 L551 263 C560 252 554 240 543 240 C530 240 528 251 534 264 L521 268 L505 269 L505 287 H450 Z'));
      lecturer(kind,step);
      g.restore();
      return;
    }
    classroom();
    blankBoard();
    lessonBoard(kind,step);
    lecturer(kind,step);
    // The brief fallback before the plate decodes keeps the same five aisles.
    for (let row = 0; row < 6; row++) {
      const spacing = 133 + 6 * row + row * row;
      for (let col = 0; col < 6; col++) {
        const x = 480 + (col-2.5) * spacing, y = 258 + 31 * row + 5.7 * row * row;
        lessonSeat(x, y + rand() * 4, spacing / 67);
      }
    }
    g.save();
    g.globalCompositeOperation='multiply';
    box(0,216,960,384,wash(216,600,'#8e674000','#9e7c5839','#86756575','#362e2bc6'));
    box(476,238,484,362,tint(476,238,960,430,'#61574600','#322f3290'));
    g.globalCompositeOperation='screen';
    beam(-90,76,144,472,553,230,'#ffce710f');
    beam(-74,151,98,264,607,214,'#fff6bc09');
    g.restore();
  }

  function paint(ctx, kind, art, step) {
    g = ctx;
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    seed = kind === 'hall' ? 2176 : 9127;
    if (kind === 'hall') hall(art);
    else if (kind === 'library') library();
    else if (kind === 'gym') gym();
    else lesson(kind,art,step);
    // Keep the focus on the lectern, reading table or basket.
    const v=g.createRadialGradient(486,245,170,482,292,559);
    v.addColorStop(0,'#14131a00');
    v.addColorStop(.65,'#15111516');
    v.addColorStop(1,kind==='hall'?'#0c090cc7':'#110d146f');
    box(0,0,960,600,v);
    g.restore();
  }

  function draw(ctx, kind, time = 0, anniversary = false, step = 2) {
    if (!['hall', 'library', 'gym', 'science', 'physics', 'english'].includes(kind)) return;
    const doc = ctx.canvas?.ownerDocument;
    const science = kind === 'science' || kind === 'physics';
    const img = kind === 'hall' ? doc?.getElementById('crest') :
      (science || kind === 'english') && doc?.getElementById('lessonArt');
    const staff = science ? doc?.getElementById('staffRightArt') :
      kind === 'english' && doc?.getElementById('facesArt');
    const teacher = staff?.complete && staff.naturalWidth ? staff : null;
    const art = img?.complete && img.naturalWidth ? img : null;
    // Cache one scene. Moving players and the balls are drawn above it.
    if (doc) {
      if (!backdrop) {
        backdrop = doc.createElement('canvas');
        backdrop.width=1920;
        backdrop.height=1200;
        backdrop.getContext('2d').scale(2,2);
      }
      // The album shows the completed physics example, even just after the joke.
      const key=kind==='physics'?kind+step:kind;
      if (lastKind!==key || lastArt!==art || lastTeacher!==teacher) {
        paint(backdrop.getContext('2d'),kind,art,step);
        lastKind = key;
        lastArt = art;
        lastTeacher = teacher;
      }
      if(kind==='physics'&&step===3)ctx.drawImage(backdrop,240,166,1248,780,0,0,960,600);
      else ctx.drawImage(backdrop, 0, 0, 960, 600);
    } else paint(ctx, kind, art,step);
    g = ctx;
    g.save();
    if (kind === 'hall' && anniversary) {
      box(318, 102, 324, 114, wash(102, 216, '#ece2c0', '#fffce5', '#efe7c9'));
      writing('創立六十周年', 480, 126, 21, 290, '#912b3f', true);
      writing('記 念 講 演 会', 480, 158, 31, 286, ink, true);
      writing('十月三十日・三十一日', 480, 194, 17, 280, ink);
    }
    if (kind === 'gym') practice(time);
    // A handful of dust motes in the light.
    const source=kind==='hall'?200:kind==='library'?471:kind==='gym'?342:8;
    for (let i=0;i<36;i++) {
      const t = time * 0.42 + i * 16.3;
      const x=source+i*14+8*Math.cos(t);
      const y=81+(i*89%292)+13*Math.sin(t*.71);
      const size=.34+.18*(i%5);
      g.globalAlpha=.36+.27*Math.sin(t*.86);
      oval(x,y,size*2,size*2,'#ffca6435');
      oval(x,y,size,size,'#fff3bdcb');
    }
    g.restore();
  }
  window.JohokuScenery = { draw };
})();
