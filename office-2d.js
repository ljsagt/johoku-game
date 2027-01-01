// A cut to a low, over-the-shoulder camera at the end of the school's bright corridor.
// Dimensions are metres, with the same negative forward axis as the office walk.
(() => {
  'use strict';
  const tau=2*Math.PI;
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  function fleck(i){
    const n=Math.sin(i*39.142)*14357.287;
    return n-Math.floor(n);
  }
  // These weathered surfaces are fixed to the walls in metres. Bake their
  // ink, stains and paper fibres once, even when walking very close to one.
  const prints=new Map();
  function paper(g,i){
    const ink=['封印','悪霊退散','封鎖','鎮魂'][i];
    g.lineWidth=3;g.strokeStyle='#473626';
    g.beginPath();g.moveTo(-48,-187);g.lineTo(47,-191);g.lineTo(49,41);
    g.lineTo(41,51);g.lineTo(49,48);g.lineTo(45,166);
    for(let n=0;n<=12;n++)g.lineTo(44-n*7.5,162+24*Math.sin(n*14+i));
    g.lineTo(-48,-78);g.lineTo(-32,-84);g.lineTo(-48,-93);g.closePath();
    const wash=g.createLinearGradient(-50,-167,40,171);
    wash.addColorStop(0,'#937044');wash.addColorStop(.32,i%2?'#d2ba82':'#e4cc93');
    wash.addColorStop(.77,'#b59860');wash.addColorStop(1,'#543e28');
    g.fillStyle=wash;g.fill();g.stroke();g.clip();
    g.strokeStyle='#7d3319';g.strokeRect(-40,-179,80,337);
    g.fillStyle='#311e17';g.textAlign='center';g.textBaseline='middle';
    g.font='900 '+(ink.length>2?53:68)+'px "Hiragino Mincho ProN","Yu Mincho",serif';
    Array.from(ink).forEach((c,n)=>g.fillText(c,Math.sin(i+n)*3,-34+(n-(ink.length-1)/2)*(ink.length>2?55:83),71));
    g.save();g.translate(11,94);g.rotate(i*.105-.15);g.lineWidth=5;
    g.strokeStyle='#8d2812';g.strokeRect(-25,-25,50,50);
    g.fillStyle='#902911';g.font='bold 36px serif';g.fillText('印',0,0,38);g.restore();
    for(let j=0;j<43;j++){
      g.fillStyle=j%4?'#4f2b1663':'#f4dda77f';
      g.fillRect(Math.cos(i+j*71)*43,177*Math.sin(j*11+i),3+j%7,1+j%16);
    }
  }
  function damp(g,i){
    for(let n=0;n<3;n++){
      g.fillStyle=['#42342370','#111e1c80','#14151360'][n];
      g.beginPath();g.moveTo(-121,-116);
      for(let j=-120;j<=120;j+=4){
        const q=Math.cos(j*.07+i)*17+Math.sin(j*.51+i)*13;
        g.lineTo(j,39-n*29-Math.abs(j)*.76+q);
      }
      g.lineTo(121,-116);g.fill();
    }
    for(let j=0;j<86;j++){
      const x=Math.sin(i+j*29)*111;
      g.fillStyle=j%3?'#1618136d':'#5c321b6a';
      g.fillRect(x,-88,1+j%5,46+(1-Math.abs(x)/123)*(1+Math.cos(j*36))*79);
    }
  }
  function print(g,paint,i){
    const doc=g.canvas?.ownerDocument;
    if(!doc){paint(g,i);return;}
    const flag=paint===JohokuOffice.banner,key=flag?'banner':(paint===paper?'seal':'damp')+i;
    if(!prints.has(key)){
      const c=doc.createElement('canvas');
      c.width=flag?1440:paint===paper?104:248;c.height=flag?360:paint===paper?388:248;
      const ink=c.getContext('2d');ink.translate(c.width/2,c.height/2);
      paint(ink,i);prints.set(key,c);
    }
    const c=prints.get(key);
    g.drawImage(c,-c.width/2,-c.height/2);
  }
  let grain;
  function texture(g,w,h){
    if(typeof document==='undefined')return;
    if(!grain){
      grain=document.createElement('canvas');
      grain.width=grain.height=192;
      const c=grain.getContext('2d'),image=c.createImageData(192,192);
      let n=7132;
      for(let i=0;i<image.data.length;i+=4){
        n=(Math.imul(n,1664525)+1013904223)>>>0;
        image.data[i]=image.data[i+1]=image.data[i+2]=n>>>24;
        image.data[i+3]=35;
      }
      c.putImageData(image,0,0);
    }
    g.save();
    g.globalCompositeOperation='overlay';
    g.fillStyle=g.createPattern(grain,'repeat');
    g.fillRect(0,0,w,h);
    g.restore();
  }

  const roof=2.95;
  function camera(w,h,{actor,inside=true,hud}){
    const back=inside?-10.4:-10.8;
    let camZ,camX,eye,f,size,cy,stretch=1;
    if(actor){
      // Keep the shoulder camera inside the aisle, clear of open locker doors.
      size=Math.min(h*.27,w*.44);f=Math.min(h*(inside?.91:1.04),w*(inside?.63:.82));
      camZ=actor.y+f/size;camX=clamp(actor.x+Math.min(.56,w*.105/size),-1.25,inside?1.25:.82);
      eye=1.96+(actor.moving?.018*Math.sin(2*actor.phase):0);
      cy=h*.82-eye*size;
    }else{
      // The coach's bar starts a quarter of the way down this view. Leave
      // space for his name below the speech, and for the dock at the door.
      const door=h*(hud?.bottom??.75),label=h*(hud?.top??0)+30;
      const top=clamp((label-door*.25)/.75,h*(w>h?.14:.166),door*.5);
      size=Math.min((door-top)*.16,w*.148);
      stretch=Math.min(2,w*.148/size);
      camX=0;camZ=28;f=camZ*size;
      eye=((door-top)*(camZ-back)/size-roof*camZ)/-back;
      cy=door-eye*size;
    }
    const scale=z=>f/Math.max(.18,camZ-z);
    const cx=w*.5+clamp(camX*scale(back),-w*.15,w*.15);
    const at=(x,z,y=0)=>[cx+(x-camX)*stretch*scale(z),cy+(eye-y)*scale(z)];
    return {at,scale,camX,camZ,cx,cy,eye,f,size,stretch,back,front:actor?camZ-.18:6};
  }
  function draw(g,w,h,office,p,duel){
    const {actor,inside,seats,time:t,marked=false}=office;
    const dread=clamp(office.dread??0,0,1);
    const half=inside?3.75:1.6;
    const {at,scale,camX,cx,cy,eye,f,size,stretch,back,front}=duel||camera(w,h,office);
    const glowLevel=.89+.055*Math.sin(t*3.7)+.025*Math.sin(t*7.2);
    function path(points){
      g.beginPath();
      g.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
    }
    function poly(color,...points){path(points);g.closePath();g.fillStyle=color;g.fill();}
    function line(color,width,...points){path(points);g.lineWidth=width;g.strokeStyle=color;g.stroke();}
    function rect(color,x,y,b,d){g.fillStyle=color;g.fillRect(x,y,b,d);}
    function oval(color,x,y,a,b){
      g.fillStyle=color;g.beginPath();g.ellipse(x,y,a,b,0,0,tau);g.fill();
    }
    function fade(a,b,...colors){
      const grad=g.createLinearGradient(...a,...b);
      colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
      return grad;
    }
    function glow([x,y],a,b,color){
      g.save();g.translate(x,y);g.scale(a,b);
      const grad=g.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
      rect(grad,-1,-1,2,2);g.restore();
    }
    function text(s,x,y,font,width,color){
      g.font='bold '+font+'px "Hiragino Mincho ProN","Yu Mincho",serif';
      g.fillStyle=color;g.fillText(s,x,y,width);
    }
    function wall(x,z1,z2,y1,y2,color){
      poly(color,at(x,z1,y1),at(x,z2,y1),at(x,z2,y2),at(x,z1,y2));
    }
    function plane(a,b,z1,z2,y,color){
      poly(color,at(a,z1,y),at(b,z1,y),at(b,z2,y),at(a,z2,y));
    }
    function board(a,b,z,y1,y2,color){
      const [x,y]=at(a,z,y2);rect(color,x,y,(b-a)*stretch*scale(z),(y2-y1)*scale(z));
    }
    function decal(paint,i,x,z,y,width,height,tilt=0,side=false){
      const s=scale(z),[u,v]=at(x,z,y);
      if(z>=front)return;
      // Use the far edge of an angled print to measure its projected
      // width. A tangent at the centre blows up when it passes the lens.
      const far=side?scale(z-(width*Math.abs(Math.cos(tilt))+height*Math.abs(Math.sin(tilt)))/2):0;
      if(side&&(cx+(x-camX)*stretch*far<0||cx+(x-camX)*stretch*far>w))return;
      g.save();
      if(side)g.transform(Math.abs(x-camX)*stretch*s*far/f,Math.sign(x)*(eye-y)*s*far/f,0,s,u,v);
      else{g.translate(u,v);g.scale(s,s);}
      g.rotate(tilt);
      if(paint===paper)g.scale(width/104,height/388);else g.scale(width/248,height/248);
      print(g,paint,i);
      g.restore();
    }
    function seal(i,x,z,y,tilt,side=false){
      const width=.158+.034*Math.sin(i*17);
      decal(paper,i%4,x,z,y,width,3.65*width,tilt,side);
    }
    function split(x,z,y,r,side=false){
      const q=(u,v)=>side?at(x,z+r*u,y+r*v):at(x+r*u,z,y+r*v);
      const s=scale(z)*r;
      line('#b8c0a683',s*.018,q(-.4,.66),q(-.22,.28),q(-.25,.23),q(.014,.018),q(-.08,-.21),q(.25,-.56));
      line('#0a110fcb',s*.018,q(-.42,.66),q(-.24,.28),q(-.27,.23),q(0,0),q(-.1,-.21),q(.24,-.56));
      line('#d0ddc797',s*.012,q(-.61,-.18),q(-.32,-.07),q(-.23,-.14),q(0,0),q(.21,.22),q(.35,.18),q(.56,.4));
      line('#071114cf',s*.014,q(.35,.18),q(.28,.02),q(.48,-.18),q(.38,-.37));
      poly('#091716b9',q(-.21,.13),q(0,0),q(-.25,-.1),q(-.17,.02));
    }
    // Long hair, a slit of light and a face glimpsed between obstructions.
    function watcher(x,z,y,size,alpha){
      const s=size*scale(z),turn=.12*Math.sin(t*.72+x*4);
      g.save();g.translate(...at(x,z,y));g.scale(s,s);g.rotate(turn);
      g.globalAlpha=alpha;
      const shade=fade([0,-1],[0,4],'#070e0d','#030609','#05101000');
      oval(shade,0,0,.74,1.16);
      poly(shade,[-.55,.17],[.57,.17],[1.42,1.68],[1.88,4.9],[-1.88,4.9],[-1.49,1.52]);
      for(let i=-3;i<=3;i++){
        const a=i*.214;
        line(shade,.12,[a,-.52],[a*1.36,.43],[a*1.63+turn,1.55],[a*1.59-turn,2.56+.51*Math.cos(i*31)]);
      }
      for(const a of [-.27,.27]){
        oval('#d7d1a8',a,.032,a>0?.119:.094,.066);
        oval('#332f23',a+.013,.032,.028,.055);
      }
      g.restore();
    }
    g.save();
    g.lineCap='round';g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';
    rect(fade([0,0],[0,h],'#040907','#344442','#171c19','#060e13'),0,0,w,h);
    const floor=fade([0,cy],[0,h],'#484d40','#212823','#090f10');
    plane(-half,half,back,front,0,floor);
    // Concrete joints, floor tiles and the damp reflection of the lights.
    for(let i=0;i<=10;i++){
      const x=half*(i/5-1);
      line('#0210158a',1,at(x,back),at(x,front));
    }
    for(let z=back;z<front;z+=.66){
      const k=scale(z);
      line('#030d0f8a',Math.max(.6,.007*k),at(-half,z),at(half,z));
      line('#b4ddc82e',1,at(-half,z+.012),at(half,z+.012));
      if(!duel)line('#00080790',.006*k,at(-half,z,roof),at(half,z,roof));
    }
    if(!duel)for(const x of [-1.1,-.58,.58,1.1])line('#02090978',1.4,at(x,back,roof),at(x,front,roof));
    for(let z=back+.9;z<front;z+=3.24){
      const k=scale(z);
      glow(at(0,z),1.68*k,.42*k,'#a8e3cc4d');
      for(let i=1;i<11;i++){
        const a=.18+.21*Math.sin(i*55+z);
        const b=z-.56+i*.073;
        line('#ccffe916',.009*k,at(-a-.18,b),at(a+.24,b));
      }
    }
    // Puddles catch disconnected pieces of the lights. Each leak makes
    // a quiet expanding ring, locked to its own position on the floor.
    for(let i=0,z=back+.86;z<front-.2;i++,z+=2.24){
      if(at(0,z-.96)[1]>h)break;
      const x=1.43*(fleck(i+8)-.5),s=scale(z);
      const edge=[];
      for(let j=0;j<34;j++){
        const a=j*tau/34,b=.42+.31*fleck(i+4)+.16*Math.sin(a*5+i*8)+.085*Math.cos(a*13+i*9);
        edge.push(at(x+b*Math.cos(a),z+b*Math.sin(a)*.83));
      }
      g.save();path(edge);g.closePath();g.strokeStyle='#88836065';g.lineWidth=.008*s;g.stroke();
      g.clip();rect(fade(at(x,z-.54),at(x,z+.58),'#061214','#314942','#0b1012'),0,0,w,h);
      for(let j=0;j<25;j++){
        const a=x+.24*Math.sin(i*7)+.08*Math.sin(j*35),b=z+(j-11)*.049,r=.07+.14*Math.abs(Math.sin(j*23));
        line(j%3?'#91b7a95c':'#dae1bd73',.011*s,at(a-r,b),at(a+r,b));
      }
      const age=(t*.48+i*.73)%1;
      g.globalAlpha=(1-age)*.83;g.strokeStyle='#bdd6c1';
      g.beginPath();g.ellipse(...at(x,z),s*.28*age,s*.087*age,0,0,tau);g.stroke();g.restore();
    }
    const margin=inside?1.93:half;
    for(let i=1;i<133;i++){
      const z=back+14*fleck(i);
      if(z>=front-.32||at(0,z-.32)[1]>h)continue;
      const x=(i%2?1:-1)*margin*(.24+.71*fleck(i+711)),s=scale(z);
      const r=i%5?.012+.061*fleck(i+17):.065+.083*fleck(i+55);
      const c=Math.cos(i*67),d=Math.sin(i*67);
      const q=(a,b)=>at(x+r*(a*c-b*d),z+r*(b*c+a*d),.012);
      poly('#060808c4',q(-1,.21),q(.76,1.43),q(1.17,.24),q(-.62,-.91));
      poly(i%5?(i%3?'#3d4135':'#584635'):'#a29972',q(-1,0),q(.65,1.17),q(1,.06),q(-.61,-1.12));
      if(i%5===0){
        poly('#c9c29c',q(.65,1.17),q(.3,.9),q(.82,.73));
        for(let j=0;j<3;j++)line('#493b2d',.006*s,q(-.61+j*.19,-.03-j*.25),q(.31+j*.18,.69-j*.25));
      }
    }
    for(const side of [-1,1]){
      const x=side*half;
      const wash=(a,b)=>fade(at(x,back),[side>0?w:0,cy],a,b);
      wall(x,back,front,0,roof,wash('#655e49','#222827'));
      wall(x,back,front,0,.97,wash('#293934','#091a18'));
      wall(x,back,front,.95,.99,'#0a1e1c');
      wall(x,back,front,.98,.989,'#97b3a080');
      wall(x,back,front,0,.11,'#060e10');
      for(let bay=0,z=back;z<front;bay++,z+=2){
        const k=scale(z);
        if(side<0?at(x+.15,z-.34)[0]<0:at(x-.58,z-.55)[0]>w)break;
        // Crumbling plaster and blackened concrete showing through old paint.
        const skin=(u,y)=>at(x,z+u,y);
        const u=.49+.86*fleck(11+bay*5+side),v=.48+.19*Math.sin(bay*13+side);
        const peel=amount=>Array.from({length:19},(_,j)=>{
          const a=j*tau/19,r=amount*(.16+.28*fleck(59*bay+j+side));
          return skin(u+Math.cos(a)*r,v+Math.sin(a)*r*.79);
        });
        poly('#927a5485',...peel(1.12));poly('#211f17c4',...peel(.92));
        decal(damp,bay%3,x,z+.76,2.37,1.59,1.35,0,true);
        decal(damp,(bay+1)%3,x,z+1.32,.51,.86,1.16,0,true);
        split(x,z+u,v+.15,.36+.5*fleck(bay+7),true);
        line('#03070780',.008*k,at(x,z,.98),at(x,z,roof));
        for(const y of [1.22,2.59]){
          const [u,v]=at(x,z+.12,y);
          oval('#081010b0',u,v,.009*k,.016*k);
        }
        if(side<0){
          wall(x,z+.18,z+1.89,1.12,2.48,'#070f12');
          wall(x,z+.22,z+1.85,1.17,2.44,wash('#96b4a1','#1d484b'));
          if(bay%2||marked){
            g.save();path([skin(.22,1.17),skin(1.85,1.17),skin(1.85,2.44),skin(.22,2.44)]);g.clip();
            watcher(x,z+1.31,1.8+.09*Math.cos(t*.26+bay),.212,(marked?.81:.39)+dread*.18);
            g.restore();
          }
          for(let n=0;n<12;n++){
            if((n+bay*3)%7===2||bay%2&&n>3&&n<8)continue;
            const y=2.38-.097*n;
            const v=y-((n+bay)%4===1?.35:(n+bay)%3===2?.12:0);
            poly('#081716db',skin(.22,y),skin(1.85,v),skin(1.85,v+.069),skin(.22,y+.069));
            line('#9cb0a080',1,skin(.22,y),skin(1.85,v));
          }
          for(const d of [.35,1,1.7])wall(x,z+d,z+d+.034,1.15,2.45,'#0b1717');
          split(x,z+.75,1.87,.94,true);
          decal(damp,bay%3,x,z+.72,2.19,.66,.52,0,true);
          if(bay%3!==1){
            for(const sign of [-1,1]){
              const a=1.64+.43*sign,b=1.64-.46*sign;
              poly('#130f0ceb',skin(.16,a-.07),skin(1.94,b-.09),skin(1.88,b+.17),skin(.07,a+.19));
              poly(sign<0?'#5a4431':'#423326',skin(.11,a),skin(1.92,b),skin(1.89,b+.154),skin(.08,a+.172));
              line('#ac936570',k*.012,skin(.11,a+.14),skin(1.89,b+.12));
              line('#21140eda',k*.008,skin(.22,a+.06),skin(1.08,(a+b)/2+.04),skin(1.82,b+.103));
            }
          }
          for(let j=0;j<(bay%2?2:4);j++)seal(bay+j,x,z+.33+j*.41,1.83+.28*Math.sin(5*bay+31*j),.52*Math.sin(j*21+bay),true);
          plane(x,x+.15,z+.15,z+1.92,1.12,'#748079');
          wall(x+.15,z+.15,z+1.92,1.067,1.12,'#0e1b1d');
          for(let i=0;i<4;i++){
            const d=z+.23+i*.39;
            poly('#93ddc80b',at(x,d),at(x,d+.29),at(half*.68,d+1.55),at(half*.68,d+1.23));
          }
        }else if(inside||bay===4||bay===5){
          // Old steel filing cabinets, louvres, pull handles and paper labels.
          for(let i=0;i<3;i++){
            const d=z+i*.6;
            wall(x-.27,d,d+.59,0,2.19,'#0a1115');
            const open=i===bay%3;
            if(open){
              wall(x-.27,d+.02,d+.57,.08,2.15,'#010404');
              watcher(x-.27,d+.45,1.46+.04*Math.sin(t*.47+d),.116,(marked?.86:.62)+dread*.13);
            }
            const ex=x-.27-(open?.31:0);
            const hinge=(a,b)=>at(x-.27+a*(ex-x+.27),d+.023+(open?.37:.55)*a,b);
            poly(wash('#4c5148','#202622'),hinge(0,.07),hinge(1,.08),hinge(1,2.15),hinge(0,2.13));
            for(let j=0;j<4;j++)line('#090b0a',k*.024,hinge(.13,1.91+j*.044),hinge(.81,1.91+j*.044));
            line('#ae9e77',k*.053,hinge(.28,1.7),hinge(.71,1.7));
            line('#091514',k*.031,hinge(.13,1),hinge(.13,1.22));
            if(!open){
              decal(damp,(bay+i)%3,ex,d+.28,1.75,.49,.86,0,true);
              decal(damp,i,ex,d+.31,.35,.56,.91,Math.PI,true);
              seal(bay+2*i,ex,d+.28,1.31+.25*Math.sin(bay+i),.38*Math.cos(bay+i),true);
            }
            board(x-.27,x,d+.59,0,2.19,'#0b181a');
            plane(x-.27,x,d,d+.59,2.19,'#384841');
          }
        }else if(bay===1){
          wall(x,z-.55,z+.9,1.65,1.94,'#0c2223');
          const [a,b]=at(x,z-.51,1.8),[r,l]=at(x,z+.86,1.8);
          g.save();g.transform(1,(l-b)/(r-a),0,1,a,b);
          text('← 保健体育階段',(r-a)/2,0,.167*k,r-a,'#cedab9');
          g.restore();
        }else if(bay===2||bay>5){
          wall(x,z+.22,z+1.8,1.2,2.28,'#151711');
          wall(x,z+.26,z+1.76,1.25,2.24,'#183333');
          for(let i=0;i<3;i++){
            const d=z+.34+i*.45,y=1.54+i%2*.12;
            wall(x,d,d+.36,y,y+.5,i===1?'#a99976':'#919783');
            for(let j=0;j<7;j++)wall(x,d+.04,d+.29,y+.11+.04*j,y+.12+.04*j,'#2a302c');
            wall(x,d+.04,d+.3,y+.413,y+.437,'#6c3126');
            decal(damp,i,x,d+.18,y+.37,.35,.41,0,true);
            poly('#263430',skin(d-z,y),skin(d-z+.22,y),skin(d-z+.07,y+.086));
            poly('#bdad8c',skin(d-z+.04,y+.13),skin(d-z+.22,y),skin(d-z+.07,y+.086));
          }
          seal(0,x,z+.67,1.62,.4,true);
        }
        if(side>0&&bay!==1&&bay<4&&!inside){
          for(let i=0;i<5;i++)seal(i+bay,x,z+.3+i*.26,1.38+.44*Math.sin(i*17+bay),.67*Math.sin(i+z),true);
        }
      }
      for(const y of [2.65,2.74]){
        wall(x-side*.05,back,front,y,y+.065,'#081719');
        wall(x-side*.05,back,front,y+.045,y+.056,'#91b2a475');
      }
    }

    const k=scale(back),end=(a,b,y1,y2,c)=>board(a,b,back,y1,y2,c);
    end(-half,half,0,roof,fade(at(0,back,roof),at(0,back),'#101e20','#53635b','#182929'));
    end(-half,half,0,1,'#102626');
    end(-half,half,0,.11,'#040d10');
    for(const side of [-1,1]){
      decal(damp,side+1,side*(half-.62),back,2.14,1.29,1.84);
      split(side*(half-.43),back,1.41,1.34);
    }
    if(!inside){
      end(-1.04,1.04,0,2.3,'#050d0f');
      for(const d of [-.98,.01]){
        end(d,d+.97,0,2.23,'#273737');
        end(d+.063,d+.91,.88,2.13,'#050e12');
        end(d+.103,d+.87,.924,2.09,'#90b6a4');
        end(d+.09,d+.89,.11,.77,'#112427');
        end(d+.12,d+.86,.15,.75,'#203334');
        for(let i=0;i<4;i++)end(d+.21,d+.76,.22+i*.043,.24+i*.043,'#0c1b1c');
        end(d+.45,d+.48,.92,2.11,'#233333');
        end(d+.01,d+.03,.02,2.21,'#68837e');
      }
      // The figure recedes from the frosted glass at the handle. After
      // signing the register, there is someone waiting in BOTH panes.
      g.save();g.beginPath();g.rect(...at(-.89,back,2.09),1.78*k,1.16*k);g.clip();
      const dark=clamp((actor.y+10)/2,0,1);
      watcher(.38+.05*Math.sin(.68*t),back,1.73,.212,marked?.82:dark*(.68+.25*dread));
      watcher(-.43+.03*Math.sin(.8*t),back,1.66,.255,marked?.93:.61*dread);
      split(-.55,back,1.47,.86);split(.57,back,1.95,.56);
      g.restore();
      for(let i=0;i<19;i++)end(-.94,.94,1+i*.054,1.008+i*.054,'#b0e6d434');
      end(-.095,.095,0,2.22,'#0d1a1b');
      for(const x of [-.165,.13])end(x,x+.035,.76,1.1,'#798782');
      for(const side of [-1,1]){
        decal(damp,side+1,side*.5,back,1.8,.94,.84);
        decal(damp,1,side*.62,back,.33,.92,.73,Math.PI);
        for(let i=0;i<8;i++){
          const a=.73+.47*fleck(i+98*side);
          seal(i,side*a,back,.41+i*.217,.93*Math.sin(i*17+side));
        }
      }
      seal(1,-.47,back,.72,-.62);seal(0,.53,back,.59,.42);
      seal(0,.02,back,1.71,.19);seal(3,-.11,back,1.92,-.46);
      end(-.91,.91,2.29,2.64,'#0d1415');
      end(-.88,.88,2.32,2.61,'#cad3b9');
      text('体育科教員室',...at(0,back,2.46),Math.max(8,.208*k),1.62*k,'#152024');
      end(-.96,.97,0,.012,'#c9473e');
      glow(at(0,back),1.18*k,.19*k,'#db1c1680');
      glow(at(0,back,1.6),1.8*k,1.8*k,'#78efdc32');
      end(1.275,1.312,1.66,roof,'#181e1c');
      end(1.16,1.428,1.45,1.745,'#0c1516');
      oval('#f1422c',...at(1.29,back,1.59),.095*k,.095*k);
      glow(at(1.29,back,1.59),1.44*k,1.5*k,'#ff230d94');
    }else{
      end(-2.69,2.69,.82,2.36,'#130e0b');
      end(-2.62,2.62,.88,2.31,'#102724');
      end(-2.69,2.69,.82,.86,'#817d67');
      for(let i=0;i<43;i++)end(-2+i*.053,-1.94+i*.053,1.1+i%5*.053,1.18+i%5*.053,'#82967612');
      text('17＋6＝21',...at(-.42,back,1.115),k*.34,k*2.35,'#cfdbbd');
      g.save();g.translate(-3.23*k*stretch,0);
      oval('#080d0f',...at(0,back,2.65),k*.248,k*.248);
      oval('#b4b397',...at(0,back,2.65),k*.21,k*.21);
      for(let i=0;i<12;i++){
        const x=Math.cos(i*tau/12),y=Math.sin(i*tau/12);
        line('#1c1514',k*.012,at(.16*x,back,2.65+.16*y),at(.19*x,back,2.65+.19*y));
      }
      line('#1c1514',k*.019,at(.131,back,2.563),at(0,back,2.65),at(.056,back,2.543));
      g.restore();
      for(const side of [-1,1]){
        // A missing wall panel opens onto something still darker.
        const x=side*3.05;
        end(x-.4,x+.4,.17,2.31,'#181610');
        end(x-.36,x+.36,.24,2.25,'#020506');
        watcher(x+.063*Math.sin(t*.53+side),back,1.78,.265,.59+.37*dread);
        for(const a of [-.29,.26])end(x+a,x+a+.035,.24,2.26,'#3f3929');
        split(side*2.24,back,1.7,.76);
        decal(damp,1+side,side*1.74,back,2.52,1.65,.91);
        for(let i=0;i<13;i++)seal(i,side*(2.17+.66*fleck(i+41*side)),back,.42+i*.154,.77*Math.sin(i*34+side));
      }
      watcher(-1.88+.04*Math.sin(t*.32),back,2.02,.31,.53+.24*dread);
      // No one casts this shadow. Its fingers reach underneath the cloth.
      const a=.074*Math.sin(t*.62),wrist=1.17+.094*actor.y+a;
      g.save();g.translate(...at(0,back));g.scale(k*stretch,-k);
      g.globalAlpha=.84;g.fillStyle='#020809';
      g.beginPath();g.moveTo(1.33,0);
      g.bezierCurveTo(1.68,.91,1.21,1.71,1.55+a,1.94);
      g.quadraticCurveTo(1.92+a,2.19,2.25+a,2.05);
      g.bezierCurveTo(2.78,1.84,2.35,1.36,2.87,0);
      g.fill();
      oval('#020809',1.89+a,2.3,.234,.363);
      g.beginPath();g.moveTo(1.69+a,1.73);
      g.quadraticCurveTo(1.42+a,2.04,1.26+a,2.59);
      g.quadraticCurveTo(1.16,2.69,wrist,2.56);
      g.lineTo(wrist,2.7);
      g.quadraticCurveTo(1.24,2.89,1.43+a,2.73);
      g.lineTo(1.91+a,1.95);g.fill();
      oval('#020809',wrist,2.635,.122,.103);
      for(let i=0;i<5;i++){
        const y=2.46+.076*i;
        line('#020809',.032,[wrist,2.603+.021*i],[wrist-.17,y],[wrist-.31+.028*(i-2)**2,y-.082]);
      }
      g.restore();
    }
    if(inside){
      // Hang in front of the cracked board, with the arithmetic still visible.
      const z=back+.31,s=scale(z)/240;
      g.save();g.translate(...at(0,z,2.195));
      g.scale(s*Math.min(1.38,stretch),s);
      print(g,JohokuOffice.banner,0);
      g.restore();
    }
    // Loose seals return with a new entry in the pupil's own handwriting.
    if(marked){
      const x=inside?-1.54:.27,y=inside?1.81:1.65;
      for(let i=0;i<5;i++)seal(i,x+.29*Math.sin(i*7),back,y-.18+.34*Math.cos(i),Math.sin(i*12));
      decal(paper,0,x,back,y,.257,.91,-.133);
      if(p.name){
        g.save();g.translate(...at(x,back,y-.12));g.rotate(-.133);
        rect('#dbb881',-.243*k,-.094*k,.486*k,.188*k);
        text(p.name,0,0,.151*k,.46*k,'#802712');
        g.restore();
      }
    }
    glow(at(inside?-1.84:.22,back,1.64),2.1*k,1.91*k,'rgba(172,36,11,'+(.04+.36*dread)+')');

    // Missing ceiling tiles reveal the support rails. The lamp hangs
    // unevenly below them on two short wires, with one dead tube.
    if(!duel)for(let i=0,z=back+.9;z<front-.32;z+=3.24,i++){
      const s=scale(z),side=i%2?-1:1;
      // Keep the loose cables and lights off the three words on the banner.
      const offset=inside&&i<3?1.57:0;
      const hole=(x,d,y=0)=>at((x+offset)*side,z+d,roof-y);
      const rim=[[-.37,-.68],[.69,-.68],[.74,-.51],[1.28,-.5],[1.28,.13],
        [1.09,.24],[1.2,.56],[.62,.55],[.4,.47],[.14,.82],[-.39,.82],[-.27,.54],[-.5,.39]];
      poly('#70634b',...rim.map(([x,d])=>hole(x,d,.046)));
      poly('#020605',...rim.map(([x,d])=>hole(x,d)));
      for(const x of [-.24,.32,.85]){
        line('#473828',.038*s,hole(x,-.81),hole(x,.82));
        line('#0c1514',.018*s,hole(x+.017,-.81),hole(x+.017,.82));
      }
      const drop=i?.34+.055*Math.sin(t*.63+i):.08;
      poly('#433a2c',hole(.84,-.29),hole(1.32,-.39),hole(1.29,.12,drop),hole(.97,.07,drop*.77));
      line('#68553d',.016*s,hole(.96,.07,drop*.77),hole(1.29,.12,drop));
      if(i>0){
        // Cable loops hang at the edges of the path, out of the way of
        // the desk edges and the lettering over the threshold.
        for(let j=0;j<4;j++){
          const swing=.044*Math.sin(t*.67+i),fall=.42+.34*fleck(i+j*3);
          g.beginPath();g.moveTo(...hole(.46+j*.16,-.28));
          g.bezierCurveTo(...hole(.46+j*.18+swing,-.04,fall),...hole(1.11+swing,.13,fall+.38),...hole(1.26,.56,j===1?.67:.06));
          g.strokeStyle=j===2?'#382119':'#030605';g.lineWidth=(.011+.003*j)*s;g.stroke();
        }
        const leak=(t*.39+i*.47)%1;
        line('#b2ddd089',.007*s,hole(1.16,.08,.55+leak*leak*2.22),hole(1.16,.08,.59+leak*leak*2.22));
      }
      const tip=i?(i===1?.29:.46)+.047*Math.sin(t*.7+i):.027;
      const tube=(x,d,y=0)=>hole(x,d,.076+tip*(x+.74)*.7+y);
      for(const x of [-.63,.63])line('#070707',.015*s,hole(x,0),tube(x,0));
      poly('#141713',tube(-.73,-.16),tube(.73,-.16),tube(.73,.16,.04),tube(-.73,.16,.04));
      line('#634632',.025*s,tube(-.73,.16,.04),tube(.73,.16,.04));
      line('#40524a',.035*s,tube(-.67,-.089,.066),tube(.65,-.089,.066));
      line('#d4f2d7',.032*s,tube(-.66,.06,.066),tube(.65,.06,.066));
      glow(tube(0,.03,.06),1.19*s,.41*s,'rgba(151,247,223,'+glowLevel*.52+')');
      glow(tube(.14,.03,.07),1.84*s,1.6*s,'rgba(91,188,163,'+glowLevel*.115+')');
    }
    for(const z of inside?[-8.68,-2.7]:[-4.13]){
      if(z>front)continue;
      const x=half-(inside?.38:.07),s=scale(z);
      wall(x,z-.24,z+.24,.15,1.34,'#0c1112');
      wall(x,z-.21,z+.21,.19,1.32,'#5a1d1d');
      wall(x,z-.18,z+.18,.5,1.14,'#391416');
      const light=at(x-.035,z,1.26);
      oval('#250b09',...light,.095*s,.13*s);
      oval('#ff5140',...light,.061*s,.084*s);
      glow(light,s*1.45,s*1.42,'#fa170e80');
      glow(light,.38*s,.35*s,'#f4422288');
      glow(at(x-.06,z),.69*s,.19*s,'#e1211873');
    }

    // The desk top is .76 m up. A seated actor's hips, not his toes, sit
    // over the reference point, 13 cm behind the edge nearest the aisle.
    const rise=duel?1:office.rise||0;
    function desk(seat){
      const {x,y,dir,coach}=JohokuOffice.floor.desk(seat,rise);
      const s=scale(y),c=Math.cos(dir),d=Math.sin(dir);
      const q=(u,v,z)=>at(x+d*u+c*v,y-c*u+d*v,z);
      const slab=(u,v,r,l,z,color)=>poly(color,q(u,v,z),q(r,v,z),q(r,l,z),q(u,l,z));
      glow(q(0,-.19,0),s*1.24,s*.27,'#000407e6');
      // The coaches sit on the desks, leaving their chairs empty.
      for(const side of [-.22,.22]){
        line('#263637',s*.029,q(side,-.75,0),q(side,-.75,.45),q(side,-1.15,.45),q(side,-1.15,.04));
      }
      slab(-.24,-1.16,.24,-.74,.46,'#132224');
      poly('#132224',q(-.24,-1.15,.48),q(.24,-1.15,.48),q(.24,-1.21,1.04),q(-.24,-1.21,1.04));
      line('#556461',s*.013,q(-.24,-1.21,1.04),q(.24,-1.21,1.04));
      for(const u of [-.73,.73]){
        poly('#0d1719',q(u,-.68,.032),q(u,-.68,.7),q(u,.1,.7),q(u,.1,.032));
        line('#4c5a55',s*.026,q(u,.1,.035),q(u,.1,.695));
      }
      poly('#132023',q(-.7,.08,.69),q(.7,.08,.69),q(.7,.08,.46),q(-.7,.08,.46));
      for(const z of [.06,.26,.46]){
        poly('#314343',q(-.67,.12,z),q(-.29,.12,z),q(-.29,.12,z+.18),q(-.67,.12,z+.18));
        line('#0a1110',s*.027,q(-.56,.13,z+.134),q(-.39,.13,z+.134));
      }
      for(let i=0;i<=2;i++)slab(-.78,-.75,.78,.13,.694+i*.027,i===2?'#65513b':'#251f1a');
      slab(-.755,-.722,.755,.11,.76,'#44594c');
      slab(-.66,-.43,-.31,.02,.78,'#aea990');
      for(let i=0;i<3;i++)line('#443831',.013*s,q(-.57,-.29+i*.07,.784),q(-.37,-.29+i*.07,.784));
      for(let i=0;i<4;i++)slab(.36,-.34,.69,.05,.78+i*.026,i===3?'#5f2b21':'#bca880');
      if(coach==='turf'&&p.name){
        g.save();g.translate(...q(.573,.096,1.036));g.rotate(-.073);
        rect('#622920',-.23*s,-.157*s,.46*s,.314*s);
        rect('#d4c7a5',-.21*s,-.14*s,.42*s,.28*s);
        text('記録帳',0,-.073*s,.084*s,.34*s,'#322321');
        text(p.name,0,.043*s,.128*s,.374*s,'#8e1f1a');
        g.restore();
      }
      if(duel&&coach==='turf')return;
      const {x:tx,y:ty,...look}=JohokuOffice.floor.teacher(seat,rise,duel&&!office.result?t:undefined);
      const perched=look.pose==='perched',k=scale(ty);
      if(perched)glow(q(0,-.1,.768),.43*s,.065*s,'#000408ce');
      else glow(at(tx,ty),.56*k,.12*k,'#000408ee');
      const dx=actor.x-tx,dy=actor.y-ty;
      JohokuPeople.draw(g,...at(tx,ty),{kind:'teacher',...look,height:(perched?1.65:1.65+.26*rise)*k,t,
        gaze:(dx*d-dy*c)/Math.max(.1,Math.hypot(dx,dy)),hasBag:false});
    }
    for(const a of [...seats].sort((a,b)=>a.y-b.y)){
      if(a.y>front)continue;
      const [x]=at(a.x,a.y);
      if(x<-1.22*scale(a.y)||x>w+1.22*scale(a.y))continue;
      desk(a);
    }
    if(!duel){
      const [x,y]=at(actor.x,actor.y);
      glow([x,y],size*.58,size*.13,'#000307ef');
      glow([x,y-size*.92],size*.84,size*1.04,'#a5f2e246');
      JohokuPeople.draw(g,x,y,{kind:'hero',dir:actor.dir,moving:actor.moving,phase:actor.phase,
        year:p.year,height:1.65*size,face:p.face,makeover:p.makeover,
        bald:p.bald,outfit:p.outfit,hasBag:!p.bag,untidy:p.tidy===false,t});
    }
    // Keep the path readable in the centre. Dust drifts, but the grain
    // and all high-frequency detail stay put when the game is paused.
    rect(fade([0,0],[0,h],'#00091172','#071a1e16','#07131552'),0,0,w,h);
    for(let i=0;i<56;i++){
      const u=w*(i*.349%1)+Math.sin(i+t*.26)*8,v=h*((i*.1284+.003*t)%1);
      oval('#dafbd657',u,v,i%3*.36+.28,.64);
    }
    g.save();g.translate(w*.5,h*.5);g.scale(w*.71,h*.72);
    const edge=g.createRadialGradient(0,0,.29,0,0,1);
    edge.addColorStop(0,'transparent');edge.addColorStop(.73,'#01050876');edge.addColorStop(1,'#010405f7');
    rect(edge,-1,-1,2,2);g.restore();
    texture(g,w,h);
    g.restore();
  }
  const targets=new WeakMap();
  function point(w,h,fight,x,y,hud){
    const mark=targets.get(fight);
    if(mark&&mark.w===w&&mark.h===h&&Math.abs(x-mark.x)<=mark.rx&&Math.abs(y-mark.y)<=mark.ry)return mark.target;
    // Intersect this ray with the floor, even on the first tap after rotation.
    const cam=camera(w,h,{hud}),s=(y-cam.cy)/cam.eye;
    const floor=JohokuOffice.floor;
    const a=floor.fromOffice({x:(x-cam.cx)/(s*cam.stretch),y:cam.camZ-cam.f/s});
    floor.slide(a);
    return a;
  }
  function battle(g,w,h,office,p,fight,now,waypoint){
    const cam=camera(w,h,{hud:office.hud}),frame=fight.frame,to=JohokuOffice.floor.toOffice;
    draw(g,w,h,{...office,actor:to(fight.player),time:office.time+frame.time,dread:1},p,cam);
    function screen(a,z=0){
      const [x,y]=cam.at(a.x,a.y,z);
      return {x,y,s:cam.scale(a.y)};
    }
    const project=(a,z)=>screen(to(a),z);
    function ring(q,color,r=.36){
      g.beginPath();g.ellipse(q.x,q.y,r*q.s*cam.stretch,r*q.s*q.s*cam.eye/cam.f,0,0,tau);
      g.strokeStyle='#091014cf';g.lineWidth=5;g.stroke();
      g.strokeStyle=color;g.lineWidth=2;g.stroke();
    }
    function person(key,a,look,dir){
      const q=screen(a),hero=key==='hero';
      g.beginPath();g.ellipse(q.x,q.y,.46*q.s,.14*q.s,0,0,tau);
      g.fillStyle='#000408af';g.fill();
      if(hero&&!frame.makeover)ring(q,'#ffd17a',.38);
      JohokuPeople.draw(g,q.x,q.y,{...look,height:(hero?1.65:1.91)*q.s,dir});
    }
    // Only 肉 is selectable. The six lifting teachers stay outside the fight.
    targets.delete(fight);
    function hit(q,width,height,target){
      targets.set(fight,{w,h,x:q.x,y:q.y,rx:width/2,ry:Math.max(height/2,1.1*q.s),target});
    }
    const people=[...frame.people].sort((a,b)=>a.actor.y-b.actor.y);
    JohokuCombat3D.draw({g,w,h,area:{to},scale:cam.size,project,person,hit,ring,visible:()=>true},
      {p,waypoint,fight:{player:fight.player,frame:{...frame,people}}});
  }
  globalThis.JohokuOffice2D={draw,battle,point};
})();
