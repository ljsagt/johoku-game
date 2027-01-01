// The terrain, characters, labels and clicks all pass through the same
// projection, even while the camera follows a pupil through an open doorway.
(() => {
  'use strict';
  const L=JohokuLocations3D,W=JohokuWorld3D,M=JohokuRooms3D,H=JohokuHall,R=JohokuRoute;
  const pi=Math.PI,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),identity=a=>a;
  const gold='#ffdc8c',ivory='#fff2cc',mint='#91e3ba',red='#ffa185';
  const places=['road','walk','north','sweets','corridor','study','office'];

  function space({view,trip,hall,inside,p,flight,encounter,fight}){
    if(flight)return {to:identity,from:identity,turn:0,base:M.stepPoint(flight.offset)};
    if(view==='road'){
      const base=L.street(R.position(p));
      return encounter?.street?
        {to:a=>L.street(encounter.toStreet(a)),from:a=>encounter.fromStreet(L.road(a)),turn:pi,base}:
        {to:L.street,from:L.road,turn:pi,base};
    }
    if(view==='walk'){
      const base=L.ground(trip.actor);
      if(encounter?.outdoor)return {to:a=>L.ground(encounter.toCampus(a)),from:a=>encounter.fromCampus(L.plan(a)),turn:0,base};
      return fight?{to:L.pitchToWorld,from:L.worldToPitch,turn:0,base}:
        {to:L.ground,from:L.plan,turn:0,base};
    }
    if(view==='corridor')return {to:L.hall,from:L.onFloor,turn:0,base:L.hall(hall.actor)};
    if(view==='office'&&fight&&encounter?.office){
      return {to:encounter.toOffice,from:encounter.fromOffice,turn:W.frontTurn,base:encounter.toOffice(fight.player)};
    }
    if(view==='study'){
      const door=inside.door||hall?.doors.find(d=>d.label===inside.label);
      const room=inside.service==='hall'?L.auditorium():L.classroom(door,inside.floor==='classroom');
      return {...room,door,turn:encounter?.outside?0:-room.yaw,base:room.to(inside.actor)};
    }
    return {to:identity,from:identity,turn:0,base:{x:0,y:2.8}};
  }
  function create(canvas,classic=false,onContextChange=()=>{}){
    let display,failed=false,active=false;
    let cam,area,state,width,height,g,turn,prior,focus,motion,marks;
    const metres=(p,z=0)=>cam.project(p.x,p.y,(p.lift||0)+z);
    const project=(a,z=0)=>metres(area.to(a),z);
    const visible=(q,margin=0)=>q.x>=-margin&&q.x<=width+margin&&q.y>=-margin&&q.y<=height+margin;
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();failed=true;active=false;canvas.hidden=true;onContextChange(true);
    });
    canvas.addEventListener('webglcontextrestored',()=>{
      display?.dispose();display=null;failed=false;onContextChange(false);
    });
    function uses(view){
      active=!classic&&!failed&&places.includes(view);
      if(active&&!display){
        try{
          const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
          if(gl)display=W.display(canvas,gl);
        }catch(error){console.warn('3D表示の初期化に失敗しました',error);}
        if(!display){failed=true;active=false;}
      }
      if(!active){prior=motion=null;}
      canvas.hidden=!active;
      return active;
    }
    function hit(q,w,h,value,priority=0){
      marks.push({x:q.x,y:q.y,w:w/2,h:h/2,value,priority});
    }
    function point(x,y){
      if(state.flight||state.office&&!state.fight)return {x,y};
      let best,weight=-Infinity;
      for(const m of marks){
        const u=Math.abs(x-m.x)/m.w,v=Math.abs(y-m.y)/m.h;
        const score=m.priority-Math.hypot(u,v);
        if(u<=1&&v<=1&&score>weight){best=m.value;weight=score;}
      }
      if(best)return best;
      let p=cam.unproject(x,y);
      if(state.view==='walk'&&!state.fight){
        // The stairs are a height field. Walk down from the highest landing
        // and pick the first tread under the cursor.
        for(let n=20;n>0;n--){
          const q=cam.unproject(x,y,n*.17);
          if(L.lift(L.plan(q))>=n*.17-.001){p=q;break;}
        }
        const below=L.lift(L.plan(p));
        if(below<0)p=cam.unproject(x,y,below);
        const a=area.from(p);
        return state.trip.pick(a.x,a.y);
      }
      const a=area.from(p);
      if(state.view==='office')state.encounter.slide(a);
      if(state.view==='corridor')a.door=state.hall.pick(a.x,a.y);
      return a;
    }
    function person(key,q,look,dir=look.dir||0){
      display.person({kind:'student',year:state.p.year,t:state.now,variant:0,phase:0,
        run:key==='hero'&&look.moving&&!look.climbing&&state.run,
        ...look,key,x:q.x,y:q.y,lift:q.lift||0,dir});
    }
    function tag(q,text,color=ivory,value,emphasis=false){
      if(!visible(q,4))return;
      const size=clamp(Math.round(width/62),16,19);
      g.font='bold '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
      const w=g.measureText(text).width+22,h=size+11;
      const x=Math.round(clamp(q.x,w/2+3,width-w/2-3)),y=Math.round(q.y);
      g.lineWidth=1.4;g.strokeStyle=color+'a8';g.fillStyle=emphasis?'#361912ed':'#171513da';
      g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,4);g.fill();g.stroke();
      g.fillStyle=color;g.textBaseline='middle';g.textAlign='center';g.fillText(text,x,y+1);
      if(value)hit({x,y},w+12,h+14,value,4);
    }
    function ring(q,color,r=.36){
      if(!visible(q,45))return;
      g.beginPath();g.ellipse(q.x,q.y,cam.scale*r,cam.scale*r*cam.rise,0,0,pi*2);
      g.strokeStyle='#120e0b99';g.lineWidth=4;g.stroke();
      g.strokeStyle=color;g.lineWidth=1.8;g.stroke();
    }
    function pointer(q,color,value,always=false){
      const x=width*.5,y=height*.54;
      const dx=q.x-x,dy=q.y-y;
      const size=Math.min(1,(x-38)/Math.abs(dx),(height*.28)/Math.abs(dy));
      if((size===1&&!always)||Math.hypot(dx,dy)<22)return;
      const a=Math.atan2(dy,dx),u=x+dx*size,v=y+dy*size;
      g.save();g.translate(u,v);g.rotate(a);
      g.fillStyle=color;g.strokeStyle='#20140c';g.lineWidth=2;
      g.beginPath();g.moveTo(13,0);g.lineTo(-10,10);g.lineTo(-5,0);g.lineTo(-10,-10);g.closePath();
      g.fill();g.stroke();g.restore();
      if(value)hit({x:u,y:v},55,55,value,2);
    }
    function campus(){
      const {p,now}=state;
      const festival=p.year===4&&JohokuSchool.nextStage(p)?.kind==='festival';
      const open=state.view==='study'&&state.inside.service==='hall';
      const repairing=JohokuSchool.repairing(p);
      display.layer('campus-'+(repairing?'repair':p.charred)+'-'+festival,
        w=>JohokuCampus3D.build(w,{charred:p.charred,repairing,festival}),open?'hall':'');
      JohokuCampus3D.practice(state.trip,now,state.view==='walk'&&!!state.fight,person);
      for(let i=0;i<14;i++){
        const row=i<9,phase=i*2.5+now*.32;
        const x=row?256+i*8+5*Math.cos(phase):306+Math.cos(i*8)*10;
        const y=row?404+8*Math.sin(phase):460+(i-9)*13+5*Math.sin(phase);
        if(JohokuWalk.walkable(x,y))person('yard'+i,L.ground({x,y}),
          {year:i%6+1,variant:i,phase:now*5+i,moving:true},Math.atan2(Math.cos(phase),-Math.sin(phase)));
      }
      const duty=L.ground({x:311,y:536});
      person('duty',duty,{kind:'teacher',coach:'turf',variant:2,pose:'whistle'},2.5);
      tag(metres(duty,2.3),'肉',gold);
    }
    function town(){
      display.layer('town',w=>w.local(L.gateX,L.gateY,0,pi,()=>JohokuTown3D.build(w)));
      const {crowd,hero,p}=state;
      for(const a of crowd.people)person('road'+a.variant,L.street(a),a,a.dir+pi);
      if(!state.fight&&state.view==='road'){
        if(p.threat!=null&&Math.abs(p.m-p.threat)<16){
          const adult=p.rivalType==='adult',giveWay=p.rivalType==='yield';
          const ready=JohokuEncounters.rivals(p,p.threat);
          ready.forEach((loc,i)=>{
            const dir=R.at(loc.m);
            const distance=Math.abs(p.m-p.threat);
            if(giveWay)loc.side=(i?1:-1)*(1.55+2.15*clamp(1-(distance-1)/10,0,1));
            const feet=L.street(R.position(loc));
            person('opponent'+i,feet,{kind:adult?'passer':'rival',year:Math.min(6,p.year+1),variant:i+3,
              pose:giveWay?'idle':'guard',phase:state.now*5,moving:giveWay&&distance>2&&distance<11},
              Math.atan2(dir.dy*p.direction,dir.dx*p.direction));
            if(!giveWay)ring(metres(feet),red,.43);
          });
        }
        const ahead=R.at(p.m+p.direction*4.2);
        pointer(metres(L.street(ahead)),gold,null,true);
        if(hero.goal)ring(metres(L.street(R.position(hero.goal))),gold,.24);
      }
    }
    function plaza(){
      const {view,hero,now}=state,shop=view==='sweets';
      display.layer(view,w=>JohokuTown3D.plaza(w,view));
      for(let i=0;i<(shop?5:3);i++){
        const x=shop?[-5,-3.6,-3.1,2.76,3.36][i]:[3.4,4,4.6][i];
        person('friend'+i,{x,y:i%2?2.1:1.36},{year:i+1,variant:i,snack:shop},i%2?-1.9:1);
      }
      person('hero',{x:hero.plazaX/24,y:hero.plazaY/24},student(hero));
      for(const [x,label,action] of shop?[[-4,'川島商店','snack'],[4,'ローソン','lawson']]:[[0,'ゲームセンター','play']]){
        const q=metres({x,y:.26},1.4);
        tag(q,label,ivory,{action});hit(metres({x,y:.25},1.35),6.6*cam.scale,2.82*cam.scale,{action});
      }
      if(shop)tag(metres({x:-3.8,y:3.14}),'話す',mint,{action:'chat'});
      if(hero.goal)ring(metres(hero.goal),gold,.24);
    }
    function student(actor){
      const {p}=state;
      return {...actor,kind:'hero',face:p.face,makeover:p.makeover,year:p.year,bald:p.bald,outfit:p.outfit,untidy:p.tidy===false,hasBag:true};
    }
    function campusPins(){
      const {trip,objective,rivals,now,p,fight}=state;
      if(fight)return;
      const upper=JohokuWalk.onLanding(trip.actor);
      const markers=upper?[...Object.values(JohokuWalk.upper),trip.spots.find(a=>a.id==='passage')]:trip.spots;
      for(const a of markers){
        const q=project(a),goal=a.id===objective;
        if(!visible(q,50))continue;
        const label=a.id==='passage'?'吹き抜け':a.name;
        ring(q,goal?gold:ivory);
        const head=project(a,upper?2.45:2.55);
        if(Math.hypot(trip.actor.x-a.x,trip.actor.y-a.y)>2.7)tag(head,label,goal?gold:ivory,a,goal);
        hit(q,52,47,a);
      }
      if(trip.goal)ring(project(trip.goal),gold,.28);
      const target=trip.goal||markers.find(d=>d.id===objective);
      if(target)pointer(project(target),gold,target);
      for(const r of rivals){
        const q=L.pitchToWorld(r),at=metres(q);
        person('squad'+r.variant,q,{variant:r.variant,kind:'enemy',sport:r.sport,hasBag:false,pose:'guard',year:p.year,phase:now},1.7);
        ring(at,red,.44);
        hit(metres(q,.8),.89*cam.scale,1.58*cam.scale,{...L.plan(q),rival:r},6);
      }
    }
    const previews=new WeakMap();
    function hallway(){
      const {hall,view,p,itinerary,now,inside,fight,encounter}=state;
      // Crossing the very short "enter" range must not swap the whole
      // classroom for a closed, empty shell. Keep each room and its pupils
      // from just before the first corner appears until the last one exits.
      const open=area.door?[area.door.label]:[];
      if(view==='corridor'||encounter?.outside)for(const d of hall.doors){
        if(!d.year||d===area.door)continue;
        if(!previews.has(d)){
          const transform=L.classroom(d);
          previews.set(d,{transform,inside:H.study(d.label),centre:transform.to({x:480,y:358})});
        }
        const preview=previews.get(d);
        // Half the diagonal of a 10 x 8.4 m room, plus the wall returns.
        if(!visible(metres(preview.centre,1.55),7.3*cam.scale))continue;
        open.push(d.label);
        room(preview.inside,preview.transform,true);
      }
      const occupied=view==='study'&&!encounter?.outside;
      display.layer('hall-'+hall.anchor.wing+hall.anchor.floor,w=>JohokuHall3D.build(w,hall),occupied?area.door.label:open);
      for(const [i,a] of hall.pupils().entries())person('hall'+i,L.hall(a),a);
      if(occupied)return;
      const next=JohokuSchool.nextStage(p);
      const wanted=itinerary?.label||(next?.kind==='turf'?H.staffroom.label:next?.room);
      for(const d of hall.doors){
        const q=L.hall(d),front=d.dy>0||d.dx<0;
        const pin=front?metres({x:q.x+d.dx*.85,y:q.y+d.dy*.85}):metres(q,1.98);
        if(!visible(pin))continue;
        if(encounter?.outside&&d.link!=='stairs')continue;
        const goal=d.label===wanted,danger=H.senior(d,p.year),near=hall.near===d;
        const text=(danger?'！':'')+d.label+(near&&d.tag==='選抜クラス'?'　選抜':'');
        const color=goal?gold:danger?red:d.link?mint:ivory;
        const value=!fight?{...d,door:d}:encounter.fromHall(H.inset(d));
        tag(pin,text,color,value,danger||goal);
        hit(metres(q,front?.18:.97),1.7*cam.scale,(front?1.35:2.1)*cam.scale,value);
        if(near&&goal)ring(metres(L.hall(H.inset(d,24))),color,.19);
      }
      if(!fight){
        const goal=hall.goal||hall.doors.find(d=>d.label===wanted);
        if(goal){
          const d=goal.action||goal;
          pointer(metres(L.hall(goal)),gold,d.label?{...d,door:d}:goal);
          if(hall.goal)ring(metres(L.hall(goal)),gold,.25);
        }
      }
    }
    function room(inside,transform,preview=false){
      const {p,now,fight,encounter}=state;
      const {origin,yaw,to}=transform;
      display.layer(['room',inside.floor,inside.label,origin.x,origin.y,yaw,preview].join('/'),w=>{
        w.local(origin.x,origin.y,0,yaw,()=>M.build(w,inside,preview&&yaw<0?'side':preview));
      });
      if(inside.floor==='classroom'){
        const group=H.room(inside.label);
        const readers=(!fight||fight.friendly)&&(inside.classmates||inside.readers);
        for(const [i,d] of inside.desks.entries())if(d.tile>=4){
          const actor=readers&&readers.find(a=>a.seat===i);
          person('seat:'+inside.label+':'+i,to({x:d.x-12,y:d.y}),actor||{pose:'sit',year:group.year,variant:d.tile+i,
            honors:group.tag==='選抜クラス',hasBag:false},yaw);
        }
        if(inside.classmates&&!preview&&!fight)for(const a of inside.classmates){
          const seated=a.seat!==undefined;
          if(!seated)person(a.id,to(a),a,yaw+a.dir);
          const which={x:a.x,y:a.y,classmate:a};
          hit(project(a,seated?.77:.9),1.03*cam.scale,(seated?1.24:1.75)*cam.scale,which,1);
          if(seated)hit(project(inside.desks[a.seat],.75),1.15*cam.scale,.7*cam.scale,which,1);
          const color=a.say?mint:a.id==='hata'&&!p.owned.includes('flashcards')?gold:ivory;
          tag(project(a,seated?(a.pose==='sleep'?1.38:1.88):2.08),a.say||a.name,color,which);
        }
      }
      if(preview||encounter?.outside)return;
      if(inside.partner&&!fight){
        const {partner,actor,activity}=inside,which={x:partner.x,y:partner.y,partner:true};
        person('practice-partner',to(partner),partner,yaw+Math.atan2((actor.y-partner.y)/50,(actor.x-partner.x)/96));
        hit(project(partner,.85),.92*cam.scale,1.78*cam.scale,which,1);
        tag(project(partner,2.04),JohokuSchool.martial[activity].name+'の先輩',gold,which);
      }
      if(inside.seated)for(const [i,a] of inside.seated.entries()){
        person('reader'+i,to(a),{pose:'sit',year:i%6+1,variant:i+2,hasBag:false},yaw+a.dir);
      }
      const seats=inside.seating,exit=inside.entry?.door;
      if(exit&&(!fight||fight.isSenior)){
        const code=fight?'廊下へ逃げる':inside.service==='hall'?'前庭へ':state.hall?'廊下へ':'屋外へ';
        tag(project(exit,seats?.88:1.75),code,ivory,{...exit,exit:true});
      }
      if(seats){
        // Only the vertical face of the board should refill chalk. Keep
        // the floor next to the board free for movement and melee clicks.
        if(!fight?.isSenior)for(let i=-2;i<=2;i++){
          const mark={x:944,y:seats.board.y+51*i};
          hit(project(mark,1.42),.77*cam.scale,1.16*cam.scale,{...mark,board:true},1);
        }
        hit(project(exit,.18),1.46*cam.scale,.53*cam.scale,{...exit,door:true});
      }
      if(inside.goal)ring(project(inside.goal),gold,.26);
    }
    function stairs(){
      const {flight,now,p}=state;
      display.layer('stairs-'+flight.door.wing+flight.door.floor+flight.up+flight.down,w=>M.stairs(w,flight));
      const a=area.base;
      person('hero',a,student({moving:!!flight.velocity,phase:flight.offset*20*pi,climbing:true}),flight.velocity<0?pi/2:-pi/2);
      for(const d of [-1,1])if(d>0?flight.up:flight.down){
        const q=metres(M.stepPoint(d*.56),.4);
        // The camera passes each marker. Keep the labels on their own
        // side of the 54% tap boundary, clear of the pupil in portrait.
        const y=d>0?clamp(q.y,height*.215,height*.37):clamp(q.y,height*.64,height*.765);
        tag({x:q.x,y},(flight.door.floor+d)+'階へ',gold);
      }
    }
    // Ease through a shared threshold. Floor changes deliberately use a cut.
    function cameraTarget(span){
      const {view,inside,flight,hall,encounter,now,fullScene,p}=state;
      let target={lift:0,...area.base};
      const key=flight?'flight':view==='study'&&encounter?.outside?'corridor':view;
      target.overhead=key==='corridor'?1:0;
      // The dialogue is above the duel. Keep room for the name over the teacher,
      // while following the player's feet closely enough to clear the controls.
      const compact=key==='study'&&width>height&&height<600;
      target.short=compact&&!state.fight;
      // Look at the front of the right-hand blackboard in the classroom
      // and from the corridor. Leave the actor's world direction alone.
      const heading=area.turn+(key==='corridor'||key==='study'&&inside.floor==='classroom'?W.hallTurn:0);
      if(key==='study'){
        const center=area.to({x:480,y:354});
        const t=fullScene?1:compact&&state.fight ? .1 : clamp((width/height-.48)*.96,.18,inside.floor==='classroom'?.55:.83);
        target.x+=t*(center.x-target.x);target.y+=t*(center.y-target.y);
      }
      if(prior!==key){
        const door=(key==='study'&&prior==='corridor'||key==='corridor'&&prior==='study')&&hall;
        const auditorium=key==='study'&&prior==='walk'||key==='walk'&&prior==='study';
        const gate=(key==='road'&&prior==='walk'||key==='walk'&&prior==='road');
        motion=(door||gate||auditorium)&&focus&&Math.hypot(target.x-focus.x,target.y-focus.y)<12?
          {start:now,focus,turn,delta:Math.atan2(Math.sin(heading-turn),Math.cos(heading-turn)),duration:gate?.85:.44}:null;
        prior=key;
      }
      turn=heading;
      if(fullScene&&key==='study')motion=null;
      if(motion){
        const a=clamp((now-motion.start)/motion.duration,0,1),t=a*a*(3-2*a);
        turn=motion.turn+motion.delta*t;
        target.overhead=motion.focus.overhead+(target.overhead-motion.focus.overhead)*t;
        target.x=motion.focus.x+(target.x-motion.focus.x)*t;
        target.y=motion.focus.y+(target.y-motion.focus.y)*t;
        if(a===1)motion=null;
      }
      focus=target;
      return target;
    }
    function overlay(drawPerson=person){
      const {view,fight}=state;
      if(fight)JohokuCombat3D.draw({g,w:width,h:height,area,person:drawPerson,project,hit,tag,ring,pointer,visible,scale:cam.scale},state);
      if(view!=='north'&&view!=='sweets'&&!fight?.makeover)ring(metres(area.base),gold,.38);
    }
    function draw(ctx,w,h,s){
      g=ctx;state=s;width=w;height=h;marks=[];
      const {view,p,flight,fight,trip,hall,hero,inside,now,fullScene,encounter}=s;
      area=space(s);
      g.clearRect(0,0,w,h);
      if(view==='office'){
        prior=motion=null;
        if(fight){
          // Depth is 50 combat units per metre and width is 100. Looking
          // down at 30 degrees makes both axes match the movement keys.
          turn=area.turn;
          // From the threshold to the leader's health bar is 5.4 projected
          // metres. Reserve another 28 logical pixels for his name.
          const {top=.14,bottom=.76}=s.office.hud||{};
          const screenY=(h*(top+bottom)+28)/2;
          // The flagpole at (-9.84, 2.945) projects 4.77 m above the
          // centre. Keep its upper edge in even a short landscape view.
          const span=Math.max(6.95,5.4*w/Math.max(1,h*(bottom-top)-28),4.78*w/Math.max(1,screenY-6));
          cam=W.camera(w,h,{x:0,y:-5.4,screenY,tilt:pi/6},span,turn);
        }
        display.office(w,h,g.canvas.width/w,s.office,p,fight&&{actor:area.base,camera:cam.camera,time:s.office.time+fight.frame.time,draw:overlay});
        return;
      }
      const indoor=['corridor','study'].includes(view);
      const span=fullScene?Math.max(14,12.4*w/h):0;
      const target=cameraTarget(span);
      cam=display.start(w,h,target,turn,span,now,indoor,p.direction<0&&!indoor,g.canvas.width/w,area.base);
      if(view==='road'||view==='walk'){
        if(view==='road'||trip.actor.y>469)town();
        if(view==='walk'||p.m>R.length-45)campus();
        if(view==='walk')campusPins();
        if(!fight){
          const a=view==='road'?hero:trip.actor;
          person('hero',area.base,student(a),a.dir+area.turn);
        }
      }else if(flight)stairs();
      else if(indoor){
        if(view==='study'&&inside.service==='hall')campus();
        else if(hall&&(view==='corridor'||area.door))hallway();
        if(view==='study')room(inside,area);
        if(!fight){
          const a=view==='study'?inside.actor:hall.actor;
          person('hero',area.base,student(a),a.dir-area.turn);
        }
      }else plaza();
      if(!fight&&!flight){
        const place=view==='road'?hero:view==='walk'?trip:view==='corridor'?hall:view==='study'?inside:null;
        const to=view==='walk'?L.ground:area.to;
        place?.fallen?.forEach((a,i)=>{
          const look=view==='road'&&a.kind==='enemy'?{...a,kind:'rival'}:a;
          JohokuCombat3D.fighter(person,'fallen'+i,to,a,look);
        });
      }
      overlay();
      display.render();
    }
    return {uses,draw,point,project,displayMode:()=>classic?'classic':'auto',
      get active(){return active;},get failed(){return failed;},
      select(value){
        classic=value==='classic';
        if(classic&&display){
          // The paper view needs no meshes or shadow maps. Keep the context
          // reusable for a later switch without holding the old frame in memory.
          display.dispose();display=null;
          active=false;canvas.hidden=true;canvas.width=canvas.height=1;
          cam=area=state=marks=prior=motion=focus=null;
        }
      },
      get turning(){return !!motion;},
      get scale(){return cam?.scale;},
      get turn(){return turn;}};
  }
  globalThis.JohokuScene3D={create,space};
})();
