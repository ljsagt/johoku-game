// 放課後ブレイカー · the game cabinet owns neither the main loop nor its controls.
(() => {
  'use strict';

  const wall = 8, ceiling = 36, paddleY = 349, halfWidth = 72, radius = 6;
  const goal = 15;
  const words = [
    '校則', '追試', '赤点', '居残り', '補習', '反省文', '再提出',
    '朝練', '朝礼', '整列', '持久走', '点呼', '長話', '自習',
    '宿題', '小テスト', '早起き', '日直', '掃除', '当番', '説教'
  ];
  const candy = ['#ff8198', '#ffd573', '#70f1e3'];
  const shadow = ['#ad3664', '#ca7036', '#2187a2'];
  const notices = {
    校則: '校則を消すのは校則違反です。',
    朝礼: '朝礼廃止。詳細は明日の朝礼で。',
    補習: '補習廃止。全員参加の自習に変更。',
    追試: '追試は中止。追々試へ直行。',
    長話: '校長の「最後に」があと６回。',
    反省文: '反省文を消した理由を原稿用紙３枚で。'
  };
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  const clampPaddle = v => clamp(v, wall + halfWidth, 480 - wall - halfWidth);

  function create() {
    const bricks = words.map((word, i) => ({
      x: 18 + i % 7 * 64, y: 49 + Math.floor(i / 7) * 29,
      word, row: Math.floor(i / 7)
    }));
    let paddle = 240, lives = 3, status = 'ready', clock = 0;
    let x = paddle, y = paddleY - radius, vx = 0, vy = 0;
    let wait = 0, points = 0, lastRule = '', flash = 0;
    const dust = [], trail = [];
    const cleared = () => words.length - bricks.length;

    function serve() {
      vx = paddle > 240 ? -72 : 72;
      vy = -169;
      wait = 0;
      trail.length = 0;
    }

    function burst(cx, cy, color) {
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4;
        dust.push({
          x: cx, y: cy, vx: Math.cos(a) * (35 + i * 7), vy: Math.sin(a) * 90 - 56,
          color: i % 3 ? color : '#fffcec', life: 0.38 + (i % 4) * 0.065
        });
      }
    }

    function rebound() {
      y = paddleY - radius;
      const offset = (x - paddle) / halfWidth;
      let angle = offset * 1.04;
      // A well-centred catch gets a gentle aim assist. The edges give full steering.
      if (Math.abs(offset) < 0.28) {
        const nearest = bricks.reduce((a, b) =>
          Math.abs(a.x + 30 - x) < Math.abs(b.x + 30 - x) ? a : b);
        angle = Math.atan2(nearest.x + 30 - x, y - nearest.y - 12);
      }
      const speed = 177 + cleared() * 3;
      vx = Math.sin(angle) * speed;
      vy = -Math.cos(angle) * speed;
      burst(x, paddleY, '#8fffee');
    }

    function fly(dt) {
      const oldX = x, oldY = y;
      x += vx * dt;
      y += vy * dt;
      if (x < wall + radius || x > 480 - wall - radius) {
        x = clamp(x, wall + radius, 480 - wall - radius);
        vx = -vx;
      }
      if (y < ceiling + radius) {
        y = ceiling + radius;
        vy = Math.abs(vy);
      }
      if (vy > 0 && oldY <= paddleY - radius && y >= paddleY - radius &&
          Math.abs(x - paddle) <= halfWidth + radius) {
        rebound();
      }
      if (y > 374) {
        lives--;
        burst(x, 367, '#ff88ae');
        if (!lives) {
          status = 'lost';
        } else {
          wait = 0.88;
          x = paddle;
          y = paddleY - radius;
          trail.length = 0;
        }
        return;
      }
      if (y > 140) return;
      for (let i = 0; i < bricks.length; i++) {
        const b = bricks[i];
        const dx = x - clamp(x, b.x, b.x + 60);
        const dy = y - clamp(y, b.y, b.y + 24);
        if (dx * dx + dy * dy >= radius * radius) continue;
        if (Math.abs(dx) > Math.abs(dy)) vx = -vx;
        else vy = -vy;
        x = oldX;
        y = oldY;
        bricks.splice(i, 1);
        burst(b.x + 30, b.y + 12, candy[b.row]);
        flash = 1.6;
        lastRule = b.word;
        points += 100;
        if (cleared() === goal) {
          points += 100 * (lives - 1);
          status = 'won';
        }
        break;
      }
    }

    function step(dt, axis, pointerX, action) {
      dt = clamp(dt, 0, 0.25);
      clock += dt;
      flash = Math.max(0, flash - dt);
      for (let i = dust.length - 1; i >= 0; i--) {
        const p = dust[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 300 * dt;
        if (p.life <= 0) dust.splice(i, 1);
      }
      if (status === 'won' || status === 'lost') return;
      if (!axis && Number.isFinite(pointerX)) paddle = clampPaddle(pointerX);
      if (status === 'ready' && action) {
        status = 'playing';
        x = paddle;
        serve();
      }
      // Limit travel per collision test to less than half a ball radius.
      const steps = Math.ceil(dt * 120);
      for (let i = 0; i < steps; i++) {
        const t = dt / steps;
        if (axis) paddle = clampPaddle(paddle + axis * 420 * t);
        if (status === 'ready' || wait > 0) {
          x = paddle;
          if (wait > 0 && ((wait -= t) <= 0 || action)) serve();
        } else {
          fly(t);
          if (status !== 'playing') break;
        }
      }
      if (status === 'playing' && wait === 0) {
        trail.push([x, y]);
        if (trail.length > 7) trail.shift();
      }
    }

    function draw(ctx) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 480, 400);
      ctx.clip();
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fill = (left, top, width, height, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(left), Math.round(top), width, height);
      };
      const label = (text, tx, ty, size, color) => {
        ctx.font = (size > 16 ? '900 ' : '700 ') + size + 'px "Hiragino Sans", "Yu Gothic", sans-serif';
        ctx.fillStyle = color;
        ctx.fillText(text, tx, ty);
      };
      const ink = '#121337';
      const mint = '#7bfff0';
      const cream = '#ffefae';
      const sky = ctx.createLinearGradient(0, ceiling, 0, 361);
      sky.addColorStop(0, '#171b47');
      sky.addColorStop(0.45, '#644999');
      sky.addColorStop(0.72, '#f48385');
      sky.addColorStop(1, '#ffb870');
      fill(0, 0, 480, 400, sky);
      for (let i = 0; i < 28; i++) {
        const sx = 16 + i * 71 % 453, sy = 43 + i * 41 % 163;
        fill(sx, sy, 2, 2, '#c1b7ed');
        if (Math.sin(i + clock * 2) > 0.88) {
          fill(sx - 2, sy, 6, 1, '#ddd5ff');
          fill(sx, sy - 2, 1, 6, '#ddd5ff');
        }
      }
      for (let dy = -33; dy <= 33; dy += 3) {
        const w = Math.round(Math.sqrt(35 * 35 - dy * dy));
        fill(104 - w, 249 + dy, w * 2, dy > 0 ? 2 : 3, '#ffe598');
      }
      for (let i = 0; i < 8; i++) {
        const px = ((i * 181 + clock * 5) % 564) - 84;
        fill(px, 193 + i * 8, 44 + i * 5, 3, '#ffb599');
      }
      for (let i = 0; i < 30; i++) {
        const sy = 250 + i * 29 % 49;
        fill(i * 17, sy, 17, 320 - sy, '#78547e');
      }
      // East and west wings, roof fence, clock tower and warm classroom lights.
      fill(8, 286, 464, 84, '#302853');
      for (let i = 0; i < 47; i++) fill(9 + i * 10, 275, 2, 12, '#422b54');
      fill(8, 275, 464, 2, '#422b54');
      fill(8, 284, 464, 4, ink);
      for (let row = 0; row < 3; row++) {
        for (let j = 0; j < 28; j++) {
          const wx = 19 + j * 16, wy = 294 + row * 18;
          const lit = (j * 7 + row * 4) % 9 < 4;
          fill(wx, wy, 12, 12, lit ? '#ffb46c' : '#635783');
          fill(wx + 5, wy, 2, 12, '#3a3159');
          fill(wx, wy + 3, 12, 2, '#3a3159');
        }
      }
      fill(311, 245, 54, 109, '#24204b');
      fill(305, 241, 66, 5, ink);
      fill(322, 253, 32, 32, '#eb955c');
      fill(325, 256, 26, 26, cream);
      fill(337, 258, 3, 13, ink);
      fill(337, 268, 10, 3, ink);
      for (let i = 0; i < 4; i++) fill(321 + i * 10, 295, 5, 22, '#b47371');
      fill(0, 344, 480, 56, ink);
      for (const b of bricks) {
        fill(b.x - 1, b.y - 1, 62, 27, ink);
        fill(b.x, b.y, 60, 25, shadow[b.row]);
        fill(b.x, b.y, 60, 22, candy[b.row]);
        fill(b.x + 2, b.y, 56, 2, '#fff4d8');
        label(b.word, b.x + 30, b.y + 12, b.word.length === 4 ? 12 : 14, ink);
      }
      fill(0, 0, 480, 36, ink);
      fill(0, 34, 480, 2, mint);
      label('得点', 32, 18, 13, mint);
      label(String(points).padStart(5, '0'), 88, 18, 18, cream);
      label('消した校則　' + cleared() + ' / ' + goal, 240, 18, 15, '#fff8da');
      label('残球', 382, 18, 13, mint);
      for (let i = 0; i < 3; i++) {
        const color = lives > i ? '#ff9eac' : '#454063';
        fill(408 + i * 21, 12, 11, 11, color);
        fill(410 + i * 21, 10, 7, 15, color);
        fill(406 + i * 21, 14, 15, 7, color);
      }
      for (const left of [0, 472]) {
        fill(left, 36, 8, 336, ink);
        fill(left + 2, 36, 4, 336, '#6553af');
        for (let j = 0; j < 12; j++) fill(left + 3, 38 + j * 28, 2, 10, mint);
      }
      fill(paddle - halfWidth, paddleY, 144, 14, '#2867a5');
      fill(paddle - halfWidth, paddleY, 144, 10, mint);
      fill(paddle - 66, paddleY, 132, 3, '#fffde3');
      fill(paddle - 20, paddleY + 5, 40, 4, '#166084');
      for (const end of [-72, 60]) fill(paddle + end, paddleY + 2, 12, 10, '#ec5095');
      if (status !== 'lost') {
        trail.forEach(([tx, ty], i) => {
          const r = i * 0.45 + 1;
          ctx.globalAlpha = (i + 1) / 9;
          fill(tx - r, ty - r, 2 * r, 2 * r, '#ffda6a');
        });
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fillStyle = '#fffceb';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#752f56';
        ctx.stroke();
        ctx.fill();
      }
      for (const p of dust) {
        ctx.globalAlpha = Math.min(1, p.life * 4);
        fill(p.x, p.y, 4, 3, p.color);
      }
      ctx.globalAlpha = 1;
      fill(9, 373, 462, 1, '#4b4882');
      if (status === 'playing') {
        const notice = notices[lastRule] || lastRule + 'を廃止！';
        const feedback = wait > 0 ? 'もう１球！　自動で再開' :
          flash > 0 ? notice + '　＋100' : '左右移動 ／ ドラッグで打ち返せ';
        label(feedback, 240, 387, 14, flash > 0 ? cream : mint);
      } else {
        const ready = status === 'ready', won = status === 'won';
        const title = ready ? '放課後ブレイカー' : won ? '下校成功！' : '追試決定！';
        const sub = ready ? 'チョーク玉で校則を15枚消せ！' :
          won ? '校則は消えた。宿題は残った。' : '居残りは、もう１プレイ分。';
        fill(70, 147, 340, 3, mint);
        fill(64, 151, 352, 78, '#201b48');
        fill(70, 230, 340, 3, '#ff77ad');
        label(title, 241, 182, 33, '#c64270');
        label(title, 240, 179, 33, cream);
        label(sub, 240, 213, 15, '#fff9ef');
        label(ready ? '決定でスタート　／　左右移動・ドラッグ' :
          '最終得点　' + String(points).padStart(5, '0'), 240, 387, 14, mint);
      }
      ctx.beginPath();
      ctx.restore();
    }

    return { step, draw, get status() { return status; }, get score() { return points; } };
  }
  window.JohokuArcade = { create };
})();
