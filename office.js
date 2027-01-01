// The bend beside the gym staffroom is short enough to walk in real time.
// x is right, -y is away from the camera. Both renderers use metres here.
(() => {
  'use strict';
  const desks=[
    ['mentor',-2.25,-2],['pool',2.25,-2],
    ['soccer',-2.25,-4.25],['dojo',2.25,-4.25],
    ['kendo',-2.25,-6.5],
    ['turf',.92,-8.35]
  ].map(([coach,x,y])=>({coach,x,y,dir:y<-8?Math.PI/2:x<0?.36:Math.PI-.36}));

  // The side desks slide back when the roll call starts.
  // The coach's desk stays beside the aisle, in sight over the pupil's shoulder.
  const floor={
    desk(a,rise=1){
      return a.y>-8&&rise?{...a,x:a.x+(Math.sign(a.x)*2.84-a.x)*rise}:a;
    },
    teacher(a,rise,duelTime){
      if(a.coach!=='turf'||rise<=.2){
        const seat={...floor.desk(a,rise),pose:'perched'};
        if(duelTime!=null&&a.coach!=='turf'){
          const press=a.coach==='soccer'||a.coach==='pool';
          seat.workout=press?'press':'curl';
          seat.rep=.5-.5*Math.cos(duelTime*(press?2.8:3.7)+a.y+a.x*.48);
        }
        return seat;
      }
      const k=(rise-.2)/.8;
      return {...a,x:a.x+(.85-a.x)*k,y:a.y+(-6.84-a.y)*k,pose:'guard',moving:k<1,phase:2*Math.PI*k};
    },
    toOffice:a=>({x:(a.x-480)/100,y:(a.y-540)/50}),
    fromOffice:a=>({x:480+a.x*100,y:540+a.y*50}),
    slide(a){
      a.x=Math.min(680,Math.max(280,a.x));
      a.y=Math.min(540,Math.max(183,a.y));
    },
    lane(a,dir){
      const dx=Math.cos(dir),dy=Math.sin(dir);
      const x=dx>0?680-a.x:a.x-280,y=dy>0?540-a.y:a.y-183;
      return Math.min(Math.abs(dx)>1e-8?x/Math.abs(dx):Infinity,Math.abs(dy)>1e-8?y/Math.abs(dy):Infinity);
    }
  };

  // Both cameras bake the same 1440 x 360 indigo dojo cloth once.
  function banner(g){
    g.save();
    g.translate(-720,-180);
    const gold=g.createLinearGradient(0,0,0,27);
    for(const [at,c] of [[0,'#342118'],[.39,'#dfbb79'],[.58,'#946235'],[1,'#20190f']])gold.addColorStop(at,c);
    g.fillStyle=gold;g.fillRect(12,4,1416,20);
    for(const x of [19,1421]){
      g.beginPath();g.arc(x,15,14,0,Math.PI*2);g.fill();
    }
    const cloth=g.createLinearGradient(0,15,0,340);
    for(const [at,c] of [[0,'#090e1c'],[.17,'#1d3770'],[.52,'#13234f'],[.88,'#0f1a3a'],[1,'#060912']])cloth.addColorStop(at,c);
    g.fillStyle=cloth;g.fillRect(43,14,1354,299);
    for(let x=43;x<1397;x+=2){
      const hem=16+9*Math.sin(x*.017)+6*Math.cos(x*.036);
      g.fillRect(x,312,2,hem+5*Math.sin(x*7));
      if(x%17===0)g.fillRect(x,312,1,hem+16);
    }
    g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    const face='YuKyokasho,"游教科書体","Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif';
    function paint(word,x,y,size,tilt,scale){
      // WebKit can drop a word if fillText has to squeeze it to a maximum width.
      g.save();g.translate(x,y);g.transform(scale,tilt,-.09,1,0,0);g.translate(-x,-y);
      g.font='900 '+size+'px '+face;
      g.lineWidth=8;g.strokeStyle='#03081a';g.strokeText(word,x-2,y+5);
      g.lineWidth=4;g.strokeStyle='#fffbe9';g.strokeText(word,x,y);
      g.fillStyle='#fffbe9';g.fillText(word,x,y);
      g.restore();
    }
    paint('体',145,124,181,-.05,.86);
    // A passable 罒, three hesitant strokes below it, then a tangle of red paint.
    g.save();g.translate(227,57);g.rotate(-.07);
    g.strokeStyle='#ece4cc';g.lineCap='round';g.lineWidth=9;
    g.beginPath();
    for(const [x,y,dx,dy] of [[5,6,9,47],[6,8,102,4],[102,4,98,42],[9,46,99,41],[36,9,38,42],
      [68,7,66,43],[22,61,52,59],[4,77,59,75],[17,93,52,91],[84,58,87,106]]){
      g.moveTo(x,y);g.lineTo(dx,dy);
    }
    g.stroke();
    g.strokeStyle='#f14b30';g.lineWidth=10;
    g.beginPath();g.moveTo(-2,116);
    for(const [x,y] of [[104,30],[8,43],[107,98],[9,110],[76,28],[30,118],[108,55],[0,74],
      [93,102],[2,24],[107,79],[9,89],[99,38],[13,126],[110,87]]){
      g.lineTo(x,y);
    }
    g.stroke();g.restore();
    paint('ばつ',447,132,124,-.14,.9);
    paint('服従',732,123,187,.018,.86);
    paint('筋トレ',1155,123,187,-.029,.81);
    for(const [old,x,tilt] of [['着実',296,-.041],['自主',732,.018],['勤勉',1155,-.029]]){
      g.font='bold 86px "Hiragino Mincho ProN","Yu Mincho",serif';
      g.fillStyle='#d6d1b9';g.fillText(old,x,264,186);
      g.strokeStyle='#c83628';g.lineCap='round';
      for(const y of [252,272]){
        g.lineWidth=y===252?10:8;
        g.beginPath();g.moveTo(x-128,y+6);g.lineTo(x+119,y-8+tilt*75);g.stroke();
      }
    }
    // Scratches in the dry paint and shadows in the folds.
    g.save();g.transform(1,-.07,0,1,0,0);
    g.fillStyle='#09173788';
    for(let i=0;i<1270;i++){
      const x=86+(i*523)%1248;
      g.fillRect(x,36+x*.07+(i*i*7+i)%168,2+i%22,.6+i%4*.42);
    }
    g.restore();
    for(let x=43;x<1397;x+=2){
      const crease=.12*Math.sin(x*.048)+.055*Math.cos(x*.103)+.035*Math.sin(x*.22);
      g.fillStyle=crease<0?'#020314':'#7685a7';g.globalAlpha=Math.abs(crease);
      g.fillRect(x,14,2,299);
    }
    g.globalAlpha=.11;g.fillStyle='#040313';
    for(let y=18;y<314;y+=4)g.fillRect(43,y,1354,1);
    g.restore();
  }

  function create(){
    const actor={x:0,y:0,dir:-Math.PI/2,moving:false,phase:0};
    let inside=false,time=0,goal=0,heard=false,whistled=false,echoAt=0;
    let marked=false,answered=false,whispered=false,dripAt=1.18;
    let lastCall=false,rise=0;
    const length=()=>inside?7:10;
    function stop(){goal=0;actor.moving=false;}
    function cross(entering){
      inside=entering;rise=0;time=0;echoAt=0;heard=!entering;whispered=false;dripAt=1.18;
      stop();
      actor.x=0;actor.y=entering?0:-9.8;
      actor.dir=entering?-Math.PI/2:Math.PI/2;
    }
    function step(dt,x,y,sound){
      time+=dt;
      if(x||y)goal=0;
      else if(goal)y=goal;
      const edge=inside?1.1:.93,speed=dt*(inside?1.42:1.82);
      const left=actor.x,previous=actor.y;
      actor.x=Math.max(-edge,Math.min(edge,left+x*speed));
      actor.y=Math.max(-length(),Math.min(0,previous+y*speed));
      const dx=actor.x-left,dy=actor.y-previous;
      actor.moving=!!(dx||dy);
      if(actor.moving){
        actor.dir=Math.atan2(dy,dx);
        const foot=Math.floor(actor.phase/Math.PI);
        actor.phase+=Math.hypot(dx,dy)*4.9;
        if(Math.floor(actor.phase/Math.PI)!==foot)sound('foot');
        echoAt=time+.42;
      }else if(echoAt&&time>=echoAt){
        echoAt=0;sound('echo');
      }
      if(time>=dripAt){
        sound('drip');
        dripAt=time+3.7+.96*Math.sin(time*1.72);
      }
      if(inside&&lastCall&&actor.y<-.6){
        // Hold the furthest movement if the pupil hesitates or steps back.
        if(!rise)sound('scrape');
        const t=Math.min(1,(-actor.y-.6)/1.4);
        rise=Math.max(rise,t*t*(3-2*t));
      }
      if(!whispered&&actor.y<-(inside?5.72:3.3)){
        whispered=true;sound('breath');
      }
      if(marked&&inside&&!answered&&actor.y>-4.6){
        answered=true;sound('rattle');
      }
      if(!inside&&!whistled&&actor.y<-9.25){
        whistled=true;sound('distant');
      }
      if(!heard&&actor.y<-(inside?4.9:5.8)){
        heard=true;sound(inside?'scrape':'rattle');
      }
      if(y>0&&actor.y===0){
        stop();
        if(!inside)return 'exit';
        cross(false);
        return 'door';
      }
      if(actor.y===-length()&&goal<0)stop();
    }
    return {actor,step,stop,go(dir){goal=dir;},
      enter(final=false){
        if(inside||!this.near)return;
        cross(true);lastCall=final;
        if(lastCall)goal=-1;
      },
      get rise(){return rise;},
      closeBook(){if(inside&&this.near)marked=true;},
      get atDesks(){return inside&&actor.y<=-2;},
      get marked(){return marked;},
      // The shadow swells in the middle of the corridor. At arm's length
      // the wired glass is empty, until your name has been entered.
      get dread(){
        const d=inside?(-actor.y-3.1)/3:1-Math.abs(4.1+actor.y)/2.35;
        const u=Math.max(0,Math.min(1,d));
        return Math.max(marked?.84:0,u*u*(3-2*u));
      },
      get inside(){return inside;},get time(){return time;},get seats(){return inside?desks:[];},
      get near(){return actor.y<=.62-length();},get length(){return length();},get goal(){return goal;}};
  }
  globalThis.JohokuOffice={create,floor,banner};
})();
