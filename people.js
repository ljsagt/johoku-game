// Characters are drawn in a 64-unit frame with the soles at (0, 0).
(() => {
  'use strict';

  const ink = '#102338', gold = '#f1bc57', cream = '#fdf7e5';
  // Cloth in daylight, shadow, and on the lit edge.
  const gakuran = ['#202b3d', '#101925', '#475872'];
  const otherSchool = ['#255052', '#122d35', '#5d8881'];
  const uniform = ['#243d59', '#142b3e', '#516c85'];
  const blazer = ['#287266', '#194553', '#5e9d83'];
  const jersey = ['#c94738', '#862f39', '#f47751'];
  const plum = ['#94465d', '#532d49', '#d6757a'];
  const sand = ['#d69e61', '#966152', '#f5d398'];
  const pearl = ['#f5e9d2', '#bcada7', '#fffceb'];
  const gi = ['#fafaf4', '#b8c9d7', '#ffffff'];
  const indigo = ['#263650', '#132038', '#4b5d78'];
  const denim = ['#527c96', '#345064', '#92b8c5'];
  const street = [denim, sand, blazer, plum, pearl, jersey];
  const charcoal = ['#20283a', '#101c2d', '#45536e'];
  const cocoa = ['#653e3c', '#382638', '#965f50'];
  const silver = ['#939399', '#51566a', '#d3d0c4'];

  function draw(ctx, x, y, {
    kind = 'student', height = 48, dir = Math.PI / 2, phase = 0, moving = false,
    variant = 0, bald = false, hasBag = true, untidy = false, outfit = 'standard', pose = 'idle', t = 0,
    martial = ''
  } = {}) {
    const hero = kind === 'hero', teacher = kind === 'teacher', rival = kind === 'rival';
    const visitor = kind === 'visitor', passer = kind === 'passer', clerk = kind === 'clerk';
    const enemy = kind === 'enemy', attack = pose === 'attack';
    const pupil = hero || kind === 'student' || enemy || rival;
    const training = (hero || enemy) && (martial === 'judo' || martial === 'kendo' || martial === 'shorinji');
    const kendo = training && martial === 'kendo', shorinji = training && martial === 'shorinji';
    const crestShirt = hero && outfit === 'crestShirt', schoolKnit = hero && outfit === 'schoolKnit';
    const knit = schoolKnit || (hero && outfit === 'knit'), shirt = crestShirt || (hero && outfit === 'shirt');
    const lining = schoolKnit ? '#2f4d73' : crestShirt ? '#fffef7' : knit ? '#a5324c' : shirt ? '#82c8eb' : cream;
    const style = variant % 6;
    const coat = training ? (kendo ? indigo : gi) : teacher ? [jersey, blazer, denim][style % 3] : passer ? street[style] :
      rival ? otherSchool : clerk ? pearl : visitor ? [uniform, plum, denim][style % 3] : gakuran;
    const pants = teacher || training ? coat : passer && style % 2 ? cocoa : charcoal;
    const hair = passer && style >= 4 ? silver : visitor || (rival && style % 2) ||
      (passer && style % 2) ? cocoa : charcoal;
    const longHair = visitor || (passer && style % 2);
    const specs = (passer && !(style % 2)) || (kind === 'student' && style % 3 === 1);
    const carrying = (hero && hasBag && !training) || (passer && style !== 2) || (kind === 'student' && style === 2);
    const face = teacher || rival ? '#edac79' : variant % 3 === 1 ? '#f4bf87' : '#ffd59f';
    const blush = '#dd896c';
    const theta = Math.round(dir * 4 / Math.PI) * Math.PI / 4;
    const side = Math.abs(Math.cos(theta)), front = Math.sin(theta);
    const back = front < -0.3, profile = side > 0.9;
    const step = moving ? Math.sin(phase) : 0;
    const swing = moving ? Math.cos(phase) : 0;
    const bounce = attack ? 2.2 : moving ? -1.7 * swing ** 2 : 0.36 * Math.sin(t * 2.8 + style);
    const width = (teacher ? 10.6 : rival || training ? 9.5 : 8.5) - 2.3 * side;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale((Math.cos(theta) < -0.1 ? -height : height) / 64, height / 64);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    function path(...xy) {
      ctx.beginPath();
      ctx.moveTo(xy[0], xy[1]);
      for (let i = 2; i < xy.length; i += 2) ctx.lineTo(xy[i], xy[i + 1]);
    }
    function line(color, weight, ...xy) {
      path(...xy);
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.stroke();
    }
    function fill(color, border) {
      ctx.fillStyle = color;
      ctx.fill();
      if (border) {
        ctx.lineWidth = 1.45;
        ctx.strokeStyle = ink;
        ctx.stroke();
      }
    }
    function panel(color, ...xy) {
      path(...xy);
      ctx.closePath();
      fill(color, true);
    }
    function oval(color, cx, cy, rx, ry, border = false) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
      fill(color, border);
    }

    function head() {
      const harsh = enemy || teacher || rival || attack;
      const tilt = side * 4.3;
      if (longHair && style % 3 === 1) {
        oval(hair[1], -8, -6, 5, 5, true);
        line('#f3b7ac', 2, -6, -6, -7.5, -3);
      }
      oval(hair[1], 0, -1, 10.8, 9.9, true);
      if (longHair && pose !== 'bow') {
        panel(hair[0], -10, -2, 9, -4, 10, 12, 3, 11, -5, 13, -11, 11);
      }
      if (back) {
        oval(face, 0, 6, 6.9, 3.6, true);
        if (!profile) oval(blush, -9 + 2 * side, 5, 2.4, front < -0.9 ? 2.5 : 1.9, true);
      } else {
        oval(face, side * 1.5, 0.9, 9.8, 9.7, true);
        line(blush, 1.4, -6 + tilt, 7.4, -3 + tilt, 9.2, 1 + tilt, 9.5);
        const blink = pose === 'bow' || (t + variant * 0.61 + 0.73) % 4.3 < 0.12;
        for (const sign of [-1, 1]) {
          if (profile && sign === 1) continue;
          const ex = profile ? 7 : tilt + sign * (4.3 - side * 1.05);
          if (specs) oval('#ffecce', ex, 2.7, 3.1, 2.8, true);
          if (blink) line(ink, 1.3, ex - 1, 3, ex + 1, 3);
          else {
            oval(ink, ex, 2.9, 1.38, 2.04);
            oval(cream, ex - 0.35, 2.05, 0.47, 0.6);
          }
          line(hair[1], harsh ? 1.7 : 1.2, ex + sign * 1.8, -0.9, ex - sign * 1.3, harsh ? 0.4 : -1.1);
          oval('#f39977', ex - side, 5.6, 1.55, 0.78);
        }
        const mouth = profile ? 9.2 : tilt + side * 1.5;
        line('#913f42', 1, mouth - 1.3, 7, mouth, harsh ? 6.5 : 7.5, mouth + 1, 6.9);
        if (specs && !profile) line(ink, 1.1, tilt - 1.1, 2, tilt + 1.1, 2);
        if (side < 0.2) oval(face, 9.6, 3.1, 1.9, 2.3, true);
      }

      // The hairline is higher after a visit to the infirmary.
      if (bald) {
        oval('#565066', 0, back ? -1.7 : -5, 10.1, back ? 9 : 5.6);
        oval('#99909a', -3.8, -7.2, 2.8, 1.3);
        for (let i = 0; i < 5; i++) oval(ink, i * 3 - 6, -4 + i % 2, 0.48, 0.48);
      } else {
        ctx.beginPath();
        ctx.moveTo(-10, 4);
        ctx.bezierCurveTo(-14, -9, -4, -12, 3, -10.7);
        ctx.quadraticCurveTo(11.5, -10, 10.7, back ? 6 : 0);
        if (back) {
          ctx.lineTo(9, 7);
          ctx.lineTo(4, 9);
          ctx.lineTo(4, 7);
          ctx.lineTo(-3, 9);
          ctx.lineTo(-8, 7);
        } else if (teacher || clerk || (passer && !longHair) || (enemy && style % 2)) {
          ctx.lineTo(7, -4.3);
          ctx.lineTo(-4 + tilt, -4.8);
          ctx.lineTo(-7 + tilt, 2);
        } else if (longHair || rival || (kind === 'student' && style % 2)) {
          ctx.lineTo(2 + tilt, -4.6);
          ctx.lineTo(-2 + tilt, -1.1);
          ctx.lineTo(-7 + tilt, -0.5);
          ctx.lineTo(-8 + tilt, 6.6);
        } else {
          ctx.lineTo(6 + tilt * 0.65, -2.6);
          ctx.lineTo(3 + tilt, -0.3);
          ctx.lineTo(2 + tilt, -3.1);
          ctx.lineTo(-4 + tilt, 0.5);
          ctx.lineTo(-3.4 + tilt, -2.4);
          ctx.lineTo(-8 + tilt, 3.6);
          ctx.lineTo(-9 + tilt, 0.5);
        }
        ctx.closePath();
        fill(hair[0], true);
        if (hero || untidy) {
          panel(hair[0], -9, -6, untidy ? -15 : -11, -10, -5, -9,
            -3, untidy ? -15 : -12, 1, -9);
        } else if (rival) {
          panel(hair[0], -8, -5, -5, -10, 5, -12, 12, -11, 11, -7, 8, -5);
        } else if (teacher) {
          panel(hair[0], -10, -5, -9, -10, 8, -11, 10, -6);
        }
        line(hair[2], 2.2, -7.5, -4.4, -4.6, -6.9, -1, -7.4);
        line(hair[2], 1.5, 1.1, -7.6, 3.7, -7.3);
        if (longHair) line('#f3b7ac', 1.9, -8.7, -2, -6.2, -3.1);
      }
      if (front > -0.9) {
        oval(face, -9.8 + 6.4 * side, 3.3, 2.1, 2.5, true);
        oval(blush, -9.6 + 6.4 * side, 3.4, 0.87, 1.15);
      }
      if (clerk) {
        panel(blazer[0], -10.5, -6, -6, -11, 3, -11.7, 10, -8, 11, -4, -10, -3);
        if (!back && pose !== 'bow') line(blazer[1], 3, -9 + tilt, -3, 11 + tilt, -3.8);
        oval(gold, tilt, -7.2, 2.1, 1.9);
      }
    }

    function cuff(x, y, fromX, fromY) {
      if (training || !(knit || shirt)) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(y - fromY, x - fromX) - Math.PI / 2);
      line(lining, 3.3, -1.7, -4, 1.7, -4);
      line(schoolKnit ? '#92a7c6' : knit ? '#e27175' : cream, 1.2, -1.3, -5, -1.3, -3, 1, -3, 1, -5);
      ctx.restore();
    }

    if (pose === 'bow') {
      // Both shins are folded under the hips. Hands and brow reach the floor.
      const lean = side;
      ctx.translate(-3 * lean, 0);
      for (const sign of [-1, 1]) {
        const dx = sign * (1 - side) * 5;
        line(ink, 8, dx - 17 * lean, -4.2, dx + 1, -4.2, dx - 5 * lean, -14);
        line(pants[0], 5, dx - 14 * lean, -4.2, dx + 1, -4.2, dx - 5 * lean, -14);
      }
      panel(coat[1], -12, -8, -12, -18, -7, -24, 2, -23, 12, -14, 9, -8);
      line(coat[0], 7, -8, -14, -5, -20, 1, -19, 8, -13);
      line(coat[2], 1.8, -10, -17, -6, -21, 0, -20);
      for (const sign of [-1, 1]) {
        const reach = 20 * lean + sign * 12.6 * (1 - side);
        line(ink, 7.3, sign * width, -13, reach - 6 * lean, -4, reach, -3.7);
        line(coat[0], 4.5, sign * width, -13, reach - 6 * lean, -4, reach, -3.7);
        cuff(reach, -3.7, sign * width, -13);
        oval(face, reach + 4 * lean, -2.9, 4.2, 2.1, true);
      }
      ctx.translate(13.2 * lean, -12.1);
      ctx.rotate(1.4 * lean);
      if (side > 0.4) head();
      else {
        oval(face, 0, 2, 10.3, 8.9, true);
        oval(bald ? '#585467' : hair[0], 0, 0, 11, 9.8, true);
        line(hair[2], 2, -8, -2, -6, -5, -2, -6);
      }
      ctx.restore();
      return;
    }

    // A planted foot stays down while the opposite knee travels forward.
    const depth = 1.35 * side + 2.2 * step * front;
    const floor = Math.max(depth - 5 * Math.max(0, swing), -depth - 5 * Math.max(0, -swing));
    function leg(sign) {
      const stride = sign * step;
      const lift = Math.max(0, sign * swing);
      const hipX = sign * (4.2 - side * 2.6);
      const stance = training ? sign * (2.4 + 3.3 * side) : 0;
      const footX = hipX + side * (stride * 8.8 - lift * 2.8) + (attack ? sign * (2 + 3 * side) : 0) + stance;
      const footY = -3.8 + sign * depth - 5 * lift - floor;
      const kneeX = (hipX + footX) * 0.5 + side * (lift * 5 + 0.5);
      const kneeY = (footY - 22 + bounce) * 0.5 - lift * 1.1;
      if (training) {
        const toe = footX + 2.5 * side + sign * .65;
        line(ink,5.8,footX,footY-4.4,toe,footY+.4);
        line(face,3.7,footX,footY-4.4,toe,footY+.4);
        oval(face, toe, footY + 1, 3.35 + side, 2.05, true);
        line(blush, 1, toe - 1.9, footY + 2, toe + 1.6, footY + 2);
        const hem = kendo ? 6.3 : 4, rise = footY - (kendo ? 1 : 3);
        panel(coat[0], hipX-4,-23+bounce, hipX+4,-23+bounce,
          kneeX+4.6,kneeY, footX+hem,rise, footX-hem,rise, kneeX-4.6,kneeY);
        line(coat[1], 2, hipX+2,-21+bounce, kneeX+2.7,kneeY, footX+hem-2,rise-1.4);
        line(kendo ? coat[2] : '#8fa4ba', 1.2, hipX-2,-21+bounce, kneeX-2,kneeY, footX-hem+2,rise-1.5);
        if (kendo) line(coat[2],1, hipX,-21+bounce, kneeX,kneeY, footX,rise-1.4);
        else line(coat[1],1.2, footX-2.8,rise-2, footX+2.8,rise-2);
        return;
      }
      const legPoints = [hipX, -22 + bounce, kneeX, kneeY, footX, footY];
      line(ink, 8.2, ...legPoints);
      line(pants[0], 5.7, ...legPoints);
      line(teacher ? cream : pants[2], teacher ? 1.45 : 1.15,
        hipX - 1.7, -19 + bounce, kneeX - 1.7, kneeY, footX - 1.6, footY - 1.7);
      const toe = footX + side * 2.25 + sign * 0.45;
      oval(ink, toe, footY + 0.4, 4 + side, 2.7, true);
      line(teacher || hero ? cream : '#92a4ac', 1.4, toe - 2.6, footY + 1.5, toe + 2.7 + side, footY + 1.5);
    }

    function bag(hx, hy) {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(step * 0.12);
      if (!passer) {
        const w = 5 + 3.6 * side;
        line(ink, 2.3, -2.9, 4, -2.7, 0, 2.7, 0, 2.9, 4);
        panel('#5e3e3f', -w, 3, w, 3, w, 13, -w, 13);
        panel('#97634b', -w, 3, w, 3, w - 0.5, 7.4, -w + 0.5, 7.4);
        line('#d99866', 1, -w + 1, 4.2, w - 2, 4.2);
        oval(gold, 0, 7.8, 1.4, 1.4);
        if (hero) line('#fc7051', 2.3, -w + 1, 4.2, -w + 1, 9.4);
      } else {
        line(ink, 1.5, -4, 5.3, -2, 0, 2, 0, 4, 5.3);
        line('#498552', 2.8, -2, 7, -5, 0);
        panel(cream, -6, 4, 5.5, 4, 6.3, 14.3, -5.8, 14.3);
        line('#cd6f56', 2.4, -4, 10.7, 4.8, 10.7);
      }
      ctx.restore();
    }

    // At three-quarter view the bag passes behind the torso instead of covering the buttons.
    const diagonal = pupil && !back && !profile && side > 0.5;
    const nearArm = diagonal ? -1 : 1;
    function arm(sign) {
      const near = sign === nearArm;
      const armSwing = -sign * step;
      const held = sign === 1 && carrying;
      const reach = attack && (carrying ? !held : near);
      const px = diagonal ? sign * (width - 2.3) : sign * (width - 0.25 - 5 * side);
      const py = -38 + side * sign;
      const hx = reach ? (side < 0.3 ? sign * 13 : 13 + 6 * side) :
        px + sign * (diagonal ? 2.6 : 2.6 - 3.9 * side) + side * armSwing * (held ? 2 : 8);
      const hy = reach ? py + front * 6 - 2 : -22.7 + 2 * armSwing * front - armSwing ** 2 * 2;
      const mx = (px + hx) / 2 - side * (reach ? 0 : 2.1);
      const my = (py + hy) / 2 + 1.5;
      const armPoints = [px, py, mx, my, hx, hy - 1.6];
      line(ink, 7.2, ...armPoints);
      line(near ? coat[0] : coat[1], 4.7, ...armPoints);
      if (near || teacher) line(teacher ? cream : coat[2], 1.35, px - 0.8, py, mx - 0.8, my, hx - 0.8, hy - 3);
      if (enemy && near) {
        line(jersey[0], 7.3, px, py + 3.3, mx, my - 0.5);
        line(cream, 1.8, mx - 1.8, my - 2.4, mx + 1.6, my - 2.4);
      }
      cuff(hx, hy, mx, my);
      if (held) bag(hx, hy);
      oval(face, hx, hy, reach ? 4.4 : 2.6, reach ? 4.4 : 2.7, true);
      if (reach) line(blush, 1.35, hx - 1.2, hy + 0.3, hx + 2.5, hy + 0.3);
    }

    function schoolJacket(w, seam) {
      const open = untidy || knit || shirt;
      // The approved shirt and sweater stay tucked under the jacket.
      if (untidy || (open && !crestShirt && !schoolKnit)) {
        const hem = untidy ? -17.3 : -18.5;
        panel(lining, 1 - w, -22.3, w - 1, -22.3, w - 1, hem, 1, hem + 0.4, 1 - w, hem - 0.7);
        if (shirt || knit) {
          for (let x = 2.7 - w; x < w - 1.8; x += 3) {
            line(schoolKnit ? '#6486ab' : knit ? '#dd5c68' : '#f5fdff', 1.15, x, -21.5, x, hem - 1);
          }
        }
      }

      // Stand collar with a fine white liner, independent of the opening below.
      const neck = seam * 0.32;
      panel(coat[1], neck - 5.9, -42.1, neck + 5.9, -42.1,
        neck + 5.9, -38.6, neck, -38.1, neck - 5.9, -38.6);
      line('#fffdf0', 1.45, neck - 5.4, -41, neck, -40.6, neck + 5.4, -41);
      if (back) {
        line(ink, 1.3, -w + 1, -36.8, 0, -35, w - 1, -36.8);
        line(coat[1], 1.1, 0, -35, 0, -23);
        return;
      }

      line(coat[1], 1.6, seam, -40, seam, -22);
      if (!profile) {
        const pocket = diagonal ? seam - 6.4 : seam + 2.3;
        line(coat[1], 2.3, pocket, -33.6, pocket + 3.7, -33.6);
        line(coat[2], 1, pocket, -34.2, pocket + 3.7, -34.2);
      }
      const gap = (knit || shirt ? 4.3 : 3.8) - side;
      const join = knit || shirt ? -27.8 : -32;
      if (open) {
        const left = seam - gap, right = Math.min(w, seam + gap);
        panel(lining, left, -41.8, right, -41.8, right, join - 3.5,
          seam, join, left, join - 3.5);
        if (schoolKnit) {
          panel(cream, left, -41.8, right, -41.8, seam, -35.3);
          line('#8aa7c8', 1.4, left + .6, -39, seam, -34.4, right - .6, -39);
          line('#142a4d', 1, left + 1, -37.2, seam, -33, right - 1, -37.2);
        } else if (crestShirt) {
          line('#9bb2c2', 1, left+.5,-40, seam,-37.4, right-.5,-40);
          const crest = ctx.canvas?.ownerDocument?.getElementById('crest');
          if (crest?.naturalWidth) ctx.drawImage(crest, seam-1.8, -37, 5.7, 5.7);
          else oval(ink,seam+1,-34,1.4,1.7);
        } else if (knit) {
          line('#702339', 2.4, left + 1, -40, seam, -37.4, right - 0.8, -40);
          line('#ee8786', 1.2, left + 1, -38.7, seam, -36.2, right - 0.8, -38.7);
        } else if (shirt) {
          for (let x = left + 1.5; x < right; x += 2.7) line('#f5fdff', 1.25, x, -40.7, x, join - 3.9);
          line('#4797c0', 1.6, left + 0.6, -38.5, right - 0.6, -38.5);
        } else {
          panel(face, left + 0.5, -42, right - 0.5, -42, seam, -39);
          line('#9cb6c4', 1, seam, -38.3, seam, -33.5);
        }
      }
      // Open buttons follow the edge of the placket rather than disappearing.
      for (let i = 0; i < 5; i++) {
        const by = -36.8 + 3.45 * i;
        const offset = Math.min(1, Math.max(0, (join - by) / 3.5));
        const bx = open ? seam - (gap + 0.9) * offset : seam;
        oval(coat[1], bx, by, 1.65, 1.65);
        oval(gold, bx, by, 1.28, 1.28);
        oval('#fff0a3', bx - 0.35, by - 0.4, 0.56, 0.53);
      }
    }

    function practiceJacket(w, seam) {
      const folded = kendo ? '#8092aa' : '#90a4bc';
      panel(coat[0], -w,-28, w,-28, w+1.4,-19, 0,-20, -w-1.4,-19);
      if (back) {
        line(folded,1.2, -w+2,-38, 0,-36.5, w-2,-38);
        line(coat[1],1.2, 0,-36.5, 0,-28);
      } else {
        panel(face, seam-5,-42, seam+4,-42, seam,-36);
        line(folded,3.2, seam-5,-41, seam,-34, seam+1.6,-31);
        line(coat[0],1.4, seam-5,-41, seam,-34, seam+1.6,-31);
        line(folded,3.5, seam+4,-41, seam,-34, seam-5,-27);
        line(coat[0],1.65, seam+4,-41, seam,-34, seam-5,-27);
        if (shorinji && !profile) {
          const patch = Math.min(w-2.6,seam+4.5);
          oval('#893628',patch,-32.9,2.55,2.55);
          oval('#efbb71',patch,-32.9,1.55,1.55);
          oval('#7c2926',patch,-32.9,.92,.92);
        }
      }
      const sash = hero ? (kendo ? '#81e9fa' : '#fffff7') : '#101725';
      panel(sash, -w-.5,-28, w+.5,-28, w+.5,-24, -w-.5,-24);
      line(hero ? '#39bcd8' : '#596273',1.1, -w+.5,-26.9, w-.4,-26.9);
      if (!back || kendo) {
        const knot = back ? -seam : seam;
        line(ink,4, knot-3,-19.7, knot,-26, knot+4,-21.6);
        line(sash,2, knot-3,-19.7, knot,-26, knot+4,-21.6);
        oval(sash,knot,-25.6,2.3,1.9,true);
      }
    }

    // The two kendo hands move with the same shinai. Other stances use open
    // hands for a jacket grip or a higher, closer guard for the rapid strikes.
    function practiceArms() {
      const hiltX = side * (attack ? 11 : 6) - (1-side)*3.6;
      const hiltY = -29 + front * 1.2 - (attack ? 5 : 0);
      const dx = side * (attack ? 1 : .82) + (1-side)*.55;
      const dy = front * (attack ? .46 : .23) - (attack ? .04 : .57);
      const hands = [];
      for (const sign of [-1,1]) {
        const lunge = attack && (sign > 0 || !shorinji);
        const sx = sign * (width-.8) * (1-side*.82);
        const sy = -37.4 + sign*side;
        const fan = shorinji ? (sign<0 ? 10.7 : 13.9) : 14;
        const reach = lunge ? 24 : (shorinji ? 12.5 + 4*sign : 14 + 3*sign);
        const x = kendo ? hiltX+(sign>0 ? 9.5*dx : 0) : side*reach + sign*fan*(1-side);
        const y = kendo ? hiltY+(sign>0 ? 9.5*dy : 0) :
          (shorinji ? -39.6 : -31.5) + (lunge ? front*7 : sign*2 + step);
        const ex = (sx+x)*.5 + sign*(1-side)*(kendo ? 4.5 : 2.5);
        const ey = lunge ? (sy+y)*.5+1.5 : -26.5+sign;
        const points = [sx,sy,ex,ey,x,y];
        line(ink,8.6,...points);
        line(coat[0],6,...points);
        line(coat[1],1.7,sx+.9,sy,ex+1.2,ey+1,x+.8,y);
        if (shorinji && sign===-1) line(ink,2.9,sx,sy+1,(sx+ex)*.5,(sy+ey)*.5);
        hands.push([x,y]);
      }
      if (kendo) {
        ctx.save();
        ctx.translate(hiltX,hiltY);
        ctx.rotate(Math.atan2(dy,dx));
        const tip = 43 * Math.hypot(dx,dy), guard = 9.5 * Math.hypot(dx,dy) + 4;
        line(ink,4.2,-3,0,tip,0);
        line('#edbd64',2.35,-3,0,tip,0);
        line(cream,2.4,-3,0,guard,0);
        line('#754125',2.8,guard,-3.1,guard,3.1);
        for (const at of [tip*.72,tip-.5]) line(cream,1.6,at,-.9,at,.9);
        ctx.restore();
      }
      for (const [x,y] of hands) {
        oval(face,x,y,3.25,shorinji && !attack ? 4 : 3.2,true);
        line(blush,1,x-1.4,y+.7,x+1.4,y+.7);
      }
    }

    const nearLeg = depth < 0 ? -1 : 1;
    leg(-nearLeg);
    leg(nearLeg);
    ctx.translate(attack ? side * 3 : step * front * 0.55, bounce);
    const forwardStrike = carrying && attack && !back && !diagonal;
    if (training && back) practiceArms();
    if (!training && !forwardStrike) arm(-nearArm);
    const w = width;
    panel(coat[1], -w, -21, -w - 0.2, -38, -w + 3, -42, 0, -44, w - 3, -42, w + 0.2, -38, w, -21);
    panel(coat[0], -w, -23, -w, -38, -w + 3, -42, 0, -44, w - 2, -41, w - 2, -24, 2, -23);
    line(coat[2], 1.5, -w + 1, -33, -w + 1, -38, -w + 4, -41);
    if (clerk) {
      panel(blazer[0], -w + 1, -16, -w + 2, -37, w - 2, -37, w - 1, -16);
      line(gold, 1.35, -w + 2, -29, w - 1, -29);
      if (!back) line(cream, 2.5, 0, -34, 4, -34);
    }
    if (visitor) {
      panel(charcoal[0], -w + 1, -25, w - 1, -25, w + 2, -14, -w - 2, -14);
      for (const dx of [-4, 0, 4]) line('#55647d', 1, dx, -23, 1.4 * dx, -15);
    }
    const seam = side * (w - 1);
    if (training) practiceJacket(w,seam);
    else if (teacher) {
      line(cream, 2, -w, -37, 0, -33, w, -37);
      if (!back) {
        line(ink, 1.6, seam - 4, -41, seam, -29, seam + 3, -41);
        oval(ink, seam, -29, 2.6, 2.6);
        oval(gold, seam, -29, 1.7, 1.7);
        line(gold, 2.1, seam, -29, seam + 3.8, -28);
      }
    } else if (visitor || passer) {
      if (!back) {
        panel(cream, seam - 5.1, -41, seam + 4.3, -41, seam, -29.5);
        if (visitor) {
          line('#e66e68', 3, seam - 3.2, -36.8, seam, -35.3, seam + 3.2, -36.8);
          line('#e66e68', 1.9, seam, -35.3, seam + 0.6, -31.7);
        } else if (style === 0) line('#c24536', 2.6, seam, -37.6, seam, -30);
      }
    } else if (pupil) schoolJacket(w, seam);
    if (training) {
      if (!back) practiceArms();
    } else {
      if (forwardStrike) arm(-nearArm);
      arm(nearArm);
    }
    ctx.translate(1.05 * side, -52.7);
    head();
    ctx.restore();
  }

  window.JohokuPeople = { draw };
})();
