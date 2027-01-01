// The bend beside the gym staffroom is short enough to walk in real time.
// x is right, -y is away from the camera. Both renderers use metres here.
(() => {
  'use strict';
  const desks=[
    ['mentor',-2.25,-2],['pool',2.25,-2],
    ['soccer',-2.25,-4.25],['dojo',2.25,-4.25],
    ['kendo',-2.25,-6.5],['relay',2.25,-6.5],
    ['pe',-.92,-8.35],['turf',.92,-8.35]
  ].map(([coach,x,y])=>({coach,x,y,dir:y<-8?Math.PI/2:x<0?.36:Math.PI-.36}));

  // The side desks slide back when the roll call starts. The two at the
  // rear stay put. Renderers and hit testing share this exact floor.
  const floor={
    desk(a,rise=1){
      return a.y>-8&&rise?{...a,x:a.x+(Math.sign(a.x)*2.84-a.x)*rise}:a;
    },
    teacher(a,rise){
      if(a.coach!=='turf'||rise<=.2)return {...floor.desk(a,rise),pose:'perched'};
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
  globalThis.JohokuOffice={create,floor};
})();
