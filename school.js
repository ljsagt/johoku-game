// Story flags and inventory are serializable so closing a tab cannot consume a rare event twice.
(() => {
  // In the browser index.html has already loaded the route. The save API loads this file directly.
  if(!globalThis.JohokuRoute&&typeof require==='function')require('./route.js');
  const R=globalThis.JohokuRoute;
  const titles=['見学だけでもＯＫ','静座中に、声がでかい','模試より難しい一行','三組ぶんの「なんで？」','白い悪魔を止めろ','最後の自主練'];
  const grade=['中１','中２','中３','高１','高２','高３'];
  const stages=[
    [
      {kind:'classroom',name:'見学者名簿を取り返す',label:'中1A組',room:'中1A組',
        line:'隣の席の小川「ラグビー部の見学、お前の名前も書いといたぞ！」\n体育教師・仮入部主任「見学者は全員入部！　今日から居残りだ！」',drop:'shield'}
    ],
    [
      {kind:'pool',name:'プールの永久補習を消す',label:'共通棟・温水プール',line:'小川の後ろで委員長が白状した。「鳴ったの、俺のだ」。連帯責任で全員の予定表に「永久補習」。\n点検主任「点検の前に、前回の点検をしたか点検する！」\n視線の外で札を３枚回収し、掲示板の命令を消そう。人への攻撃はできない。',drop:'watch'},
      {kind:'dojo',name:'怒号の顧問と静座対決',label:'武道館・柔道場',line:'「静かにしろおおお！」 声が壁を一周して戻り、二度叱られた。床の輪を避けて、居残り命令を止めろ。',drop:'slipper'}
    ],
    [
      {kind:'classroom',name:'手紙を開かずに返す',label:'中3F組　選抜クラス',room:'中3F組',line:'中３の春。ヨウスケの机に模試の答案とデートの誘い文句が山積みだ。「みんなで行こう」ばかり。代筆屋の回覧を止めて手紙を取り返せ。',drop:'answer'},
      {kind:'soccer',name:'十頁大将の漢字地獄',label:'校庭・サッカー部',line:'体育教師「一字間違えたら同じ字を十ページ！ 整列！ 右向け右！」 サッカー部顧問の号令は絶対だ。ヨウスケ「先生、命令書の『漢字』が『幹事』なんですが」',drop:'ruler'}
    ],
    [
      {kind:'relay',name:'全員アンカーの体育祭',label:'校庭・クラブ対抗リレー',line:'高入生３クラスが加わり９クラスに。ゾノ「自主練なのに出欠とるの？」\n教室の手書きのスポーツ大会掲示には「６人×２組」。誰かが赤字で「計10名」と足した。ヨウスケ「２人どこ行った？」\nそのゾノが４部を率いて走ってくる。赤い帯が出たら横に避けよう。',drop:'stamp'},
      {kind:'festival',name:'自動改札の中に、友達がいる',label:'一度きりの城北祭',line:'男子校に他校からお客さんが来る日。今日は武器をしまって、少しだけ遠回りしよう。'}
    ],
    [
      {kind:'classroom',name:'誤字を守れ',label:'高2C組',room:'高2C組',line:'正門の白い車の主は、ラグビー部顧問の体育教師。あだ名は「肉」。今日も赤いチョークで「パジェロ、糖結注意」と書いた。ヨウスケ「絶対に直すな」 校正委員長の赤ペン隊からこの一文字を守れ。',drop:'eraser'},
      {kind:'sugar',name:'角砂糖の魔法',label:'高2C組　黒板',room:'高2C組',line:'体育科が書いた言葉は、誤字まで現実になる。'}
    ],
    [
      {kind:'physics',name:'ハッタリ先生の特別授業',label:'高3I組　選抜クラス',room:'高3I組',line:'高校棟５階。中１のときに鏡を持ってきた先生が、放課後に特別授業を開く。'},
      {kind:'turf',name:'肉の無限点呼',label:'土のグラウンド',line:'得点板の「自主練は全員参加」に、ラグビー部顧問の体育教師が書き足した。「卒業生も含む」\n肉「17＋6は21だ！」\nヨウスケが高１のスポーツ大会のメモを開く。「また２人だ。先生、23人です。どこに置いてきたんですか」\n肉「じゃあ15人で２人組を８組！ 余った１人は笛！」'}
    ]
  ];
  const gear={
    shield:['学級日誌「特になし」','最初の一撃を帳消しにする。','日直２名は保健室。本日も異常なし。'],
    watch:['校長の「手短に」','敵の動きが遅くなる。','「最後にもう一点」が５回続いた。'],
    slipper:['保護者会のスリッパ','怒号のダメージを半減。','履いた瞬間「おい」が「ご子息」に変わる。'],
    answer:['模範解答「以下略」','パチンコの跳弾が２回増える。','そこが分からないから見たのに。'],
    ruler:['ダブルスタンダード定規','射程が40％伸びる。','生徒側は15センチ、教師側は60センチ。同じ基準です。'],
    stamp:['学年主任の決裁印','攻撃の威力が25％上がる。','誰も読んでないが、全員押した。'],
    eraser:['伝統の黒板消し','扉の落下攻撃が２倍。','先生が入ると、授業内容がすべて白紙になる。'],
    box:['早弁の達人の弁当箱','一口で体力全回復。','唯一の欠点は昼に何も残っていないこと。'],
    disk:['定時下校ディスク','体育教師の最初の号令を一度だけ取り消す。','空き容量は１時間目から６時間目まで。']
  };
  const proof={poster:'全員参加の掲示',witness:'部員の証言',pages:'一字十ページの指示書'};
  // [the enchanted command, the contradiction, a plausible distraction].
  const orders={
    recruit:[
      ['見学は自由だ。見学しない者は欠席だ！','来ない自由はどこに？','欠席届は何色ですか？'],
      ['名前だけ書け。背番号は空欄にするな！','背番号も書くなら「名前だけ」じゃないですよね？','一番大きい番号でお願いします'],
      ['帰宅部は帰宅の練習のため居残れ！','今から帰るのが練習です','部室を貸してください']
    ],
    dojo:[
      ['絶対に声を出すな！　聞こえたら返事！','返事も声です','腹から声を出します'],
      ['静座は５分。終わるまで時計を止めろ！','止めたら５分たちません','秒針がうるさいです'],
      ['一番うるさい者は廊下へ！　聞いてるかあああ！','先生、廊下はあちらです','窓を閉めてきます']
    ],
    soccer:[
      ['「幹事」を一字間違えたら十ページ！','先生、正しくは「漢字」です','幹事は誰がやりますか？'],
      ['右向け右を４回！　なんで俺を見てる！','一周したので正面です','前の人が速すぎます'],
      ['この十ページ、１枚の紙に両面で書け！','両面でも２ページです','字を小さくします']
    ],
    turf:[
      ['自主練に出なかった者は全員補習！','それだと自主じゃない','補習の集合は何時ですか？'],
      ['２年が17人、１年が６人。17＋6は21だ！','23人です。２人どこに置いてきたんですか？','21人です。先生も入れて22人！'],
      ['15人で２人組を８組。余った１人は笛を持て！','８組と１人で17人です','笛を２本用意します']
    ],
    practice:[
      ['廊下は歩け！　走って注意しに行け！','先生、今どこを走ってます？','上履きに履き替えます'],
      ['全員が一番で並べ！','先頭は一人です','背の順にしますか？'],
      ['この教室に誰もいないことを、全員で確認しろ！','確認しに来た全員がいます','名簿を持ってきます']
    ]
  };
  const snacks=[
    {name:'きなこ棒',price:10,hp:12,line:'小川「当たりだ！」　もう一本もらって、帰る理由が一つ減った。'},
    {name:'ソースせんべい',price:30,hp:25,line:'ヨウスケ「ソースが足りない。１枚目の判断ミスが最後まで響く。入試と一緒だ」'},
    {name:'袋入りのポテト',price:50,hp:40,line:'背後で袋が鳴った。振り返ると、全員が「一枚だけ」と言っている。'},
    {name:'棒アイス',price:60,hp:45,line:'「ここ、半分に割れるぞ」　大きいほうをくれた。明日は俺がおごろう。'}
  ];
  const styles={
    standard:{name:'標準の学ラン',risk:0,favor:0},
    shirt:{name:'指定外のシャツ',risk:.15,strict:.70,favor:1},
    knit:{name:'指定外のセーター',risk:.27,strict:.90,favor:2},
    crestShirt:{name:'校章入りシャツ',risk:0,favor:0},
    schoolKnit:{name:'指定セーター',risk:0,favor:0}
  };
  // Food tickets, clothing and drink machines have separate inventories.
  const goods={
    counter:[
      {id:'crestShirt',name:styles.crestShirt.name,price:80,desc:'左胸に校章。身支度で選べる'},
      {id:'schoolKnit',name:styles.schoolKnit.name,price:120,desc:'紺のＶネック。身支度で選べる'},
      {id:'judoGi',name:'柔道着',price:140,desc:'稽古で自動着用。投げの被害を半減'},
      {id:'kendoGi',name:'剣道着',price:140,desc:'稽古で自動着用。面の被害を半減'}
    ],
    canteen:[
      {id:'bento',name:'城北弁当',price:120,food:1},
      {id:'double',name:'母の二段弁当',price:200,food:2},
      {id:'lunch',name:'なんでもランチ',price:90}
    ],
    vending:[
      {id:'tea',name:'缶のお茶',price:50,hp:15},
      {id:'sportsDrink',name:'スポーツドリンク',price:90,hp:40}
    ],
    lawson:[
      {id:'milk',name:'紙パックの牛乳',price:80,hp:30},
      {id:'rice',name:'おにぎり弁当',price:150,food:1}
    ]
  };
  function canBuy(p,place,item){
    return !!item&&p.money>=item.price&&(place==='counter'?!p.clothes.includes(item.id):!!item.food||p.hp<p.maxHp);
  }
  function buy(p,place,id,random=Math.random){
    const item=goods[place]?.find(g=>g.id===id);
    if(!canBuy(p,place,item))return false;
    p.money-=item.price;
    if(place==='counter')p.clothes.push(id);
    else if(item.food)p.bento+=item.food;
    else p.hp=Math.min(p.maxHp,p.hp+(item.hp||20+Math.floor(random()*31)));
    return true;
  }
  const wearable=(p,id)=>typeof id==='string'&&Object.hasOwn(styles,id)&&(['standard','knit','shirt'].includes(id)||p.clothes.includes(id));
  const martial={
    judo:{name:'柔道部',label:'武道館・柔道場',hint:'一本背負い。赤い円を見たら、つかまれる前に外へ。',quote:'「受け身、上手いな」「卒業まで、理不尽を受け流す予定です」'},
    kendo:{name:'剣道部',label:'武道館・剣道場',hint:'踏み込み面。細長い赤い帯の横に出て、振り向く前に反撃しよう。',quote:'「返事は腹から！」「帰ります！」「いい声だ。もう一本！」'},
    shorinji:{name:'少林寺拳法部',label:'高校棟３階　高2D組',hint:'二段の連撃。最初の赤い円を出た後、二の手が来る。足を止めるな。',quote:'「一人じゃ組演武にならないだろ。次はそっち側に立つ」'}
  };
  // Some teams share a combat effect but retain their own name in the alliance menu.
  const allies={track:['陸上部','バスケ部'],soccer:['サッカー部','バドミントン部','テニス部'],
    hand:['ハンドボール部'],rugby:['ラグビー部','アメフト部'],study:['選抜クラス']};
  for(const [id,team] of Object.entries(martial))allies[id]=[team.name];
  function signClub(p,id){
    if(!Object.hasOwn(martial,id)||p.sparred.includes(id))return false;
    p.sparred.push(id);p.money+=50;
    p.club=id;p.ally=martial[id].name;
    return true;
  }
  // The two rows represent middle and high school. A switch affects its own
  // screen and its vertical and horizontal neighbours.
  function flipScreens(state,index){
    return state ^ [0b001011,0b010111,0b100110,0b011001,0b111010,0b110100][index];
  }
  const favor=p=>styles[p.outfit||'standard'].favor;
  const skills=[['着実','被ダメージを８％軽減'],['勤勉','投げる技の威力＋10％'],['自主','移動速度＋５％']];
  const nextStage=p=>stages[p.year-1][p.stage]||null;
  const melee=['wipe','ruler','broom','bag'],weapons=['chalk','sling',...melee];
  function arm(p,id) {
    if(!weapons.includes(id))return false;
    if(!p.weapons.includes(id))p.weapons.push(id);
    if(id==='chalk')p.chalk=12;
    if(melee.includes(id))p.melee=id;
    return true;
  }
  function pupilName(text) {
    if(typeof text!=='string'||/[<>]/.test(text))return '';
    const name=text.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g,'').trim().replace(/\s+/g,' ');
    return Array.from(name).length<=10?name:'';
  }
  // Previous saves used Japanese numerals for grade and homeroom.
  function homeroom(label){
    if(typeof label!=='string')return '';
    const room=label.replace(/^([中高])([一二三])・([一二三四五六七八九])組$/,
      (_,wing,grade,room)=>wing+('一二三'.indexOf(grade)+1)+'ABCDEFGHI'['一二三四五六七八九'.indexOf(room)]+'組');
    return /^(中[123][A-F]|高[123][A-I])組$/.test(room)?room:'';
  }
  const count=n=>Number.isSafeInteger(n)&&n>=0;
  const ids=(values,allowed)=>Array.isArray(values)?[...new Set(values.filter(id=>allowed.includes(id)))]:[];
  const position=v=>Number.isFinite(v?.x)&&Number.isFinite(v?.y);
  function restore(data) {
    if(data?.version!==1||!Number.isInteger(data.year)||!stages[data.year-1]||
      !Number.isInteger(data.stage)||data.stage<0||data.stage>stages[data.year-1].length||
      !['road','campus','walk','corridor','sweets','north','nurse','graduation','ending'].includes(data.place)||
      !['owned','evidence','ability','practiced'].every(k=>Array.isArray(data[k]))||
      !['hp','maxHp','level','money'].every(k=>count(data[k]))||!data.maxHp||!data.level||
      !Number.isFinite(data.m)||!Number.isFinite(data.side))return null;
    // Both local and synced saves are untrusted. Copy only game fields, never raw display HTML.
    const p=profile();
    p.name=pupilName(data.name);p.place=data.place;
    for(const key of ['year','stage','hp','maxHp','level','money','points','bento','trip','day','baldDays',
      'psyWins','scolded','shaves','won','encounters','arcadeBest','treats','snackYear','suspensions','summons']){
      if(count(data[key]))p[key]=data[key];
    }
    p.hp=Math.min(p.hp,p.maxHp);
    if(count(data.bad))p.bad=Math.min(100,data.bad);
    for(const key of ['styleYear','sampleYear','summonYear']){
      if(count(data[key])&&data[key]<=p.year)p[key]=data[key];
    }
    for(const key of ['bald','tidy','lawUsed','arcadeWin','firstAid','motherDue'])p[key]=data[key]===true;
    if(['held','hidden'].includes(data.phone))p.phone=data.phone;
    if(['friends','caught','stars'].includes(data.festival))p.festival=data.festival;
    if(data.direction===-1)p.direction=-1;
    if(count(data.shopStop))p.shopStop=data.shopStop;
    p.m=Math.max(0,Math.min(R.length,data.m));
    p.side=Math.max(-4,Math.min(4,data.side));
    p.threat=Number.isFinite(data.threat)&&data.threat>=0&&data.threat<=R.length?data.threat:null;
    if(position(data.outside))p.outside={x:data.outside.x,y:data.outside.y};
    const label=homeroom(data.hall?.label);
    if(label&&position(data.hall))p.hall={label,x:data.hall.x,y:data.hall.y};
    else if(label&&data.hall.x===undefined&&data.hall.y===undefined)p.hall={label};
    p.practiced=[...new Set(data.practiced.map(homeroom).filter(Boolean))];
    p.sparred=ids(data.sparred,Object.keys(martial));
    p.clothes=ids(data.clothes,goods.counter.map(g=>g.id));
    if(wearable(p,data.outfit))p.outfit=data.outfit;
    p.evidence=ids(data.evidence,Object.keys(proof));
    p.owned=ids(data.owned,Object.keys(gear));
    if(p.owned.includes(data.equipped))p.equipped=data.equipped;
    p.ability=skills.map((_,i)=>count(data.ability[i])?data.ability[i]:0);
    p.club=Object.keys(allies).find(id=>allies[id].includes(data.ally))||
      (typeof data.club==='string'&&Object.hasOwn(allies,data.club)?data.club:'');
    if(p.club)p.ally=allies[p.club].includes(data.ally)?data.ally:allies[p.club][0];
    // Absence means a pre-confiscation save. An empty list means the pupil lost all weapons.
    if(data.weapons!==undefined)p.weapons=ids(data.weapons,weapons);
    if(melee.includes(data.melee))p.melee=data.melee;
    if([1,2,3].includes(data.weapon)&&p.weapons.includes(['','chalk','sling',p.melee][data.weapon]))p.weapon=data.weapon;
    p.chalk=p.weapons.includes('chalk')&&count(data.chalk)?Math.min(12,data.chalk):0;
    const bag=data.bag;
    if(count(bag?.food)&&['classroom','pool','dojo','soccer','relay','turf'].includes(bag.kind)){
      p.bag={food:bag.food,kind:bag.kind,label:homeroom(bag.label)};
      if(bag.confiscated===true)p.bag.confiscated=true;
    }else if(p.place==='nurse')return null;
    // The old sixth year went straight to the field. Keep its result and retries.
    if(p.year===6){
      if(p.place==='graduation'||p.place==='ending')p.stage=stages[5].length;
      else if(p.bag?.kind==='turf')p.stage=1;
    }
    return p;
  }
  function profile() {
    return {
      version:1,name:'',year:1,stage:0,place:'road',direction:1,m:0,side:0,trip:0,
      hp:100,maxHp:100,money:500,weapon:0,melee:'wipe',weapons:[...weapons],chalk:12,bento:3,level:1,points:0,
      ability:[0,0,0],bald:false,baldDays:0,day:1,phone:'visible',tidy:false,outfit:'standard',
      bad:0,suspensions:0,summons:0,motherDue:false,styleYear:0,sampleYear:0,summonYear:0,
      evidence:[],lawUsed:false,owned:[],equipped:'',bag:null,psyWins:0,
      scolded:0,shaves:0,won:0,encounters:0,festival:'',arcadeBest:0,arcadeWin:false,
      treats:0,shopStop:-1,snackYear:0,firstAid:false,club:'',ally:'',practiced:[],clothes:[],sparred:[]
    };
  }
  function fresh() {
    const p=profile();
    rollEvent(p);
    return p;
  }
  function rollEvent(p,rng=Math.random) {
    // One roll per leg. A randomly chosen part of the fictional walk, not a real danger zone.
    p.threat=rng()<.28?Math.round(146+rng()*(R.length-270)):null;
    if(p.threat!=null&&Math.abs(p.threat-R.shopTurn)<52)p.threat-=106;
  }
  function travel(p,input,metres) {
    const old=p.m;
    R.walk(p,input,metres);
    const crossed=m=>m!=null&&(m-old)*(m-p.m)<=0;
    const store=p.shopStop!==p.trip && crossed(R.shopTurn);
    if(crossed(p.threat)&&(!store||Math.abs(p.threat-old)<Math.abs(R.shopTurn-old))) {
      p.m=p.threat;return 'rival';
    }
    if(store){p.m=R.shopTurn;return 'sweets';}
    if(p.direction>0 && p.m===R.length)return 'gate';
    if(p.direction<0 && p.m===0)return 'station';
    return '';
  }
  function snack(p,id) {
    const item=snacks[id];
    if(!item||p.money<item.price)return false;
    p.money-=item.price;p.treats++;
    if(p.snackYear!==p.year){p.maxHp+=5;p.snackYear=p.year;}
    p.hp=Math.min(p.maxHp,p.hp+item.hp);
    return true;
  }
  function evidence(p,id) {
    if(p.evidence.includes(id))return false;
    p.evidence.push(id);return true;
  }
  function prepare(p,outfit='standard') {
    p.tidy=true;p.outfit=wearable(p,outfit)?outfit:'standard';
    if(p.phone==='visible')p.phone='hidden';
  }
  function avoid(p,choice) {
    if(p.threat==null)return;
    p.threat=null;p.encounters++;
    if(choice==='pay') p.money=Math.max(0,p.money-100);
    if(choice==='help') evidence(p,'witness');
  }
  function risk(p,outfit=p.outfit) {
    if(!['shirt','knit'].includes(outfit))return 0;
    const {risk,strict}=styles[outfit];
    return (risk*(100-p.bad)+strict*p.bad)/100;
  }
  function inspect(p,rng=Math.random) {
    const caught=rng()<risk(p);
    const phone=p.phone==='visible',scolded=phone||!p.tidy||caught;
    if (scolded) p.scolded++;
    if (phone) p.phone='held';
    p.m=R.length;p.side=0;p.place='walk';p.tidy=true;
    delete p.outside;delete p.hall;
    evidence(p,'poster');
    return {scolded,phone,caught};
  }
  function begin(p,kind) {
    if(kind==='soccer')evidence(p,'pages');
  }
  function canCall(p,pe) {
    return !!pe&&!p.lawUsed&&Object.keys(proof).every(id=>p.evidence.includes(id));
  }
  function call(p,fight) {
    if(!canCall(p,fight.canLawyer)||!fight.act('lawyer'))return false;
    p.lawUsed=true;return true;
  }
  function award(p,key) {
    if(!gear[key])return '';
    if(p.owned.includes(key)){p.money+=50;return '重複品を売店で下取り ＋50円';}
    p.owned.push(key);
    if(!p.equipped)p.equipped=key;
    return gear[key][0];
  }
  function win(p,kind) {
    const s=nextStage(p);
    if(!s||s.kind!==kind)return '';
    p.stage++;p.place='campus';
    if(kind==='physics')return '';
    if(kind==='pool')evidence(p,'witness');
    const item=award(p,s.drop);
    p.won++;p.money+=100;
    if(kind!=='festival'&&kind!=='sugar'){p.level++;p.points++;}
    if(kind==='turf')p.place='graduation';
    return item;
  }
  function advanceDay(p) {
    p.day++;
    if(p.baldDays>0)p.baldDays--;
    p.bald=p.baldDays>0;
  }
  function suspend(p) {
    p.suspensions++;
    for(let i=0;i<3;i++)advanceDay(p);
  }
  function meetMother(p) {
    if(!p.motherDue)return false;
    p.motherDue=false;advanceDay(p);
    return true;
  }
  // Record the action when it is committed, never on opening a menu or loading a save.
  function mischief(p,source,rng=Math.random) {
    const result={used:false,gain:0,caught:false,summoned:false,healed:0};
    let points;
    if(source==='style'&&favor(p)>0&&p.styleYear!==p.year){
      p.styleYear=p.year;points=8;
    }else if(source==='date')points=12;
    else if(source==='arcade')points=5;
    else if(source==='sample'&&p.sampleYear!==p.year){
      p.sampleYear=p.year;points=20;p.bento++;
      result.healed=Math.min(30,p.maxHp-p.hp);p.hp+=result.healed;
    }else return result;
    result.used=true;
    result.gain=Math.min(points,100-p.bad);p.bad+=result.gain;
    if(source==='sample'&&rng()<(10+.7*p.bad)/100){
      result.caught=true;suspend(p);
    }
    if(p.bad>=70&&!p.motherDue&&p.summonYear!==p.year&&(p.bad===100||rng()<(p.bad-60)/40)){
      result.summoned=true;p.motherDue=true;p.summons++;p.summonYear=p.year;
    }
    return result;
  }
  function lose(p,kind,practiceLabel,teacher=false) {
    advanceDay(p);p.place='nurse';
    p.bald=true;p.baldDays=3;p.shaves++;
    p.money-=Math.ceil(p.money*.1);
    p.bag={food:p.bento+(p.bag?.food||0),kind,label:practiceLabel||''};
    if(teacher===true){p.bag.confiscated=true;p.weapons=[];p.weapon=0;p.melee='wipe';}
    p.hp=p.maxHp;p.bento=0;p.chalk=p.weapons.includes('chalk')?12:0;
  }
  function recover(p) {
    if(!p.bag) return;
    p.bento+=p.bag.food;p.bag=null;
  }
  function homeward(p) {
    p.place='road';p.m=R.length;p.side=0;p.direction=-1;p.trip++;
    delete p.outside;delete p.hall;
    p.phone='hidden';rollEvent(p);
  }
  function nextYear(p) {
    if(p.direction!==-1||p.year===6||nextStage(p))return;
    p.year++;p.stage=0;p.place='road';p.m=0;p.side=0;p.direction=1;p.trip++;
    p.tidy=false;p.phone='visible';p.hp=p.maxHp;p.chalk=p.weapons.includes('chalk')?12:0;
    p.bento=Math.max(p.bento,3);p.money+=150;p.firstAid=false;
    p.baldDays=0;advanceDay(p);rollEvent(p);
  }
  function allocate(p,id) {
    if(p.points>0 && id>=0 && id<3){p.points--;p.ability[id]++;}
  }
  globalThis.JohokuSchool={fresh,restore,arm,pupilName,grade,titles,stages,gear,proof,orders,styles,wearable,favor,goods,canBuy,buy,skills,snack,snacks,evidence,prepare,inspect,risk,mischief,meetMother,suspend,avoid,rollEvent,travel,
    begin,canCall,call,win,lose,award,recover,homeward,nextYear,nextStage,allocate,martial,signClub,flipScreens};
})();
