// The walking layer uses the public street geometry in route.js. The shopfronts,
// trains, people and street decorations are original, fictional period scenery.
(() => {
  'use strict';
  const R=globalThis.JohokuRoute, X=16, Y=11.5, ink='#263e4a', cream='#fff7db';
  const cache=new Map();
  let c, cameraX=0, cameraY=0, time=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function random(i){const q=Math.sin(i*17.711+20.47)*41274.51;return q-Math.floor(q);}
  function box(x,y,w,h,color) {c.fillStyle=color;c.fillRect(x,y,w,h);}
  function line(a,color,w=1,fill=false) {
    c.beginPath();
    for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    if(fill){c.closePath();c.fillStyle=color;c.fill();}
    else {c.strokeStyle=color;c.lineWidth=w;c.stroke();}
  }
  function oval(x,y,w,h,col) {
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
  }
  function label(str,x,y,sz=14,col=ink) {
    c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';
    c.font='850 '+sz+'px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
    c.fillText(str,x,y);
  }
  // Repeated tile and foliage layers are rasterized once at twice the drawing size.
  function sprite(id,x,y,w,h,paint) {
    if(!cache.has(id)){
      const el=document.createElement('canvas'), ctx=c;
      el.width=w*2;el.height=h*2;
      c=el.getContext('2d');c.scale(2,2);c.translate(w/2,h-14);
      paint();c=ctx;cache.set(id,el);
    }
    c.drawImage(cache.get(id),x-w/2,y-h+14,w,h);
  }
  function bush(x,y,n,dry=false,large=false) {
    const h=large?145:58,w=large?154:82;
    sprite((dry?'dry':'leaf')+(large?'T':'S')+n%4,x,y,w,h,()=>{
      const cols=[['#334944','#4e6047','#6a7950','#889552','#a7ac68','#bcc186'],
         ['#344948','#406359','#588169','#80935f','#adb471','#c4bb83']][n%2];
      oval(6,1,w*.4,10,'#17354a30');
      if(dry){
        if(!large)c.scale(.55,.33);
        c.lineCap='round';c.lineJoin='round';
        line([-7,2,-2,-51,-7,-78,-3,-103,1,-75,7,-52,4,1],'#51413a',0,true);
        line([-5,0,0,-52,-5,-76],'#967652',2);
        for(let i=0;i<11;i++){
          const k=n%4*11+i,sign=i%2?1:-1;
          const a=-31-i*5.8,b=sign*(13+random(k)*19),d=a-16-random(k+11)*17;
          const f=b+sign*(i>7?-8:16),t=d-9-random(k+6)*11;
          line([i>5?-3:2,a,b*.64,a-8,b,d],'#524137',3.4-i*.16);
          line([b,d,f,t,f+sign*4,t-6],'#645044',1.7);
          line([b*.7,a-12,b*.55,d,b*.66,d-9],'#624a3c',1.5);
          line([b,d,b+sign*13,d-3,b+sign*21,d-12],'#4b4137',1.3);
          if(i%3!==(n%3)){
            oval(f,t,3,2,'#856535');oval(f-3,t-2,2,3,'#a9924f');
            oval(b+sign*10,d-5,3.4,1.9,'#90874b');
          }
        }
        return;
      }
      if(large){
        line([-10,2,-4,-50,-22,-79,-4,-66,1,-91,8,-64,28,-80,5,-42,8,2],'#593f39',0,true);
        line([-5,0,0,-60],'#ac7151',4);
        for(let i=-1;i<2;i++)line([2,-38,31*i,-76],'#705043',6);
      }
      const k=large?2:1,cy=large?-84:-20;
      oval(0,cy+4,31*k,16*k,cols[0]);
      for(let i=0;i<44;i++) {
        const a=i*2.4, r=25*Math.sqrt((43-i)/44);
        const px=Math.cos(a)*r*k,py=cy+(Math.sin(a)*r*.54-2)*k;
        const j=clamp(2+Math.round((cy-py)/k*.13+random(n%4+i)-.5),1,4);
        oval(px,py,(9+random(i)*2)*k,(6+random(i)*2)*k,cols[j]);
        oval(px-3*k,py-4*k,4*k,2.4*k,cols[j+1]);
      }
      for(let i=0;i<46;i++) {
        const a=i*1.33,b=Math.sqrt(random(i+42));
        oval(Math.cos(a)*29*k*b,cy+Math.sin(a)*14*k*b-7*k,k*1.5,k*.95,cols[3+i%3]);
      }
    });
  }
  function windows(x,y,w,h,n,lit=false) {
    box(x,y,w,h,'#425358');box(x+2,y+2,w-4,h-4,lit?'#efb865':'#438099');
    for(let j=0;j<n;j++) {
      const a=x+j*w/n;
      box(a+3,y+3,w/n-5,h*.58,lit?'#ffe7a5':'#86bbca');
      line([a+4,y+h*.65,a+w/n*.55,y+4,a+w/n-4,y+4,a+w/n*.5,y+h*.65],'#fffcdb55',0,true);
      box(a+1,y+1,2,h-2,'#f7e9bd');
    }
    box(x-2,y+h,w+4,3,'#766658');
  }
  const roofs=['#51687a','#3e766f','#a65441','#426388','#6b6364','#427c87'];
  const walls=['#e5ceb0','#f9e4b9','#f5c59e','#e7dbcb','#e1be92','#fff0d6'];
  const shops=['喫茶 アオイ','駅前書房','パン工房','お む す び','文 具 店','中華そば'];
  function house(x,y,v,shop=false) {
    const n=v%6;
    sprite((shop?'shop':'home')+n,x,y,258,254,()=>{
      const high=shop?104:78+n%3*21, color=roofs[n], w=166, l=-92,r=l+w;
      line([l,0,r,-40,r+47,-12,r+32,8,l+23,9],'#3a364a32',0,true);
      box(l-2,-high-2,w+4,high+4,'#574b45');box(l,-high,w,high,walls[n]);
      line([r,-high,r+23,-high-23,r+23,-23,r,0],'#a08069',0,true);
      box(l,-6,w,6,'#947a69');
      for(let i=0;i<4;i++)box(l,-15-i*10,w,1,'#975e3d21');
      for(let i=0;i<(high>=100?2:1);i++) {
        const a=-high+9+i*37;
        if(!i||high>117) {
          windows(l+10,a,54,23,3,n===1);windows(l+89,a,61,23,3);
          box(l+7,a+22,151,3,'#958c76');
          for(let j=0;j<24;j++)box(l+8+j*6.3,a+15,1,9,'#525963');
          box(l+7,a+14,151,2,'#525963');
        }
      }
      const ya=-high-8;
      line([l-8,ya,r+5,ya,r+29,ya-24,l+15,ya-24],'#324452',0,true);
      line([l-5,ya,r+5,ya,r-11,ya-42,l+22,ya-42],color,0,true);
      line([r+5,ya,r+29,ya-25,r+8,ya-51,r-11,ya-42],'#364654',0,true);
      line([l+22,ya-42,r-11,ya-42,r+8,ya-51,l+40,ya-51],'#94a09d',0,true);
      for(let j=0;j<6;j++) {
        const y=ya-j*7;
        line([l-5+j*4.5,y,r+5-j*2.7,y],'#10273c70',2);
        line([l-5+j*4.5,y-2,r+5-j*2.7,y-2],'#fbe8cb50',1.4);
      }
      for(let j=0;j<23;j++)line([l+j*7.7,ya,l+22+j*5.98,ya-42],'#172e402b',1.4);
      line([l+19,ya-43,r-10,ya-43,r+8,ya-51],ink,4);
      box(l-6,ya,w+11,6,'#3e424a');box(l-6,ya,w+11,2,'#f1e9ce');
      box(l,-high-3,w,9,'#322a352e');
      if(!shop){
        windows(l+9,-40,48,27,2);
        box(l+76,-50,28,50,'#5d4438');box(l+79,-47,21,42,'#99654a');
        box(l+82,-43,13,17,'#b9d4cf');oval(l+96,-21,2,2,cream);
        box(l+69,-3,42,5,'#ab9d8c');
        box(l+121,-19,33,19,'#bba58c');box(l+122,-21,31,18,'#eee3c6');
        oval(l+132,-12,7,7,'#998d80');
        for(let j=0;j<5;j++)box(l+125,-17+j*2.6,14,1,'#dbcfb5');
        if(n%2===1){line([r-17,ya-38,r-17,ya-72],'#3e4d54',2);for(let j=0;j<3;j++)box(r-31,ya-69+j*6,25,1,'#344c54');}
      } else {
        const band=['#087c72','#293e68','#b9433f','#ca742e','#28738a','#b53133'][n];
        windows(l+6,-41,154,36,8,true);
        for(let i=0;i<12;i++){
          box(l+10+i*12,-18,8,8+i%3*2,['#c84237','#3f8480','#fad466'][i%3]);
        }
        box(l+59,-45,42,46,'#544438');windows(l+63,-40,34,36,2);
        box(l+3,-68,w-6,23,band);
        label(shops[n],l+w/2,-56,15,cream);
        for(let j=0;j<12;j++){
          const a=l-3+j*14;
          const col=j%2?band:'#fee6ba';
          line([a+6,-46,a+20,-46,a+14,-34,a,-34],col,0,true);
          box(a,-34,14,6,col);oval(a+7,-28,7,3,col);
        }
      }
    });
  }
  function machine(x,y) {
    box(x-18,y-64,37,65,'#883f35');box(x-17,y-66,33,64,'#e24334');
    box(x-15,y-63,29,31,'#fff8cf');
    for(let i=0;i<15;i++)box(x-13+i%5*5.4,y-61+Math.floor(i/5)*10,4,7,['#b04526','#2b798e','#d8851b','#388b51'][i%4]);
    box(x+3,y-28,10,9,ink);box(x-11,y-12,21,6,ink);box(x-9,y-12,17,2,'#dab792');
    label('100',x-6,y-23,8,cream);
  }
  function fence(x,y,n,dy=0) {
    line([x,y,x+n,y+dy],'#666a70',4);
    line([x,y-2,x+n,y-2+dy],'#b7baa9',3);
    const len=Math.ceil(Math.hypot(n,dy)/12);
    for(let i=0;i<=len;i++) {
      const a=x+n*i/len,b=y+dy*i/len;
      box(a-2,b-29,4,29,'#58666a');box(a-1,b-29,2,28,'#fbf1d2');
    }
    for(const k of [11,29]){
      line([x,y-k,x+n,y-k+dy],'#485462',4);
      line([x,y-k-1,x+n,y-k-1+dy],'#faf1d4',2);
    }
  }
  function pole(x,y,lantern=false) {
    line([x,y,x+65,y+21],'#253b4d23',8);
    box(x-4,y-137,9,137,'#54616a');box(x-1,y-137,3,135,'#9aacab');
    for(let i=0;i<4;i++)box(x-4,y-7-i*7,9,4,i%2?'#f5b655':ink);
    if(lantern){
      line([x,y-130,x+8,y-141,x+28,y-141],'#314856',5);
      box(x+17,y-141,22,6,'#415660');box(x+19,y-138,18,5,'#fff4b1');
    }else{
      box(x-20,y-125,43,4,'#455560');
      for(let i=0;i<3;i++)box(x-16+i*16,y-131,4,8,'#53636c');
      box(x-14,y-109,18,27,'#666e72');box(x-12,y-107,9,22,'#849090');
      box(x-17,y-112,23,3,ink);
    }
  }
  function bicycle(x,y,col) {
    oval(x+5,y,28,4,'#22324436');
    for(const v of [-15,15]) {
      c.beginPath();c.arc(x+v,y-11,10,0,Math.PI*2);c.lineWidth=2.4;c.strokeStyle=ink;c.stroke();
    }
    line([x-15,y-11,x-6,y-22,x-1,y-10,x-15,y-11,x+9,y-23,x+15,y-11],col,2.5);
    line([x+9,y-23,x+6,y-30,x+13,y-30],ink,2);box(x-11,y-25,9,3,ink);
    box(x+10,y-29,10,7,'#99846e');
  }
  function cone(x,y) {
    oval(x+4,y,13,3,'#1b294443');
    box(x-9,y-4,18,5,'#453738');
    line([x-7,y-4,x-1,y-26,x+2,y-26,x+7,y-4],'#d54425',0,true);
    line([x-4,y-13,x-2,y-18,x+3,y-18,x+5,y-13],cream,0,true);
    line([x-5,y-5,x,y-24],'#ffd08c',1.3);
  }
  function stationLane() {
    // Low green railings and the arched hydrant sign outside the old south exit.
    for(let i=0;i<=9;i++) {
      const x=(130.3+i*2.54)*X,y=(87+i*.31)*Y;
      box(x-2,y-24,5,25,'#2d7058');
      box(x-1,y-24,2,23,'#7daf89');
      if(i<9) {
        line([x,y-21,x+2.54*X,y-17.4],'#23584b',4);
        line([x,y-22,x+2.54*X,y-18.4],'#73af8f',1.4);
      }
      if(i%3===0)cone(x+11,y+6);
    }
    const x=153.6*X,y=90.1*Y;
    c.beginPath();c.moveTo(x,y);c.lineTo(x,y-98);
    c.bezierCurveTo(x,y-133,x+39,y-133,x+39,y-102);
    c.strokeStyle='#a9322b';c.lineWidth=4;c.stroke();
    box(x-3,y-30,6,27,'#813932');
    oval(x+39,y-96,22,22,'#742d29');
    oval(x+39,y-96,20,20,cream);
    oval(x+39,y-96,18,18,'#c7332b');
    label('消火栓',x+39,y-96,10,cream);
  }
  function railwayCorner(closed) {
    const x=227.7*X,y=106.8*Y;
    box(x-2,y-91,5,91,'#697478');
    box(x,y-89,2,88,cream);
    box(x-17,y-95,34,62,'#596670');
    box(x-16,y-94,32,60,'#f8f9e8');
    oval(x,y-78,14,14,'#c93b37');oval(x,y-78,11,11,cream);
    label('30',x,y-77,13,'#325994');
    oval(x,y-50,12,12,'#315ca0');
    oval(x-3,y-56,2.6,2.6,cream);
    line([x-3,y-53,x-3,y-47,x-7,y-43],cream,2);
    line([x-3,y-47,x,y-42],cream,2);
    oval(x+5,y-51,1.8,1.8,cream);
    line([x-3,y-51,x+5,y-48,x+5,y-43],cream,2);
    cone(x-23,y+1);cone(x+28,y+12);
    // The gate is across the tracks, outside the right turn onto the school route.
    const base=256*X,b=119.5*Y;
    box(base-10,b-39,20,40,'#3c4245');
    for(let i=0;i<3;i++)line([base-8,b-6-i*11,base+8,b-13-i*11],'#f8ba34',5);
    c.save();c.translate(base,b-34);c.rotate(-1.39+1.32*closed);
    box(0,-4,101,8,'#202e38');
    for(let i=0;i<5;i++)box(4+i*20,-3,11,6,'#ffd15e');
    oval(0,0,6,6,ink);oval(0,0,3,3,'#b6bbb4');
    c.restore();
    const a=271.7*X,d=123*Y;
    box(a-2,d-73,4,74,'#f4efdc');
    oval(a,d-73,16,16,cream);oval(a,d-73,14,14,'#c73939');
    box(a-10,d-76,20,6,cream);
  }
  function hedgeCorner() {
    // The bushes wrap around the inside of the quick left-right turn.
    const x=264*X,y=256*Y;
    sprite('cornerHedge',x+108,y+181,294,337,()=>{
      c.translate(-108,-181);
      c.lineJoin='round';
      for(const [rise,col,width] of [[0,'#726d61',22],[5,'#c7b797',19],[21,'#344c3c',26],[35,'#426043',24]]) {
        line([0,-rise,167,-32-rise,218,170-rise],col,width);
      }
      for(let i=0;i<490;i++) {
        const a=random(i)*375,b=random(970+i)*23;
        const u=a<167?a:167+(a-167)*.24;
        const v=a<167?-a*.19:a-199;
        const shade=Math.min(3,Math.floor((b+random(i+60)*9)/8));
        oval(u+random(i+240)*21-11,v-b-20,4+random(i+120)*4,4,['#324f3c','#456447','#6e8452','#a2aa67'][shade]);
      }
    });
    const a=255*X,b=238.6*Y;
    box(a-2,b-67,5,67,'#685d4d');box(a-1,b-66,3,65,cream);
    line([a,b-91,a+20,b-69,a,b-47,a-20,b-69],ink,0,true);
    line([a,b-88,a+17,b-69,a,b-50,a-17,b-69],'#f0bb40',0,true);
    line([a-10,b-69,a+10,b-69,a+6,b-75,a-6,b-75,a-10,b-69,a-8,b-65,a+8,b-65,a+10,b-69],ink,2);
    for(const s of [-1,1])oval(a+6*s,b-63,2.5,2.5,ink);
    cone(251*X,249*Y);
    bicycle(270.4*X,234.2*Y,'#276593');
  }
  function foldingGate(x,y) {
    for(let i=0;i<9;i++){
      const a=x+15*i,b=y+3.7*i;
      for(const col of ['#78756b','#efefdb']) {
        const w=col==='#78756b'?5:2.6;
        line([a,b,a+15,b-29],col,w);
        line([a,b-33,a+15,b+4],col,w);
      }
      if(i%2===0)oval(a,b,3,3,ink);
    }
    for(const i of [0,1]) {
      const a=x+135*i,b=y+33*i;
      box(a-8,b-50,16,51,'#847e79');box(a-7,b-49,12,47,'#c8bca6');
      for(let j=0;j<7;j++)box(a-7,b-6*j-6,11,1,'#a89985');
      box(a-9,b-51,18,3,cream);
    }
  }
  function paintStreet(points,w,col,dash=[]) {
    c.beginPath();
    for(const a of points)c.lineTo(a[0],a[1]);
    c.lineWidth=w;c.strokeStyle=col;c.setLineDash(dash);c.stroke();c.setLineDash([]);
  }
  const highway=[[160,383.3],[445,481.96]];
  const road= [R.points.slice(0,16),R.points.slice(20)];
  function ground(px,py,w,h) {
    c.save();c.scale(X,Y);c.lineJoin='round';c.lineCap='round';
    box(px-2,py-2,w+4,h+4,'#b8bea4');
    for(let j=Math.floor(py/16)-1;j<(py+h)/16+1;j++)for(let i=Math.floor(px/14)-1;i<(px+w)/14+1;i++){
      const a=i*14+(j%2)*3-3,b=j*16-8;
      box(a,b,13.94,15.9,['#c7bea8','#d8c5a5','#c6bfa7','#bdc09e'][(i+j*5+60)%4]);
      for(let k=0;k<7;k++)box(a+k*2,b,.045,15.85,'#a197823a');
      box(a+.3,b+.4,13.5,1.1,'#93a17a');
    }
    // Pavement lanes follow the actual bends. The highway is drawn in a separate pass.
    for(const [width,color] of [[9,'#8c857b'],[8.5,'#e6dbbb'],[6.1,'#a29f96']]) {
      for(const a of R.sideStreets)paintStreet(a,width,color);
    }
    for(const a of road) {
      for(const [width,col] of [[15,'#9b9485'],[14.6,'#e0cfac'],[12.6,'#c3b297'],[12.38,'#efdbb6'],[10.6,'#fff1cd'],[10.1,'#a3a6a2'],[9.1,'#eae6ce'],[8.86,'#aaa9a0']])paintStreet(a,width,col);
      paintStreet(a,.33,'#e9ddbd',[1.7,4]);
    }
    if(py<490&&py+h>374){
      for(const [d,col] of [[28,'#777c73'],[27.5,'#ded0b3'],[23.3,'#f4efce'],[22.5,'#747e83'],[21.7,'#b8b8a6'],[19.5,'#e8e1c4'],[19,'#778286']])paintStreet(highway,d,col);
      paintStreet(highway,.43,'#f0b257');
      for(const s of [-1,1])paintStreet(highway.map(a=>[a[0],a[1]+5.1*s]),.24,'#e7e3cd',[4,4.5]);
      for(const [start,end] of [[242,351.5],[365,421]]) {
        const strip=[start,end].map(x=>[x,383.3+(x-160)*.346]);
        paintStreet(strip,1.6,'#675f54');
        paintStreet(strip,1.38,'#e0d4ba');
        paintStreet(strip,1.0,'#858569');
        for(let x=start;x<end;x+=.55) {
          if(x<px-2||x>px+w+2)continue;
          const y=383.3+(x-160)*.346;
          if(random(x)>.93)continue;
          oval(x,y-.05,.43,.48,'#576849');
          oval(x-.09,y-.24,.39,.32,random(x+90)>.5?'#8c995b':'#75884d');
          oval(x-.12,y-.44,.14,.12,'#c4c87e');
        }
      }
      c.save();c.translate(358.2,452.3);c.rotate(.333);
      for(let j=-10;j<10;j+=1.85)box(-4,j,8,1,'#fff8de');
      c.restore();
      paintStreet(R.points.slice(15,18),7.4,'#e3d1ad');
      const pavement=R.points.slice(15,18);
      paintStreet(pavement,.97,'#df9a36');
      paintStreet(pavement,.8,'#f8c45b');
      paintStreet(pavement,.65,'#ffd980',[.09,.28]);
      paintStreet([[351,462],[336,457],[316,450.1]],6.9,'#f4d7aa');
    }
    if(py<135) {
      paintStreet([[64,53],[120,86],[134,93.4],[166,97]],16,'#c1b19b');
      paintStreet([[64,53],[120,86],[134,93.4],[166,97]],15.4,'#e7d6b2');
      for(let i=0;i<3;i++)paintStreet([[75,59+i*.5],[120,86+i*.5],[134,93.4+i*.5],[166,97+i*.5]],.44,i===1?'#e0a749':'#ffc95b');
    }
    if(py+h>718) {
      box(260,730,142,58,'#ceaa79');
      for(let i=0;i<480;i++)box(260+(i*47.3)%142,731+(i*17.8)%56,1.45,.45,i%2?'#b28c6199':'#ffe1a685');
      box(316,725,27,40,'#eed9ba');
      paintStreet([[321,730],[337,730]],15,'#e5d8ba');
      paintStreet([[321,730],[337,730]],12,'#eadfc7');
    }
    c.restore();
    if(!cache.has('texture')){
      const tex=document.createElement('canvas');
      tex.width=204;tex.height=188;const g=tex.getContext('2d');
      for(let j=0;j<1600;j++){
        g.fillStyle=j%2?'#2636480c':'#fff9df24';
        g.fillRect(random(j)*204,random(j+1702)*188,1+random(j+5)*3,1.4);
      }
      cache.set('texture',tex);
    }
    c.fillStyle=c.createPattern(cache.get('texture'),'repeat');
    c.fillRect(px*X-2,py*Y-2,w*X+4,h*Y+4);
    for(let m=6;m<R.length-12;m+=19) {
      const a=R.at(m);
      if(a.x>px+w+10||a.y>py+h+10||a.x<px-10||a.y<py-10)continue;
      const n=(m-6)/19;
      if(m<134||m>554||m>150&&m<445) {
        c.save();c.translate(a.x*X,a.y*Y);c.rotate(Math.atan2(a.dy*Y,a.dx*X));
        const yy=(n%2?1:-1)*30;
        oval(0,yy,11,8,'#696e6c');oval(0,yy,9,6,'#888b81');
        for(let i=-1;i<=1;i++)line([-6,yy+i*2.6,6,yy+i*2.6],'#525d60',1.2);
        c.restore();
      }
    }
  }
  function railway() {
    c.save();c.translate(0,17*Y);c.transform(1,.37*Y/X,0,1,0,0);
    box(485,-40,4900,90,'#586564');box(485,-37,4900,84,'#8b8877');
    for(let j=37;j<384;j++)box(j*14,-34,6,75,'#675849');
    for(const h of [-30,-6,12,36]){box(485,h,4900,5,'#464950');box(485,h,4900,2,'#cdd3c7');}
    box(256*X,-44,96,98,'#c4bca5');
    // The train keeps running while the player lingers at the station.
    const end=(time*120+2840)%7350;
    for(let i=0;i<10;i++) {
      const x=end-i*281;
      if(x-cameraX<-290||x-cameraX>1900)continue;
      box(x,-5,282,13,'#393f49');
      for(let j=0;j<2;j++)oval(x+46+j*186,3,17,9,'#32414b');
      box(x+3,-66,274,67,'#243e56');box(x+5,-64,270,58,'#f9ecce');
      box(x+5,-23,270,10,'#2c76b2');box(x+5,-10,270,3,'#438cc0');
      for(let j=0;j<10;j++) {
        const a=x+9+j*26.7;
        if(j%3===0) {
          box(a,-60,24,54,'#70787c');box(a+1,-59,22,52,'#f4e2c7');
          box(a+1,-23,22,10,'#2c76b2');box(a+11,-59,1,52,'#696963');
        }
        box(a+1,-55,22,24,'#284854');box(a+3,-53,18,15,'#5089a2');
        if(j%3===0)box(a+11,-56,2,25,'#bab895');
        else line([a+3,-52,a+16,-52,a+3,-37],'#a5d4d344',0,true);
      }
      box(x+4,-84,271,21,'#acb7b2');box(x+4,-83,271,4,'#dfe2d2');
      for(let j=0;j<3;j++){
        box(x+22+j*91,-88,48,16,'#687779');
        box(x+25+j*91,-88,43,12,'#c4c8b8');
        for(let k=0;k<6;k++)box(x+29+j*91+k*6,-86,3,7,'#6a7a7b');
      }
      if(i===0) {
        box(x+265,-60,12,50,ink);box(x+268,-52,7,20,'#467289');
        oval(x+271,-18,3,3,'#fffaad');
      }
    }
    for(const h of [-99,-115,-150])line([450,h,5600,h],'#3343529c',1.6);
    for(let x=54;x<316;x+=18) {
      box(x*X,-160,6,125,'#596863');box(x*X-13,-128,45,5,'#485961');
      box(x*X,-158,2,123,'#95a899');
    }
    fence(58*X,55,197*X);
    fence(263*X,55,60*X);
    c.restore();
    // Include the nose of the leading carriage and the tail of the last.
    return clamp(Math.min(end+281-256*X,263*X+9*281-end)/144+1,0,1);
  }
  function signal(x,y,closed=null) {
    box(x-3,y-85,7,85,'#495965');
    if(closed!==null){
      for(let j=0;j<7;j++)box(x-3,y-10-j*11,7,5,'#f4c047');
      for(const sign of [-1,1]){
        line([x-17,y-85+sign*16,x+17,y-85-sign*16],ink,11);
        line([x-17,y-85+sign*16,x+17,y-85-sign*16],'#efb942',7);
      }
      for(let i=0;i<2;i++){
        oval(x-10+i*20,y-54,10,10,ink);
        oval(x-10+i*20,y-54,6,6,closed>0&&i===Math.floor(time*2)%2?'#f54539':'#7a3d42');
      }
    }else{
      box(x-18,y-90,45,20,'#273746');
      for(let j=0;j<3;j++)oval(x-9+j*13.5,y-80,5.4,5.4,['#57efa8','#766540','#7c4844'][j]);
      box(x-28,y-69,67,18,'#2e536f');label('川越街道',x+5,y-60,12,cream);
    }
  }
  function locSign(x,y,name,w=120) {
    box(x-3,y-67,7,66,'#66726c');
    box(x-w/2,y-78,w,27,ink);box(x-w/2+2,y-76,w-4,23,cream);
    label(name,x,y-64,13);
  }
  function bubble(x,y,msg) {
    c.font='bold 13px "Hiragino Sans","Yu Gothic",sans-serif';
    const w=c.measureText(msg).width+22;
    c.fillStyle='#142a3f37';c.beginPath();c.roundRect(x-w/2+2,y-13,w,29,10);c.fill();
    c.fillStyle='#fffae8';c.beginPath();c.roundRect(x-w/2,y-15,w,28,10);c.fill();
    line([x-6,y+10,x+3,y+20,x+6,y+10],'#fffae8',0,true);
    label(msg,x,y,13);
  }
  function marker(x,y) {
    const a=y-69+3*Math.sin(time*4);
    line([x-10,a-9,x+10,a-9,x,a+4],ink,0,true);
    line([x-8,a-8,x+8,a-8,x,a+1],'#ffc754',0,true);
  }
  function person(x,y,opt) {
    globalThis.JohokuPeople.draw(c,x,y,{height:53,t:time,...opt});
  }
  function guide(p,hero) {
    for(let j=0;j<6;j++){
      const m=p.m+p.direction*(6.5+j*5);
      if(m<0||m>R.length)break;
      const a=R.at(m);
      c.save();c.translate(a.x*X,a.y*Y);c.rotate(Math.atan2(p.direction*a.dy*Y,p.direction*a.dx*X));
      c.globalAlpha=(.74+.22*Math.cos(time*4-j))*(1-j*.09);
      const pts=[-7,-10,3,0,-7,10];
      c.lineCap='round';c.lineJoin='round';
      line(pts,'#224653',8);line(pts,'#ffda75',4.5);
      c.restore();
    }
    if(hero.goal&&Math.abs(p.m-hero.goal.m)<55){
      const a=R.position(hero.goal);
      c.beginPath();c.ellipse(a.x*X,a.y*Y,17,9,0,0,Math.PI*2);c.strokeStyle='#ffcf5a';c.lineWidth=4;c.stroke();
    }
  }
  // Most houses are placed on blocks, with hand-placed details at each turn.
  function residential(px,py,w,h) {
    const block=(x,y,n,shop=false)=>{
      const a=R.near(x,y-6);
      if(a.offset<(a.m>133?19.8:15)||Math.abs(y-6-(x*.346+338.3))<22
        ||y<155 && Math.abs(y-6-(x*.37+17))<14
        ||x>288&&x<380&&y>705)return;
      if(y<126&&x>84&&x<230&&y>x*.37+8)return;
      if(y<490&&y>449&&x>294&&x<349)return;
      if(y>470&&y<504&&x>360&&x<383)return;
      house(x*X,y*Y,n,shop);
      bush((x-5)*X,y*Y+7,n);
      if(n%5===0)bush((x+6)*X,y*Y-24,n,n%3===0,true);
      if(n%5===1)bicycle(x*X+20,y*Y+7,'#a84637');
    };
    for(let row=Math.floor(py/16);row<=Math.ceil((py+h)/16)+1;row++) {
      for(let col=Math.floor(px/14)-1;col<=Math.ceil((px+w)/14)+1;col++) {
        const n=Math.floor(random(row*101+col)*300);
        const x=col*14+(row%2)*3+4,y=row*16+6;
        block(x,y,n,n%5===1);
      }
    }
    for(let m=153;m<R.length-27;m+=15.75) {
      const a=R.at(m);
      if(a.y<py-18||a.y>py+h+20||m>225&&m<300||m>424&&m<574)continue;
      for(const sign of [-1,1]) {
        const n=Math.floor(random(m+sign*1.7)*300);
        const x=a.x+sign*14.5,y=a.y+7;
        if(m>305&&m<415&&sign===1)continue;
        if(sign===1&&y>475&&y<503) {
          // Leave room for the tiled clinic and its paved bicycle forecourt.
          bush((x+2)*X,y*Y,n);
        }else if(n%4!==0)house(x*X,y*Y,n,n%7===2);
        else {
          bush(x*X,y*Y-50,n,n%2===0,true);
          bush((x+4*sign)*X,y*Y,n);
        }
        const b=R.at(m+5);
        if(n%4===0)pole((a.x+sign*6)*X,a.y*Y,n%8===0);
        if(n%3===1)fence((a.x+sign*7)*X,(a.y-7)*Y,(b.x-a.x)*X,Y*13);
        bush((b.x+sign*8)*X,b.y*Y,n,n%7===0,n%3===2);
      }
    }
  }
  function landmark(kind,x,y,sugar=false) {
    globalThis.JohokuLandmarks.draw(c,kind,x,y,{sugar});
  }
  function scene(p,y,h) {
    if(y<155){
      const closed=railway();
      for(let n=0;n<3;n++)house((84+n*13.9)*X,(109+5*n)*Y,n,n===1);
      for(let i=0;i<9;i++){
        const x=(86+i*15)*X, a=R.near(86+i*15,90);
        const b=a.y*Y+299;
        if(i<3)continue;
        if(i!==5)house(x,b+46,i,i%2===1);
        bush(x-103,b-89,i,i%3===0,true);
        if(i===5)landmark('karaoke',x-31,b-10);
        if(i%2===0)bicycle(x+49,b-171,'#20807e');
      }
      house(103*X,78*Y,3,true);
      landmark('station',117.5*X,81.8*Y);
      pole(103*X,80*Y,true);
      for(let i=0;i<2;i++)bicycle((106.9+3.5*i)*X,82.5*Y,['#1e6e80','#d75047'][i]);
      house(136*X,84.5*Y,2,true);
      house(150*X,87.7*Y,4,true);
      machine(128.2*X,83.8*Y);
      bush(142*X,85*Y,2);
      bush(101*X,79*Y,1,true,true);
      bush(144.7*X,87*Y,3,true,true);
      bush(97*X,90*Y,4,true,true);
      bush(116*X,105*Y,5,true,true);
      bush(109*X,108*Y,5);
      for(let i=0;i<11;i++) {
        const a=R.at(21+i*9.5);
        const x=(a.x+1)*X,b=(a.y+(i%2?9:-6.7))*Y;
        if(i%4===3)pole(x,b,true);
        else if(i%3===1)bush(x,b,i,i%2===0,false);
        if(i%3===0)bicycle(x,b,'#336388');
      }
      fence(160*X,90*Y,41*X,5*Y);fence(202*X,96*Y,38*X,14*Y);
      stationLane();
      pole(158.5*X,91*Y);pole(202*X,97*Y);
      locSign(240*X,112*Y,'踏 切 注 意',90);
      signal(254.5*X,119*Y,closed);signal(263.1*X,118*Y,closed);
      landmark('store',262*X,136*Y);
      railwayCorner(closed);
      pole(239*X,140*Y,true);
      for(let i=0;i<4;i++)bush((229+i*3.6)*X,(127+i*1.6)*Y,i);
      // The school's route guide marks the company west of the road, opposite the blue awning.
      locSign(237*X,135*Y,'古林商店',87);
    }
    if(y<415&&y+h>225){
      house(245*X,238*Y,0);
      house(261*X,272*Y,3);
      landmark('cornerFlats',280.3*X,234*Y);
      bush(256*X,265*Y,2,false,true);
      fence(246*X,255*Y,28*X,-5*Y);
      pole(270*X,237*Y);
      hedgeCorner();
      for(let j=0;j<10;j++)bush((287.5+j*.7)*X,(241+j*3.2)*Y,j,false,j%4===3);
      for(let i=0;i<4;i++){
        const yy=(282+i*31)*Y,xx=(312+2*Math.sin(i))*X;
        box(xx-28,yy-140,285,257,'#e9d9bc');
        for(let j=0;j<5;j++)windows(xx-26,yy-126+j*50,255,34,10);
        box(xx-33,yy-147,300,12,'#985d43');
        bush(xx-42,yy+125,i,i%2===0,true);
      }
      for(let i=0;i<31;i++){
        const a=R.at(310+i*4);
        bush((a.x+10.5)*X,a.y*Y,i,i%7===0,i%4===1);
        fence((a.x+7.7)*X,a.y*Y,0,47);
      }
      locSign(305*X,294*Y,'上板橋第四小学校',132);
    }
    if(y<501&&y+h>362){
      for(let i=0;i<10;i++){
        const x=272+i*14,yy=.346*x+307;
        if(i!==1&&i!==6)house(x*X,yy*Y,i,true);
        if(i<1||i>7)house(x*X,(yy+58)*Y,i+3);
      }
      for(let i=0;i<14;i++) {
        const x=265+10*i;
        if(i!==3&&i!==10)bush(x*X,(.346*x+310.7)*Y,i,i%5===0,true);
        if(i%2===0&&i!==10)pole(x*X,(.346*x+312)*Y,true);
      }
      foldingGate(300*X,416*Y);
      signal(368*X,444*Y);
      line([361*X,471*Y,381*X,477*Y,381*X,491*Y,359*X,491*Y],'#c9bfa9',0,true);
      for(let i=0;i<8;i++)line([(361+i*2)*X,473*Y,(359+i*2)*X,491*Y],'#706b603d',1);
      for(let i=0;i<9;i++)line([(361-i*.23)*X,(475+i*2)*Y,380*X,(475+i*2)*Y],'#706b603d',1);
      landmark('schoolTurn',372.6*X,488*Y);
      bush(363.8*X,485*Y,3);
      bicycle(376.4*X,489.2*Y,'#424f51');
      fence(365.8*X,490*Y,65);
      locSign(363*X,468*Y,'城北学園 ↓',98);
      for(const s of R.shops)landmark(s.kind,s.x*X,s.y*Y);
      for(let i=0;i<7;i++) {
        person((316+4.45*i)*X,(467+i*1.22+Math.sin(i)*1.5)*Y,
          {kind:'student',variant:i,dir:i%2?.13:Math.PI,height:47});
      }
      bush(309*X,468*Y,2,true,true);
      bicycle(328*X,467*Y,'#a54a41');
    }
    if(y+h>696) {
      for(let i=-4;i<=4;i++)if(Math.abs(i)>1) {
        bush((329+i*9)*X,733*Y,i+5,true,true);
        bush((329+i*9)*X,723*Y,i+5);
      }
      landmark('gate',329*X,741*Y);
      landmark('suv',322.7*X,748*Y,p.year===5&&!globalThis.JohokuSchool.nextStage(p));
      if(p.direction>0)person(332.7*X,730*Y,{kind:'teacher',height:68,dir:-2.2,variant:1});
      if(p.direction>0&&p.m>785)bubble(332.7*X,730*Y-88,p.tidy?'よし。次！':'第一ボタン！');
    }
  }
  function pedestrians(p,here,hero) {
    const group=[];
    const add=(x,y,opt)=>group.push({x,y,opt});
    for(let i=0;i<120;i++) {
      const dir=i%3===0?-1:p.direction;
      const m=(i*7.5+R.length+time*dir*(1.12+random(i)*.99))%R.length;
      if(Math.abs(m-p.m)>95)continue;
      const a=R.at(m), side=(i%2===0?1:-1)*(2.35+random(i-7)*1.4);
      const x=(a.x-a.dy*side)*X,y=(a.y+a.dx*side)*Y;
      if(Math.abs(x-here.x*X)<31&&Math.abs(y-here.y*Y)<47||m<26&&side<0)continue;
      add(x,y,{dir:Math.atan2(dir*a.dy*Y,dir*a.dx*X),height:46+i%6,moving:true,
        kind:i%3===1?'student':'passer',variant:i,phase:time*7.5+i});
    }
    if(p.threat!==null&&Math.abs(p.m-p.threat)<28){
      const a=R.at(p.threat+p.direction*4);
      for(const sign of [-1,1])add((a.x+sign*1.5*a.dy)*X,(a.y-sign*1.5*a.dx)*Y,
        {kind:'rival',variant:sign+1,dir:Math.atan2(-p.direction*a.dy,-p.direction*a.dx),height:60});
    }
    const x=here.x*X,y=here.y*Y;
    oval(x,y+2,23,12,'#ffeda3');oval(x,y+2,19,9,'#cc8b43');
    add(x,y,{kind:'hero',height:62,dir:hero.dir,phase:hero.phase,bald:p.bald,untidy:!p.tidy,moving:hero.moving,outfit:p.outfit});
    for(const a of group.sort((a,b)=>a.y-b.y))person(a.x,a.y,a.opt);
    marker(x,y);
    if(p.m<15&&p.year===1&&!hero.moving) {
      const ax=132.5*X,ay=90.7*Y;
      person(ax,ay,{kind:'student',height:57,dir:2.9,variant:3});
      bubble(ax,ay-81,p.direction===1?'おい、新入生！ こっち！':'北口、寄ってく？');
    }
  }
  function plaza(w,h,p,mode,hero) {
    const north=mode==='north';
    c.save();c.translate(w/2,h*.52);
    const z=Math.min(1.38,w/(north?550:676),h/445);
    c.scale(z,z);
    box(-w, -h,2*w,2*h,'#b4bf9a');
    box(-w,-h,2*w,h-108,'#879991');
    box(-w,-110,2*w,245,'#e9d3ac');
    for(let i=-4;i<5;i++) {
      house(i*205,-124,Math.abs(i+5),true);
      if(Math.abs(i)>=2)house(i*212,-12,Math.abs(i+9));
      for(let j=0;j<16;j++)box(i*205+j*13,-107,1,243,'#caa98444');
      bush(i*205-132,-99,Math.abs(i),i%2===0,true);
    }
    for(let j=0;j<13;j++)box(-w,-105+j*20,2*w,1,'#caa98455');
    box(-w,132,w*2,15,'#d4bd90');box(-w,147,w*2,h,'#8c9195');
    box(-w,157,w*2,4,'#eddbb8');
    for(let i=0;i<17;i++)box(i*115-948,213,55,4,cream);
    for(let i=0;i<5;i++)box(212,172+i*26,110,12,cream);
    if(north){
      landmark('magic',0,-5);machine(180,-2);
      bicycle(118,16,'#9e4134');bicycle(156,26,'#155475');
      locSign(-195,5,'上板橋 北口 →');
      person(62,19,{kind:'clerk',dir:2.12,height:54});
      bubble(98,-67,'１ゲーム 100円！');
    }else{
      landmark('sweets',-127,-8);landmark('lawson',126,-8);
      machine(263,-5);bicycle(178,16,'#3b8077');
      const peers=[[-199,23],[-156,17],[-100,39],[-52,58],[82,69],[129,57],[207,41]];
      for(const [i,[x,y]] of peers.entries()){
        person(x,y,{height:55,dir:i%2?2.94:.35,variant:i,kind:'student'});
        const left=x+(i%2?-15:6);
        box(left,y-25,9,12,['#d44d3f','#dd9420','#338868'][i%3]);
        box(left,y-23,9,3,cream);
      }
      bubble(-113,-53,hero.message||['一口ちょうだい。','今日もここにいたのか。','もう一本、当たった！'][Math.floor(time*.32)%3]);
    }
    bush(-295,42,3,true,true);bush(314,31,5,false,true);
    pole(-251,39,true);
    for(let i=0;i<5;i++)person(((time*24+197*i)%928)-464,112+i%2*15,
      {dir:0,kind:'passer',variant:i,moving:true,phase:time*6+i});
    const x=hero.plazaX||0,y=hero.plazaY||78;
    person(x,y,{kind:'hero',height:63,dir:hero.dir,phase:hero.phase,moving:hero.moving,bald:p.bald,untidy:!p.tidy,outfit:p.outfit});
    marker(x,y);
    c.restore();
  }
  function draw(ctx,w,h,p,mode,hero) {
    c=ctx;time=hero.time;
    c.save();
    if(mode==='north'||mode==='sweets')plaza(w,h,p,mode,hero);
    else {
      const here=R.position(p);
      cameraX=here.x*X-w*.5+Math.min(w*.09,97)*clamp(1-p.m/50,0,1);
      cameraY=here.y*Y-h*.53+Math.min(64,h*.11)*clamp((p.m-R.length+55)/55,0,1);
      const px=cameraX/X,py=cameraY/Y;
      c.save();c.translate(-cameraX,-cameraY);
      ground(px,py,w/X,h/Y);
      residential(px,py,w/X,h/Y);
      scene(p,py,h/Y);
      if(mode==='road')guide(p,hero);
      pedestrians(p,here,hero);
      c.restore();
    }
    if(p.direction<0){
      const glow=c.createLinearGradient(0,h,w,0);
      glow.addColorStop(0,'#41204840');glow.addColorStop(.7,'#fb754339');glow.addColorStop(1,'#ffb36976');
      c.fillStyle=glow;c.fillRect(0,0,w,h);
    }
    const light=c.createRadialGradient(w*.5,h*.48,Math.min(w,h)*.29,w*.5,h*.5,Math.hypot(w,h)*.52);
    light.addColorStop(0,'#10223500');light.addColorStop(1,'#12213555');c.fillStyle=light;c.fillRect(0,0,w,h);
    c.restore();
  }
  function goal(x,y){return R.goal((x+cameraX)/X,(y+cameraY)/Y);}
  globalThis.JohokuTown={draw,goal};
})();
