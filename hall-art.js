// A row of upright door bays and a sealed concrete floor in oblique projection.
// Pupil feet, pointer targets, light and the sliding door all share one transform.
(() => {
  'use strict';
  const H=JohokuHall;
  const sx=.43,sy=.82,tilt=-.225;
  const bay=H.stride;
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  function camera(h,w,height){
    const a=h.actor;
    return {x:w*.5-a.x-a.y*sx, y:Math.max(233,height*.55-a.y*.5-36)-a.x*tilt};
  }
  function point(h,w,height,x,y){
    const c=camera(h,w,height);
    x-=c.x;y-=c.y;
    const depth=(y-tilt*x)/(sy-tilt*sx);
    const door=h.doors.find(d=>(d.year||d.link) && Math.abs(x-d.x)<(d.link==='stairs'?142:105) && depth>=-271 && depth<24);
    return door?{door}:{x:x-sx*depth,y:depth};
  }

  const serif='"Hiragino Mincho ProN","Yu Mincho",serif';
  const sand='#ffe2a1', iron='#261d16';
  function rect(g,color,x,y,w,h) {g.fillStyle=color;g.fillRect(x,y,w,h);}
  function ellipse(g,color,x,y,rx,ry,angle=0){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.fill();
  }
  function metal(g,x,y,w,h){
    const color=g.createLinearGradient(x,y,x+w,y);
    for(const [point,shade] of [[0,'#202328'],[.2,'#909692'],[.28,'#efdfc5'],[.45,'#565e5d'],[.93,'#373e40'],[1,'#0b0d10']])color.addColorStop(point,shade);
    rect(g,color,x,y,w,h);
  }
  function sign(g,door,marked,near){
    const x=door.x,y=door.link==='stairs'?-216:-193;
    const brass=g.createLinearGradient(x-64,y-23,x+57,y+17);
    for(const [n,c] of [[0,'#a6814b'],[.31,'#f9da98'],[.55,'#986a36'],[.88,'#e1b670'],[1,'#f5e5bc']])brass.addColorStop(n,c);
    rect(g,'#0604018a',x-62,y-18,127,47);
    rect(g,'#160d08',x-64,y-22,128,45);
    rect(g,brass,x-63,y-21,126,41);
    rect(g,marked?'#691d18':near?'#293e3c':'#221d19',x-60,y-18,120,35);
    for(const d of [-1,1]){
      ellipse(g,'#050504',x+52*d,y,2.5,2.8);
      ellipse(g,brass,x+52*d,y-1,2.2,2.3);
    }
    g.fillStyle=marked?'#fff4d4':sand;
    g.textAlign='center';g.textBaseline='middle';g.font='bold 22px '+serif;
    g.fillText(door.label,x,y,92);
    if(marked){
      g.beginPath();g.moveTo(x-58,y+19);g.lineTo(x-34,y+19);
      g.lineTo(x-34,y+66);g.lineTo(x-46,y+56);g.lineTo(x-58,y+66);g.closePath();
      g.fillStyle='#811d11';g.fill();g.strokeStyle='#d5a15e';g.lineWidth=1;g.stroke();
      g.font='bold 21px '+serif;g.fillStyle='#ffdd99';g.fillText('!',x-46,y+38);
    }
  }
  function figure(g,p,time,u,lead,size,honors=false) {
    const x=u.x,y=u.y;
    g.save();g.translate(x,y);
    ellipse(g,'#130e0a4d',-size*.25,size*.10,size*.54,size*.098,-.36);
    ellipse(g,'#110e0ed4',0,2,size*.20,size*.063);
    if(lead){
      g.lineWidth=1.4;g.strokeStyle='#ffdb94';
      for(const r of [1,1.19]){
        g.beginPath();g.ellipse(0,1,24*r,11*r,0,0,2*Math.PI);g.stroke();
        g.strokeStyle='#c08446ad';
      }
      for(let i=0;i<4;i++)ellipse(g,'#ffe1a3',Math.sin(i*Math.PI/2)*27,1+Math.cos(i*Math.PI/2)*12,2,2);
    }
    JohokuPeople.draw(g,0,0,{kind:lead?'hero':'student',height:size,year:lead?p.year:u.year,dir:u.dir,phase:u.phase,t:time,
      variant:u.variant||0,honors:!lead&&honors,moving:u.moving,bald:lead&&p.bald,hasBag:!lead||!p.bag,outfit:lead?p.outfit:'standard'});
    g.restore();
  }
  function dust(g,w,h,time){
    for(let i=0;i<68;i++){
      const x=(i*111.9+9*Math.sin(time*.33+i)+10)%w,y=(i*59.8+h*.6+time*(1+i%4))%h;
      const alpha=.23+.18*Math.sin(i*.62+time*.75);
      ellipse(g,'rgba(255,225,169,'+alpha+')',x,y,.5+i%3*.32,.6+i%3*.33);
    }
  }
  // Blend the overlapping ends once, so the diagonal bands of daylight continue
  // across the concrete without a visible join as the camera tracks the pupil.
  let floor;
  function floorTile(img){
    const tile=document.createElement('canvas');
    tile.width=1138;tile.height=504;
    const ctx=tile.getContext('2d');
    const seam=ctx.createLinearGradient(0,0,img.naturalWidth-tile.width,0);
    seam.addColorStop(0,'transparent');seam.addColorStop(1,'black');
    ctx.drawImage(img,0,-488);
    ctx.globalCompositeOperation='destination-in';
    rect(ctx,seam,0,0,tile.width,tile.height);
    ctx.globalCompositeOperation='destination-over';
    ctx.drawImage(img,-tile.width,-488);
    return tile;
  }
  function draw(g,w,height,h,p,t,target){
    const img=document.getElementById('hallwayArt');
    const stairs=document.getElementById('stairsArt');
    const c=camera(h,w,height),a=h.actor,near=h.near;
    const left=Math.floor((-c.x-445)/bay), right=Math.ceil((w-c.x+245)/bay);
    const min=left*bay,max=(right+1)*bay;
    rect(g,'#14110e',0,0,w,height);
    if(!img.naturalWidth)return;
    const active=h.goal?.action;
    g.save();
    g.translate(c.x,c.y);
    if(!floor)floor=floorTile(img);
    g.save();g.transform(1,tilt,sx,sy,0,0);
    for(let i=Math.floor(left/2.5);i<=Math.ceil(right/2.5);i++){
      const x=i*bay*2.5-bay*.5;
      g.drawImage(floor,x,-1,bay*2.5+1,355);
    }
    for(const door of h.doors){
      if(door.x<min||door.x>max)continue;
      if(target===door.label||door===near){
        const beam=g.createLinearGradient(0,0,0,135);
        beam.addColorStop(0,door.label===target?'#ff9e22ab':'#fff3b73d');
        beam.addColorStop(1,'#ffbc3400');
        g.fillStyle=beam;
        g.beginPath();g.moveTo(door.x-84,0);g.lineTo(door.x+84,0);
        g.lineTo(door.x+50,135);g.lineTo(door.x-159,135);g.fill();
        rect(g,sand,door.x-84,0,168,2);
      }
    }
    if(h.goal){
      g.beginPath();g.moveTo(a.x,a.y);g.lineTo(h.goal.x,h.goal.y);g.setLineDash([2,10]);
      g.strokeStyle='#ffe0adcc';g.lineWidth=2;g.stroke();g.setLineDash([]);
      ellipse(g,sand,h.goal.x,h.goal.y,5,5);
    }
    g.restore();
    g.save();g.transform(1,tilt,0,1,0,0);
    for(let i=left;i<=right;i++){
      const x=i*bay;
      const door=h.doors[i];
      if(!door){
        g.drawImage(img,990,0,209,485,x-bay*.5,-256,bay+1,256);
        rect(g,'#1917139c',x-bay*.5,-256,bay+1,256);
        continue;
      }
      if(door.link==='stairs'&&stairs.naturalWidth){
        g.drawImage(stairs,x-bay*.5,-256,bay+1,256);
        sign(g,door,false,near===door);
        continue;
      }
      // Reuse the textured wall, preserving unique bulletin panels between bays.
      g.drawImage(img,514,0,570,485,x-bay*.5,-256,bay+1,256);
      if(i%3===0)g.drawImage(img,395,0,236,485,x+101,-256,136,256);
      if(i%3===1)g.drawImage(img,967,0,230,485,x+98,-256,137,256);
      const opened=active===door?clamp(1-Math.hypot(a.x-x,a.y)/125,0,1):
        near===door?clamp((72-a.y)/92,0,.68):0;
      if(opened>0&&(door.year||door.link)){
        const gap=79*opened;
        rect(g,'#20150c',x-84,-166,170,166);
        const light=g.createLinearGradient(x,-161,x,-1);
        light.addColorStop(0,'#ffe2ab');light.addColorStop(.39,'#fff0c3');
        light.addColorStop(.72,'#d79551');light.addColorStop(1,'#6d3e20');
        rect(g,light,x-80,-161,160,159);
        rect(g,'#6a3c2077',x-5,-160,8,109);
        rect(g,'#5c381844',x-80,-90,160,6);
        rect(g,'#42291799',x-80,-56,160,6);
        for(const s of [-1,1]){
          const dx=x+(s<0?-84:0)+s*gap;
          g.drawImage(img,s<0?653:800,167,146,315,dx,-166,85,165);
        }
      }
      sign(g,door,target===door.label,near===door);
      if(H.senior(door,p.year)){
        // Tapping a distant door can take the pupil straight over its threshold.
        rect(g,'#ecb46d',x-66,-163,132,26);
        rect(g,'#701f15',x-64,-161,128,22);
        g.fillStyle='#ffeac1';g.font='bold 14px sans-serif';
        g.fillText(door.tag==='高入生'?'高入生と対決':'上級生と対決',x,-150);
      }else if(door.tag && door.tag!=='普通教室'){
        rect(g,'#23221be6',x-41,-162,82,22);
        g.fillStyle='#efdda5';g.font='bold 13px sans-serif';g.fillText(door.tag,x,-151);
      }
    }
    // A narrow metal strip on the concrete lintel catches the daylight.
    rect(g,'#101316',min-200,-272,max-min+200,17);
    rect(g,'#707672',min-200,-259,max-min+200,3);
    const shade=g.createLinearGradient(0,-258,0,-55);
    shade.addColorStop(0,'#0a0908ac');shade.addColorStop(1,'#1c0b0300');
    rect(g,shade,min-200,-258,max-min+200,207);
    g.restore();

    const cast=[];
    for(let i=0;i<h.doors.length;i++){
      const x=bay*i+(i%2===0?134:-37)+Math.cos(t*.6+i*2.5)*57;
      const y=65+(i*91)%160;
      if(x<min||x>max||Math.hypot(a.x-x,a.y-y)<71)continue;
      cast.push({x,y,variant:i+1,phase:t*3.6+i,dir:Math.sin(t*.6+i*2.5)<0?-.24:2.92,moving:true});
    }
    cast.push(a);
    const z=u=>u.y*sy+u.x*tilt;
    for(const u of cast.sort((a,b)=>z(a)-z(b))){
      const door=h.doors[Math.round(u.x/bay)];
      const year=door?.year||h.anchor.year||1+(u.variant||0)%6;
      figure(g,p,t,{...u,year,x:u.x+u.y*sx,y:z(u)},u===a,u===a?122:119+u.variant%6,door?.tag==='選抜クラス');
    }
    // Foreground classroom windows are a separate plane, in front of the cast.
    g.save();g.transform(1,tilt,0,1,sx*307,sy*307);
    rect(g,'#191d20',min,0,max-min,380);
    for(let i=left*2;i<=right*2;i++)g.drawImage(img,i%2?668:818,185,117,136,i*bay*.5-7,0,bay*.5+1,108);
    const glass=g.createLinearGradient(0,0,0,108);
    glass.addColorStop(0,'#19252d9e');glass.addColorStop(1,'#0d171ce8');
    rect(g,glass,min,0,max-min,109);
    rect(g,'#212528',min,-9,max-min,11);
    rect(g,'#838a84',min,-8,max-min,2);
    rect(g,'#d7c8aa4a',min,-4,max-min,1);
    for(let i=left*2;i<=right*2;i++)metal(g,i*bay*.5-12,3,10,101);
    g.restore();g.restore();

    const vignette=g.createRadialGradient(w*.5,height*.52,Math.min(w,height)*.17,w*.5,height*.51,Math.hypot(w,height)*.56);
    vignette.addColorStop(0,'#130b0400');vignette.addColorStop(.66,'#0b0c111a');vignette.addColorStop(1,'#070708bc');
    rect(g,vignette,0,0,w,height);dust(g,w,height,t);
  }
  function desk(g,u){
    const seats=document.getElementById('desksArt');
    const cell=seats.naturalWidth/4;
    if(!cell)return;
    const x=u.x,y=u.y-78,col=u.tile%4,cx=[126,124,120,118][col];
    const unit=cell/240;
    ellipse(g,'#120f0c66',x+6,u.y-6,56,11,.16);
    ellipse(g,'#211a1586',x,u.y-4,38,7);
    // Extend the varnished top and space the two steel legs apart using the
    // empty desk cell. Readers, books and bags retain their natural shapes.
    g.drawImage(seats,3*cell,0,cell,112*unit,x-90,y,184,39.2);
    for(const side of [-1,1]){
      g.drawImage(seats,3*cell+(112+side*60)*unit,109*unit,15*unit,106*unit,
        x-5+side*48,y+38,9,37);
    }
    const left=col*cell;
    if(u.tile>=4){
      g.save();g.beginPath();
      g.rect(x-19,y,38,24);
      g.rect(x-28,y+23,56,23);
      g.rect(x-20,y+45,40,40);
      g.clip();
      g.drawImage(seats,left,cell,cell,cell,x-cx*.35,y,84,84);
      g.restore();
    }else{
      const half=[56,33,45,0][col];
      if(half){
        const top=[36,44,28][col],h=[58,37,73][col];
        g.drawImage(seats,left+(cx-half)*unit,top*unit,half*2*unit,h*unit,
          x-half*.35,y+top*.35,half*.7,h*.35);
      }
      g.drawImage(seats,left+(cx-55)*unit,112*unit,110*unit,128*unit,x-22,y+39,44,45);
      if(col===2)g.drawImage(seats,left+180*unit,108*unit,42*unit,84*unit,x+47,y+38,16,29);
    }
  }
  function study(g,inside,p,time){
    const room=H.room(inside.label);
    JohokuRooms.draw(g,inside.floor,{time,year:room?.year||p.year,label:inside.label,armed:inside.armed});
    if(!room){
      if(inside.floor==='infirmary')JohokuPeople.draw(g,540,305,{kind:'passer',height:101,dir:2.57,variant:2,t:time,hasBag:false});
      figure(g,p,time,inside.actor,true,89,false);
      return;
    }
    const a=inside.actor;
    const idle={x:336,y:193,variant:3,dir:2.6,phase:0,moving:false};
    const other={x:287,y:210,variant:1,dir:-.55,phase:0,moving:false};
    const people=[idle,other].filter(n=>Math.hypot(a.x-n.x,a.y-n.y)>48);
    for(const u of people)u.year=room.year;
    for(const u of [...people,a,...inside.desks].sort((a,b)=>a.y-b.y)){
      if(u.tile===undefined){
        figure(g,p,time,u,u===a,u===a?89:86+u.variant%6,room.tag==='選抜クラス');
      }else desk(g,u);
    }
    dust(g,960,600,time);
  }
  // Coordinates are the actual stair nosings in the 490-unit reference image.
  // The nearer steps project taller. Keep each footfall attached to a tread.
  const nosings=[476,448,423,398,374,352,331,312,294,277,261,247];
  function stairPose(flight){
    const {offset,velocity}=flight;
    const down=offset<0||(!offset&&(flight.goal<0||!flight.up));
    const z=down?1+offset:offset;
    const phase=z*(nosings.length-1),i=Math.min(Math.floor(phase),nosings.length-2);
    const f=phase-i;
    const y=nosings[i]+(nosings[i+1]-nosings[i])*f*f*(3-2*f);
    return {x:162+22*z,y,z,phase,down:velocity?velocity<0:down};
  }
  function stairs(g,w,h,flight,p,time){
    const pic=document.getElementById('stairsArt');
    const u=stairPose(flight);
    const scale=Math.min(w/315,h/354);
    const dx=w*.5-scale*(u.x+Math.min(57,w/scale*.1)),dy=h*.69-scale*u.y;
    g.save();
    g.translate(dx,dy);g.scale(scale,scale);
    rect(g,'#373733',-1000,-1000,2400,2400);
    if(pic?.naturalWidth){
      // Extend the plaster to the sides of the stairwell on wide displays.
      const k=pic.naturalWidth/490;
      g.drawImage(pic,0,0,29*k,490*k,-1000,0,1001,490);
      g.drawImage(pic,461*k,0,28*k,490*k,489,0,1000,490);
      g.drawImage(pic,0,0,490,490);
    }
    const floor=g.createLinearGradient(0,490,0,670);
    floor.addColorStop(0,'#6a6459');floor.addColorStop(.11,'#a69c88');floor.addColorStop(1,'#24231f');
    rect(g,floor,-1000,490,2400,700);
    for(let x=-540;x<=1120;x+=94){
      g.strokeStyle='#1e1d1a77';g.lineWidth=1;g.beginPath();g.moveTo(x,490);g.lineTo(x*2-240,740);g.stroke();
    }
    for(const y of [513,549,607,701])rect(g,'#3d3833aa',-900,y,2400,1.3);
    const shadow=1-u.z*.32;
    ellipse(g,'#1b171489',u.x+7,u.y+2,32*shadow,6*shadow);
    ellipse(g,'#1c1913a3',u.x,u.y,17*shadow,4*shadow);
    JohokuPeople.draw(g,u.x,u.y,{kind:'hero',year:p.year,dir:u.down?1.49:-1.49,
      height:147*shadow,phase:u.phase*Math.PI*(u.down?-1:1),moving:!!flight.velocity,
      t:time,outfit:p.outfit,bald:p.bald,hasBag:!p.bag,climbing:true});
    g.restore();
    const shade=g.createRadialGradient(w*.44,h*.5,Math.min(w,h)*.14,w*.46,h*.51,Math.hypot(w,h)*.59);
    shade.addColorStop(0,'#05030100');shade.addColorStop(.6,'#100b0422');shade.addColorStop(1,'#0b0806ec');
    rect(g,shade,0,0,w,h);
    dust(g,w,h,time);
  }
  globalThis.JohokuHallArt={point,draw,study,desk,stairs,stairPose};
})();
