// Draw forecasts on the floor using the very same points that drive damage.
(() => {
  'use strict';
  const red='#ff8060',gold='#ffd17a',mint='#87efc9',tau=Math.PI*2;
  const offset=(a,angle,r,s=0)=>({x:a.x+r*Math.cos(angle)-s*Math.sin(angle),y:a.y+r*Math.sin(angle)+s*Math.cos(angle)});
  function fighter(person,key,to,a,look){
    const dir=look.dir||0,m=to(a),n=to(offset(a,dir,1));
    person(key,m,look,Math.atan2(n.y-m.y,n.x-m.x));
  }
  function draw({g,w,h,person,area,project,hit,tag,ring,pointer,visible,scale},s){
    const {fight,waypoint}=s;
    const hero=fight.player;
    const shape=(points,stroke,fill,line=2,z=.025)=>{
      g.beginPath();
      for(const a of points){
        const q=project(a,z);
        g.lineTo(q.x,q.y);
      }
      if(fill){g.closePath();g.fillStyle=fill;g.fill();}
      if(stroke){g.strokeStyle=stroke;g.lineWidth=line;g.stroke();}
    };
    function arc(a,r,start=0,end=tau){
      return Array.from({length:41},(_,i)=>offset(a,start+(end-start)*i/40,r));
    }
    function dot(q,r,color){
      g.beginPath();g.arc(q.x,q.y,r,0,tau);
      g.fillStyle=color;g.fill();
    }
    function words(q,text,color,size=17){
      g.font='bold '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
      g.textAlign='center';g.textBaseline='middle';g.lineWidth=4;
      g.strokeStyle='#1b100cef';g.strokeText(text,q.x,q.y);
      g.fillStyle=color;g.fillText(text,q.x,q.y);
    }
    function bar(q,percent,width=49,color='#e84e3b'){
      const x=Math.round(q.x-width/2),y=Math.round(q.y);
      g.fillStyle='#211412';g.fillRect(x-2,y-2,width+4,8);
      g.fillStyle='#4b3732';g.fillRect(x,y,width,4);
      g.fillStyle=color;g.fillRect(x,y,width*percent,4);
      g.fillStyle='#fce5ba';g.fillRect(x,y,width*percent,1);
    }
    g.save();
    g.lineJoin=g.lineCap='round';
    const frame=fight.frame;
    const {people,leader,time,focus,mastery,technique,entrance,trap}=frame;
    // Both field views use this pass. The damage numbers and warning lines
    // return on the first live frame instead of obscuring the jacket.
    if(frame.makeover){
      for(const {actor:a,appearance,chief} of people){
        fighter(person,a===hero?'hero':'opponent'+a.slot,area.to,a,appearance);
        if(chief){
          ring(project(a),gold,.62);
          const q=project(a,2.4),pupil=project(hero,2.1);
          const overlaps=Math.abs(q.x-pupil.x)<90&&Math.abs(q.y-pupil.y)<110;
          const y=overlaps?Math.min(q.y,pupil.y):q.y;
          words({x:q.x,y:y-20},leader+'　速さ1.5倍',gold,19);
        }
      }
      g.restore();
      return;
    }
    if(frame.hurt){
      const stain=g.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.hypot(w,h)*.5);
      stain.addColorStop(0,'#ad160000');stain.addColorStop(.61,'#ad160000');stain.addColorStop(1,'#ad16009c');
      g.fillStyle=stain;g.fillRect(0,0,w,h);
    }
    if(waypoint)ring(project(waypoint),mint,.22);
    if(frame.supply)tag(project(frame.supply,1.18),'チョーク補給',mint,{...frame.supply,board:true});
    function halo(a,progress){
      const outside=arc(a,a.radius),inside=arc(a,a.inner,tau,0);
      shape([...outside,...inside],null,'#ffa6274a');
      shape(outside,gold,null,2.5);
      shape(inside,gold,null,2.5);
      shape(arc(a,a.inner+(a.radius-a.inner)*progress),'#fff1d0',null,3);
    }
    function forecast(a){
      const {radius,type,dir,start,end,length}=a;
      const progress=Math.min(1,(time-start)/(end-start));
      const edge=progress>.8?'#ffebae':red;
      if(a.path){
        const tint=type==='rifle'?'#ffe0ee':type==='arrow'||type==='belt'?gold:'#ff90c0';
        shape(a.path,edge,'#e22c1c45',2.4);
        shape(a.path.map(p=>({x:a.x+progress*(p.x-a.x),y:a.y+progress*(p.y-a.y)})),tint,'#da342137',1.8);
      }else if(a.rays){
        function lane(ray){
          shape([ray,offset(ray,ray.dir,ray.range)],'#9b1c1aa8',null,5);
          shape([ray,offset(ray,ray.dir,ray.range*progress)],edge,null,2.5);
        }
        for(const ray of a.rays){
          lane(ray);
          if(ray.bounce)lane(ray.bounce);
        }
      }else if(type==='halo'){
        halo(a,progress);
      }else if(radius){
        shape(arc(a,radius),edge,'#cb22192f',2.6);
        shape(arc(a,radius*progress),red,'#d6312125');
      }else if(type==='dash'){
        const b=(r,u)=>offset(a,dir,r,u);
        shape([b(0,-44),b(length,-44),b(length,44),b(0,44)],'#b32014','#ee331c25',4.4);
        shape([b(0,-44),b(length,-44),b(length,44),b(0,44)],edge,'#d62b220e',1.65);
        for(let r=progress*58;r<length-16;r+=58)shape([b(r,-23),b(r+16,0),b(r,23)],edge,null,2.4);
      }
    }
    if(trap)shape(arc(trap,trap.radius),gold,'#ffcf5f27');
    for(const {actor:a} of people)if(a.cast)forecast(a.cast);
    if(entrance&&!people.some(x=>x.chief)){
      ring(project(entrance),red,.71);
      words(project(entrance,.63),'あと '+Math.max(1,Math.ceil(6-time))+' 秒',gold);
    }
    for(const item of frame.loot){
      const q=project(item,.27);
      ring(project(item),item.color);words(q,item.title,item.color,15);hit(q,71,42,item,1);
    }
    const pupilHead=project(hero,2.04),pupilFeet=project(hero);
    for(const {actor:a,appearance,chief,call} of people){
      const hero=a===fight.player,q=project(a);
      const kind=s.encounter?.street&&!hero&&!s.encounter.adult?'rival':appearance.kind;
      fighter(person,hero?'hero':'opponent'+a.slot,area.to,a,{...appearance,kind});
      if(hero||!a.resolve)continue;
      if(fight.friendly){
        ring(q,gold,.54);
        const label=project(a,2.11);
        bar(label,1,102,gold);words({x:label.x,y:label.y-16},leader,gold);
        continue;
      }
      const head=project(a,kind==='cartographer'?2.45:chief?2.11:1.97),color=a.weak>time?gold:red;
      if(!visible(q,70)){pointer(q,red,{x:a.x,y:a.y-23});continue;}
      // On a narrow screen the nearer fighter's bar can cross the pupil's
      // face. Lift the label only, leaving both feet and hit targets in place.
      const overlaps=Math.abs(head.x-pupilHead.x)<(chief?73:44)&&head.y>pupilHead.y&&head.y<pupilFeet.y+20;
      const top=overlaps?{x:head.x,y:pupilHead.y}:head;
      ring(q,a===focus?'#fff0b8':color,chief?.54:.42);
      bar(top,a.resolve/a.max,chief?102:46,a.weak>time?'#d9a84b':'#e53d26');
      if(a.cast||chief)words({x:top.x,y:top.y-16},a.cast?.text||call||leader,a.cast||call?gold:'#fff3d1');
      hit(project(a,.82),Math.max(43,scale*.97),Math.max(58,scale*1.68),{x:a.x,y:a.y-23},7);
    }
    const size=Math.min(1.45,Math.max(.72,scale/77));
    for(const {actor:a} of people)if(a.cast?.from||a.cast?.type==='ball')JohokuCombat.drawShot(g,a.cast,project,time,size);
    for(const a of frame.shots)JohokuCombat.drawShot(g,a,project,time,size);
    for(const a of mastery?.rays||[])if(!a.spent){
      dot(project(a,.87),5,a.color||mint);
      shape([a,offset(a,a.dir,mastery.back?32:-32)],'#fbffe6b7',null,3,.87);
    }
    if(technique?.until>time){
      const id=technique.id;
      if(id==='basket'){
        const r=Math.min(1,(time-technique.start)/.45);
        const a={x:technique.fromX+(technique.x-technique.fromX)*r,y:technique.fromY+(technique.y-technique.fromY)*r};
        dot(project(a,.86+1.8*Math.sin(Math.PI*r)),8,'#ef9245');
      }else ring(project(hero),mint,.57);
    }
    for(const fx of frame.effects){
      const t=fx.age/fx.life,color=fx.color||mint;
      g.save();g.globalAlpha=1-t*t;
      if(fx.type==='shout'){
        for(const n of [0,.16,.32])if(t>n)
          shape(arc(fx,fx.radius*Math.sqrt(t-n)),n?gold:'#fff1d0',null,4-2*t,1.44*(1-t));
      }else if(fx.type==='belt'){
        shape([fx,fx.target],gold,null,12*size,.72);
        shape([fx,fx.target],color,null,9*size,.72);
      }else if(fx.path){
        const saber=fx.type==='saber',rifle=fx.type==='rifle';
        const stroke=saber?fx.path.slice(1):[rifle?fx.muzzle:fx,fx.target];
        const z=saber?1.05:1.335;
        if(saber)shape(fx.path,null,color+'4d',1,z);
        g.globalCompositeOperation='lighter';
        const size=(rifle?1:.65)*(1-t*.7);
        shape(stroke,color+'47',null,20*size,z);
        shape(stroke,color,null,7*size,z);
        shape(stroke,'#fffbe6',null,2.4*size,z);
        dot(project(stroke[stroke.length-1],z),6*(1-t),color);
      }
      if(fx.type==='halo')halo(fx,1-t);
      if(fx.type==='ring')shape(arc(fx,fx.range*Math.sqrt(t)),gold,'#e8b6541c',3);
      if(fx.type==='sweep')shape(arc({...fx,y:fx.y+32},fx.range||94,fx.dir-1.4,fx.dir-1.4+2.8*Math.sqrt(t)),gold,null,4,.83);
      if(fx.type==='trail'||fx.type==='skill'){
        const a={x:fx.x,y:fx.y+30},b={x:fx.tx,y:fx.ty+30};
        shape([a,b],color,null,2.5,.89);
        dot(project({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},.89),4,'#fffce4');
      }
      if(fx.type==='drop'){
        const {target}=fx,from=fx.from||target;
        const q=project({x:from.x+(target.x-from.x)*t,y:from.y+(target.y-from.y)*t},2.9-1.45*t);
        g.translate(q.x,q.y);g.rotate(t*2);g.fillStyle='#274674';g.fillRect(-12,-5,24,10);
        g.fillStyle='#b98244';g.fillRect(-12,-6,24,3);
      }
      if(fx.type==='burst'){
        const q=project(fx,.87+t*.88);
        if(fx.radius)for(let i=0;i<10;i++){
          const r=Math.min(60,fx.radius*.53)*Math.sqrt(t),a=i*tau/10+fx.x;
          dot({x:q.x+Math.cos(a)*r,y:q.y+Math.sin(a)*r*.76},2.5*(1-t),color);
        }
        if(fx.text)words(q,fx.text,color,18);
      }
      g.restore();
    }
    g.restore();
  }
  globalThis.JohokuCombat3D={draw,fighter};
})();
