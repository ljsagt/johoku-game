// The last turn outside the PE office. Hall coordinates are metres, with
// the walk towards the door along -Z. The regular campus keeps its own camera.
(()=>{
  'use strict';
  const T=THREE,pi=Math.PI;
  const iron=0x333b38,trim=0x878478,oak=0x674031,plaster=0xb9b39c;

  function texture(width,height,paint){
    const el=document.createElement('canvas');
    el.width=width;el.height=height;
    paint(el.getContext('2d'),width,height);
    const map=new T.CanvasTexture(el);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    map.addEventListener('dispose',()=>{el.width=el.height=0;});
    return map;
  }

  // Waxed tiles with worn edges, rubber scuffs and the light through the
  // Venetian blinds. Paint once in floor coordinates so the streaks stay put.
  function floor(g,w,h,rng,inside){
    const n=inside?16:7,dx=w/n,dy=h/30;
    g.fillStyle='#514e45';g.fillRect(0,0,w,h);
    for(let i=0;i<n;i++)for(let j=0;j<30;j++){
      const k=Math.round(inside?95+12*rng():118+11*rng());
      g.fillStyle='rgb('+k+','+(k+5)+','+(k-5)+')';
      g.fillRect(i*dx+.6,j*dy+.7,dx-1.2,dy-1.4);
    }
    for(let i=0;i<12500;i++){
      g.fillStyle=i%2?'#16191414':'#ffeebb0b';
      g.fillRect(rng()*w,rng()*h,1+6*rng(),1+2*rng());
    }
    for(let i=0;i<120;i++){
      g.fillStyle='#12151222';
      g.save();g.translate(rng()*w,rng()*h);g.rotate(rng()*pi);
      g.fillRect(0,0,7+22*rng(),.4+1.6*rng());g.restore();
    }
    const shade=g.createLinearGradient(0,0,w,0);
    for(const [k,c] of [[0,'#0a0b0edb'],[.08,'#090b0c42'],[.35,'#00000000'],[.79,'#00000010'],[1,'#060806e0']])
      shade.addColorStop(k,c);
    g.fillStyle=shade;g.fillRect(0,0,w,h);
    g.save();g.transform(1,.28,0,1,0,-w*.18);
    const beam=g.createLinearGradient(0,0,w*.84,0);
    beam.addColorStop(0,'#c3ffff16');beam.addColorStop(.4,'#c3ffff38');beam.addColorStop(1,'#b6efdd00');
    g.fillStyle=beam;
    for(let j=0;j<7;j++)for(let k=0;k<5;k++)
      g.fillRect(0,j*178+11*k,w,6);
    g.restore();
    // Pools of stale water. Broken lines of reflected tubes inside each puddle.
    for(let j=0;j<13;j++){
      const x=w*(.09+.82*rng()),y=65+90*j,span=w*(.05+.18*rng());
      g.save();g.translate(x,y);g.beginPath();
      for(let a=0;a<6.29;a+=.077){
        const r=.7+.16*Math.cos(5*a)+rng()*.13;
        g.lineTo(span*r*Math.cos(a),74*r*Math.sin(a));
      }
      g.closePath();g.fillStyle='#10181796';g.fill();g.strokeStyle='#95847285';g.lineWidth=1.4;g.stroke();
      g.clip();
      for(let k=0;k<63;k++){
        g.fillStyle=k%4?'#afd6c623':y<245?'#d25a393f':'#b9e9d648';
        g.fillRect(-span*.65+rng()*span*.8,-27+53*rng(),rng()*span*.9,1+rng());
      }
      g.restore();
    }
    for(let i=0;i<5400;i++){
      g.fillStyle=i%3?'#100f0c59':'#83734840';
      g.fillRect(i%2?w*rng()**3:w*(1-rng()**3),h*rng(),1+5*rng(),1+7*rng());
    }
  }

  // A continuous layer over the existing plaster. Rust bleeds down from the
  // broken conduits; smaller islands of paint expose the rough coat underneath.
  function seepage(g,w,h,rng){
    for(let i=0;i<72;i++){
      const x=rng()*w,y=i%3?0:h,r=33+115*rng();
      const wash=g.createRadialGradient(x,y,0,x,y,r);
      wash.addColorStop(0,i%4?'#17160def':'#4c2313ee');wash.addColorStop(1,'#140f0800');
      g.fillStyle=wash;g.fillRect(x-r,y-r,2*r,2*r);
      for(let k=0;k<28;k++){
        g.fillStyle=k%3?'#100c0652':'#4a220f61';
        g.fillRect(x+(rng()-.5)*r,y,1+6*rng(),(y?-1:1)*r*(.25+1.32*rng()**3));
      }
    }
    for(let i=0;i<105;i++){
      const x=w*rng(),y=h*rng(),r=5+57*rng()**2;
      g.fillStyle=i%3?'#312821b8':'#553220b0';
      g.beginPath();
      for(let j=0;j<35;j++){
        const a=2*pi*j/35,l=(.51+.51*rng())*r;
        g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);
      }
      g.closePath();g.fill();g.strokeStyle='#b9a78d66';g.lineWidth=1.35;g.stroke();
      g.fillStyle='#1e180b5f';
      for(let k=0;k<86;k++)
        g.fillRect(x+(rng()-.5)*2.7*r,y+(rng()-.5)*2.7*r,1+3*rng(),1+5*rng());
    }
    for(let j=0;j<15;j++){
      let x=rng()*w,y=rng()*131;
      g.beginPath();g.moveTo(x,y);
      for(let k=0;k<17;k++){x+=rng()*38-21;y+=rng()*16;g.lineTo(x,y);}
      g.strokeStyle='#211c17d8';g.lineWidth=1+rng()*2;g.stroke();
    }
  }

  function plank(w,x,y,z,length,tilt){
    const a=length/2,b=a*tilt;
    const p=[x-a,y,z-b],q=[x+a,y,z+b];
    w.quad(p,q,[x+a,y,z+b+.165],[x-a,y,z-b+.165],0x50311f,'wood');
    w.quad(p,q,[x+a,y-.055,z+b],[x-a,y-.055,z-b],0x1e1914);
    for(const s of [-1,1])for(const h of [.047,.112]){
      const u=x+s*a*.9,v=z+s*b*.9+h;
      w.rod([u,y,v],[u,y+.015,v],.013,0x181511,5);
    }
  }

  function notice(w,x,y,z){
    w.box(x,y,z,1.64,.083,.97,oak,0,'wood');
    w.box(x,y+.04,z+.04,1.56,.018,.89,0x2c5246,0,'paint');
    for(let i=0;i<9;i++){
      const dx=x+(i%5-2)*.285+(i>=5?.093:0),dz=z+(i<5?.65:.304)+.03*Math.cos(i*4);
      const py=y+.06+(i%3)*.005;
      w.box(dx,py,dz-.173,.243,.008,.343,[0xc2b89d,0xcac9b9,0xb39377][i%3]);
      for(let j=0;j<6;j++)w.box(dx,py+.006,dz+.112-.041*j,j?.181:.135,.004,j?.005:.018,j?0x827666:0x56211b);
      w.oval(dx,py+.013,dz+.152,.012,.007,.012,i%2?0x941f22:0x182e3f);
      if(i===1||i===4||i===6||i===7)
        w.sign(dx,py+.011,dz+.106,.195,.044,({1:'体力測定',4:'冬季予定',6:'部活動',7:'再提出'})[i],'#877b66','#312b24');
    }
  }

  function sideWall(w,half,sign,inside,rng){
    // Local +Y always points into the passage.
    w.local(sign*half,0,0,sign*pi/2,()=>{
      w.box(0,-.087,0,26,.17,2.96,plaster,0,'stucco');
      w.box(0,.012,0,26,.027,.95,inside?0x59382b:0x45645c,0,inside?'wood':'concrete');
      w.box(0,.031,.93,26,.035,.04,trim,0,'metal');
      w.box(0,.033,0,26,.024,.125,iron);
      for(let i=-1;i<7;i++){
        const x=sign*(1-2.04*i);
        w.box(x,.042,.13,.032,.055,2.79,0x777463,0,'metal');
        if((sign<0||inside)&&i<5){
          const a=x-sign*1.02;
          w.box(a,.05,1.02,1.92,.086,1.50,0x404c48,0,'metal');
          const broken=i===0||i===2||i===4;
          w.box(a,.098,1.08,1.81,.012,1.38,broken?0x648784:0x72aaa3,0,'glass');
          for(let j=0;j<10;j++){
            const k=1.23+j*.127;
            if(broken&&j%3!==0)continue;
            w.box(a,.131,k,1.85,.092,j===6?.024:.045,j===6?0x32403d:0x686c60,0,'metal');
          }
          for(const q of [-.7,0,.7])w.box(a+q,.157,1.08,.023,.021,1.37,iron);
          w.box(a,.11,.98,2,.22,.067,0x8b8475,0,'wood');
          if(broken){
            const u=a-.245,v=1.998;
            for(let j=0;j<10;j++){
              const ang=j*.628,dx=Math.cos(ang),dy=Math.sin(ang);
              const middle=[u+dx*.17,.11,v+dy*.17];
              w.tri([u,.113,v],middle,[u+.141*Math.cos(ang+.64),.113,v+.141*Math.sin(ang+.64)],0x091413);
              const kink=[u+dx*.35+.068*rng(),.11,v+dy*.32-.06*rng()];
              w.rod(middle,kink,.008,iron,3);
              w.rod(kink,[u+dx*.59,.11,v+dy*.41],.005,0xadc9b9,3);
            }
            plank(w,a,.201,1.34,1.978,.24);
            if(i!==2)plank(w,a,.246,1.677,1.92,-.45);
          }
        }
        if(i%2===0)for(let j=0;j<2;j++)w.box(x,.21+j*.145,2.722,.076,.122,.22,iron);
      }
      for(let i=0;i<2;i++){
        const dy=.21+i*.145;
        w.rod([-12,dy,2.735],[12,dy,2.735],.052,0x585f58,8,'metal');
        for(let k=-5;k<=5;k++)w.rod([k*2,dy,2.735],[k*2+.074,dy,2.735],.067,iron,8);
      }
      for(const x of [-7.15,-1.3]){
        let last=[x,.38,2.72];
        for(let k=1;k<=10;k++){
          const point=[x+k*.29,.38+.039*Math.cos(k),2.722-.38*Math.sin(pi*k/10)];
          w.rod(last,point,.012,0x141310,5);last=point;
        }
      }
      if(inside)return;
      if(sign>0){
        notice(w,-.12,.095,1.13);notice(w,-6.16,.095,1.19);
        for(let i=0;i<5;i++){
          const x=-1.52-.384*i;
          w.box(x,.057,.04,.379,.02,1.81,0x080d0a);
          for(const s of [-1,1])w.box(x+s*.18,.14,.04,.019,.207,1.81,iron);
          for(const z of [.042,1.817])w.box(x,.14,z,.365,.207,.038,0x70412a);
          w.local(x-.173,.244,.092,i===1?.445:i===4?.24:0,()=>{
            w.box(.173,0,0,.343,.034,1.703,0x535e56,0,'metal');
            for(const y of [.122,1.63])for(let j=0;j<4;j++)w.box(.173,.023,y-j*.025,.208,.017,.012,iron);
            w.box(.273,.034,.849,.047,.055,.115,0x38281c);
            w.box(.173,.027,1.39,.131,.018,.06,0xada58e);
            for(let j=0;j<25;j++)w.box(.035+.276*rng(),.018,j%2?1.44:rng()*.093,.006+.013*rng(),.003,.14*rng(),0x603923);
          });
        }
        w.box(-4.13,.098,.18,.754,.184,1.33,0xb2ab96,0,'metal');
        w.box(-4.13,.196,.233,.688,.031,1.215,0x7c211d);
        w.sign(-4.13,.219,.75,.52,.19,'消火栓','#72211c','#dac1a0');
        w.rod([-4.13,.207,1.26],[-4.13,.26,1.26],.101,iron,12);
        w.oval(-4.13,.266,1.26,.081,.047,.08,0xff3414);
        w.box(-4.388,.24,.984,.043,.044,.105,trim);
        w.sign(-7.78,.113,1.8,1.2,.24,'← 体育科教員室','#243934','#acb9a1');
      }else{
        for(let j=0;j<2;j++)w.rod([7.1+j*.12,.156,0],[7.1+j*.12,.156,2.8],.036,trim,8);
      }
    });
  }

  function hall(w){
    w.box(0,-10.94,0,3.4,.28,3,0x83877e,0,'concrete');
    w.box(0,-10.76,0,2.05,.11,2.28,iron,0,'metal');
    for(const s of [-1,1]){
      const x=.466*s;
      w.box(x,-10.686,.04,.913,.063,2.115,0x68726b,0,'metal');
      w.box(x,-10.642,.973,.813,.036,1.089,iron);
      w.box(x,-10.615,1.017,.748,.02,1.003,0x8c9e8e,0,'glass');
      w.box(x,-10.638,.136,.781,.04,.695,0x3b524e,0,'metal');
      for(let i=0;i<4;i++)w.box(x,-10.61,.212+.038*i,.61,.025,.018,iron);
      w.box(s*.084,-10.565,.79,.049,.09,.21,iron);
      w.box(s*.084,-10.51,.805,.024,.039,.18,trim);
      w.box(s*1.015,-10.64,0,.079,.161,2.29,0x452b24,0,'wood');
    }
    w.box(0,-10.637,2.23,2.128,.195,.061,oak);
    w.box(0,-10.622,2.325,1.43,.112,.307,iron);
    w.sign(0,-10.556,2.481,1.34,.257,'体育科教員室','#d6cfab','#211d1c');
    w.box(0,-10.607,.005,1.98,.291,.019,trim);
    w.box(1.295,-10.724,1.45,.237,.119,.28,iron);
    w.oval(1.295,-10.665,1.599,.094,.069,.091,0xb82110);
    w.rod([1.295,-10.747,1.705],[1.295,-10.747,2.91],.022,iron,8);
    w.box(-1.262,-10.713,1.34,.259,.112,.167,0x908e75);
    w.box(-1.262,-10.642,1.377,.195,.02,.102,iron);
    w.shade(0,-10.398,0,3.1,1.6,.59);
    plank(w,-.613,-10.602,.368,1.41,.249);
    plank(w,.58,-10.58,.203,1.547,-.19);
    for(let i=0;i<3;i++){
      let prev=[-1.227,-10.563,1.463-.19*i];
      for(const s of [-1,1])w.rod([s*1.227,-10.83,1.463-.19*i+(s>0?(i-1)*.367:0)],
        [s*1.227,-10.465,1.463-.19*i+(s>0?(i-1)*.367:0)],.028,iron,6);
      for(let j=1;j<=21;j++){
        const t=j/21;
        const p=[-1.227+t*2.454,-10.492+.01*i+.023*Math.sin(t*pi),1.463-.19*i-.29*Math.sin(t*pi)+t*(i-1)*.367];
        w.rod(prev,p,.017,i===1?0x912718:0x7e5f34,5);prev=p;
      }
    }
  }

  function slide(w,dx,build){
    if(!dx)return build();
    w.when(({rise=0},mesh)=>{
      mesh.position.x=dx*rise;
      return true;
    },build);
  }
  function desk(w,seat,i,name,dx){
    w.local(seat.x,seat.y,0,seat.dir-pi/2,()=>{
      // Every chair is conspicuously empty. The coaches sit on the desks.
      slide(w,Math.sign(dx)*.16,()=>w.local(0,-1,0,.15*Math.sin(i*2),()=>{
        w.shade(0,0,0,.76,.68,.62);
        w.box(0,0,.39,.448,.43,.061,0x253536);
        w.box(0,-.21,.606,.458,.06,.246,0x202e30);
        for(const s of [-1,1]){
          w.box(s*.17,-.174,.01,.026,.028,.703,trim);
          w.box(s*.17,.174,.01,.026,.028,.391,trim);
        }
      }));
      w.shade(0,-.19,0,2.05,1.6,.83);
      w.box(0,-.26,.702,1.37,.78,.058,0x96613c,0,'wood');
      w.box(0,-.243,.57,1.28,.718,.134,0x646861,0,'metal');
      w.box(0,-.567,.16,1.265,.046,.41,0x3a4341);
      w.box(.447,-.234,.035,.386,.694,.556,0x424b49,0,'metal');
      for(let j=0;j<3;j++){
        const z=.07+j*.171;
        w.box(.447,.115,z,.349,.014,.157,0x686e69);
        w.box(.447,.128,z+.079,.157,.032,.039,iron);
        w.box(.447,.144,z+.093,.136,.023,.012,trim);
      }
      for(const y of [-.53,.041])w.box(-.57,y,.04,.06,.066,.563,trim,0,'metal');
      w.box(-.57,-.24,.018,.07,.68,.041,iron);
      const chief=seat.coach==='turf';
      // A blotter, uneven class registers, a tea mug and red pencils.
      w.box(0,-.29,.76,.74,.52,.004,0x29473f);
      for(let j=0;!chief&&j<2+i%4;j++){
        const z=.763+.033*j,a=.135*Math.sin(i+2*j);
        w.box(-.476,-.448,z,.262,.349,.032,j%2?0x48262a:0x162d3c,a);
        w.box(-.47,-.444,z+.005,.248,.347,.021,0xc2b89b,a);
      }
      if(chief){
        const black=0x191a18;
        w.box(-.467,-.398,.76,.22,.265,.075,black);
        w.rod([-.467,-.345,.828],[-.467,-.345,.839],.071,trim,16);
        for(let j=0;j<10;j++){
          const a=j*.572;
          w.oval(-.467+.053*Math.cos(a),-.345+.053*Math.sin(a),.839,.011,.011,.006,black);
        }
        for(const s of [-1,1])w.oval(-.467+s*.103,-.47,.866,.044,.042,.048,black);
        w.rod([-.364,-.47,.898],[-.567,-.47,.898],.019,black,8);
        w.box(.451,-.073,.761,.383,.21,.026,0x411517);
        w.box(.451,-.088,.784,.367,.042,.28,0x6e2222);
        w.box(.455,-.053,.798,.325,.039,.251,0xb3a78c);
        w.sign(.455,-.023,.988,.272,.078,'記 録 簿','#c9be9f','#342619');
        w.sign(.455,-.023,.879,.291,.105,name||'未記入','#e3d6b6','#85251e');
      }else{
        w.rod([.462,-.32,.76],[.462,-.32,.897],.054,i%2?0x627771:0xe6dabb,12);
        w.rod([.462,-.32,.897],[.462,-.32,.9],.044,iron,12);
        for(let j=0;j<3;j++)w.rod([.459,-.31,.81],[.399+.064*j,-.29,.99+.03*j],.007,j===2?0x8d3728:0xb18b58,5);
      }
    });
  }

  function office(w,seats,rng,name){
    w.box(0,-10.5,0,7.6,.2,3,0x9a9783,0,'stucco');
    w.box(0,-10.369,0,7.54,.071,.98,oak,0,'wood');
    w.box(0,-10.306,.94,7.54,.075,.049,trim);
    w.box(0,-10.302,1.05,3.68,.12,1.31,oak,0,'wood');
    w.box(0,-10.22,1.12,3.58,.053,1.176,0x36534d,0,'paint');
    w.box(0,-10.171,1.049,3.72,.175,.055,0x847962);
    w.sign(-.51,-10.18,1.218,1.84,.253,'17 ＋ 6 ＝ 21','transparent','#e8dfb4');
    for(let j=0;j<6;j++){
      const a=.458+j*.196,dy=j%2?.075:0;
      w.rod([a,-10.178,1.18+dy],[a+.115,-10.178,1.284+dy],.009,0xded7c8,4);
      w.rod([a,-10.178,1.284+dy],[a+.115,-10.178,1.18+dy],.009,0xded7c8,4);
      w.rod([a,-10.104,1.109],[a+.073,-10.102,1.111],.011,j%2?0xaaa587:0xbd6a59,5);
    }
    w.local(-3.23,0,0,0,()=>{
      w.rod([0,-10.39,2.632],[0,-10.233,2.632],.219,iron,24);
      w.rod([0,-10.236,2.632],[0,-10.221,2.632],.192,0xc0bda1,24);
      for(let j=0;j<12;j++){
        const x=Math.cos(j*pi/6),z=Math.sin(j*pi/6);
        w.rod([x*.149,-10.213,2.632+z*.149],[x*.176,-10.213,2.632+z*.176],.008,iron,4);
      }
      for(const [x,z] of [[.049,-.091],[.123,-.085]])
        w.rod([0,-10.208,2.632],[x,-10.208,2.632+z],.013,0x281912,5);
    });
    for(const s of [-1,1]){
      notice(w,s*2.734,-10.35,1.496);
      // Metal cabinets with clothbound registers, and the teams' old balls.
      w.local(s*2.766,-9.97,0,0,()=>{
        w.box(0,-.178,.048,1.395,.046,1.311,iron);
        for(const x of [-.687,0,.687])w.box(x,.01,.017,.036,.485,1.355,0x6a6d60);
        for(let k=0;k<4;k++)w.box(0,.03,.059+k*.423,1.412,.491,.047,0x656b5f);
        for(let j=0;j<3;j++)for(let k=0;k<12;k++){
          const x=(k-5.5)*.106,z=.111+j*.423,height=.292+rng()*.07;
          w.box(x,.035,z,.094,.338,height,[0x862736,0x9d8864,0x153437,0x393d41][(rng()*4)|0]);
          w.box(x,.212,z+height-.146,.069,.014,.11,0xb8b09b);
        }
        for(let k=0;k<3;k++){
          const x=(k-1)*.382,rugby=k===1;
          w.oval(x,.04,1.486,rugby?.165:.112,.112,.112,rugby?0x814837:s>0?0xc4975c:0x965431);
          w.rod([x-.09,.13,1.521],[x+.09,.13,1.521],.012,rugby?0xe4ceb1:iron,6);
        }
      });
    }
    // The last desk stays by the blackboard. Slide each side desk and
    // its occupant together, tucking the chair under it to clear the wall.
    seats.forEach((seat,i)=>{
      const dx=JohokuOffice.floor.desk(seat).x-seat.x;
      slide(w,dx,()=>desk(w,seat,i,name,dx));
    });
  }

  // Looking down, the pipes above the adjacent bays run past the open
  // walls. Keep them in deep shadow so movement reads only in the aisle.
  function surround(w,rng){
    w.box(0,-6,-1.44,32,34,.1,0x121b1c);
    // The lintel behind the clock joins the cracked slab over each bay.
    for(let i=0;i<8;i++)w.box(0,-11.2-1.19*i,.08,7.85,1.16,.24,0x252e2a,0,'concrete');
    for(const side of [-1,1]){
      const edge=3.93;
      for(let i=0;i<9;i++)for(let j=-6;j<19;j++){
        const x=side*(edge+.64+i*1.28),y=-12+j*1.19;
        if(rng()<.14)continue;
        const height=.07+.13*rng(),crack=rng()<.12;
        const stone=[0x3c4340,0x433e36,0x303734,0x333835][i%4];
        w.box(x,y,height,1.253,1.162,.17,stone,crack?.12*rng():0,'concrete');
        for(const s of [-1,1])w.box(x+s*.5,y-.45,height+.17,.047,.047,.019,0x151713);
      }
      for(let i=0;i<4;i++){
        const x=side*(edge+.54+i*.196),z=.63+.19*(i%2);
        const rust=i===1?0x733f2c:0x464d45;
        w.rod([x,-21,z],[x,10,z],.078,rust,8,'metal');
        for(let j=-9;j<=4;j++){
          const y=j*2.24;
          w.rod([x,y,z],[x,y+.097,z],.109,0x292421,8,'metal');
        }
      }
      for(let j=-5;j<3;j++){
        const y=j*3.75+.94;
        w.box(side*(edge+5),y,.41,10,.27,.12,0x272827,0,'metal');
        const length=4+4*rng();
        w.box(side*(edge+length),y,.53,.13,.19,1.36,0x30312d,0,'metal');
        for(let i=0;i<3;i++){
          let last=[side*edge,y,1.39];
          const sag=rng();
          for(let n=1;n<=15;n++){
            const t=n/15,a=t*pi;
            const next=[side*(edge+length*t),y+sag*Math.sin(a),1.39-.44*Math.sin(a)+t*.18*i];
            w.rod(last,next,.022,i===1?0x592817:0x131815,4);last=next;
          }
        }
      }
    }
  }

  function ceiling(w,half,rng){
    const across=half>2?10:4,tile=2*half/across;
    w.box(0,-3,3.415,2*half,16,.08,0x080905);
    for(let i=-across/2;i<across/2;i++){
      const x=tile*(i+.5);
      w.box(i*tile,-3.75,2.91,.03,14.37,.061,0x44352b);
      for(let j=0;j<19;j++){
        const y=2.64-j*.72;
        const open=(j===8||j===9)&&(i===-1||i===0)||j===3&&i===0||
          j===12&&i===1||j===16&&i===-2||j===14&&i===1||j===6&&i===-2;
        if(open){
          // Jagged edges of the fibreboard remain attached to the runners.
          for(let k=0;k<8;k++){
            const a=x-.5*tile+k*tile/8;
            w.tri([a,y-.353,2.95],[a+.11,y-.35,2.95],[a+.04,y-.35+.24*rng(),2.96-.19*rng()],0x665342,'stucco');
          }
          continue;
        }
        const color=[0x747263,0x514e3e,0x797769,0x827b69][Math.floor(4*rng())];
        w.box(x,y,2.946,tile-.009,.703,.068,color,0,'stucco');
        if((j+3*i)%7===0&&(half<2||y>-4||Math.abs(x)>2))w.quad([x-.35,y-.335,2.91],[x+.32,y-.32,2.91],
          [x+.3,y+.325,2.65],[x-.26,y+.307,2.54],0x594f3e,'stucco');
      }
    }
    for(let j=0;j<20;j++)w.box(0,3-j*.72,2.909,2*half,.044,.047,0x48413a);
    for(const [start,y,count] of [[.12,.45,4],[-.65,-3.19,7],[.815,-6.02,3],[-1.46,-8.91,5]]){
      const x=half>2&&y<0?(start>0?2.43:-3.04):start;
      for(let n=0;n<count;n++){
        const depth=.5+rng()*.41,sag=n===5||n===1;
        let prev=[x+.21*rng(),y,3.21];
        for(let k=1;k<=11;k++){
          const t=k/11,q=t*pi;
          const next=[x+.65*t+.082*Math.cos(2*q+n),y-.45*t+.138*Math.sin(2*q+n),
            sag?3.12-t*depth:3.08-depth*Math.sin(q)];
          w.rod(prev,next,.011+n%3*.005,n===1?0x53211a:0x131411,4);prev=next;
        }
      }
    }
  }

  // One small atlas for all the torn ofuda. Ink bleeds through the fibres.
  function seals(group,inside,name,rng){
    const labels=['封印','悪霊退散','厄除','開封厳禁','禁足','鎮魂',name||'未記入'];
    const map=texture(128*labels.length,480,g=>{
      labels.forEach((title,i)=>{
        g.save();g.translate(128*i,0);
        g.beginPath();
        for(let j=0;j<=32;j++)g.lineTo(6+rng()*7,8+14*j);
        for(let j=0;j<12;j++)g.lineTo(12+9*j,467-rng()*(i%3?26:66));
        for(let j=32;j>=0;j--)g.lineTo(118+rng()*7,8+14*j);
        g.closePath();g.clip();
        const paper=g.createLinearGradient(0,0,0,480);
        paper.addColorStop(0,'#a27939');paper.addColorStop(.21,i%3?'#ebcf8e':'#d4af6e');
        paper.addColorStop(.73,'#d6ba81');paper.addColorStop(1,'#765030');
        g.fillStyle=paper;g.fillRect(0,0,128,480);
        g.strokeStyle='#6c1e16';g.lineWidth=3;g.strokeRect(17,22,96,400);
        g.lineWidth=1;g.strokeRect(22,26,86,391);
        g.textAlign='center';g.textBaseline='middle';
        const letters=Array.from(title),height=266/letters.length;
        g.font='900 '+Math.min(83,height)+'px "YuMincho","Hiragino Mincho ProN",serif';
        g.fillStyle=i===labels.length-1?'#a3130d':'#18100b';
        letters.forEach((c,k)=>{
          g.save();g.translate(63+6*rng(),72+height*(k+.5));g.rotate((rng()-.5)*.19);
          g.fillText(c,0,0,87);g.fillText(c,1.6,-1,87);g.restore();
        });
        g.strokeStyle='#942719';g.lineWidth=6;g.strokeRect(39,345,54,54);
        g.fillStyle='#8e1b11';g.font='900 45px serif';g.fillText('封',66,372);
        g.beginPath();g.moveTo(30,43);g.lineTo(95,59);g.lineTo(70,35);g.lineTo(39,65);g.stroke();
        for(let j=0;j<1200;j++){
          g.fillStyle=j%3?'#20120b23':'#ecd4b720';g.fillRect(128*rng(),480*rng(),1+6*rng(),1+4*rng());
        }
        g.restore();
      });
    });
    const mat=new T.MeshLambertMaterial({map,alphaTest:.46,side:T.DoubleSide,emissive:0x281a0e});
    function layer(marked){
      const positions=[],uv=[],indices=[];
      function strip(x,y,z,h,tilt,side=0,named=false){
        const cell=named?labels.length-1:Math.floor(rng()*(labels.length-1));
        const base=positions.length/3,peel=.01+rng()*.05;
        const c=Math.cos(tilt),s=Math.sin(tilt),a=Math.cos(side),b=Math.sin(side);
        for(const t of [0,.68,1])for(const l of [-1,1]){
          const dx=h*(c*l*.135+t*s),dy=h*(s*l*.135-t*c),curl=peel*t**5;
          positions.push(x+a*dx+b*curl,z+dy,y-b*dx+a*curl);
          uv.push((cell+.5+l*.49)/labels.length,1-t);
        }
        for(const i of [base,base+2])indices.push(i,i+2,i+1,i+1,i+2,i+3);
      }
      for(const s of [-1,1]){
        const count=marked?6:14;
        for(let j=0;j<count;j++){
          const y=inside?-10.124:-10.546;
          const x=inside?1.49+rng()*.888:.543+rng()*.592;
          strip(s*x,y+.006*j,1.05+rng()*1.29,.367+rng()*.464,(rng()-.5)*1.27);
        }
        for(let j=0;j<(marked?4:16);j++){
          const y=1.1-j%8*1.36-rng()*.44;
          const x=inside?3.485:s<0?1.327:y< -1.24&&y> -3.5?1.215:y< -3.71&&y> -4.66?1.339:1.428;
          strip(s*x,y,1.46+rng()*1.02,.48+rng()*.367,(rng()-.5)*1.19,-s*pi/2);
        }
      }
      if(marked){
        if(inside){
          strip(.424,-8.173,.747,.575,-.12,0,true);
          strip(.342,-10.026,2.235,.836,.24,0,true);
        }else strip(.034,-10.387,2.124,.772,.094,0,true);
      }else if(!inside){
        for(let i=0;i<8;i++)strip(-.751+i*.21,-10.488+i*.005,1.086+rng()*.18,.38+rng()*.31,(rng()-.5)*.81);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(indices);geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,mat);
      mesh.name=marked?'marked-seals':'paper-seals';
      group.add(mesh);return mesh;
    }
    layer(false);return layer(true);
  }

  // A stain in the wired glass reappears on the blackboard, upside down.
  function shade(g){
    g.fillStyle='#000';g.shadowColor='#010605';g.shadowBlur=15;
    g.beginPath();g.ellipse(257,207,49,76,-.24,0,pi*2);g.fill();
    for(const s of [-1,1]){
      g.save();g.translate(256,0);g.scale(s,1);
      g.beginPath();g.moveTo(-5,219);g.lineTo(25,229);
      g.bezierCurveTo(28,318,126,267,145,363);g.lineTo(98,520);g.lineTo(-5,520);g.fill();
      g.translate(129,54*s);g.rotate(-.25*s);
      g.beginPath();g.moveTo(-46,441);g.lineTo(-16,237);g.lineTo(-35,166);
      g.quadraticCurveTo(-65,124,-53,120);g.lineTo(-22,147);
      for(const [x,y] of [[-29,53],[1,33],[25,45],[47,74]]){
        g.bezierCurveTo(x-17,102,x-1,y,x+3,y+1);
        g.quadraticCurveTo(x+6,y+8,x+1,148);
      }
      g.quadraticCurveTo(47,188,19,236);g.lineTo(22,480);g.fill();
      g.restore();
    }
    g.shadowBlur=0;
    g.globalCompositeOperation='destination-in';
    const fade=g.createLinearGradient(0,0,0,512);
    fade.addColorStop(0,'#00000000');fade.addColorStop(.41,'#000');fade.addColorStop(1,'#00000000');
    g.fillStyle=fade;g.fillRect(0,0,512,512);
  }

  // A second silhouette, with narrow glints in the gaps between strands.
  function lurking(g){
    g.fillStyle='#040809';
    g.beginPath();g.moveTo(28,507);g.lineTo(73,281);
    g.bezierCurveTo(81,183,41,61,149,51);
    g.bezierCurveTo(222,68,201,155,198,208);
    g.lineTo(241,511);g.fill();
    for(let i=0;i<78;i++){
      const s=i%2?-1:1,x=137+s*(38+5*Math.sin(i)+i*.417);
      g.strokeStyle=i%4?'#070a0bca':'#131919db';g.lineWidth=1+i%5;
      g.beginPath();g.moveTo(154,53+.79*i);
      g.bezierCurveTo(x+s*9,86,x-s*9,161,x+s*(9+i*.21),327+152*Math.sin(i));g.stroke();
    }
    for(const x of [115,159]){
      g.fillStyle='#899187';g.shadowBlur=11;g.shadowColor='#e0dbc6';
      g.beginPath();g.ellipse(x,129+(141-x)*.16,5,2,-.18,0,pi*2);g.fill();
    }
    g.globalCompositeOperation='destination-in';
    const fade=g.createLinearGradient(0,0,0,512);
    fade.addColorStop(0,'#000');fade.addColorStop(.43,'#000');fade.addColorStop(1,'#00000000');
    g.fillStyle=fade;g.fillRect(0,0,256,512);
  }

  function stage(scene,inside,seats,name){
    let state=82711;
    const rng=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    const w=JohokuWorld3D.builder(),group=new T.Group();
    scene.add(group);
    const half=inside?3.75:1.6;
    for(const sign of [-1,1])sideWall(w,half,sign,inside,rng);
    if(inside)office(w,seats,rng,name);else hall(w);
    const additional=seals(group,inside,name,rng);
    for(let i=0;i<31;i++){
      const x=(i%2?-1:1)*(half-.26-rng()*.4),y=-9+rng()*8.5;
      const angle=rng()*pi;
      w.shade(x,y,0,.39,.46,.42);
      w.local(x,y,.008,angle,()=>{
        w.box(0,0,0,.211,.286,.002,i%4?0x998e71:0x91653f);
        for(let l=0;l<7;l++)w.box(0,l*.029-.088,.004,l?.164:.117,l?.003:.01,.001,l?0x61594b:0x5a261f);
      });
    }
    for(let i=0;i<235;i++){
      const x=(i%2?1:-1)*(inside?1.172+rng()*2.54:.15+1.37*Math.sqrt(rng())),y=1.49-rng()*11.96;
      const r=.019+.117*rng()**3;
      w.shade(x,y,0,r*2.41,r*1.79,.69);
      w.box(x,y,.002,r*1.5,r*.76,r*.269,[0x746a51,0x554536,0x948871,0x1f1e17][i%4],i*.951,'stucco');
    }
    w.when(key=>!key.duel,()=>ceiling(w,half,rng));
    function panel(map,width,height,x,y,z,material){
      const mesh=new T.Mesh(new T.PlaneGeometry(width,height),material);
      material.map=map;
      mesh.position.set(x,z,y);group.add(mesh);
      return mesh;
    }
    const tiles=texture(inside?768:384,1280,(g,a,b)=>floor(g,a,b,rng,inside));
    const ground=panel(tiles,2*half,14.4,0,-3.6,0,new T.MeshPhongMaterial({specular:0x848980,shininess:31}));
    ground.rotation.x=-pi/2;
    // The stains grow along joints in the plaster, not across the camera.
    const damp=texture(1536,384,(g,w,h)=>seepage(g,w,h,rng));
    const stains=new T.MeshLambertMaterial({transparent:true,depthWrite:false,opacity:.93});
    for(const side of [-1,1]){
      panel(damp,14,2.917,side*(half-.037),-3.5,1.455,stains).rotation.y=-side*pi/2;
    }
    panel(damp,half*2,2.947,0,inside?-10.355:-10.787,1.47,stains);
    if(inside){
      panel(damp,3.572,1.16,0,-10.19,1.707,stains);
      const flag=texture(1440,360,(g,w,h)=>{g.translate(w/2,h/2);JohokuOffice.banner(g);});
      panel(flag,6,1.44,0,-9.84,2.225,new T.MeshBasicMaterial({alphaTest:.3})).name='office-banner';
    }
    // The glass is lit from behind. The opaque door mullions stay in front.
    if(!inside){
      const glass=texture(512,256,(g,w,h)=>{
        const grad=g.createRadialGradient(257,105,0,258,121,297);
        grad.addColorStop(0,'#aec6b0');grad.addColorStop(.65,'#7f9888');grad.addColorStop(1,'#3b4e46');
        g.fillStyle=grad;g.fillRect(0,0,w,h);
        for(let i=0;i<12000;i++){
          g.fillStyle=i%2?'#0f171221':'#cee2d510';
          g.fillRect(w*rng(),h*rng(),2,2+4*rng());
        }
        g.strokeStyle='#18271f39';g.lineWidth=1.5;
        g.beginPath();
        for(let x=-h;x<w+h;x+=29)for(const s of [-1,1]){g.moveTo(x,0);g.lineTo(x+s*h,h);}
        g.stroke();
      });
      panel(glass,1.684,1.008,0,-10.601,1.52,new T.MeshBasicMaterial());
      w.box(0,-10.564,1.012,.171,.045,1.019,iron,0,'metal');
    }
    const shadeMap=texture(512,512,shade);
    const spectre=panel(shadeMap,inside?1.99:1.106,inside?2.21:1.059,
      0,inside?-10.078:-10.59,inside?1.82:1.52,new T.MeshBasicMaterial({transparent:true,depthWrite:false}));
    spectre.name='watcher';
    if(inside)spectre.rotation.z=pi;
    const visitors=[],hair=texture(256,512,lurking);
    for(const sign of [-1,1]){
      const dim=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
      if(inside||sign<0){
        const face=panel(inside?hair:shadeMap,inside?.88:.951,inside?1.668:1.078,
          sign*(inside?2.795:.39),inside?-9.91:-10.581,1.551,dim);
        face.rotation.z=sign*(inside?.338:.14);
        visitors.push(face);
      }
      const side=inside?sign:-1;
      const visitor=panel(hair,.751,1.57,side*(half-.109),inside?-5.178:sign<0?-3.911:-8.267,
        1.629,new T.MeshBasicMaterial({transparent:true,depthWrite:false}));
      visitor.rotation.y=-side*pi/2;visitors.push(visitor);
    }
    const radiance=texture(128,128,g=>{
      const light=g.createRadialGradient(64,64,0,64,64,64);
      light.addColorStop(0,'#fffffffc');light.addColorStop(.17,'#ffffff70');
      light.addColorStop(.44,'#ffffff23');light.addColorStop(1,'#ffffff00');
      g.fillStyle=light;g.fillRect(0,0,128,128);
    });
    function glow(x,y,z,color,size,alpha,parent=group){
      const m=new T.SpriteMaterial({map:radiance,color,transparent:true,depthWrite:false,opacity:alpha,blending:T.AdditiveBlending});
      const sprite=new T.Sprite(m);
      sprite.scale.set(size,size,1);sprite.position.set(x,z,y);parent.add(sprite);
      return m;
    }
    const bulbs=new T.MeshBasicMaterial({color:0xa0d5c1});
    const tube=new T.BoxGeometry(1.094,.026,.039);
    const banks=inside?[-1.71,1.71]:[0];
    const fixtures=new T.Group();
    group.add(fixtures);
    let broken;
    function fixture(x,y){
      if(y===-2.22&&x<=0){
        broken=new T.Group();broken.name='broken-fixture';
        broken.position.set(x,2.511,y);
        broken.rotation.z=.369;
        broken.add(new T.Mesh(new T.BoxGeometry(1.21,.097,.25),new T.MeshLambertMaterial({color:0x4e3822})));
        for(const s of [-1,1]){
          w.rod([x+.442*s,y,3.093],[x+.45*s,y,2.509+.164*s],.012,iron,5);
          const beam=new T.Mesh(tube,s<0?bulbs:new T.MeshLambertMaterial({color:0x7b7a68}));
          beam.position.set(0,-.071,.063*s);broken.add(beam);
        }
        fixtures.add(broken);glow(x,y,2.42,0x7eb4b8,1.25,.129,fixtures);
        return;
      }
      w.box(x,y,2.805,1.208,.255,.09,0x504d44,0,'metal');
      w.box(x,y,2.791,1.161,.24,.02,0xbdbba5);
      for(const side of [-1,1]){
        const beam=new T.Mesh(tube,bulbs);
        beam.position.set(x,2.77,y+.065*side);fixtures.add(beam);
      }
      glow(x,y,2.74,0xb5fbec,1.86,.19,fixtures);
    }
    w.when(key=>!key.duel,()=>{
      for(const x of banks)for(const y of [1.02,-2.22,-5.54,-8.75])fixture(x,y);
    });
    const light=(x,y,z,tint,power,radius)=>{
      const lamp=new T.PointLight(tint,power,radius,1.7);
      lamp.position.set(x,z,y);group.add(lamp);return lamp;
    };
    const ambient=new T.HemisphereLight(0xb5d4d2,0x88705d,.46);
    group.add(ambient);
    const key=light(inside?-1.4:-.48,-2.46,2.51,0xa5e8da,7.6,6.08);
    const back=light(inside?1.28:-.23,-7.38,2.5,0xb7e6ca,7.5,6.2);
    const lamp=light(inside?-1.96:1.128,inside?-9.51:-9.98,inside?2.295:1.66,0xff311a,3.48,4.24);
    const rim=light(.32,0,2.15,0xb2c4da,2.16,3.12);
    if(inside){
      w.rod([-1.898,-10.337,2.38],[-1.898,-10.337,2.95],.019,iron,6);
      w.box(-1.898,-10.297,2.327,.195,.135,.22,iron);
      w.oval(-1.898,-10.209,2.44,.082,.08,.086,0xef210b);
      glow(-1.898,-10.071,2.44,0xff512a,1.63,.94);
    }else{
      glow(1.292,-4.13,1.26,0xff5023,.815,.86);
      glow(1.29,-10.55,1.59,0xff3d16,1.34,.84);
      light(1.048,-4.09,1.26,0xff2d14,1.25,2.42);
    }
    const dust=new T.BufferGeometry();
    dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:660},(_,i)=>
      i%3===0?(rng()-.5)*half*1.71:i%3===1?.3+2.4*rng():1-11*rng()),3));
    const motes=new T.Points(dust,new T.PointsMaterial({map:radiance,size:.026,color:0xc6fbe4,transparent:true,opacity:.41,depthWrite:false}));
    group.add(motes);
    // Soft edge falloff, without touching the renderer or allocating a second scene buffer.
    const vignette=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      transparent:true,depthWrite:false,depthTest:false,
      vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(v,0.,1.);}',
      fragmentShader:'varying vec2 v;void main(){float d=dot(v,v);float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));gl_FragColor=vec4(.006,.012,.011,.55*smoothstep(.24,1.84,d)+.054*grain);}'
    }));
    vignette.frustumCulled=false;vignette.renderOrder=50;group.add(vignette);
    if(inside){
      w.when(key=>!!key.duel,()=>surround(w,rng));
      const rust=new T.MeshLambertMaterial({transparent:true,depthWrite:false,opacity:.76,color:0x908779});
      for(const side of [-1,1]){
        const roof=panel(damp,29,11.5,side*9.68,-4.6,.391,rust);
        roof.rotation.set(-pi/2,0,side*pi/2);
      }
    }
    const built=w.finish(group);
    built.focus(0,0,0,{overhead:1}); // The office has its own ceiling cutaway.
    let layout={};
    return {inside,
      update(t,actor,dread,marked,duel,rise){
        if(layout.duel!==duel||layout.rise!==rise){
          layout={duel,rise};
          built.select(layout);
        }
        fixtures.visible=!duel;
        // The combat lens sits 80 m away. Keep the haze in the room.
        scene.fog.density=duel?.0025:.061;
        ambient.intensity=duel?1.78:.46;
        rim.intensity=duel?4.35:2.16;
        const pulse=.5+.5*Math.sin(14*t+.31)*Math.sin(19*t);
        key.intensity=7.15+.87*pulse;
        back.intensity=7.98-.5*pulse;
        bulbs.color.setRGB(.31+.09*pulse,.76+.12*pulse,.68+.08*pulse);
        const weight=marked?1:dread;
        lamp.intensity=3.34+.49*Math.sin(2.5*t)+weight*2.18;
        additional.visible=marked;
        broken.rotation.z=.369+.016*Math.sin(t*1.35);
        rim.position.set(actor.x+.38,2.14,actor.y+1.24);
        const approach=T.MathUtils.smoothstep(-actor.y,inside?3.95:5.25,inside?5.72:7.45);
        spectre.position.x=(inside?.04:.208)+Math.sin(.61*t)*.051;
        spectre.position.y=inside?2.26-.48*approach:1.52;
        spectre.material.opacity=inside?.19+approach*.26+.391*weight+.04*Math.sin(1.18*t):weight*(.839+.042*Math.sin(1.16*t));
        visitors.forEach((m,i)=>{
          const door=!inside&&i===0,wall=m.rotation.y!==0;
          m.material.opacity=.278+weight*.559+.06*Math.sin(t*.79+i);
          m.position.y=(wall?1.637:door?1.437:1.616)+.064*Math.sin(.52*t+i*2)+weight*.108;
          m.visible=!door||marked;
        });
        motes.position.set(Math.sin(t*.51)*.158,Math.sin(t*.78)*.087,0);
      },
      dispose(){
        built.dispose();
        const geometries=new Set(),materials=new Set();
        group.traverse(o=>{
          if(o.isMesh||o.isPoints)geometries.add(o.geometry);
          if(o.material)materials.add(o.material);
        });
        for(const geo of geometries)geo.dispose();
        for(const mat of materials)mat.dispose();
        for(const map of new Set([...materials].map(m=>m.map)))map?.dispose();
        scene.remove(group);
      }};
  }

  function create(){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.056,30);
    const people=JohokuPeople3D.create(scene);
    scene.background=new T.Color(0x071418);
    scene.fog=new T.FogExp2(0x142626,.061);
    let room;
    function follow(actor,time,inside,width,height){
      const {x,y,phase}=actor;
      const aspect=width/height,portrait=Math.min(1,Math.max(0,(1.52-aspect)/1.06));
      const entrance=inside?1-T.MathUtils.smoothstep(-y,0,2.75):0;
      const fov=54+portrait*37+entrance*portrait*3,depth=2.29+.34*portrait+.66*entrance*portrait;
      const bob=actor.moving?.023*Math.sin(phase*2):0;
      const cx=Math.min(inside?1.19:1.055,x+.82-.38*portrait-.16*entrance*portrait);
      camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix();
      camera.position.set(cx,1.886+bob+.16*portrait,y+depth);
      camera.rotation.set(-.113,Math.atan2(cx,Math.max(6,10.6+y+depth)),.011*Math.sin(time*.52),'YXZ');
    }
    function draw(renderer,visit,p,width,height,duel){
      const {inside,marked=false}=visit;
      if(!room||room.inside!==inside){
        room?.dispose();room=stage(scene,inside,visit.seats,p.name);
      }
      const {actor,time}=duel||visit;
      const rise=duel?1:visit.rise||0;
      room.update(time,actor,Math.max(rise,visit.dread||0),marked,!!duel,rise);
      people.begin();
      if(duel){
        duel.draw((key,q,look,dir)=>people.person({...look,...q,key,dir}));
      }else{
        follow(actor,time,inside,width,height);
        people.person({...actor,key:'hero',kind:'hero',year:p.year,face:p.face,bald:p.bald,makeover:p.makeover,
          outfit:p.outfit,untidy:p.tidy===false,hasBag:true,t:time});
      }
      if(inside)for(const place of visit.seats){
        if(duel&&place.coach==='turf')continue;
        const seat=JohokuOffice.floor.teacher(place,rise,duel&&!visit.result?time:undefined);
        const dx=actor.x-seat.x,dy=actor.y-seat.y;
        const gaze=(dx*Math.sin(seat.dir)-dy*Math.cos(seat.dir))/Math.max(.1,Math.hypot(dx,dy));
        people.person({...seat,key:seat.coach,kind:'teacher',gaze,t:time});
      }
      people.end();
      renderer.render(scene,duel?duel.camera:camera);
    }
    return {draw,dispose(){room?.dispose();people.dispose();}};
  }
  globalThis.JohokuOffice3D={create};
})();
