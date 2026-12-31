// Street landmarks. The local origin is the centre of the threshold at pavement level.
(() => {
  'use strict';
  const ink = '#142b3e', paper = '#fdf7e5', gold = '#f1bc57', red = '#b94637';
  const teal = '#217676', slate = '#375165', blue = '#265784';
  let g;

  // Streets and school grounds stamp hundreds of the same soft shadows.
  // WebKit can otherwise redo the color conversion for every rectangle.
  const glows = new Map();
  function drawGlow(ctx, x, y, rx, ry, color) {
    let tile = glows.get(color);
    if (!tile) {
      tile = ctx.canvas.ownerDocument.createElement('canvas');
      tile.width = tile.height = 128;
      const brush = tile.getContext('2d');
      const fade = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
      fade.addColorStop(0, color);
      fade.addColorStop(1, color.slice(0, 7) + '00');
      brush.fillStyle = fade;
      brush.fillRect(0, 0, 128, 128);
      glows.set(color, tile);
    }
    ctx.drawImage(tile, x - rx, y - ry, 2 * rx, 2 * ry);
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

  function line(color, weight, ...points) {
    path(points);
    g.strokeStyle = color;
    g.lineWidth = weight;
    g.stroke();
  }

  function poly(color, ...points) {
    path(points);
    g.fillStyle = color;
    g.fill();
  }

  function oval(x, y, rx, ry, color) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }

  function label(str, x, y, size, width, color, serif = false) {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 ' + size + 'px ' + (serif
      ? '"Hiragino Mincho ProN","Yu Mincho",serif'
      : '"Hiragino Kaku Gothic ProN","Yu Gothic",Arial,sans-serif');
    g.fillStyle = color;
    g.fillText(str, x, y, width);
  }

  function windows(x, y, n, w, h, tint) {
    const glass = tint || wash(y, y + h, '#3e6780', '#80bac4', '#dce3cb');
    box(x - 2, y - 2, n * w + 4, h + 6, '#817975');
    box(x, y, n * w, h, slate);
    for (let i = 0; i < n; i++) {
      const px = x + i * w;
      box(px + 1.6, y + 2.2, w - 3, h - 4, glass);
      const dx = (w - 3) * 0.33;
      poly('#fffcf343', px + 2, y + h - 2, px + 2 + dx, y + 3,
        px + 2 + dx * 1.7, y + 3, px + 2 + dx * 0.7, y + h - 2);
      box(px, y, 1, h, '#e6f0d6');
    }
    box(x - 3, y + h, n * w + 6, 2, paper);
  }

  // Warm masonry, a shallow visible side wall and the roof coping.
  function building(w, h, depth, wall, side, roof) {
    poly(ink, 2, depth, depth + 6, 1, w - 2, 1, w - 2, h - depth, w - depth - 6, h, 2, h);
    poly(side, w - depth - 6, depth, w - 4, 4, w - 4, h - depth - 1, w - depth - 6, h - 2);
    box(4, depth + 2, w - depth - 10, h - depth - 4, wall);
    poly(roof, 4, depth + 2, depth + 6, 3, w - 4, 3, w - depth - 6, depth + 2);
    poly('#ffffff58', 10, depth, depth + 7, 5, w - 9, 5, w - depth - 7, depth);
    line(ink, 2, 2, depth + 7, w - depth - 5, depth + 7, w - 3, 7);
    line(paper, 2.4, 4, depth + 2, w - depth - 7, depth + 2);
    box(4, depth + 8, w - depth - 10, 4, '#3b33422e');
  }

  // Six blocks across each of the three old station nameplates. Keep the
  // coarse shapes stable while the camera moves, in both renderers.
  const stationInk=[
    '002200002300002421002310102200344443',
    '021112142443342230253342332223231333',
    '121431343231232432143224342452221323'
  ];
  const tileColor=['','#cfcfc8','#989fa6','#5a616d','#303b4f','#18263b'];
  // Six small clusters of pale lettering on the blue reading strip.
  const kanaInk='141 221 014 243 132 221'+'244 332 342 324 221 212'+'214 123 021 131 302 332';
  const kanaColor=['','#597290','#889eb0','#b9c7cb','#f0e4c8'];
  function stationMosaic(i,paint){
    const kana=i==='kana',width=kana?23:6;
    const blocks=kana?kanaInk:stationInk[i],palette=kana?kanaColor:tileColor;
    for(let n=0;n<blocks.length;n++){
      const color=palette[blocks[n]];
      if(color)paint(n%width,Math.floor(n/width),color);
    }
  }
  // A single 20 × 6 imprint for tickets and signs, centred on the old label.
  function stationName(paint){
    for(let i=0;i<3;i++)stationMosaic(i,(u,v,color)=>paint(7*i+u-10,v-3,color));
  }
  function stationPrint(ctx,x,y,cell){
    stationName((u,v,color)=>{
      ctx.fillStyle=color;
      ctx.fillRect(x+u*cell,y+v*cell,cell+.08,cell+.08);
    });
  }
  function stationPanel(w,x,y,z,cell){
    stationName((u,v,color)=>{
      const a=x+u*cell,b=z-v*cell;
      w.quad([a,y,b-cell],[a+cell,y,b-cell],[a+cell,y,b],[a,y,b],color);
    });
  }
  function station() {
    g.translate(-170, -180);
    building(340, 180, 22, wash(24, 180, '#f9ecce', '#d6c2a9'), '#887b78', '#658598');
    for (let x = 16; x < 310; x += 23) line('#435f7154', 1.4, x, 21, x + 20, 5);
    for (let x = 11; x < 311; x += 13) box(x, 34, 0.7, 142, '#674b3922');
    for (let y = 39; y < 174; y += 7) box(5, y, 306, 0.6, '#674b3920');
    poly('#304252', 318, 48, 332, 37, 332, 76, 318, 88);
    poly('#7197a2', 320, 50, 330, 42, 330, 73, 320, 82);
    line('#ad9d88', 2.5, 323, 87, 323, 157);
    box(5, 162, 306, 15, '#99877a');
    box(5, 162, 306, 2, '#ede3cc');
    box(52, 31, 17, 147, '#83796f');
    box(54, 33, 12, 145, wash(33, 178, '#7e7675', '#293e4a'));
    box(70, 34, 188, 144, '#f2e0c4');
    windows(81, 38, 6, 28, 25);
    windows(269, 39, 2, 16, 25);
    box(79, 40, 171, 3, '#1225403e');

    // The stairs recede into the dim ticket hall. The tactile path reaches the pavement.
    box(85, 95, 170, 84, ink);
    poly('#6f6960', 87, 98, 122, 110, 122, 142, 87, 178);
    poly('#3d4a53', 253, 98, 219, 110, 219, 142, 253, 178);
    poly('#455160', 85, 95, 255, 95, 218, 117, 123, 117);
    for (let i = 0; i < 4; i++) {
      line('#c2e7ed', 2.4, 106 + i * 42, 104, 131 + i * 26, 114);
    }
    box(122, 118, 97, 24, wash(118, 142, ink, '#62868b'));
    for (const x of [129, 149, 185, 205]) {
      box(x, 128, 6, 12, '#263949');
      box(x, 128, 6, 2, '#7ee3ce');
    }
    for (let i = 0; i < 9; i++) {
      const x = 120 - i * 4, y = 137 + i * 4.5;
      box(x, y, 2 * (170 - x), 4.6, i < 4 ? '#67717c' : '#8b8b86');
      box(x, y, 2 * (170 - x), 1.7, i < 4 ? '#a6aca2' : '#dad7ba');
      for (const sign of [-1, 1]) box(165 + sign * (38 + i * 3), y, 10, 1.7, gold);
    }
    for (const sign of [-1, 0, 1]) {
      const a = 170 + sign * 49, b = 170 + sign * 79;
      line('#122d41', 3, a, 136, a, 124, b, 162, b, 175);
      line('#e2d7bc', 1.8, a - 0.8, 133, a - 0.8, 123, b - 1, 161, b - 1, 174);
    }
    box(87, 176, 166, 4, '#e5a940');
    for (let x = 90; x < 253; x += 5) box(x, 177, 2, 1.5, '#ffdb7a');
    // Each character is a separate raised sign, as on the old south entrance.
    box(65, 70, 212, 40, '#62453e68');
    box(60, 67, 215, 37, ink);
    for (const [i, name] of ['上', '板', '橋', '駅', '南口'].entries()) {
      const x = 62 + i * 40, w = i === 4 ? 51 : 38;
      box(x, 69, w, 31, paper);
      box(x, 95, w, 7, blue);
      if(i<3)stationMosaic(i,(u,v,color)=>box(x+8+u*3.7,71+v*3.8,3.8,3.9,color));
      else label(name, x + w / 2, 82.5, i === 4 ? 19 : 23, w - 4, ink);
    }
    stationMosaic('kana',(u,v,color)=>box(103.6+u*1.6,96.2+v*1.6,1.7,1.7,color));
    label('STATION', 201, 98.8, 6.2, 32, paper);
    label('SOUTH', 247, 98.8, 6.2, 36, paper);
    // Clock, route diagram and the red sign of the chemist by the stairs.
    oval(30, 62, 19, 19, '#6c655e79');
    oval(28, 60, 19, 19, ink);
    oval(28, 60, 16.5, 16.5, '#fff5cd');
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      oval(28 + Math.cos(a) * 14, 60 + Math.sin(a) * 14, i % 3 ? 0.8 : 1.3, i % 3 ? 0.8 : 1.3, ink);
    }
    line(ink, 2.2, 21, 64, 28, 60, 37, 53);
    oval(28, 60, 1.6, 1.6, red);
    box(9, 91, 37, 65, slate);
    box(11, 94, 33, 59, paper);
    box(11, 93, 33, 12, teal);
    label('東武東上線', 27, 99.5, 6.5, 31, paper);
    for (let i = 0; i < 3; i++) {
      line([red, blue, teal][i], 1.8, 14 + 5 * i, 111, 14 + 5 * i, 120 + 5 * i, 40, 120 + 5 * i);
    }
    for (let y = 133; y < 149; y += 4) box(14, y, 25, 1.2, '#8ea499');
    box(54, 130, 29, 25, blue);
    label('↖', 61, 139, 12, 12, paper);
    box(68, 133, 12, 12, paper);
    label('↕', 74, 139, 11, 10, blue);
    label('エレベーター', 68, 150, 5, 27, paper);
    box(261, 114, 43, 63, ink);
    box(263, 116, 39, 55, wash(116, 171, '#674050', '#f6bd6a'));
    for (let y = 137; y < 170; y += 10) {
      for (let x = 266; x < 301; x += 7) box(x, y, 5, 7, [paper, red, gold][(x + y) % 3]);
      box(263, y + 7, 39, 2, '#613c3d');
    }
    box(257, 111, 29, 27, ink);
    box(259, 113, 25, 23, red);
    label('薬', 271.5, 124.5, 17, 22, paper);
  }

  function magic() {
    g.translate(-155, -190);
    building(310, 190, 21, wash(22, 190, '#fff9e4', '#d5d6c9'), '#83858e', '#8aa0aa');
    for (let x = 10; x < 281; x += 6) box(x, 29, 0.65, 158, '#6a68764b');
    for (let y = 36; y < 188; y += 14) box(5, y, 277, 0.75, '#6a687644');
    windows(61, 34, 7, 30, 30, wash(36, 61, '#473956', '#886579', '#ebae84'));
    box(58, 110, 205, 79, '#211e38');
    box(62, 122, 193, 64, wash(122, 186, '#382348', '#593059', '#1c2542'));
    poly('#674467', 62, 186, 96, 158, 220, 158, 256, 186);
    for (let i = 0; i < 3; i++) {
      const y = 163 + i * 8;
      box(103, y, 108, 1, '#e1a5af56');
    }
    // Two rows of original cabinets under the lights.
    for (const x of [79, 105, 185, 211]) {
      const c = x % 3 ? '#eb718d' : '#6af3d8';
      box(x, 124, 22, 56, ink);
      box(x + 2, 126, 18, 6, c);
      box(x + 3, 135, 16, 13, '#774674');
      box(x + 5, 137, 12, 9, '#352852');
      box(x + 8, 139, 6, 3, gold);
      box(x + 7, 144, 7, 1, c);
      box(x + 1, 151, 20, 4, '#e5c5b6');
      line(ink, 1, x + 7, 149, x + 7, 152);
      oval(x + 7, 149, 1.6, 1.6, red);
      box(x + 3, 157, 16, 17, '#654463');
      box(x + 5, 158, 3, 4, gold);
      oval(x + 10, 178, 9, 2.7, '#b84756');
    }
    for (const x of [61, 202]) {
      box(x, 119, 52, 67, '#53cddd27');
      poly('#9ae2d941', x + 6, 170, x + 30, 122, x + 42, 122, x + 18, 170);
      for (const dx of [0, 49]) box(x + dx, 121, 2.7, 64, '#92949e');
      box(x, 152, 52, 3, '#a9b6bf');
    }
    box(59, 186, 202, 3, '#d58f89');
    // A ribbed corner entrance with rows of incandescent lamps.
    function marquee(y, h, color) {
      g.beginPath();
      g.moveTo(32, y);
      g.quadraticCurveTo(150, y + 16, 283, y);
      g.lineTo(283, y + h);
      g.quadraticCurveTo(150, y + h + 16, 32, y + h);
      g.fillStyle = color;
      g.fill();
    }
    marquee(53, 68, '#30253a');
    marquee(50, 58, ink);
    marquee(52, 53, wash(52, 114, '#ffe46b', '#ffcf38', '#f5ab37'));
    for (let i = 0; i < 24; i++) {
      const x = 39 + i * 10.3, y = 110 + 8 * (1 - ((x - 157) / 125) ** 2);
      for (const dy of [0, 6]) {
        oval(x, y + dy, 4, 3.3, '#c56a24');
        oval(x, y + dy, 2.4, 2.2, i % 3 ? '#fff7ad' : '#fffbe0');
      }
    }
    label('アミューズメントスペース', 160, 70, 11.5, 205, '#483441');
    for (let i = 0; i < 5; i++) {
      const x = 157 + (i - 2) * 39;
      label('MAGIC'[i], x, 94 - (i - 2) ** 2 * 0.85, 34, 35, '#171d2c');
    }
    poly('#30253a', 283, 50, 303, 37, 303, 106, 283, 121);
    poly('#c3843c', 283, 52, 302, 39, 302, 92, 283, 105);
    for (let i = 0; i < 6; i++) oval(286 + i * 3, 111 - 2.3 * i, 1.8, 2.6, gold);
    box(6, 43, 34, 73, ink);
    box(8, 45, 30, 69, '#e25b57');
    // A pixel star for the blade sign.
    for (const [row, dots] of ['000010000','000111000','111111111','011111110','001111100','011101110','010000010'].entries()) {
      for (let i = 0; i < 9; i++) if (dots[i] === '1') box(9.5 + i * 3, 56 + row * 3, 3, 3, '#fff181');
    }
    label('GAME', 23, 87, 10, 28, paper);
    label('マジック', 23, 103, 9, 28, paper);
    box(10, 131, 39, 35, ink);
    box(10, 131, 39, 3, '#e55a66');
    label('1F', 29, 142, 11, 30, gold);
    label('Arcade', 29, 157, 10, 35, paper);
    box(264, 136, 18, 46, ink);
    box(266, 138, 14, 42, '#8465a8');
    for (let i = 0; i < 3; i++) label('メダル'[i], 273, 146 + i * 13, 11, 11, paper);
  }

  function vending(x, y, color) {
    box(x, y, 26, 45, ink);
    box(x + 1.5, y + 1.5, 23, 41, color);
    box(x + 3, y + 4, 20, 19, '#ebf5dd');
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 5; i++) {
        const px = x + 4 + i * 3.9, py = y + 5 + j * 9;
        box(px, py, 2.7, 5, [red, teal, '#f4b646', blue][(i + j) % 4]);
        box(px, py + 2.3, 2.7, 1, paper);
        box(px, py + 6, 2.7, 1.5, '#693f40');
      }
    }
    box(x + 15, y + 25, 8, 6, slate);
    box(x + 17, y + 26, 4, 1.6, '#6eeaca');
    box(x + 4, y + 35, 18, 5, '#213544');
    box(x + 4, y + 35, 18, 1.6, '#7a8f95');
  }

  function store() {
    g.translate(-90, -145);
    building(180, 145, 15, wash(15, 144, '#f0c6b2', '#d59f89'), '#a07566', '#d6d4b8');
    line(slate, 1.5, 17, 11, 17, -8, 152, -8, 173, -16, 173, 1);
    for (let x = 21; x < 153; x += 6) box(x, -7, 1, 15, '#849492');
    windows(81, 31, 2, 15, 24);
    windows(125, 31, 2, 13, 24);
    for (const x of [78, 122]) {
      box(x, 47, 34, 1.5, slate);
      for (let i = 0; i < 7; i++) box(x + 1 + 5 * i, 47, 1, 9, ink);
    }
    // Outside stair and blue-green balcony on the corner.
    for (let i = 0; i < 14; i++) line(slate, 2, -4 + i * 4, 77 - i * 6, 9 + i * 4, 77 - i * 6);
    for (const x of [-4, 9]) line('#224555', 3, x, 77, x + 55, -6);
    poly('#4f959c', 13, 42, 26, 35, 70, 35, 70, 57, 26, 57, 13, 64);
    box(27, 36, 43, 18, '#83c5c6');
    for (let x = 27; x < 71; x += 14) box(x, 36, 1.6, 20, '#456d78');
    line(slate, 1.8, 13, 42, 26, 35, 70, 35);
    box(13, 80, 144, 62, '#715a54');
    for (let y = 90; y < 141; y += 3) {
      box(16, y, 139, 2.1, '#e2cbae');
      box(16, y + 2.1, 139, 1, '#ab967e');
    }
    box(63, 88, 53, 55, '#4c3838');
    box(66, 93, 47, 45, wash(93, 138, '#435865', '#919b93'));
    poly('#d6fff33a', 68, 134, 90, 95, 99, 95, 78, 134);
    box(88, 93, 3, 45, '#523c36');
    box(66, 119, 47, 3, '#58453e');
    box(83, 111, 2, 8, gold);
    poly('#40354b48', 15, 85, 149, 85, 157, 104, 29, 104);
    poly(ink, 5, 82, 21, 60, 164, 60, 169, 90, 5, 90);
    poly(wash(61, 82, '#4aaed2', '#176ba9'), 8, 82, 22, 62, 162, 62, 166, 82);
    for (let i = 0; i < 9; i++) line('#12518586', 1, 23 + i * 17, 62, 10 + i * 19.2, 82);
    box(7, 82, 160, 6, '#165689');
    box(7, 85, 160, 1.3, '#75c3d4');
    vending(10, 99, '#d83e35');
    vending(128, 100, '#edf0de');
  }

  // Projecting signs above the narrow south-exit shopping lane.
  function karaoke() {
    g.translate(-110, -177);
    building(220, 177, 17, '#e8c597', '#946b51', '#ada799');
    box(14, 31, 169, 78, '#9a703c');
    windows(21, 36, 6, 26, 62, wash(36, 98, '#373e59', '#526981', '#b49067'));
    for (const x of [22, 79, 137]) {
      box(x, 51, 31, 45, '#9f3327');
      box(x + 2, 53, 27, 41, red);
      label('♪', x + 16, 73, 26, 24, paper);
      box(x + 5, 87, 21, 3, gold);
    }
    box(8, 104, 181, 26, '#f6edd2');
    box(9, 125, 179, 4, '#be4238');
    label('カラオケ', 78, 115, 17, 101, red);
    label('2F', 143, 115, 16, 35, blue);
    windows(17, 134, 5, 24, 36);
    box(145, 135, 36, 40, slate);
    for (let i = 0; i < 7; i++) box(146, 152 + i * 3, 34, 2, '#adaba1');
    for (const y of [18, 70, 123]) line(ink, 3, 191, y, 229, y);
    box(199, 6, 31, 139, ink);
    box(201, 8, 27, 79, '#fff4d9');
    box(201, 9, 27, 14, '#385d91');
    label('2F', 214, 17, 12, 22, paper);
    for (let i = 0; i < 4; i++) label('カラオケ'[i], 214, 32 + i * 15, 15, 19, red);
    box(201, 88, 27, 55, '#2e416c');
    for (let i = 0; i < 3; i++) label('居酒屋'[i], 214, 98 + i * 17, 15, 17, paper, true);
  }

  // A composite of the external stairs and boarded fences at the second bend.
  function cornerFlats() {
    g.translate(-115, -165);
    building(230, 165, 20, wash(24, 165, '#ede4cc', '#d2c7ad'), '#a48d74', '#827568');
    windows(94, 42, 3, 25, 31);
    windows(115, 109, 3, 23, 32);
    for (const x of [88, 188]) {
      box(x, 30, 5, 132, '#9d9381');
      box(x + 1, 30, 2, 131, paper);
    }
    box(8, 30, 66, 128, '#776457');
    box(27, 78, 40, 75, '#493d35');
    for (let i = 0; i < 11; i++) {
      const x = 3 + i * 5.2;
      box(x, 149 - i * 8, 21, 4, '#392f2b');
      box(x, 149 - i * 8, 21, 1, '#a58b74');
    }
    for (const x of [2, 23]) line('#413532', 3, x, 151, x + 51, 69, x + 51, 32);
    poly('#847468', 2, 35, 68, 31, 68, 73, 2, 89);
    for (let x = 5; x < 67; x += 4) box(x, 36, 2, 52 - x * .23, '#b1a595');
    box(-10, 124, 218, 47, '#725142');
    for (let x = -8; x < 208; x += 5) box(x, 125, 3.5, 44, '#996955');
    for (let y = 154; y < 171; y += 6) box(-10, y, 218, 3.5, '#4c4136');
    for (let x = -10; x < 210; x += 53) box(x, 123, 4, 50, '#5d4c42');
    box(131, 132, 27, 12, paper);
    box(135, 135, 18, 3, red);
    box(135, 140, 10, 1, slate);
  }

  function schoolTurn() {
    g.translate(-117, -223);
    building(234, 223, 18, wash(22, 219, '#aebcc9', '#cfccc7'), '#838d99', '#939ea5');
    for (let x = 6; x < 208; x += 6) box(x, 29, .7, 181, '#69798551');
    for (let y = 30; y < 219; y += 5) box(4, y, 206, .7, '#eff4ec73');
    for (const y of [38, 91]) {
      windows(87, y, 3, 31, 33);
      box(85, y + 26, 98, 3, '#697985');
      for (let x = 89; x < 181; x += 8) box(x, y + 27, 1, 9, slate);
    }
    box(3, 139, 211, 27, '#665d69');
    box(3, 137, 211, 25, paper);
    box(3, 157, 211, 3, '#534788');
    label('歯科', 107, 148, 17, 44, '#534788');
    label('クリニック', 163, 148, 13, 69, '#534788');
    windows(10, 168, 8, 24, 49, wash(168, 219, '#e1d6aa', '#83adc0', '#456678'));
    for (const x of [18, 148, 174]) {
      box(x, 178, 20, 25, '#f7edd4');
      for (let k = 0; k < 3; k++) box(x + 3, 182 + k * 5, 13, 2, k ? '#97a4ab' : '#588ca3');
    }
    box(55, 165, 52, 55, '#f1f3e8');
    windows(58, 168, 2, 23, 49);
    box(59, 190, 44, 3, '#e5ddd0');
    // The tall school sign is legible from the opposite kerb.
    box(21, 26, 49, 126, '#30425869');
    box(16, 21, 49, 126, '#425575');
    box(18, 23, 45, 122, '#fffdfa');
    for (const [x, name] of [[31, 'J北中学校'], [51, 'J北高等学校']]) {
      for (let i = 0; i < name.length; i++) label(name[i], x, 32 + i * 15, 14, 17, '#243e71', true);
    }
    label('入口', 40, 122, 12, 30, red);
    line(red, 3.5, 40, 130, 40, 141);
    line(red, 3.5, 33, 135, 40, 141, 47, 135);
  }

  function gate({ winter = false, framed = false } = {}) {
    g.translate(-240, -115);
    // The school is set back from the gate, leaving the 180-unit entrance clear.
    box(69, 24, 351, 57, '#e2d7b7');
    box(65, 20, 358, 6, '#9b8680');
    box(65, 20, 358, 2, '#fff8dc');
    for (const y of [30, 47]) {
      for (let i = 0; i < 31; i++) {
        const x = 73 + i * 11;
        box(x, y, 9, 10, i % 4 ? '#568799' : '#77a7aa');
        box(x, y, 9, 2, '#284457');
        poly('#dfefce69', x, y + 10, x + 6, y + 2, x + 9, y + 2, x + 3, y + 10);
      }
      box(69, y + 10, 351, 2, paper);
    }
    box(203, 60, 75, 21, slate);
    box(196, 59, 89, 4, paper);
    for (let i = 0; i < 7; i++) box(208 + i * 10, 65, 7, 13, '#83b7b8');
    box(280, 12, 57, 69, '#d7c8ad');
    box(282, 11, 48, 70, '#f7f1d8');
    poly('#584d58', 276, 11, 282, 2, 333, 2, 340, 11);
    box(276, 11, 64, 3, '#9d8b86');
    const crest = g.canvas?.ownerDocument?.getElementById('crest');
    if (crest?.complete && crest.naturalWidth) {
      g.save();
      g.globalCompositeOperation = 'multiply';
      g.drawImage(crest, 294, 18, 24, 24);
      g.restore();
    } else {
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        oval(306 + 5 * Math.sin(a), 30 - 5 * Math.cos(a), 3.9, 3.9, '#546175');
      }
      oval(306, 30, 2.3, 2.3, paper);
    }
    label('J-Poku', 306, 46, 7.5, 43, slate, true);
    poly('#964f42', 370, 38, 459, 11, 480, 11, 480, 93, 370, 83);
    for (let i = 0; i < 5; i++) {
      const x = 376 + i * 21, y = 45 - i * 5;
      box(x, y, 14, 46, '#5b3942');
      box(x, y, 3, 46, '#753a34');
    }
    line('#e6bca0', 3, 371, 39, 459, 12, 478, 12);
    // Narrow, almost bare trees in square planting beds on the paved walk.
    for (const [i, x] of [77, 126, 164, 184, 279, 331, 367, 416].entries()) {
      const y = 80 + (i % 3) * 2.5, h = i === 0 || i === 7 ? 63 : 33 + i % 4 * 5;
      poly('#e4ddc9', x - 6, y - 2, x + 6, y - 2, x + 8, y + 2, x - 8, y + 2);
      poly('#675348', x - 5, y - 1, x + 5, y - 1, x + 6, y + 1, x - 6, y + 1);
      line('#544e49', 1.4, x, y, x - 0.6, y - h * 0.39, x + 0.8, y - h * 0.73, x, y - h);
      for (const sign of [-1, 1]) {
        line('#857565', 0.7, x + sign * 3, y, x, y - h * 0.31);
        for (let j = 0; j < 3; j++) {
          const u = x + sign * (h * 0.17 + 1.2 * Math.sin(i + j));
          const v = y - h * (0.64 + j * 0.17) + 2 * Math.cos(i + j);
          line('#5e564c', 0.85, x, v + 12, u, v + 4, u + sign * 2, v - 4);
          line('#5e564c', 0.65, u, v + 4, u + sign * 5, v + 1);
          if (!winter && (j + i + sign) % 3) {
            oval(u + sign * 2, v - 3, 1.3, 1.1, '#b09864');
            oval(u + sign * 4, v + 1, 1.2, 0.8, '#917a40');
          }
        }
      }
    }
    for (const x of [114, 330]) {
      box(x, 64, 36, 45, '#223944');
      for (let i = 0; i < 6; i++) {
        const k = x + 3 + i * 5.8;
        line('#567a76', 2.3, k, 108, k, 63);
        poly(ink, k - 2.6, 66, k, 59, k + 2.6, 66);
      }
      box(x, 73, 36, 3, '#8bc4b6');
    }
    // Watch house and the two outer walls.
    box(16, 51, 93, 51, '#d3c3a8');
    windows(29, 56, 5, 14, 27);
    poly(ink, 4, 51, 21, 30, 102, 30, 117, 51);
    poly('#355260', 9, 49, 23, 32, 100, 32, 112, 49);
    for (let x = 26; x < 100; x += 8) line('#70808a', 1.4, x, 33, x - 8, 48);
    for (const [x, w] of [[0, 118], [364, 116]]) {
      box(x, 76, w, 37, '#897d72');
      box(x, 74, w, 35, '#f5e9d1');
      box(x, 72, w, 3, paper);
      for (let i = 0; i < 9; i++) {
        oval(x + 8 + i * 12.4, 99, 7.8, 8, '#29635a');
        oval(x + 7 + i * 12.4, 96, 7.1, 4.7, '#80a856');
      }
      box(x, 103, w, 9, '#bcae9b');
      box(x, 103, w, 3, paper);
    }
    for (const x of [107, 348]) {
      box(x, 57, 25, 58, ink);
      box(x + 1, 58, 23, 55, '#b0a48d');
      box(x + 1, 58, 18, 55, paper);
      box(x - 2, 56, 27, 4, '#d7c8b7');
      box(x - 2, 55, 27, 2, '#fffde5');
      box(x + 6, 66, 7, 30, teal);
      for (let i = 0; i < 4; i++) label('J北学園'[i], x + 9.6, 71 + i * 6.5, 6, 6, paper);
    }
    box(361, 59, 119, 27, '#d8cdb8');
    box(361, 59, 119, 22, paper);
    label('J-Poku Gakuen', framed ? 413 : 420, 71, 13, framed ? 92 : 108, '#433449', true);
  }

  function suv({charred,repairing}) {
    g.translate(-60, -74);
    // Three-quarter view, turn-in at the gate.
    oval(16, 57, 9, 10.6, ink);
    oval(111, 32, 8, 14.5, ink);
    oval(112, 32, 5.5, 11, '#354659');
    poly(ink, 1, 58, 1, 40, 14, 32, 24, 13, 29, 10, 76, 1, 105, 6,
      109, 10, 113, 31, 114, 51, 49, 68, 4, 62);
    poly(charred ? '#44362f' : '#fdfaf0', 25, 14, 31, 11.5, 76, 3, 104, 8, 64, 18);
    for (const dx of [0, 7, 14]) {
      line('#c3c8cb', 1.4, 36 + dx, 12 + 0.16 * dx, 74 + dx, 5.3 + 0.16 * dx);
    }
    poly('#e5ebea', 18, 32, 25, 14, 64, 18, 57, 38);
    poly(ink, 18, 32, 26, 15, 61, 19, 56, 37);
    poly(wash(16, 35, '#527486', '#294860'), 21, 31, 27, 17, 59, 20.5, 54, 34.5);
    poly('#b7e2df63', 24, 31, 39, 18, 47, 19, 33, 32);
    line('#bfe5d5', 1, 41, 32, 54, 21);
    poly(charred ? '#1e1d1b' : '#d3dbdb', 50, 47, 58, 37, 63, 18, 105, 8, 108, 11, 111, 45, 50, 60);
    poly(ink, 60, 37, 65, 19.5, 104, 10, 107, 27);
    poly('#3a6173', 63, 34.5, 66, 21, 77, 18.4, 77, 31.5);
    poly('#274459', 80, 31, 80, 18, 92, 15, 93, 28);
    poly('#36576b', 95, 28, 95, 14.5, 103, 12.5, 105, 26);
    line('#9abcba', 1.4, 64, 32, 75, 20);
    line('#83a8b0', 1, 81, 29, 91, 18);
    line(paper, 2.3, 61, 38, 109, 28);
    line('#697a83', 1, 78, 32, 79, 52);
    line('#697a83', 1, 94, 28, 95, 48);
    for (const [x, y] of [[72, 39], [87, 36]]) line(slate, 1.7, x, y, x + 4, y - 1);
    poly(charred ? '#483a34' : '#fdfbe9', 4, 41, 15, 33.5, 56, 38.5, 48, 47);
    poly(charred ? '#302a26' : '#b3c0bf', 5, 43, 49, 48, 49, 63, 5, 58);
    poly(ink, 6, 44, 47, 48, 47, 57, 6, 53);
    for (let i = 0; i < 3; i++) line('#acbec1', 1, 16, 46 + i * 2.5, 36, 48 + i * 2.5);
    for (const [x, y] of [[6, 45], [38, 48.5]]) {
      box(x, y, 8.5, 6.2, '#ffd35c');
      box(x + 1, y, 6.5, 5.6, '#fffbe1');
    }
    line('#86999d', 5, 4, 58, 47, 63, 111, 47);
    line('#edf0df', 1.6, 4, 56, 47, 61, 111, 45);
    box(19, 56, 13, 6, '#fff7d4');
    box(22, 58, 7, 1.6, '#37605b');
    oval(60, 35, 5.2, 3.2, ink);
    oval(60, 34, 4.6, 2.3, paper);
    for (const [x, y] of [[62, 61], [99, 52]]) {
      oval(x, y - 2, 10, 13, '#798e95');
      oval(x, y, 9.4, 12.2, '#111b2d');
      oval(x + 1, y, 6, 8, '#bbc3c0');
      oval(x + 1, y, 4.7, 6.6, '#617984');
      for (let i = 0; i < 5; i++) {
        const a = i * 2 * Math.PI / 5;
        line('#d6d9c9', 1.4, x + 1, y, x + 1 + Math.sin(a) * 5, y - Math.cos(a) * 7);
      }
      oval(x + 1, y, 1.7, 2.2, ink);
    }
    if(charred&&repairing){
      poly(paper,58,39,77,33,78,52,57,58);
      poly(paper,17,32,56,38,50,14,12,8);
      line(gold,1.8,95,15,104,24);
      line(gold,1.8,96,27,103,13);
    }
  }

  const blastAt = .7, blastEnd = 3.2;
  let textures, wreck, repairs;
  // The same seeded turbulence gives the fire, its cooling smoke and the
  // streaks of soot a ragged edge. Generate these three small sprites once.
  function plumes() {
    if (textures) return textures;
    const n = 192, field = new Float32Array(n * n);
    let seed = 781;
    for (let step = 64, weight = 1; step >= 1; step /= 2, weight *= .69) {
      const side = n / step + 1;
      const lattice = Float32Array.from({length:side * side}, () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296 - .5;
      });
      for (let y = 0; y < n; y++) {
        const row = Math.floor(y / step) * side, fy = y % step / step;
        for (let x = 0; x < n; x++) {
          const i = row + Math.floor(x / step), fx = x % step / step;
          const a = lattice[i] * (1 - fx) + lattice[i + 1] * fx;
          const b = lattice[i + side] * (1 - fx) + lattice[i + side + 1] * fx;
          field[x + n*y] += (a * (1 - fy) + b * fy) * weight;
        }
      }
    }
    function sprite(kind) {
      const plate = document.createElement('canvas');
      plate.width = plate.height = n;
      const c = plate.getContext('2d'), image = c.createImageData(n,n), data = image.data;
      for (let i = 0; i < field.length; i++) {
        const x = (i % n) / n - .5, y = Math.floor(i / n) / n - .5;
        const r = Math.hypot(x,y), f = field[i];
        const heat = 1 - 2.8*r + f*.65;
        const alpha = Math.min((.5-r)*15,heat*4);
        const j = i*4;
        if (kind === 'fire') {
          data[j] = 130 + 460*heat;
          data[j+1] = 22 + 269*heat;
          data[j+2] = 9 + 530*Math.max(0,heat-.55);
          data[j+3] = alpha*230;
        } else if (kind === 'smoke') {
          const light = 63 - y*106 - 82*f;
          data[j] = light + 9;
          data[j+1] = light;
          data[j+2] = light - 3;
          data[j+3] = alpha*202;
        } else {
          const rust = Math.max(0, f-.08);
          data[j] = 8 + rust*105;
          data[j+1] = 9 + rust*51;
          data[j+2] = 10 + rust*29;
          data[j+3] = 212 - f*53;
        }
      }
      c.putImageData(image,0,0);
      return plate;
    }
    return textures = {fire:sprite('fire'),smoke:sprite('smoke'),soot:sprite('soot')};
  }

  function drawCar(ctx,x,y,w,h,charred,repairing=false) {
    const car = document.getElementById('suvArt');
    if (!car?.naturalWidth) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(w/120,h/80);
      draw(ctx,'suv',60,74,{charred,repairing});
      ctx.restore();
      return;
    }
    // Keep the original silhouette and chrome detail. The source stays pristine
    // for other saves, and no pixel readback is needed when playing offline.
    if (charred && !wreck) {
      wreck = document.createElement('canvas');
      wreck.width = car.naturalWidth;
      wreck.height = car.naturalHeight;
      const c = wreck.getContext('2d');
      c.drawImage(car,0,0);
      c.globalCompositeOperation = 'source-atop';
      const {soot,smoke} = plumes();
      c.scale(wreck.width/576,wreck.height/384);
      c.drawImage(soot,0,0,576,384);
      c.globalAlpha = .22;
      for (let i=0; i<12; i++) {
        const sx = (i*151)%605, sy=(i*97)%372;
        c.drawImage(smoke,sx-70,sy-99,98+i%6*11,160+i%5*20);
      }
      c.globalAlpha = .27;
      c.fillStyle = c.createPattern(soot,'repeat');
      c.fillRect(0,0,576,384);
      c.globalAlpha = 1;
      c.strokeStyle = '#ffdcaa6a';
      c.lineWidth = 1.3;
      for (const points of [[41,226,147,279,247,229],[285,145,523,54],[271,231,546,136],[141,175,253,222],
        [161,177,202,158,209,165,218,156,274,149],[198,111,202,158,193,164,215,193],
        [171,144,182,148,191,139,202,158,214,156,231,122],[254,218,241,191,228,189,202,158],
        [212,175,221,170,239,183,236,162,265,182],[158,161,190,164,174,177],[235,202,228,189,236,175]]) {
        c.beginPath();
        for (let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
        c.stroke();
      }
    }
    if(charred&&repairing&&!repairs){
      // Refit just the front door from the original artwork, keeping the soot behind it.
      const previous=g;
      repairs=document.createElement('canvas');
      repairs.width=576;repairs.height=384;
      g=repairs.getContext('2d');
      g.drawImage(wreck,0,0,576,384);
      g.save();
      path([265,228,291,143,361,117,376,239,374,272,268,311]);
      g.clip();g.drawImage(car,0,0,576,384);g.restore();
      for(const tape of [[466,101,540,122],[477,149,525,68]]){
        line('#573f22',14,...tape);
        line('#edb744',11,...tape);
      }
      // Dark engine bay, silver ribs and a replacement bonnet held up on its stays.
      poly('#19181a',40,223,140,171,260,224,156,279);
      poly('#494949',79,228,130,198,207,227,155,263);
      for(let i=0;i<5;i++)line('#969999',5,89+i*14,228+i*6,131+i*14,204+i*6);
      for(const [a,b,c,d] of [[57,222,100,72],[171,261,222,121]]){
        line('#222125',6,a,b,c,d);line('#cac4b7',3,a,b,c,d);
      }
      g.lineJoin='round';
      const bonnet=[139,173,86,47,92,42,218,93,225,99,259,222,139,173];
      line('#4d4947',7,...bonnet);
      poly(wash(43,221,'#fdfbf5','#c6c2ba','#aca89e'),...bonnet);
      poly('#8e8b84',145,164,105,67,211,110,245,207);
      for(const brace of [[112,74,238,202],[149,161,209,115]]){
        line('#68645e',12,...brace);line('#d8d3ca',8,...brace);
      }
      line('#fff9e8',5,91,45,218,96,224,101,257,218);
      g=previous;
    }
    ctx.drawImage(!charred?car:repairing?repairs:wreck,x,y,w,h);
  }

  // Open shelves of boxes, bottles and singles for the two shops along Kawagoe-kaido.
  function goods(x, y, columns, rows, sweets) {
    const food = sweets ? ['#e65638', '#fabe34', '#7bd3bc', '#e88094', paper] :
      ['#4991cc', '#fffbd1', '#cf533f', '#649358', '#f1b350'];
    for (let j = 0; j < rows; j++) {
      const py = y + j * 10;
      box(x - 1, py + 7, columns * 6 + 2, 3, sweets ? '#984622' : '#69757e');
      box(x - 1, py + 7, columns * 6 + 2, 1.5, '#ffedb3');
      for (let i = 0; i < columns; i++) {
        const k = i + 2 * j, color = food[k % food.length];
        const h = 4.5 + (k % 3), px = x + i * 6;
        box(px, py + 7 - h, 5, h, color);
        if (k % 2) box(px + 1, py + 5.5 - h, 3, 1.5, color);
        box(px + 0.7, py + 8.7 - h, 3.4, 1, k % 2 ? '#ffeec9' : '#9d5355');
      }
    }
  }

  function sweets() {
    g.translate(-120, -150);
    building(240, 150, 16, '#935839', '#634339', '#8b7374');
    for (let x = 11; x < 215; x += 10) box(x, 24, 2, 122, '#643a32');
    // Tiled roof, timber fascia and a faded enamel shop sign.
    poly(ink, 0, 35, 19, 3, 233, 3, 218, 35);
    for (let i = 0; i < 27; i++) {
      const px = 5 + i * 8;
      line('#4f6877', 7.5, px, 32, px + 16, 6);
      line('#9ba8aa', 1.5, px - 1.6, 30, px + 13, 6);
      oval(px, 34, 4, 3, '#294557');
      oval(px - 0.5, 32.7, 2.8, 1.3, '#718795');
    }
    box(16, 39, 195, 32, '#542c2c');
    box(18, 40, 191, 28, '#ffd891');
    box(20, 42, 187, 24, '#fff1be');
    label('川島商店', 116, 54, 21, 112, '#703027', true);
    for (const x of [39, 188]) {
      oval(x, 54, 10, 10, '#b93c31');
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        oval(x + 4 * Math.sin(a), 54 - 4 * Math.cos(a), 2.8, 2.8, paper);
      }
      oval(x, 54, 2.1, 2.1, gold);
    }
    box(13, 71, 195, 76, wash(71, 147, '#4e2930', '#8f5745', '#583431'));
    box(95, 88, 49, 58, '#432631');
    box(100, 93, 40, 53, wash(92, 147, '#f6b968', '#995443', '#532c36'));
    for (const x of [15, 91, 143, 204]) {
      box(x, 82, 5, 66, '#5c352b');
      box(x, 82, 1.5, 66, '#c98450');
    }
    goods(23, 96, 10, 4, true);
    goods(152, 96, 8, 4, true);
    for (let i = 0; i < 18; i++) {
      const x = 4 + i * 12;
      const c = i % 2 ? '#e45c42' : '#ffedbe';
      poly(c, x, 85, x + 7, 69, x + 19, 69, x + 12, 85);
      box(x, 85, 12, 4, i % 2 ? '#ad3a31' : '#d5a881');
      oval(x + 6, 89, 6, 3.6, i % 2 ? '#ad3a31' : '#d5a881');
    }
    // Paper flags and a row of glass candy jars.
    for (const [x, text] of [[16, '飴玉'], [190, 'ラムネ']]) {
      box(x, 90, 14, 32, '#438e89');
      box(x, 90, 14, 3, '#96d8b2');
      for (let j = 0; j < text.length; j++) label(text[j], x + 7, 98 + j * 9.4, 9, 11, paper);
    }
    box(12, 133, 78, 15, '#a85b31');
    box(12, 133, 78, 3, '#ffbf62');
    for (let i = 0; i < 5; i++) {
      const x = 15 + i * 15;
      box(x, 119, 12, 13, '#d2eca4');
      box(x, 116, 12, 3, red);
      box(x + 1, 124, 10, 7, ['#dc6d45', '#cfa231', '#46a59d'][i % 3]);
      box(x + 2, 120, 2, 8, '#ffffffb8');
    }
    box(147, 131, 62, 17, '#df593d');
    box(146, 128, 64, 4, '#fff4c6');
    label('アイス', 178, 140, 11, 49, paper);
  }

  function lawson() {
    g.translate(-122, -145);
    building(245, 145, 19, '#f9eed7', '#8499a0', '#78949f');
    box(10, 52, 201, 88, ink);
    box(13, 56, 195, 81, wash(56, 137, '#75b2bb', '#fff7cf', '#b0bd9d'));
    for (const x of [16, 84, 152]) box(x, 64, 55, 2.4, '#fffde9');
    // Two glass doors separate the snack aisle from the drinks refrigerator.
    for (const x of [13, 61, 89, 119, 149, 185, 207]) box(x, 59, 3, 78, slate);
    for (const [x, cols] of [[20, 6], [65, 3], [154, 5], [189, 3]]) {
      box(x - 2, 84, cols * 6 + 3, 49, '#3b5258');
      goods(x, 89, cols, 4, false);
    }
    for (const x of [16, 65, 93, 123, 153, 188]) {
      poly('#f9ffff45', x, 134, x + 15, 63, x + 20, 63, x + 4, 134);
    }
    box(14, 104, 195, 3, '#168bcb');
    box(14, 107, 195, 2.5, paper);
    for (const x of [113, 124]) box(x, 99, 2, 14, ink);
    box(23, 72, 30, 26, '#fcc568');
    poly('#8a573c', 27, 94, 36, 77, 41, 77, 50, 94);
    poly(paper, 27, 92, 36, 75, 41, 75, 50, 92);
    box(34, 85, 9, 8, '#23444a');
    box(169, 74, 27, 22, red);
    label('お 弁 当', 182.5, 85, 8.5, 23, paper);
    box(4, 28, 215, 34, '#11548a');
    box(3, 27, 215, 30, '#1686c0');
    for (const y of [29, 53]) box(3, y, 216, 2, 'white');
    poly('#155a8e', 218, 27, 243, 9, 243, 44, 218, 62);
    line('#abcbd0', 1.7, 219, 30, 242, 13);
    line('#abcbd0', 1.7, 219, 54, 242, 37);
    label('ローソン', 114, 42, 21, 129, 'white');
    box(12, 137, 198, 4, '#55717c');
    box(88, 140, 65, 4, paper);
  }

  // In the three story scenes the same entrance is seen from across the street.
  function aura(x, y, radius, color) {
    const glow = g.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, color.slice(0, 7) + '00');
    oval(x, y, radius, radius, glow);
  }

  function bough(side, winter) {
    g.save();
    g.translate(side > 0 ? 0 : 960, side > 0 ? 0 : -17);
    g.scale(side, 1);
    line('#4c4541', 6, -5, 122, 42, 67, 115, 44, 189, 2);
    line('#675c52', 3, 40, 70, 72, 22, 96, -3);
    line('#675c52', 2.8, 93, 52, 142, 46, 197, 60, 231, 43);
    for (let i = 0; i < 6; i++) {
      const x = 59 + i * 22, y = 62 - i * 8;
      line('#625849', 1.8, x, y, x + 9, y - 24, x + 27, y - 38);
      line('#625849', 1.2, x + 10, y - 24, x + 5, y - 44);
      if (!winter) {
        oval(x + 28, y - 37, 3.5, 1.7, '#b4985c');
        oval(x + 5, y - 44, 2.2, 3.7, '#9f8555');
      }
    }
    g.restore();
  }

  function gateBackdrop(arrival, sugar) {
    box(0, 0, 960, 246, sugar ? wash(0, 210, '#47659c', '#a9d6e9', '#ffddbf') :
      wash(0, 180, arrival ? '#99b2c7' : '#91a7bc', '#ccd9e2', '#e5e6dd'));
    for (const [x, y, size] of [[219, 59, 25], [373, 82, 17], [707, 46, 16], [839, 81, 24]]) {
      for (let i = 0; i < 5; i++) {
        const h = size * [0.26, 0.73, 1, 0.53, 0.27][i];
        oval(x + (i - 2) * size * 1.17, y - h / 2, h * 1.4, h, '#ffffffc9');
      }
      oval(x, y + 4, size * 4, size * 0.28, '#fffdf6');
    }
    const sun = arrival ? 291 : 673;
    aura(sun, 37, 176, '#fcf9e580');

    // The foreshortened brick path starts at the school and opens into a paved forecourt.
    box(0, 175, 960, 425, sugar ? wash(175, 600, '#aec7d3', '#6798ac', '#385774') :
      wash(175, 600, '#cfc0a8', arrival ? '#bfae9e' : '#bdab97', '#938177'));
    for (let x = -920; x < 1900; x += 92) {
      line('#705f682c', 1.4, 480 + (x - 480) * 0.17, 175, x, 600);
    }
    for (let y = 178; y < 600; y += (y - 111) * 0.13) {
      line('#4c4a682e', 1.5, 0, y, 960, y);
      line('#fff5de54', 1.3, 0, y + 1.8, 960, y + 1.8);
    }
    for (const x of [245, 715]) {
      const end = x < 480 ? -120 : 1080;
      line('#9e81786a', 20, x, 208, end, 600);
      line('#fff9d688', 14, x, 208, end, 600);
    }
    poly('#333d5637', 0, 216, 260, 216, 369, 248, 292, 265, 34, 305, 0, 300);
    poly('#30365237', 668, 204, 960, 210, 960, 310, 725, 258);
    g.save();
    g.translate(480, 246);
    g.scale(2.02, 1.6);
    gate({ winter: sugar, framed: true });
    g.restore();
    if (sugar) box(0, 0, 960, 600, wash(0, 320, '#3459982d', '#133b7580', '#16295630'));

    // A curb and cast shadows continue below the lower dialogue box.
    for (const side of [-1, 1]) {
      bough(side, sugar);
      g.save();
      if (side === 1) {
        g.translate(960, 0);
        g.scale(-1, 1);
      }
      poly('#29355321', 0, 254, 191, 345, 289, 349, 188, 359, 241, 429, 143, 359, 0, 303);
      if (!sugar) for (let i = 0; i < 64; i++) {
        const x = i * 61 % 307, y = 316 + (x * 0.32) + Math.cos(i * 5.2) * 44;
        oval(x, y, 18 + i % 6 * 5, 7 + i % 4, '#29345411');
      }
      g.restore();
    }
    box(0, 455, 960, 145, sugar ? '#455975' : '#6f757c');
    box(0, 440, 960, 14, sugar ? '#97adbe' : '#ddbea7');
    box(0, 440, 960, 3, '#ffffe397');
    box(0, 454, 960, 6, '#17233561');
    for (let i = 0; i < 10; i++) line('#57486275', 2, i * 109, 441, i * 109, 453);
    box(0, 493, 960, 9, '#fffae6ab');
    box(0, 464, 960, 136, wash(464, 600, '#101f3700', '#182d468f'));
    for (const x of [49, 848]) {
      box(x, 462, 63, 13, '#415060');
      for (let i = 0; i < 12; i++) line('#838b91', 2, x + 4 + i * 5, 464, x + 3 + i * 5, 473);
    }
    for (let i = 0; i < 34; i++) {
      const x = (i * 337 + i * i * 47) % 961, y = 266 + (i * 109 + i * i * 11) % 336;
      oval(x, y, 1.6 + i % 5, 0.85 + i % 2, sugar ? '#f7fff942' : i % 3 ? '#936c3b94' : '#70543666');
    }
  }

  // Clip reflected faces to the three side windows; the driver's seat stays empty.
  function reflection(arrival, outfit, bald, time, burnt, face, makeover) {
    g.save();
    g.beginPath();
    for (const pane of [[60, 42, 63, 31, 75, 26, 77, 39],
      [79, 38, 77, 25.7, 94, 20, 96, 32], [98, 31, 96, 19.6, 110, 14, 113, 25]]) {
      g.moveTo(pane[0], pane[1]);
      for (let i = 2; i < pane.length; i += 2) g.lineTo(pane[i], pane[i + 1]);
      g.closePath();
    }
    g.clip();
    box(59, 11, 56, 32, wash(11, 43, '#94b6c267', '#35506a8a'));
    g.globalAlpha = burnt ? .65 : .83;
    const faces = arrival ? [[86, 50, 'hero', 0]] :
      [[69, 56, 'student', 1], [86, 50, 'hero', 0], [104, 44, 'student', 3]];
    for (const [x, y, kind, variant] of faces) {
      globalThis.JohokuPeople.draw(g, x, y, {
        kind, height: 29, year:arrival?1:6, variant, outfit, makeover, face:kind==='hero'?face:undefined, bald: kind === 'hero' && bald, t: time
      });
    }
    g.globalAlpha = burnt ? .48 : 1;
    box(59, 11, 56, 32, '#8fe0e820');
    poly('#defbff47', 60, 37, 113, 16, 114, 18, 60, 39);
    for (const x of [66, 80, 100]) line('#dcfffa53', 0.62, x - 6, 44, x + 6, 12);
    g.restore();
  }

  function crystal(x, y, size, color) {
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    if (color) {
      // Kompeito has short, uneven knobs rather than the straight faces of a cube.
      g.beginPath();
      for (let i = 0; i < 22; i++) {
        const a = i * Math.PI / 11, r = i % 2 ? 0.72 : 1 + 0.09 * Math.cos(i * 5);
        g.lineTo(r * Math.cos(a), r * Math.sin(a));
      }
      g.closePath();
      g.fillStyle = color;
      g.fill();
      g.lineWidth = 0.13;
      g.strokeStyle = '#fff9dd';
      g.stroke();
      poly('#77376f52', -0.7, 0.13, -0.14, 0.45, 0.44, 0.15, 0.57, -0.34,
        0.75, 0.16, 0.31, 0.6, -0.17, 0.79);
      oval(-0.29, -0.27, 0.23, 0.18, '#fffaff');
      oval(0.14, -0.51, 0.09, 0.1, '#fff8fc');
    } else {
      poly('#eafffe', -1, -0.5, 0, -1, 1, -0.5, 1, 0.53, 0, 1, -1, 0.53);
      poly('#70cee8', 0, 0, 1, -0.5, 1, 0.52, 0, 1);
      poly('#c5f0f8', -1, -0.5, 0, 0, 0, 1, -1, 0.53);
      line('white', 0.09, 0, 1, -1, 0.53, -1, -0.5, 0, -1, 1, -0.5, 1, 0.53, 0, 1, 0, 0, -1, -0.5);
      line('white', 0.09, 0, 0, 1, -0.5);
      for (let i = 0; i < 7; i++) oval(0.68 * Math.sin(i * 5), 0.1 + Math.cos(i * 7) * 0.37, 0.06, 0.06, 'white');
    }
    g.restore();
  }

  function sugarSpell(time, inFront) {
    const gather = 1 - (time / blastAt) ** 3;
    if (!inFront) {
      aura(473, 230, 320, '#a0faff8f');
      for (const r of [207, 249, 262]) {
        g.beginPath();
        g.ellipse(480, 337, r * gather, r * gather * .26, 0, 0, 2 * Math.PI);
        g.strokeStyle = '#a7ffffa3';
        g.lineWidth = r === 249 ? 5 : 2;
        g.stroke();
      }
    }
    for (let i = 0; i < 14; i++) {
      const a = i * Math.PI / 7 + time * 1.7 + (1-gather)*.9;
      const front = Math.sin(a) > 0;
      if (front !== inFront) continue;
      const x = 480 + Math.cos(a) * (275 + i % 3 * 7) * gather;
      const y = 228 + (Math.sin(a) * 148 - Math.cos(a) * 46 + 12 * Math.sin(i + time * 1.8)) * gather;
      const r = (front ? 12 : 8) + 1.25 * (i * 17 % 6);
      aura(x, y, r * 2.3, '#b5fffcaa');
      crystal(x, y, r);
    }
    if (!inFront) return;
    aura(480,228,(1-gather)*330+1,'#ffffede6');
    for (let i = 0; i < 48; i++) {
      const x = 183 + i * 181 % 595;
      const y = 405 - (i * 173 + time * (16 + i % 9)) % 373;
      const size = (4 + i % 10) * (1 + Math.sin(time * 2.2 + i * 1.4)) * 0.62;
      if (size < 1) continue;
      poly(i % 2 ? '#fff9b3' : '#b5faff', x, y - size, x + size * 0.21, y - 1,
        x + size * 0.8, y, x + 1, y + 1, x, y + size, x - 1, y + 1,
        x - size * 0.8, y, x - size * 0.2, y - 1);
      oval(x, y, size * 0.21, size * 0.22, 'white');
    }
  }

  // The spell is sampled at elapsed time, never stepped by frame count. Flame
  // expands fast, smoke lags and rises, then gravity brings down the candy.
  function explosion(t,front) {
    const length = blastEnd - blastAt;
    if (t >= length) return;
    const {fire,smoke} = plumes();
    const spread = 1 - Math.exp(-8*t);
    g.save();
    if (!front) {
      g.globalAlpha = Math.exp(-3*t);
      aura(480,227,540,'#ff8618ef');
      g.save();
      g.translate(480,341);
      g.scale(1,.26);
      aura(0,0,576,'#ffbb3f');
      g.beginPath();
      g.arc(0,0,90 + 640*spread,0,2*Math.PI);
      g.lineWidth = 4 + 14*spread;
      g.strokeStyle = '#fff6cbb2';
      g.stroke();
      g.restore();
    }
    for (const hot of [false,true]) {
      const sprite = hot ? fire : smoke;
      for (let i=front?0:1; i<34; i+=2) {
        const a = i*2.4, dt = t - (i%7)*.027;
        const life = hot ? .6 + (i%6)*.072 : length - i%8*.08;
        if (dt < 0 || t >= life) continue;
        const s = 1 - Math.exp(-dt*(hot?11:6));
        const offset = 45 + (i*67)%190;
        const x = 480 + offset*Math.cos(a)*s + (hot?0:58*dt);
        const y = 251 + offset*Math.sin(a)*.61*s - (hot?138:94+i%6*18)*dt;
        const size = (164 + i%4*49)*s + (hot?81:dt*57);
        g.save();
        g.translate(x,y);
        g.rotate(a + dt*(i%3-1));
        g.globalAlpha = Math.min(1,(1-t/life)*(hot ? 1.95 : front ? .84 : 1.7));
        g.drawImage(sprite,-size/2,-size/2,size,size);
        g.restore();
      }
    }
    if (front) {
      g.globalAlpha = Math.exp(-4*t);
      g.globalCompositeOperation = 'lighter';
      aura(480,231,397,'#ffb720');
      aura(480,231,250,'#fff2c0');
      for (let i=0;i<144;i++) {
        const dt = t - (i%9)*.024;
        if (dt<=0) continue;
        const a = i*2.4 + Math.sin(i)*.23, speed = 220 + (i*101)%591;
        const vx = Math.cos(a)*speed, vy = Math.sin(a)*speed - 244;
        const x = 480 + 81*Math.sin(i*7) + vx*dt;
        const y = 234 + 67*Math.cos(i*5) + vy*dt + 402*dt*dt;
        if (x < 0 || x > 960 || y < 0 || y > 389 + i%73) continue;
        g.globalAlpha = Math.max(0,1-t/length);
        if (i%8 === 0) {
          g.save();g.translate(x,y);g.rotate(a+t*7);
          g.globalCompositeOperation = 'source-over';
          crystal(0,0,5 + i%7,i%3===0 ? '#ffa135' : null);
          g.restore();
        } else {
          const tail = .036*Math.exp(-1.8*dt);
          line('#ff6f1c80',3,x,y,x-vx*tail,y-(vy+804*dt)*tail);
          line('#ffdf7d',1.25,x,y,x-vx*tail*.68,y-(vy+804*dt)*tail*.68);
        }
      }
    }
    g.restore();
  }

  function rugbyBall(x, y, angle, scale) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(scale, scale);
    oval(0, 0, 12.5, 7.9, '#22364b');
    oval(0, 0, 11.2, 6.4, paper);
    line('#158581', 2.5, -7.3, -4.4, -5.6, -1, -6.8, 4.3);
    line('#158581', 2.5, 7.3, -4.4, 5.6, -1, 6.8, 4.3);
    line(ink, 1.2, -3.5, -0.6, 3.5, -0.6);
    for (const x of [-2, 0, 2]) line(ink, 1, x, -1.8, x, 0.8);
    g.restore();
  }

  function drawGateScene(ctx, { time = 0, sugar = false, charred = false, repairing = false, outfit = 'standard', bald = false, face = 0, makeover = false, arrival = false } = {}) {
    g = ctx;
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const elapsed = time - blastAt;
    const burnt = sugar ? elapsed >= 0 : charred;
    if (sugar && burnt && elapsed < .75) {
      const kick = .054*Math.exp(-6*elapsed);
      g.translate(480+Math.sin(elapsed*51)*kick*130,300+Math.cos(elapsed*63)*kick*78);
      g.scale(1+kick,1+kick);
      g.translate(-480,-300);
    }
    const forecourt=document.getElementById('arrivalArt');
    if(forecourt?.naturalWidth)g.drawImage(forecourt,0,0,960,600);
    else gateBackdrop(arrival, sugar);

    function person(kind, x, y, height, dir, variant = 0, pose, friend) {
      oval(x + height * 0.09, y - 1, height * 0.32, height * 0.066, '#14243e42');
      globalThis.JohokuPeople.draw(g, x, y, {
        kind, height, dir, year:arrival?1:sugar?5:6, variant, outfit, makeover, face:kind==='hero'?face:undefined, bald: kind === 'hero' && bald, t: time,
        pose, friend, coach:arrival&&kind==='teacher'?'turf':'', hasBag: pose !== 'graduate'
      });
      return {kind,x,y,height,variant,year:arrival?1:sugar?5:6};
    }
    if (arrival && !sugar) {
      person('teacher', 718, 270, 85, 2.45, 2, 'whistle');
    } else if (!sugar) {
      // Three separate rows of five keep the new teacher's arithmetic visible.
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 5; col++) {
          const x = 790 + (col - 2) * (46 + row * 4) + (row % 2 ? 25 : 0);
          const y = 236 + row * 37 + Math.abs(2 - col) * 2;
          const height = 45 + row * 14;
          if (row === 2 && col % 2 === 0) {
            const scale = height / 120;
            rugbyBall(x + 18 * scale, y - 43 * scale, col === 2 ? 0.42 : -0.4, scale);
          }
          person('student', x, y, height, col % 2 ? 2.3 : 1.6, row * 5 + (col + 1) % 5);
        }
      }
      person('teacher', 622, 350, 108, 1.12, 2, 'whistle');
    }

    const carX = sugar ? 480 : arrival ? 265 : 204;
    const carY = sugar ? 366 : 363;
    const scale = sugar ? 3.64 : arrival ? 3.15 : 2.82;
    g.save();
    g.translate(carX, carY);
    g.scale(scale, scale);
    g.save();
    g.translate(0,-9);g.rotate(-.25);g.scale(1,.32);
    for (let r=67;r>0;r-=6) oval(0,0,r,r,'#0d08061e');
    g.restore();
    poly('#120f0f75', -55, -13, -16, 6, 16, 1, 68, -19, 51, -26, -36, -21);
    oval(-16,5,10,1.75,'#0c0906a8');
    oval(41,-12,10,1.75,'#0c0906a8');
    if (burnt) {
      g.save();
      g.translate(0,-6);g.rotate(-.21);g.scale(1,.31);
      aura(0,0,91,'#1b0d02ec');
      g.globalCompositeOperation = 'multiply';
      g.globalAlpha = .55;
      const {smoke}=plumes();
      for (let i=0; i<22; i++) {
        const x = Math.cos(i*2.4)*(39+i%23), y = Math.sin(i*2.4)*(31+i%18);
        g.drawImage(smoke,x-23,y-24,56,51);
      }
      g.restore();
    }
    g.restore();
    if (sugar) {
      if (burnt) explosion(elapsed,false);
      else sugarSpell(time,false);
    }
    g.save();
    g.translate(carX, carY);
    g.scale(scale, scale);
    if (sugar && burnt && elapsed < .39) {
      const lift = 139*elapsed*(.39-elapsed);
      g.translate(0,-lift);
      g.rotate(lift*.008);
    }
    drawCar(g,-60,-74,120,80,burnt,repairing&&!sugar);
    g.translate(-60, -74);
    if (!sugar) reflection(arrival, outfit, bald, time, burnt, face, makeover);
    g.restore();

    if (sugar) {
      if (burnt) explosion(elapsed,true);
      else sugarSpell(time,true);
    } else if (arrival) {
      person('hero', 494, 363, 105, 3.04);
    } else {
      // Draw the middle pair first so the outer boys' fingers rest on their shoulders.
      const hero = person('hero', 445, 377, 121, 1.55, 0, 'graduate');
      const yosuke = person('student', 497, 374, 115, 1.6, 1, 'graduate');
      person('student', 397, 366, 123, 1.02, 3, 'graduate', hero);
      person('student', 546, 367, 118, 2.12, 0, 'graduate', yosuke);
    }
    g.restore();
  }

  const art = { station, magic, store, karaoke, cornerFlats, schoolTurn, gate, suv, sweets, lawson };
  function draw(ctx, kind, x, y, opt = {}) {
    if (!Object.hasOwn(art, kind)) return;
    g = ctx;
    g.save();
    g.translate(x, y);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    art[kind](opt);
    g.restore();
  }

  globalThis.JohokuLandmarks = { draw, drawGlow, stationMosaic, stationPrint, stationPanel, drawCar, drawGateScene, blastAt, blastEnd };
})();
