// Street actors live on the same curved shoulders as the player. They can
// block a path and step aside but are never part of the combat target list.
(() => {
  'use strict';
  const R=JohokuRoute, S=JohokuSchool;
  const clearance=.68;
  const overlap=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2<clearance*clearance;
  function crowd(){
    // Keep the same density as the 60 walkers on the original street.
    const people=[],count=Math.round(60*R.length/R.survey.length);
    for(let i=0;i<count;i++){
      const direction=i%2?-1:1;
      const m=(i+.27)*R.length/count+i%5*.32, lane=1.95+(17*i%11)*.095;
      const side=direction*lane,a=R.at(m);
      people.push({...R.position({m,side}),m,side,lane,direction,
        kind:i%3===1?'student':'passer',variant:i,year:1+Math.floor(i/3)%6,
        dir:Math.atan2(a.dy*direction,a.dx*direction),phase:i*1.37,moving:true});
    }
    function step(dt,p,combat=false){
      const hero=R.position(p);
      const advance=Math.min(.15,Math.max(0,dt));
      for(const a of people){
        const gap=Math.abs(a.m-p.m);
        let m=a.m+a.direction*advance*1.47;
        if(m<0||m>R.length){
          m=Math.max(0,Math.min(R.length,m));
          a.direction*=-1;
        }
        // Give a runner room on either side. A combatant already at the
        // outer edge makes that lane move inward instead of pinning it.
        // A walker who just turned at an endpoint must finish passing
        // the pupil on the same side before crossing to the return lane.
        const lane=gap<4.2&&a.side*a.direction<0?-a.direction:a.direction;
        let target=lane*a.lane;
        if(combat&&gap<16)target=a.direction*(p.side*a.direction>3.04?2.08:3.78);
        else if(gap<4.2&&Math.abs(p.side-target)<1.42){
          // Pick the side already closer to this walker. Crossing the
          // runner's line to reach the outside can deadlock both of them.
          const inside=p.side*lane>2.72||a.side*lane<p.side*lane;
          target=lane*(inside?.65:3.94);
        }
        const speed=(combat?3.1:2.24)*advance;
        let side=a.side+Math.max(-speed,Math.min(speed,target-a.side));
        let next=R.position({m,side});
        if(gap<8&&overlap(hero,next)){
          // Hold position in the direction of travel; still allow the
          // side step. A save can also start directly on an occupied point.
          m=a.m;
          if(overlap(hero,a))side=p.side+a.direction*(p.side*a.direction>3?-1:1)*.87;
          next=R.position({m,side});
          // At an inner bend a sidestep can point towards the runner.
          // Take a short backward step while giving way around the corner.
          if(overlap(hero,next)){
            m=Math.max(0,Math.min(R.length,a.m-a.direction*speed));
            next=R.position({m,side});
          }
          if(overlap(hero,next)){a.moving=false;continue;}
        }
        if(people.some(other=>other!==a&&Math.abs(other.m-m)<8&&overlap(other,next))){
          a.moving=false;
          continue;
        }
        const dx=next.x-a.x,dy=next.y-a.y,d=Math.hypot(dx,dy);
        a.moving=d>.0001;
        if(a.moving){a.dir=Math.atan2(dy,dx);a.phase+=d*4.7;}
        a.x=next.x;a.y=next.y;a.m=m;a.side=side;
      }
      return people;
    }

    function travel(dt,p,input,metres){
      step(dt,p);
      const nearby=people.filter(a=>Math.abs(a.m-p.m)<metres+8);
      if(!nearby.length)return S.travel(p,input,metres);
      // Express movement can cross several body widths in a frame. Check
      // substeps in physical space, resolving events only on reachable steps.
      const pieces=Math.max(1,Math.ceil(metres/.14));
      for(let i=0;i<pieces;i++){
        const {m,side,threat}=p;
        const event=S.travel(p,input,metres/pieces);
        const dest=R.position(p);
        if(nearby.some(a=>overlap(a,dest))){
          p.m=m;p.side=side;p.threat=threat;
          return '';
        }
        if(event||p.m===m&&p.side===side)return event;
      }
      return '';
    }
    return {people,step,travel};
  }
  globalThis.JohokuStreet={crowd};
})();
