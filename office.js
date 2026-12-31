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

  function create(){
    const actor={x:0,y:0,dir:-Math.PI/2,moving:false,phase:0};
    let inside=false,time=0,goal=0,heard=false,whistled=false,echoAt=0;
    let marked=false,answered=false,whispered=false,dripAt=1.18;
    const length=()=>inside?7:10;
    function stop(){goal=0;actor.moving=false;}
    function cross(entering){
      inside=entering;time=0;echoAt=0;heard=!entering;whispered=false;dripAt=1.18;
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
    return {actor,step,stop,go(dir){goal=dir;},enter(){if(!inside&&this.near)cross(true);},
      closeBook(){if(inside&&this.near)marked=true;},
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
  globalThis.JohokuOffice={create};
})();
