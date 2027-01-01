// Outdoor navigation uses the same units as the left-hand festival plan.
// Screen projection and artwork are handled separately, so routes survive a resize.
(() => {
  'use strict';
  const {buildings, office, outline,steps,atrium,tennis,basketball} = JohokuCampus.site;
  const unit=.29;
  const spots = [
    ['gate','正門',304,539],['senior','高校棟',311,403],['junior','中学棟',83,380],
    ['common','共通棟',209,397],['hall','講堂',330,452],['budo','柔道場',46,216],['kendo','剣道場',75,96],
    ['office','管理棟',262,470],['archery','弓道場',92,418],
    ['field','土のグラウンド',302,148],['passage','共通棟と高校棟の吹き抜け',266,254],
    ['clock','丸時計',281,413],['car','白いパジェロ',299,509],
    ['south','南門',76,61],['west','西門',421,205],['tennis','テニスコート',135,186],
    ['basketball','屋外バスケットコート',133,84]
  ].map(([id,name,x,y])=>({id,name,x,y}));
  const byId = Object.fromEntries(spots.map(spot=>[spot.id,spot]));
  const entrances=[byId.junior,byId.common,byId.senior,byId.budo];
  const distance = (a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const rectangle = ({x,y,w,h})=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  const car = {x:274,y:506,w:20,h:15,angle:-1.09};
  const corners = Object.entries(buildings).map(([key,b])=>[key==='arts'?'common':key,rectangle(b)]);
  corners.push(['office',office]);
  // Enter at the front of each canopy, between the same two posts we draw.
  const postDepth=1.931;
  const upper={
    common:{id:'common',name:'共通棟２階',x:atrium.x+postDepth/unit,y:byId.passage.y},
    senior:{id:'senior',name:'高校棟２階',x:atrium.x+atrium.w-postDepth/unit,y:byId.passage.y}
  };
  // Crossing a painted touchline is not leaving the school field. The
  // steps, however, start before the edge of the dirt rectangle.
  function onField({x,y}){
    const f=JohokuCampus.site.ground;
    return x>=f.x&&x<=f.x+f.w&&y>=f.y&&y<=f.y+f.h&&
      !(y>steps.y&&x>=steps.x-3&&x<=steps.x+steps.w+3);
  }
  // Combat coordinates describe a fixed patch of dirt. A different camera
  // changes the direction of a key press, never the reach of a tackle.
  const pitchToWorld=({x,y})=>({x:296.5*unit+(x-480)/72,y:151*unit+(y-332)/58});
  const worldToPitch=({x,y})=>({x:480+(x-296.5*unit)*72,y:332+(y-151*unit)*58});
  function fieldView(direction){
    function locate(a){
      return {...worldToPitch({x:a.x*unit,y:a.y*unit}),dir:a.dir,moving:a.moving,phase:a.phase};
    }
    function plan(actor){
      const {x,y}=pitchToWorld(actor);
      return {x:x/unit,y:y/unit};
    }
    return {
      locate,plan,
      direction(x,y){
        const step=direction(x,y);
        const dx=step.x*72,dy=step.y*58,d=Math.hypot(dx,dy)||1;
        return {x:dx/d,y:dy/d};
      },
      sync(a,actor){
        const p=plan(actor);
        if(!walkable(p.x,p.y))return false;
        Object.assign(a,p,{dir:actor.dir,moving:actor.moving,phase:actor.phase});
        return true;
      },
      near(a){
        const {x,y}=locate(a);
        return Math.hypot((x-480)/425,(y-332)/202)<1;
      }
    };
  }
  // A fight can follow the player all the way to the outside track. Step
  // across their path, then rejoin the moving drill, not its old position.
  function sidestep(group,id,actor,x,y,time,vertical=false){
    let step=group.aside?.[id];
    if(step?.time===time)return step.t?step:undefined;
    const rx=x-actor.x,ry=y-actor.y,gap=Math.hypot(rx,ry);
    const close=group.out&&gap<22&&onField(actor)&&onField({x,y});
    if(!step){
      if(!close)return;
      const across=[rx<0?-1:1,0],along=[0,ry<0?-1:1];
      const sideways=actor.moving?Math.abs(Math.sin(actor.dir))>.7:vertical;
      const [a,b]=sideways?[across,along]:[along,across];
      // Prefer a step perpendicular to the player. Try the opposite side
      // by the stairs and touchlines, but never cut across a whole lane.
      const side=[a,[-a[0],-a[1]],b,[-b[0],-b[1]]].find(([u,v])=>{
        if(rx*u+ry*v < -5)return false;
        const end={x:x+u*12,y:y+v*12};
        // Horizontal drills continue to move while the player waits.
        if(v&&end.y>steps.y&&x>steps.x-22&&x<steps.x+steps.w+22)return false;
        return onField(end)&&walkable(end.x,end.y);
      });
      if(!side)return;
      group.aside??={};
      step=group.aside[id]={side,time,t:0,x,y};
    }
    const dt=Math.max(0,time-step.time),goal=close?Math.min(1,(22-gap)/12):0;
    const t=Math.max(step.t-dt*.72,Math.min(step.t+dt,goal));
    const offset=12*t*t*(3-2*t);
    const next={x:x+step.side[0]*offset,y:y+step.side[1]*offset};
    const dx=next.x-step.x,dy=next.y-step.y;
    const moving=Math.hypot(dx,dy)>.0001,run=t>step.t;
    if(!t&&!close)delete group.aside[id];
    if(!t)return;
    const dir=moving?Math.atan2(dy,dx):Math.atan2(actor.y-next.y,actor.x-next.x);
    return Object.assign(step,next,{time,t,moving,run,dir,offset});
  }
  const onLanding=a=>a.x>=atrium.x&&a.x<=atrium.x+atrium.w&&a.y>=atrium.y&&a.y<=atrium.y+atrium.h;
  const onStairs=a=>a.x>=steps.x-3&&a.x<=steps.x+steps.w+3&&a.y>=steps.y-3&&a.y<=steps.y+steps.h+3;
  function sideDoor(a){
    if(onLanding(a)){
      if(a.x<=upper.common.x+7)return upper.common;
      if(a.x>=upper.senior.x-7)return upper.senior;
    }
  }
  // The two rails extend into the lips of the landing. Route around the
  // foot of the stairs, never diagonally through the side of a step.
  for(const edge of [steps.x-3,steps.x+steps.w+3]){
    corners.push(['passage',rectangle({x:edge-.5,y:steps.y+1,w:1,h:steps.h})]);
    const start=edge<steps.x?atrium.x:edge;
    corners.push(['passage',rectangle({x:start,y:atrium.y,w:steps.x-atrium.x-3,h:1})]);
  }
  // One placement for the meshes, tap targets and the routing graph.
  // Positions follow the map; object sizes, clearances and offsets are metres.
  const gate=byId.gate,clock=byId.clock;
  const fixtures={
    trees:[[269,425,6.5],[266,451,7],[265,478,5.7],[320,415,6],[320,434,5.5],
      [320,461,6],[320,483,6.3],[320,505,5],[277,530,7.6],[328,531,7],[156,224,6],
      [68,387,6.3],[135,354,6.9],[183,397,5.1],[247,453,5.3],[403,224,6.5],
      [25,221,6],[73,222,6.2],[99,439,5.3],[246,382,4.9],[286,379,5.2]],
    benches:[[275,424,Math.PI/2],[275,451,Math.PI/2],[316,435,Math.PI/2],[316,462,Math.PI/2],
      [320,487,-Math.PI/2],[174,395,0],[52,375,0],[147,250,Math.PI/2],[370,233,Math.PI]],
    boards:[[106,373,.052,'中学掲示板','junior'],[232,393,0,'生徒会から','common'],
      [289,393,0,'高校掲示板','senior'],[334,476,Math.PI*.42,'講堂の行事','hall'],
      [61,206,0,'柔道場掲示板','budo'],[67,119,-Math.PI/2,'剣道場掲示板','kendo']],
    signs:[[326,450,'講 堂  →','hall'],[90,414,'弓道場  →','archery'],[260,465,'←  管理棟','office']],
    doors:[],hedges:[],columns:[],
    clock:{x:clock.x-1.12/unit,y:clock.y},
    reception:{x:gate.x-3.77/unit,y:gate.y-3/unit},
    opening:3.2
  };
  // A canopy has two narrow outer posts and a free centre, including on 2F.
  function door(id,x,y,angle=0,width=5.2,level=0){
    fixtures.doors.push({id,x,y,angle,width,level,title:byId[id].name});
    for(const side of [-1,1]){
      const dx=side*(width/2+.24),dy=postDepth;
      fixtures.columns.push([x+(dx*Math.cos(angle)-dy*Math.sin(angle))/unit,
        y+(dx*Math.sin(angle)+dy*Math.cos(angle))/unit,.15,level?'passage':id,level]);
    }
  }
  for(const id of ['junior','common','senior','budo']){
    const y=buildings[id].y+buildings[id].h,x=byId[id].x;
    door(id,x,y);
    if(id!=='budo')for(const s of [-1,1])fixtures.hedges.push([x+s*4.24/unit,y+.74/unit,2.25,.95,0]);
  }
  door('kendo',buildings.budo.x+buildings.budo.w,byId.kendo.y,-Math.PI/2,4.5);
  door('hall',buildings.hall.x,byId.hall.y,Math.PI/2,6.27);
  door('archery',buildings.archery.x,byId.archery.y,Math.PI/2,3.4);
  const [[ox,oy],[px,py]]=office;
  door('office',(ox+px)/2,(oy+py)/2,Math.atan2(oy-py,ox-px));
  for(const s of [-1,1]){
    door(s<0?'common':'senior',s<0?atrium.x:atrium.x+atrium.w,byId.passage.y,s*Math.PI/2,3.41,3.41);
    fixtures.columns.push([steps.x+steps.w/2+s*(steps.w/2+.53/unit),steps.y+6.55/unit,.54,'passage']);
    fixtures.hedges.push([buildings.hall.x-.89/unit,byId.hall.y+s*6.6/unit,4.07,1.35,Math.PI/2]);
    fixtures.hedges.push([gate.x+s*8.18/unit,gate.y-1.4/unit,5.2,1.04,0]);
  }
  const fixedStart=corners.length;
  function obstacle(id,x,y,width,depth,angle=0){
    const c=Math.cos(angle)/unit,s=Math.sin(angle)/unit,w=width/2,h=depth/2;
    const poly=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>[x+a*c-b*s,y+a*s+b*c]);
    corners.push([id,poly,.31/unit]);
  }
  obstacle('car',car.x+car.w/2,car.y+car.h/2,2.04,4.82,car.angle);
  obstacle('clock',fixtures.clock.x,fixtures.clock.y,.38,.38);
  obstacle(null,fixtures.reception.x,fixtures.reception.y,.96,.17,.17);
  for(const [x,y] of fixtures.trees)obstacle(null,x,y,1.54,1.54);
  for(const [x,y,a] of fixtures.benches)obstacle(null,x,y,1.93,.53,a);
  for(const [x,y,a,,id] of fixtures.boards)obstacle(id,x,y,1.95,.37,a);
  for(const [x,y,,id] of fixtures.signs)obstacle(id,x,y,.43,.39,.091);
  for(const [x,y,d,id] of fixtures.columns)obstacle(id,x,y,d,d);
  for(const shape of fixtures.hedges)obstacle(null,...shape);
  // The same segments and gaps are used by the two renderers.
  const {x:bx,y:by,w:bw,h:bh,opening}=basketball;
  const rail=(bh-opening)/2;
  fixtures.mesh=[[bx,by,bw,0],[bx,by+bh,bw,0],[bx,by,0,bh],
    [bx+bw,by,0,rail],[bx+bw,by+bh-rail,0,rail]];
  fixtures.hoops=[];
  for(const dx of [.25,.75])for(const side of [-1,1]){
    const x=bx+bw*dx,y=by+bh/2+(bh/2-3)*side;
    fixtures.hoops.push([x,y,side]);
    obstacle(null,x,y,.31,.32);
  }
  for(const [x,y,w,h] of fixtures.mesh)obstacle(null,x+w/2,y+h/2,w*unit||.14,h*unit||.14);
  // The wall along the entrance turns the corner beside the archery range.
  // A tap here must not send the pupil across the school to the sports ground.
  const [cx,cy,cw,ch]=JohokuCampus.site.sideCourt;
  fixtures.courtWalls=[[cx,cy,cw,0],[cx+cw,cy,0,ch]];
  for(const [x,y,w,h] of fixtures.courtWalls)obstacle(null,x+w/2,y+h/2,w*unit||.36,h*unit||.36);
  for(const [x,y,w,h,level] of tennis)obstacle(level?null:'tennis',x+w/2,y+h/2,Math.min(w,h)*unit*.76+.62,.11,w>h?Math.PI/2:0);
  for(const side of [-1,1])obstacle('gate',gate.x+side*(fixtures.opening+25)/unit,gate.y+2.8/unit,50,6.2);
  // Each convex footprint is the intersection of the inward-facing half planes.
  function edges(vertices,margin) {
    return vertices.map(([x,y],i)=>{
      const [u,v]=vertices[(i+1)%vertices.length];
      const nx=y-v,ny=u-x;
      return {nx,ny,c:x*nx+y*ny+margin*Math.hypot(nx,ny)};
    });
  }
  const walls=corners.map(([id,poly,margin=3],i)=>{
    const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
    return {id,fixture:i>=fixedStart,edges:edges(poly,-margin),
      minX:Math.min(...xs)-2*margin,maxX:Math.max(...xs)+2*margin,
      minY:Math.min(...ys)-2*margin,maxY:Math.max(...ys)+2*margin};
  });
  const boundary=edges(outline,5);
  const inside=(edges,x,y)=>edges.every(e=>x*e.nx+y*e.ny>=e.c);
  // The southern street bends inwards. Only the area beyond BOTH street edges is out of bounds.
  const bend = boundary.splice(3,2).map(({nx,ny,c})=>({nx:-nx,ny:-ny,c:-c}));
  walls.push({edges:bend,minX:-Infinity,minY:-Infinity,maxX:Infinity,maxY:Infinity});
  const blocking=(x,y)=>walls.find(w=>x>=w.minX&&x<=w.maxX&&y>=w.minY&&y<=w.maxY&&inside(w.edges,x,y));
  const walkable=(x,y)=>inside(boundary,x,y)&&!blocking(x,y);
  function crossedEdge(a,b) {
    const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y);
    for (const wall of walls) {
      if(x0>wall.maxX||x1<wall.minX||y0>wall.maxY||y1<wall.minY)continue;
      let low=0,high=1,entry=wall.edges[0];
      for (const edge of wall.edges) {
        const {nx,ny,c}=edge;
        const u=a.x*nx+a.y*ny-c,v=b.x*nx+b.y*ny-c;
        if(u<0&&v<0){low=2;break;}
        if(u<0){
          const at=u/(u-v);
          if(at>low){low=at;entry=edge;}
        }else if(v<0)high=Math.min(high,u/(u-v));
      }
      if(low<=high)return entry;
    }
    return null;
  }
  const clear=(a,b)=>!crossedEdge(a,b);

  // Only the corners need to be considered when routing around buildings.
  const nodes=[{x:154,y:476}];
  for (const [,poly,margin=3] of corners) {
    const outside=edges(poly,-margin-(margin===3?1:.32));
    outside.forEach((u,i)=>{
      const v=outside[(i+1)%outside.length];
      const det=u.nx*v.ny-v.nx*u.ny;
      const x=(u.c*v.ny-v.c*u.ny)/det, y=(u.nx*v.c-v.nx*u.c)/det;
      if(walkable(x,y))nodes.push({x,y});
    });
  }
  let links;
  function plan(a,b) {
    if (!walkable(b.x,b.y)) return null;
    if (clear(a,b)) return [b];
    if (!links){
      links=nodes.map(()=>[]);
      for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++){
        if(clear(nodes[i],nodes[j])){links[i].push(j);links[j].push(i);}
      }
    }
    const costs=nodes.map(n=>clear(a,n)?distance(a,n):Infinity);
    const previous=new Int16Array(nodes.length).fill(-1), closed=new Uint8Array(nodes.length);
    let end=-1, best=Infinity;
    for (;;) {
      let i=-1,score=best;
      for (let j=0;j<nodes.length;j++)if(!closed[j]&&costs[j]<score){score=costs[j];i=j;}
      if(i===-1)break;
      closed[i]=1;
      const n=nodes[i],total=score+distance(n,b);
      if (total<best && clear(n,b)){best=total;end=i;}
      for(const j of links[i]){
        if(closed[j])continue;
        const next=score+distance(n,nodes[j]);
        if(next<costs[j]){costs[j]=next;previous[j]=i;}
      }
    }
    if(end<0)return null;
    const path=[b];
    for (let i=end;i>=0;i=previous[i])path.unshift(nodes[i]);
    return path;
  }
  // A pre-3D save may now be inside a bench or tree. Keep that pupil nearby.
  // An invalid position in a building still restarts at the original gate.
  function beside(x,y,actor){
    const angle=actor?Math.atan2(actor.x-x,y-actor.y):0;
    for(let r=.5;r<=18;r+=.5){
      for(let i=0;i<16;i++){
        const t=angle+i*Math.PI/8,p={x:x+r*Math.sin(t),y:y-r*Math.cos(t)};
        if(walkable(p.x,p.y)&&plan(p,gate))return p;
      }
    }
  }
  function create(start,charred=false,repairing=false) {
    const name=repairing?'修理途中のパジェロ':'黒焦げのパジェロ';
    const places=charred?spots.map(s=>s.id==='car'?{...s,name}:s):spots;
    let saved;
    if(Number.isFinite(start?.x)&&Number.isFinite(start?.y)&&inside(boundary,start.x,start.y)){
      const wall=blocking(start.x,start.y);
      if(!wall)saved=start;
      else if(wall.fixture&&!inside(bend,start.x,start.y))saved=beside(start.x,start.y);
    }
    const {x,y}=saved||byId.gate;
    const actor={x,y,moving:false,dir:-Math.PI/2,phase:0};
    let path=[],untilChallenge=16;
    function stop(){path=[];actor.moving=false;}
    function pick(x,y){
      const side=sideDoor({x,y});
      if(side)return side;
      const spot=places.find(p=>distance(p,{x,y})<9);
      if(spot)return spot;
      const wall=blocking(x,y);
      if(wall?.id==='budo'&&y<buildings.budo.y+buildings.budo.h/2)return byId.kendo;
      if(wall?.id)return places.find(p=>p.id===wall.id);
      return (wall?.fixture&&beside(x,y,actor))||{x,y};
    }
    function go(destination){
      const route=plan(actor,destination);
      path=route||[];
      return !!route;
    }
    function step(dt,{x,y,run=false,guided=false}){
      const speed=(run?94:58)*dt;
      const goal=path.at(-1);
      const protectedRoute=guided||goal?.guide||goal?.id||goal?.rival;
      actor.moving=false;
      let next,arrived;
      if(x||y){
        path=[];
        // On the narrow centre strip between the two facing doors a horizontal
        // key projects slightly downhill. Keep its full speed along the strip.
        if(onLanding(actor)&&Math.abs(actor.y-byId.passage.y)<=3&&Math.abs(y)<Math.abs(x)*.36){
          x=Math.sign(x)*Math.hypot(x,y);y=0;
        }
        // Slide along a wall instead of locking both axes when one is blocked.
        const dx=actor.x+x*speed,dy=actor.y+y*speed;
        let tx=walkable(dx,actor.y)&&clear(actor,{x:dx,y:actor.y})?dx:actor.x;
        let ty=walkable(tx,dy)&&clear({x:tx,y:actor.y},{x:tx,y:dy})?dy:actor.y;
        if(tx===actor.x&&ty===actor.y){
          // At a sloping corner both axis steps can be blocked. Keep only
          // motion along the wall, checking the whole slide for a second wall.
          const edge=crossedEdge(actor,{x:dx,y:dy});
          if(edge?.nx&&edge.ny){
            const {nx,ny}=edge,d=(x*nx+y*ny)/(nx*nx+ny*ny);
            const slide={x:actor.x+(x-d*nx)*speed,y:actor.y+(y-d*ny)*speed};
            if(walkable(slide.x,slide.y)&&clear(actor,slide)){tx=slide.x;ty=slide.y;}
          }
        }
        next={x:tx,y:ty};
        if(y<-.5)arrived=entrances.find(s=>Math.abs(tx-s.x)<8&&dy<=s.y-1.5&&actor.y>=s.y-7)?.id;
        const kendo=byId.kendo;
        if(x<-.5&&Math.abs(ty-kendo.y)<7&&tx<=kendo.x-1.5&&actor.x>=kendo.x-7)arrived='kendo';
        const hall=byId.hall;
        if(x>.5&&Math.abs(ty-hall.y)<8&&tx>=hall.x+1.5&&actor.x<=hall.x+8)arrived='hall';
        if(onLanding(next)){
          if(x<-.6&&dx<=upper.common.x)arrived='common';
          if(x>.6&&dx>=upper.senior.x)arrived='senior';
        }
      }else if(path.length){
        const to=path[0],d=distance(actor,to);
        if(d<=speed){
          next=path.shift();
          if(!path.length)arrived=next.id;
        }else next={x:actor.x+(to.x-actor.x)*speed/d,y:actor.y+(to.y-actor.y)*speed/d};
      }
      if(next){
        const d=distance(actor,next);
        actor.moving=d>.001;
        if(protectedRoute||arrived||onField(next)||onStairs(next)||onLanding(next))untilChallenge=Math.max(16,untilChallenge);
        else untilChallenge-=d*unit;
        if(actor.moving)actor.dir=Math.atan2(next.y-actor.y,next.x-actor.x);
        actor.phase+=d*.2;
        actor.x=next.x;actor.y=next.y;
      }
      return arrived;
    }
    // A free walk between buildings may draw a classmate. Look for an
    // unobstructed approach without putting him in a doorway or on the field.
    function challenge(year,random=Math.random){
      if(!actor.moving||untilChallenge>0||places.some(p=>distance(p,actor)<13))return;
      untilChallenge=16;
      if(random()>=.22)return;
      for(const turn of [0,Math.PI/2,-Math.PI/2,Math.PI]){
        const dir=actor.dir+turn,pt={x:actor.x+9*Math.cos(dir),y:actor.y+9*Math.sin(dir)};
        if(!walkable(pt.x,pt.y)||!clear(actor,pt)||onField(pt)||onStairs(pt)||onLanding(pt)||places.some(p=>distance(p,pt)<9))continue;
        untilChallenge=32;
        return {...pt,year,variant:year,phase:0};
      }
    }
    return {actor,spots:places,disengaged:!!saved&&start.disengaged===true,step,go,stop,pick,challenge,get path(){return path;},get goal(){return path.at(-1)||null;},
      get near(){return sideDoor(actor)||places.find(s=>distance(actor,s)<13);}};
  }
  globalThis.JohokuWalk={create,spots,walkable,clear,plan,car,upper,onLanding,onStairs,onField,sidestep,unit,fixtures,fieldView,pitchToWorld,worldToPitch};
})();
