// 城北祭パンフレットの組名と教室順に合わせ、1998年当時の中学６学級を配置する。
// 上が南門。廊下、階段と中庭は省略図で、配置の異なる階を分けて表示する。
(() => {
  'use strict';

  const ink = '#142b3e', gold = '#f1bc57', teal = '#217676', red = '#b94637';
  const ivory = '#fdf7e5', paper = '#f4e8cb', muted = '#746b58';
  const grades = ['', '中1', '中2', '中3', '高1', '高2', '高3'];
  const advanced = [0, 0, 0, 6, 6, 9, 9];
  const label = (year, n) => grades[year] + 'ABCDEFGHI'[n - 1] + '組';
  const tag = (year, n) => advanced[year] === n ? '進学クラス' : year === 4 && n >= 7 ? '高入生' : '普通教室';
  const tabs = grades.slice(1).map((_, i) => ({ x: 464 + 78 * i, y: 17, w: 73, h: 53, year: i + 1 }));
  // Coordinates follow the supplied festival overview (south at the top).
  // The navigation map and the outdoor walk share footprints and gates.
  const site = {
    outline: [[12,74],[434,74],[434,556],[255,556],[154,484],[12,444]],
    gates: [[85,75,'南門'],[432,205,'西門'],[304,554,'正門']],
    office: [[222,456],[271,494],[249,526],[200,491]],
    ground: {x:159,y:96,w:261,h:138},
    buildings: {
      budo: {x:34,y:92,w:53,h:108},
      junior: {x:39,y:257,w:83,h:113},
      common: {x:151,y:239,w:88,h:152},
      arts: {x:239,y:269,w:54,h:88},
      senior: {x:293,y:239,w:126,h:154},
      hall: {x:341,y:416,w:65,h:116},
      archery: {x:106,y:391,w:26,h:76}
    },
    bridges: [[122,295,29,32],[367,393,26,23]],
    tennis: [[94,94,49,102],[154,399,83,43]]
  };
  const {junior,senior,hall} = site.buildings;
  const wings = [{...junior,year:1},{...senior,year:3}];
  const services = [
    {x:150,y:276,w:64,h:48,type:'gym',name:'体育館',floor:'3F'},
    {x:216,y:276,w:64,h:48,type:'shop',name:'売店',floor:'3F'},
    {x:150,y:326,w:64,h:48,type:'library',name:'図書館',floor:'2F'},
    {x:216,y:326,w:64,h:48,type:'nurse',name:'保健室',floor:'2F'}
  ];
  const gardens = [
    null,
    [[476,382,300,46]], [[476,382,300,46]],
    [[591,257,216,153]], [[591,257,216,153]],
    [[606,198,246,105],[592,429,220,73]], [[587,225,215,144]]
  ];
  const passage = {x:206, y:173, w:168, h:42};
  const canteen = {x:478,y:454,w:132,h:47};
  const computer = {x:701,y:469,w:110,h:53};
  const budo = {x:24,y:142,w:74,h:50};
  // Only numbers are active rooms. Grey neighbours use the same labels as their own tabs.
  const cell = (n, col, y, h) => ({ x: 474 + col * 92, y, w: 85, h, n });
  const row = (y, h, ...numbers) => numbers.map((n, i) => cell(n, i, y, h));
  const column = (col, y, h, ...numbers) => numbers.map((n, i) => cell(n, col, y + i * (h + 4), h));
  const neighbours = (year, ...numbers) => numbers.map(n => label(year,n));
  function middle(year) {
    const first = n => year === 1 ? n : label(1,n);
    const second = n => year === 2 ? n : label(2,n);
    return [
      ...row(167, 61, second(3), second(2), second(1), '別室', first(6)),
      ...row(312, 61, first(5), first(4), first(3), first(2), first(1)),
      ...row(438, 61, '別室', second(6), second(5), second(4))
    ];
  }
  const plans = [
    null,
    middle(1),
    middle(2),
    [...row(151, 61, '別室', 6, 5, 4, 3), ...column(4, 234, 53, 2, 1, '数学科ゼミ')],
    [...row(151, 61, label(5,1), 9, 8, 7, 6), ...column(4, 234, 53, 5, 4, 3, 2, 1),
      ...column(0, 234, 53, ...neighbours(5,2,3,4))],
    [...row(144, 44, 1, ...neighbours(4,9,8,7,6)), ...column(0, 192, 44, 2, 3, 4),
      ...column(4, 192, 25, ...neighbours(4,5,4,3,2,1)).map(room => ({...room, x:858, w:69})),
      ...row(361, 44, 7, 8, 9, ...neighbours(6,1,2)), ...column(0, 412, 46, 6, 5),
      ...column(4, 409, 20, ...neighbours(6,3,4,5,6,7))],
    [...row(144, 44, ...neighbours(5,7,8,9), 1, 2), ...column(4, 192, 43, 3, 4, 5, 6, 7),
      ...column(0, 192, 44, ...neighbours(5,6,5)), ...column(4, 437, 44, 8, 9)]
  ];
  const contains = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  let flag = null;

  function goal(year, stage) {
    if (!stage) return null;
    switch (stage.kind) {
      case 'dojo': return { x: 66, y: 111 };
      case 'pool': return { x: 218, y: 236 };
      case 'festival': return { x: 374, y: 438, hall: true };
      case 'relay':
      case 'soccer':
      case 'turf': return { x: 307, y: 135 };
      default: return { x: year <= 2 ? 82 : 360, y: 253 };
    }
  }

  function hit(x, y, selected = 1) {
    if (flag && Math.abs(x - flag.x) <= 30 && Math.abs(y - flag.y) <= 29) return { type: 'stage' };
    if (contains(budo,x,y)) return {type:'judo'};
    if (x>=262 && x<=345 && y>=533 && y<=576) return {type:'walk'};
    if (selected===4 && contains(canteen,x,y)) return {type:'canteen'};
    if (selected===6 && contains(computer,x,y)) return {type:'computer'};
    for (const [left,top,w,h] of gardens[selected] || []) {
      if (x>=left && x<left+w && y>=top && y<top+h) return {type:selected<3?'junior':'senior'};
    }
    if (contains(passage, x, y)) return { type: 'passage' };
    if (contains(hall, x, y)) return { type: flag?.hall ? 'stage' : 'hall' };
    for (const tab of tabs) if (contains(tab, x, y)) return { type: 'year', year: tab.year };
    for (const wing of wings) if (contains(wing, x, y)) return { type: 'year', year: wing.year };
    for (const service of services) if (contains(service, x, y)) return { type: service.type };
    for (const room of plans[selected] || []) {
      if (typeof room.n === 'number' && contains(room, x, y)) {
        return { type: 'class', label: label(selected, room.n), year: selected };
      }
    }
    return null;
  }

  let g;
  function rect(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function edge(x, y, w, h, color, width = 1) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.strokeRect(x, y, w, h);
  }
  function oval(x, y, rx, ry, color) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }
  function poly(color, ...points) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.fill();
  }
  function text(value, x, y, size, color, width, serif = false, align = 'center') {
    g.font = 'bold ' + size + 'px ' + (serif
      ? '"Hiragino Mincho ProN","Yu Mincho",serif'
      : '"Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif');
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(value, x, y, width);
  }

  function tree(x, y, s, dry = false) {
    oval(x + 4, y + 6, s * 1.15, s * .84, '#17354346');
    if (dry) {
      rect(x - 1.6, y - .75 * s, 3.2, s * 1.6, '#58463a');
      for (let j = 0; j < 6; j++) {
        const sign = j % 2 ? 1 : -1;
        const a = y + (.45 - .19 * j) * s, b = x + sign * s * (1 - j * .08);
        poly('#685042', x, a, b, a - .93*s, x, a - 3);
        poly('#5d4639', x + .6*(b-x), a-.5*s, b-.4*sign*s, a-s, x + .45*(b-x), a-.42*s);
        if (j % 3 !== 1) oval(b, a - .9*s, s*.27, s*.16, j % 2 ? '#9f7639' : '#877740');
      }
      return;
    }
    rect(x - 2, y, 4, s * .9, '#655145');
    const colors = ['#3e5041', '#51684d', '#718350', '#959e5b'];
    oval(x, y, s, s * .8, colors[0]);
    oval(x + s * .48, y - s * .3, s * .62, s * .68, colors[1]);
    oval(x - s * .5, y - s * .18, s * .66, s * .69, colors[2]);
    oval(x - s * .08, y - s * .65, s * .65, s * .62, colors[2]);
    oval(x - s * .26, y - s * .76, s * .42, s * .37, colors[3]);
    oval(x - s * .68, y - s * .37, s * .25, s * .24, colors[3]);
  }

  function building(x, y, w, h, roof) {
    rect(x + 8, y + 11, w + 2, h + 10, '#483a3e4c');
    rect(x, y, w, h + 15, '#553d37');
    rect(x + 2, y + h, w - 4, 12, '#cb8051');
    for (let u = x + 6; u < x + w - 11; u += 12) {
      rect(u, y + h + 2, 8, 8, ink);
      rect(u + 1, y + h + 3, 5, 4, '#94b5ae');
    }
    rect(x + 1, y + 1, w - 2, h - 2, roof);
    for (let u = x + 7; u < x + w - 5; u += 9) rect(u, y + 3, 1, h - 7, '#fff9cc23');
    edge(x + 4, y + 4, w - 8, h - 8, '#f6e4bfad', 2);
    rect(x, y, w, 3, '#fff4d7');
  }

  function titlePlate(name, x, y, w, color = ink) {
    rect(x - w / 2 + 2, y - 10, w, 26, '#2c313753');
    rect(x - w / 2, y - 13, w, 26, color);
    text(name, x, y, 15, ivory, w - 8);
  }

  function ground() {
    rect(159, 96, 261, 138, '#845136');
    rect(162, 99, 255, 132, '#c69162');
    for (let i = 0; i < 240; i++) {
      const x = 164 + (i * 97) % 247, y = 101 + (i * 53) % 128;
      rect(x, y, 1 + i % 5, 1.5, i % 2 ? '#f9dfa253' : '#7c472a41');
    }
    edge(170, 106, 239, 117, ivory, 2);
    for (const x of [289, 362]) rect(x, 106, 2, 117, '#fffae4cb');
    for (let y = 108; y < 221; y += 13) rect(341, y, 2, 6, '#fffaf0ad');

    // The handball court shares the dirt surface. Keep the field flag to its right.
    edge(178, 114, 89, 48, ivory, 2);
    rect(222, 114, 1.5, 48, ivory);
    for (const side of [1, -1]) {
      const end = side === 1 ? 178 : 267;
      g.beginPath();
      g.arc(end, 138, 15, -Math.PI / 2, Math.PI / 2, side === -1);
      g.stroke();
      const x = side === 1 ? end - 8 : end;
      rect(x, 129, 8, 18, '#784937');
      edge(x, 129, 8, 18, ivory, 2);
      for (let y = 131; y < 146; y += 6) rect(end - 2, y, 4, 3, red);
    }
    rect(183, 128, 79, 20, '#693f2e');
    text('ハンドボール', 222, 138, 12, ivory, 74);
    rect(passage.x, passage.y, passage.w, passage.h, ink);
    rect(passage.x + 2, passage.y + 2, passage.w - 4, passage.h - 5, ivory);
    text('土のグラウンド', 281, 193, 16, ink, 134);
    text('▶', 357, 193, 14, teal, 16);
  }

  function campus(selected, stage) {
    rect(0, 0, 448, 600, '#7f8c63');
    rect(0, 54, 448, 21, '#989083');
    rect(0, 63, 448, 2, '#e9d9a6');
    poly('#243f3e', ...site.outline.flat());
    poly('#c5c87e', 17,79,429,79,429,550,257,550,156,479,17,440);
    poly('#d5be96', 29,90,419,90,419,536,257,536,157,466,29,431);
    poly('#958c7d', 0,457,148,500,248,570,448,570,448,593,242,593,139,521,0,478);
    poly('#efe0b6', 0,467,143,509,245,580,448,580,448,582,244,582,143,511,0,469);
    rect(268, 385, 67, 185, '#ceb092');
    for (let y = 397; y < 536; y += 9) rect(268, y, 67, 1, '#9d6d5944');
    rect(65, 68, 40, 35, '#e1cc9e');
    for (let i = 0; i < 14; i++) tree(16 + i * 31, 85, 9 + i % 4, i % 4 === 1);
    for (let i = 0; i < 16; i++) {
      const y = 100 + i * 24;
      if (i < 14) tree(14,y,12+i%3,i%4===2);
      tree(434,y,11+i%5,i%3===1);
    }
    ground();
    const dojo = site.buildings.budo;
    building(dojo.x,dojo.y,dojo.w,dojo.h-15,'#70767c');
    rect(budo.x,budo.y,budo.w,budo.h,ink);
    rect(budo.x+2,budo.y+2,budo.w-4,budo.h-5,ivory);
    text('武道館',61,162,16,ink,65);
    text('柔道・剣道',61,180,11,teal,66);
    for (const [x,y,w,h] of site.tennis) {
      rect(x,y,w,h,'#49796e');
      edge(x+5,y+5,w-10,h-10,ivory);
      if (w>h) {
        rect(x+w/2,y+1,2,h-2,ivory);
        rect(x+7,y+h/2,w-14,1,ivory);
      } else {
        rect(x+1,y+h/2,w-2,2,ivory);
        rect(x+w/2,y+7,1,h-14,ivory);
      }
    }
    for (const x of [38,105,141]) tree(x,226,11,true);
    for(const [x,y,w,h] of site.bridges) {
      rect(x,y,w,h,'#58606a');
      rect(x+1,y+1,w-2,h-7,'#cccfca');
      for(let a=x+4;a<x+w-4;a+=6)rect(a,y+h-6,4,4,ink);
    }
    const {common,arts,archery} = site.buildings;
    building(arts.x,arts.y,arts.w,arts.h-14,'#aa8c73');
    building(common.x,common.y,common.w,common.h-14,'#71868f');
    if (stage?.kind==='pool') titlePlate('共通棟・プール',216,258,120);
    else titlePlate('共通棟',206,258,76);
    for (const wing of wings) {
      const {x,y,w,h,year}=wing;
      const middle=year===1;
      const center=x+w/2, active=middle===(selected<3);
      building(x,y,w,h-14, middle?'#899c9b':'#9ba4aa');
      rect(x+16,y+17,w-32,h-43,'#43454a');
      rect(x+18,y+22,w-39,h-52,middle?'#76a78b':'#beaa91');
      if(!middle){
        oval(center,y+46,18,12,'#eee0c9');
        tree(center,y+39,13,true);
      }
      if (active) edge(x-1,y-1,w+2,h+1,'#ffcc61',3);
      const half = middle ? 43 : 51;
      rect(center-half,298,2*half,51,ink);
      rect(center-half+2,300,2*half-4,47,active?gold:ivory);
      text(middle?'中学棟':'高校棟',center,315,20,ink,77,true);
      text(middle?'中１・中２':'中３〜高３',center,336,12,ink,75);
    }
    building(hall.x,hall.y,hall.w,hall.h-14,'#a2644e');
    if (stage?.kind==='festival') titlePlate('城北祭',375,483,64,red);
    else {
      rect(341,459,65,37,ink);
      rect(343,461,61,32,ivory);
      text('講堂',374,477,17,ink,56);
    }
    poly('#8e9c78',31,380,110,395,102,458,26,439);
    for(let y=393;y<=444;y+=13)oval(33,y,3,3,ivory);
    building(archery.x,archery.y,archery.w,archery.h-14,'#89604f');
    titlePlate('弓道場',80,416,65);
    poly('#804737', ...site.office.flat());
    poly('#af7358',224,460,267,494,248,519,205,490);
    titlePlate('管理棟',235,490,65,'#673f35');
    for (const x of [235,245]){
      rect(x-3,464,6,6,'#bda489');
      oval(x,462,3.4,4,'#285556');
    }
    for(const [x,y] of [[143,388],[140,456],[183,454],[327,529],[413,540]])tree(x,y,10,true);
    for(let i=0;i<4;i++){
      rect(273,419+i*26,10,10,'#f9e3bd');
      rect(274,420+i*26,8,8,'#735e4b');
      tree(279,417+i*26,8,true);
    }
    for(const {x,y,w,h,name,floor} of services) {
      rect(x+2,y+2,w,h,'#31343851');
      rect(x,y,w,h,ink);
      rect(x+2,y+2,w-4,h-5,ivory);
      text(floor,x+w/2,y+13,11,teal,w-7);
      text(name,x+w/2,y+31,16,ink,w-6);
    }
    for(const [x,y,name] of site.gates){
      const left = name==='西門' ? x-39 : x;
      if(name==='西門')rect(x-11,y-16,21,32,'#e4c99b');
      else rect(x-40,y-10,80,17,'#82553a');
      titlePlate(name,left,y,name==='西門'?54:64);
    }
    rect(0,0,449,52,ink);
    rect(0,50,449,3,gold);
    text('城北学園　校内図',22,26,24,ivory,228,true,'left');
    if(stage){
      rect(290,15,3,23,ivory);
      poly('#f9785e',293,15,317,22,293,29);
      text('物語の行き先',373,27,15,ivory,108);
    }
  }

  function floorBand(y, h) {
    rect(465, y, 472, h, '#e3ce9f');
    edge(465, y, 472, h, '#ac8b65', 1.5);
    for (let x = 475; x < 936; x += 18) rect(x, y + 2, 1, h - 3, '#b58c552b');
    for (let py = y + 11; py < y + h; py += 18) rect(466, py, 470, 1, '#b58c552b');
  }

  function stairs(x, y) {
    rect(x, y, 51, 19, '#f9edcf');
    edge(x, y, 51, 19, '#987358');
    for (let n = 1; n < 9; n++) rect(x + 5.65 * n, y + 1, 1, 17, '#987358');
  }

  function garden(year) {
    for (const [x,y,w,h] of gardens[year]) {
      const junior=year<3;
      rect(x,y,w,h,junior?'#638e79':'#a98773');
      rect(x+3,y+3,w-6,h-6,junior?'#96b799':'#c6b29c');
      if(junior) {
        for(let i=0;i<3;i++){
          rect(x+12+i*14,y+10,13,24,i===2?'#2b6f85':ivory);
          rect(x+14+i*14,y+13,9,7,'#9a6250');
        }
        tree(x+w-23,y+25,13,true);
      }else{
        for(let v=y+8;v<y+h;v+=9)rect(x+3,v,w-6,1,'#8a6b571f');
        oval(x+31,y+h*.61,22,16,'#e4d4b5');
        tree(x+31,y+h*.61-9,17,true);
        for(const dx of [x+12,x+w-36])rect(dx,y+h-16,24,6,'#6a4539');
      }
      const mid=x+w/2, top=y+h/2+(year===3||year===4?10:0);
      rect(mid-42,top-16,84,32,ink);
      rect(mid-40,top-14,80,27,ivory);
      text('中庭 ▶',mid,top,15,teal,75);
    }
  }

  function diagram(year) {
    if (year < 3) {
      floorBand(159, 111);
      floorBand(303, 218);
      titlePlate('２階', 502, 145, 71);
      titlePlate('３階', 502, 290, 71);
      stairs(788, 239);
      stairs(788, 390);
      text('会議室・職員室', 613, 249, 14, muted, 178);
      text('共通棟へ →', 883, 249, 13, ink, 90);
      text('共通棟へ →', 883, 400, 13, ink, 90);
      garden(year);
      stairs(849, 473);
    } else if (year < 5) {
      floorBand(141, 383);
      const junior = year === 3;
      garden(year);
      stairs(599, 222);
      stairs(746, 427);
      titlePlate(junior ? '２階' : '３階', 698, 285, 70);
      text('← 共通棟', 516, 225, 13, ink, 82);
      if (junior) {
        edge(477, 251, 76, 151, '#997a5b');
        text('昇降口', 515, 332, 17, muted, 68);
      }
      rect(475, 450, 339, 54, '#efe1c1');
      text(junior ? '事務室' : '会議室', junior ? 555 : 711, 478, 16, muted, 105);
      if(junior) text('校務センター',710,478,16,muted,142);
      else {
        rect(canteen.x,canteen.y,canteen.w,canteen.h,ink);
        rect(canteen.x+2,canteen.y+2,canteen.w-4,canteen.h-5,ivory);
        text('← 食堂',544,478,18,teal,100);
      }
    } else if (year === 5) {
      floorBand(135, 203);
      floorBand(352, 181);
      garden(year);
      titlePlate('３階', 729, 319, 72);
      titlePlate('４階', 702, 518, 72);
    } else {
      floorBand(136, 289);
      garden(year);
      titlePlate('４階', 607, 209, 72);
      stairs(742, 390);
      text('放送室',518,312,15,muted,69);
      text('視聴覚室',519,398,14,muted,82);
      text('進学センター', 626, 398, 14, muted, 139);
      floorBand(430, 102);
      titlePlate('５階', 519, 452, 72);
      text('物理室・生物室', 688, 451, 15, muted, 190);
      text('化学室・地学室', 540, 504, 15, muted, 119);
      stairs(627, 495);
      text('Ａ階段',652,481,14,muted,65);
      rect(computer.x,computer.y,computer.w,computer.h,ink);
      rect(computer.x+2,computer.y+2,computer.w-4,computer.h-5,ivory);
      text('ＰＣルーム',756,495,17,teal,96);
    }
  }

  function classroom(room, year, practiced) {
    const { x, y, w, h, n } = room;
    const cx = x + w / 2, cy = y + h / 2;
    if (typeof n !== 'number') {
      rect(x, y, w, h, '#dbd1b7');
      edge(x, y, w, h, '#b1a48f');
      text(n, cx, cy, n.length > 4 ? 14 : 15, muted, w - 10);
      return;
    }
    const type = tag(year, n), name = label(year, n);
    const special = type === '進学クラス', highEntry = type === '高入生';
    const done = practiced.includes(name);
    rect(x + 2, y + 2, w, h, '#74594061');
    rect(x, y, w, h, special ? '#ffe8a1' : highEntry ? '#cce7dc' : ivory);
    edge(x, y, w, h, special ? '#a56920' : highEntry ? teal : ink, 1.6);
    rect(x + 2, y + 1, w - 4, 3, special ? gold : highEntry ? teal : '#c5ad80');
    // Leave room for the stamp without relying on WebKit to condense a Japanese label.
    text(name, cx - (done ? 9 : 0), cy + (special || highEntry ? -6 : 1), done ? 16 : 18, ink, w - (done ? 27 : 8), true);
    if (special || highEntry) text(special ? '進学' : '高入生', cx, cy + 12, 13, special ? '#8e431c' : '#175959', 60);
    if (done) {
      oval(x + w - 12, y + 13, 10, 10, red);
      text('済', x + w - 12, y + 13, 12, ivory, 16);
    }
  }

  function floorPlan(year, selected, practiced) {
    rect(445, 0, 515, 600, paper);
    rect(445, 0, 5, 600, '#b59059');
    rect(450, 0, 510, 77, '#e2c694');
    rect(450, 76, 510, 2, '#bc915c');
    for (const t of tabs) {
      const active = t.year === selected;
      rect(t.x + 1, t.y + 2, t.w, t.h, '#7c603f73');
      rect(t.x, t.y, t.w, t.h, active ? ink : ivory);
      text(grades[t.year], t.x + t.w / 2, t.y + 28, 21, active ? ivory : ink, 62);
      if (active) rect(t.x, t.y + t.h - 4, t.w, 4, gold);
      if (t.year === year) poly(red, t.x + 25, 7, t.x + 48, 7, t.x + 36, 20);
    }
    const wing = selected < 3 ? '中学棟' : '高校棟';
    const completed = plans[selected].filter(r => typeof r.n === 'number' && practiced.includes(label(selected, r.n))).length;
    text(wing + '　' + grades[selected] + 'の教室', 470, 106, 24, ink, 268, true, 'left');
    text('練習済み　' + completed + ' / ' + (selected < 4 ? 6 : 9), 932, 108, 16, teal, 157, false, 'right');
    diagram(selected);
    for (const room of plans[selected]) classroom(room, selected, practiced);
    rect(467, 539, 470, 1, '#95744b86');
    text('進学クラス', 472, 556, 15, '#8d461e', 85, false, 'left');
    text('中3F組・高1F組・高2I組・高3I組', 574, 556, 15, ink, 363, false, 'left');
    text('高入生の組', 472, 581, 15, teal, 85, false, 'left');
    text('高1G組・高1H組・高1I組', 574, 581, 15, ink, 363, false, 'left');
  }

  function marker(x, y, time) {
    oval(x, y + 23, 14, 4, '#263b4279');
    const top = y - 24 + Math.sin(time * 3) * 2;
    rect(x - 9, top - 2, 7, y + 25 - top, ink);
    rect(x - 7, top, 3, y + 21 - top, ivory);
    poly(ink, x - 6, top - 2, x + 31, top + 11, x - 6, top + 27);
    poly('#ff573b', x - 5, top + 1, x + 25, top + 11, x - 5, top + 23);
    oval(x - 6, top - 1, 4, 4, gold);
    oval(x + 4, top + 11, 4, 4, ivory);
  }

  function draw(ctx, { year = 1, selected = year, time = 0, practiced = [], stage = null } = {}) {
    flag = goal(year, stage);
    g = ctx;
    g.save();
    campus(selected, stage);
    floorPlan(year, selected, practiced);
    if (flag) marker(flag.x, flag.y, time);
    g.restore();
  }

  globalThis.JohokuCampus = { draw, hit, site, label, tag };
})();
