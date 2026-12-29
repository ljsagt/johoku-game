// All positions are floor coordinates in the 960 × 600 room. Only combatants
// have resolve. The school profile owns inventory, HP and long-term progress.
(() => {
  'use strict';

  const tau = Math.PI * 2;
  const ink = '#161719', cream = '#fff1d0', gold = '#ffd281', mint = '#99eed8', red = '#ff7357';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
  const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const board = {x: 480, y: 155}, door = {x: 808, y: 155};
  const fists = {range: 96, power: 10, delay: .26};
  const melee = Object.freeze({
    wipe: Object.freeze({name:'黒板消し', hint:'周囲をまとめて攻撃', range:112, power:11, delay:.48}),
    ruler: Object.freeze({name:'長定規', hint:'長い間合いで一人を突く', range:166, power:17, delay:.47}),
    broom: Object.freeze({name:'掃除ほうき', hint:'前方半円をなぎ払う', range:148, power:17, delay:.56}),
    bag: Object.freeze({name:'通学カバン', hint:'振りは遅いが一撃が重い', range:106, power:32, delay:.72})
  });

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

  function create({kind, year, label, profile: p, practice = false, seniorYear, roomTag, drawChief, onToast = () => {}, onSound = () => {}}) {
    const room = ['soccer','relay'].includes(kind) ? 'turf' : kind;
    const match = kind.endsWith('Match') ? kind.slice(0, -5) : '';
    const dressed = match && p.clothes?.includes(match + 'Gi');
    const classroom = kind === 'classroom', pool = kind === 'pool';
    const senior = classroom && !practice && roomTag !== '選抜クラス' &&
      Number.isInteger(seniorYear) && seniorYear > year && seniorYear <= 6;
    const gap = senior ? seniorYear - year : 0;
    const leader = senior ? label + 'の先輩' : practice ? '巡回顧問' : {
      judoMatch:'柔道部の先輩', kendoMatch:'剣道部の先輩', shorinjiMatch:'少林寺拳法部の先輩',
      classroom: ({3: '代筆屋', 5: '校正委員長'})[year] || '仮入部主任',
      pool: '点検主任', dojo: '怒号の顧問', soccer: '十頁大将', relay: 'ゾノ', turf: '肉'
    }[kind];
    const teacher = !senior && !match && !pool && kind !== 'relay' && (!classroom || practice || ![3,5].includes(year));
    const coach = teacher && !practice ? (classroom ? 'recruit' : kind) : '';
    const player = person(480, 450, 'hero', 0);
    player.dir = -Math.PI / 2;
    const enemies = [], effects = [], shots = [], loot = [];
    const cards = [{x: 174, y: 440, text: '永'}, {x: 470, y: 235, text: '久'}, {x: 778, y: 455, text: '補習'}];
    const inspector = person(480, 317, 'teacher', 2);
    let status = 'playing', time = 0, destination, boss, alert = 0;
    let focus = null, cursor = null, pendingShot = false, chasing = false;
    let emptyHold = false, swing = null, punchSide = 1;
    let cooldown = 0, invincible = 0, shielded = false, nextTip = 0;
    let armed = false, openUntil = 0, returnAt = 0, resetAt = 0;
    let covered = false, miscount = false;
    let objected = 0, nextObjection = 0;
    const club = p.club === match ? '' : p.club;
    // Only the PE teacher responds to badness. Seniors respond to the grade gap.
    const recovery = 1.72 - (teacher ? .003 * clamp(p.bad || 0, 0, 100) : .08 * gap);
    let combo = 0, diskRead = false;
    const entryAt = 6;
    const reserves = !practice && ((kind === 'relay' && year === 4) || (kind === 'turf' && year === 6))
      ? [{at: 13.5, x: 85, y: 285, variant: 4}, {at: 18.5, x: 875, y: 415, variant: 5}] : [];
    const gear = id => p.equipped === id;
    const skill = i => p.ability?.[i] || 0;
    const teacherPresent = () => teacher && !!boss;
    const canObject = () => status === 'playing' && teacherPresent() && time + 1e-8 >= nextObjection;
    const canLawyer = () => status === 'playing' && teacherPresent() &&
      (kind !== 'turf' || (miscount && boss.resolve * 2 <= boss.max));
    const has = id => !Array.isArray(p.weapons) || p.weapons.includes(id);
    const hand = () => p.weapon === 0 ? fists : p.weapon === 3 ? melee[p.melee || 'wipe'] : null;
    const weaponRange = () => (hand()?.range || (p.weapon === 2 ? 440 : 360)) * (gear('ruler') ? 1.4 : 1);
    const cost = () => p.weapon === 1 ? 1 : p.weapon === 2 ? 3 : 0;
    // Use the same proportion as the 62 x 90 body clearance below. A jab
    // stays within arm's reach on both axes of the oblique view.
    const strikingDistance = foe => p.weapon === 0 ?
      Math.hypot((foe.x-player.x)*90/62, foe.y-player.y) : distance(player, foe);

    function checkWeapon() {
      if (pool || p.weapon === 0) return;
      if (p.weapon === 1 && has('chalk')) return;
      if (p.weapon === 2 && has('chalk') && has('sling')) return;
      const id = p.melee || 'wipe';
      if (p.weapon === 3 && Object.hasOwn(melee, id) && has(id)) return;
      p.weapon = 0;
    }
    checkWeapon();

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
      if (!input.fire) emptyHold = false;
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
      const count = senior ? 2 + Math.floor((gap-1)/2) : kind === 'relay' || kind === 'turf' ? 4 : year > 1 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        opponent(...positions[i], 'enemy', i, 44 + 5 * year + 15 * gap, 1.25 + i * .63);
      }
      // Everyone is already in their own classroom. No six-second teacher entrance.
      if (senior) {
        boss = opponent(480, 211, 'enemy', 4, 270 + 32 * seniorYear + 78 * gap, 1);
        openingAssist();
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
        if (item.type === 'chalk' && !has('chalk')) p.weapons.push('chalk');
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
      else if (!senior && foe.kind === 'enemy') drop(foe);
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

    function fire(aim, allowAir = false) {
      if (pool) return false;
      if (p.chalk < cost()) {
        // A held ranged attack is not permission to run into the crowd.
        // Close opponents can still be punched. Release to start a new pursuit.
        p.weapon = 0;
        emptyHold = true;
        allowAir = false;
        tip('チョーク不足！　素手に変更。黒板で補給できる');
      }
      if (time < cooldown) return false;
      const tool = hand(), sling = p.weapon === 2;
      const range = weaponRange();
      const active = enemies.filter(e => e.resolve > 0);
      const nearby = active.filter(e => strikingDistance(e) <= range);
      if (focus && !nearby.includes(focus)) return false;
      const first = focus || closest(aim ? {x: aim.x, y: aim.y + 30} : player, nearby);
      if (!first && !(tool && allowAir)) {
        if (!tool && active.length) tip('射程外！　少し近づこう');
        return false;
      }
      const damage = (tool ? tool.power + Math.floor(p.level / 2) : (sling ? 28 : 14) + p.level)
        * (gear('stamp') ? 1.25 : 1) * (tool ? 1 : 1 + .1 * skill(1));
      p.chalk -= cost();
      pendingShot = false;
      cooldown = time + (tool ? tool.delay : sling ? .64 : .4);
      if (first) player.dir = angle(player, first);
      if (tool) {
        const id = tool === fists ? 'fists' : p.melee || 'wipe';
        const life = Math.min(.4, tool.delay * .8);
        if (tool === fists) punchSide *= -1;
        swing = {id, dir:player.dir, start:time, side:punchSide, life};
        player.attack = time + life;
        onSound(first && (tool === fists || tool === melee.bag) ? 'hit' : 'dust');
        if (tool === melee.wipe) burst(player.x, player.y, cream, '', range);
        effects.push({type:'sweep', x:player.x, y:player.y-32, dir:player.dir, id, age:0, life,
          range:first ? distance(player,first) : range * .6, side:punchSide});
        for (const foe of nearby) {
          const inFront = Math.cos(angle(player, foe) - player.dir) >= 0;
          if (foe === first || tool === melee.wipe || (tool === melee.broom && inFront)) loseResolve(foe, damage);
          if (status !== 'playing') break;
        }
      } else {
        swing = null;
        player.attack = time + .19;
        onSound('chalk');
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
          if(p.weapon===0&&p.chalk<3)onToast('補給完了。遠くを狙うなら'+(has('sling')?'チョークかパチンコ':'チョーク')+'に持ち替えよう。');
          p.chalk = 12;
          if (!has('chalk')) p.weapons.push('chalk');
          onSound('tap');
          burst(480, 164, cream, '補給 12', 56);
        }
      } else if (item === door) {
        if (!has('wipe') || armed || resetAt > time) return;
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
      if (classroom && has('wipe') && !armed && time >= resetAt && distance(player, door) < distance(player, board)) return door;
      return board;
    }

    // Reach across to set the eraser, leaving a clear space for the new arrival.
    function inReach(item) {
      return distance(player, item) < (item === door ? 91 : 27);
    }

    function act(name) {
      if (status !== 'playing') return false;
      if (senior && ['board','use','door'].includes(name)) return false;
      if (name === 'cancel') {
        clearAim();
        emptyHold = false;
        destination = null;
        return true;
      }
      if (['fire','board','door','use'].includes(name)) clearAim();
      if (name === 'fire') {
        checkWeapon();
        return fire(null, true);
      }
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
      if (name === 'door' && (!classroom || !has('wipe') || armed || resetAt > time)) return false;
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
      } else if (!pool && !emptyHold && p.chalk >= cost()) {
        const auto = input.fire && !input.aim && hand();
        const target = chasing ? focus : auto && closest(player, enemies.filter(e => e.resolve));
        if (target && strikingDistance(target) > weaponRange()) move(player, target, speed * dt);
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
        } else if (senior) {
          if (turn % 2) {
            type = 'patrol'; text = 'そこ、俺の席！'; radius = 80 + 8 * gap;
          } else {
            text = '後輩、何の用だ？';
          }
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
      foe.wait = match ? .98 : foe === boss ? recovery : 2.96;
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
          } else hit(type==='second'?16:13 + 2 * gap, type === 'shout');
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
          shots.push({type, x, y, damage: foe === boss ? 11 + 2 * gap : 5 + gap, dir: a,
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
      checkWeapon();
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

    function draw(ctx, cameraX = 0, width = 960) {
      const pulse = Math.sin(time * 5);
      const left = Math.ceil(entryAt - time);
      ctx.save();
      globalThis.JohokuRooms.draw(ctx, room, {time, year: senior ? seniorYear : year, label, armed, open: time < openUntil});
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
      function glaze(y, height, ...colors) {
        const fill = ctx.createLinearGradient(0, y, 0, y + height);
        colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c));
        return fill;
      }
      function diamond(x, y, size, color) {
        ctx.beginPath();
        ctx.moveTo(x - size, y);
        ctx.lineTo(x, y - size);
        ctx.lineTo(x + size, y);
        ctx.lineTo(x, y + size);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      }
      // Gunmetal panels and polished edges share the bevel on a uniform button.
      function panel(x, y, w, h) {
        function rim(d, color) {
          const l=x+d, r=x+w-d, t=y+d, b=y+h-d, cut=6-d;
          ctx.beginPath();
          ctx.moveTo(l+cut,t);ctx.lineTo(r-cut,t);ctx.lineTo(r,t+cut);ctx.lineTo(r,b-cut);
          ctx.lineTo(r-cut,b);ctx.lineTo(l+cut,b);ctx.lineTo(l,b-cut);ctx.lineTo(l,t+cut);
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.fill();
        }
        rim(-1, '#100d0bbd');
        rim(0, glaze(y,h,'#f1db9e','#7b5934','#46351e','#a57744'));
        rim(1, glaze(y,h,'#353636','#1c1d1fde','#100f0f'));
        for (const px of [x+6,x+w-6]) {
          diamond(px,y+h/2,2.8,'#261f1c');
          diamond(px,y+h/2,2,'#ac8d59');
        }
      }
      function tag(str, x, y, color = cream) {
        font(16);
        const w = ctx.measureText(str).width + 35;
        panel(x-w/2,y-12,w,25);
        text(str, x, y, 16, color);
      }
      function bar(x, y, w, ratio, color) {
        const h = w > 100 ? 7 : 4, l = x-w/2;
        const fill = clamp(ratio,0,1)*w;
        box(l-2,y-2,w+4,h+5,'#08080b9c');
        box(l-1,y-1,w+2,h+2,'#120f0b');
        box(l,y,w,h,'#39312d');
        box(l,y,fill,h,glaze(y,h,color,color+'c4',color+'75'));
        box(l,y,fill,1,'#ffefd87a');
        box(l,y+h+1,w,.7,'#ba965e');
        if (fill>1) box(l+fill-1,y,1,h,cream);
        for (const px of [l-1,l+w+1]) {
          diamond(px,y+h/2,h*.82,ink);
          diamond(px,y+h/2,h*.57,'#c59c60');
        }
        if (w>100) for (let n=1;n<8;n++) box(l+w*n/8,y,.8,h,'#271306ab');
      }

      function forecast(foe) {
        const {type, start, end, dir, radius, x, y} = foe.cast;
        const progress = clamp((time - start) / (end - start), 0, 1);
        const edge = progress > .8 ? '#ffefad' : '#ffa569';
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(dir);
        function trace(x1,y1,x2,y2) {
          line(x1,y1,x2,y2,'#4e1415cc',6);
          line(x1,y1,x2,y2,'#ec3b1c',3.5);
          line(x1,y1,x2,y2,edge,1.25);
        }
        if (radius) {
          // Exact danger radius, with a second narrowing gap for the countdown.
          oval(0,0,radius,radius,'#711b14d9','#de2d1c35',5);
          oval(0,0,radius-1,radius-1,edge,null,1.8);
          const ring = radius * progress;
          oval(0,0,ring,ring,'#ef4827a0','#e2482d23',6);
          oval(0,0,ring,ring,'#ffde94',null,1.5);
          for (let i=0;i<32;i++) {
            ctx.rotate(tau / 32);
            const size = i%4 ? 4 : 12;
            line(radius-2,0,radius-2-size,0,edge,1.6);
            if (i%4===0) diamond(radius-19,0,4,edge);
          }
        } else if (type === 'pen') {
          for (let i=0;i<12;i++) {
            ctx.rotate(tau/12);
            line(0,0,245,0,'#991d1aab',4.5);
            line(0,0,progress*245,0,edge,2);
            diamond(245,0,4,edge);
          }
        } else if (type === 'dash') {
          const length = foe.cast.length;
          box(0,-44,length,88,glaze(-44,88,'#ed2b1599','#c71d1240','#ef461b5c','#c71d1240','#ed2b1599'));
          for (const sign of [-1,1]) {
            trace(0,sign*44,length,sign*44);
            for (let tip=progress*61;tip<length-14;tip+=61) {
              line(tip,sign*22,tip+14,0,'#bf301b99',8);
              line(tip,sign*22,tip+14,0,edge,2);
            }
          }
          line(length,-44,length,44,edge,2);
        } else {
          const arc = type === 'pages' ? .7425 : type === 'letter' ? .58 : foe === boss && type !== 'baton' ? .29 : 0;
          const d = foe === boss ? 380 : 290;
          if (arc) {
            ctx.beginPath();
            ctx.moveTo(0,0);
            ctx.arc(0,0,d,-arc,arc);
            ctx.closePath();
            ctx.fillStyle = '#ef2c1c43';
            ctx.fill();
            const n = type === 'pages' ? 10 : type === 'letter' ? 5 : 3;
            for (let i=0;i<n;i++) {
              const a = -arc + i*2*arc/(n-1);
              line(0,0,Math.cos(a)*d,Math.sin(a)*d,'#8f231b92',2);
              line(0,0,Math.cos(a)*d*progress,Math.sin(a)*d*progress,edge,1.6);
            }
          }
          ctx.setLineDash([14,6]);
          ctx.lineDashOffset = -progress * 20;
          for (const a of arc ? [-arc, arc] : [0]) trace(0,0,d*Math.cos(a),d*Math.sin(a));
        }
        ctx.restore();
      }

      function poolMarkers() {
        // The pool's searchlight runs along the exact edge used for detection.
        const x = inspector.x, y = inspector.y, dir = inspector.dir;
        const hue = alert > .5 ? red : gold;
        const beam = ctx.createLinearGradient(x,y,x+Math.cos(dir)*250,y+Math.sin(dir)*250);
        beam.addColorStop(0, '#fff5c594');
        beam.addColorStop(.4, hue+'73');
        beam.addColorStop(1, hue+'36');
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.arc(x,y,250,dir-.56,dir+.56);
        ctx.closePath();
        ctx.fillStyle=beam;
        ctx.fill();
        ctx.strokeStyle=hue;
        ctx.lineWidth=2;
        ctx.stroke();
        for (const item of cards) {
          const {x,y} = item;
          const bob = Math.sin(time * 3 + x) * 3;
          oval(x,y,32+bob,8,gold,'#09242fa5',1.3);
          box(x-14,y-49,28,48,glaze(y-49,48,'#ffdd7a00','#ffdc7599'));
          panel(x-24,y-52+bob,48,42);
          box(x-20,y-48+bob,40,34,glaze(y-48+bob,34,'#fff4d8','#d7bc88'));
          box(x-3,y-51+bob,6,7,'#a52d1b');
          text(item.text,x,y-30+bob,19,ink);
        }
      }

      function pickup({x, y, color, type, title, born}) {
        const bob = 3 * Math.sin(time * 4 + x);
        const beam = glaze(y-74,74,color+'00',color+'37',color+'b0');
        oval(x,y,21+bob,6,color,'#1611119b',1.4);
        for (let i=-2;i<=2;i++) {
          const k = y-36+25*Math.sin(time*2+i*2);
          box(x+i*3-1,y-75,2.3,74,beam);
          diamond(x+i*6,k,i%2 ? 1.5 : 2.2,color);
        }
        ctx.save();
        ctx.translate(x, y - 21 + bob);
        if (type === 'money') {
          oval(0,0,12,12,ink,glaze(-12,24,'#ffedb1','#c78931','#f4b349'));
          oval(0,0,9,9,'#ffea95');
          text('¥',0,1,16,'#67360f');
        } else if (type === 'bento') {
          box(-16,-11,32,23,ink);
          box(-14,-9,28,19,glaze(-9,19,'#ff7256','#7a140c'));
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
          text(full ? '満杯' : title,x,y-50+bob,16,color,true);
        }
      }

      // The shadow lies on the ground, underneath every combatant and tell.
      function castShadow(actor) {
        const {x,y,phase,moving} = actor;
        oval(x,y+1,19,6,null,'#0d0a0a72');
        oval(x,y,12,4,null,'#0908098a');
        if (pool) return;
        if (moving && room==='turf') {
          for (let i=0;i<5;i++) {
            const t=(phase*.15+1+i*.2)%1, d=t*27;
            oval(x-Math.cos(actor.dir)*d+Math.sin(i*3)*7,y-2-Math.sin(actor.dir)*d-t*4,1+d*.31,1+d*.12,null,'rgba(240,202,146,'+(.26*(1-t))+')');
          }
        }
        const reach = actor.resolve===0 ? .47 : actor===boss ? 1.17 : 1;
        const stride = moving ? Math.sin(phase)*5 : 0;
        ctx.save();
        ctx.translate(x,y);
        ctx.transform(.86,.05,(match==='shorinji' ? -.84 : .84)*reach,.43*reach,0,0);
        ctx.fillStyle = '#100e14a6';
        ctx.beginPath();
        ctx.moveTo(-8,0);
        ctx.lineTo(-3,24);
        ctx.lineTo(-9,25);
        ctx.lineTo(-11,35+stride);
        ctx.lineTo(-14,38+stride);
        ctx.lineTo(-10,52);
        ctx.lineTo(-4,54);
        ctx.arc(0,60,7,Math.PI*1.3,-.3*Math.PI,true);
        ctx.lineTo(10,52);
        ctx.lineTo(15,34-stride);
        ctx.lineTo(11,33-stride);
        ctx.lineTo(7,29);
        ctx.lineTo(9,-stride);
        ctx.lineTo(4,-stride);
        ctx.lineTo(0,23);
        ctx.lineTo(-3,0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      function character(actor) {
        const hero = actor === player, chief = actor === boss, guard = actor === inspector;
        const bow = actor.resolve === 0;
        const height = chief ? 73 : hero ? 70 : 65;
        const {x, y} = actor;
        if (pool && x > 95 && x < 865 && y > 212 && y < 525) {
          const r = (time * (actor.moving ? 2 : .8)) % 1;
          ctx.globalAlpha = 1 - r;
          oval(x, y, 22 + r * 22, 7 + r * 8, cream, null, 1.4);
          ctx.globalAlpha = 1;
        }
        if (!guard && !bow) {
          const rx=hero ? 25 : chief ? 29 : 18, ry=rx*.38;
          const tint=hero ? mint : chief ? gold : red;
          oval(x,y,rx,ry,'#1a1311bb',tint+'20',4);
          oval(x,y,rx,ry,tint,null,hero?2:1.4);
          if (hero || chief) {
            for (const sign of [-1,1]) diamond(x+sign*rx,y,3.2,tint);
            oval(x,y,rx+4,ry+2,tint+'83',null,1);
          }
          if (hero && gear('shield') && !shielded) oval(x, y-30, 34, 41, mint, '#76e6ff17');
          if (actor === focus) {
            const r = 39 + 2 * pulse;
            oval(x, y, r, 13, ink, '#ffc64d36', 4);
            oval(x, y, r, 13, gold, null, 2);
            for (const side of [-1,1]) {
              line(x+side*(r+8),y-6,x+side*r,y,cream,3);
              line(x+side*(r+8),y+6,x+side*r,y,cream,3);
            }
          }
        }
        // Keep the floor anchor and pointer hit area fixed. The foremost row is
        // just a little closer to the camera than the row alongside the board.
        const depth=.97+(y-161)*.00029;
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(depth,depth);
        ctx.translate(-x,-y);
        if (hero && invincible > time && Math.sin(time * 30) > .3) ctx.globalAlpha = .62;
        const striking = hero && swing && actor.attack > time;
        globalThis.JohokuPeople.draw(ctx, x, y, {
          kind: actor.kind, height, dir: striking ? swing.dir : actor.dir, moving: actor.moving, phase: actor.phase,
          melee: striking ? swing.id : hero && !pool && hand() ? (p.weapon === 0 ? 'fists' : p.melee || 'wipe') : '',
          swing: striking ? (time-swing.start)/swing.life : 0, punchSide: striking ? swing.side : 1,
          variant: actor.variant, bald: hero && p.bald, outfit:hero?p.outfit:undefined, t: time,
          martial:hero&&!dressed?'':match, hasBag:!match,
          honors:actor.kind==='enemy' && roomTag==='選抜クラス',
          coach:chief?coach:'',
          pose: bow ? 'bow' : actor.attack > time || actor.dash ? 'attack' : pool ? 'idle' : 'guard'
        });
        ctx.restore();
        if (bow || guard) return;
        const top = y - height*depth - 11;
        if (hero) {
          bar(x,top,50,p.hp / p.maxHp,p.hp > 30 ? mint : red);
          diamond(x,top-7,6,ink);
          diamond(x,top-7,4,mint);
        } else {
          bar(x,top,chief ? 72 : 37,actor.resolve / actor.max,chief ? gold : red);
          if (time < actor.weak) text('威力２倍！',x,top-14,17,mint,true);
          else if (time < actor.silence) text('沈黙',x,top-14,17,mint,true);
          else if (actor.cast) {
            diamond(x,top-17,14,'#38110ff2');
            diamond(x,top-17,12,'#a62514');
            text('！',x,top-17,18,cream);
          } else if (chief && Math.abs(player.x-x)>65) text(leader,x,top-14,17,gold,true);
        }
      }

      function projectile(shot) {
        ctx.save();
        const dx=Math.cos(shot.dir), dy=Math.sin(shot.dir);
        oval(shot.x+14,shot.y+4,12,5,null,'#130c1060');
        for (let i=3;i>0;i--) {
          const x=shot.x-dx*(i-1)*14, y=shot.y-23-dy*(i-1)*14;
          line(x,y,x-14*dx,y-14*dy,['','#fff0b6df','#ff963995','#ff6a272d'][i],6-i);
        }
        ctx.translate(shot.x, shot.y-23);
        ctx.rotate(shot.dir);
        if (shot.type === 'ball') {
          ctx.rotate(time * 11);
          oval(0,0,12,12,ink,glaze(-12,24,'#fff9e9','#ebd6b7','#837264'));
          oval(0,0,5,5,null,ink);
          for (let i = 0; i < 5; i++) {
            ctx.rotate(tau/5);
            line(0,4,0,10,'#322a22',.8);
            oval(0,10,3.5,2,null,ink);
          }
        } else if (shot.type === 'letter') {
          box(-14,-10,28,20,ink);
          box(-12,-8,24,16,glaze(-9,16,'#fff8da','#d3a170'));
          line(-12,-8,0,2,'#81512a',1.5);
          line(0,2,12,-8,'#81512a',1.5);
          oval(0,1,3,3,null,'#b33420');
        } else if (shot.type === 'baton') {
          line(-16,0,16,0,ink,11);
          line(-16,0,16,0,glaze(-4,8,'#f49e30','#fff7b5','#bc570b'),7);
          line(6,-3,6,3,'#a92d17',5);
        } else if (shot.type === 'pen') {
          line(-14,0,9,0,ink,8);
          line(-14,0,9,0,glaze(-3,6,'#ffc78a','#d12e14','#851f0c'),5);
          line(8,0,14,0,cream,3);
        } else {
          ctx.rotate(1.2 * Math.sin(time * 8));
          box(-10,-13,20,26,ink);
          box(-9,-12,18,24,glaze(-12,24,'#fff3ce','#dcc69e'));
          if (shot.type === 'pages') text('字',0,0,15,'#9c2f1b');
          else for (let i = -6; i <= 6; i += 4) box(-5,i,10,1.5,'#985e51');
        }
        ctx.restore();
      }

      function effect(fx) {
        const {x, y, color} = fx, t = fx.age / fx.life;
        if (fx.type === 'sweep') {
          // The implement itself is attached to the wrist in people.js.
          // This short afterimage ends at the point of contact.
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(fx.dir);
          const reach = Math.max(27, fx.range), fade = Math.sin((1-t)*2.35);
          ctx.globalAlpha = fade;
          if (fx.id === 'fists') {
            // Short, alternating knuckle arcs stay next to the sleeve.
            const d = Math.sin(t*Math.PI);
            ctx.translate(15+14*d,fx.side*5);
            ctx.rotate(fx.side*(t-.5)*1.7);
            for (const r of [8,13]) {
              ctx.beginPath();
              ctx.arc(0,0,r,-.9,.88);
              ctx.lineWidth=r===8 ? 3.2 : 1.2;
              ctx.strokeStyle=r===8 ? '#ffc57399' : cream;
              ctx.stroke();
            }
          } else if (fx.id === 'ruler') {
            const r = reach * (.78 + .22 * Math.sin(t*Math.PI));
            const start = Math.min(r, 18+t*r);
            line(start,0,r,0,'#ffc57351',8*fade);
            line(start,0,r,0,cream,1.9*fade);
            for (const side of [-1,1]) line(start,side*7,r*.92,side*3,'#ffdba595',1.5*fade);
          } else {
            const arc = fx.id === 'broom' ? Math.PI : fx.id === 'bag' ? 1.95 : 3.4;
            const r = reach * (.77 + .17 * Math.sin(t*Math.PI));
            ctx.rotate(arc * (Math.sqrt(t) - .37));
            for (let i=0;i<14;i++) {
              const a=i*arc*.035;
              ctx.beginPath();
              ctx.arc(0,0,r,-a-.04*arc,-a);
              ctx.lineWidth=(14-i)*.7;
              ctx.strokeStyle='rgba(255,212,137,'+(.55-i*.038)+')';
              ctx.stroke();
              ctx.lineWidth=1.3;
              ctx.strokeStyle=cream;
              ctx.stroke();
              const spark = r + Math.sin(i*4.2)*12*t;
              oval(spark*Math.cos(a),-spark*Math.sin(a),1.3,.85,null,gold);
            }
          }
          ctx.restore();
        } else if (fx.type === 'drop') {
          ctx.save();
          ctx.translate(x, y + 115 * t * t);
          ctx.rotate(t * 4);
          box(-22,-10,44,20,ink);
          box(-20,-8,40,7,glaze(-8,8,'#ffda89','#a76a2f'));
          box(-20,0,40,8,glaze(0,8,'#439786','#123e45'));
          box(-4,-8,8,15,ink);
          ctx.restore();
        } else if (fx.type === 'trail') {
          const dx=fx.tx-x, dy=fx.ty-y;
          const travel=1-(1-t)**3;
          const arc=u=>y+dy*u-32*u*(1-u);
          ctx.globalAlpha=1-t;
          for (let i=1;i<=9;i++) {
            const u=travel*i/9,v=travel*(i-1)/9;
            line(x+dx*v,arc(v),x+dx*u,arc(u),color+'49',i*.88);
            line(x+dx*v,arc(v),x+dx*u,arc(u),color,i*.24);
            for (const side of [-1,1]) {
              const grain=(1-u)*Math.sin(i*7+side*2)*(18*t+4);
              oval(x+dx*u+grain,arc(u)-grain*side,1.2,.9,null,cream);
            }
          }
          ctx.globalAlpha=Math.min(1,(1-t)*2);
          ctx.save();
          ctx.translate(x+dx*travel,arc(travel));
          ctx.rotate(Math.atan2(dy,dx)+t*tau);
          box(-8,-3,16,6,glaze(-3,6,'#fffce8',color,'#ad875a'));
          oval(8,0,1.5,3,null,cream);
          ctx.restore();
        } else {
          // Fragments of chalk slow as they spread and then drop to the floor.
          const spread=1-(1-t)**3;
          ctx.globalAlpha=(1-t)**2;
          if (fx.radius>70) {
            oval(x,y,fx.radius*spread,fx.radius*spread,color+'65',null,10);
            oval(x,y,fx.radius*spread,fx.radius*spread,color,null,2);
          }
          if (t<.34) {
            const flare=1-t/.34;
            line(x-29*flare,y+12*flare,x+26*flare,y-9*flare,color+'85',6*flare);
            line(x-29*flare,y+12*flare,x+26*flare,y-9*flare,cream,2*flare);
            diamond(x,y,12*flare,color);
            diamond(x,y,7*flare,cream);
          }
          for (let i=0;i<22;i++) {
            const a=i*2.4+x, dx=Math.cos(a), dy=Math.sin(a);
            const r=fx.radius*spread*(.33+i%5*.2);
            const px=x+r*dx, py=y+r*dy+24*t*t;
            const size=(i%3+1)*(1-t);
            line(px,py,px+(size+1)*dx*2.5,py+(size+1)*dy*2.5,i%4?color:cream,size);
            oval(px-4*dx,py-4*dy,.8,.8,null,cream);
          }
          ctx.globalAlpha=Math.min(1,(1-t)*4);
          if (fx.text) {
            const damage=fx.text.startsWith('−');
            const dx=damage?(x>840?-46:46):0;
            text(fx.text,clamp(x+dx,76,884),y-26-t*54,damage?22+4*(1-t)**5:20,color,true);
          }
        }
        ctx.globalAlpha=1;
      }

      const visible = pool ? [inspector] : enemies.filter(e => e.resolve || time - e.retired < .66);
      visible.push(player);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,150,960,450);
      ctx.clip();
      for (const actor of visible) castShadow(actor);
      if (destination) {
        ctx.setLineDash([2,7]);
        line(player.x,player.y,destination.x,destination.y,cream,2);
        ctx.setLineDash([]);
      }
      if (pool) poolMarkers();
      for (const item of loot) pickup(item);
      for (const foe of enemies) if (foe.cast) forecast(foe);
      ctx.restore();

      const clear = x => x-cameraX >= 100 && cameraX+width-x >= 100 &&
        !visible.some(a => Math.abs(a.x - x) < 97 && a.y < 255);
      if (!senior && clear(480)) tag(pool ? (cards.length ? '掲示板' : '補習を消す') : 'チョーク補給',480,155,mint);
      if (!senior && classroom && has('wipe') && clear(808)) tag(armed ? '仕掛け済み' : resetAt > time ?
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

      // The portrait camera can cut off a charge or a swimming pool card.
      // Point back into the world at that actor's depth, including its windup.
      if (width < 960) {
        for (const actor of pool ? [inspector, ...cards] : enemies) {
          if (actor.resolve === 0 || (actor.x >= cameraX && actor.x <= cameraX+width)) continue;
          const side = actor.x < cameraX ? -1 : 1;
          const x = side < 0 ? cameraX+10 : cameraX+width-10;
          const y = actor.y-30;
          const color = actor.cast ? cream : pool && actor !== inspector ? gold : red;
          const size = actor.cast ? 15+4*pulse : 11;
          oval(x,y,10,15,ink,'#100c09d9');
          for (const dy of [-1,1]) line(x+side*5,y,x-side*4,y+dy*size*.68,color,4);
        }
      }
      const color = pool ? alert > .55 ? red : mint : gold;
      ctx.save();
      const portrait = teacher && drawChief ? 72 : 0;
      const hudScale = width < 700 ? (portrait ? .75 : .83) : 1;
      const panelWidth = (242+portrait)*hudScale;
      const cover = player.x-cameraX < panelWidth+12 && player.y < 209;
      ctx.translate(cameraX + (cover ? width-panelWidth : 0), 0);
      ctx.scale(hudScale,hudScale);
      if (portrait) {
        panel(15,15,70,91);
        drawChief(ctx,20,23,60,75);
        ctx.translate(portrait,0);
      }
      panel(15,15,212,91);
      text(leader,121,36,21,cream);
      const ratio = pool ? alert : boss ? boss.resolve / boss.max : time / entryAt;
      bar(121,54,174,ratio,color);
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
        ctx.globalAlpha=.6+.22*pulse;
        ctx.translate(cameraX,0);
        for (const [x,y,angle,length] of [[0,0,0,width],[width,0,tau/4,600],[width,600,tau/2,width],[0,600,3*tau/4,600]]) {
          ctx.save();
          ctx.translate(x,y);
          ctx.rotate(angle);
          box(0,0,length,74,glaze(0,74,'#b81009d6','#ac16072a','#b41b0500'));
          ctx.restore();
        }
      }
      ctx.restore();
    }

    return {
      act, step, draw, player, isEnemy,
      get status() { return status; },
      get isSenior() { return senior; },
      get isTeacher() { return teacher; },
      get teacherPresent() { return teacherPresent(); },
      get canObject() { return canObject(); },
      get objected() { return objected; },
      get exposed() { return objected === 3; },
      get canLawyer() { return canLawyer(); },
      get objective() {
        if (pool) return cards.length ? '永久補習の札　' + (3 - cards.length) + ' / 3' : '掲示板で補習を消せ';
        if (senior) return leader + 'を退けろ';
        if (objected === 3) return '号令大暴走　命令撤回';
        if (objected && status === 'playing') return leader + '　矛盾 ' + objected + ' / 3';
        return leader + (boss ? 'の威勢を削れ' : 'の登場まで ' + Math.ceil(entryAt - time) + '秒');
      },
      get hint() {
        if (senior) return '赤い予告から離れよう';
        const item = nearestUse();
        if (item === door) return '扉に黒板消し';
        if (pool) return item === board ? '掲示板へ戻る' : '札を回収';
        return '黒板でチョーク補給';
      }
    };
  }

  globalThis.JohokuCombat = { create, melee };
})();
