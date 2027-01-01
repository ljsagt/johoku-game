// Articulated figures for the oblique camera. All dimensions below are cm on a
// 170 cm mannequin. The root alone maps that mannequin to the actor's height.
(() => {
  'use strict';
  const pi=Math.PI,tau=2*pi;
  const bladeLength=80;
  const crop=(x,a,b)=>Math.max(a,Math.min(b,x));
  const mix=(a,b,f)=>a+(b-a)*f;
  function smooth(f){f=crop(f,0,1);return f*f*(3-2*f);}
  const roles=['recruit','math','turf','physics'];
  const instructors={
    pool:{face:21,hair:'part',width:1.21,coat:0x14243d},
    magara:{face:22,hair:'part',width:1.14,coat:0x14243d},
    yosan:{face:32,hair:'swept',width:1.08,coat:0x33363f},
    proof:{face:23,hair:'part',width:1.03,coat:0x65233d},
    mentor:{face:25,hair:'flat',width:1.43,coat:0x14243d},
    soccer:{face:24,hair:'fade',width:1.30,coat:0x7c173c}
  };

  // The faces already used in dialogue. Cell, centre of the nose at eye level,
  // eye line, chin, temple and brow slope, in pixels of the original painting.
  // These landmarks also define the face texture on the sculpted cheek surface.
  const faces=[
    [0,145,97,170,64,-.09], [2,145,98,173,65,-.09],
    [8,132,80,170,72,-.09], [9,140,87,175,65,-.09],
    [11,138,84,169,70,-.11], [10,143,90,164,64,-.12],
    [12,143,80,188,74,-.07], [13,130,85,183,79,-.04],
    [14,139,79,163,74,-.08], [15,138,86,170,75,-.08],
    [0,291,206,409,126,-.082], [0,267,202,417,125,-.104],
    [1,274,230,431,136,0], [1,261,217,413,117,.158],
    // The short-haired portraits leave a clear forehead under the separate hair mesh.
    [2,144,90,173,65,-.08], [10,149,82,164,64,-.08],
    [2,139,95,176,66,-.07], [10,142,78,163,65,-.11],
    [0,1136,166,279,62,-.28], // The artist beside his sketch in art-class.
    [0,251,194,390,114,0], // Kuramoto, facing the camera.
    [0,271,187,371,111,-.035], // Judo coach.
    [0,254,149,295,91,-.014], [0,270,185,352,111,-.16], // Swimming and ethics.
    [0,262,695,868,105,-.08], [0,265,159,316,104,.01],
    [0,255,158,316,102,0], [0,260,202,370,111,0], // Handball and geography.
    // The five senior portraits without glasses.
    [0,151,95,175,63,-.08],[0,393,94,176,64,-.11],[0,630,88,170,68,-.08],
    [0,868,96,175,63,-.09],[0,1103,90,173,69,-.1],
    [0,248,191,343,100,-.017], // Senior homeroom teacher.
    [0,293,175,324,103,-.045] // English. Keep both tattoos in the face texture.
  ];
  const skins=['#dea277','#dda57d','#dc996a','#dda176','#cc835d','#e8b08a',
    '#c27a58','#b36e47','#c58a66','#cf9063','#ce885c','#d9915c','#bc7450','#cd895f',
    '#d39369','#c78157','#d59669','#d08a5f','#cb8050','#d49974','#bf7951',
    '#bd7753','#cb8f65','#cb8961','#bf7950','#bd7950','#d09268',
    '#b87a53','#c48256','#ba7650','#c48a66','#d5976b','#c68c6a','#bd8056'];
  // Four 128px portraits fit each shared square. Leave square 15 white for clothes.
  const shared=[[7,21,22,25],[8,18,19,20],[9,23,32,26],[14,15,16,17],[4,27,28,29],[6,30,31,24],[5,33]];
  function cell(i){
    for(const group of shared){
      const n=group.indexOf(i);
      if(n!==-1)return [group[0]%4+n%2*.5,(group[0]>>2)+(n>>1)*.5,.5];
    }
    return [i%4,i>>2,1];
  }
  function atlas(){
    if(!globalThis.document)return;
    const sheet=['facesArt','staffArt','staffRightArt','pupils1Art','pupils2Art','artClassArt'].map(id=>document.getElementById(id));
    if(sheet.some(img=>!img?.naturalWidth))return;
    // Chrome treats sibling file URLs as different origins. The distributed
    // document embeds its images. A raw local source preview can still use
    // the model's skin colours without handing a tainted canvas to WebGL.
    if(location.protocol==='file:'&&sheet.some(img=>img.src.startsWith('file:')))return;
    const portraits=['kuramotoArt','judoCoachArt','otsukaArt','magaraArt','instructorsArt','haruoArt','mentorArt','geographyArt',
      ...Array(5).fill('makeoverArt'),'yosanArt','sazaeArt']
      .map(id=>document.getElementById(id));
    // A fast resume can precede image decoding. begin() retries incomplete sheets.
    if(portraits.some(img=>img?.complete===false&&!img.naturalWidth))return;
    const present=portraits.map(img=>!!img?.naturalWidth&&!(location.protocol==='file:'&&img.src.startsWith('file:')));
    const unit=256,tile=document.createElement('canvas'),map=document.createElement('canvas');
    map.width=map.height=unit*4;tile.width=tile.height=unit;
    const g=map.getContext('2d'),t=tile.getContext('2d');
    // The blank last cell is sampled by clothes, hair and accessories.
    g.fillStyle='white';g.fillRect(0,0,map.width,map.height);
    faces.forEach(([id,x,y,chin,w,slope],i)=>{
      if(i>=19&&!present[i-19])return;
      const [column,row,size]=cell(i),u=column*unit,v=row*unit,side=size*unit;
      g.fillStyle=skins[i];g.fillRect(u,v,side,side);
      t.clearRect(0,0,unit,unit);
      t.save();
      t.translate(128,128);t.scale(125/w,124/(chin-y));
      // Level tilted heads as well as the eye line before wrapping the cheeks.
      t.transform(1,-slope,i===18||i===instructors.magara.face?slope:0,1,0,0);
      const staff=i>=10&&i<14;
      const source=staff?1+i%2:i===18?5:i>=16?4:i>=14?3:0;
      t.drawImage(i>=19?portraits[i-19]:sheet[source],-x-(staff?0:(id%4)*240),-y-(staff?id*570:(id>>2)*240));
      // Feather towards the ears and the underside of the jaw. The back of the
      // head is modelled independently and never samples an eye or a shirt.
      t.restore();t.save();t.globalCompositeOperation='destination-in';
      for(const vertical of [false,true]){
        const ramp=t.createLinearGradient(0,0,vertical?0:unit,vertical?unit:0);
        for(const [stop,alpha] of [[0,0],[.06,0],[.20,1],[.8,1],[.97,0],[1,0]])
          ramp.addColorStop(stop,'rgba(0,0,0,'+alpha+')');
        t.fillStyle=ramp;t.fillRect(0,0,unit,unit);
      }
      t.restore();g.drawImage(tile,u,v,side,side);
    });
    const texture=new THREE.CanvasTexture(map);
    texture.userData.portraits=present;
    texture.colorSpace=THREE.SRGBColorSpace;
    return texture;
  }

  function appearance(p){
    const {kind='student',outfit='standard',coach='',year=3,sport=''}=p;
    if(kind==='cartographer')return {kind,key:kind,width:1.2,face:26,skin:skins[26]};
    const v=Math.abs(p.variant||0)%6,role=kind==='teacher'?roles.indexOf(coach):-1;
    const malePupil=['student','hero','enemy','rival'].includes(kind);
    const hero=kind==='hero',teacher=kind==='teacher';
    const english=teacher&&coach==='english',artist=teacher&&coach==='artist',master=teacher&&coach==='kendo';
    const soccer=teacher&&coach==='soccer',judoka=teacher&&coach==='dojo';
    const kuramoto=teacher&&coach==='kuramoto';
    const martial=master?'kendo':judoka?'judo':p.martial||'';
    const elder=kind==='passer'&&v>=4;
    const long=kind==='visitor'||kind==='passer'&&v%2===1&&!elder;
    const glasses=hero||malePupil&&kind!=='rival'&&([1,2,4].includes(v)||p.honors&&v!==5);
    const short=p.bald||kind==='rival'||martial||sport;
    const choice=hero&&p.face||0,neat=hero&&p.makeover&&!p.bald;
    const instructor=teacher&&instructors[coach];
    const staff=instructor?instructor.face:role>=0?10+role:kuramoto?19:judoka?20:english?33:artist?18:master?7:6+v%2;
    const face=neat?27+choice:choice?13+choice:teacher?staff:kind==='clerk'?9:long?5:elder?8+v%2:
      kind==='passer'?6+v%2:glasses?(v===1?3:short||v===2?1:0):short?4:2;
    const hair=instructor?instructor.hair:role>=0?['wave','fade','crop','crew'][role]:artist?'fade':master||judoka?'crop':long?'long':elder||kuramoto?'part':
      teacher?'wave':p.bald?'buzz':neat?['wave','part','crew','part','curl'][choice]:choice?['bowl','crop','part','curl'][choice-1]:
      short?'crop':v===2||v===3?'crew':v===4?'part':'bowl';
    const tool=teacher&&p.pose==='perched'?'':['bag','wipe','ruler','broom'].includes(p.melee)?p.melee:martial==='kendo'?'shinai':'';
    const bag=tool==='bag'||sport?'':JohokuPeople.bagStyle(p);
    const width=malePupil?([1,.92,.95,.98,1.02,1.05,1.075][year]||1)*
      (martial||sport?1.045:hero?1:[1,.96,.97,1.045,1.02,.94][v]):
      instructor?instructor.width:role===1?1.48:role===2?1.30:role===3?1.03:judoka?1.38:teacher?1.14:long? .91:1.04;
    const stylish=role===2&&outfit==='stylish';
    const coat=stylish?0xe7d7b6:instructor?instructor.coat:role>=0?[0xe1d9c9,0x383359,0x2b282e,0x292738][role]:
      kuramoto?0x51372b:english?0x6c4732:artist?0x14243d:master?0x1b2944:judoka?0xeae6da:teacher?[0x9a3428,0x254744,0x324760][v%3]:
      kind==='passer'?[0x315875,0x936037,0x31514c,0x813b4e,0x958066,0x823e2e][v]:
      kind==='clerk'?0xb1986b:kind==='visitor'?0x2f324c:
      kind==='rival'?0x213d31:martial?(martial==='kendo'?0x1b2944:0xddd9cd):
      sport?({rugby:0x192e57,soccer:0x325786,handball:0xe5dcbf,track:0x487074,basket:0x245185,archery:0xf0eee4}[sport]||0xb4c1c8):
      hero?0x262e3a:[0x25262e,0x20242b,0x282c3a,0x1d2027,0x232a32,0x272b32][v];
    const omura=kind==='enemy'&&p.omura===true;
    const weights=teacher&&p.pose==='perched'&&coach!=='turf';
    const open=p.untidy||outfit!=='standard';
    const robe=martial==='shorinji'&&!!p.robe,sleep=p.pose==='sleep';
    const key=[kind,year,v,face,hair,coach,outfit,open,bag,tool,martial,sport,p.snack,robe,sleep,omura,weights].join('/');
    return {kind,v,role,hero,teacher,omura,weights,english,artist,master,soccer,judoka,kuramoto,face,hair,tool,bag,width,coat,open,outfit,martial,sport,year,
      malePupil,instructor,stylish,skin:skins[face],snack:p.snack,robe,sleep,key};
  }

  // Swept, independently shaped cross-sections. Store the surfaces of every
  // moving part in one indexed geometry, lit by the same lights as the street.
  function tailor(a,material){
    const position=[],normalTint=[],uv=[],indices=[],joints=[],weights=[],bones=[];
    const tint=new THREE.Color();
    function bone(name){
      const joint=new THREE.Bone();joint.name=name;bones.push(joint);
      return bones.length-1;
    }
    function vertex(j,x,y,z,value=1,u=.875,v=.125){
      position.push(x,y,z);joints.push(j,0,0,0);weights.push(1,0,0,0);
      normalTint.push(tint.r*value,tint.g*value,tint.b*value);uv.push(u,v);
    }
    function surface(n,rows,point,cap=true){
      const first=position.length/3;
      for(let i=0;i<rows;i++)for(let k=0;k<n;k++){
        const t=tau*k/n;
        point(i,t,Math.sin(t),Math.cos(t),k);
        if(i){
          const p=first+(i-1)*n+k,q=k===n-1?p+1-n:p+1;
          indices.push(p,q,p+n,q,q+n,p+n);
        }
      }
      if(cap){
        const last=first+(rows-1)*n;
        for(let k=1;k<n-1;k++)indices.push(first,first+k+1,first+k,last,last+k,last+k+1);
      }
    }
    // Rows specify elevation, half width, half depth, longitudinal and lateral
    // shifts and a tint for cloth folds. A smaller exponent squares the corners.
    function sweep(j,c,rows,n=10,exp=1){
      tint.set(c);
      const shape=s=>exp===1?s:Math.sign(s)*Math.pow(Math.abs(s),exp);
      const folded=rows.length>5&&(c===coat||c===pants);
      surface(n,rows.length,(i,t,s,d)=>{
        const [y,w,r,z=0,x=0,value=1]=rows[i];
        const crease=folded&&i>0&&i<rows.length-1?Math.cos(t*3.4+j+i*1.25):0;
        const occlusion=folded? .9+.13*Math.abs(d)+.16*crease:1;
        vertex(j,x+(w+.29*crease)*shape(s),y+1.05*crease,z+(r+.3*crease)*shape(d),value*occlusion);
      });
    }
    function ball(j,c,x,y,z,w,h,r,n=8){
      sweep(j,c,[[y-h,w*.38,r*.38,z,x,.64],[y-h*.57,w*.84,r*.84,z,x,.83],
        [y,w,r,z,x],[y+h*.68,w*.76,r*.76,z,x,1.07],[y+h,w*.28,r*.28,z,x]],n);
    }
    function block(j,c,x,y,z,w,h,d){
      sweep(j,c,[[y-h/2,w/2,d/2,z,x,.68],[y+h/2,w/2,d/2,z,x,1.16]],8,.20);
    }
    // A local orthonormal frame along a seam, zip or strap.
    function cord(j,c,r,from,to,end=r,n=5){
      const v=new THREE.Vector3().fromArray(from),q=new THREE.Vector3().fromArray(to).sub(v).normalize();
      const f=new THREE.Vector3(0,0,1);
      if(Math.abs(q.z)>.92)f.set(1,0,0);
      const u=new THREE.Vector3().crossVectors(q,f).normalize();
      f.crossVectors(u,q);tint.set(c);
      surface(n,2,(i,t,s,d)=>{
        const [x,y,z]=i?to:from,k=i?end:r;
        vertex(j,x+k*(s*u.x+d*f.x),y+k*(s*u.y+d*f.y),z+k*(s*u.z+d*f.z));
      });
    }
    function piping(j,c,r,points){
      for(let i=1;i<points.length;i++)cord(j,c,r,points[i-1],points[i]);
    }

    const {role,v,face,hair,skin,coat,width:w,teacher,hero,martial,sport,bag,tool}=a;
    const black=0x12141d,steel=0xa6a095,ivory=0xf3e7c8,brass=0xdcb26b;
    const uniform=a.malePupil&&!martial&&!sport;
    const archer=sport==='archery',basket=sport==='basket',shorts=sport&&!archer;
    const rugby=sport==='rugby',yellow=0xffce1b;
    const pool=a.instructor===instructors.pool,magara=a.instructor===instructors.magara;
    const proof=a.instructor===instructors.proof,mentor=a.instructor===instructors.mentor;
    const yosan=a.instructor===instructors.yosan,suit=magara||yosan;
    const tracks=teacher&&role!==3&&!a.english&&!a.artist&&!a.kuramoto&&!proof&&!suit&&!martial&&!a.stylish;
    const trim=pool?0x3ad7d2:ivory;
    const pants=martial?coat:role===0?0x252a46:a.stylish?0x192338:tracks?coat:a.english?0x392d27:sport?0x22293c:0x212530;
    const torso=bone('waist'),head=bone('head');
    const sides=[bone('right thigh'),bone('right shin'),bone('right shoe'),bone('right sleeve'),
      bone('right cuff'),bone('right hand'),bone('left thigh'),bone('left shin'),bone('left shoe'),
      bone('left sleeve'),bone('left cuff'),bone('left hand')];
    const handTool=bone('grip');
    const size=a.malePupil?1.04-(a.year-1)*.014:role===1?1.11:teacher?1.035:1;
    const deep=role===1?1.42:role===2?1.35:mentor?1.29:a.soccer?1.15:1;
    const body=profile=>profile.map(([y,x,z,...rest])=>[y,x*w,z*deep,...rest]);

    function rig(){
      const g=new THREE.BufferGeometry();
      g.setIndex(indices);
      g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(normalTint,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));
      g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
      g.computeVertexNormals();
      const mesh=new THREE.SkinnedMesh(g,material);
      mesh.add(...bones.filter(b=>!b.parent));mesh.bind(new THREE.Skeleton(bones));
      // Arms, bags and equipment extend beyond the rest pose. Avoid walking every
      // skinned vertex for culling at first draw.
      mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,85,0),235);
      return {mesh,look:a,bones,size};
    }

    // Re-use the proportions of johoku-faculty/sculpt.py in the original
    // Blender study. Each ring narrows behind the jaw and widens at the brow.
    const [column,row,span]=cell(face);
    const shape=role>=0?[.96,1.01,1.14,.925][role]:mentor?1.15:a.soccer?1.08:a.judoka?1.1:face===5? .91:face===3||face===16||proof||yosan? .93:face===14?1.09:1;
    const jaw=role===2||mentor? .99:face===14||face===26||a.soccer||a.judoka||pool? .93:face===15||magara? .89:yosan? .78:.82;
    const contour=[
      [0,2.3,7.2,5.6],[1,5.6*jaw,8.8,1.2],[2.6,7.7*jaw,9.2,-3.5],
      [4.6,7.4,9.1,-6.1],[6,7.8,9.1,-7.8],[7.4,7.95,9.2,-8.3],
      [8.4,7.97,9.1,-9.0],[9.6,7.98,9.1,-9.45],[11.4,7.8,8.8,-10.1],
      [12.5,7.7,8.6,-10.55],[13.6,7.85,9,-10.95],[15.4,7.9,8.8,-11.05],
      [17.4,7.85,8.55,-10.75],[20,7.18,7.2,-9.9],[22.3,5.35,5.1,-7.9],
      [24,2.7,2.3,-5.2],[24.3,.9,-.6,-2.9]
    ];
    const hill=(x,y,s,d)=>Math.exp(-(x*x/(s*s)+y*y/(d*d)));
    const painted=material.map&&(face<19||material.map.userData.portraits[face-19]);
    tint.set(painted?0xffffff:skin);
    surface(36,contour.length,(i,t,s,d)=>{
      const [y,half,front,back]=contour[i];
      const x=shape*s*half,X=Math.abs(x);
      const nose=2.1*hill(X,y-8.35,yosan?1.25:1.1,1.4)+.8*hill(X,y-10.5,.86,2.5);
      const cheek=(pool?.35:.85)*hill(X-4.8,y-9.5,2.4,2.1)-.65*hill(X-3.2,y-12.3,2.5,1.1);
      const chin=.65*hill(X,y-1.5,2.4,1.25)+.52*hill(X,y-5.6,2.1,1);
      const z=mix(back,front,.5+.5*d)+(d>0?d*(1.9*s*s+nose+cheek+chin):0);
      const h=y+Math.max(0,1-d)*Math.max(0,5-y)*.18;
      const temple=(face===26||suit||pool||a.english||a.judoka)&&s<0?-.49:.49;
      const u=.5+(d<=0?temple:.48*s),v=.5-(y-12.1)*.039;
      const scalp=1-.08*smooth((y-18)/5);
      vertex(head,x*scalp,h-.53*smooth((y-18)/5),z*scalp,.8+.47*smooth(y/8),(column+u*span)/4,1-(row+v*span)/4);
    });
    for(const side of [-1,1]){
      ball(head,skin,7.93*shape*side,10.9,-.2,1.35,2.56,1.47);
      ball(head,0xa1654a,8.82*shape*side,10.9,.4,.55,1.4,.83,6);
      if(!painted){
        ball(head,black,side*3,12.1,8.84,1,.32,.4,6);
        cord(head,black,.37,[side*1.35,13.2,9.2],[side*4.9,13.6,8.6],.22);
      }
    }
    if(!painted){
      if(face===17||a.kuramoto||mentor||magara)piping(head,0x7b3e33,.33,[[-2.5,5.9,9.1],[0,5,9.63],[2.5,5.9,9.1]]);
      else cord(head,0x7b3e33,.29,[-2.2,5.2,9.28],[2.2,5.2,9.28]);
    }

    if(a.kind==='cartographer'){
      // RX-78-2. The armour has planar faces and bevels, unlike the cloth
      // sections above. Keep every plate and both weapons in one skinned mesh.
      const blade=bone('light blade'),rifle=bone('rifle'),saber=bone('saber grip');
      const shield=bone('shield'),stowed=bone('spare grip');
      const white=0xf4f6f3,light=0xffffff,edge=0xb5c3cf,grey=0x8596a9,iron=0x475469,gun=0x354055;
      const joint=0x202739,blue=0x1956c8,navy=0x122f77,red=0xf02332,ruby=0x9e1022;
      const gold=0xffc21a,shine=new THREE.Color(2.7,1.65,.08);
      function facePlate(j,c,points,value=1){
        const start=position.length/3;
        tint.set(c);
        for(const [x,y,z] of points)vertex(j,x,y,z,value);
        for(let k=2;k<points.length;k++)indices.push(start,start+k-1,start+k);
      }
      // Same section units as sweep, with independent normals at each fold.
      function armor(j,c,rows,b=1.3){
        let prev;
        for(const [y,w,d,z=0,x=0] of rows){
          const k=Math.min(b,w*.75,d*.75);
          const ring=(k?[
            [-w+k,d],[w-k,d],[w,d-k],[w,-d+k],
            [w-k,-d],[-w+k,-d],[-w,-d+k],[-w,d-k]
          ]:[[-w,d],[w,d],[w,-d],[-w,-d]]).map(([u,v])=>[x+u,y,z+v]);
          if(!prev)facePlate(j,c,[...ring].reverse(),.62);
          else for(let i=0;i<ring.length;i++){
            const n=(i+1)%ring.length;
            facePlate(j,c,[prev[i],prev[n],ring[n],ring[i]],k&&i%2?1.10:1);
          }
          prev=ring;
        }
        facePlate(j,c,prev,1.06);
      }
      const slab=(j,c,x,y,z,w,h,d,b=0)=>armor(j,c,[[y-h/2,w/2,d/2,z,x],[y+h/2,w/2,d/2,z,x]],b);
      // The waist emblem and the two red abdominal segments sit below the
      // deep blue chest. The centre rib projects beyond the vent housings.
      armor(torso,joint,[[-7,14,9],[14,14,10],[34,17,12]],3);
      armor(torso,white,[[-6,19,12],[9,19,13],[14,16,12]],2);
      armor(torso,red,[[12,14,10],[17,16,12],[23,16,12],[31,18,13]],2);
      slab(torso,ruby,0,22,0,32.6,1.4,24.4,2);
      armor(torso,blue,[[23,16,12],[30,21,14,1],[45,22,14,0],[50,18,12]],2.5);
      armor(torso,navy,[[15,5,2,12],[31,6,3,14],[44,6,3,14]],.8);
      armor(torso,blue,[[19,4,1,14],[31,6,2,16],[43,6,2,16],[48,4,2,12]],.8);
      armor(torso,gold,[[48,14,10],[51,14,11],[54,12,10]],2);
      armor(torso,iron,[[53,8.5,6.7],[55.3,8.2,6.5],[56,7.1,6.2]],2);
      sweep(torso,skin,[[55,5.4,5.25,.3],[59,5,5.2,1.1],[64,5.9,5.9,1.6]],14);
      armor(torso,white,[[-6,6,3,13],[11,5,3,13]],.9);
      slab(torso,red,0,7,16.2,9.5,8.5,1);
      for(const s of [-1,1])cord(torso,gold,1,[0,4,17],[s*4,10,17],.7,5);

      // Backpack, two propellant nozzles and paired over-shoulder sabers.
      slab(torso,gun,0,34,-17.5,31,33,13,2);
      slab(torso,iron,0,37,-24,18,23,4,1.7);
      for(const y of [31,36,41])slab(torso,joint,0,y,-26,12,1.5,1);
      for(const s of [-1,1]){
        armor(torso,white,[[-10,7.8,3.4,13,s*13],[7,7.4,3,12,s*12],[11,7,3,11,s*11]],1);
        slab(torso,gold,s*12,5,16,10,10,4,1);
        armor(torso,white,[[-7,4.5,11,0,s*19],[9,3.4,10,0,s*17]],1.4);
        slab(torso,white,s*10,0,-12,14,19,6,1);
        slab(torso,navy,s*13.2,36,14.7,14.4,13.4,3,.6);
        slab(torso,joint,s*13.2,36,16.1,12.5,11.6,1);
        for(const y of [31.8,35.8,39.8])slab(torso,gold,s*13.2,y,17.25,12.5,2.35,3.1,.5);

        // Shoulder cowls remain level while the arms pivot underneath.
        armor(torso,edge,[[33,8,9,0,s*30],[45,10.4,10,0,s*30]],2);
        armor(torso,white,[[35,9,11,0,s*30],[48,11,11.5,0,s*30],[51,9.7,10,0,s*30]],1.4);
        slab(torso,light,s*30,43,11.05,16,11,1.2,.5);
        slab(torso,grey,s*40.32,44,0,1.2,1.3,15);
        slab(torso,edge,s*30,40,-11.3,13,1,1);
        slab(torso,iron,s*12,45,-18.5,9,18,12,1.4);
        cord(torso,joint,4,[s*12,51,-18],[s*12.5,56,-18],3.4,10);
        const mount=s<0?stowed:torso;
        cord(mount,white,2.15,[s*12.5,54,-18],[s*16,77,-19],1.95,10);
        cord(mount,grey,2.32,[s*15.4,73,-18.8],[s*15.6,74,-18.9],2.3,10);
        cord(mount,light,2.42,[s*15.8,76,-19],[s*16,78,-19],2.35,10);
        cord(torso,iron,3.5,[s*9,23,-18],[s*9,15,-20],6.2,10);
        cord(torso,joint,5.5,[s*9,15,-20],[s*9,14.6,-20.1],5.5,10);
        cord(torso,ruby,3.8,[s*9,15,-20],[s*9,14.2,-20.2],3.8,10);
      }

      // A side part opens above her right brow. The bob wraps the nape and
      // turns in beneath the ears, moving with the same head as the portrait.
      sweep(head,0x23181a,[[1.4,6.8,3.5,-5.6],[4.5,9,5.2,-5.4],[10,9.36,5.7,-5.3],[17,8.7,4.7,-5.1]],24);
      tint.set(0x2e2020);
      surface(44,13,(i,t,s,d,k)=>{
        const f=Math.max(0,i-1)/11;
        const fringe=14.45+5.4*hill(s-.42,0,.47,1);
        const edge=mix(1.8+1.75*Math.abs(s),fringe,smooth((d+.34)/.85));
        const y=mix(edge+.26*Math.cos(k*2.29),26.65,1-(1-f)**1.55);
        const round=Math.sqrt(Math.max(0,1-(Math.max(0,y-14)/12.65)**2));
        const volume=round*(i===0?.80:.84+.16*smooth(y/10));
        const streak=Math.sin(t*16-3*f)+.41*Math.sin(t*11+f*2);
        const x=(10.21+.23*streak)*volume*s-.57*f;
        const z=-1.52+(11.86+.16*streak)*volume*d;
        vertex(head,x,y-(i===0?.18:0),z,.57+.76*f+.22*streak);
      },false);

      for(const side of [-1,1]){
        const [thigh,shin,shoe,sleeve,cuff,hand]=sides.slice(side<0?0:6);
        // Knee pivots, raised knee guards and the flared plate over the ankle.
        armor(thigh,white,[[-37,7,7.1],[-31,8.1,8.6],[-7,8.6,8.7],[1,7.5,7.2]],2.5);
        slab(thigh,edge,0,-32,-1,14.5,1.4,16,2);
        cord(shin,joint,7.5,[-8,0,0],[8,0,0],7.5,12);
        cord(shin,grey,5.5,[side*8,0,0],[side*9.6,0,0],5.4,12);
        cord(shin,edge,3.7,[side*9.6,0,0],[side*10.2,0,0],3.7,10);
        armor(shin,white,[[-39,7.1,7.2],[-27,6.8,7.2],[-18,9.4,10.6,-2],[-10,9.7,10.5,-1],[-3,7.8,7.9]],3);
        armor(shin,light,[[-18,3.8,2,7],[-4,6.6,3.9,9],[4,6.1,3.5,8.5],[6.2,5.5,3,7.5]],1.4);
        slab(shin,grey,0,-12,10.65,1.5,8,1.2);
        armor(shin,white,[[-40,10,10.3,1],[-36,10,10.2,1],[-32,7.5,8,0]],1.6);
        cord(shin,grey,3.6,[side*8,-36,1],[side*10.9,-36,1],3.7,10);
        cord(shin,edge,2.6,[side*10.9,-36,1],[side*11.4,-36,1],2.56,10);
        slab(shoe,ruby,0,-5.7,4,18,2.6,31,1.5);
        armor(shoe,red,[[-5,9.2,16.2,4],[0,9.2,16.2,4],[3,8.1,13,3]],1.8);
        armor(shoe,white,[[.5,9,11.5,1.5],[4.5,8.7,10,1.5],[7,7.2,7]],1.6);

        // Segmented upper arm, dark elbow, gauntlet and five-finger glove.
        armor(sleeve,white,[[-26,6.2,6.2],[-21,6.8,7.3],[-4,7,7],[-1,6,6]],1.5);
        slab(sleeve,edge,0,-17,0,13.7,1.1,14.6,1.5);
        cord(cuff,gun,6.7,[-7,0,0],[7,0,0],6.7,10);
        cord(cuff,grey,4.1,[side*7,0,0],[side*7.6,0,0],4,10);
        armor(cuff,white,[[-23,6.1,6.2],[-9,7.8,8.1],[-4,7.5,7.5]],1.9);
        slab(cuff,edge,side*6.5,-13,0,2.6,12,9,1);
        slab(cuff,iron,side*7.9,-13,0,.5,5,3);
        slab(cuff,joint,0,-23,0,11,5,10,1.3);
        slab(hand,gun,0,-2,0,11.7,11,12,1.5);
        for(const y of [-6,-3,0,3])slab(hand,iron,0,y,5,10,2.4,4,.65);
        slab(hand,grey,-side*5,-1,3,4,5,8,1);
      }

      // Shield, with a pale rim, viewing port and tapered cross on its face.
      armor(shield,white,[[-45,11,2.3],[-33,18,3],[32,18,3],[43,11.5,2.6]],1.05);
      armor(shield,red,[[-42,10,.9,2.4],[-32,15.3,1.1,3],[31,15.3,1.1,3],[40,10,1,2.8]],.4);
      slab(shield,edge,0,29,4,23,9,2.2,.8);
      slab(shield,joint,0,29,5.1,20,6,1.1,.55);
      slab(shield,grey,0,30.5,5.7,17,1.5,.3);
      armor(shield,gold,[[-40,.1,.4,4.4],[-7,2.6,.65,4.7],[20,.1,.4,4.45]],0);
      armor(shield,gold,[[-10,.1,.55,4.9],[-7,14,.6,4.7],[-4,.1,.55,4.9]],0);
      slab(shield,grey,0,0,-3.1,24,63,1,1);
      for(const y of [-12,10])slab(shield,iron,0,y,-5,16,4,6);
      slab(shield,joint,0,-1,-8,3.7,24,3.7);

      // Rifle and hilt occupy the same right-hand socket at different times.
      // The muzzle is at local Z=54. The pink blade starts at Z=12 instead.
      slab(rifle,gun,0,2,6,11,13,36,1.6);
      slab(rifle,iron,0,8,7,10,3,27,1.1);
      slab(rifle,gun,0,-5,11,8,12,8,.8);
      slab(rifle,joint,0,-10,5,6,3,18,.8);
      for(const side of [-1,1]){
        slab(rifle,grey,side*5.5,3,7,1.1,6,18);
        for(const z of [1,5,9,13])slab(rifle,gun,side*6.1,3,z,.6,5,1.9);
      }
      const tube=(c,r,z,end,y=0)=>cord(rifle,c,r,[0,y,z],[0,y,end],r,10);
      tube(iron,5.2,20,28);tube(gun,2.8,27,53);
      tube(iron,3.4,45,53.8);tube(black,2.1,53.8,54);
      slab(rifle,gun,0,10,15,5,10,5);
      tube(joint,6.4,9,19,15);tube(gold,5.7,18,20,15);tube(shine,4.3,20,20.5,15);
      cord(rifle,gun,2.4,[0,0,19],[15,0,19],2.4,9);
      cord(saber,white,2.8,[0,0,-11],[0,0,12],2.8,10);
      for(const z of [-11,7,10])cord(saber,edge,3.4,[0,0,z],[0,0,z+1.5],3.4,10);
      cord(blade,new THREE.Color(3.7,.1,.96),3.7,[0,0,0],[0,0,bladeLength],1.5,10);
      for(const s of [-1,1])cord(blade,new THREE.Color(4,2.5,3.6),1.42,[0,s*3.4,0],[0,s*1.42,bladeLength],.8,6);
      return rig();
    }

    // The skirt of the jacket overlaps the belt, unlike the shorter sports kit.
    sweep(torso,a.robe?0x252733:coat,body([
      [sport?1:-9,17.7,12.4,0,0,.61],[sport?2:-7.6,17.9,12.5,0,0,1.13],
      [4,16.6,11.2,.4],...(a.stylish?[]:[[7.3,16.3,10.2,.3,0,.56],[10,16,11,.1,0,1.35]]),
      [13,15.5,10.7,0,0,.88],[21,15.9,10.5,0],[34,18,11,.9],
      [41,18.4,10.4,.8],[44,18.4,8.8,.4,0,1.2],
      [47,14.3,6.8,0,0,1.36],[51,6.8,5.6,0,0,.75]
    ]),16,.72);
    sweep(torso,skin,[[47,5.9,6],[58,5.5,5.8,1.5],[61,6.3,6.3,2]],10);
    const collar=uniform&&!a.open||tracks;
    if(collar){
      sweep(torso,uniform?0x161922:coat,[[47.8,9*w,7.4,.8],[49.5,8*w,7.4,1],[54.7,7.5*w,6.7,1]],12);
      sweep(torso,tracks?steel:ivory,[[54.6,7.35*w,6.6,1],[55.3,7.25*w,6.55,1]],12);
    }else if(shorts){
      const trim=sport==='handball'?0x792922:ivory;
      sweep(torso,trim,[[49,8.8,7.6],[51,7.2,6.9]],12);
      if(rugby){
        // Wrap the full chest and waist so both hoops stay visible on a turn.
        sweep(torso,yellow,body([[11,16.7,11.8,0,0,.84],[20.5,16.75,11.4,.1]]),16,.72);
        sweep(torso,yellow,body([[30,18.3,11.9,.7,0,.87],[39.5,19,11.6,.85]]),16,.72);
      }else if(basket){
        for(const s of [-1,1]){
          const z=s>0?12.1:-11.1;
          piping(torso,trim,1.8,[[-s*5,35,z],[s*5,35,z],[-s*2,20,z]]);
          piping(torso,trim,1.32,[[s*12*w,46,5],[s*14*w,39,8],[s*17*w,31,6],[s*15*w,4,6]]);
        }
      }else{
        block(torso,trim,9.4*w,38.1,10.6,4.5,4.7,1.5);
        block(torso,trim,2.2*w,29.7,-10.8,2.35,14,1.2);
      }
    }else if(a.stylish){
      // The deep V, notched lapels and double row of buttons follow the coach's broad chest.
      const wine=0x79243c,seam=0x916c48;
      sweep(torso,wine,[[47,8.7,7.6],[50,8.9,8.6],[54,8.2,7.8]],12);
      sweep(torso,wine,[[21,1,.9,14.6],[34,6,1.1,15.9],[41,8.6,1.2,14.9],
        [46,8,1.6,10.7],[50,7.7,1.3,8.3]],10);
      for(const s of [-1,1]){
        sweep(torso,ivory,[[20,.65,.7,15.1,0],[34,3.9,.83,15.7,9*s],
          [39,4.7,.9,14.6,12*s],[40,2.8,.9,14.4,10*s],[43,3.5,.9,12.8,12*s],
          [49,1.8,.9,7.7,8*s]],8);
        piping(torso,seam,.56,[[0,20,15.6],[16*s,39,14.9],[11.5*s,40,15.1],[15*s,43,12.6],[9*s,49,7.9]]);
        for(const y of [1,10,19])ball(torso,brass,s*6.5,y,y===1?16:15.2,1.7,1.7,1.1);
        piping(torso,seam,.7,[[10*s,5,14.8],[14*s,6.5,13.6],[18*s,8,10.3]]);
      }
      sweep(torso,wine,[[29,4.2,.8,13.7,14],[31,3.5,1,13.6,14],[34,.4,.6,13.1,15]],8);
      cord(torso,seam,.74,[10,29,15.1],[18,30,12.1]);
    }else if(!martial&&!archer){
      const lining=a.kuramoto||suit?0xfff9eb:a.outfit==='knit'?0x743245:a.outfit==='schoolKnit'?0x212d4f:
        a.outfit==='shirt'?0x85a4b5:0xe5ded1;
      const vneck=role===3||a.artist||proof||a.kind==='passer'||a.kind==='visitor';
      const point=vneck?35:19;
      sweep(torso,lining,[[point,1,.8,11.9],[41,7.3,1,11.35],[48,7.4,1.2,7],[51,6,1.2,5.1]],8);
      for(const side of [-1,1]){
        if(!vneck)cord(torso,0x363b4b,1.05,[0,19,11.9],[side*8,41,11.7]);
        cord(torso,ivory,2.1,[side*5.75,42,10.2],[side*5.45,51,5.4],1.88);
      }
      if(role===3)block(torso,brass,9.5,33,10.7,3.9,1.55,1.5);
      if(proof){
        cord(torso,0x472b2a,2.21,[0,46,10.75],[0,35,12.6],1.46);
        cord(torso,0xed3326,1.19,[10.3,39,10.3],[8.9,30,11.15]);
        block(torso,0x993b55,9,30,11.3,8,1.6,1.81);
      }
      if(a.english||a.kuramoto||suit){
        if(a.english)cord(torso,0x722337,2.45,[0,45,11],[0,22,13.4],2.8,6);
        if(suit)sweep(torso,magara?0x5c7691:0x9b4448,[[19,.4,.3,12.8],[23,2.8,.58,13.1],[41,1.45,.63,12.7],
          [43,1.52,.83,12.07,0,.6],[47,2.5,.88,9],[49,2,.3,7.55]],8,.6);
        for(const side of [-1,1])
          piping(torso,magara?0x334667:yosan?0x595d66:0x875e41,1.53,[[side*7,48,7],[side*10,39,10.4],[0,18,12.45]]);
        for(const y of [6,15])ball(torso,0x2d1e17,0,y,11.2,1.32,1.32,1);
      }
      if(a.artist){
        cord(torso,steel,.47,[0,36,12.9],[0,25,11.7]);
        block(torso,steel,0,35,13.4,1.6,3.1,.8);
      }
      if(a.kind==='clerk')sweep(torso,0x373240,body([[-17,20,13],[14,17.3,12.4],[34,16.3,12.8]]),12,.66);
    }
    if(uniform){
      const top=a.open?2:5;
      cord(torso,0x3e414c,.37,[0,-7,12.65],[0,top*8.6,12.35]);
      for(let i=0;i<top;i++)ball(torso,brass,0,4.8+i*9.3,12.35,1,1.15,.68,6);
      block(torso,0x363949,10*w,32,10.2,8.2,1.05,.65);
      if(!a.open)block(torso,brass,-4*w,51.8,7.4,1.9,1.35,.95);
      for(const side of [-1,1])cord(torso,0x101218,.6,[side*8*w,.8,10.5],[side*13*w,5.4,7.5]);
    }
    if(martial||archer){
      const trim=martial==='kendo'?0x304366:0xece4d6;
      if(a.robe){
        // The sleeveless hōi covers the trunk but leaves the white gi at the V and arms.
        sweep(torso,trim,[[30,1,.9,11.7],[44,7.6,1.2,10.1],[50,5.2,1.9,5]],8);
        for(const s of [-1,1]){
          piping(torso,trim,1.7,[[s*5.55,49,6],[s*7,43,11],[0,29,12.2]]);
          piping(torso,0x363945,2.4,[[s*9,49,5],[s*10.7,43,10],[0,23,11.8],[-s*8,11,10.1]]);
        }
        sweep(torso,0x20232d,body([[-11,20.9,14.3,0,0,.76],[-9,20.6,14.1],[6,17.2,12.3]]),16,.7);
        sweep(torso,black,body([[2,18,13.3],[11,17.2,12.5]]),16,.7);
        ball(torso,brass,13,35,10.3,3.5,3.5,1.5);
        ball(torso,0x91342b,13,35,11.1,2.55,2.55,1.25);
      }else for(const s of [-1,1])piping(torso,trim,1.98,[[s*5.55,49,6],[s*7,43,11],[0,29,12.2],[-s*9,11,10.8]]);
      if(archer){
        sweep(torso,pants,body([[-7,20,14.8],[7,18.9,13.9]]),16,.67);
        sweep(torso,black,body([[4,19.6,14.52],[11,17.7,13]]),16,.67);
      }else if(a.judoka){
        sweep(torso,black,body([[3,17.4,12.9],[10,17.1,12.4]]),16);
        cord(torso,brass,.77,[4.1,-4.8,16.2],[7.1,-3.7,16.2]);
      }else sweep(torso,black,body([[4,16.4,11.3],[9,16.3,11.5]]),12);
      block(torso,black,0,6,12,6,4,3);
      for(const side of [-1,1])cord(torso,black,1.5,[side,6,12],[side*6,-7,14],2.5);
      if(martial==='kendo')sweep(torso,0x121522,body([[10,16.7,12.7],[31,18.9,13.8,1],[36,17.8,12.6,1]]),12,.65);
      if(martial==='shorinji'&&!a.robe)block(torso,0xa93123,11,34,10.7,4.8,5.9,1.26);
    }
    if(tracks){
      if(a.instructor)for(const side of [-1,1]){
        const edge=side*w;
        for(const z of [-2,2])piping(torso,trim,1.42,[[edge*7,51,z],[edge*14,47.15,z],[edge*18,45.5,z]]);
        if(mentor)piping(torso,0xbf4d38,1.32,[[edge*7,51,0],[edge*14,47.15,0],[edge*18,45.5,0]]);
        if(pool)for(const d of [-1,1])piping(torso,trim,1.38,[[0,34,d*11.8+.9],[edge*10,37,d*10.5+.9],[edge*17,41,d*6+.9]]);
      }
      if(a.soccer)for(const side of [-1,1])for(const d of [-1,1]){
        const edge=side*w;
        piping(torso,ivory,1.32,[[0,34,d*11.7+.9],[edge*10,38,d*10.1+.9],[edge*17,42,d*5.6+.9]]);
      }
      piping(torso,steel,.45,[[0,-6,12.95*deep],[0,40,12.45*deep],[0,51,8.6]]);
      block(torso,steel,0,39,12.2*deep,1.6,3.1,.8);
      for(const side of [-1,1])piping(torso,black,.57,[[side*6,49,7.6],[side*4.6,40,12.35*deep],[0,23,12.5*deep]]);
      block(torso,steel,0,22,13.09*deep,2.4,4,1.1);
    }
    if(a.sleep){
      // Fasten the strand and bead to the lip, even as the sleeper breathes.
      cord(head,0x75dfff,1.04,[-1.6,5.2,9.4],[-.75,4.55,16.4],1.28);
      ball(head,0x67ddff,-.75,4.55,16.4,2.36,2.13,2.28);
      ball(head,0xe7fdff,-2.16,4.32,17.83,.78,.87,.78);
    }
    if(a.kuramoto||magara){
      const wire=magara?0x6b737d:0x563d2e;
      // The portrait already has round lenses. Continue the temples to the ears.
      if(!painted)cord(head,wire,.19,[-1.5,12.2,10],[1.5,12.2,10]);
      for(const s of [-1,1]){
        if(!painted)piping(head,wire,.17,Array.from({length:13},(_,i)=>{
          const r=Math.cos(i*pi/6);
          return [s*(3.4+2.26*r),12+1.58*Math.sin(i*pi/6),9.63-.5*r];
        }));
        piping(head,wire,.18,[[5.6*s,12.1,painted?7.65:9.13],[8*s,12.54,5.5],[8.35*s,12.9,.3]]);
      }
    }else if([0,1,3,9,13,16].includes(face)||proof||a.english||yosan){
      const square=face===3||face===16||proof||a.english||yosan;
      const frames=square?0x15181d:face===13?0x24283e:0x493f37;
      const lenses=!((yosan||a.english)&&painted);
      if(lenses)cord(head,frames,yosan?.39:.23,[-1.45,12.42,10],[1.45,12.42,10]);
      for(const s of [-1,1]){
        const x=s*shape;
        if(yosan&&lenses)piping(head,frames,.39,[[x,12.3,10],[x*1.13,13.76,9.96],
          [x*6,13.76,8.8],[x*6.1,12.1,8.61],[x*5.86,10.64,8.77],[x*1.4,10.64,9.75],[x,12.3,10]]);
        else if(lenses)piping(head,frames,square? .31:.22,[[x*1,12.3,10],[x*1.2,13.5,9.96],
          [x*5.85,13.5,8.8],[x*6.1,12.1,8.61],[x*5.7,10.9,8.77],[x*1.75,10.9,9.75],[x,12.3,10]]);
        if(!lenses)piping(head,frames,.36,[[x*6,12.74,6.28],[x*7.34,12.86,3.85],[x*8.25,12.9,.3]]);
        else piping(head,frames,yosan?.39:.29,[[x*6,12.74,8.75],[x*8.06,12.86,6],[x*8.25,12.9,.3]]);
      }
    }
    const fringe={wave:18.8,curl:16.7,crop:18.5,flat:18.7,crew:17.2,buzz:19.2,fade:21,part:17.6,bowl:15.55,long:17.6,swept:19.1}[hair];
    const puff=a.kuramoto?2.65:{wave:2.7,curl:2.45,crop:.42,flat:.42,crew:1.0,buzz:.13,fade:.24,part:1.3,bowl:1.6,long:1.4,swept:1.84}[hair];
    const hairColor=hair==='buzz'?0x3b2923:a.judoka?0x171820:face===8||face===9||proof?0x55514c:
      hair==='wave'||hair==='long'?0x2d201b:a.kind==='rival'?0x392820:0x1e1c20;
    const parted=(face===16||face===30)&&hair==='part'||a.kuramoto||proof||magara||pool;
    function frontEdge(s,d,k){
      // The long side of the part sweeps down to the temple, leaving a higher right brow.
      const top=a.kuramoto?18+2.95*hill(s+.27,0,.34,1):magara?17.65+3.3*hill(s-.45,0,.43,1):parted?15.8+4.76*hill(s-.45,0,.43,1):
        hair==='curl'?fringe+1.15*Math.cos(12*s):fringe;
      if(a.english)return mix(5,20.9,smooth((d+.31)/1.03));
      if(pool)return mix(5,21.4-2.9*hill(s+.59,0,.27,1),smooth((d+.49)/1.12));
      if(yosan)return mix(4,top,smooth((d+.48)/1.17))+.49*Math.cos(s*9);
      return mix(hair==='long'?1.5:6,top,smooth((d+.55)/1.08))+
        (hair==='part'||hair==='wave'?1.1*s:.48*s)+puff*(.25*Math.sin(k*2.31)+.2*Math.cos(k*4));
    }
    tint.set(hairColor);
    const silver=(a.kuramoto||proof||suit||pool)&&new THREE.Color(pool?0xada8a0:yosan?0x969698:magara?0xc9cbd1:proof?0x9e9993:0xf4f0df);
    surface(32,8,(i,t,s,d,k)=>{
      const f=i/7,y0=frontEdge(s,d,k);
      const h=mix(y0,24.45,smooth(.15+.85*f)-.06*(1-f));
      let j=1;
      while(j<contour.length-1&&contour[j][0]<h)j++;
      const lo=contour[j-1],hi=contour[j],u=crop((h-lo[0])/(hi[0]-lo[0]),0,1);
      const p=n=>mix(lo[n],hi[n],u);
      const curls=hair==='curl'? .92*Math.sin(8*t+f*6)*Math.cos(4*t-f*7):0;
      const thick=(i===0? .17:.55+Math.sin(f*pi)*.65)*puff+.31+curls;
      const width=shape*p(1)+thick;
      const z=mix(p(3),p(2),.5+d*.5)+d*(thick+Math.max(0,d)*1.95*s*s);
      const temple=a.english?.75*hill(Math.abs(s)-.98,f-.14,.16,.24):0;
      const flow=Math.sin(t*9+f*4)*.13+Math.cos(6*t-f*3)*.13+.16*Math.cos(t*14)+temple;
      if(yosan||pool)tint.set(hairColor).lerp(silver,hill(Math.abs(s)-.95,h-15.7,.19,4.25));
      else if(magara)tint.set(0x24232a).lerp(silver,smooth(.45-.3*s+.29*Math.sin(9*t+3.8*f)+.2*Math.sin(15*t+6*f)));
      else if(silver)tint.set(0x48474a).lerp(silver,smooth(.82*Math.abs(s)+.33*Math.sin(11*t+4*f)));
      vertex(head,width*s+(hair==='wave'||parted?-1.6*f:0),h+f*puff+curls,z,.58+.59*f+flow+curls*.14);
    });
    if(mentor){
      // Straight clipped crown, with exposed silver temples below the top.
      sweep(head,hairColor,[[18.95,9.36,10.75,-1.22],[23.4,9.05,10,-1.31],[25.6,8.54,9.45,-1.4],[26.05,7.2,8.2,-1.4]],24,.66);
      for(const s of [-1,1])piping(head,0x74635a,.58,[[s*9.12,12.4,1],[s*9.39,16,2.6],[s*8.96,18.6,3.4]]);
    }
    if(puff>=1&&!parted&&!a.english&&!yosan){
      for(let k=-6;k<=6;k++){
        const t=k*.155,s=Math.sin(t),d=Math.cos(t);
        const x=shape*7.94*s,z=9.2*d+puff*.46;
        cord(head,hairColor,.82,[x-.48,fringe+1.65+(d-1)*5,z-.92],
          [x+.48,frontEdge(s,d,k)-.33,z+.23],.09,4);
      }
    }
    if(hair==='long'){
      ball(head,hairColor,0,10,-9,7.2,8,3.7);
      cord(head,hairColor,3.4,[0,9,-10],[0,-5,-13.5],2.1,8);
    }
    if(a.artist){
      // A short beard below the cheek texture and a thin gold torus on the head bone.
      const beard=0x2e201a;
      ball(head,beard,0,.67,7.43,4.1,1.8,2.29);
      for(const s of [-1,1]){
        cord(head,beard,1.38,[s*2,.6,7.86],[s*6.61,4.5,4.9],.55);
        if(!material.map)cord(head,beard,.77,[s*.37,6.5,9.65],[s*3.5,5.68,8.98],.39);
      }
      tint.set(new THREE.Color(3.7,1.83,.14));
      surface(30,7,(i,t,s,d)=>{
        const a=tau*i/6,r=12.9+.87*Math.cos(a);
        vertex(head,r*s,31+.87*Math.sin(a),r*d);
      },false);
    }
    if(a.master){
      sweep(head,ivory,[[17,9.09,11.53,-1.58],[20.04,8.89,11.1,-1.53]],24);
      for(const s of [-1,1])cord(head,ivory,1.65,[0,18.6,-13],[s*5,7,-13],1.23);
    }
    if(a.english){
      // Curl the crown and temples away from the Union Jack above the brow.
      tint.set(hairColor);
      for(const side of [-1,0,1]){
        surface(18,9,(i,t,s,d)=>{
          const lat=pi*(i/8-.5),ridge=Math.cos(7*t+3*lat);
          const r=Math.cos(lat)*(1+.072*ridge);
          vertex(head,side*8.65+s*r*(side?4.36:7.9),(side?17.65:25)+Math.sin(lat)*5.17,
            (side?-.7:1.42)+d*r*(side?6.4:8.55),.88+.28*ridge+.29*Math.sin(lat));
        });
      }
    }

    if(bag==='backpack'){
      const z=-10*deep;
      // Rounded main bag, separate zipped pocket, webbing over both shoulders.
      sweep(torso,0x222935,[[-5,12.7,7,z-7.8,0,.49],[-2,15.5,8.4,z-7.5],
        [23,15.3,8.9,z-8],[32,14.3,8.3,z-8],[38,10.8,6.9,z-7.6],[40,5,4.2,z-6]],12,.62);
      sweep(torso,0x2d3340,[[-3,11.4,3,z-17,0,.57],[0,13,4.3,z-16],
        [13,12.7,4.4,z-16],[15.6,10.4,3.4,z-15]],10,.36);
      cord(torso,black,1,[-11,11.8,z-20.3],[11,11.8,z-20.3]);
      cord(torso,steel,.6,[-8.4,12,z-21],[-8.8,9,z-21],.93);
      for(const s of [-1,1]){
        const x=s*w;
        piping(torso,0x11141b,2.1,[[x*6,37,z-9],[x*11,49,-2],[x*11.7,42,8],
          [x*11.4,29,10],[x*15.2,16,4],[x*14,9,z-2]]);
        block(torso,0x646369,x*11.4,29,11.9,4.4,1.2,.9);
        piping(torso,0x444956,.6,[[s*14,8,z-13],[s*14,29,z-13],[s*10,36,z-13],[0,39,z-13]]);
        cord(torso,steel,.46,[s*1.3,37,z-13.4],[s*1.35,33,z-15.8],.84);
      }
    }

    for(const side of [-1,1]){
      const [thigh,shin,shoe,sleeve,cuff,hand]=sides.slice(side<0?0:6);
      const leg=role===1||a.judoka||mentor?1.28:martial==='kendo'?1.25:teacher?1.045:.96;
      const arm=role===1||a.judoka||mentor?1.34:teacher?1.13:1,cloth=role===3?0x738292:proof?0xeae6da:coat;
      const calf=martial&&!a.master?0xe4dcd3:shorts?ivory:pants;
      const aboveKnee=[[-44,6.4*leg,6.9],[-40,7.1*leg,7.8,.3,0,1.13],
        [-35,7.23*leg,7.8,-.25,0,.75],[-14,7.9*leg,8.45]];
      if(!shorts)aboveKnee.push([-7,7.62*leg,8.05],[0,7.23*leg,7.3,-.7],[4,6.82*leg,7,-1]);
      sweep(thigh,shorts?skin:pants,aboveKnee);
      // Split the skirt at the hip so the hem follows the raised knee.
      if(a.robe)sweep(thigh,0x20232d,[[-17,10.4,10.3,0,0,.76],[-15,10.2,10],[3,10.3,10.1]],12,.74);
      if(shorts)sweep(thigh,pants,[[-23.5,10.3,9.9],[-22,10.1,9.9],[-4,9.9,10],[4,8.9,9.4]]);
      if(basket)sweep(thigh,ivory,[[-22,10.25,10],[-20,10.23,10]]);
      sweep(shin,calf,[[-38,6.65*leg,6.4],[-36,7.06*leg,6.85,0,0,.7],[-33,6.4*leg,6.3],
        [-29,6.72*leg,6.5,-.45,0,1.14],[-23,6.3*leg,6.71,-.49,0,.78],
        [-10,7.1*leg,7.8,-1.4],[-6,6.8*leg,6.91,-.65,0,.7],[0,6.3*leg,6.7],[3,6.6*leg,6.88]]);
      if(archer||a.master){
        // Pleated hakama widen towards the ankles, with each leg free to step.
        for(const [j,top,bottom,r,R] of [[thigh,2,-43,9.9,12],[shin,2,-39,12,14.5]]){
          tint.set(pants);
          surface(24,2,(i,t,s,d,k)=>{
            const radius=(i?r:R)*(k%2?.93:1);
            vertex(j,s*radius,i?top:bottom,d*radius,k%2?.78:1.46);
          });
        }
      }else if(tracks||sport){
        cord(thigh,ivory,.64,[side*9.8,1,-.1],[side*(sport?10:7.4),sport?-23:-40,0]);
        cord(shin,ivory,.64,[side*7.37,.4,0],[side*7.13,-37,0]);
      }
      const rubber=martial?skin:a.stylish?0x39221d:!uniform?0xdedacd:0x484545;
      sweep(shoe,rubber,[[-7,5.34,12.24,4.6,0,.56],[-5.21,5.59,12.56,4.5]],12,.57);
      sweep(shoe,archer?0xece7dc:martial?skin:sport?0x464f62:0x181925,[[-5.18,5.51,12.4,4.42],[-3.29,5.4,12.2,4.4],
        [-2,5.1,10.4,3],[.8,4.81,7.2,.88,0,1.39],[4.4,4.86,5.48,0]],12,.58);
      if(!martial&&!archer)for(const met of [6,8,10])cord(shoe,sport?ivory:0x535258,.36,[-3,3.45-met*.41,met],[3,3.45-met*.41,met]);

      sweep(sleeve,sport?skin:cloth,[[-32,5.6*arm,5.9],[-28,6.25*arm,6.4,.4,0,.78],[-26,6.1*arm,6.3,0,0,1.15],
        [-20,6.35*arm,6.3],[-9,6.95*arm,7.65],[-1,6.93*arm,7.67],
        [3.25,5.6*arm,5.95,0,-side*.8,1.1],[5.43,3.6*arm,3.65,0,-side*2.1,1.1]]);
      if(archer)sweep(sleeve,cloth,[[-29,9.4,9.5],[-27,9.4,9.5],[-3,7.9,8.54],[4.86,6.8,6.75],[6,4.52,4.7]]);
      else if(shorts&&!basket)sweep(sleeve,cloth,[[-16,7.3,7.97],[-14.9,7.7,8.42],[-2,7.46,8.22],[3.86,6.7,6.75],[5.8,3.52,4.7]]);
      if(rugby)sweep(sleeve,yellow,[[-13,7.95,8.68,0,0,.85],[-3.5,7.81,8.57]]);
      sweep(cuff,sport?skin:cloth,[[-26,4.8*arm,4.2],[-23,5.2*arm,4.5,0,0,.71],
        [-21,5.5*arm,4.8],[-6,6.6*arm,6.1,-.7],[0,6.28*arm,6.15],[3,5.81*arm,5.54]]);
      if(a.open||uniform){
        sweep(cuff,a.stylish?0x79243c:ivory,[[-26.9,4.33,3.9],[-25,4.52,3.8]],8);
        for(const y of [-19,-22])ball(cuff,brass,side*5.2,y,0,.52,.77,.7,5);
      }
      if(tracks||role===3){
        const stripe=role===3?brass:trim;
        for(const z of mentor?[-2,2,0]:[-1.5,1.5]){
          if(a.instructor){
            const edge=side*arm/1.13,color=mentor&&z===0?0xbf4d38:stripe;
            piping(sleeve,color,1.16,[[-side,5.3,z],[edge*5,3.81,z],[edge*7.8,0,z],[edge*7,-28,z]]);
            cord(cuff,color,1.09,[edge*7.1,.4,z],[edge*5.6,-23,z]);
          }else{
            cord(sleeve,stripe,.7,[side*7,2.8,z],[side*6.8,-28,z]);
            cord(cuff,stripe,.7,[side*6.6,.4,z],[side*5.2,-23,z]);
          }
        }
      }
      if(a.english){
        sweep(hand,skin,[[-9,4.3,1.65],[-3,4,2.2],[1.8,2.85,3.34]],8,.64);
        for(let i=-1.5;i<2;i++)cord(hand,skin,1.1,[i*2,-8,0],[i*2.42,-16+i*i,.6],.85);
        cord(hand,skin,1.65,[-side*2.7,-3,0],[-side*6.35,-9,1.35],1.14);
      }else{
        sweep(hand,skin,[[-10.75,2.32,3.38],[-9.44,3.51,4.19],[-5.17,3.6,4.3],[-2,2.84,3.32],[1.8,2.85,3.34]],8,.64);
        ball(hand,skin,-side*2.25,-5.11,2.3,2.1,3.8,2.33,6);
      }
      if(a.weights){
        // Keep the same seated model through the camera cut. The bar and
        // both plates follow the palm and shrink out of sight until the fight.
        const bell=bone(side<0?'right dumbbell':'left dumbbell');
        bones[hand].add(bones[bell]);
        cord(bell,steel,1.8,[-14,-5,0],[14,-5,0]);
        for(const s of [-1,1]){
          const plate=(x,y,r,c)=>cord(bell,c,r,[s*x,-5,0],[s*y,-5,0],r,12);
          plate(7,12,10,0x242936);
          plate(11,12.8,10.4,0xd0d4d4);
          plate(12.8,13.4,7.9,0x454955);
          plate(13.4,15,3.6,0xdadfde);
        }
      }
    }

    if(archer){
      const nock=bone('nock'),limbs=JohokuPeople.yumi;
      piping(handTool,0x96562c,1.48,limbs.map(([y,z])=>[0,y,z]));
      cord(handTool,black,1.84,[0,-10,-.8],[0,9,.5]);
      tint.set(ivory);
      for(const [y,z] of [limbs[0],limbs[limbs.length-1]]){
        // The ends follow the stave. The centre follows the drawing hand
        // until release. Stretch the two string segments on the GPU.
        surface(5,2,(i,t,s,d)=>{
          if(i===(y<0?0:1))vertex(handTool,.48*s,y,z+.48*d);
          else vertex(nock,.48*s,0,.48*d);
        });
      }
      for(const h of [-9,8])cord(handTool,ivory,2,[0,h,h*.06],[0,h+2,h*.06]);
    }else if(basket){
      const r=12.1;
      tint.set(0xe8792a);
      surface(20,17,(i,t,s,d)=>{
        const a=pi*(i-8)/16.1,k=r*Math.cos(a);
        vertex(handTool,s*k,r*Math.sin(a),d*k);
      });
      for(const turn of [0,1,2]){
        const seam=[];
        for(let i=0;i<=20;i++){
          const a=tau*i/20,x=r*Math.cos(a),y=r*Math.sin(a);
          seam.push(turn===0?[x,y,0]:turn===1?[0,x,y]:[x,0,y]);
        }
        piping(handTool,0x472215,.55,seam);
      }
    }else if(a.kuramoto){
      block(handTool,0xf0dca7,0,0,0,15,21,2.8);
      for(const s of [-1,1])block(handTool,0x812a32,0,0,s*1.63,16,22,.54);
      block(handTool,0x61212b,-7.6,0,0,1.4,22,4);
      block(handTool,brass,1,6,2,7,1,.4);
    }else if(tool==='wipe'){
      block(handTool,0x255862,0,0,7,8,6,19);block(handTool,0xc47a40,0,3.25,7,9,2.3,20);
      block(handTool,black,0,4,2,9.55,1.4,3.5);
    }else if(tool==='broom'){
      cord(handTool,0xad7144,1.46,[0,0,-21],[0,0,72]);
      for(let i=-6;i<=6;i++)cord(handTool,i%2?0xdba45e:0xb87938,1.1,[i*.5,0,67],[i*2,0,98-Math.abs(i)*.44],1.6);
      block(handTool,0x943829,0,0,72,12,4.2,4);
    }else if(tool==='ruler'){
      block(handTool,0xe8b86b,0,0,36,6,2,94);
      for(let i=0;i<16;i++)block(handTool,i%5?black:0x962814,-1.54,1,5+i*5,2.46,.31,.43);
    }else if(tool==='shinai'){
      cord(handTool,ivory,1.6,[0,0,-15],[0,0,14]);
      cord(handTool,0xdba56b,2,[0,0,14],[0,0,101],1.3,8);
      cord(handTool,0x573925,4.5,[0,0,14],[0,0,15],4.5,12);
      cord(handTool,ivory,1.4,[0,0,99],[0,0,102]);
    }else if(tool==='bag'||bag==='satchel'){
      sweep(handTool,a.omura?0x1c1e24:0x212c47,[[-46,6,19,0,0,.53],[-43,7.36,20.8],[-21,7.66,21],
        [-17,6.52,20.23],[-15,4.5,18.32]],12,.31);
      for(const s of [-1,1]){
        piping(handTool,black,1.44,[[s*7,-44,-11],[s*7,-17,-11],[s*.62,-.76,-4],
          [s*.62,-.76,4],[s*7,-17,11],[s*7,-44,11]]);
        block(handTool,steel,s*7.36,-25,0,.9,.6,30);
      }
    }
    if(a.snack)block(handTool,a.snack,0,0,3,9,13,5);

    return rig();
  }

  // Two-link IK keeps a foot on the ground while the hip turns into a punch.
  // The pole steers knees forward, elbows out and slightly behind the wrists.
  function limb(first,second,start,end,pole,upper,lower){
    const down=new THREE.Vector3(0,-1,0);
    const axis=new THREE.Vector3().subVectors(end,start),distance=Math.max(.01,axis.length());
    axis.divideScalar(distance);
    const straight=(distance*distance+upper*upper-lower*lower)/(2*distance);
    const bend=Math.sqrt(Math.max(0,upper*upper-straight*straight));
    pole.addScaledVector(axis,-axis.dot(pole)).normalize();
    second.position.copy(start).addScaledVector(axis,straight).addScaledVector(pole,bend);
    first.position.copy(start);
    function aim(b,target,length){
      axis.subVectors(target,b.position);
      b.scale.y=axis.length()/length;
      b.quaternion.setFromUnitVectors(down,axis.normalize());
    }
    aim(first,second.position,upper);
    aim(second,end,lower);
    return axis;
  }
  // The hips stay at the last ground position. With the rig on its back,
  // local Z is height above the floor, including the depth of a schoolbag.
  function rest({bones,look:a,size}){
    const [waist,head]=bones,robot=a.kind==='cartographer',pack=a.bag==='backpack';
    const height=robot?27:pack?33:a.role===1?18:a.role===2?17:a.sport==='archery'?16:14;
    waist.position.set(0,0,height);
    waist.rotation.set(pack?-.21:robot?-.02:-.04,0,0);
    const anchor=(x,y,z=0)=>new THREE.Vector3(x,y,z).applyQuaternion(waist.quaternion).add(waist.position);
    head.position.set(0,robot?57:56,robot?24:pack?19:14);
    head.scale.setScalar(size);
    head.rotation.set(pack?-.27:-.05,.48,-.11,'YXZ');
    for(const side of [-1,1]){
      const [thigh,shin,shoe,sleeve,cuff,hand]=bones.slice(side<0?2:8);
      const bent=side===(a.v%2?-1:1);
      shoe.position.set(side*(bent?13:17),bent?-72:-81,robot?13:a.sport==='archery'?14:8);
      shoe.rotation.set(.04,side*.55,0);
      limb(thigh,shin,anchor(side*9*a.width,0),shoe.position,new THREE.Vector3(side,0,.6),41,41.4);
      hand.position.set(side*(18*a.width+(bent?29:13)),bent?-4:-8,robot?10:7);
      limb(sleeve,cuff,anchor(side*18*a.width,42),hand.position,new THREE.Vector3(side,0,-.05),30,26);
      hand.quaternion.copy(cuff.quaternion);
    }
    // Stow anything still in the hands (including both ends of a bowstring).
    for(let i=14;i<bones.length;i++){
      bones[i].position.copy(waist.position);
      bones[i].scale.setScalar(.0001);
    }
  }
  function pose({mesh,bones,look:a,size},p){
    const {dir=pi/2,phase=0,t=0,moving=false,run=false,climbing=false,
      recoil=0,brace=0,pose='idle'}=p;
    const punchSide=a.omura?-1:p.punchSide??1;
    const perched=a.teacher&&pose==='perched';
    const workout=a.weights&&(p.workout==='curl'||p.workout==='press');
    const sit=pose==='sit'||a.sleep||perched,down=pose==='down'||pose==='defeat',bow=pose==='bow';
    const attacking=pose==='attack',guard=attacking||pose==='guard'||pose==='block'||pose==='kick';
    const swing=attacking?(p.swing||(p.melee||a.robe?0:.38)):0;
    const ramp=(from,to)=>smooth((swing-from)/(to-from));
    const load=ramp(0,.10)-ramp(.1,.26),drive=ramp(.055,.3)-ramp(.45,.95);
    const extension=ramp(.1,.32)-ramp(.49,.87);
    const thrust=Math.max(extension,brace*.77);
    const d=moving&&!sit?Math.sin(phase):0;
    const breath=Math.sin(2.8*t+a.v)*.37;
    const scale=(p.h||JohokuPeople.apparentHeight({...p,height:1.65}))/170;
    mesh.scale.setScalar(scale);
    mesh.position.set(p.x,p.lift||0,p.y);
    mesh.rotation.set(down?-pi/2:0,pi/2-dir,0,'YXZ');
    if(down)return rest({bones,look:a,size});
    const fall=a.hero&&JohokuPeople.breakfall(p.thrown);
    if(fall){
      mesh.rotation.x=fall.turn;
      mesh.position.y+=fall.height*scale;
      mesh.position.sub(new THREE.Vector3(0,85*scale,0).applyQuaternion(mesh.quaternion));
    }
    for(let i=14;i<bones.length;i++)bones[i].scale.setScalar(1);
    const waist=bones[0],head=bones[1],grip=bones[14];
    const eraser=a.role===0&&a.tool==='wipe';
    if(eraser)grip.scale.setScalar(1.5);
    if(a.kind==='cartographer'){
      const rig=JohokuPeople.cartographer(p);
      const {step,arc,kick,wind,x,y,z,tilt,yaw,blade}=rig;
      waist.position.set(step,86-3*step*step-.6*kick,-3*recoil);
      waist.rotation.set(bow?.93:.06+.09*wind-.14*recoil-.045*kick,.12*step+.44*arc+.14*wind,0,'YXZ');
      const anchor=(x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(waist.quaternion).add(waist.position);
      head.position.copy(anchor(0,57.8,1.9));
      head.rotation.set(bow?1.11:-.19+.08*wind-.08*kick,.08*step+.12*arc,0,'YXZ');
      for(const s of [-1,1]){
        const [thigh,shin,shoe,sleeve,cuff,hand]=bones.slice(s<0?2:8);
        const up=moving&&!bow?Math.max(0,s*Math.cos(phase)):0;
        shoe.position.set(s*15,7+up*9,s*(step*20-9));
        shoe.rotation.set(.26*up,s*.21,0);
        limb(thigh,shin,anchor(s*11,0,0),shoe.position,new THREE.Vector3(s*.09,0,1),41,41.4);
        const shoulder=anchor(s*28,42,0);
        if(s<0)hand.position.set(x,y,z);
        else hand.position.copy(anchor(32,13+6*wind,14+step*10+(blade?-13:4)*wind));
        limb(sleeve,cuff,shoulder,hand.position,new THREE.Vector3(s*.46,-1,-.64),30,26);
        hand.quaternion.copy(cuff.quaternion);
      }
      grip.position.set(x,y,z);grip.rotation.set(tilt,yaw,0,'YXZ');
      const [,light,rifle,saber,shield,stowed]=bones.slice(14);
      // Keep the shield out of the blade's arc and the yellow sight above the barrel.
      shield.rotation.set(-.12,.69+.12*step+.26*arc,-.06+.09*wind,'YXZ');
      shield.position.set(0,0,10).applyQuaternion(shield.quaternion).add(bones[13].position);
      stowed.position.copy(waist.position);stowed.quaternion.copy(waist.quaternion);
      const held=blade?saber:rifle;
      held.position.copy(grip.position);held.quaternion.copy(grip.quaternion);
      (blade?rifle:saber).scale.setScalar(.0001);
      if(blade)stowed.scale.setScalar(.0001);
      light.position.fromArray(rig.point(12));light.quaternion.copy(grip.quaternion);
      if(blade)light.scale.set(1,1,(blade+42)/bladeLength);
      else light.scale.setScalar(.0001);
      const tip=new THREE.Vector3().fromArray(rig.point(54+blade)).multiplyScalar(scale)
        .applyQuaternion(mesh.quaternion).add(mesh.position);
      return {x:tip.x,y:tip.z,lift:tip.y};
    }
    const kit=a.sport&&JohokuPeople.practicePose(p);
    if(kit){
      grip.position.fromArray(kit.ball||kit.left);
      grip.scale.setScalar(kit.nock||kit.ball?1:.0001);
      if(kit.nock)bones[15].position.fromArray(kit.nock);
    }
    const toss=a.teacher&&attacking&&(p.melee==='throw'||p.melee==='twist')&&
      JohokuPeople.throwPose(a.judoka,swing,a.instructor===instructors.mentor?'handball':p.melee);
    const tackle=attacking&&p.melee==='tackle'?ramp(0,.22)-ramp(.79,1):0;
    const press=a.role===2&&attacking&&p.melee==='press'&&JohokuPeople.pressPose(swing);
    const gesture=a.teacher&&attacking&&JohokuPeople.palmPose(p.melee,swing,punchSide);
    const sword=a.master&&attacking&&(p.melee==='men'||p.melee==='fists')&&JohokuPeople.shinaiPose(p.melee,swing);
    if(sword){
      grip.position.set(0,sword.y,sword.z);
      grip.rotation.set(sword.angle,0,0);
    }
    // Lift the rear knee first, then extend and withdraw the foot before lowering it.
    const cycle=pose==='kick'?p.swing||0:0;
    const knee=cycle&&(smooth(cycle/.25)-smooth((cycle-.68)/.32));
    const kick=cycle&&(smooth((cycle-.18)/.21)-smooth((cycle-.46)/.21));
    const hip=sit?53:89-(guard?4+load*3+drive*3:0)-(run?4:2)*d*d;
    const slouch=.04+.015*(a.v%4);
    const lean=bow? .93:sit? .29:(kit?.nock? .02:guard? .12+drive*.16:run? .26:moving? .115:slouch)-recoil*.26;
    const twist=kit?(kit.nock?-.49:0):guard?punchSide*(.18+.14*load-.64*drive):d*(run? .22:.12)+.046*Math.sin(t*.9+a.v);
    waist.position.set(d*1.79,hip+breath,(guard?2+drive*4.75-load*2:0)-recoil*3);
    waist.rotation.set(lean,twist,.023*d,'YXZ');
    if(perched){
      // Place the underside of the uniform on the 76cm desktop, in rig units.
      waist.position.set(0,.76/scale+10.2,0);
      waist.rotation.set(.10,0,0);
    }else if(gesture&&p.melee==='waft'){
      waist.position.set(0,85+breath,0);
      waist.rotation.set(.015,.14*punchSide,0);
    }else if(toss){
      const {load,drive}=toss;
      waist.position.set(0,85+breath-11*load-(a.judoka?12:1)*drive,2+5*drive);
      waist.rotation.set(.12+load*.28+(a.judoka?.42:.12)*drive,.18-(a.judoka?.66:.18)*drive+(toss.shift||0)*.025,0,'YXZ');
    }else if(press){
      waist.position.set(0,85+breath-4*press.load-5*press.drive,2+10*press.drive);
      waist.rotation.set(.12-.12*press.load+.16*press.drive,0,0);
    }else if(tackle){
      waist.position.y-=13*tackle;
      waist.rotation.set(lean+.72*tackle,-.23*tackle,-.11*tackle,'YXZ');
    }
    if(a.sleep)waist.rotation.set(.92,0,0);
    if(knee){
      waist.position.set(-punchSide*11*knee,hip+breath+knee,2+11*knee);
      waist.rotation.set(lean-.28*kick,twist-punchSide*.5*knee,0,'YXZ');
    }
    const chest=(x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(waist.quaternion).add(waist.position);
    head.position.copy(chest(0,56+Math.min(0,1-size)*22,2.4));
    head.scale.setScalar(size);
    head.rotation.set(bow?1.04:sit? .48:-.07+lean*.25-recoil*.2,-d*.03+twist*.14+.04*Math.sin(t*.84+a.v),d*.022,'YXZ');
    if(a.sleep)head.rotation.set(1.45,-.94,0,'XYZ');
    if(perched)head.rotation.set(-.065,.62*Math.max(-1,Math.min(1,p.gaze||0)),0,'YXZ');
    let hit;
    for(const side of [-1,1]){
      const part=side<0?2:8;
      const [thigh,shin,shoe,sleeve,cuff,hand]=bones.slice(part,part+6);
      const step=moving&&!sit?Math.max(0,Math.cos(phase)*side):0;
      const foot=shoe.position;
      const active=side===punchSide;
      foot.set(side*(guard?14:9)*a.width,7+step*(climbing?19:run?24:9),
        sit?48:guard?-side*punchSide*14+side*d*10:side*d*(run?41:27));
      shoe.rotation.set(step*(climbing? .02:run? .47:.24),side*(guard? .28:.09),0);
      if(perched){
        foot.set(side*13*a.width,waist.position.y-42,38);
        shoe.rotation.set(.19,side*.13,0);
      }else if(fall){
        foot.y+=(25+side*5)*fall.tuck;
        foot.z=mix(foot.z,12+side*8,fall.tuck);
        shoe.rotation.x=.4*fall.tuck;
      }else if(knee&&active){
        foot.set(mix(foot.x,side*5,knee),7+34*knee+53*kick,-14+52*knee+58*kick);
        shoe.rotation.set(.4*knee-.56*kick,side*(.28-.22*knee),0);
      }
      limb(thigh,shin,chest(side*8.9*a.width,0,0),foot,new THREE.Vector3(side*.07,active?knee:0,1),41,41.4);

      const shoulder=chest(side*17.65*a.width,42.8-side*.28,1.1);
      const carrying=side===1&&a.bag==='satchel'&&!guard;
      const handBeat=-side*d;
      let wrist,pole;
      if(a.sleep)wrist=new THREE.Vector3(side*7,79,side<0?63:48);
      else if(workout){
        const rep=crop(p.rep||0,0,1);
        if(p.workout==='curl'){
          // Keep the elbows beside the torso. The wrists trace a forearm-length arc.
          const angle=.22+1.11*rep;
          pole=new THREE.Vector3(side*12,-26,9);
          wrist=new THREE.Vector3(0,26*Math.sin(angle),26*Math.cos(angle)).add(shoulder).add(pole);
        }else{
          pole=new THREE.Vector3(side,-.55,-.35);
          wrist=new THREE.Vector3(side*(29-25*rep),16+39.5*rep,9-5*rep).add(shoulder);
        }
      }else if(perched)wrist=new THREE.Vector3(side*12*a.width,waist.position.y+12,31);
      else if(sit)wrist=chest(side*11,19,34);
      else if(pose==='whistle'&&side===1)wrist=chest(9,54,19);
      else if(a.kuramoto&&side===-1)wrist=chest(-4,22,18.8);
      else if(a.omura&&side===1)wrist=new THREE.Vector3(31*a.width+waist.position.x,
        waist.position.y-6,shoulder.z-7+handBeat*8-15*tackle);
      else if(fall){
        // Slap the mat with the free hand. Keep any held item above it.
        const reach=active&&a.tool?29:47;
        wrist=new THREE.Vector3(side*(16*a.width+18*fall.tuck),shoulder.y+6-34*fall.tuck,shoulder.z+20-reach*fall.land);
      }
      else if(gesture&&active)wrist=new THREE.Vector3().fromArray(gesture.wrist);
      else if(toss)wrist=toss.free&&side<0?new THREE.Vector3().fromArray(toss.free):
        new THREE.Vector3(side*toss.span+(toss.shift||0),toss.y,toss.z);
      else if(press)wrist=new THREE.Vector3(side*press.span,press.y,press.z);
      else if(tackle)wrist=new THREE.Vector3(side*(15+9*tackle),shoulder.y-11,shoulder.z+20+26*tackle);
      else if(sword)wrist=new THREE.Vector3(side*5.2,sword.y-side*8*sword.up,sword.z-side*8*sword.forward);
      else if(a.tool==='shinai')wrist=chest(side*3.5,33+6*extension,34+5*side+extension*15);
      else if(kit){
        wrist=new THREE.Vector3().fromArray(side===1?kit.left:kit.right);
        wrist.z-=4;
      }
      else if(guard){
        const reach=active?thrust:0;
        wrist=new THREE.Vector3(side*(16-8*reach)*a.width,shoulder.y+6-4*reach-(active?load*5:0),
          shoulder.z+20+34*reach-(active?load*6:0));
      }else if(a.snack&&side===1)wrist=chest(15,28,24);
      else{
        const swing=carrying?handBeat*9:handBeat*(run?35:22);
        const flex=run?21+10*handBeat:1.8+handBeat*handBeat*5;
        wrist=new THREE.Vector3(side*(carrying?29:22.35)*a.width+waist.position.x,
          shoulder.y-55+flex,shoulder.z+swing+(run?18:6+side*1.1)-lean*33);
      }
      if(!pole)pole=a.sleep?new THREE.Vector3(side,0,0):press?new THREE.Vector3(side,-.65,-.31):
        gesture&&active?new THREE.Vector3().fromArray(gesture.elbow).sub(shoulder):
        kit?new THREE.Vector3(side*.64,-.92,-.32):new THREE.Vector3(side*.39,-.92,-.73);
      const aim=limb(sleeve,cuff,shoulder,wrist,pole,30,26);
      hand.position.copy(wrist);hand.quaternion.copy(cuff.quaternion);
      if(a.weights)hand.children[0].scale.setScalar(workout?1:0);
      if(workout)hand.rotation.set(-Math.atan2(aim.z,-aim.y),0,0);
      if(gesture&&active&&p.melee==='slap')hand.rotation.set(-2.72,side*.72,-side*.18,'YXZ');
      if(sword)hand.rotation.set(sword.angle,0,-side*pi/2);
      if(a.kuramoto&&side===-1){
        grip.position.copy(chest(-6,26,15.8));grip.quaternion.copy(waist.quaternion);
      }else if(!a.kuramoto&&!kit&&!sword&&(a.tool?active:side===1)){
        grip.position.copy(wrist).addScaledVector(aim,5.5);
        grip.rotation.set(0,0,0);
        if(a.tool==='bag')grip.rotation.x=-1.62*thrust;
        else if(a.tool){
          const sweep=a.tool==='broom'?Math.sin(tau*swing)*1.15:0;
          grip.rotation.set((a.tool==='broom'? .58:-.75)*(1-thrust),-punchSide*sweep,-.21,'YXZ');
        }else if(a.bag==='satchel'){
          if(guard&&!a.omura){grip.position.copy(chest(21,39,-14));grip.rotation.y=.31;}
          else grip.rotation.x=-handBeat*.14;
        }
      }
      if(guard&&(sword?side===-1:active)&&!fall){
        const tip=gesture?wrist.clone().add(new THREE.Vector3(0,-7,0).applyQuaternion(hand.quaternion)):
          eraser?grip.position.clone().add(new THREE.Vector3(0,0,16.5*grip.scale.z).applyQuaternion(grip.quaternion)):
          toss?new THREE.Vector3(toss.free?toss.span:toss.shift||0,toss.y,toss.z):
          sword?new THREE.Vector3(0,sword.y+14*sword.up,sword.z+14*sword.forward):
          pose==='kick'&&p.melee==='kick'?foot.clone():wrist.clone().addScaledVector(aim,10.75);
        tip.multiplyScalar(scale).applyQuaternion(mesh.quaternion).add(mesh.position);
        hit={x:tip.x,y:tip.z,lift:tip.y};
      }
    }
    return hit;
  }

  // One batch for soft contact patches. Where the distant scenery shadow map
  // only refreshes as the camera moves, extend silhouettes along the sun vector.
  function shadows(scene,realtime){
    const rgba=new Uint8Array(32*32*4).fill(255);
    for(let j=0;j<32;j++)for(let i=0;i<32;i++){
      const radius=Math.hypot(i-15.5,j-15.5)/15.5;
      rgba[4*(j*32+i)+3]=255*(1-smooth(radius));
    }
    const map=new THREE.DataTexture(rgba,32,32);
    map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
    const mat=new THREE.MeshBasicMaterial({map,color:0x161422,transparent:true,opacity:.23,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    const mat4=new THREE.Matrix4(),one=new THREE.Vector3(),two=new THREE.Vector3();
    const batch=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2).rotateX(-pi/2),mat,1024);
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.frustumCulled=false;batch.count=0;scene.add(batch);
    function add({mesh,bones,look},{x,y,lift=0,pose,thrown}){
      mesh.updateMatrix();
      const shadow=(index,v)=>{
        v.copy(bones[index].position);
        if(index===1)v.y+=14;
        v.applyMatrix4(mesh.matrix);
        v.x+=(v.y-lift)*7/12;v.z+=(v.y-lift)/3;
      };
      function blob(x,z,dx,dz,r){
        const len=Math.hypot(dx,dz)||.001;
        const u=dx/len,v=dz/len,k=len*.64+r;
        mat4.set(k*u,0,-v*r,x, 0,1,0,lift+.018, k*v,0,u*r,z, 0,0,0,1);
        if(batch.count<batch.instanceMatrix.count)batch.setMatrixAt(batch.count++,mat4);
      }
      function cast(i,j,r){
        shadow(i,one);shadow(j,two);
        blob((one.x+two.x)*.5,(one.z+two.z)*.5,two.x-one.x,two.z-one.z,r);
      }
      blob(x,y,.23,.17,.41);
      for(const i of [4,10]){
        one.copy(bones[i].position).applyMatrix4(mesh.matrix);
        if(!(look.robe||pose==='kick'||pose==='perched'||thrown)||one.y-lift<.18)blob(one.x,one.z,.145,.085,.148);
        if(!realtime){
          cast(i,i-1,.13);cast(i-1,0,.157);cast(i+1,i+3,.13);
        }
      }
      if(!realtime){cast(0,1,.335);}
    }
    return {add,begin(){batch.count=0;},end(){
      batch.visible=!!batch.count;batch.instanceMatrix.needsUpdate=true;
    },dispose(){scene.remove(batch);map.dispose();mat.dispose();batch.geometry.dispose();batch.dispose();}};
  }

  function create(scene,{realtimeShadows=false}={}){
    const figures=new Map(),shadow=shadows(scene,realtimeShadows);
    const material=new THREE.MeshPhongMaterial({vertexColors:true,shininess:13,specular:0x26282f,map:atlas()||null});
    let sequence=0;
    function drop(actor){
      const {mesh}=actor;
      scene.remove(mesh);mesh.geometry.dispose();mesh.skeleton.dispose();
    }
    function begin(){
      sequence=0;shadow.begin();
      // A fast save resume can race decoding the portrait sheets.
      if(!material.map){
        const ready=atlas();
        if(ready){
          for(const figure of figures.values())drop(figure);
          figures.clear();material.map=ready;material.needsUpdate=true;
        }
      }
      for(const {mesh} of figures.values())mesh.visible=false;
    }
    function person(p){
      const key=p.key??sequence++,look=appearance(p);
      let figure=figures.get(key);
      if(!figure||figure.look.key!==look.key){
        if(figure)drop(figure);
        figure=tailor(look,material);
        figure.mesh.castShadow=realtimeShadows;
        figure.mesh.receiveShadow=true;
        figures.set(key,figure);scene.add(figure.mesh);
      }
      figure.mesh.visible=true;
      const hand=pose(figure,p);
      shadow.add(figure,p);
      return hand;
    }
    function end(){
      for(const [key,actor] of figures)if(!actor.mesh.visible){
        drop(actor);figures.delete(key);
      }
      shadow.end();
    }
    function dispose(){
      for(const actor of figures.values())drop(actor);
      figures.clear();shadow.dispose();
      material.map?.dispose();material.dispose();
    }
    return {begin,person,end,dispose};
  }
  globalThis.JohokuPeople3D={create};
})();
