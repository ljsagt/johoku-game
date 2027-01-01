// A 10 by 8.4 metre classroom bay. The passage doorway is local (0,0).
// The painted lesson is a separate close-up; only the playable seats go here.
(() => {
  'use strict';
  const H=JohokuHall,{roomDepth:depth,roomScale}=JohokuLocations3D;
  const wood='#865632',iron='#625f56',plaster='#d1c5ad',trim='#665341';
  const bookColors=['#c89847','#916c56','#445f6a','#914330','#32624b','#b8b4a1','#415077','#dbc899'];
  // One floor plan in walking coordinates, also used for the painted view.
  const layout={
    library:[[185,305,185,42,'books'],[480,305,188,42,'books'],[765,305,166,42,'racks'],
      [220,438,245,61,'table'],[662,438,230,61,'table']],
    hall:Array.from({length:4},(_,i)=>[252,650].map(x=>[x,272+i*66,270,40,'seats'])).flat(),
    junior:[[212,306,130,66,'tree'],[580,407,120,42,'bench']],
    senior:[[258,315,128,46,'bench'],[624,384,104,76,'tree']]
  };
  const tablePitch=.305,tableSide=.443,seatPitch=.557,seatInset=.096;
  function visit(id){
    const furniture=layout[id].map(([x,y,w,d,kind])=>{
      const chairs=[];
      if(kind==='table')for(const side of [-1,1])for(let j=-1;j<=1;j++)
        chairs.push({x:x+j*w*tablePitch,y:y+side*tableSide*roomScale,dir:-side*Math.PI/2});
      if(kind==='seats')for(let j=-2;j<=2;j++)
        chairs.push({x:x+j*seatPitch*96,y:y+seatInset*roomScale,dir:-Math.PI/2});
      return {x,y,w,d,kind,chairs};
    });
    const blocks=furniture.map(({x,y,w,d})=>({l:x-w/2-24,r:x+w/2+24,t:y-d/2-11,b:y+d/2+11}));
    const dais=id==='hall'?{l:480+platform.left*96,r:480+platform.right*96,b:148+platform.depth*roomScale}:null;
    if(dais)blocks.push({l:dais.l-24,r:dais.r+24,t:137,b:dais.b+11});
    const space=H.floorSpace(50,910,169,544,blocks);
    // The room's existing blocked furniture includes the chairs. Seat
    // bystanders there, leaving every route to the doors and shelves clear.
    const occupied=id==='library'?[[3,3],[3,2],[3,1],[4,3],[4,2]]:
      id==='hall'?[[0,1],[0,2],[1,3],[2,3],[3,0],[3,1],[4,2],[6,0],[7,4]]:[];
    const seated=occupied.map(([i,j])=>furniture[i].chairs[j]);
    const actor={...H.serviceEntry.start,phase:0,moving:false};
    return Object.assign(H.walker(actor,space,245),{
      label:id==='hall'?'講堂':H.services[id].label,
      floor:id,desks:[],seated,furniture,dais,service:id,entry:H.serviceEntry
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
      const colors=id==='kendoMatch'?['#88715e','#806c5a','#79614e','#847061','#796554','#847158','#88725b']:
        id==='basketMatch'?['#dda964','#d49a5d','#cb924e','#d6a466','#c58c49','#d69754','#dca661']:
        ['#b98351','#b57c4a','#b87f4f','#b6824c','#aa7646','#b07a4b','#bc8451'];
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
  // Desks face the right-hand teaching wall. The left-hand sliding door
  // still opens onto the same hall, now at the rear of the classroom.
  function classroom(w,inside,preview){
    const frame='#ded9cc',rail='#b8b7aa',base='#987658';
    const lab=inside.label==='第1化学室';
    // At the west corridor the camera looks along the threshold. Set
    // the board partition back by the depth of its projected edge.
    const side=preview==='side',length=side?depth-.78:depth;
    w.box(4.99,length/2,0,.13,length,3.15,'#e7e2d3',0,'stucco');
    w.box(4.902,depth/2,0,.053,depth,.86,base,0,'wood');
    w.box(4.856,depth/2,.825,.064,depth,.061,trim,0,'wood');
    w.local(5,depth-3.6,0,Math.PI/2,()=>board(w,inside));
    w.box(-4.97,depth/2,0,.135,depth,.73,base,0,'wood');
    w.box(-4.97,depth/2,.73,.174,depth,.06,trim,0,'wood');
    w.box(0,0,0,10,.14,.86,'#d4ccaf',0,'stucco');
    w.box(0,.031,.827,10,.224,.069,frame,0,'metal');
    w.box(0,.018,2.766,10,.17,.392,'#b8b7ab',0,'concrete');
    for(let i=0;i<6;i++){
      const pane=10/6,x=(i-2.5)*pane;
      w.box(x,.01,.89,pane-.025,.044,1.88,i%3===2?'#cae1ed':'#b8d3de',0,'glass');
      for(const z of [.904,2.12,2.713])w.box(x,.064,z,pane,.077,.041,rail,0,'metal');
      for(const u of [x-pane/2,x])w.box(u,.065,.86,.047,.096,1.91,frame,0,'metal');
      w.box(x+.06,.13,1.54,.031,.037,.135,iron);
      if(i===0||!lab&&i%2===0){
        const start=x-pane/2;
        w.box(start+.02,.046,0,.172,.26,3.12,'#c3bfb1',0,'concrete');
        for(let j=0;j<7;j++){
          const dx=start+.126+j*.059;
          w.box(dx,.181+.061*(j%2),.887,.077,.084,1.964,j%2?'#e3ca91':'#fff0c4');
        }
        w.box(start+.304,.26,.953,.454,.065,.046,'#e6d198');
      }
    }
    w.box(0,.219,2.832,10,.075,.063,rail,0,'metal');
    if(inside.label.endsWith('美術室'))studioWindow(w);
    if(lab)labWindow(w);
    for(const [x,width] of [[-4.55,.9],[1.2,7.6]]){
      w.box(x,depth,0,width,.135,.714,'#b7b2a2',0,'stucco');
      w.box(x,depth,.68,width,.155,.056,trim,0,'wood');
      if(!preview||side)continue;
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
    for(const x of [-4.1,-2.6])w.box(x,depth,0,.07,.193,preview&&!side?3.13:.83,frame,0,'metal');
    if(preview&&!side){
      w.box(-3.35,depth,2.48,1.45,.051,.51,'#9aaeb4',0,'glass');
      w.box(-3.35,depth,3,1.58,.12,.13,frame,0,'metal');
      w.box(-3.35,depth,2.392,1.54,.161,.09,frame,0,'metal');
      w.box(-2.126,depth+.093,.016,.84,.074,2.36,'#e5decb',0,'paint');
      w.box(-2.126,depth+.14,1.188,.58,.043,.858,'#8e8d86',0,'metal');
      w.box(-2.126,depth+.166,1.218,.512,.012,.794,'#9da6a5',0,'glass');
      w.box(-2.49,depth+.147,.874,.045,.038,.188,'#464946');
    }
    for(const [i,d] of inside.desks.entries()){
      w.local((d.x-480+27)/96,(d.y-148)/roomScale,0,Math.PI/2,()=>desk(w,d,i));
    }
  }
  function studioWindow(w){
    // The front edge of the sill is y=.44 in the walking layout. Keep
    // the sketching materials behind that line, even in corridor previews.
    for(const x of [-3.27,3.27]){
      w.box(x,.25,0,1.96,.33,.866,wood,0,'wood');
      w.box(x,.25,.866,2.01,.37,.049,'#c0905e',0,'wood');
      for(let i=0;i<2;i++)for(let j=0;j<5;j++){
        const u=x-.477+i*.955,z=.063+.156*j;
        w.box(u,.417,z,.931,.018,.142,'#b88250',0,'wood');
        w.box(u,.433,z+.068,.18,.012,.027,'#513526');
      }
      // Plaster head, shoulders, separate curls and the plinth.
      const u=x-.37,white='#f6efda';
      w.box(u,.28,.916,.5,.294,.074,'#d4c9ae');
      w.rod([u,.268,.99],[u+.035,.277,1.4],.106,white);
      w.oval(u,.273,1.124,.31,.136,.143,white);
      w.oval(u+.04,.282,1.453,.172,.138,.234,white);
      if(x>0)w.oval(u+.04,.331,1.306,.133,.092,.146,'#e4d7bf');
      for(const s of [-1,1])w.oval(u+.04+s*.059,.401,1.483,.031,.015,.011,'#bbac98');
      w.oval(u+.04,.409,1.43,.027,.029,.056,'#ede1c9');
      for(let j=0;j<5;j++){
        const a=j*.86-.22;
        w.oval(u+.032+.134*Math.cos(a),.25,1.504+.14*Math.sin(a),.089,.126,.092,'#e1d6bc');
      }
      for(let i=0;i<6;i++)w.box(x+.58,.257,.917+.043*i,.36,.27,.042,bookColors[i],.04*i);
      w.rod([x+.176,.29,.916],[x+.176,.29,1.14],.108,'#42808a',10);
      for(let i=-2;i<=2;i++){
        const a=x+.176+i*.064,z=1.44-(i*i%3)*.08;
        w.rod([x+.176,.28,1.07],[a,.3,z],.014,'#bd8146',5);
        w.rod([a,.3,z],[a+i*.008,.3,z+.091],.023,i%2?'#68321d':'#254666',5);
      }
    }
    const sketch=globalThis.JohokuRooms?.xavierSketch();
    for(const x of [-1.47,1.47]){
      for(const s of [-1,1])w.rod([x+s*.48,.388,.022],[x+s*.106,.211,1.859],.049,wood,5,'wood');
      w.box(x,.212,.31,.066,.067,2.15,'#966139',0,'wood');
      w.box(x,.301,.716,.98,.074,1.61,'#754329',0,'wood');
      w.box(x,.343,.751,.92,.026,1.54,'#f7ebca');
      w.box(x,.355,.68,1.172,.162,.067,'#b5834a',0,'wood');
      w.box(x,.37,2.24,.172,.027,.108,iron,0,'metal');
      if(x<0&&sketch&&!(globalThis.location?.protocol==='file:'&&sketch.image.src.startsWith('file:'))){
        w.sign(x,.363,1.52,.84,1.45,sketch);
      }else{
        // The class has painted the sky for the festival. The moon is missing.
        w.box(x,.362,.79,.845,.012,1.45,'#213964');
        for(let i=0;i<17;i++){
          w.box(x+(i*31%79-39)*.01,.37,1.13+(i*i%29)*.037,.02,.007,.021,'#fbdd87');
        }
        for(let i=0;i<8;i++){
          const u=x+(i-3.5)*.105,h=.12+((i+2)**2%9)*.026;
          w.box(u,.37,.793,.105,.008,h,'#101c37');
          w.box(u,.377,.724+h,.029,.006,.042,'#ffd484');
        }
      }
    }
  }
  function labWindow(w){
    const chrome='#babdb4';
    for(const x of [-3.18,3.18]){
      w.box(x,.259,.012,2.226,.217,2.156,wood,0,'wood');
      w.box(x,.37,.586,2.11,.022,1.514,'#405355',0,'glass');
      for(let j=0;j<3;j++){
        const z=.599+j*.504;
        w.box(x,.382,z,2.138,.114,.042,'#a37652',0,'wood');
        for(let i=0;i<8;i++){
          const u=x+(i-3.5)*.257,h=.205+(i*7+j*5)%4*.029;
          const color=(i+j)%3?'#8a491d':'#99bdc6';
          w.box(u,.399,z+.044,.149,.044,h,color);
          w.box(u,.404,z+h+.043,.079,.036,.069,'#262e33');
          w.box(u,.424,z+.103,.139,.007,.101,'#ede0bd');
          w.box(u,.428,z+.142,.058,.005,.017,'#624b3c');
        }
      }
      w.box(x,.412,.591,.052,.044,1.51,'#bd9360',0,'wood');
      for(const s of [-1,1]){
        w.box(x+s*.095,.425,1.29,.032,.024,.22,chrome,0,'metal');
        w.box(x+s*.532,.369,.07,1.032,.051,.492,'#ab7852',0,'wood');
      }
    }
    w.box(0,.235,.012,3.687,.363,.794,'#696353');
    w.box(0,.235,.802,3.711,.394,.087,'#253238');
    for(let i=0;i<6;i++)w.box((i-2.5)*.607,.417,.051,.588,.032,.738,'#c7bfa3');
    for(const x of [-1.204,0,1.204]){
      w.box(x,.265,.893,.759,.263,.014,chrome,0,'metal');
      w.box(x,.265,.908,.669,.195,.008,'#3b4949');
      w.rod([x-.363,.212,.893],[x-.363,.212,1.242],.026,chrome,8,'metal');
      w.rod([x-.363,.212,1.239],[x-.128,.249,1.239],.026,chrome,8,'metal');
      w.rod([x-.128,.249,1.239],[x-.128,.249,1.156],.026,chrome,8,'metal');
      w.box(x-.363,.212,1.096,.156,.055,.027,'#b5543a');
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
    w.box(-.45,.088,.9,5.91,.14,1.59,'#93633e',0,'wood');
    w.box(-.45,.165,.949,5.76,.03,1.48,'#38605a',0,'paint');
    w.box(-.45,.188,.9,5.98,.146,.066,wood,0,'wood');
    for(let i=0;i<5;i++)w.box(-2.87+i*.15,.21,.972,.11,.029,.024,['#ece7df','#eed7a3','#faa1a1'][i%3]);
    w.box(1.23,.213,.97,.28,.11,.078,'#2a3449');
    w.box(1.23,.213,1.048,.24,.094,.031,'#bb8754');
    const studio=label.endsWith('美術室'),lab=label==='第1化学室';
    w.sign(-.44,.19,1.97,3.44,.44,label+(lab?'　実験ノート':studio?'　J北祭の看板':'　学級日誌'),'transparent','#ebe7cb');
    w.sign(-.44,.19,1.4,3.9,.31,lab?'角砂糖の観察　糖結注意':studio?'夜空に金の月を':label==='高2C組'?'倫理　ないことの証明':label==='中3F組'?'化学　酸とアルカリ':'着 実　　　勤 勉　　　自 主','transparent','#e8d9a6');
    if(!studio&&!lab)w.sign(1.85,.19,1.34,.96,.22,'日直 '+H.duty(label),'transparent','#eeeeea');
    // Chalk left from class. Younger forms have a number line, and
    // older classes have a straight line on a coordinate plane.
    const chalk=(x,y,u,v)=>w.rod([x,.197,y],[u,.197,v],.009,'#edf1de',4);
    if(lab){
      for(const [x,z] of [[-3.085,1.544],[-2.904,1.704]]){
        chalk(x,z,x+.453,z);chalk(x+.453,z,x+.453,z+.453);
        chalk(x+.453,z+.453,x,z+.453);chalk(x,z+.453,x,z);
      }
      for(const x of [-3.085,-2.632])for(const z of [1.544,1.997])chalk(x,z,x+.181,z+.16);
    }else if(studio){
      w.rod([-2.72,.188,1.73],[-2.72,.202,1.73],.304,'#fce09a',24);
      w.rod([-2.59,.206,1.828],[-2.59,.219,1.828],.276,'#38605a',24);
    }else{
      chalk(-3.17,1.93,-2.27,1.93);
      for(let i=-2;i<=2;i++)chalk(-2.72+i*.166,1.892,-2.72+i*.166,1.969);
      if(H.room(label)?.year>=2){
        chalk(-2.72,1.58,-2.72,2.31);
        chalk(-3.003,1.62,-2.387,2.301);
      }
    }
    // Narrow white board light and the metal suspension, kept tight to
    // the wall to leave the approach to the chalk tray unobstructed.
    for(const x of [-1.96,.93])w.box(x,.381,2.882,.027,.026,.25,'#a8aaa6',0,'metal');
    w.box(-.52,.367,2.866,3.84,.15,.058,'#b7b6aa',0,'metal');
    w.box(-.52,.426,2.829,3.73,.077,.039,'#fffee9');
    faceClock(w,-2.84,.108,2.825);
    w.box(2.24,.169,2.614,.355,.187,.381,'#897f72',0,'metal');
    w.rod([2.24,.26,2.805],[2.24,.285,2.805],.132,'#50483f',14);
    for(let j=0;j<5;j++)w.box(2.24,.289,2.714+j*.043,.232,.01,.012,'#9f9789');
    w.box(-.52,.109,2.648,.95,.056,.29,'#66472b',0,'wood');
    w.sign(-.52,.143,2.792,.85,.218,'J 北 学 園','#efdfb9','#433829');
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
    w.box(-1.73,.2,.82,1.3,.36,.08,lab?'#293c3c':'#9f7348',0,'wood');
    if(lab){
      // Demonstration tray directly in front of the chalk cube.
      w.box(-1.73,.25,.901,.826,.253,.034,'#e6a440',0,'metal');
      w.box(-1.73,.25,.936,.771,.207,.008,'#765124');
      for(let i=0;i<4;i++)w.box(-1.73+(i-1.5)*.185,.25,.945,.135,.135,.135,'#fffdeb',.1*i);
      w.sign(-1.73,.369,.659,.86,.214,'角砂糖','#86522e','#fff2bd');
    }else w.box(-1.58,.22,.905,.29,.18,.025,'#e8e2cc',.12);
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
    w.box(x,y,.65,1.02,.52,.071,d.lab?'#263737':finish,0,d.lab?'paint':'wood');
    w.box(x,y-.246,.706,1,.016,.018,'#744832');
    w.box(x,y+.402,.431,.482,.39,.042,finish,0,'wood');
    w.box(x,y+.56,.67,.482,.042,.164,finish,0,'wood');
    w.box(x,y+.553,.834,.496,.043,.033,steel,0,'metal');
    w.box(x,y+.585,.725,.124,.009,.065,'#f2ecd9');
    w.box(x,y+.261,.675,1.004,.006,.013,'#8c5a29');
    if(d.lab){
      if(d.tile%2){
        w.box(-.206,0,.725,.466,.317,.018,steel,0,'metal');
        w.box(-.206,0,.744,.408,.266,.007,'#172a32');
        w.rod([-.44,-.122,.725],[-.44,-.122,1.001],.017,steel,6);
        w.rod([-.44,-.122,1.001],[-.298,0,1.001],.017,steel,6);
        w.rod([-.298,0,1.001],[-.298,0,.937],.017,steel,6);
        w.box(-.44,-.122,.863,.094,.043,.024,index%2?'#4381a8':'#ad4430');
      }else{
        w.box(-.183,0,.725,.39,.305,.017,'#f3e9cd');
        for(let i=0;i<6;i++)w.box(-.21,-.094+.035*i,.744,.248,.008,.003,'#927e59');
        w.box(-.034,.048,.745,.011,.26,.013,'#364d80',.17);
      }
      for(const z of [.724,.836])w.box(.263,-.047,z,.404,.135,.02,'#c89455',0,'wood');
      for(const u of [.076,.45])w.box(u,-.047,.744,.02,.115,.092,'#aa743d',0,'wood');
      for(let i=0;i<4;i++){
        const u=.263+(i-1.5)*.091;
        w.rod([u,-.047,.744],[u,-.047,.878],.028,['#3884b0','#4ba68e','#e89e2a','#bb5782'][i],6);
        w.rod([u,-.047,.878],[u,-.047,.996],.027,'#c1e5ec',6,'glass');
      }
    }else if(d.studio){
      w.box(-.105,0,.726,.468,.339,.011,'#fff5d6');
      const sky=['#678899','#293c6a','#e2a077','#535788'][d.tile%4],hill=d.tile%2?'#18213c':'#36544b';
      w.box(-.105,0,.739,.413,.291,.002,sky);
      if(d.tile%4!==1){
        const sun=index%3?-.219:-.036;
        w.rod([sun,-.054,.742],[sun,-.054,.745],.043,d.tile%2?'#f3c955':'#ffe4c1',10);
      }
      w.tri([-.31,.145,.744],[0,.145,.744],[-.175,.047,.744],hill);
      w.tri([-.21,.145,.746],[.1,.145,.746],[-.035,-.012,.746],hill);
      w.box(.238,.012,.724,.136,.367,.031,'#29333f');
      for(const [j,c] of ['#c63b37','#ef8731','#f5d570','#4b9871','#5375ac','#f9e8ca'].entries()){
        w.box(.238,-.133+j*.058,.756,.099,.043,.006,c);
      }
      w.box(.014,.083,.748,.276,.018,.016,'#b78b5a',-.4+index%3*.31,'wood');
      if(index%3===2){
        w.rod([-.414,.139,.723],[-.414,.139,.856],.069,'#617f90',8,'metal');
        for(const s of [-1,1])w.rod([-.412,.139,.799],[-.412+s*.076,.139,1.054],.012,wood,4);
      }
    }else if(d.tile>=4||index%3===1){
      w.box(x-.093,y,.726,.405,.26,.025,'#ece4d1',.08);
      w.box(x-.093,y,.749,.005,.258,.003,'#888070',.08);
      for(let i=0;i<4;i++)w.box(x-.182,y-.095+i*.032,.754,.127,.004,.002,'#938675',.08);
      w.box(x+.24,y-.125,.725,.218,.091,.064,bookColors[index%8],-.08);
      w.box(x-.173,y+.092,.762,.163,.012,.013,'#2c3952',-.18);
      w.box(x-.253,y+.107,.762,.024,.013,.013,steel,-.18,'metal');
    }else if(index%2===0){
      w.box(x+.18,y+.02,.726,.243,.31,.034,bookColors[index%8],-.13);
      w.box(x+.182,y-.032,.762,.126,.052,.003,'#dac9a3',-.13);
    }
    if(!d.studio&&!d.lab&&index%5===2){
      w.rod([.39,.14,.723],[.39,.14,.94],.052,'#eae6d7',8,'metal');
      w.rod([.39,.14,.94],[.39,.14,.994],.055,index===7?'#383e56':'#9aa69b',8,'metal');
    }
    if(index%3===1||index%5===2){
      w.box(x+.51,y+.068,.221,.141,.38,.354,'#25242a',0,'paint');
      w.box(x+.58,y+.1,.25,.043,.268,.197,'#313238');
      w.box(x+.595,y+.1,.449,.014,.246,.017,'#4b505b');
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
    w.sign(x,.317,1.986,2.85,.416,'J 北 学 園　 講 堂','#521e25','#f8dfad');
    const a=x-.466;
    w.box(a,.853,.295,1.03,.55,.99,'#9b5c31',0,'wood');
    w.box(a,.853,1.285,1.14,.635,.076,honey,0,'wood');
    w.box(a,1.134,.377,.867,.025,.816,'#7d4829',0,'wood');
    w.rod([a,1.15,.827],[a,1.179,.827],.201,gold,20,'metal');
    w.rod([a,1.18,.827],[a,1.189,.827],.166,'#452728',20);
    w.sign(a,1.194,.827,.272,.149,'J北','transparent','#f9df91');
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
    for(const [i,[u,v,s,t,kind]] of layout[id].entries()){
      const x=(u-480)/96,y=(v-148)/roomScale,width=s/96,d=t/roomScale;
      if(kind==='books')bookcase(w,x,y,width,d,i);
      else if(kind==='racks')paperbacks(w,x,y,width);
      else if(kind==='table')readingTable(w,x,y,width,d);
      else if(kind==='tree'){
        w.box(x,y,0,width,d,.17,'#9f907e',0,'concrete');
        w.box(x,y,.17,width-.16,d-.16,.04,'#6d5e3c',0,'soil');
        w.tree(x,y,.21,5.77,i+5,true);
      }else if(kind==='bench'){
        for(let j=0;j<5;j++)w.box(x,y-.25+j*.122,.49,width,.11,.045,wood,0,'wood');
        for(const a of [-1,1])w.box(x+a*width*.399,y,0,.123,.524,.5,iron);
      }else auditoriumRow(w,x,y,width);
    }
  }
  function judoHall(w){
    const cedar='#83452b',dark='#4c2c20',ivory='#e8e3d6';
    w.box(0,depth/2,-.18,10,depth,.18,'#514434');
    for(let i=0;i<10;i++)for(let j=0;j<5;j++){
      const outer=i===0||i===9||j===0||j===4;
      w.box(i-4.5,depth*(j+.5)/5,0,.993,depth/5-.007,.018,outer?'#228e84':'#eed7a1',0,'carpet');
    }
    // Leave the two walls nearest the camera low, even during the story battle.
    w.box(0,depth,0,10,.12,.57,cedar,0,'wood');
    w.box(0,depth,.57,10,.16,.048,dark,0,'wood');
    w.box(5,depth/2,0,.12,depth,.57,cedar,0,'wood');
    w.box(5,depth/2,.57,.16,depth,.048,dark,0,'wood');
    // Long sliding windows above the ventilated skirting on the left.
    w.box(-5,depth/2,0,.15,depth,1.27,cedar,0,'wood');
    w.box(-4.91,depth/2,.075,.03,depth,.365,'#a5a6a1');
    for(let i=0;i<70;i++)w.box(-4.89,(i+.5)*depth/70,.06,.018,.045,.4,dark);
    w.box(-5,depth/2,2.86,.15,depth,.46,ivory,0,'stucco');
    for(const z of [1.24,1.94,2.82])w.box(-4.97,depth/2,z,.16,depth,.052,'#7e7e77',0,'metal');
    for(let i=0;i<6;i++){
      const y=i*depth/6;
      w.box(-5,y+.7,1.27,.034,1.38,1.56,'#c1d4e0',0,'glass');
      for(const s of [0,.7])w.box(-4.97,y+s,1.25,.115,.049,1.61,'#8b8d83',0,'metal');
      if(i%2===0){
        w.box(-4.92,y,0,.19,.115,3.29,dark,0,'wood');
        for(let k=0;k<5;k++)w.box(-4.82+.04*(k%2),y+.099+k*.052,1.28,.087,.065,1.57,k%2?'#d3c39b':'#f4e9d4');
        w.box(-4.78,y+.21,1.87,.113,.272,.068,'#ac8f59');
      }
    }
    // Stacked pads hug the window wall, outside the combat area.
    for(let i=0;i<5;i++){
      w.box(-4.677,.996,.021+i*.091,.409,1.654,.087,i%2?'#295885':'#2d6496',0,'carpet');
    }
    // Boarded end wall, with the same doorway as the other rooms.
    for(const [x,width] of [[-1.2,7.6],[4.55,.9]]){
      w.box(x,0,0,width,.14,2.46,cedar,0,'wood');
      for(let i=1;i<6;i++)w.box(x,.072,i*.41,width,.01,.014,'#63341f');
    }
    w.box(0,0,2.46,10,.14,.86,ivory,0,'stucco');
    w.box(0,.064,2.4,10,.11,.069,dark,0,'wood');
    w.box(0,.116,3.218,10,.372,.108,'#b8b9af',0,'metal');
    for(let i=0;i<10;i++)w.box(i-4.5,.229,3.159,.044,.432,.17,ivory,0,'metal');
    // The open doorway looks into a dim wooden vestibule.
    w.box(3.35,-.48,0,1.53,.97,.012,'#797971');
    w.box(3.35,-.96,0,1.53,.07,2.51,'#493229',0,'wood');
    for(const x of [2.61,4.09])w.box(x,-.48,0,.06,.964,2.45,'#73422d',0,'wood');
    for(const x of [2.61,4.09])w.box(x,0,0,.085,.2,2.42,dark,0,'wood');
    w.box(3.35,0,.005,1.48,.2,.021,'#bfb4a1',0,'metal');
    w.sign(3.35,.123,2.68,.63,.224,'非常口','#258258','#ffffff');
    // Kamidana, evergreen branches and a straw rope with paper streamers.
    w.local(-1.06,.08,2.17,0,()=>{
      w.box(0,.19,0,1.95,.446,.073,dark,0,'wood');
      w.box(0,.14,.073,.72,.21,.432,'#a06b3d',0,'wood');
      w.box(0,.251,.105,.365,.02,.339,dark);
      w.box(0,.14,.505,.95,.317,.071,dark,0,'wood');
      for(const s of [-1,1]){
        w.box(s*.83,.081,.071,.068,.095,.86,dark,0,'wood');
        w.box(s*.55,.212,.073,.113,.114,.213,ivory);
        for(let j=-1;j<=1;j++)w.oval(s*.55+j*.085,.21,.408-.065*j*j,.079,.07,.161,'#38512c','leaf');
        w.rod([s*.86,.27,.933],[0,.27,.832],.022,'#d0a35c',6);
      }
      w.box(0,.105,.954,1.97,.22,.126,dark,0,'wood');
      for(let i=-2;i<=2;i++)w.box(i*.317,.271,.673+.021*i*i,.061,.022,.176,'#fffbeb');
    });
    w.box(-1.06,.091,1.17,2.03,.079,.731,dark,0,'wood');
    w.sign(-1.06,.134,1.535,1.915,.621,'柔 道 場','#d6a568','#38271d');
    // Rows of name tags and the green practice noticeboard below them.
    w.box(1.27,.089,1.505,2.45,.058,1.51,dark,0,'wood');
    for(const z of [1.58,2.316])for(let i=0;i<19;i++){
      const x=.154+i*.124;
      w.quad([x-.053,.131,z],[x+.053,.131,z],[x+.053,.131,z+.63],[x-.053,.131,z+.63],i%3?'#f3e6d1':'#e5d6bd');
      for(let k=0;k<3+i%3;k++){
        const h=z+.506-k*.101;
        w.quad([x-.021,.135,h],[x+.021,.135,h],[x+.021,.135,h+.061],[x-.021,.135,h+.061],'#604e44');
      }
    }
    w.box(1.051,.093,.565,2.03,.051,.821,'#275248');
    for(let i=0;i<6;i++){
      const z=.745+(i%3)*.066,x=.259+i*.31;
      w.box(x,.132,z,.286,.019,.429,['#eae7d9','#b9cfd5','#f5eace'][i%3]);
      w.box(x,.145,z+.315,.219,.01,.042,i%2?'#616776':'#985141');
    }
    w.sign(-3.54,.082,2.754,1.679,.398,'精 力 善 用','#433227','#edcf96');
    w.box(-3.619,.084,.211,.945,.057,1.915,dark,0,'wood');
    w.box(-3.619,.117,.256,.861,.025,1.826,'#b7c5c4',0,'glass');
    w.box(-3.619,.132,.256,.861,.014,.254,'#46857b');
    w.box(-3.619,.132,1.304,.861,.014,.394,'#d6dfd7',0,'glass');
    w.shade(-4.69,1.011,.018,1.11,3.075,.66);
    w.shade(0,.06,.018,16,1.17,.48);
    w.shade(-4.91,depth/2,.018,1.38,14,.52);
  }
  // These rooms share the service threshold and leave the entire combat floor
  // clear. Fixtures stay against the rear wall or hang above head height.
  function sportsWalls(w,finish,color,height){
    const tile=finish==='tile',edge=tile?'#819495':'#564133';
    for(const [x,width] of [[-1.2,7.6],[4.55,.9]]){
      w.box(x,0,0,width,.14,height,color,0,finish);
      w.box(x,.083,.01,width,.056,.14,edge);
    }
    w.box(3.35,0,2.42,1.49,.14,height-2.42,color,0,finish);
    for(const x of [2.61,4.09])w.box(x,0,0,.09,.18,2.47,edge);
    w.box(3.35,.01,2.42,1.56,.18,.096,edge);
    w.box(3.35,0,.009,1.47,.23,.024,'#bfb4a1',0,'metal');
    w.box(0,depth,0,10,.13,.55,color,0,finish);
    w.box(0,depth,.55,10,.16,.057,edge);
    w.box(5,depth/2,0,.13,depth,.55,color,0,finish);
    w.box(5,depth/2,.55,.16,depth,.057,edge);
    w.shade(0,.06,.01,14,1.14,.55);
    w.shade(-4.9,depth/2,.01,1.16,13,.55);
  }
  function kendoHall(w){
    const cedar='#875137',white='#e9e6d4';
    sportsWalls(w,'wood',cedar,3.6);
    // Ventilated wooden slats below the high windows.
    w.box(-5,depth/2,0,.14,depth,1.08,'#563526',0,'wood');
    for(let i=0;i<83;i++)w.box(-4.894,i*.101,0,.067,.041,.71,cedar,0,'wood');
    for(let i=0;i<6;i++){
      const y=i*depth/6;
      w.box(-5,y+.7,1.08,.061,1.37,1.69,'#bed3db',0,'glass');
      w.box(-5,y,1.08,.14,.06,1.74,'#674937');
      w.box(-5,y+.7,1.08,.14,.04,1.74,'#8d918d');
    }
    w.box(-5,depth/2,2.77,.14,depth,.79,'#d4cfc5',0,'stucco');
    for(const z of [1.07,2.2,2.78])w.box(-5,depth/2,z,.18,depth,.05,'#71513b');
    for(const z of [.94,1.92,2.68])w.box(-1.2,.084,z,7.53,.037,.018,'#533728');
    w.box(0,.07,3.36,10,.43,.25,'#d6d6cc');
    for(let i=-6;i<=6;i++)w.box(i*.77,.07,3.235,.082,.61,.131,'#eaebe2');
    w.box(-1.12,.111,2.572,2,.087,.48,'#32241e');
    w.sign(-1.12,.158,2.807,1.91,.407,'剣 道 場','#e4d2a6','#281e1a');
    // The indigo practice banner hangs loose below its rod.
    w.box(-1.12,.151,2.41,3.22,.085,.055,'#dbb472',0,'wood');
    w.box(-1.12,.137,.36,3,.04,2.06,'#203976');
    w.sign(-1.12,.165,1.56,2.89,1.06,'闘　魂','transparent','#fffdf2');
    w.sign(-1.12,.165,.731,2.59,.31,'J北学園剣道部','transparent','#fffdf2');
    w.box(3.35,-.48,0,1.52,.97,.012,'#797971');
    w.box(3.35,-.96,0,1.53,.07,2.51,'#524036',0,'wood');
    for(const x of [2.61,4.09])w.box(x,-.48,0,.06,.964,2.45,trim,0,'wood');
    for(const x of [-3.79,1.41]){
      w.box(x,.1,1.14,1.41,.05,1.19,'#5b3721');
      for(let i=0;i<11;i++){
        const u=x+(i-5)*.119;
        w.box(u,.13,1.2,.106,.024,1.06,'#e2d2b7');
        for(let j=0;j<6;j++)w.box(u,.148,2.1-j*.133,.045,.012,.07,'#524338');
      }
    }
    faceClock(w,1.37,.125,2.75);
    for(const z of [.13,.74])w.box(1.28,.14,z,1.66,.185,.068,trim,0,'wood');
    for(let i=0;i<7;i++){
      const x=.6+i*.23;
      w.rod([x,.204,.136],[x+.035,.16,1.314],.024,'#dfb16a',7,'wood');
      w.rod([x,.206,.133],[x+.009,.195,.46],.029,white,7);
      w.rod([x,.173,.448],[x,.172,.476],.067,'#743f1f',10);
    }
    for(const s of [-1,1]){
      w.box(s*3.2,4.2,.01,.038,6.4,.003,white,0,'paint');
      w.box(0,4.2+s*3.2,.01,6.44,.038,.003,white,0,'paint');
      w.box(s*1.09,4.2,.01,.04,.79,.003,white,0,'paint');
      w.box(0,4.2,.011,.46,.038,.003,white,s*Math.PI/4,'paint');
    }
  }
  function basketballHall(w){
    const yellow='#eca62d',paint='#9d222a',steel='#555d5b',cream='#efede1',oak='#98633e';
    sportsWalls(w,'wood',oak,4.25);
    w.box(-5,depth/2,0,.13,depth,4.25,oak,0,'wood');
    // The daylight slots and folded blackout curtains run round a gallery.
    for(const side of [false,true]){
      const span=side?depth:10;
      w.local(-5,side?depth:0,0,side?-Math.PI/2:0,()=>{
        for(let i=0;i<4;i++){
          const u=(i+.5)*span/4,width=span/4-.24;
          w.box(u,.082,2.64,width,.05,1.18,'#95abb2',0,'glass');
          w.box(u,.137,2.58,width,.062,.98,'#17222c');
          for(let n=-5;n<=5;n++)w.box(u+width*n/11,.18,2.58,width*.035,.045,.98,'#212d35');
          w.box(u,.12,3.52,.048,.091,.31,steel);
          w.box(u,.13,3.61,width,.074,.048,steel);
        }
        for(const z of [2.48,2.84])w.box(span/2,.218,z,span,.057,.047,'#b5b8b3',0,'metal');
        for(let i=0;i<25;i++)w.box((i+.5)*span/25,.218,2.48,.022,.045,.36,steel);
        // Only the edge of the roof survives the overhead cut.
        for(const z of [4.04,4.56])w.box(span/2,.15,z,span,.121,.097,yellow,0,'metal');
        for(let i=0;i<16;i++){
          const a=i*span/16,b=(i+1)*span/16;
          w.rod([a,.15,i%2?4.56:4.04],[b,.15,i%2?4.04:4.56],.038,yellow,5,'metal');
          if(i%4===1){
            w.box(a,.36,4.034,.124,.91,.137,yellow,0,'metal');
            w.box(a,.687,3.913,.337,.337,.137,steel);
            w.box(a,.687,4.051,.364,.361,.052,'#fff9e7');
          }
        }
      });
    }
    for(const x of [-3.58,.134]){
      w.box(x,.103,.53,2.08,.045,.833,'#695141');
      w.box(x,.131,.589,1.956,.035,.703,'#282927');
      for(let i=-5;i<=5;i++)w.box(x+.171*i,.16,.599,.02,.019,.69,'#62605a');
      w.box(x,.162,.54,2.13,.113,.05,'#d5b58a');
    }
    w.sign(-1.15,.115,1.92,2.21,.49,'体 育 館','#2a383c','#ebe2c2');
    faceClock(w,1.57,.13,1.95);
    // The near wall is cut low, keeping only its frame behind the backboard.
    for(const y of [3.56,4.84])w.box(4.934,y,.55,.082,.082,3.261,steel,0,'metal');
    for(const z of [2.83,3.66])w.box(4.934,4.2,z,.081,1.403,.08,steel,0,'metal');
    for(const s of [-1,1]){
      const panel=s*4.36,y=depth/2;
      for(const h of [3.11,3.94])for(const dy of [-.64,.64]){
        w.rod([4.94*s,y+dy,h-.28],[panel,y+dy,h],.037,steel,6,'metal');
      }
      w.box(panel,y,2.926,.061,1.67,1.032,cream,0,'metal');
      for(const u of [-1,1]){
        w.box(panel-.034*s,y+.297*u,3.278,.019,.034,.47,paint);
        w.box(panel-.034*s,y,3.278+.221*u,.019,.63,.036,paint);
      }
      w.box(panel-s*.069,y,3.024,.153,.154,.062,paint);
      const ring=(i,r,z)=>[s*4.001+r*Math.cos(i*Math.PI/8),y+r*Math.sin(i*Math.PI/8),z];
      for(let i=0;i<16;i++){
        w.rod(ring(i,.229,3.05),ring(i+1,.229,3.05),.018,'#e84b22',5);
        for(const j of [-1,1])w.rod(ring(i,.224,3.034),ring(i+j*3,.133,2.689),.008,cream,3);
      }
    }
    courtLines(w,paint);
  }
  function courtLines(w,paint){
    for(const s of [-1,1]){
      const y=depth/2;
      w.box(s*4.54,y,.009,.046,6.52,.004,paint,0,'paint');
      w.box(0,y+s*3.26,.009,9.125,.046,.004,paint,0,'paint');
      for(const dy of [-1,1])w.box(3.57*s,y+dy*.94,.009,1.94,.041,.004,paint,0,'paint');
      w.box(2.6*s,y,.009,.04,1.914,.004,paint,0,'paint');
      w.shade(s*4.1,y,.013,1.72,1.09,.42);
      // The three-point arc and free-throw semicircle.
      for(const [x,r] of [[4.494,2.79],[2.6,.74]])for(let i=0;i<33;i++){
        const a=i*Math.PI/32;
        w.box(s*(x-r*Math.sin(a)),y+r*Math.cos(a),.009,r*.102,.041,.004,paint,s*a,'paint');
      }
    }
    w.box(0,4.2,.009,.041,6.52,.004,paint,0,'paint');
    for(let i=0;i<42;i++){
      const a=i*Math.PI/21;
      w.box(.774*Math.cos(a),4.2+.774*Math.sin(a),.011,.043,.119,.003,paint,a,'paint');
    }
  }
  function archeryRange(w){
    const steel='#694539',frame='#a6a69b',mesh='#337259';
    // The plank shooting floor opens directly onto the worn arrow lane.
    w.box(0,1.11,-.13,10,6.88,.144,'#999965',0,'soil');
    w.box(0,4.56,.011,10,.124,.024,'#704421',0,'wood');
    for(let i=-3;i<=3;i++){
      const x=i*1.33;
      w.box(x,5.21,.01,.53,.034,.011,'#ece0c4',0,'paint');
      w.box(x,6.55,.01,.05,.81,.008,'#463426',0,'wood');
      w.box(x,6.93,.018,.12,.065,.013,'#d4b476');
    }
    // Long asymmetrical bows rest on a rack beside the shooting line.
    for(const z of [.082,1.251])w.box(-4.733,6.691,z,.291,3.042,.074,trim,0,'wood');
    for(const y of [5.28,8.08])w.box(-4.801,y,.01,.087,.084,1.42,wood,0,'wood');
    for(let i=0;i<5;i++){
      const y=5.336+i*.564;
      const curve=t=>[-4.644,y+.273*Math.sin(Math.PI*t**.79),.166+2.194*t];
      w.rod(curve(0),curve(1),.006,'#e4dac3',3);
      for(let j=0;j<12;j++)w.rod(curve(j/12),curve((j+1)/12),.018,j===4?'#d8ad5d':'#30211b',4);
    }
    // A separate sheltered bank stands beyond the playable floor.
    w.box(-.93,-2.48,0,7.88,.155,1.98,frame,0,'concrete');
    w.box(-.93,-1.97,-.05,7.83,1.35,.09,'#74654e',0,'soil');
    for(const x of [-4.77,2.91])w.box(x,-2,.01,.198,1.116,1.89,frame,0,'concrete');
    w.quad([-4.72,-1.416,.036],[2.84,-1.416,.036],[2.84,-2.31,1.659],[-4.72,-2.31,1.659],'#695744','soil');
    for(let i=-4;i<=4;i++){
      const x=-1.176+i*.73;
      for(const [j,r] of [.214,.117,.085,.048,.027].entries()){
        const y=-1.524+j*.012;
        w.rod([x,y,.464],[x,y+.016,.473],r,j%2?'#282722':'#fff7db',18);
      }
    }
    w.box(-.93,-2.02,1.75,7.9,1.27,.224,frame,0,'concrete');
    w.box(-.93,-2.04,1.97,8.11,1.386,.077,'#565452',0,'asphalt');
    // The safety screen runs over the bank and down the side of the range.
    for(const x of [-4.968,4.968])w.box(x,-1.14,.014,.11,.11,3.53,steel,0,'metal');
    w.box(0,-1.14,3.479,10,.064,.073,steel,0,'metal');
    w.box(.01,-1.14,2.101,9.86,.014,1.364,mesh,0,'carpet');
    for(let i=-4;i<=4;i++)w.box(i,-1.122,2.101,.018,.018,1.364,'#48896a');
    for(let i=1;i<11;i++)w.box(.01,-1.126,2.101+.123*i,9.86,.003,.012,'#3f8165');
    w.box(-5,1.74,.017,.114,5.79,.46,'#8d8e7e',0,'concrete');
    w.box(-5,1.74,.398,.026,5.79,2.69,mesh,0,'carpet');
    for(let i=0;i<4;i++){
      w.box(-5,i*1.73,.019,.102,.104,3.22,steel);
      w.oval(-5.56,i*1.67,2.28+.37*Math.cos(i*4),.671,1.1,.79,i%2?'#5b6c3d':'#526537','leaf');
    }
    w.box(4.45,2.27,.016,1.04,4.55,.008,'#9f9883',0,'concrete');
    w.box(-4.718,2.27,.016,.42,4.55,.009,'#95927b',0,'concrete');
    for(let i=0;i<8;i++)w.oval(5.42,i*.611,.41,.743,.527,.52+.138*Math.sin(i*7),i%2?'#4d642e':'#566e36','leaf');
    for(const s of [-1,1]){
      w.box(s*4.956,6.49,0,.119,3.85,.82,wood,0,'wood');
      w.box(s*4.956,4.59,0,.148,.212,2.85,trim,0,'wood');
    }
    // Frame the way back to the campus without placing a wall across the lane.
    for(const x of [2.61,4.09])w.box(x,0,0,.102,.209,2.55,wood,0,'wood');
    w.box(3.35,0,2.38,1.74,.222,.414,trim,0,'wood');
    w.sign(3.35,.117,2.586,1.59,.34,'弓 道 場','#53432a','#f9edd8');
    w.shade(-.93,-1.388,.045,10,2.28,.56);
  }
  function swimmingPool(w){
    const blue='#214993',tile='#dedacd',steel='#818f90';
    w.box(0,depth/2,-.18,10,depth,.18,tile,0,'tile');
    sportsWalls(w,'tile',tile,3.93);
    w.box(-5,depth/2,0,.14,depth,3.9,tile,0,'tile');
    for(let i=0;i<5;i++){
      const y=i*1.66+.84;
      w.box(-4.901,y,.37,.044,1.53,1.87,'#9daca9',0,'glass');
      for(const z of [.36,1.72,2.236])w.box(-4.87,y,z,.05,1.53,.035,steel,0,'metal');
      w.box(-4.87,y,.36,.053,.03,1.9,steel,0,'metal');
      w.box(-4.759,y,2.672,.274,.238,.134,'#fffcdd');
    }
    w.box(-4.825,depth/2,2.812,.08,depth,.065,'#c75041');
    w.rod([-4.728,.04,3.612],[-4.728,depth,3.612],.165,blue,12,'metal');
    w.rod([-4.73,.193,3.612],[4.87,.193,3.612],.165,blue,12,'metal');
    for(let j=0;j<4;j++){
      const x=-3.831+1.776*j;
      w.box(x,.089,.12,1.558,.035,3.155,'#d5eced',0,'glass');
      w.box(x,.123,.154,1.553,.034,2.219,'#275fc2',0,'carpet');
      for(let i=-4;i<=4;i++)w.box(x+i*.156,.143,.155,.035,.017,2.211,'#346fd0');
      w.box(x,.124,2.351,1.548,.063,.058,steel);
      w.box(x,.124,2.37,.025,.061,.899,steel);
    }
    faceClock(w,4.584,.159,1.9);
    w.sign(3.35,.09,2.8,1.8,.41,'温 水 プ ー ル','#195367','#f5efe0');
    poolWater(w);
  }
  function poolWater(w){
    // Shallow color strips reflect the four windows. The play surface stays
    // flat, with all lane markers and floats below the character's ankles.
    w.box(0,4.39,.001,8,6.31,.005,'#237f93',0,'glass');
    for(let j=0;j<4;j++){
      const x=-3.425+1.776*j;
      for(let i=0;i<25;i++){
        const u=x+i*.032+.04*Math.sin(i*3+j),y=1.337+i*.099;
        const color=i<18?['#2679a6','#23729c','#2978a5'][i%3]:i%3?'#88bdc2':'#94c5c6';
        const l=Math.max(u-.78,-4),r=u+.73+.049*Math.sin(i*5+j);
        w.quad([l,y,.01],[l,y+.099,.01],[r,y+.099,.01],[r,y,.01],color);
        if(i>17)w.box(u,y+.05,.011,.039,.102,.002,'#4a8588');
      }
    }
    for(let i=0;i<174;i++){
      const x=3.763*Math.sin(i*5.27),y=4.43+3.051*Math.sin(i*8.84),d=.077+.076*Math.cos(i);
      w.quad([x-d,y,.015],[x,y+.019,.015],[x+d,y+.041,.015],[x+.012,y-.007,.015],i%4?'#5cabb3':'#b8ddd6');
    }
    for(let j=-4;j<4;j++){
      const x=j+.5;
      w.quad([x-.044,1.61,.016],[x-.044,7.157,.016],[x+.044,7.157,.016],[x+.044,1.61,.016],'#1e555f','tile');
      for(const y of [1.635,7.137])w.box(x,y,.016,.446,.054,.002,'#1e555f');
      if(j>-4){
        w.box(j,4.39,.015,.03,6.31,.006,'#5f6866');
        for(let i=0;i<32;i++){
          const color=i<3||i>28?'#296754':i%4<2?'#f8edc8':'#e8ab32';
          w.box(j,1.335+i*.197,.016,.054,.182,.028,color);
        }
      }
    }
    for(const s of [-1,1]){
      w.box(s*4.134,4.39,.003,.17,6.432,.017,'#acb9ae',0,'tile');
      for(let i=0;i<72;i++)w.box(s*4.134,1.25+i*.089,.02,.147,.021,.003,'#657a73');
    }
    for(const y of [2.04,4.43,6.82]){
      for(const dy of [-.771,.771])w.box(-4.692,y+dy,.017,.324,.107,.347,'#ac4d31');
      w.box(-4.692,y,.36,.366,2.253,.071,'#c25434',0,'wood');
    }
  }
  function beds(w){
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const x=s*4.41,y=1.4+i*2.7;
      w.box(x,y,.117,.88,1.93,.483,'#a4a497',0,'metal');
      w.box(x,y,.6,.928,1.94,.114,'#e6efe7');
      w.box(x,y-.661,.717,.538,.381,.126,'#fff8ee');
      w.box(x,y+.316,.724,.91,1.22,.064,'#a6c3bb');
    }
  }
  // Only the floor and its furnishings are visible from the corridor.
  // These use the same origin as the playable room beyond the threshold.
  function glimpse(w,id){
    if(id==='pool')return poolWater(w);
    if(id==='gym')return courtLines(w,'#913e36');
    if(id==='library')return furniture(w,id);
    if(id==='nurse')return beds(w);
    if(id==='canteen'){
      for(const x of [-3,0,3])for(const y of [2,4.45,6.9]){
        w.shade(x,y,.002,3.1,2.12,.48);
        for(const side of [-1,1]){
          w.box(x+side*.84,y,0,.065,.69,.708,iron,0,'metal');
          w.box(x,y+side*.625,.395,2.03,.327,.075,'#976444',0,'wood');
          for(const u of [-.78,.78])w.box(x+u,y+side*.625,0,.052,.213,.395,iron,0,'metal');
        }
        w.box(x,y,.707,2.19,.84,.062,'#cea56d',0,'wood');
        w.box(x+.79,y,.769,.247,.139,.129,'#9b3827',0,'paint');
        w.box(x+.79,y,.898,.182,.127,.026,'#f0dcc2');
      }
    }else if(id==='counter'){
      // School clothing and folded uniforms at the shop, never lunch.
      w.box(-.8,2.01,0,6.52,.74,.92,'#825838',0,'wood');
      w.box(-.8,2.01,.92,6.66,.84,.072,'#dbcfae',0,'paint');
      for(let i=0;i<5;i++)for(let j=0;j<4;j++){
        w.box(-3.34+i*.86,2.1,1+.079*j,.57,.409,.074,i%2?'#dad8cd':'#2b3443',0,'carpet');
      }
      w.box(1.821,2.04,.99,.48,.45,.245,'#726f63',0,'metal');
      w.box(1.821,2.149,1.22,.47,.22,.17,'#d6d1b9',0,'metal');
    }
  }
  function build(w,inside,preview=false){
    const id=inside.floor,open=id==='junior'||id==='senior';
    if(id==='classroom')return w.local(322/96,-depth,0,0,()=>{
      floor(w,false,id);
      classroom(w,inside,preview);
    });
    w.local(-322/96,0,0,0,()=>{
      if(id==='dojo'||id==='judoMatch')return judoHall(w);
      if(id==='pool')return swimmingPool(w);
      floor(w,open,id);
      if(id==='archeryMatch')return archeryRange(w);
      if(id==='basketMatch')return basketballHall(w);
      if(id==='kendoMatch')return kendoHall(w);
      walls(w,open);
      if(layout[id]){
        if(id==='library')readingRoom(w);
        furniture(w,id);
        if(id==='library')w.sign(-.9,.104,2.42,3,.43,'図 書 館　　静 粛 に','#314535','#fff6d7');
      }else if(id==='infirmary'){
        beds(w);
        w.sign(0,.085,1.79,2.1,.58,'＋ 保 健 室','#f5f2ea','#30684b');
      }else{
        for(let i=0;i<10;i++)for(let j=0;j<5;j++){
          w.box(i-4.5,depth*(.5+j)/5,.006,.989,depth/5-.01,.03,(i===0||i===9||j===0||j===4)?'#408a77':'#d4c993',0,'grass');
        }
        w.sign(-.67,.1,1.64,3.14,.76,'少林寺拳法部','#202f48','#f0e6c5');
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
  globalThis.JohokuRooms3D={build,glimpse,stairs,stepPoint,visit};
})();
