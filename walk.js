// Outdoor navigation uses the same units as the left-hand festival plan.
// Screen projection and artwork are handled separately, so routes survive a resize.
(() => {
  'use strict';
  const {buildings, office, outline} = JohokuCampus.site;
  const spots = [
    ['gate','正門',304,539],['senior','高校棟',311,403],['junior','中学棟',83,380],
    ['common','共通棟',209,397],['hall','講堂',330,452],['budo','武道館',60,212],
    ['office','管理棟',262,470],['archery','弓道場',92,418],
    ['field','土のグラウンド',302,148],['passage','共通棟と高校棟の吹き抜け',266,254],
    ['clock','丸時計',281,413],['car','白いパジェロ',299,509],
    ['south','南門',85,83],['west','西門',421,205],['tennis','テニスコート',118,131]
  ].map(([id,name,x,y])=>({id,name,x,y}));
  const byId = Object.fromEntries(spots.map(spot=>[spot.id,spot]));
  const entrances=[byId.junior,byId.common,byId.senior];
  const distance = (a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const rectangle = ({x,y,w,h})=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  const car = {x:274,y:506,w:20,h:15};
  const corners = Object.entries(buildings).map(([key,b])=>[key==='arts'?'common':key,rectangle(b)]);
  corners.push(['office',office],['car',rectangle(car)]);
  // The two rails extend into the lips of the landing. Route around the
  // foot of the stairs, never diagonally through the side of a step.
  const {steps,atrium}=JohokuCampus.site;
  const upper={
    common:{id:'common',name:'共通棟２階',x:atrium.x+5,y:byId.passage.y},
    senior:{id:'senior',name:'高校棟２階',x:atrium.x+atrium.w-5,y:byId.passage.y}
  };
  const onLanding=a=>a.x>=atrium.x&&a.x<=atrium.x+atrium.w&&a.y>=atrium.y&&a.y<=atrium.y+atrium.h;
  function sideDoor(a){
    if(onLanding(a)){
      if(a.x<=upper.common.x+7)return upper.common;
      if(a.x>=upper.senior.x-7)return upper.senior;
    }
  }
  for(const edge of [steps.x-3,steps.x+steps.w+3]){
    corners.push(['passage',rectangle({x:edge-.5,y:steps.y+1,w:1,h:steps.h})]);
    const start=edge<steps.x?atrium.x:edge;
    corners.push(['passage',rectangle({x:start,y:atrium.y,w:steps.x-atrium.x-3,h:1})]);
  }
  // Each convex footprint is the intersection of the inward-facing half planes.
  function edges(vertices,margin) {
    return vertices.map(([x,y],i)=>{
      const [u,v]=vertices[(i+1)%vertices.length];
      const nx=y-v,ny=u-x;
      return {nx,ny,c:x*nx+y*ny+margin*Math.hypot(nx,ny)};
    });
  }
  const walls=corners.map(([id,poly])=>({id,edges:edges(poly,-3)}));
  const boundary=edges(outline,5);
  const inside=(edges,x,y)=>edges.every(e=>x*e.nx+y*e.ny>=e.c);
  // The southern street bends inwards. Only the area beyond BOTH street edges is out of bounds.
  const bend = boundary.splice(3,2).map(({nx,ny,c})=>({nx:-nx,ny:-ny,c:-c}));
  walls.push({edges:bend});
  const walkable=(x,y)=>inside(boundary,x,y)&&!walls.some(w=>inside(w.edges,x,y));
  function clear(a,b) {
    for (const wall of walls) {
      let low=0,high=1;
      for (const {nx,ny,c} of wall.edges) {
        const u=a.x*nx+a.y*ny-c,v=b.x*nx+b.y*ny-c;
        if(u<0&&v<0){low=2;break;}
        if(u<0)low=Math.max(low,u/(u-v));
        else if(v<0)high=Math.min(high,u/(u-v));
      }
      if(low<=high)return false;
    }
    return true;
  }

  // Only the corners need to be considered when routing around buildings.
  const nodes=[{x:154,y:476}];
  for (const [,poly] of corners) {
    const outside=edges(poly,-4);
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
    if (!links) links=nodes.map(n=>nodes.map((v,j)=>j).filter(j=>clear(n,nodes[j])));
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
  function create(start,charred=false) {
    const places=charred?spots.map(s=>s.id==='car'?{...s,name:'黒焦げのパジェロ'}:s):spots;
    const saved=Number.isFinite(start?.x)&&Number.isFinite(start?.y)&&walkable(start.x,start.y);
    const {x,y}=saved?start:byId.gate;
    const actor={x,y,moving:false,dir:-Math.PI/2,phase:0};
    let path=[];
    function stop(){path=[];actor.moving=false;}
    function pick(x,y){
      const side=sideDoor({x,y});
      if(side)return side;
      const spot=places.find(p=>distance(p,{x,y})<9);
      if(spot)return spot;
      const wall=walls.find(w=>inside(w.edges,x,y));
      return wall?.id?places.find(p=>p.id===wall.id):{x,y};
    }
    function go(destination){
      const route=plan(actor,destination);
      path=route||[];
      return !!route;
    }
    function step(dt,{x,y,run=false}){
      const speed=(run?94:58)*dt;
      actor.moving=false;
      let next,arrived;
      if(x||y){
        path=[];
        // Slide along a wall instead of locking both axes when one is blocked.
        const dx=actor.x+x*speed,dy=actor.y+y*speed;
        const tx=walkable(dx,actor.y)?dx:actor.x;
        next={x:tx,y:walkable(tx,dy)?dy:actor.y};
        if(y<-.5)arrived=entrances.find(s=>Math.abs(tx-s.x)<8&&dy<=s.y-1.5&&actor.y>=s.y-7)?.id;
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
        if(actor.moving)actor.dir=Math.atan2(next.y-actor.y,next.x-actor.x);
        actor.phase+=d*.2;
        actor.x=next.x;actor.y=next.y;
      }
      return arrived;
    }
    return {actor,spots:places,disengaged:saved&&start.disengaged===true,step,go,stop,pick,get path(){return path;},get goal(){return path.at(-1)||null;},
      get near(){return sideDoor(actor)||places.find(s=>distance(actor,s)<13);}};
  }
  globalThis.JohokuWalk={create,spots,walkable,car,upper,onLanding};
})();
