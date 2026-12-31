// Legacy Canvas rendering of the same linked corridors as the WebGL scene.
// Project both floor taps and wall signs through the player's actual position.
(() => {
  'use strict';
  const H=JohokuHall;
  const sx=-.32,sy=.68,tilt=.216;
  const chaseHits=new WeakMap();
  function project(h,w,height,x,y){
    x-=h.actor.x;
    y-=h.actor.y;
    return {x:w*.5+x+y*sx,y:height*.57+y*sy+x*tilt};
  }
  function plaque(h,w,height,d){
    const p=project(h,w,height,d.x,d.y);
    if(d.dy===-1)p.y-=164;
    else if(d.dx===-1){p.x-=44;p.y-=119;}
    else if(d.dx===1)p.x+=69;
    else p.y+=42;
    return p;
  }
  function point(h,w,height,x,y){
    const hit=chaseHits.get(h)?.find(m=>Math.abs(m.x-x)<m.w&&Math.abs(m.y-y)<m.h);
    if(hit)return hit.to;
    const u=x-w*.5,v=y-height*.57;
    const depth=(v-tilt*u)/(sy-tilt*sx);
    const floor={x:h.actor.x+u-sx*depth,y:h.actor.y+depth};
    const threshold=h.pick(floor.x,floor.y);
    if(threshold)return {...H.inset(threshold),door:threshold};
    if(!h.walkable(floor.x,floor.y)){
      for(const door of h.doors){
        if(!door.year&&!door.link)continue;
        const sign=plaque(h,w,height,door);
        if(Math.abs(x-sign.x)<=72&&Math.abs(y-sign.y)<35||
          door.dy===-1&&Math.abs(x-sign.x)<67&&y>=sign.y&&y<sign.y+166)
          return {...H.inset(door),door};
      }
    }
    return floor;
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
    const x=0,y=0;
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
    JohokuPeople.draw(g,0,0,{...u,kind:lead?'hero':u.kind||'student',height:size,year:lead?p.year:u.year,t:time,
      variant:u.variant||0,honors:!lead&&honors,face:lead?p.face:undefined,makeover:lead&&p.makeover,bald:lead&&p.bald,hasBag:lead?!p.bag:u.hasBag!==false,outfit:lead?p.outfit:'standard'});
    g.restore();
  }
  function dust(g,w,h,time){
    for(let i=0;i<68;i++){
      const x=(i*111.9+9*Math.sin(time*.33+i)+10)%w,y=(i*59.8+h*.6+time*(1+i%4))%h;
      const alpha=.23+.18*Math.sin(i*.62+time*.75);
      ellipse(g,'rgba(255,225,169,'+alpha+')',x,y,.5+i%3*.32,.6+i%3*.33);
    }
  }
  let floor,lockers;
  function lockerBank(){
    const sheet=document.createElement('canvas');
    sheet.width=216;sheet.height=124;
    const g=sheet.getContext('2d');
    rect(g,'#43463f',0,0,216,124);
    const face=g.createLinearGradient(0,0,20,124);
    face.addColorStop(0,'#ecdcac');face.addColorStop(.65,'#cfbe91');face.addColorStop(1,'#948369');
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      const x=1+i*27,y=3+j*29;
      rect(g,face,x,y,25,27);
      rect(g,'#fdf4dd',x+3,y+5,10,3);
      rect(g,'#4e4738',x+18,y+8,4,11);
      rect(g,'#d8d6bc',x+19,y+10,1,6);
      rect(g,'#dacfa9',x,y,25,1);
    }
    rect(g,'#f9ecc2',0,0,216,2);
    return sheet;
  }
  // Blend the overlapping ends once, so the diagonal bands of daylight continue
  // across the concrete without a visible join as the camera tracks the pupil.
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
  function draw(g,w,height,h,p,t,target,chasing=false){
    chaseHits.delete(h);
    const img=document.getElementById('hallwayArt');
    const stairs=document.getElementById('stairsArt');
    const origin=project(h,w,height,0,0),a=h.actor,near=h.near;
    rect(g,'#201d1a',0,0,w,height);
    if(!img.naturalWidth)return;
    if(!floor)floor=floorTile(img);
    if(!lockers)lockers=lockerBank();
    // Carry the lower storeys under the near edge of the cutaway. Draw
    // these first so the opposite side of an inside turn stays walkable.
    for(const wall of h.walls){
      const {dx,dy,width}=wall;
      if(dx+dy<0)continue;
      const u=project(h,w,height,wall.x,wall.y);
      g.save();
      g.transform(-dy+dx*sx,-dy*tilt+dx*sy,0,1,u.x,u.y);
      const levels=h.anchor.floor-1;
      rect(g,'#615e52',-width/2,0,width,levels*198+39);
      for(let level=0;level<levels;level++){
        const top=level*198+33;
        rect(g,'#353b39',-width/2,top,width,121);
        rect(g,'#635f53',-width/2,top+43,width,4);
        rect(g,'#807967',-width/2,top+121,width,7);
        rect(g,'#393831',-width/2,top+129,width,8);
        for(let x=-width/2;x<=width/2-8;x+=86){
          const pillar=Math.round((x+width/2)/86)%3===0;
          rect(g,pillar?'#797363':'#625f54',x,top-3,pillar?17:4,126);
        }
      }
      const shade=g.createLinearGradient(0,0,0,340);
      shade.addColorStop(0,'#23191333');
      shade.addColorStop(1,'#131110ee');
      rect(g,shade,-width/2,0,width,levels*198+39);
      g.restore();
    }
    g.save();
    g.transform(1,tilt,sx,sy,origin.x,origin.y);
    for(const slab of h.slabs){
      const {x,y,w:width,d}=slab;
      g.save();
      g.translate(x,y);
      if(d>width)g.rotate(Math.PI/2);
      const length=Math.max(width,d),depth=Math.min(width,d),span=depth*2.25;
      g.beginPath();g.rect(-length/2,-depth/2,length,depth);g.clip();
      for(let i=-length/2;i<length/2;i+=span)g.drawImage(floor,i,-depth/2,span+1,depth);
      rect(g,'#dddfe239',-length/2,-depth/2,length,depth);
      g.restore();
    }
    for(const door of h.doors){
      g.save();g.translate(door.x,door.y);g.rotate(Math.atan2(door.dx,-door.dy));
      if(near===door||target===door.label){
        const beam=g.createLinearGradient(0,0,0,135);
        beam.addColorStop(0,door.label===target?'#ff9e22ab':'#fff3b73d');
        beam.addColorStop(1,'#ffbc3400');
        rect(g,beam,-68,0,136,135);
      }
      rect(g,sand,-65,0,130,4);
      if(door.dx+door.dy>0&&(door.year||door.link)){
        g.strokeStyle=near===door?'#ffe196':'#cfc2a0';
        g.lineWidth=4;
        g.beginPath();g.moveTo(-17,56);g.lineTo(0,38);g.lineTo(17,56);g.stroke();
      }
      g.restore();
    }
    if(h.goal){
      const next=h.corner(a,h.goal);
      g.beginPath();g.moveTo(a.x,a.y);g.lineTo(next.x,next.y);g.setLineDash([2,10]);
      g.strokeStyle='#ffe0adcc';g.lineWidth=2;g.stroke();g.setLineDash([]);
      ellipse(g,sand,next.x,next.y,5,5);
    }
    g.restore();

    // A low sill on the near side keeps the walker visible in both arms
    // of a U. On the far side show the painted doors and transom windows.
    for(const wall of h.walls){
      const {dx,dy,width}=wall;
      const u=project(h,w,height,wall.x,wall.y);
      const rear=dx+dy<0;
      g.save();
      g.transform(-dy+dx*sx,-dy*tilt+dx*sy,0,1,u.x,u.y);
      if(rear){
        g.beginPath();g.rect(-width/2,-218,width,219);g.clip();
        for(let i=-width/2;i<width/2;i+=258){
          g.drawImage(img,360,0,274,485,i,-210,259,210);
          if(wall.court)g.drawImage(img,668,185,116,138,i+22,-186,214,106);
          metal(g,i,-210,5,210);
        }
        for(const door of wall.doors){
          const x=(door.y-wall.y)*dx-(door.x-wall.x)*dy;
          if(door.link==='stairs'&&stairs.naturalWidth){
            g.drawImage(stairs,x-103,-214,206,214);
            rect(g,'#254635',x-98,-182,196,10);
            for(const s of [-1,1]){
              const edge=x+s*91;
              rect(g,'#375a42',edge-13,-172,26,172);
              rect(g,'#22382e',edge-13,-172,2,172);
              metal(g,edge-2,-91,4,21);
            }
          }
          else{
            g.drawImage(img,630,0,348,485,x-74,-210,148,210);
            if(door.year){
              rect(g,'#20180e66',x+92,-128,224,128);
              g.drawImage(lockers,x+96,-124);
            }
            if(near===door&&Math.hypot(a.x-door.x,a.y-door.y)<85){
              const open=1-Math.hypot(a.x-door.x,a.y-door.y)/85;
              rect(g,'#ffdda6',x-48*open,-146,96*open,146);
            }
          }
        }
        rect(g,'#211e1a',-width/2,-218,width,9);
        rect(g,'#a09b85',-width/2,-212,width,2);
      }else{
        rect(g,'#464337',-width/2,-22,width,23);
        rect(g,'#8f8a76',-width/2,-22,width,3);
        for(let j=-width/2;j<width/2;j+=89)metal(g,j,-24,6,23);
        for(const door of wall.doors){
          const x=(door.y-wall.y)*dx-(door.x-wall.x)*dy;
          rect(g,'#2f302b',x-65,-24,130,25);
          rect(g,sand,x-65,-24,130,4);
          for(const side of [-1,1])metal(g,x+side*65-4,-34,8,34);
        }
      }
      g.restore();
    }

    for(const u of h.fallen||[]){
      const q=project(h,w,height,u.x,u.y),x=Math.cos(u.dir),y=Math.sin(u.dir);
      JohokuPeople.draw(g,q.x,q.y,{...u,height:122,dir:Math.atan2(x*tilt+y*sy,x+y*sx)});
    }
    const cast=h.pupils().slice();
    if(!chasing)cast.push(a);
    const z=u=>u.y*sy+u.x*tilt;
    for(const u of cast.sort((a,b)=>z(a)-z(b))){
      const pos=project(h,w,height,u.x,u.y);
      if(pos.x< -80||pos.y< -20||pos.x>w+80||pos.y>height+150)continue;
      figure(g,p,t,{...u,...pos},u===a,u===a?122:119+u.variant%6,u.honors);
    }
    for(const door of h.doors){
      if(chasing&&door.link!=='stairs')continue;
      const pos=plaque(h,w,height,door);
      if(pos.x< -85||pos.x>w+85||pos.y< -55||pos.y>height+35)continue;
      g.save();
      g.translate(pos.x,pos.y);
      sign(g,door,target===door.label,near===door);
      const danger=H.senior(door,p.year);
      if(danger||door.tag&&door.tag!=='普通教室'){
        rect(g,danger?'#701f15':'#23221be6',-59,24,118,23);
        g.fillStyle=danger?'#ffeac1':'#efdda5';
        g.font='bold 14px sans-serif';
        g.fillText(danger?(door.tag==='高入生'?'高入生と対決':'上級生と対決'):door.tag,0,36);
      }
      g.restore();
    }
    const vignette=g.createRadialGradient(w*.5,height*.52,Math.min(w,height)*.17,w*.5,height*.51,Math.hypot(w,height)*.56);
    vignette.addColorStop(0,'#130b0400');vignette.addColorStop(.66,'#0b0c111a');vignette.addColorStop(1,'#070708bc');
    rect(g,vignette,0,0,w,height);dust(g,w,height,t);
  }

  // The fallback camera turns with the corridor. Project the existing fight
  // frame, including its warning shapes and touch targets, onto that floor.
  function chase(g,w,height,h,p,t,encounter,fight){
    draw(g,w,height,h,p,t,null,true);
    const to=encounter.toHall,screen=a=>project(h,w,height,a.x,a.y);
    const marks=[];
    chaseHits.set(h,marks);
    function at(a,z=0){
      const q=screen(to(a));
      q.y-=z*H.scale;
      return q;
    }
    const visible=({x,y},r=0)=>x>=-r&&y>=-r&&x<=w+r&&y<=height+r;
    const hit=(q,width,depth,a)=>marks.unshift({...q,w:width/2,h:depth/2,to:to(a)});
    function ring(q,color,r){
      g.beginPath();g.ellipse(q.x,q.y,r*H.scale,r*H.scale*.45,0,0,Math.PI*2);
      g.strokeStyle='#271916';g.lineWidth=5;g.stroke();
      g.strokeStyle=color;g.lineWidth=2;g.stroke();
    }
    function person(key,pos,look,dir){
      const q=screen(pos),x=Math.cos(dir),y=Math.sin(dir);
      if(!visible(q,160))return;
      ellipse(g,'#110e0eb3',q.x,q.y+2,25,8);
      if(key==='hero')ring(q,sand,.38);
      JohokuPeople.draw(g,q.x,q.y,{...look,height:122,dir:Math.atan2(x*tilt+y*sy,x+y*sx)});
    }
    function pointer(q,color,target){
      const x=w*.5,y=height*.57,u=q.x-x,v=q.y-y;
      const k=Math.min((x-45)/Math.abs(u),height*.275/Math.abs(v));
      const tip={x:x+u*k,y:y+v*k};
      g.save();g.translate(tip.x,tip.y);g.rotate(Math.atan2(v,u));
      g.beginPath();g.moveTo(12,0);g.lineTo(-9,-8);g.lineTo(-9,8);g.closePath();
      g.fillStyle=color;g.fill();g.restore();
      hit(tip,44,44,target);
    }
    const frame=fight.frame;
    frame.people=frame.people.filter(({actor})=>encounter.inHall(actor))
      .sort((a,b)=>at(a.actor).y-at(b.actor).y);
    JohokuCombat3D.draw({g,w,h:height,area:{to},scale:H.scale,project:at,
      person,visible,pointer,ring,hit},{p,encounter,fight:{frame,player:fight.player}});
  }
  // Only the book and desk top turn in the plane. Legs, readers and chair
  // backs rise vertically from their own footprints in the side view.
  const seats=Object.create(null);
  function sideDesk({tile,studio,lab},art,bags,mate){
    const cell=document.createElement('canvas');
    cell.width=300;cell.height=244;
    const g=cell.getContext('2d'),reader=mate||tile>=4,asleep=mate?.pose==='sleep';
    // Mirror the frame in its cached cell. Keep the reader and the books
    // unmirrored so their actual pose and print face the right wall.
    g.setTransform(-2,0,0,2,146,168);
    g.lineCap='round';g.lineJoin='round';
    function stroke(color,width,x,y,...points){
      g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);
      for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
      g.stroke();
    }
    const shadow=g.createLinearGradient(0,-16,0,36);
    shadow.addColorStop(0,'#25150e96');shadow.addColorStop(1,'#29180d08');
    rect(g,shadow,-49,-19,49,56);
    ellipse(g,'#28170f57',8,10,30,13);
    for(const y of [-15,15]){
      metal(g,5,y-23,3,24);metal(g,25,y-43,3.3,44);
      stroke('#322e28',3,4,y,29,y);
      stroke('#bbb4a4',1,5,y-1,27,y-1);
    }
    rect(g,'#4a2918',-.5,-40,29,35);
    rect(g,'#a06532',0,-40,27,32);
    const scale=art.naturalWidth/960;
    if(scale){
      g.save();g.translate(13,-24);g.scale(-1,1);g.rotate(Math.PI/2);
      g.drawImage(art,810*scale,122*scale,76*scale,52*scale,-17,-14,34,28);
      g.restore();
    }
    if(reader){
      for(const y of [-6,7]){
        stroke('#15191d',10,13,y-24,-8,y-24,-11,y-5);
        stroke('#30323b',2.2,13,y-27,-9,y-27,-12,y-7);
        ellipse(g,'#171619',-15,y-2,9,3.6);
      }
      if(!asleep){
        g.save();
        g.beginPath();g.rect(-18,-84,48,mate?59:66);g.clip();
        g.translate(mate?17:14,mate?12:15);g.scale(-1,1);g.rotate(mate?.09:.15);
        JohokuPeople.draw(g,0,0,{kind:'student',height:88,variant:tile-4,...mate,dir:0,hasBag:false});
        g.restore();
      }
    }
    // Curved varnished chair back at the rear edge of the seat.
    stroke('#372319',8,26,-59,28,-38,26,-27);
    stroke('#a5622f',5,25,-60,27,-38,25,-28);
    stroke('#efb874',1.4,23,-60,25,-38,23,-28);
    for(const z of [-55,-31])ellipse(g,'#543b28',26,z,1,1.35);
    for(const y of [-23,23]){
      metal(g,-30,y-32,5,32);
      stroke('#29201c',4,-48,y,-8,y);
      stroke('#b4ab99',1.6,-46,y-1,-10,y-1);
    }
    rect(g,'#4a4238',-46,-23,40,19);
    rect(g,'#807568',-45,-18,38,12);
    rect(g,'#382013',-52,-61,50,55);
    rect(g,'#9d6335',-52,-12,50,4);
    rect(g,lab?'#233233':'#b4763b',-51,-62,48,50);
    if(studio){
      // A watercolour in progress, a small tin of paints and a wet brush.
      const sky=['#678899','#293c6a','#e2a077','#535788'][tile%4];
      g.save();
      g.translate(-28,-31);
      g.rotate((tile%3-1)*.082);
      g.translate(28,31);
      rect(g,'#e9dbb8',-48,-46,40,31);
      rect(g,sky,-45,-44,34,26);
      if(tile%4!==1)ellipse(g,tile%2?'#f3c955':'#ffe4c1',-36,tile%3?-26:-36,4,4);
      stroke(tile%2?'#18213c':'#36544b',6,-16,-41,-22,-35,-17,-30,-20,-21);
      for(let i=0;i<5;i++)ellipse(g,'#ffe6b3',-15-i%3,-41+i*5,.7,.84);
      g.restore();
      rect(g,'#252f35',-44,-59,32,10);
      for(const [i,c] of ['#bd4539','#f8ac37','#edd978','#61a582','#4375a5','#f2f1e8'].entries())
        rect(g,c,-43+i*5,-58,4,7);
      stroke('#ac7136',1.7,-5,-48,-13,-23);
      stroke('#eee6cc',2,-12,-26,-14,-21);
      stroke('#33241c',2.3,-14,-21,-15,-17);
    }else if(lab){
      rect(g,'#657574',-51,-13,48,2);
      if(tile%2){
        rect(g,'#ccd7cd',-44,-36,33,19);
        rect(g,'#17272c',-42,-34,29,15);
        rect(g,'#42585e',-41,-31,27,11);
        ellipse(g,'#b0b9b5',-30,-24,2.6,2.6);
        stroke('#8b9a9a',4,-47,-25,-47,-44,-36,-40,-36,-33);
        stroke('#eef3df',1,-46,-25,-46,-44,-35,-40,-35,-33);
      }else{
        rect(g,'#e9e3d2',-45,-34,34,16);
        for(let i=0;i<6;i++)stroke('#a19381',.6,-37+i*3.5,-31,-37+i*3.5,-21);
      }
      rect(g,'#ae7439',-38,-53,31,11);
      for(let i=0;i<4;i++){
        const x=-33+i*7;
        stroke('#d8eae8',4,x,-47,x,-63);
        stroke(['#477da2','#47a686','#dfac40','#a06075'][i],3,x,-47,x,-55);
        ellipse(g,'#99bdbf',x,-63,2.8,1.1);
      }
      rect(g,'#c18b49',-38,-52,31,2);
    }else if(scale){
      g.save();g.translate(-27,-37);g.scale(-1,1);g.rotate(Math.PI/2);
      const col=reader?0:tile;
      g.drawImage(art,(240*col+48)*scale,17*scale,155*scale,89*scale,-26,-25,52,50);
      g.restore();
    }
    if(asleep){
      // Hata's arms and head rest on the desktop, not behind it.
      g.save();g.translate(14,0);g.scale(-1,1);
      JohokuPeople.draw(g,0,0,{...mate,height:88,dir:0,hasBag:false});
      g.restore();
    }else if(reader){
      if(mate){
        const color=mate.id==='kuramitsu'?'#a02318':'#186788';
        rect(g,color,-37,-51,24,29);
        rect(g,'#f4e5bd',-35,-51,22,28);
        for(let i=0;i<5;i++)stroke('#99825d',.8,-31+i*3,-46,-31+i*3,-32+i%3);
        stroke(color,1.4,-33,-28,-16,-28);
      }
      const shoulder=mate?13:9,top=mate?-53:-45,elbow=mate?10:5;
      stroke('#101317',8,shoulder,top,elbow,-25,-17,-31);
      stroke('#343740',2.4,shoulder-2,top+1,elbow-2,-26,-15,-32);
      ellipse(g,'#d59665',-20,-32,4,3);
      stroke('#5e4027',1.2,-22,-29,-17,-41);
    }else if(tile===2&&bags.naturalHeight){
      const h=bags.naturalHeight;
      g.drawImage(bags,0,0,h,h,-47,-19,32,38);
    }
    return cell;
  }
  function desk(g,u,mate){
    const key=mate?mate.year+'-'+mate.id:u.studio?'art'+u.tile:u.lab?'lab'+u.tile:u.tile;
    let cell=seats[key];
    if(!cell){
      const art=document.getElementById('desksArt'),bags=document.getElementById('bagsArt');
      cell=sideDesk(u,art,bags,mate);
      if(art.naturalWidth&&bags.naturalWidth)seats[key]=cell;
    }
    g.drawImage(cell,u.x-73,u.y-84,150,122);
  }
  function study(g,inside,p,time){
    if(inside.service){
      JohokuRooms.service(g,inside,()=>figure(g,p,time,inside.actor,true,89),time);
      return;
    }
    const room=H.room(inside.label);
    JohokuRooms.draw(g,inside.floor,{time,year:room?.year||p.year,label:inside.label,armed:inside.armed,seating:!!inside.seating});
    for(const a of inside.fallen||[])JohokuPeople.draw(g,a.x,a.y,a);
    if(!room){
      if(inside.partner){
        const {partner,actor,activity}=inside,{x,y}=partner;
        JohokuPeople.draw(g,x,y,{...partner,t:time,height:98,dir:Math.atan2(actor.y-y,actor.x-x)});
        g.save();g.textAlign='center';g.font='bold 15px '+serif;
        g.fillStyle='#171513da';g.fillRect(x-69,y-132,138,23);
        g.fillStyle='#ffdc8c';g.fillText(JohokuSchool.martial[activity].name+'の先輩',x,y-115);
        g.restore();
      }
      if(inside.floor==='infirmary')JohokuPeople.draw(g,540,305,{kind:'passer',height:101,dir:2.57,variant:2,t:time,hasBag:false});
      figure(g,p,time,inside.actor,true,89,false);
      return;
    }
    const a=inside.actor;
    const idle={x:493,y:183,variant:3,dir:.86,phase:0,moving:false};
    const other={x:531,y:222,variant:1,dir:-2.3,phase:0,moving:false};
    const classmates=inside.classmates||inside.readers;
    const people=classmates?classmates.filter(n=>n.seat===undefined):
      [idle,other].filter(n=>Math.hypot(a.x-n.x,a.y-n.y)>48).map(n=>({...n,year:room.year}));
    // Draw at floor depth so a pupil crossing an aisle passes behind the next desk.
    for(const u of [...inside.desks,...people,a].sort((a,b)=>a.y-b.y)){
      if(u.tile!==undefined)desk(g,u,classmates?.find(n=>inside.desks[n.seat]===u));
      else figure(g,p,time,u,u===a,u===a?89:86+u.variant%6,room.tag==='選抜クラス');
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
    // On a tall phone the upper landing can fit without a camera pan. Keep
    // the lit window above the pupil and the lower steps clear of the dock.
    const dx=w*.5-scale*(u.x+Math.min(57,w/scale*.1)),dy=Math.min(h*.08,h*.69-scale*u.y);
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
      t:time,face:p.face,makeover:p.makeover,outfit:p.outfit,bald:p.bald,hasBag:!p.bag,climbing:true});
    g.restore();
    const shade=g.createRadialGradient(w*.44,h*.5,Math.min(w,h)*.14,w*.46,h*.51,Math.hypot(w,h)*.59);
    shade.addColorStop(0,'#05030100');shade.addColorStop(.6,'#100b0422');shade.addColorStop(1,'#0b0806ec');
    rect(g,shade,0,0,w,h);
    dust(g,w,h,time);
    // As in 3D, keep each landing marker on its own side of the tap split.
    g.save();
    g.font='bold 20px '+serif;g.textAlign='center';g.textBaseline='middle';
    for(const d of [-1,1])if(d>0?flight.up:flight.down){
      const x=w/2+Math.min(w*.24,133),y=h*(d>0?.315:.67);
      rect(g,iron,x-59,y-22,118,44);
      rect(g,'#c49b60',x-57,y-20,114,40);
      rect(g,'#1a2b28',x-55,y-18,110,36);
      g.fillStyle=sand;
      g.fillText(d>0?'↑':'↓',x-36,y);
      g.fillText((flight.door.floor+d)+'階へ',x+11,y);
    }
    g.restore();
  }
  globalThis.JohokuHallArt={project,point,draw,chase,study,desk,stairs,stairPose};
})();
