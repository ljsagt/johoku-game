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
    const {fight,errand,inside,trip,waypoint}=s;
    const hero=fight?.player||inside?.actor||JohokuLocations3D.pitch.locate(trip.actor);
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
    if(errand){
      const {runners,pens,ring:field,ready,range,time,cast}=errand.frame;
      for(const [i,a] of runners.entries()){
        person('runner'+i,area.to(a),{moving:true,sport:'track',phase:time*12,variant:i},a.sign*Math.PI/2);
        ring(project(a),red,.45);
      }
      if(field){
        shape(arc(hero,range),ready?mint:gold,'#74d1e021');
        for(const a of pens){
          const q=project(a,.68);
          shape([a,offset(a,-.54,29)],'#ce2919',null,5,.68);
          dot(q,5,'#fff0cf');dot(q,3,red);
        }
        if(cast&&time-cast.born<.36)shape(arc(cast,range*Math.sqrt((time-cast.born)/.36)),mint,'#e7fff336');
      }
      for(const t of errand.targets){
        const color=t.lit?'#fff68b':gold;
        const q=project(t);
        ring(q,color,t.lit?.65:.43);
        if(t.lit)dot(q,12,'#ffe468');
        const z=t.kind==='gate'?1.72:t.kind==='desk'?1.13:.8;
        const label=project(t,z);
        tag(label,t.label,color,t,t.lit);
        hit(q,65,62,t,2);
        if(t.lit||t.active&&s.p.year!==1)pointer(q,color,t);
      }
      g.restore();return;
    }
    const frame=fight.frame;
    const {people,leader,time,focus,inspector,cards,mastery,technique,entrance,trap}=frame;
    if(frame.hurt){
      const stain=g.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.hypot(w,h)*.5);
      stain.addColorStop(0,'#ad160000');stain.addColorStop(.61,'#ad160000');stain.addColorStop(1,'#ad16009c');
      g.fillStyle=stain;g.fillRect(0,0,w,h);
    }
    if(waypoint)ring(project(waypoint),mint,.22);
    if(inspector){
      const a=inspector;
      shape([a,...arc(a,250,a.dir-.56,a.dir+.56)],gold,frame.alert>.45?'#ed68085e':'#ffda8143');
      for(const item of cards){
        tag(project(item,.73),item.text,gold,item);ring(project(item),gold,.45);
      }
      bar(project(a,2.09),frame.alert,80,gold);
      if(!cards.length)tag(project({x:480,y:168},1.32),'掲示板',mint,{x:480,y:168});
    }
    function halo(a,progress){
      const outside=arc(a,a.radius),inside=arc(a,a.inner,tau,0);
      shape([...outside,...inside],null,'#ffa6274a');
      shape(outside,gold,null,2.5);
      shape(inside,gold,null,2.5);
      shape(arc(a,a.inner+(a.radius-a.inner)*progress),'#fff1d0',null,3);
    }
    function forecast(a,chief){
      const {radius,type,dir,start,end,length}=a;
      const progress=Math.min(1,(time-start)/(end-start));
      const edge=progress>.8?'#ffebae':red;
      if(a.path){
        const tint=type==='rifle'?'#ffe0ee':type==='arrow'?gold:'#ff90c0';
        shape(a.path,edge,'#e22c1c45',2.4);
        shape(a.path.map(p=>({x:a.x+progress*(p.x-a.x),y:a.y+progress*(p.y-a.y)})),tint,'#da342137',1.8);
      }else if(a.rays){
        for(const {dir,range} of a.rays){
          shape([a,offset(a,dir,range)],'#9b1c1aa8',null,5);
          shape([a,offset(a,dir,range*progress)],edge,null,2.5);
        }
      }else if(type==='halo'){
        halo(a,progress);
      }else if(radius){
        shape(arc(a,radius),edge,'#cb22192f',2.6);
        shape(arc(a,radius*progress),red,'#d6312125');
        if(type==='three'){
          const q=project({x:a.from.x+(a.x-a.from.x)*progress,y:a.from.y+(a.y-a.from.y)*progress},
            1.48*(1-progress)+2.36*Math.sin(progress*Math.PI));
          const r=Math.max(5,.135*scale);
          dot(q,r+1.2,'#492317');dot(q,r,'#ed822e');
          g.strokeStyle='#603323';g.lineWidth=1.4;
          g.beginPath();g.arc(q.x-r,q.y,r*1.14,-.8,.8);g.stroke();
        }
      }else if(type==='dash'){
        const b=(r,u)=>offset(a,dir,r,u);
        shape([b(0,-44),b(length,-44),b(length,44),b(0,44)],'#b32014','#ee331c25',4.4);
        shape([b(0,-44),b(length,-44),b(length,44),b(0,44)],edge,'#d62b220e',1.65);
        for(let r=progress*58;r<length-16;r+=58)shape([b(r,-23),b(r+16,0),b(r,23)],edge,null,2.4);
      }else{
        const angle=type==='pen'?Math.PI:type==='pages'?.7425:type==='letter'?.58:chief&&type!=='baton'?.29:0;
        const d=type==='pen'?245:chief?380:290;
        if(angle)shape([a,...arc(a,d,dir-angle,dir+angle)],null,'#ed301821');
        const n=type==='pen'?12:type==='pages'?10:type==='letter'?5:angle?3:1;
        for(let i=0;i<n;i++){
          const theta=dir-angle+angle*2*i/(n===12?n:Math.max(1,n-1));
          shape([a,offset(a,theta,d)],'#9b1c1aa8',null,4);
          shape([a,offset(a,theta,d*progress)],edge,null,1.7);
        }
      }
    }
    if(trap)shape(arc(trap,trap.radius),gold,'#ffcf5f27');
    for(const {actor:a,chief} of people)if(a.cast)forecast(a.cast,chief);
    if(entrance&&!people.some(x=>x.chief)){
      ring(project(entrance),red,.71);
      words(project(entrance,.63),'あと '+Math.max(1,Math.ceil(6-time))+' 秒',gold);
    }
    for(const item of frame.loot){
      const q=project(item,.27);
      ring(project(item),item.color);words(q,item.title,item.color,15);hit(q,71,42,item,1);
    }
    for(const {actor:a,appearance,chief} of people){
      const hero=a===fight.player,q=project(a);
      const kind=s.encounter?.street&&!hero&&!s.encounter.adult?'rival':appearance.kind;
      fighter(person,hero?'hero':'opponent'+a.slot,area.to,a,{...appearance,kind});
      if(hero||a===inspector||!a.resolve)continue;
      if(fight.friendly){
        ring(q,gold,.54);
        const label=project(a,2.11);
        bar(label,1,102,gold);words({x:label.x,y:label.y-16},leader,gold);
        continue;
      }
      const top=project(a,kind==='cartographer'?2.45:chief?2.11:1.97),color=a.weak>time?gold:red;
      if(!visible(q,70)){pointer(q,red,{x:a.x,y:a.y-23});continue;}
      ring(q,a===focus?'#fff0b8':color,chief?.54:.42);
      bar(top,a.resolve/a.max,chief?102:46,a.weak>time?'#d9a84b':'#e53d26');
      if(a.cast||chief)words({x:top.x,y:top.y-16},a.cast?.text||leader,a.cast?gold:'#fff3d1');
      hit(project(a,.82),Math.max(43,scale*.97),Math.max(58,scale*1.68),{x:a.x,y:a.y-23},7);
    }
    for(const a of frame.shots){
      if(a.type==='desk'){
        JohokuCombat.drawDesk(g,a,project);
        continue;
      }
      const q=project(a,.94);
      const tail=project({x:a.x-a.vx*.057,y:a.y-a.vy*.057},.94);
      g.beginPath();g.moveTo(tail.x,tail.y);g.lineTo(q.x,q.y);g.lineWidth=4;g.strokeStyle='#e64220bf';g.stroke();
      if(a.glyph){
        dot(q,14,a.type==='lambda'?mint:gold);
        dot(q,12,'#161719');
        words(q,a.glyph,'#fff1d0',16);
      }else{dot(q,6,'#8b2115');dot(q,3.3,gold);}
    }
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
      if(fx.path){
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
