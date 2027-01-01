// Floor coordinates share the classroom or the projected axes of the campus. Only combatants
// have resolve. The school profile owns inventory, HP and long-term progress.
(() => {
  'use strict';

  const tau = Math.PI * 2;
  const ink = '#161719', cream = '#fff1d0', gold = '#ffd281', mint = '#99eed8', red = '#ff7357';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
  const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const fixtures = {board:{x:480,y:155},door:{x:808,y:155},threshold:{x:808,y:190}};
  const fists = {range: 96, power: 10, delay: .26};
  const geographyRoom = '中1C組';
  const hints={
    mentor:'ループシュートの落下地点から離れる',
    english:'ハリテの間合いを離れ、言葉の扇の外へ',
    math:'恫喝と同時に蹴る。机は赤線の横へ',
    artist:'金色の輪の内側か外側へ',
    geography:'光線は横へ、光剣は間合いの外へ',
    literature:'二人とも手を出さず、教室の笑い声を聞こう',
    physics:'３本の予告線の間から回り込む',
    yosan:'αは１、２、３の順。アンケートは横へかわす',
    kendo:'踏み込み面の進路から横へ',
    pool:'ビート板は横へ。袖を取られる前に距離を取る',
    dojo:'投げを受けた後に反撃。帯は横へ',
    magara:'「ある」が壁で「ない」に変わる。戻りの線にも注意',
    proof:'リトマス紙の平行線の間へ'
  };
  // The handbook and both cameras use the same pair. Key by instructor,
  // so the two meetings with 肉 teach and test the same distance choice.
  const teacherMoves={
    recruit:  {near:'黒板消しアタック',hit:'wipe',  far:'脇の匂い',         type:'odor'},
    mentor:   {near:'ゴール前の押し出し',hit:'punch',far:'ループシュート',  type:'handball',radius:83},
    english:  {near:'イギリス式ハリテ',hit:'slap',  far:'だからダメなんだよ',type:'word'},
    pool:     {near:'乳首捻り',       hit:'twist', far:'ビート板投げ',     type:'kickboard'},
    dojo:     {near:'一本背負い',     hit:'throw', far:'帯払い',           type:'belt'},
    kendo:    {near:'面打ち',         hit:'men',   far:'踏み込み面',       type:'dash'},
    proof:    {near:'反応速度パンチ', hit:'punch', far:'リトマス紙３枚',   type:'pen'},
    math:     {near:'恫喝暴行',       hit:'kick',  far:'机投げ',           type:'desk'},
    soccer:   {near:'体罰キック',     hit:'kick',  far:'パワハラノート',   type:'notebook',radius:78},
    turf:     {near:'胸筋で圧迫',     hit:'press', far:'点呼タックル',     type:'dash'},
    artist:   {near:'デッサン定規',   hit:'ruler', far:'天使の輪',         type:'halo',radius:212},
    magara:   {near:'痛くも痒くもない格闘',hit:'punch',far:'論理破綻している理詰め',type:'logic'},
    geography:{near:'ビームサーベル', hit:'saber', far:'ビームライフル',   type:'rifle'},
    physics:  {near:'反作用キック',   hit:'kick',  far:'λ減衰波',          type:'lambda'},
    yosan:    {near:'プラスα',       hit:'punch', far:'アンケート',       type:'survey'}
  };
  const basics=['punch','kick'];
  const windups={kickboard:.8,handball:1.16,belt:.76,ball:.77,logic:1.15,pen:1.18};
  const throws={
    odor:{speed:269,damage:11}, kickboard:{speed:352,damage:16}, logic:{speed:305,damage:13},
    ball:{speed:400,damage:16}, pen:{speed:365,damage:10}, survey:{speed:316,damage:15},
    desk:{speed:421,damage:21}, lambda:{speed:450,damage:13}, word:{speed:320,damage:13},
    pass:{speed:350,damage:16}
  };
  const contact = .32; // Full extension in the jab/cross animation.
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

  // Club members keep their position and uniform when engaged.
  // The high school roof projects over the near right corner of the track.
  const pitchLine = [[255,278],[693,268],[121,395],[823,217]].map(([x,y],variant)=>({x,y,variant}));
  const lineUp = (...clubs) => clubs.map((sport,i)=>({...pitchLine[i],sport}));
  const fieldSquads = {
    soccer:lineUp('soccer','soccer','soccer'),
    relay:lineUp('track','soccer','rugby','handball'),
    turf:lineUp('rugby','rugby','rugby','rugby')
  };
  const fieldRivals = kind => fieldSquads[kind] || [];

  // The desk spins over its actual collision line. Only the projection differs
  // between the floor canvas and the perspective of the classroom.
  function drawDesk(g,shot,project){
    const t=1-shot.range/shot.travel,yaw=shot.dir+.48+t*4.8;
    const c=Math.cos(yaw),s=Math.sin(yaw),lift=.82+.64*Math.sin(t*Math.PI);
    const point=(x,y,z)=>project({x:shot.x+86*(x*c-y*s),y:shot.y+50*(x*s+y*c)},lift+z+.45*x*Math.sin(t*tau));
    function path(points,color,width,fill){
      g.beginPath();
      for(const {x,y} of points)g.lineTo(x,y);
      if(fill){g.closePath();g.fillStyle=fill;g.fill();}
      g.lineWidth=width;g.strokeStyle=color;g.stroke();
    }
    const base=project(shot),top=z=>[point(-.38,-.25,z),point(.38,-.25,z),point(.38,.25,z),point(-.38,.25,z)];
    g.save();
    g.beginPath();g.ellipse(base.x,base.y,23,9,0,0,tau);g.fillStyle='#26171055';g.fill();
    g.lineJoin='round';
    for(const x of [-.3,.3]){
      const leg=[point(x,-.2,-.36),point(x,-.2,.24),point(x,.2,.24),point(x,.2,-.36)];
      path(leg,'#39352e',5);path(leg,'#bec3be',2.5);
      path([point(x,-.2,-.22),point(x,.2,-.22)],'#737477',3);
    }
    path(top(.13),'#403931',2,'#78756e');
    path(top(.23),'#533221',2,'#915632');
    path(top(.32),'#61391d',1.7,'#dda666');
    path([point(-.34,-.2,.33),point(.34,-.2,.33)],'#f7d8aa',1.5);
    g.restore();
  }

  function paint(ctx) {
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
    return {font,text,box,line,oval,glaze};
  }

  const flat=(a,z=0)=>({x:a.x,y:a.y-49*z});

  // The eraser lands at shoulder height. Chalk hangs in the air after the
  // pupil steps away, while the heavier flecks fall back down.
  function drawPowder(ctx,fx,project,scale=1){
    const {oval}=paint(ctx),t=fx.age/fx.life,q=project(fx,1.3);
    ctx.save();
    ctx.translate(q.x,q.y);
    ctx.scale(scale,scale);
    ctx.globalAlpha=(1-t)**2;
    for(let i=0;i<12;i++){
      const a=i*2.4,r=(7+29*Math.sqrt(t))*(1-(i%3)*.19);
      const x=r*Math.cos(a),y=.7*r*Math.sin(a);
      oval(x*.68,y*.68-t*21,7+t*9,5+t*7,null,'#fffcf042');
      oval(x*1.4,y*1.28+22*t*t,1.8,1.4,null,'#fffdf4');
    }
    ctx.restore();
  }

  // Share the illustrated equipment across cameras. The footprint follows
  // the same floor point used for damage, even while a lob is still airborne.
  function drawShot(ctx,shot,project,time,scale=1) {
    if(shot.type==='desk')return drawDesk(ctx,shot,project);
    const {type,from,dir}=shot;
    const {box,text,oval,line,glaze}=paint(ctx);
    const t=from?clamp((time-shot.start)/(shot.end-shot.start),0,1):0;
    const setBall=type==='ball'&&shot.rays;
    const at=from?{x:from.x+(shot.x-from.x)*t,y:from.y+(shot.y-from.y)*t}:setBall?shot.rays[0]:shot;
    const z=from?1.48*(1-t)+2.36*Math.sin(t*Math.PI):type==='kickboard'||type==='ball'?.2:.88;
    const point=project(at,z),shadow=project(at);
    const front=project({x:at.x+35*Math.cos(dir),y:at.y+35*Math.sin(dir)},z);
    const heading=angle(point,front);
    ctx.save();
    oval(shadow.x,shadow.y,14*scale,5*scale,null,'#130c105a');
    ctx.translate(point.x,point.y);
    ctx.scale(scale,scale);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.rotate(heading);
    if(!from && !setBall && type!=='kickboard' && type!=='odor'){
      for(const y of [-3,3])line(-12,y,-31,y,'#f6ebcd94',1.6);
    }
    if (type==='odor') {
      const drift=Math.sin(time*10)*3;
      oval(-21,drift,12,10,null,'#a6b63d77');
      oval(-9,5-drift,17,12,'#718341a0','#b4cc59cf',1.5);
      oval(-4,-6+drift,15,13,'#718341a0','#cfdf67cf',1.5);
      oval(7,drift,12,11,'#718341a0','#dcec89de',1.5);
      oval(-17,-15-drift,4,4,'#74882f','#eef2aa',1);
      oval(-29,12+drift,3,3,null,'#c0d868');
    } else if (type==='pass') {
      // A spinning oval in the rugby club's navy and yellow, in both views.
      ctx.rotate(.26*Math.sin(time*16));
      oval(0,0,20,12,ink,glaze(-12,24,'#728fb4','#243762','#10182c'),2);
      for(const side of [-1,1])line(11*side,-8,11*side,8,'#ffd669',4);
      line(-7,0,7,0,cream,1.5);
      for(let i=-5;i<=5;i+=5)line(i,-3,i,3,cream,1.5);
    } else if (shot.glyph) {
      ctx.rotate(-heading);
      oval(0,0,shot.glyph.length*9+6,14,type==='lambda'||type==='logic'&&!shot.bounce?mint:gold,ink,2);
      text(shot.glyph,0,0,16,cream);
    } else if (type==='ball') {
      if(!setBall)ctx.rotate(time*11);
      oval(0,0,13,13,ink,glaze(-12,24,'#fff9e9','#ebd6b7','#837264'));
      oval(0,0,5,5,null,ink);
      for(let i=0;i<5;i++){
        ctx.rotate(tau/5);
        line(0,4,0,10,'#322a22',.8);
        oval(0,10,3.5,2,null,ink);
      }
    } else if(type==='handball') {
      // A round, two-colour handball. The seams spin under a fixed highlight.
      ctx.rotate(-heading);
      oval(0,0,14,14,'#182036',glaze(-14,28,'#fff997','#ffcc32','#ca710d'));
      ctx.save();
      ctx.rotate(time*8);
      for(let i=0;i<3;i++){
        ctx.beginPath();
        ctx.moveTo(-3,-13);
        ctx.bezierCurveTo(-13,-2,1,7,7,4);
        ctx.quadraticCurveTo(-3,2,4,-13);
        ctx.closePath();
        ctx.fillStyle='#115aa5';
        ctx.fill();
        ctx.rotate(tau/3);
      }
      ctx.restore();
      oval(-4,-7,4,2.5,null,'#fffff2c4');
    } else if(type==='kickboard') {
      for(const side of [-1,1]){
        line(-5,side*10,-38,side*17,'#95e7ffac',4);
        line(-10,side*11,-26,side*12,'#fffefe',2.7);
      }
      line(-9,0,8,0,'#11364c',28);
      line(-9,0,8,0,glaze(-11,22,'#77f8ff','#2390c9','#075b99'),24);
      line(-11,-11,-11,11,cream,3);
      for(const y of [-5,5])line(5,y,12,y,'#0a3a56',4);
    } else if(type==='three') {
      ctx.rotate(time*7);
      oval(0,0,14,14,ink,glaze(-13,27,'#ffbc70','#cd631c','#76350f'));
      oval(0,0,6,13,'#66301a',null,2);
      line(-13,0,13,0,'#66301a',2);
    } else if(type==='survey') {
      // Hold the two answers upright from either side of the room.
      ctx.rotate(-heading+.12*Math.sin(time*10));
      box(-30,-23,60,46,ink);
      box(-28,-21,56,42,'#fff6d8');
      box(-28,-21,56,4,'#344865');
      for(const y of [-7,10]){
        box(-24,y-5,10,10,ink);
        box(-23,y-4,8,8,'#fffdf4');
        text(y<0?'はい':'いいえ',7,y,12,ink);
        if(shot.yes===(y<0)){
          line(-24,y-1,-20,y+3,'#b61f14',2.6);
          line(-20,y+3,-13,y-6,'#b61f14',2.6);
        }
      }
    } else if (type==='pen') {
      // The dipped end of each litmus strip has changed colour.
      const blue='#497de5',red='#ef5262';
      ctx.rotate(.14*Math.sin(time*14+shot.x*.01));
      box(-20,-7.5,40,15,ink);
      box(-18.5,-6,37,12,cream);
      box(-17,-4.5,34,9,shot.blue?blue:red);
      box(8,-4.5,9,9,shot.blue?red:blue);
      box(-17,-4.5,34,2,'#ffffff65');
    } else if(type==='notebook') {
      ctx.rotate(-heading+.28*Math.sin(time*9));
      box(-16,-21,32,44,ink);
      box(-14,-19,28,40,'#f9dfad');
      box(-14,-19,28,37,'#9d3541');
      box(-9,-14,20,23,cream);
      text('字',1,-3,17,'#911c16');
      text('十頁',1,15,10,cream);
    } else {
      ctx.rotate(-heading+.4*Math.sin(time*12));
      box(-11,-14,22,28,ink);
      box(-10,-13,20,26,glaze(-12,24,'#fff3ce','#dcc69e'));
      for(let i=-7;i<=8;i+=4)box(-6,i,12,1.5,'#925542');
    }
    ctx.restore();
  }

  function create({kind, year, label, profile: p, practice = false, exam, seniorYear, roomYear, roomTag, drawChief, space, onToast = () => {}, onSound = () => {}, onMakeover}) {
    const room = ['soccer','relay'].includes(kind) ? 'turf' : kind;
    const squad = fieldRivals(kind);
    const match = kind.endsWith('Match') ? kind.slice(0, -5) : '';
    const dojo = kind === 'dojo';
    const dressed = (match || dojo) && p.clothes?.includes((dojo?'judo':match) + 'Gi');
    const classroom = kind === 'classroom', pool = kind === 'pool', street = kind === 'street';
    const geography = classroom && (exam==='geography'||!exam&&practice&&label===geographyRoom);
    const practical = classroom && (geography || !!exam);
    const friendly = exam==='literature';
    const shooting = match==='basket'||match==='archery';
    const seating = classroom && space?.seating;
    const office = kind==='turf' && space?.office;
    const {door,threshold} = seating || fixtures;
    const board = office ? {x:480,y:183} : seating?.board || fixtures.board;
    // Approach the door from inside. The teacher steps into the open front
    // aisle beside each fixture, leaving room for the student using it.
    const doorUse = seating ? threshold : door;
    const doorEntry = seating ? {x:threshold.x-54,y:threshold.y} : door;
    const boardEntry = seating ? {x:board.x,y:board.y-60} : board;
    const senior = classroom && !exam && !practice && roomTag !== '選抜クラス' &&
      Number.isInteger(seniorYear) && seniorYear > year && seniorYear <= 6;
    const challenger=space?.challenger;
    const gap = challenger ? challenger.year-year : senior ? seniorYear - year : 0;
    const omura=street && space.omura;
    const opponentYear = omura ? 6 : challenger ? challenger.year : senior ? seniorYear : match ? Math.min(6, year+1) : roomYear || year;
    const instructor = !practical && !street && !senior && !match && !challenger;
    const lesson=classroom&&!practice&&JohokuSchool.stages[year-1]?.find(s=>s.kind==='classroom');
    const role = geography ? 'geography' : exam || (instructor ?
      (classroom ? lesson?.coach || 'recruit' : kind) : '');
    // Only the final encounter adds the counting mistake and the makeover.
    const instructorId = role==='relay' ? 'turf' : role;
    const moves=teacherMoves[instructorId];
    const leader = challenger ? label+(gap?'の先輩':'の同級生') :
      omura ? '大村先輩' : street ? (space.adult?'絡んできた大人':'他校の不良') : senior ? label + 'の先輩' : role ? JohokuSchool.teachers[instructorId] : {
      basketMatch:'バスケ部の先輩', archeryMatch:'弓道部の先輩',
      judoMatch:'柔道部の先輩', kendoMatch:'剣道部の先輩', shorinjiMatch:'少林寺拳法部の先輩'
    }[kind];
    // PE penalties are separate from the difficulty of each teacher's attacks.
    const teacherPower = moves ? 1 + .06 * clamp(year - 1, 0, 5) : 1;
    const teacher = instructor && role!=='proof' && role!=='magara';
    const coach = friendly ? 'kuramoto' : geography ? '' : instructorId;
    const outdoor = !!space?.outdoor;
    const player = space?.actor || person(480,450,'hero',0);
    if (!space) player.dir = -Math.PI / 2;
    Object.assign(player,{kind:'hero',variant:0,attack:0,flinch:0});
    const heightFor=a=>geography && a===boss ? 85 : outdoor ? (a===player || challenger ? 70 : a===boss ? 90 : 69) :
      space ? (a===player ? 89 : a===boss ? 98 : 85) : (a===player ? 70 : a===boss ? 73 : 65);

    function move(actor, target, step, manual=false) {
      const {x,y}=actor;
      if(space?.corner&&!manual)target=space.corner(actor,target);
      const free=street||space?.pursuit||outdoor;
      const tx=free?target.x:clamp(target.x,65,895);
      const ty=free?target.y:clamp(target.y,161,544);
      const dx=tx-x,dy=ty-y;
      const length=Math.hypot(dx,dy);
      const travel=Math.min(length,step);
      // Match free walking at aisle corners, including the last fraction
      // of a step. Only visible movement should turn or animate a fighter.
      actor.x=travel===length?tx:x+travel*dx/length;
      actor.y=travel===length?ty:y+travel*dy/length;
      space?.slide?.(actor,x,y);
      if(length>.01)actor.dir=Math.atan2(dy,dx);
      actor.moving=length>.01&&(actor.x!==x||actor.y!==y);
      if(actor.moving)actor.phase=(actor.phase+travel*.062)%tau;
    }
    const enemies = [], effects = [], shots = [], loot = [];
    let status = 'playing', time = 0, destination, boss;
    let focus = null, cursor = null, pendingShot = false, chasing = false;
    let emptyHold = false, swing = null, punchSide = 1, grapple = null;
    let cooldown = 0, invincible = 0, hurtUntil = 0, shielded = false, nextTip = 0;
    let entrance, openUntil = 0;
    let covered = false, makeover = false;
    const club = p.club === match || match==='basket'&&p.ally==='バスケ部' ? '' : p.club;
    // A visiting ally lends a passive effect. Only the player's own club
    // supplies an active move, even if the teacher confiscated all equipment.
    const member = p.membership || 'home';
    let nextArea = 0, nextSpecial = 0, technique = null;
    // The equipped technique and its timer remain independent of club moves.
    let nextTechnique = 0, mastery = null;
    const remaining = until => until <= time + 1e-8 ? 0 : until-time;
    // Only the PE teacher responds to badness. Seniors respond to the grade gap.
    const recovery = 1.72 - (teacher ? .003 * clamp(p.bad || 0, 0, 100) : .08 * gap);
    let combo = 0, diskRead = false, dozed = false;
    const entryAt = 6;
    const reserves = !practice && !office && ((kind === 'relay' && year === 4) || (kind === 'turf' && year === 6))
      ? [{at: 13.5, x: 85, y: 285, variant: 4}, {at: 18.5, x: 875, y: outdoor ? 245 : 415, variant: 5}] : [];
    const gear = id => p.equipped === id;
    const skill = i => p.ability?.[i] || 0;
    const teacherPresent = () => teacher && !!boss;
    const has = id => !Array.isArray(p.weapons) || p.weapons.includes(id);
    const poolSupply = () => pool && (p.chalk < 3 || !has('chalk')) ? board : null;
    // An attack order can outlive a click while the player is still closing the gap.
    // Keep its tool on the order, never on the saved primary loadout.
    let alternate = null;
    const toolId = () => alternate || (p.weapon===0 ? 'fist' : p.weapon===3 ? p.melee||'wipe' : 'chalk');
    const hand = () => toolId()==='fist' ? fists : melee[toolId()];
    const strokeId = () => hand()===fists ? 'fists' : toolId();
    const weaponRange = () => (hand()?.range || (club==='archery'?450:360)) * (gear('ruler') ? 1.4 : 1);
    const cost = () => toolId()==='chalk' ? 1 : 0;
    // Use the same proportion as the 62 x 90 body clearance below. A jab
    // stays within arm's reach on both axes of the oblique view.
    const strikingDistance = foe => hand() === fists ?
      Math.hypot((foe.x-player.x)*90/62, foe.y-player.y) : distance(player, foe);

    function checkWeapon() {
      if (p.weapon === 0) return;
      if (p.weapon === 1 && has('chalk')) return;
      const id = p.melee || 'wipe';
      if (p.weapon === 3 && Object.hasOwn(melee, id) && has(id)) return;
      p.weapon = 0;
    }
    if(!friendly)checkWeapon();

    function enemyAt(x, y) {
      const hits = enemies.filter(foe => foe.resolve > 0 && Math.abs(x - foe.x) <= 34 &&
        y >= foe.y - (space ? heightFor(foe)+7 : foe === boss ? 85 : 71) && y <= foe.y + 16);
      // Contact moves can put a second fighter just below the selected ring.
      return hits.find(a=>Math.hypot(x-a.x,2*(y-a.y))<18)||closest({x, y: y + 30}, hits);
    }

    const isEnemy = (x, y) => !friendly && status === 'playing' && !!enemyAt(x, y);

    function clearAim() {
      focus = cursor = null;
      pendingShot = chasing = false;
    }

    // Lock the actor, not the patch of floor the actor occupied on pointerdown.
    // A released tap is owed one shot. A held pointer can keep firing while moving.
    function select(input) {
      if (!input.fire) emptyHold = false;
      if (input.fire) {
        const id = input.secondary || null;
        if (id!==alternate) { clearAim(); emptyHold=false; }
        alternate=id;
      }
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
      if (!input.fire && !pendingShot) alternate=null;
    }

    function opponent(x, y, style, variant, resolve, wait) {
      const foe = Object.assign(person(x, y, style, variant), {
        resolve, max: resolve, wait, turn: 0, strikes: 0, silence: 0, slot: enemies.length
      });
      // Reserves join in lane order. The same club drives the kit and the attack.
      if(style==='enemy'&&squad.length)foe.sport=squad[variant%squad.length].sport;
      enemies.push(foe);
      return foe;
    }

    if(challenger){
      const {x,y,variant,phase}=challenger;
      boss=opponent(x,y,'enemy',variant,125+10*year+15*gap,.55);
      boss.phase=phase;
      boss.dir=angle(boss,player);
    } else if (omura) {
      const {x,y}=space.spawns[0];
      boss=opponent(x,y,'enemy',5,180,.42);
      boss.dir=angle(boss,player);
    } else if (street) {
      space.spawns.forEach(({x,y},i)=>{
        const e=opponent(x,y,'enemy',i+3,(space.adult?86:48)+5*year,.46+i*.71);
        e.dir=angle(e,player);
      });
    } else if (office) {
      // Step out from the last desk. The other teachers stay seated.
      enter(565,198);
      boss.dir=angle(boss,player);
    } else if (dojo) {
      // He meets the pupil at the door, with his back to the centre of the mat.
      const dir=angle(player,{x:480,y:350});
      boss=opponent(player.x+78*Math.cos(dir),player.y+78*Math.sin(dir),'teacher',2,660,0);
      boss.dir=angle(boss,player);
      openingAssist();
    } else if (pool) {
      // Start one lane away, within chalk range and the phone camera.
      const dir=angle(player,{x:480,y:350});
      boss=opponent(player.x+248*Math.cos(dir),player.y+248*Math.sin(dir),'teacher',2,444,.82);
      boss.dir=angle(boss,player);
      openingAssist();
    } else if (practical) {
      // Both side aisles can be off screen on a phone. If the pupil has already
      // walked to the middle, use the length of the clear aisle for dodging room.
      const point=seating?{x:510,y:player.y}:{x:820,y:327};
      if(seating&&Math.abs(player.x-point.x)<190)point.y+=player.y>board.y?-160:160;
      boss=opponent(point.x,point.y,geography?'cartographer':'teacher',0,216+year*20,1.05);
      boss.dir=angle(boss,player);
      if(friendly){
        player.moving=false;
        player.dir=angle(player,boss);
      }else openingAssist();
    } else if (match) {
      const {x,y}=space?.partner||{x:480,y:212};
      boss = opponent(x,y,exam?'teacher':'enemy',3,exam?216+year*20:330+year*24,.75);
      boss.dir=angle(boss,player);
      openingAssist();
    } else if (outdoor) {
      for(const {x,y,variant} of squad)opponent(x,y,'enemy',variant,44+5*year,1.25+variant*.63);
    } else {
      const positions = seating ? [[400,353],[622,235],[870,471],[128,235]] :
        space?.desks?.length ? [[318,213],[642,210],[158,395],[802,391]] : [[255, 278], [693, 268], [121, 395], [837, 391]];
      const count = senior ? 2 + Math.floor((gap-1)/2) : kind === 'relay' || kind === 'turf' ? 4 : year > 1 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        opponent(...positions[i], 'enemy', i, 44 + 5 * year + 15 * gap, 1.25 + i * .63);
      }
      // Everyone is already in their own classroom. No six-second teacher entrance.
      if (senior) {
        boss = opponent(seating ? 511 : 480, 211, 'enemy', 4, 270 + 32 * seniorYear + 78 * gap, 1);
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
      technique = null;
      for (const foe of enemies) {
        foe.cast = foe.dash = foe.second = null;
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
        const d=distance(player,item);
        const amount = item.type === 'chalk' ? Math.min(12 - p.chalk, item.amount) :
          item.type === 'bento' ? Math.min(JohokuSchool.maxBento - p.bento, item.amount) : item.amount;
        item.notice = amount<=0 && d<110 ? (item.type==='bento'?'弁当は満杯':'満杯') : '';
        if (d>54 || amount<=0) continue;
        p[item.type] = (p[item.type] || 0) + amount;
        if (item.type === 'chalk' && !has('chalk')) p.weapons.push('chalk');
        onSound('tap');
        loot.splice(i, 1);
        const label = item.type === 'chalk' ? 'チョーク×' + amount : item.title;
        burst(item.x, item.y - 48, item.color, '＋' + label, 35);
      }
    }

    function loseResolve(foe, amount, punched=false) {
      // The last point triggers Omura's counter. All weapons, skills and
      // reflected damage must pass through this same limit.
      // Simultaneous hits must not eat into the new health bar during the cut-in.
      if(makeover && foe===boss)return;
      let points = Math.round(amount * (foe.weak > time ? 2 : 1) / (foe.stylish ? 1.2 : 1));
      if(omura)points=Math.min(points,foe.resolve-1);
      if(!points)return;
      foe.resolve = Math.max(0, foe.resolve - points);
      // Hand-to-hand contact is drawn at the knuckles, not as a second
      // diagonal chalk splash over the opponent's waist.
      burst(foe.x, foe.y - 34, gold, '−' + points, punched ? 0 : 40);
      if(foe===boss&&role==='turf'&&!foe.stylish&&foe.resolve*2<=foe.max){
        foe.resolve=foe.max;
        foe.stylish=true;
        makeover=true;
        burst(foe.x,foe.y,gold,'',93);
        onSound('stamp');
        onMakeover?.();
      }
      if (foe.resolve) return;
      foe.retired = time;
      foe.moving = false;
      if(focus===foe)clearAim();
      foe.cast = foe.dash = foe.second = null;
      burst(foe.x, foe.y, mint, '降参', 65);
      if (street) {
        if(enemies.every(e=>!e.resolve))finish('won');
      } else if (foe === boss) finish('won');
      else if (!senior && foe.kind === 'enemy') drop(foe);
    }

    function hit(amount, countedTackle = false, source) {
      if (time < invincible || status !== 'playing') return;
      invincible = time + .73;
      if (mastery?.id==='guard' || mastery?.id==='counter') {
        const riposte=mastery.id==='counter';
        mastery=null;
        burst(player.x,player.y-45,mint,riposte?'返し技！':'受け流し！',32);
        if (riposte) pulseHit(player,205,34,1.2);
        else if (source?.resolve && distance(player,source)<=165) {
          trail('guard',source,mint);
          strike(source,25);
        }
        onSound('hit');
        return;
      }
      if (technique?.id === 'football') {
        technique = null;
        burst(player.x,player.y-44,mint,'ブロック！',48);
        pulseHit(player,180,52,.9);
        onSound('hit');
        return;
      }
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
      const damage = Math.max(1, Math.round(amount * (source===boss ? teacherPower : 1)
        * (countedTackle && gear('slipper') ? .5 : 1)
        * (1 - skill(0) * .08)));
      p.hp = Math.max(0, p.hp - damage);
      hurtUntil = time+.23;
      onSound('hit');
      burst(player.x, player.y - 32, red, '−' + damage, 48);
      if (p.hp === 0 && gear('flashcards') && !dozed) {
        dozed = true;
        p.hp = 1;
        burst(player.x, player.y - 60, mint, 'あと５分… HP 1', 65);
      } else if (p.hp === 0) finish('lost');
    }

    function fire(aim, allowAir = false) {
      if (p.chalk < cost()) {
        if (alternate) {
          clearAim();
          tip('チョーク不足！　黒板で補給しよう。');
          return false;
        }
        // A held ranged attack is not permission to run into the crowd.
        // Close opponents can still be punched. Release to start a new pursuit.
        p.weapon = 0;
        emptyHold = true;
        allowAir = false;
        tip('チョーク不足！　素手に変更。黒板で補給できる');
      }
      if (time < cooldown) return false;
      const tool = hand();
      const range = weaponRange();
      const active = enemies.filter(e => e.resolve > 0);
      const nearby = active.filter(e => strikingDistance(e) <= range);
      if (focus && !nearby.includes(focus)) return false;
      const first = focus || closest(aim ? {x: aim.x, y: aim.y + 30} : player, nearby);
      if (!first && !(tool && allowAir)) {
        if (!tool && active.length) tip('射程外！　少し近づこう');
        return false;
      }
      const damage = (tool ? tool.power + Math.floor(p.level / 2) : 14 + p.level)
        * (gear('stamp') ? 1.25 : 1) * (tool ? 1 : 1 + .1 * skill(1));
      p.chalk -= cost();
      pendingShot = false;
      cooldown = time + (tool ? tool.delay : .4);
      if (first) player.dir = angle(player, first);
      if (tool) {
        const id = strokeId();
        const life = Math.min(.4, tool.delay * .8);
        swing = {id, dir:player.dir, start:time, life};
        player.attack = time + life;
        if (tool === fists) {
          // Commit the target within the existing reach. A tap still finishes
          // its one punch, even if the player releases during the windup.
          punchSide *= -1;
          swing.side = punchSide;
          swing.target = first;
          swing.pending = {nearby, damage};
          return true;
        }
        onSound(first && tool === melee.bag ? 'hit' : 'dust');
        if (tool === melee.wipe) burst(player.x, player.y, cream, '', range);
        effects.push({type:'sweep', x:player.x, y:player.y-32, dir:player.dir, id, age:0, life,
          range:first ? distance(player,first) : range * .6});
        for (const foe of nearby) {
          const inFront = Math.cos(angle(player, foe) - player.dir) >= 0;
          if (foe === first || tool === melee.wipe || (tool === melee.broom && inFront)) loseResolve(foe, damage);
          if (status !== 'playing') break;
        }
      } else {
        swing = null;
        player.attack = time + .19;
        onSound('chalk');
        // One piece of chalk can bounce, but never into the same opponent twice.
        let from = player, to = first;
        const struck = new Set();
        const count = gear('answer') ? 3 : 1;
        while (to && struck.size < count && status === 'playing') {
          effects.push({type: 'trail', x: from.x, y: from.y - 29, tx: to.x, ty: to.y - 29,
            age: 0, life: .24, color: struck.size ? gold : cream});
          loseResolve(to, damage);
          struck.add(to);
          from = to;
          to = closest(from, active.filter(e => !struck.has(e) && distance(e, from) < range));
        }
      }
      followUp(first,nearby);
      return true;
    }

    function punchImpact() {
      const first=swing.target;
      const {nearby, damage}=swing.pending;
      swing.pending=null;
      if (!first?.resolve) { onSound('dust'); return; }
      swing.hit=true;
      swing.dir=angle(player,first);
      first.flinch=time+.16;
      onSound('hit');
      loseResolve(first,damage,true);
      followUp(first,nearby);
    }

    function followUp(first, nearby) {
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
    }

    function openingAssist() {
      if (club !== 'hand' && club !== 'kendo') return;
      boss.silence = time + 2;
      if (club === 'kendo') loseResolve(boss, 30);
      burst(boss.x, boss.y - 72, mint, club === 'kendo' ? '剣道部の先手！' : '味方の援護！', 56);
    }

    // Do not interrupt an already launched tackle. Its fixed lane and the
    // captain's stumble at the end are part of the counterplay.
    function strike(foe, power, stop = 0, punched = false) {
      if (!foe.resolve || status !== 'playing') return;
      if (stop && !foe.dash) {
        foe.silence = Math.max(foe.silence,time+stop);
        foe.cast = foe.second = null;
        foe.moving = false;
      }
      if (power) loseResolve(foe, (power + 2*p.level) * (gear('stamp') ? 1.25 : 1), punched);
    }

    function pulseHit(center, radius, power, stop = 0) {
      burst(center.x,center.y,mint,'',radius);
      for (const foe of enemies) if (distance(center,foe)<=radius) strike(foe,power,stop);
    }

    function trail(id, target, color = mint) {
      effects.push({type:'skill', id, x:player.x, y:player.y-32, tx:target.x, ty:target.y-32,
        age:0, life:.32, color});
    }

    function punchPose(foe,rapid=false) {
      player.dir = angle(player,foe);
      if (!swing?.pending) {
        // The quicker follow-ups land immediately. Each hand recovers
        // before the next strike, without cancelling a committed basic jab.
        const life=.22;
        punchSide*=-1;
        swing={id:'fists', dir:player.dir, start:time-contact*life, life, side:punchSide, hit:true, target:foe, rapid};
        player.attack=swing.start+life;
      }
      foe.flinch=time+.16;
    }

    function quickStrike(foe,id='shorinji') {
      if (!foe?.resolve || distance(player,foe)>152) return;
      const rapid=id==='combo';
      punchPose(foe,rapid);
      if(!rapid)trail(id,foe,gold);
      strike(foe,rapid?17:27,0,rapid);
      onSound('hit');
    }

    function useTechnique(id=p.technique, aim) {
      const spec=globalThis.JohokuSchool?.techniques?.[id];
      if (remaining(nextTechnique) || !spec || !Array.isArray(p.learned) ||
          !p.learned.includes(id) || p.level<spec.level || (spec.requires && !p.learned.includes(spec.requires))) return false;
      if (spec.chalk && (!has('chalk') || p.chalk<spec.chalk)) {
        tip('チョークが足りない。黒板で補給しよう。');
        return false;
      }
      const range={combo:116,hook:156,scatter:440,return:440}[id];
      const targets=range ? enemies.filter(foe=>foe.resolve && distance(player,foe)<=range) : [];
      const selected=aim?enemyAt(aim.x,aim.y):focus;
      const target=targets.includes(selected)?selected:closest(player,targets);
      if (range && !target) {
        tip('技が届かない。もう少し近づこう。');
        return false;
      }
      const {x,y}=player;
      const dir=target?angle(player,target):player.dir;
      switch(id) {
        case 'combo':
          // Let the current hand finish before starting a new one-two.
          mastery={id,target,next:swing?.pending?swing.start+.1:time,left:2};
          progressTechnique();
          break;
        case 'hook':
          punchPose(target);
          effects.push({type:'sweep',id,x,y:y-34,dir,range,age:0,life:.32});
          for(const foe of targets) if(Math.cos(angle(player,foe)-dir)>=-1e-8)strike(foe,36,.65);
          onSound('hit');
          break;
        case 'guard':
        case 'counter':
          mastery={id,start:time};
          onSound('stamp');
          break;
        case 'scatter':
        case 'return': {
          const colors=id==='scatter' ? ['#ff8a83',cream,'#73dcff'] : [mint];
          const rays=colors.map((color,i)=>{
            const a=dir+(i-(colors.length-1)/2)*.34;
            return {x,y,color,dir:a,length:outdoor || street || space?.outside ? range : Math.min(range,laneRange(player,a))};
          });
          mastery={id,x,y,rays,start:time,struck:new Set(),back:false};
          player.dir=dir;
          if (!swing?.pending) {
            swing={id:'',dir,start:time,life:.19};
            player.attack=time+.19;
          }
          p.chalk-=spec.chalk;
          onSound('chalk');
          break;
        }
        default: return false;
      }
      nextTechnique=time+spec.cooldown;
      burst(x,y-82,gold,spec.name,0);
      return true;
    }

    function progressTechnique() {
      const move=mastery;
      if (move.id==='guard' || move.id==='counter') {
        if (time+1e-8>=move.start+1.25) mastery=null;
      } else if (move.id==='combo') {
        if (time+1e-8>=move.next) {
          quickStrike(move.target,'combo');
          move.next+=.16;
          if (--move.left===0) mastery=null;
        }
      } else {
        // Keep both legs on the original line, even if the thrower moves.
        // A new hit list at the turn permits exactly one return hit per foe.
        const piercing=move.id==='return';
        const path=(time-move.start)*880;
        for(const ray of move.rays) {
          if (ray.spent) continue;
          if (piercing && !move.back && path>ray.length+1e-8) {
            move.back=true;
            move.struck.clear();
          }
          const travel=clamp(move.back?2*ray.length-path:path,0,ray.length);
          ray.x=move.x+travel*Math.cos(ray.dir);
          ray.y=move.y+travel*Math.sin(ray.dir);
          for(const foe of enemies) {
            if (!foe.resolve || move.struck.has(foe) || distance(ray,foe)>24) continue;
            move.struck.add(foe);
            strike(foe,piercing?18:20);
            if (!piercing) {ray.spent=true;break;}
          }
          if (path>=ray.length*(piercing?2:1)) ray.spent=true;
        }
        if (move.rays.every(ray=>ray.spent)) mastery=null;
      }
    }

    function useSkill(area, aim) {
      if (remaining(area ? nextArea : nextSpecial)>0) return false;
      const active = enemies.filter(foe=>foe.resolve)
        .sort((a,b)=>distance(a,player)-distance(b,player));
      const selected=!area&&aim&&enemyAt(aim.x,aim.y);
      const nearest=selected||active[0], farthest=selected||active.at(-1);
      const id = area ? 'area' : member;
      const range = {area:170, soccer:540, badminton:420, rugby:220, judo:115, kendo:300, shorinji:152}[id];
      if (range && (!nearest || distance(player,nearest)>range)) {
        tip(area ? '周りに敵がいない。もう少し引きつけよう。' : '技が届かない。もう少し近づこう。');
        return false;
      }
      if (!nearest && ['hand','basket','archery','broadcast'].includes(id)) {
        tip('相手が現れてから使おう。');
        return false;
      }
      const x=player.x, y=player.y;
      const bonus = (seconds,detail={}) => {technique={id,start:time,until:time+seconds,...detail};};
      let sound='dust';
      switch (id) {
        case 'area':
          pulseHit(player,range,28,.7);
          effects.push({type:'ring',x,y,range,age:0,life:.5});
          break;
        case 'home':
          invincible = Math.max(invincible,time+1.8);
          bonus(1.8);
          sound='foot';
          break;
        case 'track':
          bonus(4);
          sound='foot';
          break;
        case 'football':
          bonus(8);
          sound='stamp';
          break;
        case 'tennis':
          bonus(2.5);
          break;
        case 'basket':
          bonus(.45,{x:farthest.x,y:farthest.y,fromX:x,fromY:y});
          player.dir=angle(player,farthest);
          break;
        case 'soccer':
        case 'rugby': {
          const dir=player.dir=angle(player,nearest);
          const dx=Math.cos(dir),dy=Math.sin(dir);
          if (id==='soccer') {
            const reach=outdoor?range:Math.min(range,laneRange(player,dir));
            trail(id,{x:x+reach*dx,y:y+reach*dy});
          }
          else effects.push({type:'sweep',x,y:y-30,dir,id:'broom',age:0,life:.4,range});
          for (const foe of active) {
            const u=foe.x-x, v=foe.y-y, along=u*dx+v*dy;
            if (along<0) continue;
            if (id==='soccer') {
              if (along<=range && Math.abs(u*dy-v*dx)<=60) strike(foe,58);
            } else if (distance(player,foe)<=range) strike(foe,48,1.4);
          }
          sound='hit';
          break;
        }
        case 'badminton':
          for (const foe of active.slice(0,4)) if (distance(player,foe)<=range) {
            trail(id,foe);
            strike(foe,35);
          }
          sound='chalk';
          break;
        case 'hand':
        case 'archery':
        case 'judo':
        case 'kendo': {
          const target=selected || (id==='hand' && boss ? boss : id==='archery' ? farthest : nearest);
          player.dir=angle(player,target);
          trail(id,target,gold);
          if (id==='archery') strike(target,36+Math.min(72,distance(target,player)*.15));
          if (id==='hand') strike(target,74);
          if (id==='judo') strike(target,102,2.4);
          if (id==='kendo') strike(target,78,.9);
          sound=id==='archery'?'chalk':'hit';
          break;
        }
        case 'shorinji':
          quickStrike(nearest);
          if (status==='playing') bonus(.4,{next:time+.18});
          sound=null;
          break;
        case 'chemistry':
          bonus(3,{x,y,next:time+.5});
          pulseHit(player,135,9);
          break;
        case 'broadcast':
          for (const foe of active) {
            trail(id,foe);
            strike(foe,0,1.5);
          }
          sound='whistle';
          break;
        case 'railway': {
          // A classroom has fixed walls. On the field the line is centred
          // on the place the pupil stood when he used the skill.
          const left=outdoor?x-550:-70;
          bonus(1.44,{left,x:left,y,back:false,struck:new Set()});
          sound='whistle';
          break;
        }
        default: return false;
      }
      if (area) nextArea=time+5;
      else nextSpecial=time+8;
      if (id!=='shorinji' && !swing?.pending) {
        swing=null;
        player.attack=time+.24;
      }
      if (sound) onSound(sound);
      const name=area ? '一斉下校' : globalThis.JohokuSchool?.clubs?.[id]?.skill;
      burst(x,y-86,mint,name,48);
      return true;
    }

    function progressSkill() {
      const move=technique;
      if (!remaining(move.until)) { technique=null; return; }
      if (move.id==='basket') {
        if (time+1e-8>=move.start+.4) {
          pulseHit(move,155,62);
          onSound('hit');
          technique=null;
        }
      } else if (move.id==='railway') {
        // Each pupil can be clipped once on the outward run and once on
        // the return, regardless of the frame rate or how long they overlap.
        const leg=(time-move.start)/.72;
        if (leg>=1 && !move.back) {
          move.struck.clear();
          move.back=true;
        }
        move.x=move.left+1100*(1-Math.abs(1-leg));
        for (const foe of enemies) if (foe.resolve && !move.struck.has(foe) &&
          Math.abs(foe.x-move.x)<=62 && Math.abs(foe.y-move.y)<=54) {
          move.struck.add(foe);
          strike(foe,35);
        }
      } else if (move.next!==undefined && time+1e-8>=move.next) {
        if (move.id==='chemistry') {
          pulseHit(move,135,9);
          move.next+=.5;
        } else if (move.id==='shorinji') {
          quickStrike(closest(player,enemies.filter(foe=>foe.resolve)));
          move.next+=.18;
        }
      }
    }

    function enter(x=entrance?.x ?? 480, y=seating ? entrance.y : 197) {
      const style = practice || kind==='soccer' ? 1 : 0;
      boss = opponent(x,y,'teacher',style,(practice ? 450 : 690) + 75 * year,1);
      if (entrance === doorEntry) openUntil = time + 1;
      openingAssist();
    }

    function refill() {
      if(p.weapon===0&&p.chalk<3)onToast('補給完了。遠くを狙うならチョークに持ち替えよう。');
      p.chalk = 12;
      if (!has('chalk')) p.weapons.push('chalk');
      onSound('tap');
      burst(board.x, seating ? board.y : 164, cream, '補給 12', 56);
    }
    function act(name, aim) {
      if (status !== 'playing' || knockout) return false;
      if(friendly){
        if(name!=='listen')return false;
        time=time<7?7:14;
        return true;
      }
      if(grapple&&['fire','secondary','area','special','technique'].includes(name))return false;
      if ((street||space?.outside||challenger||senior) && (name==='use'||name==='board')) return false;
      if (name === 'cancel') {
        alternate=null;
        clearAim();
        emptyHold = false;
        destination = null;
        return true;
      }
      if (['fire','board','use'].includes(name)) {
        clearAim();
        alternate=null;
      }
      if (name==='secondary') {
        const id=JohokuSchool.rightAction(p);
        if (id==='area' || id==='special') return useSkill(id==='area',aim);
        if (Object.hasOwn(JohokuSchool.techniques,id)) return useTechnique(id,aim);
        clearAim();alternate=id;
        return fire(aim,true);
      }
      if (name === 'fire') {
        checkWeapon();
        return fire(null, true);
      }
      if (name === 'area' || name === 'special') return useSkill(name==='area');
      if (name === 'technique') return useTechnique();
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
      if (name !== 'board' && name !== 'use') return false;
      destination = board;
      if (distance(player, board) < 27) {
        refill();
        destination = null;
      }
      return true;
    }

    function walk(dt, input) {
      if (grapple) {
        const {x,y}=player;
        const t=Math.min(1,(time-grapple.start)/.4);
        const arc=t*t*(3-2*t);
        player.x=grapple.x+arc*(grapple.tx-grapple.x);
        player.y=grapple.y+arc*(grapple.ty-grapple.y);
        space?.slide?.(player,x,y);
        player.moving=false;
        if(grapple.twist)player.dir=angle(player,boss)+grapple.twist*Math.sin(t*Math.PI);
        if(t===1){
          if(!grapple.twist&&!grapple.press){
            burst(player.x,player.y,gold,'一本！',53);
            onSound('stamp');
          }
          grapple=null;
        }
        return;
      }
      const dx = input.x || 0, dy = input.y || 0;
      const water = pool && player.x > 95 && player.x < 865 && player.y > 212 && player.y < 525;
      const speed = (space?.outside ? 390 : outdoor ? 304 : 240) * (input.run ? 1.45 : 1) * (1 + .05 * skill(2)) * (club === 'track' ? 1.05 : 1) *
        (water ? .74 : 1) * (technique?.id==='track' ? 1.7 : 1);
      player.moving = false;
      if (input.target) destination = null;
      if (dx || dy) {
        destination = null;
        move(player, {x: player.x + dx * 30, y: player.y + dy * 30}, speed * dt, true);
      } else if (destination || input.target) {
        move(player, destination || input.target, speed * dt);
      } else if (!emptyHold && p.chalk >= cost()) {
        const auto = input.fire && !input.aim && hand();
        const target = chasing ? focus : auto && closest(player, enemies.filter(e => e.resolve));
        if (target && strikingDistance(target) > weaponRange()) move(player, target, speed * dt);
      }
      if (destination && distance(player, board) < 27) {
        refill();
        destination = null;
      }
    }

    // Store the telegraph in floor coordinates. Both renderers and the
    // damage test use this exact convex outline even if the target moves.
    function laneRange({x,y},dir){
      if(office)return space.lane({x,y},dir);
      const c=Math.cos(dir),s=Math.sin(dir);
      // cos(π/2) is slightly positive. A shot along the wall should not
      // count as a collision at the instant it leaves a teacher's hand.
      return Math.min(Math.abs(c)>1e-8?((c>0?895:65)-x)/c:Infinity,
        Math.abs(s)>1e-8?((s>0?544:161)-y)/s:Infinity);
    }
    function aimLane(cast,width) {
      const {x,y,dir}=cast,c=Math.cos(dir),s=Math.sin(dir);
      const range=laneRange(cast,dir);
      const at=(length,side)=>({x:x+c*length-s*side,y:y+s*length+c*side});
      cast.path=[at(0,-width),at(range,-width),at(range,width),at(0,width)];
      cast.target=at(range,0);
      cast.muzzle=at(Math.min(range,1.05/Math.hypot(c/96,s/50)),0);
    }
    function aimBlade(cast) {
      // One metre is 96 classroom units across and 50 along the rows.
      const yaw=Math.atan2(Math.sin(cast.dir)/50,Math.cos(cast.dir)/96);
      cast.path=[{x:cast.x,y:cast.y}];
      for(let i=-10;i<=10;i++){
        const a=yaw+i*.112;
        cast.path.push({x:cast.x+192*Math.cos(a),y:cast.y+100*Math.sin(a)});
      }
    }
    function inOutline(path,a) {
      return path.every(({x,y},i)=>{
        const b=path[(i+1)%path.length];
        return (b.x-x)*(a.y-y)-(b.y-y)*(a.x-x)>=-1e-7;
      });
    }
    // Record origins as well as headings. Litmus strips and Magara's
    // reversal must travel down exactly the lines that both cameras showed.
    function aimShots(cast,turn) {
      const {type,dir,x,y}=cast;
      const lane=(angle,start={x,y})=>{
        if(outdoor&&space.lane&&type==='ball')
          return {...start,dir:angle,range:space.lane(start,angle)};
        const range=outdoor||space?.pursuit ? 780 : laneRange(start,angle);
        return {...start,dir:angle,range:type==='lambda'?Math.min(380,range):range};
      };
      if(type==='word'){
        cast.rays=['だから','ダメ','なんだよ'].map((glyph,i)=>({...lane(dir+(i-1)*.34),glyph}));
      }else if(type==='pass'){
        cast.rays=[-1,0,1].map(i=>lane(dir+i*.42));
      }else if(type==='lambda'){
        cast.rays=[-1,0,1].map(i=>lane(dir+i*.46));
        cast.glyph='λ';
      }else if(type==='pen'){
        // Start along a row or column so the three paper strips fit even
        // at the wall. Project the spacing to keep 84 units between lanes.
        const c=Math.abs(Math.cos(dir)),s=Math.abs(Math.sin(dir)),step=84/Math.max(c,s);
        const [at,lo,hi]=c>s?[y,161,544]:[x,65,895];
        const shift=at-step<lo?1:at+step>hi?-1:0;
        cast.rays=[-1,0,1].map(i=>{
          const offset=(shift+i)*step;
          return {...lane(dir,c>s?{x,y:y+offset}:{x:x+offset,y}),blue:i===0};
        });
      }else{
        const ray=lane(dir);
        cast.rays=[ray];
        if(type==='survey')ray.yes=turn%2===0;
        if(type==='ball'){
          // Spot the ball in front of the kicking foot, on the forecast line.
          const lead=Math.min(25,ray.range);
          ray.x+=lead*Math.cos(dir);ray.y+=lead*Math.sin(dir);
          ray.range-=lead;
        }
        if(type==='logic'){
          ray.glyph='ある';
          const dx=Math.cos(dir),dy=Math.sin(dir);
          const edge={x:x+ray.range*dx,y:y+ray.range*dy};
          const wall=dx>0?895:65,fence=dy>0?544:161;
          const side=Math.abs(edge.x-wall)<1e-6,end=Math.abs(edge.y-fence)<1e-6;
          if(side)edge.x=wall;
          if(end)edge.y=fence;
          const back=Math.atan2(end?-dy:dy,side?-dx:dx);
          ray.bounce={...edge,dir:back,range:laneRange(edge,back),glyph:'ない'};
        }
      }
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
      const close = geography ? Math.hypot((foe.x-player.x)/96,(foe.y-player.y)/50)<=1.95 :
        distance(foe,player)<=112;
      if(foe===boss && moves && close){
        foe.strikes++;
        if(moves.hit==='saber'){
          // Resolve the sweep now. Only its afterglow reaches either renderer.
          const blade={type:'saber',x:foe.x,y:foe.y,dir:angle(foe,player)};
          aimBlade(blade);
          release(foe,blade);
        }else{
          contactHit(foe,moves.hit);
          // A teacher can move back for a throw. Closing the gap still
          // forces the same instant contact move on the next decision.
          foe.stepBack=instructor&&!dojo&&(moves.hit==='press'||foe.strikes%4===2);
        }
        return;
      }
      foe.stepBack=false;
      const turn = foe.turn++;
      let type = 'sheet', text = '回覧！', radius = 0;
      if(foe.sport==='rugby'){
        type='dash';text='タックル！';
      }else if(foe.sport==='soccer'){
        type='ball';text='シュート！';
      }else if (street) {
        type = 'dash';
        text = omura ? '目、そらすなよ！' : space.adult ? 'どこ見て歩いてんだ！' : foe.slot ? '逃がすか！' : 'ちょっと貸せよ！';
      } else if (foe === boss) {
        if(foe.stylish && turn%3===1){
          type='pass';text='三連パス';
        }else if(foe.stylish && turn%3===2){
          type='patrol';text='連帯責任';radius=92;
        }else if(moves){
          type=moves.type;
          text=moves.far;
          radius=moves.radius||0;
        } else if(match==='basket'){
          type='three';text='山なりスリー';radius=89;
        } else if(match==='archery'){
          type='arrow';text='吸盤矢・皆中';
        } else if (match === 'judo') {
          type='throw';
        } else if (match === 'kendo') {
          type=close?'men':'dash';text='踏み込み面';
        } else if (match === 'shorinji') {
          type='pair';
        } else if (senior) {
          if (turn % 2) {
            type = 'patrol'; text = 'そこ、俺の席！'; radius = 80 + 8 * gap;
          } else {
            text = '後輩、何の用だ？';
          }
        }
      }
      // A contact hit is resolved on the same tick, before any forecast
      // reaches the screen. Only the recovery pose is visible.
      if(close && (type==='sheet'||street))type='punch';
      if(['throw','pair','punch','kick','men'].includes(type)){
        contactHit(foe,type);
        return;
      }
      const delay = windups[type] || (shooting ? .94 : match ? .68 : foe === boss ? 1.04 : .8);
      const windup = (delay + (club === 'study' ? .3 : 0)) * (foe === boss ? .7 : 1);
      const lob=type==='three'||type==='handball'||type==='notebook';
      const center = type === 'patrol'||lob ? player : foe;
      if (type === 'dash') onSound('whistle');
      foe.cast = {type, text, radius, x: center.x, y: center.y,
        dir: angle(foe, player), start: time, end: time + windup};
      if(type==='halo')foe.cast.inner=104;
      if(throws[type]||type==='sheet')aimShots(foe.cast,turn);
      if(type==='ball'&&close){
        release(foe);
        return;
      }
      if(type==='rifle'||type==='arrow'||type==='belt')aimLane(foe.cast,type==='arrow'?23:32);
      if(lob){
        foe.cast.from={x:foe.x,y:foe.y};
        if(type!=='three'){
          foe.counter={id:'throw',dir:foe.cast.dir,start:time-.16,life:.4};
          foe.attack=foe.counter.start+foe.counter.life;
        }
      }
      if (type === 'dash') {
        // Clip the entire lane once. Clamping each step independently lets a
        // diagonal charge slide along a wall and hit someone outside the lane.
        const cast = foe.cast;
        const dx = Math.cos(cast.dir), dy = Math.sin(cast.dir);
        const edge = street||outdoor ? space.lane?.(cast,cast.dir)??Infinity : laneRange(cast,cast.dir);
        const slowed = club === 'soccer' ? clamp(15 - cast.end, 0, .51) : 0;
        // A shorter rugby tackle leaves a chance to counter the miscount at close range.
        const tackle = kind === 'turf'||foe.sport==='rugby' ? Math.max(200, distance(foe, player) + 80) : Infinity;
        cast.length = Math.min(edge, tackle, 620 * (.51 - .2 * slowed) * (gear('watch') ? .72 : 1));
        cast.target = {x: cast.x + dx * cast.length, y: cast.y + dy * cast.length};
      }
    }

    function contactHit(foe,type) {
      const dir=angle(foe,player);
      const kick=type==='kick',toss=type==='throw',pair=type==='pair',second=type==='second';
      const twist=type==='twist',press=type==='press',handStrike=type==='punch'||type==='slap'||type==='wipe';
      const id=['punch','pair','second'].includes(type)?'fists':type;
      const life=type==='wipe'?.56:press?.72:twist?.66:toss?.58:(kick||type==='ruler')?.44:type==='slap'?.38:.27;
      foe.moving=false;
      const followThrough=foe===boss && role && (kick||handStrike) && foe.strikes%2===0;
      foe.counter={id,dir,side:second||followThrough?1:-1,start:time-(press?.18:(toss||kick)?.4:contact)*life,life};
      foe.attack=foe.counter.start+life;
      // Getting back to the mat costs .4s. Leave one more jab after a sparring throw.
      foe.wait=match?1.53:foe===boss?recovery+(dojo?.5:0):2.96;
      if(match&&toss)foe.wait+=fists.delay;
      if(handStrike&&!street&&role!=='proof')foe.wait+=.86;
      if(kick&&role==='soccer')foe.wait+=.45;
      const hp=p.hp;
      if(toss||twist||press){
        if(twist)burst(foe.x,foe.y-108,gold,'乳首捻り',0);
        const pressure=role==='relay'?9:15;
        hit(press?pressure:twist?11:(dojo?16:24)*(dressed?.5:1),false,foe);
        if(p.hp<hp && status==='playing'){
          // Cancel pending punches, not flying chalk or other independent effects.
          // Held fire resumes when walk() releases the grip.
          swing=null;player.attack=0;
          if(mastery?.id==='combo')mastery=null;
          if(technique?.id==='shorinji')technique=null;
          player.dir=dir+Math.PI;
          if(press){
            // Pull only along the gap between the two bodies, including on
            // the outdoor pitch whose coordinates extend beyond a classroom.
            const grip=Math.min(39,distance(foe,player));
            grapple={x:player.x,y:player.y,start:time,press,
              tx:foe.x+grip*Math.cos(dir),ty:foe.y+grip*Math.sin(dir)};
          }else if(twist){
            // Tug the sleeve sideways towards the open part of the pool.
            const side=(350-player.y)*Math.cos(dir)-(480-player.x)*Math.sin(dir)>=0?1:-1;
            grapple={x:player.x,y:player.y,start:time,twist:side,
              tx:clamp(player.x-side*56*Math.sin(dir),65,895),ty:clamp(player.y+side*56*Math.cos(dir),161,544)};
          }else{
            grapple={x:player.x,y:player.y,start:time,
              tx:clamp(foe.x-113*Math.cos(dir),65,895),ty:clamp(foe.y-113*Math.sin(dir),161,544)};
          }
        }
        return;
      }
      // Full classes add two or three students before the teacher steps in.
      // Budget their damage too so a bare-handed pupil can finish the lesson.
      const crowded=classroom&&instructor;
      const fist=role==='magara'?1:crowded?6:role?9:11+gap;
      const foot=role==='soccer'?9:role==='math'?17:13;
      const damage=kick?foot:type==='men'?(exam?18:26)*(dressed?.5:1):
        pair?13:second?16:street?14:foe===boss?fist:5+gap;
      // Apply α to the same hit, before armour and invincibility.
      if(role==='yosan')foe.counter.alpha=1+(foe.strikes-1)%3;
      hit(damage+(foe.counter.alpha||0),false,foe);
      if(p.hp<hp){
        if(type==='wipe'){
          effects.push({type:'powder',x:player.x,y:player.y,age:0,life:.62});
          onSound('dust');
        }else foe.counter.hit=true;
        player.flinch=time+.16;
      }
      // The follow-up can be interrupted or stepped away from after the first hit.
      if(pair && status==='playing' && time>=foe.silence)foe.second=time+.8;
    }

    function counter(foe,cast,at) {
      const {type,dir}=cast;
      if (geography) return {id:type,dir,start:at-contact*.48,life:.48};
      if(type==='ball')return {id:'kick',dir,start:at-.18,life:.45};
      if(type==='odor')return {id:'waft',dir,start:at-.34*.62,life:.62};
      if((cast.rays&&type!=='sheet')||type==='belt')return {id:'throw',dir,start:at-.16,life:.4};
      if(type==='sheet' && foe.kind==='enemy')return {id:'fists',dir,start:at-contact*.27,life:.27,side:-1};
      return null;
    }

    function release(foe,cast=foe.cast) {
      const {type, dir, x, y, radius} = cast;
      foe.cast = null;
      foe.wait = match ? .98 : foe === boss ? recovery : 2.96;
      if(type==='saber')foe.wait+=.55;
      if(foe.sport==='rugby'||foe===boss&&(role==='soccer'||role==='relay'))foe.wait+=1;
      if(cast.from&&type!=='three'){
        // The arm is already down when the lob lands. Only the call lingers.
        foe.attack=time;
      }else{
        foe.counter=counter(foe,cast,time);
        foe.attack=foe.counter?foe.counter.start+foe.counter.life:time+.27;
      }
      if (cast.path) {
        const color=type==='rifle'?'#ff94c6':type==='saber'?'#ff5da7':type==='belt'?'#302b41':'#ffd57d';
        effects.push({...cast,age:0,life:type==='arrow'?.19:.3,color});
        onSound(type==='saber'?'dust':'chalk');
        if(inOutline(cast.path,player))hit(type==='saber'?23:type==='arrow'?17:18,false,foe);
      } else if (type === 'dash') {
        foe.dash = {...cast, until: time + .51};
        // The shouted sum is part of the final tackle, not an area hit.
        if(foe===boss&&role==='turf')effects.push({type:'shout',x,y,radius:75,age:0,life:.48});
        if(foe.sport==='rugby'||foe===boss&&coach==='turf'){
          foe.counter={id:'tackle',dir,start:time,life:.51};
          foe.attack=foe.dash.until;
        }
      } else if (type==='halo') {
        const d=distance(cast,player);
        effects.push({...cast,age:0,life:.36,color:gold});
        onSound('stamp');
        if(d>=cast.inner&&d<=radius)hit(19,false,foe);
      } else if (cast.rays) {
        const {speed,damage}=foe.sport==='soccer'?{speed:throws.ball.speed,damage:5}:
          throws[type]||{speed:235,damage:foe===boss?11+2*gap:5+gap};
        for(const ray of cast.rays)shots.push({...ray,type,damage,source:foe,travel:ray.range,glyph:ray.glyph??cast.glyph,
          vx:speed*Math.cos(ray.dir),vy:speed*Math.sin(ray.dir)});
        if(type!=='sheet')onSound(type==='desk'||type==='odor'?'dust':'chalk');
      } else if (radius) {
        burst(x, y, red, '', radius);
        if (distance({x,y},player)<radius)hit(foe.stylish?21:type==='notebook'?16:cast.from?19:13+2*gap,false,foe);
      }
    }

    function throwingLane(foe) {
      // Prefer straight back; at a wall, try either side along a free aisle.
      const dir=angle(player,foe);
      let best={x:foe.x,y:foe.y};
      for(let i=-1;i<8;i++){
        const a=i<0?dir:i*Math.PI/4;
        const point={x:foe.x+194*Math.cos(a),y:foe.y+194*Math.sin(a)};
        if(!outdoor){
          point.x=clamp(point.x,65,895);
          point.y=clamp(point.y,161,544);
        }
        space?.slide?.(point,foe.x,foe.y);
        if(distance(point,player)>distance(best,player))best=point;
      }
      return best;
    }
    function miscountOpening(foe){
      foe.weak = time + (club === 'study' ? 3.6 : 2.6);
      burst(foe.x, foe.y, gold, '２人足りない！', 72);
    }
    let knockout=0;
    function advance(foe, dt) {
      foe.moving = false;
      // Omura breaks through even a stun, but has to catch up before the
      // punch can land. Give the contact and recoil time to play on the road.
      if(omura && (time>=9 || foe.resolve===1)){
        foe.cast=foe.dash=null;
        if(distance(foe,player)>88)move(foe,player,dt*880);
        if(distance(foe,player)>93)return;
        foe.moving=player.moving=false;
        foe.counter={id:'fists',side:-1,dir:angle(foe,player),start:time-contact*.52,life:.52,hit:true};
        foe.attack=time+(1-contact)*.52;
        knockout=time+.59;
        player.flinch=time+.16;
        player.attack=time;
        p.hp=0;
        hurtUntil=time+.32;
        burst(player.x,player.y-45,red,'バシッ！',48);
        onSound('hit');
        return;
      }
      if (!foe.resolve || time < foe.silence || time < foe.weak) return;
      // Only movement speeds up. The painted lane, reaction time, other
      // players and the post-tackle counter window all keep their timing.
      const stride = dt * (club === 'soccer' && time < 15 ? .8 : 1) * (foe.stylish ? 1.5 : 1);
      if (foe.dash) {
        const {dir, x, y, target, length, until} = foe.dash;
        move(foe, target, stride * 620);
        const along = (player.x - x) * Math.cos(dir) + (player.y - y) * Math.sin(dir);
        if (foe.moving && along >= 0 && along <= length+1e-8 && distance(foe, player) < 44) {
          const men=exam==='kendo'?18:26;
          hit(match==='kendo' ? (dressed ? men/2 : men) : foe.sport==='rugby'?5:14,foe===boss&&role==='turf',foe);
        }
        if (time >= until && status === 'playing') {
          foe.dash = null;
          if (foe===boss && role==='turf')miscountOpening(foe);
        }
        return;
      }
      if (foe.cast) {
        if (time >= foe.cast.end) release(foe);
        return;
      }
      if(foe.second){
        if(time>=foe.second){
          foe.second=null;
          if(distance(foe,player)<=126)contactHit(foe,'second');
        }
        return;
      }
      foe.wait -= dt;
      if(challenger){
        if(time<foe.attack)return;
        if(distance(foe,player)>85)move(foe,player,stride*405);
        foe.dir=angle(foe,player);
        if(foe.wait<=0&&distance(foe,player)<=112)contactHit(foe,basics[foe.strikes++%basics.length]);
        return;
      }
      if (street) {
        if(distance(foe,player)>158)move(foe,player,stride*138);
        foe.dir=angle(foe,player);
        if(foe.wait<=0&&distance(foe,player)<245)prepare(foe);
        return;
      }
      if (practical || shooting) {
        if (time<foe.attack)return;
        if (practical && distance(foe,player)>(exam==='math'?96:132))move(foe,player,stride*84);
        foe.dir=angle(foe,player);
        const reach=exam==='artist'?192:exam==='physics'?345:Infinity;
        if (foe.wait<=0 && distance(foe,player)<=reach) prepare(foe);
        return;
      }
      if (match || dojo) {
        if(foe.attack>time)return;
        const range = match==='kendo' ? 275 : match==='judo' ? 105 : 120;
        if (distance(foe,player)>range-12) move(foe,player,stride*(dojo?208:164));
        foe.dir=angle(foe,player);
        if (foe.wait<=0 && distance(foe,player)<=(dojo?310:range)) prepare(foe);
        return;
      }
      // Sprint to keep the chase in view, then resume ordinary attack
      // movement at close range. Running to the corner still evades a hit.
      if(space?.outside&&(!space.inHall(foe)||distance(foe,player)>350)) {
        move(foe,player,stride*620);
        return;
      }
      // Run down a distant target, including from the original entrance.
      // Slow down before the first telegraph so a sidestep is still useful.
      if(outdoor&&distance(foe,player)>350){
        move(foe,player,stride*(distance(foe,player)>630?398:258));
        return;
      }
      if (foe.attack>time && (foe===boss && role || foe.sport==='soccer')) return;
      if(foe.stepBack && foe.wait<=.32 && foe.wait>0 && distance(foe,player)<200){
        if(foe.stepBack===true)foe.stepBack=throwingLane(foe);
        move(foe,foe.stepBack,stride*600,true);
        foe.dir=angle(foe,player);
        return;
      }
      // Blocking his run-up still creates a short opening to counterattack.
      if(foe===boss&&role==='turf'&&foe.wait<=0&&foe.stepBack&&foe.stepBack!==true&&distance(foe,player)<=112){
        foe.stepBack=false;
        miscountOpening(foe);
        return;
      }
      if(office){
        if(distance(foe,player)>96)move(foe,player,stride*100);
        foe.dir=angle(foe,player);
        if(foe.wait<=0&&distance(foe,player)<240)prepare(foe);
        return;
      }
      const facing = foe.slot * 2.4 + .6;
      const spot = {x: player.x + 96 * Math.cos(facing), y: player.y + 94 * Math.sin(facing)};
      move(foe, spot, stride * (space?.outside ? 313 : foe === boss ? 100 : 78));
      foe.dir = angle(foe, player);
      // A tackle starts within reach even under the watch's slow effect.
      const range=foe===boss?240:foe.sport==='rugby'?200:foe.sport==='soccer'?320:340;
      if (foe.wait <= 0 && distance(foe, player) < range) prepare(foe);
    }

    // Keep the student's head and torso visible when surrounded, even at a wall.
    function separate(foe, other, rx, ry) {
      const dx = (foe.x - other.x) / rx, dy = (foe.y - other.y) / ry;
      const d = Math.hypot(dx, dy);
      if (d >= 1) return;
      const ox=foe.x,oy=foe.y;
      const x = other.x + (d ? dx / d : 1) * rx;
      const y = other.y + (d ? dy / d : 0) * ry;
      const free=street||space?.pursuit||outdoor||office;
      foe.x = free ? x : x < 65 ? other.x + rx : x > 895 ? other.x - rx : x;
      foe.y = free ? y : y < 161 ? other.y + ry : y > 544 ? other.y - ry : y;
      space?.slide?.(foe,ox,oy);
      if(office){
        // A tackle can end flush against a desk. Recover on the open side.
        if(foe.x!==x)foe.x=2*other.x-x;
        if(foe.y!==y)foe.y=2*other.y-y;
      }
    }

    function displace(actor,dx,dy){
      const {x,y}=actor;
      actor.x=clamp(x+dx,65,895);
      actor.y=clamp(y+dy,161,544);
      space?.slide?.(actor,x,y);
    }

    function tick(dt, input) {
      time += dt;
      for (let i = effects.length - 1; i >= 0; i--) {
        effects[i].age += dt;
        if (effects[i].age >= effects[i].life) effects.splice(i, 1);
      }
      if(knockout){
        if(time>=knockout)finish('lost');
        return;
      }
      checkWeapon();
      select(input);
      walk(dt, input);
      if(player.flinch>time&&(role==='mentor'||role==='physics')){
        // Resolve the shove against the same desk aisles as walking.
        const dir=boss.counter.dir,dx=Math.cos(dir)*dt*300,dy=Math.sin(dir)*dt*300;
        displace(player,dx,dy);
        if(role==='physics')displace(boss,-dx,-dy);
      }
      if (status !== 'playing') return;
      collect();
      if (swing?.pending && time+1e-8>=swing.start+contact*swing.life) punchImpact();
      if (status !== 'playing') return;
      if (mastery) progressTechnique();
      if (status !== 'playing') return;
      if (technique) progressSkill();
      if (status !== 'playing') return;
      // Announce the nearest approach three seconds before the leader arrives.
      // Once shown, the marker stays put even if the player moves.
      if (classroom && !boss && !entrance && time + 1e-8 >= entryAt-3) {
        entrance = closest(player,[doorUse,board]) === doorUse ? doorEntry : boardEntry;
      }
      if (!street && !boss && time + 1e-8 >= entryAt) enter();
      if (status !== 'playing') return;
      if (reserves.length && time >= reserves[0].at) {
        const arrival = reserves.shift();
        let {x, y} = arrival;
        if (distance(arrival, player) < 125) {
          // On the campus, use the open strip between the two school wings.
          if (outdoor) { x = x < 480 ? 300 : 640; y = 440; }
          else y = 700 - y;
        }
        opponent(x, y, 'enemy', arrival.variant, 38, 1.6);
        burst(x, y - 65, gold, '援軍！', 58);
      }
      if (!grapple && (input.fire || pendingShot) && status === 'playing') fire(input.aim);
      const pace = dt * (gear('watch') ? .72 : 1);
      for (const foe of enemies) {
        if (status !== 'playing') return;
        const charging = !!foe.dash;
        advance(foe, pace);
        // Keep the runner or the planted foot on the line the pupil saw.
        if (!foe.resolve || charging || foe.dash || foe.cast?.type === 'dash' ||
            foe.cast?.type==='ball' || ((match||practical)&&foe.cast)) continue;
        for (const other of enemies) {
          if (other === foe) break;
          if (other.resolve) separate(foe, other, 47, 72);
        }
        if(!grapple)separate(foe, player, 62, 90);
      }
      for (let i = shots.length - 1; i >= 0 && status === 'playing'; i--) {
        const shot = shots[i];
        // Integrate v(t)=v₀e⁻ᵗ exactly for the physics wave. On a bank shot
        // spend any distance left in the tick along the second, reflected lane.
        const speed=Math.hypot(shot.vx,shot.vy),wave=shot.type==='lambda';
        let travel=speed*(wave?1-Math.exp(-pace):pace);
        if(shot.bounce && travel>=shot.range){
          travel-=shot.range;
          Object.assign(shot,shot.bounce,{bounce:null});
          shot.vx=speed*Math.cos(shot.dir);shot.vy=speed*Math.sin(shot.dir);
        }
        travel=Math.min(shot.range,travel);
        shot.x+=shot.vx*travel/speed;shot.y+=shot.vy*travel/speed;
        shot.range-=travel;
        if(wave){shot.vx*=1-travel/speed;shot.vy*=1-travel/speed;}
        if (technique?.id==='tennis' && distance(player,shot)<52) {
          shots.splice(i,1);
          const opponent=closest(player,enemies.filter(foe=>foe.resolve));
          if (opponent) {
            trail('tennis',opponent,gold);
            // Reflect each actual projectile once, even in a multi-shot volley.
            strike(opponent,15+shot.damage*2);
          }
          onSound('hit');
        } else if (distance(player, shot) < (shot.type==='desk'?37:24)) {
          shots.splice(i, 1);
          hit(shot.damage,false,shot.source);
        } else if (shot.range===0 || (space?.pursuit||outdoor ? distance(shot,player)>1100 :
                   shot.x < 24 || shot.x > 936 || shot.y < 130 || shot.y > 575)) {
          if(shot.type==='desk'){
            burst(shot.x,shot.y,'#dfa465','',53);
            onSound('stamp');
          }
          shots.splice(i, 1);
        }
      }
    }

    function step(dt, input = {}) {
      // The dialogue holds this frame. On resuming, keep every existing
      // timer and the direction of any tackle that was already committed.
      if(dt>0)makeover=false;
      // The joke uses the battle presentation only. Never tick AI,
      // companions, held attacks or the normal defeat/knockdown sequence.
      if(friendly){
        time+=dt;
        if(time>=14)status='won';
        return;
      }
      if(input.secondary){
        // Only weapons can repeat. Skills are cast once in act() and use their own cooldowns.
        const id=JohokuSchool.rightAction(p);
        const weapon=id==='fist'||id==='chalk'||Object.hasOwn(melee,id);
        input={...input,fire:weapon&&input.fire,secondary:weapon?id:null};
      }
      // Substeps keep the fastest tackle from skipping over the player's hit area.
      while (dt > 1e-8 && status === 'playing' && !makeover) {
        const delta = Math.min(1 / 60, dt);
        tick(delta, input);
        dt -= delta;
      }
    }

    // Both renderers sample the same punch, recoil and wind-up. Reading a
    // frame never advances the clock, acquires a target or rolls damage.
    // An order to stand down also clears resolve. Only an opponent who
    // surrendered individually has a place on the floor after the fight.
    const visibleOpponents=()=>enemies.filter(e=>e.resolve||e.retired!=null);
    function pose(actor) {
      const hero=actor===player,chief=actor===boss,bow=actor.resolve===0;
      const height=heightFor(actor);
      const cast=actor.cast;
      const extending=cast && cast.end-time<contact*(geography?.48:.27) && counter(actor,cast,cast.end);
      const stroke=!bow && (extending || actor.attack>time && (hero?swing:actor.counter));
      const phase=stroke ? (time-stroke.start)/stroke.life : 0;
      // On the depth axis the fighters' feet are further apart to keep
      // both bodies visible. Meet an incoming fist with a raised guard.
      const bracing=!stroke && !bow && actor===swing?.target && player.attack>time &&
        actor.kind==='enemy' && (!match || match==='shorinji');
      const brace=bracing ? Math.sin(swing.dir)**2*Math.sin(Math.PI*Math.min(1,(time-swing.start)/swing.life*1.55)) : 0;
      const sport=shooting&&!hero?match:actor.sport||'';
      const appearance = {
        year: hero || exam ? year : actor.kind==='enemy' ? opponentYear : undefined,
        kind: street && space.adult && !hero ? 'passer' : actor.kind, height, dir: stroke ? stroke.dir : bracing ? swing.dir+Math.PI : actor.dir, moving: actor.moving, phase: actor.phase,
        melee: stroke ? stroke.id : hero && !friendly && hand() ? strokeId() : '',
        swing: phase, punchSide: bracing ? -swing.side : stroke?.side || 1, brace,
        recoil: actor.flinch>time ? Math.sin(Math.PI*(actor.flinch-time)/.16) : 0,
        variant: actor.variant, face:hero?p.face:undefined, makeover:hero&&p.makeover, bald: hero && p.bald, outfit:hero?p.outfit:actor.stylish?'stylish':undefined, t: time,
        martial:shooting||hero&&!dressed?'':dojo?'judo':match, hasBag:!match&&!dojo&&!sport&&!(exam&&chief), sport,
        thrown:hero&&grapple&&!grapple.twist&&!grapple.press?(time-grapple.start)/.4:undefined,
        beam:geography&&chief?(cast?.type||stroke?.id||'rifle'):'',
        // Zero denotes possession. The court draws the lob as soon as the shot starts.
        charge:cast?clamp((time-cast.start)/(cast.end-cast.start),cast.type==='three'?Number.EPSILON:0,1):0,
        honors:actor.kind==='enemy' && roomTag==='選抜クラス',
        coach:chief?coach:'',omura:chief&&omura,
        pose: friendly ? 'idle' : hero && knockout && actor.flinch<=time ? 'down' : bow ? (time-actor.retired<.66?'bow':'down') : stroke?.id==='kick'?'kick':
          extending || actor.attack > time || actor.dash ? 'attack' : 'guard'
      };
      if(makeover&&chief)Object.assign(appearance,{
        pose:'idle',dir:Math.PI/2,moving:false,recoil:0,melee:'',swing:0
      });
      // Finish the forecast before speaking, including on an instant kick.
      let call='';
      if(chief && !bow && !cast && actor.counter && actor.attack+.86>time){
        if(role==='english')call=(actor.turn+actor.strikes)%2?'イギリス最高！':'フランス最高！';
        if(role==='math'&&actor.counter.id==='kick')call='うるさい！';
        if(role==='proof')call='はい、いいかなー';
        if(actor.counter.id==='wipe')call=moves.near;
        if(actor.counter.alpha)call=moves.near+'　α＝'+actor.counter.alpha;
        if(role==='soccer')call=actor.counter.id==='kick'?moves.near:'責任者を出せ！';
        if(instructorId==='turf'&&actor.counter.id==='tackle')call=role==='relay'?'全員アンカー！':'17＋6＝21！';
        if(actor.counter.id==='press')call='胸筋で圧迫！';
      }
      return {actor,appearance,chief,bracing,stroke,phase,call};
    }

    function draw(ctx, cameraX = 0, width = 960, cameraY = 0, height = 600) {
      const pulse = Math.sin(time * 5);
      const left = Math.ceil(entryAt - time);
      ctx.save();
      if(!outdoor) globalThis.JohokuRooms.draw(ctx, room, {time, year: senior ? seniorYear : year,
        label:space?.label||label, seating:!!seating, open: time < openUntil});
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.lineJoin = ctx.lineCap = 'round';

      const {font,text,box,line,oval,glaze}=paint(ctx);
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

      function halo(x,y,inner,radius,progress) {
        const mid=(inner+radius)/2;
        oval(x,y,mid,mid,'#ffa6274a',null,radius-inner);
        oval(x,y,inner,inner,gold,null,2.5);
        oval(x,y,radius,radius,gold,null,2.5);
        const front=inner+(radius-inner)*progress;
        oval(x,y,front,front,cream,null,3);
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
        if (foe.cast.path) {
          ctx.rotate(-dir);
          const path=foe.cast.path;
          for(const scale of [1,progress]){
            ctx.beginPath();
            for(const q of path)ctx.lineTo((q.x-x)*scale,(q.y-y)*scale);
            ctx.closePath();
            ctx.fillStyle='#ec3b1c45';ctx.fill();
            ctx.strokeStyle=scale===1?'#aa1b0a':edge;ctx.lineWidth=scale===1?4:2;ctx.stroke();
          }
        } else if (foe.cast.rays) {
          ctx.rotate(-dir);
          function lane(ray){
            const dx=ray.x-x,dy=ray.y-y;
            const u=ray.range*Math.cos(ray.dir),v=ray.range*Math.sin(ray.dir);
            line(dx,dy,dx+u,dy+v,'#8f231bad',5);
            trace(dx,dy,dx+u*progress,dy+v*progress);
          }
          for(const ray of foe.cast.rays){
            lane(ray);
            if(ray.bounce)lane(ray.bounce);
          }
        } else if (type==='halo') {
          halo(0,0,foe.cast.inner,radius,progress);
        } else if (radius) {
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
        }
        ctx.restore();
      }

      function pickup({x, y, color, type, title, born, notice}) {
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
          text(notice || title,x,y-50+bob,16,color,true);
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

      // The closer combatant (or his health bar) can hide an impact.
      // Project both hands first, then put the spark between them.
      const contacts=[];
      let guardHand;
      function impact({point,dir,phase,hero,rapid}) {
        const fade=clamp((.58-phase)/(.58-contact),0,1);
        const gap=hero && guardHand ? distance(point,guardHand) : 0;
        const intercept=gap>6 && gap<40;
        ctx.save();
        ctx.translate(point.x,point.y);
        ctx.rotate(intercept?angle(point,guardHand):dir);
        ctx.globalAlpha=fade;
        if (intercept) {
          line(0,0,gap,0,'#ffad5b85',6*fade);
          line(0,0,gap,0,cream,2*fade);
          ctx.translate(gap*.5,0);
        }
        for(const s of [-1,1]){
          if (rapid) line(-31,s*8,-5,s*3,gold,2.5*fade);
          line(1,s*3,5+8*fade,s*9,gold,2*fade);
          line(-2,s*4,-6,s*10,cream,1.3*fade);
        }
        line(2,0,8+7*fade,0,cream,2.5*fade);
        diamond(0,0,5*fade,cream);
        ctx.restore();
      }

      function character(actor) {
        const hero = actor === player, chief = actor === boss;
        const bow = actor.resolve === 0;
        const height = heightFor(actor);
        const {x, y} = actor;
        if (pool && x > 95 && x < 865 && y > 212 && y < 525) {
          const r = (time * (actor.moving ? 2 : .8)) % 1;
          ctx.globalAlpha = 1 - r;
          oval(x, y, 22 + r * 22, 7 + r * 8, cream, null, 1.4);
          ctx.globalAlpha = 1;
        }
        if (!bow) {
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
        const depth=space?1:.97+(y-161)*.00029;
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(depth,depth);
        ctx.translate(-x,-y);
        if (hero && invincible > time && Math.sin(time * 30) > .3) ctx.globalAlpha = .62;
        const {appearance,bracing,stroke,phase,call}=pose(actor);
        const knuckle=globalThis.JohokuPeople.draw(ctx,x,y,appearance);
        if (knuckle) {
          const point={x:x+(knuckle.x-x)*depth,y:y+(knuckle.y-y)*depth};
          if(bracing)guardHand=point;
          if(stroke?.hit && phase<.58)contacts.push({point,dir:stroke.dir,phase,hero,rapid:stroke.rapid});
        }
        ctx.restore();
        if (bow) return;
        let top = y - (globalThis.JohokuPeople.apparentHeight?.(appearance) ?? height)*depth - 11;
        // A teacher closer to the camera can put a long move name across
        // the pupil's face. Raise that label and its bar together.
        if(seating&&chief&&(call||actor.cast)&&Math.abs(x-player.x)<110&&top<player.y+30)
          top=Math.min(top,player.y-heightFor(player)-32);
        // A straight up/down exchange takes place exactly under the front
        // fighter's bar. Clear that lane until the one-two has finished.
        const other=hero ? swing?.target : actor===swing?.target ? player : null;
        const clear=other && other.y<y ? clamp((55-Math.abs(x-other.x))/23,0,1)*
          clamp((swing.start+.42-time)/.12,0,1) : 0;
        const barX=x+clear*(x-cameraX<80 ? 1 : -1)*(chief ? 58 : 46);
        if (hero) {
          bar(barX,top,50,p.hp / p.maxHp,p.hp > 30 ? mint : red);
          diamond(barX,top-7,6,ink);
          diamond(barX,top-7,4,mint);
        } else {
          bar(barX,top,chief ? 72 : 37,actor.resolve / actor.max,chief ? gold : red);
          if (time < actor.weak) text('威力２倍！',x,top-14,17,mint,true);
          else if (time < actor.silence) text('沈黙',x,top-14,17,mint,true);
          else if (actor.cast) {
            // The opening dialogue can still cover the corner panel.
            const label=chief&&seating&&moves?actor.cast.text:'';
            const half=label.length*8.5;
            const left=label?clamp(x-10-half,cameraX+16,cameraX+width-2*half-24):x;
            diamond(left,top-17,14,'#38110ff2');
            diamond(left,top-17,12,'#a62514');
            text('！',left,top-17,18,cream);
            if(label)text(label,left+19+half,top-17,17,gold,true);
          } else if (call) {
            const margin=call.length*9.5+4;
            text(call,clamp(x,cameraX+margin,cameraX+width-margin),top-17,19,gold,true);
          } else if (chief && Math.abs(player.x-x)>65) text(leader,x,top-14,17,gold,true);
        }
      }

      function ball(id,x,y,spin) {
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(spin);
        const r=id==='tennis'?6:id==='hand'?10:13;
        const base={tennis:'#c3e346', hand:'#51a9cb', basket:'#c4591f', soccer:'#e7ded2'}[id];
        oval(0,0,r,r,ink,glaze(-r,2*r,'#fffbe3',base,base,'#473421'),1.5);
        if (id==='soccer') {
          oval(0,0,5,5,null,ink);
          for(let i=0;i<5;i++){
            ctx.rotate(tau/5);
            line(0,4,0,11,ink,1);
            oval(0,10,3.1,2,null,ink);
          }
        } else if (id==='tennis') {
          for(const s of [-1,1])line(s*2,-4,s*4,3,cream,1.4);
        } else {
          line(-r,0,r,0,ink,1);
          line(0,-r,0,r,ink,1);
          oval(0,0,r*.54,r,ink,null,1);
        }
        ctx.restore();
      }

      // Long-lived skills keep their actual bounds on the floor. Foreground
      // particles stay translucent so the next enemy warning is still visible.
      function skillField(move) {
        const {id,x,y}=move;
        const age=time-move.start;
        ctx.save();
        if (id==='railway') {
          const left=move.left+70,right=left+960;
          for(const s of [-1,1]){
            line(left,y+s*54,right,y+s*54,mint+'55',1.5);
            line(left,y+s*19,right,y+s*19,'#0f1918b3',6);
            line(left,y+s*19,right,y+s*19,'#e4e1bdcd',2);
          }
          for(let i=left+3;i<right;i+=22)line(i,y-26,i,y+26,'#ffdaa346',6);
          ctx.translate(x,y);
          if(move.back)ctx.scale(-1,1);
          for(let i=0;i<5;i++)line(-38,-10-i*9,-90-i*17,-10-i*9,mint+'63',1.8);
          oval(1,0,70,13,null,'#170f16a8');
          for(const u of [-46,-28,30,48])oval(u,-5,6,6,ink,'#736855');
          box(-62,-61,124,53,ink);
          box(-60,-59,120,49,glaze(-59,49,'#ffffeb','#b0c2c5','#897a64'));
          box(-60,-27,120,7,'#1e5a84');
          box(-60,-17,120,2,'#78d4e3');
          box(-51,-64,42,4,'#999080');
          for(let u=-56;u<57;u+=23){
            box(u,-52,19,21,ink);
            box(u+1,-51,17,19,glaze(-51,19,'#21292e','#2e505f','#76b3c4'));
            line(u+3,-34,u+14,-49,'#d7fff439',3);
          }
          oval(56,-15,4,3,ink,cream);
          line(61,-15,80,-15,gold+'83',4);
        } else if (id==='basket' || id==='chemistry') {
          const r=id==='basket'?155:135;
          oval(x,y,r,r,'#0f1c1bbb',mint+'22',5);
          oval(x,y,r,r,mint,null,1.8);
          if(id==='basket'){
            oval(x,y,Math.max(1,r*(1-age/.4)),Math.max(1,r*(1-age/.4)),gold,null,2);
          }else for(let i=0;i<32;i++){
            const t=(age*1.3+i*.227)%1, a=i*2.4;
            const dist=r*(.22+.72*((i*.794)%1));
            const u=x+dist*Math.cos(a)+Math.sin(i+t)*6, v=y+dist*Math.sin(a)-26*t;
            ctx.globalAlpha=1-t;
            oval(u,v,4+7*t,4+7*t,mint,'#469eac78',1.2);
            oval(u-2,v-3,1.7,1.3,null,cream);
          }
        } else {
          ctx.translate(player.x,player.y);
          if(id==='home'||id==='track'){
            ctx.rotate(player.dir+Math.PI);
            for(let i=0;i<10;i++){
              const t=(age*3+i*.277)%1;
              ctx.globalAlpha=1-t;
              line(10+35*t,3*i-14,26+73*t,3*i-14,id==='home'?gold:mint,2.8-2*t);
            }
          }else if(id==='tennis'){
            oval(0,0,52,52,mint,mint+'16');
            for(const d of [1,-1])ball('tennis',52*d*Math.cos(age*9),52*d*Math.sin(age*9),age*8);
          }else if(id==='football'){
            oval(0,-36,44,50,gold,'#ee9f2a2c',2.7);
            for(const s of [-1,1])line(0,15,s*29,-1,cream,2);
          }
        }
        ctx.restore();
      }

      function drawTechnique(move) {
        if (move.rays) {
          for (const ray of move.rays) if (!ray.spent) {
            const color=move.back?gold:ray.color;
            ctx.save();
            ctx.translate(ray.x,ray.y-38);
            ctx.rotate(ray.dir+(move.back?Math.PI:0));
            line(-42,0,2,0,color+'52',8);
            line(-38,0,0,0,color,2);
            if (move.id==='return') {
              for(const s of [-1,1]) {
                line(-11,s*7,-2,0,color,2);
                line(-21,s*7,-12,0,color,1.5);
              }
              ctx.rotate((time-move.start)*26);
            }
            box(-9,-4,18,8,ink);
            box(-8,-3,16,6,color);
            line(-7,-2,6,-2,cream,1.5);
            oval(8,0,2,3,ink,cream,1);
            ctx.restore();
          }
        } else if (move.id!=='combo') {
          // Count the parry window down around the defender. A second
          // set of inward arrows identifies the wider counterattack.
          const upgraded=move.id==='counter',color=upgraded?gold:mint;
          const left=clamp(1-(time-move.start)/1.25,0,1);
          ctx.save();
          ctx.translate(player.x,player.y-36);
          oval(0,0,33,33,ink,color+'22',3);
          ctx.beginPath();
          ctx.arc(0,0,33,-tau*.25,(left-.25)*tau);
          ctx.strokeStyle=color;
          ctx.lineWidth=3;
          ctx.stroke();
          for(let i=0;i<4;i++) {
            diamond(0,-33,3,cream);
            if(upgraded)for(const s of [-1,1])line(5*s,-46,0,-38,gold,2.5);
            ctx.rotate(tau*.25);
          }
          ctx.restore();
        }
      }

      function skillTrail(fx,t) {
        const {x,y,id,color}=fx;
        const dx=fx.tx-x,dy=fx.ty-y, dist=Math.hypot(dx,dy);
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(Math.atan2(dy,dx));
        if(id==='broadcast'){
          for(let i=0;i<3;i++){
            const r=dist*(.45+.55*t)-i*24;
            if(r<=0)continue;
            ctx.beginPath();
            ctx.arc(0,0,r,-.24,.24);
            ctx.strokeStyle=mint;
            ctx.lineWidth=3*(1-t);
            ctx.stroke();
          }
        }else{
          const end=dist*(1-(1-t)**3),begin=Math.max(0,end-(1-t)*dist*.56);
          ctx.globalAlpha=1-t*t;
          line(begin,0,end,0,color+'45',10);
          line(begin,0,end,0,color,2.5);
          if(id==='soccer'||id==='tennis'||id==='hand')ball(id,end,0,9*t);
          else if(id==='archery'){
            line(end-48,0,end,0,'#9e6135',3.4);
            for(const s of [-1,1]){
              line(end-47,s*5,end-36,0,mint,3);
              line(end-8,s*4,end,0,cream,3);
            }
          }else if(id==='badminton'){
            for(let i=-2;i<=2;i++)line(end-22,i*4,end,0,cream,2.6);
            oval(end,0,4,4,ink,gold,1.3);
          }else if(id==='judo'){
            ctx.beginPath();
            ctx.arc(end,-6,31,Math.PI*t,tau*t+Math.PI);
            ctx.strokeStyle=gold;
            ctx.lineWidth=4*(1-t);
            ctx.stroke();
          }else if(id==='kendo'){
            line(0,12-30*t,end,-6,cream,6-4*t);
            line(end+8,-31,end-4,17,gold,3);
          }else diamond(end,0,7,cream);
        }
        ctx.restore();
      }

      function effect(fx) {
        const {x, y, color} = fx, t = fx.age / fx.life;
        if(fx.type==='powder')return drawPowder(ctx,fx,flat);
        if(fx.type==='shout'){
          ctx.save();ctx.globalAlpha=1-t;
          for(const n of [0,.16,.32]){
            const r=fx.radius*Math.sqrt(Math.max(0,t-n));
            if(r)oval(x,y-58*(1-t),r,r,n?gold:cream,null,4-2*t);
          }
          ctx.restore();
        } else if(fx.type==='belt'){
          ctx.save();ctx.globalAlpha=1-t;
          for(const [tone,width] of [[gold,12],[color,9]]){
            line(x,y-32,fx.target.x,fx.target.y-32,tone,width);
          }
          ctx.restore();
        } else if (fx.path) {
          const saber=fx.type==='saber',rifle=fx.type==='rifle';
          const start=rifle?{x:x+54*Math.cos(fx.dir),y:y+17.3*Math.sin(fx.dir)}:fx;
          const path=saber?fx.path.slice(1):[start,fx.target];
          ctx.save();
          ctx.globalCompositeOperation='lighter';
          ctx.globalAlpha=1-t*t;
          ctx.beginPath();
          for(const q of path)ctx.lineTo(q.x,q.y-(saber?54:69));
          for(const [tone,width] of [[color+'4d',18],[color,7],[cream,2.5]]){
            ctx.strokeStyle=tone;
            ctx.lineWidth=width*(rifle?1:.68)*(1-.66*t);
            ctx.stroke();
          }
          ctx.restore();
        } else if (fx.type==='halo') {
          ctx.save();
          ctx.globalAlpha=1-t;
          halo(x,y,fx.inner,fx.radius,1-t);
          ctx.restore();
        } else if (fx.type === 'ring') {
          ctx.save();
          ctx.globalAlpha=1-t;
          oval(x,y,fx.range,fx.range,mint,mint+'17',2);
          for(let i=0;i<3;i++) {
            const a=t*tau+i*tau/3;
            ctx.beginPath();
            ctx.arc(x,y,fx.range-5,a,a+1.6);
            ctx.strokeStyle=cream;
            ctx.lineWidth=5-4*t;
            ctx.stroke();
          }
          ctx.restore();
        } else if (fx.type === 'skill') {
          skillTrail(fx,t);
        } else if (fx.type === 'sweep') {
          // The implement itself is attached to the wrist in people.js.
          // This short afterimage ends at the point of contact.
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(fx.dir);
          const reach = Math.max(27, fx.range), fade = Math.sin((1-t)*2.35);
          ctx.globalAlpha = fade;
          if (fx.id === 'hook') {
            const end=Math.PI*(Math.min(1,t*2)-.5);
            for(const r of [reach,reach*.72]){
              ctx.beginPath();
              ctx.arc(0,0,r,Math.max(-Math.PI/2,end-(1-t)*2.5),end);
              ctx.strokeStyle=r===reach ? gold : cream;
              ctx.lineWidth=(1-t)*(r===reach ? 4.5 : 2);
              ctx.stroke();
              diamond(r*Math.cos(end),r*Math.sin(end),6*(1-t),cream);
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
          if (t<.34 && fx.radius) {
            const flare=1-t/.34;
            line(x-29*flare,y+12*flare,x+26*flare,y-9*flare,color+'85',6*flare);
            line(x-29*flare,y+12*flare,x+26*flare,y-9*flare,cream,2*flare);
            diamond(x,y,12*flare,color);
            diamond(x,y,7*flare,cream);
          }
          const chips=fx.radius ? 22 : 0;
          for (let i=0;i<chips;i++) {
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
            const dx=damage?(x>(outdoor?cameraX+width-120:840)?-46:46):0;
            text(fx.text,outdoor?x+dx:clamp(x+dx,76,884),y-26-t*54,damage?22+4*(1-t)**5:20,color,true);
          }
        }
        ctx.globalAlpha=1;
      }

      const visible = visibleOpponents();
      visible.push(player);
      ctx.save();
      ctx.beginPath();
      if(outdoor)ctx.rect(cameraX,cameraY,width,height);
      else ctx.rect(0,150,960,450);
      ctx.clip();
      for (const actor of visible) castShadow(actor);
      if (destination) {
        ctx.setLineDash([2,7]);
        line(player.x,player.y,destination.x,destination.y,cream,2);
        ctx.setLineDash([]);
      }
      if (technique) skillField(technique);
      if (entrance && !boss) {
        const x=entrance.x, y=seating ? entrance.y : 197;
        oval(x,y,33,14,ink,'#ff8c3538',4);
        oval(x,y,33,14,gold,null,2);
        for (const s of [-1,1]) line(x+s*10,y-5+pulse*4,x,y+2+pulse*4,gold,3);
      }
      for (const item of loot) pickup(item);
      for (const foe of enemies) if (foe.cast) forecast(foe);
      ctx.restore();

      const clear = ({x,y}) => seating ?
        x-cameraX >= 82 && cameraX+width-x >= 82 && !visible.some(a => Math.abs(a.x-x)<97 && a.y>y-20 && a.y<y+103) :
        x-cameraX >= 100 && cameraX+width-x >= 100 && !visible.some(a => Math.abs(a.x-x)<97 && a.y<255);
      if (!senior && !friendly && !dojo && !match && (!pool || poolSupply()) && clear(board)) tag('チョーク補給',board.x,board.y,mint);
      // Foreground pupils must remain visible in the narrow aisles.
      if (seating) for (const desk of space.desks||[])
        globalThis.JohokuHallArt.desk(ctx,desk,friendly?space.readers?.find(a=>space.desks[a.seat]===desk):undefined);
      else if(space?.desks) visible.push(...space.desks);
      for(const u of visible.sort((a,b)=>a.y-b.y)){
        if(u.tile!==undefined)globalThis.JohokuHallArt.desk(ctx,u);
        else character(u);
      }
      // The dialogue and the name above him already identify Kuramoto.
      // Keep combat HUDs, assist messages and the low-HP tint out of this scene.
      if(friendly){ctx.restore();return;}
      for(const spark of contacts)impact(spark);
      if (technique?.id==='basket') {
        const {x,y,fromX,fromY,start}=technique;
        const t=(time-start)/.4;
        ball('basket',fromX+(x-fromX)*t,fromY-40+(y-fromY+40)*t-350*t*(1-t),8*t);
      }
      for(const foe of enemies)if(foe.cast?.from||foe.cast?.type==='ball')drawShot(ctx,foe.cast,flat,time);
      for(const shot of shots)drawShot(ctx,shot,flat,time);
      if (mastery) drawTechnique(mastery);
      for (const fx of effects) effect(fx);
      // The portrait camera can cut off an approaching opponent.
      // Point back into the world at that actor's depth, including its windup.
      if (width < 960) {
        for (const actor of enemies) {
          if (actor.resolve === 0 || (actor.x >= cameraX && actor.x <= cameraX+width)) continue;
          const side = actor.x < cameraX ? -1 : 1;
          const x = side < 0 ? cameraX+10 : cameraX+width-10;
          const y = actor.y-30;
          const color = actor.cast ? cream : red;
          const size = actor.cast ? 15+4*pulse : 11;
          oval(x,y,10,15,ink,'#100c09d9');
          for (const dy of [-1,1]) line(x+side*5,y,x-side*4,y+dy*size*.68,color,4);
        }
      }
      ctx.save();
      const portrait = instructor && drawChief ? 72 : 0;
      const hudScale = outdoor ? (height<500?.68:.81) : width < 700 ? (portrait ? .75 : .83) : 1;
      const panelWidth = (242+portrait)*hudScale;
      const cover = !outdoor&&player.x-cameraX < panelWidth+12 && player.y < 209;
      ctx.translate(cameraX + (cover ? width-panelWidth : 0),cameraY+(outdoor?Math.min(136,height*.165):0));
      ctx.scale(hudScale,hudScale);
      if (portrait) {
        panel(15,15,70,91);
        drawChief(ctx,20,23,60,75);
        ctx.translate(portrait,0);
      }
      panel(15,15,212,91);
      text(leader,121,36,21,cream);
      const ratio = boss ? boss.resolve / boss.max : time / entryAt;
      bar(121,54,174,ratio,gold);
      let note;
      if (!boss && entrance) note = (entrance === doorEntry ? '扉から' : '黒板前に') + '登場　' + left + '秒';
      else if (!boss) note = time < 1.25 ? '生徒が仕掛けるぞ' : '登場まで　' + left + '秒';
      else if (boss.cast) note = boss.cast.text;
      else if (boss.weak > time) note = '計算ミス！　威力２倍';
      else note = '体力　' + boss.resolve + ' / ' + boss.max;
      text(note,122,84,17,gold);
      if (time < 3 && club) {
        const help = {track:'援護　移動＋５％', soccer:'援護　敵の足が鈍る', study:'援護　予告延長'}[club];
        if (help) tag(help,121,124,mint);
      }
      ctx.restore();
      if (p.hp < 30 || time < hurtUntil) {
        ctx.globalAlpha=.6+.22*pulse;
        ctx.translate(cameraX,cameraY);
        for (const [x,y,angle,length] of [[0,0,0,width],[width,0,tau/4,height],[width,height,tau/2,width],[0,height,3*tau/4,height]]) {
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
      act, step, draw, player, isEnemy, friendly, moves,
      get makeover(){return makeover;},
      get reply() { return friendly && time>=7; },
      get frame(){
        const people=[player,...visibleOpponents()].map(pose);
        return {people,time,effects,shots,loot,focus,leader,entrance,technique,mastery,makeover,hurt:time<hurtUntil,
          supply:poolSupply()};
      },
      get status() { return status; },
      get areaWait() { return remaining(nextArea); },
      get specialWait() { return remaining(nextSpecial); },
      get techniqueWait() { return remaining(nextTechnique); },
      get isSenior() { return senior; },
      get isTeacher() { return teacher; },
      get teacherPresent() { return teacherPresent(); },
      get objective() {
        if(friendly)return leader+'の国語';
        if (omura) return '大村先輩と一騎打ち';
        if (street) return leader+'を退けるか走って逃げる';
        if (challenger) return outdoor ? leader+'を倒せ' : '応戦するか、角か階段へ';
        if (space?.outside) return '廊下の角か階段まで逃げろ';
        return leader + (boss ? 'を倒せ' : 'の登場まで ' + Math.ceil(entryAt - time) + '秒');
      },
      get hint() {
        if (hints[role]) return hints[role];
        if (office && boss.stylish) return '三連パスは射線の外へ。連帯責任は足元の円を出よう';
        if (office) return 'タックルを横へかわし、肉が数え直す隙に反撃';
        if (role==='relay') return '点呼タックルは横へ。Q で離脱';
        if (omura) return '大村先輩が回り込む。横にかわして反撃';
        if (street) return '赤い突進を横にかわす';
        if (challenger) return outdoor ? '18ｍ走るか Q で離脱' : '18ｍ走っても振り切れる';
        if (outdoor) return 'グラウンドの外か Q で離脱';
        if (space?.outside) return '角か階段へ';
        if (senior) return '赤い予告から離れよう';
        return '黒板でチョーク補給';
      }
    };
  }

  globalThis.JohokuCombat = { create, melee, teacherMoves, fieldRivals, geographyRoom, drawDesk, drawShot, drawPowder };
})();
