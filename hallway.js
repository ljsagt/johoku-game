// Corridor and quiet-room movement. Walking to a pin never counts as crossing a door.
(() => {
  'use strict';
  const {classrooms} = JohokuCampus;
  const room = label => classrooms.find(r=>r.label===label);
  // Each row follows the classroom letters, independent of the floor plan's drawing order.
  const surnames=[
    ['佐藤','鈴木','田中','斎藤','松田','中村'],
    ['山口','高橋','伊藤','渡辺','小林','野村'],
    ['山本','森田','加藤','山田','青木','近藤'],
    ['吉田','山崎','遠藤','橋本','前田','福田','石川','木村','坂本'],
    ['西田','松本','池田','今井','菊地','中島','清水','原田','西村'],
    ['竹内','内田','石井','小野','金子','藤田','村上','井口','和田']
  ];
  function duty(label){
    const group=typeof label==='string'&&room(label.split('　')[0]);
    return group?surnames[group.year-1][group.n-1]:'';
  }
  const senior=(door,year)=>door?.year>year&&door.tag!=='選抜クラス';
  const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
  const stride = 332;
  const wingName = wing => wing==='junior'?'中学棟':'高校棟';

  // Unroll each bend around the courtyard into one scrolling passage. On the second
  // side of the courtyard the order reverses. Keep the former G rooms unnumbered.
  function passage(first){
    const {floor,wing}=first;
    const same=classrooms.filter(r=>r.floor===floor&&r.wing===wing);
    const order=r=>{
      if(wing==='junior')return r.y>410?2000-r.x:r.x;
      if(floor===5)return r.y;
      const top=floor===4?361:floor===3?144:151;
      if(r.y<=top+7)return 1000+r.x;
      return r.x<600?1000-r.y:2000+r.y;
    };
    const sorted=same.sort((a,b)=>order(a)-order(b));
    const spare={wing,floor,label:'別室'};
    if(wing==='junior'&&floor===2)sorted.splice(3,0,spare);
    if(wing==='junior'&&floor===3)sorted.push(spare);
    if(wing==='senior'&&floor===2)sorted.unshift(spare);
    if(wing==='senior'&&floor===5)sorted.unshift({wing,floor,label:'ＰＣルーム',link:'computer'});
    sorted.unshift({wing,floor,label:'Ａ階段',link:'stairs'});
    sorted.push({wing,floor,label:'Ｂ階段',link:'stairs'});
    return sorted.map((door,i)=>({...door,x:i*stride,y:0}));
  }

  function landing(door,delta){
    const target=classrooms.find(r=>r.wing===door.wing&&r.floor===door.floor+delta);
    if(!target)return null;
    const entry=passage(target).find(d=>d.label===door.label);
    return {label:target.label,x:entry.x,y:119};
  }

  // The same steering is used on the polished floor of the empty classroom.
  function walker(actor, left, right, top, bottom, speed) {
    let goal=null;
    function go(x,y,action) {
      goal={x:clamp(x,left,right),y:clamp(y,top,bottom),action};
    }
    function stop(){goal=null;actor.moving=false;}
    function step(dt,{x,y,run}) {
      const length=speed*dt*(run?1.62:1);
      const lastX=actor.x,lastY=actor.y;
      let arrived;
      if(x||y) {
        goal=null;
        actor.x=clamp(lastX+x*length,left,right);
        actor.y=clamp(lastY+y*length,top,bottom);
      } else if(goal) {
        const dx=goal.x-lastX,dy=goal.y-lastY,d=Math.hypot(dx,dy);
        if(d<=length) {
          actor.x=goal.x;actor.y=goal.y;arrived=goal.action;goal=null;
        } else {
          actor.x+=dx*length/d;actor.y+=dy*length/d;
        }
      }
      const dx=actor.x-lastX,dy=actor.y-lastY;
      const distance=Math.hypot(dx,dy);
      actor.moving=distance>.001;
      if(actor.moving){actor.dir=Math.atan2(dy,dx);actor.phase+=distance*.052;}
      return arrived;
    }
    return {actor,go,stop,step,get goal(){return goal;}};
  }

  function create(label,position) {
    const anchor=room(label)||room('中1A組');
    const doors=passage(anchor),focus=doors.find(d=>d.label===anchor.label);
    const min=-stride*.46,max=doors.at(-1).x+stride*.46;
    const actor={x:focus.x,y:119,phase:0,dir:-Math.PI/2,moving:false};
    if(Number.isFinite(position?.x)&&Number.isFinite(position?.y)) {
      actor.x=clamp(position.x,min,max);
      actor.y=clamp(position.y,24,251);
    }
    const walk=walker(actor,min,max,0,251,250);
    const near=()=>doors.find(r=>(r.year||r.link)&&Math.abs(r.x-actor.x)<103);
    function approach(name, enter) {
      const door=doors.find(d=>(d.year||d.link)&&d.label===name);
      if(!door)return false;
      walk.go(door.x,enter?0:119,enter?door:undefined);
      return true;
    }
    function step(dt,input) {
      const arrived=walk.step(dt,input);
      // Glancing off the wall, crossing a marker horizontally and a plain floor
      // click never open a door. The player must walk *into* the threshold.
      if(arrived)return arrived;
      if(actor.y<10) {
        const door=near();
        if(input.y<0 && door && Math.abs(door.x-actor.x)<80)return door;
        if(!walk.goal?.action)actor.y=10;
      }
    }
    return {actor,doors,anchor,step,approach,stop:walk.stop,
      go(x,y){walk.go(x,Math.max(y,24));},
      get goal(){return walk.goal;}, get near(){return near();},
      get position(){return {label:anchor.label,x:actor.x,y:Math.max(actor.y,28)};}};
  }

  // When the desks are in use there are three long aisles connected at each end.
  // Both manual movement and tap navigation use the same two banks of seats.
  function study(label) {
    const actor={x:790,y:219,phase:0,dir:2.4,moving:false};
    const walk=walker(actor,76,884,170,528,205);
    const front=239, rear=502;
    const banks=[[140,380],[580,820]];
    const bankAt=x=>banks.find(([l,r])=>x>l&&x<r);
    const cross=y=>y<=front||y>=rear;
    const group=room(label), selected=group.tag==='選抜クラス';
    const desks=[];
    for(let row=0;row<4;row++){
      for(const [l] of banks){
        for(let col=0;col<3;col++){
          const i=desks.length;
          const slot=(i*13+group.n*5+group.year*7)%24;
          const occupied=slot<(selected?15:6);
          const reader=selected?[5,6,5,4,6][slot%5]:4+slot%4;
          desks.push({x:l+42+76*col,y:292+row*68,tile:occupied?reader:(i*3+row+group.n)%4});
        }
      }
    }
    const path=[];
    function next(){walk.go(...path.shift());}
    function stop(){path.length=0;walk.stop();}
    function go(x,y,action){
      stop();
      const bank=bankAt(x);
      if(!cross(y)&&bank)x=x<(bank[0]+bank[1])/2?bank[0]:bank[1];
      const ax=actor.x,ay=actor.y;
      if(cross(ay)&&cross(y)){
        if((ay<=front)!==(y<=front)){
          const via=[116,480,844].sort((a,b)=>Math.abs(a-ax)+Math.abs(a-x)-Math.abs(b-ax)-Math.abs(b-x))[0];
          path.push([via,ay],[via,y]);
        }
      }else if(cross(ay))path.push([x,ay]);
      else if(cross(y))path.push([ax,y]);
      else if(banks.some(([l,r])=>Math.min(ax,x)<=l&&Math.max(ax,x)>=r)){
        const via=ay+y<front+rear?front:rear;
        path.push([ax,via],[x,via]);
      }
      path.push([x,y,action]);
      next();
    }
    function step(dt,input){
      const {x,y}=actor;
      if(input.x||input.y)path.length=0;
      const action=walk.step(dt,input);
      if(!cross(actor.y)&&bankAt(actor.x)){
        if(cross(y))actor.y=y<=front?front:rear;
        else actor.x=x;
        actor.moving=x!==actor.x||y!==actor.y;
      }
      if(!walk.goal&&path.length)next();
      return action;
    }
    return {label,actor,desks,go,step,stop};
  }
  globalThis.JohokuHall={create,study,room,duty,senior,wingName,stride,landing};
})();
