// Computer room, fifth floor. Two islands of facing desks and nine window seats.
(() => {
  'use strict';
  const ink = '#132b40', paper = '#ffffe9';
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

  function room() {
    const c = ceiling, f = front;
    g.fillStyle = wash([0,0], [0,600], '#a4b0b1','#e3ded0','#4f5b67');
    g.fillRect(0,0,960,600);
    panel(c,0,0,9.8,12.4,wash([0,0],[0,90],'#a1acaf','#d3d7ce'));
    for(let i=0;i<12;i++)line('#6c7d833d',.85,c(0,i),c(9.5,i));
    for(let i=0;i<10;i++)line('#88969b66',.7,c(i,0),c(i,12.4));
    for(let i=0;i<94;i++)for(let j=30;j<124;j++) {
      const p=c(i*.1,j*.1);
      if(p[0]>0 && p[0]<960 && p[1]>0)oval('#47627047',p,4.6/(j*.1+5),.32);
    }
    for(const z of [4,7.4,10.8]){
      panel(c,4.15,z-.3,1.18,1.21,'#eef1e5');
      for(const dx of [.07,.95])panel(c,4.15+dx,z-.25,.15,1.1,'#535f66');
      panel(c,4.41,z-.23,.66,1.04,'#c2c5b9');
      oval('#434d53',c(6.54,z+.25),6,.95);
    }
    for(const z of [1.2,4.1,6.6,9.08,11.54]){
      for(const x of [.38,2.58,5.36,7.61]) {
        const a=c(x,z), b=c(x+1.5,z);
        if(b[0]<0 || a[0]>960 || b[1]<-20)continue;
        const w=Math.max(5,(b[0]-a[0])*.075);
        line('#f6ffff23',w*4,a,b);
        g.lineCap='butt';
        line('#8d989e',w*1.5,a,b);
        line('#e7ebe4',w*1.3,c(x,z+.03),c(x+1.5,z+.03));
        line('#fffff9',w,c(x+.04,z+.19),c(x+1.47,z+.19));
        g.lineCap='round';
      }
    }
    poly('#9caaa8',c(0,5.08),c(9.4,5.08),point(9.4,3.34,5.08),point(0,3.34,5.08));
    poly('#e4e5db',point(0,3.34,5.08),point(9.4,3.34,5.08),point(9.4,3.34,5.49),point(0,3.34,5.49));
    panel(f,0,0,9.76,3.63,wash(f(1,0),f(1,3.55),'#c5c4b5','#f6f1e3','#c2c1b3'));
    panel(f,0,0,9.7,.1,'#988b78');
    panel(f,0,.09,9.7,.045,'#ede7d7');
    panel(f,0,3.39,9.7,.16,'#756153');
    panel(floor,0,0,9.7,12.4,wash([400,250],[490,590],'#86949a','#445565'));
    for(let x=0;x<9.7;x+=.019)
      line(Math.sin(x*79)<.5?'#fff1dc27':'#05283c41',.66,floor(x,0),floor(x,12.4));
    for(let z=0;z<12.4;z+=.74)
      line('#0f2a4144',1,floor(0,z),floor(9.7,z));
    for(let z=1.9;z<12.3;z+=2.5)panel(floor,8.73,z,.065,.44,'#dbca70');
    windows();
    board();
  }
  function windows() {
    const w=windowWall;
    panel(w,1,0,11.4,3.55,'#cecbbd');
    panel(w,1,.24,11.1,2.18,wash([120,66],[120,245],'#fffef0','#c4e2ea','#90abb0'));
    // The opposite wing and trees sit outside the upper sashes.
    g.save();
    path([w(1,.24),w(12.1,.24),w(12.1,2.42),w(1,2.42)]);g.clip();
    panel(w,8,.67,5.2,2.4,'#efede3');
    for(let i=0;i<8;i++){
      const x=8.03+i*.56;
      panel(w,x,.78,.48,1.54,'#9fbdc8');
      panel(w,x,.78,.055,1.54,'#8e9da1');
      panel(w,x,1.07,.52,.073,paper);
      line('#f7fff766',2,w(x+.05,2.03),w(x+.44,1.13));
    }
    line('#5c7777',11,[23,350],[83,236],[198,166],[275,119]);
    line('#6a7d76',6,[109,225],[124,155],[44,107]);
    line('#6f8177',4,[194,151],[257,188],[289,142]);
    for(let i=0;i<60;i++){
      const x=126+147*Math.sin(i*24.91)+28*Math.sin(i*.52), y=145+66*Math.sin(i*8.43);
      const r=18+8*Math.sin(i*12.39);
      if(i<16)line('#728981',1.8,[x,y],[124+x*.31,197]);
      oval(i%2?'#86a099':'#96aea0',[x,y],r*1.4,r);
      for(let j=0;j<32;j++){
        const t=i*9+j*1.913, a=x+r*1.41*Math.cos(t)*Math.sin(t*.2),b=y+r*Math.sin(t);
        const tone=Math.cos(i+j*4.734);
        oval((b>y+4?['#68918c','#779787','#89a48e']:['#aac699','#bacd9b','#c0c994'])[j%3],
          [a,b],5+2*tone,2.4+tone);
      }
    }
    panel(w,1,.24,11.1,2.18,'#fcfff42d');
    for(const z of [3,6,9])poly('#fffef145',w(z,.27),w(z+.55,.27),w(z-1,2.35),w(z-1.21,2.35));
    g.restore();
    for(const y of [.18,.77,2.34]){
      panel(w,1,y,11.12,.128,'#7e8d92');
      panel(w,1,y+.026,11.12,.074,'#f4f8ed');
    }
    for(let z=1.32;z<12.2;z+=1.32){
      panel(w,z,.25,.08,2.09,'#8b9a9c');
      panel(w,z,.25,.041,2.09,'#f9fcf1');
      panel(w,z-.04,1.85,.05,.15,'#69787a');
    }
    panel(w,1,2.02,11.12,.034,'#809498');
    panel(w,1,2.47,11.12,.065,'#b5ab97');
    for(const z of [4.32,12.1]){
      panel(w,z,0,.56,3.55,wash(w(z,0),w(z+.56,0),'#a8abaa','#c6c7c2','#b9bbb5'));
      for(let i=0;i<200;i++)
        oval('#48534322',w(z+.26+Math.sin(i*2.754)*.26,1.22+Math.sin(i*9.17)*1.2),.6);
      for(let j=0;j<6;j++)for(const x of [.12,.44])oval('#667272',w(z+x,.24+j*.55),1.35);
      panel(w,z+.52,0,.085,3.55,'#367467');
      panel(w,z+.54,0,.019,3.55,'#7bada1');
      const s=z>10?-1:1, a=z+(s===1?.64:-.04);
      for(let j=5;j>=0;j--){
        const b=a+.08*j*s;
        line(j%2?'#dfd4b9':'#f8f2de',z>10?7:11,w(b,.11),w(a+.13*j*.17*s,1.85),w(a+.05*j*s,2.43));
      }
      panel(w,a,1.84,.2*s,.083,'#a79c89');
    }
    panel(w,4.35,.88,.48,.86,'#245376');
    panel(w,4.4,.96,.38,.67,'#ede6d1');
    label(w,4.41,1.03,.36,.14,'情報',ink);
    panel(w,4.43,1.27,.31,.15,'#328783');
    for(let j=0;j<3;j++)panel(w,4.42,1.45+j*.05,.29,.012,'#8d8881');
  }
  function board(){
    const f=front;
    for(const x of [.31,1.02,9.22]){
      panel(f,x,.07,.067,3.36,'#858981');
      panel(f,x,.07,.03,3.36,'#ddded5');
    }
    panel(f,1.21,1.01,7.04,1.44,'#68665e52');
    panel(f,1.16,.96,7.05,1.44,'#707e78');
    panel(f,1.21,1,6.95,1.34,wash(f(1,1),f(8,2),'#f9fcf0','#e5e9e2','#fffff3'));
    panel(f,1.16,2.37,7.08,.047,'#b9b8ac');
    panel(f,5.57,2.32,.36,.06,'#2d536d');
    panel(f,5.93,2.32,.21,.06,'#b24535');
    label(f,2.86,1.14,2.94,.33,'① 上書き保存','#28588a');
    label(f,2.93,1.62,3.25,.28,'② 静かに帰宅','#394755');
    panel(f,3.14,1.49,2.37,.026,'#c84f3c');
    for(const x of [1.42,6.95]){
      panel(f,x,1.1,.88,1.11,'#d9ddce');
      panel(f,x,1.1,.84,1.08,'#fffcec');
      panel(f,x+.04,1.17,.76,.13,x<2?'#bc6541':'#368d9f');
      for(let i=0;i<8;i++)panel(f,x+.06,1.39+i*.091,.56+i%3*.068,.032,'#8a9a9c');
      for(const a of [.05,.76])oval('#ba4733',f(x+a,1.13),1.55);
    }
    const [x,y]=f(1.57,.53);
    oval('#817563',[x+1,y+2],13);oval('#4a4c45',[x,y],12.2);oval(paper,[x,y],10.7);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      oval(ink,[x+9.1*Math.sin(a),y-9.1*Math.cos(a)],i%3?.6:.98);
    }
    line(ink,1.25,[x+5,y+1],[x,y],[x-3.7,y-6]);
    for(const x of [2.25,5.32]){
      const p=(u,v)=>point(x+u,3.55-v,11.8);
      for(const dx of [.18,1.69])line('#787d76',1.2,p(dx,0),p(dx,.54));
      panel(p,0,.49,1.9,.17,'#a3aca8');
      panel(p,.02,.51,1.85,.081,'#f5f6ef');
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
    panel(cart,7.64,2.21,.46,.212,'#fdfdf2');
    for(let j=0;j<4;j++)for(const dx of [7.66,8.07])oval('#928d76',cart(dx,2.24+j*.045),.56);
  }

  function desktop(x,z,side,n,restored){
    const p=(u,v,d)=>point(x+side*d,1.33-v,z+u);
    const top=(u,d)=>p(u,.57,d), face=(u,v)=>p(u,v,.54);
    const k=Math.abs(face(0,1)[1]-face(0,0)[1]);
    const trim='#706e67', shade='#afab99';
    const width=Math.max(.55,k*.003);
    panel(top,-.27,.025,.55,.53,'#24263051');
    // Mains and mouse leads trail along the centre of each island.
    line('#454e59',width*1.55,top(.12,.046),top(.27,.01),top(.33,.02),top(.4,.004));
    line('#5e5c5a',width*1.8,top(.19,.08),top(.28,.12),top(.315,.28),top(.31,.48),top(.38,.54),top(.38,.69));
    const wire=[top(-.05,.042),top(-.29,.09),top(-.35,.38),top(-.31,.57),top(-.17,.67)];
    line('#8c8c83',width*3.32,...wire);
    line('#f2e9d6',width*1.85,...wire);
    keyboard(top,k,n===49);
    // Horizontal computer chassis and a separate swivelling monitor.
    const s=(d,v)=>p(-.244,v,d);
    const h=(u,d)=>p(u,.451,d);
    panel(s,.04,.45,.5,.12,'#918f83');
    panel(s,.044,.455,.49,.101,shade);
    for(let i=0;i<11;i++)panel(s,.094+.012*i,.47,.005,.043,'#6c6a60');
    panel(h,-.244,.04,.488,.5,'#ebe6d5');
    panel(h,-.18,.075,.36,.42,'#918f83');
    panel(h,-.15,.075,.3,.41,'#d8d3c1');
    const stand=(d,v)=>p(-.124,v,d);
    panel(stand,.1,.37,.364,.08,'#9c9c8d');
    panel(stand,.11,.374,.348,.066,'#c3beae');
    panel((u,v)=>p(u,v,.464),-.121,.367,.242,.075,'#d6d3c3');
    if(side>0){
      panel(face,-.244,.45,.488,.121,'#69675f');
      panel(face,-.242,.453,.48,.108,'#dedacc');
      line('#fffdec',width,face(-.239,.46),face(.23,.46));
      panel(face,.003,.462,.2,.041,'#a3a091');
      panel(face,.012,.467,.186,.028,'#eeeadc');
      panel(face,.135,.479,.04,.008,'#77796e');
      panel(face,.028,.517,.151,.014,'#484a49');
      panel(face,.167,.535,.02,.01,trim);
      panel(face,-.219,.478,.081,.015,'#74786c');
      panel(face,-.078,.486,.046,.041,'#858372');
      panel(face,-.073,.488,.036,.029,'#f8f1de');
      panel(face,-.202,.498,.035,.011,n%3?'#36b56c':'#e3aa4d');
    }
    // Vented case narrows behind the thick glass.
    const sideWall=[p(-.226,0,.54),p(-.226,0,.405),p(-.156,.081,.027),
      p(-.156,.35,.027),p(-.226,.394,.405),p(-.226,.394,.54)];
    poly(wash(p(0,0,.24),p(0,.4,.24),'#d7d6c6','#bab7a7','#99978a'),...sideWall);
    line(trim,width,...sideWall);
    for(let i=0;i<17;i++){
      const d=.108+.014*i, u=-.157-.181*(d-.027);
      line('#74766d',width,p(u,.094,d),p(u,.155,d));
      line('#e2dfcb',width*.7,p(u,.094,d+.005),p(u,.153,d+.005));
    }
    const trimSide=(d,v)=>p(-.226,v,d);
    panel(trimSide,.415,.02,.014,.365,'#fffce655');
    panel(trimSide,.401,.016,.006,.365,'#68696785');
    poly('#fbf8e7',p(-.226,0,.54),p(-.226,0,.405),p(-.156,.081,.027),
      p(.156,.081,.027),p(.226,0,.405),p(.226,0,.54));
    poly('#e7e3d5',p(-.226,0,.405),p(-.156,.081,.027),p(.156,.081,.027),p(.226,0,.405));
    for(let i=0;i<13;i++){
      const u=-.132+i*.022;
      line('#9d9b90',width,p(u,.056,.145),p(u,.02,.313));
    }
    line('#fffcef',width,p(-.225,0,.54),p(.225,0,.54));
    const plate=(d,v)=>p(-.227,v,side>0?d:.59-d);
    panel(plate,.23,.239,.132,.096,'#fff9e9');
    label(plate,.249,.25,.094,.072,String(n).padStart(2,'0'),ink);
    if(side<0){
      const back=(u,v)=>p(u,v,.027);
      panel(back,-.156,.081,.312,.269,'#8e8e81');
      panel(back,-.152,.086,.304,.258,'#c9c4b1');
      for(let i=0;i<10;i++)panel(back,-.12,.118+i*.012,.24,.006,'#7e7c6f');
      panel(back,-.062,.24,.121,.066,'#efeadb');
      for(let i=0;i<3;i++)panel(back,-.054,.253+i*.013,.08,.005,'#727470');
      for(const u of [-.086,.083])
        line('#414753',width*2.8,back(u,.325),p(u,.37,.003),top(u,.005),top(u+.12,.03));
    } else screen(face,n,k,n===49&&!restored);
  }
  function screen(p,n,k,bright){
    panel(p,-.226,0,.452,.397,'#6d6f6a');
    panel(p,-.221,.004,.442,.385,wash(p(0,0),p(0,.39),'#fffced','#dad7c9','#e4dfd0'));
    panel(p,-.202,.024,.404,.316,'#928f84');
    panel(p,-.194,.032,.389,.302,'#1f3035');
    const color=bright?['#751b2a','#b92e3b','#8a2029']:['#06444a','#127883','#00686f'];
    const glow=wash(p(0,.034),p(0,.33),...color);
    poly(glow,p(-.181,.054),p(-.174,.042),p(0,.039),p(.177,.042),p(.185,.055),
      p(.183,.31),p(.169,.322),p(-.17,.322),p(-.181,.312));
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
    poly('#defffa1f',p(-.177,.045),p(-.051,.044),p(-.136,.286),p(-.177,.286));
    line('#defffa48',Math.max(.4,k*.003),p(-.179,.081),p(-.179,.061),p(-.17,.047),p(-.106,.044));
    panel(p,-.115,.297,.202,.018,'#d1d9ca');
    if(k>124)label(p,-.139,.296,.064,.018,'スタート',ink);
    if(k>137)for(let i=0;i<38;i++)panel(p,-.177,.051+i*.007,.354,.002,'#18202a1d');
    for(let i=0;i<4;i++)panel(p,.04+i*.026,.357,.012,.01,'#827f75');
    panel(p,.159,.349,.034,.027,'#a5a08f');
    panel(p,.16,.35,.029,.02,'#f8f2de');
    panel(p,-.173,.361,.017,.008,'#43b670');
  }
  function keyboard(t,k,disk){
    panel(t,-.273,.602,.526,.189,'#50546192');
    panel(t,-.273,.588,.515,.182,'#c6c1af');
    panel(t,-.268,.589,.504,.17,'#eeeadd');
    for(let i=0;i<6;i++){
      for(let j=0;j<20;j++){
        if(j===14 || (i===5&&j>2&&j<10))continue;
        const u=-.252+j*.024;
        const d=.598+i*.024+(i===0?0:.005);
        const w=i===5&&j===2?.19:.02;
        panel(t,u,d,w,.024,'#77766d');
        panel(t,u,d,w,.017,(j===0||j===13||i===0)?'#bfc2b8':'#faf8e9');
        if(k>195 && w<.1)panel(t,u+.004,d+.005,.007,.004,'#787875');
      }
    }
    panel(t,.284,.594,.179,.206,'#244557');
    panel(t,.288,.6,.169,.193,'#427487');
    line('#444b52',k*.005,t(.381,.566),t(.375,.632),t(.37,.662));
    const mouse=t(.373,.692);
    oval('#273950',mouse,k*.044,k*.026);
    oval('#c6c5b8',[mouse[0],mouse[1]-k*.006],k*.042,k*.025);
    oval('#f0eddf',[mouse[0],mouse[1]-k*.01],k*.039,k*.021);
    line('#716d65',Math.max(.5,k*.0027),t(.37,.629),t(.37,.674));
    line('#85867f',Math.max(.5,k*.0027),t(.339,.676),t(.404,.666));
    if(disk){
      panel(t,-.452,.58,.147,.135,'#132738');
      panel(t,-.422,.589,.094,.058,'#f6e8cc');
      panel(t,-.412,.599,.079,.01,'#bb433a');
      panel(t,-.419,.673,.076,.04,'#a9b4bd');
      panel(t,-.396,.676,.018,.031,'#253441');
      panel(t,-.435,.695,.015,.012,paper);
    }
  }

  function chair(x,z,side,i) {
    const angle=.35*Math.sin(4.2*i);
    const p=(u,v,d)=>point(x+side*d+u*angle,v,z+u-side*d*angle);
    const [a,b]=p(0,0,0), k=b-p(0,1,0)[1];
    oval('#162d3e62',[a,b],k*.341,k*.091);
    line('#27323a',k*.057,[a,b],p(0,.44,0));
    line('#81868b',k*.017,p(0,.24,0),p(0,.33,0));
    for(let j=0;j<5;j++){
      const v=j*2*Math.PI/5;
      const w=Math.sin(v)*.273,d=Math.cos(v)*.273;
      line('#1b252e',k*.035,p(0,.111,0),p(w,.064,d));
      oval('#20272e',p(w,.034,d),.03*k,.036*k);
      oval('#55616b',p(w,.036,d),.015*k);
    }
    const seat=[p(-.232,.465,-.16),p(-.188,.467,-.215),p(.173,.467,-.215),p(.221,.465,-.172),
      p(.236,.46,.14),p(.189,.46,.19),p(-.18,.46,.19),p(-.24,.46,.14)];
    poly(ink,...seat);line('#222935',k*.072,...seat,seat[0]);
    poly('#b23d36',...seat);line('#76262a',k*.027,...seat,seat[0]);
    line('#db5542',k*.016,seat[0],seat[1],seat[2]);
    line('#171f2a',k*.057,p(0,.395,.157),p(0,.42,.23),p(0,.609,.28));
    const back=[p(-.197,.53,.236),p(-.23,.76,.295),p(-.21,.83,.305),p(-.155,.872,.31),
      p(.155,.872,.31),p(.21,.83,.305),p(.23,.76,.295),p(.197,.53,.236),p(0,.509,.237)];
    const colors=side>0?['#25313e','#131e2c']:['#de6c56','#a33935'];
    line('#562c33',k*.036,...back,back[0]);
    line('#d6624c',k*.021,...back,back[0]);
    poly(wash(back[3],back[8],...colors),...back);
    line(side>0?'#59616b':'#f79478',k*.009,back[1],back[2],back[3],back[4],back[5]);
  }
  function island(x,start,first,twoSided,restored){
    const count=twoSided?10:9;
    const min=x-(twoSided ? .87 : 0),max=x+.87;
    const top=(x,z)=>point(x,.76,z);
    const bottom=(x,z)=>point(x,.71,z);
    const last=start+count*1.1;
    panel(floor,min-.075,start-.05,max-min+.35,last-start+.16,'#20334677');
    if(twoSided)for(let i=0;i<count;i++)chair(x-1.234-.05*(i%3),last-.55-i*1.1,-1,i+first);
    for(const a of [min+.09,max-.09]){
      for(let z=last-.09;z>start;z-=2.18){
        const w=point(a,0,z)[1]-point(a,1,z)[1];
        line('#364655',w*.069,point(a,0,z),point(a,.718,z));
        line('#a9aeaa',w*.043,point(a,.055,z),point(a,.718,z));
      }
      line('#59616b',3,point(a,.52,last),point(a,.52,start));
    }
    poly('#94978f',bottom(min,start),bottom(max,start),bottom(max,last),top(max,last),top(min,start));
    panel(top,min,start,max-min,last-start,'#e2e6df');
    line('#ffffef',2,top(min,start),top(max,start),top(max,last));
    line('#98a7a8',1.5,top(x,start),top(x,last));
    for(let j=1;j<count;j++)line('#949b98',.8,top(min,start+1.1*j),top(max,start+1.1*j));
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
  function paint(ctx,restored) {
    g=ctx;g.save();g.lineJoin=g.lineCap='round';
    room();
    island(.04,1.28,1,false);
    island(3.4,.18,10,true);
    island(6.6,.18,30,true,restored);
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
    const [x,y]=front(1.57,.53);
    const sec=Math.floor(time)*Math.PI/30;
    line('#c84d3e',.76,[x,y],[x+9*Math.sin(sec),y-9*Math.cos(sec)]);
    for(let i=0;i<4;i++) {
      if(Math.sin((i+4)*time*2+i)>.37) {
        const p=(u,v)=>point(7.14,1.33-v,.73+i*1.1+u);
        panel(p,-.198,.498,.026,.014,i%2?'#efff85':'#9dffbb');
      }
    }
    for(let i=0;i<11;i++){
      const a=tick+i*13.3;
      oval('#ffffd9ba',[18+32*i+8*Math.cos(a),128+i*47%72+11*Math.sin(a)],1);
    }
    g.restore();
  }
  globalThis.JohokuPC={draw};
})();
