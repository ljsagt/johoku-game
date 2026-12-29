// 城北祭パンフレットの組名と教室順に合わせ、1999年入学時の中学６学級を配置する。
// 上が南門。廊下、階段と中庭は省略図で、配置の異なる階を分けて表示する。
(() => {
  'use strict';

  const ink = '#241d18', gold = '#edc384', teal = '#254a43', red = '#a62f22';
  const ivory = '#fff3d1', paper = '#e8d9b7', muted = '#564836';
  const grades = ['', '中1', '中2', '中3', '高1', '高2', '高3'];
  const advanced = [0, 0, 0, 6, 6, 9, 9];
  const label = (year, n) => grades[year] + 'ABCDEFGHI'[n - 1] + '組';
  const tag = (year, n) => advanced[year] === n ? '選抜クラス' : year === 4 && n >= 7 ? '高入生' : '普通教室';
  const tabs = grades.slice(1).map((_, i) => ({ x: 464 + 78 * i, y: 17, w: 73, h: 53, year: i + 1 }));
  // Coordinates follow the supplied festival overview (south at the top).
  // The navigation map and the outdoor walk share footprints and gates.
  const site = {
    outline: [[12,74],[434,74],[434,556],[255,556],[154,484],[12,444]],
    gates: [[85,75,'南門'],[432,205,'西門'],[304,554,'正門']],
    office: [[222,456],[271,494],[249,526],[200,491]],
    ground: {x:159,y:96,w:261,h:138},
    atrium: {x:239,y:239,w:54,h:30},
    steps: {x:250,y:220,w:32,h:19},
    courts: {
      soccer: {x:178,y:111,w:100,h:65},
      rugby: {x:286,y:111,w:116,h:65},
      handball: {x:221,y:182,w:90,h:38}
    },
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
  // Read only the numbered home rooms from the existing plan, once per room.
  // The other grey names on that plan point to the same doors on shared floors.
  const classrooms = plans.flatMap((plan,year) => (plan || []).filter(r => typeof r.n==='number').map(r => ({
    ...r, year, label:label(year,r.n), tag:tag(year,r.n), wing:year<3?'junior':'senior',
    floor: year<3 ? (r.y<300?2:3) : year<5 ? year-1 : year===5 ? (r.y<350?3:4) : (r.y<430?4:5)
  })));
  const contains = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  let flag = null;

  function goal(year, stage) {
    if (!stage) return null;
    if(stage.spot){
      const point=globalThis.JohokuWalk?.spots.find(s=>s.id===stage.spot);
      if(point)return point;
    }
    switch (stage.kind) {
      case 'dojo': return { x: 66, y: 111 };
      case 'pool': return { x: 218, y: 236 };
      case 'festival': return { x: 266, y: 254 };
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
    if (contains(site.atrium,x,y)||contains(site.steps,x,y)) return { type: 'passage' };
    for(const [court,area] of Object.entries(site.courts)){
      if(contains(area,x,y))return {type:'field',court};
    }
    if(contains(site.ground,x,y))return {type:'field'};
    if (contains(hall, x, y)) return { type: 'hall' };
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

  let g, seed, spread, printed;
  function rand(n = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 * n;
  }
  function gradient(x, y, dx, dy, ...colors) {
    const tint = g.createLinearGradient(x,y,x+dx,y+dy);
    if (!tint) return colors[0];
    colors.forEach((color,i) => tint.addColorStop(i / (colors.length - 1),color));
    return tint;
  }
  function line(color, width, ...points) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.stroke();
  }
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

  // Brass edges and the mica name windows of a pocket school diary.
  function plate(x, y, w, h, dark = false, accent = false) {
    const metal = gradient(x,y,w,h,'#604325','#edcf91','#7b5427','#e0bc79','#6f4922');
    const face = dark ? accent ? ['#883927','#581914','#381413'] : ['#383530','#222223','#161514']
      : accent ? ['#ffe9b3','#e8c27d','#c49656'] : ['#fff2ce','#f1dfbb','#d9b785'];
    function cut(d, c) {
      const l=x+d, r=x+w-d, t=y+d, b=y+h-d;
      poly(c,l+4,t,r-4,t,r,t+4,r,b-4,r-4,b,l+4,b,l,b-4,l,t+4);
    }
    rect(x+3,y+4,w-3,h-1,'#1f130f65');
    cut(0,'#251a14');
    cut(1,metal);
    cut(2,gradient(x,y,0,h,...face));
    line(dark?'#ffedbd46':'#fff9da9b',1,x+6,y+2.5,x+w-6,y+2.5);
  }

  function stud(x,y,r) {
    oval(x+.4,y+.7,r+.7,r+.7,'#29190e');
    oval(x,y,r,r,gradient(x-r,y-r,r*2,r*2,'#fff2c8','#d6ab67','#795028'));
    oval(x-r*.22,y-r*.31,.6,.6,'#fff0b9');
  }

  function paperStock(x,y,w,h) {
    rect(x,y,w,h,gradient(x,y,w,h,'#b38854','#e8d5a8','#f2e5c5','#e1c897','#b78c5e'));
    // Old water marks, fibres and the faint ruled lines of the printed insert.
    for (let i=0;i<370;i++) {
      const px=x+rand(w),py=y+rand(h);
      oval(px,py,rand(32)+6,rand(31)+5,i%2?'#fffbe407':'#73442305');
    }
    for (let py=y+8;py<y+h;py+=7) rect(x,py,w,.5,'#69401c15');
    for (let i=0;i<4700;i++) {
      rect(x+rand(w),y+rand(h),.4+rand(3.5),.2+rand(.8),i%3?'#69382025':'#fff6ce66');
    }
    rect(x,y,15,h,gradient(x,y,15,0,'#341c0e8a','#4c2e1300'));
    rect(x+w-18,y,18,h,gradient(x+w-18,y,18,0,'#42200600','#4220065a'));
  }

  function tree(x, y, s, dry = false) {
    const h=s*1.2;
    poly('#3c2b2573',x-s*.15,y,x+s*.15,y,x+s*1.3,y+s*.7,x+s,y+s*.8);
    oval(x+1,y+1,s*.4,s*.18,'#39271d57');
    line('#402a1c',s*.19,x,y+1,x-s*.1,y-s*.58,x,y-h);
    line('#edc47d',s*.04,x-.8,y,x-s*.15,y-s*.58,x-.6,y-h);
    if (dry) {
      for (let i=0;i<7;i++) {
        const sign=i%2?1:-1;
        const a=y-s*(.15+i*.095), bx=x+sign*s*(.16+rand(.29)), by=a-s*.54;
        const tx=bx+sign*s*(.33+rand(.31)),ty=by-s*rand(.56);
        line('#38271fd7',.95,x,a,bx,by,tx,ty);
        line('#4f2b1ec4',.66,bx,by,bx-sign*s*.15,by-s*.4,bx,by-s*.62);
        line('#37251db2',.53,tx,ty,tx-sign*s*.04,ty-s*.28);
        if (i%2===0) {
          for (let j=0;j<6;j++) oval(tx+rand(4)-2,ty+rand(3)-2,.7+rand(1),.75,j%2?'#ab742f':'#856038');
        }
      }
      return;
    }
    // Small hatching strokes break up the silhouette of the evergreen border.
    oval(x+s*.7,y+s*.1,s*1.03,s*.74,'#39291f59');
    const tint=rand()>.5?['#222821','#353825','#5a5935','#978446']:['#272922','#3f432b','#636638','#999557'];
    for (let i=0;i<43;i++) {
      const a=rand(Math.PI*2),d=Math.sqrt(rand())*s*.77;
      const u=x+Math.cos(a)*d,v=y-s*.66+Math.sin(a)*d*.91;
      const layer=Math.floor(i/11),r=s*(.3+rand(.15))*(1-layer*.22);
      oval(u-layer*.7,v-layer*.7,r,r*.88,tint[layer]);
      line('#2d281e63',.7,u-r,v,u,v-r,u+r*.6,v-r*.9);
      for (let j=0;j<3;j++) {
        const a=u-r+rand(2*r),b=v-r+rand(2*r);
        line(j?'#332d20a3':'#d6b962df',.66,a,b,a-1.1,b+1.25);
      }
    }
  }

  function building(x, y, w, h, roof) {
    const r=x+w,b=y+h;
    poly('#23191752',x+3,y+5,r,y,r+16,y+11,r+16,b+25,x+15,b+25,x,b+11);
    poly('#342c25c4',r-1,y,r+8,y+9,r+8,b+13,r,b+14);
    for (let v=y+10;v<b+10;v+=7) line('#b1977759',1,r,v,r+7,v+6);
    rect(x,b,w,14,gradient(x,b,0,14,'#442a21','#a27050','#7a4d34','#513121'));
    for (let u=x+4;u<r-7;u+=9) {
      rect(u,b+2,6.5,8.4,'#c39565');
      rect(u+.3,b+2,6.1,7.7,gradient(u,b+2,0,8,'#1b1e20','#465056','#232624'));
      rect(u+.6,b+2,5.7,1.2,'#172024');
      rect(u+3,b+2,.6,7,'#9da398');
      rect(u+1,b+5,5.1,.4,'#dee4d1');
    }
    rect(x,y,w,h,'#32291f');
    rect(x+1,y+1,w-2,h-2,roof);
    rect(x+1,y+1,w-2,h-2,gradient(x,y,w,h,'#e4d2a971','#d2bda02c','#302a285b'));
    for (let u=x+4;u<r-4;u+=5) {
      rect(u,y+3,.8,h-6,'#33281978');
      rect(u+.8,y+3,.7,h-6,'#fff0c48c');
    }
    edge(x+3,y+3,w-6,h-6,'#5c4a38',1);
    line('#fedfa6',1.6,x+1,b-1,x+1,y+1,r,y+1);
    line('#dcc29a',.9,x+4,b-4,r-4,b-4,r-4,y+4);
    if (w>40) {
      rect(x+7,y+8,25,8,'#221d1ab8');
      rect(x+5,y+6,24,8,'#bbb5a0');
      for (const u of [9,17,25]) {
        oval(x+u,y+10,3,3,'#414441');
        oval(x+u,y+10,.9,.9,'#a69988');
        line('#e2d2ac9c',.65,x+u-1.6,y+8,x+u+1.6,y+12);
      }
    }
  }

  function titlePlate(name, x, y, w, color = ink) {
    plate(x-w/2,y-13,w,26,true,color===red);
    for (const side of [-1,1]) stud(x+side*(w/2-6),y,1.25);
    text(name,x,y,15,ivory,w-8,true);
  }

  function ground() {
    rect(159,96,261,138,'#503722');
    rect(161,98,257,134,gradient(162,99,189,131,'#71422a','#965f3d','#be8e5c','#b8804b','#89522c'));
    for (let i=0;i<430;i++) {
      oval(170+rand(239),105+rand(115),.7+rand(8),rand(4),i%3?'#58311f12':'#fff3cd10');
    }
    for (let i = 0; i < 650; i++) {
      const x = 164 + (i * 97) % 247, y = 101 + (i * 53) % 128;
      rect(x,y,.7+rand(2),.25+rand(.95), i % 2 ? '#f9dfa257' : '#6c382255');
    }
    for (let x=161;x<415;x+=18) {
      line('#261c1647',1,x,98,x+18,115);
      line('#443f2d',1.2,x,92,x,101);
      line('#453624',1,x,95,x+18,95);
    }
    for (const u of [162,418]) {
      for (let y=106;y<232;y+=18) line('#413d30',1.2,u,y-5,u,y+2);
      line('#383324',1,u,95,u,231);
    }

    // The middle of the stairs is the spectator's viewpoint.
    for(const [id,{x,y,w,h}] of Object.entries(site.courts)){
      const cx=x+w/2,cy=y+h/2;
      edge(x,y,w,h,ivory,1.6);
      line(ivory,1,cx,y,cx,y+h);
      for(const side of [1,-1]){
        const end=side===1?x:x+w;
        if(id==='rugby'){
          line(ivory,1,end+9*side,y,end+9*side,y+h);
          for(let Y=y+4;Y<y+h;Y+=10)rect(end+23*side,Y,1,5,ivory);
          continue;
        }
        if(id==='soccer')edge(end-(side===1?0:15),cy-18,15,36,ivory,1);
        else {
          g.beginPath();g.arc(end,cy,11,-Math.PI/2,Math.PI/2,side===-1);g.stroke();
        }
        const post=side===1?end-6:end;
        rect(post,cy-8,6,16,'#784937');edge(post,cy-8,6,16,ivory,1.5);
        if(id==='handball')for(let j=-7;j<7;j+=5)rect(end-1,cy+j,3,2,red);
      }
      const name={soccer:'サッカー',rugby:'ラグビー',handball:'ハンドボール'}[id];
      const mx=cx+(id==='rugby'?14:0),width=id==='handball'?78:58;
      rect(mx-width/2,cy-10,width,20,'#502e1eeb');
      edge(mx-width/2,cy-10,width,20,'#ffdda7',.85);
      text(name,mx,cy,12,ivory,width-5);
    }
    plate(318,182,91,36);
    text('土のグラウンド',363,200,13,ink,84);
  }

  function campus(selected, stage) {
    g.save();
    g.beginPath();
    g.rect(0,0,445,600);
    g.clip();
    paperStock(0,0,445,600);
    // The historic plan is drawn with the south gate up.
    for (let x=-152;x<260;x+=4) line('#49341647',.8,x,600,x+195,405);
    rect(0,54,448,21,'#665a49');
    rect(0,63,448,1,'#dac48d');
    poly('#36271d',...site.outline.flat());
    poly('#817247',15,77,431,77,431,553,257,553,156,482,15,442);
    poly(gradient(40,90,360,403,'#d0b478','#b89a69','#d3b68a','#ae8052'),25,89,422,89,422,540,257,540,157,472,25,431);
    poly('#615545',0,457,148,500,248,570,448,570,448,593,242,593,139,521,0,478);
    line('#ddc98e',1.1,0,467,143,509,245,581,448,581);
    line('#31271a',1,0,457,148,500,248,570,448,570);
    line('#f8e3aa',1.5,0,479,139,522,242,594,448,594);
    for (let i=0;i<2200;i++) {
      const x=rand(444), y=83+rand(515);
      rect(x,y,rand(3),rand(1.3),i%3?'#2f1b1434':'#fce7b349');
    }
    // Brick entrance court with twin drainage grates and the white 4x4.
    rect(267,385,69,177,'#835436');
    for (let j=0;j<31;j++) {
      for (let i=0;i<6;i++) {
        const x=269+i*11, y=386+j*5.5;
        rect(x,y,10.5,5,['#ae7850','#9c6746','#b87e53','#ad7552'][Math.floor(rand(4))]);
        rect(x,y,10.5,.7,'#f9d49680');
      }
    }
    for (const x of [282,324]) {
      rect(x,388,2.5,159,'#5f4836');
      rect(x,388,1,159,'#d7ab65');
    }
    for (let i=0;i<41;i++) {
      const x=266+rand(67), y=408+rand(127);
      line(i%3?'#5f372298':'#f8c76a',.9,x,y,x+rand(3)-1.5,y+1.3);
    }
    poly('#2a1c178c',275,504,294,504,303,514,303,524,284,524,275,517);
    rect(273,505,23,12,'#241f1c');
    rect(274,501,21,13,'#ede1c7');
    rect(277,502,4,10,'#484741');
    rect(289,502,4,10,'#484741');
    rect(277,503,4,1,'#8b968c');
    rect(280,502,10,10,gradient(281,502,0,10,'#fff6d4','#adaca4','#ddd6c2'));
    rect(282,512,5,1.5,'#212427');
    rect(293,504,3,8,'#342f2b');
    for (const x of [278,290]) {
      oval(x,515,2.7,2.7,'#211e1a');
      oval(x,515,1,1,'#c2b497');
    }
    line('#523a26',1.6,282,407,282,419);
    oval(282,406,5,5,'#48321f');
    oval(282,406,3.9,3.9,'#f3d5a1');
    line('#30231e',.9,282,403,282,406,284,406);
    rect(65,68,40,35,'#e1cc9e');
    for (let i = 0; i < 14; i++) tree(16 + i * 31, 85, 9 + i % 4, i % 4 === 1);
    for (let i = 0; i < 16; i++) {
      const y = 100 + i * 24;
      if (i < 14) tree(14,y,12+i%3,i%4===2);
      tree(434,y,11+i%5,i%3===1);
    }
    ground();
    const dojo = site.buildings.budo;
    building(dojo.x,dojo.y,dojo.w,dojo.h-15,'#70767c');
    plate(budo.x,budo.y,budo.w,budo.h);
    text('武道館',61,162,16,ink,65);
    text('柔道・剣道',61,180,11,teal,66);
    for (const [x,y,w,h] of site.tennis) {
      rect(x+2,y+3,w,h,'#392d21a6');
      rect(x,y,w,h,gradient(x,y,w,h,'#40472c','#677143','#454a30'));
      edge(x,y,w,h,'#3c3324',1.5);
      edge(x+5,y+5,w-10,h-10,ivory);
      if (w>h) {
        edge(x+19,y+8,w-38,h-16,'#eddfbd');
        rect(x+w/2+2,y+5,2,h-5,'#1b201ab3');
        rect(x+w/2,y+1,2,h-2,ivory);
        rect(x+7,y+h/2,w-14,1,ivory);
      } else {
        edge(x+8,y+23,w-16,h-46,'#eddfbd');
        rect(x+2,y+h/2+2,w-2,2,'#1b201ab3');
        rect(x+1,y+h/2,w-2,2,ivory);
        rect(x+w/2,y+7,1,h-14,ivory);
      }
    }
    for (const x of [38,105,141]) tree(x,226,11,true);
    for(const [x,y,w,h] of site.bridges) {
      rect(x,y,w,h,'#6d5644');
      rect(x+1,y+1,w-2,h-7,gradient(x,y,0,h,'#827160','#d4c4a5','#706150'));
      for(let a=x+4;a<x+w-4;a+=6)rect(a,y+h-6,4,4,ink);
    }
    const {common,arts,archery} = site.buildings;
    building(arts.x,arts.y,arts.w,arts.h-14,'#aa8c73');
    building(common.x,common.y,common.w,common.h-14,'#71868f');
    if (stage?.kind==='pool') titlePlate('共通棟・プール',186,258,102);
    else titlePlate('共通棟',191,258,75);
    for (const wing of wings) {
      const {x,y,w,h,year}=wing;
      const middle=year===1;
      const center=x+w/2, active=middle===(selected<3);
      building(x,y,w,h-14,middle?'#788381':'#879194');
      rect(x+16,y+17,w-32,h-43,'#302a24');
      rect(x+18,y+22,w-39,h-52,middle?'#6d6b43':'#ab8663');
      poly('#291f1e5b',x+18,y+22,x+w-21,y+22,x+w-21,y+32,x+30,y+32,x+30,y+h-30,x+18,y+h-30);
      if(!middle){
        for(let v=y+25;v<y+h-30;v+=6)rect(x+19,v,w-41,.8,'#442c222b');
        oval(center,y+46,18,12,'#4e382682');
        oval(center,y+44,18,12,'#ddc59d');
        oval(center,y+44,14,9,'#8b6a42');
        tree(center,y+39,13,true);
      }
      if (active) {
        edge(x-1,y-1,w+2,h+1,'#5a3318',3.5);
        edge(x-1,y-1,w+2,h+1,'#ffd687',1.8);
      }
      const half = middle ? 43 : 51;
      plate(center-half,298,2*half,51,false,active);
      text(middle?'中学棟':'高校棟',center,315,20,ink,77,true);
      text(middle?'中１・中２':'中３〜高３',center,336,12,ink,75);
    }
    building(hall.x,hall.y,hall.w,hall.h-14,'#a2644e');
    plate(341,459,65,37);
    text('講堂',374,477,17,ink,56);
    const {steps,atrium}=site;
    for(let n=0;n<8;n++)rect(steps.x,steps.y+n*2.4,steps.w,2.5,n%2?'#887761':'#d2c6af');
    rect(atrium.x,atrium.y,atrium.w,atrium.h,'#244c5f');
    if(stage?.kind==='festival')titlePlate('吹き抜け・城北祭',343,261,119,red);
    else {
      text('吹き抜け',266,255,12,ivory,48);
    }
    poly('#706c47',31,380,110,395,102,458,26,439);
    for(let y=393;y<=436;y+=13){
      oval(33,y,4,4,ink);
      oval(33,y,3,3,ivory);
      oval(33,y,1.4,1.4,red);
      line('#fff6cc76',.8,38,y,107,y+15);
    }
    building(archery.x,archery.y,archery.w,archery.h-14,'#89604f');
    titlePlate('弓道場',80,416,65);
    poly('#35251d8c',205,499,224,470,279,504,258,537);
    poly('#784130',...site.office.flat());
    poly(gradient(216,469,45,40,'#84725e','#b7a388','#6e5a49'),224,460,267,494,248,519,205,490);
    for(let i=0;i<8;i++)line('#dfcca199',1,222+5*i,461+4*i,205+5*i,489+3.8*i);
    titlePlate('管理棟',235,490,65);
    for (const x of [235,245]) {
      rect(x-4,464,8,6,'#2b1f1b74');
      rect(x-4,462,8,6,'#ac8760');
      oval(x,462,3.4,3.5,'#3b462e');
      oval(x-1,461,2.3,2,'#797948');
    }
    for(const [x,y] of [[143,388],[140,456],[183,454],[327,529],[413,540]])tree(x,y,10,true);
    for(let i=0;i<4;i++){
      const y=423+i*24;
      rect(271,y,10,10,'#f9e3bd');
      rect(272,y+1,8,8,'#735e4b');
      tree(275,y+4,8,true);
    }
    for(const {x,y,w,h,name,floor} of services) {
      plate(x,y,w,h);
      for (const side of [-1,1]) line('#946531',.8,x+w*.5+side*11,y+13,x+w*.5+side*20,y+13);
      text(floor,x+w/2,y+13,11,teal,w-7);
      text(name,x+w/2,y+31,16,ink,w-6);
    }
    for(const [x,y,name] of site.gates){
      const left = name==='西門' ? x-39 : x;
      if(name==='西門')rect(x-11,y-16,21,32,'#e4c99b');
      else {
        rect(x-40,y-10,80,17,'#30231b');
        for (const side of [-1,1]) {
          rect(x+side*38-4,y-13,8,22,gradient(x,y-13,0,22,'#f6e8c4','#c5aa81','#a88b68'));
          rect(x+side*38-5,y-13,10,3,ink);
        }
      }
      titlePlate(name,left,y,name==='西門'?54:64);
    }
    rect(0,0,445,52,gradient(0,0,0,52,'#363331','#1c1d1e','#151313'));
    rect(0,50,445,3,gradient(0,50,445,0,'#683e1a','#e9c98e','#875830','#d3ae69'));
    edge(5,5,434,41,'#cba86b78');
    text('城北学園　校内図',22,26,24,ivory,228,true,'left');
    oval(251,20,11.5,11.5,'#b48a4e');
    oval(251,20,10.5,10.5,'#211d1b');
    poly('#bc9358',251,7,254,18,268,20,254,22,251,34,248,22,234,20,248,18);
    poly('#f5dba1',251,7,251,20,248,18);
    poly('#ec603c',251,34,248,22,251,20,254,22);
    stud(251,20,2.1);
    text('北',251,39,11,ivory,15,true);
    if(stage){
      pennant(290,15,.64,0);
      text('物語の行き先',373,27,15,ivory,108);
    }
    g.restore();
  }

  function floorBand(y, h) {
    rect(468,y+3,472,h,'#38221132');
    rect(465,y,472,h,'#c796585d');
    // Ruled architectural elevations with register marks at the four corners.
    for (let x=475;x<936;x+=9) rect(x,y+2,.6,h-3,'#73542b35');
    for (let py=y+11;py<y+h;py+=9) rect(466,py,470,.6,'#73542b35');
    edge(465,y,472,h,'#584129',1.4);
    edge(467,y+2,468,h-4,'#fff4cf85');
    for (const x of [465,937]) for (const v of [y,y+h]) {
      rect(x-5,v,10,.7,'#633f21');
      rect(x,v-4,.7,8,'#633f21');
    }
  }

  function stairs(x, y) {
    rect(x,y,51,19,'#eee0be');
    edge(x,y,51,19,'#6a4d31');
    for (let n=1;n<9;n++) {
      rect(x+5.65*n,y+1,2.6,17,'#85613d50');
      rect(x+5.65*n,y+1,.75,17,'#6e5030');
    }
    line('#38251e',1,x+9,y+9,x+43,y+9);
    poly('#412c20',x+42,y+9,x+34,y+5,x+34,y+13);
  }

  function garden(year) {
    for (const [x,y,w,h] of gardens[year]) {
      const junior=year<3;
      rect(x,y,w,h,'#61482e');
      rect(x+2,y+2,w-4,h-4,junior?'#999361bd':'#af8b67d1');
      poly('#39291847',x+2,y+2,x+w-2,y+2,x+w-2,y+9,x+12,y+9,x+12,y+h-2,x+2,y+h-2);
      for(let i=0;i<w*h/80;i++)rect(x+2+rand(w-6),y+rand(h),2,.6,'#eddaaea4');
      if(junior) {
        for(let i=0;i<3;i++){
          const left=x+12+i*14;
          rect(left+2,y+13,13,24,'#38281587');
          rect(left,y+10,13,24,i===2?'#34454a':ivory);
          rect(left+2,y+13,9,7,'#93503b');
          for(let j=1;j<4;j++)rect(left+1,y+17+j*4,11,.7,'#322317a3');
          rect(left+3,y+29,7,3,ink);
        }
        tree(x+w-23,y+25,13,true);
      }else{
        for(let v=y+8;v<y+h;v+=7) {
          rect(x+3,v,w-6,.7,'#5e362e4d');
          for(let i=x+8+(v%2)*7;i<x+w-6;i+=15)rect(i,v-6,.6,6,'#5e362e4d');
        }
        oval(x+31,y+h*.61,22,14,'#463529a8');
        oval(x+31,y+h*.61-2,22,14,paper);
        oval(x+31,y+h*.61-2,18,12,'#806137');
        tree(x+31,y+h*.61-9,17,true);
        for(const dx of [x+12,x+w-36]){
          rect(dx+3,y+h-14,24,6,'#45241371');
          rect(dx,y+h-16,24,6,'#6a4539');
          for(let i=0;i<3;i++)rect(dx,y+h-16+i*2,24,.8,'#d3ad66');
        }
      }
      const mid=x+w/2, top=y+h/2+(year===3||year===4?10:0);
      plate(mid-42,top-16,84,32);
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
      rect(475,450,339,54,'#fff4d766');
      edge(475,450,339,54,'#68482891');
      text(junior ? '事務室' : '会議室', junior ? 555 : 711, 478, 16, muted, 105);
      if(junior) text('校務センター',710,478,16,muted,142);
      else {
        plate(canteen.x,canteen.y,canteen.w,canteen.h);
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
      plate(computer.x,computer.y,computer.w,computer.h);
      text('ＰＣルーム',756,495,17,teal,96);
    }
  }

  function classroom(room, year, practiced) {
    const { x, y, w, h, n } = room;
    const cx = x + w / 2, cy = y + h / 2;
    if (typeof n !== 'number') {
      rect(x,y,w,h,'#c7b590e6');
      edge(x,y,w,h,'#746046');
      for(let px=x+3;px<x+w-5;px+=4)line('#55432f54',.7,px,y+4,px+3,y+1);
      line('#fff5d56e',1,x+1,y+h-1,x+w-1,y+h-1);
      text(n, cx, cy, n.length > 4 ? 14 : 15, muted, w - 10);
      return;
    }
    const type = tag(year, n), name = label(year, n);
    const special = type === '選抜クラス', highEntry = type === '高入生';
    const done = practiced.includes(name);
    const rim=special?'#82431f':highEntry?teal:ink;
    const face=special?['#ffe592','#f6ce76','#d49a4f']:highEntry?['#ecf0d6','#c0cab0','#9eaf92']:['#fff5d7','#f9edcd','#e4ca9d'];
    rect(x+2,y+2,w,h,'#41261275');
    rect(x,y,w,h,gradient(x,y,0,h,...face));
    edge(x,y,w,h,rim,1.8);
    edge(x+2,y+2,w-4,h-4,'#7c592c7a',.9);
    rect(x+3,y+2,w-6,2,special?red:highEntry?teal:'#b59768');
    rect(x+w/2-6,y+h-1,12,1.5,ivory);
    line(rim,.9,x+w/2-6,y+h+1,x+w/2-6,y+h-3,x+w/2+6,y+h-3,x+w/2+6,y+h+1);
    // Leave room for the stamp without relying on WebKit to condense a Japanese label.
    text(name, cx - (done ? 9 : 0), cy + (special || highEntry ? -6 : 1), done ? 16 : 18, ink, w - (done ? 27 : 8), true);
    if (special || highEntry) text(special ? '選抜' : '高入生', cx, cy + 12, 13, special ? '#8e431c' : '#175959', 60);
    if (done) {
      const sx=x+w-12, sy=y+13;
      oval(sx,sy,10.4,10.4,red);
      oval(sx,sy,9.1,9.1,'#ffebc5');
      oval(sx,sy,8.1,8.1,red);
      text('済',sx,sy,12,ivory,16);
    }
  }

  function floorPlan(year, selected, practiced, target) {
    paperStock(445,0,515,600);
    rect(450,0,510,77,gradient(450,0,0,77,'#17171b','#363231','#191711'));
    rect(451,76,509,3,gradient(450,0,450,0,'#aa8247','#f9d591','#c9a060','#7e5429'));
    edge(457,85,491,507,'#74491c8c');
    edge(459,87,487,503,'#81512861',.7);
    for (const t of tabs) {
      const active = t.year === selected;
      plate(t.x,t.y,t.w,t.h,active,active);
      text(grades[t.year],t.x+t.w/2,t.y+28,21,active?ivory:ink,62,true);
      if (active) {
        rect(t.x+10,t.y+t.h-9,t.w-20,1,gold);
        poly(gold,t.x+32,t.y+t.h-8,t.x+37,t.y+t.h-11,t.x+42,t.y+t.h-8,t.x+37,t.y+t.h-5);
      }
      if (t.year===year) {
        poly('#31171182',t.x+28,7,t.x+48,7,t.x+48,26,t.x+38,21,t.x+28,26);
        poly(gradient(t.x+26,0,20,0,'#832217','#d74d35','#852116'),t.x+26,0,t.x+46,0,t.x+46,24,t.x+36,19,t.x+26,24);
        line('#edbc7b',.7,t.x+28,1,t.x+28,21,t.x+36,17,t.x+44,21,t.x+44,1);
        stud(t.x+36,10,2.8);
      }
    }
    const wing = selected < 3 ? '中学棟' : '高校棟';
    const completed = plans[selected].filter(r => typeof r.n === 'number' && practiced.includes(label(selected, r.n))).length;
    text(wing + '　' + grades[selected] + 'の教室', 470, 106, 24, ink, 268, true, 'left');
    text('練習済み　' + completed + ' / ' + (selected < 4 ? 6 : 9), 932, 108, 16, teal, 157, false, 'right');
    diagram(selected);
    for (const room of plans[selected]) classroom(room, selected, practiced);
    const room = target && classrooms.find(r=>r.label===target && r.year===selected);
    if(room) {
      edge(room.x-1,room.y-1,room.w+2,room.h+2,red,3);
      poly(red,room.x,room.y,room.x+17,room.y,room.x,room.y+17);
      stud(room.x+4,room.y+4,2);
    }
    rect(467,539,470,1,'#694322a8');
    rect(466,540,470,1,'#fdf6d6ba');
    rect(563,546,1,38,'#75492480');
    rect(471,568,459,.8,'#93633372');
    text('選抜クラス', 472, 556, 15, '#8d461e', 85, false, 'left');
    text('中3F組・高1F組・高2I組・高3I組', 574, 556, 15, ink, 363, false, 'left');
    text('高入生の組', 472, 581, 15, teal, 85, false, 'left');
    text('高1G組・高1H組・高1I組', 574, 581, 15, ink, 363, false, 'left');
    // The spine is visible on both sides of the mobile page break at x=445.
    rect(437,0,18,600,gradient(437,0,18,0,'#32180800','#3f261667','#271912','#201a17','#3e291ccc','#51331d00'));
    rect(442,0,8,600,gradient(442,0,8,0,'#34220e','#ebb977','#8d5e31','#312415','#6a461e'));
    for (let y=32;y<600;y+=66) {
      rect(440,y-7,12,14,'#20160d');
      rect(441,y-6,10,12,gradient(441,y-6,10,0,'#774a23','#f3cf8b','#936029','#50301c'));
      for(let j=-4;j<=4;j+=4)rect(441,y+j,10,.9,'#462712');
    }
  }

  function pennant(x,y,scale,wave,post=44) {
    g.save();
    g.translate(x,y);
    g.scale(scale,scale);
    rect(-2.7,0,5.4,post,'#241810');
    rect(-1.6,0,3.2,post-1,gradient(-1.6,0,3.2,0,'#bb7a3e','#ffe7ac','#9e5d27'));
    const tip=31+wave;
    poly('#3e160f',1,0,tip+2,6,tip-6,14,tip+3,23,1,19);
    poly(gradient(0,2,tip,3,'#ab281c','#e73e23','#952114','#f8522d'),1,1,tip,6,tip-8,14,tip,22,1,18);
    poly('#ff76488f',2,2,tip-6,6,11,8,2,16);
    line('#ffcf79',.9,1,1,tip,6,tip-8,14,tip,22,1,18);
    stud(0,0,3.6);
    g.restore();
  }

  function marker(x, y, time, pool) {
    const wave=Math.sin(time*3);
    // The pool pin fits between the field entrance and the common wing label.
    const base=y+(pool?4:20), post=pool?24:44;
    oval(x+1,base+1,18,5,'#221614a4');
    oval(x-5,base,10,4,'#382717');
    oval(x-5,base-1,8,3,'#e9b86e');
    pennant(x-5,base-post+wave,1,2.4*wave,post);
  }

  function print(ctx, year, selected, practiced, stage) {
    g = ctx;
    seed = 1998;
    g.save();
    campus(selected, stage);
    floorPlan(year, selected, practiced, stage?.room);
    g.restore();
  }

  function draw(ctx, { year = 1, selected = year, time = 0, practiced = [], stage = null } = {}) {
    flag = goal(year, stage);
    // Only the pennant moves. Keep one high-resolution spread for the full map
    // and for the two enlarged pages, including after a viewport rotation.
    const doc=ctx.canvas?.ownerDocument;
    if (doc) {
      const key=[year,selected,!!stage,stage?.kind,stage?.room,stage?.spot,...practiced].join('/');
      if (!spread) {
        spread=doc.createElement('canvas');
        spread.width=1920;
        spread.height=1200;
        spread.getContext('2d').scale(2,2);
      }
      if (key!==printed) {
        print(spread.getContext('2d'),year,selected,practiced,stage);
        printed=key;
      }
      ctx.drawImage(spread,0,0,960,600);
    } else print(ctx,year,selected,practiced,stage);
    if (flag) {
      g=ctx;
      g.save();
      marker(flag.x,flag.y,time,stage.kind==='pool');
      g.restore();
    }
  }

  globalThis.JohokuCampus = { draw, hit, site, label, tag, classrooms };
})();
