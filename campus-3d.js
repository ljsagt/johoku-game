// Outside the classroom, the survey describes the roof while the festival map
// describes the doors, playable footprint, stairs and the old earthen pitches.
(() => {
  'use strict';

  function build(w,{charred=false,repairing=false,festival=false}={}){
    const {local,box,quad,tri,poly,rod,oval,sign,shade}=w;
    const {site}=JohokuCampus,{buildings,ground,courts,steps,atrium}=site;
    const {ground:point,unit:u}=JohokuLocations3D;
    const {fixtures}=JohokuWalk;
    const spots=Object.fromEntries(JohokuWalk.spots.map(a=>[a.id,point(a)]));
    const {PI,cos,sin}=Math,gate=spots.gate;
    const trim='#dadad0',sill='#bbbcb8',dark='#31373b',frame='#959fa4',steel='#465255';
    let seed=19990401;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const scaled=ring=>ring.map(([x,y])=>[x*u,y*u]);
    const rect=({x,y,w,h})=>scaled([[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);
    const floor=(x,y,z,d,l,color,material='',angle=0)=>{
      const a=cos(angle)*d/2,b=sin(angle)*d/2,c=-sin(angle)*l/2,e=cos(angle)*l/2;
      quad([x-a+c,y-b+e,z],[x+a+c,y+b+e,z],[x+a-c,y+b-e,z],[x-a-c,y-b-e,z],color,material);
    };
    const panel=(x,y,z,d,h,color,material='')=>
      quad([x-d/2,y,z],[x+d/2,y,z],[x+d/2,y,z+h],[x-d/2,y,z+h],color,material);
    function around(ring,z,inner,fn){
      // The outer wall faces out; the clerestory of the courtyard faces in.
      let area=0;
      for(const [i,[x,y]] of ring.entries()){
        const [a,b]=ring[(i+1)%ring.length];
        area+=x*b-y*a;
      }
      const facing=(area>0)===inner?1:-1;
      for(const [i,[x,y]] of ring.entries()){
        const [a,b]=ring[(i+1)%ring.length],dx=a-x,dy=b-y;
        local((x+a)/2,(y+b)/2,z,Math.atan2(facing*dy,facing*dx),()=>fn(Math.hypot(dx,dy),i));
      }
    }
    function railing(width,height,color=steel,spacing=.13){
      const count=Math.ceil(width/spacing);
      for(let i=0;i<=count;i++){
        const x=(i/count-.5)*width,edge=i===0||i===count;
        box(x,0,edge?0:.12,edge?.071:.028,.047,height-(edge?0:.12),color,0,'metal');
      }
      for(const z of [.14,height-.08])box(0,0,z,width,.061,.045,color,0,'metal');
    }
    function bench(x,y,yaw){
      local(x*u,y*u,0,yaw,()=>{
        shade(0,0,.022,2.9,1.1,.52);
        for(const i of [-.74,.74]){
          box(i,0,.01,.14,.49,.40,'#928f84',0,'concrete');
          box(i,-.21,.32,.048,.058,.49,dark);
        }
        for(let i=0;i<4;i++)box(0,-.195+.132*i,.42,1.93,.113,.05,'#81543b',0,'wood');
        for(const z of [.59,.73])box(0,-.184,z,1.93,.043,.113,'#956444',0,'wood');
      });
    }
    function bulletin(x,y,angle,title){
      local(x*u,y*u,0,angle,()=>{
        shade(0,0,.019,2.53,.91,.47);
        for(const dx of [-.87,.87]){
          box(dx,0,0,.086,.081,1.869,steel,0,'metal');
          box(dx,0,0,.29,.43,.13,'#908a7b',0,'concrete');
        }
        box(0,0,.646,1.89,.126,1.24,'#63523b',0,'wood');
        box(0,0,1.89,2.015,.32,.06,'#53645e',0,'metal');
        panel(0,.069,.71,1.74,1.131,'#354f44');
        sign(0,.078,1.697,1.58,.235,title,'transparent','#fff6da');
        for(let i=0;i<5;i++){
          const a=(i-2)*.33,h=[.47,.55,.51,.38,.48][i];
          panel(a,.078,1.47-h,.291,h,i===1?'#c0cfc9':i===4?'#e3d29e':'#eae1d0');
          for(let j=0;j<6;j++)panel(a,.083,1.36-.037*j,.204,j?.011:.029,j?'#8f877a':'#613f36');
          panel(a,.084,1.449,.035,.016,'#8a392a');
        }
      });
    }
    function hedge(x,y,width,d,angle=0){
      local(x,y,0,angle,()=>{
        box(0,0,.016,width,d,.21,'#b1ae9c',0,'concrete');
        box(0,0,.23,width-.14,d-.14,.05,'#584530',0,'soil');
        shade(.05,.09,.019,width+1,d*2.1,.49);
        const n=Math.round(width*2);
        for(let i=0;i<n;i++){
          const h=.28+random()*.14;
          oval(((i+.5)/n-.5)*(width-.3),random()*.12-.06,.47,.44,d*.49,h,
            ['#515b37','#536136','#474f31','#69703f'][i%4],'leaf');
        }
      });
    }
    function bareTree(h){
      // Taper the pollarded trunk into irregular, bare forks. Only a few
      // shoots have old leaves, leaving the entrance readable behind them.
      const bark=['#574335','#423d34','#504738','#65513d'][Math.floor(random()*4)];
      function limb(a,b,r,s,n=4){
        const offset=(v,d,t)=>[v[0]+d*cos(t),v[1]+d*sin(t),v[2]];
        for(let i=0;i<n;i++){
          const t=2*PI*i/n,q=2*PI*(i+1)/n;
          quad(offset(a,r,t),offset(a,r,q),offset(b,s,q),offset(b,s,t),bark,'wood');
        }
      }
      function grow(a,t,d,rise){return [a[0]+d*cos(t),a[1]+d*sin(t),a[2]+rise];}
      let p=[0,0,.08],r=h*.049;
      for(const [height,width,bend] of [[.032,.031,.004],[.22,.024,.017],[.37,.02,.014],[.49,.014,.019]]){
        const q=grow(p,random()*PI*2,bend*h,height*h-p[2]);
        limb(p,q,r,width*h,7);
        p=q;r=width*h;
      }
      const turn=random()*PI*2;
      for(let i=0;i<6;i++){
        const t=turn+i*2.4,a=[p[0],p[1],p[2]-random()*.131*h];
        const b=grow(a,t,(.07+random()*.095)*h,h*(.052+.017*i));
        const c=grow(b,t+random()-.5,h*.053,h*(.08+.065*random()));
        limb(a,b,h*.015,h*.011,5);
        limb(b,c,h*.011,h*.007,5);
        for(let j=0;j<4;j++){
          const v=t+(j-1.5)*.89;
          const d=grow(j?c:b,v,(.044+.048*random())*h,h*(.04+random()*.067));
          const e=grow(d,v+random()-.5,h*.053,h*(.045+random()*.072));
          limb(j?c:b,d,h*.005,h*.003,3);
          limb(d,e,h*.003,h*.002,3);
          for(let k=0;k<3;k++){
            const angle=v+(k-1)*1.27;
            const tip=grow(e,angle,h*.063,h*(.018+random()*.052));
            const edge=grow(e,angle+PI/2,.016,0);
            tri(e,edge,tip,bark);
            tri(e,grow(e,angle,.014,0),tip,bark);
            if(random()<.18){
              for(let n=0;n<6;n++){
                const l=grow(tip,angle+n,.031,.04*random());
                tri(tip,grow(l,angle+n,.064,-.03),grow(l,angle+n+1,.057,-.064),
                  n%2?'#857035':'#796630','leaf');
              }
            }
          }
        }
      }
      shade(.06,.08,.085,1.68,1.63,.58);
      shade(.03,.07,.018,2.78,2.56,.27);
    }
    function planter(x,y,h){
      local(x*u,y*u,0,0,()=>{
        box(0,0,.006,1.54,1.54,.079,'#c2bca8',0,'concrete');
        floor(0,0,.086,1.29,1.29,'#5c4a36','soil');
        bareTree(h);
        for(let i=0;i<36;i++){
          const a=random()*PI*2,r=.28+random()*1.58,dx=r*cos(a),dy=r*sin(a);
          floor(dx,dy,Math.max(Math.abs(dx),Math.abs(dy))<.75?.091:.023,
            .09,.041,i%2?'#806038':'#997540','leaf',a);
        }
      });
    }
    function dial(x,y,z,r,angle=0){
      local(x,y,z,angle,()=>{
        rod([0,-.12,0],[0,.025,0],r*1.11,dark,32,'metal');
        rod([0,.025,0],[0,.045,0],r,'#e2dfcd',32);
        for(let i=0;i<12;i++){
          const a=PI*i/6,dx=sin(a)*r,dz=cos(a)*r;
          rod([dx*.78,.052,dz*.78],[dx*.94,.052,dz*.94],r*.028,dark,4);
        }
        rod([0,.063,0],[-r*.55,.063,-r*.21],r*.04,dark,6);
        rod([0,.068,0],[r*.68,.068,r*.39],r*.026,dark,6);
        rod([0,.07,0],[.05*r,.07,-.92*r],r*.011,'#b23723',5);
      });
    }
    // In the south-up plan the tree-lined west path is on the right.
    // Keep these lanes below the wall and short of the separate town mesh.
    function perimeter(){
      const [[east,south],[west]]=scaled(site.outline);
      const end=site.outline.at(-1)[1]*u,mid=(south+end)/2;
      floor((east+west)/2,(end-15)/2,-.19,190,end+15,'#716b50','soil');
      function lane(length,width,spacing,overhang=0){
        // The wall runs along local X. Positive Y points off campus.
        floor(0,width/2,-.13,length+overhang,width,'#646461','asphalt');
        floor(0,.48,-.071,length,.96,'#aaa59a','concrete');
        floor(0,.99,-.085,length,.126,'#716e68','metal');
        floor(0,width-.17,-.118,length+overhang,.089,'#c5c0aa','paint');
        for(let i=4;i<length-1;i+=12){
          floor(i-length/2,.956,-.067,.58,.203,steel,'metal');
          for(let j=-3;j<=3;j++)floor(i-length/2+j*.072,.956,-.064,.038,.192,frame,'metal');
        }
        // Distant silhouettes use just a few branches and muted crowns.
        for(let i=4;i<length-4;i+=spacing*(.81+random()*.38)){
          const x=i-length/2,y=width+1.35+random()*1.28,h=3.9+random()*3.2;
          const fork=[x+.13,y,h*.45],r=h*.29;
          rod([x,y,-.2],fork,.127,'#504338',4,'wood');
          for(let j=0;j<3;j++){
            const a=i+j*2.1,t=[x+r*.65*cos(a),y+r*.65*sin(a),h*(.7+j*.09)];
            rod(fork,t,.063,'#53463a',3,'wood');
            if(j===2||!j&&spacing<10)oval(...t,r,r*.81,r*.86,['#52563e','#656947','#797147','#494d34'][Math.floor(random()*4)],'leaf');
          }
          shade(x,y,-.184,r*2.7,r*2.1,.53);
        }
      }
      local(west,mid,0,-PI/2,()=>lane(end-south,4.28,5.1));
      local(east,mid,0,PI/2,()=>lane(end-south,3.64,14));
      local((east+west)/2,south,0,PI,()=>lane(west-east,4.18,10.8,68));
      for(const x of [east-17,west+17])floor(x,end+1.78,-.13,34,3.56,'#646461','asphalt');
    }
    function grounds(){
      // The street module owns the actual approach. This recessed continuation
      // only shows at the edge of the stand-alone campus view.
      floor(68,87,-.34,197,209,'#766f60','soil');
      floor(gate.x,gate.y+4,-.21,132,8.1,'#6b6c6a','asphalt');
      const end=gate.y/u;
      const outline=site.outline.map(([x,y],i)=>{
        if(y<=end)return [x,y];
        if(i===3){
          const [a,b]=site.outline[i+1];
          x+=(a-x)*(y-end)/(y-b);
        }
        return [x,end];
      });
      const [cx,cy,cw,ch,level]=site.sideCourt;
      const opening=[rect({x:cx,y:cy,w:cw,h:ch})];
      poly(scaled(outline),0,'#9d9b90','concrete',opening);
      around(scaled(outline),0,false,(d,i)=>{
        if(i===2)return;
        const opening=i===0?(434+12)*u/2-spots.south.x:i===1?((outline[1][1]+end)/2-205)*u:null;
        const wall=(x,l)=>{
          box(x,0,0,l,.26,.74,'#989587',0,'concrete');
          box(x,0,.74,l,.31,.065,'#bbb9b1',0,'concrete');
          box(x,0,1.5,l,.04,.049,steel);
          const count=Math.ceil(l/.32);
          for(let k=0;k<=count;k++)box(x-l/2+l*k/count,0,.8,.034,.034,.7,steel);
        };
        if(opening===null)wall(0,d);
        else{
          const left=d/2+opening-2;
          wall((opening-2-d/2)/2,left);
          wall((opening+2+d/2)/2,d-left-4);
          for(const side of [-1,1])box(opening+side*2,0,0,.4,.55,1.83,trim,0,'concrete');
          sign(opening+2,-.287,1.43,.5,.21,i?'西門':'南門','#444442','#fff4d6',PI);
        }
      });
      poly(scaled([[38,369],[154,369],[154,391],[341,391],[341,539],[251,539],
        [225,505],[266,492],[220,455],[184,480],[135,464],[135,390],[38,390]]),.009,'#a78e7b','tile',opening);
      box((cx+cw/2)*u,(cy+ch/2)*u,-.37,cw*u,ch*u,.37+level,'#997d5d',0,'soil');
      for(const [x,y,w,h] of fixtures.courtWalls){
        const length=(w+h)*u;
        local((x+w/2)*u,(y+h/2)*u,level,w?0:PI/2,()=>{
          box(0,0,0,length,.36,.86,'#a39a8b',0,'concrete');
          box(0,0,.86,length+.15,.45,.08,'#d3cbbb',0,'concrete');
          for(let i=1;i<length;i+=1.5){
            box(i-length/2,0,.03,.016,.365,.82,'#756b58');
            if(!w)oval(i-length/2,0,1.03,.81,.37,.28,'#545a37','leaf');
          }
        });
      }
      // Patched pavers follow the same 2.55 tiles/m as the material shader.
      for(let i=0;i<110;i++){
        const x=(Math.floor((273+random()*62)*u*2.55)+.5)/2.55;
        const y=(Math.floor((394+random()*142)*u*2.55)+.5)/2.55;
        floor(x,y,.011,.391,.391,i%2?'#9c8676':'#b19b88','tile');
        if(i%5===0)shade(x,y,.018,2.92,1.68,.10,random()*PI);
      }
      for(const [x,y,d,l] of [[38,369,96,21],[95,392,11,65],[35,200,53,21]]){
        floor((x+d/2)*u,(y+l/2)*u,.013,d*u,l*u,'#978d7e','brick');
      }
      // Long courses of pale border tile, drains and differently weathered aprons.
      for(const i of [-1,1]){
        const x=gate.x+i*3.38;
        floor(x,465*u,.013,.32,148*u,'#c9bca7','tile');
        floor(x+.18*i,465*u,.015,.043,148*u,'#645c50','metal');
        for(let j=0;j<8;j++){
          const y=(404+j*18)*u;
          floor(x,y,.018,.27,.78,'#53554f');
          for(let k=0;k<11;k++)floor(x,y-.33+.066*k,.02,.235,.022,'#97978c');
        }
      }
      for(let i=0;i<6;i++)floor(304*u,(401+23*i)*u,.016,67*u,.18,'#c3b39e','tile');
      for(const p of fixtures.trees)planter(...p);
      for(const p of fixtures.benches)bench(...p);
      for(const p of fixtures.boards)bulletin(...p);
      for(const [x,y,d,l,a] of fixtures.hedges)hedge(x*u,y*u,d,l,a);
      for(const [x,y,title] of fixtures.signs){
        local(x*u,y*u,0,.091,()=>{
          shade(0,0,.021,1.8,.63,.39);
          box(0,0,0,.089,.083,1.65,steel);
          box(0,0,1.255,1.46,.083,.425,'#594739',0,'wood');
          box(0,0,.016,.43,.39,.141,'#998e7b',0,'concrete');
          sign(0,.048,1.47,1.38,.358,title,'#344c47','#f6eac9');
        });
      }
      const {x,y}=point(fixtures.clock);
      rod([x,y,0],[x,y,3.68],.067,'#493d32',10);
      rod([x,y,0],[x,y,.2],.19,steel,10);
      dial(x,y+.04,4,.42);
    }
    function frontGate(){
      local(gate.x,gate.y,0,0,()=>{
        for(const side of [-1,1]){
          const width=side<0?15.3:29.9;
          const x=side*(5.6+width/2);
          box(x,0,-.18,width,.31,1.51,'#c2bfb1',0,'concrete');
          box(x,0,1.33,width,.39,.07,'#dfdbcf',0,'concrete');
          const span=side<0?1.22:4.05;
          const cx=side*(5.5+span/2);
          box(cx,0,-.18,span,.59,1.99,'#e7e3d6',0,'concrete');
          box(cx,0,1.8,span+.065,.64,.06,'#f0ede2',0,'concrete');
          for(const a of [0,PI]){
            local(cx,0,0,a,()=>{
              if(side>0){
                const dx=a?.184:-.184;
                sign(dx+.017,.302,1.296,3.21,.4,'J-Poku Gakuen','transparent','#9b968a');
                sign(dx,.334,1.32,3.21,.4,'J-Poku Gakuen','transparent','#343434');
              }
              else{
                box(0,.304,.74,.53,.04,.79,dark,0,'metal');
                sign(0,.33,1.29,.51,.19,'学校法人','transparent','#ebd3a3');
                sign(0,.33,.99,.51,.25,'J北学園','transparent','#f5deaa');
              }
            });
          }
          box(side*5.32,0,0,.199,.34,1.86,'#343d3e',0,'metal');
          const rail=5.32-fixtures.opening;
          local(side*(fixtures.opening+rail/2),-.046,0,0,()=>{
            railing(rail,1.52,'#252f32',.125);
            box(0,0,1.18,rail+.03,.074,.115,'#268579',0,'metal');
            for(const x of [-.81,.81])rod([x,-.07,.088],[x,.07,.088],.085,dark,9);
          });
        }
        floor(0,0,.017,11,.45,'#b9b5a9','concrete');
        for(const y of [-.132,.044])floor(0,y,.022,11,.061,'#534d41','metal');
        floor(0,-.48,.02,11,.24,'#5a5a54','metal');
        for(let i=-80;i<=80;i++)floor(i*.067,-.48,.023,.019,.22,'#a09f95','metal');
        local(fixtures.reception.x*u-gate.x,fixtures.reception.y*u-gate.y,0,.17,()=>{
          for(const x of [-.43,.43])box(x,0,0,.047,.054,1.13,steel);
          box(0,0,.4,.96,.1,.76,'#46453c');
          sign(0,.054,.79,.88,.58,'来校者受付','#eee5ce','#723726');
        });
      });
    }

    function windows(d,z,h,brick){
      // Paired panes with aluminium tracks, top lights and a deep head flashing.
      const width=d-(brick?.65:.44),n=Math.max(2,Math.round(width/1.33)),pitch=width/n;
      const sillZ=z+h*.275,H=h*.57;
      panel(0,.017,sillZ-.058,width+.1,H+.109,dark);
      for(let i=0;i<n;i++){
        const x=pitch*(i+.5-n/2);
        const tint=['#4e6975','#4c606d','#566f80','#526b7a','#587180'][Math.floor(random()*5)];
        panel(x,.026,sillZ,pitch-.036,H,tint,'glass');
        if(random()<.25){
          const side=random()>.5?1:-1;
          panel(x+.31*pitch*side,.03,sillZ,pitch*.325,H,'#9b9c92','glass');
          panel(x+.36*pitch*side,.033,sillZ,pitch*.033,H,'#b8b8a4');
        }
        if(i%4===0&&i)box(x-pitch/2,.085,sillZ-.1,.17,.18,H+.2,brick?'#865947':sill,0,brick?'brick':'concrete');
        else panel(x-pitch/2,.041,sillZ,.048,H,frame);
      }
      panel(width/2,.041,sillZ,.049,H,frame);
      panel(0,.044,sillZ+H*.7,width,.052,sill);
      box(0,.058,sillZ-.086,width+.18,.227,.075,sill,0,'metal');
      box(0,.062,sillZ+H,width+.18,.204,.088,trim,0,'concrete');
    }
    function lectureWindows(d,z,h,west){
      // The brick auditorium has deep piers between short groups of panes.
      const bays=Math.round(d/3.32),pitch=d/bays;
      const doorway=spots.hall.y-(buildings.hall.y+buildings.hall.h/2)*u;
      for(let i=0;i<bays;i++){
        const x=(i+.5-bays/2)*pitch;
        if(west&&!z&&Math.abs(x-doorway)<3.54)continue;
        const width=pitch*.67;
        box(x,.077,z+h*.21,width+.16,.18,h*.59,'#453f3c',0,'brick');
        for(let j=-1;j<=1;j++)panel(x+j*width/3,.175,z+h*.23,width/3-.045,h*.555,'#4c5d61','glass');
        panel(x,.185,z+h*.632,width,.069,sill);
        box(x,.123,z+h*.19,width+.21,.28,.11,'#b8ac9b',0,'concrete');
        box(x+pitch/2-.086,.1,z,.184,.222,h,'#995e47',0,'brick');
      }
    }
    function block(ring,z,height,levels,type,holes=[]){
      const brick=type==='brick'||type==='lecture',color=brick?'#a16f58':type==='wood'?'#766654':type==='gym'?'#ab9581':'#d3d3ca';
      const surf=brick?'brick':type==='wood'?'wood':'concrete';
      const wrap=(ring,inside)=>around(ring,z,inside,(d,side)=>{
        panel(0,0,0,d,height,color,surf);
        if(!z){
          panel(0,.016,0,d,.38,'#86877e','concrete');
          if(d>3)shade(0,.19,.022,d*1.18,2,.42);
        }
        if(d>2){
          const h=height/levels;
          for(let i=0;i<levels;i++){
            if(type==='lecture')lectureWindows(d,i*h,h,side===3);
            else if(type!=='gym'||i===levels-1)windows(d,i*h,h,brick);
            if(i)panel(0,.012,i*h-.034,d,.042,brick?'#785344':'#a7a7a1');
          }
          if(type==='gym')for(let i=.56;i<d;i+=3)box(i-d/2,.083,0,.23,.2,height,trim,0,'concrete');
          if(d>8){
            const x=d/2-.15;
            box(x,.109,0,.11,.123,height,'#8f948e',0,'metal');
            for(let i=1;i<height;i+=2.2)box(x,.13,i,.16,.15,.037,steel);
          }
        }
        const parapet=type==='school'||type==='bridge';
        box(0,0,height-.121,d+.08,.19,parapet?.45:.15,sill,0,'concrete');
        if(parapet)box(0,0,height+.328,d+.1,.242,.054,trim,0,'metal');
      });
      wrap(ring,false);
      for(const hole of holes)wrap(hole,true);
      poly(ring,z+height,'#939691','concrete',holes);
      if(z>0)poly(ring,z-.012,'#868885','concrete',holes);
    }
    function portal(x,y,z,angle,title,width=5.2){
      w.cutaway(angle?'building':'prop',()=>local(x,y,z,angle,()=>{
        const d=width-.24;
        box(0,.126,0,width,.19,2.94,'#62686a',0,'metal');
        const leaves=Math.max(4,Math.round(d/1.04));
        for(let i=0;i<leaves;i++){
          const p=d/leaves,dx=(i+.5-leaves/2)*p;
          panel(dx,.232,.113,p-.07,2.19,i%2?'#304854':'#46595e','glass');
          panel(dx,.235,2.36,p-.07,.42,'#5d7274','glass');
          box(dx,.241,.083,p-.032,.036,.16,'#939797',0,'metal');
          box(dx,.249,1.02,p-.045,.043,.078,'#b9b9a3',0,'metal');
          panel(dx,.253,1.24,p-.067,.024,'#d3c79c');
          if(i>0&&i<leaves-1)box(dx+p*(i<leaves/2?.34:-.34),.29,.87,.038,.075,.41,'#dddccc',0,'metal');
        }
        box(0,.242,2.29,width,.11,.081,sill,0,'metal');
        box(0,1,2.87,width+1.01,2.37,.244,trim,0,'concrete');
        box(0,1,3.114,width+1.08,2.42,.061,'#959994',0,'metal');
        for(let i=-3;i<=3;i++)box((width+1)*i/7,1,3.167,.032,2.407,.025,'#b7b9b3',0,'metal');
        box(0,2.203,3.058,width+1.02,.048,.046,steel,0,'metal');
        for(const dx of [d/2-.419,-d/2+.419]){
          panel(dx,.237,1.397,.293,.426,'#ddd9c3');
          for(let i=0;i<6;i++)panel(dx,.24,1.72-i*.048,.25,i===0?.032:.012,i===0?'#97432f':'#82776a');
        }
        box(0,2.196,2.69,2.22,.092,.47,'#514837',0,'metal');
        sign(0,2.25,2.925,2.11,.43,title,'#473e31','#fff0c5');
        for(const side of [-1,1]){
          box(side*width/2,.285,0,.17,.53,2.87,trim,0,'concrete');
          box(side*width*.27,1.32,2.808,1.23,.123,.066,'#ffebbf');
        }
        floor(0,1.29,.038,width+.87,2.42,'#afad9f','tile');
        floor(0,1,.048,width*.62,1.22,'#424f43','asphalt');
        for(let i=-5;i<=5;i++)floor(0,1+i*.103,.052,width*.62,.014,'#303e38');
        shade(0,.56,.054,width*1.4,3.84,.5);
        // Two bands of yellow tactile paving at the outer edge of the apron.
        for(let i=-4;i<=4;i++)floor(i*.304,2.227,.046,.29,.28,'#c9aa51','tile');
      }));
    }
    function auditorium(width){
      const silver='#c4c8c6',wine='#5d2630';
      // A polished stone reveal replaces the canopy on the classroom doors.
      box(0,.14,.02,width+.81,.19,4.04,'#391b21',0,'metal');
      for(let i=-3;i<=3;i++){
        const x=i*1.007;
        panel(x,.242,2.83,.997,1.2,i%2?wine:'#632e34','glass');
        if(Math.abs(i)>1)for(let j=0;j<3;j++)
          panel(x,.242,.07+j*.92,.997,.908,(i+j)%2?wine:'#52252a','glass');
      }
      box(0,.234,4.03,width+.93,.36,.084,'#88474b',0,'metal');
      box(0,.264,2.75,3.12,.17,.08,'#35181d',0,'metal');
      sign(0,.265,3.39,2.82,.56,'J北講堂','transparent','#fff1d2');
      sign(2.05,.267,1.48,.61,.32,'講堂','#4c2527','#f2e2c5');
      box(0,.238,.063,3.024,.063,2.69,silver,0,'metal');
      for(const s of [-1,1]){
        const x=s*.728;
        panel(x,.278,.26,1.31,1.94,'#425661','glass');
        panel(x,.278,2.32,1.31,.345,'#64777a','glass');
        panel(x,.282,1.024,1.31,.092,silver);
        panel(x+s*.55,.283,.26,.075,1.94,'#778888','glass');
        panel(s*1.53,.273,.072,.058,2.686,'#a86358');
        // Two C-shaped pulls, each fixed to its own leaf.
        let prev;
        for(let i=0;i<=9;i++){
          const a=(i/9-.5)*PI,b=[s*(.104+.156*cos(a)),.444,1.08+.187*sin(a)];
          if(i===0||i===9)rod([b[0],.274,b[2]],b,.024,steel,6);
          if(i)rod(prev,b,.026,'#d9ddda',6,'metal');
          prev=b;
        }
        const post=s*(width/2+.24);
        for(const y of [1.65,2.2])rod([post,y,.044],[post,y,.92],.032,silver,6,'metal');
        rod([post,1.595,.939],[post,2.26,.939],.043,'#e0e3df',8,'metal');
      }
      panel(0,.281,.065,.018,2.66,'#2f3b42');
      floor(0,1.32,.069,6.82,2.24,'#b8b7ac','tile');
      for(let i=0;i<4;i++)box(0,2.46+i*.136,-.02,6.82,.136,.089-i*.012,'#c6c5bd',0,'concrete');
      shade(0,.46,.074,6.75,1.42,.48);
    }
    function sculptureCourt(){
      // Keep both stone bases within the existing setback of the office wall.
      box(-6.1,.115,.016,5.33,.179,3.29,'#91533f',0,'brick');
      box(-6.1,.132,.024,5.34,.225,.207,'#8d8279',0,'concrete');
      for(const s of [-1,1]){
        const shrub=-6.1+s*2.06,x=-6.1+s*.9;
        box(shrub,.51,0,.85,.59,.25,'#a0998d',0,'concrete');
        box(shrub,.51,.25,.79,.51,.074,'#51422c',0,'soil');
        for(let i=0;i<4;i++)oval(shrub,.496,.68+i*.49,.42-i*.019,.302,.534,
          ['#374531','#445634','#4d603e','#566b3c'][i],'leaf');
        shade(x,.51,.015,2.32,1.23,.62);
        box(x,.51,.018,1.08,.697,.155,'#76736e',0,'concrete');
        box(x,.51,.173,.95,.633,.12,'#b5b0a8',0,'concrete');
        box(x,.51,.293,.789,.528,.96,'#93918e',0,'concrete');
        panel(x,.781,.686,.426,.304,'#4b3b32','metal');
        box(x,.51,1.253,.899,.615,.098,'#b7b4af',0,'concrete');
        // Deliberately plain cast silhouettes, no portrait or name plate.
        const green=s>0?'#39665b':'#416e5e';
        box(x,.51,1.35,.54,.406,.109,'#254439',0,'metal');
        oval(x,.51,1.552,.368,.203,.177,green,'metal');
        oval(x,.51,1.657,.218,.171,.212,'#33584f','metal');
        oval(x,.53,1.88,.147,.146,.198,green,'metal');
      }
    }
    function gable(b,z,pitch,color){
      const d=b.w*u,l=b.h*u;
      local((b.x+b.w/2)*u,(b.y+b.h/2)*u,z,0,()=>{
        for(const side of [-1,1]){
          const x=side*(d/2+.18),y=l/2+.18;
          quad([x,-y,0],[x,y,0],[0,y,pitch],[0,-y,pitch],color,'metal');
          tri([-d/2,side*l/2,0],[d/2,side*l/2,0],[0,side*l/2,pitch],sill,'stucco');
          for(let i=-y;i<=y;i+=1.2)rod([0,i,pitch],[x,i,.02],.03,'#8a8a84',4);
        }
        box(0,0,pitch-.034,.19,l+.42,.093,sill,0,'metal');
      });
    }
    function tower(){
      const b={x:324,y:373,w:21,h:20.65},width=b.w*u,depth=b.h*u,height=21.3;
      const x=(b.x+b.w/2)*u,y=(b.y+b.h/2)*u;
      box(x,y,0,width,depth,height,'#e1e0d6',0,'concrete');
      local(x,y+depth/2,0,0,()=>{
        panel(-width*.378,.026,0,.61,height-.48,'#45535a','glass');
        for(let i=0;i<6;i++)panel(-width*.378,.037,.92+i*3.4,.64,.22,sill);
        for(let i=0;i<8;i++)panel(0,.01,i*2.66,width,.03,'#c4c4bf');
        const crest=globalThis.document?.getElementById('crest');
        if(crest?.complete&&crest.naturalWidth)sign(.32,.045,17.65,3.59,3.59,crest);
        sign(.32,.041,15.62,3.29,.68,'J-Poku','transparent','#2b3438');
        sign(.32,.041,2.39,2.1,.4,'J北学園','transparent','#49403b');
      });
      dial(x-width/2-.16,y,18.7,.99,PI/2);
      gable(b,height,1.94,'#404449');
    }
    function garden(x,y){
      const a=x*u,b=y*u;
      floor(a,b,.012,8.7,10.8,'#8e7760','brick');
      box(a,b,.014,4.34,4.34,.23,'#bcb7a7',0,'concrete');
      floor(a,b,.245,4.02,4.02,'#65543a','soil');
      local(a,b,.165,0,()=>bareTree(8.7));
      for(const s of [-1,1]){
        hedge(a+s*2.36,b,.88,4.62);
        bench(x,y+12*s,s<0?0:PI);
      }
    }
    function crossing([x,y,w,h]){
      const mid=(x+w/2)*u;
      // Glazed central passage, with two narrower open walks. There is no
      // ground-level infill under the bridges.
      box(mid,(y+h/2)*u,3.17,w*u,h*u,.23,'#bab6ad',0,'concrete');
      block(rect({x,y:y+h*.22,w,h:h*.56}),3.4,3.4,1,'bridge');
      for(const edge of [y+.41,y+h-.41]){
        local(mid,edge*u,3.4,0,()=>railing(w*u,1.05,steel,.18));
        box(mid,edge*u,2.98,w*u,.23,.39,'#c7c5bc',0,'concrete');
      }
      for(let i=-1;i<=1;i++)box(mid+i*2.08,(y+h/2)*u,3.11,.134,1.06,.057,trim,0,'metal');
      floor(mid,(y+h/2)*u,.012,w*u,h*u,'#8f8377','tile');
    }
    function wings(){
      const {junior,senior,common,arts,hall,budo,archery}=buildings;
      const upper=JohokuLocations3D.roof(),base=10.2;
      // Join the common, arts and senior blocks below the mapped eaves. Keep
      // both open stair wells clear instead of filling the bounding rectangle.
      const footprint=scaled([[common.x,common.y],[arts.x,common.y],[arts.x,arts.y],
        [senior.x,arts.y],[senior.x,senior.y],[senior.x+senior.w,senior.y],
        [senior.x+senior.w,senior.y+senior.h],[senior.x,senior.y+senior.h],
        [senior.x,arts.y+arts.h],[arts.x,arts.y+arts.h],[arts.x,common.y+common.h],
        [common.x,common.y+common.h]]);
      block(footprint,0,base,3,'school',upper.holes);
      block(upper.outline,base,JohokuPlateau.school.h-base,2,'school',upper.holes);
      garden(311,321);
      // The 2007 aerial shows a shallow link on one side of the junior
      // garden. Keep its solid ground perimeter and the taller U above it.
      const court={x:65,y:295,w:33,h:41};
      block(rect(junior),0,6.8,2,'school',[rect(court)]);
      block(scaled([[39,257],[122,257],[122,370],[39,370],[39,336],[98,336],[98,295],[39,295]]),
        6.8,3.4,1,'school');
      garden(81,314);
      // The gym rises above the common-wing terrace beside the glass link.
      const gym={x:154,y:297,w:48,h:91};
      block(rect(gym),base,3.7,1,'gym');
      gable(gym,base+3.7,.47,'#626669');
      block(rect({x:293,y:374,w:31,h:19}),base,3.4,1,'school');
      for(const p of fixtures.doors){
        if(p.id==='hall')w.when(key=>key!=='hall',()=>local(p.x*u,p.y*u,0,p.angle,()=>auditorium(p.width)));
        else portal(p.x*u,p.y*u,p.level,p.angle,p.title,p.width);
        if(p.id==='office')w.cutaway('prop',()=>local(p.x*u,p.y*u,0,p.angle,sculptureCourt));
      }
      for(const [x,y,d,,z] of fixtures.columns)if(z!==undefined)box(x*u,y*u,z+.035,d,d,2.835,sill,0,'metal');
      tower();
      w.when(key=>key!=='hall',()=>{
        block(rect(hall),0,9.28,2,'lecture');
        gable(hall,9.28,.84,'#e6e6df');
      });
      // Two pale metal roofs and a lower connecting bay along the east road.
      const wing=(budo.h-21)/2;
      for(const y of [budo.y,budo.y+budo.h-wing]){
        const room={...budo,y,h:wing};
        block(rect(room),0,8.18,2,'gym');
        gable(room,8.18,1.04,'#9eaca2');
      }
      block(rect({...budo,y:budo.y+wing,h:21}),0,6.45,2,'brick');
      block(rect(archery),0,3.75,1,'wood');
      gable(archery,3.75,1.19,'#464440');
      block(scaled(site.office),0,6.9,2,'brick');
      for(const bridge of site.bridges)crossing(bridge);
      for(const [x,y,z] of [[61,269,10.2],[72,343,10.2],[174,262,19.85],[349,310,19.85],[352,352,19.85]]){
        box(x*u,y*u,z,3.8,2.15,1.6,'#bfbeb2',0,'concrete');
        for(let i=0;i<6;i++)box(x*u,y*u+1.08,z+.33+i*.12,2.9,.12,.072,'#6f7776',0,'metal');
      }
    }
    function landing(){
      const width=atrium.w*u,depth=atrium.h*u;
      box(0,0,-3.4,width,depth,3.4,'#aba99e',0,'concrete');
      floor(0,0,.002,width,depth,'#674f44');
      // Pairs of rectangular pavers alternate orientation on the sheltered landing.
      const pitch=width/36,tones=['#955d4e','#935846','#895649','#a16854','#975f50'];
      for(let i=0;i<36;i++)for(let j=0;j<20;j++){
        const x=(i+.5)*pitch-width/2,y=(j+.5)*pitch-depth/2;
        const across=(i+j)%2;
        for(const s of [-1,1]){
          const half=s*pitch*.25;
          floor(x+(across?0:half),y+(across?half:0),.004,pitch-.013,pitch/2-.012,
            tones[(i*13+j*j+7+s)%5],'concrete',across?0:PI/2);
        }
      }
      const drain=-depth/2+.24;
      floor(0,drain,.008,width,.236,'#474942','metal');
      for(const s of [-1,1])floor(0,drain+s*.107,.011,width,.029,'#cccec6','metal');
      for(let i=-99;i<=99;i++)floor(i*.078,drain,.013,.028,.188,'#bfc0ba','metal');
      // The cross brace sits against the rear wall, opposite the pitch steps.
      w.cutaway('building',()=>local(0,depth/2,0,0,()=>{
        box(0,-.28,3.17,7.52,.41,.22,trim,0,'concrete');
        for(const s of [-1,1]){
          box(s*3.6,-.28,0,.36,.41,3.18,sill,0,'concrete');
          const a=-s*3.46,b=s*3.46,y=-.426+s*.01;
          quad([a,y,0],[b,y,3],[b,y,3.34],[a,y,.34],'#cdc9bc','concrete');
          quad([a,y,0],[a,-.14,0],[b,-.14,3],[b,y,3],'#9c9b93','concrete');
          quad([a,y,.34],[a,-.14,.34],[b,-.14,3.34],[b,y,3.34],trim,'concrete');
        }
      }));
    }
    function festivalWork(){
      const navy='#112a4e',gold='#ecb94d',ivory='#ffe5a2',back=atrium.h*u/2;
      // Keep every painted layer below the actor contact shadows at +18 mm.
      for(let i=-2;i<=2;i++){
        const x=i*1.74;
        floor(x,0,.006,1.745,4.89,i%2?'#2361a4':'#2b72b6','paint');
        floor(x-.86,0,.007,.044,4.89,'#184882');
        for(const s of [-1,1]){
          floor(x,s*2.374,.007,1.725,.038,'#4588c2');
          floor(x-.79,s*2.39,.008,.061,.061,'#b3bcb8');
        }
      }
      floor(.02,.037,.008,7.57,3.81,'#102039');
      floor(0,0,.009,7.54,3.79,navy,'paint');
      for(const s of [-1,1]){
        floor(0,s*1.714,.01,7.23,.047,gold);
        floor(s*3.58,0,.01,.037,3.41,gold);
      }
      poly(Array.from({length:38},(_,i)=>{
        const a=i*PI/19;
        return [1.35+cos(a),-.491+sin(a)];
      }),.011,gold,'paint');
      for(let i=0;i<3;i++)floor(1.35,-.52+i*.18,.012,2.12,.057,navy);
      local(2.04,.847,0,-.315,()=>{
        floor(0,0,.012,1.96,.64,'#e3aa53','paint');
        for(const s of [-1,1])floor(s*.974,0,.013,.133,.133,navy,'',PI/4);
        for(let i=-2;i<=2;i++)floor(.057*i+.539,0,.013,.022,.47,navy);
        for(let i=0;i<3;i++)floor(-.18,.152*i-.149,.013,1.072,.058,navy);
      });
      // Broad hand-painted strokes on the ground, in the pupil's view.
      function stroke(...points){
        for(let i=2;i<points.length;i+=2){
          const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y;
          floor((x+dx/2)*.106,(y+dy/2)*.106,.014,Math.hypot(dx,dy)*.106+.055,
            .127,ivory,'paint',Math.atan2(dy,dx));
        }
      }
      local(-3.16,-.81,0,-.02,()=>{
        stroke(5.6,1,14.8,1);
        stroke(10.9,1,10.9,10.8,10.4,12.8,9,14.1,6.8,14.67,4.47,14.26,2.8,12.81,2.25,10.89);
        stroke(10.25,1,10.25,10.74,9.77,12.5,8.72,13.7);
        stroke(1.2,10.89,3.48,10.89);
      });
      local(-1.23,-.82,0,.015,()=>{
        stroke(5.7,.8,5.7,15);stroke(.1,5.3,5.7,5.3);stroke(.1,13.2,5.7,10.86);
        stroke(9.45,.57,9.45,13.3,10.4,14.45,14.56,14.45,15.24,11.9);
        stroke(15.28,4.11,9.51,8);
      });
      // Satchels are against the rear and side walls, outside both exit lanes.
      function bag(x,y,yaw,i){
        local(x,y,.005,yaw+.11*sin(i*7),()=>{
          const fabric=i%3?'#171b22':'#222831';
          shade(0,0,0,.78,.58,.64);
          box(0,0,0,.334,.24,.366,fabric);
          oval(0,0,.36,.179,.122,.11,fabric);
          box(0,0,.472,.117,.042,.042,'#33383e');
          box(0,-.139,.046,.295,.069,.192,'#292e35');
          box(0,-.172,.203,.279,.012,.016,'#575e63');
          for(const s of [-1,1])box(s*.082,.124,.046,.046,.03,.347,'#353940');
        });
      }
      for(let i=0;i<14;i++)bag(-5.25+i*.585,back-.59,0,i);
      for(let i=0;i<4;i++)bag(atrium.w*u/2-.5,back-.75-i*.57,-PI/2,i);
      for(const s of [-1,1]){
        const x=s*(steps.w*u/2+.53),y=6.55-steps.h*u-back;
        if(s<0){
          panel(x,y+.28,.79,.98,.73,'#e6e0c8');
          sign(x,y+.286,1.285,.92,.354,'J北祭','transparent',navy);
          panel(x,y+.286,.849,.739,.227,gold);
          JohokuLandmarks.stationPanel(w,x,y+.292,.962,.03);
        }
        for(let i=-1;i<=1;i++){
          const a=x+.315*i,b=y+.41,color=i<0?ivory:i>0?gold:navy;
          rod([a,b,0],[a,b,.29],.123,'#929999');
          rod([a,b,.28],[a,b,.31],.132,'#c0c4c0');
          rod([a,b,.31],[a,b,.313],.114,color);
          rod([a,b,.3],[a+.124,b-.068,.557],.014,'#b99566',5);
          for(let j=0;j<6;j++)floor(s*(3.84+random()*.43),-2.27+random()*.78,.012,
            .036,.063,color,'paint',random()*PI);
        }
      }
    }
    function stairs(){
      const x=(steps.x+steps.w/2)*u,d=steps.w*u,tread=steps.h*u/20,y=steps.y*u;
      local(x,(atrium.y+atrium.h/2)*u,3.4,0,landing);
      // Continue the side beams across the two round columns. The middle
      // of the terrace stays open to daylight behind this narrow canopy.
      const beam=y+6.55;
      box(x,beam,6.53,d+.49,.612,.316,'#d1cfc4',0,'concrete');
      box(x,beam,6.818,d+.51,.812,.204,'#bbb9ae',0,'concrete');
      for(let i=-3;i<=3;i++)box(x+1.29*i,beam,6.481,1.26,.14,.048,'#f0e7ce',0,'metal');
      for(const [cx,cy,width,,z] of fixtures.columns){
        if(z!==undefined)continue;
        const at=cx*u,dy=cy*u;
        const edge=x+Math.sign(at-x)*atrium.w*u/2;
        rod([at,dy,3.402],[at,dy,6.79],width/2,'#d6d2c7',16,'concrete');
        rod([at,dy,3.402],[at,dy,3.52],.313,'#82817a',12,'metal');
        box((at+edge)/2,dy,6.526,Math.abs(at-edge)+.62,.61,.31,'#c4c1b9',0,'concrete');
        box((at+edge)/2,dy,6.82,Math.abs(at-edge)+.75,1.47,.19,'#aaa9a2',0,'concrete');
        box((at+edge)/2,dy,6.48,1.44,.128,.046,'#faf0ce');
        shade(at,dy,3.41,1.46,1.33,.47);
      }
      for(let i=0;i<20;i++){
        box(x,y+(i+.5)*tread,-.029,d,tread,.029+.17*i,'#b4b3aa',0,'concrete');
        floor(x,y+(i+.12)*tread,.004+i*.17,d,.039,'#655f58');
      }
      for(const side of [-1,1]){
        const a=x+side*d/2;
        for(let i=0;i<=20;i+=4)rod([a,y+tread*i,.17*i],[a,y+tread*i,.17*i+1.02],.038,steel,6);
        for(const z of [.51,1.02])rod([a,y,z],[a,y+tread*20,3.4+z],.048,steel);
        const l=(atrium.w-steps.w)*u/2;
        local(a+side*l/2,y+20*tread,3.4,0,()=>railing(l,1.05));
      }
      if(festival)local(x,(atrium.y+atrium.h/2)*u,3.4,0,festivalWork);
    }

    function basketHardware(){
      const mesh='#305e50',pole='#386656';
      for(const [x,y,dx,dy] of fixtures.mesh){
        local(x*u,y*u,0,dy?PI/2:0,()=>{
          const length=(dx+dy)*u,h=3.27,n=Math.ceil(length/2.55);
          for(let i=0;i<=n;i++){
            box(length*i/n,0,0,.082,.082,h+.08,pole,0,'metal');
            box(length*i/n,0,0,.165,.165,.23,sill,0,'concrete');
          }
          for(const z of [.095,1.54,h])box(length/2,0,z,length,.064,.053,pole,0,'metal');
          // Very thin diagonal strips let you see the pitch through the diamonds.
          for(const side of [-1,1])for(let i=-h;i<length;i+=.207){
            const a=Math.max(0,-i),b=Math.min(h,length-i);
            const z=t=>side===1?t:h-t;
            quad([i+a,0,z(a)],[i+a+.009,0,z(a)],[i+b+.009,0,z(b)],[i+b,0,z(b)],mesh,'metal');
          }
        });
      }
      const b=site.basketball;
      local((b.x+b.w)*u,(b.y+b.h/2-b.opening/2)*u-1.41,0,-PI/2,()=>{
        box(0,0,1.71,2.58,.095,.52,dark);
        sign(0,.052,1.97,2.5,.46,'屋外バスケットコート','#233d3c','#eee5c8');
      });
      for(const [x,y,side] of fixtures.hoops)local(x*u,y*u,0,side>0?PI:0,()=>{
        const rust='#c95531';
        box(0,0,0,.31,.32,.21,sill,0,'concrete');
        rod([0,0,.2],[0,0,3.43],.072,steel,8,'metal');
        rod([0,0,3.42],[0,.91,3.42],.058,steel,8,'metal');
        for(const dx of [-.63,.63])rod([0,0,2.28],[dx,.88,3.26],.039,steel,5);
        box(0,.91,2.91,1.76,.087,1.08,'#e5e1d5',0,'metal');
        panel(0,.958,3.04,.61,.46,rust);
        panel(0,.961,3.079,.53,.381,trim);
        box(0,1.037,3.027,.172,.184,.055,rust);
        const ring=(i,r,z)=>[r*cos(i*PI/9),1.324+r*sin(i*PI/9),z];
        for(let i=0;i<18;i++){
          rod(ring(i,.229,3.05),ring(i+1,.229,3.05),.018,rust,5);
          for(const j of [-1,1])rod(ring(i,.224,3.034),ring(i+j*3,.133,2.689),.007,'#e0ded2',3);
        }
        shade(.03,0,.035,.91,.64,.49);
      });
    }

    function playingFields(){
      const chalk='#ede4d2',line=(x,y,width,height)=>floor(x,y,.031,width,height,chalk,'paint');
      function arc(x,y,r,a=0,b=2*PI){
        const pt=(th,r)=>[x+r*cos(th),y+r*sin(th),.032];
        for(let i=0;i<28;i++){
          const t=a+i*(b-a)/28,q=t+(b-a)/28;
          quad(pt(t,r),pt(q,r),pt(q,r-.079),pt(t,r-.079),chalk,'paint');
        }
      }
      function stripe(a,b,h,color){
        rod([0,a,h],[0,b,h],.053,color,6);
      }
      function goal(type){
        if(type==='rugby'){
          stripe(-2.36,2.36,2.71,trim);
          for(const side of [-1,1]){
            const y=side*2.36;
            rod([0,y,0],[0,y,7.33],.085,trim);
            rod([0,y,0],[0,y,1.61],.198,'#31405e',8);
            rod([0,y,.88],[0,y,.98],.202,'#e1bc53',8);
            rod([0,y,7.23],[0,y,7.39],.087,'#b35733');
            shade(.05,y,.031,.96,.89,.53);
          }
          return;
        }
        const hand=type==='handball',width=hand?2.9:4.4,h=hand?1.86:2.18;
        for(const side of [-1,1]){
          const y=side*width/2;
          rod([0,y,0],[0,y,h],.051,trim);
          rod([0,y,.06],[1.22,y,.06],.037,frame);
          rod([0,y,h],[.79,y,h-.11],.032,frame);
          rod([.79,y,h-.11],[1.22,y,0],.032,frame);
          if(hand)for(let i=0;i<=8;i+=2)rod([0,y,h*i/9],[0,y,h*(i+1)/9],.055,'#be3728');
        }
        stripe(-width/2,width/2,h,trim);
        if(hand)for(let i=1;i<14;i+=2)stripe(width*(i/15-.5),width*((i+1)/15-.5),h,'#be3728');
        for(let i=0;i<=24;i++){
          const y=width*(i/24-.5);
          rod([1.22,y,.06],[.79,y,h-.11],.008,sill,3);
          rod([.79,y,h-.11],[0,y,h],.008,sill,3);
        }
        for(let i=0;i<=12;i++){
          const x=1.22-.43*i/12,z=.06+(h-.17)*i/12;
          rod([x,-width/2,z],[x,width/2,z],.008,sill,3);
        }
      }
      const {x,y,w,h}=ground;
      poly(scaled([[x,y],[x+w,y],[x+w,y+h],[steps.x+steps.w,y+h],
        [steps.x+steps.w,steps.y],[steps.x,steps.y],[steps.x,y+h],[x,y+h]]),.016,'#a18c72','soil');
      for(let i=0;i<590;i++){
        const a=(x+random()*w)*u,b=(y+random()*h)*u,r=random();
        if(a>=steps.x*u&&a<=(steps.x+steps.w)*u&&b>=steps.y*u)continue;
        floor(a,b,.019,.032+r*.14,.011+random()*.051,i%3?'#957752':'#c7a981','soil',r*PI);
      }
      for(let i=0;i<3;i++){
        const y=(ground.y+ground.h-.88-i*1.36)*u;
        for(const dx of [185,354])floor(dx*u,y,.023,12,.036,chalk,'paint');
      }
      for(const [type,b] of Object.entries(courts)){
        const width=b.w*u,length=b.h*u;
        local((b.x+b.w/2)*u,(b.y+b.h/2)*u,0,0,()=>{
          // Cleat tracks and compacted dirt around the goal mouths.
          for(let i=0;i<75;i++){
            const dx=(random()-.5)*width,dy=(random()-.5)*length,a=random()*PI;
            shade(dx,dy,.019,.77+random()*2.4,.21+random()*.88,.04+random()*.106,a);
            for(let j=0;j<4;j++)floor(dx+random()*.26,dy+random()*.16,.023,.064+random()*.1,.019,
              j%2?'#8a755e':'#b09b80','soil',a);
          }
          for(const side of [-1,1]){
            shade(side*(width/2-.77),0,.021,3.5,5.3,.21);
            line(0,side*length/2,width,.083);
            line(side*width/2,0,.083,length);
            local(side*width/2,0,0,side<0?PI:0,()=>{
              goal(type);
              if(type==='soccer'){
                for(const [d,l] of [[1.85,8.8],[4.98,12.16]]){
                  line(-d,0,.088,l);
                  for(const s of [-1,1])line(-d/2,s*l/2,d,.088);
                }
                arc(-4.98,0,1.77,PI/2,1.5*PI);
              }else if(type==='handball'){
                arc(0,0,3.79,PI/2,1.5*PI);
                line(-4.51,0,.087,1.12);
              }else{
                line(-width*.21,0,.083,length);
                for(const x of [-width*.38,-width*.1])for(let i=-5;i<=5;i++)line(x,i*length/11,.077,.72);
              }
            });
            if(type!=='handball')for(const s of [-1,1]){
              const x=side*width/2,y=s*length/2;
              rod([x,y,0],[x,y,1.37],.018,trim,5);
              tri([x,y,1.37],[x-.37,y+.087,1.18],[x,y,1.06],type==='rugby'?'#304787':'#c06e27');
            }
          }
          line(0,0,.083,length);
          if(type==='soccer')arc(0,0,2.89);
          const name={soccer:'サッカー部',rugby:'ラグビー部',handball:'ハンドボール部'}[type];
          for(const dx of [-1.8,-.9,0,1.4]){
            const dy=-length/2-.49;
            shade(dx,dy,.024,.54,.48,.46);
            box(dx,dy,.023,.283,.283,.045,'#6a5042');
            for(let i=0;i<6;i++)rod([dx,dy,.061+i*.051],[dx,dy,.112+i*.051],
              .12-i*.017,i===3?'#ebe6d5':'#c65525');
          }
          if(type==='rugby'){
            for(let i=0;i<3;i++){
              const dx=-width/2+.85+i*.36,dy=length/2+.56;
              shade(dx,dy,.019,.53,.37,.69);
              oval(dx,dy,.131,.167,.115,.108,'#dfdbcd');
              for(const s of [-1,1])oval(dx+s*.085,dy,.134,.022,.106,.094,'#274263');
            }
          }
          local(-width/2-.54,-length/2-.54,0,0,()=>{
            for(const dx of [-.78,.78])box(dx,0,0,.045,.042,.96,steel);
            box(0,0,.45,1.73,.07,.55,'#37433b');
            sign(0,.048,.724,1.68,.42,name,'#354137','#ecdec7');
            shade(.07,.08,.025,2.1,.74,.38);
          });
        });
      }
      const b=site.basketball;
      floor((b.x+b.w/2)*u,(b.y+b.h/2)*u,.02,b.w*u,b.h*u,'#486c70','asphalt');
      for(const dx of [.25,.75]){
        local((b.x+b.w*dx)*u,(b.y+b.h/2)*u,0,0,()=>{
          const d=b.w*u*.424,l=b.h*u-3.08;
          floor(0,0,.024,d,l,'#62878a','asphalt');
          line(0,0,d,.068);arc(0,0,.95);
          for(const side of [-1,1]){
            line(d/2*side,0,.071,l);
            local(0,side*l/2,0,side>0?PI:0,()=>{
              line(0,0,d,.067);
              floor(0,1.26,.028,2.38,2.54,'#527476','asphalt');
              for(const x of [-1.19,1.19])line(x,1.26,.068,2.54);
              line(0,2.53,2.38,.068);
              arc(0,2.53,.856);
              arc(0,0,3.68,0,PI);
            });
          }
        });
      }
      for(const [x,y,width,length,level=0] of site.tennis){
        const d=Math.min(width,length)*u*.76,l=Math.max(width,length)*u*.81;
        local((x+width/2)*u,(y+length/2)*u,level,width>length?PI/2:0,()=>{
          floor(0,0,.02,d*1.27,l*1.19,level?'#ad9873':'#737e69','soil');
          floor(0,0,.023,d,l,level?'#b69f77':'#7b8e7e','soil');
          for(const s of [-1,1]){
            line(s*d/2,0,.057,l);
            line(s*d*.38,0,.057,l);
            line(0,s*l/2,d,.057);
            line(0,s*l*.28,d*.76,.057);
            rod([s*(d/2+.31),0,0],[s*(d/2+.31),0,1.04],.05,steel);
          }
          line(0,0,.057,l*.56);
          const count=Math.floor(d/.107);
          for(let i=0;i<=count;i++)panel((d+.62)*(i/count-.5),0,.06,.015,.9,dark);
          for(let i=0;i<=9;i++)panel(0,0,.06+.1*i,d+.62,.013,dark);
          box(0,0,.96,d+.7,.058,.048,trim);
        });
      }
      for(const x of [165,248,333,415]){
        local(x*u,(ground.y-4)*u,0,0,()=>{
          rod([0,0,0],[0,0,10],.09,frame);
          for(const z of [9.37,9.91]){
            box(0,0,z,2.47,.08,.1,steel);
            for(let i=-2;i<=2;i++){
              box(i*.47,.16,z-.04,.39,.31,.34,'#565c5d',0,'metal');
              panel(i*.47,.327,z,.31,.26,'#d9d8c8');
            }
          }
        });
      }
    }

    function pajero(){
      const {x,y,w,h,angle}=JohokuWalk.car;
      local((x+w/2)*u,(y+h/2)*u,0,angle,()=>{
        const paint=charred?'#282521':'#eeeae1',bumper=charred?'#493d34':'#b3afa2';
        const shadePaint=charred?'#3e352c':'#d5d4cd',rubber='#242323',glass=charred?'#151415':'#28363e';
        const metal=charred?'#514038':'#a8aaac';
        shade(0,0,.028,3.42,6.66,.84);
        shade(0,.16,.029,2.85,5.55,.67);
        if(charred){
          for(let i=0;i<32;i++){
            const dx=random()*2.8-1.4,dy=random()*5.2-2.6;
            shade(dx,dy,.027,.91,1.17,.53);
            floor(dx,dy,.026,.04+random()*.15,.041,'#251e1c','metal',random()*PI);
          }
        }
        // Each horizontal contour is a separate crease in the sheet metal.
        function loft(rows){
          let previous;
          for(const [rx,tail,nose,r,z,color] of rows){
            const ring=[[-rx+r,tail,z],[rx-r,tail,z],[rx,tail+r,z],[rx,nose-r,z],
              [rx-r,nose,z],[-rx+r,nose,z],[-rx,nose-r,z],[-rx,tail+r,z]];
            if(previous)for(let i=0;i<8;i++){
              const j=(i+1)%8;
              quad(previous[j],previous[i],ring[i],ring[j],color,'metal');
            }
            previous=ring;
          }
          const last=rows.at(-1);
          poly(previous.map(p=>[p[0],p[1]]),last[4],last[5],'metal');
        }
        box(0,0,.274,1.49,3.73,.27,rubber);
        loft([[.85,-2.13,2.16,.16,.4],[.91,-2.22,2.23,.14,.58,bumper],
          [.92,-2.19,2.21,.15,.84,bumper],[.89,-2.16,2.18,.09,.91,paint],
          [.87,-2.15,2.16,.12,1.14,paint],[.83,-2.12,2.1,.15,1.197,shadePaint]]);
        loft([[.867,-2.132,1.18,.075,1.12],[.851,-2.13,1.14,.074,1.21,paint],
          [.756,-2.033,.695,.098,1.786,paint],[.79,-2.04,.706,.098,1.82,shadePaint],
          [.744,-2.013,.644,.124,1.86,paint]]);
        quad([-.755,1.145,1.21],[.755,1.145,1.21],[.678,.715,1.774],[-.678,.715,1.774],glass,'glass');
        quad([-.706,-2.135,1.216],[.706,-2.135,1.216],[.656,-2.045,1.729],[-.656,-2.045,1.729],glass,'glass');
        for(const x of [-.29,.29])rod([x-.25,1.15,1.229],[x+.26,1.072,1.331],.015,rubber,5);
        for(const side of [-1,1]){
          for(const [back,nose,top] of [[-2,-.897,-.89],[-.848,.006,.007],[.064,1.016,.601]]){
            quad([side*.859,back,1.214],[side*.859,nose,1.214],
              [side*.766,top,1.743],[side*.766,back+.051,1.743],glass,'glass');
          }
          box(side*.936,.855,1.29,.169,.135,.14,metal);
          rod([side*.83,.81,1.233],[side*1.017,.84,1.262],.04,rubber,6);
          box(side*.899,-.018,.459,.21,2.03,.066,metal);
          box(side*.922,-.009,.809,.023,4.02,.052,rubber);
          for(const y of [-.724,.19])box(side*.901,y,1.069,.041,.146,.041,dark);
          for(const y of [-.879,.048,.983])box(side*.895,y,.87,.011,.017,.273,frame);
          for(const x of [.179,.399,.626])box(side*x,-.66,1.858,.044,2.28,.016,shadePaint);
          box(side*.723,-.68,1.836,.044,2.54,.048,metal);
          for(const y of [-1.36,1.39]){
            shade(side*.831,y,.017,.58,1.02,.65);
            const axle=(a,b,r,color,n=18)=>rod([side*a,y,.436],[side*b,y,.436],r,color,n,'metal');
            axle(.76,.98,.414,rubber);
            axle(.98,1,.334,'#303033');
            axle(1,1.007,.232,metal);
            axle(1.007,1.01,.176,steel);
            axle(1.01,1.04,.067,metal,10);
            for(let i=0;i<7;i++){
              const u=cos(i*PI*2/7),v=sin(i*PI*2/7);
              rod([side*1.013,y+u*.05,.436+v*.05],[side*1.013,y+u*.179,.436+v*.179],.023,metal,4);
            }
            for(let i=0;i<9;i++){
              const a=i*PI/9,b=a+PI/9;
              rod([side*.948,y+.45*cos(a),.45+.45*sin(a)],[side*.948,y+.45*cos(b),.45+.45*sin(b)],.065,bumper,6);
            }
          }
          box(side*.616,2.153,.878,.352,.061,.202,charred?'#383332':'#e8dcbb');
          box(side*.801,2.125,.862,.084,.124,.185,charred?'#32261d':'#e69944');
          box(side*.75,-2.156,.86,.172,.071,.26,charred?'#312623':'#952f20');
          box(side*.75,-2.196,.96,.166,.027,.061,charred?'#514238':'#eca43e');
        }
        box(0,2.201,.481,1.75,.21,.172,bumper);
        box(0,2.227,.743,.897,.044,.347,dark);
        for(let i=0;i<5;i++)box(0,2.252,.772+.069*i,.896,.018,.029,metal);
        box(0,2.264,.877,.083,.02,.092,charred?'#272321':'#b83a29',PI/4);
        box(0,2.316,.536,.406,.035,.176,charred?dark:'#ecebd9');
        rod([0,-2.17,.961],[0,-2.43,.961],.409,rubber,20);
        rod([0,-2.43,.961],[0,-2.448,.961],.259,metal,16);
        if(charred)for(let i=0;i<17;i++)oval(random()*1.21-.6,random()*2.1-1.73,1.855,.18,.27,.042,
          i%2?'#392d25':'#221e1a','soil');
        if(repairing){
          // Leave the roof and tail scorched. The new bonnet hinges at the windscreen.
          const enamel='#f5f0e5';
          quad([-.76,1.16,1.23],[.76,1.16,1.23],[.76,1.64,2.08],[-.76,1.64,2.08],enamel,'metal');
          box(0,1.64,2.067,1.53,.047,.038,enamel,0,'metal');
          box(0,1.66,1.201,1.41,.84,.026,'#171719');
          box(0,1.76,1.23,.68,.42,.116,steel);
          for(let i=-2;i<=2;i++)box(.127*i,1.76,1.35,.049,.366,.026,frame);
          for(const s of [-1,1]){
            rod([s*.64,1.93,1.225],[s*.64,1.587,1.99],.015,frame,6);
            rod([s*.72,1.18,1.23],[s*.72,1.66,2.07],.024,'#bebbb2',6);
            quad([s*.916,.07,.604],[s*.916,.923,.604],[s*.882,.923,1.19],[s*.882,.07,1.19],enamel,'metal');
            for(const dy of [-.46,.46]){
              rod([s*.871,-1.44-dy,1.24],[s*.79,-1.44+dy,1.714],.039,'#edb744',6);
            }
          }
        }
      });
    }

    w.cutaway('prop',grounds);
    w.cutaway('prop',frontGate);
    playingFields();
    w.cutaway('prop',basketHardware);
    w.cutaway('building',wings);
    w.cutaway('prop',stairs);
    w.cutaway('prop',pajero);
    w.cutaway('prop',perimeter);
  }

  // Freeze the horizontal drills that cross the fight, so a runner never
  // switches sides mid-flight. A withdrawal retraces the same path.
  const practices=new WeakMap();
  function practice(trip,time,fighting,person){
    const L=JohokuLocations3D,span=1.8;
    let p=practices.get(trip);
    if(!p&&trip&&fighting){
      p={clock:time,last:time,away:0,out:true};
      practices.set(trip,p);
    }
    if(p&&time>p.last){
      const dt=time-p.last;
      p.last=time;
      p.out=fighting;
      if(fighting)p.away=Math.min(span,p.away+dt);
      else{
        const remaining=p.away-dt*.68;
        p.away=Math.max(0,remaining);
        if(remaining<0)p.clock-=remaining/.68;
      }
    }
    const top=L.plan(L.pitchToWorld({x:480-610,y:332-360}));
    const bottom=L.plan(L.pitchToWorld({x:480+610,y:332+360}));
    for(const [sport,n] of [['soccer',8],['rugby',10],['handball',6]]){
      const court=JohokuCampus.site.courts[sport];
      if(!court)continue;
      for(let i=0;i<n;i++){
        const row=Math.floor(i/3),range=.09*court.w;
        const lane=court.x+court.w*(.14+.69*(i%3)/2);
        let y=court.y+court.h*(.15+.69*row/Math.floor((n-1)/3)+.04*Math.sin(i));
        const clear=p&&lane+range>top.x&&lane-range<bottom.x&&y>top.y&&y<bottom.y;
        const t=(clear?p.clock:time)*.54+i*4.61;
        let x=lane+range*Math.sin(t);
        let dir=Math.cos(t)>0?0:Math.PI,moving=true,run=false;
        if(clear&&p.away>0){
          // Stagger adjacent rows on the near touchline.
          const up=y<(top.y+bottom.y)/2;
          const edge=up?top.y-1.5-2.8*(row%2):bottom.y+1.5;
          const u=p.away/span;
          y+=(edge-y)*u*u*(3-2*u);
          moving=u<1;
          run=moving&&p.out;
          const outward=up?-Math.PI/2:Math.PI/2;
          dir=run?outward:-outward;
        }
        const id=sport+i;
        if(p&&(p.out&&(!clear||p.away===span)||p.aside?.[id])){
          const side=JohokuWalk.sidestep(p,id,trip.actor,x,y,time);
          if(side)({x,y,moving,run,dir}=side);
        }
        person(id,L.ground({x,y}),{year:2+i%5,variant:i,sport,moving,run,phase:time*7+i},dir);
      }
    }
  }

  globalThis.JohokuCampus3D={build,practice};
})();
