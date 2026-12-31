// J北祭パンフレットの組名と教室順に合わせ、1999年入学時の中学６学級を配置する。
// 上が南門。徒歩移動の座標から描く閲覧専用の校内図。
(() => {
  'use strict';

  const grades = ['', '中1', '中2', '中3', '高1', '高2', '高3'];
  const advanced = [0, 0, 0, 6, 6, 9, 9];
  const label = (year, n) => grades[year] + 'ABCDEFGHI'[n - 1] + '組';
  const tag = (year, n) => advanced[year] === n ? '選抜クラス' : year === 4 && n >= 7 ? '高入生' : '普通教室';
  // Coordinates follow the supplied festival overview (south at the top).
  // The navigation map and the outdoor walk share footprints and gates.
  // The separate court is by the archery range, one step below the paved
  // approach. Keep the planting wall and court off the common-wing doorway.
  const sideCourt=[136,410,56,32,-.17];
  const site = {
    outline: [[12,53],[434,53],[434,556],[255,556],[154,484],[12,444]],
    gates: [[76,54,'南門'],[432,205,'西門'],[304,554,'正門']],
    office: [[222,456],[271,494],[249,526],[200,491]],
    ground: {x:159,y:66,w:261,h:168},
    atrium: {x:239,y:239,w:54,h:30},
    steps: {x:250,y:220,w:32,h:19},
    courts: {
      soccer: {x:178,y:81,w:100,h:95},
      rugby: {x:286,y:81,w:116,h:95},
      handball: {x:221,y:182,w:90,h:38}
    },
    buildings: {
      budo: {x:27,y:66,w:38,h:138},
      junior: {x:39,y:257,w:83,h:113},
      common: {x:151,y:239,w:88,h:152},
      arts: {x:239,y:269,w:54,h:88},
      senior: {x:293,y:239,w:126,h:154},
      hall: {x:341,y:416,w:65,h:116},
      archery: {x:106,y:391,w:26,h:76}
    },
    bridges: [[122,295,29,32],[367,393,26,23]],
    // The 2007 aerial photograph has a pair of blue basketball courts to
    // the south of the two tennis courts. The gate opens towards football.
    basketball: {x:82,y:70,w:70,h:56,opening:10},
    sideCourt,
    tennis: [[82,131,35,70],[117,131,35,70],sideCourt]
  };
  // Only the numbers denote unique classes. The named neighbours are duplicates on shared floors.
  const cell = (n, col, y, h) => ({ x: 474 + col * 92, y, w: 85, h, n });
  const row = (y, h, ...numbers) => numbers.map((n, i) => cell(n, i, y, h));
  const column = (col, y, h, ...numbers) => numbers.map((n, i) => cell(n, col, y + i * (h + 4), h));
  const neighbours = (year, ...numbers) => numbers.map(n => label(year,n));
  function middle(year) {
    const first = n => year === 1 ? n : label(1,n);
    const second = n => year === 2 ? n : label(2,n);
    return [
      ...row(167, 61, second(3), second(2), second(1), '別室', first(6)),
      ...row(312, 61, first(5), first(4), first(3), first(2), first(1)),
      ...row(438, 61, '別室', second(6), second(5), second(4))
    ];
  }
  const plans = [
    null,
    middle(1),
    middle(2),
    [...row(151, 61, '別室', 6, 5, 4, 3), ...column(4, 234, 53, 2, 1, '数学科ゼミ')],
    [...row(151, 61, label(5,1), 9, 8, 7, 6), ...column(4, 234, 53, 5, 4, 3, 2, 1),
      ...column(0, 234, 53, ...neighbours(5,2,3,4))],
    [...row(144, 44, 1, ...neighbours(4,9,8,7,6)), ...column(0, 192, 44, 2, 3, 4),
      ...column(4, 192, 25, ...neighbours(4,5,4,3,2,1)).map(room => ({...room, x:858, w:69})),
      ...row(361, 44, 7, 8, 9, ...neighbours(6,1,2)), ...column(0, 412, 46, 6, 5),
      ...column(4, 409, 20, ...neighbours(6,3,4,5,6,7))],
    [...row(144, 44, ...neighbours(5,7,8,9), 1, 2), ...column(4, 192, 43, 3, 4, 5, 6, 7),
      ...column(0, 192, 44, ...neighbours(5,6,5)), ...column(4, 437, 44, 8, 9)]
  ];
  // Read only the numbered home rooms from the existing plan, once per room.
  // The other grey names on that plan point to the same doors on shared floors.
  const classrooms = plans.flatMap((plan,year) => (plan || []).filter(r => typeof r.n==='number').map(r => ({
    ...r, year, label:label(year,r.n), tag:tag(year,r.n), wing:year<3?'junior':'senior',
    floor: year<3 ? (r.y<300?2:3) : year<5 ? year-1 : year===5 ? (r.y<350?3:4) : (r.y<430?4:5)
  })));

  // This layer only describes the world. Navigation belongs to the walking
  // controls; a tap on a line, room, flag or marker has no travel behaviour.
  function diagram({wing='',floor=1,actor,hall,target,objective,practiced=[]}={}){
    const H=JohokuHall;
    let geometry='',labels='',here,flag;
    const text=(x,y,s,size=16,kind='')=>{
      labels+=`<text x="${x}" y="${y}" font-size="${size}" class="${kind}">${s}</text>`;
    };
    function path(d,kind=''){
      geometry+=`<path class="${kind}" d="${d}"/>`;
    }
    function rect({x,y,w,h},kind=''){
      geometry+=`<rect class="${kind}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
    }
    const ring=points=>'M'+points.map(p=>p.join(',')).join('L')+'Z';
    const outline=({x,y,w,h})=>`M${x} ${y}h${w}v${h}h-${w}Z`;
    if(!wing){
      // A slightly oblique view keeps the same left and right as the walk.
      const project=(x,y)=>[x-.177*y+114,.13*x+.857*y-41];
      const name=(x,y,s,size,type)=>text(...project(x,y),s,size,type);
      const {buildings:b,ground,courts,basketball,steps}=site;
      geometry='<g transform="matrix(1 .13 -.177 .857 114 -41)">';
      path(ring(site.outline),'boundary');
      for(const [x,y,w,h] of site.bridges)rect({x,y,w,h},'lane');
      path('M304 540V405H73M209 405V391M265 405V447L236 443M323 458H341M138 380V219H47M139 219H225M279 219H400','trail');
      rect(ground,'pitch');
      for(const [id,c] of Object.entries(courts)){
        const {x,y,w,h}=c;
        rect(c,'lines');
        path(`M${x+w/2} ${y}v${h}`,'lines');
        for(const dx of [x,x+w])rect({x:dx-3,y:y+h/2-6,w:6,h:12},'lines');
        if(id==='soccer')geometry+=`<circle cx="${x+w/2}" cy="${y+h/2}" r="12" class="lines"/>`;
        name(x+w/2,y+h/2,{soccer:'サッカー',rugby:'ラグビー',handball:'ハンドボール'}[id],14);
      }
      name(295,70,'土のグラウンド',14,'sub');
      for(const [x,y,w,h] of site.tennis){
        rect({x,y,w,h},'pitch');
        rect({x:x+3,y:y+3,w:w-6,h:h-6},'lines');
        path(w>h?`M${x+w/2} ${y}v${h}`:`M${x} ${y+h/2}h${w}`,'lines');
      }
      const {x,y,w,h,opening}=basketball;
      rect(basketball,'pitch');
      for(const dx of [x,x+w/2]){
        rect({x:dx+2,y:y+4,w:w/2-4,h:h-8},'lines');
        for(const dy of [y+4,y+h-4])
          path(`M${dx+w/4-10} ${dy}a10 10 0 0 ${dy>y+h/2?1:0} 20 0`,'lines');
      }
      path(`M${x+w} ${y+(h-opening)/2}v${opening}`,'gate');
      name(x+w/2,y+h/2,'バスケ',15);
      name(117,166,'テニス',15);
      const [cx,cy,cw,ch]=sideCourt;
      path(`M${cx} ${cy}h${cw}v${ch}`,'');
      name(cx+cw/2,cy+ch/2,'テニス',12,'sub');
      const jr=outline(b.junior)+outline({x:58,y:291,w:39,h:42});
      const hs=outline(b.senior)+outline({x:328,y:280,w:55,h:62});
      for(const d of [jr,hs,outline(b.common),outline(b.arts),outline(b.hall),outline(b.budo),outline(b.archery),ring(site.office)]){
        path(d,'masonry');
      }
      path('M27 124H65M27 145H65M341 422H406M341 526H406M373 418V530M155 256H235M155 370H235','inset');
      name(46,95,'剣道場',15);name(46,174,'柔道場',15);
      name(80,314,'中学棟',18);name(355,310,'高校棟',18);name(194,313,'共通棟',18);
      name(80,335,'中庭',13,'sub');name(355,332,'中庭',13,'sub');
      name(374,475,'講堂',18);name(119,427,'弓道場',14);name(235,492,'管理棟',15);
      rect(site.atrium,'lane');rect(steps,'lane');
      for(let i=1;i<7;i++)path(`M${steps.x} ${steps.y+steps.h*i/7}h${steps.w}`,'lines');
      name(266,255,'吹き抜け',14);name(136,306,'渡り廊下',12,'sub');
      for(const [x,y,title] of site.gates)name(x,title==='正門'?y+8:y,title,16,'gold');
      for(const door of JohokuWalk.fixtures.doors){
        const {x,y}=door;
        path(`M${x-3} ${y}l3 -3 3 3 -3 3Z`,'door');
      }
      geometry+='</g>';
      const pin=id=>JohokuWalk.spots.find(s=>s.id===id);
      const current=hall?pin(hall.anchor.wing):actor,goal=pin(objective);
      if(current)here=project(current.x,current.y);
      if(goal)flag=project(goal.x,goal.y);
      // South is up on the supplied school festival plan.
      geometry+='<g transform="translate(81 418) rotate(12)"><path class="wind" d="M0 27L-5 0L0 -18L5 0Z"/><path class="door" d="M0 27L-5 0H5Z"/><path class="wind" d="M-14 0H14"/></g>';
      text(73,458,'北',15,'gold');
    }else{
      const {doors,layout}=H.passage(H.floor(wing,floor));
      const {left,right,top,bottom,loop}=layout;
      const senior=wing==='senior',common=wing==='common';
      const sx=senior?.086:common?.146:.093,sy=senior?.085:.135;
      const pos=(x,y)=>[280+(x-(left+right)/2)*sx,253+(y-(top+bottom)/2)*sy];
      const [l,t]=pos(left,top),[r,b]=pos(right,bottom);
      const walk=common?`M${l} ${t}H${r}`:`M${l} ${t}H${r}V${b}H${l}${loop?'Z':''}`;
      for(const key of ['wall','hallway','steps'])path(walk,key);
      if(!common){
        const far=senior?139:69;
        rect({x:l+far/2,y:t+63,w:r-l-far,h:b-t-126},'court');
        text(280,(t+b)/2,'中庭',15,'sub');
      }
      const current=hall?.anchor.wing===wing&&hall.anchor.floor===floor;
      for(const d of doors){
        const [x,y]=pos(d.x,d.y);
        const stair=d.link==='stairs',side=d.dx!==0,goal=target===d.label;
        const type=d.tag==='選抜クラス'?'選抜':d.tag==='高入生'?'高入生':'';
        const done=practiced.includes(d.label);
        const width=d.link&&!stair?Math.min(side?92:135,d.label.length*14+12):stair?54:senior?61:66;
        const height=type||done?45:stair?32:40;
        // Door hinges are 3.35 m off centre. The marker sits on the walkable
        // strip; the room rectangle extends out beyond the doorway.
        const offset=d.link?0:H.scale*3.35;
        // Push the corner stair labels outwards to clear the first and last rooms.
        const corner=senior&&stair&&!side?(d.x===left?-10:10):0;
        // Keep the staffroom door directly opposite the infirmary side.
        // Its long label extends to the left of the B stair.
        const cx=x+d.dx*(width/2+11)-d.dy*offset*sx+corner-(d.link==='office'?width/2-12:0);
        const cy=y+d.dy*(height/2+10)+d.dx*offset*sy;
        path(`M${x} ${y}L${x+d.dx*13} ${y+d.dy*13}`,'jamb');
        rect({x:cx-width/2,y:cy-height/2,w:width,h:height},goal?'marked':stair?'stair':d.link?'facility':'room');
        text(cx,cy-(type||done?7:0),d.label,Math.min(stair?14:16,(width-5)/(d.label.length-.68)),stair?'gold':goal?'red':'');
        if(type)text(cx-(done?6:0),cy+11,type,12,'gold');
        if(done)text(cx+(type?20:0),cy+11,'済',12,'sub');
        if(goal){const pin=H.inset(d);flag=pos(pin.x,pin.y);}
      }
      if(current)here=pos(hall.actor.x,hall.actor.y);
    }
    const mark=([x,y],name,icon)=>`<g class="${name}" transform="translate(${x} ${y})">${icon}</g>`;
    const objectiveMark=flag?mark(flag,'objective','<path d="M0 0V-32L21 -26L0 -18Z"/>'):'';
    const player=here?mark(here,'here','<circle r="12"/><path d="M0 -8L7 0L0 8L-7 0Z"/>'):'';
    const title=wing?H.wingName(wing)+floor+'階':'J北学園　全体図';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 510" role="img" aria-label="${title}">${geometry}${labels}${objectiveMark}${player}</svg>`;
  }
  globalThis.JohokuCampus={diagram,site,label,tag,classrooms};
})();
