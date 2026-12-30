// All six errands share their room's walker. Only the loose props, timers and
// consequences of touching them live here, never a second copy of the player.
(() => {
  'use strict';
  const gold='#ffda88',mint='#96f0ca',red='#ff966f',paper='#fff2d3';
  const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const item=(kind,x,y,label)=>({kind,x,y,label});

  function props(year,name){
    switch(year){
      case 1:{
        const other=['小川','田中','鈴木','佐藤'].filter(n=>n!==name);
        return [item('form',870,353,name),item('form',511,206,other[0]),
          item('form',511,425,name),item('form',685,471,other[1]),
          item('form',130,235,name),item('form',130,383,other[2])];
      }
      case 2:return [item('tape',171,415,'録音Ａ'),item('tape',423,224,'録音Ｂ'),
        item('tape',763,312,'録音Ｃ'),item('chair',580,478,'委員長')];
      case 3:return [item('letter',130,353,'星印'),item('letter',870,353,'三角'),
        item('letter',511,235,'二重丸'),item('letter',511,471,'二本線')];
      // The roof of the senior wing overlaps the lower right of the pitch.
      case 4:return [item('gate',146,326,'１番改札'),item('gate',531,410,'２番改札'),
        item('gate',822,223,'３番改札')];
      case 5:{
        const {x,y}=JohokuHall.seating.board;
        return [item('ward',x,y,'糖')];
      }
      case 6:return [item('seat',246,235,'17番'),item('seat',776,471,'６番'),
        item('seat',776,235,'48番'),item('seat',246,471,'49番')];
    }
  }

  const tau=2*Math.PI,ink='#181318';
  function box(g,fill,x,y,w,h){g.fillStyle=fill;g.fillRect(x,y,w,h);}
  function path(g,...points){
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  }
  function line(g,stroke,w,...points){
    path(g,...points);g.strokeStyle=stroke;g.lineWidth=w;g.stroke();
  }
  function poly(g,fill,...points){path(g,...points);g.fillStyle=fill;g.fill();}
  function oval(g,fill,x,y,w,h){
    g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=fill;g.fill();
  }
  function glow(g,x,y,size,color){
    const aura=g.createRadialGradient(x,y,0,x,y,size);
    aura.addColorStop(0,color);aura.addColorStop(1,color.slice(0,7)+'00');
    oval(g,aura,x,y,size,size);
  }
  function caption(g,x,y,text,color=paper,left=-Infinity,right=Infinity){
    g.font='bold 17px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
    const w=Math.min(94,Math.ceil(g.measureText(text).width/2)+11);
    x=Math.max(left+w+4,Math.min(right-w-4,x));
    poly(g,'#140e0ddf',x-w,y-8,x-w+5,y-14,x+w-5,y-14,x+w,y-8,
      x+w,y+9,x+w-5,y+14,x-w+5,y+14,x-w,y+9);
    line(g,color,1,x-w+6,y+12,x+w-6,y+12);
    g.fillStyle=color;g.fillText(text,x,y,w*2-14);
  }

  function stationery(g,t){
    g.save();g.rotate(t.x<480 ? .1 : -.09);
    const form=t.kind==='form', w=form?15:22;
    const page=g.createLinearGradient(0,-31,0,1);
    page.addColorStop(0,'#fffde8');page.addColorStop(1,'#d4b382');
    box(g,'#322019a6',-w+1,-27,w*2+3,32);
    box(g,'#55361b',-w-1,-31,w*2+2,33);
    box(g,page,-w,-30,w*2,31);
    if(form){
      box(g,'#324062',-11,-26,16,3);
      for(let i=0;i<5;i++)box(g,'#948269',-11,-20+i*3.7,21-(i%2)*6,1);
      g.strokeStyle='#a53020';g.lineWidth=1.5;g.beginPath();g.arc(6,-8,4,0,tau);g.stroke();
      poly(g,'#fff8dd',7,1,15,-6,15,1);
    }else{
      line(g,'#957554',1.3,-22,0,0,-19,22,0);
      poly(g,'#fff6cf',-22,-30,0,-11,22,-30);
      line(g,'#9b6b47',1,-22,-30,0,-11,22,-30);
      oval(g,'#6d231e',0,-13,10,9);oval(g,'#b33826',0,-14,9,8);
      g.font='bold 14px sans-serif';g.fillStyle='#fff6db';
      g.fillText({'星印':'★','三角':'△','二重丸':'◎','二本線':'＝'}[t.label],0,-13);
    }
    g.restore();
  }

  function recording(g,md){
    const w=md?17:23;
    box(g,'#261d19',-w,-30,2*w,31);
    box(g,md?'#718293':'#60554a',-w+1,-29,2*w-2,27);
    box(g,md?'#1d354c':'#2a2828',-w+2,-26,2*w-4,24);
    box(g,'#e6d6ad',-w+4,-24,2*w-8,5);
    box(g,'#bf5629',-w+4,-23,w+3,1.5);
    for(const x of md?[0]:[-10,10]){
      const r=md?7:4.5;
      oval(g,'#ece0c3',x,-13,r,r);
      oval(g,md?'#79abc9':'#4b3928',x,-13,r-1.3,r-1.3);
      oval(g,'#15151a',x,-13,r*.3,r*.3);
    }
    if(!md)poly(g,'#70604a',-15,-2,-11,-7,11,-7,15,-2);
  }

  function cardboardGate(g){
    // Old uniform boxes from the shop serve as the two halves of each gate.
    const board=g.createLinearGradient(0,-44,0,0);
    board.addColorStop(0,'#f3ca8e');board.addColorStop(1,'#95572d');
    for(const x of [-54,31]){
      poly(g,'#38221c99',x,0,x+18,11,x+53,8,x+21,-14);
      box(g,'#43291b',x-1,-45,26,48);
      box(g,board,x,-43,24,44);
      poly(g,'#8b562d',x+24,2,x+35,-9,x+35,-53,x+24,-43);
      poly(g,'#f0cd8b',x,-43,x+12,-54,x+35,-54,x+24,-43);
      box(g,'#855637',x+10,-42,4,41);
      line(g,'#b89568',2,x+12,-43,x+22,-53);
      line(g,'#663716',1,x+1,-34,x+24,-34,x+35,-44);
      box(g,'#f7e7c3',x+3,-15,17,10);
      box(g,'#924d37',x+5,-13,13,2);box(g,'#8c6742',x+5,-9,7,1);
      box(g,ink,x+5,-30,14,12);box(g,'#b3d679',x+8,-27,8,5);
      box(g,'#413329',x+10,-49,14,3);
    }
    line(g,'#fff3cdba',3,-30,2,31,2);
    poly(g,'#fff3cdba',0,-22,12,-9,0,-13,-12,-9);
  }

  function drawItem(g,t,time,lit,hero,left,right){
    const {x,y,kind,label}=t;
    const pulse=Math.sin(5*time+x),color=lit?mint:gold;
    g.save();g.translate(x,y);
    if(kind==='seat'){
      const deskY=(y<353?-50:50)-24;
      if(lit){
        glow(g,27,deskY,81,'#fff87bc9');
        glow(g,0,-6,60,'#81ffbbbf');
      }
      line(g,'#301d16a0',5,0,0,27,deskY);
      line(g,color,2,0,0,27,deskY);
    }
    oval(g,'#180e0b6b',0,3,32,12);
    oval(g,lit?'#bffec9af':'#fdcc6823',0,0,34+pulse*2,14);
    g.strokeStyle=color;g.lineWidth=lit?3:1.4;g.stroke();
    if(kind==='ward'){
      g.font='bold 29px "Hiragino Mincho ProN",serif';
      g.strokeStyle='#61190d';g.lineWidth=5;g.strokeText('糖',0,1);
      g.fillStyle='#ffd19e';g.fillText('糖',0,1);
    }else if(kind==='seat'){
      caption(g,0,-16,label,color,left-x,right-x);
    }else{
      if(kind==='letter'||kind==='form')stationery(g,t);
      if(kind==='tape'||kind==='md')recording(g,kind==='md');
      if(kind==='chair'){
        JohokuPeople.draw(g,40,-3,{kind:'student',height:86,variant:4,dir:2.95,t:time,hasBag:false});
      }
      if(kind==='gate')cardboardGate(g);
      if(kind==='ticket'){
        box(g,'#311b0f',-27,-28,54,29);box(g,'#eebf75',-26,-27,52,26);
        JohokuLandmarks.stationPrint(g,0,-14,2);
        oval(g,ink,-26,-15,3,3);
      }
      const crowded=hero&&Math.abs(hero.x-x)<40&&hero.y-y>-25&&hero.y-y<69;
      if(x>=left&&x<=right)caption(g,0,crowded?30:kind==='gate'?-66:-51,label,paper,left-x,right-x);
    }
    g.restore();
  }

  function drawRunner(g,r,time){
    g.save();g.translate(r.x,0);
    g.setLineDash([11,9]);
    for(const x of [-32,32])line(g,'#fff7d88f',2,x,r.mid-126,x,r.mid+126);
    g.setLineDash([]);
    g.translate(0,r.y);
    oval(g,'#32191763',7,0,27,9);
    const y=r.sign>0?17:-124;
    line(g,'#853b21',6,-10,y,0,y+r.sign*10,10,y);
    line(g,'#ffe2af',2,-10,y,0,y+r.sign*10,10,y);
    JohokuPeople.draw(g,0,0,{kind:'student',height:76,dir:r.sign*Math.PI/2,
      moving:true,phase:time*16,t:time,variant:3,hasBag:false});
    caption(g,0,-93,'駅員',red);
    g.restore();
  }

  function signal(g,hero,phase,rest){
    const stop=phase>=3.5||rest, warning=phase>=2.5;
    const color=stop?red:warning?gold:mint;
    const left=phase>=3.5?4.75-phase:rest||3.5-phase;
    g.save();g.translate(hero.x,hero.y-115);
    caption(g,0,0,stop?'静座！':warning?'止まる準備':'移動自由',color);
    line(g,'#19110f',6,-39,16,39,16);
    line(g,color,3,-39,16,-39+78*Math.min(1,left/(stop?1.25:3.5)),16);
    g.restore();
  }

  function drawDefense(g,hero,pens,cast,time,range,ready){
    const hit=pens.some(p=>distance(hero,p)<=range);
    const color=!ready?'#f0ebe082':hit?mint:gold;
    g.save();
    g.beginPath();g.rect(0,156,960,388);g.clip();
    g.setLineDash([9,7]);g.strokeStyle=color;g.lineWidth=hit?3:2;
    g.beginPath();g.arc(hero.x,hero.y,range,0,tau);g.stroke();g.setLineDash([]);
    for(const p of pens){
      const a=Math.atan2(-p.dy,-p.dx);
      g.save();g.translate(p.x,p.y);g.rotate(a);
      line(g,'#9a100c74',6,-91,2,0,2);
      line(g,'#ff895a',2,-91,1,0,1);
      box(g,'#271916',-34,-6,48,13);box(g,'#c62619',-33,-5,46,10);
      box(g,'#ffae89',-33,-4,45,2);box(g,'#3f2115',6,-6,4,12);
      poly(g,'#2a1711',13,-6,27,0,13,7);
      poly(g,'#ffdeb2',13,-4,24,0,13,5);
      line(g,'#f2dad1',2,-31,-5,-27,-8,-15,-8);
      g.restore();
    }
    if(cast&&time-cast.born<.36){
      const t=(time-cast.born)/.36;
      g.globalAlpha=1-t;glow(g,cast.x,cast.y,range,'#fffdf2ac');
      g.strokeStyle='#fffce8';g.lineWidth=8-5*t;
      g.beginPath();g.arc(cast.x,cast.y,range*Math.sqrt(t),0,tau);g.stroke();
    }
    g.restore();
    if(hit&&ready)caption(g,hero.x+(hero.x<600?80:-80),hero.y-41,'今だ！',mint);
  }

  function guide(g,goals,x,w,y,h){
    if(!goals.length||goals.some(t=>t.x>x+18&&t.x<x+w-18&&t.y>y+18&&t.y<y+h-18))return;
    const origin={x:x+w/2,y:y+h/2};
    const nearest=goals.reduce((a,b)=>distance(a,origin)<distance(b,origin)?a:b);
    const dx=nearest.x-origin.x,dy=nearest.y-origin.y;
    const t=Math.min((w/2-24)/Math.abs(dx),(h/2-24)/Math.abs(dy));
    g.save();g.translate(origin.x+t*dx,origin.y+t*dy);g.rotate(Math.atan2(dy,dx));
    oval(g,'#191411dc',0,0,17,17);
    poly(g,gold,11,0,-8,-10,-4,0,-8,10);
    g.restore();
  }

  function create({year,name,onToast=()=>{},onSound=()=>{}}){
    name=name||'自分';
    const pieces=props(year,name),total=[0,3,4,4,3,3,4][year];
    let time=0, count=0, hero=null, nearby=null, flash=null;
    const complete=()=>count===total;
    function feedback(t,label,ok=true){
      flash={x:t.x,y:t.y,label,ok,born:time};
      onSound(ok?'stamp':'tap');
    }

    // Walk, give a full second of warning, then freeze. Being caught only
    // requires a short stop, even if a long tap took the pupil across the mat.
    const phase=()=>time%4.75;
    const quiet=()=>phase()>=3.5;
    const warning=()=>phase()>=2.5&&!quiet();
    let rest=0;
    function listen(dt){
      const last=(time-dt)%4.75;
      if(warning()&&last<2.5)onSound('tap');
      if(quiet()&&last<3.5)onSound('whistle');
      if(hero.moving&&phase()>3.65){
        if(!rest)onToast('足音が聞こえた！　少し立ち止まろう。',1.1);
        rest=.4;
      }
      if(!hero.moving)rest=Math.max(0,rest-dt);
      return quiet()||rest>0;
    }

    // Runners cross the two gaps, never a gate. The dropped ticket can be
    // recovered on the near side of the lane without redoing a punched gate.
    let ticket=null,safeUntil=0;
    function runners(){
      return [245,650].map((x,i)=>{
        const a=time*(i?1.82:1.53)+i*2.4;
        const mid=i?294:335;
        return {x,y:mid+108*Math.sin(a),mid,sign:Math.cos(a)>0?1:-1};
      });
    }
    function collision(){
      if(!count||ticket||time<safeUntil)return;
      const man=runners().find(r=>distance(r,hero)<34);
      if(!man)return;
      ticket=item('ticket',man.x-87,man.y,'落とした切符');
      onSound('foot');
      onToast('駅員「お客さん、切符！」　拾えば続きから。',1.5);
    }

    // The three red-pencil routes use the teacher's aisle and the centre aisle.
    const range=174;
    let pens=[],launch=null,cast=null;
    function wave(delay){
      launch=time+delay;
      const starts=[[-24,-177],[-373,0],[-24,174]];
      pens=[[0,1],[1,2],[0,2,1]][count].map(i=>{
        const [dx,dy]=starts[i];
        return {dx,dy,x:pieces[0].x+dx,y:pieces[0].y+dy};
      });
    }
    function defend(){
      if(launch===null){
        if(distance(hero,pieces[0])<50)wave(.4);
        return;
      }
      const left=Math.min(1,1-(time-launch)/(3.4-.18*count));
      if(left<=0){
        feedback(pieces[0],'訂正！',false);
        onToast('赤ペンが届いた！　この組だけもう一度。',1.5);
        wave(.8);
        return;
      }
      for(const p of pens){
        p.x=pieces[0].x+p.dx*left;p.y=pieces[0].y+p.dy*left;
      }
    }
    const ready=()=>!cast||time-cast.born>=.86;
    const inRange=p=>distance(hero,p)<=range;
    function act(cmd){
      if(cmd!=='area'||year!==5||launch===null||complete()||!ready())return false;
      cast={x:hero.x,y:hero.y,born:time};
      onSound('dust');
      const n=pens.length;
      pens=pens.filter(p=>!inRange(p));
      if(n===pens.length)onToast('まだ遠い！　足元の輪まで引きつけよう。',1.05);
      if(!pens.length){
        count++;
        feedback(pieces[0],'訂正お断り');
        if(!complete())wave(.57);
      }
      return true;
    }

    // The MiniDisc marks the centre of the four desk edges. Play only the
    // outstanding notes on a retry, once per beat, independent of draw rate.
    const md=item('md',511,353,'ＭＤ再生');
    let playing=false,started=false,beat=0,nextBeat=0;
    function replay(){
      playing=started=true;
      beat=count;
      nextBeat=time+.87;
      onSound('chairs',1);
    }
    function melody(){
      if(!started){
        if(distance(md,hero)<35)replay();
        return true;
      }
      if(playing){
        while(time>=nextBeat){
          if(++beat===total){playing=false;nextBeat=time+8;break;}
          nextBeat+=.87;
          onSound('chairs',1);
        }
      }else if(time>nextBeat)replay();
      return playing;
    }

    function accepts(t){
      if(year===1)return t.label===name;
      if(year===2)return count<3?t.kind==='tape':t.kind==='chair';
      if(year===4&&ticket)return t===ticket;
      if(year===5)return true;
      if(year===6&&!started)return t===md;
      return !playing&&t===pieces[count];
    }
    function available(){
      if(complete())return [];
      if(ticket)return [ticket];
      if(year===6&&!started)return [md];
      return pieces.filter(t=>!t.taken);
    }
    function touch(t){
      if(t===ticket){
        feedback(t,'回収');
        ticket=null;safeUntil=time+2.35;
      }else if(accepts(t)){
        t.taken=true;count++;
        feedback(t,['','回収','受取','返却','検札済','','着席'][year]);
        if(year===2&&count===3)onToast('３本そろった。委員長へ！',1.3);
        if(year===6)nextBeat=time+8;
      }else{
        feedback(t,'違う',false);
        const reasons=['','その紙は'+t.label+'の分だ。','委員長「録音、全部そろった？」',
          '封はそのまま。次は「'+pieces[count].label+'」だ。','駅員「順番にお願いします！」',
          '','音が違う。残りだけ、もう一度。'];
        onToast(reasons[year],1.25);
        if(year===6)replay();
      }
    }
    function step(dt,actor){
      if(complete())return;
      time+=dt;
      hero=actor;
      if(year===2&&listen(dt))return;
      if(year===4)collision();
      if(year===5){defend();return;}
      if(year===6&&melody())return;
      const t=available().find(p=>distance(p,actor)<(p.kind==='gate'||p.kind==='chair'?46:31));
      // Don't scold someone merely passing another envelope en route to theirs.
      if(!t){nearby=null;return;}
      if(t!==nearby&&(accepts(t)||!actor.moving)){
        nearby=t;touch(t);
      }
    }

    function objective(){
      if(complete())return '課題達成';
      switch(year){
        case 1:return '自分の入部届　'+count+' / 3';
        case 2:return (quiet()?'静座！　':warning()?'まもなく静座　':rest?'足を止める　':'移動自由　')+
          (count===3?'委員長へ':'録音 '+count+' / 3');
        case 3:return pieces[count].label+'の封筒　'+count+' / 4';
        case 4:return ticket?'切符を拾う':pieces[count].label+'へ　'+count+' / 3';
        case 5:return launch===null?'黒板の「糖」へ':'「糖」を守る　第'+(count+1)+'波 / 3';
        case 6:return !started?'中央のＭＤを再生':playing?'音を覚える　'+(beat+1)+' / 4':'光った順に歩く　'+count+' / 4';
      }
    }
    function hint(){
      if(complete())return '放課後を取り戻した';
      switch(year){
        case 1:return '「'+name+'」と書かれた紙に近づく';
        case 2:return quiet()||rest?'立ち止まって合図を待つ':'テープ３本を委員長に届ける　静座で止まる';
        case 3:return '封を切らず、指定された印へ';
        case 4:return ticket?'切符を拾えばそのまま再開':'走る駅員をよけて番号順に通る';
        case 5:return launch===null?'黒板前の文字に近づく':!ready()?'チョークを集めている…':
          pens.some(inRange)?'今だ！　範囲技で赤ペンを消す':'足元の輪まで引きつけて範囲技';
        case 6:return !started?'中央に立つと机が順に光る':playing?'光と座席番号を覚える':'忘れたらその場で待つと再生';
      }
    }

    function draw(g,cameraX=0,width=960,cameraY=0,height=600){
      if(complete())return;
      g.save();
      g.lineCap=g.lineJoin='round';
      g.textAlign='center';g.textBaseline='middle';
      if(year===4)for(const r of runners())drawRunner(g,r,time);
      if(year===5&&launch!==null)drawDefense(g,hero,pens,cast,time,range,ready());
      const all=available();
      for(const t of all)drawItem(g,t,time,playing&&pieces[beat]===t,hero,cameraX,cameraX+width);
      if(year===2&&hero)signal(g,hero,phase(),rest);
      if(flash&&time-flash.born<.75){
        const age=(time-flash.born)/.75;
        g.globalAlpha=1-age*age;
        caption(g,flash.x+(flash.x<480?67:-67),flash.y-30-43*age,flash.label,flash.ok?mint:red);
        g.globalAlpha=1;
      }
      const seeking=year===6&&started?[md]:all.filter(accepts);
      guide(g,seeking,cameraX,width,cameraY,height);
      g.restore();
    }
    return {step,act,draw,
      get done(){return complete();},
      get melodyStarted(){return started;},
      get objective(){return objective();},
      get hint(){return hint();},
      get frame(){
        return {runners:year===4?runners():[],pens,cast,range,time,
          ring:year===5&&launch!==null,ready:ready()};
      },
      get targets(){
        return available().map(t=>({...t,active:accepts(t),lit:playing&&pieces[beat]===t}));
      }
    };
  }

  globalThis.JohokuErrands={create,drawItem};
})();
