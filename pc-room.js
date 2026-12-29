// Computer room, fifth floor. Two islands of facing desks and nine window seats.
(() => {
  'use strict';
  const ink = '#162638', paper = '#ffffe9';
  let g, backdrop, lastRestored;
  // Metres across, height, distance towards the board. Keep verticals upright.
  function point(x, y, z) {
    const u = x - 8.6, v = z + 1.15;
    const k = 710 / (.863 * v - .506 * u);
    return [485 + k * (.863 * u + .506 * v), 170 + k * (1.9 - y)];
  }
  function path(points) {
    g.beginPath();
    g.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
  }
  function poly(color, ...points) {
    path(points);
    g.fillStyle = color;
    g.fill();
  }
  function line(color, width, ...points) {
    path(points);
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  }
  function oval(color, [x,y], rx, ry = rx) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    g.fillStyle = color;
    g.fill();
  }
  function wash(a, b, ...colors) {
    const gradient = g.createLinearGradient(...a, ...b);
    colors.forEach((c,i) => gradient.addColorStop(i / (colors.length - 1), c));
    return gradient;
  }
  // Rectangles and lettering lie on the same planes as the objects they label.
  function panel(p, x, y, w, h, color) {
    poly(color, p(x,y), p(x+w,y), p(x+w,y+h), p(x,y+h));
  }
  function label(p, x, y, w, h, text, color) {
    const [a,b] = p(x,y), [c,d] = p(x+w,y), [e,f] = p(x,y+h);
    const size = Math.max(1, Math.hypot(c-a,d-b));
    g.save();
    g.transform((c-a)/size, (d-b)/size, (e-a)/20, (f-b)/20, a, b);
    g.font = 'bold 20px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.translate(size/2,0);
    g.scale(size/g.measureText(text).width,1);
    g.textAlign='center';
    g.fillText(text, 0, 10);
    g.restore();
  }

  const front = (x,y) => point(x,3.55-y,12.4);
  const windowWall = (z,y) => point(0,3.55-y,z);
  const ceiling = (x,z) => point(x,3.55,z);
  const floor = (x,z) => point(x,0,z);

  let seed, patina;
  function rand(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function pool([x,y],w,h,color){
    g.save();g.translate(x,y);g.scale(w,h);
    const glow=g.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,color);glow.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle=glow;g.fillRect(-1,-1,2,2);g.restore();
  }

  // Fine grain and patches of discolouration on the old plastics and plaster.
  // Built in screen space once, independent of the quest state and frame rate.
  function surface(doc){
    const swatch=doc.createElement('canvas'), n=384;
    swatch.width=swatch.height=n;
    const ctx=swatch.getContext('2d'), data=ctx.createImageData(n,n);
    const tones=new Float32Array(n*n);
    for(const [step,strength] of [[1,39],[3,23],[12,18],[48,20],[96,38]]){
      const dim=n/step;
      const noise=Float32Array.from({length:dim*dim},()=>rand()-.5);
      for(let y=0;y<n;y++){
        const a=Math.floor(y/step),b=(a+1)%dim;
        const f=y/step-a;
        for(let x=0;x<n;x++){
          const u=Math.floor(x/step),v=(u+1)%dim,t=x/step-u;
          const lo=noise[a*dim+u]*(1-t)+noise[a*dim+v]*t;
          const hi=noise[b*dim+u]*(1-t)+noise[b*dim+v]*t;
          tones[y*n+x]+=strength*(lo*(1-f)+hi*f);
        }
      }
    }
    for(let i=0;i<tones.length;i++){
      const a=tones[i];
      data.data[4*i]=a>0?251:36;
      data.data[4*i+1]=a>0?212:28;
      data.data[4*i+2]=a>0?148:26;
      data.data[4*i+3]=Math.abs(a);
    }
    ctx.putImageData(data,0,0);
    return g.createPattern(swatch,'repeat');
  }

  // One direction for the light through the sashes, the CRT housings and
  // the cast shadows. A ray drops .266 m and travels toward the camera.
  const drop=.266, toward=.46;
  function sun(x,y,z){
    const v=3.55-y-drop*x, u=z+toward*x;
    const frame=Math.min(u%1.32-.095,1.32-u%1.32);
    const sill=Math.min(v-.29,2.34-v,Math.abs(v-.83)-.07,Math.abs(v-2.04)-.02);
    const dist=Math.min(frame,sill,u-1,12.11-u,Math.abs(u-4.65)-.38);
    return Math.min(1,Math.max(0,dist*9+.37));
  }
  function shafts(surface,height,left,right,near,far){
    g.save();path([surface(left,near),surface(right,near),surface(right,far),surface(left,far)]);g.clip();
    const light=wash([120,100],[852,483],'#ffdda29a','#ffc5748e','#ffbe536b');
    for(const [top,bottom] of [[.29,.76],[.90,2.02],[2.06,2.34]]){
      const a=Math.max(left,(3.55-height-bottom)/drop);
      const b=Math.min(right,(3.55-height-top)/drop);
      if(a>=b)continue;
      for(let i=1;i<=9;i++){
        let start=i*1.32+.095,end=Math.min(12.06,(i+1)*1.32);
        if(i===3)end=4.33;
        if(end-start<.05)continue;
        const p=(x,z)=>surface(x,z-toward*x);
        poly(light,p(a,start),p(b,start),p(b,end),p(a,end));
        line('#fff1ba55',1,p(a,start),p(b,start));
      }
    }
    g.restore();
  }


  function room() {
    const c=ceiling,f=front;
    g.fillStyle=wash([0,0],[0,600],'#605744','#a59173','#25282a');
    g.fillRect(0,0,960,600);
    panel(c,0,0,9.8,12.4,wash([0,6],[873,61],'#b4a17c','#8d7f66','#5d574b'));
    for(let i=0;i<12;i++){
      line('#2a271e87',.9,c(0,i),c(9.5,i));line('#e8cf9866',.65,c(0,i+.028),c(9.5,i+.028));
    }
    for(let i=0;i<20;i++){
      line('#483d3195',.6,c(i*.5,0),c(i*.5,12.4));
      line('#f8d59a44',.6,c(i*.5+.02,0),c(i*.5+.02,12.4));
    }
    for(let i=0;i<94;i++)for(let j=30;j<124;j++) {
      const p=c(i*.1,j*.1);
      if(p[0]>0&&p[0]<960&&p[1]>0)oval('#2d28216c',p,5.8/(j*.1+5),.32);
    }
    for(let i=0;i<22;i++)pool([rand()*960,rand()*75],36+rand()*81,20,'#34211b21');
    for(const z of [4,7.4,10.8]){
      panel(c,4.15,z-.3,1.18,1.21,'#3b3831');
      panel(c,4.17,z-.27,1.14,1.16,'#c2b393');
      for(const dx of [.07,.95]){
        panel(c,4.15+dx,z-.25,.15,1.1,'#323533');
        for(let j=0;j<10;j++)panel(c,4.15+dx,z-.18+j*.103,.15,.025,'#979079');
      }
      panel(c,4.41,z-.23,.66,1.04,'#867f6b');
      oval('#38302c',c(6.54,z+.25),6,.95);
    }
    for(const z of [1.2,4.1,6.6,9.08,11.54]){
      for(const x of [.38,2.58,5.36,7.61]) {
        const a=c(x,z),b=c(x+1.5,z);
        if(b[0]<0||a[0]>960||b[1]<-20)continue;
        const w=Math.max(5,(b[0]-a[0])*.075);
        pool(c(x+.75,z),w*14,w*3.5,'#ffe4a351');
        g.lineCap='butt';
        line('#241f1dbf',w*1.7,a,b);
        line('#928770',w*1.47,c(x,z+.03),c(x+1.5,z+.03));
        line('#493d32',w*.98,c(x+.03,z+.12),c(x+1.47,z+.12));
        for(const dz of [.06,.26]){
          line('#ffe9a853',w*.84,c(x+.04,z+dz),c(x+1.47,z+dz));
          line('#fff8dd',w*.45,c(x+.04,z+dz),c(x+1.47,z+dz));
        }
        g.lineCap='round';
      }
    }
    poly(wash([223,62],[657,12],'#755d43','#4e473d','#2e302c'),c(0,5.08),c(9.4,5.08),point(9.4,3.34,5.08),point(0,3.34,5.08));
    poly('#c7ac80',point(0,3.34,5.08),point(9.4,3.34,5.08),point(9.4,3.34,5.49),point(0,3.34,5.49));
    line('#ffdc9f',1.4,point(0,3.34,5.08),point(9.4,3.34,5.08));
    panel(f,0,0,9.76,3.63,wash(f(1,0),f(1,3.55),'#524635','#a79173','#a8967a','#746758','#493a2a'));
    panel(f,0,0,9.7,.1,'#372d26');
    panel(f,0,.09,9.7,.045,'#ccaf76');
    panel(f,0,3.39,9.7,.16,'#342922');
    for(let i=0;i<280;i++){
      const x=rand()*9.76, y=rand()*3.5;
      line(i%2?'#37241837':'#ddd4a232',.7,f(x,y),f(x,y+rand()*.132));
    }
    for(let x=0;x<9.6;x+=.53){
      panel(f,x,2.54,.51,.84,'#3f291c7a');
      panel(f,x,2.55,.016,.84,'#271f1a98');
    }
    panel(f,0,2.49,9.7,.09,'#3f2d23');panel(f,0,2.5,9.7,.024,'#c9a16e');
    panel(floor,0,0,9.7,12.4,wash([400,250],[490,590],'#766f62','#34373a','#20222a'));
    for(let x=0;x<9.7;x+=.021)
      line(Math.sin(x*79)<.5?'#fff1c415':'#06192a33',.66,floor(x,0),floor(x,12.4));
    for(let z=0;z<12.4;z+=.74){
      line('#13191c91',1.3,floor(0,z),floor(9.7,z));
      line('#c5bc986c',.5,floor(0,z+.007),floor(9.7,z+.007));
    }
    for(let x=0;x<9.68;x+=.74)line('#10151a93',1.1,floor(x,0),floor(x,12.4));
    for(let z=1.9;z<12.3;z+=2.5)panel(floor,8.73,z,.065,.44,'#b09550');
    shafts(floor,0,0,9.7,.04,12.38);
    windows();
    board();
  }

  function branch(x,y,angle,len,r,depth){
    const a=angle+rand()*.34-.17;
    const u=x+Math.cos(a)*len*.52, v=y+Math.sin(a)*len*.52;
    const b=a+rand()*.59-.27;
    const X=u+Math.cos(b)*len*.49, Y=v+Math.sin(b)*len*.49;
    line(depth>3?'#3d3830':'#52483a',r,[x,y],[u,v],[X,Y]);
    if(r>1.5)line('#dca86995',r*.27,[x-r*.3,y-r*.27],[u-r*.38,v-r*.34],[X-r*.27,Y-r*.22]);
    if(depth>0){
      const side=rand()>.5?1:-1;
      branch(X,Y,b+side*(.22+rand()*.55),len*(.55+rand()*.32),r*.63,depth-1);
      branch(X,Y,b-side*(.17+rand()*.43),len*(.64+rand()*.14),r*.71,depth-1);
      if(depth>3)branch(u,v,a+side*.93,len*.43,r*.38,depth-2);
    }else if(rand()<.18){
      g.save();g.translate(X,Y);g.rotate(a);
      poly(rand()<.48?'#955120':'#b07b32',[-1,-.1],[2,-1.7],[4,0],[2,1.3]);
      g.restore();
    }
  }
  function outside(){
    const w=windowWall;
    g.save();
    path([w(1,.24),w(12.1,.24),w(12.1,2.42),w(1,2.42)]);g.clip();
    panel(w,1,.22,11.1,2.3,wash([143,41],[119,221],'#a4b2b0','#ffe9b9','#eab47e'));
    pool([111,134],196,94,'#fff1cfc6');
    // The neighbouring wing sits below the horizon of the fifth floor.
    for(const [z,y] of [[2,1.58],[8.03,.83]]){
      panel(w,z,y,7,2.4,'#706957');
      panel(w,z,y+.06,7,2.12,wash(w(z,y),w(z,y+1.25),'#c4ac86','#797766','#625745'));
      panel(w,z,y+.055,7,.04,'#fff5c0');
      for(let i=0;i<10;i++){
        const x=z+i*.54+.082;
        panel(w,x,y+.17,.47,1.84,'#6e756b');
        panel(w,x+.028,y+.22,.435,1.77,wash(w(x,y+.2),w(x,y+1.2),'#354754','#859296','#485c69'));
        panel(w,x+.015,y+.195,.027,1.8,'#e8d1a6');
        panel(w,x,y+.54,.526,.049,'#c4bfa2');
        panel(w,x,y+1.19,.536,.21,'#b3a382');
        panel(w,x,y+1.34,.54,.083,'#514b43');
        line('#ffeca044',1.1,w(x+.01,y+1.07),w(x+.31,y+.34));
      }
    }
    branch(-25,284,-.92,118,13,7);
    branch(84,249,-.94,84,7.6,6);
    branch(331,265,-1.85,72,6.2,6);
    branch(384,234,-1.73,39,3.6,5);
    // Warm dusty glass, fine scratches and the reflections of ceiling lamps.
    panel(w,1,.24,11.1,2.18,wash([100,40],[100,223],'#eee2b249','#ffdfad2d','#eadd9f5a'));
    for(let i=0;i<930;i++){
      const x=rand()*450,y=rand()*236;
      oval(rand()<.4?'#3e34232e':'#fff6bf5a',[x,y],rand()*.77,.38);
    }
    for(const z of [3,6,9]){
      poly('#fcf8d81c',w(z,.27),w(z+.55,.27),w(z-1,2.35),w(z-1.21,2.35));
      line('#fff1d64c',1.25,w(z,.61),w(z+1.12,.54));
    }
    pool([87,108],109,126,'#fff7c68b');
    g.restore();
  }
  function windows() {
    const w=windowWall;
    panel(w,1,0,11.4,3.55,wash([4,50],[357,239],'#928576','#b29b7e','#493d2f'));
    outside();
    for(const y of [.18,.77,2.34]){
      panel(w,1,y,11.12,.128,'#52493c');
      panel(w,1,y+.019,11.12,.082,'#927e62');
      panel(w,1,y+.061,11.12,.021,'#dfca9a');
      panel(w,1,y+.093,11.12,.014,'#433c34');
    }
    for(let z=1.32;z<12.2;z+=1.32){
      panel(w,z,.25,.088,2.09,'#4a453c');
      panel(w,z+.018,.25,.061,2.09,'#7a725e');
      panel(w,z+.027,.25,.025,2.09,'#ead6a8');
      panel(w,z-.04,1.85,.058,.15,'#514832');
      panel(w,z-.04,1.86,.045,.071,'#b29978');
    }
    panel(w,1,2.02,11.12,.034,'#74634d');
    panel(w,1,2.47,11.12,.065,'#bb9c69');
    for(const z of [4.32,12.1]){
      panel(w,z,0,.56,3.55,wash(w(z,0),w(z+.56,0),'#6a5e48','#9a8568','#705e4b'));
      for(let i=0;i<270;i++){
        const x=z+rand()*.56, y=rand()*2.44;
        oval(rand()>.5?'#1d141438':'#fff5ba42',w(x,y),rand()*.85,.5);
      }
      for(let j=0;j<6;j++)for(const x of [.12,.44]){
        oval('#392e27',w(z+x,.24+j*.55),1.4);
        oval('#ad906b',w(z+x,.237+j*.55),.77);
      }
      panel(w,z+.52,0,.085,3.55,'#2a352e');
      panel(w,z+.54,0,.019,3.55,'#998969');
      const s=z>10?-1:1, a=z+(s===1?.64:-.04);
      for(let j=6;j>=0;j--){
        const b=a+.08*j*s, c=a+.023*j*s;
        const points=[w(b,.1),w(b*.76+c*.24,1.33),w(c,1.84),w(a+.05*j*s,2.51)];
        const k=z>10?5:9;
        line('#31251e8c',k+2,...points);
        line(j%2?'#8f7355':'#ac916c',k,...points);
        line(j%2?'#cfad7b':'#ead29d',k*.55,...points);
        line('#fff0b9',k*.22,...points);
      }
      panel(w,a-.041,1.84,.272*s,.083,'#60452b');
      panel(w,a-.041,1.84,.272*s,.02,'#bd9465');
    }
    panel(w,4.35,.88,.48,.86,'#273433');
    panel(w,4.4,.96,.38,.67,'#d4bc93');
    label(w,4.41,1.03,.36,.14,'情報',ink);
    panel(w,4.43,1.27,.31,.15,'#506f62');
    for(let j=0;j<3;j++)panel(w,4.42,1.45+j*.05,.29,.012,'#786852');
  }

  function board(){
    const f=front;
    for(const x of [.31,1.02,9.22]){
      panel(f,x,.07,.067,3.36,'#858981');
      panel(f,x,.07,.03,3.36,'#ddded5');
    }
    // A dented aluminium whiteboard, chalk tray and yesterday's eraser marks.
    panel(f,1.20,1.01,7.12,1.49,'#221d17a3');
    panel(f,1.13,.92,7.13,1.5,'#2b2c26');
    panel(f,1.16,.96,7.05,1.44,'#9c947d');
    panel(f,1.21,1,6.95,1.34,wash(f(1,1),f(8,2),'#e4c997','#f7ecc6','#b9b598','#d0c19c'));
    panel(f,1.21,1,6.95,.05,'#57493540');
    panel(f,1.16,.92,7.05,.023,'#f7dda6');
    for(let j=0;j<58;j++){
      const x=1.34+rand()*5.78,y=1.11+rand()*1.07;
      line('#614b3222',rand()*1.9,f(x,y),f(x+.33,y-.02),f(x+.65,y));
    }
    panel(f,1.16,2.37,7.08,.07,'#3d3c31');
    panel(f,1.16,2.37,7.08,.021,'#f1d298');
    panel(f,5.57,2.32,.36,.06,'#2d4247');
    panel(f,5.93,2.32,.21,.06,'#9b4331');
    label(f,2.86,1.14,2.94,.33,'① 上書き保存','#263e56');
    label(f,2.93,1.62,3.25,.28,'② 静かに帰宅','#433e39');
    panel(f,3.14,1.49,2.37,.026,'#9e4032');

    for(const x of [1.42,6.95]){
      panel(f,x,1.1,.88,1.11,'#594b3bbf');
      panel(f,x,1.1,.84,1.08,'#dcc699');
      panel(f,x+.04,1.17,.76,.13,x<2?'#bc6541':'#368d9f');
      label(f,x+.10,1.174,.64,.11,x<2?'利用時間':'印刷の注意',paper);
      for(let i=0;i<8;i++){
        panel(f,x+.066,1.39+i*.091,.034,.043,i%3?'#8f7654':'#78492f');
        panel(f,x+.135,1.39+i*.091,.51+i%3*.052,.026,'#89755c');
      }
      for(const a of [.05,.76])oval('#ba4733',f(x+a,1.13),1.55);
    }
    const [x,y]=f(1.57,.53);
    oval('#817563',[x+1,y+2],13);oval('#4a4c45',[x,y],12.2);oval(paper,[x,y],10.7);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      oval(ink,[x+9.1*Math.sin(a),y-9.1*Math.cos(a)],i%3 ? .6 : .98);
    }
    line(ink,1.25,[x+5,y+1],[x,y],[x-3.7,y-6]);
    for(const x of [2.25,5.32]){
      const p=(u,v)=>point(x+u,3.55-v,11.8);
      for(const dx of [.18,1.69])line('#787d76',1.2,p(dx,0),p(dx,.54));
      pool(p(.89,.56),92,19,'#ffe1a779');
      panel(p,0,.49,1.9,.17,'#413f39');
      panel(p,.02,.51,1.85,.081,'#b9af98');
      panel(p,.05,.641,1.80,.034,'#fffde3');
      panel(f,x+.57,.25,.34,.24,'#4f5557');
    }
    for(const x of [8.54,8.93,9.09]){
      panel(f,x,2.82,.13,.19,'#807e72');
      panel(f,x+.01,2.82,.082,.15,'#f1eadc');
      line('#3c4753',1.15,f(x+.03,2.89),f(x+.14,3.5),f(x-.35,3.52));
    }
    // Perforated steel printer cart, fanfold paper and wall sockets.
    const cart=(u,v)=>point(u,3.55-v,11.65);
    for(const x of [7.55,8.24]){
      oval(ink,cart(x,3.48),3);
      line('#313943',3,cart(x,3.45),cart(x,2.54));
    }
    line('#4f524e',1.2,cart(8.11,2.63),cart(8.28,2.84),cart(8.34,3.41),f(8.56,3.51));
    panel(cart,7.48,2.57,.83,.83,'#263541');
    for(let j=0;j<7;j++)for(let i=0;i<7;i++)oval('#6f7777',cart(7.59+i*.096,2.72+j*.093),.86);
    panel(cart,7.63,2.81,.42,.31,'#fbf8d9');
    label(cart,7.68,2.88,.309,.095,'用紙',ink);
    panel(cart,7.49,2.36,.81,.235,'#acaa9d');
    panel(cart,7.51,2.36,.76,.2,'#e5e3d5');
    panel(cart,7.56,2.42,.6,.048,'#3a4346');
    panel(cart,7.64,2.21,.46,.212,'#f1e6cd');
    for(let i=0;i<4;i++)panel(cart,7.72,2.24+i*.038,.275-i*.026,.014,'#94896d');
    panel(cart,8.18,2.48,.055,.025,'#60954a');
    panel(cart,7.54,2.5,.604,.039,'#a1947d');
    for(let j=0;j<4;j++)for(const dx of [7.66,8.07])oval('#928d76',cart(dx,2.24+j*.045),.56);
  }

  function desktop(x,z,side,n,restored){
    const p=(u,v,d)=>point(x+side*d,1.33-v,z+u);
    const top=(u,d)=>p(u,.57,d), face=(u,v)=>p(u,v,.54);
    const k=Math.abs(face(0,1)[1]-face(0,0)[1]);
    const trim='#494237', shade='#817560';
    const width=Math.max(.55,k*.003), lit=sun(x+side*.36,1.33,z);
    const light=lit>.34;
    const fluorescent=n===49&&!restored?'#fa44317d':'#35c3c66e';
    const sunlit=light?'#ffe7b0':n%4===1?'#d3be99':'#c2b599';
    const plastic=wash(p(0,.45,.27),p(0,.57,.27),'#373028','#736b5c','#393633');
    panel(top,-.27,.025,.55,.53,'#191518a8');
    if(side>0){
      pool(top(0,.604),k*.4,k*.146,fluorescent);
      panel(top,-.263,.591,.517,.21,'#140e1173');
    }

    // Mains and mouse leads trail along the centre of each island.
    line('#454e59',width*1.55,top(.12,.046),top(.27,.01),top(.33,.02),top(.4,.004));
    line('#5e5c5a',width*1.8,top(.19,.08),top(.28,.12),top(.315,.28),top(.31,.48),top(.38,.54),top(.38,.69));
    const wire=[top(-.05,.042),top(-.29,.09),top(-.35,.38),top(-.31,.57),top(-.17,.67)];
    line('#423a2f',width*3.32,...wire);
    line('#c9b88f',width*1.85,...wire);
    keyboard(top,k,n===49);
    // Horizontal computer chassis and a separate swivelling monitor.
    const s=(d,v)=>p(-.244,v,d);
    const h=(u,d)=>p(u,.451,d);
    panel(s,.04,.45,.5,.12,'#918f83');
    panel(s,.044,.455,.49,.101,plastic);
    panel(s,.043,.454,.48,.009,sunlit);
    panel(s,.045,.548,.479,.008,'#2d2a27');
    for(let i=0;i<11;i++)panel(s,.094+.012*i,.47,.005,.043,'#6c6a60');
    panel(h,-.244,.04,.488,.5,wash(h(-.2,.1),h(.15,.49),sunlit,'#5b584d','#62594a'));
    panel(h,-.18,.075,.36,.42,'#393128');
    panel(h,-.15,.075,.3,.41,'#746952');
    const stand=(d,v)=>p(-.124,v,d);
    panel(stand,.1,.37,.364,.08,'#302c28');
    panel(stand,.11,.374,.348,.066,shade);
    panel((u,v)=>p(u,v,.464),-.121,.367,.242,.075,'#635c4f');
    if(side>0){
      panel(face,-.244,.45,.488,.121,'#69675f');
      panel(face,-.242,.453,.48,.108,wash(face(0,.45),face(0,.56),'#797060','#aaa087','#988c72','#595249'));
      panel(face,-.234,.551,.47,.01,'#413b36');
      panel(face,-.206,.459,.398,.012,'#2c2a2c4a');
      line('#fffdec',width,face(-.239,.46),face(.23,.46));
      panel(face,.003,.462,.2,.041,'#4b463d');
      panel(face,.012,.467,.186,.028,'#bab094');
      panel(face,.135,.479,.04,.008,'#77796e');
      panel(face,.022,.512,.169,.029,'#796e5b');
      panel(face,.028,.517,.151,.014,'#151617');
      panel(face,.167,.535,.02,.01,trim);
      panel(face,-.219,.478,.081,.015,'#74786c');
      panel(face,-.078,.486,.046,.041,'#858372');
      panel(face,-.073,.488,.036,.029,'#bab192');
      panel(face,-.222,.474,.089,.022,'#334042');
      panel(face,-.202,.498,.035,.011,n%3?'#36b56c':'#e3aa4d');
      if(k>145){
        panel(face,-.207,.479,.014,.006,'#ab925c');
        panel(face,-.188,.479,.042,.006,'#c5c2b6');
        panel(face,.01,.469,.19,.006,'#ede8ba');
        panel(face,.022,.483,.081,.003,'#514335');
        panel(face,.16,.485,.013,.008,'#65816b');
        for(const x of [-.139,-.103]){
          oval('#342d24',face(x,.513),k*.0085);
          oval('#171a1c',face(x,.51),k*.0053);
        }
        line('#6e644d',.9,face(-.066,.497),face(-.067,.51),face(-.044,.51));
        pool(face(-.187,.505),k*.032,k*.021,'#d4ea4f5e');
      }
    }
    // Vented case narrows behind the thick glass.
    const sideWall=[p(-.226,0,.54),p(-.226,0,.405),p(-.156,.081,.027),
      p(-.156,.35,.027),p(-.226,.394,.405),p(-.226,.394,.54)];
    poly(wash(p(0,0,.24),p(0,.4,.24),light?'#d2b38a':'#a09a86',shade,'#655e53','#43413b'),...sideWall);
    poly(wash(p(0,.23,.54),p(0,.23,.027),'#1e1a1a1a','#1e171600','#180f0d82'),...sideWall);
    line(trim,width,...sideWall);
    // The visible bevel is polished where hands adjust the swivel.
    line('#ffeab964',width*1.14,p(-.226,.009,.54),p(-.226,.381,.54));
    line('#19181160',width,p(-.226,.386,.54),p(-.226,.386,.422),p(-.157,.342,.035));
    for(let i=0;i<17;i++){
      const d=.108+.014*i, u=-.157-.181*(d-.027);
      line('#302d2a',width*1.48,p(u,.094,d),p(u,.155,d));
      line('#b9a77f',width*.71,p(u,.094,d+.005),p(u,.153,d+.005));
    }
    const trimSide=(d,v)=>p(-.226,v,d);
    panel(trimSide,.415,.02,.014,.365,'#fffce655');
    panel(trimSide,.401,.016,.006,.365,'#68696785');
    poly(wash(p(-.22,0,.54),p(.22,0,.54),sunlit,light?'#f5d795':'#9b9479'),p(-.226,0,.54),p(-.226,0,.405),p(-.156,.081,.027),
      p(.156,.081,.027),p(.226,0,.405),p(.226,0,.54));
    poly(wash(p(-.165,.08,.03),p(-.226,0,.405),'#6b5b41',sunlit),p(-.226,0,.405),p(-.156,.081,.027),p(.156,.081,.027),p(.226,0,.405));
    for(let i=0;i<13;i++){
      const u=-.132+i*.022;
      line('#534f43',width,p(u,.056,.145),p(u,.02,.313));
    }
    line('#fffcef',width,p(-.225,0,.54),p(.225,0,.54));
    if(k>115){
      // Finger-polished edges and the dark captive screws of the CRT shell.
      for(const y of [.035,.358]){
        const screw=trimSide(.437,y);
        oval('#2e2921',screw,.008*k);
        oval('#ae9b76',[screw[0],screw[1]+.001*k],.0056*k);
        line('#2f2a21',.69,[screw[0]-.004*k,screw[1]],[screw[0]+.004*k,screw[1]]);
      }
      for(let i=0;i<13;i++){
        const d=.123+rand()*.221,y=.17+rand()*.038;
        const u=-.156-.185*(d-.027);
        line(i%3?'#fff1b51c':'#39261947',.43,p(u,y,d),p(u-.006,y+.002,d+.038));
      }
      line('#ceaf7e87',k*.0033,p(-.226,.003,.54),p(-.226,.003,.405),p(-.156,.081,.027));
      for(let i=0;i<5;i++)panel(s,.27+i*.012,.523,.006,.011,'#2e302c');
      panel(s,.124,.526,.078,.007,'#c0af83a8');
    }

    const plate=(d,v)=>p(-.227,v,side>0?d:.59-d);
    panel(plate,.226,.238,.142,.102,'#140f0d83');
    panel(plate,.23,.239,.132,.096,wash(plate(.23,.239),plate(.23,.335),'#e2cf9d','#cfc298','#b49d70'));
    panel(plate,.23,.239,.132,.004,'#f8edc6');
    label(plate,.249,.25,.094,.072,String(n).padStart(2,'0'),ink);
    if(side<0){
      const back=(u,v)=>p(u,v,.027);
      panel(back,-.156,.081,.312,.269,'#484239');
      panel(back,-.152,.086,.304,.258,shade);
      for(let i=0;i<10;i++)panel(back,-.12,.118+i*.012,.24,.006,'#342f2a');
      panel(back,-.062,.24,.121,.066,'#efeadb');
      for(let i=0;i<3;i++)panel(back,-.054,.253+i*.013,.08,.005,'#727470');
      for(const u of [-.086,.083])
        line('#414753',width*2.8,back(u,.325),p(u,.37,.003),top(u,.005),top(u+.12,.03));
    } else screen(face,n,k,n===49&&!restored);
  }
  function screen(p,n,k,bright){
    panel(p,-.227,0,.454,.397,'#4a453d');
    const bezel=wash(p(-.18,.026),p(.14,.37),'#d0c2a0','#90856e','#bcab8c');
    panel(p,-.221,.004,.442,.385,bezel);
    line('#ece0b6',k*.003,p(-.215,.006),p(.216,.006));
    line('#302d28',k*.006,p(.22,.009),p(.22,.39),p(-.219,.39));
    panel(p,-.207,.019,.412,.329,wash(p(0,.021),p(0,.35),'#443f33','#645f4d','#ded0ab'));
    panel(p,-.197,.028,.396,.31,'#202525');
    panel(p,-.191,.035,.38,.298,'#141b1c');
    const color=bright?['#661321','#d13321','#9a151b']:['#063339','#0e777a','#07505a'];
    const glow=wash(p(0,.034),p(0,.33),...color);
    const glass=[p(-.181,.054),p(-.174,.042),p(0,.039),p(.177,.042),p(.185,.055),
      p(.183,.31),p(.169,.322),p(-.17,.322),p(-.181,.312)];
    poly(glow,...glass);
    g.save();path(glass);g.clip();
    pool(p(-.075,.17),k*.16,k*.18,bright?'#f75b4033':'#28bac64a');
    g.restore();

    // The grey task bar, tiny folder icons and pale raised window borders.
    panel(p,-.174,.292,.348,.026,'#bfcec8');
    panel(p,-.168,.295,.077,.019,'#fffcdb');
    panel(p,-.16,.3,.021,.01,'#306d64');
    panel(p,.125,.297,.044,.013,'#829998');
    for(let j=0;j<3;j++){
      const y=.062+j*.058;
      panel(p,-.164,y,.024,.023,j===1?'#f0c95e':'#dce9db');
      panel(p,-.165,y+.028,.032,.005,paper);
      if(j!==1)panel(p,-.161,y+.004,.017,.01,'#315476');
    }
    if(bright){
      panel(p,-.112,.098,.268,.153,'#462433');
      panel(p,-.118,.091,.268,.153,'#fff1d1');
      panel(p,-.11,.098,.252,.029,'#802237');
      label(p,-.099,.1,.117,.024,'放課後',paper);
      panel(p,.119,.102,.017,.017,paper);
      label(p,-.094,.139,.222,.067,'居残り','#a51921');
      panel(p,-.047,.211,.108,.022,'#b6b0a4');
      label(p,-.027,.211,.08,.02,'了解',ink);
    }else if(n%7===1){
      panel(p,-.08,.089,.216,.133,'#d4d0c1');
      panel(p,-.072,.097,.2,.02,'#344e8a');
      for(let i=0;i<4;i++)panel(p,-.06,.131+i*.018,.14-(i%3)*.021,.006,'#74726e');
    }
    // A pair of high window reflections curve around the CRT glass.
    poly('#cfeafa15',p(-.177,.045),p(-.051,.044),p(-.136,.286),p(-.177,.286));
    line('#edfffe5c',Math.max(.4,k*.003),p(-.179,.081),p(-.179,.061),p(-.17,.047),p(-.106,.044));
    if(k>124){
      for(let j=0;j<3;j++){
        const u=-.145+.050*j;
        poly('#f8edac26',p(u,.045),p(u+.04,.045),p(u+.035,.055),p(u-.004,.057));
      }
    }
    panel(p,-.115,.297,.202,.018,'#b3bbb3');
    if(k>124)label(p,-.139,.296,.064,.018,'スタート',ink);
    if(k>137)for(let i=0;i<38;i++)panel(p,-.177,.051+i*.007,.354,.002,'#0310202d');
    poly(wash(p(-.182,0),p(.184,0),'#13161770','#18162700','#050e172f'),...glass);
    const casing=bright?'#f33e2860':'#43cdc425';
    line(casing,k*.013,p(-.191,.046),p(-.191,.333),p(.187,.333));
    for(let i=0;i<4;i++){
      panel(p,.04+i*.026,.357,.014,.013,'#393530');
      panel(p,.04+i*.026,.357,.011,.008,'#b3aa8c');
    }
    panel(p,.159,.349,.034,.027,'#383329');
    panel(p,.16,.35,.029,.02,'#b3aa8e');
    panel(p,-.18,.357,.029,.017,'#2b2d29');
    panel(p,-.173,.361,.017,.008,'#78e36d');
    pool(p(-.165,.36),k*.024,k*.019,'#99fe4666');

  }
  function keyboard(t,k,disk){
    panel(t,-.273,.602,.526,.189,'#50546192');
    panel(t,-.273,.588,.515,.182,'#c6c1af');
    panel(t,-.268,.589,.504,.17,'#aba183');
    for(let i=0;i<6;i++){
      for(let j=0;j<20;j++){
        if(j===14 || (i===5&&j>2&&j<10))continue;
        const u=-.252+j*.024;
        const d=.598+i*.024+(i===0?0:.005);
        const w=i===5&&j===2?.19:.02;
        panel(t,u,d,w,.024,'#4f493d');
        panel(t,u,d,w,.017,(j===0||j===13||i===0)?'#87806b':'#e6d2a8');
        if(k>195 && w<.1)panel(t,u+.004,d+.005,.007,.004,'#787875');
      }
    }
    panel(t,.284,.594,.179,.206,'#1d2727');
    panel(t,.288,.6,.169,.193,'#304e54');
    line('#444b52',k*.005,t(.381,.566),t(.375,.632),t(.37,.662));
    const mouse=t(.373,.692);
    pool(mouse,k*.102,k*.041,'#14191ecf');
    oval('#242327',[mouse[0]+k*.009,mouse[1]+k*.003],k*.047,k*.028);
    oval('#807454',[mouse[0],mouse[1]-k*.006],k*.042,k*.025);
    oval(wash([mouse[0],mouse[1]-k*.037],[mouse[0],mouse[1]+k*.009],'#f8eaba','#cab088','#938469'),[mouse[0],mouse[1]-k*.01],k*.039,k*.021);
    line('#716d65',Math.max(.5,k*.0027),t(.37,.629),t(.37,.674));
    line('#85867f',Math.max(.5,k*.0027),t(.339,.676),t(.404,.666));
    if(disk){
      panel(t,-.448,.585,.15,.138,'#241a18');
      panel(t,-.452,.58,.147,.135,'#132738');
      panel(t,-.422,.589,.094,.058,'#f6e8cc');
      panel(t,-.412,.599,.079,.01,'#bb433a');
      label(t,-.409,.615,.066,.017,'放送部','#43332a');
      panel(t,-.419,.673,.076,.04,'#a9b4bd');
      panel(t,-.396,.676,.018,.031,'#253441');
      panel(t,-.435,.695,.015,.012,paper);
    }
  }

  function chair(x,z,side,i) {
    const angle=.35*Math.sin(4.2*i);
    const p=(u,v,d)=>point(x+side*d+u*angle,v,z+u-side*d*angle);
    const [a,b]=p(0,0,0), k=b-p(0,1,0)[1];
    const lit=sun(x,.67,z);
    pool([a,b],k*.5,k*.16,'#0a0c0feb');
    const ray=(dx,h,dz)=>floor(x+dx+1.58*h+angle*dz,Math.max(.01,z+dz-dx*angle-1.58*h*toward));
    poly('#18171d78',ray(-.21,.46,-.19),ray(-.17,.46,-.24),ray(.16,.46,-.24),
      ray(.22,.46,-.17),ray(.22,.46,.19),ray(.18,.46,.23),ray(-.19,.46,.23),ray(-.22,.46,.18));
    poly('#17162089',ray(.11,.55,-.21),ray(.11,.55,.21),ray(.25,.79,.21),
      ray(.25,.87,.17),ray(.25,.87,-.18),ray(.25,.79,-.22));
    line('#13131a73',k*.043,[a,b],ray(0,.51,0));
    line('#131517',k*.063,[a,b],p(0,.44,0));
    line('#8c8873',k*.026,p(0,.18,0),p(0,.36,0));
    line('#fff2cf',k*.008,p(-.014,.18,0),p(-.014,.36,0));
    for(let j=0;j<5;j++){
      const v=j*2*Math.PI/5;
      const w=Math.sin(v)*.273,d=Math.cos(v)*.273;
      const wheel=p(w,.034,d);
      line('#141416',k*.039,p(0,.111,0),p(w,.064,d));
      line('#555246',k*.008,p(0,.124,0),p(w,.078,d));
      oval('#12151b',wheel,.031*k,.036*k);
      oval('#59564a',p(w,.036,d),.014*k);
      oval('#241f1d',p(w,.036,d),.006*k);
    }
    const seat=[p(-.232,.465,-.16),p(-.188,.467,-.215),p(.173,.467,-.215),p(.221,.465,-.172),
      p(.236,.46,.14),p(.189,.46,.19),p(-.18,.46,.19),p(-.24,.46,.14)];
    const cushion=wash(seat[1],seat[6],lit>.4?'#ab5331':'#663527','#6a3025','#381b18');
    line('#161820',k*.066,...seat,seat[0]);
    line('#42211c',k*.036,...seat,seat[0]);
    poly(cushion,...seat);
    line(lit>.4?'#e2915c':'#b86846',k*.009,seat[0],seat[1],seat[2]);
    line('#422020',k*.009,seat[4],seat[5],seat[6]);
    for(let i=0;i<4;i++)line('#e8bd9326',.53,p(-.192,.467,-.17+i*.016),p(.17,.467,-.17+i*.016));
    line('#19191d',k*.057,p(0,.395,.157),p(0,.42,.23),p(0,.609,.28));
    line('#5e5a53',k*.009,p(-.02,.395,.157),p(-.02,.42,.23),p(-.02,.609,.28));
    const back=[p(-.197,.53,.236),p(-.23,.76,.295),p(-.21,.83,.305),p(-.155,.872,.31),
      p(.155,.872,.31),p(.21,.83,.305),p(.23,.76,.295),p(.197,.53,.236),p(0,.509,.237)];
    const colors=side>0?['#54504a','#292b2c','#14161a']:['#aa5335','#712e23','#451e19'];
    line('#28181a',k*.039,...back,back[0]);
    line('#89422a',k*.025,...back,back[0]);
    line('#321f1a',k*.013,...back,back[0]);
    poly(wash(back[3],back[8],...colors),...back);
    line(side>0?'#9e8c74':'#eb9862',k*.008,back[1],back[2],back[3],back[4],back[5]);
    for(const d of [-.153,.153]){
      const screw=p(d,.611,.258);
      if(side>0){
        oval('#121319',screw,.014*k);
        oval('#868171',[screw[0]-.002*k,screw[1]+.006*k],.006*k);
      }
      line('#120f0f57',k*.006,p(d,.602,.254),p(d*1.11,.743,.289),p(d*.95,.811,.302));
    }
  }

  function island(x,start,first,twoSided,restored){
    const count=twoSided?10:9;
    const min=x-(twoSided ? .87 : 0),max=x+.87;
    const top=(x,z)=>point(x,.76,z);
    const bottom=(x,z)=>point(x,.71,z);
    const last=start+count*1.1;
    // The low sun throws the cable trays and projecting edges across the carpet.
    const tone=wash(floor(min+.1,1),floor(max+1.28,.82),'#16161985','#12151a89','#14172036');
    panel(floor,min+.12,start-.16,max-min+1.04,last-start-.36,tone);
    panel(floor,min-.075,start-.05,max-min+.35,last-start+.16,'#11171dcc');
    for(let j=0;j<count;j++){
      const z=last-.55-j*1.1;
      poly('#20242766',floor(max,z),floor(max+1.56,z-.72),floor(max+1.56,z-.73),floor(max,z-.01));
      line('#17141466',1.7,floor(max-.13,z),floor(max+1.67,z-.81));
    }
    if(twoSided)for(let i=0;i<count;i++)chair(x-1.234-.05*(i%3),last-.55-i*1.1,-1,i+first);
    for(const a of [min+.09,max-.09]){
      for(let z=last-.09;z>start;z-=2.18){
        const w=point(a,0,z)[1]-point(a,1,z)[1];
        pool(point(a,0,z),w*.24,w*.09,'#0a0d10db');
        line('#17191c',w*.079,point(a,0,z),point(a,.718,z));
        line('#615f53',w*.062,point(a,.055,z),point(a,.718,z));
        line('#ab9c80',w*.021,point(a-.014,.055,z),point(a-.014,.718,z));
        line('#342f2a',w*.085,point(a,.59,z),point(a,.71,z));
      }
      line('#222427',4.4,point(a,.52,last),point(a,.52,start));
      line('#696558',1.8,point(a,.529,last),point(a,.529,start));
      for(let j=0;j<count;j++){
        const z=last-.55-j*1.1;
        line('#111313',1.3,point(a,.56,z),point(a,.41,z+.08),point(a,.45,z+.36),point(a,.67,z+.48));
      }
    }
    poly('#352f27',bottom(min,start),bottom(max,start),bottom(max,last),top(max,last),top(min,start));
    poly('#70634d',bottom(min,start),bottom(max,start),top(max,start),top(min,start));
    const finish=wash(top(min,start),top(max,last),'#746957','#b2a07c','#877960','#c7b799');
    panel(top,min,start,max-min,last-start,finish);
    for(let i=0;i<count*17;i++){
      const z=start+rand()*(last-start),u=min+rand()*(max-min-.17);
      line(i%2?'#f5dfb36a':'#493e323e',.45,top(u,z),top(u+.04+rand()*.12,z+.017));
    }
    shafts(top,.76,min,max,start,last);
    line('#ba9f71',1.7,top(min,start),top(max,start),top(max,last));
    line('#ffe3aa',.65,top(min,start),top(max,start),top(max,last));
    line('#3f3c35',1.6,top(x,start),top(x,last));
    for(let j=1;j<count;j++){
      const z=start+1.1*j;
      line('#514937',1.4,top(min,z),top(max,z));
      line('#fff5da91',.6,top(min,z+.008),top(max,z+.008));
    }
    // Shade the horizontal surfaces before putting the hardware on top.
    g.save();path([top(min,start),top(max,start),top(max,last),top(min,last)]);g.clip();
    for(let j=0;j<count;j++){
      const z=last-.55-j*1.1;
      const d=twoSided ? .54 : .02;
      const shadow=wash(top(x,z),top(x+1.06,z-.41),'#151b25c2','#23233185');
      poly(shadow,top(x-d,z-.23),top(x+.56,z-.23),top(x+1.36,z-.86),
        top(x+1.54,z-.41),top(x+d,z+.23),top(x-d,z+.23));
      panel(top,x-d,z-.261,d+.65,.526,'#170f0ec5');
    }
    g.restore();
    for(let j=0;j<count;j++){
      const z=last-.55-j*1.1;
      if(twoSided)desktop(x,z,-1,first+j);
      desktop(x,z,1,first+j+(twoSided?count:0),restored);
    }
    for(let i=0;i<count;i++){
      const z=last-.55-i*1.1;
      chair(x+1.249+.055*(i%3)+(i===7 ? .176 : 0),z-.07,1,i);
    }
  }

  function daylight(){
    // Catch the dust between the upper window sashes and the desk islands.
    g.save();
    g.globalCompositeOperation='screen';
    const light=wash([144,100],[485,378],'#ffcd7144','#ffca661a','#ffe08c00');
    for(const z of [3.14,5.37,6.69,8.01,9.33,10.65]){
      const end=Math.min(7.18,(z-.11)/toward);
      const ray=(x,u)=>point(x,2.55-drop*x,u-toward*x);
      poly(light,ray(0,z),ray(0,z+.95),ray(end,z+.95),ray(end,z));
      poly('#f6d49208',ray(0,z),ray(0,z+.61),ray(end,z+.61),ray(end,z));
    }
    pool([83,112],334,202,'#ffd78e41');
    pool([258,134],174,104,'#ffffe392');
    pool([60,109],93,86,'#fff1bca7');
    pool([312,193],300,83,'#c7c29d2a');
    g.restore();
    const doc=g.canvas?.ownerDocument;
    if(doc){
      if(!patina)patina=surface(doc);
      g.save();g.globalAlpha=.72;
      g.fillStyle=patina;g.fillRect(0,0,960,600);g.restore();
    }
    // The side away from the windows cools to blue-grey under the fluorescents.
    g.save();g.globalCompositeOperation='multiply';
    g.fillStyle=wash([102,211],[938,315],'#fffcf5','#f4f4f7','#b9cfe2');
    g.fillRect(0,0,960,600);g.restore();
    const edge=g.createRadialGradient(422,303,122,448,268,588);
    edge.addColorStop(0,'#0c111500');
    edge.addColorStop(.52,'#10111510');
    edge.addColorStop(.81,'#090a0e45');
    edge.addColorStop(1,'#06060996');
    g.fillStyle=edge;g.fillRect(0,0,960,600);
    g.save();g.globalCompositeOperation='screen';
    pool([48,110],144,126,'#ffcc695a');
    pool([253,97],281,104,'#ffde9d62');
    pool([823,99],141,48,'#d8dcbe30');
    g.restore();
  }

  function paint(ctx,restored) {
    g=ctx;g.save();g.lineJoin=g.lineCap='round';
    seed=19980401;
    room();
    island(.04,1.28,1,false);
    island(3.4,.18,10,true);
    island(6.6,.18,30,true,restored);
    daylight();
    g.restore();
  }
  function draw(ctx,time=0,restored=false) {
    const doc=ctx.canvas?.ownerDocument;
    if(doc){
      if(!backdrop||lastRestored!==restored){
        backdrop=doc.createElement('canvas');
        backdrop.width=1920;
        backdrop.height=1200;
        const layer=backdrop.getContext('2d');
        layer.scale(2,2);
        paint(layer,restored);
        lastRestored=restored;
      }
      ctx.drawImage(backdrop,0,0,960,600);
    }else paint(ctx,restored);
    g=ctx;g.save();
    const tick=time*.37;
    g.save();g.globalCompositeOperation='screen';
    g.globalAlpha=restored ? .42 : .86+.08*Math.sin(time*3.74);
    pool(point(7.14,1.131,.731),66,81,restored?'#26ccc861':'#fb402a75');
    g.restore();
    const [x,y]=front(1.57,.53);
    const sec=Math.floor(time)*Math.PI/30;
    line('#c84d3e',.76,[x,y],[x+9*Math.sin(sec),y-9*Math.cos(sec)]);
    for(let i=0;i<4;i++) {
      if(Math.sin((i+4)*time*2+i)>.37) {
        const p=(u,v)=>point(7.14,1.33-v,.73+i*1.1+u);
        panel(p,-.198,.498,.026,.014,i%2?'#efff85':'#9dffbb');
      }
    }
    for(let i=0;i<49;i++){
      const a=tick+i*9.3;
      const x=12+(i*135.13)%544+Math.sin(a)*8;
      const y=79+.31*x+(i*31.1)%115+Math.cos(a*.74)*9;
      oval(i%3?'#ffe4a469':'#fce7b393',[x,y],.5+.43*Math.cos(i+a));
    }

    g.restore();
  }
  globalThis.JohokuPC={draw};
})();
