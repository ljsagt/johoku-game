// Non-interactive school scenes. The lower third may be covered by the dialogue.
(() => {
  'use strict';
  const ink = '#142b3e', paper = '#fff8dc', gold = '#efbe5d';
  let g, backdrop, lastKind, lastCrest, seed;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function box(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function wash(y, bottom, ...colors) {
    const gradient = g.createLinearGradient(0, y, 0, bottom);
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
    box(0, 0, 960, 600, wash(0, 270, '#746e55', '#ada879', '#9c6842', '#84523c'));
    for (let x = 0; x < 960; x += 20) {
      box(x, 0, 1, 265, '#201b302b');
      box(x + 1, 0, 1, 261, '#f8df9526');
    }
    for (const side of [-1, 1]) {
      g.save();
      if (side > 0) { g.translate(960, 0); g.scale(-1, 1); }
      poly('#cfc5a4', 0, 0, 113, 0, 113, 242, 0, 318);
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
      for (const y of [97, 117, 137]) oval(94, y, 7.6, 8.3, '#36424c');
      g.restore();
    }
    if (crest) {
      // Screening the inverted, tinted source removes its white background.
      g.save();
      g.filter = 'invert(1) sepia(1) saturate(3) brightness(1.35)';
      g.globalCompositeOperation = 'screen';
      g.drawImage(crest, 449, -1, 62, 62);
      g.restore();
    } else {
      oval(480, 30, 25, 21, '#534e37');
      writing('城北', 480, 31, 15, 40, gold, true);
    }
    box(115, 60, 730, 188, '#433333');
    box(124, 65, 712, 168, '#281f2b');
    // Back curtains, with deeper burgundy velvet in the wings and a woven border.
    for (let i = 0; i < 44; i++) {
      const x = 128 + i * 16;
      const wing = i < 7 || i >= 37;
      box(x, 69, 15, 156, wing ? '#741e31' : '#462231');
      box(x + 2, 70, 6, 155, wing ? '#9a2b40' : '#532632');
      box(x + 3, 70, 2, 155, wing ? '#bf4d51' : '#622d38');
      box(x + 12, 70, 4, 155, wing ? '#4b1a2b' : '#321e2d');
      if (wing) box(x, 216, 16, 4, '#bd863e');
    }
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
    poly('#b47749', 131, 225, 829, 225, 853, 251, 107, 251);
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
    box(318, 102, 324, 114, wash(102, 216, '#c2dfe1', '#ecf0de', '#cde2d9'));
    box(306, 93, 348, 7, '#b3afa5');
    box(307, 93, 346, 2, paper);
    writing('学年集会', 480, 143, 36, 274, ink, true);
    line('#577582', 1.6, 389, 169, 571, 169);
    writing('本日の予定　手短に', 480, 190, 19, 265, '#284658');
    oval(252, 237, 45, 5, '#301d286e');
    box(219, 188, 61, 48, '#512d24');
    box(222, 189, 55, 46, '#936139');
    box(226, 196, 47, 34, '#754126');
    box(215, 184, 69, 7, '#452727');
    box(215, 184, 69, 3, '#d6a360');
    box(216, 233, 67, 5, '#603628');
    line(ink, 2.7, 243, 184, 243, 169, 254, 163);
    line('#363841', 5, 253, 164, 261, 164);
    oval(262, 164, 3, 3, '#7f8889');
    poly(wash(0, 160, '#fffbd800', '#fffbd814'), 176, 0, 207, 0, 352, 236, 186, 236);
    poly(wash(0, 160, '#fffbd800', '#fffbd814'), 754, 0, 783, 0, 776, 236, 607, 236);
  }

  function listener(x, y, scale, summer = false, classroom = false) {
    g.save();
    g.translate(x, y + rand() * 4);
    g.scale(scale, scale);
    const dark = ['#1b2839', '#202838', '#273445', '#1b2332'][Math.floor(rand() * 4)];
    const style = Math.floor(rand() * 5), tilt = rand() * 4 - 2;
    poly('#101c2b', -17, 38, -15, 16, -8, 11, 8, 11, 15, 16, 17, 38);
    poly(summer ? '#f8f6e9' : dark, -15, 36, -13, 16, -6, 13, 7, 13, 13, 16, 14, 36);
    line(summer ? '#ffffff' : '#485368', 1.7, -13, 23, -12, 17, -7, 15);
    line(summer ? '#a0b4bd' : ink, 1.4, -8, 20, 0, 22, 8, 20);
    if (summer) {
      poly('#c7d1d0', 8, 33, 10, 19, 13, 17, 14, 35, -13, 36, -12, 31);
      line('#a0aeb7', 1, -6, 14, 0, 16, 7, 14);
    }
    line('#e4e2cf', 1.6, -6, 12, 0, 13, 6, 12);
    g.translate(tilt, 0);
    if (classroom) {
      g.translate(0, 2);
      g.rotate(tilt * 0.09);
      g.scale(0.87, 0.88);
    }
    oval(0, 3, 8.3, 8.5, '#e19b70');
    for (const sign of [-1, 1]) oval(sign * 10, 3, 1.8, 2.5, '#edb180');
    oval(0, -1, 10.8, style === 0 ? 10 : 11.7, '#101a2a');
    oval(-1, -2, 9.3, 9.6, style === 0 ? '#374153' : dark);
    if (style > 1) poly('#162131', -9, -4, -12, -9, -5, -8, 0, -14, 2, -10, 9, -12, 8, -6);
    if (style % 2) poly('#0f1d2d', -8, 4, 9, 4, 7, 9, 4, 7, 3, 10, -2, 8, -6, 10);
    line('#556073', 1.8, -7, -5, -4, -7, style, -8);
    if (style === 4) line('#a5adba', 1, -11, -1, -8, 1);
    g.restore();
  }

  function hall(crest) {
    stage(crest);
    box(0, 271, 960, 329, wash(270, 600, '#ab7a54', '#71503d', '#392f32'));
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
        box(x, y - 1, w, 12 * scale, '#e0c16d');
        box(x, y - 1, w, 3, '#fff0aa');
        for (let col = 0; col < count; col++) {
          const px = x + (col + 0.5) * step;
          if (rand() < 0.5) box(px - 17 * scale, y + 2, 11 * scale, 6 * scale, paper);
          listener(px, y + 1, scale);
          const back = y + scale * 31;
          box(px - 14 * scale, back, 28 * scale, scale * 11, '#142b31');
          box(px - 13 * scale, back + 1, 26 * scale, 6 * scale, '#436056');
          line('#7a917c', 1.4, px - 11 * scale, back + 2, px + 10 * scale, back + 2);
        }
      }
    }
  }

  const spines = [paper, '#476b86', '#cc6050', '#849d69', '#e0aa58', '#e6ded2',
    '#549f9e', '#83504a', '#d2d7c8', '#a4b4c9', '#413f51'];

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
        u += b;
      }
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
    box(0, 0, 960, 600, wash(0, 262, '#d5d5c9', '#faf6df', '#c7b594'));
    box(0, 201, 960, 399, wash(201, 600, '#808e5b', '#b1bd71', '#909d60'));
    // A strip of blue carpet marks the window carrels.
    poly('#678992', 686, 214, 960, 230, 960, 600, 774, 600);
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
    poly('#bfd9db', 720, 113, 960, 27, 960, 328, 720, 219);
    for (let i = 0; i < 48; i++) {
      const x = 730 + rand() * 240, y = 179 + rand() * 29;
      oval(x, y, 15, 22 * rand(), i % 2 ? '#96b27c' : '#acc78d');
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
    for (const x of [777, 879]) {
      poly('#ffffce2d', x, 218, x + 65, 233, x - 110, 490, x - 227, 475);
    }
  }

  // A reader leaning over a workbook, seen from the end of a shared desk.
  function reader(x, sign, variant) {
    g.save();
    g.translate(x, 0);
    g.scale(sign, 1);
    const skin = '#f0bc8d', hair = variant % 3 ? '#1b293c' : '#2a3140';
    const uniform = variant === 2;
    const shirt = uniform ? '#233650' : '#f9f4e5';
    const shaded = uniform ? ink : '#acbdc3';
    box(-22, -45, 40, 54, '#354950');
    box(-20, -44, 36, 51, '#58776c');
    poly(ink, -19, 1, -19, -28, -13, -43, 2, -48, 20, -35, 23, 1);
    poly(shaded, -17, 0, -17, -26, -11, -41, 4, -45, 18, -34, 21, 0);
    poly(shirt, -9, -1, -11, -38, 3, -44, 16, -33, 18, -1);
    poly(shaded, -10, -41, 12, -42, 12, -29, 5, -32, -1, -29);
    if (!uniform) {
      poly('#fffef5', -8, -43, 1, -43, 6, -35, 0, -31);
      line('#a2aeb3', 1.2, 6, -31, 8, -2);
      line('#c7c8bb', 1.2, -14, -6, -4, -3, 1, -4);
    }
    for (let j = 0; j < 4; j++) oval(6 + j * 0.6, -27 + j * 6.2, 1.3, 1.3, uniform ? gold : '#8799a3');
    g.save();
    g.translate(5 + variant * 1.4, -55 + (variant % 2 ? 2 : -2));
    g.rotate(0.25 + variant * 0.08);
    oval(0, 0, 18.8, 18, ink);
    oval(2, 1, 16.4, 15.8, skin);
    oval(9, 8, 3.3, 1.7, '#d7855f');
    oval(-1, -9, 18.7, 12.6, hair);
    poly(hair, -17, -7, 17, -10, 21, -4, 16, -5, 17, 1, 8, -3, 4, 0,
      1, -4, -5, 4, -6, 10, -10, 7, -12, 13, -17, 9);
    if (variant % 2 === 0) poly(hair, -17, -10, -22, -15, -14, -16, -9, -25, -3, -19, 4, -23, 12, -16);
    line('#475b74', 3, -15, -10, -8, -16, 0, -17);
    if (variant % 2 === 1) {
      oval(9, 5, 6.7, 5.3, ink);
      oval(9, 5, 5.1, 3.7, '#fbdfb4');
      line(ink, 1.6, -5, 1, 4, 4, 16, 4, 18, 3);
    }
    line(ink, 2.1, 7, 5, 10, 6);
    line('#9d5844', 1.4, 6, 12, 10, 12);
    oval(-8, 5, 4, 4.5, skin);
    g.restore();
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
    const edge = uniform ? ink : '#97aab4', sleeve = uniform ? '#253b52' : '#fcf9e9';
    const hand = -9 + variant * 3, grip = 14 + variant * 2;
    for (const side of [-1, 1]) {
      const x = side * 13, end = side * (side > 0 ? 25 : 28);
      const height = side > 0 ? 2 + variant : 8 + variant;
      const reach = side > 0 ? 19 - variant : hand;
      line(edge, 15, x, -30, end, height);
      line(sleeve, 12, x, -30, end, height - 1);
      line(edge, 1.4, end - 5, height - 3, end + 4, height - 4);
      line('#c28163', 10, end, height + 2, reach, grip + 1);
      line('#f1be90', 8, end, height + 1, reach, grip);
      if (uniform) line(sleeve, 11, end, height, end * 0.34 + reach * 0.66, grip - 2);
    }
    line(ink, 2.8, hand - 8, grip - 14, hand + 5, grip + 6);
    line('#e5b852', 2.2, hand - 7, grip - 13, hand - 5, grip - 10);
    oval(hand, grip, 4, 3, '#ffd8ab');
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
    oval(width / 2, 90, width * 0.57, 17, '#23373254');
    for (const px of [0, width - 11]) {
      box(px, 14, 12, 80, '#673921');
      box(px + 1, 23, 8, 71, '#ae6539');
    }
    box(3, 40, width - 6, 41, '#884c2e');
    box(6, 52, width - 12, 29, '#a5623e');
    if (carrels) box(-3, -38, width + 6, 41, '#a6633a');
    students.forEach((v, i) => reader(i * 108 + 54, i % 2 ? -1 : 1, v));
    box(-9, 40, width + 18, 10, '#693c2b');
    box(-9, 41, width + 18, 6, '#b87140');
    poly(wash(0, 43, '#d28a48', '#edaf67'), 0, 0, width, 0, width + 9, 43, -9, 43);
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
      poly('#bb7744', x + 9, -54, x + 11, 0, x - 11, 43, x - 11, 3);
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
        oval(col + 8, row + 14, 5, 5, j % 2 ? '#f6c377' : '#486571');
        line('#dce9e8', 1.2, col, row + 15, col, row + 29, col + 16, row + 29);
      }
      line('#dadfdc', 2.3, -35, top + 21, -15, top + 26, 15, top + 26, 35, top + 21);
    }
    oval(0, -194, 40, 10.8, '#89979d');
    oval(0, -197, 40, 10.3, '#fffef0');
    g.restore();
  }

  function library() {
    readingRoom();
    desk(393, 248, 0.67, [0, 1, 2]);
    desk(734, 273, 0.86, [1, 0], true);
    desk(184, 343, 1.09, [0, 3, 2]);
    rack(141, 397, 0.84);
    rack(65, 430, 0.96);
    desk(733, 410, 1.12, [0, 1], true);
    // A freestanding stack, looking past the magazines to the seats by the windows.
    bookcase(564, 346, 530, 710, 346, 530, 5);
    box(634, 346, 6, 184, '#b47544');
    box(635, 346, 2, 184, '#e5ac6f');
    poly('#643c32', 572, 347, 590, 312, 683, 312, 695, 347);
    poly('#fff5d5', 591, 315, 681, 315, 692, 346, 580, 346);
    writing('静かに', 636, 332, 20, 89, '#a54530');
    rack(754, 616, 1.03);
    rack(864, 666, 1.18);
    // The nearest reader has his back to us, with baskets of books across the table.
    poly(wash(484, 600, '#bf7442', '#edac70'), 62, 493, 475, 493, 526, 600, 10, 600);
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
    line(ink, 4.5, 305, 516, 290, 558);
    oval(299, 544, 11, 10, '#f9c699');
    line('#a4b0b1', 32, 271, 590, 313, 572, 306, 558);
    line('#fff9ed', 27, 271, 590, 311, 571, 306, 558);
    poly('#aebabc', 168, 600, 182, 567, 217, 552, 260, 552, 285, 563, 298, 600);
    poly('#fff9ed', 173, 600, 186, 569, 219, 554, 258, 554, 284, 566, 294, 600);
    line('#bdc6c6', 3, 210, 567, 241, 573, 265, 568);
    oval(237, 539, 34, 26, '#d89f78');
    oval(237, 526, 36, 36, ink);
    poly('#152439', 204, 530, 194, 501, 212, 502, 217, 486, 230, 492, 244, 484, 270, 499, 272, 535, 261, 561, 251, 556, 238, 564, 215, 556);
    line('#374b60', 6, 212, 510, 225, 500, 238, 500);
  }

  function parquet() {
    box(0, 277, 960, 323, wash(277, 600, '#a86638', '#ebb96c', '#da9653', '#e8b864'));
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
        for (let j = 0; j < 3; j++) {
          const offset = rand() * 10;
          line('#783f242b', 0.8, px(offset,a), y, px(offset,b), end);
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
        oval(x + dy * 0.11, y + dy, (0.23 + rand()) * width, 1.15, '#f2f9ff66');
      }
    }
  }

  function gymWalls() {
    for (const side of [-1, 1]) {
      const width = side === 1 ? 562 : 398;
      const x = t => 398 + side * width * t;
      const high = t => 161 - t * (side === 1 ? 91 : 61);
      const low = t => 280 + 25 * t;
      poly(wash(96, 295, '#5b3c2d', '#99663e', '#6c4028'), x(0), 155, x(1), high(1), x(1), low(1), x(0), low(0));
      for (let i = 0; i < 24; i++) {
        const t = i / 24;
        line('#422b2854', 1.3, x(0), high(0) * (1 - t) + low(0) * t, x(1), high(1) * (1 - t) + low(1) * t);
      }
      const count = side === 1 ? 6 : 4;
      for (let i = 0; i < count; i++) {
        const a = Math.pow(i / count, 1.38), b = Math.pow((i + 1) / count, 1.38);
        const left = x(a) + side * 5, right = x(b) - side * 5;
        const top = t => side === 1 ? 192 - t * 54 : 210 - t * 14;
        const bottom = t => 244 + t * 2;
        line('#4f3930', 7, x(a), high(a), x(a), low(a));
        line('#d5a66b', 2, x(a) + 3, high(a), x(a) + 3, low(a));
        poly('#19393b', left, top(a), right, top(b), right, bottom(b), left, bottom(a));
        for (let k = 0; k < 9; k++) {
          const t = a + (b - a) * k / 9, col = left + (right - left) * k / 9;
          box(col, top(t), 2.8, bottom(t) - top(t), '#31514c');
        }
        line('#ebcc9d', 2, left, top(a), right, top(b));
        if (side === 1) {
          const h1 = 13 + a * 16, h2 = 13 + b * 16;
          poly('#354951', left, top(a), right, top(b), right, top(b) + h2, left, top(a) + h1);
          for (const v of [0.5, 1]) line('#e2e7d0', 2, left, top(a) + h1 * v, right, top(b) + h2 * v);
          for (let k = 0; k <= 3; k++) {
            const t = a + (b - a) * k / 3, col = left + (right - left) * k / 3;
            box(col - 1.3, top(t), 2.7, 13 + t * 16, '#f4ebce');
          }
        }
        if (i % 2 === 1) {
          const mid = x((a + b) * 0.5), h = 22 + i * 4;
          box(mid - h / 2, low(a) - h, h, h, '#473a30');
          box(mid - h / 2 + 2, low(a) - h + 2, h - 4, h - 2, '#74442c');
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
    box(0, 0, 960, 165, wash(0, 165, '#564e42', '#958966', '#6f6451'));
    for (let i = -70; i < 75; i++) {
      const x = 397 + i * 15;
      line('#38373473', 5, x, -2, 397 + i * 2.6, 162);
      line('#dfce8b55', 2, x + 4, -2, 397 + i * 2.6, 162);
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
          line('#d8a045', 2.6, x, top(x) - height, (x + next) / 2, top((x + next) / 2), next, top(next) - height);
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

  // Positive local X points towards the ball. All the players stand on local Y=0.
  function player(x, y, scale, side, white, pose, reach = 0) {
    const color = white ? '#fffdf2' : '#22375a';
    const shade = white ? '#bacdd2' : '#142439';
    const skin = '#f2b583', edge = '#8f5035';
    const trim = white ? '#4b6581' : '#f6f1d8';
    const lean = pose === 'dribble' ? 8 : pose === 'defend' ? 4 : 0;
    const stand = pose === 'defend' || pose === 'dribble' ? 22 : 13;
    g.save();
    g.translate(x, y);
    g.scale(scale * side, scale);
    // The varnish picks up the players' socks and jerseys below the contact shadow.
    const reflection = wash(0, 97, '#fff6d682', '#b3754840', white ? '#fffff957' : '#23345738', '#eab06600');
    poly(reflection, -stand - 7, 0, -stand + 7, 0, -2, 31, stand - 6, 0, stand + 7, 0, 19, 41,
      lean + 23, 63, lean + 10, 97, lean - 7, 97, lean - 15, 63, -19, 41);
    oval(0, 1, stand * 1.7, 5, '#482f315c');
    for (const s of [-1,1]) {
      const foot = s * stand;
      line(edge, 11, s * 8, -36, foot + 3, -24, foot, -7);
      line(skin, 8.5, s * 8, -36, foot + 3, -24, foot, -7);
      line('#fff9e6', 9, foot + 2, -15, foot, -6);
      line(ink, 9, foot - 2, -4, foot + 9, -4);
      line('#f9efe1', 6, foot - 2, -5, foot + 9, -5);
      line('#9e4035', 2.2, foot - 5, -2, foot + 12, -2);
    }
    poly(ink, -15, -46, 15, -46, stand + 11, -28, 6, -24, 1, -31, -3, -24, -stand - 7, -28);
    poly(shade, -13, -44, 13, -44, stand + 9, -29, 6, -26, 1, -34, -4, -26, -stand - 5, -29);
    line(trim, 2, -stand - 4, -31, -6, -28);
    line(trim, 2, 8, -28, stand + 7, -31);
    const handX = pose === 'dribble' ? 47 : pose === 'shoot' ? 28 : 33;
    const handY = pose === 'dribble' ? -60 + reach * 25 : pose === 'shoot' ? -64 - reach * 40 : -70;
    for (const arm of [1,-1]) {
      const far = arm === 1, elbow = arm * 8 + lean;
      if (!far) {
        poly(ink, -17, -41, lean - 15, -66, lean - 7, -73, lean + 11, -73, lean + 17, -64, 17, -41);
        poly(shade, -15, -43, lean - 13, -67, lean - 5, -71, lean + 11, -71, lean + 14, -64, 15, -43);
        poly(color, -7, -43, lean - 9, -66, lean - 4, -71, lean + 9, -71, lean + 14, -64, 15, -43);
        line(trim, 2, lean - 4, -70, lean + 3, -65, lean + 10, -69);
        line(white ? '#ccd4d2' : '#445977', 2, -10, -46, 0, -48, 9, -46);
        box(lean + 4, -61, 5, 2.5, trim);
        g.save();
        g.translate(lean + 4, -84);
        g.rotate(pose === 'shoot' ? -0.3 * reach : lean * 0.03);
        oval(0, -1, 15.2, 15.6, ink);
        oval(1, 0, 13.6, 14.2, skin);
        oval(-2, -8, 15.2, 9.8, '#17283b');
        if (x % 3 === 0) {
          poly('#17283b', -14,-1, -11,-14, 9,-13, 14,-6, 5,-7, -4,4, -9,8, -10,12);
        } else {
          poly('#17283b', -14,-1, -18,-10, -12,-9, -9,-20, -3,-16, 3,-22, 7,-16, 16,-15, 14,-10, 17,-3, 8,-6, 3,1, 0,-3, -5,7, -9,8, -10,12);
        }
        line('#425b71', 2.5, -12, -9, -6, -13, 0, -13);
        oval(-6, 4, 3, 4, skin);
        oval(9, 3, 1.9, 2.7, ink);
        line(ink, 1.5, 6, -2, 11, -1);
        line('#975437', 1.2, 8, 9, 11, 8);
        g.restore();
      }
      let ex = 14 + lean, ey = -50, hx = handX + arm * 3, hy = handY + arm * 3;
      if (pose === 'shoot') { ex += reach * 7; ey -= reach * 30; }
      if (pose === 'defend' || (pose === 'dribble' && far)) {
        ex = far ? 27 : -25; ey = -57;
        hx = far ? 42 : -39; hy = -64;
      }
      if (pose === 'dribble' && !far) { ex = 22; ey = -50 + reach * 8; }
      line(edge, 8.8, elbow, -64, ex, ey, hx, hy);
      line(skin, 6.5, elbow, -64, ex, ey, hx, hy);
      oval(hx, hy, 4.6, 4.6, skin);
      const sx = elbow * 0.58 + ex * 0.42, sy = -64 * 0.58 + ey * 0.42;
      line(ink, 13, elbow, -64, sx, sy);
      line(color, 10, elbow, -64, sx, sy);
    }
    g.restore();
  }

  function gym() {
    parquet();
    gymWalls();
    gymRoof();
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
    oval(x, y, r, r, '#e7772e');
    oval(x - r * 0.23, y - r * 0.3, r * 0.65, r * 0.55, '#f9943e');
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
    box(0, 0, 960, 600, wash(0, 315, '#d4cdbf', '#fff8dc', '#c3ad91'));
    box(0, 262, 960, 338, wash(262, 600, '#906047', '#dd9a55'));
    for (let x = -600; x < 1530; x += 58) {
      line('#684334', 1.4, 409 + (x - 409) * 0.24, 262, x, 600);
      line('#ffd48077', 2, 413 + (x - 409) * 0.24, 262, x + 3, 600);
    }
    for (const y of [286,319,363,427,513]) box(0, y, 960, 1.2, '#733d2c99');
    // Left windows and three pleated cream curtains.
    poly('#fbf6d7', 0, 23, 160, 80, 160, 267, 0, 412);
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
      box(x, top, w, h, '#e2bd81');
      for (let i = 0; i < w - 2; i += 7) {
        box(x + i, top + 1, 5.4, h + i % 4, '#fae6b5');
        box(x + i, top + 2, 2.9, h, '#fffae0');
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
      box(x + 5, 228 + i * 16, 3.5, 19, '#594937');
    }
    box(160, 80, 650, 178, '#f3e7cf');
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
    poly(wash(0, 83, '#b9afa7', '#e4ded6'), 0, 0, 960, 0, 960, 29, 808, 82, 154, 82, 0, 30);
    for (let i = 0; i < 280; i++) box(rand() * 960, rand() * 68, 2, 1, '#6e62571d');
    box(0, 10, 960, 20, '#c8bbb1');
    box(0, 8, 960, 15, '#f9f6e9');
    box(121, 61, 719, 26, '#d3c8b8');
    box(121, 60, 719, 20, '#fffdf1');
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
    poly('#fff7c730', 0, 219, 0, 382, 535, 290, 510, 243);
  }

  function lessonBoard(physics) {
    const white = '#f5f8e5', yellow = '#fee486';
    box(177, 98, 502, 137, '#85654a');
    box(180, 101, 496, 131, '#cfad80');
    box(184, 105, 488, 122, wash(104, 228, '#1d433c', '#285446', '#22483e'));
    box(175, 226, 506, 6, '#a88b66');
    box(175, 226, 506, 2, '#ffe6ac');
    for (let i = 0; i < 280; i++) box(186 + rand() * 462, 109 + rand() * 115, rand() * 17, 1.4, '#efffe412');
    box(207, 216, 36, 10, '#29313a');
    box(209, 219, 32, 5, '#b87637');
    box(304, 223, 13, 3, white);
    box(326, 223, 8, 3, yellow);
    if (physics) {
      writing('ENSTEIN', 392, 137, 41, 314, yellow, true);
      line(yellow, 2.5, 298, 158, 379, 157, 493, 159);
      writing('γ = 1 / √(1 − v²/c²)', 390, 189, 35, 370, white, true);
      // A small light clock in the corner of the board.
      for (const y of [124, 160]) line(white, 2, 203, y, 258, y);
      line(yellow, 2, 210, 158, 230, 125, 251, 158);
      line(white, 1.7, 230, 134, 230, 153);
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

  function lecturer(physics) {
    const jacket = physics ? '#e9e6d5' : '#28435e', shade = physics ? '#aeb8b6' : '#172d40';
    const skin = '#ebb087';
    g.save();
    g.translate(624, 151);
    line(ink, 15, -11, 73, -17, 114);
    line(ink, 15, 10, 73, 16, 114);
    line(ink, 17, -17, 36, -36, 55, -52, 34);
    line(shade, 13, -17, 36, -36, 55, -52, 34);
    const tx = physics ? -133 : -119, ty = physics ? -3 : 8;
    line('#1b272d', 4.4, -51, 35, tx, ty);
    line('#c6a47a', 1.8, -51, 34, tx, ty - 1);
    oval(tx, ty, 3, 3, '#ed7b41');
    oval(-54, 33, 8, 7, skin);
    poly(ink, -23, 31, -11, 21, 13, 21, 28, 33, 28, 86, -26, 86);
    poly(shade, -21, 32, -11, 23, 11, 23, 26, 34, 25, 84, -24, 84);
    poly(jacket, -13, 25, 10, 24, 21, 33, 20, 83, -4, 83, -9, 67, -12, 83, -19, 83);
    poly('#fffefa', -14, 23, 9, 23, -8, 57);
    poly(physics ? '#66534a' : '#ad4839', -9, 28, -3, 28, -6, 33, -5, 44, -9, 52, -12, 44, -9, 33);
    line(shade, 2, -17, 29, -17, 39, -12, 41, -16, 45, -9, 58, 10, 41, 7, 39, 13, 35, 10, 27);
    line(ink, 16, 21, 35, 31, 60, 15, 70);
    line(jacket, 12.4, 21, 35, 31, 60, 15, 70);
    if (physics) {
      box(4, 46, 12, 12, '#fff7e4');
      line('#415974', 2.3, 10, 43, 10, 50);
      line('#b74133', 2.3, 13, 42, 13, 51);
    } else {
      poly('#942d28', -24, 53, -3, 57, 19, 49, 17, 71, -3, 80, -21, 76);
      poly('#ffe5ae', -23, 54, -3, 57, 17, 50, 17, 54, -3, 61, -23, 57);
      line('#f7c86f', 1.6, -3, 59, -3, 77);
    }
    oval(12, 69, 8, 6, skin);
    oval(0, 0, 25, 25.5, ink);
    oval(-2, 1, 22.4, 23.2, skin);
    oval(19, 5, 5, 6, '#df9b70');
    if (physics) {
      poly('#646365', -24, -5, -23, -16, -7, -26, 8, -25, 23, -14, 21, 5, 15, 6, 8, -11, -1, -8, -3, -14);
      line('#beb7a3', 2.5, -20, -11, -8, -19, 3, -19);
      for (const x of [-17, -2]) {
        oval(x, 3, 8, 7.8, ink);
        oval(x, 3, 6.1, 6, '#f6e5c0');
      }
      line(ink, 2.1, 5, 3, 17, 1);
    } else {
      poly(ink, -27, -4, -25, -18, -11, -26, 9, -27, 26, -15, 21, 1, 14, 7, 8, -13, 0, -5, -4, -10, -15, -4);
      line('#4c6175', 3, -17, -16, -4, -21, 4, -20);
    }
    for (const x of [-18, -3]) oval(x, 3, 1.9, 2.9, ink);
    line('#9e573f', 2.1, -14, 10, -11, 11);
    if (physics) line('#6e453d', 2.3, -12, 16, -3, 16);
    else poly('#853e34', -14, 14, -2, 14, -7, 20, -12, 18);
    g.restore();
    box(508, 233, 141, 36, '#744533');
    box(511, 238, 135, 31, '#ad6d43');
    box(501, 229, 155, 9, '#643d2e');
    box(501, 229, 155, 4, '#dda064');
    box(522, 221, 32, 8, '#324b61');
    box(524, 223, 30, 4, '#ede8d2');
  }

  function lessonSeat(x, y, scale) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    for (const s of [-1,1]) line('#465153', 2.5, s * 17, 12, s * 17, 46);
    box(-21, 11, 42, 7, '#744629');
    poly('#d69757', -18, 4, 18, 4, 22, 13, -22, 13);
    line('#ffcc82', 1.5, -21, 13, 21, 13);
    box(-17, 6, 33, 6, '#fff6de');
    line('#778995', 0.7, -16, 8, 16, 8);
    if (rand() < 0.32) {
      box(-19, -6, 4.3, 15, '#244055');
      box(-19, -7, 4.3, 3.8, '#6d7d7f');
      box(-18, -2, 0.9, 9, '#a1afb7');
    } else {
      box(-19, 7, 10, 3.8, rand() < 0.5 ? '#396099' : '#403430');
    }
    if (rand() < 0.7) {
      line(ink, 1.6, 17, 25, 19, 15, 22, 26);
      poly(ink, 13, 26, 21, 22, 24, 27, 23, 41, 16, 43, 13, 40);
      line('#3c4d62', 1.5, 17, 28, 21, 26, 22, 39);
    }
    listener(rand() * 3 - 1.5, -rand() * 4, 1, rand() < 0.58, true);
    box(-15, 29, 30, 12, '#4c3730');
    box(-14, 30, 28, 10, '#a36d40');
    box(-14, 30, 28, 1.6, '#e9b573');
    for (const x of [-11, 11]) oval(x, 33, 0.9, 0.9, '#5a483a');
    g.restore();
  }

  function lesson(physics) {
    classroom();
    lessonBoard(physics);
    lecturer(physics);
    for (let row = 0; row < 7; row++) {
      const spacing = 80 + 6 * row + 0.47 * row * row;
      for (let col = -3; col <= 3; col++) {
        const x = 454 + row * 3 + col * spacing, y = 246 + 32 * row + 3.5 * row * row;
        lessonSeat(x, y + rand() * 4, spacing / 46);
      }
    }
  }

  function paint(ctx, kind, crest) {
    g = ctx;
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    seed = kind === 'hall' ? 2176 : 9127;
    if (kind === 'hall') hall(crest);
    else if (kind === 'library') library();
    else if (kind === 'gym') gym();
    else lesson(kind === 'physics');
    g.restore();
  }

  function draw(ctx, kind, time = 0, anniversary = false) {
    if (!['hall', 'library', 'gym', 'physics', 'english'].includes(kind)) return;
    const doc = ctx.canvas?.ownerDocument;
    const img = kind === 'hall' && doc?.getElementById('crest');
    const crest = img?.complete && img.naturalWidth ? img : null;
    // Cache one scene. Moving players and the balls are drawn above it.
    if (doc) {
      const k = Math.min(2, Math.max(1, Math.ceil(Math.abs(ctx.getTransform().a))));
      if (!backdrop || lastKind !== kind || lastCrest !== crest || backdrop.width !== k * 960) {
        backdrop = doc.createElement('canvas');
        backdrop.width = k * 960;
        backdrop.height = k * 600;
        const layer = backdrop.getContext('2d', {willReadFrequently: true});
        layer.scale(k, k);
        paint(layer, kind, crest);
        lastKind = kind;
        lastCrest = crest;
      }
      ctx.drawImage(backdrop, 0, 0, 960, 600);
    } else paint(ctx, kind, crest);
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
    for (let i = 0; i < 14; i++) {
      const t = time * 0.42 + i * 16.3;
      const x = (kind === 'hall' ? 290 : 577) + i * 28 + 5 * Math.cos(t);
      const y = 107 + (i * 89 % 185) + 9 * Math.sin(t * 0.71);
      oval(x, y, 1, 1, '#fffede7d');
    }
    g.restore();
  }
  window.JohokuScenery = { draw };
})();
