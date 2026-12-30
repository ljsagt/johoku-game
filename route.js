/* Public street centre lines adapted from © OpenStreetMap contributors, ODbL 1.0.
 * https://www.openstreetmap.org/copyright — data in this file are available under ODbL.
 * Local metres east / south from 139.675 E, 35.764 N, simplified at the platforms.
 * The station passage recalls the pre-redevelopment route in the school's directions. */
(() => {
  const surveyed = [
    [120.1,86.2],[133.9,93.4],[166,97],[200.7,102.7],[225.1,112.5],[248.3,121.8],
    [249.9,151.7],[252.1,162.8],[258.9,212.7],[263.4,245],[280.4,241.7],
    [281.4,245.8],[290.6,284.1],[296.5,320.2],[295.6,364.4],[292.9,418.6],
    [358.6,441.4],[362,442],[360.2,448.5],[357,456.8],[354.7,462.2],
    [353.2,466.9],[347.3,491],[343.4,505.8],[333.5,542.7],[329.6,558.7],
    [327.6,572],[327.9,603.8],[334.1,671.9],[334.3,675.4],[330,725.1],[329,729]
  ];
  const alleys = [
    [[38,122],[91,68],[120,86],[102,132],[97,166],[95,182],[82,288]],
    [[97,166],[146,160],[194,155],[199,150],[198,109],[201,103]],
    [[248,122],[256,122],[260,121],[270,107],[280,90],[300,49]],
    [[225,112],[227,160],[230,182],[233,203],[237,224],[243,255]],
    [[252,163],[277,161],[301,159],[310,204],[317,235]],
    [[259,213],[285,209],[310,204]],[[189,278],[228,261],[243,255],[258,250],[263,245],[280,242],[317,235],[367,232],[412,227]],
    [[206,368],[220,357],[254,348],[249,308],[234,309],[228,261]],
    [[206,368],[254,399],[257,406],[254,421]],
    [[428,355],[382,351],[362,442]],[[140,438],[239,447],[280,454],[336,460],[343,452]],
    [[267,546],[276,477],[280,454]],[[276,477],[347,491]],[[343,506],[381,512],[418,513]],
    [[334,543],[419,550]],[[267,545],[330,559]],
    [[201,586],[265,601],[328,604],[385,600],[423,598]],
    [[148,634],[256,656],[334,672],[431,691]],[[385,600],[383,682],[380,735]],
    [[155,691],[246,709],[287,717],[330,725],[380,735],[426,758]]
  ];
  // Shorten the three residential stretches only. Keep the station, school
  // dogleg, highway and crosswalk at full size. All street widths stay in metres.
  function streetY(y) {
    const ramp=(a,b)=>Math.min(1,Math.max(0,(y-a)/(b-a)));
    // Leave the short bend just before the gate long enough for both kerbs.
    return y-84*ramp(122,241)-106*ramp(250,418)-173*ramp(470,671)-43*ramp(676,725);
  }
  const compact=([x,y])=>[x,streetY(y)];
  const points=surveyed.map(compact),sideStreets=alleys.map(path=>path.map(compact));
  const segments = [];
  let length = 0,originalLength=0;
  for (let i=0;i<points.length-1;i++) {
    const [x,y]=points[i], [x1,y1]=points[i+1], size=Math.hypot(x1-x,y1-y);
    const originalSize=Math.hypot(x1-x,surveyed[i+1][1]-surveyed[i][1]);
    segments.push({x,y,m:length,size,dx:(x1-x)/size,dy:(y1-y)/size,original:originalLength,originalSize});
    length+=size;originalLength+=originalSize;
  }
  // Keep old checkpoints and the illustrated map on the same side of every turn.
  function fromSurvey(m) {
    if(m>=originalLength)return length;
    const a=segments.find(s=>m<s.original+s.originalSize);
    return a.m+(m-a.original)*a.size/a.originalSize;
  }
  function onMap(m) {
    const i=segments.findIndex(s=>m<s.m+s.size);
    if(i<0)return surveyed.at(-1);
    const t=(m-segments[i].m)/segments[i].size;
    return surveyed[i].map((v,j)=>v+t*(surveyed[i+1][j]-v));
  }
  const survey={points:surveyed,sideStreets:alleys,length:originalLength,onMap};
  const stops = [
    [0,'station','上板橋駅 南口','階段を降りて左へ','駅の連絡通路へ'],
    [5,'crossing','東武東上線の踏切','踏切の手前を右へ','踏切の前を左へ'],
    [9,'turn','住宅街の突き当たり','Ｔ字路を左へ','角を右へ'],
    [10,'school','上板橋第四小学校の手前','すぐ右へ。生垣に沿って進む','生垣で左へ'],
    [15,'highway','川越街道','街道の手前を左へ','街道から右へ'],
    [17,'signal','川越街道の信号','右折して横断歩道へ','渡ったら左へ'],
    [points.length-1,'gate','J北学園 正門','服装を確認して校門へ','駅へ向かう']
  ].map(([idx,key,name,go,back])=>({key,name,go,back,x:points[idx][0],y:points[idx][1],m:segments[idx]?.m??length}));
  // Approximate storefronts from alumni memories. Enter via the school end of the crossing.
  const shops=[{kind:'sweets',x:321,y:streetY(464)},{kind:'lawson',x:337,y:streetY(469.55)}];
  const shopTurn=segments[20].m;
  const at = m => {
    m=Math.max(0,Math.min(length,m));
    const a=segments.find(s=>m<s.m+s.size)||segments.at(-1);
    return {x:a.x+(m-a.m)*a.dx,y:a.y+(m-a.m)*a.dy,dx:a.dx,dy:a.dy,m};
  };
  function near(x,y) {
    let min=Infinity, result;
    for (const s of segments) {
      const l=Math.max(0,Math.min(s.size,(x-s.x)*s.dx+(y-s.y)*s.dy));
      const px=s.x+l*s.dx, py=s.y+l*s.dy, d2=(x-px)**2+(y-py)**2;
      if (d2<min) {
        min=d2;
        result={x:px,y:py,m:s.m+l,dx:s.dx,dy:s.dy};
      }
    }
    result.offset=Math.sqrt(min);
    return result;
  }
  function next(m,direction) {
    if(direction>0) return stops.find(s=>s.m>m+2)||stops.at(-1);
    return stops.findLast(s=>s.m<m-2)||stops[0];
  }
  function district(m) {
    if(m<36) return '上板橋駅 南口';
    if(m<stops[1].m+8) return '線路沿いの商店街';
    if(m<stops[2].m-5) return '踏切からの路地';
    if(m<stops[4].m-20) return '上板橋第四小学校沿い';
    if(m<shopTurn+12) return '川越街道';
    if(m<length-18) return '東新町の住宅街';
    return 'J北学園 正門';
  }
  // Preserve the surveyed centre line, but turn shoulders gradually. A hard
  // 90-degree change in a segment normal used to move a walker 5.7 m at once.
  // Eight metres on each side still separates the two turns by the school.
  function heading(m) {
    const a=at(m-8),b=at(m+8),x=b.x-a.x,y=b.y-a.y,len=Math.hypot(x,y);
    return {x:x/len,y:y/len};
  }
  function position(p) {
    const a=at(p.m),t=heading(a.m);
    return {x:a.x-p.side*t.y,y:a.y+p.side*t.x};
  }
  function goal(x,y) {
    const a=near(x,y);
    let m=a.m,point=a,t=heading(m);
    // On a bend the closest centre-line point is not necessarily the foot of
    // the smoothed normal. Invert the same layout for taps and knockback.
    const along=()=>t.x*(x-point.x)+t.y*(y-point.y);
    if(a.offset<4.001&&Math.abs(along())>1e-8){
      let lo=Math.max(0,m-8),hi=Math.min(length,m+8);
      for(let i=0;i<32;i++){
        m=(lo+hi)*.5;point=at(m);t=heading(m);
        const d=along();
        if(Math.abs(d)<1e-9)break;
        if(d>0)lo=m;
        else hi=m;
      }
    }
    const side=(y-point.y)*t.x-(x-point.x)*t.y;
    return {m,side:Math.max(-4,Math.min(4,side))};
  }
  function walk(p,input,dist) {
    if(input.goal) {
      const g=input.goal;
      const delta=g.m-p.m, slide=g.side-p.side;
      const size=Math.hypot(delta,slide);
      const fraction=size===0?1:Math.min(1,dist/size);
      p.m=fraction===1?g.m:p.m+delta*fraction;
      p.side=fraction===1?g.side:p.side+slide*fraction;
      return;
    }
    const {x,y}=input;
    // At a bend either adjoining street can be reached with a single key.
    const forward=a=>x*a.dx+y*a.dy;
    const here=at(p.m), ahead=at(p.m+1.25), behind=at(p.m-1.25);
    let a=here;
    if(forward(ahead)>.72 && forward(ahead)>forward(a)+.35) a=ahead;
    if(forward(behind)<-.72 && forward(behind)<forward(a)-.35) a=behind;
    p.m=Math.max(0,Math.min(length,p.m+dist*forward(a)));
    const slide=y*a.dx-x*a.dy;
    p.side=Math.max(-4,Math.min(4,p.side+dist*slide));
  }
  globalThis.JohokuRoute={length,points,sideStreets,segments,at,near,stops,shops,shopTurn,next,district,position,goal,walk,
    streetY,fromSurvey,survey};
})();
