// The walking layer uses the public street geometry in route.js. The shopfronts,
// trains, people and street decorations are original, fictional period scenery.
(() => {
  'use strict';
  const R=globalThis.JohokuRoute, X=16, Y=11.5, ink='#191b1c', cream='#f5e5bf';
  const cache=new Map();
  let c, cameraX=0, cameraY=0, time=0, lean=0, viewW=0, viewH=0;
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
  // Ground recedes to the left. Unshear the verticals at their feet.
  function stand(y) {
    c.save();
    if(lean)c.transform(1,0,-lean,1,lean*y,0);
  }
  function wash(x,y,u,v,...colors) {
    const fill=c.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color));
    return fill;
  }
  function pool(x,y,w,h,color) {
    JohokuLandmarks.drawGlow(c,x,y,w,h,color);
  }
  function raster(key,w,h,paint) {
    if(!cache.has(key)){
      const el=document.createElement('canvas'), ctx=c;
      el.width=w;el.height=h;
      c=el.getContext('2d');paint();c=ctx;
      cache.set(key,el);
    }
    return cache.get(key);
  }
  // Assemble transparent cutouts only after decoding. Double masking removes
  // the pale fringe where the eaves and fine bare branches meet darker walls.
  let buildings,trees,treeShade;
  function sheet(id) {
    const img=c.canvas.ownerDocument.getElementById(id);
    if(!img?.naturalWidth)return;
    return raster(id,1536,1024,()=>{
      c.drawImage(img,0,0);
      c.globalCompositeOperation='destination-in';
      c.drawImage(img,0,0);
    });
  }
  function foliage(x,y,n,w,h) {
    const u=n%3*512,v=n<3?0:512;
    const bottom=n<4?.971:.887;
    pool(x,y,w*.52,w*.17,'#101110bb');
    if(!trees)return;
    stand(y);
    c.translate(x,y);
    c.save();
    c.transform(.95,-.18,-.96,-.51,0,0);
    c.drawImage(treeShade,u/2,v/2,256,256,-w*.49,-h*bottom,w,h);
    c.restore();
    c.drawImage(trees,u,v,512,512,-w*.49,-h*bottom,w,h);
    c.restore();
  }
  function bush(x,y,n,dry=false,large=false) {
    const kind=large?(dry?n%2:2+n%2):4+(dry?1:0);
    const h=(large?162:66)*(1+random(n)*.2);
    if(large&&dry){
      box(x-18,y-10,36,22,'#40382b');
      box(x-18,y-12,36,22,'#b7a180');
      box(x-15,y-10,30,17,'#554632');
      for(let i=-12;i<=12;i+=4)box(x+i,y-8,2,15,'#28241b');
      for(let j=0;j<16;j++){
        const a=x+random(j+n)*105-43,b=y+random(n*73+j)*47-22;
        line([a,b,a+3,b-2,a+6,b,a+2,b+1],j%2?'#855223bb':'#d59e4d9e',0,true);
      }
    }
    foliage(x,y,kind,(large?.82:1.05)*h,h);
  }
  const shops=['喫茶 アオイ','駅前書房','パン工房','お む す び','文 具 店','中華そば'];
  const awnings=['#1e4740','#253750','#81362d','#965c2b','#235057','#832924'];
  function enamel(x,y,w,h,word,bg,fg,size) {
    box(x+2,y+4,w,h,'#180f0b9c');
    box(x-1,y-1,w+2,h+2,'#271f1a');
    box(x,y,w,h,bg);
    box(x,y,w,h,wash(x,y,x+3,y+h,'#fff9d465','#f8d78604','#1e0f073d'));
    line([x,y+h,x,y,x+w,y],'#f6d599c7',1.4);
    box(x+2,y+h-2,w-4,1,'#fce2a45c');
    for(const px of [x+4,x+w-4])for(const py of [y+4,y+h-4]){
      oval(px,py,1.1,1.1,'#352b20');oval(px,py-.6,.65,.65,cream);
    }
    label(word,x+w/2,y+h*.53,size,fg);
  }
  // Footprint and the long eave shadow are separate from the upright facade.
  function frontage(x,y,w,h) {
    const l=x-w*.45,r=x+w*.39,d=h*.40;
    line([l,y-5,r,y-h*.21,r+h*.72,y+d*.31,r+h*.57,y+d,l+h*.49,y+d],
      wash(l,y-5,r,y+d,'#171c247c','#12141e50'),0,true);
    pool(x,y,w*.74,h*.16,'#100e10ae');
    pool(x-8,y,w*.53,h*.069,'#0c0c0cce');
  }
  function house(x,y,v,shop=false) {
    const n=v%6;
    const tile=shop?(n===2||n===3||n===0?2:0):3+v%3;
    const w=shop?244:232+v%4*6,h=tile===4?244:194+v%4*9;
    frontage(x,y,w*.86,h*.87);
    if(!buildings)return;
    stand(y);
    c.translate(x,y);
    c.transform(1,.088,0,1,0,0);
    const foot=[.91,0,.93,.95,.97,.94][tile];
    c.drawImage(buildings,tile%3*512,tile<3?0:512,512,512,-w/2,-foot*h,w,h);
    if(shop){
      enamel(-85,-h*.46-14,139,24,shops[n],awnings[n],cream,14.8);
      pool(-16,-h*.18,67,43,'#ffba4326');
    }
    c.restore();
  }
  function station(x,y) {
    if(!buildings){landmark('station',x,y);return;}
    frontage(x,y,306,223);
    stand(y);c.translate(x,y);
    c.transform(1,.095,0,1,0,0);
    c.drawImage(buildings,512,0,512,512,-180,-270,360,300);
    // The old south-exit panels were separate letters above a blue strip.
    const l=-83;
    box(l-2,-167,195,46,'#3a352f');
    box(l,-165,191,41,wash(l,-165,l,-124,'#fdf4da','#ddd0b3'));
    for(const [i,ch] of ['上','板','橋','駅','南口'].entries()){
      box(l+35*i,-165,1.4,41,'#554e43');
      if(i<3)JohokuLandmarks.stationMosaic(i,(u,v,color)=>box(l+35*i+6+u*4,-162+v*4,4.1,4.1,color));
      else label(ch,l+35*i+(i===4?26:18),-149,i===4?18:23);
    }
    box(l,-136,191,11,'#204467');
    JohokuLandmarks.stationMosaic('kana',(u,v,color)=>box(l+19+u*2.6,-134.5+v*2.6,2.7,2.7,color));
    label('STATION',l+106,-130,8,cream);
    label('SOUTH',l+166,-130,7.5,cream);
    box(l+140,-136,1,11,'#151d21');
    enamel(-155,-95,52,67,'','#d9c8a5',ink,9);
    box(-153,-93,48,13,'#225650');
    label('東武東上線',-129,-86,8.2,cream);
    for(let i=0;i<3;i++)line([-147+6*i,-76,-147+6*i,-67+6*i,-113,-67+6*i],['#933b30','#295378','#265548'][i],1.7);
    for(let i=0;i<4;i++)box(-147,-49+i*4,35,1.2,'#5e5a4d');
    enamel(99,-88,28,34,'薬','#9a3427',cream,19);
    pool(5,-111,100,44,'#ffb0382a');
    box(-78,-2,166,6,'#9a641f');
    for(let j=-77;j<86;j+=6)box(j,-2,4,4,'#f0bf62');
    c.restore();
  }
  function sweets(x,y) {
    if(!buildings){landmark('sweets',x,y);return;}
    frontage(x,y,226,183);
    stand(y);c.translate(x,y);c.transform(1,.055,0,1,0,0);
    c.drawImage(buildings,0,0,512,512,-128,-204,266,221);
    enamel(-96,-111,176,27,'川島商店','#efd69a','#62271d',20);
    for(const a of [-79,61]){
      oval(a,-97,8,8,'#8d2e20');
      for(let i=0;i<5;i++)oval(a+3.5*Math.cos(i*1.257),-97+3.5*Math.sin(i*1.257),2,2,cream);
      oval(a,-97,1.5,1.5,'#e2aa4d');
    }
    for(const [a,txt] of [[-96,'飴玉'],[63,'ラムネ']]){
      box(a,-63,14,35,'#224640');
      for(let j=0;j<txt.length;j++)label(txt[j],a+7,-56+j*10,9.5,cream);
    }
    enamel(20,-20,58,17,'アイス','#a04328',cream,10);
    box(19,-22,60,3,'#dfc699');
    pool(-19,-29,100,59,'#ff983743');
    c.restore();
  }
  function machine(x,y) {
    frontage(x,y,38,62);
    stand(y);
    line([x+14,y-67,x+22,y-73,x+22,y-7,x+14,y],'#4b211b',0,true);
    line([x-18,y-67,x-10,y-73,x+22,y-73,x+14,y-67],'#b27c53',0,true);
    box(x-18,y-67,33,67,wash(x-16,y-66,x+6,y,'#ce6042','#993127','#62211d'));
    box(x-16,y-65,28,35,'#341f17');
    box(x-15,y-64,26,33,wash(x-9,y-64,x,y-31,'#f9eccc','#a0855e','#f7d8a6'));
    for(let i=0;i<15;i++) {
      const a=x-14+i%5*5,b=y-62+Math.floor(i/5)*11;
      box(a,b-1,3,1,'#fde7b4');box(a,b,4,6,['#993821','#285365','#b37926','#265640'][i%4]);
      box(a,b+.4,1,5,'#fff3cf80');box(a,b+6.5,5,2,'#61402e');box(a+1,b+7,2,.65,cream);
    }
    box(x+3,y-28,8,9,ink);box(x+4,y-27,5,3,'#70685a');
    box(x-12,y-13,21,6,ink);box(x-11,y-12,19,2,'#ad9372');
    box(x-15,y-27,16,8,'#582319');label('100',x-7,y-23,7,cream);
    pool(x,y-47,31,34,'#ffd76636');
    c.restore();
  }
  function fence(x,y,n,dy=0) {
    const len=Math.ceil(Math.hypot(n,dy)/14);
    const dx=lean*30;
    line([x,y,x+n,y+dy],'#292b29',5);
    line([x,y-2,x+n,y-2+dy],'#807665',3);
    for(let i=0;i<=len;i++) {
      const a=x+n*i/len,b=y+dy*i/len;
      line([a,b,a+dx,b-30],'#272b29',3.5);
      line([a-.7,b,a+dx-.7,b-30],'#afaa91',1.35);
      line([a,b,a+20,b+12],'#11192252',2.3);
    }
    for(const k of [11,29]){
      const q=x+lean*k;
      line([q,y-k,q+n,y-k+dy],'#383c3c',4);
      line([q,y-k-1,q+n,y-k-1+dy],'#d9ceae',1.55);
    }
  }
  function pole(x,y,lantern=false) {
    line([x,y,x+107,y+68],'#10162266',8);
    pool(x,y,17,7,'#100e12ab');
    stand(y);
    box(x-4,y-137,9,137,wash(x-4,y,x+5,y,'#454238','#b4ab91','#635f52','#2d3131'));
    for(let i=0;i<4;i++)box(x-4,y-7-i*7,9,4,i%2?'#c79037':ink);
    for(let i=0;i<4;i++)box(x-5,y-131+i*26,11,2,'#312e26');
    if(lantern){
      line([x,y-130,x+8,y-141,x+28,y-141],'#292e32',5);
      box(x+17,y-141,22,6,'#292e30');box(x+19,y-138,18,5,'#f5d683');
      pool(x+26,y-133,28,25,'#ffca5740');
    }else{
      box(x-20,y-125,43,4,'#333535');
      for(let i=0;i<3;i++)box(x-16+i*16,y-131,4,8,'#464843');
      box(x-14,y-109,18,27,wash(x-14,y,x+4,y,'#33342d','#908a76','#3d403c'));
      box(x-17,y-112,23,3,ink);
    }
    c.restore();
  }
  function bicycle(x,y,col) {
    pool(x+5,y,38,6,'#15192383');stand(y);
    for(const v of [-15,15]) {
      c.beginPath();c.arc(x+v,y-11,10,0,Math.PI*2);c.lineWidth=2.4;c.strokeStyle=ink;c.stroke();
      for(let j=0;j<7;j++){
        const u=Math.cos(j*Math.PI/7)*9,w=Math.sin(j*Math.PI/7)*9;
        line([x+v+u,y-11+w,x+v-u,y-11-w],'#cbbd9966',.6);
      }
    }
    const pts=[x-15,y-11,x-6,y-22,x-1,y-10,x-15,y-11,x+9,y-23,x+15,y-11];
    line(pts,ink,2.6);line(pts,col,1.6);
    line([x+9,y-23,x+6,y-30,x+13,y-30],ink,2);box(x-11,y-25,9,3,ink);
    box(x+10,y-29,10,7,'#564638');box(x+10,y-29,10,1.3,'#a49370');
    c.restore();
  }
  function cone(x,y) {
    pool(x+9,y+3,22,7,'#17121bbb');stand(y);
    box(x-9,y-4,18,5,'#302d2c');
    line([x-7,y-4,x-1,y-26,x+2,y-26,x+7,y-4],wash(x-6,y,x+6,y,'#f9a368','#b63f23','#5b2217'),0,true);
    line([x-4,y-13,x-2,y-18,x+3,y-18,x+5,y-13],'#e5ca96',0,true);
    c.restore();
  }
  function stationLane() {
    // Low green railings and the arched hydrant sign outside the old south exit.
    for(let i=0;i<=9;i++) {
      const x=(130.3+i*2.54)*X,y=(87+i*.31)*Y;
      stand(y);box(x-2,y-24,5,25,'#1f453a');
      box(x-1,y-24,2,23,'#7daf89');
      if(i<9) {
        line([x,y-21,x+2.54*X,y-17.4],'#23584b',4);
        line([x,y-22,x+2.54*X,y-18.4],'#73af8f',1.4);
      }
      c.restore();if(i%3===0)cone(x+11,y+6);
    }
    const x=153.6*X,y=90.1*Y;stand(y);
    c.beginPath();c.moveTo(x,y);c.lineTo(x,y-98);
    c.bezierCurveTo(x,y-133,x+39,y-133,x+39,y-102);
    c.strokeStyle='#a9322b';c.lineWidth=4;c.stroke();
    box(x-3,y-30,6,27,'#813932');
    oval(x+39,y-96,22,22,'#742d29');
    oval(x+39,y-96,20,20,cream);
    oval(x+39,y-96,18,18,'#c7332b');
    label('消火栓',x+39,y-96,10,cream);c.restore();
  }
  function railwayCorner(closed) {
    const x=227.7*X,y=106.8*Y;stand(y);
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
    c.restore();cone(x-23,y+1);cone(x+28,y+12);
    // The gate is across the tracks, outside the right turn onto the school route.
    const base=256*X,b=119.5*Y;stand(b);
    box(base-10,b-39,20,40,'#3c4245');
    for(let i=0;i<3;i++)line([base-8,b-6-i*11,base+8,b-13-i*11],'#f8ba34',5);
    c.save();c.translate(base,b-34);c.rotate(-1.39+1.32*closed);
    box(0,-4,101,8,'#202e38');
    for(let i=0;i<5;i++)box(4+i*20,-3,11,6,'#ffd15e');
    oval(0,0,6,6,ink);oval(0,0,3,3,'#b6bbb4');
    c.restore();
    c.restore();const a=271.7*X,d=123*Y;stand(d);
    box(a-2,d-73,4,74,'#f4efdc');
    oval(a,d-73,16,16,cream);oval(a,d-73,14,14,'#c73939');
    box(a-10,d-76,20,6,cream);c.restore();
  }
  function hedgeCorner() {
    // The bushes wrap around the inside of the quick left-right turn.
    const x=264*X,y=256*Y;
    for(const [rise,col,width] of [[0,'#433f36',27],[6,'#978267',23],[18,'#1d281e',22]]) {
      line([x,y-rise,x+167,y-32-rise,x+218,y+170-rise],col,width);
    }
    for(let i=0;i<11;i++){
      const d=i*37;
      const u=d<167?d:167+(d-167)*.25,v=d<167?-d*.19:d-199;
      foliage(x+u,y+v-9,4,73,68);
    }
    const a=255*X,b=238.6*Y;stand(b);
    box(a-2,b-67,5,67,'#685d4d');box(a-1,b-66,3,65,cream);
    line([a,b-91,a+20,b-69,a,b-47,a-20,b-69],ink,0,true);
    line([a,b-88,a+17,b-69,a,b-50,a-17,b-69],'#f0bb40',0,true);
    line([a-10,b-69,a+10,b-69,a+6,b-75,a-6,b-75,a-10,b-69,a-8,b-65,a+8,b-65,a+10,b-69],ink,2);
    for(const s of [-1,1])oval(a+6*s,b-63,2.5,2.5,ink);
    c.restore();cone(251*X,249*Y);
    bicycle(270.4*X,234.2*Y,'#276593');
  }
  function foldingGate(x,y) {
    stand(y);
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
    c.restore();
  }
  function paintStreet(points,w,col,dash=[]) {
    c.beginPath();
    for(const a of points)c.lineTo(a[0],a[1]);
    c.lineWidth=w;c.strokeStyle=col;c.setLineDash(dash);c.stroke();c.setLineDash([]);
  }
  const [,crossing,turn,school,avenue,,gate]=R.stops;
  const turnShift=turn.y-245,highwayShift=avenue.y-418.6,gateShift=gate.y-729;
  const highway=[[160,383.3],[445,481.96]];
  const road= [R.points.slice(0,16),R.points.slice(20)];
  // Small seamless mineral grain is built once, at several scales. Stamp it
  // in world space, so paving and worn asphalt stay fixed as the camera moves.
  function grain() {
    return raster('grain',512,512,()=>{
      const specks=raster('specks',256,256,()=>{
        const image=c.createImageData(256,256),p=image.data;
        let seed=127;
        for(let i=0;i<p.length;i+=4) {
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          const pale=seed>>>31;
          p[i]=pale?255:15;p[i+1]=pale?225:22;p[i+2]=pale?171:29;p[i+3]=seed>>>24&63;
        }
        c.putImageData(image,0,0);
      });
      for(const [size,alpha] of [[1,.65],[3,.46],[12,.33],[32,.34],[64,.40]]) {
        c.globalAlpha=alpha;
        const n=Math.min(512,256*size);
        for(let i=0;i<512;i+=n)for(let j=0;j<512;j+=n)c.drawImage(specks,0,0,n/size,n/size,i,j,n,n);
      }
    });
  }
  function paving(kind,metres=false) {
    const surface=raster(kind,504,384,()=>{
      if(kind==='asphalt'){
        box(0,0,504,384,'#6a6862');
        for(let j=0;j<20;j++) {
          const x=random(j)*458,y=random(j*13)*345;
          pool(x,y,38,24,j%2?'#372f2421':'#f4e4be18');
          if(j%4)continue;
          const points=[x,y];
          for(let i=0;i<12;i++)points.push(x+4*i+random(i)*5,y+i*2+random(i+j)*7);
          line(points,'#211d1954',.92);
        }
        for(let j=0;j<900;j++)box(random(j)*504,random(9*j)*384,random(j*7)*2+1,.85,j%2?'#e8cda82d':'#1b19164f');
      }else{
        const brick=kind==='brick',w=brick?36:56,h=brick?16:32;
        const colors=brick?['#9b7158','#94684f','#b7845f','#967660','#ab7b59']:['#96856e','#a99880','#ac9880','#9e896f','#a08e76'];
        box(0,0,504,384,'#4d4033');
        for(let j=0;j<384/h;j++)for(let i=-1;i<504/w;i++) {
          const n=(i+1)*57+j,x=i*w+j%2*w/2,y=j*h;
          box(x,y,w-1,h-.8,colors[Math.floor(random(n)*5)]);
          line([x+.6,y+h-2,x+.6,y+.5,x+w-1,y+.5],'#ffe4aa5b',.8);
          if(n%5===1)box(x+2,y+h-2,w-4,1,'#30251b45');
        }
      }
    });
    const pattern=c.createPattern(surface,'repeat');
    if(metres)pattern.setTransform(new DOMMatrix().scale(1/X,1/Y));
    return pattern;
  }
  function tactile(points) {
    paintStreet(points,1.34,'#764d25b0');
    paintStreet(points,1.2,'#bd873b');
    paintStreet(points,.98,'#e5b554',[.09,.23]);
  }
  function ground(px,py,w,h) {
    c.save();c.scale(X,Y);c.lineJoin='round';c.lineCap='round';
    const stone=paving('slabs',true),brick=paving('brick',true),tar=paving('asphalt',true);
    const inFrame=(path)=>{
      let first=path.length,last=0;
      for(let i=0;i<path.length-1;i++) {
        const [x,y]=path[i],[u,v]=path[i+1];
        if(Math.max(x,u)<px-10||Math.max(y,v)<py-10||Math.min(x,u)>px+w+10||Math.min(y,v)>py+h+10)continue;
        first=Math.min(first,i);last=i+2;
      }
      return path.slice(first,last);
    };
    box(px-2,py-2,w+4,h+4,'#75664f');
    for(let j=Math.floor(py/16)-1;j<(py+h)/16+1;j++)for(let i=Math.floor(px/14)-1;i<(px+w)/14+1;i++){
      const a=i*14+(j%2)*3-3,b=j*16-8,n=i+j*73;
      box(a,b,13.94,15.9,['#70674f','#84765b','#928267','#6e704f'][(i+j*5+60)%4]);
      box(a,b,13.9,.66,'#3b372d');
      box(a,b-.2,13.9,.39,'#a99573');
      box(a,b+.67,13.9,1.5,'#1d232546');
      pool(a+8,b+7,6,7,n%3?'#302c2271':'#c0ab7739');
      if(n%3===0)box(a+1,b+3,11,11,'#8c7b60');
    }
    // Pavement lanes follow the actual bends. The highway is drawn in a separate pass.
    for(const street of R.sideStreets) {
      const a=inFrame(street);
      if(a.length)for(const [width,color] of [[9,'#514739'],[8.6,'#9e8b70'],[6.4,'#433b32'],[6.1,'#716960']])paintStreet(a,width,color);
    }
    for(const strip of road) {
      const a=inFrame(strip);
      if(!a.length)continue;
      for(const [width,col] of [[15,'#473c31'],[14.6,stone],[11.4,'#bba688'],[10.9,'#403932'],[10.6,'#635e57'],[9.5,'#c8bca1'],[9.25,tar]])paintStreet(a,width,col);
      paintStreet(strip,.21,'#d0c5a881',[1.7,4]);
    }
    if(py<490+highwayShift&&py+h>374+highwayShift){
      c.save();c.translate(0,highwayShift);
      for(const [d,col] of [[28,'#52483b'],[27.5,stone],[23.3,'#c9ba9a'],[22.8,'#4a4031'],[22.3,'#625e58'],[19.5,'#cfbea2'],[19,tar]])paintStreet(highway,d,col);
      paintStreet(highway,.43,'#e8a54a');
      for(const s of [-1,1])paintStreet(highway.map(a=>[a[0],a[1]+5.1*s]),.24,'#c3b99f',[4,4.5]);
      for(const [start,end] of [[242,351.5],[365,421]]) {
        const strip=[start,end].map(x=>[x,383.3+(x-160)*.346]);
        paintStreet(strip,1.8,'#41392c');
        paintStreet(strip,1.6,'#b3a081');
        paintStreet(strip,1.24,'#3a442b');
        for(let x=start;x<end;x+=.49) {
          if(x<px-2||x>px+w+2)continue;
          const y=383.3+(x-160)*.346;
          if(random(x)>.93)continue;
          oval(x,y-.05,.43,.48,'#27301f');
          oval(x-.09,y-.24,.39,.32,random(x+90)>.5?'#64683b':'#515832');
          oval(x-.12,y-.44,.14,.12,'#a39c5c');
        }
      }
      c.save();c.translate(358.2,452.3);c.rotate(.333);
      for(let j=-10;j<10;j+=1.85)box(-4,j,8,1,'#e1d3ae');
      c.restore();
      paintStreet([[351,462],[336,457],[316,450.1]],6.9,stone);
      c.restore();
      const pavement=R.points.slice(15,18);
      paintStreet(pavement,7.4,'#5a4934');
      paintStreet(pavement,7.15,brick);
      tactile(pavement);
    }
    if(py<135) {
      const entry=[[64,53],[120,86],[134,93.4],[166,97]];
      paintStreet(entry,16,'#48372b');
      paintStreet(entry,15.4,brick);
      tactile(entry);
      tactile([[117,80],[117,84.3]]);
    }
    if(py+h>gate.y-11) {
      c.save();c.translate(0,gateShift);
      box(245,730,192,87,brick);
      box(316,725,27,40,stone);
      paintStreet([[321,730],[337,730]],15,'#5f503b');
      paintStreet([[321,730],[337,730]],14.6,stone);
      c.restore();
    }
    c.restore();
    c.fillStyle=c.createPattern(grain(),'repeat');
    c.fillRect(px*X-2,py*Y-2,w*X+4,h*Y+4);
    for(let m=6;m<R.length-12;m+=19) {
      const a=R.at(m);
      if(a.x>px+w+10||a.y>py+h+10||a.x<px-10||a.y<py-10)continue;
      const n=(m-6)/19;
      if(m<crossing.m||m>R.shopTurn+5||m>crossing.m+16&&m<avenue.m-9) {
        c.save();c.translate(a.x*X,a.y*Y);c.rotate(Math.atan2(a.dy*Y,a.dx*X));
        // Slim drain grates at the kerb stay clear of the walking lanes.
        const yy=(n%2?1:-1)*(m<43?64:5.2*Math.hypot(a.dy*X,a.dx*Y));
        box(-11,yy-5,22,10,'#413e38');
        box(-10,yy-4,20,8,'#99917b');
        for(let i=-8;i<=8;i+=3.2)box(i-.75,yy-3,1.5,6,'#34302c');
        c.restore();
      }
    }
  }
  function carriage(front) {
    return raster(front?'cab':'coach',568,232,()=>{
      c.scale(2,2);c.translate(0,99);
      box(0,-11,282,17,'#252628');
      for(let j=0;j<2;j++) {
        box(30+j*186,-8,32,13,'#151519');
        for(const k of [-10,10]) {
          oval(46+j*186+k,3,6,7,'#101113');
          oval(46+j*186+k,3,4,4,'#444545');
        }
      }
      box(2,-68,276,68,'#252727');
      box(4,-66,271,60,wash(0,-66,3,-6,'#716e5f','#ddd1ae','#c9c1ac','#777369'));
      box(5,-23,270,9,'#234e76');box(5,-12,270,3,'#3682a6');
      const glass=wash(0,-56,0,-32,'#131b21','#253741','#537075');
      for(let j=0;j<10;j++) {
        const a=9+j*26.7;
        if(j%3===0) {
          box(a,-60,24,54,'#484a46');
          box(a+1,-59,22,52,wash(0,-60,0,-6,'#aa9f87','#f1debd','#989183'));
          box(a+1,-23,22,9,'#234e76');box(a+11,-59,1,52,'#413e36');
        }
        box(a+1,-55,22,24,'#252728');box(a+2,-54,20,22,glass);
        if(j%3===0)box(a+11,-56,2,25,'#aba384');
        else {
          if(j%2===0){
            oval(a+9,-42,3.6,4.3,'#151e26');
            oval(a+10,-35,6,3,'#18202a');
          }
          line([a+2,-54,a+17,-54,a+2,-37],'#d5ede63b',0,true);
          box(a+2,-54,20,1,'#f7e7b288');
        }
        box(a+1,-31,22,1,'#ece3c5');
      }
      line([2,-66,9,-89,281,-89,278,-66],wash(0,-89,1,-66,'#656762','#adac9a','#797c75','#bdb8a6'),0,true);
      for(let i=0;i<4;i++)box(6,-86+i*5,273,1,'#e7e2c77c');
      for(let j=0;j<3;j++){
        const a=23+j*91;
        box(a,-89,48,18,'#42423d');
        box(a+3,-92,45,15,wash(a,-92,a+4,-77,'#d4cfb9','#888b83'));
        for(let k=0;k<7;k++)box(a+7+k*5,-89,3,9,'#575b57');
      }
      if(front) {
        box(261,-62,17,53,ink);box(263,-54,11,25,glass);
        box(265,-48,8,1,'#d1d9b698');
        oval(270,-17,3,3,'#ffeb98');
        pool(270,-17,18,18,'#ffc6666c');
      }
      c.globalCompositeOperation='source-atop';c.globalAlpha=.43;
      c.fillStyle=c.createPattern(grain(),'repeat');c.fillRect(0,-99,284,116);
    });
  }
  function railway() {
    c.save();c.translate(0,17*Y);c.transform(1,.37*Y/X,0,1,0,0);
    const left=Math.max(485,cameraX-lean*1150-90),right=Math.min(5385,cameraX+1610);
    box(485,-40,4900,90,'#343832');box(485,-37,4900,84,'#554c3d');
    for(let j=Math.floor(left/14);j<right/14;j++) {
      box(j*14,-34,7,75,'#3a3026');
      box(j*14,-34,1.5,75,'#7f7056');
    }
    box(256*X,-44,96,98,'#867a67');
    for(const h of [-30,-6,12,36]){
      box(485,h,4900,5,'#282729');box(485,h,4900,2,'#a6a796');
    }
    // Facing walls and doors stay vertical, even where the tracks slope away.
    const end=(time*120+2840)%7350;
    for(let i=0;i<10;i++) {
      const x=end-i*281;
      if(x+286<left||x>right)continue;
      box(x+10,-18,282,53,'#101620a6');
      c.save();c.translate(x,0);c.transform(1,0,-lean,1+.37*Y/X*lean,0,0);
      c.drawImage(carriage(!i),0,-99,284,116);
      c.restore();
    }
    for(let x=36*X;x<right;x+=18*X) {
      if(x+18*X<left)continue;
      for(const h of [-106,-120,-146]){
        c.beginPath();c.moveTo(x,h);c.quadraticCurveTo(x+144,h+7,x+288,h);
        c.strokeStyle='#171818ce';c.lineWidth=1.35;c.stroke();
      }
      stand(0);
      box(x,-161,7,130,'#393c39');box(x+1,-158,2,125,'#918c74');
      box(x-13,-128,45,4,'#313434');box(x-13,-129,45,1,'#b29d7a');
      line([x+4,-144,x+29,-125],'#353636',2.5);
      for(let i=-1;i<=1;i++)box(x+4+i*10,-133,4,7,'#8c876d');
      c.restore();
    }
    fence(58*X,55,197*X);
    fence(263*X,55,60*X);
    c.restore();
    // Include the nose of the leading carriage and the tail of the last.
    return clamp(Math.min(end+281-256*X,263*X+9*281-end)/144+1,0,1);
  }
  function signal(x,y,closed=null) {
    stand(y);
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
    c.restore();
  }
  function locSign(x,y,name,w=120,withDistrict=false) {
    line([x,y,x+47,y+31],'#14151759',5);
    stand(y);
    box(x-3,y-67,6,67,'#423d34');box(x-2,y-67,2,67,'#9c9076');
    enamel(x-w/2,y-78,w,26,withDistrict?'':name,'#ddd1b1','#2d3230',13);
    if(withDistrict){
      JohokuLandmarks.stationPrint(c,x-36,y-65,2.1);
      label(name,x+23,y-65,13,'#2d3230');
    }
    c.restore();
  }
  function bubble(x,foot,msg) {
    const y=foot-103;
    stand(foot);
    c.font='850 13px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
    const w=c.measureText(msg).width*.5+15;
    const sx=x-cameraX+lean*(foot-cameraY);
    const u=lean?x+clamp(sx,w+9,viewW-w-9)-sx:x;
    const tip=clamp(x,u-w+10,u+w-10);
    const rim=[u-w+6,y-15,u+w-6,y-15,u+w,y-9,u+w,y+9,u+w-6,y+15,
      tip+4,y+15,tip,y+21,tip-4,y+15,u-w+6,y+15,u-w,y+9,u-w,y-9,u-w+6,y-15];
    line(rim,'#171310a3',4);line(rim,'#191919f2',0,true);line(rim,'#cca369',1.2);
    label(msg,u,y,13,cream);c.restore();
  }
  function marker(x,y) {
    c.save();
    c.translate(x,y+1);c.scale(1,.535);
    pool(0,0,43,43,'#fed26b61');
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);
      c.beginPath();c.arc(0,0,23,.15,1.42);
      c.strokeStyle='#3c250ccc';c.lineWidth=4;c.stroke();
      c.strokeStyle='#f8ce79';c.lineWidth=1.8;c.stroke();
      const f=25+Math.sin(time*3);
      line([f-3,0,f,-3.8,f+6,0,f,3.8],'#563011',0,true);
      line([f-2,0,f,-2.5,f+4,0,f,2.5],'#fff0b7',0,true);
    }
    c.beginPath();c.arc(0,0,19,0,Math.PI*2);c.strokeStyle='#ebc785';c.lineWidth=.9;c.stroke();
    c.restore();
  }
  // An oblique street has one scale from kerb to kerb. Vary stature by
  // a few centimetres, independently of the camera and the direction of travel.
  function person(group,x,y,opt) {
    const left=x-cameraX+lean*(y-cameraY);
    if(lean&&(left<-108||left>viewW+40||y<cameraY-50||y>cameraY+viewH+88))return;
    const kind=opt.kind, variation=(opt.variant||0)%4;
    const height=kind==='hero'||kind==='student'?72:kind==='teacher'?77:73+variation;
    const dir=Math.atan2(Math.sin(opt.dir),Math.cos(opt.dir)+lean*Math.sin(opt.dir));
    // The same mixed-year group hangs out both outside and inside the shop.
    const year=opt.year??(kind==='student'?1+(opt.variant*5+2)%6:undefined);
    group.push({x,y,...opt,year,height,dir,t:time});
  }
  function groundShadow(walker) {
    const {x,y,dir,moving,phase}=walker;
    const h=globalThis.JohokuPeople.apparentHeight(walker);
    const step=moving?Math.sin(phase)*.111:0;
    const dx=Math.sin(dir)*.053+Math.cos(dir)*(.01+step);
    const dy=(Math.sin(dir)*(.01+step)-Math.cos(dir)*.053)*.32;
    stand(y);
    pool(x,y,h*.27,h*.084,'#100e12a6');
    c.translate(x,y);c.scale(h,h);
    // Only project the upright body. The moving soles already lie in the
    // plane of the pavement and attach each shadow to the matching foot.
    const side=dx-.99*dy<0?-1:1, u=side*dx, v=side*dy;
    c.beginPath();
    c.moveTo(-u-.038,-v);
    c.save();c.transform(.96,-.22,-.99,-.53,0,0);
    c.lineTo(-.126,-.43);c.lineTo(-.119,-.68);
    c.lineTo(-.175-step,-.45);c.lineTo(-.222-step,-.46);
    c.lineTo(-.162,-.774);c.lineTo(-.058,-.829);
    c.ellipse(0,-.90,.075,.093,0,2.55,6.94);
    c.lineTo(.158,-.782);c.lineTo(.202+step,-.476);c.lineTo(.165+step,-.456);
    c.lineTo(.10,-.66);c.lineTo(.117,-.43);c.restore();
    c.lineTo(u+.038,v);c.lineTo(u-.038,v);c.lineTo(.36,.18);c.lineTo(-u+.038,-v);
    c.fillStyle='#12172068';c.fill();
    c.restore();
  }
  function drawPeople(group) {
    // Keep every cast shadow on the paving. A passer in front of another
    // walker should cover the far person's shoes, not cast a shadow on them.
    for (const u of group) groundShadow(u);
    const focus=group.filter(u=>u.omura||u.kind==='hero'&&u.pose);
    for (const u of group.sort((a,b)=>a.y-b.y)) {
      const {x,y}=u;
      stand(y);
      if(u.kind==='hero') marker(x,y);
      if(u.kind!=='hero'&&focus.some(f=>u!==f&&y>=f.y&&y-f.y<54&&
          Math.abs(x-f.x+lean*(y-f.y))<19))c.globalAlpha=.46;
      globalThis.JohokuPeople.draw(c,x,y,u);
      if(u.snack) {
        const scale=globalThis.JohokuPeople.apparentHeight(u)/72;
        const left=x+(u.variant%2?-13:4)*scale,top=y-35*scale;
        box(left-1,top,10,14,'#392119');
        box(left,top+1,8,12,u.snack);
        box(left,top+3,8,2,cream);box(left+1,top+7,4,1,'#eaca83');
      }
      c.restore();
    }
  }
  function guide(p,hero) {
    for(let j=0;j<6;j++){
      const m=p.m+p.direction*(6.5+j*5);
      if(m<0||m>R.length)break;
      const a=R.at(m);
      c.save();c.translate(a.x*X,a.y*Y);c.rotate(Math.atan2(p.direction*a.dy*Y,p.direction*a.dx*X));
      c.globalAlpha=(.89+.11*Math.cos(time*4-j))*(1-j*.105);
      const chevron=[-7,-8,7,0,-7,8,-3,0];
      pool(0,0,16,12,'#ffd46d70');
      line(chevron,'#2a1d14',0,true);
      line([-5,-6,5,0,-5,6,-1,0],'#ffcf70',0,true);
      line([-3,-4,4,0,-1,0],'#fff3b7',0,true);
      c.restore();
    }
    if(hero.goal&&Math.abs(p.m-hero.goal.m)<55){
      const a=R.position(hero.goal);
      c.beginPath();c.ellipse(a.x*X,a.y*Y,17,9,0,0,Math.PI*2);c.strokeStyle='#ffda85';c.lineWidth=2.2;c.stroke();
    }
  }
  // Most houses are placed on blocks, with hand-placed details at each turn.
  function residential(px,py,w,h) {
    const block=(x,y,n,shop=false)=>{
      const a=R.near(x,y-6);
      const lane=a.m>crossing.m+15&&a.m<turn.m-15||a.m>school.m+16&&a.m<avenue.m-20||a.m>R.shopTurn+20;
      if(a.offset<(lane?27:a.m>crossing.m?20:15)||Math.abs(y-6-(x*.346+338.3+highwayShift))<32
        ||y<155 && Math.abs(y-6-(x*.37+17))<14
        ||x>258&&x<402&&y>gate.y-9)return;
      if(y<157&&x>68&&x<220&&y>x*.37+8)return;
      if(y>turn.y-12&&y<turn.y+25&&x>242&&x<289)return;
      if(x>304&&x<337&&y>school.y+20&&y<avenue.y-10)return;
      const v=y-highwayShift;
      if(v>393&&v<453&&x>258&&x<417)return;
      if(v<496&&v>444&&x>295&&x<349)return;
      if(v>470&&v<504&&x>360&&x<383)return;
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
      if(a.y<py-18||a.y>py+h+20||m>turn.m-15&&m<school.m+15||m>avenue.m-19&&m<R.shopTurn+20)continue;
      for(const sign of [-1,1]) {
        const n=Math.floor(random(m+sign*1.7)*300);
        const x=a.x+sign*15.4,y=a.y+7;
        if(sign===1&&(m<turn.m||m>school.m&&m<avenue.m))continue;
        if(sign===1&&y>475+highwayShift&&y<503+highwayShift) {
          // Leave room for the tiled clinic and its paved bicycle forecourt.
          bush((x+2)*X,y*Y,n);
          continue;
        }
        if(R.near(x,y-6).offset<13)continue;
        if(n%4!==0)house(x*X,y*Y,n,n%7===2);
        else {
          bush(x*X,y*Y-50,n,n%2===0,true);
          bush((x+4*sign)*X,y*Y,n);
        }
        const b=R.at(m+5);
        if(n%4===0)pole((a.x+sign*6)*X,a.y*Y,n%8===0);
        if(n%3===1)fence((a.x+sign*7)*X,(a.y-7)*Y,(b.x-a.x)*X,Y*13);
        bush((b.x+sign*9.6)*X,b.y*Y,n,n%7===0,n%3===2);
      }
    }
  }
  function landmark(kind,x,y) {
    const width={magic:310,lawson:245,karaoke:245,store:185,cornerFlats:246,schoolTurn:236}[kind];
    if(width){
      frontage(x,y,width,166);
      const art=raster(kind,680,510,()=>{
        c.scale(2,2);c.translate(170,239);
        globalThis.JohokuLandmarks.draw(c,kind,0,0);
        c.globalCompositeOperation='source-atop';
        box(-170,-239,340,255,wash(-110,-240,48,0,'#32251d28','#8b522d20','#0e10164e'));
        c.fillStyle=c.createPattern(grain(),'repeat');c.fillRect(-170,-239,340,255);
        line([22,-239,170,-239,170,4,89,4],'#11182040',0,true);
      });
      stand(y);c.translate(x,y);c.transform(1,.086,0,1,0,0);
      c.drawImage(art,-170,-239,340,255);
      c.restore();
    }else{
      stand(y);globalThis.JohokuLandmarks.draw(c,kind,x,y);c.restore();
    }
  }
  function primaryBlock(x,y) {
    frontage(x,y,278,235);stand(y);
    const art=raster('elementary',560,538,()=>{
      c.scale(2,2);
      box(0,0,255,268,wash(0,0,180,249,'#bfad8b','#a5977d','#817865'));
      line([255,0,280,4,280,244,255,268],'#514939',0,true);
      for(let i=0;i<5;i++) {
        const top=i*51+14;
        box(4,top,247,37,'#26292b');
        for(let j=0;j<11;j++) {
          const left=7+j*22;
          box(left,top+2,19,32,wash(left,top,left+9,top+30,'#515b58','#334046','#232c2d'));
          line([left,top+1,left+14,top+1,left,top+17],'#c6cdbb32',0,true);
          box(left-1,top+1,1.7,34,'#ac9f85');
          box(left,top+10,21,1.3,'#948a74');
        }
        box(2,top+37,251,4,'#d8c197');
        box(2,top+41,251,4,'#211e1940');
        for(let j=0;j<3;j++)box(44+j*88,top-5,10,51,'#54493a89');
        for(let j=0;j<3;j++)box(40+j*88,top-6,10,51,'#ab9a7e');
      }
      c.globalCompositeOperation='source-atop';
      c.fillStyle=c.createPattern(grain(),'repeat');c.fillRect(0,0,280,269);
    });
    c.translate(x,y);c.transform(1,.14,0,1,0,0);
    c.drawImage(art,-30,-262,280,269);
    c.restore();
  }
  function frontGate(x,y,p) {
    // The two gateposts, pulled-aside iron leaves and clipped bushes continue
    // around the other side of the threshold on the campus map.
    for(const s of [-1,1]) {
      const side=x+122*s;
      for(let i=0;i<38;i++) {
        const a=side+(18+i*8.2)*s;
        line([a,y,a+45,y+49],'#12192259',2.5);
      }
      line([side-14,y,side+18,y,side+83,y+64,side+54,y+64],'#13171f6c',0,true);
      stand(y);
      const rails=s>0?side+16:side-321;
      for(let i=0;i<38;i++) {
        const a=rails+i*8.2;
        box(a-1,y-65,3.6,65,'#151a1c');
        box(a-1,y-65,.8,65,'#82765f');
        line([a-2.3,y-65,a+.6,y-72,a+3.8,y-65],'#171b1d',0,true);
      }
      for(const dy of [8,55]) {
        box(rails,y-dy,306,5,'#10171b');box(rails,y-dy,306,1.1,'#978362');
      }
      box(side-17,y-92,38,95,'#493e30');
      box(side-14,y-92,31,94,wash(side-14,y,side+17,y,'#ddcba0','#bfa781','#998a6e'));
      for(let i=1;i<6;i++)box(side-14,y-i*15,31,1,'#59473577');
      for(const dy of [9,94]) {
        box(side-20,y-dy,42,9,'#534738');box(side-20,y-dy,42,6,'#b9a783');
        box(side-20,y-dy,42,1.6,'#f5e1ad');
      }
      box(side-9,y-77,20,51,'#b4955d');
      box(side-8,y-76,18,49,'#252521');
      for(let j=0;j<4;j++)label('J北学園'[j],side+1,y-69+j*11.5,10,cream);
      c.restore();
      for(let i=0;i<5;i++)bush(side+s*(52+i*58),y+5,i);
    }
    stand(y);
    box(x+165,y-68,205,69,wash(x+165,y-67,x+370,y,'#e2d2ac','#97896c'));
    box(x+165,y-68,205,3,'#f7dfa5');box(x+165,y-63,205,3,'#71604b');
    for(let i=0;i<6;i++)box(x+165+i*38,y-59,1,57,'#54412e47');
    c.textAlign='center';c.font='bold 18px Georgia,serif';
    c.fillStyle=cream;c.fillText('J-Poku Gakuen',x+268,y-30);
    c.fillStyle='#302721';c.fillText('J-Poku Gakuen',x+267,y-31);
    c.restore();
    stand(y+103);
    pool(x-93,y+80,94,33,'#0c0d10d9');
    globalThis.JohokuLandmarks.drawCar(c,x-174,y+4,152,101,p.charred,JohokuSchool.repairing(p));
    c.restore();
  }
  function scene(p,y,h,group) {
    if(y<155){
      const closed=railway();
      for(let i=0;i<9;i++){
        const x=(86+i*15)*X, a=R.near(86+i*15,90);
        const b=a.y*Y+299;
        if(i<3)continue;
        bush(x-124,b-58,i,i%3===0,true);
        if(i!==5)house(x,b+46,i,i%2===1);
        if(i===5)landmark('karaoke',x-31,b-10);
        if(i%2===0)bicycle(x+49,b-171,'#20807e');
      }
      house(103*X,78*Y,3,true);
      station(117.5*X,81.8*Y);
      pole(97.4*X,79*Y,true);
      for(let i=0;i<2;i++)bicycle((106.9+3.5*i)*X,82.5*Y,['#1e6e80','#d75047'][i]);
      house(136*X,84.5*Y,2,true);
      house(150*X,87.7*Y,4,true);
      machine(128.2*X,83.8*Y);
      bush(142*X,85*Y,2);
      bush(95*X,78*Y,1,true,true);
      bush(144.7*X,87*Y,3,true,true);
      bush(97*X,90*Y,4,true,true);
      bush(109*X,95.3*Y,5,true,true);
      bush(106*X,98*Y,5);
      for(const [i,x] of [84,98,118.4].entries())house(x*X,(109+5*i)*Y,i,i===1);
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
    if(y<avenue.y&&y+h>turn.y-20){
      c.save();c.translate(0,turnShift*Y);
      house(245*X,238*Y,0);
      house(261*X,272*Y,3);
      landmark('cornerFlats',280.3*X,234*Y);
      bush(256*X,265*Y,2,false,true);
      fence(246*X,255*Y,28*X,-5*Y);
      pole(270*X,237*Y);
      hedgeCorner();
      c.restore();
      for(let i=0;i<2;i++){
        const yy=(school.y+24+i*24)*Y,xx=(312+2*Math.sin(i))*X;
        primaryBlock(xx,yy+114);
        bush(xx-42,yy+125,i,i%2===0,true);
      }
      for(let i=0;school.m+i*4<avenue.m-8;i++){
        const a=R.at(school.m+i*4);
        bush((a.x+10.5)*X,a.y*Y,i,i%7===0,i%4===1);
        fence((a.x+7.7)*X,a.y*Y,0,47);
      }
      locSign(305*X,(school.y+25)*Y,'第四小学校',132,true);
    }
    if(y<501+highwayShift&&y+h>362+highwayShift){
      c.save();c.translate(0,highwayShift*Y);
      for(let i=0;i<10;i++){
        const x=272+i*14,yy=.346*x+307;
        if(i!==1&&i!==6&&R.near(x,yy+highwayShift-6).offset>14)house(x*X,yy*Y,i,true);
        if(i<1||i>7)house(x*X,(yy+58)*Y,i+3);
      }
      for(let i=0;i<14;i++) {
        const x=265+10*i;
        if(i!==3&&i!==10)bush(x*X,(.346*x+310.7)*Y,i,i%5===0,true);
        if(i%2===0&&i!==10)pole(x*X,(.346*x+312)*Y,true);
      }
      foldingGate(300*X,416*Y);
      signal(368*X,444*Y);
      line([361*X,471*Y,381*X,477*Y,381*X,491*Y,359*X,491*Y],paving('slabs'),0,true);
      for(let i=0;i<8;i++)line([(361+i*2)*X,473*Y,(359+i*2)*X,491*Y],'#706b603d',1);
      for(let i=0;i<9;i++)line([(361-i*.23)*X,(475+i*2)*Y,380*X,(475+i*2)*Y],'#706b603d',1);
      landmark('schoolTurn',372.6*X,488*Y);
      bush(363.8*X,485*Y,3);
      bicycle(376.4*X,489.2*Y,'#424f51');
      fence(365.8*X,490*Y,65);
      locSign(363*X,468*Y,'J北学園 ↓',98);
      bush(309*X,468*Y,2,true,true);
      bicycle(328*X,467*Y,'#a54a41');
      c.restore();
      for(const s of R.shops){
        if(s.kind==='sweets')sweets(s.x*X,s.y*Y);
        else landmark(s.kind,s.x*X,s.y*Y);
      }
      for(let i=0;i<7;i++) {
        person(group,(316+4.45*i)*X,(467+highwayShift+i*1.22+Math.sin(i)*1.5)*Y,
          {kind:'student',variant:i,dir:i%2?.13:Math.PI});
      }
    }
    if(y+h>gate.y-33) {
      for(let i=-4;i<=4;i++)if(Math.abs(i)>1) {
        bush((329+i*9)*X,(gate.y+4)*Y,i+5,true,true);
        bush((329+i*9)*X,(gate.y-6)*Y,i+5);
      }
      frontGate(329*X,(gate.y+10)*Y,p);
      person(group,332.7*X,(gate.y+1)*Y,{kind:'teacher',coach:'turf',pose:'whistle',dir:-2.2,variant:2});
    }
  }
  // Keep combat in the walking camera. Project the actual locked charge
  // line, including its clipped end at the kerb, onto the same paving.
  function streetFeet(encounter,a) {
    const pt=encounter.toStreet(a);
    let x=pt.x*X;
    if(encounter.omura&&a.resolve){
      // On this shallow projection two pupils at punching distance can
      // share a silhouette. Ease them apart only for the close-up stance.
      const me=encounter.toStreet(encounter.actor);
      const dy=(pt.y-me.y)*Y,dx=x-me.x*X+lean*dy;
      x+=clamp(dx,-12,12)*clamp((49-Math.hypot(dx,dy))/28,0,1);
    }
    return [x,pt.y*Y];
  }
  function streetPoint(x,y,encounter,fight) {
    // R.goal projects the paving. A tap higher up on a standing sprite
    // would otherwise select a patch of road several metres behind it.
    for(const {actor} of fight.frame.people){
      if(!actor.resolve)continue;
      const [u,v]=streetFeet(encounter,actor);
      const foot=v-cameraY;
      if(Math.abs(x-(u-cameraX+lean*foot))<=16 && y>=foot-78 && y<=foot+7)
        return {x:actor.x,y:actor.y};
    }
    return encounter.fromStreet(R.position(goal(x,y)));
  }
  function streetFight(group,hero) {
    const {frame}=hero.fight;
    const feet=a=>streetFeet(hero.encounter,a);
    for(const {actor,appearance} of frame.people){
      const [x,y]=feet(actor),cast=actor.cast;
      person(group,x,y,appearance);
      if(!actor.resolve)continue;
      oval(x,y,17,10,'#bc231778');
      if(cast?.type!=='dash')continue;
      const dx=Math.cos(cast.dir),dy=Math.sin(cast.dir);
      const edge=(u,v)=>feet({x:cast.x+dx*u-dy*v,y:cast.y+dy*u+dx*v});
      const lane=[...edge(0,-44),...edge(cast.length,-44),...edge(cast.length,44),...edge(0,44),...edge(0,-44)];
      line(lane,'#ad160cb0',0,true);line(lane,'#ffb087',1.5);
      for(let i=8+(frame.time*90)%64;i<cast.length-14;i+=64)
        line([...edge(i,-23),...edge(i+14,0),...edge(i,23)],'#ffdd9d',2);
    }
    drawPeople(group);
    for(const {actor} of frame.people){
      if(!actor.resolve)continue;
      const [x,y]=feet(actor);
      stand(y);
      box(x-20,y-80,40,6,ink);box(x-19,y-79,38*actor.resolve/actor.max,4,'#ff6941');
      c.restore();
      if(actor.cast)bubble(x,y,actor.cast.text);
    }
    for(const effect of frame.effects){
      const [x,y]=feet(effect);
      c.save();c.globalAlpha=clamp(1-effect.age/effect.life,0,1);
      if(effect.type==='trail'||effect.type==='skill'){
        const [u,v]=feet({x:effect.tx,y:effect.ty});
        line([x,y-23,u,v-23],effect.color||cream,3);
      }
      if(effect.type==='ring'||effect.type==='sweep'){
        const [u]=feet({x:effect.x+effect.range,y:effect.y});
        pool(x,y,u-x,(u-x)*Y/X,'#ffde91bd');
      }
      if(effect.text){
        stand(y);
        const top=y-88-30*effect.age;
        label(effect.text,x+1,top+1,14,ink);label(effect.text,x,top,14,effect.color||cream);
        c.restore();
      }
      c.restore();
    }
  }
  function pedestrians(p,here,hero,group) {
    const x=here.x*X,y=here.y*Y;
    const ax=132.5*X,ay=90.7*Y;
    const greeting=p.m<15&&p.year===1&&!hero.moving&&Math.abs(ax-x+lean*(ay-y))>36;
    if(greeting)person(group,ax,ay,{kind:'student',year:p.year,dir:2.9,variant:3});
    const crowd=hero.crowd||globalThis.JohokuStreet.crowd();
    for(const a of crowd.people){
      if(Math.abs(a.m-p.m)>95)continue;
      const {dir,moving,kind,year,variant,phase}=a;
      person(group,a.x*X,a.y*Y,{dir,moving,kind,year,variant,phase});
    }
    if(hero.fight&&hero.encounter)return streetFight(group,hero);
    for(const a of hero.fallen||[])person(group,a.x*X,a.y*Y,a);
    if(p.threat!==null&&Math.abs(p.m-p.threat)<28){
      const a=R.at(p.threat),adult=p.rivalType==='adult',yielding=p.rivalType==='yield';
      for(const [i,lane] of (adult?[0]:[-.85,.85]).entries()){
        const spot=R.position({m:p.threat+p.direction*(2.8+i*.7),
          side:yielding?Math.sign(lane)*3.77:clamp(p.side,-3,3)+lane});
        person(group,spot.x*X,spot.y*Y,{kind:adult?'passer':'rival',year:Math.min(6,p.year+1),
          variant:3+i,dir:Math.atan2(-p.direction*a.dy,-p.direction*a.dx)});
      }
    }
    person(group,x,y,{kind:'hero',face:p.face,makeover:p.makeover,year:p.year,dir:hero.dir,phase:hero.phase,bald:p.bald,untidy:!p.tidy,
      moving:hero.moving,outfit:p.outfit,hasBag:!p.bag});
    drawPeople(group);
    if(greeting)bubble(ax,ay,p.direction===1?'おい、新入生！ こっち！':'北口、寄ってく？');
    const duty=group.find(a=>a.coach==='turf');
    if(duty)bubble(duty.x,duty.y,'肉');
  }
  const shopFriends=[[-199,23],[-156,17],[-100,39],[-52,58],[82,69],[129,57],[207,41]];
  const plazaScale=(w,h,mode)=>Math.min(1.38,w/(mode==='north'?550:676),h/445);
  function plazaPoint(w,h,mode,x,y){
    const z=plazaScale(w,h,mode),u=(x-w/2)/z,v=(y-h*.52)/z;
    if(mode==='north'){
      // Only the arcade frontage costs a coin. The street sign and the
      // vending machine in front of the neighbouring houses are scenery.
      const sign=u<-115&&v>-78&&v<-40;
      if(!sign&&Math.abs(u)<151&&v>-201&&v<0)return {action:'play'};
    }else{
      const talking=Math.abs(u+82)<69&&Math.abs(v+64)<18;
      if(talking||shopFriends.some(([a,b])=>Math.abs(u-a)<16&&v>b-56&&v<b+4))return {action:'chat'};
      if(v<0&&v>(u<0?-185:-152)&&Math.abs(u)>9&&Math.abs(u)<240)return {action:u<0?'snack':'lawson'};
    }
    return {x:u/24,y:v/24};
  }
  function plazaExit(g,x,y){
    g.save();g.translate(x,y);g.lineJoin='round';g.lineCap='round';
    g.beginPath();
    for(const t of [-6,2]){g.moveTo(-15,t-3);g.lineTo(0,t+3);g.lineTo(15,t-3);}
    g.strokeStyle='#2e1c0edd';g.lineWidth=6;g.stroke();
    g.strokeStyle='#ffda89';g.lineWidth=2.5;g.stroke();
    g.restore();
  }
  function plaza(w,h,p,mode,hero) {
    const north=mode==='north',group=[];
    c.save();c.translate(w/2,h*.52);
    const z=plazaScale(w,h,mode);
    c.scale(z,z);
    const dx=w/z,dy=h/z;
    box(-dx,-dy,2*dx,2*dy,paving('slabs'));
    box(-dx,-112,2*dx,246,paving('brick'));
    box(-dx,132,dx*2,15,'#9b8262');box(-dx,147,dx*2,dy,paving('asphalt'));
    box(-dx,157,dx*2,4,'#ceb68b');
    for(let i=0;i<17;i++)box(i*115-948,213,55,4,'#dfccaa');
    for(let i=0;i<5;i++)box(212,172+i*26,110,12,'#dfccaa');
    c.fillStyle=c.createPattern(grain(),'repeat');c.fillRect(-dx,-dy,2*dx,2*dy);
    // Portrait framing reveals the next block and the far kerb.
    if(dy>645) {
      for(let i=-2;i<=2;i++) {
        house(i*219+54,-347,i+7);
        bush(i*219-58,-347,i+4,i%2===0,true);
      }
      box(-dx,277,2*dx,4,'#ceb68b');
      box(-dx,294,2*dx,dy,paving('slabs'));
      fence(-dx,317,2*dx);
      for(let i=-3;i<=3;i++)bush(i*134,389,5+i,i%3!==0,true);
    }
    for(let i=-4;i<5;i++) {
      house(i*220,-154,Math.abs(i+5));
      if(Math.abs(i)>=2)house(i*212,-12,Math.abs(i+9),true);
      bush(i*220-132,-99,Math.abs(i),i%2===0,true);
    }
    if(north){
      landmark('magic',0,-5);machine(180,-2);
      bicycle(118,16,'#9e4134');bicycle(156,26,'#155475');
      locSign(-195,5,'',152);
      box(-263,-69,83,18,'#294b66');
      JohokuLandmarks.stationMosaic('kana',(u,v,color)=>box(-258+u*3.2,-65+v*3.2,3.3,3.3,color));
      label('北口 →',-151,-59,13,'#2d3230');
      person(group,62,39,{kind:'clerk',dir:2.12});
    }else{
      sweets(-127,-8);landmark('lawson',126,-8);
      machine(263,-5);bicycle(178,16,'#3b8077');
      for(const [i,[x,y]] of shopFriends.entries()){
        person(group,x,y,{dir:i%2?2.94:.35,variant:i,kind:'student',
          snack:['#bb3b2b','#c48224','#2d654e'][i%3]});
      }
    }
    bush(-295,42,3,true,true);bush(314,31,5,false,true);
    pole(-251,39,true);
    plazaExit(c,0,126);
    if(hero.goal)marker(hero.goal.x*24,hero.goal.y*24);
    const x=hero.plazaX||0,y=hero.plazaY||78;
    for(let i=0;i<5;i++){
      const u=((time*24+197*i)%928)-464,v=112+i%2*15;
      if(Math.abs(x-u)<29&&Math.abs(y-v)<63)continue;
      person(group,u,v,{dir:0,kind:'passer',variant:i,moving:true,phase:time*6+i});
    }
    person(group,x,y,{kind:'hero',face:p.face,makeover:p.makeover,year:p.year,dir:hero.dir,phase:hero.phase,moving:hero.moving,
      bald:p.bald,untidy:!p.tidy,outfit:p.outfit,hasBag:!p.bag});
    drawPeople(group);
    if(north)bubble(98,39,'１ゲーム 100円！');
    else bubble(-82,39,hero.message||['一口ちょうだい。','今日もここにいたのか。','もう一本、当たった！'][Math.floor(time*.32)%3]);
    c.restore();
  }
  // A single overscanned patch, bounded by the viewport, avoids repainting
  // all the side streets and neighbours on every step. The train, crossing,
  // house fronts at landmarks and people remain live and draw over the patch.
  let scenery;
  function backdrop(w,h) {
    const left=cameraX+lean*cameraY,top=cameraY;
    const scale=clamp(c.getTransform().a,1,1.2);
    if(!scenery||scenery.scale!==scale||scenery.left>left||scenery.top>top||
        scenery.right<left+w||scenery.bottom<top+h||scenery.trees!==trees||scenery.buildings!==buildings){
      const edge=137,ctx=c,canvas=scenery?.canvas||document.createElement('canvas');
      const x=Math.floor(left)-edge,y=Math.floor(top)-edge;
      const width=Math.ceil(w)+edge*2,height=Math.ceil(h)+edge*2;
      // On tall screens WebKit spends more time shearing each pavement
      // pattern than projecting the whole road once. On wide screens the
      // extra copy costs more. Keep buildings sharp in both orientations.
      const tall=h>w,worldX=x-lean*(y+height),worldWidth=width+lean*height;
      const pixels=Math.ceil((tall?worldWidth:width)*scale);
      if(canvas.width!==pixels)canvas.width=pixels;
      if(canvas.height!==Math.ceil(height*scale))canvas.height=Math.ceil(height*scale);
      c=canvas.getContext('2d');
      c.setTransform(scale,0,tall?0:lean*scale,scale,-(tall?worldX:x)*scale,-y*scale);
      const px=worldX/X,py=y/Y,span=worldWidth/X;
      ground(px,py,span,height/Y);
      if(tall){
        c.setTransform(scale,0,lean*scale,scale,-x*scale,-y*scale);
        c.drawImage(canvas,worldX,y,canvas.width/scale,canvas.height/scale);
      }
      residential(px,py,span,height/Y);
      c=ctx;
      scenery={canvas,scale,left:x,top:y,right:x+width,bottom:y+height,trees,buildings};
    }
    c.drawImage(scenery.canvas,scenery.left-left,scenery.top-top,scenery.canvas.width/scale,scenery.canvas.height/scale);
  }
  function draw(ctx,w,h,p,mode,hero) {
    c=ctx;time=hero.time;viewW=w;viewH=h;
    c.save();
    if(!buildings)buildings=sheet('streetsArt');
    if(!trees){
      trees=sheet('treesArt');
      if(trees)treeShade=raster('treeShade',768,512,()=>{
        c.drawImage(trees,0,0,768,512);
        c.globalCompositeOperation='source-in';
        box(0,0,768,512,'#10141e78');
      });
    }
    lean=mode==='north'||mode==='sweets'?0:.39;
    if(!lean)plaza(w,h,p,mode,hero);
    else {
      const here=R.position(p);
      cameraX=here.x*X-w*.5+Math.min(w*.09,97)*clamp(1-p.m/50,0,1);
      cameraY=here.y*Y-h*.53+Math.min(64,h*.11)*clamp((p.m-R.length+55)/55,0,1);
      cameraX+=lean*(here.y*Y-cameraY);
      backdrop(w,h);
      c.save();c.transform(1,0,lean,1,0,0);c.translate(-cameraX,-cameraY);
      const group=[];
      scene(p,cameraY/Y,h/Y,group);
      if(mode==='road'&&!hero.fight)guide(p,hero);
      pedestrians(p,here,hero,group);
      c.restore();
    }
    if(p.direction>0){
      box(0,0,w,h,wash(0,0,w,h,'#ffda8d16','#fbe29b00','#16283d16'));
    }else{
      const glow=c.createLinearGradient(0,h,w,0);
      glow.addColorStop(0,'#41204840');glow.addColorStop(.7,'#fb754339');glow.addColorStop(1,'#ffb36976');
      c.fillStyle=glow;c.fillRect(0,0,w,h);
    }
    const light=c.createRadialGradient(w*.5,h*.48,Math.min(w,h)*.29,w*.5,h*.5,Math.hypot(w,h)*.52);
    light.addColorStop(0,'#10223500');light.addColorStop(1,'#12213555');c.fillStyle=light;c.fillRect(0,0,w,h);
    c.restore();
  }
  function goal(x,y){return R.goal((x-lean*y+cameraX)/X,(y+cameraY)/Y);}
  globalThis.JohokuTown={draw,goal,streetPoint,plazaPoint,plazaExit};
})();
