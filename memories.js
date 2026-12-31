// Short recollections. The caller owns the clock and the dialogue.
// Every pose is sampled at an absolute time so waiting never replays a mishap.
(() => {
  'use strict';
  let g;
  const ink='#191820',cream='#fff0ca',tau=2*Math.PI;
  const paths=new Map();
  const part=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
  function ease(t,a,b){
    const q=part(t,a,b);
    return q*q*(3-2*q);
  }
  function picture(id){
    const image=g.canvas.ownerDocument.getElementById(id);
    return image?.complete&&image.naturalWidth?image:null;
  }
  function tint(x,y,u,v,...colors){
    const fill=g.createLinearGradient(x,y,u,v);
    colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
    return fill;
  }
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function line(c,width,...points){
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.strokeStyle=c;g.lineWidth=width;g.stroke();
  }
  function oval(x,y,rx,ry,c,angle=0){
    g.beginPath();g.ellipse(x,y,rx,ry,angle,0,tau);
    g.fillStyle=c;g.fill();
  }
  function path(d){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    return paths.get(d);
  }
  function shape(c,d,edge='',width=1){
    const p=path(d);
    g.fillStyle=c;g.fill(p);
    if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke(p);}
  }
  function label(str,x,y,size,c,width,stroke=''){
    g.font='bold '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    if(stroke){g.strokeStyle=stroke;g.lineWidth=size*.14;g.strokeText(str,x,y,width);}
    g.fillStyle=c;g.fillText(str,x,y,width);
  }
  function halo(x,y,rx,ry,color){
    g.save();g.translate(x,y);g.scale(rx,ry);
    const glow=g.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,color);glow.addColorStop(1,'#fff0');
    box(-1,-1,2,2,glow);
    g.restore();
  }
  function actor(x,y,opts,lean=0){
    const h=globalThis.JohokuPeople.apparentHeight?.(opts)??opts.height;
    oval(x+6,y+1,h*.235,h*.051,'#0c101992');
    g.save();
    if(lean){g.translate(x,y);g.rotate(lean);g.translate(-x,-y);}
    globalThis.JohokuPeople.draw(g,x,y,opts);
    g.restore();
  }

  // The experiment table masks the bottom of the white tracksuit. The face
  // and collar above it come from the first portrait, never the coach below it.
  function sleeve(a,b,forearm){
    g.save();
    g.translate(...a);g.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
    g.scale(Math.hypot(b[0]-a[0],b[1]-a[1])/70,forearm?.89:1.12);
    const fabric=tint(0,-21,0,22,'#e1bf92','#f6dfb8','#c7a985','#a5866f','#5e473e');
    shape(fabric,forearm?
      'M-10 -18 Q-3 -24 6 -21 L16 -22 L19 -20 L43 -19 L50 -17 L60 -18 L68 -13 L68 13 L55 16 L51 17 L41 17 L9 23 Q-14 23 -16 10Z':
      'M-13 -16 Q-10 -25 1 -24 L23 -22 L37 -19 L43 -21 L62 -17 Q94 -11 83 10 Q77 23 60 20 L49 23 L24 21 L16 23 L-4 20 L-18 10Z');
    line('#fff2d59c',1.5,-6,-19,14,-20,33,-17,48,-16);
    line('#694e3f87',1.3,-6,18,19,19,42,17,59,15);
    shape('#71492c24','M-5 12 L12 -9 L4 16Z');
    for(let i=0;i<5;i++){
      const x=i*10+3,v=Math.cos(i*5);
      line('#66483288',1.4,x+6,17,x,7,x+v*8,-3);
      line('#fff9d061',1.3,x+7,16,x+2,7,x+v*6,-2);
    }
    if(forearm){
      box(58,-14,15,28,tint(0,-14,0,14,'#fff5ce','#d5bc98','#674b3f'));
      for(let i=0;i<6;i++)line('#593e3469',1,60+2*i,-13,60+2*i,13);
    }else{
      line('#252335',4,-8,-12,17,-13,37,-11,58,-9);
      line('#cf9e43',1.2,-7,-9,15,-10,38,-8,55,-6);
    }
    g.restore();
  }
  function instructor(t,tap){
    const photo=picture('staffArt');
    if(!photo){
      actor(340,539,{kind:'teacher',coach:'recruit',height:456,dir:1.3,t});
      return;
    }
    const bend=9*tap+1.2*Math.sin(t*3);
    g.save();g.translate(326+bend,63+tap*6);g.rotate(tap*.045);
    shape(tint(-109,194,106,223,'#b6906c','#ebcfa6','#d5b795','#d0b59b','#88746a','#483a38'),
      'M-109 342 L-101 167 Q-97 148 -75 140 L-43 128 L34 120 Q88 132 103 155 L93 255 L103 361Z','#291813',2);
    shape(tint(-110,160,-43,169,'#f5d8a3','#c4a184','#806454','#19162288'),
      'M-73 145 Q-108 137 -115 205 L-132 314 L-93 339 Q-62 254 -73 145Z');
    for(let i=0;i<7;i++){
      line('#6e5a4a6a',2,-82,179+21*i,-94,196+20*i,-73,194+21*i);
      line('#fff1cf64',2,-103,183+21*i,-77,197+20*i);
      line('#5545374c',2,83,206+18*i,41,221+17*i,16,213+19*i);
    }
    line('#373039',5,-113,259,-100,175,-91,157,-53,140);
    line('#d9a14a',1.5,-109,260,-96,177,-88,160,-50,141);
    shape('#64432a44','M-77 174 L-34 161 L-52 176 L-40 190 L-69 179 L-39 236 L-76 209Z M22 155 L60 137 L38 161 L47 197 L31 168Z');
    shape('#86634966','M-72 220 L-49 234 L8 229 L-44 243 L-13 270 L-40 264 L-67 278 L-56 250Z');
    line('#fff6cb71',1.5,-71,223,-50,236,-27,235);
    line('#e3bc97',1.2,-64,174,-40,161,-7,160);
    for(let i=0;i<140;i++){
      const x=Math.sin(i*1.3)*73,y=159+(i*53)%125;
      line(i%2?'#543c321f':'#fff9d61f',.65,x,y,x+2+i%6,y+.7);
    }
    line('#60463c',5,17,150,26,341);
    line('#eedfc5',2,18,151,27,342);
    for(let i=0;i<44;i++)line('#473433',1,16+i*.22,157+i*4,20+i*.22,157+i*4);
    line('#6d4f40',3,47,237,83,231);line('#ffefd0',1.2,47,240,83,234);
    g.save();
    g.scale(.29,.29);g.translate(-286,0);
    g.clip(path('M126 123 L143 98 Q126 68 178 39 Q199 14 277 20 L311 9 Q450 -8 437 96 L447 126 L435 207 Q461 249 421 280 L399 350 L415 371 L432 423 L454 467 L404 481 L374 510 L351 555 L326 514 L278 486 L214 503 L158 454 L167 415 Q179 370 217 365 L188 303 Q168 300 163 256 L137 195 L122 150Z'));
    g.drawImage(photo,0,0,570,570,0,0,570,570);
    g.restore();
    g.restore();

    // Two linked sleeves, the thumb on the strap and the blue felt pad.
    const lift=ease(t,.28,1.06)-tap-ease(t,1.98,2.72);
    const wrist=[478+47*lift+88*tap,251-140*lift-75*tap];
    const upper=[401+bend,220+tap*4];
    const dx=wrist[0]-upper[0],dy=wrist[1]-upper[1],d=Math.hypot(dx,dy);
    const along=(d*d+92*92-88*88)/(2*d),across=Math.sqrt(Math.max(0,92*92-along*along));
    const elbow=[upper[0]+(along*dx-across*dy)/d,upper[1]+(along*dy+across*dx)/d];
    sleeve(upper,elbow,false);
    sleeve(elbow,wrist,true);
    g.save();
    g.translate(...wrist);g.rotate(-.35*lift+.1*tap);
    oval(0,0,16,18,'#77604e',.5);
    oval(13,-4,22,14,'#ad6239',-.35);
    box(5,10,61,14,tint(5,10,5,24,'#102038','#446887','#1f313a','#ddd3bd'));
    box(5,6,61,7,'#67341e');box(5,6,61,4,'#da9150');
    shape('#283a47','M12 7 Q18 -14 49 -6 L62 7Z');
    for(let i=3;i>=0;i--){
      const x=20+i*8;
      line('#63351c',10,x,-9+i*.5,x+7,4+i%2);
      line(tint(x,-11,x+7,4,'#ffcb8f','#cc8052','#985330'),8,x,-10+i*.5,x+7,4+i%2);
    }
    line('#f3b87b',8,8,-5,16,2,28,4);
    g.restore();
  }

  function bench(){
    box(0,330,960,270,tint(0,330,0,548,'#604837','#392820','#291d1b','#110f13'));
    box(0,330,960,86,tint(0,330,0,416,'#161b1e','#49433b','#231e1e'));
    for(let i=0;i<73;i++){
      const x=(i*373)%931,y=332+(i*31)%82;
      line('#e5bd7c26',.9,x,y,x+13+i%41,y+i%3);
    }
    for(const y of [330,415,419,433])box(0,y,960,2,'#d8ba8059');
    // A suspended glass thermometer dips through the neck of the right flask.
    oval(780,374,40,6,'#17151be8');
    box(799,188,7,186,tint(799,0,806,0,'#25222b','#b0ac9d','#332e2f'));
    line('#24222b',8,757,274,802,274);
    line('#b7af95',2,757,272,804,272);
    oval(802,274,8,6,'#5b544b');
    line('#e0f2f0cb',13,757,173,757,364);
    line('#fff8db',1.3,753,173,753,360);
    line('#ab3420',3.4,757,215,757,364);
    oval(757,366,3,6,'#bd3d26');
    for(let i=0;i<=20;i++)line('#373132',1,759,180+i*6.25,764+(i%2?0:3),180+i*6.25);
    line('#f3dfb7',1.3,764,215,785,215);
    box(782,194,79,42,'#251e19');box(784,196,75,38,'#f4dfb3');
    label('72℃',821,216,23,'#882817',68);
    for(const [x,y,fluid] of [[122,375,'#129698'],[184,393,'#d39841'],[757,384,'#b1c5c2']]){
      oval(x+12,y+3,41,7,'#0009');
      g.save();g.translate(x,y);
      shape('#d0ecff2b','M-9 -76 L-9 -47 L-29 -9 Q-31 0 -20 0 L19 0 Q31 0 29 -8 L9 -47 L9 -76Z','#e9ecd7ab',2);
      shape(tint(-22,-5,22,-15,'#132435',fluid,'#303141'),'M-17 -27 L-26 -7 Q-27 -2 -18 -2 L20 -2 Q28 -2 26 -7 L17 -27Z');
      oval(0,-27,17,2.3,fluid);oval(0,-76,11,3,'#def4f2b8');
      line('#fff9d8d8',2,-5,-71,-5,-48,-23,-8);
      for(let k=0;k<4;k++)line('#ffefd9',1,11+k*3,-37+7*k,16+k*3,-37+7*k);
      g.restore();
    }
    for(let i=0;i<5;i++){
      const x=830+19*i;
      line('#bedfea9e',12,x,295-(i%2)*8,x,367);
      line('#ac5b33',8,x,337+i*3,x,365);
      line('#fffadd',1.5,x-4,297,x-4,361);
    }
    for(const x of [810,924])box(x,322,6,57,'#64391e');
    for(const y of [320,355,377])box(805,y,131,9,tint(0,y,0,y+9,'#ffd184','#773e20'));
    g.save();g.translate(609,389);g.transform(1,.02,-.39,.87,0,0);
    box(-88,-21,176,43,'#181518');box(-87,-21,174,39,'#dac6a0');
    label('金家くん',0,0,22,'#3b3028',144);
    g.restore();
  }

  function chemistry(t){
    const lesson=picture('lessonArt');
    box(0,0,960,600,'#37312e');
    if(lesson)g.drawImage(lesson,140,86,1186,446,0,0,960,361);
    box(0,0,960,361,tint(0,0,0,361,'#332f2820','#170f0e68'));
    label('理科実験',193,100,20,'#fff7ddce',102);
    for(let i=0;i<3;i++){
      const x=163+i*30;
      line('#f8eac7aa',1.5,x-7,128,x-7,180,x+7,180,x+7,128);
      line('#f8eac7aa',1.5,x-9,128,x+9,128);
      box(x-6,157+i*4,12,21-i*4,'#ffeeac68');
    }
    const tap=ease(t,1.17,1.45)-ease(t,1.58,2.27);
    const dip=11*(ease(t,1.45,1.56)-ease(t,1.56,2.14));
    instructor(t,tap);
    actor(597,526+dip,{kind:'student',year:1,height:365,variant:4,hasBag:false,dir:1.95,t},-.04+dip*.007);
    bench();
    const q=part(t,1.45,2.65);
    if(q>0 && q<1){
      g.save();
      g.globalAlpha=1-ease(q,.37,1);
      for(let i=0;i<35;i++){
        const s=Math.sqrt(q),a=i*2.399;
        const x=599+s*(Math.cos(a)*(46+i%6*17)+75),y=201-s*(39+i%7*15)+42*q*q;
        halo(x,y,18+27*s,11+27*s,'#ffffeb57');
        oval(x+11,y,1+i%3,1+i%2,'#ffffdeca');
      }
      g.translate(718+17*q,127-28*q);g.rotate(-.15);
      label('ポワッ',0,0,40,cream,168,'#272021');
      g.restore();
    }
  }

  // The two poles pivot out into the field together. The crossbar stays
  // attached to the same points on the shafts all the way to the dirt.
  function uprights(t){
    const turn=part(t,.57,2.08);
    const angle=turn*turn*Math.PI/2-.044*Math.sin(Math.PI*part(t,2.08,2.38));
    const dx=-.88*Math.sin(angle),dy=-Math.cos(angle)+.04*Math.sin(angle);
    const start=[[674,323],[876,312]];
    const ends=start.map(([x,y],i)=>[x+dx*(283-i*9),y+dy*(283-i*9)]);
    const pointsAt=q=>start.map(([x,y],i)=>[x+(ends[i][0]-x)*q,y+(ends[i][1]-y)*q]);
    function post(a,b,w){
      line('#372920',w+2,...a,...b);
      line('#a89677',w,...a,...b);
      line('#e3d6ba',w*.68,a[0]-1,a[1]-1,b[0]-1,b[1]-1);
      line('#fff4cd',w*.2,a[0]-2,a[1]-2,b[0]-2,b[1]-2);
    }
    for(const [x,y] of start)line('#321c16a3',10,x,y,x+160*Math.cos(angle)+257*dx,y+49*Math.cos(angle)+12);
    const cross=pointsAt(.43);
    post(cross[0],cross[1],8);
    for(let i=1;i>=0;i--){
      const [x,y]=start[i];
      post(start[i],ends[i],10);
      const [u,v]=pointsAt(.22)[i];
      line('#0d1425',29,x,y,u,v);
      line('#243453',25,x-2,y-2,u-2,v-2);
      line('#607090',4,x-6,y-6,u-6,v-6);
      for(const q of [.035,.18])line(cream,3,...pointsAt(q)[i],...pointsAt(q+.023)[i]);
      const [a,b]=ends[i];
      line('#bd3b25',10,a,b,...pointsAt(.96)[i]);
    }
    if(t>2.08&&t<3.15){
      const q=part(t,2.08,3.15);
      g.save();g.globalAlpha=1-q;
      for(let k=0;k<17;k++)halo(425+k*24,333-k*.65-42*q*(1+k%4*.28),26+42*q,12+25*q,'#ffc78d82');
      g.restore();
    }
  }
  function ball(x,y,a){
    g.save();g.translate(x,y);g.rotate(a);
    oval(0,1,19,11,'#4c2e1e');
    oval(0,0,18,10,tint(0,-9,0,10,'#fff8dc','#c8ac84','#755941'));
    line('#9d3520',3,-16,1,-7,6,4,7,13,4);
    line('#122543',2,-17,0,-5,-5,5,-6,15,-2);
    for(let i=-6;i<=6;i+=3)line('#785840',.8,i,-2,i-.4,1);
    g.restore();
  }
  // Players in striped jerseys keep their feet planted as they change
  // direction, go down or kneel. Draw the far limbs behind the jersey.
  function player(x,y,height,t,{fall=0,kneel=0,run=0,flip=false,ogawa=false}={}){
    const step=run*Math.sin(14*t+.4);
    const lean=fall*Math.PI*.5+(1-fall)*(.16+.18*run+.66*kneel+.015*Math.sin(3*t+height));
    const hip=[-65*fall+13*kneel,-69+54*fall+33*kneel+run*Math.abs(step)*3];
    const spine=(up,front)=>[hip[0]-Math.sin(lean)*up-Math.cos(lean)*front,hip[1]-Math.cos(lean)*up+Math.sin(lean)*front];
    const face=spine(63,4),neck=spine(48,0);
    g.save();g.translate(x,y);g.scale((flip?-1:1)*height/150,height/150);
    oval(-55*fall,0,34+48*fall,8,'#1d1413a8');
    for(const s of [-1,1]){
      const stride=(s*step*23+s*8)*(1-fall);
      const toe=[stride+4+fall*(s*9-4)+kneel*(s>0?13:-29),-6-Math.max(0,s*step)*14];
      const knee=[hip[0]*.48-9+stride*.33+8*fall-10*kneel,-37+26*fall+19*kneel+(s>0?11:-5)*kneel];
      line('#23171a',17,...hip,...knee);
      line(s===1?'#cc8559':'#99532f',14,...hip,...knee);
      line('#63432c',12,...knee,...toe);
      line('#1c2839',10,...knee,...toe);
      line('#646271',1.6,knee[0]-4,knee[1],toe[0]-3,toe[1]);
      g.lineCap='butt';
      for(const i of [0,.12]){
        const q=.18+i;
        line('#e3d4ad',9,knee[0]+(toe[0]-knee[0])*q,knee[1]+(toe[1]-knee[1])*q,
          knee[0]+(toe[0]-knee[0])*(q+.05),knee[1]+(toe[1]-knee[1])*(q+.05));
      }
      g.lineCap='round';
      line('#18171b',10,toe[0]+2,toe[1],toe[0]-11,toe[1]+2);
      line('#aa9074',1.5,toe[0]+4,toe[1]+5,toe[0]-14,toe[1]+6);
      for(let j=0;j<3;j++)line('#898579',1,toe[0]-2-2*j,toe[1]-4,toe[0]-4-2*j,toe[1]-1);
      const hem=[hip[0]+(knee[0]-hip[0])*.52,hip[1]+(knee[1]-hip[1])*.52];
      line(s===1?tint(hip[0]-15,0,hip[0]+9,0,'#a98d6f','#f4e0b7','#96806a'):'#806e5e',21,...hip,...hem);
      line('#726053a6',1,hip[0]+4,hip[1],hem[0]+6,hem[1]+2);
      line('#ffe9c5',1,hem[0]-5,hem[1]+6,hem[0]+4,hem[1]+5);
    }
    function arm(s){
      const shoulder=spine(38,-s*6);
      const elbow=spine(18,13+s*step*17);
      const reach=ogawa?39:16+s*step*20;
      const wrist=spine(17+8*s+4*run,reach);
      if(fall>0){
        elbow[1]+=( -8-elbow[1])*fall;
        wrist[0]+=s*24*fall;wrist[1]+=(-7-wrist[1])*fall;
      }
      if(kneel>0){
        elbow[0]-=11*kneel;
        wrist[0]-=(34+s*12)*kneel;
        wrist[1]+=(-18-wrist[1])*kneel;
      }
      line('#533422',13,...shoulder,...elbow,...wrist);
      line(s>0?'#c78252':'#985533',10,...shoulder,...elbow,...wrist);
      line('#e8a574',1.3,elbow[0]-3,elbow[1]-2,wrist[0]-2,wrist[1]-4);
      line(tint(shoulder[0]-8,0,shoulder[0]+5,0,'#354561','#16253b','#0c1423'),17,...shoulder,shoulder[0]*.36+elbow[0]*.64,shoulder[1]*.36+elbow[1]*.64);
      g.lineCap='butt';
      line(tint(shoulder[0]-11,0,shoulder[0]+9,0,'#ffe976','#ffce1b','#b07908'),16,
        shoulder[0]*.78+elbow[0]*.22,shoulder[1]*.78+elbow[1]*.22,
        shoulder[0]*.42+elbow[0]*.58,shoulder[1]*.42+elbow[1]*.58);
      g.lineCap='round';
      oval(...wrist,6,5,'#b97d50');
      line('#e4ae77',2,wrist[0]-5,wrist[1],wrist[0]-3,wrist[1]-3,wrist[0]+1,wrist[1]-4);
    }
    arm(-1);
    g.save();g.translate(...hip);g.rotate(-lean);
    const shirt='M-17 0 L-21 -39 L-14 -46 L14 -47 L20 -38 L16 2Z';
    shape(tint(-18,0,19,0,'#475c81','#192e57','#0b1527'),shirt,ink,1.3);
    g.save();g.clip(path(shirt));
    const stripe=tint(-18,0,18,0,'#ffe976','#ffce1b','#b07908');
    for(const h of [-35,-17])box(-21,h,42,9,stripe);
    g.restore();
    line('#17141a7b',1.6,-15,-23,6,-20,-10,-18);
    line('#958668',1,-17,-11,-2,-12,8,-10);
    shape('#1014216e','M12 -42 L11 -27 L3 -19 L9 -15 L-3 -5 L15 -10 L16 -17 L13 -18 L18 -24Z');
    if(ogawa)label('小川',-10,-30,6,ink,14);
    line('#e7d8b9',5,-11,-44,-4,-39,9,-45);
    g.restore();
    line('#8b492e',13,...neck,...face);
    g.save();g.translate(...face);g.rotate(-lean*.84);
    shape(tint(-12,-5,9,6,'#ffd096','#c5794b','#6d3c24'),
      'M-12 -10 Q-14 -7 -13 0 L-16 5 L-13 6 L-11 13 Q-8 19 3 14 L11 6 L13 -5 L6 -13Z','#583027',.8);
    shape('#15151c',ogawa?'M-14 -2 L-16 -11 Q-8 -20 2 -18 L1 -21 L6 -18 Q18 -17 15 0 L11 9 L4 11 L2 -3 L-2 -1 L-4 -6 L-8 -2 L-9 -5Z':
      flip?'M-13 -5 Q-16 -16 -7 -17 Q5 -21 12 -14 L17 -14 L15 -11 Q18 -4 10 9 L4 7 L1 -7 L-5 -4 L-8 -7Z':
        'M-13 -7 Q-10 -20 3 -18 Q20 -16 12 5 L8 11 L5 10 L3 0 L-2 -7Z');
    line('#885737',1.2,-13,-9,-6,-16,3,-16);
    line('#594039',1,-6,-11,-1,-15,5,-14);
    oval(5,3,3.5,5,'#bd7755');
    line('#764027',1.1,4,5,4,2,6,1);
    line('#432924',1.35,-12,-1.5,-9,-2.5,-5,-2.3);
    if(fall>.18)line(ink,1.5,-12,0,-8,1,-6,0);
    else{
      oval(-9,1,2.6,1.6,'#f7dab5');
      oval(-10,1,1.35,1.6,ink);
    }
    line('#85402a',1,-12,9,-7,9);
    line('#ffe4a8',.7,-13,5,-15,5,-13,2);
    g.restore();
    arm(1);
    g.restore();
  }

  function rugby(t,p){
    const pitch=picture('pitchArt');
    box(0,0,960,600,'#654630');
    if(pitch)g.drawImage(pitch,0,0,960,600);
    const paint='#fff3c97c';
    line(paint,4,115,538,297,172,901,172,927,509);
    line(paint,2,200,367,917,355);
    for(let i=0;i<12;i++)line(paint,2,241+i*57,290,264+i*57,290);
    const stop=ease(t,1.79,2.14),fall=ease(t,1.82,2.35);
    const run=1-ease(t,1.1,1.67),x=500+106*(1-ease(t,0,1.58));
    for(let i=0;i<3;i++){
      player(173+i*95+Math.min(1,t/2)*56,199+i*10,73+i*4,t+i*.36,{run:1-stop,flip:true});
    }
    uprights(t);
    const coach=ease(t,1.85,3.74);
    actor(97+187*coach,301+23*coach,{kind:'teacher',coach:'turf',height:165,dir:1.12,pose:'whistle',
      moving:coach>0&&coach<1,phase:t*13,t},.12*coach);
    const near=ease(t,1.94,3.44),far=ease(t,2,3.72);
    player(910-367*far,343,146,t,{run:4*far*(1-far),kneel:ease(t,3.54,4.2)});
    player(184+139*near,360,150,t,{flip:true,run:4*near*(1-near),kneel:ease(t,3.24,3.87)});
    player(x,356,150,t,{run,fall,ogawa:true});
    const drop=part(t,1.83,2.29),roll=1-(1-part(t,2.29,3.97))**2;
    const bounce=roll<1?Math.abs(Math.sin(roll*12))*(1-roll)*17:0;
    ball(x-44-54*drop-126*roll,279+94*drop*drop-bounce,-.41+drop*3+roll*7);
    if(t>1.78&&t<2.12){
      const q=part(t,1.78,2.12);
      g.save();g.globalAlpha=1-q;
      for(let i=0;i<6;i++){
        const a=i*.53+Math.PI,r=19+q*22;
        line(cream,3,x-7+Math.cos(a)*r,213+Math.sin(a)*r,x-7+Math.cos(a)*(r+17),213+Math.sin(a)*(r+17));
      }
      g.restore();
    }
    actor(827+16*stop,442,{kind:'hero',face:p.face,makeover:p.makeover,year:p.year,height:185,dir:-2.59,hasBag:!p.bag,bald:p.bald,outfit:p.outfit,t});
  }

  function shops(){
    const buildings=picture('streetsArt');
    box(0,0,960,600,tint(0,0,0,260,'#383a56','#c07551','#fdc379','#815b45'));
    halo(700,112,370,174,'#ffe8a592');
    for(let i=0;i<23;i++){
      const top=110+Math.sin(i*2.37)*38,x=i*45;
      box(x,top,46,246,'#373440');
      for(let k=0;k<3;k++)box(x+6+k*11,top+21,8,10,(i+k)%4===0?'#ffbf69':'#554653');
    }
    box(0,275,960,325,tint(0,275,0,564,'#2e2a32','#615044','#302a2a'));
    for(let i=0;i<12;i++){
      const y=278+i*15+i*i;
      line('#1e1d244d',2,0,y,960,y);
      line('#eeca9429',1,0,y+2,960,y+2);
      for(let j=0;j<17;j++){
        const x=j*61+(i%2)*31;
        line('#1e1d244d',1,x,y,x+(x-480)*.034,y+2*i+16);
      }
    }
    for(let i=0;i<6;i++){
      const a=i*8;
      line('#19141e',i===1?3:1.3,0,26+a,428,74+a,570,66+a,960,5+a);
    }
    line('#2a252a',13,593,-20,593,281);
    line('#775445',3,590,0,590,270);
    line('#291b1c',7,548,43,626,43);
    g.save();g.translate(765,287);g.scale(1.49,1.49);
    globalThis.JohokuLandmarks.draw(g,'lawson',0,0);
    g.restore();
    box(579,59,381,236,tint(0,100,0,294,'#201a3014','#210f2e55'));
    halo(738,218,221,138,'#62b1be46');
    // The junior's line of sight runs past the senior to this window.
    g.save();g.translate(667,205);g.rotate(-.04);
    box(-72,-38,147,79,'#27233399');
    box(-73,-40,145,77,'#f3d496');box(-70,-37,139,71,'#af3621');
    box(-67,-34,133,65,'#ffedb3');
    for(const x of [-53,53])box(x-7,-47,14,21,'#ffe9bc9c');
    label('コロッケ',0,-17,23,'#6b301d',113);
    oval(-33,14,24,12,'#823a17',-.19);
    oval(-33,12,23,10,'#d88022',-.19);
    for(let i=0;i<17;i++)oval(-33+18*Math.sin(i*1.77),12+6*Math.cos(i),1.6,1.2,'#ffc466');
    label('50円',28,13,25,'#be301b',58);
    g.restore();
    if(buildings)g.drawImage(buildings,0,0,512,512,-12,-123,611,437);
    else globalThis.JohokuLandmarks.draw(g,'sweets',280,284);
    box(62,35,364,68,'#2a1918');
    box(66,38,356,58,tint(0,38,0,96,'#f4d29a','#e0b476','#bf8251'));
    box(70,42,348,2,'#653921');box(70,89,348,2,'#653921');
    for(const x of [91,398]){
      for(let i=0;i<6;i++)oval(x+8*Math.cos(i*tau/6),67+8*Math.sin(i*tau/6),6,6,'#9b3725');
      oval(x,67,4,4,'#ffdb78');
    }
    label('川島商店',245,66,36,'#54281b',222);
    for(const [x,words] of [[70,'ラムネ'],[427,'飴玉']]){
      box(x,146,37,97,'#145453');
      for(let i=0;i<words.length;i++)label(words[i],x+18,164+29*i,21,cream,28);
    }
    halo(227,235,245,144,'#ff9f3148');
    for(let k=0;k<77;k++){
      const x=(k*127)%963,y=282+(k*173)%226;
      line(x<570?'#eb985429':'#abdadd1f',1+k%3,x,y,x+10+k%32,y);
    }
    // A shopping bicycle leans against the power pole.
    for(const x of [497,609]){
      oval(x,298,39,39,'#221d2280');
      for(let i=0;i<16;i++){
        const a=i*tau/16;
        line('#d3c1a792',1,x,298,x+37*Math.cos(a),298+37*Math.sin(a));
      }
      g.beginPath();g.arc(x,298,38,0,tau);g.strokeStyle='#13141c';g.lineWidth=5;g.stroke();
    }
    line('#312530',6,497,298,545,294,589,257,610,298);
    line('#857463',3,497,298,531,253,545,294,588,262,576,228,592,223);
    line(ink,7,520,251,539,251);
    box(591,231,42,29,'#383436cf');
    for(let i=0;i<8;i++)line('#9a8071',1,591+i*6,231,591+i*6,259);
    box(590,230,44,3,'#b19c83');
  }

  function omura(t,p,move){
    shops();
    for(const [x,v] of [[103,3],[159,4],[825,1],[866,2]]){
      actor(x,288+(v%2)*9,{kind:'student',year:v,height:115,variant:v,dir:v%2?2.7:.36,t});
    }
    // The senior stands his ground. The pupil walks up, unaware he's in trouble.
    const step=move?1:ease(t,.24,1.35),year=p.year||1;
    const senior=picture('omuraArt');
    if(senior){
      const h=405,w=h*senior.naturalWidth/senior.naturalHeight;
      oval(547,468,88,15,'#100e13a0');
      oval(551,468,55,7,'#100e1380');
      g.drawImage(senior,570-w/2,65,w,h);
    }else{
      actor(552,468,{kind:'student',year:Math.min(6,year+2),variant:3,height:350,dir:2.97,hasBag:false,t});
    }
    const dodge=move==='dodge',punch=move==='punch';
    const reach=move?ease(t,0,.26)-ease(t,.42,.68):0;
    const hit=move?ease(t,.45,.6)-ease(t,.72,1.1):0;
    const x=222+132*step+reach*(dodge?-42:punch?58:28)-hit*54;
    actor(x,473+(dodge?reach*38:0),{
      kind:'hero',face:p.face,makeover:p.makeover,height:339,year,dir:-.1,outfit:p.outfit,bald:p.bald,hasBag:!move,t,
      moving:step>0&&step<1||dodge&&reach>0,phase:step*tau+reach*Math.PI,
      melee:move?'fists':'',pose:punch?'attack':move==='block'?'guard':'idle',
      swing:punch?part(t,.08,.61):0,recoil:hit
    },-.05*step-.25*hit);
    if(hit){
      g.save();g.globalAlpha=hit;
      for(let i=0;i<5;i++)line('#fff0caae',4-i*.65,492-i*7,248+i*11,x+42,251+i*15);
      halo(x+42,285,79,69,'#ffd473eb');
      label('バシッ',x+62,180,32,cream,138,'#672b1d');
      g.restore();
    }
    box(0,0,960,600,tint(0,0,0,500,'#15112c18','#171a3315','#e17d301b','#181b304f'));
  }

  function draw(ctx,kind,t,p,move){
    g=ctx;
    g.save();
    g.lineCap='round';g.lineJoin='round';
    if(kind==='chemistry')chemistry(t);
    else if(kind==='english'||kind==='art'){
      const chalk=kind==='english',painting=picture(chalk?'englishArt':'artClassArt');
      if(painting){
        const w=painting.naturalWidth,h=painting.naturalHeight;
        const scale=Math.max(960/w,600/h);
        g.drawImage(painting,(960-w*scale)/2,0,w*scale,h*scale);
        if(chalk){
          // Keep the bridge on his nose as the painting is scaled and centred.
          const unit=w*scale/1586;
          JohokuPeople.englishFrames(g,(960-w*scale)/2+448*unit,297*unit,1.46*unit,.31);
        }
      }else{
        box(0,0,960,600,'#3d3025');box(62,46,836,358,chalk?'#203e37':'#e9d9b9');
        label(chalk?'イギリス最高':'フランシスコ・ザビエル',480,200,chalk?72:58,chalk?cream:ink,758);
      }
    }
    else if(kind==='rugby')rugby(t,p);
    else if(kind==='omura')omura(t,p,move);
    const shade=g.createRadialGradient(486,251,207,486,251,575);
    shade.addColorStop(0,'#120e1100');shade.addColorStop(1,'#120e119c');
    box(0,0,960,600,shade);
    g.restore();
  }
  globalThis.JohokuMemories={draw};
})();
