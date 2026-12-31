// The same route out of school one last time. Sample each shot by elapsed
// seconds so a redraw can never duplicate a pursuit or delay the cutaway.
(() => {
  'use strict';
  const streetAt=1.8,emptyAt=5.6,impact=6.3,end=9;
  const tau=2*Math.PI,ink='#0d111c',ivory='#fff2ce';
  const paths=new Map();
  let g;
  const part=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
  function ease(t,a,b){
    const q=part(t,a,b);
    return q*q*(3-2*q);
  }
  function tint(x,y,u,v,...colors){
    const f=g.createLinearGradient(x,y,u,v);
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));
    return f;
  }
  function gold(y,h){
    return tint(0,y,0,y+h,'#6d3219','#ffd878','#fff9ba','#d1852d','#53200f');
  }
  function shape(c,d,edge='',width=1){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    const p=paths.get(d);
    g.fillStyle=c;g.fill(p);
    if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke(p);}
  }
  function line(c,w,...p){
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  function oval(x,y,w,h,c){
    g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=c;g.fill();
  }
  function halo(x,y,w,h,c){
    g.save();g.translate(x,y);g.scale(w,h);
    const glow=g.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,c);glow.addColorStop(1,c.slice(0,7)+'00');
    oval(0,0,1,1,glow);
    g.restore();
  }
  function label(str,x,y,size,c,edge){
    g.font='bold '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.strokeStyle=edge;g.lineWidth=size*.12;g.strokeText(str,x,y);
    g.fillStyle=c;g.fillText(str,x,y);
  }
  function box(x,y,w,h,c){
    g.fillStyle=c;g.fillRect(x,y,w,h);
  }
  function picture(id){
    const image=g.canvas.ownerDocument.getElementById(id);
    return image?.complete&&image.naturalWidth?image:null;
  }
  function actor(x,y,height,t,opts,lean=0){
    halo(x,y,height*.38,height*.092,'#0b0b16ed');
    g.save();
    if(lean){g.translate(x,y);g.rotate(lean);g.translate(-x,-y);}
    globalThis.JohokuPeople.draw(g,x,y,{height,t,...opts});
    g.restore();
  }
  function gate(){
    const image=picture('arrivalArt');
    if(image)g.drawImage(image,0,0,960,600);
    else box(0,0,960,600,tint(0,0,0,600,'#180e18','#88603f','#25121b'));
  }
  function parked(x,y,s,charred){
    g.save();g.translate(x,y);g.scale(s,s);
    g.save();g.translate(0,-9);g.rotate(-.25);
    halo(0,0,92,23,'#100c12fd');
    halo(0,0,72,15,'#100c12fd');
    g.restore();
    oval(-16,5,10,1.75,'#0c0906bf');oval(41,-12,10,1.75,'#0c0906bf');
    g.restore();
    // Even a replay from the diploma shows the car as it was before the second blast.
    globalThis.JohokuLandmarks.drawCar(g,x-60*s,y-74*s,120*s,80*s,charred,true);
  }
  function pursuit(t,p){
    gate();
    parked(169,275,2.28,p.charred);
    const run=part(t,0,1.54),follow=part(t,.1,streetAt);
    actor(642-701*follow,350+182*follow,222+88*follow,t,{
      kind:'teacher',coach:'turf',pose:t<.1?'whistle':'idle',variant:2,
      dir:2.45+.37*follow,moving:follow>0,phase:t*15.8
    },-.12*ease(t,.1,.31));
    actor(367-474*run,369+204*run,221+73*run,t,{
      kind:'hero',face:p.face,makeover:p.makeover,year:6,bald:p.bald,outfit:p.outfit,dir:.65+2.24*ease(t,0,.24),
      moving:run>0,phase:t*18.6
    },-.15*ease(t,0,.25));
  }

  // Black and white patrol sedan with a rotating red roof beacon.
  function patrol(t){
    g.save();g.translate(261,285);
    halo(0,0,253,27,'#0d0a14ec');
    const paint=tint(0,-139,0,-14,'#fff8de','#c0b9ab','#fdf5df','#999a9b');
    const glass=tint(0,-125,0,-66,'#151c2c','#495365','#1b2434');
    shape(paint,'M-214-56 L-195-71 L-103-82 L-40-134 Q23-142 99-132 L153-87 L210-75 L218-20 L-219-20Z',ink,3);
    shape(glass,'M-92-80 L-33-128 L21-129 L21-81Z M30-128 L91-126 L138-86 L31-81Z',ink,3);
    shape('#b9ced338','M-65-84 L-23-124 L0-125 L-40-84Z M50-87 L74-124 L90-123 L68-87Z');
    shape('#131723','M-218-50 L212-56 L219-10 H-220Z',ink,2);
    line('#b4ac94',3,-214,-19,218,-20);
    line('#514c49',1,-63,-77,-71,-26,105,-28,109,-78);
    line('#504d4f',1,25,-79,25,-27);
    for(const x of [10,93])line(ink,3,x-11,-69,x,-69);
    box(-213,-59,44,13,'#ffde8f');box(197,-69,16,18,'#a01a22');
    halo(-205,-55,68,30,'#ffd98b68');
    label('警視庁',-24,-64,20,ink,'#ece4cf');
    for(const x of [-135,141]){
      oval(x,-25,36,36,'#121018');oval(x,-25,23,23,tint(0,-45,0,-5,'#ebe0c8','#353741','#b3a790'));
      oval(x,-25,15,15,'#424147');oval(x,-25,9,9,'#c9bba5');
      for(let i=0;i<8;i++)oval(x+15*Math.cos(i*tau/8),-25+15*Math.sin(i*tau/8),2,2,ink);
    }
    line(ink,7,-15,-141,68,-141);
    shape(tint(0,-162,0,-145,'#ff986e','#d01c20','#7b0b21'),'M-11-145 L-8-160 H62 L65-145Z',ink,2);
    const lamp=26+29*Math.sin(t*8);
    halo(lamp,-153,115,68,'#ff311d92');oval(lamp,-152,7,5,'#ffd6ae');
    halo(28,84,127,57,'#d41d2240');
    g.restore();
  }
  function street(t){
    box(0,0,960,600,tint(0,0,0,264,'#34354b','#cf754e','#f9cb91','#544337'));
    const art=picture('streetsArt');
    for(let i=0;i<13;i++){
      const x=i*81,y=56+29*Math.cos(i*2.28);
      box(x,y,84,223,'#373440');
      for(let j=0;j<4;j++)box(x+7+j*16,y+25,12,16,(i+j)%3?'#655251':'#df975e');
    }
    for(let i=0;i<5;i++){
      const tile=[3,4,5,2,3][i];
      if(art)g.drawImage(art,tile%3*512,tile<3?0:512,512,512,i*236-81,-57,308,303);
    }
    box(0,0,960,232,tint(0,0,0,232,'#4f272437','#281d2759'));
    for(let i=0;i<5;i++)line('#141422',1+i%2,0,i*7+11,361,21+i*7,690,i*7+9,960,-26+i*7);
    line('#251e21',13,693,-12,693,238);line('#765640',2,690,0,690,230);
    box(0,231,960,369,tint(0,231,0,599,'#211e24','#59483f','#37323a','#2a2631'));
    for(let i=0;i<140;i++){
      const x=i*157%965,y=242+i*71%357;
      line(i%2?'#dbc39e22':'#110d202b',1+i%3,x,y,x+13+i%30,y);
    }
    line('#8c7560',10,0,236,960,236);line(ink,3,0,243,960,243);
    line('#ffe5b674',6,0,313,960,313);
    for(let x=0;x<1100;x+=154)line('#fff0cf80',16,x,549,x+85,549);
    patrol(t);
  }

  // Match the cap to the same stride and head bob as the walking sprite.
  function officer(x,y,dir,t,moving,phase,variant){
    const h=variant===0?226:232,fx=Math.cos(dir),fz=Math.sin(dir);
    actor(x,y,h,t,{kind:'passer',variant,dir,moving,phase,hasBag:false});
    const bob=moving?1-2.4*Math.cos(phase)**2:Math.sin(t*2.7+variant)*.38;
    g.save();g.translate(x,y);g.scale(h/120,h/120);
    g.translate(moving?Math.sin(phase)*1.1*fz:0,bob);
    line(ink,3,-9,-91,9,-58);
    line('#b2bfd1',1,-9,-92,9,-59);
    box(-12,-62,24,4,ink);box(-2,-62,5,4,gold(-62,4));
    box(-10,-82,21,11,'#0c1b33');
    label('警察',.5,-76.5,8.8,ivory,ink);
    g.translate(fx*1.25,-108+.38*fz);if(fx<0)g.scale(-1,1);
    shape(tint(0,-17,0,-4,'#64768f','#1c2d49','#111625'),'M-9-5 L-13-13 Q-4-18 10-16 L13-11 L9-5Z',ink);
    line('#e6bd68',1.2,-8,-6,9,-6);
    shape('#0c0f19','M-6-5 H9 L15-2 L10-1Z',ink);
    oval(5,-10,2.7,3,gold(-13,6));
    g.restore();
  }
  function cuffs(x,dir,t){
    // Follow the guard pose's two wrist joints, including the lead hand
    // changing sides when the coach turns to leave.
    const fx=Math.cos(dir),fz=Math.sin(dir),scale=249/120;
    function wrist(s){
      const lead=s*fx<0,lateral=s*(lead?8:13.8),forward=lead?19:12;
      const up=(lead?82:78)+Math.sin(t*2.7+2)*.72;
      return [x+(lateral*fz+forward*fx)*scale+s*4,436+((forward*fz-lateral*fx)*.32-up)*scale];
    }
    const [a,b]=wrist(-1),[c,d]=wrist(1);
    for(let i=0;i<=10;i++){
      const q=i/10,u=a+(c-a)*q,v=b+(d-b)*q+Math.sin(q*Math.PI)*14;
      oval(u,v,3.6,3.3,ink);oval(u,v-1,2.9,i%2?1.5:2.6,i%2?'#a1acbb':'#feeac5');
    }
    for(const [u,v,r] of [[a,b,.73],[c,d,-.73]]){
      g.save();g.translate(u,v);g.rotate(r);
      box(-11,-5,22,10,ink);box(-10,-4,20,8,tint(-10,0,10,0,'#444452','#fff4d0','#8d96ac','#46506b'));
      g.restore();
    }
  }
  function arrest(t,p){
    street(t);
    const run=part(t,streetAt,3.18),stop=ease(t,2.94,3.35),go=part(t,4.8,emptyAt);
    const walk=go*191;
    const coachX=1096-531*part(t,streetAt,3.35)+walk;
    const face=ease(t,4.62,4.95),step=go>0||t<3.35,dir=2.87-stop*1.18-face*.6;
    const approach=ease(t,2.35,3.5);
    const left=285+196*approach+walk,right=1035-384*approach+walk;
    const moving=go>0||approach>0&&approach<1;
    officer(right,415,2.42-face*1.7,t,moving,t*10,2);
    actor(coachX,429,249,t,{
      kind:'teacher',coach:'turf',variant:2,dir,
      pose:stop===1?'guard':'idle',moving:step,phase:t*(go?10:15.8)
    },-.11*(1-stop));
    if(stop===1)cuffs(coachX,dir,t);
    officer(left,443,.75,t,moving,t*10+2,0);
    actor(887-727*run,481,227,t,{
      kind:'hero',face:p.face,makeover:p.makeover,year:6,outfit:p.outfit,bald:p.bald,dir:2.88-2.42*ease(t,3.14,3.49),
      moving:run<1,phase:t*18.6
    },-.14*(1-ease(t,2.99,3.23)));
  }
  function draw(ctx,time,p={}){
    g=ctx;g.save();g.lineJoin='round';g.lineCap='round';
    const t=Math.max(0,Math.min(time,end));
    if(t<streetAt)pursuit(t,p);
    else if(t<emptyAt)arrest(t,p);
    else if(t<impact){
      gate();
      parked(480,366,3.64,p.charred);
    }else{
      // Enter the existing car-only shot at the instant of its effect, past
      // the school-year spell. Its final frame retains the blackened SUV.
      const art=globalThis.JohokuLandmarks;
      art.drawGateScene(g,{sugar:true,time:Math.min(art.blastEnd,art.blastAt+(t-impact))});
    }
    const shade=g.createRadialGradient(480,254,147,480,254,585);
    shade.addColorStop(0,'#140c1500');shade.addColorStop(1,'#0a0712ab');
    box(0,0,960,600,shade);
    for(const cut of [streetAt,emptyAt]){
      const fade=1-ease(Math.abs(t-cut),0,.14);
      if(fade){g.globalAlpha=fade;box(0,0,960,600,'#0a0911');}
    }
    g.restore();
  }
  globalThis.JohokuFinale={draw,impact,end};
})();
