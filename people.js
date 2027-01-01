// The sole line is the world anchor. Head, shoulders, elbows, knees, wrists
// and toes share a 120-unit skeleton projected into the oblique campus view.
(() => {
  'use strict';

  // Each fabric has a deep fold, a body colour, reflected light and a sunlit edge.
  const ink='#0c0e13', brass='#d4a158', ivory='#f7e8bf';
  const wool=['#090b10','#181c25','#35404a','#807963'];
  const tracksuit=['#09090b','#19181c','#3c3638','#93786a'];
  const linen=['#79634b','#e7d7b6','#fff2d7','#fffcee'];
  const winter=['#0c1018','#1e2733','#495564','#a29677'];
  const pine=['#07191b','#183238','#395e5c','#98a38a'];
  const red=['#391316','#8e2824','#bf4d38','#f4aa63'];
  const plum=['#2b1720','#632c3a','#954852','#d18875'];
  const maroon=['#350c21','#7c173c','#ad3552','#e29988'];
  const navy=['#080e1c','#14243d','#334667','#8a939c'];
  const charcoal=['#17191d','#33363f','#595d66','#9fa1a9'];
  const yellow=['#ffe976','#ffce1b','#b07908','#f4ba13'];
  const burgundy=['#310f20','#65233d','#8b4055','#c98d84'];
  const aqua='#3ad7d2';
  const ochre=['#35251b','#875938','#b18a5e','#ffd799'];
  const denim=['#0c1e28','#254a5f','#4e747d','#9fbaaa'];
  const tan=['#1f1715','#493029','#745043','#b58364'];
  const tweed=['#281c1a','#51372b','#856249','#b99c79'];
  const canvas=['#564840','#a79781','#d8c8af','#fff3c8'];
  const cotton=['#4a4946','#aaacaa','#eae6da','#fff5d9'];
  const fieldShirts={
    soccer:['#152b51','#325786','#577fac','#b8cfe5'],
    track:['#1d4447','#487074','#78a39f','#c0d5ce'],
    handball:['#716456','#e5dcbf','#f1ead7','#fff9ea'],rugby:navy
  };
  const street=[denim,ochre,pine,plum,canvas,red];
  const darkHair=['#08090c','#161821','#303542','#877b65'];
  const brownHair=['#160e0f','#35201e','#6a3b2b','#af744d'];
  const greyHair=['#292728','#535355','#908d80','#dbcaad'];

  function bagStyle({kind='student',variant=0,outfit='standard',honors=false,hasBag=true,martial=''}={}) {
    if(!hasBag||martial)return '';
    if(kind==='hero')return outfit==='shirt'||outfit==='knit'?'satchel':'backpack';
    if(kind!=='student'&&kind!=='enemy')return '';
    // Three repetitions of the six haircuts make a stable mix for a crowd.
    // Two plain fringes and one glasses wearer favour the long handles.
    const index=variant%18;
    return index===5||index===12||(!honors&&index===8)?'satchel':'backpack';
  }

  const outlines=new Map();
  // Four Blender turntables. Each row of 16 cells covers a half-turn.
  // The next two rows tilt the head into the charge. The neck rotates too.
  const faculty=['recruit','math','turf','physics'];
  const lecturer='M162 186 Q155 135 182 95 Q224 18 305 12 C409 2 488 100 445 237 Q446 247 430 271 Q411 332 388 323 L377 352 Q394 362 400 391 Q431 399 444 425 Q505 443 540 470 Q491 504 487 546 Q443 512 364 528 L246 569 L196 528 L56 512 L48 483 L128 448 Q136 418 162 406 L187 389 Q160 342 157 270 L159 220 L149 197 L150 187Z';
  const englishFace='M90 181 Q65 131 108 95 Q129 77 153 79 C167 28 221 4 268 5 Q334 4 358 82 Q395 61 410 113 Q413 159 379 182 L370 184 L361 245 Q367 301 325 319 Q299 336 251 316 Q198 301 172 258 Q147 263 130 228 Q104 219 90 181Z';
  const reductions=new WeakMap();
  // Only the hand-drawn fallback needs frames. The full portrait includes them.
  function englishFrames(g,x=145,y=78,size=1,tilt=-.09){
    g.save();g.translate(x,y);g.rotate(tilt);g.scale(size,size);
    g.lineCap='round';g.lineJoin='round';
    g.beginPath();
    g.roundRect(-43,-11,38,24,3);g.roundRect(5,-11,31,24,3);
    g.fillStyle='#9bc0cc21';g.fill();
    g.moveTo(-5,-2);g.quadraticCurveTo(0,-5,5,-2);
    g.moveTo(-43,-7);g.lineTo(-80,2);
    g.lineWidth=2.65;g.strokeStyle='#241e1b';g.stroke();
    g.beginPath();g.moveTo(-40,-11);g.lineTo(-15,-11);
    g.moveTo(9,-11);g.lineTo(26,-11);
    g.moveTo(-40,4);g.lineTo(-34,-7);
    g.strokeStyle='#ffebc59c';g.lineWidth=.86;g.stroke();
    g.restore();
  }
  function staffHead(g,role,height,dir=Math.PI/2,lowered=false) {
    const english=role==='english', photo=role==='lecturer', model=faculty.indexOf(role);
    if(!english && !photo && model<0)return false;
    const doc=g.canvas?.ownerDocument;
    let atlas=doc?.getElementById(photo?'staffRightArt':english?'sazaeArt':'headsArt');
    if(!atlas?.complete || !atlas.naturalWidth)return false;
    const angle=Math.round((Math.PI/2-dir)*16/Math.PI);
    const frame=photo?1:english?0:64*model+(lowered?32:0)+(angle%32+32)%32;
    const cols=photo||english?1:16, col=frame%cols, row=Math.floor(frame/cols);
    const cell=atlas.naturalWidth/cols, rows=atlas.naturalHeight/cell;
    const scale=height/(photo?411:english?326:cell*.78);
    let size=cell;
    g.save();
    g.imageSmoothingEnabled=true;
    if('imageSmoothingQuality' in g)g.imageSmoothingQuality='high';
    else {
      // A head can be under 20px in play. Reduce in halves once to
      // prevent individual highlights flickering between bilinear samples.
      const {a,b}=g.getTransform();
      const target=Math.max(1,cell*scale*Math.hypot(a,b));
      while(size>2*target){
        if(!reductions.has(atlas)){
          const half=doc.createElement('canvas');
          half.width=cols*Math.ceil(size/2);
          half.height=rows*Math.ceil(size/2);
          half.getContext('2d').drawImage(atlas,0,0,half.width,half.height);
          reductions.set(atlas,half);
        }
        atlas=reductions.get(atlas);
        size=atlas.width/cols;
      }
    }
    if(english||photo){
      const outline=photo?lecturer:englishFace;
      if(!outlines.has(outline))outlines.set(outline,new Path2D(outline));
      // Keep the fleur-de-lis on the lecturer's own right cheek.
      g.scale(scale,scale);
      g.translate(photo?-296:-249,photo?-211:-166);
      g.clip(outlines.get(outline));
    }else{
      g.scale(scale,scale);
      g.translate(-cell/2,-cell/2);
    }
    g.drawImage(atlas,col*size,row*size,size,size,0,0,cell,cell);
    g.restore();
    return true;
  }

  // A scene specifies the scale at the feet of a roughly third-year boy.
  // The first growth spurt adds height. Shoulders fill out later on.
  const growth=[
    null,
    {stature:.91,shoulders:.91}, {stature:.96,shoulders:.95}, {stature:.99,shoulders:.98},
    {stature:1.01,shoulders:1.02}, {stature:1.027,shoulders:1.05}, {stature:1.04,shoulders:1.075}
  ];
  const differences=[0,-.012,.006,.012,-.006,.003,-.009,.009];
  function apparentHeight({kind='student',height=48,year,variant=0,coach}) {
    if(kind==='teacher'&&coach==='math')return height*.91;
    if(kind==='cartographer')return height*growth[6].stature*1.14;
    const age=growth[year];
    if(!age || !(kind==='hero'||kind==='student'||kind==='enemy'||kind==='rival'))return height;
    return height*(age.stature+(kind==='hero'?0:differences[variant%differences.length]));
  }

  // Shared by the skinned figures and their small canvas counterparts. Palm
  // centres are local centimetres. The yumi's grip sits below its midpoint.
  const yumi=[[-73,-15],[-65,-15.8],[-57,-14],[-38,-7],[-18,-1.7],[0,0],
    [32,1.6],[55,1.1],[79,-1.5],[103,-7],[125,-15],[133,-16],[139,-15]];
  function practicePose({sport,charge=0,pose,t=0}){
    if(sport!=='archery'&&sport!=='basket')return;
    const bow=pose==='bow',released=pose==='attack';
    const rest=Math.sin(2.8*t)*.5-(bow?25:0);
    if(sport==='archery'){
      const d=released?1:Math.min(1,charge*1.33);
      const y=108+rest+32*d;
      const left=[11-8*d,y,40+18*d],right=[11-21*d,y+4,25-15*d];
      return {left,right,high:d,nock:released?[left[0],y+4,left[2]-15]:right};
    }
    // Once launched, the court's forecast draws the moving ball.
    const high=charge?Math.max(0,1-1.8*charge):0;
    const y=124+rest+45*high,z=31+9*high;
    return {left:[13,y,z],right:[-13,y-1,z],high,ball:!charge&&!released?[0,y,35]:null};
  }

  function ramp(t){t=Math.max(0,Math.min(t,1));return t*t*(3-2*t);}

  // Wrist and elbow in rig coordinates [lateral, height, forward] for both views.
  function palmPose(move,swing,side){
    if(move==='waft'){
      const up=ramp(swing/.31)-ramp((swing-.54)/.46);
      return {wrist:[side*(16+14*up),132+27*up,24-23*up],
        elbow:[side*(25+22*up),107+32*up,7-5*up]};
    }
    if(move==='slap'){
      // Reach the cheek at contact, sweep across it, then return to guard.
      const open=ramp(swing/.12)-ramp((swing-.12)/.20),back=ramp((swing-.56)/.44);
      const drive=ramp(swing/.32)-back,follow=ramp((swing-.32)/.24)-back;
      return {wrist:[side*(16+24*open-13*drive-28*follow),132+4*drive-4*follow,24+50*drive-22*follow],
        elbow:[side*(25+12*open+2*drive-22*follow),107+16*drive-2*follow,8+44*drive-5*follow]};
    }
  }

  // Open both arms, drive the chest forward and pull the forearms in together.
  function pressPose(swing){
    const close=ramp((swing-.18)/.29);
    const load=ramp(swing/.18)-close,drive=close-ramp((swing-.68)/.32);
    return {load,drive,span:21+32*load-12*drive,y:133-7*load-11*drive,z:25+3*load+26*drive};
  }

  // The judoka draws a lapel down over his shoulder. Jami scoops a desk
  // upwards with both palms. Both rigs release at 40% of the stroke.
  function throwPose(judo,swing,move){
    if(move==='twist'){
      // Draw both sleeves sideways, then open the hands on recovery.
      const pull=ramp((swing-.32)/.38),drive=1-ramp((swing-.70)/.30);
      return {load:0,drive,y:127-13*pull*drive,z:24+(34-25*pull)*drive,span:18-8*drive,shift:(25*pull-11)*drive};
    }
    const load=ramp(swing/.14)-ramp((swing-.14)/.26);
    const drive=ramp((swing-.14)/.26)-ramp((swing-.46)/.54);
    if(move==='handball')return {load,drive,y:135+22*drive+29*load,z:24+34*drive-21*load,
      span:18-12*drive,free:[-25,122-14*drive,23-20*drive]};
    const y=134+(judo?13:-26)*load+(judo?-46:9)*drive;
    const z=23+11*load+(judo?34:42)*drive;
    const span=21+(judo?-11:4)*drive;
    return {load,drive,y,z,span};
  }

  // Both hands follow the handle. Contact starts at .32 with the blade level
  // in a thrust, or at head height falling through the target for men.
  function shinaiPose(melee,swing){
    const drive=ramp((swing-.10)/.22)-ramp((swing-.54)/.43);
    const men=melee==='men',high=men?ramp(swing/.18)-ramp((swing-.18)/.35):0;
    const angle=-.64*(1-drive)+(men?.46*drive-.63*high:0);
    return {angle,y:114+15*drive+35*high,z:25+26*drive-11*high,
      up:-Math.sin(angle),forward:Math.cos(angle)};
  }

  // Rotate around the hips, tuck the legs and break the fall on the back
  // three quarters through the throw. Combat supplies the path on the mat.
  function breakfall(t){
    if(!(t>0&&t<1))return;
    const turn=2*Math.PI*t,land=Math.max(0,-Math.sin(turn))**6;
    const height=85+66*Math.sin(Math.PI*Math.min(1,t/.75))-50*land;
    return {turn,height,land,tuck:Math.sin(Math.PI*t)};
  }

  // The rifle and the saber use one animated grip. Both renderers
  // follow these local centimetres, so the beam leaves the muzzle at contact.
  function cartographer({beam,charge=0,pose,swing=0,phase=0,moving,recoil=0,t=0}){
    const saber=beam==='saber',bow=pose==='bow',attack=pose==='attack';
    const step=moving&&!bow?Math.sin(phase):0;
    const ease=q=>{q=Math.max(0,Math.min(1,q));return q*q*(3-2*q);};
    const wind=bow?0:attack?1-ease((swing-.57)/.43):ease(charge);
    const cut=attack&&saber?ease((swing-.10)/.44):0;
    const kick=attack&&!saber?ease((swing-.32)/.09)-ease((swing-.41)/.28):0;
    const arc=saber?wind*(2*cut-1):0;
    const drift=(1-wind)*(step*3+Math.sin(t*2));
    const yaw=saber?arc*1.23-(1-wind)*.66:(1-wind)*.12;
    const tilt=bow?.39:saber?-.24*(1-wind)+arc*.33:.22*(1-wind)-kick*.13;
    const x=saber?arc*27-(1-wind)*22:-(1-wind)*19;
    const y=116-(1-wind)*13+drift+kick*4-arc*7-(bow?17:0);
    const z=37-(1-wind)*15-arc*arc*12-kick*8-recoil*6;
    const blade=saber&&!bow?49+30*wind:0;
    const point=d=>[x+Math.cos(tilt)*Math.sin(yaw)*d,y-Math.sin(tilt)*d,z+Math.cos(tilt)*Math.cos(yaw)*d];
    return {step,wind,kick,arc,yaw,tilt,x,y,z,blade,point};
  }

  function draw(g,x,y,{
    kind='student', height=48, year, dir=Math.PI/2, phase=0, moving=false, climbing=false,
    variant=0,face:portrait=0,honors=false,bald=false,makeover=false,hasBag=true,untidy=false,outfit='standard',pose='idle',t=0,martial='',coach='',friend=null,
    melee='', swing=0, punchSide=1, recoil=0, brace=0, beam, charge, sport='', robe=false, thrown, gaze=0, omura=false,
    workout='', rep=0
  }={}) {
    const bust=g.canvas?.id==='actor'||g.canvas?.id==='face'||kind==='cartographer'&&g.canvas?.id==='speaker';
    const down=!bust&&(pose==='down'||pose==='defeat');
    if(down){
      moving=false;
      phase=t=swing=charge=recoil=brace=0;
    }
    const hero=kind==='hero', student=kind==='student', teacher=kind==='teacher';
    const perched=teacher&&pose==='perched';
    const fall=hero&&!bust&&!down&&breakfall(thrown);
    const english=teacher&&coach==='english',artist=teacher&&coach==='artist',physics=teacher&&coach==='physics';
    const pool=teacher&&coach==='pool',magara=teacher&&coach==='magara',proof=teacher&&coach==='proof';
    const mentor=teacher&&coach==='mentor',yosan=teacher&&coach==='yosan';
    const suit=magara||yosan;
    const kuramoto=teacher&&coach==='kuramoto',lecture=english||artist||physics||kuramoto||proof||suit;
    const master=teacher&&coach==='kendo',soccer=teacher&&coach==='soccer';
    const judoka=teacher&&coach==='dojo',jami=teacher&&coach==='math';
    const stylish=teacher&&coach==='turf'&&outfit==='stylish';
    const tracks=teacher&&!lecture&&!master&&!judoka&&!stylish;
    const piping=pool?aqua:ivory;
    const enemy=kind==='enemy', rival=kind==='rival', visitor=kind==='visitor';
    if(omura)punchSide=-1;
    const passer=kind==='passer', clerk=kind==='clerk', style=variant%6;
    const boy=hero||student||enemy;
    // Keep each classmate recognizable when the camera turns or a fight starts.
    // The first pair are Ogawa and Yosuke. More of the selected class wear glasses.
    const choice=hero?portrait:0,square=choice===3||proof||english||yosan;
    const neat=hero&&makeover&&!bald;
    const wire=kuramoto||magara;
    const glasses=hero?!neat&&(choice===0||square):wire||physics||square||(student||enemy)&&(style===1||style===2||style===4||(honors&&style!==5))||
      (passer&&!(style%2));
    const round=(student||enemy)&&style===1;
    const longHair=visitor||(passer&&style%2===1);
    const kit=sport&&practicePose({sport,charge,pose,t});
    const archer=sport==='archery',basket=sport==='basket',jersey=fieldShirts[sport];
    const training=master||judoka||!!kit||(hero||enemy||robe)&&['kendo','judo','shorinji'].includes(martial);
    const kendo=master||training&&martial==='kendo', shorinji=training&&martial==='shorinji';
    const attack=pose==='attack', bow=pose==='bow';
    const graduate=pose==='graduate',whistle=pose==='whistle';
    const linked=graduate&&friend?Math.sign(friend.x-x):0;
    const guard=!training&&!attack&&!bow&&(pose==='guard'||pose==='kick'||enemy||rival);
    const eraser=teacher&&coach==='recruit'&&melee==='wipe';
    const armed=hero&&!!melee||artist&&melee==='ruler'||eraser, shinaiHeld=kendo&&!armed;
    const sword=master&&attack&&(melee==='men'||melee==='fists')&&shinaiPose(melee,swing);
    const gesture=teacher&&attack&&palmPose(melee,swing,punchSide);
    const boxing=!bow&&!sword&&(!!gesture||melee==='fists'||enemy&&(shorinji||guard)||robe&&shorinji);
    const carrying=kit||jersey||armed&&melee==='bag'?'':bagStyle({kind,variant,outfit,honors,hasBag,martial});
    const heldBag=carrying==='satchel'&&(!boxing||omura),pack=carrying==='backpack';
    const schoolKnit=hero&&outfit==='schoolKnit', crestShirt=hero&&outfit==='crestShirt';
    const sweater=hero&&outfit==='knit', shirt=hero&&outfit==='shirt';
    const open=untidy||schoolKnit||crestShirt||sweater||shirt;
    const lining=schoolKnit?navy:shirt?denim:sweater?plum:cotton;
    const recruit=coach==='recruit',rugby=coach==='turf';
    const stocky=rugby||jami||judoka||mentor||soccer;
    const staffCoach=teacher&&(rugby||jami||recruit);
    const coat=jersey||(basket?denim:training?(kendo?navy:cotton):recruit?cotton:jami?navy:stylish?linen:rugby?tracksuit:
      pool||mentor||magara?navy:proof?burgundy:yosan?charcoal:
      kuramoto?tweed:english?tan:artist||physics?navy:soccer?maroon:teacher?[red,pine,denim][style%3]:
      passer?street[style]:visitor?[navy,plum,denim][style%3]:clerk?canvas:rival?pine:hero?winter:wool);
    const pants=kit||jersey||recruit||stylish?navy:lecture?wool:teacher||training?coat:passer&&style%2?tan:wool;
    const hair=kuramoto||proof||magara||passer&&style>=4?greyHair:english?brownHair:longHair||rival?brownHair:darkHair;
    const skin=teacher||rival?['#502825','#9d5237','#d38956','#ffce88']:
      style%3===1?['#532c25','#a66245','#df9f6b','#ffdb99']:['#64352b','#b66f51','#edb47f','#ffe6af'];
    const age=!bust&&(boy||rival)&&growth[year];
    if(!bust)height=apparentHeight({kind,height,year,variant,coach});
    // At a classroom door the view is exactly side-on. Stagger the suit's
    // stance to clear the shield, while the weapon tracks the real heading.
    const aim=kind==='cartographer'?Math.cos(dir):0;
    const turn=bust||down?Math.PI*.4:dir+aim*(.54-.2*aim);
    const fx=Math.cos(turn), fz=Math.sin(turn), side=Math.abs(fx), back=fz<-.28;
    const near=fx>=0?-1:1;
    const leadHand=boxing||eraser?punchSide:heldBag?-1:near;
    // Load the back leg, turn from the hip, then snap the arm out. The body
    // starts earlier and settles later than the hand. Hold contact for two
    // frames at 60 Hz, even on the fast jab.
    const punch=boxing&&attack&&melee!=='waft'?swing:0;
    function ease(start,end,progress=punch){
      const t=Math.max(0,Math.min(1,(progress-start)/(end-start)));
      return t*t*(3-2*t);
    }
    const toss=teacher&&attack&&(melee==='throw'||melee==='twist')&&throwPose(judoka,swing,mentor?'handball':melee);
    const tackle=attack&&melee==='tackle'?ease(0,.22,swing)-ease(.79,1,swing):0;
    const press=teacher&&rugby&&attack&&melee==='press'&&pressPose(swing);
    const kick=pose==='kick'?swing:0;
    const chamber=kick?ease(0,.24,kick)-ease(.68,.98,kick):0;
    const snap=kick?ease(.22,.4,kick)-ease(.47,.69,kick):0;
    const load=punch?ease(0,.1)-ease(.1,.26):0;
    const drive=punch?ease(.055,.30)-ease(.45,.95):brace*.6;
    const extend=punch?ease(.1,.32)-ease(.49,.87):brace*.87;
    const twist=boxing?-.23+(.7*punchSide+.23)*drive-.17*punchSide*load:0;
    const hipTurn=(6.5+(punchSide===1?2:0))*drive-2*load;
    const thrust=armed&&attack&&!boxing ? Math.sin(Math.PI*Math.pow(swing,.72)) : 0;
    const sweep=armed&&attack ? Math.sin(Math.PI*swing*2) : 0;
    const eraserSize=1.5,eraserAngle=eraser?Math.atan2(.56*fz,fx)-.42*fx*(1-thrust):0;
    const beat=moving?Math.sin(phase):0, pass=moving?Math.cos(phase):0;
    const breath=Math.sin(t*2.7+style)*.38;
    const gait=moving?1-2.4*pass*pass:breath;
    const lunge=gesture?0:drive*fz*Math.abs(fz)*14;
    const drop=press?3+3*press.load+5*press.drive:tackle?5+14*tackle+gait:toss?3+8*toss.load+(judoka?12:1)*toss.drive:boxing?5+2.9*load+drive*(2+fz*4.4)+gait+lunge:
      armed?3+3*thrust+gait:attack?5:training||guard?3+gait:gait;
    const reach=(press?4-4*press.load+13*press.drive:tackle?6+20*tackle:toss?4+(judoka?15:8)*toss.drive:boxing?4+8*drive-2*load-10*chamber:armed?3.7+5*thrust:attack?6:training||guard?3.7:moving?2:0)-recoil*7;
    const sway=beat*1.1*fz+(guard||boxing ? .84 : 0)*breath+fx*hipTurn-fz*punchSide*drive*3.4+
      punchSide*chamber*(10*fx-8*fz);
    const width=(jami?21.4:judoka?20.5:rugby?19.3:mentor?21.3:soccer?18.9:pool?17.6:proof?14.8:recruit?15.6:teacher?16.4:rival||training?14:visitor?11.7:
      student||enemy?[13.65,12.6,12.1,13.2,13.75,12.3][style]:12.9)*(age?age.shoulders:1);
    const shoulder=width+.85;
    const chest=Math.sqrt(1-twist*twist);
    const seam=(fx*chest-fz*twist)*(width*.57);

    g.save();
    if(bust){
      // The status badge and the dialogue medallion have their own crops.
      const ratio=g.canvas.height/42;
      g.translate(g.canvas.width/2-1.5*ratio,g.canvas.height+80*ratio);
      g.scale(ratio,ratio);
    }else{
      g.translate(x,y);
      g.scale(height/120,height/120);
      if(fall){
        g.translate(0,-fall.height*120/170);
        g.rotate((fx<0?-1:1)*fall.turn);
        g.scale(1,1-.44*Math.abs(fz*Math.sin(fall.turn)));
        g.translate(0,60);
      }
    }
    g.lineCap='round';g.lineJoin='round';

    function grad(x1,y1,x2,y2,...stops){
      const q=g.createLinearGradient(x1,y1,x2,y2);
      stops.forEach((c,i)=>q.addColorStop(i/(stops.length-1),c));
      return q;
    }
    function edge(c,w,path){
      g.strokeStyle=c;g.lineWidth=w;
      if(path)g.stroke(path);else g.stroke();
    }
    function shape(c,d,outline='',w=.7){
      if(!outlines.has(d))outlines.set(d,new Path2D(d));
      const p=outlines.get(d);
      g.fillStyle=c;g.fill(p);
      if(outline)edge(outline,w,p);
    }
    function points(coords){
      g.beginPath();g.moveTo(coords[0],coords[1]);
      for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
    }
    function line(c,w,...p){points(p);edge(c,w);}
    function fill(c,outline='',w=.8){
      g.fillStyle=c;g.fill();
      if(outline){g.closePath();edge(outline,w);}
    }
    function patch(c,...p){points(p);fill(c);}
    function oval(c,x,y,rx,ry,angle=0){
      g.beginPath();g.ellipse(x,y,rx,ry,angle,0,2*Math.PI);fill(c);
    }
    function stud(x,y,r){
      oval('#0b0907',x+.22,y+.39,r+.25,r+.25);
      oval('#885524',x,y,r,r);
      oval(brass,x-.09*r,y-.15*r,r*.86,r*.73);
      oval('#fff4bf',x-.33*r,y-.4*r,r*.45,r*.35);
    }
    // Local left/right and forwards are projected separately. A step towards
    // the viewer comes down the screen and raises the opposite knee.
    function joint(lateral,forward,up,dx=fx,dz=fz){
      return [lateral*dz+forward*dx,(forward*dz-lateral*dx)*.32-up];
    }

    // Keep the hips at the impact point. The floor foreshortens the width
    // of the shoulders, while the head and uniform keep their usual detail.
    if(down){
      g.rotate((Math.cos(dir)<0?1:-1)*Math.PI/2+Math.sin(dir)*.48);
      oval('#100e1442',0,0,19,56);
      g.scale(variant%2?-.77:.77,.96);
      g.translate(0,60);
    }
    if(kind==='cartographer'){
      const rig=cartographer({beam,charge,pose,swing,phase,moving,recoil,t});
      const {step,wind,blade}=rig,scale=height/170;
      const lean=bow?31:4+4*wind-8*recoil;
      const waist=86-3*step*step,top=waist+(bow?44:65);
      const white=['#f1f3f1','#9daec1','#fffff9'],red=['#de302d','#982133','#ff6454'];
      const blue=['#1b55bb','#172e73','#579df4'],grey=['#505d70','#283347','#8493a1'];
      const gold='#ffcd28',light='#fff89d',edgeInk='#192033';
      const aimZ=Math.sin(dir);
      const at=d=>{const [x,y,z]=rig.point(d);return joint(x,z,y,aim,aimZ);};

      // Each plate has a lit top and a cool return. Project the corners so
      // that the front and side exchange width continuously on a turn.
      function panel(c,...corners){points(corners);fill(c,edgeInk,1.15);}
      function box(col,x,z,y,w,d,h){
        const end=fz<0?-1:1;
        const pt=(s,f,u)=>joint(x+s*w/2,z+f*d/2,y+u*h);
        const a=pt(near,end,0),b=pt(near,end,1),c=pt(-near,end,1),e=pt(near,-end,1);
        panel(col[1],...a,...pt(near,-end,0),...e,...b);
        panel(col[0],...a,...b,...c,...pt(-near,end,0));
        panel(col[2],...b,...e,...pt(-near,-end,1),...c);
      }
      function casing(a,b,w,v){
        const dx=b[0]-a[0],dy=b[1]-a[1],h=Math.hypot(dx,dy);
        g.save();g.translate(...a);g.rotate(Math.atan2(-dx,dy));
        panel(white[0],-w,2,-w+2,-1,w-2,-1,w,2,v,h-3,v-2,h,-v+2,h,-v,h-3);
        patch(white[1],w*.43,0,w-.5,2,v-.5,h-3,v-2,h-.5,-v+2,h-.5,v*.48,h-3);
        line(white[2],1.5,-w+1.7,2,-v+1.7,h-4);
        g.restore();
      }
      function leg(s){
        const hip=joint(s*11,0,waist-4),kneeZ=8+s*step*12,h=waist*.51;
        const knee=joint(s*14,kneeZ,h);
        const x=s*16,z=s*(20*step-9),u=down&&s>0?13:moving?Math.max(0,s*pass)*9:0;
        const foot=joint(x,z,u+10);
        if(down)knee[0]+=s<0?-5:17;
        casing(hip,knee,8,7);
        oval(grey[1],...knee,8.1,7.8);
        oval(grey[2],...knee,5.5,5.5);
        oval(grey[0],...knee,3.8,3.8);

        // Flared calf, recessed ankle, then the raised knee plate. Keep the
        // little black shin vent on the forward face as the leg swings.
        const dx=foot[0]-knee[0],dy=foot[1]-knee[1],len=Math.hypot(dx,dy);
        g.save();g.translate(...knee);g.rotate(Math.atan2(-dx,dy));g.scale(1,len/34);
        panel(white[0],-7,3,7,3,10,10,10,16,7,26,9,35,-9,35,-7,26,-11,14);
        patch(white[1],3,4,6.5,4,9.5,10,9.5,16,6.5,26,8.5,34,-8,34,4,30,6,14);
        line(white[2],2,-6,5,-9,14,-5.6,24);
        if(back)line(grey[2],1,-8,16,0,17,8,16);
        else{
          g.scale(fx<0?-1:1,1);
          g.translate(side*6,0);
          panel(white[0],-6,-5,4,-6,7,-3,6,8,3,14,-3,14,-6,10);
          patch(white[1],4,-5,6,-3,5.3,8,2,13,-2,13,3,9);
          line(white[2],1.5,-5,-3,4,-4);
          line(grey[1],2,-3,7,4,6);
        }
        g.restore();

        // Red sole and toe turn with the stance, independently of the calf.
        const b=(i,f,y)=>joint(x+i+s*f*.13,z+f,u+y);
        const outer=near*10,inner=-outer;
        panel(red[1],...b(outer,-11,0),...b(outer,-11,10),...b(outer,13,9),
          ...b(outer,21,6),...b(outer,23,0));
        panel(red[2],...b(outer,13,9),...b(inner,13,9),...b(inner,21,6),...b(outer,21,6));
        const front=back?-11:23;
        panel(red[0],...b(outer,front,0),...b(inner,front,0),...b(inner,back?-11:21,back?10:6),
          ...b(outer,back?-11:21,back?10:6));
        panel(white[1],...b(outer,-11,10),...b(outer*.8,-9,16),...b(outer*.8,7,16),...b(outer,13,9));
        const toe=back?-11:13;
        panel(white[0],...b(outer,toe,9),...b(inner,toe,9),...b(inner*.8,toe*.54,16),...b(outer*.8,toe*.54,16));
        line(white[2],1,...b(outer*.75,toe*.54,15.5),...b(inner*.75,toe*.54,15.5));
        if(s===near||side<.25){
          const pin=b(s*8.5,1,14);
          oval(edgeInk,...pin,4,4);oval(white[1],...pin,3,3);oval(white[0],...pin,1.7,1.7);
        }
      }
      function pack(){
        for(const s of [-1,1])if(!blade||s>0||down||bust){
          const a=joint(12*s,-18,waist+40),b=joint(18*s,-19,waist+73);
          line(edgeInk,6,...a,...b);line(white[0],4,...a,...b);
          line(white[1],1,...a,...b);
          line(grey[2],1.4,...joint(15.6*s,-19,waist+68),...joint(18.8*s,-19,waist+68));
        }
        box(grey,0,-16,waist+13,32,12,31);
        for(const s of [-1,1]){
          box(grey,11*s,-21,waist+17,9,10,28);
          if(back){
            const nozzle=joint(s*8,-23,waist+13);
            oval(edgeInk,...nozzle,6,6);oval(grey[2],...nozzle,4,4);oval(ink,...nozzle,3,3);
          }
        }
      }
      function body(){
        box(white,0,0,waist-10,40,26,17);
        for(const s of [-1,1]){
          const p=(x,y,z)=>joint(x*s,z,waist+y);
          if(s===near)panel(white[1],...p(18,7,-13),...p(18,7,13),...p(24,-11,13),...p(24,-11,-13));
          if(back)panel(white[0],...p(1,6,-14),...p(18,6,-14),...p(24,-11,-14),...p(1,-11,-14));
        }
        box(red,0,lean*.3,waist+7,30,24,16);
        const h=waist+(bow?11:20),z=lean*.78;
        box(blue,0,z,h,44,27,23);
        line(edgeInk,18,...joint(0,lean,h+20),...joint(0,lean+1,top-7));
        box(grey,0,lean,h+22,22,16,5);
        if(!back){
          const p=(x,y,d)=>joint(x,z+d,h+y);
          panel(blue[1],...p(-8,-2,14),...p(-8,16,20),...p(8,16,20),...p(8,-2,14));
          panel(blue[0],...p(-7,0,16),...p(-7,16,20),...p(7,16,20),...p(7,0,16));
          panel(blue[2],...p(-9,23,8),...p(9,23,8),...p(8,16,20),...p(-8,16,20));
          line(red[1],1,...joint(-13,14,waist+12),...joint(13,14,waist+12));
        }
        panel(gold,...joint(-14,lean+12,h+22),...joint(14,lean+12,h+22),
          ...joint(12,lean+10,h+26),...joint(-12,lean+10,h+26));
        if(!back){
          for(const s of [-1,1]){
            const vent=(x,y)=>joint(s*x,z+14,h+y);
            panel(gold,...vent(8,16),...vent(21,16),...vent(20,5),...vent(8,5));
            for(const y of [8,12])line('#8a4612',1.4,...vent(9,y),...vent(19,y));
            const waistPlate=(x,y)=>joint(s*x,15,waist+y);
            panel(white[0],...waistPlate(5,8),...waistPlate(18,8),...waistPlate(21,-11),...waistPlate(6,-11));
            panel(gold,...waistPlate(8,6),...waistPlate(17,6),...waistPlate(17,-2),...waistPlate(8,-2));
          }
          box(red,0,15,waist-9,11,5,13);
          line(gold,2,...joint(-4,18,waist+1),...joint(0,18,waist-5),...joint(4,18,waist+1));
        }
      }
      function arm(s){
        const shoulder=joint(s*27,lean,waist+(bow?25:39));
        const hand=down?[s*36,-78]:s>0?joint(31,18+step*6+wind*5,waist+9+wind*7):at(0);
        const reach=Math.hypot(hand[0]-shoulder[0],hand[1]-shoulder[1]);
        const bend=Math.sqrt(Math.max(0,28*28-.25*reach*reach));
        const elbow=down?[s*43,-103]:s>0?joint(32,lean+step*9,waist+12):
          [(shoulder[0]+hand[0])*.5-.42*fz*bend,(shoulder[1]+hand[1])*.5+.84*bend];
        casing(shoulder,elbow,6,6);oval(grey[1],...elbow,7,7);
        casing(elbow,hand,8,6);
        // The shoulder armour is fixed to the torso. An angled cap clears
        // the elbow when raising the rifle or sweeping the beam saber.
        const p=(x,z,h)=>joint(s*x,lean+z,waist+(bow?18:31)+h);
        const f=back?-11:11;
        panel(white[1],...p(37,f,1),...p(37,-f,1),...p(36,-f,13),...p(36,f,13));
        panel(white[0],...p(18,f,0),...p(37,f,1),...p(36,f,13),...p(31,f,19),...p(18,f,19));
        panel(white[1],...p(36,f,13),...p(36,-f,13),...p(31,-f,19),...p(31,f,19));
        panel(white[2],...p(18,f,19),...p(31,f,19),...p(31,-f,19),...p(18,-f,19));
        line(grey[2],1,...p(19,f,3),...p(34,f,4));
        if(s===1)line(grey[1],7,...hand,...shieldCenter);
        oval(edgeInk,...hand,7,7);oval(grey[0],hand[0]-1,hand[1]-1,5,5);
      }
      function teacherHead(){
        g.save();g.translate(...joint(0,lean+1,top));
        g.scale(fx<0?-1:1,1);
        // Seat the neck inside the collar. At a turn the back of the bob
        // remains centred while the face recedes towards the far temple.
        const bob=grad(-10,-12,7,10,'#68402e','#261918','#130f13');
        patch('#a56645',-5,9,5,9,5,15,-5,15);
        oval(bob,0,-1,10.8,12.9);
        if(!back){
          g.save();
          const image=g.canvas?.ownerDocument?.getElementById('geographyArt');
          if(image?.complete&&image.naturalWidth){
            // Only her hair and jaw enter the suit. Leave the painted blazer
            // and the portrait background out of the field and action poses.
            const outline='M85 213 Q85 132 133 69 Q186 4 271 4 Q321 4 332 25 Q386 35 418 185 Q433 270 377 338 L338 347 Q258 396 177 344 L139 338 Q98 306 85 213Z';
            if(!outlines.has(outline))outlines.set(outline,new Path2D(outline));
            g.imageSmoothingEnabled=true;
            if('imageSmoothingQuality' in g)g.imageSmoothingQuality='high';
            // Wrap the painted cheeks around the head. As she turns, the far
            // side rolls out of sight rather than flattening both eyes.
            const angle=Math.acos(fz),parts=side<.22?1:14;
            if(side>.38){
              const profile='M-11 -1 Q-10 -14 1 -14 Q11 -14 11 -2 L12 2 L11 3 L11 8 Q11 12 7 12 Q-11 11 -11 -1';
              if(!outlines.has(profile))outlines.set(profile,new Path2D(profile));
              g.clip(outlines.get(profile));
            }
            let src=84,x=-12*fz;
            for(let i=1;i<=parts;i++){
              const a=(Math.PI-angle)*i/parts;
              const end=258-174*Math.cos(a),right=-12*Math.cos(a+angle);
              const w=end-src;
              g.save();g.translate(x,-202/14);g.scale((right-x+.12)/w,1/14);
              g.translate(-src,0);g.clip(outlines.get(outline));
              g.drawImage(image,src,0,w,378,src,0,w,378);
              g.restore();src=end;x=right;
            }
            if(side>.38){
              const ear=4-10*fz;
              g.fillStyle=grad(ear-5,-3,ear+2,1,'#231817','#271918cc','#25171600');
              g.fillRect(-12,-15,25,28);
            }
          }else{
            g.translate(side*6.2,0);g.scale(1-.44*side*side,1);
            patch('#d69972',-7,-2,3,-8,7,-3,7,7,4,11,-3,11,-7,8);
            for(const s of [-1,1])line(ink,.96,s*1.7,.2,s*4,-.1);
            line('#863e34',1.2,-2.4,7.2,2.6,7.2);
          }
          g.restore();
        }
        if(back||side>.38){
          line('#563830',.8,-8,-7,-9,-2,-8,4,-6,8);
          line('#2c1c1c',1.7,-10,-4,-10,1,-8,7,-5,10);
        }
        g.restore();
      }
      const normal=.72*fz-.69*fx;
      const shieldCenter=joint(41,down?0:20-11*side+wind*2,waist+(down?0:14)+step*4+wind*7);
      function shield(){
        g.save();g.translate(...shieldCenter);g.rotate(down?.2:.06*fx-.09*wind);
        g.scale(Math.max(.2,Math.abs(normal)),1);
        panel(white[0],-18,-31,-8,-44,8,-44,18,-31,18,31,8,44,-8,44,-18,31);
        panel(normal>0?red[0]:grey[0],-15,-30,-7,-41,7,-41,15,-30,15,30,7,41,-7,41,-15,30);
        if(normal>0){
          patch(red[1],1,-40,7,-40,14,-30,14,30,7,40,1,40);
          patch(gold,-2,2,0,-23,2,2,14,4,2,6,0,38,-2,6,-14,4);
          line(light,1,0,-16,0,4,-11,4);
        }else{
          for(const y of [-15,14])line(grey[1],4,-10,y,10,y);
          line(ink,6,0,-16,0,16);
        }
        panel(white[1],-10,-34,10,-34,10,-27,-10,-27);
        patch(ink,-8,-32,8,-32,8,-29,-8,-29);
        g.restore();
      }
      function weapon(){
        if(blade){
          line(edgeInk,7,...at(-8),...at(12));
          line(white[0],4,...at(-8),...at(12));
          line(grey[1],8,...at(8),...at(12));line(white[2],5,...at(8),...at(12));
          const span=[...at(12),...at(54+blade)];
          line('#ff3a9f48',15,...span);line('#ff5da7',8,...span);line('#fff9fc',3.6,...span);
          return;
        }
        // The sight sits over the receiver. Both ends use the same moving
        // grip as the attack forecast, even when aiming straight at the camera.
        const muzzle=at(54),grip=at(0);
        const above=(d,h)=>{const [x,y]=at(d);return [x,y-h];};
        function barrel(){
          line(ink,6,...at(19),...muzzle);line(grey[2],3,...at(19),...muzzle);
          line(grey[1],7,...at(47),...muzzle);oval(ink,...muzzle,2.7,2.7);
        }
        if(back)barrel();
        line(grey[1],12,...at(-8),...at(23));
        panel(grey[0],...above(-11,5),...above(20,6),...above(27,3),...above(27,-4),
          ...above(10,-5),...above(7,-8),...above(-2,-8),...above(-6,-4),...above(-11,-4));
        line(grey[2],1.7,...above(-10,4),...above(20,5));
        line(grey[1],3,...above(-9,0),...above(8,0));
        line(edgeInk,6,...above(23,-3),...above(21,-11));
        line(grey[2],2,...above(22,-4),...above(20,-10));
        if(!back)barrel();
        line(edgeInk,10,...above(9,9),...above(17,9));
        line(grey[0],7,...above(9,9),...above(17,9));
        const sight=above(18,9);
        oval(edgeInk,...sight,5.5,5.5);
        oval(back?grey[2]:gold,...sight,4,4);
        oval(back?grey[0]:light,sight[0]-1,sight[1]-1,2,2);
        // Trigger hand rests below the receiver.
        oval(edgeInk,grip[0],grip[1]+6,5,4);
        line(grey[2],1.5,grip[0]-3,grip[1]+6,grip[0]+3,grip[1]+6);
        if(wind){
          oval('#ff94c63f',...muzzle,6+wind*6,6+wind*6);
          oval('#ff94c6',...muzzle,3+wind*2,3+wind*2);oval(white[2],...muzzle,2,2);
        }
      }

      g.scale(120/170,120/170);
      if(!bust){
        if(!down)oval('#100e144c',0,0,31,8);
        leg(-near);leg(near);
      }
      const covered=normal<0&&!down,armed=!bust&&!down&&!bow;
      if(covered&&!bust)shield();
      if(!back&&!bust)pack();
      if(fz<.4)arm(-near);
      if(back&&armed)weapon();
      body();
      if(back)pack();
      if(fz>=.4)arm(-near);
      arm(near);
      if(!covered&&!bust&&near<0)shield();
      if(!back&&armed)weapon();
      if(!covered&&!bust&&near>0)shield();
      teacherHead();
      g.restore();
      if(down)return;
      const tip=at(54+blade);
      return {x:x+tip[0]*scale,y:y+tip[1]*scale};
    }

    function hairDetail(profile,away){
      const light=grad(-7,-9,4,8,hair[2],hair[1],hair[0],hair[1]);
      const cropped=choice===2||kit||teacher||clerk||((enemy||student)&&style===4)||(passer&&!longHair);
      if(bald){
        shape(grad(-6,-9,3,5,'#c59b76','#6a5b54','#4c4040'),away?
          'M-8 3 Q-11-11 0-11 Q11-11 8 3 L7 6 Q4 10-3 8 L-8 6Z':
          'M-8 2 Q-10-11 0-11 Q9-11 8-2 Q5-5-1-4 L-6-3 L-7 2Z',skin[0],.5);
        for(let i=0;i<23;i++)oval('#372e286e',(i*3.3)%12-6,-7+Math.cos(i*2.3)*1.8,.24,.26);
      }else if(neat){
        // The original cuts, swept back or parted to show a clear brow.
        const cuts=[
          'M-8 2 Q-13-9-6-11 L-7-13 Q0-11 4-13 Q11-11 8 2 L6-4 Q2-9-3-6 L-6-4 L-7 2Z',
          'M-8 2 Q-12-9-3-11 Q6-14 9-7 L8 2 L5-5 L3-8 Q-1-4-6-3 L-7 2Z',
          'M-8 2 L-9-7 L-6-10 L-4-9 L-1-12 L1-10 L5-11 L8-7 L8 2 L6-4 L3-6 L0-4 L-2-6 L-6-4Z',
          'M-9 2 C-11-6-6-13 0-11 Q10-13 9 2 L6-3 Q3-6 2-9 Q0-4-6-2 L-7 2Z',
          'M-8 3 Q-12 0-10-5 Q-12-9-6-9 Q-4-14 1-12 Q7-14 8-9 Q12-7 8 3 L6-4 Q1-9-3-5 Q-7-5-7 2Z'
        ];
        shape(light,away?'M-8 3 C-12-15 11-15 8 3 L6 6 L2 8 L-5 7Z':cuts[choice],ink);
        if(!away)line(hair[3],.8,-7,-4,-5,-7,-1,-9,choice===2?1:5,-10);
      }else if(mentor){
        shape(light,away?'M-8.7 4 L-8.6-9 Q-8.4-11.6-6.4-11.6 H6.4 Q8.4-11.6 8.6-9 L8.7 4 L5 8 H-5Z':
          'M-8.6 2 L-8.5-10 Q-8-11.6-6.4-11.6 H6.4 Q8.5-11.5 8.6-10 L8.5 2 L7.2 1 L6.4-5 H-6.4 L-7.2 1Z',ink);
        for(let j=-7;j<8;j++)line('#b3a69355',.52,j,-11,j+.3,-9.3-(j&1)*.6);
        for(const s of [-1,1])line('#88827c',1.1,s*7.75,-.8,s*7.65,-5.9);
      }else if(kuramoto){
        shape(light,away?'M-10 4 Q-14-10-3-12 C4-16 15-9 10 4 L6 9 L-6 9Z':
          'M-8 3 C-15-4-9-13-3-11 C2-16 15-8 8 3 L6-4 Q0-3-2-9 Q-5-5-7-3Z',ink);
        line(hair[2],2.4,-9,.2,-8,-5,-4,-9);
        line('#f4f0df',.84,-9,-2,-7,-7,-4,-10);
        line(hair[2],1.35,8,-1,7,-4,4,-6);
        line(hair[3],1.2,-1,-11,3,-8,8,-6,9,-2);
        line(hair[1],.8,0,-10,4,-8,7,-8);
      }else if(yosan){
        shape(light,away?'M-9 4 C-12-5-8-12 0-12 Q12-12 9 4 L6 8 L-6 8Z':
          profile?'M-5 6 Q-11 3-9-5 C-8-12 4-15 7-5.6 Q0-8-1 2 L-4 2Z':
          'M-8 4 Q-12-5-7-9 C-5-13 4-13 7-9 Q11-6 8 4 L7 3 L6-3 Q5-6.5 0-5.6 Q-6-7-7-2 L-7 3Z',ink);
        line('#52545b',.88,-6,-6,-5,-9,-1,-11,3,-11);
        if(profile&&!away)line('#969698',1.65,-4,.2,-4,-3,-1,-6.6);
        else for(const s of [-1,1])line('#969698',1.55,s*7.8,1,s*8,-3,s*6.5,-6,s*4.3,-8);
      }else if(magara){
        shape(light,away?'M-8 3 Q-11-11 0-11 Q11-11 8 4 L5 7 L-5 7Z':
          profile?'M-5 5 Q-11-4-6-9 Q3-14 8-6 Q4-7 2-4 L0-5 L-1 1 L-4 1Z':
          'M-8 2 C-11-4-7-11 0-11 Q9-12 9-5 L8 2 L7-3 L3-8 Q0-4-6-4 L-7 2Z',ink);
        if(profile&&!away)line('#c9cbd1',1.3,-3,0,-3,-3,-1,-6);
        else for(const s of [-1,1])line('#c9cbd1',1.1,s*7.9,away?4:1,s*7.9,-4,s*6.6,-7);
        line('#c9cbd1',.85,-7.2,-5,-4,-5.3,.2,-7,3.2,-9);
        line('#a3a6ad',.64,-7.5,-6,-3.6,-7.3,-1,-9,2.7,-10.4);
      }else if(proof){
        shape(light,away?'M-9 4 Q-12-11 1-11 Q11-11 9 5 L6 8 L-6 8Z':
          'M-8 2 Q-12-8-4-10 Q3-14 9-8 L8 2 L6-5 L3-8 Q1-5-6-4 L-7 2Z',ink);
        line(hair[3],1,-8,-2,-6,-6,2,-9);
      }else if(english){
        shape(light,away?'M-9 4 Q-12-12 0-11 Q12-12 9 4 L5 9 L-6 8Z':
          'M-8 3 Q-12-12 0-11 Q12-12 8 2 L6-5 Q0-9-6-5Z',ink);
        for(const s of [-1,0,1]){
          g.save();g.translate(8*s,s?-4.6:-10.1);g.scale(s?1:1.48,1);
          oval(light,0,0,4.2,4.1);
          shape('#917c66','M-3 1 C-5-4 4-5 3 0 Q2 3-1 2 Q-3 1-1-1 Q-2 2 1 1 C5-2-3-4-3 1Z');
          g.restore();
        }
      }else if(pool){
        shape(light,away?'M-9 3 Q-11-10 0-10 Q11-11 8 4 L6 7 L-6 7Z':
          profile?'M-6 5 Q-12-11 2-10 L7-7 Q-1-8-2 1Z':
          'M-8 2 C-12-5-6-10 2-10 Q11-11 8 2 L7-3 Q7-8 3-8 Q-4-8-7-4Z',ink);
        for(const s of [-1,1])line('#929196',1.12,s*7.9,.5,s*8,-3.5,s*6.7,-6);
        line('#493a31',.79,-6,-5,-2,-7,2,-8.4,6,-8);
        line('#b0a196',.5,-7,-5,-2,-8,2,-9);
      }else if(soccer){
        shape(light,away?'M-9 4 Q-11-11 0-11 Q11-11 9 4 L6 8 L-5 8Z':
          'M-8 2 Q-11-10-1-11 Q11-11 8 2 L7-2 Q5-8 0-8 Q-6-8-7-1Z',ink);
        for(const s of [-1,1])line('#847263',.73,s*8,0,s*7.7,-4,s*6.5,-6);
      }else if(recruit){
        shape(light,away?
          'M-8 2 Q-11-3-8-10 L-5-9 Q-8-14 1-12 Q9-13 9-3 L8 4 L5 8 L-4 8Z':
          'M-8 2 Q-11-3-8-10 L-5-9 Q-6-14 2-12 C7-11 10-13 9-8 L8 1 L6-5 Q3-6 1-4 L-5-3Z',ink);
        line('#927656',.8,-8,-7,-6,-9,-4,-8,0,-10,5,-9);
      }else if(jami||artist){
        shape(light,away?'M-8 2 Q-9-10 0-10 Q9-10 8 2 L5 6 L-5 6Z':
          'M-8 2 Q-9-10 0-10 Q9-10 8 1 L6-3 Q0-10-6-3Z',ink);
        line('#b79264aa',.6,-8,-4,-6,-8,-3,-9);
      }else if(cropped){
        shape(light,away?
          'M-8 1 L-8-7 L-6-10 L-3-10 L-2-11 L6-10 L8-8 L8 3 L6 3 L5 7 Q1 9-5 8 L-6 4Z':
          'M-8 1 L-8.6-7 L-7-9 L-4-9.6 L-2-11 L5-10 L8-9 L8-.5 L6.9-4 L2-4.8 L-3-4.5 L-6-3 L-6.9 2Z',ink);
        line(hair[3],.72,-7.4,-6.2,-6.2,-8.8,-3,-9.5,-2,-10.4,2,-10.1);
        for(let j=0;j<5;j++)line('#a89a873c',.5,-5+2*j,-7,-4+2*j,-9);
      }else if(choice===4){
        shape(light,away?
          'M-9 3 Q-11-1-9-4 Q-11-6-7-8 Q-7-11-4-10 Q-2-13 1-11 Q5-13 6-10 Q10-10 9-6 Q12-4 9-1 Q10 5 7 5 Q5 10 1 8 Q-3 10-5 7 Q-9 8-9 3Z':
          'M-8 4 Q-11 0-9-4 Q-12-6-7-8 Q-7-11-4-10 Q-2-13 1-11 Q5-13 6-10 Q10-10 9-6 Q12-4 9-1 L7 2 Q8-2 5-3 Q5 0 3-1 Q4-4 1-5 Q3-2-.5-1 Q0-3-2-4 Q-3-1-6-.6 L-7 3Z',ink);
        shape(hair[2],'M-9-4 Q-10-6-7-7 Q-7-10-4-9 Q-6-8-6-6 Q-8-6-9-4 M-3-7 Q-3-11 2-10 Q-1-9-3-7');
        line(hair[3],.72,-9,-5,-7.5,-7,-6,-7.5,-5.2,-9.6);
      }else if(boy){
        // Flat fringes, uneven home trims and a few stubborn tufts. Only
        // the tips of the fringe cross a three-quarter view of the brow.
        const bangs=square?
          'M-8 2 Q-10-8-4-10 Q.4-12 4-10 Q9-9 8.8-.8 L7 1 Q7-4 4.3-7 Q2-3-6-.6 L-6.6 2Z':
          hero&&!choice?
          'M-8 2 Q-11-11 0-11 Q9-11 8.6-.3 L7.1 1 L6.3-2.5 L3.8-2.2 L3.5-3 L3.1-2.2 L-2.1-2 L-2.4-3 L-2.7-2 L-5.6-1.9 L-6.1 2Z':
          style===0?
          'M-8 3 Q-10-1-9.2-5 Q-8.4-10.6 0-10.7 Q10.4-11 9.4 .6 L7 1.8 L6.4-.6 L.3-.4 L0-1 L-.2-.4 L-6-.4 L-6.3 2Z':
          style===1?
          'M-8 2 Q-10-6-6-9 Q-3-11 1-10.4 Q9-10 8-2 L7 1 L6-2.8 L3.4-2.7 L2.9-3.9 L2.5-2.8 L-2.5-2.7 L-3-3.3 L-3-2.2 L-6-1.9 L-6.2 2Z':
          style===2?
          'M-8 2 Q-10-6-6-8.5 Q-5-10-2-10.2 L-4-11.8 Q.5-11.3 1.5-10.5 Q8.6-11 8.2-3 L7.1 1 L5.9-3 L2.6-2 L1.9-3.1 L1.8-2 L-1.2-2.3 L-3-3 L-3.1-2.3 L-6-2 L-6.7 2Z':
          style===3?
          'M-8 2 L-9-2 L-8-5 L-10.3-4.5 Q-9-7-6.7-7.1 L-9.6-9.3 L-5-9 Q2-14 8-8 L9-3 L8 1 L6.6-3 L4-2.3 L3.5-4 L3-2.4 L-1-2 L-3-3 L-4-1.5 L-6-2 L-7 2Z':
          'M-8 3 Q-11-7-6-9 Q-3-11 .4-11 Q9.4-12 8.1 1.2 L7.3 1.8 L6-3.9 L3.7-4.4 L3.2-3.8 L2-4 L1.7-3.4 L-2-2.2 L-2.7-2.4 L-2.7-1.9 L-5.8-.7 L-6.8 2.5Z';
        shape(light,away?
          'M-8 3 Q-10-.8-8-6 Q-5-12 1-11 Q10-10.7 9 1 L7 3 L6 6 L4.7 6.5 L4.2 8 L-4.8 8 L-5 6 L-7 6 L-7 3Z':bangs,ink,.68);
        if(profile&&!away)shape(hair[0],'M-8-2 L-.8-3 L-2 2 L-3 5 L-7 5Z');
        if(square)shape(hair[2],'M-8-2 Q-6-8 3-9 Q-3-7-8-2 M3-10 L4-7 L5-9Z');
        if((hero&&untidy&&!square)||(!hero&&style===3))
          shape(hair[1],'M-9-6 Q-8-9-11-10 L-7-9 Q-7-11-8-11.8 Q-4-11.2-4.1-9 L-3-12.6 Q0-12.8 1-9Z');
        if(!hero&&style===2)shape(hair[1],'M-4-10 Q-2-13 2-12 Q0-12-.3-10Z');
        if(!hero&&style===5)shape('#5b65734e','M-6-2 Q-3-8 4-9 Q-1-6-6-2');
        shape('#68708058','M-8-4 Q-6-10-1-10 Q-5-8-6-4 L-6-6Z M-5-5 Q-4-9 0-10 Q-3-8-4-5Z');
        shape('#01030584','M-1-9 Q-4-6-4-3 L-4.7-3 Q-4.4-7-1-9 M1-10 Q5-8 5-3 Q4-7 1-10');
        line(hero?'#a99976':hair[3],.71,-8,-4.1,-6.6,-7.3,-4.5,-9,-1,-10);
        line('#56565a',.47,.5,-9.7,2,-7.3,2.8,-4.3);
        if(away){
          shape('#06070ab0','M-7 2 Q0 5 7 2 L6 5 Q2 8-5 5Z');
          line('#545252',.68,-7.5,-1,-7,3,-5,5);
        }
      }else{
        const fringe=longHair||rival;
        shape(light,away?
          'M-8 4 Q-10 0-8-6 L-10-5 Q-8-10-3-10 L-4-11 Q6-13 8-6 Q10-1 8 4 L8 7 L6 6 L5 9 L4 8 L0 9.5 L-1 8.4 L-5 9 L-6 6 L-7 7Z':
          fringe?'M-7 5 Q-11-4-6-9 Q-2-12 3-10.5 Q10-9 8 5 L6.8 1 Q5-4 3-5 Q1-1-3-.6 L-1.7-2 Q-6 .3-6 4 L-6.6 2Z':
          'M-7 4 Q-10-1-8-6 L-10-5 Q-8-10-3-10 L-4-11 Q6-13 8-6 L9-2 L8 2 L7-.8 L6.6 1 L5-4 L3.5-1 L3-3 Q2-.5-2 1 L-.2-2 Q-3 0-5-.3 L-3-2 Q-6-1-6.7 4Z',ink);

        shape(hair[2],'M-8-3 Q-5-10 2-10 Q-5-6-7-1 L-5-5Z');
        shape('#f5cca83a','M-8-3 Q-6-9 0-10 C-3-8-5-8-8-3 M-5-5 Q-1-10 3-9 Q-2-8-5-5');
        shape('#0000006b','M-6-1 Q-5-5 .5-7 Q-4-4-6-1 M2-8 Q7-7 7-3 Q6-6 2-8');
        line(hair[3],.74,-8,-4.5,-6,-7,-4,-8.2);
        if(!away&&!fringe)line(hair[2],.65,-3,-3,-1,-4,1,-5.5);
        if(profile||away)line(hair[2],.75,-8,1,-6,5,-6.2,3,-4.7,6.6);
      }
      if(clerk){
        shape(grad(-8,-6,8,-4,pine[3],pine[2],pine[1],pine[0]),
          'M-8-3 L-7-8 Q0-14 7-9 L8-4 Q0-6-8-3Z',ink);
        if(!away)shape(pine[1],'M-6-3 Q-2-6 8-4 L12-1 Q7-3-6-3Z',ink);
        stud(1,-7,1.7);
      }
    }

    function head(nod=false){
      // The collar follows the shoulders, even when the chin tips into a charge.
      const look=perched?turn-.62*Math.max(-1,Math.min(1,gaze)):turn;
      if((staffCoach||physics) && !nod && staffHead(g,coach,jami?26.6:rugby?25.8:24,look,attack))return;
      const fx=Math.cos(look),side=Math.abs(fx),back=Math.sin(look)<-.28;
      const profile=side>.92;
      const harsh=!kuramoto&&!mentor&&!suit&&!pool&&(enemy||teacher||rival||attack);
      const closed=bow||down||pose==='sleep'||(!perched&&!bust&&(t+variant*.61+.73)%4.3<.12);
      const shift=side*(profile?5.75:3.35);
      g.save();
      if(age){
        // The skull changes much less in absolute size than the torso.
        const ratio=1+(1-age.stature)*.72;
        g.scale(ratio,ratio);
      }
      if(fx<-.01)g.scale(-1,1);
      if(teacher)g.scale(rugby?1.29:mentor?1.18:jami||judoka?1.13:soccer?1.12:yosan?.96:1.04,rugby?1.1:1);
      else if(hero)g.scale(choice===1?1.21:square?1.01:choice===2?1.05:1.09,1.025);
      else if(boy)g.scale([1.15,1.11,1.04,1.07,1.13,1.04][style],style===5?1.082:1.025);
      else if(visitor)g.scale(1.045,1.025);
      if(longHair&&!back&&!nod){
        shape(hair[1],'M-7-3 L7-1 Q8 11 10 15 L7 14 L6 9 L-6 8 L-7 15 L-10 17 Q-8 9-7-3',ink);
      }
      if(!back&&!nod){
        const face=grad(-6,-4,4.5,8,skin[3],skin[2],skin[2],skin[1]);
        shape(face,profile?
          boy?'M-7-2 Q-5-10 4-8 Q8-7 8-.2 L8.3 2 L9.5 4 L8.2 4.6 Q8.2 10.3 3.3 9.4 Q-3 8-7 1Z':
          'M-7-2 Q-5-10 4-8 Q8-7 8-.2 L8.3 2 L10 4 L8.4 4.6 L8 8 L7 9.3 L3 9.4 L-4 6 L-7 1Z':
          pool?'M-7-6 Q0-12 7-6 L7.45 2 Q7 10 0 10 Q-7 10-7.45 2Z':
          teacher&&!yosan?'M-7-6 Q-1-11 7-6 L8 3 L6.7 8 L4 10 L-3 10 L-7 7 L-8 1Z':
          boy?'M-7-6 Q0-11 6.7-6 L8-1 L7.5 4 Q6.7 8 2.1 9.4 Q.2 10-2 9.4 Q-7.4 7.4-7.7 3.1 L-8-.4Z':
          'M-7-6 Q-1-11 6-6 L7.6-2 L7.4 3.8 Q6.7 7 3 9 L1.1 10 L-.8 10 Q-6 7.6-7.3 4 L-8 0Z',skin[0]);
        if(!profile){
          shape(boy?'#88351e33':'#88351e63','M5-5 L7-.2 L6.8 4 Q4.8 8 1 9.4 L3 7 L4 5 L3.5 4 L5 3Z');
          shape(boy?'#a1462e40':'#a1462e6e','M-6.9 2 Q-6 7-1 9 L-4 5 L-4.4 4Z');
          line(boy?'#ffe1a283':'#ffe1a2',.64,-6.5,.9,-6,4,-3.6,7);
          shape('#772d213e','M-7-4 L6-5 L7 .5 L3-.3 L0 1 L-3 .5 L-6 2Z');
          shape('#ffe6ba61','M-5 3.4 Q-4.7 4.4 -2.6 4 L-3.1 3.5Z');
        }
        const eyeLine=profile?2.1:boy?(hero?1.86:1.83+.14*(style%3)):1.85;
        for(const sign of [-1,1]){
          if(profile&&sign===1)continue;
          const ex=profile?shift:shift+sign*(3.12-.62*side);
          const ew=(sign===1?1.8-side*.73:1.82);
          oval('#79311d60',ex,eyeLine-.35,ew+.55,1,-.14*sign);
          if(!closed){
            oval('#f5d7b0',ex,eyeLine+.06,ew,boy?.51:.71);
            const pupil=ex+(perched?.93*side:.24);
            oval('#311d1c',pupil,eyeLine+.04,boy?.73:.83,boy?.72:.91);
            oval('#ffedc7',pupil-.16,eyeLine-.24,.2,.2);
          }
          line('#3f1c17',.56,ex-ew,eyeLine+.04,ex,eyeLine-(closed?-.32:boy?.47:.64),ex+ew,eyeLine+.04);
          if(mentor)line(hair[0],1.38,ex-sign*ew,.55,ex+sign*.65,-.58,ex+sign*(ew+.33),-.17);
          else if(pool){
            line(hair[0],.88,ex-sign*ew,-.24,ex,-.58,ex+sign*ew,.18);
            line('#81432987',.56,ex-ew,3,ex,3.44,ex+ew,3.1);
          }
          else if(choice===2)line(hair[0],1,ex-sign*ew,.62,ex+sign*.6,-.31,ex+sign*ew,-.08);
          else if(boy&&!harsh){
            line('#4b2d22',.63,ex-sign*ew,-.26,ex+sign*.58,-.39,ex+sign*ew,.09);
            line('#98533588',.51,ex-ew*.6,eyeLine+1.3,ex,eyeLine+1.54,ex+ew*.8,eyeLine+1.2);
          }else line(hair[0],harsh?1.05:.75,ex-sign*ew,.38+(harsh ? .22 : -.36),ex+sign*.65,-.58,ex+sign*(ew+.25),-.18);
          if(glasses){
            const r=ew+(wire?.46:.83);
            if(yosan){
              g.beginPath();g.roundRect(ex-r,eyeLine-1.9,2*r,4,.52);
              fill('#c7e4ee3d');edge('#17181d',1.08);
            }else if(square){
              patch('#75969f74',ex-r,eyeLine-1.65,ex+r,eyeLine-1.79,ex+r-.28,eyeLine+1.94,ex-r+.48,eyeLine+2.06);
              g.closePath();edge('#17181d',.92);
            }else{
              oval(wire?'#dfedec25':'#75969f74',ex,eyeLine+.15,r,wire?1.62:round?2.55:hero?1.95:1.89);
              edge(magara?'#6b737d':kuramoto?'#563d2e':hero?'#625b50':'#171818',wire?.45:round?.86:hero?.57:.72);
            }
            // Metallic rim and a cool reflection, readable at field scale.
            if(hero&&!square)line('#f4db9c',.44,ex-r,eyeLine+.15,ex-r*.7,eyeLine-1.13,ex,eyeLine-1.66);
            line('#f1fffc',.68,ex-r*.59,eyeLine+.37,ex-r*.22,eyeLine-.93);
            oval('#ffe6aa',ex-r,eyeLine-.08,.29,.27);
          }
        }
        if(glasses&&!profile)line(magara?'#6b737d':square?'#17181d':hero?'#676051':'#302723',yosan?1:.62,shift-.95,1.8,shift,1.56,shift+.97,1.8);
        const nose=profile?8:shift*1.22, lip=profile?7.25:shift;
        if(boy)patch('#a26545b9',nose+.08,2.45,nose+side*.8+.68,4.55,nose-.36,4.9,nose-.92,4.59);
        else if(yosan){
          patch(skin[1],nose+.3,1.6,nose+side*.8+1.06,4.5,nose-.26,4.9,nose-1.04,4.5);
          if(!profile)line('#6a352654',.45,-3.8,-2.8,.1,-2.5,3.7,-2.8);
        }else patch(skin[1],nose+.28,1.6,nose+side*.8+.93,4.5,nose-.26,4.9,nose-.92,4.5);
        line(skin[3],boy?.39:.6,nose-.15,2.2,nose-.31,4.15);
        if((jami||recruit||judoka)&&!profile&&!attack){
          oval('#5b281f',lip,6.4,jami?3.2:2.5,jami?1.4:.9);
          line('#fff7d8',.91,lip-2.2,5.96,lip,6.38,lip+2.2,5.96);
        }
        else if((choice===4||kuramoto||mentor)&&!harsh&&!down&&!profile){
          line('#62251c',1.18,lip-2.52,5.91,lip-.6,6.8,lip+1.1,6.72,lip+2.41,5.76);
          line('#fff1d9',.58,lip-1.85,5.93,lip,6.36,lip+1.7,5.91);
        }
        else if(choice===1&&!profile&&!harsh&&!down)line('#7d422f',.65,lip-1.94,6.09,lip,6.55,lip+1.75,6.07);
        else if(boy&&!harsh)line('#7d422f',.61,lip-1.48,6.47,lip,6.27,lip+1.28,6.5);
        else line('#773727',.65,lip-1.85,6.25,lip,harsh?5.84:6.6,lip+1.2,6.23);
        line('#f8c59a',.58,lip-.8,7.35,lip+.48,7.39);
        if(artist||master){
          line(hair[0],master?2.2:1.22,lip-3,5.85,lip,5.1,lip+2.3,5.85);
          if(artist)line(hair[0],2.2,profile?2:-6,6,lip-2,9.45,lip+1,9.8,profile?8:6,6.8);
        }
        if(teacher&&!profile){
          line('#853b235e',.64,shift-1.8,4.8,shift-2.8,7);
          line('#853b235e',.64,shift+1.7,4.8,shift+2.8,7);
        }
        if(side<.45)oval(skin[1],7.3,2.5,1.2,2.4,.2);
      }
      if(back&&longHair){
        shape(grad(-10,-5,10,-4,hair[3],hair[1],hair[2],hair[0]),
          'M-8-3 Q-7 10-12 17 L-8 16 L-9 19 L-4 18 L-3 20 L5 18 L10 19 L9 16 L11 17 Q8 8 8-3Z',ink);
        line(hair[2],.86,-7,2,-7,11,-8,14);
      }
      hairDetail(profile,back||nod);
      if(english&&!back&&!nod){
        // Only the head drawing is mirrored. Keep the ink on his anatomical right.
        g.save();g.translate(profile?2.7:shift*.74,-3.8);
        g.scale((fx<-.01?-1:1)*(profile?.38:1-side*.49),1);
        patch('#233655',-3.65,-1.84,3.65,-1.84,3.65,1.84,-3.65,1.84);
        for(const [ink,cross,diagonal] of [['#f4e5cd',1.37,.78],['#b03232',.78,.32]]){
          g.lineCap='butt';
          for(const s of [-1,1])line(ink,diagonal,-3.55,-1.68*s,3.55,1.68*s);
          line(ink,cross,0,-1.84,0,1.84);line(ink,cross,-3.65,0,3.65,0);
        }
        g.restore();
        if(fx>-.78){
          g.save();g.translate(profile?2:shift+(fx<-.01?3.7:-4.25),6.05);
          if(fx<0)g.scale(1-side*.54,1);
          shape('#2b2027','M0-1.84 Q.9-1.3 0 .41 Q-.9-1.3 0-1.84 M-1.35 .4 C-2.35-.87-.7-1.36 0 .57 Q-1.07-.37-1.35 .4 M1.35 .4 C2.35-.87 .7-1.36 0 .57 Q1.07-.37 1.35 .4 M-.77 .31 H.77 V.72 H.25 L0 1.7 L-.25 .72 H-.77Z');
          g.restore();
        }
      }
      if(master){
        line(ivory,3.15,-8.2,-2.9,0,-2.2,8.2,-2.9);
        if(back||profile)for(const s of [-1,1])line(ivory,2,-shift,-3,s*3-shift,1,s*5-shift,7);
      }
      if(artist){
        g.beginPath();g.ellipse(0,-15,11.6,2.95,-.1,0,Math.PI*2);
        edge('#c47926aa',3.2);edge('#ffdb57',1.88);edge('#fffac5',.7);
      }
      if(back&&!nod&&!bald)line(hair[1],1.2,-3.2,7.7,-1.3,8.8,1.3,8.2,3.4,8.6);
      if(!nod&&(!back||side>.4)){
        const ear= -7.4+side*4.8;
        oval(skin[0],ear,2.7,1.84,2.74,-.3);
        oval(skin[2],ear,2.5,1.42,2.22,-.3);
        line(skin[1],.62,ear-1,2,ear+.2,1.7,ear,3.5);
        if(yosan)line(hair[1],1.7,profile?ear-1.1:-7.6,-.7,ear-1.36,.42,ear-.98,2.08);
        if(glasses&&!back){
          line(square?'#17181d':hero?'#6c6457':'#322a23',square?.97:.68,ear-.8,1.3,shift-(profile?2.4:5.4),1.65);
          if(hero&&!square)line('#efdaa3',.29,ear-.8,1.1,shift-(profile?2.4:5.4),1.37);
        }
      }
      if(longHair&&style%3===1){
        oval(hair[0],-9,2,3.3,4.2,.34);
        line('#c47861',1.2,-7.4,-.6,-8,2,-7,4.6);
      }
      g.restore();
    }

    function shoe(x,y,s,kick){
      const barefoot=training&&!kit;
      const sole=tracks||jersey?'#cebfa5':barefoot?skin[0]:'#090908';
      g.save();g.translate(x,y);
      const toe=fx+.15*s*fz;
      if(toe<0)g.scale(-1,1);
      g.rotate(kick*.44-.06);
      g.scale(.64+.52*Math.abs(toe),1);
      shape(sole,'M-5 1 L5 .1 L10 2 L10 4 L6 5 L1 5 L-2 4 L-5 4Z',ink,.64);
      const upper=barefoot?grad(-4,-3,8,5,skin[1],skin[3],skin[2],skin[1]):
        tracks||kit||jersey?grad(-4,-3,8,5,'#6f6860','#f0e7ce','#b8b3a5','#545554'):
        grad(0,-3,3,5,'#18120f','#42332b','#1a1718','#09090b');
      shape(upper,'M-4.6-2 L1-3 L4.7-.6 Q10 0 10 2.5 L7.4 3.3 L3 3.5 L-5 2Z',ink,.68);
      if(tracks||jersey)line(coat[1],1.4,-4,.5,1,1.4,4,0);
      if(!barefoot)line(tracks||jersey?ivory:'#b19471',.72,-2,-1.5,1,-1.8,4,.12,7,.45);
      else line(skin[1],.45,8,1.2,9,1.5);
      g.restore();
    }

    // A trouser leg with two oblique fold lines. The near and
    // far edges differ in value so a dark jacket stays legible against itself.
    function cloth(a,b,c,r1,r2,r3,colors,lit){
      const [x0,y0]=a,[x1,y1]=b,[x2,y2]=c;
      const angle=Math.atan2(x0-x2,y2-y0);
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const [deep,body,light,rim]=colors;
      const tone=grad(x1-dx*r2,y1-dy*r2,x1+dx*r2,y1+dy*r2,
        lit?light:body,lit?light:body,body,deep,deep);
      const x=dx*r1,y=dy*r1,u=dx*r2,v=dy*r2,w=dx*r3,z=dy*r3;
      points([x0-x,y0-y,x1-u,y1-v,x1-.96*u,y1-v+1.5,x2-w,y2-z,
        x2+w,y2+z,x1+u*.88,y1+v+1,x1+u,y1+v,x0+x,y0+y]);
      g.quadraticCurveTo(x0+dy*r1*1.7,y0-dx*r1*1.7,x0-x,y0-y);
      fill(tone,'#080a0e',.86);
      line(lit?rim:light,.75,x0-.78*x,y0-.78*y,x1-.96*u,y1-.96*v,x2-.83*w,y2-.83*z-1);
      patch(deep,x1-u*.7,y1-v*.7,x1+u*.94,y1+v*.94-2,x1+u*.8,y1+v*.8+.5,x1+u*.2,y1+v*.2-.2);
      line(light,.82,x1-u*.43,y1-v*.43+1,x1+.6*u,y1+.6*v+3);
      if(staffCoach){
        line(lit?rim:light,.92,x0-.6*x,y0-.6*y,x1-.6*u,y1-.6*v,x2-.55*w,y2-.55*z-1.4);
        patch('#00000068',x1-u*.4,y1-v*.4+3,x1+u*.8,y1+v*.8,x1+u*.3,y1+v*.3+5,x2,y2-7);
        line(light,.75,x2-.75*w,y2-.75*z-4,x2+.35*w,y2+.35*z-5);
      }else if(tracks){
        for(const off of [-.27,-.6])line(off===-.6?ivory:'#eedebbab',1.07,
          x0+off*x,y0+off*y,x1+off*u,y1+off*v,x2+off*w,y2+off*z-1.4);
      }else{
        patch('#00000055',x0,y0,x1+.5*u,y1+.5*v-1,x1,y1,x1-.17*u,y1-.17*v-7);
        line(deep,.88,x1+.18*u,y1+.18*v+4,x2+.24*w,y2+.24*z-3);
        line(light,.68,x2-.8*w,y2-.8*z-3,x2+.4*w,y2+.4*z-2);
        if(kendo||archer){
          line('#070a12',1.8,x0-.3*x,y0-.3*y,x1-.42*u,y1-.42*v,x2-.27*w,y2-.27*z);
          line(navy[2],.85,x0-.55*x,y0-.55*y,x1-.55*u,y1-.55*v,x2-.42*w,y2-.42*z);
        }
      }
      line(deep,.8,x2-.9*w,y2-.9*z-1.5,x2+.94*w,y2+.94*z-1.5);
    }

    // A guard reverses the forearm. Bend the fabric around the elbow
    // instead of connecting shoulder and wrist with a single cross section.
    function sleeve(start,end,r1,r2,lit,lower=false,fabric){
      const [x,y]=start, dx=end[0]-x, dy=end[1]-y;
      const length=Math.hypot(dx,dy);
      g.save();g.translate(x,y);g.rotate(Math.atan2(-dx,dy));
      const [deep,body,light,rim]=fabric||(basket||(archer||jersey)&&lower?skin:physics?denim:proof?cotton:coat);
      const s=dy>=0?-1:1;
      const tone=grad(r1*s,0,-r1*s,0,lit?light:body,lit?light:body,body,deep,body);
      g.beginPath();g.moveTo(-r1,0);
      g.bezierCurveTo(-r1,-r1*1.33,r1,-r1*1.33,r1,0);
      g.lineTo(r2*.95,length*.57);g.lineTo(r2,length);
      if(!lower)g.quadraticCurveTo(0,length+r2*1.7,-r2,length);
      else g.lineTo(-r2,length);
      g.lineTo(-r1*.88,length*.69);g.closePath();
      fill(tone,'#07080b',.68);
      if(jersey&&!lower){
        g.save();g.clip();
        if(sport==='rugby'){
          g.fillStyle=grad(-r1,0,r1,0,...yellow);
          g.fillRect(-r1,length*.11,r1*2,length*.42);
        }
        g.fillStyle=grad(-r1,0,r1,0,skin[2],skin[1],skin[0]);
        g.fillRect(-r1,length*.64,r1*2,length*.36+r2);
        g.restore();
      }else if(!lower){
        line(lit?rim:light,.74,s*r1*.86,.3*length,s*r1*.85,-1.2,s*r1*.37,-r1*.85);
        patch('#fff6d926',s*r1*.75,-1.7,-1,-r1*.75,r1*.53,-r1*.52,0,1.15);
        line(body,.75,s*r1*.92,length*.84,-s*r2*.65,length-1);
      }else{
        patch('#00000059',s*r1*.63,-1.5,-s*r1*.87,-.45,s*r1*.36,3.3);
        line(light,.65,-r1*.54,-1.8,r1*.27,-3.1,r1*.72,-1.2);
        line(deep,1,-r2*.83,length-2.6,r2*.76,length-2.6);
        line(lit?rim:light,.72,s*r1*.83,2,s*r2*.76,length-3.6);
      }
      if(stylish&&lower){
        line(burgundy[1],2.6,-r2*.94,length-1,r2*.94,length-1);
        for(const y of [length-4,length-7])stud(s*r2*.57,y,.81);
      }else if(staffCoach&&!stylish){
        const t=length*.63;
        line(rugby?'#cdb49b54':'#fff4d5b0',1.16,s*r1*.51,-1,s*r2*.44,t,s*r2*.57,length-.5);
        patch('#05040655',-r2*.87,t-1,r2*.82,t+1,r2*.85,t+3,0,t);
        line('#fff0d438',.73,-r2*.78,t+.6,r2*.31,t+3);
        if(lower)line(deep,1.94,-r2*.9,length-1,r2*.9,length-1);
      }else if(tracks){
        line('#ccc0a6',2,s*r1*.26,-1,s*r2*.27,length);
        line(piping,mentor?4.2:pool?2.4:1.19,s*r1*.65,-1,s*r2*.65,length);
        if(mentor)line(red[2],1.6,s*r1*.65,-1,s*r2*.65,length);
      }
      g.restore();
    }

    function foot(s){
      if(down)return {hip:[s*6,-57],bend:s<0?[-12,-32]:[25,-38],
        sole:s<0?[-10,-6]:[14,-15],lift:0,s};
      const stride=(climbing?19:13.4)*s*beat;
      const lift=Math.max(0,s*pass);
      const stepOut=boxing?(moving?-5:-15):attack&&!toss?11:training||guard||toss?(moving?4:8.2):teacher?2:1;
      const stance=(training||attack||guard?10:6.4)*(jami||judoka?1.22:1);
      const step=s===-1?drive*6:0;
      const sole=joint(s*stance,stride+s*stepOut+step,5.5+lift*(climbing?16:9.2));
      if(s===-1)sole[1]+=lunge;
      const hip=joint(s*(jami||judoka?7.5:5.9),-s*beat*1.15+s*twist*4,58-drop);
      hip[0]+=sway;
      if(chamber&&s===punchSide){
        // Lift the knee, then extend from it. The other sole stays planted.
        const thigh=(s<0?.48:0)*(1-chamber)+2*chamber-.24*snap;
        const calf=(s<0?.06:-.58)*(1-chamber)-.35*chamber+2.05*snap;
        const knee=joint(s*2,26*Math.sin(thigh),-26*Math.cos(thigh));
        const ankle=joint(s*2,26*Math.sin(calf),-26*Math.cos(calf));
        const bend=[hip[0]+knee[0],hip[1]+knee[1]];
        return {hip,bend,sole:[bend[0]+ankle[0],bend[1]+ankle[1]],lift:-1.8*snap,s};
      }
      const bend=joint(s*(stance+5.7)*.5,stride*.5+s*stepOut*.45+2.8+lift*7+(training||guard||attack?4:0)+step*.5+hipTurn*.63,
        32+lift*(climbing?11:3.5)-drop*.56);
      if(fall){
        sole[1]-=(18+s*3)*fall.tuck;
        bend[0]+=fx*16*fall.tuck;
        bend[1]-=11*fall.tuck;
      }
      if(s===-1)bend[1]+=lunge*.44;
      return {hip,bend,sole,lift,s};
    }
    function leg({hip,bend,sole,lift,s},lit){
      const loose=teacher||training;
      if(chamber&&s===punchSide){
        shoe(...sole,s,lift);
        sleeve(bend,sole,7.1,6.2,lit,true,teacher&&pants);
        sleeve(hip,bend,8,7.1,lit,false,teacher&&pants);
        return;
      }
      if(!down&&!fall)oval('#120d0b2b',sole[0]+1,sole[1]+5+lift*9.2,7.3,2.5);
      shoe(...sole,s,lift+(s===1?drive*.58:0));
      if(basket||jersey){
        if(jersey)line(skin[1],10,...hip,...bend);
        sleeve(bend,sole,4.9,3.9,lit,true);
        const sock=[sole[0]*.55+bend[0]*.45,sole[1]*.55+bend[1]*.45];
        line(cotton[2],7,...sole,...sock);
        const length=jersey? .62:.82;
        const hem=[hip[0]*(1-length)+bend[0]*length,hip[1]*(1-length)+bend[1]*length];
        cloth(hip,[(hip[0]+hem[0])/2,(hip[1]+hem[1])/2],hem,7.2,8.1,8.5,pants,lit);
        line(ivory,1.6,hem[0]-7.3,hem[1]-2,hem[0]+7.3,hem[1]-2);
        return;
      }
      const wide=kendo||archer;
      const end=[sole[0],sole[1]+(wide?2:training?-2.5:0)];
      cloth(hip,bend,end,stocky?9:loose?7.95:6.7,wide?8.5:stocky?8.1:loose?7.1:5.7,
        wide?10.8:stocky?6.85:loose?6.2:5.25,pants,lit);
    }

    // The pack and its webbing move with the shoulders. Its deep side
    // pocket reads in profile, the big front pocket when walking away.
    function rucksack(){
      g.save();
      g.translate(-16.3*fx,-73.8-3*fz+Math.abs(beat)*.68);
      g.rotate(beat*.024*fz-fx*.034);
      if(fx<0)g.scale(-1,1);
      g.scale(1-.40*side*side,1);
      g.transform(1,-side*.105,0,1,0,0);
      line('#07080d',2.5,-4,-18,-3,-22,3,-22,4,-18);
      line('#797765',.68,-4.6,-18,-3.4,-22,2,-22);
      const shell=grad(-13,-17,11,14,'#4e5359','#222631','#0a0c12','#252b32','#08090e');
      shape(shell,'M-15-4 Q-15-20-4-20 L5-20 Q14-19 15-9 L15 12 Q16 20 9 21 L-8 21 Q-15 21-15 15Z','#04060a',1.4);
      shape('#06070b8e','M-13-8 Q-6-22 7-16 L-6-12 L-11-5 L-9 16 L-14 16Z');
      line('#c3ad80',.85,-14.4,-7,-13,-13,-9,-18,-4,-19.5,2,-19.5);
      line('#69747b',.7,-13,-7,-11,-13,-8,-16,-3,-17,6,-17,10,-15);
      line('#03050b',2.1,-9,14,-10,-5,-9,-10,-6,-14,1,-16,7,-15,11,-11,12,-5,12,13);
      line('#65696b',.74,-10.5,-6,-9.9,-10.5,-7,-14,-2,-15.8,4,-16.3);
      line('#c7b9a0',1,-7.2,-14,-8.1,-11.4);
      line('#8c8e87',.74,-5.6,-14.6,-5.7,-11.8);
      const pocket=grad(-10,-1,7,19,'#434a51','#242935','#12141b','#0a0b11');
      if(side>.91){
        shape(pocket,'M-15-4 Q-19-2-18 13 Q-18 18-14 19 L-10 19 L-10-4Z',ink,1.1);
        line('#a3947a',.87,-17,9,-17,-1,-15,-4);
        shape(grad(-7,2,9,7,'#15171e','#2b303a','#10121b'),'M-7-.2 Q0 2 11-1 L11 15 Q4 19-7 16Z',ink);
        for(let v=-5;v<9;v+=3)line('#57585691',.65,v,4,v+1,14);
        line('#777264',.78,-6,0,1,1,10,-.8);
        line('#070810',3.3,-10,-7,13,-5);
        line('#44494d',1.4,-10,-7.6,13,-5.6);
        line('#ac9a78',2,3,-7,3,-4);
      }else{
        shape(pocket,'M-11 3 Q-9-2-2-2 L8-2 Q13-1 13 4 L14 14 Q14 19 7 19 L-6 19 Q-12 19-12 14Z','#06080e',1);
        line('#4c535b',1,-11,12,-10.5,3,-8,.4,-4,-.8,7,-.8,10,0);
        line('#04060b',2,-10,3,-3,2,11,2.6);
        line('#77818a',.59,-9,2,-4,1.5,9.8,1.8);
        line('#bbb19c',.89,8,2,7.2,5);
        shape('#ffffff0e','M-10 5 L4 5 10 7 1 6 -9 10 -3 7Z M-9 17 L2 14 -1 16 8 17Z');
        patch('#090b0f',-4,-11,3,-11,4,-6,-4,-6);
        line('#8b9292',1.04,-3,-9.6,2.6,-9.6);
        line('#55616c',.79,-2,-8,1,-8);
      }
      line('#47494b',.8,-12,19,-7,20,8,20,12,18);
      g.restore();
    }

    function shoulderStraps(){
      for(const sign of [-1,1]){
        if(sign*fx>.56)continue;
        const start=seam*.42+sign*(8.4-4*side),mid=seam*.72+sign*(8.9-5*side);
        const end=sign*(width-1.35)*(1-side*.39)-fx*2;
        line('#05070ce3',5.35,start-1.6*fx,-93.9,start,-91,mid,-83,mid-.5*sign,-74,end,-64);
        line('#272a30',3.74,start-1.6*fx,-94.4,start,-91,mid,-83,mid-.5*sign,-74,end,-64);
        line('#656971',1.64,start-.8,-93.8,start-.5,-91,mid-.6,-83,mid-1,-76);
        line('#b2a48e',.83,start-1.26,-94.3,start-1.2,-91,mid-1.18,-86);
        line('#06070b',3.8,mid-2.3,-76.4,mid+1.7,-76.4);
        line('#999588',.91,mid-2.3,-77.4,mid+1.7,-77.4);
        line('#565b60',.86,mid-2.3,-75.5,mid+1.7,-75.5);
        line('#0a0b10',2.15,mid-.4,-74,mid+sign*1.1,-68+beat);
      }
    }

    // Both long handles meet at the wrist. The heavier nylon body follows
    // a shorter arc than an empty hand and leaves the shoes clear.
    function satchel(){
      g.save();
      g.rotate(beat*fx*.11-fz*.032);
      g.scale(.826+side*.19,.956);
      const thread=shirt||style===5?'#b3aa95':'#737c86';
      const face=omura||sweater||(!hero&&style===0)?
        grad(-14,12,11,37,'#444751','#21242d','#11131b','#282b32','#080a0e'):
        grad(-14,12,11,37,'#344157','#182033','#11192a','#242d3a','#0a0e16');
      const loop=[-10,14,-7,3,-3,-.7,3,-.7,7,3,10,14];
      line('#0c1018',3.1,-13,13,-9,2,-4,-1,3,-1,9,3,12,15);
      line('#4c535a',1.8,-13,13,-9,2,-4,-1,3,-1,9,3,12,15);
      shape(face,'M-19 18 Q-19 12-14 12 L10 12 Q14 12 17 16 L19 32 Q18 37 13 37 L-12 36 Q-18 36-19 30Z','#060913',1.25);
      shape(grad(-18,13,-15,34,'#3e4450','#0c0e16','#1f2630','#04070e'),
        'M-18 15 L-14 18 L-13 35 Q-19 35-19 31 L-20 19Z',ink);
      line('#958979',.78,-19,29,-19,18,-18,15,-14,12.5,9,12.5);
      shape(face,'M-14 18 Q-13 15-9 15 L12 15 Q17 15 18 20 L19 32 Q19 37 13 37 L-10 37 Q-14 37-14 33Z','#070a10');
      line('#4e5b68',.77,-13,32,-13,19,-11,16,-7,15.8,13,16,16,18);
      line('#070a0f',1.4,-13,21,10,21,17,20);
      line('#566275',.67,-13,20,10,20,17,19);
      line('#dbceb5',.97,5,21,4.5,23.2);
      line('#0a0c11',3,-10,29,-10,16,-8.2,9,-6,3,-2,-.4,2,-.4,7,3,10,16,11,29);
      line(thread,1.95,...loop);
      for(const s of [-1,1]){
        line(thread,2.03,10*s,14,10.4*s,23,10.7*s,36);
        line('#fff0c985',.45,s*10-.62,14,s*10.4-.62,23,s*10.7-.62,35);
        line('#25272bab',.56,10.4*s-1,22,10.4*s+1,24,10.4*s-1,24,10.4*s+1,22);
      }
      line('#63717f',.65,-12,35,-6,36,13,36,17,34);
      shape('#d8ebf319','M-8 24 L4 26 -6 25 -8 30Z M3 32 L9 29 6 33 -2 33Z');
      oval('#030509',-15,19,1.6,1.6);edge('#b0ab9d',.68);
      line('#908574',.81,-15.2,20,-15.8,23);
      g.restore();
    }

    // The same grip point drives the whole tool, including its follow-through.
    // Painted wood, felt and woven straw catch light along different edges.
    function implement(){
      g.save();
      if(melee==='bag'){
        g.rotate(-1.58*fx*thrust+.48*fz*sweep);
        satchel();
      }else if(melee==='wipe'){
        g.rotate(eraser?eraserAngle:-.19*fx+1.12*sweep);
        if(eraser)g.scale(eraserSize,fx<0?-eraserSize:eraserSize);
        g.fillStyle=grad(0,-7,0,0,'#ffd98a','#ac6230');
        g.fillRect(-3,-7,21,6);
        shape(grad(0,-1,0,6,'#5eae95','#295762','#0e2c3b'),
          'M-4-1 L19-1 L18 6 L-3 6Z',ink);
        line('#eeddb9',1,-3,-6,16,-6);
        line('#142131',3.7,8,-7,8,4);
      }else{
        const broom=melee==='broom';
        const axis=turn+(broom ? -1.2*sweep : 0);
        const dx=Math.cos(axis)-.58*fz*(1-thrust);
        const dy=.52*Math.sin(axis)+(broom ? .52 : -.52)*(1-thrust);
        g.rotate(Math.atan2(dy,dx));
        g.scale(.7+.3*Math.abs(dx),1);
        if(broom){
          line(ink,5,-18,0,54,0);
          line('#b27a42',3.3,-18,0,54,0);
          line('#ffe5a1',1,-18,-.9,54,-.9);
          shape(grad(50,-5,78,8,'#644127','#daa153','#ffdf8e','#986439'),
            'M48-4 L59-8 L79-13 L81 11 L59 7 L48 4Z',ink);
          for(let i=-4;i<=4;i++)line(i%2?'#efc478':'#a87443',1.1,57,i*1.47,80-i%3,i*2.83);
          line('#85271d',4.6,54,-6,54,6);
          line('#ef864b',1.3,55,-6,55,6);
          line('#613d22',2,63,-9,63,8);
        }else{
          shape(grad(0,-4,0,4,'#fff2b3','#e9b761','#a4612b'),
            'M-7-4 H64 V4 H-7Z',ink,1.2);
          line('#ffedba',1.1,-6,3,63,3);
          for(let i=1;i<=15;i++)line(i%5?'#634024':'#a12717',i%5?.75:1.5,i*4,-3.6,i*4,i%5?-1.2:1.4);
        }
      }
      g.restore();
    }

    function hand(x,y,held=false,grip=false){
      g.save();g.translate(x,y);
      if(held)satchel();
      if(grip&&!boxing)implement();
      if(grip&&gesture&&melee==='slap'){
        g.scale(punchSide,1);g.rotate(-.23);
        oval(skin[0],0,-2,3.9,4);
        oval(skin[2],0,-2,3.5,3.6);
        for(let i=-1.5;i<2;i++){
          line(skin[1],2.1,i*1.68,-3,i*2,-10+i*i);
          line(skin[3],1.2,i*1.68,-3,i*2,-10+i*i);
        }
        line(skin[2],2.4,-2,-1,-5.3,-4);
      }else if(boxing&&!held) {
        const size=1.25+(grip?extend*(.12+.31*fz):0);
        g.scale(fx<0?-size:size,size);
        g.rotate(grip?extend*(fz*.53+.98):0);
        shape(grad(-1,-4,1,4,skin[3],skin[2],skin[1],skin[0]),
          'M-3.8-2 Q-4-4-2-4 H2 Q4-4 4-1 L3.5 2 Q2 4-2 3 L-4 1Z',skin[0],.78);
        for(let i=-2;i<=2;i+=2)line(skin[1],.55,i,-3.4,i,-1.4);
        line(skin[0],1.8,3,-1,2,1,-.2,1.4);
        line(skin[2],1.15,3,-1.3,2,.25,-.35,.85);
      }else if(kendo) {
        oval(navy[0],0,0,4.9,4.4);
        oval(navy[1],-.6,-.75,4.1,3.65);
        line(navy[3],.9,-3,-1.8,-1,-3,1,-3);
      }else if(staffCoach){
        if(x>0)g.scale(-1,1);
        shape(grad(-2,-4,1,5,'#efb179','#b16a42','#733e2b','#40241e'),
          'M-4 -2 Q-4 -5 -2 -4 Q0 -5 2 -4 L4 -2 Q6 1 3 3 Q2 5 -2 4 L-4 1Z','#41231c');
        for(let i=0;i<3;i++)line('#7b4228',.65,-2+i*1.5,-3,-2+i*1.5,-1);
        line('#ecaa71',1.8,3,-1,2,.5,-1,1);
        line('#5c2d1b',.84,3,1,.5,2,-1.6,1.8);
      }else{
        shape(grad(-3,-2,3,4,skin[3],skin[2],skin[1],skin[0]),
          'M-3.1-3 L1.6-3 L3-1 L3.4 2 L2 4 L-2 3.6 L-3.4 .2Z',skin[0]);
        line(skin[1],.73,1,-1,1.6,1.2,.5,1.7);
        line(skin[0],.53,-2,2.1,.6,2.45);
        if(hero&&!armed&&(attack||guard)&&!held&&!training)line('#ffefd0',2.1,-.4,0,fx*4.7-1,fz*2.3-2.8);
      }
      g.restore();
    }

    function jacket(){
      const w=width*(1-.26*side*side);
      const [dark,body,lit,edgeLight]=robe?wool:coat;
      const weave=grad(-w,-88,w,-80,lit,body,body,dark,body);
      g.beginPath();
      g.moveTo(-w-1,-49);
      g.lineTo(-w+.91,-61);g.lineTo(-w+.31,-65);g.lineTo(-w+.95,-69);
      g.lineTo(-w-1,-85);g.lineTo(-w-.1,-91);g.lineTo(-4,-96);
      g.lineTo(4,-96);g.lineTo(w+.1,-91);g.lineTo(w+1,-85);
      g.lineTo(w-.96,-67);g.lineTo(w-.24,-64);g.lineTo(w-.9,-61);g.lineTo(w+1.2,-50);
      g.quadraticCurveTo(2,-47,-w-1,-49);
      fill(weave,'#0b0d12',.91);
      if(sport==='rugby'){
        g.save();g.clip();
        g.fillStyle=grad(-w,0,w,0,...yellow);
        for(const y of [-86,-68])g.fillRect(-w-1,y,w*2+2,9);
        g.restore();
      }
      patch(dark,-w,-87,-w+4,-80,-w+5,-67,-w+2,-60);
      patch('#ffffff0e',-w+1,-91,-6,-94,5,-92,-w+6,-83,-w+6,-78);
      line(edgeLight,1.07,-w-.25,-86,-w,-90.4,-4,-95);
      patch('#0000003d',-w+1.7,-89,-2,-94,w-1,-89,w*.5,-88,-1,-90);
      patch('#cfd6d01b',-w+3,-79,-w*.3,-83,-w*.2,-84,-w+4,-85);
      line(lit,.74,-w+2.3,-69,-w+5,-80,-w+1.5,-87);
      if(!stylish){
        line(dark,1,-w+2,-64,-w+8,-62,w-.65,-66);
        patch('#00000044',w,-67,w-1,-59,w-7,-65,-w+4,-60);
      }
      patch(lit,-w+3,-53,-w+2,-61,-w+2.8,-66,-w+.8,-69);
      line('#00000045',.96,-w+1.7,-54,-1,-57,w-4,-54);
      line(lit,.8,-w+1,-63,-w+8,-60,1,-60);
      line(lit,.8,-w+.1,-51,-3,-50,w-.5,-51.6);
      line('#03060999',1,-w+1,-52,-3,-51,w-2,-52.2);
      const m=back?-seam:seam;
      const bright=teacher||training||visitor||clerk;
      if(!bright&&open&&(untidy||shirt||sweater)){
        patch(lining[2],-w,-49,w-1,-50,w-1,-46,1,-44,-w,-45.8);
        line(lining[0],.6,-w,-46,-1,-44,w,-46);
      }
      // A cloth collar sits in front of a shaded neck, below the jaw.
      oval('#0a0c116e',.9,-92.7,9.5,3.8);
      if(!staffCoach)patch(grad(-5,-97,6,-94,skin[1],skin[2],skin[0]),-4,-106,4,-106,5,-94,m,back?-94:-90,-5,-94);
      if(jersey){
        const trim=sport==='handball'?red[1]:ivory;
        line(trim,2.2,-6,-94,m,back?-92:-88,6,-94);
        if(sport!=='rugby'&&side<.88){
          if(back)line(trim,2.7,m-2,-81,m,-83,m,-71);
          else patch(trim,5,-86,9,-86,9,-82,7,-81,5,-82);
        }
      }else if(basket){
        line(ivory,2.2,-6,-94,m,back?-92:-88,6,-94);
        for(const s of [-1,1])line(ivory,1.7,s*(w-2),-90,s*(w-4),-79,s*(w-1),-55);
        if(side<.94)line(ivory,3.5,m-4,-81,m+4,-81,m-1.5,-68);
        patch(navy[1],-w,-58,w,-58,w+1,-49,-w-1,-49);
      }else if(training){
        if(robe){
          // The dark sleeveless hoi sits over the white cotton gi.
          patch(weave,-w,-63,w,-63,w+5,-43,1,-40,-w-5,-43);
          for(let i=-2;i<=2;i++)line(lit,.92,i*4,-61,i*6,-43);
          line(edgeLight,.95,-w-5,-43,1,-40,w+5,-43);
          if(!back)line(cotton[2],4,-6,-94,m,-82,6,-94);
        }
        if(back)line(coat[2],4.1,-6,-94,1,-93.5,6,-94);
        if(!back){
          line(dark,5.5,-4,-95,m+2,-81);
          line(lit,3.4,-4.4,-95,m+1.6,-81);
          line(dark,6.1,4,-95,m-7,-62);
          line(lit,3.8,4,-95,m-7,-62);
          if(shorinji){oval('#842a1b',w-5,-80,3.9,4);stud(w-5,-80,2.35);}
        }
        if(archer)patch(pants[1],-w,-64,w,-64,w+1,-49,-w-1,-49);
        const belt=hero?(kendo?'#869fa2':'#eae4cb'):'#141318';
        patch(belt,-w,-66,w,-66,w+.5,-59.5,-w-.5,-59.2);
        line(hero?'#53898b':'#726459',1.08,-w,-63,w,-63);
        if(!back||kendo){
          line(ink,5.8,m-3,-49,m,-63,m+5,-52);
          line(belt,3.8,m-3,-49,m,-63,m+5,-52);
          oval(belt,m,-61,3.2,3.6);
          if(judoka)line(brass,1.3,m+2.8,-53,m+5.7,-54);
        }
      }else if(lecture){
        line(cotton[2],2.3,-5,-95,m*.5,-92,5,-95);
        if(!back){
          const tip=english||kuramoto||suit?-69:-82;
          patch(cotton[2],-6,-94,m,tip,6,-94);
          line(lit,1.8,-8,-92,m,tip+1,8,-92);
          if(kuramoto){
            // The book sits inside the crook of his right elbow.
            g.save();g.translate(m-5*fz,-77);g.scale(1-.7*side,1);g.rotate(-.1);
            shape('#812a32','M-6-8H6V8H-6Z',ink);
            line('#f0dca7',1.5,-5,-7.5,5,-7.5);
            line(brass,.9,-2,-4,3,-4);
            line('#48191e',1,-4,-6,-4,8);
            g.restore();
          }else if(english||suit){
            if(suit){
              patch(magara?'#5c7691':'#9b4448',m*.7-2,-93,m*.7+2,-93,m*.7+.83,-90,m+1.66,tip-3,m,tip,m-1.66,tip-3,m*.7-.83,-90);
              line(magara?navy[2]:maroon[1],.85,m*.7-.82,-90,m*.7+.82,-90);
            }else line(plum[1],3,m*.7,-90,m,tip);
            for(const y of [-65,-58])stud(m,y,1.23);
          }else if(proof){
            line('#472b2a',2.7,m*.7,-91,m,tip);
            line('#ed3326',2.2,m+8*fz,-83,m+7*fz,-75);
            line('#fff1da',.76,m+8*fz,-82,m+7*fz,-79);
            line(lit,1.5,m+4*fz,-76,m+11*fz,-76);
          }else if(artist)line(canvas[2],1.28,m,-82,m,-74);
          else line(brass,1.5,w-9,-81,w-6,-81);
        }
      }else if(stylish){
        line(burgundy[1],4,-7,-94,0,-96,7,-94);
        if(!back){
          // Foreshorten the lapels, two button columns and pocket square together.
          g.save();g.translate(m,0);g.scale(1-.78*side,1);
          patch(burgundy[1],-9,-94,0,-70,9,-94);
          line(burgundy[2],1.5,-5,-91,0,-74,4,-91);
          for(const s of [-1,1]){
            patch(lit,6*s,-94,12*s,-90,9*s,-87,13*s,-86,0,-69);
            line(dark,.87,6*s,-94,12*s,-90,9*s,-87,13*s,-86,0,-69);
            for(const y of [-68,-61,-54])stud(5*s,y,1.28);
            line(dark,1.25,9*s,-60,15*s,-62);
          }
          patch(burgundy[1],9,-77,13,-80,15,-78,16,-76);
          line(dark,1.24,9,-76,16,-77);
          g.restore();
        }else line(dark,.88,-7,-93,0,-90,7,-93);
      }else if(teacher){
        if(staffCoach){
          line(dark,2.3,-w,-50,0,-49,w,-50);
          line('#fff4e542',.76,-w+1,-51,0,-50,w-1,-51);
          for(const s of [-1,1]){
            line(dark,1.9,s*(w-3),-70,s*(w-7),-57);
            line('#f7d9bd57',.72,s*(w-4),-70,s*(w-8),-57);
            line('#f2dcc530',.68,s*(w-3),-84,s*(w-4),-76,m,-72);
          }
          // Continue the collar onto the shoulders. Its shadow is deeper on
          // the side away from the light and the seam meets the turning zip.
          shape(grad(-12,-93,12,-96,lit,body,body,dark,body),
            'M-12 -90 Q-10 -96 -6 -98 L6 -98 Q10 -96 12 -90 L8 -87 L1 -90 L-6 -88Z');
          oval('#08040b52',1.1,-93.6,9.8,3.55);
          line(edgeLight,.91,-w+.6,-91,-10,-94,-8,-95.6);
          line('#fff1dd36',.89,-9,-93,-3,-90,m,-89,8,-92);
        }else{
          patch(coat[0],-w,-60,w,-60,w+.6,-49,-w-.2,-49);
          line(lit,1.2,-w,-58,w,-58);
          if(mentor||pool){
            for(const s of [-1,1]){
              line(piping,3.9,s*7,-92,s*w,-88);
              if(mentor)line(red[2],1.6,s*7,-92,s*w,-88);
            }
            if(pool)line(aqua,2.6,-w,-82,m*.6,-77,w,-82);
          }else{
            line(ivory,3.1,-w,-86,m*.6,-79,w,-86);
            line(soccer?ivory:'#eda456',.94,-w,-89,m*.6,-82,w,-89);
          }
        }
        if(!back){
          if(staffCoach)line(dark,2.4,fx*8.6,-94,m,-83,m,-51);
          line(edgeLight,1,staffCoach?fx*8.6:m,-93,m,-83,m,-53);
          if(whistle){
            line('#6c151c',1.7,-5,-95,m,-78,11,-88,5,-95);
            line('#e66e46',.76,-5,-95,m,-78,11,-88);
          }else{
            line('#211911',1.6,-5,-95,m,-74,5,-95);
            oval(ink,m,-74,3.3,3);
            stud(m,-74,2.5);
            line(brass,2.7,m,-74,m+5.1,-73);
          }
        }
        if(!staffCoach){
          line(coat[1],5.3,-6,-96,1,-94,6,-96);
          line(ivory,1.3,-6,-97,1,-95,6,-97);
        }
      }else if(clerk){
        patch(grad(-w,-70,w,-70,pine[2],pine[1],pine[0]),-w-2,-37,-w+3,-85,w-3,-85,w+1,-37);
        line(pine[1],2.5,-6,-83,-5,-95,5,-95,7,-83);
        line(brass,1.65,-w,-64,w,-64);
        if(!back)line(cotton[2],4,m-.8,-79,m+6,-79);
      }else if(visitor||passer){
        if(!back){
          patch(cotton[2],-5,-95,m,-73,5,-95);
          line(coat[2],1.4,-7,-94,m,-70,7,-94);
          if(visitor){
            patch('#b63c35',m-5,-90,m+5,-86,m+5,-90,m-5,-86);
            line('#802329',2,m,-88,m-.45,-80);
          }else if(!style)line(red[1],2.7,m,-92,m,-77);
          for(let i=0;i<3;i++)stud(m,-70+i*7,.92);
        }
      }else{
        const neck=grad(-6,-95,6,-95,lit,body,dark);
        shape(neck,'M-6.6-98 Q0-96 6.6-98 L6.8-92.4 Q0-90-6.5-92.5Z',dark);
        line('#e5e0d0',1.06,-6.3,-97.9,0,-97,6.2,-97.9);
        patch('#22130d42',-4.8,-97.6,4.8,-97.6,1,-94.9);
        if(!back){
          const gap=open?4.8-side*1.4:0;
          const join=shirt||sweater||schoolKnit||crestShirt?-73:-84;
          const offset=m-gap;
          line('#060709',1.58,m,-92,m,-49.4);
          line(lit,.72,m+.84,-91,m+.84,-50);
          if(open&&side<.97){
            patch(grad(m-gap,-92,m+gap,-82,lining[0],lining[2],lining[1]),offset,-95,
              Math.min(w,m+gap),-95,m+gap*.5,join-3,m,join,offset,join-5);
            if(schoolKnit||sweater){
              patch(cotton[2],offset,-95,m+gap,-95,m,-87);
              line(schoolKnit?navy[3]:plum[3],1,offset,-93,m,-85,m+gap,-93);
              line(lining[0],1.2,offset,-91,m,-83,m+gap,-91);
            }else{
              line('#e4e5dc',1.8,offset,-94,m,-90,m+gap,-94);
              if(crestShirt){
                const crest=g.canvas?.ownerDocument?.getElementById('crest');
                if(crest?.naturalWidth)g.drawImage(crest,m-2.8,-87,5.7,5.7);
                else oval(ink,m,-84,2.24,2.24);
              }else if(shirt){
                for(const i of [-2,0,2])line('#c8ebfe',.85,m+i,-90,m+i,-78+Math.abs(i));
              }
            }
            line(lit,1.2,offset,-95,offset,join-3,m,join);
          }
          if(Math.abs(fz)>.28){
            const pocket=m+(m>1.5?-6.5:6.5);
            line(ink,2.4,pocket-3,-81,pocket+3,-81.3);
            line(lit,.77,pocket-3,-82,pocket+3,-82.3);
            for(let i=0;i<5;i++){
              const by=-89+7.25*i;
              stud((open&&by<join?offset-1.1:m),by,(hero?1.49:1.27)-side*.16);
            }
          }
          stud(-4.8,-94.2,.95);
          if(graduate){
            // The rosette sits high on the left breast and follows the jacket.
            g.save();g.translate(m*.65+6.6,-83.5);
            patch('#a72a2c',-2,0,2,0,3,9,.2,7,-2.2,9);
            line('#ffdaae',.86,1,2,1.6,6.8);
            for(let i=0;i<8;i++)oval(i%2?'#ffe4b9':'#d29a74',2.6*Math.cos(i*.785),2.6*Math.sin(i*.785),1.4,1.6);
            oval('#881c20',0,0,2.8,2.62);
            oval('#e04038',-.45,-.5,1.97,1.79);
            oval('#ffc78d',-1,-1,.97,.6);
            g.restore();
          }
        }else{
          line(dark,1,-w+1,-87,0,-85,w-1,-87);
          line(lit,.64,-w+1,-88,0,-86,w-1,-88);
          line(dark,1,m,-85,m,-50);
          line(lit,.65,m-.76,-84,m-.76,-72);
          patch(dark,m,-60,m-2,-48,m+1,-48);
        }
      }
    }

    // The shinai fixes both hand positions, even while the feet turn.
    const handle=sword?joint(-2,(sword.z-10*sword.forward)*120/170,(sword.y-10*sword.up)*120/170):
      shinaiHeld?joint(-2,15,attack?82:68):null;
    // Offset the guard across the body. Seen from behind, the blade should
    // pass beside the head, underneath the overhead health bar.
    const bladeX=sword?sword.forward*fx+.28*fz:(attack ? .95 : .78)*fx+.5*fz;
    const bladeY=sword?sword.forward*.32*fz-sword.up:(attack ? .30 : .165)*fz-(attack ? .04 : .52);
    function shinai(){
      const [x,y]=handle;
      g.save();g.translate(x,y);g.rotate(Math.atan2(bladeY,bladeX));
      const factor=Math.hypot(bladeX,bladeY);
      const guard=17*factor+4,tip=75*factor;
      line(ink,5,-4,0,tip,0);
      line('#d9994f',3.6,-4,0,tip,0);
      line('#ffe59d',1.2,guard,-.7,tip,-.7);
      line(ivory,3.2,-4,0,guard,0);
      line('#592e15',3.6,guard,-5,guard,5);
      line('#df9056',1,guard-1,-4,guard-1,4);
      for(const at of [tip*.72,tip-1])line(ivory,2.2,at,-1.1,at,1.1);
      g.restore();
    }

    const palm=([x,y,z])=>joint(x*120/170,z*120/170,y*120/170);
    function sportsGear(){
      if(archer){
        const [x,y,z]=kit.left;
        const curve=yumi.map(([up,d])=>palm([x,y+up,z+d]));
        line('#f0dfb8',.94,...curve[0],...palm(kit.nock),...curve[curve.length-1]);
        line(ink,3.1,...curve.flat());
        line('#bb7944',1.5,...curve.flat());
        for(const i of [0,5,12]){
          const [x,y]=curve[i];
          line(ivory,2.6,x,y-2,x,y+2);
        }
      }else if(kit.ball){
        const [x,y]=palm(kit.ball);
        oval(grad(x-5,y-8,x+5,y+8,'#ffb759','#e77b2e','#a5481e','#532314'),x,y,8.6,8.6);
        edge(ink,1.1);
        line(ink,1.12,x-8,y+2,x+8,y-2);
        line(ink,1.12,x-2,y-8,x+2,y+8);
        for(const s of [-1,1])line(ink,.9,x+3*s,y-7,x+5*s,y,x+3*s,y+7);
      }
    }

    function diploma(wx,wy,s){
      g.save();g.translate(wx,wy);g.rotate(s*.43);
      g.fillStyle=grad(-2.8,0,2.8,0,'#170e1b','#6c3842','#321828','#180e19');
      g.fillRect(-2.9,-16,5.8,32);
      oval('#271929',0,-16,2.9,1.2);
      for(const y of [-15.3,-12.2,14.9])line(brass,1.16,-2.65,y,0,y+.52,2.65,y);
      line('#d18c60',.6,-1.96,-11,-1.96,12.7);
      g.restore();
    }

    // Construct the arm in body space before projection. Both bones are
    // 22 units long. The elbow stays down and slightly out, moving up into
    // line as the fist approaches full reach. The other hand guards the chin.
    function boxingArm(s){
      const attackSide=s===punchSide;
      const t=attackSide?extend:0;
      const sx=s*shoulder*chest, sf=reach+s*shoulder*twist, su=88-drop;
      const guard=reach+15-4*s*(1-drive)-(attackSide?4*load:2*drive);
      const dx=s*(10-t*(5-4*Math.abs(fz)))-sx;
      const df=(guard-sf)*(1-t)+43*t;
      const du=4+s*2+(2.5-s*2-brace*fz*14)*t;
      const out=s*.27, bend=(du-out*dx)/df;
      const offset=Math.sqrt(Math.max(0,22*22-(dx*dx+df*df+du*du)*.25)/(1+out*out+bend*bend));
      function point(l,f,u){
        const p=joint(sx+l,sf+f,su+u);
        p[0]+=sway;
        // Show the depth of a punch aimed at or away from the camera.
        p[1]+=fz*t*(.35+.24*brace)*f;
        return p;
      }
      return [point(0,0,0),point(dx*.5+out*offset,df*.5+bend*offset,du*.5-offset),point(dx,df,du)];
    }

    let knuckle;
    function arm(s){
      const held=s===1&&heldBag;
      const grip=(armed||boxing)&&s===leadHand;
      const extended=attack&&(training?s===-1:s===(heldBag?-1:near));
      let jointS=joint(s*shoulder,reach+s*beat*1.7,88.75-drop);
      jointS[0]+=sway;
      jointS[1]+=s*fx*2.45+(held?1:0);
      let wrist,elbow;
      if(fall){
        wrist=joint(s*(11+15*fall.tuck),15-34*fall.land,80-25*fall.tuck);
        elbow=joint(s*(width+6),4-12*fall.land,66);
      }else if(omura&&held){
        // Keep the heavy satchel beside his leg while the free arm lunges.
        wrist=joint(width+8,3-beat*5-5*drive,55-drop*.45);
        elbow=joint(width+7,reach*.5-6,70-drop*.65);
      }else if(press){
        wrist=palm([s*press.span,press.y,press.z]);
        elbow=joint(s*(width+5+14*press.load),5+19*press.drive,67+9*press.load+2*press.drive);
      }else if(tackle){
        wrist=joint(s*(14+6*tackle),24+35*tackle,89-14*tackle);
        elbow=joint(s*(width+9),14+26*tackle,73-10*tackle);
      }else if(boxing){
        [jointS,elbow,wrist]=boxingArm(s);
        if(gesture&&grip){elbow=palm(gesture.elbow);wrist=palm(gesture.wrist);}
        if(grip&&(attack||brace))knuckle={x:x+wrist[0]*height/120,y:y+wrist[1]*height/120};
      }else if(s===linked){
        // Project the neighbour's shoulder into this boy's local coordinates.
        const ratio=apparentHeight(friend)/height;
        wrist=[(friend.x-x)*120/height-s*13.8*ratio,(friend.y-y)*120/height-91.4*ratio+drop];
        elbow=[(jointS[0]+wrist[0])*.5,(jointS[1]+wrist[1])*.5-3];
      }else if(kuramoto&&s===-1){
        wrist=joint(-4,11,76-drop);
        elbow=joint(-width-3,5,65-drop);
      }else if(whistle&&s===1){
        wrist=[11,-87+drop];elbow=[21,-67];
      }else if(grip){
        const low=melee==='bag', wide=low||melee==='broom'||melee==='wipe';
        const cross=eraser?-s*11*thrust:wide?13*sweep:0;
        const forward=low?7:18, high=low?51:back?75:81;
        wrist=joint(s*(low?21:11)+cross,forward+(44-forward)*thrust,high+(88-high)*thrust+beat);
        if(eraser&&attack)knuckle={x:x+(wrist[0]+18*eraserSize*Math.cos(eraserAngle))*height/120,
          y:y+(wrist[1]+18*eraserSize*Math.sin(eraserAngle))*height/120};
        elbow=joint(s*(width+4)+cross*.52,5+20*thrust,67+17*thrust+beat);
      }else if(armed&&!held){
        wrist=joint(s*12,16-6*thrust,79+beat);
        elbow=joint(s*(width+3),4-7*thrust,67-beat);
      }else if(kit){
        wrist=palm(s===1?kit.left:kit.right);
        const high=kit.high;
        elbow=joint(s*(width+3),s<0&&archer?4-11*high:12+12*high,68+18*high);
      }else if(toss){
        wrist=palm(toss.free&&s<0?toss.free:[s*toss.span+(toss.shift||0),toss.y,toss.z]);
        elbow=joint(s*(width+4-3*toss.drive),6+21*toss.drive,(judoka?74:68)-12*toss.load+(judoka?-14:14)*toss.drive);
      }else if(training){
        const lift=shorinji?88:78;
        wrist=kendo?[handle[0]+(s<0?14*bladeX:0),handle[1]+(s<0?14*bladeY:0)]:
          joint(s*(shorinji?7.3:10),extended?42:shorinji?15-s*4:21-s*4,lift+s*2);
        elbow=sword?joint(s*(width+2),sword.z*.36,sword.y*.53+5):joint(s*(width+2.8),extended?24:6.5,extended?lift-3:68+beat);
        if(sword&&s<0)knuckle={x:x+wrist[0]*height/120,y:y+wrist[1]*height/120};
      }else if(extended){
        wrist=joint(s*11,44,91);
        elbow=joint(s*17,25,87);
      }else if(guard&&!held){
        const lead=heldBag||s===near;
        const high=(lead?82:78)+(back?-6.5:0);
        wrist=joint(s*(lead?8:13.8),lead?19:12,high+beat*s*1.9+breath*1.9);
        elbow=joint(s*(width+3.3),lead?6:1,66-s*beat);
      }else{
        const swing=-beat*s*(held?5:16);
        wrist=joint(s*(width+(held?6.74:2.6)),swing+(held?6:attack?-7:3),
          49-drop*.6+Math.abs(swing)*.4+(enemy?4:0));
        elbow=joint(s*(shoulder+2.45),-.65+swing*.54-(held?2:4),69-drop*.8);
        wrist[0]+=sway;elbow[0]+=sway;
      }
      const [sx,sy]=jointS, [ex,ey]=elbow, [wx,wy]=wrist;
      const a=Math.atan2(ex-wx,wy-ey),f=Math.sin(a),v=Math.cos(a);
      const cuff=[wx+f*2.5,wy-v*2.5];
      const lit=s===near||!back&&side<.2;
      sleeve(jointS,elbow,stocky?8.2:teacher?6.76:5.55,stocky?6.4:training?5.7:4.91,lit);
      sleeve(elbow,cuff,staffCoach?6.2:training?6.18:4.89,staffCoach?4.6:training?5.62:4.27,lit,true);
      if(!training&&open&&(shirt||sweater||schoolKnit||crestShirt))
        line(lining[2],2.8,wx-3.7*v+f*1.82,wy-3.7*f-v*1.82,wx+3.7*v+f*1.82,wy+3.7*f-v*1.82);
      if(shorinji&&s===near)line(ink,2.6,sx,sy,(sx+ex)*.5,(sy+ey)*.5);
      if(hero&&!training){
        line(coat[2],.92,wx-3.7*v+f*6.7,wy-3.7*f-v*6.7,wx+3.7*v+f*6.7,wy+3.7*f-v*6.7);
        stud(wx-1.67*v+f*4.3,wy-1.67*f-v*4.3,.8);
      }
      if(s===linked)line(skin[1],4.2,...cuff,wx,wy);
      else if(s===-linked)diploma(wx,wy,s);
      if(!shinaiHeld&&!kit)hand(wx,wy,held,grip);
      if(s===linked){
        for(let i=-1;i<=1;i++)line(skin[2],1.4,wx+i*1.86,wy+1,wx+i*1.86-s*.52,wy+4.6-i*i*.6);
      }else if(whistle&&s===1){
        line('#442919',3.7,wx-5,wy-5,wx,wy-3);
        line('#ffe1a1',2.1,wx-5,wy-5,wx,wy-3);
        stud(wx+1,wy-3.45,3.16);
        oval('#764327',wx+1,wy-3.45,1.16,1.01);
      }
      return wrist;
    }

    if(perched){
      // A 76cm desktop under a rigid torso. The knees project past its lip.
      const seat=120*.76/1.65;
      const lifting=!rugby&&(workout==='curl'||workout==='press');
      function dumbbell(x,y){
        const dx=7.8+1.5*fz,dy=3.2*fx;
        function plate(s){
          const u=x+s*dx,v=y+s*dy,r=4.2+side;
          oval('#0b1116',u-s*1.4,v,r+1,7.5);
          oval(grad(u,v-7,u,v+7,'#fbf6d3','#97b3c0','#364551','#a3b7bc'),u,v,r,6.9);
          oval('#22313b',u,v,r-.9,5.3);
          oval('#0c141b',u,v,3.2,3.7);
          oval('#dbe9eb',u,v,1.9,2.2);
        }
        plate(near);
        line('#182530',4,x-dx,y-dy,x+dx,y+dy);
        line('#c4d4d6',2,x-dx,y-dy,x+dx,y+dy);
        hand(x,y);
        plate(-near);
      }
      g.save();g.translate(0,49-seat);jacket();g.restore();
      for(const s of [-near,near]){
        const lit=s===near,hip=joint(s*8,0,seat+6),bend=joint(s*13,28,seat+6);
        const sole=joint(s*13,27,seat-23);
        shoe(...sole,s,.38);
        sleeve(bend,sole,7.1,6.2,lit,true,pants);
        sleeve(hip,bend,8,7.1,lit,false,pants);
        const shoulder=joint(s*(width-2),0,seat+40);
        let elbow,wrist;
        if(lifting&&workout==='press'){
          // Raise both elbows forward and out, then bring the weights overhead.
          const a=1.87*rep-.54,out=22*Math.cos(a),up=seat+40+22*Math.sin(a);
          elbow=joint(s*(width-2+.6*out),.8*out,up);
          wrist=joint(s*(width-3+.44*out),.8*out+10,up+22);
        }else{
          // Pivot the forearm around a tucked elbow.
          const a=1.78*rep-.59;
          elbow=joint(s*(width+3),4,seat+17);
          wrist=lifting?joint(s*(width+1),4+22*Math.cos(a),seat+17+22*Math.sin(a)):joint(s*11.4,23,seat+14);
        }
        sleeve(shoulder,elbow,stocky?8:6.8,5.7,lit);
        sleeve(elbow,wrist,5.7,4.5,lit,true);
        if(lifting)dumbbell(...wrist);
        else hand(...wrist);
      }
      g.translate(fx*1.8,-seat-59+.38*fz);
      head();
      g.restore();return;
    }
    if(pose==='sleep'){
      // The cached side desk supplies the chair, bent legs and books.
      const folds=grad(0,-58,8,-29,wool[2],wool[1],wool[0]);
      shape(folds,'M-11-28 Q-13-48 4-58 Q18-68 32-59 L32-49 L16-40 L11-27Z',ink);
      line(wool[3],1,-10,-40,-6,-49,4,-57,18,-62);
      line(wool[0],1,-5,-37,4,-48,13,-51);
      line(wool[2],1,-7,-35,3,-40,11,-48);
      sleeve([21,-55],[21,-37],7,5.6,true);
      sleeve([21,-37],[38,-46],5.7,4.4,true,true);
      hand(40,-46);
      g.save();g.translate(41,-60);g.rotate(.72);
      head();
      g.restore();
      oval('#36708f8c',48,-33,7.7,2.9);
      oval('#82e7fc',48,-34,6.3,2.1);
      shape('#82e7fc','M42-50 Q47-49 46-44 C45-41 48-40 46-38 Q42-37 44-44 Q45-48 42-50Z','#36708f');
      line('#e7feff',1,44,-40,44,-42);
      line('#e7feff',1,48,-35,52,-34);
      g.restore();
      return;
    }
    if(down){
      for(const s of [-1,1])leg(foot(s),s===1);
      if(visitor)shape(navy[1],'M-10-57 L10-57 L25-32 Q5-25-20-29Z',ink);
      jacket();
      if(pack)shoulderStraps();
      for(const s of [-1,1]){
        const elbow=[s*(width+13),-73],wrist=[s*(width+(s<0?6:17)),-56];
        sleeve([s*width,-89],elbow,stocky?8:6,5,s<0);
        sleeve(elbow,wrist,5,4,s<0,true);
        hand(...wrist);
      }
      g.translate(-2,-107);
      g.rotate(-.19);
      head();
      g.restore();
      return;
    }
    if(bow){
      // Kneel with the shins folded under the thighs. In a deep bow we
      // look down onto the back of the uniform and the crown of the head.
      if(fx<0)g.scale(-1,1);
      const span=Math.abs(fz),rump=-14*side;
      for(const s of [-1,1]){
        const hip=[rump+s*span*7,-21],knee=[7*side+s*span*8,-9];
        const ankle=[-35*side+s*span*6,-6];
        shoe(...ankle,s,.75);
        sleeve(ankle,knee,5.1,7.15,s===1);
        sleeve(hip,knee,9.3,7.25,s===1);
      }
      const left=rump-11-3*span,right=20*side+7+7*span;
      const shadow=grad(0,-35,0,-9,coat[2],coat[1],coat[0]);
      g.beginPath();g.moveTo(left+3,-12);
      g.quadraticCurveTo(left-5,-30,rump,-33);
      g.quadraticCurveTo(right-5,-39,right,-22);
      g.lineTo(right-2,-10);g.lineTo(rump,-14);g.closePath();
      fill(shadow,ink);
      line(coat[3],.8,left+2,-28,rump,-33,11*side,-32);
      line(coat[0],.85,rump,-31,11*side,-29,right-5,-24);
      line(coat[2],1.1,left+1,-16,rump,-18,2*side,-16);
      for(const s of [-1,1]){
        const handX=36*side+s*span*13;
        const elbow=[20*side+s*span*17,-8];
        sleeve([11*side+s*span*11,-25],elbow,6.4,4.8,s===1);
        sleeve(elbow,[handX-2,-5],5.3,4.1,s===1,true);
        hand(handX,-4);
      }
      g.translate(29*side,-11.4);
      g.rotate(side*1.37);
      head(true);
      g.restore();
      return;
    }

    // Facing right, the bag hangs on the far side. A swinging knee must
    // pass in front of the bag without changing which hand is carrying it.
    const farHandle=heldBag&&fx>.34;
    if(farHandle)arm(1);
    const legs=[foot(-1),foot(1)];
    const raised=teacher&&chamber&&fz>.24?legs.find(l=>l.s===punchSide):null;
    if(!bust){
      if(legs[0].sole[1]>legs[1].sole[1])legs.reverse();
      if(legs[0]!==raised)leg(legs[0],false);
      if(legs[1]!==raised)leg(legs[1],true);
      if(visitor){
        shape(grad(-15,-36,15,-36,navy[2],navy[1],navy[0]),
          'M-10-57 L10-57 L17-29 Q5-25-17-29Z',ink);
        for(let i=-2;i<=2;i++)line(navy[2],.9,i*4,-50,i*6+beat*1.5,-29);
      }
    }
    const hands=[];
    function heldGear(){
      if(kit)sportsGear();
      else if(shinaiHeld)shinai();
      else return;
      for(const h of hands)hand(...h);
    }
    const forward=training||whistle||kuramoto&&fz>.24||(guard||attack)&&fz>.4;
    const hideFist=back&&(boxing||press||kuramoto&&near===-1||guard&&(!heldBag||near!==1));
    // A fist aiming away passes behind the coat.
    if(!farHandle&&(!forward||back))hands.push(arm(-near));
    if((back&&training)||hideFist){
      hands.push(arm(near));
      heldGear();
    }
    g.save();
    g.translate(sway,drop);
    g.transform(1,twist*fz*.23,-fx*reach/38,1,-fx*reach*56/38,0);
    // Slip the handles over a shoulder before squaring up. Both hands
    // stay free for the one-two, including in the nonstandard knitwear.
    if(boxing&&carrying==='satchel'&&!heldBag){
      g.save();
      g.translate(15*fz-11*fx,-88);
      satchel();
      g.restore();
    }
    if(pack&&!back)rucksack();
    jacket();
    if(pack){
      if(back)rucksack();
      else shoulderStraps();
    }
    g.restore();
    if(raised&&!bust)leg(raised,true);
    if(!farHandle&&forward&&!back)hands.push(arm(-near));
    if(!hideFist&&(!back||!training))hands.push(arm(near));
    if(!back)heldGear();

    const stoop=student&&(style===1||style===2||style===5)?1.17:0;
    g.translate(sway+fx*(reach+1.25+stoop),-108+drop+.38*fz+stoop-fz*recoil*3);
    const tilt=boxing ? .12+.12*drive : staffCoach ? .02 : attack ? .2 : training||guard ? .09 : stoop*.045;
    g.rotate((hero?-.02:0)+beat*.024+fx*(tilt-.16*recoil));
    head();
    g.restore();
    if(toss||pose==='kick'&&melee==='kick'){
      const [u,v]=toss?palm([toss.free?toss.span:toss.shift||0,toss.y,toss.z]):legs.find(l=>l.s===punchSide).sole;
      return {x:x+u*height/120,y:y+v*height/120};
    }
    return knuckle;
  }

  window.JohokuPeople={draw,bagStyle,staffHead,englishFrames,apparentHeight,cartographer,practicePose,throwPose,pressPose,palmPose,shinaiPose,breakfall,yumi};
})();
