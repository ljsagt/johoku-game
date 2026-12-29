// All positions are floor coordinates in the 960 × 600 room. Only combatants
// have resolve. The school profile owns inventory, HP and long-term progress.
(() => {
  'use strict';

  const tau = Math.PI * 2;
  const ink = '#142b3e', cream = '#fff7df', gold = '#ffcf63', mint = '#6ff7d0', red = '#ed654f';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
  const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const board = {x: 480, y: 155}, door = {x: 808, y: 155};

  function closest(point, list) {
    let best, range = Infinity;
    for (const item of list) {
      const d = distance(point, item);
      if (d < range) { best = item; range = d; }
    }
    return best;
  }

  function person(x, y, kind, variant) {
    return {x, y, kind, variant, phase: 0, dir: Math.PI / 2, moving: false, attack: 0};
  }

  function move(actor, target, step) {
    const dx = clamp(target.x, 65, 895) - actor.x, dy = clamp(target.y, 161, 544) - actor.y;
    const length = Math.hypot(dx, dy);
    actor.moving = length > .01;
    if (!actor.moving) return;
    const travel = Math.min(length, step);
    actor.x += travel * dx / length;
    actor.y += travel * dy / length;
    actor.dir = Math.atan2(dy, dx);
    actor.phase = (actor.phase + travel * .062) % tau;
  }

  function create({kind, year, label, profile: p, practice = false, onToast = () => {}, onSound = () => {}}) {
    const room = ['soccer','relay'].includes(kind) ? 'turf' : kind;
    const match = kind.endsWith('Match') ? kind.slice(0, -5) : '';
    const dressed = match && p.clothes?.includes(match + 'Gi');
    const classroom = kind === 'classroom', pool = kind === 'pool';
    const leader = practice ? '巡回顧問' : {
      judoMatch:'柔道部の先輩', kendoMatch:'剣道部の先輩', shorinjiMatch:'少林寺拳法部の先輩',
      classroom: ({3: '代筆屋', 5: '校正委員長'})[year] || '仮入部主任',
      pool: '点検主任', dojo: '怒号の顧問', soccer: '十頁大将', relay: 'ゾノ', turf: '肉'
    }[kind];
    const teacher = !match && !pool && kind !== 'relay' && (!classroom || practice || ![3,5].includes(year));
    const player = person(480, 450, 'hero', 0);
    player.dir = -Math.PI / 2;
    const enemies = [], effects = [], shots = [], loot = [];
    const cards = [{x: 174, y: 440, text: '永'}, {x: 470, y: 235, text: '久'}, {x: 778, y: 455, text: '補習'}];
    const inspector = person(480, 317, 'teacher', 2);
    let status = 'playing', time = 0, destination, boss, alert = 0;
    let focus = null, cursor = null, pendingShot = false, chasing = false;
    let cooldown = 0, invincible = 0, shielded = false, nextTip = 0;
    let armed = false, openUntil = 0, returnAt = 0, resetAt = 0;
    let covered = false, miscount = false;
    let objected = 0, nextObjection = 0;
    const club = p.club === match ? '' : p.club;
    let combo = 0, diskRead = false;
    const entryAt = 6;
    const reserves = !practice && ((kind === 'relay' && year === 4) || (kind === 'turf' && year === 6))
      ? [{at: 13.5, x: 85, y: 285, variant: 4}, {at: 18.5, x: 875, y: 415, variant: 5}] : [];
    const gear = id => p.equipped === id;
    const skill = i => p.ability?.[i] || 0;
    const teacherPresent = () => status === 'playing' && teacher && !!boss;
    const canObject = () => teacherPresent() && time + 1e-8 >= nextObjection;
    const canLawyer = () => teacherPresent() &&
      (kind !== 'turf' || (miscount && boss.resolve * 2 <= boss.max));
    const weaponRange = () => (p.weapon === 3 ? 112 : p.weapon === 2 ? 440 : 360) * (gear('ruler') ? 1.4 : 1);
    const cost = () => p.weapon === 3 ? 0 : p.weapon === 2 ? 3 : 1;

    function enemyAt(x, y) {
      const hits = enemies.filter(foe => foe.resolve > 0 && Math.abs(x - foe.x) <= 34 &&
        y >= foe.y - (foe === boss ? 85 : 71) && y <= foe.y + 16);
      return closest({x, y: y + 30}, hits);
    }

    const isEnemy = (x, y) => status === 'playing' && !!enemyAt(x, y);

    function clearAim() {
      focus = cursor = null;
      pendingShot = chasing = false;
    }

    // Lock the actor, not the patch of floor the actor occupied on pointerdown.
    // A released tap is owed one shot. A held pointer can keep firing while moving.
    function select(input) {
      const point = input.fire && input.aim;
      if (point && (!cursor || cursor.x !== point.x || cursor.y !== point.y)) {
        const hit = enemyAt(point.x, point.y);
        if (hit || !cursor) {
          focus = hit;
          pendingShot = chasing = !!hit;
        }
      }
      cursor = point && {x: point.x, y: point.y};
      if (input.x || input.y || input.target || destination || (input.fire && !point)) {
        pendingShot = chasing = false;
      }
      if ((!point && !pendingShot) || focus?.resolve === 0) clearAim();
    }

    function opponent(x, y, style, variant, resolve, wait) {
      const foe = Object.assign(person(x, y, style, variant), {
        resolve, max: resolve, wait, turn: 0, silence: 0, slot: enemies.length
      });
      enemies.push(foe);
      return foe;
    }

    if (match) {
      boss = opponent(480,212,'enemy',3,330+year*24,.75);
      openingAssist();
    } else if (!pool) {
      const positions = [[255, 278], [693, 268], [121, 395], [837, 391]];
      for (let i = 0; i < (kind === 'relay' || kind === 'turf' ? 4 : year > 1 ? 3 : 2); i++) {
        opponent(...positions[i], 'enemy', i, 44 + 5 * year, 1.25 + i * .63);
      }
    }

    function tip(text) {
      if (time >= nextTip) { onToast(text); nextTip = time + 2.3; }
    }

    function burst(x, y, color, text = '', radius = 40) {
      effects.push({type: 'burst', x, y, color, text, radius, age: 0, life: .69});
    }

    function finish(outcome) {
      status = outcome;
      destination = null;
      clearAim();
      shots.length = 0;
      for (const foe of enemies) {
        foe.cast = foe.dash = null;
        if (outcome === 'won') foe.resolve = 0;
      }
    }

    function drop(foe) {
      const slot = foe.slot;
      const item = {x: foe.x, y: foe.y, born: time};
      if (slot === 1) {
        const amount = practice ? 10 : 30;
        loot.push({...item, type: 'money', amount, title: amount + '円', color: gold});
      } else if (slot === 2 && !practice) {
        loot.push({...item, type: 'bento', amount: 1, title: '弁当', color: '#ffb2b3'});
      } else {
        const amount = practice ? 1 : 3;
        loot.push({...item, type: 'chalk', amount, title: 'チョーク×' + amount, color: mint});
      }
    }

    function collect() {
      for (let i = loot.length - 1; i >= 0; i--) {
        const item = loot[i];
        if (distance(player, item) > 54) continue;
        const amount = item.type === 'chalk' ? Math.min(12 - p.chalk, item.amount) : item.amount;
        if (amount <= 0) continue;
        p[item.type] = (p[item.type] || 0) + amount;
        onSound('tap');
        loot.splice(i, 1);
        const label = item.type === 'chalk' ? 'チョーク×' + amount : item.title;
        burst(item.x, item.y - 48, item.color, '＋' + label, 35);
      }
    }

    function loseResolve(foe, amount) {
      const points = Math.round(amount * (foe.weak > time ? 2 : 1));
      foe.resolve = Math.max(0, foe.resolve - points);
      burst(foe.x, foe.y - 34, gold, '−' + points);
      if (foe.resolve) return;
      foe.retired = time;
      foe.cast = foe.dash = null;
      burst(foe.x, foe.y, mint, '降参', 65);
      if (foe === boss) finish('won');
      else if (foe.kind === 'enemy') drop(foe);
    }

    function hit(amount, shout = false) {
      if (time < invincible || status !== 'playing') return;
      invincible = time + (pool ? 2.5 : .73);
      if ((club === 'rugby' || club === 'judo') && !covered) {
        covered = true;
        if (club === 'judo') {
          for (const foe of enemies) if (foe.resolve && !foe.cast && !foe.dash && distance(player,foe)<155) {
            foe.silence = Math.max(foe.silence,time+1.5);
          }
        }
        burst(player.x, player.y - 42, mint, club === 'judo' ? '柔道部の受け身！' : '味方がカバー！', 65);
        return;
      }
      if (gear('shield') && !shielded) {
        shielded = true;
        burst(player.x, player.y, mint, '特になし！', 65);
        return;
      }
      const damage = Math.max(1, Math.round(amount * (shout && gear('slipper') ? .5 : 1)
        * (1 - skill(0) * .08)));
      p.hp = Math.max(0, p.hp - damage);
      onSound('hit');
      burst(player.x, player.y - 32, red, '−' + damage, 48);
      if (p.hp === 0) finish('lost');
    }

    function fire(aim) {
      if (pool || time < cooldown) return false;
      const eraser = p.weapon === 3, sling = p.weapon === 2;
      if (p.chalk < cost()) {
        pendingShot = false;
        tip('チョーク不足！　黒板で補給か、黒板消しに持ち替えよう');
        return false;
      }
      const range = weaponRange();
      const active = enemies.filter(e => e.resolve > 0);
      const nearby = active.filter(e => distance(e, player) <= range);
      if (focus && !nearby.includes(focus)) return false;
      const first = focus || closest(aim ? {x: aim.x, y: aim.y + 30} : player, nearby);
      if (!eraser && !first) {
        if (active.length) tip('射程外！　少し近づこう');
        return false;
      }
      const damage = (eraser ? 11 + Math.floor(p.level / 2) : (sling ? 28 : 14) + p.level)
        * (gear('stamp') ? 1.25 : 1) * (eraser ? 1 : 1 + .1 * skill(1));
      p.chalk -= cost();
      pendingShot = false;
      onSound(eraser ? 'dust' : 'chalk');
      cooldown = time + (eraser ? .48 : sling ? .64 : .4);
      player.attack = time + .19;
      if (first) player.dir = angle(player, first);
      if (eraser) {
        burst(player.x, player.y, cream, '', range);
        effects.push({type: 'sweep', x: player.x, y: player.y - 20, dir: player.dir, range, age: 0, life: .31});
        for (const foe of nearby) if (foe.resolve) loseResolve(foe, damage);
      } else {
        // One sling shot cannot bounce back and farm a single opponent.
        let from = player, to = first;
        const struck = new Set();
        const count = sling ? (gear('answer') ? 5 : 3) : 1;
        while (to && struck.size < count && status === 'playing') {
          effects.push({type: 'trail', x: from.x, y: from.y - 29, tx: to.x, ty: to.y - 29,
            age: 0, life: .24, color: sling ? gold : cream});
          loseResolve(to, damage);
          struck.add(to);
          from = to;
          to = closest(from, active.filter(e => !struck.has(e) && distance(e, from) < range));
        }
      }
      if (club === 'shorinji' && first && ++combo % 3 === 0 && status === 'playing') {
        const allyTarget = first.resolve ? first : nearby.find(e=>e.resolve);
        if (allyTarget) {
          burst(allyTarget.x,allyTarget.y-55,mint,'少林寺拳法部・連撃！',56);
          for (const side of [-1,1]) if (allyTarget.resolve) {
            effects.push({type:'trail',x:allyTarget.x+side*80,y:allyTarget.y-36,tx:allyTarget.x,ty:allyTarget.y-16,age:0,life:.33,color:mint});
            loseResolve(allyTarget,12);
          }
        }
      }
      return true;
    }

    function openingAssist() {
      if (club !== 'hand' && club !== 'kendo') return;
      boss.silence = time + 2;
      if (club === 'kendo') loseResolve(boss, 30);
      burst(boss.x, boss.y - 72, mint, club === 'kendo' ? '剣道部の先手！' : '味方の援護！', 56);
    }

    function enter() {
      if (!boss) {
        const style = practice ? 1 : ({dojo: 2, soccer: 1, relay: 3})[kind] || 0;
        boss = opponent(classroom ? 808 : 480, 197, teacher ? 'teacher' : 'enemy', style,
          (practice ? 450 : 690) + 75 * year, 1);
        openingAssist();
      }
      if (!classroom) return;
      openUntil = time + 1;
      if (!armed) return;
      // In a student-led chapter the teacher at the door is a separate opponent.
      const visitor = teacher ? boss : opponent(808, 185, 'teacher', 1, 92, 1);
      visitor.x = 808;
      visitor.y = 188;
      visitor.silence = Math.max(visitor.silence, time) + 4;
      visitor.cast = visitor.dash = null;
      armed = false;
      resetAt = time + 10;
      burst(808, 162, cream, '', 132);
      effects.push({type: 'drop', x: 808, y: 20, age: 0, life: .34});
      onSound('door');
      loseResolve(visitor, Math.round(visitor.max * .38) * (gear('eraser') ? 2 : 1));
      onToast('黒板消しが命中！　顧問は' + Math.round(visitor.silence - time) + '秒間沈黙');
    }

    function interact(item) {
      if (item === board) {
        if (pool) {
          if (cards.length) { tip('先に水面の札を３枚集めよう'); return; }
          burst(480, 155, mint, '補習撤回！', 125);
          finish('won');
        } else {
          p.chalk = 12;
          onSound('tap');
          burst(480, 164, cream, '補給 12', 56);
        }
      } else if (item === door) {
        if (armed || resetAt > time) return;
        armed = true;
        onSound('stamp');
        returnAt = boss ? time + 1.9 : entryAt;
        onToast('黒板消しを扉にセット！');
      } else {
        if (inSight()) return;
        cards.splice(cards.indexOf(item), 1);
        onSound('tap');
        burst(item.x, item.y, mint, item.text, 64);
        onToast(cards.length ? '札を回収　残り' + cards.length + '枚' : '３枚そろった！　掲示板へ');
      }
    }

    function nearestUse() {
      if (pool && cards.length) return closest(player, cards);
      if (classroom && !armed && time >= resetAt && distance(player, door) < distance(player, board)) return door;
      return board;
    }

    // Reach across to set the eraser, leaving a clear space for the new arrival.
    function inReach(item) {
      return distance(player, item) < (item === door ? 91 : 27);
    }

    function act(name) {
      if (status !== 'playing') return false;
      if (name === 'cancel') {
        clearAim();
        destination = null;
        return true;
      }
      if (['fire','board','door','use'].includes(name)) clearAim();
      if (name === 'fire') return fire(null);
      if (name === 'miss') {
        if (!canObject()) return false;
        nextObjection = time + 2.5;
        return true;
      }
      // The main game validates the answer. Only count it once, in battle time.
      if (name === 'object') {
        if (!canObject()) return false;
        objected++;
        nextObjection = time + 3.5;
        if (objected === 3) {
          boss.retired = time;
          boss.moving = false;
          finish('won');
          onToast('号令大暴走！ 「命令だ、命令を撤回する！」');
        } else {
          burst(boss.x, boss.y - 48, mint, '矛盾！ ' + objected + ' / 3', 70);
          onToast(objected === 1 ? '「黙って返事しろ！」' : '「各自、全体行動だ！」');
        }
        return true;
      }
      if (name === 'lawyer') {
        if (!canLawyer()) return false;
        onToast('強制指導が撤回された！');
        finish('won');
        return true;
      }
      if (name === 'eat') {
        if (p.hp >= p.maxHp || p.bento < 1) {
          tip(p.bento < 1 ? '弁当は空っぽだ' : '今はお腹いっぱいだ');
          return false;
        }
        const heal = Math.min(p.maxHp - p.hp, gear('box') ? p.maxHp : 40);
        p.bento--;
        onSound('crunch');
        p.hp += heal;
        burst(player.x, player.y - 24, mint, '＋' + heal, 68);
        return true;
      }
      if (name === 'door' && (!classroom || armed || resetAt > time)) return false;
      if (!['door','board','use'].includes(name)) return false;
      destination = name === 'use' ? nearestUse() : name === 'door' ? door : board;
      if (inReach(destination)) {
        interact(destination);
        destination = null;
      }
      return true;
    }

    function walk(dt, input) {
      const dx = input.x || 0, dy = input.y || 0;
      const water = pool && player.x > 95 && player.x < 865 && player.y > 212 && player.y < 525;
      const speed = 240 * (1 + .05 * skill(2)) * (club === 'track' ? 1.05 : 1) * (water ? .74 : 1);
      player.moving = false;
      if (input.target) destination = null;
      if (dx || dy) {
        destination = null;
        move(player, {x: player.x + dx * 30, y: player.y + dy * 30}, speed * dt);
      } else if (destination || input.target) {
        move(player, destination || input.target, speed * dt);
      } else if (chasing && p.chalk >= cost() && distance(player, focus) > weaponRange()) {
        move(player, focus, speed * dt);
      }
      if (destination && inReach(destination)) {
        interact(destination);
        destination = null;
      }
    }

    function inSight() {
      return distance(player, inspector) < 250 &&
        Math.cos(angle(inspector, player) - inspector.dir) > Math.cos(.56);
    }

    function inspect(dt) {
      const patrolTime = club === 'soccer' ? time - .2 * Math.min(time, 15) : time;
      const pace = patrolTime * (gear('watch') ? .72 : 1);
      inspector.x = 480 + 220 * Math.sin(pace * .64);
      inspector.dir = Math.PI / 2 + 2.25 * Math.sin(pace * 1.04);
      inspector.moving = true;
      inspector.phase = (pace * 7) % tau;
      alert = clamp(alert + (inSight() && time >= invincible ? .87 : -.62) * dt, 0, 1);
      if (alert >= 1) {
        alert = 0;
        hit(22);
        onToast('点検に引っかかった！　光の外へ');
      }
      if (status !== 'playing') return;
      const card = closest(player, cards);
      if (card && distance(player, card) < 28) {
        if (destination === card) destination = null;
        interact(card);
      }
      if (!cards.length && distance(player, board) < 32) interact(board);
    }

    function prepare(foe) {
      if (foe===boss && teacher && gear('disk') && !diskRead) {
        diskRead=true;
        foe.wait=2.75;
        // Keep the first tactic in the queue. The final arithmetic error must still happen.
        burst(foe.x,foe.y-46,mint,'号令を上書き！',89);
        onSound('stamp');
        return;
      }
      const turn = foe.turn++;
      let type = 'sheet', text = '回覧！', radius = 0;
      if (foe === boss) {
        if (match === 'judo') {
          type='throw';text='一本背負い';radius=122;
        } else if (match === 'kendo') {
          type='dash';text='踏み込み面';
        } else if (match === 'shorinji') {
          type='pair';text='連撃・一の手';radius=138;
        } else if (practice) {
          type = 'patrol'; text = '立ち止まるな！'; radius = 80;
        } else if (kind === 'dojo') {
          type = 'shout'; text = turn % 2 ? '反響！　静かに！' : '静かにしろおお！';
          radius = turn % 2 ? 191 : 146;
        } else if (kind === 'soccer') {
          type = turn % 2 ? 'ball' : 'pages'; text = turn % 2 ? '右向け右！' : '一字につき十頁だ！';
        } else if (kind === 'relay') {
          type = turn % 2 ? 'baton' : 'dash'; text = turn % 2 ? 'バトンは投げろ！' : '全員アンカー！';
        } else if (kind === 'turf') {
          type = turn % 2 ? 'dash' : 'shout'; text = turn % 2 ? '余った１人は笛！' : '15人で８組！';
          if (type === 'shout') radius = 156;
        } else if (year === 5) {
          type = 'pen'; text = '全方位、朱入れ！';
        } else if (year === 3) {
          type = 'letter'; text = '全員に同じ手紙！';
        } else {
          text = '見学も入部だ！';
        }
      }
      const windup = (match ? .68 : foe === boss ? 1.04 : .8) + (club === 'study' ? .3 : 0);
      const center = type === 'patrol' ? player : foe;
      if (type === 'dash' || type === 'shout') onSound('whistle');
      foe.cast = {type, text, radius, x: center.x, y: center.y,
        dir: angle(foe, player), start: time, end: time + windup};
      if (type === 'dash') {
        // Clip the entire lane once. Clamping each step independently lets a
        // diagonal charge slide along a wall and hit someone outside the lane.
        const cast = foe.cast;
        const dx = Math.cos(cast.dir), dy = Math.sin(cast.dir);
        const edgeX = dx ? ((dx < 0 ? 65 : 895) - cast.x) / dx : Infinity;
        const edgeY = dy ? ((dy < 0 ? 161 : 544) - cast.y) / dy : Infinity;
        const slowed = club === 'soccer' ? clamp(15 - cast.end, 0, .51) : 0;
        // A shorter rugby tackle leaves a chance to counter the miscount at close range.
        const tackle = kind === 'turf' ? Math.max(200, distance(foe, player) + 80) : Infinity;
        cast.length = Math.min(edgeX, edgeY, tackle, 620 * (.51 - .2 * slowed) * (gear('watch') ? .72 : 1));
        cast.target = {x: cast.x + dx * cast.length, y: cast.y + dy * cast.length};
      }
    }

    function release(foe) {
      const cast = foe.cast;
      const {type, dir, x, y, radius} = cast;
      foe.cast = null;
      foe.wait = match ? .98 : foe === boss ? 1.72 : 2.96;
      foe.attack = time + .27;
      if (type === 'dash') {
        foe.dash = {...cast, until: time + .51};
      } else if (radius) {
        burst(x, y, red, '', radius);
        if (distance({x,y}, player) < radius) {
          if (type === 'throw') {
            const before=p.hp;
            hit(dressed ? 12 : 24);
            if (p.hp<before) {
              player.x=clamp(x-113*Math.cos(dir),65,895);
              player.y=clamp(y-113*Math.sin(dir),161,544);
              burst(player.x,player.y,gold,'一本！',53);
            }
          } else hit(type==='second'?16:13, type === 'shout');
        }
        if (type==='pair' && status==='playing') {
          foe.cast={type:'second',text:'連撃・二の手',dir,radius:126,
            x:x+Math.cos(dir)*68,y:y+Math.sin(dir)*68,start:time,end:time+.8+(club === 'study' ? .3 : 0)};
        }
      } else {
        const n = ({pages: 10, pen: 12, letter: 5, baton: 1})[type] || (foe === boss ? 3 : 1);
        for (let i = 0; i < n; i++) {
          const a = dir + (type === 'pen' ? i * tau / n : (i - (n - 1) / 2) * (n === 10 ? .165 : .29));
          const speed = type === 'ball' ? 375 : type === 'baton' ? 450 : 235;
          shots.push({type, x, y, damage: foe === boss ? 11 : 5, dir: a,
            vx: speed * Math.cos(a), vy: speed * Math.sin(a)});
        }
      }
    }

    function advance(foe, dt) {
      foe.moving = false;
      if (!foe.resolve || time < foe.silence || time < foe.weak) return;
      const stride = dt * (club === 'soccer' && time < 15 ? .8 : 1);
      if (foe.dash) {
        const {dir, x, y, target, length, until} = foe.dash;
        move(foe, target, stride * 620);
        const along = (player.x - x) * Math.cos(dir) + (player.y - y) * Math.sin(dir);
        if (foe.moving && along >= 0 && along <= length && distance(foe, player) < 44)
          hit(match === 'kendo' ? (dressed ? 13 : 26) : 14);
        if (time >= until && status === 'playing') {
          foe.dash = null;
          if (kind === 'turf') {
            miscount = true;
            foe.weak = time + (club === 'study' ? 3.6 : 2.6);
            burst(foe.x, foe.y, gold, '２人足りない！', 72);
          }
        }
        return;
      }
      if (foe.cast) {
        if (time >= foe.cast.end) release(foe);
        return;
      }
      foe.wait -= dt;
      if (match) {
        const range = match==='kendo' ? 275 : match==='judo' ? 105 : 120;
        if (distance(foe,player)>range-12) move(foe,player,stride*164);
        foe.dir=angle(foe,player);
        if (foe.wait<=0 && distance(foe,player)<=range) prepare(foe);
        return;
      }
      const facing = foe.slot * 2.4 + .6;
      const spot = {x: player.x + 96 * Math.cos(facing), y: player.y + 94 * Math.sin(facing)};
      move(foe, spot, stride * (foe === boss ? 100 : 78));
      foe.dir = angle(foe, player);
      if (foe.wait <= 0 && distance(foe, player) < (foe === boss ? 240 : 340)) prepare(foe);
    }

    // Keep the student's head and torso visible when surrounded, even at a wall.
    function separate(foe, other, rx, ry) {
      const dx = (foe.x - other.x) / rx, dy = (foe.y - other.y) / ry;
      const d = Math.hypot(dx, dy);
      if (d >= 1) return;
      const x = other.x + (d ? dx / d : 1) * rx;
      const y = other.y + (d ? dy / d : 0) * ry;
      foe.x = x < 65 ? other.x + rx : x > 895 ? other.x - rx : x;
      foe.y = y < 161 ? other.y + ry : y > 544 ? other.y - ry : y;
    }

    function tick(dt, input) {
      time += dt;
      for (let i = effects.length - 1; i >= 0; i--) {
        effects[i].age += dt;
        if (effects[i].age >= effects[i].life) effects.splice(i, 1);
      }
      select(input);
      walk(dt, input);
      if (status !== 'playing') return;
      if (pool) { inspect(dt); return; }
      collect();
      if ((!boss && time + 1e-8 >= entryAt) || (armed && time + 1e-8 >= returnAt)) enter();
      if (reserves.length && time >= reserves[0].at) {
        const arrival = reserves.shift();
        const y = distance(arrival, player) < 125 ? 700 - arrival.y : arrival.y;
        opponent(arrival.x, y, 'enemy', arrival.variant, 38, 1.6);
        burst(arrival.x, y - 65, gold, '援軍！', 58);
      }
      if ((input.fire || pendingShot) && status === 'playing') fire(input.aim);
      const pace = dt * (gear('watch') ? .72 : 1);
      for (const foe of enemies) {
        if (status !== 'playing') return;
        const charging = !!foe.dash;
        advance(foe, pace);
        // A crowd cannot push the runner away from a committed start or end.
        if (!foe.resolve || charging || foe.dash || foe.cast?.type === 'dash' || (match&&foe.cast)) continue;
        for (const other of enemies) {
          if (other === foe) break;
          if (other.resolve) separate(foe, other, 47, 72);
        }
        separate(foe, player, 62, 90);
      }
      for (let i = shots.length - 1; i >= 0 && status === 'playing'; i--) {
        const shot = shots[i];
        shot.x += shot.vx * pace;
        shot.y += shot.vy * pace;
        if (distance(player, shot) < 24) {
          shots.splice(i, 1);
          hit(shot.damage);
        } else if (shot.x < 24 || shot.x > 936 || shot.y < 130 || shot.y > 575) {
          shots.splice(i, 1);
        }
      }
    }

    function step(dt, input = {}) {
      // Substeps keep the fastest tackle from skipping over the player's hit area.
      while (dt > 1e-8 && status === 'playing') {
        const delta = Math.min(1 / 60, dt);
        tick(delta, input);
        dt -= delta;
      }
    }

    function draw(ctx) {
      const pulse = Math.sin(time * 5);
      const left = Math.ceil(entryAt - time);
      ctx.save();
      globalThis.JohokuRooms.draw(ctx, room, {time, year, label, armed, open: time < openUntil});
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.lineJoin = ctx.lineCap = 'round';

      function font(size) {
        ctx.font = 'bold ' + size + 'px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
      }
      function text(str, x, y, size, color = cream, outline = false) {
        font(size);
        if (outline) {
          ctx.lineWidth = 4;
          ctx.strokeStyle = ink;
          ctx.strokeText(str, x, y);
        }
        ctx.fillStyle = color;
        ctx.fillText(str, x, y);
      }
      function box(x, y, w, h, color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
      }
      function line(x, y, x2, y2, color, width) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x2, y2);
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      function oval(x, y, rx, ry, stroke, fill, width = 2) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, tau);
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
      }
      function tag(str, x, y, color = cream) {
        font(17);
        const w = ctx.measureText(str).width + 20;
        box(x - w/2, y - 14, w, 28, '#102338ee');
        box(x - w/2, y + 12, w, 2, color);
        text(str, x, y, 17, color);
      }
      function bar(x, y, w, ratio, color) {
        box(x - w/2 - 2, y - 2, w + 4, 10, ink);
        box(x - w/2, y, w, 6, '#445265');
        box(x - w/2, y, w * ratio, 6, color);
        box(x - w/2, y, w * ratio, 2, '#ffffff68');
      }

      function forecast(foe) {
        const {type, start, end, dir, radius, x, y} = foe.cast;
        const progress = (time - start) / (end - start);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(dir);
        if (radius) {
          oval(0, 0, radius, radius, '#ab3329', '#f3442934', 5);
          oval(0, 0, radius * progress, radius * progress, cream, '#ed512348', 2);
        } else if (type === 'pen') {
          for (let i = 0; i < 12; i++) {
            ctx.rotate(tau/12);
            line(0,0,245,0,'#aa1e2988',4);
            line(0,0,progress*245,0,'#ffe382',2);
          }
        } else if (type === 'dash') {
          const length = foe.cast.length;
          box(0, -44, length, 88, '#ff4c334a');
          for (const sign of [-1,1]) {
            line(0, sign * 44, length, sign * 44, red, 4);
            for (let i = 0; i < 4; i++) {
              const x = 20 + i * 73 + (progress * 140) % 30;
              if (x + 15 > length) break;
              line(x, sign * 17, x + 15, 0, cream, 4);
            }
          }
        } else {
          const arc = type === 'pages' ? .745 : type === 'letter' ? .58 : foe === boss && type !== 'baton' ? .29 : 0;
          const d = foe === boss ? 380 : 290;
          if (arc) {
            ctx.beginPath();
            ctx.moveTo(0,0);
            ctx.arc(0,0,d,-arc,arc);
            ctx.closePath();
            ctx.fillStyle = '#ff302132';
            ctx.fill();
          }
          ctx.setLineDash([10, 7]);
          for (const a of arc ? [-arc, arc] : [0]) {
            line(0, 0, d * Math.cos(a), d * Math.sin(a), '#b33227', 5);
            line(0, 0, d * Math.cos(a), d * Math.sin(a), '#ffe393', 2);
          }
        }
        ctx.restore();
      }

      function poolMarkers() {
        ctx.beginPath();
        ctx.moveTo(inspector.x, inspector.y);
        ctx.arc(inspector.x, inspector.y, 250, inspector.dir - .56, inspector.dir + .56);
        ctx.closePath();
        ctx.fillStyle = alert > .5 ? '#f054396e' : '#ffdd5c72';
        ctx.fill();
        ctx.strokeStyle = cream;
        ctx.lineWidth = 2;
        ctx.stroke();
        for (const item of cards) {
          const {x, y} = item;
          const bob = Math.sin(time * 3 + x) * 4;
          oval(x,y,36 + bob,9,cream,'#10618a80');
          box(x-24,y-50+bob,48,40,ink);
          box(x-22,y-48+bob,44,36,cream);
          box(x-22,y-48+bob,44,5,'#cb493a');
          text(item.text, x, y-26+bob, 20, ink);
        }
      }

      function pickup({x, y, color, type, title, born}) {
        const bob = 3 * Math.sin(time * 4 + x);
        const beam = ctx.createLinearGradient(0,y-65,0,y);
        beam.addColorStop(0, color+'00');
        beam.addColorStop(1, color+'c0');
        box(x-10,y-65,20,65,beam);
        oval(x,y,23+bob,7,color,'#1023388c');
        ctx.save();
        ctx.translate(x, y - 21 + bob);
        if (type === 'money') {
          oval(0,0,12,12,ink,gold);
          oval(0,0,9,9,'#fff2a5');
          text('¥',0,1,16,'#98531e');
        } else if (type === 'bento') {
          box(-16,-11,32,23,ink);
          box(-14,-9,28,19,red);
          box(-12,-7,24,13,cream);
          oval(0,0,4,4,null,'#ce3a2a');
        } else {
          ctx.rotate(.52);
          for (const i of [-1,0,1]) {
            box(i*8-4,-11,9,23,ink);
            box(i*8-2,-9,5,19,i === 0 ? mint : cream);
          }
        }
        ctx.restore();
        if (time - born > .64) {
          const full = type === 'chalk' && p.chalk === 12 && distance(player,{x,y}) < 110;
          text(full ? '満杯' : title,x,y-48+bob,16,color,true);
        }
      }

      function character(actor) {
        const hero = actor === player, chief = actor === boss, guard = actor === inspector;
        const bow = actor.resolve === 0;
        const height = chief ? 73 : hero ? 62 : 58;
        const {x, y} = actor;
        if (pool && x > 95 && x < 865 && y > 212 && y < 525) {
          const r = (time * (actor.moving ? 2 : .8)) % 1;
          ctx.globalAlpha = 1 - r;
          oval(x, y, 22 + r * 22, 7 + r * 8, cream, null, 2);
          ctx.globalAlpha = 1;
        }
        if (hero) {
          oval(x, y, 29, 11, ink, '#27ffde47', 5);
          oval(x, y, 29, 11, mint, null, 3);
          if (gear('shield') && !shielded) oval(x, y-30, 34, 41, mint, '#76e6ff17');
        } else if (!bow && !guard) {
          oval(x, y, chief ? 33 : 21, 8, chief ? gold : '#ac2c29', '#b8323238', 3);
          if (actor === focus) {
            const r = 39 + 2 * pulse;
            oval(x, y, r, 13, ink, '#ffc64d42', 5);
            oval(x, y, r, 13, gold, null, 3);
            for (const side of [-1,1]) {
              line(x + side * (r + 8),y - 6,x + side * r,y,cream,3);
              line(x + side * (r + 8),y + 6,x + side * r,y,cream,3);
            }
          }
        }
        if (hero && invincible > time && Math.sin(time * 30) > .3) ctx.globalAlpha = .62;
        globalThis.JohokuPeople.draw(ctx, x, y, {
          kind: actor.kind, height, dir: actor.dir, moving: actor.moving, phase: actor.phase,
          variant: actor.variant, bald: hero && p.bald, outfit:hero?p.outfit:undefined, t: time,
          martial:hero&&!dressed?'':match, hasBag:!match,
          pose: bow ? 'bow' : actor.attack > time || actor.dash ? 'attack' : 'idle'
        });
        ctx.globalAlpha = 1;
        if (bow || guard) return;
        const top = y - height - 13;
        if (hero) {
          bar(x,top,58,p.hp / p.maxHp,p.hp > 30 ? mint : '#ff866b');
          text('▼',x,top-11,14,mint,true);
        } else {
          bar(x,top,chief ? 72 : 41,actor.resolve / actor.max,chief ? gold : red);
          if (time < actor.weak) text('威力２倍！',x,top-14,17,mint,true);
          else if (time < actor.silence) text('沈黙',x,top-14,17,mint,true);
          else if (actor.cast) text('！',x,top-15,23,gold,true);
          else if (chief) text(leader,x,top-14,17,gold,true);
        }
      }

      function projectile(shot) {
        ctx.save();
        ctx.translate(shot.x, shot.y-23);
        ctx.rotate(shot.dir);
        line(0,0,-33,0,'#fff6bcad',4);
        if (shot.type === 'ball') {
          ctx.rotate(time * 11);
          oval(0,0,12,12,ink,cream);
          oval(0,0,5,5,null,ink);
          for (let i = 0; i < 5; i++) {
            ctx.rotate(tau/5);
            oval(0,10,3.5,2,null,ink);
          }
        } else if (shot.type === 'letter') {
          box(-14,-10,28,20,ink);
          box(-12,-8,24,16,cream);
          line(-12,-8,0,2,red,2);
          line(0,2,12,-8,red,2);
        } else if (shot.type === 'baton') {
          line(-16,0,16,0,ink,11);
          line(-16,0,16,0,gold,7);
          line(6,-3,6,3,red,5);
        } else if (shot.type === 'pen') {
          line(-14,0,9,0,ink,8);
          line(-14,0,9,0,red,5);
          line(8,0,14,0,cream,3);
        } else {
          ctx.rotate(1.2 * Math.sin(time * 8));
          box(-10,-13,20,26,ink);
          box(-8,-11,16,22,cream);
          if (shot.type === 'pages') text('字',0,0,15,'#b94637');
          else for (let i = -6; i <= 6; i += 4) box(-5,i,10,1.5,'#985e51');
        }
        ctx.restore();
      }

      function effect(fx) {
        const {x, y, color} = fx, t = fx.age / fx.life;
        if (fx.type === 'drop' || fx.type === 'sweep') {
          ctx.save();
          ctx.translate(x,y);
          if (fx.type === 'drop') {
            ctx.translate(0, 115 * t * t);
            ctx.rotate(t * 4);
          } else {
            ctx.rotate(fx.dir + 3.4 * (t - .5));
            ctx.beginPath();
            ctx.arc(0,0,fx.range * .68,-.9,0);
            ctx.lineWidth = 14;
            ctx.strokeStyle = '#fff8da98';
            ctx.stroke();
            ctx.translate(fx.range * .68,0);
          }
          box(-22,-10,44,20,ink);
          box(-20,-8,40,7,'#f1b946');
          box(-20,0,40,8,'#2e92aa');
          box(-4,-8,8,15,ink);
          ctx.restore();
        } else if (fx.type === 'trail') {
          const dx = fx.tx - x, dy = fx.ty - y;
          const travel = 1 - (1-t) ** 3;
          ctx.globalAlpha = (1 - t) * .8;
          line(x,y,fx.tx,fx.ty,'#173347',5);
          line(x,y,fx.tx,fx.ty,color,2);
          for (let i = 0; i < 8; i++) {
            const u = travel * i / 8;
            box(x + dx*u,y + dy*u + Math.sin(7*i) * 9,3,3,color);
          }
          ctx.globalAlpha = Math.min(1, (1-t) * 2);
          ctx.save();
          ctx.translate(x + dx * travel, y + dy * travel);
          ctx.rotate(Math.atan2(dy, dx) + t * tau);
          box(-9,-4,18,8,ink);
          box(-8,-3,16,6,color);
          ctx.restore();
        } else {
          const spread = 1 - (1-t) ** 4;
          ctx.globalAlpha = (1-t) ** 2;
          oval(x,y,fx.radius*spread,fx.radius*spread,color,null,4);
          for (let i = 0; i < 14; i++) {
            const a = i * 2.4, r = fx.radius * spread * (.65 + i%3 * .19);
            const px = x + r * Math.cos(a), py = y + r * Math.sin(a) + 16*t*t;
            line(px,py,px + 9 * Math.cos(a),py + 9 * Math.sin(a),color,3);
          }
          ctx.globalAlpha = Math.min(1,(1-t) * 4);
          if (fx.text) {
            const dx = fx.text.startsWith('−') ? (x > 840 ? -45 : 45) : 0;
            text(fx.text, clamp(x + dx,76,884), y - 26 - t * 54, 22, color, true);
          }
        }
        ctx.globalAlpha = 1;
      }

      if (destination) {
        ctx.setLineDash([4,8]);
        line(player.x,player.y,destination.x,destination.y,cream,2);
        ctx.setLineDash([]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,150,960,450);
      ctx.clip();
      if (pool) poolMarkers();
      for (const item of loot) pickup(item);
      for (const foe of enemies) if (foe.cast) forecast(foe);
      ctx.restore();

      const visible = pool ? [inspector] : enemies.filter(e => e.resolve || time - e.retired < .66);
      visible.push(player);
      const clear = x => !visible.some(a => Math.abs(a.x - x) < 97 && a.y < 255);
      if (clear(480)) tag(pool ? (cards.length ? '掲示板' : '補習を消す') : 'チョーク補給',480,155,mint);
      if (classroom && clear(808)) tag(armed ? '仕掛け済み' : resetAt > time ?
        '扉　あと' + Math.ceil(resetAt - time) + '秒' : '黒板消しをセット',808,155,armed ? mint : gold);
      visible.sort((a,b) => a.y - b.y).forEach(character);
      for (const shot of shots) projectile(shot);
      for (const fx of effects) effect(fx);
      if (objected === 3) {
        const x = clamp(boss.x + (boss.x < 480 ? 167 : -167), 140, 820);
        let y = Math.max(222, boss.y - 100);
        if (Math.abs(x - player.x) < 152 && Math.abs(y - (player.y - 40)) < 110) {
          y = player.y > 370 ? player.y - 148 : player.y + 86;
        }
        tag('「全員、自由に整列！」',x-13,y-35,gold);
        tag('「右向け、左！」',x+18,y,gold);
        tag('「命令を撤回する！」',x,y+35,mint);
      }

      const color = pool ? alert > .55 ? red : mint : gold;
      ctx.save();
      if (player.x < 255 && player.y < 209) ctx.translate(718, 0);
      box(15,15,212,91,'#102338ec');
      box(15,15,5,91,color);
      text(leader,121,36,21,cream);
      const ratio = pool ? alert : boss ? boss.resolve / boss.max : time / entryAt;
      bar(122,54,174,ratio,color);
      let note;
      if (objected === 3) note = '号令大暴走';
      else if (pool) note = inSight() ? '警戒中　光の外へ！' : '点検の光を避けろ';
      else if (!boss) note = time < 1.25 ? '腕章隊が仕掛けるぞ' : '登場まで　' + left + '秒';
      else if (boss.cast) note = boss.cast.text;
      else if (boss.weak > time) note = '計算ミス！　威力２倍';
      else note = '威勢　' + boss.resolve + ' / ' + boss.max;
      text(note,122,84,17,color);
      if (objected && status === 'playing') {
        const wait = canObject() ? '指摘可' : 'あと' + Math.ceil(nextObjection - time) + '秒';
        tag('矛盾 ' + objected + '/3　' + wait,121,124,canObject() ? mint : cream);
      }
      if (time < 3 && club) {
        const help = {track:'援護　移動＋５％', soccer:'援護　敵の足が鈍る', study:'援護　予告延長'}[club];
        if (help && !(pool && club === 'study')) tag(help,121,124,mint);
      }
      ctx.restore();
      if (p.hp < 30 || time < invincible - .5) {
        ctx.globalAlpha = .65 + .22 * pulse;
        ctx.strokeStyle = red;
        ctx.lineWidth = 10;
        ctx.strokeRect(0,0,960,600);
      }
      ctx.restore();
    }

    return {
      act, step, draw, player, isEnemy,
      get status() { return status; },
      get isTeacher() { return teacher; },
      get canObject() { return canObject(); },
      get objected() { return objected; },
      get exposed() { return objected === 3; },
      get canLawyer() { return canLawyer(); },
      get objective() {
        if (pool) return cards.length ? '永久補習の札　' + (3 - cards.length) + ' / 3' : '掲示板で補習を消せ';
        if (objected === 3) return '号令大暴走　命令撤回';
        if (objected && status === 'playing') return leader + '　矛盾 ' + objected + ' / 3';
        return leader + (boss ? 'の威勢を削れ' : 'の登場まで ' + Math.ceil(entryAt - time) + '秒');
      },
      get hint() {
        const item = nearestUse();
        if (item === door) return '扉に黒板消し';
        if (pool) return item === board ? '掲示板へ戻る' : '札を回収';
        return '黒板でチョーク補給';
      }
    };
  }

  globalThis.JohokuCombat = { create };
})();
