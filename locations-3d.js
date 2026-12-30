// Surveyed road coordinates, the south-up festival plan, and room/encounter
// coordinates meet here. Actors, scenery, the camera and picking use one basis.
(() => {
  'use strict';
  const unit=JohokuWalk.unit,roomDepth=8.4,roomScale=420/roomDepth;
  const R=JohokuRoute,H=JohokuHall,W=JohokuWalk;
  const entrance=R.at(R.length),pin=W.spots.find(s=>s.id==='gate');
  const gateX=entrance.x+pin.x*unit,gateY=entrance.y+pin.y*unit;
  const street=({x,y})=>({x:gateX-x,y:gateY-y});
  function lift({x,y}){
    if(W.onLanding({x,y}))return 3.4;
    const [left,top,w,h,level]=JohokuCampus.site.sideCourt;
    if(x>left&&x<left+w&&y>top&&y<top+h)return level;
    const s=JohokuCampus.site.steps;
    if(x<s.x-3||x>s.x+s.w+3||y<s.y||y>s.y+s.h)return 0;
    return Math.floor((y-s.y)*20/s.h)*.17;
  }
  const ground=a=>({x:a.x*unit,y:a.y*unit,lift:lift(a)});
  const plan=({x,y})=>({x:x/unit,y:y/unit});
  const hall=({x,y})=>({x:x/H.scale,y:y/H.scale});
  const onFloor=({x,y})=>({x:x*H.scale,y:y*H.scale});

  // The festival diagram has squarer bays than the surveyed site. Preserve
  // every bend of the roof and its inner ring within the playable school block.
  function roof(){
    const school=JohokuPlateau.school;
    const xs=school.outline.map(v=>v[0]),ys=school.outline.map(v=>v[1]);
    const xmax=Math.max(...xs),ymax=Math.max(...ys);
    const w=xmax-Math.min(...xs),h=ymax-Math.min(...ys);
    const transform=ring=>ring.map(([x,y])=>[unit*(151+268*(xmax-x)/w),unit*(239+154*(ymax-y)/h)]);
    return {outline:transform(school.outline),holes:school.holes.map(transform)};
  }
  function auditorium(){
    const entrance=W.fixtures.doors.find(d=>d.id==='hall');
    const {x,y}=ground(entrance);
    return classroom({...onFloor({x,y}),dx:1,dy:0});
  }
  function classroom(door,seated=!!door?.year){
    const origin=door?hall(door):{x:0,y:0};
    // In a homeroom the hall runs along the near wall. One step through
    // its door now decreases local Y. Other facilities still face the hall.
    const entry=seated?H.seating.door:H.serviceEntry.door;
    const c=door?(seated?-door.dy:door.dy):1,s=door?(seated?door.dx:-door.dx):0;
    const yaw=Math.atan2(s,c);
    function to(a){
      const x=(a.x-entry.x)/96,y=(a.y-entry.y)/roomScale;
      return {x:origin.x+c*x-s*y,y:origin.y+s*x+c*y};
    }
    function from(p){
      const x=p.x-origin.x,y=p.y-origin.y;
      return {x:entry.x+(x*c+y*s)*96,y:entry.y+(y*c-x*s)*roomScale};
    }
    return {origin,yaw,to,from};
  }
  const {pitchToWorld,worldToPitch}=W;
  const pitch=W.fieldView((x,y)=>JohokuWorld3D.direction(x,y));
  globalThis.JohokuLocations3D={unit,roomDepth,roomScale,gateX,gateY,street,road:street,ground,plan,lift,hall,onFloor,roof,classroom,auditorium,pitch,pitchToWorld,worldToPitch};
})();
