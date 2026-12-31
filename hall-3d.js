// Corridor shells share their wall normals, footprints and jambs with hallway.js.
// The renderer supplies occupied and visible rooms. Off-screen bays stay closed.
(() => {
  'use strict';
  const ink='#39403c',iron='#555956',alloy='#b4b6b0',trim='#747775',plaster='#e2e1d9';
  const enamel='#a1a59b',glass='#808f97',cream='#f2e9cf';
  const brass='#b29a65',green='#18423e';
  function build(w,hall){
    // The hall shows a list of visible previews. After crossing the
    // threshold, a single room owns its cutaway without the upper frame.
    const open=(key,label)=>Array.isArray(key)?key.includes(label):key===label;
    const {box,rod,local,sign,shade}=w;
    const {scale}=JohokuHall;
    const {roomDepth,roomScale}=JohokuLocations3D;
    const {wing,floor}=hall.anchor;
    const junior=wing==='junior';
    const zFloor=-(floor-1)*3.4;
    const midX=(hall.layout.left+hall.layout.right)/(2*scale);
    const midY=(hall.layout.bottom+hall.layout.top)/(2*scale);
    const length=(hall.layout.right-hall.layout.left)/scale;
    const depth=(hall.layout.bottom-hall.layout.top)/scale;

    // The play floor is a cutaway. Beneath its exposed edges the building
    // continues down past each storey of windows to the paths and planting.
    local(midX,midY,zFloor,0,()=>{
      box(0,0,-.56,length+63,depth+63,.18,'#807964',0,'concrete');
      for(const side of [-1,1]){
        const y=side*(depth/2+14);
        box(0,y,-.38,length+49,8.9,.06,'#928271',0,'brick');
        box(0,y-side*4.34,-.32,length+49,.21,.048,'#b9af9e',0,'concrete');
        const x=side*(length/2+13);
        box(x,0,-.38,8.2,depth+19,.054,'#8e887c',0,'tile');
        box(x-side*4.01,0,-.326,.18,depth+19,.05,'#b9af9e',0,'concrete');
        for(let i=0;i<=length/13+1;i++)planter(i*13-length/2-5,y+side*1.9,9+i);
        for(let i=0;i<depth/13;i++)planter(x+side*2,i*13-depth/2+4,16+i);
      }
    });

    function planter(x,y,i){
      box(x,y,-.32,1.98,1.98,.19,'#a29585',0,'concrete');
      box(x,y,-.132,1.77,1.77,.035,'#514832',0,'soil');
      // Shorter planting outside the pool and library keeps the cutaway clear on both floors.
      const height=wing==='common'?3.1+(i%4)*.4:7.6+(i%4)*1.48;
      w.tree(x,y,-.1,height,i,true);
      shade(x,y,-.31,4.2,4.2,.34);
    }

    function lowerStoreys(span){
      const n=Math.ceil(span/3.8),bay=span/n;
      for(let i=1;i<floor;i++){
        const base=-3.4*i;
        box(0,0,base,span,.12,3.2,'#a9a796',0,'concrete');
        box(0,-.03,base+3.16,span,.25,.22,'#c6bda6',0,'concrete');
        box(0,-.094,base+.84,span,.19,1.81,'#565e58',0,'glass');
        box(0,-.18,base+.75,span,.27,.104,plaster,0,'metal');
        box(0,-.196,base+2.05,span,.054,.049,alloy,0,'metal');
        for(let j=0;j<n;j++){
          const x=bay*(j-n/2);
          box(x+.139,-.088,base,.278,.34,3.18,plaster,0,'concrete');
          for(const f of [.37,.68])box(x+bay*f,-.18,base+.84,.044,.075,1.81,alloy,0,'metal');
        }
      }
    }

    // Concrete bays with divider strips, expansion joints and a dull metal
    // strip at each threshold. The side stretches stop at the corner slab.
    for(const r of hall.slabs){
      const vertical=r.d>r.w;
      const width=Math.max(r.w,r.d)/scale,depth=Math.min(r.w,r.d)/scale;
      local(r.x/scale,r.y/scale,0,vertical?Math.PI/2:0,()=>{
        box(0,0,-.20,width,depth,.20,'#bdbeb3',0,'concrete');
        const n=Math.ceil(width/1.8);
        for(let i=1;i<n;i++)box(width*(i/n-.5),0,.001,.012,depth,.001,'#a3a499',0,'metal');
        // Two diffuse fluorescent reflections in each long span of waxed concrete.
        for(let x=-width/2+1.8;x<width/2-1;x+=3.6){
          for(const [y,shade] of [[-.28,'#c4c5bb'],[-.15,'#c9cabe'],[-.06,'#d7d8cc'],
            [.06,'#d7d8cc'],[.15,'#c9cabe'],[.28,'#c4c5bb']]){
            const l=.72+Math.abs(y)*.87,h=Math.abs(y)*.23+.018;
            w.quad([x-l,y-h,.004],[x-l,y+h,.004],[x+l,y+h,.004],[x+l,y-h,.004],shade,'concrete');
          }
        }
        for(const s of [-1,1]){
          const y=s*(depth/2-.18);
          box(0,y,.002,width,.035,.001,'#716d5c',0,'concrete');
          box(0,y-s*.055,.002,width,.008,.001,'#bcb69e',0,'paint');
          for(let x=-width/2+1;x<width/2;x+=2)shade(x,y+s*.14,.001,4.8,.74,.21);
        }
      });
    }

    // Courtyard glimpses behind the concrete parapet. Ground level stays
    // fixed when a pupil climbs up or down, and the bare crowns recede.
    if(wing!=='common'){
      const {left,right,top,bottom,half}=hall.layout;
      const a=(left+half)/scale,b=(right-half)/scale,c=(top+half)/scale;
      const d=(bottom-half)/scale-(junior&&floor===3?roomDepth:0);
      const width=b-a,depth=d-c;
      local((a+b)/2,(c+d)/2,zFloor,0,()=>{
        box(0,0,-.24,width+.03,depth+.03,.2,junior?'#908574':'#9a7960',0,junior?'concrete':'brick');
        // Leave the same clear patch for the terrace when its gate opens.
        const stretch=junior?[-20,1,15]:[-17,-8,13,20];
        for(const [i,x] of stretch.entries()){
          const y=(i%2?1:-1)*(depth/2-3.3);
          box(x,y,-.04,2.18,2.18,.27,'#968878',0,'concrete');
          box(x,y,.23,1.93,1.93,.02,'#4a4630',0,'soil');
          w.tree(x,y,.25,6.8+i*1.3,13+i,true);
          const sy=y+(i%2?-1:1)*1.6;
          for(const k of [-.68,.68])box(x+k,sy,-.04,.19,.47,.48,iron,0,'metal');
          for(let k=0;k<4;k++)box(x,sy+(k-1.5)*.13,.44,2,.115,.045,'#80583b',0,'wood');
        }
      });
    }

    // In a wall's local frame +Y faces the corridor, and the classroom
    // interiors extend towards -Y. All parts stay clear of the 1.5 m opening.
    for(const wall of hall.walls){
      const {dx,dy}=wall;
      const yaw=Math.atan2(dx,-dy),reverse=dx+dy>0?Math.PI:0;
      const span=wall.width/scale;
      const doors=wall.doors.map(d=>({
        d,x:((d.y-wall.y)*dx-(d.x-wall.x)*dy)/scale,r:d.link==='stairs'||d.link==='office'?1.19:.75
      })).sort((a,b)=>a.x-b.x);
      const gallery=wall.court&&!doors.some(({d})=>d.year);
      // The two walls between the corridor and the camera are shown in
      // section along their entire length. Rooms keep their full exterior.
      const section=(full,low)=>{
        if(dy<=0&&dx>=0)return full();
        w.when(Array.isArray,low);
        w.when(key=>!Array.isArray(key),full);
      };
      const sill=(a,b)=>{
        if(b-a<.001)return;
        const x=(a+b)/2;
        box(x,-.076,0,b-a,.173,.185,enamel,0,'paint');
        box(x,.011,0,b-a,.024,.096,ink,0,'concrete');
        box(x,-.074,.185,b-a,.21,.04,alloy,0,'metal');
      };
      function panel(a,b,furnish){
        // Continue the sill around the two courtyard corners as far as
        // the neighbouring run of windows would project onto this floor.
        if(wall.court&&dx>0&&a===-span/2){
          sill(a,a+2.2);a+=2.2;
        }
        if(wall.court&&dy<0&&b===span/2){
          sill(b-.85,b);b-=.85;
        }
        section(()=>facade(a,b,gallery,reverse,furnish),()=>sill(a,b));
      }
      local(wall.x/scale,wall.y/scale,0,yaw,()=>{
        lowerStoreys(span);
        let start=-span/2;
        for(const {d,x,r} of doors){
          // Keep the walls between rooms, including stairs and notices,
          // stationary while swapping the ten-metre classroom frontage.
          const neighbour=side=>doors.find(a=>Math.abs(a.x-x-side*10)<.001)?.d.label;
          if(d.year||['junior','senior','library','pool','nurse','gym'].includes(d.link)){
            const left=x-158/96,right=x+802/96;
            panel(start,left);
            w.when(key=>!open(key,d.label),()=>{
              panel(left,x-r);
              panel(x+r,right,!d.year);
              local(x,0,0,0,()=>opening(d,r,reverse,false,neighbour,section));
            });
            w.when(key=>open(key,d.label),()=>local(x,0,0,0,()=>opening(d,r,reverse,true,neighbour,section)));
            start=right;
          }else{
            panel(start,x-r);
            local(x,0,0,0,()=>opening(d,r,reverse,false,neighbour,section));
            start=x+r;
          }
        }
        panel(start,span/2);
      });
    }

    function facade(start,end,gallery,reverse,furnish=true){
      const span=end-start;
      if(span<.001)return;
      const x=(start+end)/2;
      const n=Math.max(1,Math.round(span/2.9)),width=span/n;
      box(x,-.079,0,span,.16,.82,enamel,0,'paint');
      box(x,.01,0,span,.025,.116,ink,0,'concrete');
      box(x,0,.8,span,.23,.052,trim,0,'metal');
      box(x,-.04,2.52,span,.27,.56,plaster,0,'stucco');
      box(x,-.05,3.06,span,.31,.055,trim,0,'concrete');
      for(let i=0;i<n;i++){
        const u=start+width*(i+.5);
        const type=(i+Math.round((start+100)*7)+floor)%9;
        local(u,0,0,0,()=>{
          const pane=width-.175,bay=width/2;
          if(width<1.08||(!gallery&&(type===0||type===3||type===7))){
            box(0,-.081,.85,width,.16,1.67,plaster,0,'stucco');
            if(furnish&&type===3&&width>2.41)lockers(6);
            else if(furnish&&width>1.18)notice(pane,reverse,type===7);
          }else{
            if(!gallery){
              box(0,-.122,.854,pane,.055,1.68,type%2?'#9c907a':'#837a6c',0,'glass');
              for(let j=0;j<3;j++){
                const off=(j-1)*pane/3;
                box(off,-.083,1.66,.027,.024,.44,'#a69b83',0,'metal');
              }
            }
            box(0,-.024,.85,pane,.12,.043,iron,0,'metal');
            box(0,-.024,2.10,pane,.13,.049,iron,0,'metal');
            box(0,-.024,2.15,pane,.11,.025,alloy,0,'metal');
            box(0,-.024,2.48,pane,.12,.047,trim,0,'metal');
            const fields=Math.max(2,Math.ceil(pane/.88));
            for(let k=1;k<fields;k++){
              const offset=pane*(k/fields-.5);
              box(offset,-.023,.88,.045,.115,1.62,iron,0,'metal');
              box(offset+.01,.036,.88,.02,.014,1.61,alloy,0,'metal');
            }
            if(gallery){
              box(0,.073,1.106,pane,.068,.058,iron,0,'metal');
              box(0,.069,1.161,pane,.06,.011,alloy,0,'metal');
            }
          }
          for(const side of [-1,1]){
            const post=(bay-.047)*side;
            box(post,-.044,.02,.094,.28,2.67,plaster,0,'stucco');
            box(post,.094,.025,.097,.023,.82,'#828775',0,'paint');
            box(post,.094,.012,.1,.04,.11,ink,0,'concrete');
          }
          // Electrical conduit doubles as a horizontal highlight at lintel level.
          box(0,.108,2.71,width,.028,.032,'#928f7e',0,'metal');
          if(width>1.3&&type%3===1){
            box(0,.14,2.92,1.22,.26,.075,iron,0,'metal');
            for(const v of [.13,.22])box(0,v,2.89,1.14,.056,.054,'#fff9d9',0,'glass');
          }
        });
      }
    }

    // Recessed cream lockers along the window wall. Flat enamel faces
    // share one metal carcass and stop short of the walkable floor.
    function lockers(columns){
      const width=columns*.36;
      box(0,.05,0,width+.044,.19,1.57,'#828579',0,'metal');
      box(0,.064,1.57,width+.056,.223,.034,'#e0d8bc',0,'metal');
      box(0,.148,.01,width+.04,.015,.074,ink,0,'metal');
      const plate=(u,v,y,l,h,color)=>w.quad([u,y,v],[u+l,y,v],[u+l,y,v+h],[u,y,v+h],color,'metal');
      for(let j=0;j<4;j++)for(let i=0;i<columns;i++){
        const x=(i-(columns-1)/2)*.36,z=.099+j*.366;
        plate(x-.173,z,.153,.346,.352,(i*7+j)%5?'#ede0ae':'#e7d8a3');
        plate(x+.084,z+.114,.16,.046,.133,'#393c39');
        plate(x-.127,z+.251,.16,.122,.046,'#fffcf1');
      }
    }
    function notice(width,reverse,alarm){
      const w=Math.min(1.88,width-.14);
      if(alarm){
        box(0,.09,.125,.61,.22,.91,'#b4aa93',0,'metal');
        box(0,.21,.19,.55,.025,.78,plaster,0,'metal');
        box(-.20,.235,.41,.028,.016,.19,iron,0,'metal');
        for(const [r,c,y] of [[.095,'#674537',.229],[.074,'#b83622',.254],[.035,'#f1632f',.275]])
          rod([0,y,.83],[0,y+.026,.83],r,c,10,'metal');
        sign(0,.04,1.48,.65,.25,'消火栓','#923422',cream,reverse);
        return;
      }
      box(0,.043,1.07,w,.098,1.04,'#777976',0,'metal');
      box(0,.096,1.118,w-.08,.018,.94,'#45614c',0,'paint');
      const count=Math.max(2,Math.floor(w/.36));
      for(let i=0;i<count;i++){
        const x=(i-(count-1)*.5)*(w-.12)/count;
        const y=1.31+(i%3)*.09;
        box(x,.115,y,.252,.008,.362,['#f5e7c9','#edf1eb','#bfd7e2'][i%3],0,'paint');
        box(x,.123,y+.297,.163,.006,.019,'#626970');
        for(let k=0;k<5;k++)box(x,.123,y+.094+k*.029,.195,.004,.005,'#8f8a7d');
        box(x,.127,y+.34,.023,.019,.022,'#933922');
      }
      // Metal slider, rail and glints on the two panes of the notice case.
      for(const z of [1.071,2.062])box(0,.131,z,w,.069,.046,alloy,0,'metal');
      box(0,.141,1.109,.028,.03,.957,alloy,0,'metal');
      for(const side of [-1,1]){
        const u=side*w*.263;
        rod([u-.16,.141,1.125],[u+.159,.141,2.042],.008,'#c6d4d5',4,'glass');
      }
      sign(0,.139,1.966,w*.73,.132,'連　絡　事　項','transparent',cream,reverse);
    }

    function opening(d,r,reverse,active,neighbour,section){
      if(!d.link||['pool','canteen','library','nurse','gym','counter','computer'].includes(d.link))
        roomBay(d,active,neighbour,section);
      if(d.link==='office'){
        // A perfectly ordinary turn in the corridor until the pupil steps in.
        box(0,-1.82,-.1,2*r,3.64,.1,'#a3a39a',0,'concrete');
        for(const edge of [-1,1]){
          box(edge*r,-1.83,0,.09,3.64,2.55,plaster,0,'stucco');
          box(edge*r,-1.83,0,.11,3.64,.85,'#617465',0,'paint');
        }
        box(0,-3.66,0,2*r,.06,2.55,'#383d38');
      }
      if(['exit','bridge','atrium'].includes(d.link)){
        connector(d.link==='exit');
        section(()=>sign(0,.18,2.789,1.22,.246,'非 常 口','#176244',cream,reverse),()=>{});
      }
      if(d.link==='junior'||d.link==='senior'){
        local(322/96,0,0,0,()=>{
          if(!active)box(0,-roomDepth/2,-.06,10,roomDepth,.06,'#827260',0,'brick');
          for(const side of [-1,1]){
            box(5*side,-roomDepth/2,-.065,.14,roomDepth,.15,plaster,0,'concrete');
            for(const y of [1.2,5.6]){
              const x=5.32*side;
              box(x,-y,-.04,.53,2.04,.38,'#8c6951',0,'brick');
              box(x,-y,.34,.46,1.94,.019,'#554637',0,'soil');
              for(const t of [-.68,0,.68])
                w.oval(x,t-y,.49,.33,.456,.24,t?'#4e5730':'#746737','leaf');
            }
          }
          box(0,-roomDepth,-.06,10.12,.154,.151,plaster,0,'concrete');
          box(0,-roomDepth-.28,-.042,10,.37,.045,iron,0,'metal');
          for(let i=-49;i<=49;i++)
            box(i*.10,-roomDepth-.28,.003,.034,.354,.006,'#8d8a78',0,'metal');
        });
      }
      section(()=>{
        if(d.year&&active)w.when(Array.isArray,()=>frame(d,r,reverse,active));
        else frame(d,r,reverse,active);
      },()=>{
        box(0,0,.004,2*r,.215,.009,alloy,0,'metal');
        for(const edge of [-1,1]){
          box(edge*(r+.046),0,0,.092,.26,.299,ink,0,'metal');
          box(edge*(r+.046),0,.299,.096,.265,.023,brass,0,'metal');
        }
        if(d.link==='stairs')landing(r,true);
      });
    }
    function frame(d,r,reverse,active){
      const stair=d.link==='stairs';
      if(d.year){
        local(3.33,0,0,0,()=>lockers(8));
        local(6.74,0,0,0,()=>{
          for(const x of [-.62,.62])box(x,.074,.7,.056,.078,.39,iron,0,'metal');
          notice(2.06,reverse,false);
        });
      }
      for(const edge of [-1,1]){
        const x=(r+.038)*edge;
        box(x,.017,0,.076,.23,2.65,ink,0,'metal');
        box(x,.138,.03,.049,.024,2.49,trim,0,'metal');
        box(x,.14,2.47,.068,.035,.042,alloy,0,'metal');
      }
      box(0,0,.004,2*r,.215,.009,alloy,0,'metal');
      if(!active){
        box(0,-.014,2.48,r*2+.16,.24,.615,plaster,0,'concrete');
        box(0,.115,2.5,r*2+.16,.064,.059,iron,0,'metal');
        if(stair){
          box(0,.111,2.51,2*r+.18,.117,.197,'#296140',0,'paint');
          for(const s of [-1,1]){
            box(s*(r+.044),.13,0,.089,.107,2.51,'#2d6242',0,'paint');
            box(s*(r+.23),.137,.06,.282,.089,2.47,'#366f4d',0,'paint');
            box(s*(r+.2),.201,1.033,.038,.048,.257,'#c5cbbf',0,'metal');
          }
          landing(r);
        }
        else if(d.link!=='office'){
          // Two overlapping sliding door panels, the transom and recessed pulls.
          for(const s of [-1,1]){
            const x=s*r*.5,off=s*.026;
            box(x,off,.028,r-.012,.055,.826,'#635e52',0,'wood');
            box(x,off,.846,r-.012,.047,1.635,glass,0,'glass');
            for(const k of [-1,1])box(x+k*(r*.5-.028),off,.013,.056,.082,2.48,iron,0,'metal');
            for(const z of [.027,.829,2.03,2.458])box(x,off,z,r,.085,.048,iron,0,'metal');
            box(x+s*.26,.057,.91,.065,.015,.27,ink,0,'metal');
            box(x+s*.26,.072,.926,.018,.027,.232,brass,0,'metal');
            box(x-s*.146,off+.044,1.13,.024,.018,.79,'#a6997a',0,'glass');
          }
        }
      }
      // The active room's jamb is completely open, including the upper
      // part, so a foreground wall cannot hide a pupil crossing it.
      const x=active?r+.87:0,z=active&&['junior','senior'].includes(d.link)?.87:2.33;
      const width=Math.max(1.18,Math.min(1.75,.24*d.label.length+.2));
      const bg=d.link?(stair?'#303938':green):'#253534';
      box(x,.125,z-.177,width+.084,.078,.354,brass,0,'metal');
      sign(x,.179,z,width,.282,d.label,bg,cream,reverse);
      if(stair){
        const name=junior?(d.label==='Ａ階段'?'南階段':'北階段'):JohokuHall.wingName(wing);
        sign(0,.178,2.795,1.47,.21,name+'　'+floor+'階',plaster,ink,reverse);
      }else if(d.tag&&d.tag!=='普通教室'){
        sign(x,.175,2.708,1.24,.196,d.tag,plaster,green,reverse);
      }
      if(junior&&floor===3&&d.label==='Ａ階段')
        sign(0,.185,1.972,1.82,.22,'共通棟へ　２階通路',green,cream,reverse);
    }

    function connector(entrance){
      const length=entrance?3.52:20,edge=entrance?2.13:1.51;
      box(0,-length/2,-.32,edge*2,length,.32,'#aa9d86',0,entrance?'tile':'concrete');
      if(entrance){
        box(0,-1.07,0,2.48,1.48,.025,'#48614b',0,'paint');
        for(let i=0;i<10;i++)box(0,-1.66+.13*i,.025,2.4,.045,.004,'#344d39');
        for(const side of [-1,1]){
          const x=side*(edge-.18);
          box(x,-3.26,-.12,.34,.34,3.16,'#c2b89e',0,'stucco');
          box(x,-1.5,0,.4,2.92,1.28,'#796447',0,'wood');
          for(let i=0;i<5;i++)for(let j=0;j<4;j++)
            box(x-side*.205,-.37-i*.568,.064+j*.298,.022,.527,.262,'#382c21',0,'wood');
        }
        for(let i=0;i<2;i++)
          box(0,-length-.17-.34*i,-.37,edge*2+.28,.35,.25-.12*i,'#a49f8d',0,'concrete');
        box(0,-6.38,-.38,edge*2+.28,4.37,.063,'#938774',0,'tile');
      }else{
        // Sightline along the covered link between the wings at 2F.
        for(const side of [-1,1]){
          const x=side*edge;
          box(x,-length/2,0,.16,length,.77,'#b2aa90',0,'concrete');
          box(x,-length/2,.77,.19,length,.061,trim,0,'metal');
          box(x,-length/2,1.045,.092,length,.074,iron,0,'metal');
          for(let i=1;i<length;i+=2){
            box(x,-i,.77,.046,.046,.3,iron,0,'metal');
            if(i%4===1)box(x,-i,-3.78,.25,.29,6.68,plaster,0,'concrete');
          }
        }
      }
    }

    function landing(r,low=false){
      for(let i=0;i<10;i++){
        const z=(i+1)*.17,y=-i*.287-.145;
        box(-.53,y,-.01,r+.09,.289,z,'#9e9a8f',0,'concrete');
        box(-.53,y+.125,z-.005,r+.08,.043,.009,'#d0cdbb',0,'metal');
        box(.67,y,-1.85,r-.15,.288,1.80-z,'#686864',0,'concrete');
      }
      box(0,-3.33,-.1,r*2,.91,1.8,'#747570',0,'concrete');
      if(low)return;
      for(let i=0;i<6;i++){
        const y=-i*.55-.1;
        rod([.13,y,0],[.13,y,1.04-y*.59],.024,ink,6,'metal');
      }
      rod([.13,.08,1],[.13,-3.04,2.81],.048,iron,8,'metal');
      box(0,-3.72,1.7,r*2,.12,1.4,'#9ca995',0,'glass');
      for(const side of [-1,1]){
        box(side*r,-1.84,-.1,.093,3.73,3.2,plaster,0,'concrete');
        box(side*(r-.049),-1.84,0,.026,3.73,.82,'#528369',0,'paint');
        rod([side*(r-.064),0,1],[side*(r-.064),-2.9,2.71],.032,iron,6,'metal');
      }
    }

    // A muted cutaway beyond closed transoms prevents the hall from
    // floating in empty sky. On entry the full playable room takes its place.
    function roomBay(d,active,neighbour,section){
      const half=roomDepth/2;
      local(322/96,-half,0,0,()=>{
        box(0,0,zFloor-.42,9.985,roomDepth-.01,.27-zFloor,'#918d7d',0,'concrete');
        local(0,-half,0,0,()=>lowerStoreys(10));
        if(active)return;
        const surface={library:['#77815a','carpet'],pool:['#b1aea2','tile'],gym:['#ad7438','wood'],
          canteen:['#a6a08c','tile'],nurse:['#98a295','tile'],counter:['#958771','tile']}[d.link];
        const [color,material]=surface||(d.link?['#79766a','concrete']:['#715138','wood']);
        box(0,0,-.16,9.985,roomDepth-.01,.16,color,0,material);
        if(surface)local(0,half,0,Math.PI,()=>JohokuRooms3D.glimpse(w,d.link));
        box(0,.06-half,0,9.98,.1,2.96,'#a0957c',0,'stucco');
        // A shared side belongs to the playable room, including its cutaway.
        for(const side of [-1,1]){
          const other=neighbour(side);
          const partition=()=>section(()=>{
            box(4.963*side,0,0,.066,roomDepth,2.97,'#8d8168',0,'stucco');
            if(side>0&&d.year){
              box(4.894,0,.855,.11,5.94,1.692,'#60402b',0,'wood');
              box(4.826,0,.931,.038,5.81,1.545,'#223f31',0,'paint');
              box(4.79,0,.9,.127,5.87,.071,'#8e6438',0,'wood');
            }
          },()=>{
            box(4.963*side,0,0,.088,roomDepth,.196,enamel,0,'paint');
            box(4.963*side,0,.196,.121,roomDepth,.03,alloy,0,'metal');
          });
          if(other)w.when(key=>!open(key,other),partition);
          else partition();
        }
        for(let i=0;i<7;i++){
          const x=(i-3)*1.385;
          box(x,.122-half,.84,1.303,.038,1.68,'#676e6a',0,'glass');
          box(x,.16-half,1.77,1.29,.046,.039,iron,0,'metal');
        }
        if(d.link==='computer')computerRows();
        if(!d.year)return;
        // Adjacent classrooms use the same sightline, wall and chair offsets
        // as the open one, with only the small book and frame details omitted.
        for(const {x,y,tile} of JohokuHall.study(d.label).desks){
          const u=(x-480+27)/96,v=(y-358)/roomScale;
          shade(u-.13,v,0,1.3,1.48,.55);
          for(const s of [-1,1]){
            box(u,v+s*.39,.008,.214,.042,.64,'#8e8b7c',0,'metal');
            box(u-.45,v+s*.19,.008,.19,.036,.46,'#888373',0,'metal');
          }
          box(u,v,.65,.52,1.02,.071,'#9a6f46',0,'wood');
          box(u-.402,v,.431,.39,.482,.042,'#81522e',0,'wood');
          box(u-.56,v,.67,.042,.482,.164,'#774f30',0,'wood');
          if(tile!==3)box(u+.04,v-.06,.726,.229,.334,.032,tile>=4?'#cec3aa':'#574f46',.047);
        }
      });
    }

    // Forty-eight beige desktop PCs seen from the hall. The interactive
    // scene keeps its own close-up of the mysterious 49th terminal.
    function computerRows(){
      for(let j=0;j<6;j++){
        const y=2.75-j*1.08;
        for(const side of [-1,1]){
          const x=side*2.47;
          box(x,y,.65,4.21,.795,.064,'#827555',0,'wood');
          for(const u of [-1.97,1.97])box(x+u,y,0,.056,.702,.65,ink,0,'metal');
          for(let i=0;i<4;i++){
            const u=x+(i-1.5)*1.02;
            box(u,y+.13,.716,.536,.443,.114,'#b7ad94',0,'paint');
            box(u,y+.133,.83,.469,.429,.412,'#c5bba1',0,'paint');
            box(u,y-.088,.886,.387,.021,.32,(j*4+i)%7===1?'#225b60':'#232d2a',0,'glass');
            box(u,y-.253,.716,.45,.153,.03,'#aea58d',0,'paint');
            box(u,y-.531,.11,.42,.343,.374,'#3e5252',0,'paint');
          }
        }
      }
    }
  }
  globalThis.JohokuHall3D={build};
})();
