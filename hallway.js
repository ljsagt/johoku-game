// Corridor and quiet-room movement. Walking to a pin never counts as crossing a door.
(() => {
  'use strict';
  const {classrooms} = JohokuCampus;
  // Festival plan pp. 14 and 20. Subject rooms share classroom dimensions
  // without changing any homeroom, duty roster or seniority check.
  const subjects=[
    {wing:'common',floor:4,label:'書道室',tag:'芸術',special:'ink',year:4,n:1},
    {wing:'common',floor:5,label:'美術室',tag:'高校',special:'studio',year:4,n:2},
    {wing:'common',floor:5,label:'中学美術室',tag:'中学',special:'studio',year:2,n:3},
    {wing:'senior',floor:5,label:'第1化学室',tag:'理科実験室',special:'lab',year:5,n:4}
  ];
  const room = label => classrooms.find(r=>r.label===label)||subjects.find(r=>r.label===label);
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
    return group&&!group.special?surnames[group.year-1][group.n-1]:'';
  }
  const senior=(door,year)=>door?.year>year&&!door.special&&door.tag!=='選抜クラス';
  const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
  // Hall coordinates run east/right and down the printed school map. Each
  // classroom spans 10 m. Its door is 3.35 m to the right inside that room.
  const scale=75, stride=10*scale, half=119;
  const inset=(d,depth=half)=>({x:d.x-d.dx*depth,y:d.y-d.dy*depth});
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const wingName = wing => ({junior:'中学棟',common:'共通棟',senior:'高校棟'})[wing];
  // The foyer and common wing have no numbered homerooms of their own.
  const floors=['junior','common','senior'].flatMap(wing=>
    Array.from({length:wing==='junior'?3:5},(_,i)=>
      classrooms.find(r=>r.wing===wing&&r.floor===i+1)||{wing,floor:i+1,label:wingName(wing)+(i+1)+'階'}));
  const floor=(wing,n)=>floors.find(r=>r.wing===wing&&r.floor===n);
  const address=label=>room(label)||floors.find(d=>d.label===label);
  // A separate passage, kept out of the original service-door order used by old saves.
  const staffroom={wing:'common',floor:2,label:'体育科教員室'};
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

  // Preserve the legacy traversal order so an old save on a 332-unit bay
  // still opens at the same room, stair or service on the folded plan.
  function entries(first){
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
    return sorted.map(d=>({...d}));
  }

  function passage(first){
    const {wing,floor}=first;
    const junior=wing==='junior',senior=wing==='senior';
    // The common wing is a single through-passage. The junior ground and
    // third floors are open to the left; only the second closes the loop.
    // Trim only the empty ends of the common passage. Room frontages keep
    // their metre coordinates and both stair shafts line up on all floors.
    const top=400,left=wing==='common'?115:0,right=senior?4250:junior?3750:1725;
    const bottom=top+(senior?5*stride+2*half:junior?2*stride:0);
    const loop=senior||junior&&floor===2;
    const layout={left,right,top,bottom,loop,half};
    const doors=entries(first);
    const place=(d,x,y,dx,dy)=>Object.assign(d,{x,y,dx,dy});
    const link=(id,...args)=>place(doors.find(d=>d.link===id),...args);
    const south=doors[0],north=doors.at(-1);
    const extra=(label,link,x,y,dx,dy)=>doors.splice(-1,0,place({wing,floor,label,link},x,y,dx,dy));
    const front=top-half,back=bottom+half,west=left-half,east=right+half;
    const jamb=stride/2-3.35*scale;
    if(junior){
      place(south,right-285,top+half,0,1);
      place(north,right-285,back,0,1);
      if(floor===1){
        link('exit',east,(top+bottom)/2,1,0);
        link('junior',1230,top+half,0,1);
      }
      if(floor===2)link('bridge',east,(top+bottom)/2,1,0);
      // The lower row on 3F also opens toward the north. Its rooms sit
      // between the two passages, just as in the festival plan (p. 23).
      for(const d of doors)if(!d.link){
        const lower=d.y>410||(!d.year&&floor===3);
        const col=d.year?(d.x-474)/92:lower?0:3;
        place(d,col*stride+jamb,lower?bottom-half:front,0,-1);
      }
    }else if(senior){
      place(south,left+half,bottom-650,1,0);
      place(north,left,front,0,-1);
      extra('Ｃ階段','stairs',right,front,0,-1);
      extra('Ｄ階段','stairs',right,back,0,1);
      if(floor===1){
        link('exit',1030,back,0,1);
        link('senior',1950,bottom-half,0,-1);
      }
      if(floor===2)link('atrium',west,top+300,-1,0);
      if(floor===3)extra('食堂','canteen',1360,back,0,1);
      if(floor===5)link('computer',right-half,bottom-1100,-1,0);
      // The map uses different-sized cells for adjacent grades. Resolve
      // the row or column first, then put every bay on the same metre grid.
      const row=doors.filter(d=>!d.link&&(d.y===undefined||floor!==5&&
        d.y===(floor===4&&d.year===5?361:d.year>=5?144:151)));
      row.sort((a,b)=>(a.x||0)-(b.x||0));
      const side=doors.filter(d=>!d.link&&!row.includes(d));
      const leftSide=side.filter(d=>d.x<600).sort((a,b)=>a.y-b.y);
      const rightSide=side.filter(d=>d.x>=600).sort((a,b)=>a.y-b.y);
      row.forEach((d,i)=>place(d,250+i*stride+jamb,front,0,-1));
      leftSide.forEach((d,i)=>place(d,west,top+half+(i+1)*stride-jamb,-1,0));
      rightSide.forEach((d,i)=>place(d,east,top+half+(i+(floor===5?3:0))*stride+jamb,1,0));
    }else{
      place(south,left+115,front,0,-1);
      place(north,right-115,front,0,-1);
      if(floor===1){
        link('exit',west,top,-1,0);
        link('pool',870,front,0,-1);
        link('canteen',1570,back,0,1);
      }else if(floor===2){
        link('bridge',west,top,-1,0);
        link('atrium',east,top,1,0);
        link('library',800,back,0,1);
        link('nurse',1660,back,0,1);
        // Pamphlet p.18. Right from the atrium, beside the training room.
        extra(staffroom.label,'office',1280,front,0,-1);
      }else if(floor===3){
        link('gym',825,front,0,-1);
        link('counter',1550,back,0,1);
      }
    }
    for(const d of subjects){
      if(d.wing!==wing||d.floor!==floor)continue;
      const lower=d.special==='lab'||d.label==='中学美術室';
      const x=senior?2140:lower?1180:700;
      doors.splice(-1,0,place({...d},x,lower?back:front,0,lower?1:-1));
    }
    return {doors,layout};
  }

  function landing(door,delta){
    const target=floor(door.wing,door.floor+delta);
    if(!target)return null;
    const entry=passage(target).doors.find(d=>d.label===door.label);
    return {label:target.label,...inset(entry)};
  }

  function fromEntrance(wing,link='exit'){
    const start=floor(wing,link==='exit'?1:2);
    const entry=passage(start).doors.find(d=>d.link===link);
    return create(start.label,inset(entry));
  }

  // The WebGL walls, fallback painting and touch targets are all measured
  // from the same centre lines. Wall normals point away from the corridor.
  function architecture({left,right,top,bottom,loop},doors){
    const slabs=[],walls=[];
    const x0=left-half,x1=right+half,y0=top-half,y1=bottom+half;
    const midX=(left+right)/2,midY=(top+bottom)/2;
    function wall(x,y,dx,dy,width,court=false){
      const openings=doors.filter(d=>d.dx===dx&&d.dy===dy&&
        (d.x-x)*dx+(d.y-y)*dy===0&&Math.hypot(d.x-x,d.y-y)<width/2);
      walls.push({x,y,dx,dy,width,court,doors:openings});
    }
    slabs.push({x:midX,y:top,w:x1-x0,d:2*half});
    wall(midX,y0,0,-1,x1-x0);
    wall(midX,y1,0,1,x1-x0);
    wall(x1,midY,1,0,y1-y0);
    if(loop||top===bottom)wall(x0,midY,-1,0,y1-y0);
    else for(const y of [top,bottom])wall(x0,y,-1,0,2*half);
    if(top!==bottom){
      const inner=(loop?left+half:x0),end=right-half;
      const length=bottom-top-2*half;
      slabs.push({x:midX,y:bottom,w:x1-x0,d:2*half});
      for(const x of loop?[left,right]:[right]){
        slabs.push({x,y:midY,w:2*half,d:length});
        const dx=x===left?1:-1;
        wall(x+dx*half,midY,dx,0,length,true);
      }
      wall((inner+end)/2,top+half,0,1,end-inner,true);
      wall((inner+end)/2,bottom-half,0,-1,end-inner,true);
    }
    return {slabs,walls};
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
      const stairs=hall.doors.filter(d=>d.link==='stairs');
      // The senior wing repeats the same loop and four shafts on each
      // floor. A closer stair can leave a much longer walk at the top.
      const goal=same&&wing==='senior'&&passage(target).doors.find(d=>d.label===target.label);
      const cost=d=>hall.distanceTo(inset(d))+(goal?hall.distanceTo(inset(goal),inset(d)):0);
      stairs.sort((a,b)=>cost(a)-cost(b));
      return {door:stairs[0],delta:Math.sign(level-floor)};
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

  // A floor is bounded by its walls with rectangles removed for desks or
  // a courtyard. A route can change direction only at a visible corner.
  // Floor, tap and combat all test the very same obstacle edges.
  function floorSpace(left,right,top,bottom,blocks,seats=false){
    const bounded=(x,y)=>x>=left&&x<=right&&y>=top&&y<=bottom;
    const blocked=(x,y)=>blocks.find(b=>x>b.l&&x<b.r&&y>b.t&&y<b.b);
    const walkable=(x,y)=>bounded(x,y)&&!blocked(x,y);
    function project(point){
      let x=clamp(point.x,left,right),y=clamp(point.y,top,bottom);
      const b=blocked(x,y);
      if(!b)return {x,y};
      // A seat is approached from its aisle. A courtyard tap instead
      // chooses the nearest side of the corridor, including the far side.
      const edges=seats?[]:[{x:b.l,y},{x:b.r,y}];
      edges.push({x,y:b.t},{x,y:b.b});
      return edges.filter(p=>bounded(p.x,p.y)).sort((a,b)=>distance(a,point)-distance(b,point))[0];
    }
    const clear=(a,b)=>!blocks.some(({l,r,t,b:bottom})=>{
      if(Math.max(a.x,b.x)<=l||Math.min(a.x,b.x)>=r||
         Math.max(a.y,b.y)<=t||Math.min(a.y,b.y)>=bottom)return false;
      if(a.x===b.x||a.y===b.y)return true;
      const x0=(l-a.x)/(b.x-a.x),x1=(r-a.x)/(b.x-a.x);
      const y0=(t-a.y)/(b.y-a.y),y1=(bottom-a.y)/(b.y-a.y);
      return Math.max(Math.min(x0,x1),Math.min(y0,y1))<Math.min(Math.max(x0,x1),Math.max(y0,y1));
    });
    const nodes=blocks.flatMap(({l,r,t,b})=>[{x:l,y:t},{x:r,y:t},{x:l,y:b},{x:r,y:b}])
      .filter(p=>walkable(p.x,p.y));
    const costs=nodes.map(a=>nodes.map(b=>clear(a,b)?distance(a,b):Infinity));
    for(let k=0;k<nodes.length;k++)for(let i=0;i<nodes.length;i++)for(let j=0;j<nodes.length;j++){
      costs[i][j]=Math.min(costs[i][j],costs[i][k]+costs[k][j]);
    }
    function route(a,target){
      const b=project(target);
      if(clear(a,b))return {next:b,length:distance(a,b)};
      const tail=nodes.map(n=>clear(n,b)?distance(n,b):Infinity);
      let length=Infinity,next;
      for(let i=0;i<nodes.length;i++){
        const n=nodes[i],step=distance(a,n);
        if(!step||!clear(a,n))continue;
        for(let j=0;j<nodes.length;j++){
          const total=step+costs[i][j]+tail[j];
          if(total<length){next=n;length=total;}
        }
      }
      return {next:next||b,length};
    }
    function slide(a,x,y){
      a.x=clamp(a.x,left,right);
      a.y=clamp(a.y,top,bottom);
      if(clear({x,y},a))return;
      // A long frame must not take a diagonal shortcut through the edge
      // of a desk. Stop the blocked component and keep sliding tangentially.
      for(const b of blocks){
        if(x>b.l&&x<b.r){
          if(y<=b.t&&a.y>b.t)a.y=b.t;
          if(y>=b.b&&a.y<b.b)a.y=b.b;
        }
        if(a.y>b.t&&a.y<b.b){
          if(x<=b.l&&a.x>b.l)a.x=b.l;
          if(x>=b.r&&a.x<b.r)a.x=b.r;
        }
      }
      if(!clear({x,y},a)){
        if(clear({x,y},{x,y:a.y}))a.x=x;
        else a.y=y;
      }
    }
    return {walkable,project,route,slide,corner:(a,b)=>route(a,b).next};
  }

  function walker(actor,space,speed){
    let goal=null;
    function go(x,y,action){goal={...space.project({x,y}),action};}
    function stop(){goal=null;actor.moving=false;}
    function step(dt,{x=0,y=0,run=false}){
      const length=speed*dt*(run?1.62:1);
      const lastX=actor.x,lastY=actor.y;
      if(x||y){
        goal=null;
        actor.x+=x*length;
        actor.y+=y*length;
      }else if(goal){
        const next=space.corner(actor,goal),d=distance(actor,next);
        if(d<=length){actor.x=next.x;actor.y=next.y;}
        else{
          actor.x+=(next.x-lastX)*length/d;
          actor.y+=(next.y-lastY)*length/d;
        }
      }
      space.slide(actor,lastX,lastY);
      const dx=actor.x-lastX,dy=actor.y-lastY;
      actor.moving=!!(dx||dy);
      if(actor.moving){actor.dir=Math.atan2(dy,dx);actor.phase+=Math.hypot(dx,dy)*.052;}
      if(goal&&actor.x===goal.x&&actor.y===goal.y){
        const {action}=goal;
        goal=null;
        return action;
      }
    }
    return {actor,go,stop,step,walkable:space.walkable,slide:space.slide,corner:space.corner,
      get goal(){return goal;}};
  }

  function create(label,position){
    const anchor=address(label)||room('中1A組');
    const {doors,layout}=passage(anchor);
    const {left,right,top,bottom,loop}=layout;
    const margin=half-21;
    const inner=top===bottom?[]:[{l:loop?left+margin:left-half,r:right-margin,t:top+margin,b:bottom-margin}];
    const space=floorSpace(left-margin,right+margin,top-margin,bottom+margin,inner);
    const active=doors.filter(d=>d.year||d.link);
    let focus=doors.find(d=>d.label===anchor.label)||active[1];
    let start;
    if(Number.isFinite(position?.x)&&Number.isFinite(position?.y)){
      if(position.y<=251){
        const legacy=entries(anchor);
        const saved=legacy[clamp(Math.round(position.x/332),0,legacy.length-1)];
        focus=doors.find(d=>d.label===saved.label)||focus;
        start=inset(focus,clamp(position.y,21,half*2-21));
      }else if(anchor.wing==='common'&&(position.x<left-margin||position.x>right+margin)){
        // Only the old ends fall outside today's floor. Their 230-unit
        // stair-to-entrance spans are now 115, including the old B stair.
        const x=position.x<left?left+position.x/2:right+(position.x-2250)/2;
        start=space.project({x,y:position.y});
      }else start=space.project(position);
    }
    const actor={...(start||inset(focus)),phase:0,dir:Math.atan2(focus.dy,focus.dx),moving:false};
    const walk=walker(actor,{...space,slide:slidePastPupils},340);
    function closest(p,width,depth){
      let best,dist=Infinity;
      for(const d of active){
        const dx=p.x-d.x,dy=p.y-d.y;
        const off=dx*d.dy-dy*d.dx,from=-(dx*d.dx+dy*d.dy);
        if(Math.abs(off)>width||from>depth||from< -60)continue;
        const size=Math.hypot(dx,dy);
        if(size<dist){best=d;dist=size;}
      }
      return best;
    }
    function approach(name,enter){
      const d=active.find(d=>d.label===name);
      if(!d)return false;
      const to=inset(d,enter?21:half);
      walk.go(to.x,to.y,enter?d:undefined);
      return true;
    }
    let untilChallenge=stride;
    function step(dt,input){
      // Keep the sprint shorter than a shoulder even on a slow frame.
      const steps=Math.max(1,Math.ceil(dt*40));
      const guided=input.guided||walk.goal?.action;
      if(guided)untilChallenge=Math.max(stride,untilChallenge);
      for(let i=0;i<steps;i++){
        movePupils(dt/steps);
        const {x,y}=actor;
        const arrived=walk.step(dt/steps,input);
        if(arrived)return arrived;
        if(!guided)untilChallenge-=Math.hypot(actor.x-x,actor.y-y);
      }
      // A sideways swipe along the frame is not a deliberate entry.
      const door=closest(actor,61,21);
      if(door&&(input.x||0)*door.dx+(input.y||0)*door.dy>.45)return door;
    }
    function onCorner(p){
      return top!==bottom&&(Math.abs(p.x-left)<=half||Math.abs(p.x-right)<=half)&&
        (Math.abs(p.y-top)<=half||Math.abs(p.y-bottom)<=half)||
        doors.some(d=>d.link==='stairs'&&distance(inset(d),p)<=half);
    }
    // The same pupils occupy the concrete in both renderers. Each walks
    // the length of a bay, turning at its ends instead of drifting in place.
    const gap=.68*scale;
    const peers=active.filter(d=>d.year||!['stairs','exit','bridge','atrium'].includes(d.link));
    const pupils=peers.map((d,i)=>{
      const side=(d.dx||i%2)?-1:1;
      const center=d.year?3.35*scale:0;
      const lane=inset(d,half+side*56);
      const point=u=>space.project({x:lane.x-d.dy*(center+u),y:lane.y+d.dx*(center+u)});
      const offset=(i*147+115)%230-115;
      let start=point(offset);
      if(distance(start,actor)<gap)start=point(offset>0?-146:146);
      return {...start,door:d,year:d.year||1+i%6,honors:d.tag==='選抜クラス',variant:i+1,phase:i,
        dir:Math.atan2(d.dx,-d.dy),moving:true,speed:182+i%4*9,
        ends:[point(304),point(-304)],way:i%2,dx:-d.dx*side,dy:-d.dy*side};
    });
    // Step across the line of approach, choosing the side with room.
    // Keep the tap destination while the two pupils are in contact.
    function giveWay(a){
      const dx=a.x-actor.x,dy=a.y-actor.y,d=Math.hypot(dx,dy)||1;
      const left=space.project({x:a.x-76*dy/d,y:a.y+76*dx/d});
      const right=space.project({x:a.x+76*dy/d,y:a.y-76*dx/d});
      a.aside=distance(left,actor)>distance(right,actor)?left:right;
    }
    function slidePastPupils(next,x,y){
      space.slide(next,x,y);
      for(const a of pupils)if(distance(next,a)<gap&&distance(next,a)<distance({x,y},a)){
        next.x=x;next.y=y;
        if(!a.aside)giveWay(a);
        break;
      }
    }
    function movePupils(dt,chasing=false){
      for(let i=pupils.length-1;i>=0;i--){
        const a=pupils[i];
        const target=a.aside||a.returning||a.ends[a.way];
        const offset=chasing&&!a.aside&&!a.returning?22:0;
        const goal=offset?{x:target.x+a.dx*offset,y:target.y+a.dy*offset}:target;
        const next=space.corner(a,goal),d=distance(a,next);
        const dir=Math.atan2(next.y-a.y,next.x-a.x);
        a.moving=false;
        if(a.turn>0&&!a.aside){
          a.dir+=Math.atan2(Math.sin(dir-a.dir),Math.cos(dir-a.dir))*Math.min(1,dt/a.turn);
          a.turn-=dt;
          continue;
        }
        const step=Math.min(d,dt*a.speed);
        const q=step===d?next:{x:a.x+step*Math.cos(dir),y:a.y+step*Math.sin(dir)};
        if(distance(q,actor)<gap&&distance(q,actor)<=distance(a,actor)){
          giveWay(a);
          continue;
        }
        a.x=q.x;a.y=q.y;a.dir=dir;a.phase+=step*.052;a.moving=step>0;
        if(a.x===goal.x&&a.y===goal.y){
          if(a.aside)a.aside=null;
          else if(a.returning)pupils.splice(i,1);
          else{a.way=1-a.way;a.turn=.16;}
        }
      }
    }
    function returnPupil(door,student){
      pupils.push({...student,moving:false,turn:.38,speed:194,returning:inset(door,21)});
    }
    // Roll at the next actual passer after a bay of free travel. A fight
    // leaves a longer clear stretch, even if the pupil doubles back.
    function challenge(year,random=Math.random){
      if(!actor.moving||untilChallenge>0||walk.goal?.action||onCorner(actor))return;
      const i=pupils.findIndex(a=>a.door?.year>=year&&!a.door.special&&!a.honors&&distance(a,actor)<1.8*scale);
      if(i<0)return;
      const pupil=pupils[i];
      untilChallenge=stride;
      if(random()>=(pupil.year>year?.36:.18))return;
      untilChallenge=2.5*stride;
      return pupils.splice(i,1)[0];
    }
    return {actor,doors,layout,...architecture(layout,doors),anchor,step,approach,stop:walk.stop,onCorner,
      pupils:()=>pupils,movePupils,returnPupil,slidePastPupils,challenge,
      walkable:space.walkable,slide:space.slide,corner:space.corner,
      pick:(x,y)=>closest({x,y},75,57),
      distanceTo:(to,from=actor)=>space.route(from,to).length,
      go(x,y){walk.go(x,y);},
      get goal(){return walk.goal;},get near(){return closest(actor,103,half*2);},
      get position(){return {label:anchor.label,x:actor.x,y:actor.y};}};
  }

  // Desks face the blackboard on the right. The gap between paired desks
  // is too small to walk through; change aisles at the front, centre or back.
  const seating={door:{x:158,y:568},threshold:{x:158,y:511},board:{x:872,y:353},exit:{x:158,y:526}};
  const serviceEntry={door:{x:802,y:148},exit:{x:802,y:173},start:{x:802,y:188,dir:Math.PI*.7}};
  const columns=[246,400,622,776],rows=[185,285,421,521];
  const blocks=rows.flatMap(y=>[0,2].map(i=>({l:columns[i]-68,r:columns[i+1]+68,t:y-36,b:y+36})));
  const classroom=floorSpace(76,884,170,528,blocks,true);
  function study(label,floor='classroom',door){
    const actor={x:seating.door.x,y:490,phase:0,dir:-Math.PI/4,moving:false};
    if(floor!=='classroom'){
      const activity=['judoMatch','kendoMatch','basketMatch','archeryMatch'].includes(floor)?floor.slice(0,-5):'';
      const entry=door||activity?serviceEntry:null;
      Object.assign(actor,entry?entry.start:{x:480,y:450,dir:-Math.PI/2});
      const sport=activity==='basket'||activity==='archery';
      const partner=activity?{x:520,y:337,variant:3,year:2,kind:'enemy',hasBag:false,pose:'guard',
        martial:sport?'':activity,sport:sport?activity:''}:null;
      const spot=partner&&{l:partner.x-42,r:partner.x+42,t:partner.y-25,b:partner.y+25};
      const blocks=spot?[spot]:[];
      return Object.assign(walker(actor,floorSpace(65,895,161,544,blocks),240),{
        label,floor,desks:[],door,entry,activity,partner,
        setPartner(standing){
          this.partner=standing?partner:null;
          blocks.length=0;
          if(this.partner)blocks.push(spot);
        }
      });
    }
    const group=room(label),selected=group.tag==='選抜クラス';
    // Both I groups share the same occupied desks as the boys move up a year.
    const classI=label==='高2I組'||label==='高3I組',layoutYear=classI?6:group.year;
    const desks=[];
    for(const y of rows)for(const x of columns){
      const i=desks.length,slot=(i*13+group.n*5+layoutYear*7)%16;
      const reader=selected?[5,6,5,4,6][slot%5]:4+slot%4;
      const desk={x,y,tile:slot<(selected?10:4)?reader:(i+group.n)%4};
      if(group.special)desk[group.special]=true;
      desks.push(desk);
    }
    const space=Object.assign(walker(actor,classroom,240),{label,floor,desks,seating,entry:seating});
    if(classI)recess(space,group.year);
    return space;
  }

  function recess(space,year){
    const boy=(id,name,variant)=>({id,name,variant,kind:'student',year,honors:true,hasBag:false,
      dir:0,moving:false,phase:0,pose:'idle'});
    const seated=(a,seat)=>{
      const {x,y}=space.desks[seat];
      return {...a,seat,x:x-12,y,pose:a.id==='hata'?'sleep':'sit'};
    };
    const asako=boy('asako','A子',4);
    const kuramitsu=seated(boy('kuramitsu','K光',5),1),tamura=seated(boy('tamura','T村',0),11);
    if(year===5){
      // Kuramoto's pupils stay at their desks. Only 高3I組 has a social break.
      space.readers=[seated(asako,12),seated(boy('chinri','チンリー',2),6),tamura,kuramitsu];
      return;
    }
    space.approachClassmate=a=>{
      if(a.seat!==undefined)space.go(a.x,a.y,a);
      else{
        const spots=[[-62,0],[62,0],[0,-44],[0,44]].map(([x,y])=>({x:a.x+x,y:a.y+y}))
          .filter(q=>space.walkable(q.x,q.y))
          .sort((u,v)=>distance(u,space.actor)-distance(v,space.actor));
        const near=spots[0];
        space.go(near.x,near.y,a);
      }
    };
    const tatsuya=boy('tatsuya','達也',1);
    const calls=['','ウフー','ウフフー','A子ー！','',''];
    const fuku={...boy('fukushima','F島',3),x:490,y:463,dir:.86,robe:true,martial:'shorinji'};
    space.classmates=[seated(boy('hata','畑',2),12),kuramitsu,tamura,asako,tatsuya,fuku];
    // Follow the same four aisles, one second apart. Cutting the corners
    // toward the runner's current position would take Tatsuya through the desks.
    let progress=45,time=0;
    function lap(a,d,hold){
      const side=386,end=118,half=side+end;
      const s=d%(2*half),u=s%half,forward=s<half;
      a.x=forward?125+Math.min(u,side):511-Math.min(u,side);
      a.y=forward?235+Math.max(0,u-side):353-Math.max(0,u-side);
      a.dir=(forward?0:Math.PI)+(u<side?0:Math.PI/2);
      a.phase=d*.052;
      a.moving=a.run=!hold;
    }
    space.moveClassmates=dt=>{
      time+=dt;
      const target=space.goal?.action,hold=target===asako||target===tatsuya;
      if(!hold)progress+=dt*165;
      lap(asako,progress+165,hold);
      lap(tatsuya,progress,hold);
      const beat=hold?0:Math.floor(time%calls.length);
      tatsuya.say=calls[beat];
      asako.say=beat===4?'しつこい！':'';
      const kick=time%2.4>=1.2,phase=time%1.2;
      fuku.pose=phase>.72?'guard':kick?'kick':'attack';
      fuku.swing=phase>.72?0:phase/.72;
      fuku.punchSide=time%4.8<2.4?1:-1;
      fuku.say=phase<.87?(kick?'力愛不二':'拳禅一如'):'';
    };
    space.moveClassmates(0);
  }
  globalThis.JohokuHall={create,study,seating,serviceEntry,room,duty,senior,wingName,stride,scale,inset,landing,fromEntrance,
    flight,floor,address,services,staffroom,passage,nextDoor,floorSpace,walker};
})();
