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
  const wingName = wing => ({junior:'中学棟',common:'共通棟',senior:'高校棟'})[wing];
  // The foyer and common wing have no numbered homerooms of their own.
  const floors=['junior','common','senior'].flatMap(wing=>
    Array.from({length:wing==='senior'?5:3},(_,i)=>
      classrooms.find(r=>r.wing===wing&&r.floor===i+1)||{wing,floor:i+1,label:wingName(wing)+(i+1)+'階'}));
  const floor=(wing,n)=>floors.find(r=>r.wing===wing&&r.floor===n);
  const address=label=>room(label)||floors.find(d=>d.label===label);
  const services={
    junior:{wing:'junior',floor:1,label:'中学棟の中庭'},
    senior:{wing:'senior',floor:1,label:'高校棟の中庭'},
    pool:{wing:'common',floor:1,label:'温水プール'},
    canteen:{wing:'common',floor:1,label:'食堂'},
    library:{wing:'common',floor:2,label:'図書館'},
    nurse:{wing:'common',floor:2,label:'保健室'},
    gym:{wing:'common',floor:3,label:'体育館'},
    counter:{wing:'common',floor:3,label:'売店'},
    computer:{wing:'senior',floor:5,label:'ＰＣルーム'}
  };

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
    for(const [link,entry] of Object.entries(services)){
      if(entry.wing===wing&&entry.floor===floor)sorted.unshift({...entry,link});
    }
    if(floor===1)sorted.splice(wing==='common'?1:0,0,{wing,floor,label:'玄関',link:'exit'});
    if(floor===2){
      if(wing!=='junior')sorted.push({wing,floor,label:'吹き抜け',link:'atrium'});
      if(wing!=='senior')sorted.push({wing,floor,label:wing==='junior'?'共通棟へ':'中学棟へ',link:'bridge'});
    }
    sorted.unshift({wing,floor,label:'Ａ階段',link:'stairs'});
    sorted.push({wing,floor,label:'Ｂ階段',link:'stairs'});
    return sorted.map((door,i)=>({...door,x:i*stride,y:0}));
  }

  function landing(door,delta){
    const target=floor(door.wing,door.floor+delta);
    if(!target)return null;
    const entry=passage(target).find(d=>d.label===door.label);
    return {label:target.label,x:entry.x,y:119};
  }

  function fromEntrance(wing,link='exit'){
    const start=floor(wing,link==='exit'?1:2);
    const entry=passage(start).find(d=>d.link===link);
    return create(start.label,{x:entry.x,y:119});
  }

  // Ask again after crossing each threshold. A change of course can never
  // leave an old destination waiting on another floor.
  function nextDoor(hall,target){
    const {wing,floor}=hall.anchor;
    const byLink=link=>hall.doors.find(d=>d.link===link);
    const same=target.wing===wing;
    const across=target.wing&&!same;
    const ground=['field','passage'].includes(target.spot);
    const viaSecond=across||ground&&floor>=2;
    const level=same?target.floor:viaSecond?2:1;
    if(level!==floor){
      const a=hall.doors[0],b=hall.doors.at(-1);
      return {door:hall.actor.x<b.x/2?a:b,delta:Math.sign(level-floor)};
    }
    if(same)return {door:hall.doors.find(d=>d.label===target.label)};
    if(!viaSecond)return {door:byLink('exit')};
    return {door:byLink(wing==='junior'||(wing==='common'&&target.wing==='junior')?'bridge':'atrium')};
  }

  // Signed distance from the current landing. Both the keyboard and a tap
  // move over the same flight. Reaching either end is the only floor change.
  function flight(door,saved=0){
    const up=!!landing(door,1),down=!!landing(door,-1);
    const limit=v=>clamp(v,down?-1:0,up?1:0);
    let offset=limit(saved),goal=null,velocity=0;
    function stop(){goal=null;velocity=0;}
    function go(to){goal=limit(to);}
    function step(dt,{x=0,y=0,run=false}){
      const input=Math.sign(-y||x);
      if(input)goal=null;
      const before=offset,sign=input||Math.sign((goal??offset)-offset);
      offset=limit(offset+sign*dt*(run?1.03:.58));
      if((before<0&&offset>=0)||(before>0&&offset<=0))offset=0;
      velocity=Math.sign(offset-before);
      if(Math.abs(offset)===1||offset===0&&(before!==0||goal===0))return offset;
    }
    return {door,up,down,stop,go,step,get goal(){return goal;},get offset(){return offset;},
      get velocity(){return velocity;}};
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
    const anchor=address(label)||room('中1A組');
    const doors=passage(anchor),focus=doors.find(d=>d.label===anchor.label)||doors[1];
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

  // Six files face the board. Drawing, tap routes and combat all use the
  // same five aisles, with enough room at both ends to change aisles.
  const front=214,rear=504;
  const columns=[78,238,398,562,722,882];
  // Half a 112-unit desktop plus one shoulder either side of the centre.
  const banks=columns.map(x=>[x-70,x+70]);
  const aisles=columns.slice(1).map((x,i)=>(x+columns[i])/2);
  const bankAt=x=>banks.find(([l,r])=>x>l&&x<r);
  const cross=y=>y<=front||y>=rear;

  function slide(a,x,y){
    a.x=clamp(a.x,76,884);a.y=clamp(a.y,170,528);
    const bank=!cross(a.y)&&bankAt(a.x);
    if(bank){
      if(cross(y))a.y=y<=front?front:rear;
      else a.x=x<=bank[0]?bank[0]:bank[1];
    }
  }
  // Free walking, taps, chasing an opponent and returning for chalk share the
  // same aisles. Re-evaluate the next corner when the target itself moves.
  function corner(a,target){
    let x=clamp(target.x,76,884),y=clamp(target.y,170,528);
    if(!cross(y))x=clamp(x,banks[0][1],banks.at(-1)[0]);
    const bank=bankAt(x);
    if(!cross(y)&&bank)x=x<(bank[0]+bank[1])/2?bank[0]:bank[1];
    const ax=a.x,ay=a.y;
    if(cross(ay)&&cross(y)){
      if((ay<=front)!==(y<=front)){
        const via=[...aisles].sort((u,v)=>Math.abs(u-ax)+Math.abs(u-x)-Math.abs(v-ax)-Math.abs(v-x))[0];
        return via!==ax?{x:via,y:ay}:{x:via,y};
      }
    }else if(cross(ay)){
      // Both walkers land on the exact waypoint. Even a rounding error on
      // the desk side of the boundary would block the next vertical step.
      if(x!==ax)return {x,y:ay};
    }else if(cross(y)){
      const edge=y<=front?front:rear;
      return {x:ax,y:edge};
    }else if(banks.some(([l,r])=>Math.min(ax,x)<=l&&Math.max(ax,x)>=r)){
      return {x:ax,y:ay+y<front+rear?front:rear};
    }
    return {x,y};
  }
  function study(label,floor='classroom') {
    const actor={x:802,y:211,phase:0,dir:2.4,moving:false};
    if(floor!=='classroom'){
      Object.assign(actor,{x:480,y:450,dir:-Math.PI/2});
      return {label,floor,desks:[],...walker(actor,65,895,161,544,240)};
    }
    const walk=walker(actor,76,884,170,528,240);
    const group=room(label), selected=group.tag==='選抜クラス';
    const desks=[];
    for(let row=0;row<6;row++){
      for(const x of columns){
        const i=desks.length;
        const slot=(i*13+group.n*5+group.year*7)%36;
        const occupied=slot<(selected?22:9);
        const reader=selected?[5,6,5,4,6][slot%5]:4+slot%4;
        desks.push({x,y:283+row*43,tile:occupied?reader:(i*3+row+group.n)%4});
      }
    }
    let goal=null;
    function stop(){goal=null;walk.stop();}
    function go(x,y,action){
      goal={x,y,action};
    }
    function step(dt,input){
      const {x,y}=actor;
      if(input.x||input.y)goal=null;
      if(goal){
        const to=corner(actor,goal);
        walk.go(to.x,to.y);
      }
      walk.step(dt,input);
      slide(actor,x,y);
      actor.moving=x!==actor.x||y!==actor.y;
      if(goal&&!walk.goal){
        const to=corner(actor,goal);
        if(to.x===actor.x&&to.y===actor.y){
          const action=goal.action;
          goal=null;
          return action;
        }
      }
    }
    return {label,floor,actor,desks,go,step,stop,corner,slide};
  }
  globalThis.JohokuHall={create,study,room,duty,senior,wingName,stride,landing,fromEntrance,flight,floor,address,services,nextDoor};
})();
