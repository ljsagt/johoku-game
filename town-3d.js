// The municipal model supplies street boundaries, roofs and massing. Shopfronts,
// planting, trains and furnishings are period reconstructions, in route.js metres.
(() => {
  'use strict';
  const R=JohokuRoute, city=JohokuPlateau;
  const [,,turn,school,avenue,,gate]=R.stops;
  const highwayShift=avenue.y-418.6;
  const chalk='#e7ddc5', iron='#3f4444', frame='#c6bdac', tar='#66676a', kerb='#aaa79a';
  const walls=['#c9bca5','#a3a099','#cfc9b6','#a49483','#828781','#c5bab0','#ae8067','#a9b2b0','#dfcab0'];
  const roofs=['#52626b','#57504f','#4c6769','#79534a','#6f7374','#59595c'];
  const panes=['#314952','#3c5764','#2d3941','#485756','#899397','#7a8480','#49474b','#c1b296'];
  const treats=['#b84730','#e3ae40','#46777a','#d7be87','#dc622b','#7a3f34'];
  const pick=(list,n)=>list[Math.abs(Math.trunc(n))%list.length];
  const yaw=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
  function eachEdge(points,fn,closed=true){
    for(let i=0;i<points.length-(closed?0:1);i++){
      const a=points[i],b=points[(i+1)%points.length],dx=b[0]-a[0],dy=b[1]-a[1];
      const length=Math.hypot(dx,dy);
      if(length>.01)fn(a,b,length,Math.atan2(dy,dx),i);
    }
  }
  function strip(w,a,b,width,z,col,material=''){
    const angle=yaw(a,b),x=width/2*Math.sin(angle),y=width/2*Math.cos(angle);
    w.quad([a[0]-x,a[1]+y,z],[b[0]-x,b[1]+y,z],[b[0]+x,b[1]-y,z],[a[0]+x,a[1]-y,z],col,material);
  }
  // A jointed ribbon avoids mitre cracks at the bends, including the two
  // quick turns at the elementary school. Local +y is the right side.
  function ribbon(w,path,from,to,z,col,material){
    const edge=(i,d)=>{
      const p=path[i],a=yaw(path[i-1]||p,path[i-1]?p:path[1]);
      const b=path[i+1]?yaw(p,path[i+1]):a;
      const s=Math.sin(a)+Math.sin(b),c=Math.cos(a)+Math.cos(b),k=d/(1+Math.cos(a-b));
      return [p[0]-s*k,p[1]+c*k,z];
    };
    for(let i=0;i<path.length-1;i++){
      const hi=Math.max(from,to),lo=Math.min(from,to);
      w.quad(edge(i,hi),edge(i+1,hi),edge(i+1,lo),edge(i,lo),col,material);
    }
  }
  function kerbs(w,path,station){
    ribbon(w,path,-5.45,5.45,-.065,station?'#ac8b73':kerb,station?'brick':'concrete');
    if(station){
      ribbon(w,path,-3.1,2.85,-.05,'#897765','brick');
      ribbon(w,path,-.97,-.57,-.027,'#d8aa50','tile');
      for(const d of [-.92,-.81,-.7,-.59])ribbon(w,path,d,d+.035,-.021,'#f9cc70','paint');
    }else{
      ribbon(w,path,-3.24,3.24,-.05,'#525355','asphalt');
      ribbon(w,path,-3.07,3.07,-.037,tar,'asphalt');
      for(const side of [-1,1]){
        ribbon(w,path,side*2.74,side*2.84,-.022,'#d6d0bc','paint');
        ribbon(w,path,side*3.31,side*3.45,-.021,'#82847f','concrete');
        ribbon(w,path,side*3.43,side*3.46,-.015,'#d3cbb7');
      }
    }
  }
  function sedan(w,x,y,angle,col,taxi=false){
    w.local(x,y,-.099,angle,()=>{
      const metal='#b7b4a6',rubber='#29282a',glass='#354954';
      w.shade(0,0,0,6.1,2.62,.89);
      w.box(0,0,.194,4.13,1.62,.219,rubber);
      w.box(0,0,.302,4.2,1.67,.446,col,0,'metal');
      w.box(.05,0,.747,3.98,1.617,.116,col,0,'metal');
      const cab=[[-1.57,.795,.846],[-.979,.639,1.403],[.644,.639,1.403],[1.307,.795,.846]];
      for(const side of [-1,1]){
        const window=cab.map(([u,v,z])=>[u,side*v,z]);
        w.quad(...window,glass,'glass');
        for(let i=0;i<3;i++)w.rod(window[i],window[i+1],.037,col,5);
        w.rod([-.204,.797*side,.846],[-.26,.65*side,1.406],.041,rubber,5);
        w.box(0,.837*side,.472,4.124,.016,taxi?.11:.036,taxi?'#a64131':rubber);
        w.box(.923,.889*side,.878,.143,.188,.093,col);
        w.box(side*2.094,0,.312,.12,1.645,.141,metal);
        w.box(side*2.102,0,.517,.025,1.483,.172,side>0?iron:'#84312a');
        w.box(side*2.161,0,.366,.025,.365,.183,chalk);
        for(const dx of [-1.286,1.283]){
          w.box(dx*.556-.304,.843*side,.684,.149,.023,.028,metal);
          w.rod([dx,.74*side,.306],[dx,.876*side,.306],.31,rubber,12);
          w.rod([dx,.876*side,.306],[dx,.889*side,.306],.169,metal,9);
          w.rod([dx,.889*side,.306],[dx,.897*side,.306],.087,iron,6);
          const end=dx>0?1:-1;
          w.box(2.121*end,.56*side,.563,.035,.324,.136,dx>0?'#fff6c9':'#d5392a');
          w.box(2.119*end,.754*side,.546,.042,.076,.128,'#d67820');
        }
      }
      for(const i of [0,2]){
        const [x,y,z]=cab[i],[a,b,c]=cab[i+1];
        w.quad([x,-y,z],[x,y,z],[a,b,c],[a,-b,c],i?'#506675':'#414d57','glass');
      }
      w.box(-.168,0,1.382,1.667,1.342,.069,col,0,'metal');
      if(taxi){
        w.box(-.186,0,1.452,.481,.318,.184,'#f3e1a9');
        w.sign(-.186,.166,1.539,.456,.152,'TAXI','#f3e1a9','#a33728');
      }
    });
  }
  function highway(w){
    const a=R.points[15],b=R.points[17],angle=yaw(a,b),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    w.local(a[0],a[1],0,angle,()=>{
      w.box(40,10.8,-.155,190,30,.031,'#9c9487',0,'concrete');
      w.box(40,11.25,-.124,190,17.6,.022,'#585a60',0,'asphalt');
      for(const y of [2.7,19.78]){
        w.box(40,y,-.102,190,.17,.012,chalk);
        for(let i=-50;i<138;i+=9)w.box(i,y<10?y+4.25:y-4.25,-.101,3.8,.125,.01,'#d6cfbb');
      }
      w.box(40,11.25,-.098,190,.21,.024,'#ce8b40');
      for(const x of [length-6,length+5.5]){
        w.box(x,11.24,-.102,.31,15.8,.023,chalk);
        signal(w,x,-4.33,x<length?0:Math.PI);
        signal(w,x,23.6,x<length?Math.PI:0);
      }
      for(let i=0;i<15;i++)w.box(length,2.9+i*1.16,-.077,8,.54,.027,'#e4dfcf',0,'paint');
      for(let i=-3;i<14;i++){
        const x=7.5*i;
        if(Math.abs(x-length)<8)continue;
        w.box(x,11.25,-.1,7.47,.98,.31,'#989181',0,'concrete');
        w.box(x,11.25,.21,7.1,.76,.4,'#46533a',0,'leaf');
        for(let j=-1;j<=1;j++)w.oval(x+j*2.3,11.25,.53,1.5,.44,.42,j?'#596038':'#727343','leaf');
      }
      w.box(37.5,-.05,-.092,86,5.45,.031,'#aa8a70',0,'brick');
      w.box(37.5,0,-.06,86,.51,.015,'#dbae56',0,'tile');
      for(const x of [0,4,22,42,61,66,79]){
        w.box(x,4.36,-.13,.16,.16,1.01,iron);
        w.box(x,4.36,.72,.169,.169,.09,'#f8df85');
      }
      w.sign(8,-4.17,2.77,4.15,.69,'川越街道　254','#22466a','#f6f0dc',0);
      w.rod([10,-4.2,0],[10,-4.2,3.18],.071,frame);
      // Cars wait on either side of the zebra, clear of the walking ribbon.
      for(const [back,v,color] of [[8.91,5.6,'#ebc560'],[14,5.71,'#364757'],[20.1,5.52,'#bbb8a6'],
        [10.72,8.92,'#74403f'],[16.79,8.9,'#43665a'],[31.91,5.5,'#f2edda'],[53,5.48,'#7d8b8c'],
        [9.27,13.7,'#dedad3'],[15.15,13.74,'#3f5765'],[10.55,17.66,'#923931']]){
        const near=v<11;
        sedan(w,length+(near?-back:back),v,near?0:Math.PI,color,color==='#ebc560');
      }
    });
  }
  function roadPaint(w){
    // Letter strokes on the carriageway retain their road orientation when
    // the camera turns. Drivers heading back to the station read 止まれ.
    const strokes=[
      [[0,-3.8],[0,-1.66]],[[0,-2.96],[.72,-2.96]],[[-.56,-3.04],[-.56,-1.6]],[[-.83,-1.63],[.84,-1.63]],
      [[-.72,-.69],[.71,-.69]],[[-.56,-.21],[.65,-.21]],
      [[.2,-1.13],[.2,.81],[.03,1.03],[-.38,1.04],[-.56,.81],[-.5,.51],[-.21,.41],[.22,.52],[.74,.95]],
      [[-.36,1.59],[-.36,3.87]],[[-.81,2.36],[-.29,2.09],[-.81,3.38],[-.24,2.49],[.28,1.91],[.51,2.04],[.39,3.49],[.58,3.58],[.82,3.21]]
    ];
    for(const m of [149,R.shopTurn+10,gate.m-18]){
      const a=R.at(m);
      w.local(a.x,a.y,.003,Math.atan2(-a.dx,a.dy),()=>{
        for(const stroke of strokes)eachEdge(stroke,(a,b)=>strip(w,a,b,.14,-.011,'#c9c4b5','paint'),false);
        strip(w,[-2.54,-5],[2.54,-5],.29,-.011,'#cec9b8','paint');
      });
    }
    for(const m of [turn.m-14,school.m+25,school.m+44,R.shopTurn+23,gate.m-31]){
      const a=R.at(m);
      w.local(a.x,a.y,0,Math.atan2(a.dy,a.dx),()=>{
        eachEdge([[-2.31,0],[0,.78],[2.31,0],[0,-.78]],(u,v)=>strip(w,u,v,.17,-.009,'#cfcaba','paint'));
      });
    }
    for(let i=0,m=90;m<gate.m-11;m+=8+i++%9){
      if(m>avenue.m-9&&m<R.shopTurn+8)continue;
      const a=R.at(m);
      w.local(a.x,a.y,0,Math.atan2(a.dy,a.dx),()=>{
        const side=i%2?1:-1;
        for(let j=0;j<9;j++){
          const v=Math.sin(i*1.39+j*73);
          w.box((j-4)*.169+v*.32,side*(3.56+v*.26),-.027,.038+.051*Math.abs(v),.041,.013,
            pick(['#8e8066','#a88453','#8a6a46','#b09564'],i+j),v*3.1,'leaf');
        }
        if(i%3)strip(w,[-.37,side*3.171],[.27,side*4.83],.024,-.038,'#797873','concrete');
      });
    }
  }
  function pavement(w){
    // The shoulder is widened for two-way play. Preserve the actual PLATEAU
    // road polygons beyond the shoulder so neighbouring alleys remain visible.
    w.box(229,(gate.y-63)/2,-.48,500,gate.y+71,.23,'#a69d8d',0,'concrete');
    for(const road of city.roads)w.poly(road.map(([x,y])=>[x,R.streetY(y)]),-.17,'#6e7072','asphalt');
    kerbs(w,[[96,73.6],...R.points.slice(0,4)],true);
    kerbs(w,R.points.slice(3,16),false);
    kerbs(w,R.points.slice(20),false);
    w.cutaway('prop',()=>highway(w));
    roadPaint(w);
    w.box(330,gate.y,-.119,96,7,.02,tar,0,'asphalt');
    // Repair seams, drain grates, cast-iron inspection covers.
    for(let m=5,i=0;m<R.length-4;m+=12.25,i++){
      if(m>avenue.m-4&&m<R.shopTurn+1)continue;
      const {x,y,dx,dy}=R.at(m);
      w.local(x,y,0,Math.atan2(dy,dx),()=>{
        const v=i%2?3.17:-3.17, u=i%3?1.1:-1.2;
        w.box(0,v,-.021,.7,.355,.025,'#40403e',0,'metal');
        for(let j=-4;j<=4;j++)w.box(j*.072,v,.004,.026,.315,.016,'#83827c');
        if(i%2){
          w.rod([0,u,-.044],[0,u,-.011],.34,'#424844',16);
          w.rod([0,u,-.011],[0,u,-.004],.29,'#5b605b',16,'metal');
          for(let j=-2;j<3;j++)w.box(.085*j,u,-.004,.024,.32,.005,'#404340');
        }
        if(i%3===0)w.box(.8,-u,-.033,1.74,.36,.01,'#5b5c5e',-.08,'asphalt');
      });
    }
  }
  function signal(w,x,y,angle){
    w.local(x,y,0,angle,()=>{
      w.rod([0,0,-.2],[0,0,4.55],.076,'#777d77');
      w.box(0,0,-.16,.26,.26,.47,iron);
      w.box(.55,0,3.91,1.43,.24,.53,'#414340');
      for(const [i,col] of ['#337b74','#8f6334','#ec4a2f'].entries()){
        const dx=.1+i*.46;
        w.rod([dx,.12,4.17],[dx,.164,4.17],.18,col,12);
        w.box(dx,.21,4.365,.4,.31,.049,iron);
      }
      w.box(.18,0,2.23,.32,.24,.7,iron);
      w.box(.18,.13,2.26,.26,.03,.3,'#50b89e');
      w.box(.18,.13,2.59,.26,.03,.3,'#643b35');
    });
  }
  function vending(w,x,y,angle=0,body='#a62f29'){
    w.local(x,y,0,angle,()=>{
      w.box(0,-.39,-.04,1.03,.72,1.89,body,0,'metal');
      w.box(0,-.02,.91,.92,.06,.82,'#d2d8d2');
      w.box(0,.01,.12,.81,.04,.27,'#242b30');
      w.box(0,.052,.21,.64,.04,.17,'#494c4d');
      w.box(.29,.016,.53,.25,.04,.27,iron);
      w.box(.29,.04,.68,.17,.04,.055,'#ecda8a');
      for(let i=0;i<3;i++){
        for(let j=0;j<8;j++){
          const col=pick(['#ba4033','#5e8697','#f1e8c4','#a96425','#565445','#769169','#4265a0'],i*5+j*9);
          w.box(-.383+j*.109,.023,1+i*.234,.077,.036,.158,col);
          w.box(-.38+j*.109,.024,.95+i*.234,.043,.034,.028,'#5a8385');
        }
        w.box(0,.048,.974+i*.234,.9,.026,.022,'#f2f2df');
      }
      w.sign(-.14,.025,.67,.51,.16,'清涼飲料水',body,'#f3e4d0');
      w.shade(0,-.12,.012,2.2,1.34,.48);
    });
  }
  function bicycle(w,x,y,angle,color){
    w.local(x,y,0,angle,()=>{
      const tube=(a,b,col=color,r=.023)=>w.rod(a,b,r,col,5,'metal');
      for(const dx of [-.51,.53]){
        let p;
        for(let i=0;i<=14;i++){
          const a=i*Math.PI/7,q=[dx+.312*Math.cos(a),0,.315+.312*Math.sin(a)];
          if(i)tube(p,q,'#282e30',.025);
          if(i%2)tube(q,[dx,0,.315],'#a7a497',.006);
          p=q;
        }
        tube([dx,0,.315],[-.1,0,.315]);
      }
      tube([-.51,0,.315],[-.195,0,.75]);tube([-.106,0,.3],[-.22,0,.91]);
      tube([-.19,0,.64],[.412,0,.78]);tube([-.1,0,.315],[.412,0,.78]);
      tube([.53,0,.315],[.34,0,1.05],frame);tube([.34,-.216,1.05],[.34,.216,1.05],iron);
      w.box(-.224,0,.85,.245,.17,.066,'#393333');
      w.box(.626,0,.703,.286,.289,.18,'#666461',0,'metal');
      w.box(.626,0,.879,.31,.316,.026,iron);
      w.shade(0,0,.01,2.03,.54,.46);
    });
  }
  function petalBox(w,x,y,seed){
    w.box(x,y,-.08,.8,.35,.35,'#986147',0,'brick');
    for(let i=-1;i<=1;i++)w.oval(x+.237*i,y,.34,.21,.174,.22,pick(['#6b7548','#647249','#495538'],i+seed),'leaf');
  }
  function windowBay(w,x,y,z,width,h,n,detail){
    w.box(x,y+.045,z,width,.102,h,'#524d48',0,'metal');
    w.box(x,y+.103,z+.055,width-.11,.026,h-.11,pick(panes,n),0,'glass');
    if(!detail)return;
    w.box(x,y+.12,z-.035,width+.126,.219,.099,frame,0,'concrete');
    w.box(x,y+.106,z+.045,.042,.068,h-.085,frame);
    w.box(x,y+.107,z+h*.79,width-.02,.054,.047,iron);
    if(n%3){
      w.box(x+width*.36,y+.124,z+.06,width*.157,.019,h-.12,n%2?'#bebb9c':'#9b9b8e');
      w.box(x-width*.368,y+.124,z+.06,width*.128,.021,h-.12,n%2?'#a5a085':'#8e9089');
    }
    if(n%5===0){
      for(let i=0;i<5;i++)w.box(x-width/2+.105+i*.1,y+.16,z+.035,.077,.041,h-.07,'#726c61');
    }
  }
  function condenser(w,x,y,z){
    w.box(x,y,z,.795,.36,.532,'#ddd5c3',0,'metal');
    w.rod([x-.093,y+.18,z+.265],[x-.093,y+.2,z+.265],.224,'#686966',10);
    for(let i=-2;i<=2;i++)w.box(x-.093,y+.221,z+.26+i*.067,.385,.02,.021,frame);
    w.box(x+.24,y+.184,z+.056,.028,.021,.43,'#767670');
  }
  // Preserve each surveyed footprint. Where the historical route is narrower
  // than two-way movement, shift the intact block toward its own property line.
  function setback(ring,ray,margin=5.26,y=0){
    let x=0;
    const samples=[];
    eachEdge(ring,(a,b,l)=>{
      const count=Math.ceil(l/2);
      for(let j=0;j<count;j++)samples.push([a[0]+j/count*(b[0]-a[0]),a[1]+j/count*(b[1]-a[1])]);
    });
    let distance=Infinity;
    for(let k=0;k<5;k++){
      let closest;
      distance=Infinity;
      for(const [u,v] of samples){
        const p=R.near(u+x,v+y);
        if(p.offset<distance){distance=p.offset;closest=[u+x-p.x,v+y-p.y];}
      }
      if(distance>=margin-.04||distance<1e-5)break;
      const s=(margin-distance)/distance;
      x+=closest[0]*s;y+=closest[1]*s;
    }
    // At a tight bend the camera ray can run into a tall apartment block.
    // The first ray to cross this wall determines where to cut upper floors.
    // The underlying CityGML and detailed station roofs stay untouched.
    let ceiling=Infinity;
    if(ray&&distance<23)for(const [u,v] of samples){
      for(const s of R.segments){
        const det=s.dx*ray.y-s.dy*ray.x;
        if(Math.abs(det)<.001)continue;
        const dx=u+x-s.x,dy=v+y-s.y;
        const along=(dx*ray.y-dy*ray.x)/det;
        if(along<0||along>s.size)continue;
        const lift=(s.dx*dy-s.dy*dx)/det;
        if(lift>0)ceiling=Math.min(lift,ceiling);
      }
    }
    return {x,y,distance,ceiling};
  }
  // CityGML LOD2 faces can be concave and vertical. Project to the plane
  // with the largest area only for triangulation, keeping the original z.
  function surveyedFace(w,ring,color,surface){
    const normal=[0,0,0];
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      for(let j=0;j<3;j++)normal[j]+=(a[j]-b[j])*(a[(j+1)%3]+b[(j+1)%3]);
    }
    const axes=normal.map(Math.abs);
    const start=axes.indexOf(Math.max(...axes));
    const contour=ring.map(p=>new THREE.Vector2(p[start],p[(start+1)%3]));
    for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(contour,[]))
      w.tri(ring[i],ring[j],ring[k],color,surface);
  }
  function roof(w,b,h,n,near){
    const ring=b.outline,top=pick(roofs,n),mat=b.h>10?'concrete':'metal';
    w.poly(ring,h,b.h>10?'#a39e92':top,mat,b.holes);
    eachEdge(ring,(a,p,l,theta)=>{
      if(l<.37)return;
      w.box((a[0]+p[0])/2,(a[1]+p[1])/2,h-.115,l+.06,.177,h>9?.33:.165,near?'#6f6c63':top,theta,'metal');
    });
    // Low detached homes get a ridge and projecting eaves, high rise roofs
    // remain flat per the source. These additions have no measured heights.
    if(!near||ring.length!==4||h>9||h<3||h<b.h)return;
    const [a,b1,c,d]=ring;
    const mid=([x,y],[u,v])=>[(x+u)*.5,(y+v)*.5,h+1.19];
    const q=mid(a,d),r=mid(b1,c),p=ring.map(([x,y])=>[x,y,h]);
    w.tri(p[0],p[3],q,top,'metal');w.tri(p[1],p[2],r,top,'metal');
    w.quad(p[0],p[1],r,q,top,'metal');w.quad(p[3],p[2],r,q,top,'metal');
    w.rod(q,r,.074,'#434343',6);
  }
  function shutters(w,width,n){
    const awning=pick(['#986442','#49626a','#83663a','#5e7762','#7e4140'],n);
    w.box(0,.126,.05,width,.232,2.13,'#9a958b',0,'metal');
    for(let i=1;i<14;i++)w.box(0,.248,i*.149,width,.02,.017,'#736f66');
    w.box(0,.25,2.13,width+.15,.59,.22,awning);
  }
  function facade(w,length,h,n,detailed,elementary){
    if(length<1.54||h<2.23)return;
    const floorCount=Math.max(1,Math.min(6,Math.round(h/(elementary?3.2:2.95))));
    const storey=h/floorCount, count=Math.max(1,Math.floor(length/(elementary?2.22:3.1)));
    const span=length/count;
    w.box(0,0,-.075,length,.16,.48,'#817d75',0,'concrete');
    if(detailed){
      w.rod([.255-length/2,.1,.11],[.255-length/2,.1,h-.04],.066,'#69655f',7,'metal');
      w.shade(0,.18,.004,length*1.37,2.81,.39);
    }
    for(let floor=0;floor<floorCount;floor++){
      const z=floor*storey;
      const balcony=detailed&&!elementary&&floor>0&&n%4===2&&length>4&&length<15;
      if(floor)w.box(0,.036,z-.094,length,.212,.14,'#948d80',0,'concrete');
      for(let j=0;j<count;j++){
        const x=span*(j+.5)-length/2;
        if(!floor&&detailed&&!elementary&&j===0){
          if(n%4===3&&span>2.1){w.local(x,0,0,0,()=>shutters(w,span*.88,n));continue;}
          w.box(x,.045,.02,1.22,.14,2.24,'#393433');
          w.box(x,.127,.079,1.064,.038,2.08,pick(['#675043','#594438','#706961'],n),0,'wood');
          w.box(x-.127,.153,.61,.32,.03,1.12,'#4e5a59',0,'glass');
          w.box(x+.38,.2,.94,.064,.08,.32,'#af9c66');
          w.box(x,.2,0,1.44,.53,.13,'#9f9b91',0,'tile');
          w.box(x,.32,2.32,1.74,.78,.119,'#565550',0,'metal');
          w.box(x+.8,.136,1.47,.175,.061,.145,chalk);
          continue;
        }
        const width=Math.min(span-.39,elementary?2.2:1.91);
        const bottom=balcony?.15:Math.min(.9,storey*.34);
        const height=Math.min(storey-bottom-.33,balcony?1.99:1.36);
        if(width>.62&&height>.65)windowBay(w,x,0,z+bottom,width,height,n+j+floor*5,detailed||elementary);
      }
      if(balcony){
        w.box(0,.485,z-.13,length,.94,.178,'#988f83',0,'concrete');
        w.box(0,.922,z+.13,length,.077,.573,'#766e63',0,'metal');
        w.box(0,.926,z+.86,length,.086,.059,frame);
        for(let k=-length/2;k<length/2;k+=1.58)w.box(k,.92,z,.044,.077,.9,frame);
        if(floor===1)condenser(w,length/2-.51,.33,z+.09);
      }else if(!floor&&detailed&&length>5.63){
        if(n%3===1)condenser(w,length/2-.62,.38,.16);
        else if(!elementary&&n%3===0)petalBox(w,length/2-1.17,.31,n);
      }
    }
  }
  function building(w,b,n,ray){
    if(b.lot==='shops'||b.outline.some(p=>p[1]>733))return;
    const {outline,holes,elementary}=b,south=b.lot==='south';
    // Keep whole blocks at the junctions. Compressing each vertex would
    // turn houses into thin walls and push the long school wing into the road.
    const ys=outline.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys);
    let shift;
    if(hi<=145)shift=0;
    else if(elementary)shift=turn.y-260;
    else if(lo>=229&&hi<=277)shift=turn.y-245;
    else if(lo>=383&&hi<=486)shift=highwayShift;
    else if(lo>=702)shift=gate.y-729;
    else return;
    // The shop block below the platforms spans an old and a new alignment.
    // Keep it on the north side and fill the forecourt with the old exit.
    const {x,y,distance,ceiling}=south?{x:1.72,y:-5.43,distance:5.2}:
      setback(outline,b.roofs?null:ray,b.lot==='forecourt'?8.62:5.26,shift);
    // Omit a house that would still block a shoulder or cross to another lot.
    if(distance<5||Math.hypot(x,y-shift)>8)return;
    const h=b.h>ceiling?Math.max(2.84,ceiling-3.611):b.h;
    const col=elementary||south?'#cbc2ad':pick(walls,7*n+4);
    const surface=n%6===2?'brick':n%4===1?'tile':'stucco';
    w.local(x,y,0,0,()=>{
      if(b.roofs){
        for(const r of b.roofs)surveyedFace(w,r,pick(roofs,n),'metal');
        for(const r of b.walls)surveyedFace(w,r,col,surface);
      }else{
        for(const ring of [outline,...holes||[]])eachEdge(ring,([u,v],[p,q])=>{
          w.quad([u,v,-.26],[p,q,-.26],[p,q,h],[u,v,h],col,surface);
        });
        roof(w,b,h,n,distance<26);
      }
      if(distance>26||south)return;
      eachEdge(outline,(a,p,l,theta,i)=>{
        const u=(a[0]+p[0])/2,v=(a[1]+p[1])/2;
        const front=Math.cos(theta)-.32*Math.sin(theta);
        if(front<-.01||l<1.5||b.lot==='west'&&l>20)return;
        const d=R.near(u+x,v+y).offset;
        if(d>28)return;
        w.local(u,v,0,theta,()=>facade(w,l,b.roofs?Math.min(h,8.6):h,n+i,d<12,elementary));
      });
    });
  }
  function grille(w,width,x,y,z,deep=false){
    const count=Math.round(width/.38);
    w.box(x,y,z,width,.08,.055,iron);
    w.box(x,y,z-.62,width,.08,.043,iron);
    for(let i=0;i<=count;i++)w.box(x-width/2+i*width/count,y,z-(deep?1.2:.74),.04,.04,deep?1.2:.74,iron);
  }
  function books(w,x,y){
    w.local(x,y,0,0,()=>{
      w.box(0,-.21,-.08,1.33,.42,.92,'#8b5b42',0,'wood');
      for(let i=0;i<3;i++){
        for(let j=0;j<6;j++){
          const u=(j-2.5)*.205,c=pick(treats,j+5*i);
          w.box(u,-.14*i,.38+i*.32,.194,.089,.32,c);
          w.box(u,-.14*i+.041,.609+i*.32,.162,.02,.059,'#f2dfb0');
        }
        w.box(0,-.14*i+.075,.36+i*.32,1.34,.044,.064,frame);
      }
    });
  }
  function payphone(w){
    w.box(0,0,0,.515,.399,.874,'#727570',0,'metal');
    w.box(0,.059,.854,.773,.598,.073,frame);
    w.box(0,-.197,.921,.746,.084,.985,'#395648');
    w.box(0,.061,.932,.422,.32,.652,'#397948');
    w.box(0,.227,1.294,.343,.026,.229,'#619959');
    w.box(0,.243,1.378,.176,.024,.056,'#172f2d');
    for(let i=-1;i<=1;i++)for(let j=0;j<4;j++)
      w.box(i*.051,.244,1.089+j*.049,.042,.021,.033,'#d1c6b1');
    w.box(-.226,.231,1.199,.076,.107,.308,'#20302a');
    for(const z of [1.168,1.488])w.box(-.213,.223,z,.112,.164,.099,'#263731');
    w.box(0,.053,1.886,.892,.781,.129,'#236346');
    w.sign(0,.452,1.927,.809,.222,'公衆電話','#217147','#ecedda');
    for(const s of [-1,1])w.rod([s*.366,.32,.912],[s*.366,.32,1.914],.024,iron,5);
    w.shade(0,.084,.013,1.37,.987,.44);
  }
  function stationReading(w,x,y,z,cell){
    JohokuLandmarks.stationMosaic('kana',(u,v,color)=>{
      w.box(x+(u-11)*cell,y+.009,z+(.5-v)*cell,cell+.001,.008,cell+.001,color);
    });
  }
  function station(w){
    // The 2016 route leaflet shows a dark undercroft framed in beige tile,
    // five bright name panels, long fluorescent tubes and a bay above.
    w.local(120.16,81.38,0,.404,()=>{
      w.box(0,-3.99,-.17,12.48,6.56,7.5,'#cfbda2',0,'tile');
      w.box(0,-.67,-.08,7.03,.16,2.76,'#222325');
      w.box(0,-1.16,2.57,7.1,2.16,.18,'#685e50');
      w.box(0,-1.03,2.77,7.29,2.13,.89,'#d0c0a7',0,'tile');
      for(const s of [-1,1]){
        w.box(s*3.27,-.36,-.12,.77,.89,3.89,'#d3c2a9',0,'tile');
        w.box(s*3.27,.089,.063,.781,.067,.32,'#908474');
        w.box(s*3.24,.121,1.28,.35,.038,.5,s>0?'#862f21':'#25486b');
        w.sign(s*3.24,.15,1.53,.32,.21,s>0?'売店':'出口','transparent',chalk);
        windowBay(w,4.76*s,-.54,.32,2.11,1.9,s+2,true);
        w.box(s*4.77,-.34,2.36,2.14,.81,.15,'#795748');
        w.sign(s*4.77,.087,2.23,2.23,.39,s>0?'東上線案内':'駅務室',s>0?'#4a5548':'#485d6c',chalk);
      }
      // Tile-lined stair mouth. Dark glass behind the steps is the cut-off.
      for(let i=0;i<4;i++)w.box(-.48,.16-i*.194,-.052+i*.133,4.31,.201,.137,'#a59e90',0,'concrete');
      for(let i=-2;i<=2;i++){
        w.box(i*.99,-.163,2.519,.072,.64,.073,'#fffbe2');
        windowBay(w,i*1.303,-.67,3.86,1.227,1.73,i+2,true);
      }
      for(const x of [-2.61,-.63,1.66])w.rod([x,.321,.83],[x,-.59,1.38],.038,'#b2b5ac');
      w.local(0,2.37,0,-.414,()=>{
        w.box(0,-1.71,2.701,5.101,3.381,.138,'#888478',0,'metal');
        w.box(0,0,2.496,5.17,.252,.868,'#303740');
        w.sign(-1.007,.149,3.409,2.94,.266,' ','#203452','#fff5d6');
        stationReading(w,-1.007,.149,3.409,.071);
        for(const [i,letter] of ['上','板','橋','駅','南口'].entries()){
          const x=(i-2)*1.007;
          if(i<3){
            w.sign(x,.136,2.951,.957,.69,' ','#f4f0e4','#242f4a');
            JohokuLandmarks.stationMosaic(i,(u,v,color)=>{
              w.box(x+(u-2.5)*.103,.143,2.951+(2-v)*.097,.104,.006,.098,color);
            });
          }else w.sign(x,.136,2.951,.957,.69,letter,'#f4f0e4','#242f4a');
          w.box((i-2)*1.007,.14,2.547,.943,.011,.052,'#233551');
        }
        for(const u of [-2.42,2.42])w.rod([u,0,3.276],[u,-3.281,4.442],.033,'#878076');
      });
      w.sign(-1.39,-.53,1.95,2.15,.39,'東武東上線','#151b28','#ead3a0');
      w.sign(-2.042,-.542,1.47,.839,.326,'池袋 →','#293650','#f6df98');
      w.sign(-.674,-.542,1.47,1.52,.326,'← 川越市','#293650','#e3dde0');
      books(w,2.34,.117);
      w.box(0,2.03,-.029,.43,3.547,.028,'#d7ae54',0,'tile');
      w.box(0,3.67,-.011,.718,.637,.011,'#e8b651',0,'tile');
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
        w.box(i*.128,3.67+j*.109,0,.043,.048,.013,'#fbe49b');
      w.local(-4.11,2.779,0,-.452,()=>payphone(w));
      vending(w,5.66,.509,0,'#9d352e');
      w.rod([6.528,.06,0],[6.528,.06,.724],.261,'#768681',12);
      w.rod([6.528,.06,.721],[6.528,.06,.814],.282,'#394947',12);
      w.rod([6.528,.06,.814],[6.528,.06,.82],.189,'#22292e',12);
      petalBox(w,-4.32,.192,8);
      w.sign(-4.2,.129,1.53,1.48,.968,'時刻表','#ede6d1','#383d4c');
      for(let j=0;j<7;j++)w.box(-4.2,.141,1.125+j*.041,1.395,.017,.017,'#756e62');
      w.box(-4.2,.117,.68,1.63,.179,.91,'#34383d');
      w.box(-4.2,.198,.738,1.57,.039,.778,'#eae4d4');
      bicycle(w,-6.658,.68,.15,'#31565a');
    });
    // Parked mamachari face the railings, behind the walking shoulder.
    w.cutaway('prop',()=>{
      w.local(116.54,90.23,0,.481,()=>{
        grille(w,4.41,0,.501,.91);
        bicycle(w,-1.52,.064,.93,'#385c66');
        bicycle(w,-.626,.076,1.014,'#7b4a42');
        bicycle(w,.437,.054,1.099,'#696966');
        w.box(1.326,.56,.126,.381,.426,.802,iron);
        w.box(1.326,.56,.835,.743,.513,.726,'#ba3323');
        w.box(1.326,.561,1.559,.789,.549,.054,'#932a1e');
        for(const side of [-1,1])w.box(1.326+side*.18,.828,1.305,.262,.035,.08,'#2d2724');
        w.sign(1.326,.831,1.069,.261,.238,'〒','#aa3023','#f1e3ca');
      });
      for(let m=21;m<76;m+=5.982){
        const a=R.at(m);
        w.local(a.x,a.y,0,Math.atan2(a.dy,a.dx),()=>{
          const green='#506858';
          for(const t of [-2.935,2.935])w.rod([t,4.617,0],[t,4.617,.854],.047,green,6);
          for(const z of [.343,.782])w.box(0,4.617,z,5.883,.076,.066,green);
          for(const x of [-1.812,-.626,.626,1.812])w.box(x,4.617,.361,.051,.066,.44,green);
        });
      }
      // Red fire-hydrant placard on the way out past the shopping arcade.
      const hydrant=R.position({m:38,side:-4.61});
      w.local(hydrant.x,hydrant.y,0,-.06,()=>{
        w.rod([0,0,0],[0,0,3.49],.066,'#ad362b');
        w.rod([0,0,3.46],[.609,0,3.46],.063,'#ad362b');
        w.rod([.593,-.051,3.089],[.593,.054,3.089],.394,'#aa2a21',16);
        w.sign(.593,.059,3.089,.603,.252,'消火栓','transparent','#fff1d2');
        w.box(0,0,1.06,.216,.188,.451,chalk);
      });
      for(const [m,color] of [[26,'#636174'],[39,'#aa4f36'],[59,'#70705f'],[73,'#306144']]){
        const a=R.position({m,side:5.39});
        bicycle(w,a.x,a.y,.31,color);
      }
    });
    // Station-front retail sits along the real long side of the LOD2 block.
    w.local(138.65,85.49,0,.411,()=>{
      for(const [i,name] of ['書房','立ち喰いそば','クリーニング','珈琲　鈴木','花の店'].entries()){
        w.local((i-2)*4.93,0,0,0,()=>{
          const color=pick(['#70513f','#872e21','#456877','#623d33','#52614a'],i);
          w.box(0,-.991,-.12,4.923,1.72,3.602,'#b4ac9b',0,'tile');
          windowBay(w,-.931,-.138,.311,2.46,1.787,i+1,true);
          windowBay(w,1.242,-.138,.086,1.367,2.185,i+7,true);
          w.box(0,.107,2.42,4.7,.61,.221,color);
          w.sign(0,.421,2.629,4.48,.529,name,color,'#f0e9cf');
          if(i===0)books(w,-.91,.491);
          if(i===4)for(let j=0;j<3;j++)petalBox(w,-1.644+j*.801,.378,j);
          if(i===1){
            for(let j=0;j<4;j++)w.box(.703+j*.374,.263,1.702,.35,.023,.531,'#722d21');
            w.sign(1.26,.293,2.021,1.42,.245,'そ ば','transparent',chalk);
          }
        });
      }
    });
  }
  function carriage(w,lead){
    w.box(0,0,.38,18.84,2.543,.61,'#2c302e',0,'metal');
    for(const x of [-6.5,6.5])for(const dx of [-1,1])
      w.rod([x+dx,-1.13,.53],[x+dx,1.13,.53],.39,iron,12);
    w.box(0,0,.964,19.38,2.79,2.64,'#eee5cf',0,'metal');
    w.box(0,0,3.59,19.32,2.58,.237,'#a9aca3',0,'metal');
    w.box(0,1.4,1.34,19.36,.036,.279,'#25476c');
    w.box(0,1.4,1.205,19.36,.035,.089,'#2988a0');
    for(let j=0;j<15;j++){
      const x=(j-7)*1.255;
      if(j%4===1){
        w.box(x,1.41,1,1.268,.044,2.211,'#494d50');
        for(const k of [-1,1]){
          w.box(x+k*.31,1.433,1.026,.583,.044,2.143,'#d5d0c3');
          w.box(x+k*.31,1.46,1.341,.596,.026,.28,'#25476c');
          w.box(x+k*.31,1.46,1.205,.596,.026,.089,'#2988a0');
          w.box(x+k*.31,1.46,2,.408,.044,.878,'#394750',0,'glass');
        }
      }else{
        w.box(x,1.424,1.889,1.111,.084,1.22,'#424340');
        w.box(x,1.473,1.948,1.035,.034,1.098,'#34444c',0,'glass');
        w.box(x,1.501,2.633,1.042,.027,.049,frame);
      }
    }
    for(const x of [-6,0,6]){
      w.box(x,0,3.797,3.16,1.815,.333,'#9a9d94',0,'metal');
      for(let i=-5;i<=5;i++)w.box(x+i*.232,0,4.119,.14,1.317,.029,'#616463');
    }
    if(lead){
      w.box(9.7,0,1.938,.117,2.66,1.55,'#253039',0,'glass');
      w.box(9.705,0,1.34,.067,2.721,.279,'#25476c');
      for(const d of [-1,1])w.rod([9.661,d*.98,1.69],[9.791,d*.98,1.69],.14,'#f4ce7d');
      w.sign(9.781,-.683,3.264,1.026,.246,'池　袋','#19282b','#fce4ae',-Math.PI/2);
    }
  }
  function crossing(w){
    w.local(248.1,111.38,0,.398,()=>{
      w.box(-29,0,-.255,181,8.19,.252,'#78746a',0,'soil');
      for(const y of [-1.98,1.98]){
        for(let x=-116;x<50;x+=1.03)w.box(x,y,0,.19,2.387,.119,'#605346',0,'wood');
        for(const k of [-.541,.541])w.box(-29,y+k,.107,180,.114,.102,'#aaa7a2',0,'metal');
      }
      // One train waiting at the platform leaves the crossing clear.
      for(let i=0;i<3;i++)w.local(-22.67-i*19.68,1.923,0,0,()=>carriage(w,!i));
      for(const x of [-93,-68,-43,-18,12,37]){
        for(const s of [-1,1])w.rod([x,s*4.64,-.1],[x,s*4.64,6.77],.132,'#828581');
        w.box(x,0,6.325,.187,9.67,.297,iron);
        for(const y of [-1.98,1.98])if(x!==37)w.box(x+15,y,5.917,30,.023,.029,'#2e3337');
      }
      for(let x=-93;x<-5;x+=3.2)grille(w,3.201,x,5.017,1.244,true);
      w.box(-50,5.07,-.215,91,.207,.446,'#949283',0,'concrete');
      w.box(3,0,-.21,6.019,8.748,.416,'#6b6d6a',0,'asphalt');
      for(const side of [-1,1]){
        const x=side===-1?-.74:7;
        w.rod([x,4.42,0],[x,4.42,3.918],.104,'#e2b044');
        for(let j=0;j<7;j++)w.rod([x,4.42,j*.541],[x,4.42,j*.541+.265],.106,iron);
        for(const d of [-1,1]){
          w.rod([x-.567,4.48,3.397-d*.46],[x+.567,4.48,3.397+d*.46],.092,'#e2b044',4);
          w.rod([x-.267,4.495,3.397-d*.211],[x+.267,4.495,3.397+d*.211],.096,iron,4);
          w.rod([x+d*.182,4.344,2.459],[x+d*.182,4.61,2.459],.226,'#323437',10);
          w.rod([x+d*.182,4.609,2.459],[x+d*.182,4.629,2.459],.163,d<0?'#9a3426':'#511f1b',10);
        }
        w.box(x,4.55,1.136,.9,.184,.622,iron);
        w.sign(x,4.658,1.437,.819,.313,'踏切注意','#efc85d','#232328');
      }
    });
    w.local(261.69,135.25,0,Math.PI/2-.029,()=>{
      shutters(w,6.93,3);
      w.box(0,.394,2.316,7.171,.899,.474,'#4284a0');
      w.box(0,.886,2.334,7.192,.178,.177,'#256982');
      w.sign(-.33,.985,2.647,3.461,.322,'文具・雑貨','transparent','#f0e5c6');
      vending(w,-2.85,1.03);
    });
    w.local(241.87,113.841,0,.392,()=>{
      w.box(0,0,1.851,3.41,.111,.769,'#5e4633');
      w.sign(0,.063,2.232,3.298,.594,'古林商店　→','#5e4633',chalk);
      for(const u of [-1.51,1.51])w.rod([u,-.071,0],[u,-.071,2.71],.049,iron);
    });
  }
  function storefront(w,type){
    const snacks=type==='sweets', arcade=type==='north';
    const color=snacks?'#734230':arcade?'#542b4b':'#225f98';
    const width=arcade?11.54:8.62, x=width*.5-.196;
    const paint=snacks?'#bda485':arcade?'#b8aaa6':'#dfdccf';
    w.box(0,-4.349,-.16,width,8.03,6.63,paint,0,snacks?'wood':'tile');
    w.box(0,-.255,.007,width-.5,.176,2.72,arcade?'#211d28':'#30312d');
    w.box(0,-.127,2.631,width,.95,.226,color);
    w.box(0,-1.842,6.437,width+.33,4.04,.256,'#55565a',0,'metal');
    for(const s of [-1,1]){
      w.box(s*x,-.107,-.21,.415,.654,3.81,paint,0,'tile');
      w.box(s*x,-.051,0,.455,.658,.284,'#848374');
      windowBay(w,s*width*.237,-.295,4.067,2.797,1.828,s+3,true);
    }
    if(snacks){
      w.box(0,.43,2.432,width+.043,.173,.379,'#753a2b',0,'wood');
      w.box(0,.078,3.013,5.146,.236,.93,'#693c27',0,'wood');
      w.sign(0,.212,3.508,4.96,.777,'川島商店','#e3c694','#743628');
      for(let i=-6;i<7;i++){
        w.box(i*.659,.683,2.31,.648,.266,.345,i%2?'#b4502d':'#e5c898');
        w.quad([i*.659-.327,.138,2.961],[i*.659+.327,.138,2.961],
          [i*.659+.327,.821,2.655],[i*.659-.327,.821,2.655],i%2?'#bf613e':'#edce98','paint');
      }
      // Penny sweets on worn wooden steps. Keep the middle clear.
      for(const s of [-1,1]){
        w.box(2.46*s,.001,.468,2.973,.087,1.692,'#49372a');
        for(let j=0;j<4;j++){
          w.box(2.46*s,.107,.643+j*.334,2.974,.192,.051,'#97734c',0,'wood');
          for(let i=0;i<9;i++){
            const h=.139+(i*5+j*2)%4*.038;
            w.box(2.46*s+(i-4)*.315,.161,.699+j*.334,.259,.121,h,pick(treats,(i+1)*(6-j)+s));
          }
        }
        w.box(s*2.642,.135,0,2.467,.418,.64,'#a77a4a',0,'wood');
        for(let i=0;i<5;i++){
          const q=s*2.642+(i-2)*.446;
          w.box(q,.121,.637,.411,.389,.09,'#ccaa75',0,'wood');
          w.box(q,.144,.732,.342,.292,.114,pick(treats,i+s));
        }
        w.box(s*.966,.051,0,.071,.138,2.38,'#876749');
      }
      w.sign(2.25,.351,.466,1.398,.256,'当たりつき','#edcc81','#832e23');
      w.sign(-2.737,.354,.463,1.74,.31,'コロッケ 50円','#f2dd98','#653422');
      w.sign(0,.089,1.897,1.712,.356,'駄 菓 子','#8b382c','#e3d19b');
    }else if(arcade){
      w.box(0,.252,2.746,width+.1,.61,1.382,color);
      w.sign(0,.573,3.302,5.967,1.025,'MAGIC','#382c4b','#f6c351');
      w.sign(0,.585,3.974,5.846,.264,'アミューズメントスペース','#59344a','#f6e8cb');
      for(const s of [-1,1]){
        w.sign(s*4.258,.582,3.397,2.276,.548,'GAME','#543348','#fff9cf');
        for(let j=0;j<3;j++){
          const x=s*(1.612+j*1.372);
          w.box(x,.016,.054,1.256,.397,1.923,'#443859');
          w.box(x,.223,1.167,.862,.033,.583,'#243450',0,'glass');
          w.sign(x,.247,1.487,.71,.174,['START','GAME OVER','1 PLAYER'][j],'transparent',j?'#fed47c':'#83dba8');
          for(let i=0;i<6;i++)w.box(x-.349+i*.121,.242,1.256,.086,.02,.096,
            pick(['#8ca4c5','#c35273','#dcd159'],i+j));
          w.box(x+.254,.212,.391,.331,.066,.249,'#292731');
          w.box(x+.267,.247,.497,.139,.019,.043,frame);
          w.box(x,.308,.771,1.214,.31,.12,'#b8b1aa');
          for(let i=0;i<3;i++)w.rod([x+.051+i*.095,.363,.89],[x+.051+i*.095,.363,.923],.042,
            ['#a74960','#ebae49','#3c758c'][i],6);
          w.rod([x-.232,.349,.859],[x-.232,.349,1.025],.041,iron,5);
          w.oval(x-.232,.349,1.026,.061,.061,.061,'#d35944');
          w.sign(x,.228,1.913,1.243,.17,'PLAY　¥100','#423347','#ecd88e');
          w.rod([x,.591,.008],[x,.591,.069],.147,iron,8);
          w.rod([x,.591,.062],[x,.591,.373],.039,frame,8);
          w.rod([x,.591,.361],[x,.591,.448],.179,'#803c37',8);
        }
      }
      for(let i=-12;i<=12;i++)w.box(i*.455,.591,2.769,.066,.029,.074,i%2?'#ffe58d':'#ea7c39');
    }else{
      w.box(0,.121,2.577,width,.652,1.064,color);
      w.sign(0,.452,3.126,4.193,.793,'ローソン','#265f95','#fbf6e2');
      for(const z of [2.66,3.525])w.box(0,.455,z,width,.029,.042,'#e4eddc');
      w.box(0,.455,2.555,width,.027,.079,'#bc4c3f');
      for(let j=-3;j<=3;j++){
        const u=j*1.088;
        w.box(u,-.074,.151,1.074,.071,2.217,frame);
        w.box(u,-.029,.226,1.006,.042,2.069,j?'#718188':'#374756',0,'glass');
        if(j){
          w.box(u,.003,.694,1.062,.039,.213,'#275581');
          w.box(u,.016,.625,1.052,.036,.054,'#bc564a');
          w.box(u-.152,.027,1.002,.538,.014,.717,j%2?'#e6d586':'#e1d8cf');
          w.box(u-.156,.045,1.467,.443,.018,.183,j%2?'#c1523c':'#477485');
        }
      }
      w.sign(-2.354,.061,1.176,1.066,.212,'お弁当','#e7d386','#ba3b26');
      w.sign(.119,.044,1.16,1.109,.223,'いらっしゃいませ','#275581',chalk);
      w.sign(3.258,.473,3.088,1.079,.39,'24 H','#2b5a86','#f3ecd2');
    }
    w.shade(0,.137,.008,width*1.56,2.91,.48);
  }
  function utility(w,x,y,n,light){
    const col=n%2?'#777974':'#7d7768';
    w.rod([x,y,-.17],[x,y,7.16],.152,col,8,'concrete');
    w.rod([x,y,.331],[x,y,1.241],.155,'#363835',8);
    for(let j=0;j<4;j++)w.rod([x,y,.39+j*.212],[x,y,.479+j*.212],.16,'#cb9938',8);
    w.box(x,y,6.536,1.787,.159,.104,iron);
    w.box(x+.11,y,4.978,.69,.283,.211,iron);
    w.rod([x+.442,y,5.171],[x+.442,y,5.948],.244,'#4a5051',8);
    if(light){
      w.rod([x,y,3.21],[x-.71,y+.436,3.826],.042,frame);
      w.box(x-.718,y+.454,3.841,.772,.266,.121,'#888780',-.392);
      w.box(x-.718,y+.454,3.811,.705,.233,.082,'#fff2bf',-.392);
    }
    if(n%2)w.sign(x,y+.16,1.853,.317,.644,'板 橋','#2f634e',chalk);
  }
  function streetlife(w){
    // The two school turns and the shabbier back streets.
    for(const offsets of [[13,32,56,84,109],[151,205,251],[293,343,392,443],[566,666,741,813]]){
      let prev;
      for(const m of offsets){
        const a=R.at(R.fromSurvey(m)),side=m<134?-1:1;
        const x=a.x-side*a.dy*4.634,y=a.y+side*a.dx*4.634;
        utility(w,x,y,m,m%3);
        if(prev)for(const [offset,h] of [[-.665,6.596],[.586,6.596],[.07,5.037]]){
          let p=[prev[0]+offset,prev[1],h];
          for(let j=1;j<=4;j++){
            const t=j/4,q=[prev[0]+offset+(x-prev[0])*t,prev[1]+(y-prev[1])*t,h-2.63*t*(1-t)];
            w.rod(p,q,.016,'#343333',4);p=q;
          }
        }
        prev=[x,y];
      }
    }
    for(const m of [47,99,161,202,279,305,334,392,424,567,598,717,802]){
      const a=R.at(R.fromSurvey(m)),angle=Math.atan2(a.dy,a.dx);
      w.local(a.x,a.y,0,angle,()=>{
        if(m%2&&m!==161&&m!==717){
          const y=m>275&&m<440?-5.46:-4.897;
          w.box(0,y,-.196,1.12,.96,.419,'#887d69',0,'concrete');
          w.tree(0,y,.1,3.692+m%3*.482,m,m>567||m===202);
        }
        if(m%3===1)bicycle(w,.43,4.719,-.19,pick(['#8c4c41','#32616a','#606361'],m));
        if(m===161||m===598||m===717)vending(w,.14,-4.431,0,m===598?'#d8d0bd':'#a13c37');
      });
    }
    for(let m=school.m+4;m<avenue.m-8;m+=3.1){
      const a=R.at(m);
      w.local(a.x+a.dy*5.35,a.y-a.dx*5.35,0,Math.atan2(a.dy,a.dx),()=>{
        w.box(0,0,-.243,3.17,.29,.86,'#958d7c',0,'concrete');
        grille(w,3.121,0,0,1.782,true);
        w.box(0,-.72,.09,3.22,.965,1.473,'#58643b',0,'leaf');
        w.oval(-.804,-.662,1.523,1.062,.674,.417,'#53633a','leaf');
        w.oval(.736,-.681,1.47,.951,.615,.528,'#636b3c','leaf');
      });
    }
    const a=R.position({m:school.m+19,side:-5.62});
    w.local(a.x,a.y,0,.04,()=>{
      w.box(0,0,1.778,3.681,.176,.713,'#504032');
      w.box(-1.106,.1,1.861,1.3,.012,.551,'#ebdfbb');
      JohokuLandmarks.stationPanel(w,-1.106,.113,2.136,.056);
      w.sign(.65,.104,2.136,2.212,.551,'第四小学校','#5d4c37','#ebdfbb');
      for(const u of [-1.54,1.54])w.rod([u,0,0],[u,0,2.49],.065,iron);
    });
    const panel=R.position({m:R.shopTurn+2.76,side:4.46});
    w.local(panel.x,panel.y,0,-.436,()=>{
      w.rod([0,0,0],[0,0,3.78],.091,'#67645b');
      w.box(0,.03,1.339,1.67,.211,2.422,'#766f5f');
      w.box(0,.153,1.399,1.563,.056,2.297,'#e6e0cc');
      w.sign(0,.19,3.157,1.53,.535,'J北学園','#eee8d6','#282836');
      w.sign(0,.19,2.599,1.43,.295,'この先 '+Math.round((R.length-R.shopTurn)/10)*10+'m','#eee8d6','#282836');
      w.sign(0,.19,1.995,.864,.811,'↙','#eee8d6','#b02d22');
      w.box(0,.08,.564,1.681,.092,.669,'#605547');
      w.sign(0,.138,1.058,1.603,.283,'← 川島商店','#f0daa4','#713825');
      w.sign(0,.138,.743,1.603,.281,'← ローソン','#285881','#f3f1dd');
    });
    w.local(0,highwayShift,0,0,()=>{
      w.local(323.19,469.16,-.07,.329,()=>storefront(w,'sweets'));
      w.local(332.18,472.2,-.07,.329,()=>storefront(w,'lawson'));
      // Seen from the highway, these signs face the other side.
      w.sign(321.25,460.38,3.11,5.13,.946,'川島商店','#e2c492','#652f23',.329+Math.PI);
      w.sign(330.34,463.48,3.11,5.18,.946,'ローソン','#265f95','#fbf6e2',.329+Math.PI);
      w.box(344.36,460.734,-.094,.513,.47,4.213,'#bec0b8');
      w.sign(344.49,461.16,3.72,2.84,1.109,'ローソン','#2e608b','#f5f4e8',.3);
    });
  }
  function plaza(w,mode){
    const north=mode==='north';
    w.box(0,0,-.378,95,75,.27,'#9b9183',0,'concrete');
    w.box(0,2.89,-.19,79,6.612,.178,north?'#ae8871':'#a19989',0,north?'brick':'tile');
    w.box(0,12,-.227,79,11.62,.143,tar,0,'asphalt');
    w.box(0,6.76,-.096,79,.158,.034,chalk);
    for(let i=-5;i<=5;i++)w.box(i*5,11.381,-.093,2.42,.199,.032,chalk);
    for(let i=0;i<9;i++)w.box(8.31,7.589+i*.985,-.094,3.21,.518,.029,chalk);
    if(north){
      storefront(w,'north');
      vending(w,6.638,.198);
      bicycle(w,5.821,.608,.16,'#a9493a');
      w.sign(-8.09,.181,2.258,2.06,.544,' ','#294b66','#f4e7c3');
      stationReading(w,-8.09,.181,2.258,.078);
      w.sign(-6.40,.181,2.258,1.32,.544,'北口 →','#294b66','#f4e7c3');
      w.rod([-7.43,.121,0],[-7.43,.121,2.527],.071,iron);
    }else{
      w.local(-4.464,0,0,0,()=>storefront(w,'sweets'));
      w.local(4.464,0,0,0,()=>storefront(w,'lawson'));
      vending(w,9.584,.026);
      bicycle(w,8.169,.524,.048,'#316468');
    }
    for(const d of [-1,1]){
      for(let j=0;j<3;j++){
        const left=d*(14.16+7.497*j);
        w.box(left,-4.426,-.21,7.052,8.612,7.229,pick(walls,j*5+d),0,'stucco');
        w.local(left,-.125,0,0,()=>facade(w,7.052,6.79,j+3,true,false));
      }
      w.tree(d*11.38,4.63,-.01,4.58,d+23,true);
      w.box(0,d<0?-13.78:23.638,-.15,74.36,8.32,8.835,'#ae9d82',0,'brick');
    }
    utility(w,-10.231,3.916,4,true);
  }
  function build(w){
    pavement(w);
    building(w,city.station,7);
    const camera=JohokuWorld3D.camera(1,1,{x:0,y:0});
    const ground=camera.unproject(0,0,0),high=camera.unproject(0,0,1);
    const ray={x:high.x-ground.x,y:high.y-ground.y};
    city.buildings.forEach((b,n)=>{
      if(b.lot==='forecourt')w.cutaway('building',()=>building(w,b,n,ray));
      else building(w,b,n,ray);
    });
    station(w);
    w.cutaway('prop',()=>{
      crossing(w);
      streetlife(w);
    });
  }
  globalThis.JohokuTown3D={build,plaza};
})();
