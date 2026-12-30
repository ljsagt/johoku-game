// A 10 by 8.4 metre classroom bay. The passage doorway is local (0,0).
// The painted lesson is a separate close-up; only the playable seats go here.
(() => {
  'use strict';
  const H=JohokuHall,{roomDepth:depth,roomScale}=JohokuLocations3D;
  const wood='#865632',iron='#625f56',plaster='#d1c5ad',trim='#665341';
  const bookColors=['#c89847','#916c56','#445f6a','#914330','#32624b','#b8b4a1','#415077','#dbc899'];
  const shelves={
    library:[[185,305,185,42],[480,305,188,42],[765,305,166,42],[220,438,245,61],[662,438,230,61]],
    hall:Array.from({length:4},(_,i)=>[[252,272+i*66,270,40],[650,272+i*66,270,40]]).flat(),
    junior:[[212,306,130,66],[580,407,120,42]],
    senior:[[258,315,128,46],[624,384,104,76]]
  };
  const tablePitch=.305,tableSide=.443,seatPitch=.557,seatInset=.096;
  function visit(id){
    const blocks=shelves[id].map(([x,y,w,d])=>({l:x-w/2-24,r:x+w/2+24,t:y-d/2-11,b:y+d/2+11}));
    if(id==='hall')blocks.push({
      l:480+platform.left*96-24,r:480+platform.right*96+24,t:137,b:148+platform.depth*roomScale+11
    });
    const space=H.floorSpace(50,910,169,544,blocks);
    // The room's existing blocked furniture includes the chairs. Seat
    // bystanders there, leaving every route to the doors and shelves clear.
    const seated=[];
    if(id==='library'){
      for(const [i,j,side] of [[3,-1,1],[3,1,-1],[3,0,-1],[4,-1,1],[4,1,-1]]){
        const [x,y,width]=shelves[id][i];
        seated.push({x:x+j*width*tablePitch,y:y+side*tableSide*roomScale,dir:-side*Math.PI/2});
      }
    }else if(id==='hall'){
      for(const [i,j] of [[0,-1],[0,0],[1,1],[2,1],[3,-2],[3,-1],[4,0],[6,-2],[7,2]]){
        const [x,y]=shelves[id][i];
        seated.push({x:x+j*seatPitch*96,y:y+seatInset*roomScale,dir:-Math.PI/2});
      }
    }
    const actor={...H.serviceEntry.start,phase:0,moving:false};
    return Object.assign(H.walker(actor,space,245),{
      label:id==='hall'?'講堂':H.services[id].label,
      floor:id,desks:[],seated,service:id,entry:H.serviceEntry
    });
  }
  function floor(w,open,id){
    w.box(0,depth/2,-.18,10,depth,.18,open?'#827260':'#785235',0,open?'brick':'wood');
    if(id==='classroom'||id==='library'){
      const carpet=id==='library';
      w.quad([-5,0,.004],[-5,depth,.004],[5,depth,.004],[5,0,.004],
        carpet?'#99a072':'#bb8251',carpet?'carpet':'parquet');
    }else if(!open){
      // Alternating individual boards have a fine edge and a staggered joint.
      const colors=['#b98351','#b57c4a','#b87f4f','#b6824c','#aa7646','#b07a4b','#bc8451'];
      for(let j=0;j<40;j++)for(let i=0;i<7;i++){
        const l=Math.max(-5,-5+i*1.76-(j%3)*.52),r=Math.min(5,-5+(i+1)*1.76-(j%3)*.52);
        if(l>=r)continue;
        const y=j*depth/40;
        w.quad([l,y, .004],[l,y+.202,.004],[r-.008,y+.202,.004],[r-.008,y,.004],colors[(i*31+j*13)%7],'floorboards');
      }
    }
  }
  function walls(w,open){
    // Thin reveals, continuous sliding window rail and an open front entrance.
    for(const [x,width] of [[-1.2,7.6],[4.55,.9]]){
      w.box(x,0,0,width,.14,open?1.16:3.14,open?'#9b7866':plaster,0,open?'brick':'stucco');
      w.box(x,.088,0,width,.055,.88,open?'#916955':wood,0,open?'brick':'wood');
      w.box(x,.127,.83,width,.078,.06,trim,0,'wood');
    }
    for(const x of [2.61,4.09])w.box(x,0,0,.085,.2,2.55,trim,0,'wood');
    w.box(3.35,0,2.42,1.56,.2,.13,trim,0,'wood');
    w.box(3.35,0,.014,1.48,.2,.023,'#bfb4a1',0,'metal');
    if(open)return;
    w.box(0,depth+.01,0,10,.15,.89,wood,0,'wood');
    w.box(0,depth,.89,10,.21,.06,'#493521');
    for(const sign of [-1,1]){
      const x=sign*4.99;
      w.box(x,depth/2,0,.13,depth,.9,wood,0,'wood');
      w.box(x,depth/2,.84,.23,depth,.075,'#65452d',0,'wood');
      // The camera looks in over this partition. A low sill exposes every
      // desk and keeps the perimeter visible while the pupil is fighting.
      if(sign===1)continue;
      w.box(x,depth/2,2.69,.13,depth,.51,plaster,0,'stucco');
      for(let i=0;i<6;i++){
        const pane=depth/6,y=(i+.5)*pane;
        w.box(x,y,.915,.026,pane-.04,1.76,'#a3bfc9',0,'glass');
        for(const z of [.94,2.21,2.67])w.box(x,y,z,.095,pane,.045,'#716e65',0,'metal');
        w.box(x,y-pane/2,.9,.105,.07,1.83,'#726b5c',0,'metal');
        w.box(x,y,.92,.096,.032,1.28,'#9b998c',0,'metal');
        if(i%2===1)w.box(x,y+pane/2-.04,0,.25,.16,3.07,plaster,0,'stucco');
        if(!(i%2))for(let k=0;k<6;k++){
          w.box(x+.146+(k%2)*.06,y-pane/2+.11+k*.063,.97,.095,.084,1.8,k%2?'#dcc79e':'#f4e6c5');
        }
      }
    }
    for(let j=0;j<3;j++){
      const x=-3.5+j*3.55;
      w.shade(x,.04,.012,5,.78,.45);
      w.shade(x,depth-.06,.012,5,.84,.42);
      w.shade(-4.92,depth*(j+.5)/3,.012,1.16,4,.5);
    }
  }
  // The board is on the left, the windows opposite the hall. The front
  // door is open and the near wall drops away once the camera is inside.
  function classroom(w,inside,preview){
    const frame='#ded9cc',rail='#b8b7aa',base='#987658';
    w.box(-4.99,depth/2,0,.13,depth,3.15,'#e7e2d3',0,'stucco');
    w.box(-4.902,depth/2,0,.053,depth,.86,base,0,'wood');
    w.box(-4.856,depth/2,.825,.064,depth,.061,trim,0,'wood');
    w.local(-5,3.6,0,-Math.PI/2,()=>board(w,inside));
    w.box(4.97,depth/2,0,.135,depth,.73,base,0,'wood');
    w.box(4.97,depth/2,.73,.174,depth,.06,trim,0,'wood');
    w.box(0,0,0,10,.14,.86,'#d4ccaf',0,'stucco');
    w.box(0,.031,.827,10,.224,.069,frame,0,'metal');
    w.box(0,.018,2.766,10,.17,.392,'#b8b7ab',0,'concrete');
    for(let i=0;i<6;i++){
      const pane=10/6,x=(i-2.5)*pane;
      w.box(x,.01,.89,pane-.025,.044,1.88,i%3===2?'#b7cace':'#a2bdc8',0,'glass');
      for(const z of [.904,2.12,2.713])w.box(x,.064,z,pane,.077,.041,rail,0,'metal');
      for(const u of [x-pane/2,x])w.box(u,.065,.86,.047,.096,1.91,frame,0,'metal');
      w.box(x+.06,.13,1.54,.031,.037,.135,iron);
      if(i%2===0){
        const start=x-pane/2;
        w.box(start+.02,.046,0,.172,.26,3.12,'#c3bfb1',0,'concrete');
        for(let j=0;j<7;j++){
          const dx=start+.126+j*.059;
          w.box(dx,.181+.061*(j%2),.932,.077,.084,1.914,j%2?'#e7ddc2':'#f5edd5');
        }
      }
    }
    w.box(0,.219,2.832,10,.075,.063,rail,0,'metal');
    for(const [x,width] of [[-4.55,.9],[1.2,7.6]]){
      w.box(x,depth,0,width,.135,.714,'#b7b2a2',0,'stucco');
      w.box(x,depth,.68,width,.155,.056,trim,0,'wood');
      if(!preview)continue;
      w.box(x,depth,2.39,width,.15,.09,frame,0,'metal');
      w.box(x,depth,2.98,width,.15,.15,'#c4bda9',0,'concrete');
      const n=Math.round(width/.95);
      for(let j=0;j<n;j++){
        const u=x-width/2+width*j/n;
        w.box(u,depth,.706,.064,.113,2.32,frame,0,'metal');
        w.box(u+.5*width/n,depth,2.49,width/n,.03,.476,'#a6b2b1',0,'glass');
      }
    }
    w.box(-3.35,depth,.008,1.5,.216,.023,rail,0,'metal');
    for(const x of [-4.1,-2.6])w.box(x,depth,0,.07,.193,preview?3.13:.83,frame,0,'metal');
    if(preview){
      w.box(-3.35,depth,2.48,1.45,.051,.51,'#9aaeb4',0,'glass');
      w.box(-3.35,depth,3,1.58,.12,.13,frame,0,'metal');
      w.box(-3.35,depth,2.392,1.54,.161,.09,frame,0,'metal');
      w.box(-2.126,depth+.093,.016,.84,.074,2.36,'#e5decb',0,'paint');
      w.box(-2.126,depth+.14,1.188,.58,.043,.858,'#8e8d86',0,'metal');
      w.box(-2.126,depth+.166,1.218,.512,.012,.794,'#9da6a5',0,'glass');
      w.box(-2.49,depth+.147,.874,.045,.038,.188,'#464946');
    }
    for(const [i,d] of inside.desks.entries()){
      w.local((d.x-480-27)/96,(d.y-148)/roomScale,0,-Math.PI/2,()=>desk(w,d,i));
    }
  }
  function faceClock(w,x,y,z){
    w.rod([x,y,z],[x,y+.052,z],.242,'#513d2c',24);
    w.rod([x,y+.05,z],[x,y+.06,z],.219,'#e8dfc5',24);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,c=Math.cos(a),s=Math.sin(a);
      w.rod([x+.157*c,y+.065,z+.157*s],[x+.195*c,y+.065,z+.195*s],.009,'#393129',4);
    }
    w.rod([x-.094,y+.07,z+.042],[x,y+.07,z],.015,'#423930',5);
    w.rod([x,y+.07,z],[x+.083,y+.07,z+.137],.01,'#423930',5);
  }
  function board(w,inside){
    const {label}=inside;
    w.box(-.45,.088,.9,5.91,.14,1.59,'#543c27',0,'wood');
    w.box(-.45,.165,.949,5.76,.03,1.48,'#203f36',0,'paint');
    w.box(-.45,.188,.9,5.98,.146,.066,wood,0,'wood');
    for(let i=0;i<5;i++)w.box(-2.87+i*.15,.21,.972,.11,.029,.024,['#ece7df','#eed7a3','#faa1a1'][i%3]);
    w.box(1.23,.213,.97,.28,.11,.078,'#2a3449');
    w.box(1.23,.213,1.048,.24,.094,.031,'#bb8754');
    w.sign(-.44,.19,1.97,3.44,.44,label+'　学級日誌','transparent','#ebe7cb');
    w.sign(-.44,.19,1.4,3.9,.31,'着 実　　　勤 勉　　　自 主','transparent','#e8d9a6');
    w.sign(1.85,.19,1.34,.96,.22,'日直 '+H.duty(label),'transparent','#eeeeea');
    faceClock(w,-2.84,.108,2.825);
    w.box(2.24,.169,2.614,.355,.187,.381,'#897f72',0,'metal');
    w.rod([2.24,.26,2.805],[2.24,.285,2.805],.132,'#50483f',14);
    for(let j=0;j<5;j++)w.box(2.24,.289,2.714+j*.043,.232,.01,.012,'#9f9789');
    w.box(-.52,.109,2.648,.95,.056,.29,'#66472b',0,'wood');
    w.sign(-.52,.143,2.792,.85,.218,'城 北 学 園','#efdfb9','#433829');
    w.box(-4.13,.091,1.13,1.16,.09,1.29,'#74583b',0,'wood');
    w.box(-4.13,.14,1.19,1.08,.038,1.17,'#3c5e50');
    w.box(-4.14,.169,2.081,.84,.025,.18,'#dcc89c');
    w.sign(-4.14,.187,2.164,.77,.15,'今 週 の 予 定','transparent','#423928');
    for(let i=0;i<3;i++){
      const x=-4.48+i*.34,h=1.405+(i%2)*.055;
      w.box(x,.165,h,.29,.016,.56,i===2?'#d3deb9':'#f7f2e5');
      w.box(x,.182,h+.486,.248,.01,.044,i?'#884036':'#2f4460');
      for(let j=0;j<5;j++)w.box(x,.178,h+.087+j*.077,j===4?.2:.24,.008,.01,'#746958');
      w.box(x,.175,1.218,.28,.018,.107,i===2?'#bc9463':'#ded7c9');
    }
    // Short lectern, separate from the playable border of the chalk tray.
    w.box(-1.73,.2,.02,1.16,.31,.8,wood,0,'wood');
    w.box(-1.73,.2,.82,1.3,.36,.08,'#9f7348',0,'wood');
    w.box(-1.58,.22,.905,.29,.18,.025,'#e8e2cc',.12);
  }
  function desk(w,d,index){
    const x=0,y=0;
    const finish=['#c1864a','#bb793d','#c78c51','#ba7743'][index%4],steel='#bcb8ab';
    w.shade(x,y+.14,.015,1.55,1.08,.5);
    for(const side of [-1,1]){
      const a=x+side*.395;
      w.box(a,y,.058,.037,.046,.64,steel,0,'metal');
      w.box(a,y,.03,.065,.54,.047,steel,0,'metal');
      for(const dir of [-1,1])w.box(a,y+.229*dir,.006,.071,.085,.055,'#474444');
      w.box(x+side*.231,y+.42,.033,.033,.36,.039,steel,0,'metal');
      w.box(x+side*.231,y+.43,.067,.032,.033,.367,steel,0,'metal');
      w.box(x+side*.231,y+.55,.34,.035,.036,.51,steel,0,'metal');
    }
    w.box(x,y,.515,.87,.42,.13,'#9b927d',0,'metal');
    w.box(x,y+.21,.536,.805,.009,.082,'#3a3027');
    w.box(x,y,.65,1.02,.52,.071,finish,0,'wood');
    w.box(x,y-.246,.706,1,.016,.018,'#744832');
    w.box(x,y+.402,.431,.482,.39,.042,finish,0,'wood');
    w.box(x,y+.56,.67,.482,.042,.164,finish,0,'wood');
    w.box(x,y+.553,.834,.496,.043,.033,steel,0,'metal');
    w.box(x,y+.585,.725,.124,.009,.065,'#f2ecd9');
    w.box(x,y+.261,.675,1.004,.006,.013,'#8c5a29');
    if(d.tile>=4||index%3===1){
      w.box(x-.093,y,.726,.405,.26,.025,'#ece4d1',.08);
      w.box(x-.093,y,.749,.005,.258,.003,'#888070',.08);
      for(let i=0;i<4;i++)w.box(x-.182,y-.095+i*.032,.754,.127,.004,.002,'#938675',.08);
      w.box(x+.24,y-.125,.725,.218,.091,.064,bookColors[index%8],-.08);
    }else if(index%2===0){
      w.box(x+.18,y+.02,.726,.243,.31,.034,bookColors[index%8],-.13);
      w.box(x+.182,y-.032,.762,.126,.052,.003,'#dac9a3',-.13);
    }
    if(index%3===1){
      w.box(x+.51,y+.068,.221,.141,.38,.354,'#25242a',0,'paint');
      w.box(x+.58,y+.1,.25,.043,.268,.197,'#313238');
      for(const u of [-.1,.1])w.rod([x+.48,y,.68],[x+.56,y+u,.51],.015,'#17171c',4);
    }
  }
  const covers=[...bookColors,'#469392','#b94c45','#d9a148','#ede6ce','#4974a3','#bc8090'];
  const oak='#b67840',honey='#ce9359';
  function bookcase(w,x,y,width,d,i){
    const inset=width-.165,step=inset/20;
    w.shade(x,y,.01,width*1.38,d*1.87,.46);
    w.box(x,y,.02,width-.092,d,1.794,'#5c3927',0,'wood');
    for(let k=0;k<5;k++){
      const z=.097+k*.345;
      w.box(x,y,z-.041,width-.092,d+.046,.041,oak,0,'wood');
      for(let j=0;j<20;j++){
        const t=(i*73+k*17+j*29)%31;
        const a=x-inset/2+(j+.5)*step+(j<10?-.027:.027);
        w.box(a,y,z,step-.005,d+.018,.203+.0031*t,covers[t%covers.length]);
        if(t%3!==1)w.box(a,y+d/2+.01,z+.039,step*.83,.005,.031,'#e5e2ce');
      }
    }
    for(const s of [-1,0,1])w.box(x+s*(width-.046)/2,y,.02,.046,d+.051,1.8,oak,0,'wood');
    w.box(x,y,1.816,width+.044,d+.069,.057,honey,0,'wood');
    w.sign(x,y+d/2+.045,1.544,.57,.16,['日本文学','歴史','自然科学'][i],'#f2dfbb','#3a2417');
  }
  function paperbacks(w,x,y,width){
    // Two spinners share the third bookcase bay. The white end discs
    // surround radial paperback spines on five independently visible tiers.
    const white='#eeeade';
    for(const s of [-1,1]){
      const a=x+s*width/4;
      w.shade(a,y,.01,1.23,1.19,.42);
      w.rod([a,y,0],[a,y,.11],.26,iron,16,'metal');
      w.rod([a,y,.09],[a,y,1.69],.187,white,12,'paint');
      for(let i=0;i<=5;i++){
        const z=.1+i*.316;
        w.rod([a,y,z],[a,y,z+.038],.38,white,24,'paint');
        if(i===5)break;
        for(let j=0;j<16;j++){
          const angle=Math.PI*j/8,u=Math.cos(angle),v=Math.sin(angle);
          const t=(j*5+i*3+s+5)%covers.length;
          w.box(a+.275*u,y+.275*v,z+.038,.15,.078,.211+.016*(t%4),covers[t],angle,'paint');
          if(j%4===0){
            const divider=angle+Math.PI/16;
            w.box(a+.28*Math.cos(divider),y+.28*Math.sin(divider),z+.038,.179,.017,.273,white,divider,'metal');
          }
        }
      }
    }
  }
  function readingRoom(w){
    // Lockers, a wall bay and a front-facing new arrivals rack fit in
    // the wall reveal. Nothing extends into the route from the entrance.
    w.box(-3.76,.206,.043,1.91,.134,1.88,'#e0d5b8',0,'paint');
    for(let i=0;i<4;i++)for(let k=0;k<5;k++){
      const x=-4.43+i*.448,z=.119+k*.354;
      w.box(x,.283,z,.418,.037,.328,'#2d302c',0,'metal');
      w.box(x+.103,.305,z+.194,.139,.02,.045,'#d6cab2');
      w.box(x-.128,.316,z+.092,.028,.027,.096,iron);
    }
    bookcase(w,-1.33,.219,2.47,.139,2);
    for(const s of [-1,1])w.box(1.08+s*.77,.218,.019,.044,.134,1.62,iron,0,'metal');
    for(let i=0;i<3;i++){
      const z=.258+i*.432;
      w.box(1.08,.227,z,1.57,.18,.049,oak,0,'wood');
      for(let j=0;j<5;j++){
        const x=.48+j*.296;
        w.box(x,.221,z+.05,.235,.06,.318,covers[(i*5+j)%covers.length]);
        w.box(x,.255,z+.277,.174,.009,.036,'#ede6ce');
        w.box(x,.255,z+.13,.121,.009,.096,bookColors[(j+2*i)%8]);
      }
      w.rod([.322,.303,z+.124],[1.838,.303,z+.124],.012,iron);
    }
    w.sign(1.07,.277,1.682,.94,.22,'新 着 図 書','#2d5142','#fff6dc');
  }
  function readingTable(w,x,y,width,d){
    w.shade(x,y,.01,width*1.4,d*1.47,.36);
    w.box(x,y,.692,width,d*.593,.077,honey,0,'wood');
    for(const side of [-1,1]){
      w.box(x+side*width*.401,y,0,.078,d*.46,.692,wood,0,'wood');
      w.box(x,y+side*.315,.59,width-.09,.045,.115,oak,0,'wood');
      for(let j=-1;j<=1;j++){
        const a=x+j*width*tablePitch,b=y+side*tableSide;
        w.box(a,b,.415,.416,.293,.049,oak,0,'wood');
        w.box(a,b+side*.127,.455,.416,.052,.349,oak,0,'wood');
        for(const s of [-1,1])w.box(a+s*.16,b,.017,.031,.216,.4,iron,0,'metal');
      }
    }
    w.box(x,y,.774,.264,.35,.057,'#315657',-.16);
    w.box(x,y,.833,.286,.341,.038,'#b05436',-.069);
    for(const s of [-1,1]){
      const a=x+s*width*.298;
      w.box(a,y-s*.066,.773,.446,.315,.029,'#ece5d4',0,'paint');
      w.box(a,y-s*.066,.804,.009,.308,.005,'#766858');
      w.box(a+.269,y-s*.059,.781,.018,.252,.015,'#303d45',.18);
    }
  }
  const platform={left:-4.7,right:2.46,depth:1.34};
  function piano(w){
    const black='#1a191a';
    // Rounded tail towards the backcloth, keyboard facing the pupils.
    const rim=[[.261,1.128],[.261,.397],[.303,.346],[.64,.346],[.793,.377],
      [1.032,.536],[1.317,.618],[1.58,.657],[1.721,.733],[1.776,.852],[1.776,1.128]];
    w.poly(rim,1.272,'#252429','paint');
    for(const [i,a] of rim.entries()){
      const b=rim[(i+1)%rim.length];
      w.quad([...a,1.004],[...b,1.004],[...b,1.272],[...a,1.272],black,'paint');
      w.rod([...a,1.261],[...b,1.261],.012,'#575052',5,'metal');
    }
    for(const [x,y] of [[.365,1.033],[1.669,1.033],[.441,.485]]){
      w.box(x,y,.352,.079,.087,.66,black,0,'paint');
      w.box(x,y,.295,.102,.105,.059,'#a78041',0,'metal');
    }
    w.box(1.017,1.221,1,1.518,.22,.081,black);
    for(let i=0;i<28;i++){
      const x=.342+i*.05;
      w.box(x,1.226,1.081,.047,.182,.018,'#eee8d8');
      if(i%7!==2&&i%7!==6)w.box(x+.025,1.187,1.1,.027,.111,.025,black);
    }
    w.box(1.023,.978,.482,.159,.076,.532,black);
    for(const x of [.964,1.08])w.box(x,1.051,.457,.03,.141,.033,'#bb9552',0,'metal');
  }
  function stage(w){
    const {left,right,depth}=platform,width=right-left,x=(left+right)/2;
    const gold='#d7aa54',red='#631f2b';
    w.box(x,depth/2,0,width,depth,.254,wood,0,'wood');
    w.box(x,depth/2,.254,width,depth,.041,honey,0,'wood');
    for(let i=1;i<18;i++)w.box(left+width*i/18,depth-.007,.016,.013,.014,.22,'#65422b');
    // A concert curtain with alternating lit and shaded folds behind the
    // darker side drapes. A gold braid follows each scallop of the pelmet.
    function curtain(a,b,n,colors){
      const dx=(b-a)/n;
      for(let i=0;i<n;i++){
        const u=a+i*dx,y=.24+.046*(i%2);
        w.quad([u,y,.295],[u+dx,.526-y,.295],[u+dx,.526-y,3.01],[u,y,3.01],colors[i%colors.length]);
      }
    }
    curtain(left+.55,right-.55,64,['#c79349','#ddae63','#cf9f50','#e3b867']);
    for(const a of [left,right-.58])curtain(a,a+.58,8,[red,'#923440']);
    for(let k=0;k<5;k++){
      let prior;
      for(let j=0;j<=12;j++){
        const t=j/12,v=4*t*(1-t);
        const q=[left+width*(k+t)/5,.387+.068*v,2.742-.398*v];
        if(prior){
          w.quad(prior,q,[q[0],.37,3.04],[prior[0],.37,3.04],j%2?'#671b2d':'#772137');
          w.rod(prior,q,.022,gold,6,'metal');
        }
        prior=q;
      }
    }
    w.box(x,.363,3.022,width,.157,.074,'#561a29');
    w.sign(x,.317,1.986,2.85,.416,'城 北 学 園　 講 堂','#521e25','#f8dfad');
    const a=x-.466;
    w.box(a,.853,.295,1.03,.55,.99,'#9b5c31',0,'wood');
    w.box(a,.853,1.285,1.14,.635,.076,honey,0,'wood');
    w.box(a,1.134,.377,.867,.025,.816,'#7d4829',0,'wood');
    w.rod([a,1.15,.827],[a,1.179,.827],.201,gold,20,'metal');
    w.rod([a,1.18,.827],[a,1.189,.827],.166,'#452728',20);
    w.sign(a,1.194,.827,.272,.149,'城北','transparent','#f9df91');
    w.rod([a-.36,.89,1.36],[a-.21,.81,1.648],.014,iron,6,'metal');
    w.rod([a-.21,.81,1.648],[a-.156,.751,1.675],.028,'#242429',8);
    w.box(a+.067,.845,1.363,.4,.289,.019,'#ece1c9',-.075);
    piano(w);
  }
  function auditoriumRow(w,x,y,width){
    w.shade(x,y,.012,width*1.31,1.17,.52);
    for(let j=-2;j<3;j++){
      const a=x+j*seatPitch;
      w.box(a,y+seatInset,.37,.496,.41,.114,'#953e38');
      w.box(a,y+.327,.36,.497,.091,.591,'#6c2a29');
      w.box(a,y+.106,0,.102,.25,.38,iron);
      w.box(a,y+.372,.84,.436,.023,.047,'#823a34');
    }
    // A continuous pale writing board serves the five seats in each bank.
    w.box(x,y-.247,.712,width,.288,.058,'#dcb783',0,'wood');
    w.box(x,y-.126,.599,width-.054,.026,.117,'#b68655',0,'wood');
    for(const side of [-1,1])w.box(x+side*(width/2-.062),y-.25,0,.036,.219,.716,iron,0,'metal');
  }
  function furniture(w,id){
    const yard=id==='junior'||id==='senior';
    if(id==='library')readingRoom(w);
    if(yard){
      w.box(-3.91,.62,0,1.14,.85,1.93,'#a53e30',0,'metal');
      for(let i=0;i<3;i++){
        w.box(-3.91,1.054,1.074+.221*i,1.01,.025,.197,'#a5bdc1');
        for(let j=0;j<8;j++)w.box(-4.35+.122*j,1.083,1.1+.221*i,.08,.044,.132,bookColors[(j+3*i)%8]);
      }
      w.box(-3.95,1.061,.23,.751,.045,.218,'#171d22');
      w.sign(-3.92,1.064,.77,.94,.213,'自動販売機','#822d20','#ffffff');
    }
    if(id==='hall')stage(w);
    for(const [i,[u,v,s,t]] of shelves[id].entries()){
      const x=(u-480)/96,y=(v-148)/roomScale,width=s/96,d=t/roomScale;
      if(id==='library'){
        if(i<2)bookcase(w,x,y,width,d,i);
        else if(i===2)paperbacks(w,x,y,width);
        else readingTable(w,x,y,width,d);
      }else if(yard){
        if((id==='junior')===!i){
          w.box(x,y,0,width,d,.17,'#9f907e',0,'concrete');
          w.box(x,y,.17,width-.16,d-.16,.04,'#6d5e3c',0,'soil');
          w.tree(x,y,.21,5.77,i+5,true);
        }else{
          for(let j=0;j<5;j++)w.box(x,y-.25+j*.122,.49,width,.11,.045,wood,0,'wood');
          for(const a of [-1,1])w.box(x+a*width*.399,y,0,.123,.524,.5,iron);
        }
      }else auditoriumRow(w,x,y,width);
    }
  }
  function build(w,inside,preview=false){
    const id=inside.floor,open=id==='junior'||id==='senior';
    if(id==='classroom')return w.local(322/96,-depth,0,0,()=>{
      floor(w,false,id);
      classroom(w,inside,preview);
    });
    w.local(-322/96,0,0,0,()=>{
      floor(w,open,id);
      walls(w,open);
      if(shelves[id]){
        furniture(w,id);
        if(id==='library')w.sign(-.9,.104,2.42,3,.43,'図 書 館　　静 粛 に','#314535','#fff6d7');
      }else if(id==='pool'){
        w.box(0,4.38,.008,8,6.39,.025,'#459493',0,'tile');
        for(let j=-3;j<=3;j++){
          w.box(j*1.06,4.38,.04,.052,6.23,.009,'#22515b');
          if(j<3)w.box(j*1.06+.53,4.38,.045,.046,6.31,.025,j%2?'#d89537':'#faf4c0');
        }
        w.sign(0,.08,1.78,3,.54,'温 水 プ ー ル','#195367','#f5efe0');
      }else if(id==='infirmary'){
        for(const s of [-1,1])for(let i=0;i<3;i++){
          const x=s*4.41,y=1.4+i*2.7;
          w.box(x,y,.117,.88,1.93,.483,'#a4a497',0,'metal');
          w.box(x,y,.6,.928,1.94,.114,'#e6efe7');
          w.box(x,y-.661,.717,.538,.381,.126,'#fff8ee');
          w.box(x,y+.316,.724,.91,1.22,.064,'#a6c3bb');
        }
        w.sign(0,.085,1.79,2.1,.58,'＋ 保 健 室','#f5f2ea','#30684b');
      }else{
        if(id!=='kendoMatch')for(let i=0;i<10;i++)for(let j=0;j<5;j++){
          w.box(i-4.5,depth*(.5+j)/5,.006,.989,depth/5-.01,.03,(i===0||i===9||j===0||j===4)?'#408a77':'#d4c993',0,'grass');
        }
        w.sign(-.67,.1,1.64,3.14,.76,id==='kendoMatch'?'剣 道 場':'武 道 館','#202f48','#f0e6c5');
      }
    });
  }

  // Both flights meet at y=0. Steps, handrails and the feet share one rise.
  function stepPoint(value){
    const n=Math.round(value*20);
    return {x:0,y:value===0?0:-value*5.8-Math.sign(value)*.78,lift:n*.17};
  }
  function stairs(w,flight){
    w.box(0,0,-.15,4.48,1.6,.15,'#aea293',0,'concrete');
    for(const s of [-1,1]){
      const active=s===1?flight.up:flight.down;
      const end=stepPoint(s);
      if(active)for(let j=1;j<=20;j++){
        const a=stepPoint(s*j/20);
        w.box(0,a.y+s*.145,a.lift-.28,4.33,.29,.28,'#a9a498',0,'concrete');
        w.box(0,a.y+s*.145+.131,a.lift,.014+4.3,.051,.01,'#584c42',0,'metal');
      }
      if(active)w.box(0,end.y-s*.97,end.lift-.15,4.48,2,.15,'#9b988e',0,'concrete');
      else w.box(0,-s*1.07,-.2,4.46,.38,1.3,plaster,0,'concrete');
      for(const x of [-2.23,2.23]){
        if(!active)continue;
        for(let j=0;j<=20;j+=4){
          const u=stepPoint(s*j/20);
          const y=j?u.y:-s*.78;
          w.rod([x,y,u.lift-.15],[x,y,u.lift+.92],.036,iron);
        }
        w.rod([x,-s*.78,.92],[x,end.y,end.lift+.92],.057,'#805334',10,'wood');
        w.box(x+.125*Math.sign(x),-s*3.89,-3.6,.18,9,7.91,plaster,0,'concrete');
      }
    }
    const floor=flight.door.floor;
    w.sign(-2.071,-.144,1.5,1.12,.55,floor+' 階','#223e4e','#f6e6c4',Math.PI/2);
  }
  globalThis.JohokuRooms3D={build,stairs,stepPoint,visit};
})();
