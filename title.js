// An overcast day at the front gate. The heading and controls live in HTML.
(() => {
  'use strict';
  const tau = Math.PI * 2, ink = '#182f44', ivory = '#fff9df';
  const height = 900;
  let g, scenery, cachedCrest;
  const fraction = n => n - Math.floor(n);
  const noise = n => fraction(Math.sin(n * 28.61 + 1.9) * 14375.13);

  function box(color, x, y, w, h) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function oval(color, x, y, rx, ry, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, tau);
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
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function line(color, width, ...points) {
    path(points);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  function wash(y, bottom, ...colors) {
    const grad = g.createLinearGradient(0, y, 0, bottom);
    colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color));
    return grad;
  }
  function cloud(x, y, size, seed) {
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    // Pale, thin banks of cloud with broken edges.
    for (let i = 0; i < 26; i++) {
      const dx = (i - 13) * 16;
      const dy = (noise(i + seed) - 0.5) * 34;
      const thick = 1 - Math.abs(dx) / 240;
      const r = 66 + noise(seed + 3 * i) * 50;
      oval('#e5ebec65', dx, dy, r * thick, 10 * thick, -0.035);
      oval('#fffdf591', dx - 15, dy - 9, r * thick, (12 + 17 * noise(seed - i)) * thick, -0.05);
      oval('#f8f8f17d', dx - 19, dy + 28, r * thick, 4 * thick, -0.04);
    }
    g.restore();
  }
  function sky(w, t) {
    box(wash(0, 550, '#839fb9', '#abbed2', '#ccdae1', '#e6e6df'), -1, 0, w + 2, 550);
    const light = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, '#fffefaad');
    light.addColorStop(1, '#fffefa00');
    g.save();
    g.translate(0.18 * w, 217);
    g.scale(w * 0.88, 400);
    box(light, -1, -1, 2, 2);
    g.restore();
    const size = Math.min(1.6, w / 1100);
    for (let i = 0; i < 8; i++) {
      const x = fraction(noise(i * 7) + t * 0.0025) * (w + 360) - 180;
      const y = 62 + noise(2 * i + 1) * 319;
      oval('#faffff4b', x, y, 45 + noise(i * 12) * 130, 1.8 + (i % 4), -0.045);
    }
    cloud(0.09 * w + 34 * Math.sin(t / 38), 112, 1.25 * size, 2);
    cloud(0.85 * w + 18 * Math.sin(t / 31 + 1), 280, size, 33);
    cloud(0.25 * w + 44 * Math.sin(t / 33), 320, 0.83 * size, 21);
    cloud(0.91 * w + 33 * Math.sin(t / 37), 66, 0.64 * size, 49);
    for (let i = 0; i < 10; i++) {
      const x = w * (i + 0.5) / 10;
      oval('#e2e4df', x, 503, w * 0.12, 27 + noise(i - 7) * 51);
    }
  }

  // The glass panels are recessed behind the white strips along the main building.
  function panes(x, y, count, width, h, dark) {
    const color = dark ? wash(y, y + h, '#294355', '#40677b', '#7eafb7') :
      wash(y, y + h, '#3c5c74', '#7495aa', '#b1bec3');
    box('#2d5065', x, y, count * width, h);
    for (let i = 0; i < count; i++) {
      const px = x + i * width;
      box(color, px + 1, y + 2, width - 2, h - 3);
      if (i % 4 === 1) box('#ecf8f458', px + 1, y + 2, width * 0.6, h - 3);
      poly('#ecf3f030', px + 1, y + h - 1, px + width * 0.62, y + 3,
        px + width * 0.88, y + 3, px + width * 0.24, y + h - 1);
      box('#d3e4df', px, y, 1.5, h);
    }
    box('#2e566a', x, y + h * 0.32, count * width, 1.3);
    box('#f9fbeb', x, y + h, count * width, 2);
  }

  function school(w, crest) {
    const size = Math.min(1.06, Math.max(0.91, w / 1170));
    g.save();
    g.translate(w * 0.48, 537);
    g.scale(size, size);
    // Warm outer wing to the left and a long facade of four light-filled floors.
    box('#a97a67', -558, -143, 211, 143);
    box('#ebbf86', -553, -139, 163, 139);
    for (let i = 0; i < 3; i++) panes(-547, -128 + i * 39, 8, 19, 22, true);
    box('#fff4ce', -562, -147, 220, 5);
    box('#8998a2', -312, -139, 74, 14);
    box('#f2eed5', -315, -141, 79, 4);
    box('#dae4df', -118, -139, 39, 13);
    box('#d8d5c2', -397, -126, 793, 126);
    box('#f0eee4', -396, -124, 790, 124);
    box('#939dad', -400, -130, 801, 9);
    box('#fffbe0', -401, -133, 803, 6);
    for (let row = 0; row < 3; row++) {
      const y = -117 + row * 30;
      for (let i = 0; i < 8; i++) panes(-388 + i * 98, y, 5, 18.2, 17, false);
      box('#c0bfba', -395, y + 21, 788, 2);
      box('#fffdf1', -395, y + 20, 787, 1.5);
    }
    for (let i = 0; i < 8; i++) panes(-388 + i * 98, -26, 5, 18.2, 24, true);
    // Projecting entrance, the dark pitched roof of the white stair tower and its return wall.
    box('#c4c8c1', -83, -45, 151, 46);
    panes(-78, -26, 8, 17.6, 26, true);
    box('#5e727e', -96, -31, 178, 6);
    box('#fff9dd', -98, -33, 182, 5);
    for (const x of [-80, -45, 27, 62]) box('#f9f4df', x, -28, 4, 28);
    for (let i = 0; i < 3; i++) box(i % 2 ? '#c4b8a3' : '#f6eee0', -93 - 5 * i, i * 2, 168 + i * 10, 2);
    // Keep the crest and wordmark clear of the near wing on narrow screens.
    const tower = Math.min(281, w / size * 0.195 - 12, w / size * 0.266 - 69);
    g.translate(tower, 0);
    // The gable faces the forecourt. The clock is above the stairwell slit.
    poly('#9aabb3', -37, 0, -37, -143, -28, -166, -15, -144, -15, 0);
    box(wash(-147, 0, '#f2f2ec', '#e5e5dc', '#b5c1c0'), -17, -146, 86, 146);
    for (let i = 0; i < 6; i++) box('#bcbaa646', -14 + 14 * i, -143, 0.8, 143);
    for (let i = 0; i < 5; i++) box('#a5a39b36', -17, -136 + i * 31, 86, 0.9);
    line('#dddeda', 1.8, -38, -141, -28, -166, -16, -144);
    poly('#3d4350', -18, -144, -29, -166, 58, -166, 70, -144);
    line('#dfded0', 1.4, -29, -166, 58, -166, 70, -144);
    for (let i = 0; i < 8; i++) line('#59606b', 0.9, -25 + i * 11, -165, -15 + i * 11, -145);
    box('#919eaa', -17, -144, 87, 3);
    box('#f9faef', -19, -145, 90, 1.3);
    oval('#727f8b', -27, -128, 6.7, 9);
    oval('#eef2eb', -27, -128, 5.4, 7.6);
    line('#253f52', 1.3, -30, -126, -27, -128, -27, -133);
    box('#395266', -32, -115, 10, 115);
    for (let i = 0; i < 4; i++) {
      box('#829dab', -31, -111 + i * 28, 8, 22);
      box('#c4c6bf', -31, -89 + i * 28, 8, 2.2);
    }
    if (crest) {
      g.save();
      g.globalCompositeOperation = 'multiply';
      g.drawImage(crest, 9, -132, 34, 34);
      g.restore();
    } else {
      for (let i = 0; i < 5; i++) {
        const a = i * tau / 5;
        oval('#465769', 26 + 6.2 * Math.sin(a), -115 - 6.2 * Math.cos(a), 4.8, 4.8);
      }
      oval(ivory, 26, -115, 3, 3);
    }
    g.font = 'bold 10px Georgia,serif';
    g.textAlign = 'center';
    g.fillStyle = '#354860';
    g.fillText('JOHOKU', 26, -94, 60);
    g.restore();
  }

  function forecourt(w) {
    const vanishing = 0.475 * w;
    box(wash(522, 900, '#c9b9a6', '#b09a8c', '#826e68'), -1, 522, w + 2, 379);
    // Each course of brick paving grows with its distance from the entrance.
    let row = 0;
    for (let y = 536; y < 930; y += (y - 506) * 0.085) {
      const h = (y - 506) * 0.085;
      box('#473b3833', 0, y, w, 0.65 + h / 54);
      box('#f1e6d332', 0, y + 1.1, w, 0.8);
      for (let i = -80; i <= 80; i++) {
        const x = vanishing + (i + (row % 2) / 2) * (y - 506) * 0.26;
        if (x < -110 || x > w + 110) continue;
        const x2 = vanishing + (x - vanishing) * 1.085;
        line('#4b454336', 0.9, x, y, x2, y + h);
        const tint = noise(y + i);
        if (tint < 0.6) {
          poly(tint < 0.28 ? '#743f2d10' : '#fff2dd17', x, y, x + 3.05 * h, y, x2 + 3.31 * h, y + h, x2, y + h);
        }
      }
      row++;
    }
    poly('#29384b2c', 0, 612, w * 0.225, 617, w * 0.34, 681, 0, 740);
    poly('#2434493b', w, 615, w * 0.76, 617, w * 0.43, 813, w * 0.335, 900, w, 900);
    for (let i = 0; i < 54; i++) {
      const x = noise(i * 32) * w, y = 583 + 319 * noise(i);
      oval(i % 2 ? '#88603f82' : '#b69a6399', x, y, 1.75 + i % 4, 1.3, noise(i * 8) * 2);
    }
  }

  function brickWing(w) {
    const x = w * 0.746, width = w - x;
    const n = Math.max(4, Math.round(width / 49));
    poly('#754e41', x, 447, w, 411, w, 594, x, 541);
    poly('#c8c5b7', x - 5, 448, x + 28, 417, w, 374, w, 414);
    for (let i = 0; i <= n * 5; i++) {
      const q = i / (n * 5);
      line('#999c97', 1, x + 27 + (width - 27) * q, 417 - 43 * q, x + width * q, 446 - 34 * q);
    }
    line('#e7e7d8', 3, x - 4, 447, w, 411);
    for (let i = 0; i < n; i++) {
      const q = i / n, dx = width / n, sx = x + dx * i;
      const sy = 456 - 26 * q;
      poly('#9d7360', sx + 2, sy, sx + dx - 2, sy - 2, sx + dx - 2, 541 + 44 * q, sx + 2, 541 + 44 * q);
      for (let k = 0; k < 2; k++) {
        const y = sy + k * (41 + q * 25);
        panes(sx + 4, y, 3, (dx - 8) / 3, 16 + 10 * q, true);
      }
      box('#5f4339', sx, sy - 1, 3.1, 86 + q * 61);
    }
  }

  // Bare twigs and a handful of dry leaves. The same trees stand in the square
  // planting beds on either side of the paved path and just outside the frame.
  function branch(x, y, length, angle, level, seed) {
    const endX = x + length * Math.sin(angle), endY = y - length * Math.cos(angle);
    const bend = (noise(seed) - 0.5) * length * 0.38;
    const weight = Math.max(0.77, length * (level > 3 ? 0.105 : 0.06));
    line(level < 2 ? '#6b635b' : '#544e49', weight, x, y,
      (x + endX) / 2 + bend, (y + endY) / 2, endX, endY);
    if (level) {
      const f = 0.5 + noise(seed * 3) * 0.26;
      branch(endX, endY, length * 0.73, angle - 0.28 + 0.32 * noise(seed + 1), level - 1, seed * 2 + 1);
      branch(endX, endY, length * f, angle + 0.24 + noise(seed + 2) * 0.36, level - 1, seed * 2 + 4);
    } else if (noise(seed) < 0.29) {
      oval('#a58643', endX, endY + 2.8, length * 0.24, length * 0.11, angle - 1.2);
      oval('#c0a267', endX + 2, endY + 0.7, length * 0.19, length * 0.105, angle - 0.4);
    }
  }

  function tree(x, y, h, seed) {
    const d = h * 0.146, lean = (noise(seed + 9) - 0.5) * 0.07;
    poly('#dbd6c9', x - d, y - d * 0.35, x + d, y - d * 0.35,
      x + d * 1.16, y + d * 0.4, x - d * 1.16, y + d * 0.4);
    poly('#655346', x - d + 2, y - d * 0.28, x + d - 2, y - d * 0.28,
      x + d, y + d * 0.28, x - d, y + d * 0.28);
    line('#4d423e', h * 0.026, x, y, x + lean * h, y - h * 0.57);
    line('#8e7764', 1, x - 1, y - 1, x + lean * h - 1, y - h * 0.5);
    for (const s of [-1, 1]) {
      line('#7d715a', 1.3, x + s * d * 0.5, y, x, y - h * 0.28);
      branch(x + lean * h, y - h * 0.43, h * 0.21, s * 0.62, 3, seed + s * 11);
      branch(x + lean * h, y - h * 0.57, h * 0.17, s * 0.19, 3, seed + s * 41);
    }
  }

  function guardhouse(w) {
    const x = Math.max(42, w * 0.18);
    box('#e7dfc7', 0, 471, x, 137);
    box('#9ba0a3', x, 471, 24, 133);
    panes(1, 507, 5, (x - 2) / 5, 43, true);
    poly(ink, 0, 426, x - 24, 426, x + 32, 483, x + 32, 493, 0, 493);
    poly('#4d6373', 0, 428, x - 26, 428, x + 24, 479, 0, 479);
    for (let dx = 9; dx < x - 27; dx += 16) line('#9eb0b5', 1.5, dx, 431, dx + 31, 479);
    line(ivory, 4.5, 0, 481, x + 28, 481);
    box('#18425a36', 0, 493, x, 12);
  }

  function gate(w) {
    for (const side of [-1, 1]) {
      g.save();
      if (side > 0) { g.translate(w, 0); g.scale(-1, 1); }
      const x = w * 0.225, thick = Math.min(51, Math.max(23, w * 0.043));
      const end = x + thick + Math.min(side < 0 ? 58 : 132, w * (side < 0 ? 0.048 : 0.097));
      const tint = side < 0 ? '#ebdcc1' : '#b8b6ae';
      // Slightly proud bronze spearheads on the two sliding gate leaves.
      const start = side < 0 ? 0 : x;
      for (let sx = end; sx > start; sx -= Math.min(16, thick / 3)) {
        line('#162d3d', 5.5, sx, 612, sx, 501);
        line('#45687a', 1.7, sx - 1, 611, sx - 1, 503);
        poly('#153242', sx - 5.5, 504, sx, 488, sx + 5.5, 504);
        line('#517986', 1.2, sx, 491, sx - 3, 502);
        poly('#35466035', sx - 2, 611, sx + 2, 611, sx + 44, 648, sx + 39, 648);
      }
      box('#0c2937', start, 521, end - start + 4, 12);
      box('#639993', start, 523, end - start + 3, 7);
      box('#90b5af', start, 523, end - start + 3, 1.6);
      box('#1a3343', start, 603, end - start + 3, 7);
      if (side > 0) {
        // The cream wall turns away to the right in front of the brick hall.
        poly('#a5a8ac', 0, 470, x + 7, 492, x + 7, 617, 0, 677);
        poly(wash(470, 654, '#fffae4', '#f0e7d5', '#b7bec2'), 0, 469, x, 491, x, 614, 0, 668);
        for (let k = 0; k < x; k += 19) box('#a2a4a12d', k, 470 + k / x * 22, 1.2, 122);
        line(ivory, 5, 0, 466, x, 488);
        g.save();
        g.translate(x / 2, 509);
        g.scale(-1, 1);
        g.rotate(-Math.atan(22 / x));
        g.font = 'bold ' + Math.min(25, x * 0.106) + 'px Georgia,serif';
        g.textAlign = 'center';
        g.fillStyle = '#45384b';
        g.fillText('JOHOKU GAKUEN', 0, 0, x * 0.9);
        g.restore();
        for (let k = 0; k < x - 24; k += 43) {
          oval('#394746', k, 608 - k / x * 22, 31, 24);
          oval('#576549', k, 600 - k / x * 22, 31, 20);
          oval('#727c4b', k, 593 - k / x * 22, 31, 13);
          for (let j = 0; j < 13; j++) {
            oval('#a0a569', k - 15 + noise(k + j) * 40, 583 - k / x * 22 + noise(j) * 13, 4.6, 2, 0.42);
          }
        }
        poly('#a89f98', 0, 632, x - 14, 585, x - 14, 621, 0, 682);
        line('#fff8da', 7, 0, 631, x - 14, 584);
      }
      box('#425468', x - 1.6, 473, thick + 3, 146);
      box(wash(477, 618, '#fffde8', '#f5edd8', tint), x, 477, thick, 140);
      box(side < 0 ? '#8195a2' : '#c3c0b2', x + thick * 0.78, 477, thick * 0.22, 140);
      box('#68707c87', x, 478, thick, 6);
      box('#cdc4b8', x - 4, 470, thick + 7, 8);
      box('#fffbe4', x - 4, 469, thick + 7, 3);
      box('#8f9091', x, 610, thick, 7);
      line('#c5bcae85', 1, x, 548, x + thick - 1, 548);
      g.restore();
    }
  }

  function landscape(w, crest) {
    forecourt(w);
    school(w, crest);
    brickWing(w);
    const size = Math.max(0.68, Math.min(1.1, w / 1024));
    for (let i = 0; i < 4; i++) {
      const y = 547 + i * 16;
      tree(w * (0.406 - 0.045 * i), y, (82 + 16 * i) * size, i + 17);
      tree(w * (0.56 + 0.048 * i), y, (80 + 13 * i) * size, i + 3);
    }
    guardhouse(w);
    gate(w);
    // Sparse foreground branches frame the sky without crossing the title.
    for (const side of [-1, 1]) {
      g.save();
      if (side > 0) { g.translate(w, 0); g.scale(-1, 1); }
      const reach = Math.min(1.2, w / 1360);
      g.scale(reach, reach);
      branch(-56, side < 0 ? 284 : 349, 112, 0.82, 4, side + 3);
      branch(-28, 199, 79, 0.36, 4, 57 - side);
      branch(-124, 92, 108, 1.54, 4, side + 14);
      g.restore();
    }
  }

  function firstDay(w, t) {
    const x = 0.452 * w;
    const size = Math.min(1.12, Math.max(0.85, w / 1410));
    const breath = Math.sin(t * 2.3) * 0.7;
    g.save();
    g.translate(x, 649);
    g.scale(size, size);
    poly('#503f6447', -14, -1, 9, -4, 77, 34, 65, 41, 48, 34);
    oval('#44334555', 3, -1, 18, 3.7);
    // A slightly uneven stance and the new, stiff school bag.
    poly('#152337', -11, -43, 11, -43, 14, -5, 6, -3, 1, -34, -6, -3, -15, -3);
    line('#4a5c78', 2.3, -10, -32, -12, -7);
    line('#394864', 2, 6, -32, 8, -11);
    for (const side of [-1, 1]) {
      const px = side * 10, y = side * -1 - 4;
      oval('#0a192b', px, y, 6.7, 4.6);
      line('#817c73', 1.8, px - 5, y + 2.5, px + 5, y + 2.5);
    }
    g.translate(0, breath);
    line('#0d2133', 3.4, 11, -30, 12, -37, 23, -37, 24, -30);
    poly('#281d2b', 5, -31, 31, -31, 34, -10, 5, -9);
    poly('#663740', 7, -29, 29, -29, 31, -12, 7, -12);
    poly('#a65e3d', 7, -29, 29, -29, 30, -22, 7, -21);
    line('#ffd67f', 1.6, 8, -28, 28, -28);
    box('#f5b954', 17, -24, 4, 5);
    line('#e44e42', 2.4, 27, -27, 28, -17);
    oval('#c6805a', -17, -38, 4, 5);
    oval('#ffcf8e', 17, -38, 4, 5);
    poly('#0c2033', -20, -41, -18, -63, -14, -69, -8, -72, 9, -72, 17, -66, 21, -41,
      14, -40, 13, -47, 14, -34, -13, -34, -12, -52, -14, -40);
    poly('#25364c', -13, -38, -12, -65, -8, -69, 7, -69, 10, -64, 8, -40);
    line('#475b70', 2.4, -18, -45, -16, -63, -10, -68);
    line('#1a293f', 1.7, -10, -63, 0, -60, 10, -63);
    line('#42556e', 1.4, -9, -40, -7, -59);
    line('#15273d', 1.4, 0, -60, 0, -37);
    line('#ffe2a7', 1.4, -18, -50, -17, -62, -11, -69);
    oval('#ebbc61', -16, -44, 1.3, 1.4);
    box('#142439', -8, -76, 17, 8);
    line(ivory, 2, -8, -73, 1, -72, 9, -73);
    // The wind lifts his fringe towards the campus.
    oval('#de955a', 2, -84, 12, 10);
    oval('#ffcb8a', 13, -84, 2.8, 4);
    oval('#132338', -1, -89, 15.7, 15);
    poly('#17243a', -16, -82, -19, -93, -13, -94, -19, -103, -7, -101,
      -1, -110, 2, -103, 13 + 2 * Math.sin(t * 2), -107, 10, -101,
      20, -98, 14, -93, 16, -84, 11, -86, 9, -76, 5, -79, -2, -74, -7, -77, -12, -76);
    line('#445674', 3.4, -13, -92, -10, -97, -4, -98);
    line('#ffd698', 1.7, -17, -101, -10, -100, -7, -101);
    g.restore();
  }

  function draw(ctx, width, h, seconds = 0) {
    if (!(width > 0 && h > 0)) return;
    const w = width / h * height;
    g = ctx;
    g.save();
    g.scale(h / height, h / height);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    sky(w, seconds);
    // Cache only the stationary layer, at the parent's current pixel density.
    const doc = ctx.canvas?.ownerDocument;
    if (doc) {
      const image = doc.getElementById('crest');
      const crest = image?.complete && image.naturalWidth ? image : null;
      const scale = Math.min(Math.abs(ctx.getTransform().a), 4096 / Math.max(w, height));
      const pw = Math.max(1, Math.round(w * scale)), ph = Math.max(1, Math.round(height * scale));
      if (!scenery || scenery.width !== pw || scenery.height !== ph || cachedCrest !== crest) {
        scenery = doc.createElement('canvas');
        cachedCrest = crest;
        scenery.width = pw;
        scenery.height = ph;
        g = scenery.getContext('2d', { willReadFrequently: true });
        g.scale(pw / w, ph / height);
        g.lineCap = 'round';
        g.lineJoin = 'round';
        landscape(w, crest);
        g = ctx;
      }
      g.drawImage(scenery, 0, 0, w, height);
    } else {
      landscape(w);
    }
    firstDay(w, seconds);
    g.restore();
  }
  window.JohokuTitle = { draw };
})();
