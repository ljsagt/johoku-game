// Metres throughout. A floor point (x,y) maps to THREE (x,elevation,y).
// Orthographic projection keeps door sizes and touch targets invariant across fights.
(() => {
  'use strict';
  const T=THREE, angle=Math.atan(.32), c=Math.cos(angle), s=Math.sin(angle);
  const pitch=.725, rise=Math.sin(pitch), flat=Math.cos(pitch);
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  function camera(w,h,target,span,turn=0){
    const c=Math.cos(angle+turn),s=Math.sin(angle+turn);
    const overhead=target.overhead||0, tilt=target.tilt??pitch+.245*overhead;
    const rise=Math.sin(tilt),flat=Math.cos(tilt);
    const scale=span?w/span:Math.max(Math.min(w/17,h/10.5),w/25,h/20);
    // The portrait dock is two rows tall, with the opening speech above it.
    // Apply the same framing to the 3D camera, overlays and floor picking.
    const ox=w*.5,oy=target.screenY??h*(w<h*.8?(span?.44:.47):target.short?.49:.57);
    const cam=new T.OrthographicCamera(-ox/scale,(w-ox)/scale,oy/scale,-(h-oy)/scale,.1,180);
    function set({x,y,lift=0}){
      target={x,y,lift};
      cam.position.set(x+s*flat*80,lift+rise*80,y+c*flat*80);
      cam.lookAt(x,lift,y);
      cam.updateMatrixWorld();
    }
    set(target);
    return {camera:cam,scale,set,s,c,rise,overhead,
      project(x,y,z=0){
        const u=x-target.x,v=y-target.y;
        return {x:ox+(c*u-s*v)*scale,y:oy+((s*u+c*v)*rise-(z-target.lift)*flat)*scale};
      },
      unproject(x,y,z=0){
        const u=(x-ox)/scale,v=((y-oy)/scale+(z-target.lift)*flat)/rise;
        return {x:target.x+c*u+s*v,y:target.y-s*u+c*v};
      }
    };
  }
  function direction(x,y){
    const d=Math.hypot(x,y/rise)||1;
    return {x:(c*x+s*y/rise)/d,y:(-s*x+c*y/rise)/d};
  }

  // Four seamless noise bands supply mineral grain, stains and wood fibres. The
  // pattern is evaluated in metres, not screen pixels, so it cannot swim as we walk.
  let texture;
  function grain(){
    if(texture)return texture;
    const n=256, pixels=new Uint8Array(4*n*n);
    let state=12542;
    for(const [ch,m] of [256,64,16,4].entries()){
      const noise=Float32Array.from({length:m*m},()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)>>>24));
      const sample=(x,y)=>noise[(x%m)+(y%m)*m];
      for(let i=0;i<n*n;i++){
        const x=(i%n)*m/n,y=(i>>8)*m/n,xi=x|0,yi=y|0,u=x-xi,v=y-yi;
        pixels[i*4+ch]=(1-v)*((1-u)*sample(xi,yi)+u*sample(xi+1,yi))
          +v*((1-u)*sample(xi,yi+1)+u*sample(xi+1,yi+1));
      }
    }
    texture=new T.DataTexture(pixels,n,n,T.RGBAFormat);
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.magFilter=T.LinearFilter;
    texture.minFilter=T.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;texture.needsUpdate=true;
    return texture;
  }
  const surfaces=['','concrete','asphalt','stucco','wood','metal','glass','brick','tile','soil','leaf','grass','paint','floorboards','parquet','carpet'];
  const cutVaryings='varying vec3 sitePoint; varying float profile;\n';
  const varyings=cutVaryings+'varying vec3 faceUV;\n';
  const detail=`
    vec2 m=faceUV.xy;
    float surface=floor(faceUV.z+.5);
    vec4 grain=texture2D(grainMap,m*.32)-.5;
    vec4 stain=texture2D(grainMap,sitePoint.xz*.088+sitePoint.y*.033)-.5;
    float wear=dot(grain,vec4(.095,.10,.09,.08))+dot(stain.zw,vec2(.09,.12));
    if (surface == 2. || surface == 9. || surface == 11.) {
      wear+=grain.r*.28+grain.g*.12+stain.w*.25;
    } else if (surface == 4. || surface == 13. || surface == 14.) {
      vec2 timber=m;
      if(surface==14.){
        // School parquet. Four strips per square, alternating the grain.
        // Fade the narrow joints at phone scale instead of aliasing them.
        vec2 cell=(m+vec2(5.,0.))/.42;
        vec2 block=floor(cell),part=fract(cell);
        float turn=mod(block.x+block.y,2.);
        timber=mix(m,m.yx,turn);
        float strip=mix(part.y,part.x,turn)*4.;
        float footprint=max(fwidth(cell.x),fwidth(cell.y));
        float joint=min(min(part.x,1.-part.x),min(part.y,1.-part.y));
        float edge=1.-smoothstep(.0,.012+footprint*.7,joint);
        float groove=1.-smoothstep(.0,.03+footprint*2.,abs(fract(strip+.5)-.5));
        float tint=texture2D(grainMap,(block*vec2(11.,5.)+vec2(floor(strip),.5)+.5)/256.).r;
        wear+=.058*(turn-.5)+.23*(tint-.5)-.18*edge;
        wear-=.12*groove*(1.-smoothstep(.06,.19,footprint));
      }
      vec4 fibre=texture2D(grainMap,vec2(timber.x*.21,timber.y*1.5+stain.z*.03))-.5;
      wear+=dot(fibre,vec4(.13,.14,.17,.07));
      if(surface>=13.){
        // Cross the room from the window wall, behind the six pairs
        // of sashes. Other facilities have their windows on the left.
        bool backWall=surface==14.;
        float d=backWall?m.y:m.x+5.;
        float u=(backWall?m.x+5.:m.y)-.48*d;
        float end=backWall?10.:8.4;
        float width=end/6.;
        float panel=mod(u,width);
        float bar=min(min(panel,width-panel),abs(panel-.5*width));
        float beam=smoothstep(.014,.071,bar)*smoothstep(.02,.11,u)*(1.-smoothstep(end-.13,end,u));
        beam*=smoothstep(.31,.55,d)*(1.-smoothstep(3.43,3.96,d));
        beam*=.69+.31*smoothstep(.02,.083,abs(d-2.91));
        diffuseColor.rgb*=vec3(.887,.86,.826)+vec3(.53,.54,.48)*beam;
      }
    } else if (surface == 6.) {
      float sky=clamp(.4+m.y*.075+stain.w*.1,0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.47,.54,.58),diffuseColor.rgb*1.32+vec3(.028,.041,.05),sky);
      wear+=.11*sin(m.y*4.4+m.x*.82);
    } else if (surface == 7. || surface == 8.) {
      vec2 tile=surface==7.?m*vec2(4.4,10.):m*2.55;
      if(surface==7.) tile.x+=.5*mod(floor(tile.y),2.);
      vec2 edge=min(fract(tile),1.-fract(tile));
      float gap=1.-smoothstep(.0,.075+min(.18,fwidth(tile.y)*.35),min(edge.x,edge.y));
      wear+=texture2D(grainMap,(floor(tile)+.5)/256.).r*.16-.08-gap*.24;
    } else if (surface == 15.) {
      wear+=grain.r*.12+grain.g*.08+stain.z*.15;
    } else if (surface == 10.) {
      wear+=grain.r*.24+stain.y*.42;
    } else if (surface == 0. || surface == 5. || surface == 12.) {
      wear*=.32;
    }
    diffuseColor.rgb*=clamp(1.+wear,.5,1.54);
  `;
  // Test distance to the pupil's projected silhouette, not to the centre
  // of the view. The camera can pan over the class without cutting a second
  // hole in its walls. Characters never use this scenery shader.
  const cut=`
    vec3 fromFeet=sitePoint-pupil.xyz;
    vec2 lens=normalize(vec2(viewMatrix[0][2],viewMatrix[2][2]));
    float along=dot(fromFeet.xz,lens);
    float across=dot(fromFeet.xz,vec2(lens.y,-lens.x));
    float above=fromFeet.y-along*${rise/flat};
    if(pupil.w>=0. && along>.06 && fromFeet.y>.14) {
      float silhouette=length(vec2(across,(above-clamp(above,.17,1.55))*${flat}));
      // A wide view is needed on the stair and underneath the school wing.
      // Elsewhere retain the entire facade, except directly over the pupil.
      float roof=profile==1.?pupil.w*smoothstep(2.25,2.85,fromFeet.y)*smoothstep(.9,1.85,along):0.;
      float radius=mix(.46,11.,roof);
      float through=smoothstep(radius,radius+.22, silhouette);
      if(through<1. && through<=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard;
    }
  `;
  function stone(uniform){
    const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    mat.shadowSide=T.DoubleSide;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.pupil=uniform;
      shader.uniforms.grainMap={value:grain()};
      shader.vertexShader=varyings+'attribute vec3 finishUV; attribute float cutProfile;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n faceUV=finishUV;sitePoint=position;profile=cutProfile;');
      shader.fragmentShader=varyings+'uniform vec4 pupil;uniform sampler2D grainMap;\n'+shader.fragmentShader
        .replace('#include <color_fragment>','#include <color_fragment>\n'+cut+detail);
    };
    return mat;
  }
  function builder(){
    const cells=new Map(),colors=new Map(),atlases=[],painted=new Map(),focus={value:new T.Vector4()};
    const wings=[];
    const solid=stone(focus);
    // A byte per vertex keeps wall panels and their lettering in sync without
    // making additional draw calls or re-rendering the static shadow atlas.
    const profiles={building:1,prop:2};
    let shadows,profile=0;
    // A door and its shared partitions change together. Bake their meshes
    // once with the rest of the floor. Moving furniture can shift its own
    // meshes, including nameplates and shadows, when the layout changes.
    const filters=[null];
    let part=0;
    function when(show,fn){
      const outer=part,parent=filters[outer];
      part=filters.push(parent?(key,mesh)=>parent(key,mesh)&&show(key,mesh):show)-1;
      try{fn();}finally{part=outer;}
    }
    function cutaway(mode,fn){
      const previous=profile;
      profile=profiles[mode];
      try{fn();}finally{profile=previous;}
    }
    let tx=0,ty=0,tz=0,yaw=0,cs=1,sn=0;
    function local(x,y,z,rotation,fn){
      const old=[tx,ty,tz,yaw,cs,sn];
      tx+=x*cs-y*sn;ty+=x*sn+y*cs;tz+=z;
      yaw+=rotation;cs=Math.cos(yaw);sn=Math.sin(yaw);
      try{fn();}finally{[tx,ty,tz,yaw,cs,sn]=old;}
    }
    function face(vertices,color,surface='',mat=solid,uv=null){
      if(!colors.has(color))colors.set(color,new T.Color(color));
      const rgb=colors.get(color),id=Math.max(0,surfaces.indexOf(surface));
      const [x,y,z]=vertices[0];
      const key=Math.floor((tx+x*cs-y*sn)/16)+','+Math.floor((ty+x*sn+y*cs)/16)+','+mat.id+','+part;
      let cell=cells.get(key);
      if(!cell){cell={p:[],color:[],uv:[],profile:[],index:[],mat,part};cells.set(key,cell);}
      const base=cell.p.length/3;
      const dx=vertices[1][0]-x,dy=vertices[1][1]-y,d=Math.hypot(dx,dy);
      const vertical=vertices.some(v=>Math.abs(v[2]-z)>.001);
      for(let i=0;i<vertices.length;i++){
        const [a,b,h]=vertices[i];
        cell.p.push(tx+a*cs-b*sn,tz+h,ty+a*sn+b*cs);
        cell.profile.push(profile);
        const ao=vertical&&mat===solid&&h<=.045?.78:1;
        cell.color.push(rgb.r*ao,rgb.g*ao,rgb.b*ao);
        if(uv)cell.uv.push(...uv[i]);
        else if(vertical&&d>.0001)cell.uv.push((a*dx+b*dy)/d,h,id);
        else cell.uv.push(a,b,id);
      }
      cell.index.push(base,base+1,base+2);
      if(vertices.length===4)cell.index.push(base,base+2,base+3);
    }
    const tri=(a,b,c,color,surface)=>face([a,b,c],color,surface);
    const quad=(a,b,c,d,color,surface)=>face([a,b,c,d],color,surface);
    function poly(ring,z,color,surface,holes=[]){
      // Only the upper wings above the three-storey block project out over
      // the playing field. Retain their outlines, not the full triangle mesh.
      if(profile===profiles.building&&tz+z>11){
        wings.push({top:tz+z,ring:ring.map(([a,b])=>({x:tx+a*cs-b*sn,y:ty+a*sn+b*cs}))});
      }
      const points=v=>v.map(([x,y])=>new T.Vector2(x,y));
      const contour=points(ring),voids=holes.map(points);
      const faces=T.ShapeUtils.triangulateShape(contour,voids);
      const vertices=contour.concat(...voids).map(p=>[p.x,p.y,z]);
      for(const [a,b,c] of faces)tri(vertices[c],vertices[b],vertices[a],color,surface);
    }
    function corners(x,y,z,w,d,theta){
      const u=Math.cos(theta),v=Math.sin(theta);
      return [[-w,-d],[w,-d],[w,d],[-w,d]].map(([i,j])=>[x+(i*u-j*v)*.5,y+(i*v+j*u)*.5,z]);
    }
    function box(x,y,z,w,d,h,color,theta=0,surface=''){
      const a=corners(x,y,z,w,d,theta),b=a.map(([u,v])=>[u,v,z+h]);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        quad(a[j],a[i],b[i],b[j],color,surface);
      }
      quad(b[3],b[2],b[1],b[0],color,surface);
      if(z>.01||h<0)face(a,color,surface);
    }
    function rod(a,b,r,color,n=8,surface=''){
      const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      if(v.lengthSq()<.000001)return;
      v.normalize();
      const i=new T.Vector3(0,0,1);
      if(Math.abs(v.z)>.99)i.set(1,0,0);
      i.cross(v).normalize().multiplyScalar(r);
      const j=new T.Vector3().crossVectors(v,i);
      let p,q;
      for(let k=0;k<=n;k++){
        const th=2*Math.PI*k/n,delta=i.clone().multiplyScalar(Math.cos(th)).addScaledVector(j,Math.sin(th));
        const u=[a[0]+delta.x,a[1]+delta.y,a[2]+delta.z],w=[b[0]+delta.x,b[1]+delta.y,b[2]+delta.z];
        if(k){
          quad(p,u,w,q,color,surface);
          tri(a,u,p,color,surface);tri(b,q,w,color,surface);
        }
        p=u;q=w;
      }
    }
    function oval(x,y,z,rx,ry,rz,color,surface=''){
      let prev;
      const sides=8;
      for(let j=0;j<=5;j++){
        const l=(j/5-.5)*Math.PI,d=Math.cos(l),u=z+rz*Math.sin(l);
        const row=Array.from({length:sides},(_,i)=>{
          const t=(i+.25*(j%2))*Math.PI*2/sides;
          return [x+rx*d*Math.cos(t),y+ry*d*Math.sin(t),u];
        });
        if(j)for(let i=0;i<sides;i++){
          const k=(i+1)%sides;
          if(j>1)tri(prev[i],prev[k],row[i],color,surface);
          if(j<5)tri(row[i],prev[k],row[k],color,surface);
        }
        prev=row;
      }
    }
    function canvasTexture(size,height=size){
      const el=document.createElement('canvas');
      el.width=size;el.height=height;
      const map=new T.CanvasTexture(el);
      // Each atlas owns this canvas. Release its bitmap as soon as the
      // room is evicted, even if WebKit keeps the texture object alive.
      map.addEventListener('dispose',()=>{el.width=el.height=0;});
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      return {ctx:el.getContext('2d'),map};
    }
    function shade(x,y,z,w,d,opacity=.28,angle=0){
      if(!shadows){
        const {ctx,map}=canvasTexture(128);
        const g=ctx.createRadialGradient(64,64,0,64,64,64);
        g.addColorStop(0,'#fff');g.addColorStop(.52,'#ffffff8c');g.addColorStop(1,'#ffffff00');
        ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
        shadows=new T.MeshBasicMaterial({map,color:0x110e15,transparent:true,vertexColors:true,side:T.DoubleSide,depthWrite:false});
        shadows.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','diffuseColor.a*=vColor.r;');
        };
      }
      face(corners(x,y,z+.006,w,d,angle).reverse(),new T.Color().setScalar(opacity).getHex(),'',shadows,[[0,0],[1,0],[1,1],[0,1]]);
    }
    function sign(x,y,z,w,h,text,bg,fg,angle=0){
      const key=[text.id||text,bg,fg,Math.round(w/h*10)].join('~');
      let slot=painted.get(key);
      if(!slot){
        let atlas=atlases.at(-1);
        // Most rooms need just three signs. Allocate further pages only as needed.
        if(!atlas||atlas.used>=32){
          const {ctx,map}=canvasTexture(1024,512);
          const mat=new T.MeshBasicMaterial({map,alphaTest:.42,side:T.DoubleSide});
          mat.onBeforeCompile=shader=>{
            shader.uniforms.pupil=focus;
            shader.vertexShader=cutVaryings+'attribute float cutProfile;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsitePoint=position;profile=cutProfile;');
            shader.fragmentShader=cutVaryings+'uniform vec4 pupil;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+cut);
          };
          atlas={ctx,mat,used:0};atlases.push(atlas);
        }
        const n=atlas.used++,sx=n%4*256,sy=Math.floor(n/4)*64;
        const ctx=atlas.ctx;
        if(bg&&bg!=='transparent'){ctx.fillStyle=bg;ctx.fillRect(sx,sy,256,64);}
        if(text.crop){
          // The drawing on the easel keeps the paper and charcoal tones.
          ctx.drawImage(text.image,...text.crop,sx,sy,256,64);
        }else if(text.naturalWidth){
          // The school crest is printed on white. Use the dark ink as
          // the alpha mask, leaving the concrete behind it visible.
          ctx.drawImage(text,sx,sy,256,64);
          const mark=ctx.getImageData(sx,sy,256,64);
          for(let i=0;i<mark.data.length;i+=4){
            mark.data[i+3]=(255-mark.data[i])*4;
            mark.data[i]=mark.data[i+1]=mark.data[i+2]=49;
          }
          ctx.putImageData(mark,sx,sy);
        }else{
          ctx.save();
          ctx.translate(sx+128,sy+33);ctx.scale(4*h/w,1);
          ctx.fillStyle=fg;ctx.font='bold 47px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
          ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,0,0,59*w/h);ctx.restore();
        }
        const l=(sx+2)/1024,r=(sx+254)/1024,t=1-(sy+2)/512,b=1-(sy+62)/512;
        slot={mat:atlas.mat,uv:[[l,b],[r,b],[r,t],[l,t]]};painted.set(key,slot);
      }
      const u=Math.cos(angle)*w*.5,v=Math.sin(angle)*w*.5;
      face([[x-u,y-v,z-h/2],[x+u,y+v,z-h/2],[x+u,y+v,z+h/2],[x-u,y-v,z+h/2]],0xffffff,'',slot.mat,slot.uv);
    }
    function tree(x,y,z,height,seed=1,bare=false){
      let n=(seed*7247)|0;
      const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
      const bark=['#514037','#5c5142','#554e43','#665346'][Math.floor(rand()*4)];
      const branch=(a,b,r)=>rod(a,b,r,bark,5,'wood');
      const p=[x,y,z],q=[x+height*.04,y-height*.026,z+height*.48];
      branch(p,q,height*.028);
      for(let i=0;i<7;i++){
        const th=i*2.395,dist=height*(.11+rand()*.14);
        const anchor=[q[0],q[1],q[2]-.08*rand()*height];
        const b=[q[0]+dist*Math.cos(th),q[1]+dist*Math.sin(th),q[2]+height*(.09+i*.035)];
        branch(anchor,b,height*.012);
        for(let j=-1;j<=1;j++){
          const a=th+j*.94,r=dist*(.45+.46*rand());
          const end=[b[0]+r*Math.cos(a),b[1]+r*Math.sin(a),b[2]+height*(.10+.13*rand())];
          branch(b,end,height*.0048);
          if(bare){
            const tip=[end[0]-.08*height*Math.sin(a),end[1]+.07*height*Math.cos(a),end[2]+height*.095];
            branch(end,tip,height*.0024);
            if(rand()<.82)continue;
            branch(end,[end[0]+.044*height*Math.sin(a),end[1]-.053*height*Math.cos(a),end[2]+height*.058],height*.0019);
            const f=height*.007;
            tri(tip,[tip[0]+f,tip[1]-f,tip[2]-f],[tip[0]+2*f,tip[1],tip[2]],'#876a33','leaf');
            continue;
          }
          const f=height*(.103+rand()*.064);
          oval(end[0],end[1],end[2],f,f*.82,f*.86,
            ['#546640','#626b3d','#687441','#475d39','#758048'][Math.floor(rand()*5)],'leaf');
        }
      }
      shade(x,y,z+.01,height*.7,height*.63,.35);
    }
    function finish(scene){
      const root=new T.Group();scene.add(root);
      const variants=[];
      for(const {p,color,uv,profile,index,mat,part} of cells.values()){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
        geo.setAttribute(mat===solid?'finishUV':'uv',new T.Float32BufferAttribute(uv,mat===solid?3:2));
        geo.setIndex(index);
        if(mat!==shadows)geo.setAttribute('cutProfile',new T.Uint8BufferAttribute(profile,1));
        if(mat===solid)geo.computeVertexNormals();
        geo.computeBoundingSphere();
        const m=new T.Mesh(geo,mat);
        m.castShadow=m.receiveShadow=mat===solid;
        if(part)variants.push({mesh:m,show:filters[part]});
        root.add(m);
      }
      cells.clear();painted.clear();colors.clear();
      let selected;
      function select(key=''){
        if(key===selected)return;
        selected=key;
        for(const {mesh,show} of variants)mesh.visible=show(key,mesh);
      }
      select();
      // Intersect the line from the pupil's torso to the camera with the
      // high roof footprints. Ease open over the first four metres of cover
      // so the stair is visible from the pitch before the pupil steps up.
      function aim(x,y,lift=0,lens){
        // The hall already has a continuous architectural cutaway.
        if(lens?.overhead>0){focus.value.set(x,lift,y,-1);return;}
        let opening=clamp(lift/2,0,1);
        for(const {top,ring} of wings){
          if(opening===1)break;
          const reach=(top-lift-.75)*flat/rise;
          let a=ring.at(-1),enter=Infinity,leave=-Infinity;
          for(const b of ring){
            const u=(a.x-x)*lens.c-(a.y-y)*lens.s,v=(b.x-x)*lens.c-(b.y-y)*lens.s;
            if((u<0)!==(v<0)){
              const t=u/(u-v);
              const d=(a.x-x+(b.x-a.x)*t)*lens.s+(a.y-y+(b.y-a.y)*t)*lens.c;
              enter=Math.min(enter,d);leave=Math.max(leave,d);
            }
            a=b;
          }
          const overlap=Math.min(reach,leave)-Math.max(0,enter);
          opening=Math.max(opening,Math.min(1,overlap/4));
        }
        focus.value.set(x,lift,y,opening);
      }
      return {root,select,focus:aim,
        dispose(){
          scene.remove(root);
          for(const m of root.children)m.geometry.dispose();
          solid.dispose();
          if(shadows){shadows.map.dispose();shadows.dispose();}
          for(const {mat} of atlases){mat.map.dispose();mat.dispose();}
        }};
    }
    return {local,box,quad,tri,poly,rod,oval,sign,shade,tree,cutaway,when,finish};
  }

  // Static tile meshes live across frames. Draw a new shadow atlas only on
  // crossing a 4m boundary, or when scenery/wall visibility changes.
  function display(canvas,gl){
    const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
    const scene=new T.Scene();
    scene.background=new T.Color(0x514944);
    const ambient=new T.HemisphereLight(0xfff9eb,0xb0bacc,1.8);
    const sun=new T.DirectionalLight(0xffe7be,2.3);
    sun.castShadow=true;
    const shadow=sun.shadow;
    Object.assign(shadow.camera,{near:.5,far:115,left:-22,right:22,top:22,bottom:-22});
    shadow.camera.updateProjectionMatrix();
    shadow.mapSize.set(1536,1536);
    shadow.bias=-.00015;shadow.normalBias=.017;shadow.radius=1.4;
    scene.add(sun.target,sun,ambient);
    const people=JohokuPeople3D.create(scene);
    const cache=new Map();
    let frame=0,stamp=0,lastShadow='',quality=1,frames=0,began=0;
    let cam,target,pupil,indoor,evening,ids='',viewW,viewH;
    let officeView;
    function resize(w,h,pixels){
      const size=Math.min(pixels,Math.sqrt(2650000/(w*h)))*quality;
      const width=Math.round(w*size),height=Math.round(h*size);
      if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false);
    }
    function office(w,h,pixels,visit,p,duel){
      resize(w,h,pixels);
      officeView??=JohokuOffice3D.create();
      officeView.draw(renderer,visit,p,w,h,duel);
    }
    function start(w,h,hero,turn,span,time,interior,dusk,pixels=1,subject=hero){
      if(officeView){officeView.dispose();officeView=null;lastShadow='';}
      ++frame;ids='';target=hero;pupil=subject;indoor=interior;evening=dusk;viewW=w;viewH=h;
      resize(w,h,pixels);
      cam=camera(w,h,hero,span,turn);
      people.begin();
      return cam;
    }
    function layer(id,build,selection=''){
      let obj=cache.get(id);
      if(!obj){
        const w=builder();
        build(w);
        obj=w.finish(scene);
        cache.set(id,obj);
      }
      obj.frame=frame;obj.focus(pupil.x,pupil.y,pupil.lift,cam);
      obj.select(selection);
      ids+=id+':'+selection+'|';
    }
    function person(spec){
      const pt=cam.project(spec.x,spec.y,spec.lift||0);
      if(pt.x<-cam.scale||pt.y<-cam.scale||pt.x>viewW+cam.scale||pt.y>viewH+cam.scale*3)return;
      return people.person(spec);
    }
    function render(){
      people.end();
      for(const [id,obj] of cache){
        obj.root.visible=obj.frame===frame;
        // Keep the road for the shop detour and the adjacent floor for the return.
        if(!obj.root.visible&&cache.size>5){
          obj.dispose();cache.delete(id);
        }
      }
      const x=Math.round(target.x/4)*4,z=Math.round(target.y/4)*4;
      const state=ids+x+'_'+z+'_'+evening;
      if(state!==lastShadow){
        sun.target.position.set(x,target.lift||0,z);
        sun.position.copy(sun.target.position).add(new T.Vector3(-28,evening?27:48,-16));
        shadow.camera.updateProjectionMatrix();
        lastShadow=state;renderer.shadowMap.needsUpdate=true;
        ambient.color.setHex(indoor?0xfff8ef:evening?0xffe7cd:0xfffcf3);
        ambient.groundColor.setHex(indoor?0xc5c6da:0xaab5cd);
        ambient.intensity=indoor?2.05:1.7;
        sun.color.setHex(evening?0xffb182:0xffe7be);
        sun.intensity=indoor?1.85:evening?2.05:2.4;
        scene.background.setHex(indoor?0x272325:0x6b6a5e);
      }
      renderer.render(scene,cam.camera);
      // Scale only the 3D backing store. Inputs, HUD resolution and physics
      // never change during adaptation. Ignore the first shader compilation.
      const t=performance.now();
      if(t-stamp>190||!frames) {began=t;frames=0;}
      stamp=t;
      if(++frames>=40){
        const ms=(t-began)/(frames-1);
        if(ms>31)quality=Math.max(.6,quality-.125);
        else if(ms<18)quality=Math.min(1,quality+.0625);
        frames=0;
      }
    }
    function dispose(){
      for(const obj of cache.values())obj.dispose();
      officeView?.dispose();cache.clear();people.dispose();shadow.dispose();renderer.dispose();
    }
    return {start,layer,person,render,office,dispose};
  }
  globalThis.JohokuWorld3D={builder,camera,direction,display,hallTurn:-2*angle,frontTurn:-angle};
})();
