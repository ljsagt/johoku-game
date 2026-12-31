// 戦闘背景では歩ける床を空け、武道の授業風景は別の視点で描く。
(() => {
  'use strict';

  const ink = '#142b3e', gold = '#f1bc57', paper = '#fdf7e5', red = '#b94637';
  const names = {
    classroom: '教室', pool: '温水プール', dojo: '柔道場',
    turf: '土のグラウンド', festival: 'J北祭', infirmary: '保健室',
    judo: '柔道の授業', kendo: '剣道の授業', shorinji: '少林寺拳法部',
    judoMatch: '柔道部', kendoMatch: '剣道部', shorinjiMatch: '少林寺拳法部',
    archery: '弓道場', archeryMatch: '弓道場', basketMatch: '体育館'
  };
  let g, backdrop, lastScene, seed;

  // Repeat the fine grain exactly when returning to a room.
  function rand(n = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 * n;
  }

  function box(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }

  function wash(top, bottom, ...colors) {
    const gradient = g.createLinearGradient(0, top, 0, bottom);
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

  function writing(str, x, y, size, width, color = paper, serif = false) {
    g.font = 'bold ' + size + 'px ' + (serif
      ? '"Hiragino Mincho ProN","Yu Mincho",serif'
      : '"Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(str, x, y, width);
  }

  function clock(x, y) {
    oval(x + 2, y + 4, 21, 21, '#2c203760');
    oval(x, y, 21, 21, ink);
    oval(x, y, 18, 18, '#ffefcb');
    for (let h = 0; h < 12; h++) {
      const a = h * Math.PI / 6;
      oval(x + 15 * Math.sin(a), y + 15 * Math.cos(a), 1, 1, '#564034');
    }
    line(ink, 2.4, x + 8, y + 4, x, y, x - 12, y);
    oval(x, y, 2, 2, red);
  }

  function sportsPoster() {
    g.save();
    g.translate(710, 89);
    g.rotate(-.036);
    const marker = '#18191c';
    box(-31, -47, 67, 101, '#39302754');
    box(-33, -50, 66, 100, '#fffef7');
    for (const x of [-26, 26]) oval(x, -45, 2, 2, red);
    writing('高１', 0, -40, 11, 30, marker);
    writing('スポーツ大会', 0, -25, 16, 63, marker);
    line(marker, 2, -30, -16, 27, -17, 19, -15);
    // A ball sketched with the same marker as the heading.
    g.save();
    g.translate(-14, 0);
    oval(0, 4, 14, 14, marker);
    oval(0, 4, 12, 12, '#fffdf4');
    line(marker, 2, -11, -3, -2, 2, 10, 12);
    line(marker, 2, -9, 13, -3, 4, 7, -7);
    line(marker, 1.6, -13, 7, -6, 10, -2, 16);
    line(marker, 1.6, 0, -9, 5, -1, 13, 3);
    g.restore();
    g.save();
    g.translate(16, 5);
    g.rotate(-.18);
    writing('計10名', 0, 0, 12, 31, '#c42c22');
    line('#c42c22', 1.4, -13, 7, 14, 6);
    g.restore();
    writing('６人×２組', 0, 32, 15, 61, marker);
    line(marker, 1.4, -27, 41, 1, 40, 27, 41);
    g.restore();
  }

  function scoreboard(label,sport) {
    // Grounded steel base, amber lamps and the paper programme taped over the clock.
    poly('#1e12139c',331,157,626,157,754,194,423,194);
    for (const x of [342,612]) {
      box(x,101,8,56,'#201915');
      box(x,101,2,55,'#be8f55');
      box(x-6,150,21,8,'#413128');
      box(x-6,149,21,2,'#ac855a');
    }
    box(297,36,366,99,'#251811');
    box(299,37,362,96,wash(37,133,'#ab8455','#372c24','#201d1d','#5b422c'));
    box(303,42,354,85,wash(42,127,'#111011','#222023','#141311'));
    line('#ddb685',1,297,132,297,36,662,36);
    for (const x of [304,656]) for (const y of [40,129]) {
      oval(x,y,1.8,1.8,'#2a211b');
      oval(x-.4,y-.4,1.1,1.1,'#dfc492');
    }
    for (const x of [311,575]) {
      const cx=x+37;
      writing(x===311?'J　北':'体 育 科',cx,59,15,74);
      box(x,72,74,46,'#100f0c');
      for (const px of [cx-25,cx+3]) {
        const lamp=wash(76,113,'#ecac4a','#ffdc86','#f19334');
        for (const y of [77,108]) box(px+3,y,15,4,lamp);
        for (const u of [px,px+17]) for (const y of [80,95]) box(u,y,4,14,lamp);
      }
      for (let i=0;i<20;i++) box(x,73+i*2.2,75,.55,'#0807078d');
    }
    const rule = { soccer: '一字につき十頁', relay: '全員アンカー', rugby: '自主練は全員参加' };
    box(393,49,174,68,wash(49,117,'#4a3a2c','#231e1a','#171416'));
    writing(label,480,72,19,164,paper,true);
    line('#d4ac6d80',1,405,87,555,87);
    writing(rule[sport],480,102,15,160,'#ffa483');
  }

  function board(kind, label, year, painted, side=false) {
    if (painted) {
      g.save();
      g.translate(480,-26);
      g.scale(1.04,1.04);
      g.translate(-480,0);
    } else {
      const health = kind === 'infirmary';
      const frame = health ? '#c4ded0' : '#a06543';
      box(294, 42, 382, 110, '#141a3048');
      box(290, 34, 380, 110, '#392c30');
      box(292, 36, 376, 105, frame);
      box(294, 36, 372, 2, '#fff4c079');
      box(297, 40, 366, 98, '#182939');
      box(298,42,364,95,health ? wash(42,137,'#337878','#509991') : wash(42,137,'#103932','#27554a','#214840'));
    }
    for (let i = 0; i < 150; i++) {
      const x = 348 + rand(264), y = 55 + rand(67);
      oval(x, y, 10 + rand(38), rand(6), '#f2f8dd08', rand(.34) - .17);
    }
    if (kind === 'classroom') {
      for (let i = 0; i < 24; i++) {
        const x = 310 + rand(230), y = 52 + rand(70);
        line('#eff1c914', 2 + rand(4), x, y + 4, x + 56, y - 1, x + 98, y + 1);
      }
    }
    const studio=label.endsWith('美術室'),lab=label==='第1化学室';
    const center=lab&&side?537:480;
    writing(label,center,81,28,232,'#fff7dc',true);
    line('#ffb19d',2,center-86,100,center-8,99,center+83,97,center+55,100);
    const typo = kind === 'classroom' && year === 5 && label === '高2C組';
    const note = {
      classroom: lab ? '角砂糖の観察' : studio ? 'J北祭　夜空に金の月を' : typo ? 'パジェロ、糖結注意' : '着実　勤勉　自主',
      shorinjiMatch: '終わったら机を元の位置へ',
      festival: 'ご来場ありがとうございます', infirmary: '手洗い　うがい　早寝早起き'
    };
    writing(note[kind],center,117,typo?15:13,224,typo?'#ff9884':'#f3d587');
    if(lab){
      for(const [a,b] of [[621,76],[630,66]])line('#ffffffae',1.6,a,b,a+21,b,a+21,b+21,a,b+21,a,b);
      for(const x of [621,642])for(const y of [76,97])line('#ffffffae',1.6,x,y,x+9,y-10);
    }else if (kind === 'classroom' && label !== '卒業おめでとう') {
      for (const x of [307, 336]) {
        const y = x === 307 ? 52 : 55;
        box(x + 2, y + 2, 23, 32, '#142b3e80');
        box(x, y, 23, 32, '#f8f5e3');
        box(x + 4, y + 6, 15, 3, '#647984');
        for (let i = 0; i < 4; i++) box(x + 4, y + 12 + i * 4, 14 - i % 2 * 4, 1, '#879692');
        oval(x + 11, y + 1, 3, 3, x === 307 ? red : gold);
      }
      line('#f7f5daac', 1.5, 314, 122, 345, 94, 359, 122, 314, 122, 339, 112, 345, 94);
      line('#f7f5daac', 1.5, 339, 112, 359, 122);
      box(607, 51, 1, 76, '#fffee093');
      const duty = !studio&&globalThis.JohokuHall?.duty(label);
      if (duty) {
        writing('日', 645, 60, 13, 16);
        writing('直', 645, 77, 13, 16);
        writing(duty[0], 623, 84, 18, 19, '#fff7dc', true);
        writing(duty[1], 623, 107, 18, 19, '#fff7dc', true);
      }
    } else if (!kind.endsWith('Match')) {
      for (const x of [335, 625]) {
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * .4;
          oval(x + Math.sin(a) * 10, 86 - Math.cos(a) * 10, 5, 9, '#f3b7ac', a);
        }
        oval(x, 86, 4, 4, '#ffda83');
      }
    }
    for (let i = 0; i < 400; i++) box(300 + rand(360), 43 + rand(92), 1.4, 1, '#fdfbe029');
    if (!painted) {
      box(286, 139, 388, 6, '#633e2d');
      box(286, 139, 388, 2, '#ffd599');
    }
    box(452, 135, 22, 4, '#ffede0');
    box(476, 134, 14, 5, '#f6d072');
    box(492, 135, 19, 4, '#ff8977');
    if (kind === 'classroom') {
      // Practice and bag recovery can take the pupil to a different grade's room.
      const room = /^([中高])([123])[A-I]組/.exec(label);
      const junior = room ? room[1] === '中' : year <= 3;
      const grade = '一二三'[room ? Number(room[2]) - 1 : (year - 1) % 3];
      const title = (junior ? '中学' : '高校') + grade + '年';
      if (painted) {
        writing(title,480,53,12,116,'#dfd1aa',true);
        g.restore();
      } else if (!side) {
        box(416,4,128,25,'#59362d');
        box(419,7,122,19,'#ffedc0');
        writing(title,480,17,14,110,ink,true);
      }
      if (!studio && !lab && !junior && grade === '一') {
        g.save();
        if (painted) {
          g.translate(724,103);
          g.scale(.82,.8);
          g.translate(-710,-89);
        }
        sportsPoster();
        g.restore();
      }
    }
  }

  function slidingDoor(open) {
    const frame = '#62615b';
    const glass = wash(10, 93, '#829894', '#dce1ce');
    box(749, 0, 207, 156, frame);
    box(752, 3, 201, 26, '#c4bfb0');
    for (const x of [755, 854]) {
      box(x, 6, 96, 20, glass);
      poly('#ffffeb4d', x + 25, 6, x + 46, 6, x + 26, 26, x + 5, 26);
    }
    box(751, 30, 203, 124, '#494a47');
    for (const x of [755, 853]) {
      if (open && x === 755) {
        box(x, 34, 95, 118, wash(34, 152, '#aeaa94', '#ffe8b1', '#fff6dc'));
        for (let i = 0; i < 3; i++) box(x + 2 + i * 31, 42, 27, 53, '#fff8d2');
        box(x, 100, 95, 27, '#cfaa83');
        box(x, 100, 95, 3, '#826959');
        box(x, 125, 95, 4, frame);
        box(841, 34, 9, 118, '#ede1bd');
        box(842, 95, 5, 15, frame);
        continue;
      }
      box(x, 34, 96, 118, wash(34, 152, '#f2ebce', '#e2d7b9'));
      box(x, 34, 96, 2, '#fffbe5');
      box(x + 8, 43, 80, 50, frame);
      box(x + 10, 45, 76, 46, glass);
      poly('#fffce649', x + 10, 75, x + 40, 45, x + 73, 45, x + 27, 91, x + 10, 91);
      box(x + 10, 102, 76, 1, '#afa78e');
      box(x + 10, 103, 76, 1, '#fff5d8');
      box(x + (x === 755 ? 3 : 87), 95, 6, 16, frame);
    }
    box(750, 152, 205, 3, '#b7b19e');
    box(750, 155, 205, 2, '#55514a');
  }

  function hingedDoor(kind, open) {
    const light = kind === 'pool' || kind === 'infirmary';
    const trim = light ? '#507c81' : '#593736';
    const wood = light ? '#c8ded9' : '#bb7650';
    const panel = light ? '#9bc4c3' : '#935435';
    box(750, 21, 116, 134, '#18273a');
    box(753, 23, 110, 132, trim);
    box(753, 23, 110, 2, '#eac489');
    box(759, 29, 98, 124, '#322634');
    if (open) {
      box(762, 31, 93, 119, wash(31, 150, '#83584c', '#ffdf9a', '#fff6ce'));
      box(762, 94, 93, 30, '#bc7448');
      box(762, 93, 93, 4, '#634543');
      box(762, 119, 93, 6, trim);
      for (let x = 765; x < 850; x += 30) box(x, 40, 26, 43, '#fff5be');
      poly(ink, 855, 29, 891, 16, 891, 159, 855, 153);
      poly(wood, 857, 32, 888, 21, 888, 156, 857, 151);
      poly(trim, 861, 40, 884, 34, 884, 89, 861, 91);
      poly('#78a2a7', 863, 43, 882, 38, 882, 86, 863, 88);
      poly(panel, 861, 98, 884, 98, 884, 147, 861, 144);
      oval(884, 99, 3, 5, gold);
    } else {
      box(762, 31, 92, 121, wood);
      box(763, 32, 90, 2, '#ffe4ac8c');
      box(770, 39, 76, 55, trim);
      box(773, 42, 70, 49, wash(42, 91, '#537381', '#cdd9be'));
      poly('#e9f9ea5a', 773, 64, 793, 42, 826, 42, 779, 91, 773, 91);
      poly('#e9f9ea50', 788, 91, 835, 42, 842, 42, 797, 91);
      box(806, 40, 4, 53, trim);
      box(771, 102, 74, 42, panel);
      box(771, 102, 74, 2, trim);
      box(771, 144, 74, 1, '#ffedb778');
      box(765, 94, 9, 17, ink);
      oval(771, 101, 5, 5, gold);
      oval(769, 99, 2, 2, paper);
    }
    box(751, 152, 114, 4, '#d6b582');
    box(751, 156, 114, 2, ink);
  }

  function classroomDoor(armed, open, art) {
    if (art && open) {
      // Slide the left leaf in front of the other; the dark classroom opens onto a bright corridor.
      const w=art.naturalWidth, h=art.naturalHeight;
      box(769,13,88,141,wash(13,154,'#483424','#ebc384','#f4d397','#887056'));
      g.drawImage(art,w*.072,0,w*.155,h*.297,769,13,77,111);
      g.drawImage(art,w*.11,h*.413,w*.156,h*.07,769,124,77,30);
      for (let i=0;i<3;i++) {
        const x=773+i*24;
        box(x,27,23,61,wash(27,88,'#e0b473','#fff5c9','#bc9863'));
        line('#a7854f',1.4,x,44,x+24,44);
        line('#fff6cb',.9,x+1,28,x+1,87);
      }
      box(771,88,77,3,'#946946');
      box(769,13,80,138,wash(13,151,'#2c150e8f','#ffffc93d','#ffc47761','#65392000'));
      box(768,151,99,4,'#35241b');
      box(769,152,81,.9,'#a99570');
      poly(wash(155,297,'#ffdb9b88','#f4b85800'),769,155,856,155,812,297,648,297);
      g.drawImage(art,w*.804,h*.026,w*.089,h*.267,846,13,86,141);
      box(845,13,2,141,'#f1c484');
    } else if (!art) slidingDoor(open);
    if (armed) eraser(808,23);
  }

  function eraser(x,y) {
    g.save();
    g.translate(x,y);
    g.rotate(.16);
    box(-20, -10, 40, 21, ink);
    box(-18, -8, 36, 8, '#ffb746');
    box(-18, -8, 36, 2, '#fff5b2');
    box(-17, 1, 34, 7, '#397c9b');
    box(-5, -9, 10, 10, '#754239');
    line('#ffed94', 2.5, -26, -7, -32, -13);
    line('#ffed94', 2.5, 26, -5, 33, -9);
    g.restore();
  }

  function windowBay(x, w, room) {
    box(x, 12, w, 107, '#483134');
    box(x + 4, 16, w - 8, 98, wash(16, 114, '#f7a77d', '#ffdda3', '#fff8cb'));
    for (let i = 0; i < 34; i++) {
      const px = x + 17 + rand(w - 34);
      oval(px, 91 + rand(19), 8 + rand(6), rand(10), i % 2 ? '#c0855357' : '#ad725856');
      if (i % 3 === 0) oval(px, 35 + rand(36), 12, 3, '#fff9d38a');
    }
    if (room === 'classroom') {
      box(x + 4, 16, w - 8, 98, wash(16, 114, '#b4d4ecee', '#e4f0f7da', '#fff3c977'));
      for (let px = x + 28; px < x + w; px += 32) {
        box(px, 30, 4, 86, '#8e8e85');
        box(px, 30, 1, 86, '#fffbee');
      }
      box(x, 91, w, 4, '#757577');
      box(x, 91, w, 1, '#fff6e2');
      box(x - 3, 114, w + 6, 7, '#865236');
      box(x - 3, 114, w + 6, 2, '#ffc475');
      for (const px of [x - 2, x + w - 31]) {
        for (let i = 0; i < 4; i++) {
          const a = px + 8 * i, h = i % 2 ? 136 : 134;
          poly('#ba9061', a, 26, a + 10, 26, a + 12, h, a - 2, h);
          poly('#f9dea1', a + 1, 26, a + 8, 26, a + 10, h - 2, a - 1, h - 2);
          line('#fff0c6', 3, a + 4, 26, a + 2, h - 3);
        }
      }
      return;
    }
    for (let px = x + 6; px < x + w - 5; px += 54) box(px, 15, 5, 100, '#794938');
    box(x, 40, w, 4, '#794938');
    box(x - 3, 115, w + 6, 7, '#643937');
    box(x - 3, 115, w + 6, 2, '#ffc475');
    for (const px of [x, x + w - 29]) {
      poly('#204756', px, 10, px + 33, 10, px + 19, 79, px + 29, 124, px, 124);
      poly('#428683', px + 4, 10, px + 24, 10, px + 15, 79, px + 20, 120, px + 2, 120);
      line('#62a49c', 3, px + 12, 10, px + 10, 79, px + 8, 119);
      box(px, 75, 21, 6, '#ffd485');
    }
    box(x - 4, 7, w + 9, 5, '#443138');
  }

  function timberWall() {
    box(0, 0, 960, 155, wash(0, 155, '#bc8563', '#ffdb9d', '#e2a16d'));
    box(0, 104, 960, 50, '#94583d');
    for (let x = 0; x < 960; x += 23) {
      box(x, 109, 2, 39, '#6e4339');
      box(x + 2, 109, 1, 39, '#d79758');
    }
    for (const y of [0, 101, 145]) {
      box(0, y, 960, 10, '#533339');
      box(0, y + 1, 960, 3, '#a06242');
    }
    for (const x of [224, 276, 673, 733, 876, 938]) {
      box(x, 0, 10, 150, '#5b3534');
      box(x + 1, 0, 5, 143, '#a05d3c');
    }
  }

  function woodFloor() {
    box(0, 154, 960, 446, wash(154, 600, '#955139', '#b97046', '#bf8050', '#92543a'));
    for (let y = 155, row = 0; y < 600; row++) {
      const h = 13 + row * .7, w = 140 + row * 3;
      const offset = -(row % 4) * w / 4;
      for (let x = offset; x < 960; x += w) {
        box(x, y, w, h, ['#6b25231a', '#ffc86619', '#f2aa6442', '#6e2e2627'][Math.floor(rand(4))]);
        box(x, y, 1.3, h, '#52212a52');
        for (let i = 0; i < 7; i++) {
          const a = x + rand(w * .5), b = y + 1 + rand(h - 3);
          line(i % 3 ? '#57232117' : '#ffd88631', .9, a, b, a + w * .25, b + rand(1.5), a + w * .45, b);
        }
        if (rand() < .3) oval(x + w * rand(), y + h / 2, 7, 1.2, '#5e27212b');
      }
      box(0, y, 960, 1.4, '#4d293661');
      box(0, y + 1, 960, .9, '#ffcf783e');
      y += h;
    }
  }

  function parquetFloor() {
    box(0, 154, 960, 446, wash(154, 600, '#9c6341', '#b57c4f', '#c18b5d', '#a06846'));
    const stains = ['#75311e1a', '#faca831f', '#eb9e5621', '#792e151c'];
    for (let y = 154, row = 0; y < 600; row++) {
      const h = 38 + 2 * row;
      for (let col = 0; col < 15; col++) {
        g.save();
        g.translate(col * 64 + 32, y + h / 2);
        g.scale(1, h / 64);
        if ((col + row) % 2) g.rotate(Math.PI / 2);
        for (let a = -32; a < 32; a += 16) {
          box(-32, a, 64, 16, stains[Math.floor(rand(4))]);
          box(-32, a, 64, 1.2, '#522d243e');
          box(-32, a + 1.2, 64, 1, '#ffe9a832');
          for (let i = 0; i < 4; i++) {
            const b = a + 2 + rand(12);
            line(i % 2 ? '#61371d22' : '#ffe6a81c', .9, -30 + rand(12), b, rand(8), b + rand(2), 19 + rand(12), b);
          }
        }
        box(-32, -32, 1.2, 64, '#522d2447');
        g.restore();
      }
      y += h;
    }
  }

  function sunlight() {
    const sun = g.createLinearGradient(0, 170, 800, 450);
    sun.addColorStop(0, '#fff3a3a6');
    sun.addColorStop(.65, '#ffdb784a');
    sun.addColorStop(1, '#ffe3b000');
    for (const y of [160, 328, 496]) {
      for (let i = 0; i < 3; i++) {
        const top = y + i * 47;
        for (const x of [-30, 340]) {
          const start = top + x * .34;
          poly(sun, x, start, x + 353, start + 120, x + 353, start + 161, x, start + 41);
        }
      }
    }
  }

  function desk(x, y, book, art) {
    // Scuffed varnish, the metal pen shelf below it and a bent tubular chair.
    const chair = x < -50 ? x+95 : x > 900 ? x+25 : x+62;
    const cy = y+55;
    poly('#1f14178a', x-2,y+15, x+123,y+9, x+165,y+59, x+38,y+74);
    oval(chair+9,cy+30,44,10,'#1a101875');
    box(x+3,y+30,115,15,wash(y+30,y+45,'#0f0e0f','#282220','#564a3d','#241e1a'));
    for (const [px,py,h] of [[x+7,y+33,28],[x+112,y+33,28],[chair-29,cy+2,32],[chair+24,cy+2,32]]) {
      box(px,py,6,h,'#181515');
      box(px+1,py,4,h-4,'#5b5147');
      line('#c1b19b',.9,px+1.5,py,px+1.5,py+h-5);
    }
    poly('#211715', chair-32,cy-11,chair+32,cy-11,chair+36,cy+20,chair-36,cy+20);
    poly(wash(cy-11,cy+22,'#aa6837','#804320','#39241a'),chair-31,cy-10,chair+31,cy-10,chair+34,cy+18,chair-34,cy+18);
    for (const side of [-30,28]) {
      box(chair+side,cy-7,5,34,'#292520');
      box(chair+side+1,cy-6,1,31,'#b3a188');
    }
    box(chair-34,cy-3,68,16,wash(cy-3,cy+13,'#40261c','#a06232','#784222','#462416'));
    box(chair-34,cy-3,68,1.4,'#dfaa6e');
    for (const px of [chair-28,chair+29]) {
      oval(px,cy+3,2,1.7,'#352118');
      oval(px-.5,cy+2.5,.8,.7,'#c4b39f');
    }

    poly('#28180e',x+3,y, x+117,y, x+124,y+34, x+124,y+37, x-4,y+37, x-4,y+34);
    box(x-3,y+34,126,2,'#704225');
    poly(wash(y,y+34,'#925628','#c08648','#b3763c','#8c5628'), x+4,y, x+116,y,x+122,y+33,x-2,y+33);
    if (art) {
      // Borrow a patch of the room's own wood grain for the varnished top.
      g.save();
      g.clip();
      g.globalAlpha=.38;
      g.globalCompositeOperation='overlay';
      const w=art.naturalWidth, h=art.naturalHeight;
      g.drawImage(art,w*(.5+rand(.22)),h*(.43+rand(.32)),w*.12,h*.05,x-2,y,124,33);
      g.restore();
    }
    for (let i=0;i<64;i++) {
      const a=x+5+rand(56), b=y+1+rand(30);
      line(i%4 ? '#53230933' : '#ffc9855c', .2+rand(.65), a,b,a+rand(30),b+rand(1.6),a+34+rand(24),b);
    }
    for (let i=0;i<13;i++) {
      const a=x+rand(115), b=y+29+rand(5);
      line('#391e134d',.8,a,b,a+rand(5),b+rand(2)-1);
    }
    line('#efc487',1,x+4,y, x-2,y+33,x+122,y+33);
    line('#ffe0a48f',1,x+5,y+1,x+115,y+1);
    if (book==='closed') {
      g.save();
      g.translate(x+49+rand(22),y+17);
      g.rotate(rand(.44)-.22);
      const tint=['#224b51','#733522','#233453'][Math.floor(rand(3))];
      box(-14,-11,37,31,'#30191896');
      box(-18,-15,36,31,'#3d3027');
      box(-16,-14,34,29,'#ceb98c');
      box(-18,-16,35,29,tint);
      line('#efe6bb6e',1,-16,-15,-16,12);
      box(-12,-11,21,3,'#efcf96');
      box(-12,-6,13,1,'#e7b76c');
      box(-12,9,21,1,'#fbce9457');
      g.restore();
    } else if (book) {
      g.save();
      g.translate(x+43+rand(20),y+16);
      g.rotate(rand(.36)-.18);
      g.scale(.85,.88);
      box(-24,-11,54,29,'#2b171065');
      box(-27,-14,54,29,'#514334');
      box(-26,-14,52,28,wash(-13,14,'#a88e67','#e6d2ac','#c8b28b'));
      line('#eee2c0',.7,-25,13,25,13);
      line('#a1845a',1,0,-13,-.6,13);
      for (const side of [-24,3]) for (let i=0;i<7;i++) {
        const a=side,b=-9+i*3;
        line('#715b4869',.55,a,b,a+20,b);
        if (i<6) line('#433b37a1',.7,a+rand(2),b-1,a+6+rand(12),b-1);
      }
      g.restore();
      line('#36191490',3,x+92,y+28,x+110,y+11);
      line('#7d2218',2,x+90,y+27,x+108,y+10);
      line('#edd09a',1.25,x+89,y+28,x+86,y+31);
    }
  }

  function satchel(x, y, navy) {
    g.save();
    g.translate(x, y);
    g.rotate(navy ? -.08 : .07);
    const cloth = navy ? '#262f56' : '#20232b', seam = navy ? '#4c5a81' : '#444750';
    line('#171825', 3, -9, 17, -3, 2, 3, 2, 9, 17);
    oval(0, 2, 2, 2, '#c1b38c');
    poly('#12151e', -9, 10, 8, 10, 15, 18, 15, 43, 10, 48, -11, 48, -15, 42, -14, 17);
    poly(cloth, -8, 12, 7, 12, 12, 18, 12, 42, 8, 45, -10, 45, -12, 42, -12, 18);
    line(seam, 2, -11, 37, -10, 18, -6, 14, 5, 14, 9, 19, 9, 40);
    box(-9, 26, 18, 15, '#12151e');
    box(-8, 27, 16, 12, seam);
    box(-8, 30, 16, 9, cloth);
    box(5, 28, 2, 5, '#dfd2aa');
    if (!navy) line('#ececd9', 2, -6, 22, 7, 19);
    g.restore();
  }

  function pencilCase(x, y, blue) {
    g.save();
    g.translate(x, y);
    g.rotate(blue ? .11 : -.11);
    oval(2, 5, 19, 4, '#4f2f2a99');
    poly('#131927', -17, -2, -13, -7, 13, -7, 17, -3, 17, 5, -17, 5);
    box(-15, -3, 30, 6, blue ? '#2547a3' : '#30323f');
    box(-13, -5, 26, 2, blue ? '#658fd8' : '#5f6169');
    box(12, -4, 2, 4, '#e5cd99');
    g.restore();
  }

  function waterBottle(x, y, light) {
    oval(x + 5, y, 11, 3, '#4f2f2a80');
    box(x - 7, y - 21, 14, 22, '#292d35');
    box(x - 6, y - 18, 12, 16, light ? '#acbdb1' : '#353948');
    box(x - 5, y - 17, 3, 14, light ? '#dcead8' : '#5b6370');
    box(x - 6, y - 25, 12, 6, light ? '#617769' : '#191b23');
    oval(x, y - 25, 6, 2, light ? '#abc5ac' : '#535662');
  }

  // Reuse the drawing on the board in the first-year art memory. Keep
  // the hands, the class and Xavier himself outside the frame in both views.
  function xavierSketch(){
    const image=document.getElementById('artClassArt');
    if(image?.naturalWidth&&image.complete)return {id:'xavierSketch',image,crop:[704,193,301,428]};
  }
  function studioWindow(){
    const sketch=xavierSketch();
    // Store casts, drying papers and long brushes against the window sill.
    for(const x of [105,686]){
      box(x,98,170,56,'#69442b');
      box(x-2,96,174,6,'#c08b52');
      for(let i=0;i<3;i++){
        box(x+4+i*55,104,51,48,'#8c5c39');
        for(let j=0;j<4;j++){
          const y=107+j*11;
          box(x+5+i*55,y,49,8,j%2?'#a7754b':'#bd8655');
          box(x+23+i*55,y+2,12,3,'#5a412b');
        }
      }
      if(sketch){
        box(x+11,22,67,76,'#66442e');
        box(x+12,23,65,74,'#342819');
        if(x<300)g.drawImage(sketch.image,1339,1,183,223,x+16,27,57,70);
        else g.drawImage(sketch.image,1356,260,155,240,x+20,27,51,70);
      }
      for(let i=0;i<7;i++)box(x+124+i%3,91-5*i,38,5,['#705644','#bcad88','#efddb1'][i%3]);
      for(let i=0;i<5;i++){
        const dx=x+95+(i-2)*8,y=33+((i*7)%13);
        line('#694428',2,x+95,88,dx,y+7);
        line(i%2?'#552918':'#25415e',4,dx,y+9,dx+(i-2),y);
      }
      box(x+84,70,23,27,wash(70,97,'#739491','#365864'));
      oval(x+95,70,12,3,'#294444');
      box(x+86,73,4,19,'#c7e4eb55');
    }
    for(const x of [339,605]){
      for(const s of [-1,1])line('#80532e',6,x+s*43,154,x+s*12,32);
      box(x-3,19,6,127,'#6d4225');
      box(x-39,29,78,105,'#92724c');
      box(x-37,31,74,101,'#f7eacc');
      if(x===339&&sketch)g.drawImage(sketch.image,...sketch.crop,x-35,33,70,98);
      else{
        box(x-34,34,68,95,wash(34,129,'#16274c','#336493','#d99165'));
        for(let i=0;i<26;i++)oval(x+rand(60)-30,39+rand(60),.9,.9,'#fef5c8');
        for(let j=-4;j<4;j++){
          const h=8+(j*j+7)%14;
          box(x+j*8,129-h,8,h,'#152038');
          box(x+j*8+2,131-h,2,3,'#f6d87c');
        }
      }
      box(x-7,27,14,6,'#615039');
      box(x-44,134,88,5,'#ae7341');
    }
  }

  function labWindow(){
    // Deep reagent cupboards, each with two sliding glass doors.
    for(const x of [111,675]){
      box(x,25,191,128,'#6a4831');
      box(x+4,29,183,100,'#374947');
      for(let j=0;j<3;j++){
        const y=57+34*j;
        for(let i=0;i<10;i++){
          const u=x+9+18*i,h=13+(i*5+j*17)%9;
          const color=(i+j)%3?'#92511f':'#99bdc6';
          box(u,y-h,10,h,color);
          box(u+2,y-h-4,6,5,color);
          box(u+1,y-h-6,8,3,'#334247');
          box(u,y-h+4,10,7,'#eee1ca');
          box(u+1,y-h+6,5,1,'#5c6256');
          box(u+1,y-h,1,h,'#fff4d95a');
        }
        box(x+3,y,185,4,'#936444');
      }
      poly('#b9dcdf40',x+31,29,x+73,29,x+48,127,x+6,127);
      box(x+94,27,4,101,'#a27d58');
      for(const s of [-1,1])box(x+94+s*7,80,3,16,'#dcd4bc');
      for(let i=0;i<4;i++)box(x+4+i*46,130,43,20,'#966e46');
    }
    box(318,113,341,41,'#6d6553');
    for(let i=0;i<6;i++)box(321+i*56,116,54,36,'#b6ad94');
    box(317,104,343,11,'#243336');
    for(const x of [346,465,584]){
      oval(x+33,107,31,4,'#91a6a2');
      oval(x+33,107,27,3,'#213238');
      line('#616867',6,x,106,x,78,x+25,78,x+25,87);
      line('#f4f7ed',1.6,x-1,106,x-1,76,x+25,76,x+25,84);
      line('#ad4430',4,x-7,91,x+5,91);
    }
  }
  function sugarTray(){
    // Floor contact (936,302), raised just above the first bench.
    box(894,257,66,74,'#684325');
    box(896,265,63,61,'#95603e');
    box(892,229,68,61,'#293c3c');
    box(897,233,59,52,'#dfa14d');
    box(900,236,53,46,'#7a5525');
    for(const x of [908,931])for(const y of [243,264]){
      box(x,y,16,13,'#c1cbcb');
      poly('#fffeed',x,y,x+5,y-5,x+21,y-5,x+16,y);
      poly('#a4abb1',x+16,y,x+21,y-5,x+21,y+8,x+16,y+13);
      box(x+1,y,2,12,'#fffbed');
    }
    writing('角砂糖',927,306,14,58,'#fff2bd');
  }

  function sideClassroom(art,label,year) {
    const {board:chalk,door}=JohokuHall.seating;
    // A row of aluminium sashes looks across the courtyard. Keep a whole
    // window bay clear behind the pupils in the first file.
    box(0,0,960,156,wash(0,156,'#9b8b71','#e1d7c1','#c1b29a'));
    box(103,5,809,118,'#4d4439');
    box(107,8,801,110,wash(8,118,'#a1becd','#f3f5e9','#ffefa7'));
    for(let i=0;i<2;i++){
      const y=62+i*31;
      box(107,y,801,27,'#beb49d');
      for(let x=109;x<895;x+=22){
        box(x,y+3,19,18,wash(y+3,y+21,'#869b9c','#abc1c3'));
        box(x,y+3,19,5,'#77878b');
        box(x+9,y+3,1,18,'#d4d7ce');
      }
    }
    for(let i=0;i<320;i++){
      const x=111+rand(776),y=100+rand(17)-12*Math.cos(x/42);
      oval(x,y,2+rand(8),2+rand(7),i%2?'#4953338a':'#827f4280');
    }
    box(107,8,801,110,wash(8,118,'#eaf5f7a8','#fffef078','#fff3cb40'));
    for(let x=108;x<=908;x+=100){
      box(x-3,7,7,113,'#655f52');
      box(x-3,7,4,109,'#d4cbb2');
      box(x-2,10,1,109,'#ffffeb');
      poly('#ffffff1d',x+6,9,x+41,9,x-5,105,x-5,48);
    }
    for(const y of [3,37,115,147]){
      box(99,y,819,7,'#584b3e');
      box(99,y,819,3,'#c2b498');
      box(99,y,819,1,'#fff5cf');
    }
    for(const x of [93,288,488,688,883]){
      for(let i=0;i<4;i++){
        const a=x+i*8;
        poly(i%2?'#d4bd8d':'#fbe9ba',a,1,a+10,1,a+12,133,a-2,136);
        line('#fff5cfbc',2,a+4,1,a+2,130);
      }
    }
    box(0,0,960,16,wash(0,16,'#473e38','#ac9d8b','#594e41'));
    box(0,15,960,2,'#eadbc171');
    for(const x of [132,438,740]){
      box(x,3,139,9,'#756e62');
      box(x+4,4,131,5,'#fffae5');
    }
    if(label.endsWith('美術室'))studioWindow();
    if(label==='第1化学室')labWindow();

    // Reuse the square parquet crop only, without the old north-facing wall.
    if(art){
      const w=art.naturalWidth,h=art.naturalHeight;
      g.drawImage(art,w*.077,h*.3,w*.888,h*.7,0,154,960,446);
    }else parquetFloor();
    const light=wash(154,530,'#fff5c34a','#f9d58a2a','#ea9c4d00');
    for(let x=112;x<902;x+=100){
      poly(light,x,154,x+91,154,x-11,563,x-102,563);
      line('#fffce71f',2,x+4,154,x-84,511);
    }
    box(0,154,960,23,wash(154,177,'#1b150b84','#22150c00'));
    box(881,0,79,568,wash(0,568,'#655440','#bca883','#947955','#59422f'));
    box(879,0,7,568,'#513a28');
    box(880,0,1,568,'#bea471');
    box(868,155,11,412,'#23170f43');
    box(0,0,48,568,wash(0,568,'#685945','#b3a383','#957c5f','#644b35'));
    box(47,0,8,568,'#483628');
    box(50,0,2,568,'#b79667');
    clock(920,54);
    box(884,90,72,32,'#423124');
    box(886,92,68,27,'#d3c9ad');
    writing(label,920,106,18,64,'#2b2e2c',true);
    g.save();
    g.translate(chalk.x+38,chalk.y);
    g.rotate(Math.PI/2);
    g.scale(.87,.61);
    g.translate(-480,-92);
    board('classroom',label,year,false,true);
    g.restore();
    for(let i=0;i<88;i++)oval(chalk.x-7+rand(16),chalk.y-151+rand(302),.45,rand(1.3),'#fff9d552');
    if(label==='第1化学室')sugarTray();

    // The corridor-side wall is cut down to the sill to leave the exit visible.
    const {x,y}=door;
    box(0,y,960,600-y,wash(y,600,'#b49d78','#655743','#423729'));
    box(0,y,960,3,'#51402b');
    box(0,y+3,960,2,'#dbbe87');
    box(x-52,y,104,600-y,'#433426');
    box(x-50,y+2,100,600-y-2,wash(y,600,'#ddb783','#957654'));
    for(const side of [-1,1])box(x+side*53-3,y-6,6,40,'#453120');
    writing('廊下',x,y+16,14,77,'#30251d');
  }
  function classroom(art, label) {
    if (art) {
      // Anchor the baseboard to the collision plane, regardless of the image's aspect.
      const w=art.naturalWidth, h=art.naturalHeight, edge=Math.round(h*.30);
      g.drawImage(art,0,0,w,edge,0,0,960,156);
      g.drawImage(art,0,edge,w,h-edge,0,156,960,444);
    } else {
      // An undecoded image must never hide the floor, desk edges or door.
      box(0,0,960,155,wash(0,155,'#bcb7a6','#f1e5ca','#d5c9ad'));
      box(0,146,960,9,'#695449');
      windowBay(4,212,'classroom');
      box(0,0,960,32,wash(0,32,'#938d82','#cec9bb','#b6b3a8'));
      box(0,29,960,5,'#4d454252');
      for (const x of [23,233,568]) {
        box(x,8,151,15,'#737472');
        box(x+1,7,149,13,'#d9deda');
        for (const y of [9,15]) box(x+6,y,139,4,'#fffef5');
      }
      clock(253,62);
      parquetFloor();
      sunlight();
    }
    // Keep the same collection of books and satchels when revisiting a class.
    for (const c of label) seed=(Math.imul(31,seed)+c.charCodeAt(0))>>>0;
    // A week of chalk dust and loose exercises at the edge of the platform.
    for (let i=0;i<136;i++) {
      const x=294+rand(380), y=156+rand(11)*rand(2);
      oval(x,y,rand(1.7),.56,'#fff7da66',rand(1)-.5);
    }
    for (const [x,y] of [[76,211],[92,493],[835,522],[875,334]]) {
      g.save();
      g.translate(x,y);
      g.rotate(rand(1)-.5);
      box(-8,-6,19,17,'#1e13166b');
      poly(wash(-8,8,'#d6bb8c','#af9572'),-9,-8,9,-8,10,7,-10,7);
      for (let i=0;i<5;i++) box(-6,-6+2*i,7+rand(6),.75,'#58412f91');
      poly('#eddbad',6,7,10,4,10,7);
      g.restore();
    }
    // Bags along the back wall in the dialogue stills.
    for (const x of [78,238,562,882]) satchel(x,545,rand()<.5);
    waterBottle(281,573,true);
    pencilCase(620,571,false);
    box(0,527,960,73,wash(527,600,'#150c0a00','#1c12144c','#0d0c1577'));
    const shade=g.createLinearGradient(816,0,960,0);
    shade.addColorStop(0,'#0c0b1000');
    shade.addColorStop(1,'#150e0e61');
    box(816,156,144,444,shade);
  }

  function budoCeiling(kendo) {
    box(0, 0, 960, 114, wash(0, 114, '#abaeac', '#e0e1d6'));
    if (kendo) {
      for (const y of [5, 32, 55, 73, 87, 99, 109]) {
        const h = (190 - y) / 24;
        box(0, y, 960, h, '#7a8182');
        box(0, y + h * .6, 960, h * .65, '#efeee6');
      }
    } else {
      for (let x = -80; x <= 1040; x += 32) {
        const near = 480 + (x - 480) * 2.5;
        poly('#888f8b', near - 7, 0, near + 7, 0, x + 3, 114, x - 3, 114);
        poly('#ecece1', near - 5, 0, near + 2, 0, x + 1, 114, x - 2, 114);
      }
    }
    for (const y of [17, 62, 94]) {
      const scale = (190 - y) / 80;
      for (let x = -288; x <= 288; x += 144) {
        const a = 480 + x * scale, w = 29 * scale;
        line('#fefce632', 12 * scale, a - w, y, a + w, y);
        box(a - w, y - 3 * scale, w * 2, 7 * scale, '#777b7c');
        box(a - w + 2, y - 2 * scale, w * 2 - 4, 4 * scale, '#fffef1');
        box(a - w + 2, y - scale, w * 2 - 4, 2 * scale, '#ffffff');
      }
    }
  }

  function budoWindows(x, y, w, h, panes, frosted=false) {
    box(x, y, w, h, wash(y, y + h, '#90b9d4', '#e3f1ee', '#fff2d4'));
    for (let i = 0; i < panes * 2; i++) {
      const a = x + w * (i + .5) / (panes * 2);
      const b = y + h * (.67 + rand(.13));
      oval(a, b, w / (4 * panes), h * .18, '#65947c66');
      box(a - 2, b, 3, y + h - b, '#6b736b59');
    }
    if (frosted) box(x, y, w, h, wash(y,y+h,'#dde8e5dc','#afded7f2','#8dc6c4ec'));
    for (let i = 0; i <= panes; i++) {
      const a = x + w * i / panes;
      box(a - 2, y, 4, h, '#4d4543');
      box(a, y, 1, h, '#d1d7cb');
    }
    box(x, y + h * .60, w, 4, '#5e5148');
    box(x - 2, y + h, w + 4, 5, '#6e3928');
    box(x - 2, y + h, w + 4, 1, '#fdd48c');
  }

  // Same end wall in the low view from the mats and the overhead sparring view.
  function judoWall(x, y, w, h) {
    g.save();
    g.translate(x, y);
    g.scale(w / 530, h / 122);
    box(0, 0, 530, 122, wash(0, 122, '#ceccc2', '#f7f4e9', '#ccbaa8'));
    box(0, 29, 530, 93, wash(29, 122, '#683a26', '#956041', '#743d23', '#553322'));
    for (let v = 29; v < 122; v += 13) {
      box(0, v, 530, 1, '#3f201e81');
      box(0, v + 1, 530, .7, '#f1c09068');
      for (let i = 0; i < 36; i++) box(rand(480), v + 2 + rand(10), 5 + rand(44), .5, '#ffd4a825');
    }
    // High frosted windows, tied curtains and the slatted vent below them.
    budoWindows(0, 7, 124, 63, 4);
    for (const a of [9, 113]) {
      poly('#f2e6cf', a - 8, 5, a + 8, 5, a + 2, 51, a + 7, 75, a - 6, 75, a - 2, 51);
      line('#b39c7c', 1.5, a - 4, 5, a - 1, 51, a - 3, 75);
      box(a - 4, 50, 8, 3, '#af875d');
    }
    box(0, 96, 124, 24, '#282525');
    for (let a = 2; a < 124; a += 6) box(a, 98, 2, 21, '#b9b9ab');
    // The stack of landing pads sits clear of the practice area.
    for (let i = 0; i < 5; i++) {
      const a = (i % 3) * 2, b = 92 + 6 * i;
      box(a, b, 76, 6, i % 2 ? '#295885' : '#2d6496');
      box(a, b, 76, 1, '#75a1c2');
      box(a, b + 5, 76, 1, '#20354e');
    }
    box(124, 0, 7, 122, '#563225');
    box(138, 9, 54, 19, '#302722');
    box(140, 11, 50, 15, '#e1c089');
    writing('精力善用', 165, 19, 10, 46, ink, true);

    // A small shrine with a braided rope, hanging papers and two sprigs of sakaki.
    box(198, 55, 113, 9, '#3a1b176b');
    box(195, 50, 113, 6, '#472619');
    box(196, 50, 111, 2, '#b77949');
    for (const a of [201, 298]) box(a, 7, 4, 43, '#58321e');
    box(232, 19, 39, 31, '#402b20');
    for (const a of [233, 245, 257, 268]) box(a, 23, 2, 23, '#bb8a51');
    poly('#673419', 224, 22, 251, 8, 279, 22);
    line('#d4a66c', 2, 224, 22, 251, 8, 279, 22);
    for (const a of [218, 285]) {
      box(a - 3, 41, 6, 9, '#ebe7d3');
      for (let i = -2; i <= 2; i++) oval(a + i * 3, 34 + i * i, 3, 9, '#304733', i * .55);
    }
    box(194, 3, 115, 6, '#45261a');
    line('#cea864', 2, 199, 8, 221, 15, 251, 18, 282, 15, 304, 8);
    for (const a of [217, 239, 263, 285]) {
      const b = Math.abs(251 - a) > 22 ? 14 : 17;
      line('#fffbe5', 3, a, b, a - 2, b + 5, a + 2, b + 6, a, b + 11);
    }
    box(177, 72, 149, 37, '#371f19');
    box(180, 74, 143, 32, wash(74, 106, '#f2ce86', '#c68c51'));
    writing('柔 道 場', 251, 91, 23, 124, '#351d15', true);

    // Rows of name strips over the practice notices. No pupil names are copied.
    box(358, 4, 158, 61, '#472417');
    for (const b of [7, 36]) for (let a = 361; a < 512; a += 5) {
      box(a, b, 4.4, 26, rand() < .15 ? '#d8b08a' : '#f2ede0');
      for (let i = 0; i < 5; i++) box(a + 1, b + 2 + 4 * i, 2, 1 + rand(2), '#574943');
    }
    box(347, 75, 129, 39, '#d0b78e');
    box(349, 77, 125, 35, '#294b3f');
    for (const a of [352, 374, 392, 422, 447]) {
      const top = 79 + rand(5);
      box(a, top, 15, 23, '#edead8');
      box(a + 1, top + 2, 13, 2, a === 392 ? red : '#77899c');
      for (let i = 0; i < 4; i++) box(a + 2, top + 7 + 3 * i, 8 + rand(3), 1, '#8d8d7d');
    }
    g.restore();
  }

  // A shallow chalk tray marks the same pickup point in all four open halls.
  function chalkTray() {
    box(444, 147, 72, 6, '#4b2919');
    box(444, 147, 72, 2, '#dfac77');
    box(452, 143, 22, 4, '#ffede0');
    box(476, 142, 14, 5, '#f6d072');
    box(492, 143, 19, 4, '#ff8977');
  }

  const matEdge = '#228e84', matCentre = '#eed7a1';
  function dojo() {
    box(0, 28, 960, 126, '#703c2a');
    g.save();
    g.scale(1, .25);
    budoCeiling(false);
    g.restore();
    box(0, 28, 960, 6, '#68412a');
    budoWindows(6, 39, 121, 63, 4);
    budoWindows(879, 39, 74, 63, 2);
    box(0, 128, 127, 24, '#282525');
    for (let x = 2; x < 127; x += 6) box(x, 130, 2, 21, '#b9b9ab');
    judoWall(127, 32, 623, 122);
    chalkTray();
    // Short tape markers run along the edge, clear of attack forecasts.
    const mats = [154, 211, 279, 357, 441, 531, 600];
    const columns = [0, 89, 246, 402, 558, 714, 871, 960];
    for (let i = 0; i < mats.length - 1; i++) {
      const top = mats[i], h = mats[i + 1] - top;
      for (let j = 0; j < columns.length - 1; j++) {
        const x = columns[j], w = columns[j + 1] - x;
        const outside = i === 0 || i === mats.length - 2 || j === 0 || j === columns.length - 2;
        box(x, top, w, h, outside ? matEdge : matCentre);
        box(x, top, w, h, rand() > .5 ? '#fff6c815' : '#63714d0d');
        for (let u = x; u < x + w; u += 3) box(u, top + 2, 1, h - 2, '#435c3f16');
        box(x, top, w, 1.5, '#38594c53');
        box(x, top + 1.5, w, 1, '#fff9cf66');
        box(x, top, 1.5, h, '#43472f54');
      }
    }
    for (const x of [220, 686]) {
      box(x, 201, 54, 9, '#b53632');
      box(x, 532, 54, 10, '#b53632');
    }

  }

  function archeryMatch() {
    // The safety net is behind the bank. The shooting platform ends at the
    // edge of the playing area so the match never sends anyone downrange.
    box(0, 0, 960, 154, wash(0, 154, '#b9e3e3', '#f2e7bd', '#899d57'));
    for (let i=0;i<215;i++) {
      const x=rand(760), y=rand(102);
      oval(x,y,3+rand(21),2+rand(15),['#264438','#477042','#79984d','#abb55d'][i%4]);
    }
    box(0, 0, 751, 99, '#06886cae');
    for (let x=0;x<751;x+=5) box(x,0,.7,99,'#e5fff52a');
    for (let y=0;y<99;y+=5) box(0,y,751,.8,'#18382640');
    for (let x=18;x<752;x+=140) line('#354b41',4,x,0,x,95);
    line('#17342c',2,0,30,157,35,298,31,438,36,578,32,719,36,750,34);
    box(88,48,582,53,'#adafa5');
    box(99,55,560,45,wash(55,100,'#231e1b','#4e4034','#735b44'));
    poly('#56504c',83,41,675,41,681,51,77,51);
    box(78,51,601,3,'#2f332c');
    for (let i=0;i<360;i++) box(100+rand(554),61+rand(38),rand(5),1,'#f8d39128');
    for (let i=0;i<9;i++) {
      const x=131+62*i;
      oval(x+2,86,9,9,'#2118109c');
      oval(x,84,8,8,'#fffbeb');
      for (let r=6;r>0;r-=2) oval(x,84,r,r,r===4?'#fffbeb':'#352d26');
    }
    box(0, 99, 756, 50, wash(99,149,'#79915f','#b6c982','#79995e'));
    for (let i=0;i<900;i++) {
      const x=rand(752), y=100+rand(46);
      box(x,y,rand(8),1,i%3?'#4f5e3334':'#fff6c266');
    }
    poly('#524f48',0,56,110,94,0,148);
    line('#e3cea5',3,0,56,111,94);
    poly('#51483138',75,145,111,98,127,100,109,142);
    for (const x of [0,694,739,866]) {
      box(x,0,46,154,'#513823');
      box(x+3,0,8,153,'#946940');
    }
    box(0,0,960,20,wash(0,20,'#513a27','#8e6140','#392a23'));
    for (const x of [95,523]) {
      line('#efe4be54',13,x,14,x+111,14);
      box(x,10,111,6,'#fcf7e3');
    }
    box(318,1,120,26,'#472c19');
    box(321,3,114,21,'#b7884c');
    writing('弓 道 場',378,14,17,94,'#35221d',true);
    // Tall asymmetric bows in the wall rack, outside the exit.
    box(870,0,90,154,'#543427');
    for (let x=885;x<945;x+=12) {
      line('#e3d3b8',1,x,6,x,144);
      line('#1d1e1a',4,x,6,x+6,57,x+4,111,x,144);
      line('#c48d54',1,x,6,x+6,57,x+4,111,x,144);
      box(x+2,84,5,15,'#dfbc8b');
    }
    for (const y of [45,136]) box(872,y,86,6,'#a36838');
    box(0,147,748,8,'#563624');
    chalkTray();
    woodFloor();
    poly(wash(155,375,'#fff3cca8','#ffde9700'),46,155,695,155,834,375,185,375);
    for (let i=0;i<4;i++) {
      const x=94+175*i;
      line('#fff6c549',2,x,155,x+103,331);
      line('#d2e8c63e',22,x+20,155,x+122,322);
    }
    for (let x=128;x<695;x+=155) {
      line('#44281d',4,x,239,x,275);
      line('#f9f3d6',3,x-14,263,x+14,263);
    }
    for (const y of [263,483]) line('#efe8cd8c',2,16,y,944,y);
  }

  function basketMatch() {
    // A section through the roof trusses above the dark window curtains.
    timberWall();
    box(0,0,960,51,wash(0,51,'#352d2b','#777069'));
    for (let x=0;x<960;x+=12) line('#201e1d55',2,x-18,0,x,51);
    for (let x=0;x<960;x+=48) {
      line('#503413',6,x,12,x+24,43,x+48,12);
      line('#d69530',3,x,11,x+24,42,x+48,11);
    }
    for (const y of [8,41]) box(0,y,960,6,wash(y,y+6,'#ffce60','#c4882f','#794821'));
    for (let x=68;x<960;x+=162) {
      const halo=g.createRadialGradient(x,26,2,x,26,31);
      halo.addColorStop(0,'#fffdf4');
      halo.addColorStop(1,'#abcfff00');
      oval(x,26,31,31,halo);
      box(x-9,22,18,8,'#fffffb');
    }
    for (let x=14;x<960;x+=124) {
      box(x,53,110,62,'#3c352d');
      box(x+4,56,102,10,'#8b969f');
      for (let u=27;u<102;u+=27) box(x+u,56,3,12,'#43392f');
      for (let u=4;u<106;u+=6) box(x+u,69,6,43,u%4?'#22272c':'#293339');
      box(x+2,115,106,3,'#e4cd9f');
    }
    // Folding practice hoops on the wall beneath the upper gallery.
    for (const x of [192,661]) {
      line('#f4e4b7',2,x-49,96,x-34,123,x-20,96,x-49,96,x-49,123,x+49,123,
        x+49,96,x+20,96,x+34,123,x+49,96);
      box(x-29,93,58,37,'#504a40');
      box(x-27,95,54,33,'#d2d6bd');
      box(x-25,97,50,29,'#7b6551');
      line('#fff9d6',2,x-10,124,x-10,112,x+10,112,x+10,124);
      for (let k=-2;k<3;k++) {
        line('#ffeed4',1,x+k*5,126,x+k*3+2,140);
        line('#ffeed4',1,x+k*5,126,x+k*3-2,140);
      }
      oval(x,125,13,4,'#a52c18');
      oval(x,125,10,2,'#582925');
    }
    box(413,8,134,41,'#28221c');
    box(416,11,128,35,'#c49758');
    writing('体 育 館',480,29,22,107,'#301f14',true);
    chalkTray();
    woodFloor();
    box(0,155,960,445,wash(155,600,'#e8b67a59','#ffdb9291','#f7c57566'));
    // Halfway line, centre circle, two keys and the crossing badminton courts.
    for (const x of [158,556]) {
      line('#fff6d597',2,x,185,x,549,x+246,549,x+246,185,x,185);
      for (const y of [241,366,493]) line('#fff6d597',2,x,y,x+246,y);
    }
    const paint='#8f2636';
    line(paint,4,70,194,890,194,890,540,70,540,70,194);
    line(paint,3,480,194,480,540);
    function circle(x,rx,ry,start,end) {
      g.beginPath();
      g.ellipse(x,367,rx,ry,0,start,end);
      g.strokeStyle=paint;
      g.lineWidth=3;
      g.stroke();
    }
    circle(480,55,42,0,Math.PI*2);
    for (const side of [-1,1]) {
      g.save();
      g.translate(side<0?960:0,0);
      g.scale(side,1);
      line(paint,3,70,310,244,310,244,424,70,424);
      circle(244,51,38,0,Math.PI*2);
      circle(70,228,148,-Math.PI/2,Math.PI/2);
      // The base is out of bounds. The net hangs over the baseline.
      box(0,329,42,76,'#67402f');
      box(0,330,36,67,'#273c47');
      for (const y of [326,400]) {
        line('#473e39',6,21,357,43,y-94,49,y-81,18,346);
        line('#bec6bb',3,21,357,43,y-94,49,y-81,18,346);
      }
      box(42,225,15,86,'#2c3c42');
      box(45,227,10,81,'#d6e1d3');
      for (let i=-2;i<=2;i++) {
        line('#f9f5db',1.7,75+i*8,267,82+i*5,291);
        line('#e9e8dd',1.7,84+i*8,267,77+i*5,291);
      }
      line('#a93118',4,50,268,61,268);
      oval(79,267,21,9,'#b4361c');
      oval(79,266,20,8,'#e76926');
      oval(79,266,17,6,'#643e2d');
      oval(79,361,24,9,'#5634223d');
      g.restore();
    }
    // Break up the specular bands at the joins of the varnished boards.
    for (let x=68;x<960;x+=162) {
      const shine=g.createLinearGradient(x-34,0,x+34,0);
      shine.addColorStop(0,'#fffbda00');
      shine.addColorStop(.5,'#ffffeb66');
      shine.addColorStop(1,'#fffbda00');
      for (let y=174;y<593;y+=14) box(x-34,y,68,5+rand(9),shine);
      for (let i=0;i<22;i++) oval(x+rand(20)-10,172+rand(416),rand(11),2,'#fffee957');
    }
  }

  function kendoMatch() {
    timberWall();
    g.save();
    g.scale(1, .25);
    budoCeiling(true);
    g.restore();
    box(0, 28, 960, 6, '#593721');
    budoWindows(8, 35, 245, 66, 6, true);
    budoWindows(613, 35, 127, 66, 3, true);
    for (const [x,w] of [[6,249],[615,124]]) {
      box(x,111,w,32,'#353331');
      for (let i=2;i<w;i+=7) box(x+i,112,2,31,'#afaba3');
    }
    box(260,34,346,111,wash(34,145,'#6d3b22','#a1623b','#784126'));
    for (let y=38;y<145;y+=12) box(260,y,346,1,'#422c205c');
    box(276,53,93,58,'#dfc7a0');
    for (let x=279;x<367;x+=5) {
      box(x,55,1,52,'#9c774e');
      for (let y=58;y<104;y+=6) box(x+1,y,2,rand(4),'#5d3e27');
    }
    box(411,31,138,23,'#372a19');
    box(414,34,132,17,'#c18c4b');
    writing('剣道場',480,42,15,84,'#261b16',true);
    line('#271d18',4,373,58,585,58);
    poly(wash(58,143,'#182659','#203c81','#142557'),380,58,580,58,575,136,522,142,409,138);
    for (let x=393;x<574;x+=17) line('#5563aa4d',5,x,61,407+(x-393)*.9,135);
    writing('闘　魂',480,82,42,134,'#f6f8ff',true);
    writing('J 北 学 園 剣 道 部',490,125,10,130,'#fff6ec',true);
    chalkTray();
    // Lacquered bamboo swords and their leather grips in a low rack.
    box(878, 36, 60, 116, '#543126');
    for (let i = 0; i < 6; i++) {
      const x = 885 + 8 * i;
      box(x, 42 + i % 3 * 3, 5, 100, '#ddac67');
      box(x + 2, 47, 1, 67, '#fff2bb');
      for (const y of [58, 81, 103]) box(x, y, 5, 3, '#f2edbc');
      box(x, 117, 5, 22, '#e4dfcb');
      box(x - 2, 114, 9, 4, '#aa5427');
    }
    for (const y of [72, 140]) {
      box(874, y, 67, 8, '#844728');
      box(874, y, 67, 2, '#e7ac64');
    }
    box(0, 155, 960, 445, wash(155, 600, '#7d6956', '#b29b80', '#96826c', '#765f4f'));
    for (let i = -18; i < 18; i++) {
      const x = 480 + 28 * i, b = 480 + 42 * i;
      poly(i % 2 ? '#fff6da0d' : '#582c1c16', x, 155, x + 28, 155, b + 42, 600, b, 600);
      line('#412c2352', 1.4, x, 155, b, 600);
      line('#fff4d753', 1, x + 1, 155, b + 1, 600);
      for (let j = 0; j < 39; j++) {
        const t = rand(), u = i + rand(), size = 4 + rand(32);
        const a = 480 + u * (28 + 14 * t), y = 155 + 445 * t;
        line(j % 2 ? '#fce4ce33' : '#512d2924', .9, a, y, a + u * 14 * size / 445, y + size);
      }
    }
    // Reflections of frosted panes taper toward the end wall.
    for (let x=32;x<940;x+=76) {
      const d=(x-480)*.3;
      poly(wash(158,540,'#faffee41','#edffff57','#ffffff00'),x,158,x+31,158,x+d+57,540,x+d,540);
      for (let i=0;i<28;i++) {
        const y=166+rand(284);
        box(x+(y-158)*d/382,y,14+rand(37),rand(3),'#fffcec2f');
      }
    }
    line('#fffeebca',3,76,557,184,178,776,178,884,557,76,557);
    for (const side of [-1, 1]) {
      const x = 480 + 153 * side;
      line('#fff9e6e8', 4, x, 347, x + side * 3, 386);
    }
    for (const side of [-1,1]) line('#fffff1ed',3,465,365-12*side,495,365+12*side);

  }

  // Interlocking foam squares. Rows get wider toward the camera in the album view.
  function jointMats(left, rows, spread) {
    const top = rows[0], bottom = rows.at(-1);
    const at = (col, y) => 480 + (col - 4) * ((480 - left) + spread * (y - top)) / 4;
    const corners = [left, top, 960 - left, top, at(8, bottom), bottom, at(0, bottom), bottom];
    poly('#386d6580', ...corners.map((v, i) => v + (i % 2 ? 5 : -4)));
    poly(wash(top, bottom, '#7ab9ad', '#a8dfcb', '#81c8b6'), ...corners);
    function seam(x, y, x2, y2) {
      const dx = (x2 - x) / 14, dy = (y2 - y) / 14;
      const pts = [x, y];
      for (let i = 0; i < 7; i++) {
        const a = x + (2 * i + .51) * dx, b = y + (2 * i + .51) * dy;
        pts.push(a, b, a - .4 * dy, b + .4 * dx, a + dx - .4 * dy, b + dy + .4 * dx, a + dx, b + dy);
      }
      line('#397f7066', 1.3, ...pts, x2, y2);
    }
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i];
      for (let j = 0; j < 8; j++) {
        const x = at(j, a), x2 = at(j, b), u = at(j + 1, a), u2 = at(j + 1, b);
        poly((i + j) % 2 ? '#fff8d617' : '#384f6009', x, a, u, a, u2, b, x2, b);
        if (i > 1) seam(x, a, u, a);
        if (j > 0) seam(x, a, x2, b);
      }
    }
    line('#f1fff4a1', 1.3, ...corners, left, top);
  }

  function cork(x, y, w, h) {
    g.save();g.translate(x, y);g.scale(w / 240, h / 100);
    box(2, 4, 241, 100, '#70594961');
    box(0, 0, 240, 100, '#71462e');
    box(2, 2, 236, 96, '#d8a870');
    box(6, 5, 228, 90, '#b9875d');
    for (let i = 0; i < 700; i++) box(6 + rand(226), 5 + rand(89), 1.3, 1, i % 2 ? '#5b372a38' : '#ffdd992f');
    for (const [n, px] of [13, 53, 112, 158, 196].entries()) {
      const py = [12, 22, 15, 12, 30][n], width = [34, 51, 39, 32, 31][n];
      box(px + 2, py + 2, width, 52, '#60302068');
      box(px, py, width, 52, ['#fcf3da', '#fff4c0', '#e2eded', '#fff8e0', '#f4eece'][n]);
      box(px + 4, py + 5, width - 8, 5, n % 2 ? red : '#405979');
      for (let j = 0; j < 8; j++) box(px + 4, py + 15 + 4 * j, width - 9 - j % 3 * 3, 1, '#738382');
      oval(px + width / 2, py + 1, 2, 2, n % 2 ? '#3562a3' : red);
    }
    g.restore();
  }

  function shorinjiMatch() {
    box(0, 0, 960, 155, wash(0, 155, '#c9c4ac', '#fffce4', '#d8cbac'));
    box(0, 145, 960, 10, '#756054');
    windowBay(747, 212, 'classroom');
    for (const x of [0, 215, 680, 724]) {
      box(x, 0, 19, 146, '#b8b4a9');
      box(x + 1, 0, 13, 146, '#c8c4ba');
      for (const y of [49, 117]) oval(x + 9, y, 2, 2, '#848274');
    }
    cork(10, 42, 189, 81);
    clock(251, 62);
    box(0, 0, 960, 32, wash(0, 32, '#8e8a7e', '#d7d2c4', '#b6b0a1'));
    for (const x of [51, 732]) {
      box(x, 9, 160, 15, '#7e827a');
      box(x + 3, 8, 154, 12, '#efefdf');
      box(x + 5, 10, 150, 5, '#fffefa');
    }
    box(415, 5, 130, 24, '#6d4a35');
    box(417, 7, 126, 20, '#fff3d1');
    writing('高2D組', 480, 17, 15, 94, ink, true);
    parquetFloor();
    jointMats(80, [176, 241, 310, 385, 463, 545], .05);

    for (const y of [160, 257, 354, 451]) {
      desk(-77, y, false);
      desk(912, y, false);
      if (y === 257) satchel(39, y + 31, false);
      if (y === 354) waterBottle(935, y + 24, true);
    }
    for (let x = 3; x < 940; x += 137) desk(x, 555, false);
  }

  // The two lessons share an eye-level view, with the horizon at (480, 190).
  function lessonHall(kendo) {
    budoCeiling(kendo);
    box(0, 112, 960, 170, wash(112, 282, '#80462c', '#b36e41', '#6d402d'));
    for (let x = 180; x < 780; x += 12) {
      box(x, 117, 1, 129, '#60311e70');
      box(x + 1, 117, 11, 129, rand() < .5 ? '#fab46516' : '#5b382719');
    }
    box(176, 111, 608, 5, '#534035');
    box(180, 116, 600, 2, '#f8c28a');
    if (kendo) {
      for (const x of [208, 613]) {
        box(x, 136, 141, 65, '#573021');
        box(x + 3, 139, 135, 59, '#d09964');
        for (let i = 0; i < 17; i++) {
          box(x + 7 + 8 * i, 143, 2, 7, '#493329');
          for (let j = 0; j < 5; j++) box(x + 7 + 8 * i, 154 + j * 8, 3, 4 + rand(2), '#815338');
        }
      }
      box(421, 118, 118, 23, '#392821');
      box(425, 121, 110, 17, '#dca869');
      writing('一意専心', 480, 130, 14, 97, '#30262a', true);
      box(372, 145, 216, 5, '#563a26');
      box(379, 149, 202, 87, '#1e3761');
      for (let x = 380; x < 576; x += 22) {
        poly('#101e386f', x, 149, x + 7, 149, x + 12, 236, x + 4, 236);
        box(x + 12, 149, 5, 87, '#5685b433');
      }
      writing('剣　道', 480, 177, 41, 168, paper, true);
      box(379, 225, 202, 3, '#f0d2a0');
    } else {
      judoWall(180, 116, 600, 130);
    }
    for (const side of [-1, 1]) {
      g.save();
      if (side === 1) {
        g.translate(960, 0);
        g.scale(-1, 1);
      }
      poly('#925633', 0, 65, 180, 112, 180, 246, 0, 280);
      for (let x = 0; x < 180; x += 10) box(x, 112, 1, 168 - .19 * x, '#57352580');
      line('#4d3729', 7, 0, 65, 180, 112);
      line('#ce8f59', 2, 0, 70, 180, 117);
      if (side === -1) {
        poly(wash(90, 205, '#8dbedc', '#f6f8ed'), 0, 86, 178, 125, 178, 198, 0, 203);
        line('#47383a', 5, 0, 162, 178, 173);
        line('#55351e', 6, 0, 203, 178, 198);
        for (const x of [13, 60, 99, 130, 156]) {
          box(x, 87 + x * .22, 5, 115 - x * .24, '#5a4b43');
          box(x, 87 + x * .22, 1, 115 - x * .24, '#e1e2d3');
        }
        for (let x = 0; x < 171; x += 7) box(x, 229 - x * .08, 3, 47 - .11 * x, '#d9b689');
      } else {
        for (const x of [14, 65, 115]) {
          box(x, 145, 43, 111 - x * .12, '#583626');
          box(x + 3, 149, 37, 104 - x * .12, '#a46540');
          for (let y = 154; y < 194; y += 14) box(x + 6, y, 31, 11, '#adc4c5');
        }
      }
      box(173, 108, 10, 139, '#4c3026');
      for (const x of [24, 132]) {
        const y = 69 + .26 * x;
        poly('#72665d', x, y, x + 42, y + 10, x + 42, y + 23, x, y + 15);
        poly('#d8d5bf', x, y, x + 42, y + 10, x + 37, y + 18, x, y + 10);
        line('#847965', 2, x + 3, y + 7, x + 35, y + 14);
      }
      g.restore();
    }
    poly('#3f322d', 0, 275, 180, 241, 780, 241, 960, 275, 960, 600, 0, 600);
    const floor = kendo ? wash(246, 600, '#695746', '#998979', '#675649') :
      wash(246, 600, '#1e847e', matEdge, '#146a6a');
    poly(floor, 0, 280, 180, 246, 780, 246, 960, 280, 960, 600, 0, 600);
    if (!kendo) {
      poly(wash(259, 394, matCentre, '#fae9b6'), 262, 259, 698, 259, 1124, 394, -164, 394);
      for (let y = 259; y < 600; y += 3) box(0, y, 960, 1, '#195e4210');
      for (const x of [190, 698]) poly('#a82d33', x, 394, x + 72, 394, x + 78, 404, x - 6, 404);
    }
    g.save();
    path([0, 280, 180, 246, 780, 246, 960, 280, 960, 600, 0, 600]);
    g.clip();
    for (let x = 192; x < 780; x += kendo ? 16 : 72) {
      const end = 480 + (x - 480) * 410 / 56;
      line(kendo ? '#412c233c' : '#31402955', 1.5, x, 246, end, 600);
      line('#fff5cd40', 1, x + 1, 246, end + 2, 600);
    }
    if (kendo) {
      for (let i = 0; i < 1200; i++) {
        const x = rand(960), y = 245 + rand(355), d = 4 + rand(27);
        line(i % 2 ? '#f6deba21' : '#45342725', 1, x, y, x + d * (x - 480) / (y - 190), y + d);
      }
      line('#faf4de', 3, -70, 600, 384, 261, 576, 261, 1030, 600);
      for (const x of [260, 700]) line('#fff5d4', 3, x - 25, 381, x + 25, 381);
    } else {
      for (const y of [259, 281, 321, 394, 505]) line('#3959485c', 1.6, 0, y, 960, y);
    }
    for (const x of [0, 55, 108, 155]) {
      const y = 285 - .18 * x;
      poly('#effbff24', x, y, x + 33, y - 6, x + 403, y + 132, x + 318, y + 146);
    }
    g.restore();
  }

  const edge = '#152437';
  function panel(color, ...points) {
    poly(color, ...points);
    line(edge, 1.8, ...points, points[0], points[1]);
  }

  function practiceHead(style, skin, kendo) {
    g.save();
    g.translate(kendo ? 3 : 16, -146);
    g.rotate(kendo ? -.08 : .17);
    oval(-1, -2, 18.5, 19.5, edge);
    panel(skin, -11, -9, 13, -12, 16, 0, 19, 5, 16, 7, 14, 14, 9, 17, 0, 16, -11, 10);
    poly('#dc906b', -10, 0, 0, 12, 9, 16, -2, 14, -10, 9);
    const hair = style === 2 ? '#44343b' : '#243046';
    panel(hair, -17, 3, -19, -7, -14, -14, -18, -16, -6, -19, -8, -23,
      3, -20, 10, -21, 8, -18, 16, -15, 20, -7, 14, -8, 13, -4,
      7, -8, 4, -3, 1, -6, -5, 5, -10, 3, -12, 10, -15, 7);
    line('#5c6677', 2, -13, -9, -8, -14, 0, -15);
    if (style === 1) line(hair, 4, -2, -11, 2, -3, 8, -1);
    oval(-7, 4, 4, 5, edge);
    oval(-6, 4, 3.5, 4, skin);
    line('#ca8061', 1.5, -7, 3, -5, 4, -6, 6);
    line(edge, 2.3, 6, -2, 13, 0);
    oval(11, 3.5, 2.1, 3.1, edge);
    oval(11.6, 2.6, .65, .8, paper);
    oval(4, 8, 3, 1.3, '#ef9c78');
    line('#8b473b', 1.4, 11, 11, 15, 10);
    g.restore();
  }

  function practicePair(x, y, scale, kendo, variant) {
    const cloth = kendo ? '#263650' : '#fafaf4';
    const shade = kendo ? '#132038' : '#b8c9d7';
    const fold = kendo ? '#4b5d78' : '#859cb0';
    const half = kendo ? 108 : 53;
    const low = !kendo && variant > 4 ? 0 : variant % 2 ? 1 : -1;
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.lineJoin = 'round';
    g.lineCap = 'round';

    function pupil(side, arms) {
      const kneel = !kendo && side === low;
      const down = kneel ? 29 : 0;
      const style = (variant + (side === 1 ? 0 : 1)) % 3;
      const skin = ['#ffd3a0', '#ecae82', '#f7c08d'][style];
      g.save();
      g.translate(-side * half, kneel ? 3 : 0);
      g.scale(side, 1);
      if (!arms) {
        oval(-3, 0, 57, 9, '#111a2455');
        if (kneel) {
          panel(skin, -52, -15, -63, -15, -76, -8, -80, -3, -76, -1, -67, -2, -58, -5, -52, -4);
          line('#b7785d', 1.2, -75, -5, -73, -2);
        }
        for (const foot of kneel ? [34] : [-28, 18]) {
          panel(skin, foot - 6, -15, foot + 6, -15, foot + 7, -8, foot + 17, -5,
            foot + 18, -2, foot + 12, 0, foot - 6, 0, foot - 8, -4);
          line('#b7785d', 1.2, foot + 11, -4, foot + 12, -2);
        }
        if (kendo) {
          panel(shade, -18, -82, 13, -82, 33, -14, 17, -8, -5, -13, -8, -21, -12, -9, -40, -13);
          poly(cloth, -11, -79, 10, -79, 29, -16, 14, -12, -6, -20, -14, -11, -33, -15);
          for (let a = -2; a <= 2; a++) {
            const dx = a * 6;
            poly(shade, dx, -76, dx * 2.6 - 6, -16, dx * 2.6, -14);
            line(fold, 1.3, dx, -72, dx * 2.6 + 1, -17);
          }
        } else {
          const legs = kneel ? [[-9, -50, -18, -13, -56, -10], [7, -52, 36, -48, 33, -14]] :
            [[-8, -77, -17, -48, -28, -14], [8, -77, 24, -48, 18, -14]];
          for (const points of legs) {
            const [hip, top, knee, bend, foot, ankle] = points;
            g.lineCap = 'butt';
            line(edge, 24, ...points);
            line(shade, 21, ...points);
            line(cloth, 15, hip + 2, top, knee + 2, bend, foot + 2, ankle);
            g.lineCap = 'round';
            if (kneel && foot < 0) {
              line(edge, 2, foot, ankle - 11, foot, ankle + 11);
              line(fold, 1, foot + 4, ankle - 10, foot + 4, ankle + 10);
            } else {
              const rise = (knee - foot) * .32;
              line(edge, 2, foot - 11, ankle - rise, foot + 11, ankle + rise);
              line(fold, 1, foot - 10, ankle - 3 - rise, foot + 10, ankle - 3 + rise);
            }
            line(fold, 1.6, knee - 6, bend, knee + 5, bend - 5);
            line(fold, 1.3, knee - 5, bend + 4, knee + 4, bend + 1);
          }
        }
        g.translate(0, down);
        panel(skin, -3, -141, 13, -136, 15, -118, -4, -116);
        panel(cloth, -15, -126, -6, -132, 11, -129, 24, -118, 16, -84,
          22, -69, -4, -66, -24, -72, -17, -88, -21, -110);
        poly(shade, -15, -124, -2, -102, -10, -89, -7, -68, -23, -73, -16, -87);
        poly(skin, -3, -130, 12, -129, 18, -122, 10, -110);
        line(fold, 6, 19, -124, 10, -110, -4, -87);
        line(cloth, 3, 19, -124, 10, -110, -4, -87);
        line(fold, 5, -5, -131, 10, -110);
        line(cloth, 2, -5, -131, 10, -110);
        line(fold, 1.6, 7, -95, 15, -100);
        panel(kendo ? shade : '#dfe3df', -20, -91, 18, -88, 18, -81, -21, -83);
        if (!kendo) {
          panel(cloth, 9, -86, 15, -85, 10, -62, 5, -64);
          panel(cloth, 11, -84, 16, -88, 25, -70, 19, -68);
        }
        practiceHead(style, skin, kendo);
      } else {
        const hand = (hx, hy) => {
          oval(hx, hy, 6.5, 6.5, edge);
          oval(hx, hy, 5, 5, skin);
          line('#ba6e52', 1, hx - 1, hy, hx + 3, hy + 1);
        };
        const grip = (sx, sy, ex, ey, hx, hy) => {
          const wx = hx + (ex - hx) * .15, wy = hy + (ey - hy) * .15;
          line(edge, 19, sx, sy, ex, ey, wx, wy);
          line(shade, 16, sx, sy, ex, ey, wx, wy);
          line(cloth, 12, sx, sy - 2, ex, ey - 2, wx, wy - 2);
          line(fold, 1.6, ex - 4, ey - 5, ex + 3, ey, ex - 1, ey + 4);
          line(edge, 9, wx, wy, hx, hy);
          line(skin, 6, wx, wy, hx, hy);
          if (!kendo) hand(hx, hy);
        };
        if (kendo) {
          // Both hands follow the same bamboo grip and the tips cross overhead.
          const high = variant === 2 && side === 1;
          const angle = variant < 2 ? -.27 + side * .07 : variant === 4 ? -.39 + side * .04 :
            side === low ? -.59 : -.77;
          const dx = Math.cos(angle), dy = Math.sin(angle);
          const hx = high ? 15 : 27, hy = high ? -165 : -98;
          const fx = hx + 21 * dx, fy = hy + 21 * dy;
          grip(11, -119, high ? 34 : 27, high ? -146 : -109, fx, fy);
          grip(-9, -119, high ? -12 : -2, high ? -144 : -93, hx, hy);
          g.save();
          g.translate(hx, hy);
          g.rotate(angle);
          line(edge, 6, -7, 0, 150, 0);
          line('#e9bb68', 3.8, -7, 0, 149, 0);
          line('#fff2af', 1, 23, -1, 147, -1);
          line(paper, 4.4, -7, 0, 25, 0);
          line('#8c4922', 5, 28, -6, 28, 6);
          for (const a of [72, 109, 147]) line('#f7f1d9', 3, a, -2, a, 2);
          g.restore();
          hand(hx, hy);
          hand(fx, fy);
        } else {
          const reach = kneel || !low ? -112 : -81;
          grip(12, -119 + down, 48, kneel ? -97 : -109, 86, reach);
          grip(-8, -119 + down, 23, -92 + down, 65, kneel || !low ? -93 : -76);
        }
      }
      g.restore();
    }
    for (const arms of [false, true]) {
      pupil(1, arms);
      pupil(-1, arms);
    }
    g.restore();
  }

  function lesson(kendo) {
    lessonHall(kendo);
    if (kendo) {
      practicePair(260, 273, .46, true, 0);
      practicePair(680, 276, .49, true, 1);
      practicePair(104, 313, .68, true, 2);
      practicePair(848, 322, .75, true, 3);
      practicePair(480, 387, 1.18, true, 4);
    } else {
      practicePair(189, 266, .40, false, 6);
      practicePair(359, 264, .39, false, 0);
      practicePair(576, 267, .43, false, 1);
      practicePair(783, 275, .46, false, 7);
      practicePair(96, 313, .71, false, 2);
      practicePair(863, 322, .77, false, 6);
      practicePair(663, 361, 1.01, false, 2);
      practicePair(288, 386, 1.23, false, 3);
    }
  }

  // After class in 高2D, the same mats are seen from just above eye level.
  function shorinji() {
    const wall = wash(95, 340, '#beb9ab', '#f7f2e4', '#d6cdb9');
    box(0, 0, 960, 365, wall);
    box(0, 0, 960, 95, wash(0, 95, '#aca69b', '#e3ddd2'));
    for (let x = -220; x < 1250; x += 99) {
      line('#6d665648', 1.2, x, 0, 448 + (x - 448) * .5, 95);
    }
    for (const y of [7, 43, 71, 93]) {
      line('#69685f63', 1.2, 0, y, 960, y);
    }
    for (const y of [12, 60]) {
      const s = (190 - y) / 105;
      for (let k = -1; k <= 1; k++) {
        const x = 471 + k * 220 * s, w = 60 * s;
        box(x - w, y, w * 2, 10 * s, '#7b7569');
        box(x - w, y, w * 2, 7 * s, '#f0eadb');
        box(x - w + 3, y + 2, w * 2 - 6, 4 * s, '#fffffa');
        line('#fffbcf22', 13 * s, x - w, y + 3, x + w, y + 3);
      }
    }
    box(134, 95, 640, 27, wash(95, 122, '#e0dccf', '#c8c3b9', '#aca9a1'));
    box(134, 121, 640, 6, '#4b402837');
    for (const x of [134, 738]) {
      box(x, 122, 36, 196, '#a69f94');
      box(x + 2, 122, 31, 195, '#c7c2b8');
      for (const px of [x + 7, x + 28]) {
        for (let y = 136; y < 310; y += 57) {
          oval(px, y, 1.8, 2.1, '#716960');
          oval(px, y + 1, 1.8, .7, '#ebe2ce');
        }
      }
    }
    for (let i = 0; i < 2200; i++) box(135 + rand(637), 97 + rand(202), .8, .8, '#584c3426');
    box(134, 303, 640, 14, '#6b5443');
    box(134, 304, 640, 2, '#e2b17e');
    cork(181, 146, 271, 108);
    cork(463, 146, 257, 108);
    box(366, 163, 185, 70, '#4e372b47');
    box(363, 160, 185, 70, '#fcf9e8');
    for (const px of [371, 540]) oval(px, 166, 2.3, 2.3, red);
    writing('高2D組　放課後', 455, 177, 12, 166, red);
    line('#bd734e', 1, 378, 188, 535, 188);
    writing('少林寺拳法部', 455, 207, 22, 158, ink, true);
    g.save();
    g.translate(676, 99);g.scale(.72, .72);clock(0, 0);g.restore();

    // The sliding corridor door recedes on the left. Late light enters from the right.
    poly('#b9b9b1', 0, 57, 134, 95, 134, 317, 0, 370);
    line('#928d83', 6, 0, 58, 134, 97);
    line('#4e443d', 5, 0, 369, 134, 317);
    for (const [a, b] of [[-27, 58], [58, 128]]) {
      poly('#ede1c4', a, 69 + a * .27, b, 69 + b * .27, b, 368 - b * .4, a, 368 - a * .4);
      line('#726e61', 5, b, 69 + b * .27, b, 368 - b * .4);
      for (const [y0, y1] of [[74, 117], [128, 233]]) {
        const top = x => y0 + x * (185 - y0) / 443;
        const bottom = x => y1 + x * (185 - y1) / 443;
        const p = [a + 5, top(a), b - 5, top(b), b - 5, bottom(b), a + 5, bottom(a)];
        poly(wash(y0, y1, '#78979d', '#d0d8c8'), ...p);
        line('#6a6659', 4, ...p, p[0], p[1]);
      }
      box(b - 15, 240, 6, 18, '#46433d');
      box(b - 14, 243, 2, 13, '#cbb794');
    }
    poly('#e4d8bf', 774, 95, 960, 44, 960, 390, 774, 317);
    line('#b0a591', 5, 774, 97, 960, 46);
    const pane = [776, 129, 960, 92, 960, 276, 776, 252];
    poly(wash(92, 275, '#9fc7db', '#f8f4d8', '#ffe598'), ...pane);
    g.save();path(pane);g.clip();
    for (let i = 0; i < 96; i++) {
      const x = 777 + rand(198);
      oval(x, 198 + rand(51), 9 + rand(20), 17 + rand(20), i % 3 ? '#68915c35' : '#e2a95442');
    }
    for (const x of [785, 816, 861, 915]) {
      box(x, 91, 5, 191, '#736d60');
      box(x + 1, 91, 2, 191, '#fffbe5');
    }
    line('#645e56', 6, 777, 162, 960, 147);
    line('#fffbe9', 2, 777, 161, 960, 146);
    g.restore();
    line('#7a6c53', 6, 774, 252, 960, 276);
    line('#fff6be', 2, 774, 250, 960, 274);
    for (const [x, w] of [[778, 5], [919, 8]]) {
      for (let i = 0; i < 6; i++) {
        const a = x + w * i, u = 108 - (a - 775) * .24, v = 267 + (a - 775) * .16 + (i % 2) * 4;
        poly(i % 2 ? '#f5de9a' : '#fff0bb', a, u, a + w, u - 2, a + w + 1, v - 2, a - 4, v);
        line('#c1995b9e', 1.5, a, u, a - 3, v);
      }
    }
    line('#a08061', 5, 774, 110, 960, 65);

    // Polished square blocks of parquet show between the mats and the walls.
    const floor = [0, 369, 134, 317, 774, 317, 960, 389, 960, 600, 0, 600];
    g.save();path(floor);g.clip();
    parquetFloor();
    jointMats(207, [338, 367, 405, 456, 525, 622], 1.43);
    for (const y of [282, 334, 407]) {
      poly('#fff9ba42', 961, y, 961, y + 39, 156, y + 213, 247, y + 154);
    }
    g.restore();
    // Desks have been pushed against the walls, leaving just enough space to practise.
    function parkedDesk(x, y, size, bag, bottle) {
      g.save();g.translate(x, y);g.scale(size, size);
      desk(0, 0, false);
      if (bag) satchel(9, 34, true);
      if (bottle) waterBottle(74, 24, false);
      g.restore();
    }
    for (let i = 0; i < 8; i++) parkedDesk(146 + i * 78, 264, .56, i % 3 === 0, i === 4);
    for (const side of [0, 1]) {
      g.save();
      if (side) { g.translate(960, 0);g.scale(-1, 1); }
      for (let n = 0; n < 4; n++)
        parkedDesk(79 - n * 44, 273 + n * 27, .62 + n * .17, n % 2 === side, n === 1);
      g.restore();
    }
    clubPupil(647, 449, -1.43);
    clubPupil(302, 489, 1.63);
  }

  function clubPupil(x, y, scale) {
    const lead = scale > 0, size = Math.abs(scale);
    const skin = lead ? '#ffcf9c' : '#eeb386', cloth = '#fffdf3', shade = '#bfcdd5', fold = '#8297a9';
    const belt = lead ? '#242b3b' : '#8a4928';
    g.save();
    g.translate(x, y);g.scale(scale, size);
    g.lineCap = g.lineJoin = 'round';
    oval(-4, 1, 86, 12, '#26463d46');
    poly('#3d5d5550', -62, -2, 54, -8, 37, 5, -23, 20, -92, 18, -65, 9);

    // Toes stay planted as the front knee bends. The rear foot turns out.
    panel(skin, -61, -19, -48, -17, -54, -11, -49, -6, -36, -3, -34, 1, -39, 4,
      -51, 4, -62, 7, -68, 5, -68, 0);
    panel(skin, 33, -23, 46, -22, 48, -13, 56, -9, 66, -7, 67, -4, 64, -2, 52, -2,
      46, -3, 38, -2, 34, -3, 32, -7);
    line('#b77855', 1, -62, -8, -60, -4, -55, -3, -50, 1);
    for (let i = 0; i < 3; i++) {
      line('#b77855', 1, 61 - i * 3, -6, 60 - i * 3, -3);
      line('#b77855', 1, -39 - i * 3, .5, -38 - i * 3, 3);
    }
    panel(shade, -1, -97, 22, -87, 47, -66, 58, -53, 55, -34, 53, -17, 26, -18, 27, -39,
      29, -51, -4, -66, -10, -82);
    poly(cloth, 12, -84, 23, -81, 48, -63, 56, -50, 52, -22, 41, -21, 39, -50, 21, -67);
    line(fold, 1.4, 30, -50, 47, -53, 35, -46);
    line(fold, 1, 27, -22, 52, -21);
    panel(cloth, -20, -92, 18, -84, 5, -65, -12, -54, -26, -31, -42, -8, -69, -18,
      -56, -40, -41, -60, -38, -67);
    poly(shade, -22, -82, 2, -66, -18, -55, -39, -21, -43, -10, -57, -16, -27, -58);
    line(fold, 1.7, -39, -59, -25, -55, -38, -52);
    line(fold, 1.4, -66, -21, -41, -12);
    line(fold, 1.2, -42, -41, -49, -24);
    line(fold, 1.6, -20, -66, -11, -64, -15, -59);

    // Palm edge and four fingertips, with a bent thumb on the inside.
    function openHand(x, y, angle) {
      g.save();g.translate(x, y);g.rotate(angle);
      panel(skin, -5, 3, -6, -7, -6, -16, -5, -18, -3, -18, -2, -21, 0, -21,
        1, -23, 3, -22, 4, -20, 6, -20, 7, -17, 7, -10, 8, -7, 12, -10, 14, -9,
        13, -5, 6, 3, 3, 5);
      line('#b77456', .85, -3, -18, -2, -10);
      line('#b77456', .85, 0, -20, 1, -10);
      line('#b77456', .85, 4, -19, 4, -10);
      line('#ba775b', 1.1, 8, -7, 4, -5, 2, 0);
      g.restore();
    }
    const high = lead ? -132 : -121;
    panel(skin, 41, -117, 67, high - 5, 74, high + 3, 60, -107, 43, -99);
    openHand(70, high, lead ? .42 : .73);
    panel(shade, 10, -147, 24, -145, 33, -133, 42, -123, 51, -125, 62, -107, 38, -94, 17, -107);
    poly(cloth, 21, -142, 29, -136, 39, -121, 51, -123, 56, -113, 37, -105, 16, -121);
    line(fold, 1.6, 47, -123, 57, -105);

    panel(skin, -4, -167, 13, -164, 16, -141, 6, -128, -9, -144);
    panel(cloth, -18, -149, -5, -155, 14, -151, 25, -144, 31, -129, 21, -101, 29, -78,
      6, -71, -30, -76, -23, -104, -29, -137);
    poly(shade, -19, -145, -15, -124, 2, -100, -1, -89, -12, -75, -29, -77, -22, -103);
    poly(shade, 21, -101, 28, -79, 21, -77, 13, -95);
    poly(skin, -5, -153, 13, -150, 20, -144, 9, -132);
    line(fold, 6.8, -6, -154, 9, -132);
    line(cloth, 3.8, -6, -154, 9, -132);
    line(fold, 8, 18, -149, 9, -132, -6, -104);
    line(cloth, 4.5, 18, -149, 9, -132, -6, -104);
    line(fold, 1.6, 3, -106, 15, -115);
    line(fold, 1.3, 9, -107, 17, -109);
    line(fold, 1.1, -24, -80, 5, -75, 23, -81);
    const badge = lead ? 19 : -1;
    oval(badge, -125, 5.7, 6.8, '#873f32');
    oval(badge, -125, 4.4, 5.4, '#c76639');
    line('#ffedc0', 1.35, badge - 2, -125, badge, -128, badge + 2, -125, badge, -122, badge - 2, -125);
    panel(belt, -24, -106, 21, -104, 23, -96, -24, -98);
    panel(belt, 8, -102, 14, -101, 10, -68, 4, -70);
    panel(belt, 9, -100, 17, -103, 30, -82, 25, -78);
    panel(belt, 6, -105, 15, -105, 19, -99, 14, -95, 7, -96, 4, -101);
    line(lead ? '#53637a' : '#c37d48', 1.3, -23, -103, 2, -102);
    line('#e9bf61', 1.5, 6, -75, 9, -74);
    g.save();g.translate(-8, -27);practiceHead(lead ? 2 : 1, skin, false);g.restore();

    // The near arm guards the chest, leaving the open hand clear of the face.
    const guardY = lead ? -115 : -138;
    panel(skin, 1, -113, 31, guardY - 5, 39, guardY + 3, 30, guardY + 10, 9, -100);
    openHand(35, guardY, lead ? .19 : .24);
    panel(cloth, -17, -150, -8, -142, -7, -128, -4, -116, 4, -118, 14, -99, -7, -92,
      -15, -94, -30, -123, -29, -140, -25, -147);
    poly(shade, -28, -138, -21, -125, -8, -104, 8, -104, 12, -99, -7, -93, -15, -95, -29, -124);
    line(fold, 1.6, 0, -115, 10, -98);
    line(fold, 1.4, -24, -119, -11, -114, -18, -110);
    line(fold, 1.1, -11, -134, -20, -137, -15, -131);
    g.restore();
  }

  function tiles(top, bottom, w, h, light, dark) {
    box(0, top, 960, bottom - top, wash(top, bottom, dark, light));
    for (let y = top; y < bottom; y += h) {
      box(0, y, 960, 1, '#22445745');
      for (let x = 0; x < 960; x += w) {
        box(x, y, w, h, rand() < .5 ? '#3455750b' : '#ffffd91a');
        box(x, y, 1, h, '#22445738');
      }
    }
  }

  function bunting(start, n, y, drop, colors) {
    const height = i => y + drop * Math.sin(Math.PI * i / n);
    for (let i = 0; i < n; i++) {
      const x = start + i * 27, a = height(i), b = height(i + 1);
      line(ink, 2, x, a, x + 27, b);
      poly(colors[i % colors.length], x + 2, a, x + 25, b, x + 13, 21 + (a + b) / 2);
    }
  }

  function pool() {
    tiles(0, 155, 26, 21, '#e2e3d9', '#a1c1c7');
    const blinds=[202,339,476,613];
    for (const x of blinds) {
      box(x-4,21,124,120,'#788383');
      box(x,23,116,115,wash(23,138,'#d4e4e7','#fffbea'));
      box(x+56,23,4,110,'#b3b3a9');
      box(x,48,116,4,'#838b8f');
      box(x,52,116,86,'#265db4');
      box(x,52,116,86,wash(52,138,'#569cffad','#2568b989','#072e56bb'));
      for (let u=2;u<116;u+=9) {
        const drift=rand(10)-5;
        line(u%2?'#0d275a4d':'#95bfff40',3,x+u,54,x+u+drift,100,x+u+drift*.5,135);
      }
      box(x,91,116,2,'#17305e52');
      box(x+57,52,2,86,'#15316188');
    }
    box(0, 139, 960, 16, '#217676');
    box(356,107,248,45,'#836e52');
    box(358,109,244,41,'#162f32');
    writing('温水プール',480,118,12,130);
    writing('本日の命令　永久補習',480,134,15,231,'#ffbca0');
    // The ventilation pipes turn down the far wall beside the glass doors.
    box(0, 0, 960, 24, '#12385a');
    box(0, 1, 960, 20, wash(1, 21, '#27577f', '#477f9d', '#22547d', '#15375c'));
    for (let x = 20; x < 960; x += 86) {
      box(x, 0, 5, 24, '#153657');
      box(x + 1, 1, 2, 21, '#6796ab');
      box(x + 30, 22, 20, 6, '#1a4369');
    }
    for (const x of [897, 926]) {
      const y = x === 897 ? 120 : 88;
      g.save();
      g.lineJoin = 'round';
      line('#133451', 26, x, -10, x, y - 14, x + 14, y, 965, y);
      line('#275b88', 21, x, -10, x, y - 14, x + 14, y, 965, y);
      line('#4e85a7', 5, x - 5, -10, x - 5, y - 13, x + 10, y + 4, 965, y + 4);
      for (let py = 24; py < y - 14; py += 37) box(x - 13, py, 26, 3, '#173858');
      g.restore();
    }
    bunting(-4, 7, 28, 12, ['#cd493e', paper]);
    bunting(738, 8, 28, 13, [paper, '#cd493e']);
    clock(50, 91);
    oval(128, 103, 29, 29, '#5b545b');
    oval(128, 101, 28, 28, '#ff7942');
    box(120, 74, 16, 54, paper);
    box(101, 93, 54, 16, paper);
    oval(128, 101, 17, 17, '#a24636');
    oval(128, 103, 15, 15, '#b6d5cf');
    tiles(155, 600, 48, 30, '#ded9c8', '#a2bec1');
    box(87, 205, 786, 328, '#f6f4cc');
    box(92, 210, 776, 317, '#206484');
    box(95, 212, 770, 313, wash(212, 525, '#145778', '#2c91a0', '#20788b'));
    for (let x = 115; x < 865; x += 35) box(x, 213, 1, 311, '#12628242');
    for (let y = 232; y < 525; y += 22) box(96, y, 768, 1, '#12628242');
    const lane=770/8;
    for (let i=0;i<8;i++) {
      const x=95+(i+.5)*lane;
      box(x-4,232,8,273,'#0e3f5c94');
      for (const y of [232,500]) box(x-17,y,34,5,'#0e3f5c94');
      box(x-20,181,40,21,'#5d787e');
      box(x-18,178,36,21,'#d7e1d8');
      writing(String(i+1),x,188,14,24,'#224e68');
    }
    g.save();
    g.beginPath();
    g.rect(95, 212, 770, 313);
    g.clip();
    // The four blue blinds end in broken reflections below the transoms.
    for (const x of blinds) {
      box(x,212,116,106,'#244e9b80');
      for (let y=212;y<352;y+=2) {
        const dx=rand(7)-3;
        box(x+dx,y,114,2,y<319?'#448cff2a':'#e5f4ff82');
        for (const u of [0,58,114]) box(x+u+dx,y,2+rand(3),2,'#0a344c80');
      }
    }
    // Refracted light on the pool floor. Adjacent cells share the same points.
    let previous=[];
    for (let row=0;row<26;row++) {
      const current=[];
      for (let col=0;col<31;col++) {
        const x=55+col*28+rand(24)+(row%2)*12;
        const y=188+row*14+rand(11)+4*Math.sin(col*.79+row*.27);
        current.push([x,y]);
        if (!row || !col) continue;
        const [a,b]=current[col-1], [c,d]=previous[col];
        const px=x+rand(16)-8, py=y+rand(10)-5;
        const stroke=rand();
        g.beginPath();
        g.moveTo(a,b);
        g.quadraticCurveTo((a+px)/2,py,x,y);
        g.quadraticCurveTo(px,(d+py)/2,c,d);
        g.lineWidth=.4+stroke*2;
        g.strokeStyle='#b3fafb1c';
        g.stroke();
        if (stroke>.3) {
          g.lineWidth=.2+stroke*.73;
          g.strokeStyle='#e1fff543';
          g.stroke();
        }
      }
      previous=current;
    }
    for (let x=76;x<808;x+=114) {
      for (let i=0;i<55;i++) {
        const dy=rand(3)*rand(66), dx=rand(62)+dy*.52;
        const y=212+dy;
        const start=x+dx+rand(dy*.2), width=rand(53);
        line(dy<64?'#e3ffff63':'#c4ffe639',.65+rand(2.2),start,y,start+width*.6,y-1.8,start+width,y);
      }
    }
    box(95,212,770,34,wash(212,246,'#173344a9','#142c4500'));
    box(95,511,770,14,wash(511,525,'#15363c00','#0b34459a'));
    line('#f0fcecdb',1.3,96,524,864,524);
    g.restore();
    for (let i=1;i<8;i++) {
      const x=95+i*lane;
      box(x-1,212,6,313,'#0f2c455a');
      for (let y=213,j=0;y<525;y+=6,j++) {
        box(x-3,y,6,5,j%8<4?'#eceacd':'#d1ad42');
        box(x-2,y,4,1,'#fffce7bd');
      }
    }
    for (let y = 173; y < 560; y += 77) {
      box(898, y + 5, 62, 78, '#814035');
      box(898, y, 62, 75, '#c85448');
      box(899, y + 1, 60, 3, '#f39377');
      box(899, y + 4, 2, 70, '#e47862');
      for (let x = 904; x < 960; x += 6) box(x, y + 6, 1, 66, '#90373542');
    }
  }

  function pitchBackground() {
    box(0, 0, 960, 155, wash(0, 155, '#91b2c1', '#e8e7d9'));
    for (let i = 0; i < 26; i++) oval(rand(960), 11 + rand(44), 14 + rand(53), 3 + rand(6), '#fffbe659');

    // Stair tower and brick parapets, seen between the trees and the scoreboard.
    box(195, 40, 304, 111, '#978b74');
    box(233, 24, 273, 130, '#eee4c9');
    poly('#fbf3dc', 229, 26, 248, 5, 267, 26);
    poly('#b0a58d', 248, 5, 263, 10, 279, 26, 267, 26);
    box(244, 18, 7, 16, '#5f7478');
    box(266, 23, 254, 131, '#a55f49');
    box(262, 17, 262, 7, '#f5e8c9');
    for (const y of [25, 56, 87, 118]) {
      box(265, y, 254, 15, '#51636a');
      for (let x = 268; x < 514; x += 17) box(x, y + 3, 14, 11, '#85979a');
      box(265, y + 15, 254, 2, '#f4dab9');
      box(260, y + 26, 265, 4, '#faedd2');
    }
    box(255, 23, 10, 131, '#ddcfb0');
    box(501, 19, 14, 135, '#dfd1b6');
    // The tall gym windows sit in a pale concrete frame above the entrance.
    box(518, 11, 442, 144, '#e9dab8');
    box(518, 10, 442, 7, '#fff4d9');
    box(527, 21, 423, 52, '#46545a');
    for (let x = 532; x < 932; x += 17) {
      box(x, 25, 15, 44, wash(25, 69, '#5c727c', '#8c9e9e'));
    }
    for (const y of [37, 53, 67]) box(528, y, 421, 2, '#c7cabd');
    box(518, 72, 442, 7, '#fff8e4');
    box(518, 79, 442, 4, '#bcb399');
    for (let x = 520; x < 960; x += 72) {
      box(x, 81, 9, 74, '#fff3d8');
      for (const y of [90, 122]) {
        box(x + 14, y, 52, 18, '#95705a');
        for (let i = 0; i < 4; i++) box(x + 15 + i * 13, y + 1, 11, 12, '#62777c');
      }
    }
    box(516, 147, 444, 8, '#887965');
    box(739, 17, 139, 138, '#d7cbad');
    box(737, 11, 143, 9, '#fff5df');
    box(737, 19, 143, 5, '#938675');

    // A high ball-stop net stands in front of the darker line of trees.
    for (let x = 0; x < 216; x += 32) {
      box(x + 8, 85, 9, 67, '#594936');
      const y = 62 + rand(23);
      oval(x, y + 20, 38, 35, '#344f41');
      for (let i = 0; i < 19; i++) {
        const dx = rand(52) - 26, dy = rand(45) - 22;
        oval(x + dx, y + dy, 8 + rand(11), 6 + rand(9), dy < -7 ? '#718458' : '#536947');
      }
    }
    box(0, 119, 232, 35, '#44634c');
    for (let x = 0; x < 232; x += 7) box(x, 42, 1, 111, '#192e3552');
    for (let y = 42; y < 154; y += 7) box(0, y, 232, 1, '#192e3552');
    for (const x of [8, 81, 154, 227]) {
      box(x, 31, 5, 124, '#324f4d');
      box(x, 31, 1, 122, '#afbfaa');
      if (x < 227) line('#425e5a', 1.7, x, 33, x + 36, 41, x + 73, 33);
    }
    box(0, 149, 232, 6, '#30463a');
    // Raked earth with fine sand, patches of hardpan and scuffs under the chalk.
    box(0, 155, 960, 445, wash(155, 600, '#9b7458', '#b9926f', '#c6a680', '#aa8060'));
    for (let i = 0; i < 140; i++) {
      oval(rand(960), 193 + rand(412), 16 + rand(82), 5 + rand(19),
        i % 2 ? '#89492311' : '#ffdf9f17', rand(.24) - .12);
    }
    for (let i = 0; i < 12500; i++) {
      box(rand(960), 155 + rand(445), .6 + rand(2.2), .5 + rand(1.2),
        i % 3 ? '#83472236' : '#ffecb259');
    }
    for (let i = 0; i < 175; i++) {
      const x = rand(960), y = 164 + rand(436), angle = rand(.8) - .4;
      const length = 4 + rand(20);
      oval(x, y, length, 1.4, '#93522c30', angle);
      oval(x, y + 2, length * .9, .9, '#ffe3a944', angle);
    }
  }

  function turf(sport, art) {
    if (art) g.drawImage(art,0,0,960,600);
    else pitchBackground();
    const paint = g.createLinearGradient(0,150,960,580);
    paint.addColorStop(0,'#ffeec689');
    paint.addColorStop(.33,'#fff8daa8');
    paint.addColorStop(.66,'#e7ddd397');
    paint.addColorStop(1,'#e2dace56');
    if (sport === 'relay') {
      for (let i = 0; i < 7; i++) {
        const y = 177 + i * 65;
        box(0, y, 960, 3, paint);
        if (i < 6) writing(String(i + 1), 118, y + 34, 25, 37, paint);
      }
      for (const x of [91, 865]) box(x, 177, 5, 390, paint);
      for (let y = 177; y < 567; y += 15) box(874, y, 4, 9, paint);
      return;
    }
    line(paint, 4, 56, 575, 56, 181, 904, 181, 904, 575, 56, 575);
    box(478, 181, 4, 394, paint);
    if (sport === 'soccer') {
      oval(480, 378, 5, 4, paint);
      g.beginPath();
      g.ellipse(480, 378, 88, 59, 0, 0, Math.PI * 2);
      g.stroke();
      for (const side of [1, -1]) {
        const x = 480 - side * 424, edge = x + side * 136, post = x + side * 44;
        line(paint, 4, x, 260, edge, 260, edge, 496, x, 496);
        line(paint, 4, x, 320, post, 320, post, 436, x, 436);
        oval(x + side * 91, 378, 5, 4, paint);
      }
      return;
    }
    for (const x of [247, 709]) box(x, 181, 4, 394, paint);
    for (const x of [394, 562]) {
      for (let y = 191; y < 565; y += 48) box(x, y, 4, 24, paint);
    }
    for (const x of [222, 740]) writing('22', x, 206, 22, 40, paint);
    for (const side of [1, -1]) {
      const far = 480 - side * 434, near = 480 - side * 463;
      for (const y of [267, 484]) {
        const x = y === 267 ? far : near;
        poly('#22171983',x-5,y,x+5,y,x+177,y+81,x+163,y+81);
        const steel = g.createLinearGradient(x-4,0,x+5,0);
        ['#87705b','#fbe6b2','#bd9c78','#635043'].forEach((c,i)=>steel.addColorStop(i/3,c));
        box(x-4,y-204,9,204,steel);
        oval(x,y-204,4.5,1.4,'#eace9a');
        const pad = g.createLinearGradient(x-11,0,x+11,0);
        ['#202224','#465864','#202c38','#131c22'].forEach((c,i)=>pad.addColorStop(i/3,c));
        box(x-11,y-60,22,60,pad);
        box(x-10,y-51,20,3,'#b69150');
        box(x-10,y-46,20,.9,'#e7cc94');
        writing('J',x,y-34,10,14,'#ecd2a0',true);
        writing('北',x,y-22,10,14,'#ecd2a0',true);
      }
      line('#6c5034',7,far,181,near,397);
      line('#dbc295',4,far-1,181,near-1,397);
      line('#fff3c5',1,far-2,181,near-2,397);
    }
  }

  function festival() {
    timberWall();
    woodFloor();
    sunlight();
    const colors = ['#db4c42', '#f6c152', '#4fa397', '#f4b3ac', paper];
    for (const [x, width, sign] of [[-15, 283, '焼 き そ ば'], [880, 80, '縁 日']]) {
      box(x, 47, width, 102, '#502739');
      box(x, 92, width, 22, '#7e4936');
      box(x, 106, width, 45, '#c04033');
      for (let i = 0; i < width; i += 40) {
        box(x + i, 106, 20, 45, paper);
        box(x + i, 27, 20, 30, '#e6533a');
        box(x + i + 20, 27, 20, 30, paper);
        oval(x + i + 10, 57, 10, 6, '#b63233');
        oval(x + i + 30, 57, 10, 6, '#e7ceaf');
      }
      box(x, 99, width, 9, '#693432');
      box(x, 99, width, 2, gold);
      writing(sign, x + width / 2, 81, 25, width - 20, '#ffdfa4', true);
      if (width < 100) continue;
      for (const px of [x + 48, x + width - 26]) {
        box(px - 10, 60, 20, 33, ink);
        oval(px, 77, 12, 15, '#f96c3d');
        oval(px, 76, 8, 14, '#ffa946');
        writing('祭', px, 77, 13, 18, '#733332', true);
      }
    }
    bunting(-6, 11, 0, 12, colors);
    bunting(278, 17, -8, 19, colors);
    bunting(737, 9, -10, 8, colors);
    for (let i = 0; i < 280; i++) {
      const x = rand(960), y = 163 + rand(435);
      if (x > 145 && x < 815 && y > 213 && y < 513 && rand() < .93) continue;
      line(colors[i % 5], 3, x, y, x + rand(12) - 6, y + rand(7) - 3);
    }
    for (const x of [31, 929]) {
      for (const y of [282, 538]) {
        oval(x, y, 23, 9, '#65333676');
        for (let i = 0; i < 3; i++) {
          const bx = x + i * 17 - 17, by = y - 70 - (i % 2) * 30;
          line('#ffeabe', 1.5, x, y - 4, bx, by);
          oval(bx, by, 14, 18, colors[i]);
          oval(bx - 4, by - 6, 4, 6, '#fff7dbad');
        }
        box(x - 16, y - 17, 32, 19, '#733a35');
        box(x - 16, y - 17, 32, 4, '#ec9749');
      }
    }
  }

  function infirmary() {
    box(0, 0, 960, 155, wash(0, 155, '#b7d8c8', '#f3f0cf'));
    box(0, 99, 960, 56, '#81b7a9');
    box(0, 98, 960, 5, '#4c7f78');
    box(0, 147, 960, 8, '#47626c');
    windowBay(2, 193, 'infirmary');
    clock(704, 56);
    box(211, 23, 58, 86, paper);
    box(233, 34, 14, 39, '#217676');
    box(220, 47, 40, 13, '#217676');
    writing('保健室', 240, 89, 13, 50, ink);
    box(876, 23, 82, 129, '#435962');
    box(879, 27, 76, 122, '#d5e2cc');
    const bottles = ['#87482d', '#607d73', paper, '#b4643a'];
    for (const y of [31, 63, 95]) {
      box(883, y, 68, 28, '#82a098');
      for (let i = 0; i < 5; i++) {
        const x = 885 + i * 13, h = 10 + rand(10);
        box(x + 1, y + 23 - h, 8, 6, ink);
        box(x, y + 28 - h, 10, h, bottles[Math.floor(rand(4))]);
        box(x, y + 32 - h, 10, 5, '#f8eac6');
      }
    }
    box(906, 134, 22, 4, ink);
    tiles(155, 600, 65, 42, '#c8c5aa', '#91b6aa');
    sunlight();
    for (const x of [-54, 898]) {
      for (const y of [192, 411]) {
        box(x, y + 5, 112, 164, '#23344796');
        box(x + 1, y, 110, 160, '#edf3dd');
        box(x + 12, y + 13, 85, 35, '#cdd8c9');
        box(x + 14, y + 9, 81, 33, '#fffbe4');
        box(x + 1, y + 56, 110, 100, '#8ed1c9');
        box(x + 1, y + 56, 110, 13, '#b6e4d0');
        box(x + 1, y + 70, 110, 2, '#569b99');
        for (let i = 0; i < 4; i++) box(x + 12 + 25 * i, y + 72, 6, 83, '#ffffff32');
        box(x - 3, y - 4, 116, 6, '#4d6e75');
        box(x - 3, y + 150, 116, 7, '#4d6e75');
      }
    }
  }

  const rooms = { classroom, pool, dojo, turf, festival, infirmary,
    judoMatch: dojo, kendoMatch, shorinjiMatch, shorinji, archeryMatch, basketMatch,
    archery: archeryMatch,
    judo: () => lesson(false), kendo: () => lesson(true) };

  // A low, raking light from the long windows falls on the individual mat seams.
  // It is painted into the background once, never recomputed during attacks.
  function sideLight(kind) {
    const water=kind==='pool';
    g.save();
    // The high windows and ceiling strips keep both sides of the tatami lit.
    const contrast=kind==='basketMatch'||kind==='kendoMatch' ? .22 :
      water||kind==='dojo'||kind==='judoMatch'||kind==='archeryMatch' ? .43 : 1;
    g.globalAlpha=contrast;
    if (kind==='shorinjiMatch') {g.translate(960,0);g.scale(-1,1);}
    const dark=g.createLinearGradient(140,34,894,578);
    dark.addColorStop(0,water?'#758484':'#af8c68');
    dark.addColorStop(.32,water?'#8aabc2':'#92775e');
    dark.addColorStop(.67,water?'#54768e':'#62594e');
    dark.addColorStop(1,water?'#24435b':'#35343d');
    g.globalCompositeOperation='multiply';
    box(0,0,960,600,dark);
    for (const side of [0,960]) {
      const falloff=g.createLinearGradient(side,0,side?805:155,0);
      falloff.addColorStop(0,'#171925bb');
      falloff.addColorStop(1,'#12152500');
      box(side?805:0,0,155,600,falloff);
    }
    box(0,509,960,91,wash(509,600,'#312b2700','#241f2a95'));
    box(0,155,960,46,wash(155,201,'#0b0908bd','#130f1100'));

    g.globalCompositeOperation='screen';
    const bloom=g.createRadialGradient(155,106,4,125,140,377);
    bloom.addColorStop(0,'#fff5bd74');
    bloom.addColorStop(.34,water?'#92f6f54a':'#ffc55d46');
    bloom.addColorStop(1,'#eab58500');
    box(0,0,570,540,bloom);
    g.beginPath();g.rect(0,155,960,445);g.clip();
    g.transform(1,water ? .50 : .37,-.28,1,water?155:105,water?96:76);
    const rays=g.createLinearGradient(-70,0,763,0);
    rays.addColorStop(0,water?'#b6e4d69b':'#fdca6b94');
    rays.addColorStop(.33,water?'#d3ffea71':'#ffac4779');
    rays.addColorStop(.8,water?'#cfeacf2d':'#ffbe5f39');
    rays.addColorStop(1,'#efa96500');
    // A wider, translucent second pass softens the edges of the recesses.
    for (const base of [0,176,352]) {
      for (const [col,width] of [[-128,263],[150,201],[359,188],[562,166]]) {
        for (let i=0;i<3;i++) {
          const y=base+i*52;
          for (const spread of [4,1,-.5]) {
            g.globalAlpha=contrast*(spread===4 ? .18 : spread===1 ? .28 : .52);
            box(col-spread,y-spread,width+2*spread,45+spread*2,rays);
          }
        }
      }
    }
    g.restore();
    // Surface nicks, cracks and soft fibres catch the light.
    for (let i=0;i<9100;i++) {
      const x=rand(960),y=rand(600);
      box(x,y,rand(1.5)+.4,.5+rand(.7),i%3?'#291e1d29':'#fff6de25');
    }
  }

  function paintScene(kind, label, year, art, open, seating) {
    seed = 1941;
    box(0,0,960,600,ink);
    const sport = kind === 'turf' && (year===3 ? 'soccer' : year===4 ? 'relay' : 'rugby');
    if (seating) {
      sideClassroom(art,label,year);
    } else if (sport) {
      turf(sport,art);
      scoreboard(label,sport);
    } else if (art && (kind==='judo'||kind==='archery')) {
      g.drawImage(art,0,0,960,600);
    } else if (art && ['kendo','shorinji'].includes(kind)) {
      const half=art.naturalHeight/2;
      g.drawImage(art,0,half+2,art.naturalWidth,half-4,0,0,960,600);
    } else {
      rooms[kind](art,label);
      if (!['judo','kendo','shorinji'].includes(kind)) {
        if (kind!=='classroom' && kind!=='shorinjiMatch') hingedDoor(kind,open);
        if (kind==='pool' || kind==='dojo' || kind.endsWith('Match') || kind==='classroom'&&!art) sideLight(kind);
        box(0,155,960,57,wash(155,212,'#15121263','#18151800'));
        if (kind==='shorinjiMatch'||kind==='classroom'||kind==='festival'||kind==='infirmary')
          board(kind,label,year,!!art);
      }
    }
    vignette();
  }

  function vignette() {
    const shade = g.createRadialGradient(462,288,210,483,323,562);
    shade.addColorStop(0, '#15172000');
    shade.addColorStop(.68, '#14131b24');
    shade.addColorStop(1, '#131522b0');
    box(0,0,960,600,shade);
  }

  const bindings=['#d5bb7d','#8e3831','#f7ecd1','#374d5c','#527667','#ba7242','#384761','#e7d5ae','#914d4b','#738790'];

  function bookcase(x,y,w,h,title) {
    const l=x-w/2,t=y-h;
    box(l,t,w,h,'#492d22');
    for(let k=0;k<5;k++){
      const b=y-6-k*h/5;
      for(let a=l+5;a<l+w-7;){
        const width=Math.min(5+rand(6),l+w-4-a),height=h/5-4-rand(5);
        box(a,b-height,width-.6,height,bindings[Math.floor(rand(bindings.length))]);
        box(a,b-height,.9,height,'#fff6c881');
        box(a+1,b-height+2,width-2,1,'#42252689');
        if(rand()<.85)box(a+1,b-5,width-2,2.6,'#fff7e4');
        a+=width;
      }
      box(l,b-h/5+4,w,h/5-4,wash(b-h/5+4,b,'#24131483','#43251b00','#3017204a'));
      box(l,b,w,4,'#935532');
      box(l,b,w,1,'#edba73');
    }
    for(const u of [l,x-2,l+w-4]){
      box(u,t,4,h,'#814123');
      box(u,t,1,h,'#e9ae65');
    }
    poly(wash(t-15,t,'#b66c3c','#e5a45c'),l-3,t,l+5,t-15,l+w+10,t-15,l+w+3,t);
    box(l-3,t,w+6,4,'#834529');
    box(l-3,t,w+6,1.4,'#ffe3a2');
    if(title){
      box(x-34,t-11,68,17,'#4c2d20');
      box(x-33,t-10,66,15,'#feeab9');
      writing(title,x,t-2,11,62,'#4d2d1b',true);
    }
  }

  function library() {
    timberWall();
    bookcase(352,154,236,115,'自然科学');
    box(30,34,185,119,'#544b3c');
    for(let i=0;i<4;i++)for(let j=0;j<5;j++){
      const x=32+i*45.5,y=36+j*23;
      box(x,y,44.5,22,wash(y,y+22,'#e8e1c1','#bfb195'));
      box(x+3,y+6,4,9,'#524d41');
      box(x+20,y+6,17,4,'#fffae6');
      for(let k=0;k<3;k++)box(x+21,y+13+k*2,15,.8,'#90836c');
    }
    windowBay(875,150,'classroom');
    box(515,35,150,118,'#5a3825');
    for(let i=0;i<3;i++){
      const y=149-i*32;
      for(let j=0;j<5;j++){
        const x=522+28*j;
        box(x,y-27,22,27,bindings[(i*4+j)%bindings.length]);
        box(x+2,y-24,18,4,'#fff9dd');
        box(x+4,y-17,14,10,bindings[(i*2+j+3)%bindings.length]);
        box(x,y-25,1,25,'#ffe6bf88');
      }
      box(515,y-8,150,2,'#d0bd91');
      box(515,y,150,4,'#b66837');
    }
    box(512,29,156,23,'#2c493d');
    writing('新着図書',590,41,15,129,'#f9e6c6',true);
    clock(703,75);
    box(0,154,960,446,wash(154,600,'#888566','#a3a373','#ada578','#858255'));
    for(let y=154;y<600;y+=34)for(let x=0;x<960;x+=64){
      box(x,y,63,33,rand()<.48?'#ffe99f15':'#45412112');
      for(let i=0;i<35;i++)box(x+rand(63),y+rand(33),1.8,1,'#674c2233');
    }
    sunlight();
  }

  function stage({l,r,b}) {
    timberWall();
    woodFloor();
    g.save();g.globalAlpha=.23;sunlight();g.restore();
    const w=r-l,c=(l+r)/2;
    box(l,0,w,b,'#4d2220');
    for(let i=0;i<58;i++){
      const x=l+i*w/58,red=i<5||i>52;
      const fold=g.createLinearGradient(x,0,x+w/58,0);
      fold.addColorStop(0,red?'#451326':'#8e512f');
      fold.addColorStop(.54,red?'#a82d42':'#e3b664');
      fold.addColorStop(1,red?'#4f1426':'#99582d');
      box(x,0,w/58+.5,135,fold);
    }
    box(l,0,w,135,wash(0,135,'#35121b9e','#611e0e00','#35130c80'));
    for(let i=0;i<5;i++){
      const x=l+i*w/5;
      g.beginPath();g.moveTo(x,-3);g.lineTo(x,13);
      g.quadraticCurveTo(x+w/10,68,x+w/5,13);g.lineTo(x+w/5,-3);
      g.fillStyle=wash(0,40,'#530f25','#942239','#540c20');g.fill();
      g.lineWidth=2.6;g.strokeStyle='#d59c50';g.stroke();
    }
    box(c-119,53,238,34,'#552024');
    box(c-116,56,232,1,'#d6a66b');
    box(c-116,83,232,1,'#d6a66b');
    writing('J北学園　講堂',c,70,20,210,'#ffebbb',true);
    box(l,135,w,b-150,wash(135,b-15,'#90502c','#e8ad63','#c28146'));
    for(let i=0;i<120;i++){
      const a=l+rand(w-75),y=136+rand(b-152);
      line(i%2?'#66371324':'#ffedb233',.8,a,y,a+12+rand(60),y+rand(1));
    }
    for(let x=l;x<r;x+=w/18){
      line('#6f362447',1,x,135,x,b-16);
      box(x,b-15,1.5,15,'#311c14');
    }
    box(l,b-16,w,3,'#e5a259');
    box(l,b-13,w,2,'#2d120e');
    box(l,b,w,15,wash(b,b+15,'#351b16a0','#291e1600'));
    // Lectern and microphone.
    const x=c-46;
    oval(x+12,b-17,76,8,'#45211565');
    box(x-48,118,96,b-134,'#95532e');
    box(x-41,123,82,b-144,wash(123,b-21,'#743719','#9e6035'));
    box(x-55,113,110,6,'#532619');
    poly('#e4a95e',x-55,113,x-49,102,x+61,102,x+55,113);
    box(x-13,104,37,7,'#fff4d9');
    line('#342529',2,x-35,108,x-21,90,x-10,89);
    line('#242128',4,x-16,89,x-9,89);
    oval(x,152,19,19,'#ce9949');oval(x,152,16,16,'#432329');
    writing('J北',x,152,15,29,'#f6d496',true);
    // Grand piano, lid raised toward the curtain.
    oval(577,184,91,10,'#38211e66');
    for(const a of [513,641]){
      box(a,133,9,49,'#20191c');
      box(a+1,135,2,45,'#564641');
      oval(a+4,182,6,3,'#b28043');
    }
    poly('#221a1b',504,148,504,129,653,129,653,148,647,155,511,155);
    poly('#66504a',504,129,514,104,546,104,586,118,636,118,653,129);
    line('#362226',3,639,126,627,94);
    poly(wash(71,120,'#403c41','#14141c'),504,121,504,74,558,73,587,91,638,93,648,99,507,124);
    line('#ce9f59',1.6,505,75,556,74,586,92,637,94,648,100);
    box(507,132,143,11,'#fff9e5');
    for(let i=1;i<36;i++)box(507+i*4,132,1,11,'#87786d');
    for(let i=0;i<35;i++)if(i%7!==2&&i%7!==6)box(510+i*4,132,2.7,6,'#13151b');
    box(505,143,147,2,'#6c5146');
  }

  function courtyard(room) {
    const senior=room.service==='senior';
    box(0,0,960,158,wash(0,158,senior?'#955338':'#afa99e',senior?'#c28762':'#ded1b7'));
    if(senior)for(let j=0;j<13;j++)for(let i=-1;i<35;i++)
      box(i*31+(j%2)*15,j*12,30,11,rand()<.5?'#70342c42':'#5b301d22');
    for(const x of [4,185,366,547,873]){
      box(x,16,166,98,'#504b47');
      box(x+3,20,160,88,wash(20,108,'#304459','#689098','#9bb1af'));
      for(let k=0;k<52;k++)oval(x+15+rand(135),94+rand(11),14,6,rand()<.5?'#29384055':'#ecd79740');
      for(let j=0;j<3;j++)poly('#ffedce21',x+6+j*40,91,x+29+j*40,22,x+52+j*40,22,x+28+j*40,91);
      for(let i=0;i<5;i++){
        box(x+i*40,16,5,97,'#39383a');
        box(x+i*40,16,2,97,'#deceae');
      }
      box(x,44,166,5,'#5d5149');box(x,44,166,2,'#e9dabc');
      box(x-3,108,172,6,'#e7dac1');box(x-3,114,172,4,'#755744');
    }
    box(0,141,960,15,'#70584b');
    box(0,154,960,446,wash(154,600,'#866754','#bc9871','#cfaa86','#aa8568'));
    for(let j=0;j<34;j++)for(let i=-1;i<24;i++){
      const x=i*44+(j%2)*22,y=154+j*14;
      box(x,y,43,13,rand()<.5?'#68423233':'#ffd59d24');
      box(x,y,43,.9,'#ffdeb456');
      box(x,y+13,43,1,'#573f384a');
    }
    for(let y=163;y<600;y+=4)for(const x of [34,909])box(x,y,17,3,'#423c36a6');
    for(let i=0;i<190;i++){
      const x=rand(960),y=170+rand(422),a=rand(Math.PI);
      oval(x+2,y+2,5,1.8,'#57341866',a);
      oval(x,y,4,.8+rand(1.5),i%3?'#aa642f':'#dab052',a);
    }
    poly('#2e293449',0,154,960,154,960,243,192,238,616,600,0,600);
    for(let i=0;i<5;i++)poly('#41404629',i*181,154,15+i*181,154,177+i*181,264,161+i*181,264);
    // Dispenser inset into the wall beside the row of windows.
    poly('#43251f36',46,160,164,160,242,206,128,206);
    box(52,20,105,141,'#54262b');box(54,23,101,134,wash(23,157,'#bf4938','#91262a'));
    box(61,31,87,68,'#efefd5');
    for(let j=0;j<3;j++)for(let i=0;i<8;i++){
      const x=63+10.6*i,y=35+22*j;
      box(x,y,8,13,bindings[(j*3+i)%bindings.length]);box(x+1,y+3,2,8,'#ffffed87');
      box(x,y+14,8,4,'#332724');box(x+2,y+15,3,1.5,'#8bd7c0');
    }
    writing('自動販売機',105,113,13,85);
    box(69,129,69,19,'#2f2020');box(71,130,65,6,'#715651');
    box(338,56,218,39,'#4a3930');
    box(341,59,212,33,senior?'#673331':'#2c4e48');
    writing(room.label,447,76,20,200,'#fce7c3',true);
  }

  function planter({x,y,w,d},senior,shadow) {
    const sheet=document.getElementById('treesArt');
    if(!shadow){
      box(x-w/2,y-d/2,w,d+4,'#725b4a');
      box(x-w/2,y-d/2-7,w,d,'#d7c4a3');
      box(x-w/2+7,y-d/2-3,w-14,d-9,'#5b422c');
      for(let i=0;i<150;i++)oval(x-w/2+12+rand(w-24),y-d/2+1+rand(d-18),3,1,
        ['#38281b','#98703e','#635127','#b39149'][i%4],rand(3));
    }
    if(!sheet?.naturalWidth)return;
    g.save();
    g.translate(x,y-8);
    if(shadow){g.transform(.95,-.17,-.89,-.46,0,0);g.globalAlpha=.43;g.globalCompositeOperation='multiply';}
    const h=senior?300:254;
    g.drawImage(sheet,senior?512:0,0,512,512,-h*.49,-h*.972,h,h);
    g.restore();
  }

  function reader(seat,room) {
    const i=room.seated.indexOf(seat);
    if(i<0)return;
    g.save();
    g.beginPath();g.rect(seat.x-25,seat.y-88,50,68);g.clip();
    JohokuPeople.draw(g,seat.x,seat.y+16,{kind:'student',pose:'sit',height:91,
      year:i%6+1,variant:i+2,dir:seat.dir,hasBag:false});
    g.restore();
  }

  function chair(seat,room) {
    const {x,y}=seat,hall=room.service==='hall',back=seat.dir<0?1:-1;
    const finish=hall?'#953d39':'#b8703b';
    for(const u of [x-16,x+15]){
      box(u,y-24,3,26,'#443931');box(u,y-24,.8,24,'#aca38b');
      oval(u+1.5,y+3,4,1.5,'#2d1d1b6e');
    }
    box(x-21,y-25,42,13,finish);
    box(x-21,y-13,42,3,'#4d2619');
    if(back===1)reader(seat,room);
    const top=y-43+back*5;
    for(const u of [x-20,x+17])box(u,top,3,25,'#604638');
    box(x-22,top-1,44,20,hall?'#562020':'#592e1f');
    box(x-21,top,42,17,wash(top,top+17,hall?'#c0604d':'#dc9953',finish));
    box(x-19,top,38,1.5,'#ffdfab95');
    for(const a of [x-18,x+18])oval(a,top+10,1.2,1.2,hall?'#662a23':'#6d4936');
    if(back===-1)reader(seat,room);
  }

  function readingTable(f,room) {
    const {x,y,w,chairs}=f;
    for(const s of chairs.slice(0,3))chair(s,room);
    for(const u of [x-w*.4,x+w*.4])box(u-5,y-40,10,51,'#70412b');
    box(x-w/2,y-42,w,21,'#754129');
    poly(wash(y-64,y-30,'#c08440','#e0a765','#f1c284'),x-w/2,y-27,x-w/2+8,y-63,x+w/2+8,y-63,x+w/2,y-27);
    box(x-w/2,y-27,w,2,'#ffe19a');
    for(const i of [-1,1]){
      const a=x+w*.305*i,b=y-54-2*i;
      box(a-21,b+2,44,16,'#805132');
      box(a-21,b,44,16,wash(b,b+16,'#fcf9e8','#fff1ce'));
      for(let j=0;j<4;j++)for(const k of [-17,5])box(a+k,b+3+j*3,14-j%2*3,.6,'#69553e9d');
      box(a,b,1,16,'#a79071');line('#333345',2,a+25,b+13,a+28,b+2);
    }
    box(x-13,y-56,29,21,'#235d5c');box(x-12,y-59,27,21,'#efe3bc');box(x-12,y-61,27,20,'#a84d32');
    for(const s of chairs.slice(3))chair(s,room);
  }

  function fixture(f,room) {
    const {x,y,w,d,kind}=f;
    if(kind==='books')bookcase(x,y+d/2,w,128,f===room.furniture[0]?'日本文学':'歴史');
    if(kind==='racks')for(const a of [x-w/4,x+w/4]){
      oval(a,y,28,13,'#514b43');
      for(let i=0;i<6;i++){
        // Keep the upper disc below the player's ring at the library door.
        const b=y-5-i*16;
        oval(a,b,37,12,'#b4ac9d');oval(a,b-3,37,12,'#fff7e0');
        if(i===5)break;
        for(let j=0;j<9;j++){
          const angle=(j+.5)*Math.PI/9,u=a+30*Math.cos(angle),v=b+10*Math.sin(angle);
          const width=3+7*Math.sin(angle);
          box(u-width/2,v-16,width,13,bindings[(i*3+j)%bindings.length]);
          box(u-width/2+1,v-8,width-2,2,'#f5eacc');
        }
      }
    }
    if(kind==='table')readingTable(f,room);
    if(kind==='seats'){
      box(x-w/2,y-55,w,19,'#814326');box(x-w/2,y-55,w,13,'#cb9459');box(x-w/2,y-44,w,2,'#f5c678');
      for(const seat of f.chairs)chair(seat,room);
    }
    if(kind==='tree')planter(f,room.service==='senior',false);
    if(kind==='bench'){
      for(const u of [x-w*.4,x+w*.4])box(u-4,y-28,9,40,'#453e39');
      for(let i=0;i<5;i++){
        const v=y-42+i*7;
        box(x-w/2,v,w,7,'#5e3727');
        box(x-w/2,v,w,5,wash(v,v+5,'#d6a06a','#9e5736'));
        for(const u of [x-w*.4,x+w*.4])oval(u,v+2,1.7,1.2,'#553322');
        for(let k=0;k<4;k++)box(x-w/2+rand(w-35),v+rand(4),30,.7,'#67351247');
      }
    }
  }

  function glints(kind, time) {
    if (kind==='pool') {
      for (let i=1;i<73;i++) {
        const x=108+(i*187)%735, y=218+(i*97)%297;
        const phase=time*1.6+i*4.5, w=1+Math.sin(phase);
        oval(x+Math.sin(phase*.5)*8, y,4*w,.57*w,'#dcfff696');
      }
    } else {
      const mirrored=kind==='shorinjiMatch', field=kind==='turf';
      for (let i=0;i<64;i++) {
        const speed=.19+.03*(i%7);
        const x=25+(i*289.51)%512+Math.sin(time*speed+i)*13;
        const y=(i*139.43+time*(field?13:5))%540;
        const brightness=(.32+.22*Math.sin(time*1.1+i))*(1-x/673);
        const size=(.4+i%5*.23);
        g.globalAlpha=brightness;
        oval(mirrored?960-x:x,y,size*2,size*2,'#ffcf603e');
        oval(mirrored?960-x:x,y,size,size,'#fff2bf');
      }
      g.globalAlpha=1;
    }
  }

  // Shared 2x backdrop. Separate small foreground tiles let a walker cross
  // each aisle without repainting hundreds of spines or obscuring his feet.
  let fixtures=[];
  function beginScene() {
    if(!backdrop){
      backdrop=document.createElement('canvas');
      backdrop.width=1920;
      backdrop.height=1200;
    }
    g=backdrop.getContext('2d');
    g.setTransform(2,0,0,2,0,0);
    fixtures=[];
  }

  function service(ctx,room,hero,time) {
    const id=room.service,scene='visit/'+id;
    if(lastScene!==scene){
      beginScene();
      seed=127+id.length;
      if(id==='library')library();
      else if(id==='hall')stage(room.dais);
      else courtyard(room);
      const {x,y}=room.entry.door;
      g.save();g.translate(x-808,y-155);hingedDoor(id,true);g.restore();
      box(x-38,13,76,21,'#193832');box(x-36,15,72,17,'#326152');
      writing(id==='hall'?'前庭へ':'廊下へ',x,24,13,64);
      poly(wash(y,y+80,'#fff0bb92','#ffdb8800'),x-46,y,x+47,y,x+109,y+80,x-18,y+80);
      for(const f of room.furniture){
        if(f.kind==='tree')planter(f,id==='senior',true);
        else{
          const l=f.x-f.w/2,r=l+f.w,t=f.y-f.d/2;
          const cast=f.kind==='books'||f.kind==='racks'?92:34;
          poly('#42201a44',l,t,r,t,r+cast,t+f.d+18,l+cast,t+f.d+18);
        }
        oval(f.x,f.y+6,f.w*.65,f.d*.6,'#34191221');
        oval(f.x,f.y+4,f.w*.58,f.d*.5,'#351b172c');
      }
      vignette();
      for(const f of room.furniture){
        const tree=f.kind==='tree',wide=tree?320:f.w+40;
        const high=tree?320:f.kind==='books'||f.kind==='racks'?146:103;
        const left=f.x-wide/2,top=f.y-high,height=high+f.d/2+8;
        const tile=document.createElement('canvas');
        tile.width=wide*2;tile.height=height*2;
        g=tile.getContext('2d');
        g.setTransform(2,0,0,2,-2*left,-2*top);
        fixture(f,room);
        const cover={books:120,racks:109,seats:63,table:90,tree:242,bench:39}[f.kind];
        fixtures.push({tile,left,top,wide,height,x:f.x,y:f.y,w:f.w,cover});
      }
      lastScene=scene;
    }
    g=ctx;
    g.save();
    g.drawImage(backdrop,0,0,960,600);
    if(room.goal){
      oval(room.goal.x,room.goal.y,17,8,'#3a251a');
      oval(room.goal.x,room.goal.y,15,6,'#fdde98');
      oval(room.goal.x,room.goal.y,12,4,'#654834');
    }
    const {x,y}=room.actor;
    let behind=false;
    for(const f of fixtures){
      if(!behind&&y<f.y){hero();behind=true;}
      // Only fade an object when it covers the body. Padding around the
      // tile and a shoe grazing the top of a rack leave the scene intact.
      const overlap=Math.min(f.w/2+24-Math.abs(x-f.x),y-f.y+f.cover);
      g.globalAlpha=behind?1-Math.max(0,Math.min(.73,overlap/39)):1;
      g.drawImage(f.tile,f.left,f.top,f.wide,f.height);
      g.globalAlpha=1;
    }
    if(!behind)hero();
    glints(id,time);
    g.restore();
  }

  function draw(ctx, kind, { time = 0, year = 1, label, armed = false, open = false, seating = false } = {}) {
    if (kind === 'soccer' || kind === 'relay') {
      year = kind === 'soccer' ? 3 : 4;
      kind = 'turf';
    }
    if (!Object.hasOwn(rooms, kind)) kind = 'classroom';
    label = label || names[kind];
    const image = {classroom:'classroomArt',turf:'pitchArt',judo:'judoArt',archery:'archeryArt',kendo:'budoArt',shorinji:'clubsArt'}[kind];
    const plate = image && document.getElementById(image);
    const art = plate?.naturalWidth > 0 && plate.complete ? plate : null;
    seating=kind==='classroom'&&seating;
    const scene = [kind,year,label,art?.naturalWidth,kind!=='classroom'&&open,seating].join('/');
    if (scene !== lastScene) {
      beginScene();
      paintScene(kind,label,year,art,open,seating);
      lastScene = scene;
    }
    g = ctx;
    g.save();
    g.drawImage(backdrop,0,0,960,600);
    if (seating) {
      const {x,y}=JohokuHall.seating.door;
      if(open)poly(wash(y-88,y,'#ffeaa200','#ffda847d'),x-61,y-88,x+44,y-88,x+49,y,x-49,y);
      if(armed)eraser(x,y-12);
    } else if (kind==='classroom') classroomDoor(armed,open,art);
    glints(kind, time);
    g.restore();
  }

  // Keep the cut edges of the building on a separate still layer. No
  // character or combat effects from a previous room can linger behind it.
  function surround(ctx,room,hall,w,h) {
    g=ctx;seed=147;
    g.save();
    box(-w,-h,w*3,h*3,'#171612');
    // Exterior paving along the window side and the dimmer concrete passage.
    const top=room.seating?0:600,sign=room.seating?1:-1;
    g.save();g.translate(0,top);g.scale(1,sign);
    const span=Math.ceil(w/150)*150;
    for(let y=-315;y<0;y+=35)for(let x=-span;x<span+960;x+=75){
      const left=x+(y%70?37.5:0);
      box(left,y,74,34,rand()<.5?'#92755b':'#866c54');
      line('#f8d69248',1,left,y+1,left+73,y+1);
    }
    for(let x=-span;x<span+960;x+=119){
      const y=-108+rand(22);
      for(let j=0;j<66;j++){
        const s=rand(140),t=rand(79);
        oval(x+s,y+t,rand(13)+4,rand(8)+3,['#3a422b','#242d20','#525334','#747044'][j%4]);
      }
      line('#21190fcc',6,x+37,y+41,x+211,y+75);
    }
    box(-span,-315,span*2+960,315,wash(-315,0,'#181614','#1a1b19a1','#271c1766','#0a0c0dfb'));
    box(-span,600,span*2+960,290,wash(600,890,'#272321','#958a74','#736959','#211e1b'));
    for(let y=601;y<889;y+=72)line('#392f2680',1.5,-span,y,span+960,y);
    for(let x=-span;x<span+960;x+=150){
      line('#322c2580',1.2,x,600,x,890);
      poly('#ffda941b',x,602,x+96,602,x+11,864,x-90,864);
    }
    box(-span,600,span*2+960,53,wash(600,653,'#100f0dd1','#14110e00'));
    g.restore();
    // Look up actual adjacent homerooms. At an end wall there is no extra row of desks.
    const d=room.seating&&hall?.doors.find(a=>a.label===room.label);
    for(const side of [-1,1]){
      const door=d&&hall.doors.find(a=>a.year&&a.dx===d.dx&&a.dy===d.dy&&
        a.x===d.x-side*d.dy*JohokuHall.stride&&a.y===d.y+side*d.dx*JohokuHall.stride);
      const left=side<0?-960:960;
      if(door){
        g.save();g.translate(left,0);
        const art=document.getElementById('classroomArt');
        sideClassroom(art?.naturalWidth?art:null,door.label,door.year);
        for(const desk of room.desks)JohokuHallArt.desk(g,{x:desk.x,y:desk.y,tile:desk.tile%4,
          studio:door.label.endsWith('美術室'),lab:door.label==='第1化学室'});
        g.restore();
      }else{
        box(left,0,960,600,wash(0,600,'#3e3e3a','#8d8272','#48473e'));
        for(let x=left+12;x<left+960;x+=117){
          line('#383631',2,x,0,x,600);
          for(let y=12;y<600;y+=127){
            line('#46423c',1,x,y,x+117,y);
            oval(x+10,y+10,2,2,'#252420');
          }
        }
      }
      box(left,0,960,600,'#100e0e88');
      const edge=side<0?0:960;
      const shade=g.createLinearGradient(edge,0,edge+side*38,0);
      shade.addColorStop(0,'#080607ed');shade.addColorStop(1,'#1e151100');
      box(edge,0,side*38,600,shade);
      box(edge,0,side*7,600,'#6c6153');
    }
    const shade=g.createRadialGradient(480,312,305,480,312,885);
    shade.addColorStop(0,'#100f0e00');shade.addColorStop(1,'#070607ed');
    box(-w,-h,w*3,h*3,shade);
    g.restore();
  }

  window.JohokuRooms = { draw, service, surround, xavierSketch };
})();
