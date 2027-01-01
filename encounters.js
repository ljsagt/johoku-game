// A fight inherits the floor that was being walked. The original combat rules
// use their own units; keep those units local to the start of the encounter.
(() => {
  'use strict';
  const R=JohokuRoute,L=JohokuLocations3D,H=JohokuHall;
  function rivals(p,m){
    return (p.rivalType==='adult'?[0]:[-.85,.85]).map((s,i)=>({
      m:m+p.direction*(2.8+i*.7),side:Math.min(3,Math.max(-3,p.side))+s
    }));
  }
  function road(p,omura=false){
    const start=R.position(p),m=p.m,adult=!omura&&p.rivalType==='adult',k=66;
    const toStreet=a=>({x:start.x+(a.x-480)/k,y:start.y+(a.y-332)/k});
    const fromStreet=a=>({x:480+(a.x-start.x)*k,y:332+(a.y-start.y)*k});
    const actor={x:480,y:332,moving:false,phase:0};
    // Approach from the shop side, across the road camera rather than behind the pupil.
    const spawns=(omura?[{m:m+1.5,side:3.3}]:rivals(p,m)).map(a=>fromStreet(R.position(a)));
    actor.dir=Math.atan2(spawns[0].y-332,spawns[0].x-480);
    function slide(a){
      const raw=toStreet(a),g=R.goal(raw.x,raw.y);
      if(omura)g.m=Math.max(m-5,Math.min(m+5,g.m));
      Object.assign(a,fromStreet(R.position(g)));
      if(a===actor)Object.assign(p,g);
    }
    function escaped(frame){
      return !omura && Math.abs(p.m-m)>=8 && frame.people.every(({actor:a})=>
        !a.resolve||Math.hypot(a.x-actor.x,a.y-actor.y)>k*4.8);
    }
    // Stop the telegraph at the kerb. A charge must stay on its original line.
    function lane(a,dir){
      const dx=Math.cos(dir),dy=Math.sin(dir);
      for(let n=4;n<=320;n+=4){
        const pt=toStreet({x:a.x+dx*n,y:a.y+dy*n});
        if(R.near(pt.x,pt.y).offset>4)return n-4;
      }
      return 320;
    }
    return {street:true,actor,adult,omura,spawns,slide,lane,toStreet,fromStreet,escaped};
  }

  function office(visit){
    const {floor}=JohokuOffice;
    const actor={...visit.actor,...floor.fromOffice(visit.actor),moving:false};
    return {office:true,actor,...floor};
  }

  function officeResult(fight){
    // Preserve only the two figures, without a live battle or its last effects.
    const {player,frame:{time,people}}=fight;
    const still=people.map(({actor,appearance})=>({actor,appearance:{...appearance,
      pose:actor===player?'idle':'down',moving:false,swing:0,recoil:0,melee:''}}));
    return {player,frame:{time,people:still,effects:[],shots:[],loot:[]}};
  }

  // Keep the original combat coordinates even if WebGL changes while a
  // shot is airborne. Re-anchor the projection at the player's actual feet.
  function field(pitch,pupil,student){
    const actor=pitch.locate(pupil),W=JohokuWalk;
    let dx=0,dy=0;
    function reproject(next){
      pitch=next;
      const anchor=pitch.locate(pupil);
      dx=anchor.x-actor.x;
      dy=anchor.y-actor.y;
    }
    const toCampus=a=>pitch.plan({x:a.x+dx,y:a.y+dy});
    function fromCampus(a){
      const pos=pitch.locate(a);
      return {x:pos.x-dx,y:pos.y-dy};
    }
    function sync(){
      return pitch.sync(pupil,{...actor,x:actor.x+dx,y:actor.y+dy});
    }
    function clear(a,exiting=false){
      const p=toCampus(a);
      return (student||exiting||W.onField(p))&&W.walkable(p.x,p.y);
    }
    // A pupil can leave by any open edge. A tree or bench just blocks
    // that step, and opponents stay on the dirt even during a charge.
    function slide(a,x,y){
      const exiting=a===actor;
      const open=point=>clear(point,exiting)&&(!student||W.clear(toCampus({x,y}),toCampus(point)));
      if(open(a))return;
      if(open({x:a.x,y}))a.y=y;
      else if(open({x,y:a.y}))a.x=x;
      else {a.x=x;a.y=y;}
    }
    function lane(a,dir){
      const vx=Math.cos(dir),vy=Math.sin(dir);
      for(let n=4;n<=320;n+=4)
        if(!clear({x:a.x+n*vx,y:a.y+n*vy}))return n-4;
      return 320;
    }
    const space={outdoor:true,actor,slide,lane,sync,toCampus,fromCampus,reproject};
    if(student){
      const start={x:pupil.x,y:pupil.y};
      space.challenger={...student,...fromCampus(student)};
      space.escaped=()=>Math.hypot(pupil.x-start.x,pupil.y-start.y)*W.unit>=18||
        W.onField(pupil)||W.onStairs(pupil)||W.onLanding(pupil);
      // Use the same route around the buildings for a chasing classmate
      // and for a tap beyond a corner. The camera does not change the path.
      space.corner=(a,target)=>{
        const next=W.plan(toCampus(a),toCampus(target))?.[0];
        return next?fromCampus(next):target;
      };
    }
    return space;
  }

  // A passing student starts on this floor. No classroom transform or
  // doorway crossing is needed, even if the player changes cameras.
  function corridor(hall,challenger){
    const {actor}=hall,start={x:actor.x,y:actor.y};
    const point=({x,y})=>({x,y});
    function slide(a,x,y){
      if(a===actor)hall.slidePastPupils(a,x,y);
      else hall.slide(a,x,y);
    }
    function escaped(){
      const d=Math.hypot(actor.x-start.x,actor.y-start.y)/H.scale;
      return d>18||d>1.55&&hall.onCorner(actor);
    }
    function returnToClass(frame){
      const {actor:a,appearance}=frame.people.find(p=>p.chief);
      hall.returnPupil(challenger.door,{...point(a),dir:appearance.dir,phase:a.phase,
        year:challenger.year,variant:challenger.variant});
    }
    return {pursuit:true,outside:true,actor,challenger,corner:hall.corner,slide,escaped,returnToClass,
      direction:(x,y)=>({x,y}),inHall:()=>true,toHall:point,fromHall:point,hallPose:(a,dir)=>({...point(a),dir})};
  }

  function pursuit(inside,hall,door){
    const room=L.classroom(door),toHall=a=>L.onFloor(room.to(a)),fromHall=a=>room.from(L.hall(a));
    const {actor,desks,seating}=inside;
    const edge=528,beyond=H.inset(door,32),landing=fromHall(beyond),outside=new Set();
    function direction(x,y){
      const p=fromHall({x:door.x+x,y:door.y+y});
      return {x:p.x-seating.door.x,y:p.y-seating.door.y};
    }
    function corner(a,target){
      if(outside.has(a)){
        const dest=target.y<=edge?beyond:toHall(target);
        return fromHall(hall.corner(toHall(a),dest));
      }
      if(target.y<=edge)return inside.corner(a,target);
      if(Math.abs(a.x-seating.exit.x)<44 && a.y>=seating.exit.y)return landing;
      return inside.corner(a,seating.exit);
    }
    function slide(a,x,y){
      if(!outside.has(a)){
        const crossing=a.y>edge;
        inside.slide(a,x,y);
        if(!crossing||a.y<edge||Math.abs(a.x-seating.door.x)>58||a!==actor&&!outside.has(actor))return;
        outside.add(a);
        // Keep the lateral offset along the opening. The room transform
        // already turns the pupil onto the correct side of the corridor.
        a.y=landing.y;
      }
      const old=toHall({x,y}),next=toHall(a);
      if(a===actor)hall.slidePastPupils(next,hall.actor.x,hall.actor.y);
      else if(hall.walkable(old.x,old.y))hall.slide(next,old.x,old.y);
      else hall.slide(next,beyond.x,beyond.y);
      Object.assign(a,fromHall(next));
      if(a===actor)Object.assign(hall.actor,next,{dir:actor.dir+room.yaw,phase:actor.phase,moving:actor.moving});
    }
    function escaped(){
      const pos=hall.actor;
      return outside.has(actor)&&Math.hypot(pos.x-door.x,pos.y-door.y)>H.scale*1.55&&hall.onCorner(pos);
    }
    function hallPose(a,dir){
      const q=toHall(a),towards=toHall({x:a.x+Math.cos(dir),y:a.y+Math.sin(dir)});
      return {...q,dir:Math.atan2(towards.y-q.y,towards.x-q.x)};
    }
    function returnToClass(frame){
      // Hand the visible runners to the corridor, without their combat
      // hitboxes, attacks or markers. Keep their last rendered direction.
      for(const {actor:a,appearance} of frame.people)if(a!==actor&&outside.has(a)&&a.resolve){
        const {kind,year,variant,phase,dir}=appearance;
        hall.returnPupil(door,{...hallPose(a,dir),kind,year,variant,phase});
      }
    }
    return {pursuit:true,actor,desks,seating,corner,slide,toHall,fromHall,direction,escaped,returnToClass,hallPose,
      get outside(){return outside.has(actor);},inHall:a=>outside.has(a)};
  }
  // A visit owns the drawing, never an active combatant or a saved NPC.
  // Transfer coordinates before the temporary combat origin disappears.
  function fallen(fight,encounter){
    const group=[];
    for(const {actor:a,appearance} of fight.frame.people){
      if(a.retired==null||encounter?.outside&&!encounter.inHall(a))continue;
      const point=encounter?.outdoor?encounter.toCampus(a):encounter?.street?encounter.toStreet(a):encounter?.outside?
        encounter.hallPose(a,appearance.dir):{x:a.x,y:a.y};
      group.push({...appearance,...point,moving:false,pose:'down',swing:0,recoil:0,melee:''});
    }
    return group;
  }
  globalThis.JohokuEncounters={road,field,office,officeResult,corridor,pursuit,rivals,fallen};
})();
