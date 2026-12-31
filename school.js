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
        line:'隣の席の小川「ラグビー部の見学、お前の名前も書いといたぞ！」\n体育教師・ニノキン「見学者は全員入部！　今日から居残りだ！」',drop:'shield'}
    ],
    [
      {kind:'pool',name:'プールの永久補習を消す',label:'共通棟・温水プール',line:'小川の後ろで委員長が白状した。「鳴ったの、俺のだ」。連帯責任で全員の予定表に「永久補習」。\n点検主任「点検の前に、前回の点検をしたか点検する！」\n視線の外で札を３枚回収し、掲示板の命令を消そう。人への攻撃はできない。',drop:'watch'},
      {kind:'dojo',name:'柔道部顧問の一本勝負',label:'柔道場',line:'柔道部顧問「俺は柔道が大好きだ！　畳に上がったな？　一本背負い！」　俺「まだ片足です！」',drop:'slipper'}
    ],
    [
      {kind:'classroom',name:'手紙を開かずに返す',label:'中3F組　選抜クラス',room:'中3F組',line:'中３の春。選抜クラスの眼鏡の同級生、ヨウスケの机に模試の答案とデートの誘い文句が山積みだ。「みんなで行こう」ばかり。代筆屋の回覧を止めて手紙を取り返せ。',drop:'answer'},
      {kind:'soccer',name:'ハルヲの漢字地獄',label:'校庭・サッカー部',line:'サッカー部顧問・ハルヲ「一字間違えたら同じ字を十ページ！ 整列！ 右向け右！」 サッカー部顧問の号令は絶対だ。俺「先生、命令書の『漢字』が『幹事』なんですが」',drop:'ruler'}
    ],
    [
      {kind:'relay',name:'全員アンカーの体育祭',label:'校庭・クラブ対抗リレー',line:'高入生３クラスが加わり９クラスに。高校から入った同級生のカノ「自主練なのに出欠とるの？」\n教室の手書きのスポーツ大会掲示には「６人×２組」。誰かが赤字で「計10名」と足した。ヨウスケ「２人どこ行った？」\nそのカノが４部を率いて走ってくる。赤い帯が出たら横に避けよう。',drop:'stamp'},
      {kind:'festival',name:'自動改札の中に、友達がいる',label:'一度きりのJ北祭',line:'男子校に他校からお客さんが来る日。今日は武器をしまって、少しだけ遠回りしよう。'}
    ],
    [
      {kind:'classroom',name:'誤字を守れ',label:'高2C組',room:'高2C組',line:'正門の白い車の主は、ラグビー部顧問の体育教師。あだ名は「肉」。今日も赤いチョークで「パジェロ、糖結注意」と書いた。ヨウスケ「絶対に直すな」 校正委員長の赤ペン隊からこの一文字を守れ。',drop:'eraser'},
      {kind:'exam',exam:'literature',face:'kuramoto',name:'倉本先生の国語　行間を読め',room:'高2I組',label:'高2I組',
        line:'倉本「この二人、手をつないだ。次の一行は空白だ。行間、読めたやつ？」　浅子「はい」　チンリー「はいっ」　田村「先生、倉光も！」　倉光「……僕も、まあ」',
        hint:'先生とみんなの会話を最後まで聞こう。倉光は空白の一行をどう読んだ？',
        ending:'倉本「正解は作者にしか分からん。俺も続きを聞きたいな。お前ら、二十歳になったら新宿のゴールデン街で一杯やろう。俺のおごりだ」'},
      {kind:'sugar',name:'角砂糖の魔法',label:'高2C組　黒板',room:'高2C組',line:'体育科が書いた言葉は、誤字まで現実になる。'}
    ],
    [
      {kind:'physics',name:'ハッタリ先生の特別授業',label:'高3I組　選抜クラス',room:'高3I組',line:'高校棟５階。高３最初の物理だ。あの先生、去年の最後の授業で何て言ったっけ。'},
      {kind:'turf',name:'肉の無限点呼',label:'土のグラウンド',line:'得点板の「自主練は全員参加」に、ラグビー部顧問の体育教師が書き足した。「卒業生も含む」\n肉「17＋6は21だ！」\n高１のスポーツ大会でも消えた２人。俺は点呼表を広げ、二人の名前を読み上げた。「先生、23人です。どこに置いてきたんですか」\n肉「じゃあ15人で２人組を８組！ 余った１人は笛！」'}
    ]
  ];
  // Each year has a walk with a choice of witnesses, followed by a playable
  // scene. The player's own route is recorded on the back of the original form.
  const inquiries=[
    {name:'部活見学の落とし穴',line:'小川「おい、俺たち、明日は三つの部で同時にレギュラーだ」　見学者名簿にカーボン紙が挟まっていた。どこまで写ったか、二人で確かめに行く。',stops:[
      {id:'field',title:'ラグビー部の控え',line:'主将が洗濯ばさみを外した。俺の背番号、住所の番地だ。主将「うち、背中に『丁目』が入るのは初めてだよ」',keepsake:'番地の背番号'},
      {id:'budo',title:'道着の刺繍',line:'柔道部の先輩が道着を広げた。「この『同上』って一年、どいつだ」　小川の住所欄まで、きれいに写っていた。',keepsake:'同上の名札'},
      {id:'common',title:'放送室のマイク',line:'「迷子のお知らせです。帰宅部の新入部員は……」　放送部の先輩の手に俺の字。小川「俺たちもう帰宅部も退部してるぞ」',keepsake:'迷子の原稿'}
    ]},
    {name:'鳴ったのは一台だけ',line:'震えた携帯は一台。補習の名簿には学年全員。放送部に届いた録音と、鳴った時刻が合わない。委員長が本当のことを言えるよう、現場を二つ回ろう。',stops:[
      {id:'clock',title:'丸時計の時報',line:'小川が秒針をじっと見ていた。「この時計、三分進んでるぞ。三分早く帰れる！」　遅刻の言い訳に使ったのも、こいつだ。',keepsake:'３分進んだ時刻表'},
      {id:'passage',title:'吹き抜けの反響',line:'丸柱の間で一度だけ、手をたたいた。返事は三度。委員長「携帯が何台も鳴ったように聞こえたの、これか」',keepsake:'三重のこだま'},
      {id:'office',title:'忘れ物の箱',line:'電話機の箱に「犯人の名乗り出を待つ」とある。委員長が裏を見せた。「昨日から三回、名前を書いてるんだけど」',keepsake:'名乗り出た控え'}
    ]},
    {name:'差出人のいない下書き',line:'選抜クラスの同級生、ヨウスケが封をしていない手紙を差し出した。宛名は「みんな」。本人に返すには、代筆屋の配達先を二つ調べる必要がある。',stops:[
      {id:'junior',title:'中学棟の下駄箱',line:'小川の上履きから十五通。「全部お前宛てか？」　「全部、俺が出したやつ」　宛先に自分の組を書いたらしい。',keepsake:'片方の上履き'},
      {id:'tennis',title:'コートの金網',line:'ボールに「今度、二人で」。打ち返したら返事になるらしい。俺は拾っただけなのに、もう三回デートしたことになった。',keepsake:'返事のボール'},
      {id:'hall',title:'講堂の座席番号',line:'肘掛けの下に「みんなで座ろう」。ヨウスケ「一人掛けだ」　ノートに初めて、数学以外のバツがついた。',keepsake:'一人分の半券'}
    ]},
    {name:'J北祭、片道きっぷ',line:'高校から来た同級生のカノが「帰宅部なら駅を作れ」と図面を置いた。吹き抜けで門を塗る前に、校内の二か所で材料を集めよう。',stops:[
      {id:'common',title:'売店の空き箱',line:'校章入りシャツの箱。小川がすっぽり入った。「これ、改札にしようぜ。俺、明日までここにいるわ」',keepsake:'自動改札の外箱'},
      {id:'south',title:'南門の方向幕',line:'鉄道研究部が巻物を寄こした。行き先は全部「上板橋」。カノ「逆にどこから乗ってるんだ、これ」',keepsake:'上板橋ゆきの幕'},
      {id:'archery',title:'的紙の月',line:'弓道部の古い的紙を裏返した。絵の具をのせれば満月だ。「穴は？」　「クレーターだ」　予算、ゼロ円。',keepsake:'穴だらけの満月'}
    ]},
    {name:'「糖」を守る会',line:'肉の赤チョークは書いた命令を現実にする。今回の誤字は「糖結注意」。黒板の一字を魔法に変えるため、化学部が残した手掛かりを二つ探す。',stops:[
      {id:'car',title:'駐車場の予告状',line:'白い四駆の窓に赤い文字が逆さに映る。小川「俺、今なら入射角の問題だけ満点取れる」　消したはずの文字がまだ光っている。',keepsake:'反射した赤い文字'},
      {id:'senior',title:'化学部の天秤',line:'天秤の左に魔法の角砂糖。右に先生の口約束。部長「重りにならないんだよ」　プリントに書いてもらうと、ようやく釣り合った。',keepsake:'重さのある約束'},
      {id:'west',title:'西門の巡回簿',line:'「徒歩での巡回は禁止。理由、疲れるから」。小川が巡回簿を閉じた。「今のうちにコピー取っとけ。絶対に明日変わる」',keepsake:'巡回簿の写し'}
    ]},
    {name:'最後の二人を探せ',line:'高１のアンカー表と今日の点呼表。同じ二人の名前が、また消えている。卒業してからも走らされる前に、後輩が待つ二か所を回ろう。',stops:[
      {id:'field',title:'控えのゼッケン',line:'ベンチの下から二枚。ラグビー部の主将「こいつら毎日ボールを拾ってたよ。試合に出なきゃ、人数にも入らないのか」',keepsake:'土のついた２枚'},
      {id:'junior',title:'後輩の入部届',line:'中１の二人が名前を消していた。「見学だけって言ったのに」　最初の名簿を裏返して見せた。「消さなくていい。自分で決めていいんだ」',keepsake:'見学だけの署名'},
      {id:'clock',title:'丸時計の下の二人',line:'小川と立つと、窓に六年前の俺たちが重なる。「選手でも控えでもない奴は数えないんだってさ」　じゃあ、俺たちが数えよう。',keepsake:'二人分の影'}
    ]}
  ];
  const errands=[
    {name:'三枚つづりの入部届',room:'中1B組',line:'小川「控えにまで名前が移ってる。迷惑な複写機だな、俺」　自分の名前の紙だけ、３枚回収しよう。',ending:'最後の一枚に「本人の意思で入部する」と書き足した。小川「で、本当は何部に入りたかった？」'},
    {name:'静座中、移動自由',spot:'budo',label:'柔道場',floor:'dojo',line:'委員長「俺が放送で名乗り出る。録音をこっちへ」　「静座」の合図で足を止め、畳に散らばった３本のテープを委員長に届けよう。',ending:'どのテープにも、同じ着信音の直後に畳をたたく音。小川「お前の携帯、受け身まで取るのか」'},
    {name:'開封厳禁、本人限定',room:'中3F組',line:'ヨウスケ「中身を見なくても、封筒の折り目で分かるよ」　指定された印の封筒だけを順に返す。間違っても中身は開けない。',ending:'最後の封筒は俺宛て。「来年のJ北祭、二人で駅を作らないか。小川」　あいつ、口で言えよ。'},
    {name:'片道きっぷの試運転',spot:'field',label:'土のグラウンド',floor:'relay',line:'鉄道研究部が白線を引いた。「上板橋ゆき、発車します」　走る駅員とぶつからないよう、三つの改札を番号順にくぐろう。',ending:'改札一号機は小川の声で「扉が閉まります」と言った。カノ「駅員が入ってるじゃねえか」　鉄道研究部「だから自動です」'},
    {name:'赤ペンより先に',room:'高2C組',line:'化学部が角砂糖を一つ、黒板の「糖」の中に描いた。校正委員が直す前に赤い文字を守れ。迫ってくる赤ペンは範囲技でまとめて消せる。',ending:'黒板の文字が膨らみ、チョークの粉が立方体になった。「うち、来年から魔法部かもな」'},
    {name:'49脚目の音',room:'高3I組',line:'澪のＭＤに入っていた机の音を、選抜クラスが座席順に書き起こした。光る順番を覚え、同じ順に机をたどろう。最後の２席に名前を戻す。',ending:'後輩が二人、隣に椅子を並べた。赤い点呼表の余白に俺の字で「17＋６」。答えはこの口で言う。'}
  ];
  // A class demonstration follows the year's errand, before the original finale.
  const exams=[
    {exam:'english',name:'サザエさんの追試',room:'中1D組',face:'english',
      line:'黒板の裏にまた「イギリス最高」。英語のサザエさん「書いた人、英語で名乗りなさい」　小川「アイ……」　後ろの四人「ウィー……」',
      hint:'「I」は正面に１発、「We」は扇状に５発。声を聞いて横か背後へ回り込もう。',
      ending:'小川「We love England！」　先生は初めて笑った。「よろしい。では５人で黒板を消して帰りなさい」　俺、６人目でよかった。'},
    {exam:'kendo',name:'ヒャックマンのあと一本',spot:'kendo',label:'剣道場',face:'kendo',
      line:'剣道部顧問のヒャックマン「あと一本で帰っていいぞ」　先輩「それ、僕が中１のときから言ってます」　今日は顧問本人から一本取って、全員で帰る。',
      hint:'近くの面は予告なし。遠くからの踏み込み面は赤い帯の横にかわして反撃。',
      ending:'白い旗が上がった。「よし、もう一本！」　窓の外から、先輩たちの「お疲れさまでした！」が聞こえた。逃げ足まで鍛えてある。'},
    {exam:'math',name:'ジャミの静かな数学',room:'中3A組',face:'math',
      line:'数学のジャミ「点Ｐが毎秒２センチで……」　後ろの席「昼、何食う？」「カツ丼！」「俺も！」　ジャミ「うるさい！　動くのは点Ｐだけだ！」',
      hint:'近くでは予告なしの蹴り。離れると机を投げる。赤い予告が出たら横へ。',
      ending:'俺「先生、机も動きました」　ジャミ「……では、その机をＱとする」　小川「問題が増えた」'},
    {exam:'artist',name:'ザビエルの金の絵の具',room:'高1A組',face:'artist',
      line:'J北祭の大看板。青い夜空に月がない。美術のザビエル「金の絵の具なら、私の頭の上にある。取れるかね？」　小川「やっぱり先生にも見えてたんだ」',
      hint:'「天使の輪」は金色の縁だけに当たる。内側へ飛び込んで攻めよう。遠ければ外で待てばいい。',
      ending:'輪を青い紙に移す。ザビエル「なかなかいい月だ」　俺「先生、頭の上にもう一個出てますよ」　先生「来年の分だ」'},
    {exam:'geography',name:'社会科の経線をよけろ',room:'高2C組',face:'cartographer',
      line:'社会科のガンダム（RX-78-2）が白地図を広げた。「砂糖の産地を示せ」　小川「先生、その指し棒、地図を貫通してます」',
      hint:'遠くではビームライフルの赤い帯から横へ。近くのビームサーベルは予告なし。間合いの外から狙おう。',
      ending:'ガンダムがサーベルをしまった。小川「砂糖の産地、高２Ｃ組、黒板の右端です」　先生「……地産地消か。合格」　廊下から田村の声。「次、倉本先生の国語だぞ。高2I組、急げ！」'},
    {exam:'physics',name:'ハッタリ先生の実演授業',room:'高3I組',face:'physics',
      line:'ハッタリ先生「さっきの式だが、時間がたつほど小さくなる。えー、何がだっけ」　田村「先生、波の振幅です」　先生「そうだ。ちょっとそこに立ってくれ」',
      hint:'「λ減衰波」は３方向。予告線の間に立ち、遅くなった波を回り込んで近づこう。',
      ending:'最後に残った小さな波が、窓をコツンと鳴らした。先生「時間がたっても消えないものもある。あの２人の名前とかな」。校庭で笛が鳴った。'}
  ];
  stages.forEach((chapter,i)=>{
    const task=errands[i];
    chapter.splice(1,0,{kind:'rounds',...inquiries[i]},
      {kind:'errand',label:task.room,floor:'classroom',...task});
    chapter.splice(3,0,{kind:'exam',label:exams[i].room,...exams[i]});
  });
  // Spring intake, school-wide. [science, humanities] for current pupils, then
  // the same for alumni. Two optional counts keep unclassified pupils separate.
  // In 2001 only the margins are known. In 2011 both late admissions are in
  // science by subtraction from the full-year course totals (see the archive).
  const admissions=[
    [10,7,4,5],[null,null,null,null,18,5],[7,4,6,4,0,1],[13,8,1,1],[13,5,9,2], // 2000–2004
    [6,2,6,0],[4,5,5,2],[8,3,3,3],[4,4,2,2],[9,1,4,1], // 2005–2009
    [7,2,7,4],[14,6,3,3],[5,6,2,3],[5,2,5,0],[4,6,4,4], // 2010–2014
    [3,3,1,1],[3,6,2,0],[7,3,4,2],[7,3,0,2],[4,3,3,2], // 2015–2019
    [2,5,0,1],[2,3,2,2],[4,2,2,1],[3,0,2,1],[2,3,1,1], // 2020–2024
    [1,6,2,1],[1,5,0,0] // 2025–2026
  ];
  const gear={
    shield:['学級日誌「特になし」','最初の一撃を帳消しにする。','日直２名は保健室。本日も異常なし。'],
    watch:['校長の「手短に」','敵の動きが遅くなる。','「最後にもう一点」が５回続いた。'],
    slipper:['保護者会のスリッパ','怒号のダメージを半減。','履いた瞬間「おい」が「ご子息」に変わる。'],
    answer:['模範解答「以下略」','チョークが近くの別の敵２人まで跳ねる。','そこが分からないから見たのに。'],
    ruler:['ダブルスタンダード定規','射程が40％伸びる。','生徒側は15センチ、教師側は60センチ。同じ基準です。'],
    stamp:['学年主任の決裁印','攻撃の威力が25％上がる。','誰も読んでないが、全員押した。'],
    eraser:['伝統の黒板消し','扉の落下攻撃が２倍。','先に来た腕章隊まで真っ白。'],
    box:['早弁の達人の弁当箱','一口で体力全回復。','唯一の欠点は昼に何も残っていないこと。'],
    flashcards:['睡眠学習の単語帳','１戦に一度、倒れる寸前にHPが１残る。','表に「あと５分」。裏にも「あと５分」。'],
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
      ['見学者は畳に上がるな！　よし、ここで受け身！','ここ、畳です','廊下にも畳を敷きます'],
      ['一本勝負だ！　先に二本取ったら帰っていいぞ！','一本勝負で二本は取れません','一本目は譲ります'],
      ['柔道は礼に始まり礼に終わる。礼！　よし、もう一本！','今の礼で終わりですよね？','お辞儀からやり直します']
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
    {name:'ソースせんべい',price:30,hp:25,line:'小川「ソースが足りない。１枚目の判断ミスが最後まで響く。入試と一緒だ」'},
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
      {id:'bento',name:'J北弁当',price:120,food:1},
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
    judo:{name:'柔道部',label:'柔道場',hint:'一本背負いは予告なし。つかまれる前に距離を取り、投げた直後を狙おう。',quote:'「受け身、上手いな」「卒業まで、理不尽を受け流す予定です」'},
    kendo:{name:'剣道部',label:'剣道場',hint:'近くの面は予告なし。遠くからの踏み込み面は赤い帯の横にかわして反撃。',quote:'「返事は腹から！」「帰ります！」「いい声だ。もう一本！」'},
    basket:{name:'バスケ部',label:'体育館',support:'track',hint:'山なりスリー。着地点の赤い円から出て、次のシュートの前に距離を詰めよう。',quote:'「よくかわせたな」「球技大会で一度もパスが回ってこなかったので」'},
    archery:{name:'弓道部',label:'弓道場',hint:'的当て勝負。練習用の吸盤矢が飛んでくる。赤い帯が出たら横へ動こう。',quote:'「見事だ。狙いがいい」「毎朝、遅刻ギリギリの電車を狙ってます」'},
    shorinji:{name:'少林寺拳法部',label:'高2D組',hint:'予告なしの二段攻撃。一発目を受けたらすぐ離れ、二の手をかわそう。',quote:'「一人じゃ組演武にならないだろ。次はそっち側に立つ」'}
  };
  // A pupil can train in one club and ask a different ally to help.
  const clubs={
    home:{name:'帰宅部',skill:'帰宅本能',desc:'1.8秒間、攻撃をすり抜ける',line:'小川「部室は家。部費は電車賃。集合したら解散だ」'},
    track:{name:'陸上部',skill:'ラストスパート',desc:'４秒間、移動速度が70％上がる',line:'「一本前の電車に間に合ったら自己ベストだ」'},
    basket:{name:'バスケ部',skill:'山なりスリー',desc:'一番遠い敵の足元に落として周囲も攻撃',line:'「弧を描いて入れば３点。ゴミ箱でもな」'},
    soccer:{name:'サッカー部',skill:'弾丸シュート',desc:'手近な相手を狙い、直線上の敵を貫く',line:'「壁を作れ！　あ、全員そこに並ぶのはまずい」'},
    badminton:{name:'バドミントン部',skill:'乱れ打ち',desc:'近い順に最大４人を同時攻撃',line:'「体育館、無風にするから全員息止めて」'},
    tennis:{name:'テニス部',skill:'倍返し',desc:'2.5秒間、飛び道具を打ち返す',line:'「先輩のサーブは返せ。先輩への返事は短く」'},
    hand:{name:'ハンドボール部',skill:'ジャンプシュート',desc:'遠投で大将を優先して狙い撃つ',line:'「昼休み、土のコートの白線だけ引きに来て。絶対見学だけだから」'},
    rugby:{name:'ラグビー部',skill:'スクラム',desc:'正面の半円にいる敵を止めてまとめて攻撃',line:'主将「先生の言う通りにするのと、パスを回すのは別の話だろ」'},
    football:{name:'アメフト部',skill:'パスプロテクト',desc:'８秒以内の一撃を防いで周囲へ反撃',line:'「守るのはボールと、お前が帰る時間だ」'},
    judo:{name:'柔道部',skill:'一本背負い',desc:'密着した一人に大ダメージを与え足止め',line:'「はい、もう一本。次は理不尽な注文の受け身だ」'},
    kendo:{name:'剣道部',skill:'踏み込み面',desc:'離れた相手に打ち込み、予告中の技を中断',line:'「顧問のヒャックマンが『最後にもう一本』って言ったら、そこからが長いぞ」'},
    shorinji:{name:'少林寺拳法部',skill:'三連突き',desc:'近くの敵を狙い直しながら３連撃',line:'「相方がいないと組演武にならない。今日は俺と組もう」'},
    archery:{name:'弓道部',skill:'皆中',desc:'最も遠い相手を狙う。離れるほど高威力',line:'「引いて、待って、離す。下校の改札で肩から鞄が抜けるときと同じだ」'},
    chemistry:{name:'化学部',skill:'泡だらけ',desc:'足元の泡に触れた敵に３秒間持続攻撃',line:'「この泡、汚れと一緒に先生の指示書も消せるぞ」'},
    broadcast:{name:'放送部',skill:'下校放送',desc:'敵全員の予告を消し、1.5秒間止める',line:'「こちら放送室。ただいまの号令は、録音です」'},
    railway:{name:'鉄道研究部',skill:'快速通過',desc:'左右を一直線に走り、往復で１回ずつ命中',line:'「上板橋、通過します」「帰れないじゃん」'}
  };
  function join(p,id){
    if(typeof id!=='string'||!Object.hasOwn(clubs,id))return false;
    p.membership=id;
    return true;
  }
  const techniques={
    combo:{name:'連打',desc:'踏み込んで左右の拳を素早く２発。',level:2,cooldown:3},
    hook:{name:'回し突き',desc:'前方半円を薙ぎ払い、一瞬ひるませる。',level:3,cooldown:5,requires:'combo'},
    guard:{name:'受け流し',desc:'1.25秒以内の一撃を防ぎ、近い相手に反撃。',level:2,cooldown:3},
    counter:{name:'返し技',desc:'一撃を防いで周囲に反撃。1.2秒間足止め。',level:3,cooldown:5,requires:'guard'},
    scatter:{name:'三色チョーク',desc:'１本を３つに割り、扇状に投げる。',level:2,cooldown:3,chalk:1},
    return:{name:'往復チョーク',desc:'１本で列を貫き、帰りにもう一度当てる。',level:3,cooldown:5,requires:'scatter',chalk:1}
  };
  function unspent(p){
    return Math.max(0,Math.min(p.level-1,Object.keys(techniques).length)-p.learned.length);
  }
  function learn(p,id){
    if(typeof id!=='string'||!Object.hasOwn(techniques,id))return false;
    if(!p.learned.includes(id)){
      const t=techniques[id];
      if(!unspent(p)||p.level<t.level||(t.requires&&!p.learned.includes(t.requires)))return false;
      p.learned.push(id);
    }
    p.technique=id;
    return true;
  }
  // Some teams share a combat effect but retain their own name in the alliance menu.
  const allies={track:['陸上部','バスケ部'],soccer:['サッカー部','バドミントン部','テニス部'],
    hand:['ハンドボール部'],rugby:['ラグビー部','アメフト部'],study:['選抜クラス']};
  for(const [id,team] of Object.entries(martial))if(!team.support)allies[id]=[team.name];
  function signClub(p,id){
    if(!Object.hasOwn(martial,id)||p.sparred.includes(id))return false;
    p.sparred.push(id);p.money+=50;
    p.club=martial[id].support||id;p.ally=martial[id].name;
    return true;
  }
  // The two rows represent middle and high school. A switch affects its own
  // screen and its vertical and horizontal neighbours.
  function flipScreens(state,index){
    return state ^ [0b001011,0b010111,0b100110,0b011001,0b111010,0b110100][index];
  }
  const favor=p=>styles[p.outfit||'standard'].favor;
  const skills=[['着実','被ダメージを８％軽減'],['勤勉','投げる技の威力＋10％'],['自主','移動速度＋５％']];
  function nextStage(p){
    const item=stages[p.year-1][p.stage]||null;
    if(item?.kind!=='rounds')return item;
    const notes=p.entries[p.year-1];
    const first=item.stops.find(stop=>!notes.includes(stop.id));
    return {...item,spot:first.id,label:first.title+'　'+notes.length+' / 2'};
  }
  const rewards=['最大体力 ＋５','弁当 ＋１','お小遣い ＋70円'];
  function visit(p,id){
    const inquiry=nextStage(p);
    if(inquiry?.kind!=='rounds')return false;
    const index=inquiry.stops.findIndex(s=>s.id===id);
    const notes=p.entries[p.year-1];
    if(index<0||notes.includes(id))return false;
    notes.push(id);
    if(index===0){p.maxHp+=5;p.hp+=5;}
    else if(index===1)p.bento++;
    else p.money+=70;
    if(notes.length===2)win(p,'rounds');
    return true;
  }
  const melee=['wipe','ruler','broom','bag'],weapons=['chalk',...melee];
  function rightAction(p,id=p.rightAction){
    if(id==='area'||id==='special'||id==='fist')return id;
    if(weapons.includes(id)&&p.weapons.includes(id))return id;
    if(typeof id==='string'&&Object.hasOwn(techniques,id)&&p.learned.includes(id))return id;
    return 'area';
  }
  function arm(p,id) {
    if(!weapons.includes(id))return false;
    if(!p.weapons.includes(id))p.weapons.push(id);
    if(id==='chalk')p.chalk=12;
    if(melee.includes(id)&&!p.weapons.includes(p.melee))p.melee=id;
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
    if(data?.version!==1||!Number.isInteger(data.year)||!stages[data.year-1])return null;
    // Version 2 added practicals except in 中３. Version 3 added maths,
    // and version 4 puts a literature conversation after geography in 高２.
    const revision=data.entries!==undefined&&[2,3,4].includes(data.curriculum)?data.curriculum:1;
    const addedExam=revision<2||revision===2&&data.year===3;
    const addedJapanese=revision<4&&data.year===5;
    const inserted=Number(addedExam)+Number(addedJapanese);
    const previousLength=stages[data.year-1].length-inserted;
    if(!Number.isInteger(data.stage)||data.stage<0||data.stage>previousLength-(data.entries===undefined?2:0)||
      !['road','campus','walk','corridor','sweets','north','nurse','graduation','ending'].includes(data.place)||
      !['owned','evidence','ability','practiced'].every(k=>Array.isArray(data[k]))||
      !['hp','maxHp','level','money'].every(k=>count(data[k]))||!data.maxHp||!data.level||
      !Number.isFinite(data.m)||!Number.isFinite(data.side))return null;
    // Both local and synced saves are untrusted. Copy only game fields, never raw display HTML.
    const p=profile();
    p.name=pupilName(data.name);p.place=data.place;
    if(Number.isInteger(data.face)&&data.face>=0&&data.face<5)p.face=data.face;
    for(const key of ['year','stage','hp','maxHp','level','money','points','bento','trip','day','baldDays',
      'psyWins','scolded','shaves','won','encounters','arcadeBest','treats','snackYear','suspensions','summons']){
      if(count(data[key]))p[key]=data[key];
    }
    p.hp=Math.min(p.hp,p.maxHp);
    if(count(data.bad))p.bad=Math.min(100,data.bad);
    for(const key of ['styleYear','sampleYear','summonYear']){
      if(count(data[key])&&data[key]<=p.year)p[key]=data[key];
    }
    for(const key of ['bald','tidy','lawUsed','arcadeWin','firstAid','motherDue','omuraPaid'])p[key]=data[key]===true;
    if(['held','hidden'].includes(data.phone))p.phone=data.phone;
    if(['friends','caught','stars'].includes(data.festival))p.festival=data.festival;
    if(data.direction===-1)p.direction=-1;
    if(count(data.shopStop))p.shopStop=data.shopStop;
    // Convert old 820 m checkpoints once, before checking for a pending encounter.
    const legacy=data.roadVersion!==p.roadVersion;
    const roadMetres=m=>legacy?R.fromSurvey(m):m;
    p.m=Math.max(0,Math.min(R.length,roadMetres(data.m)));
    p.side=Math.max(-4,Math.min(4,data.side));
    p.threat=Number.isFinite(data.threat)&&data.threat>=0&&data.threat<=(legacy?R.survey.length:R.length)?roadMetres(data.threat):null;
    p.targeted=data.targeted===true;
    p.giveWay=data.giveWay===true;
    if(data.rivalType==='adult'||data.rivalType==='yield')p.rivalType=data.rivalType;
    if(position(data.outside)){
      p.outside={x:data.outside.x,y:data.outside.y};
      if(data.outside.disengaged===true)p.outside.disengaged=true;
    }
    const place=data.hall?.label;
    const label=homeroom(place)||(typeof place==='string'&&/^(?:(?:中学|高校)棟1階|共通棟[123]階)$/.test(place)?place:'');
    if(label&&position(data.hall))p.hall={label,x:data.hall.x,y:data.hall.y};
    else if(label&&data.hall.x===undefined&&data.hall.y===undefined)p.hall={label};
    if(p.hall&&Number.isFinite(data.hall.stair)&&Math.abs(data.hall.stair)<1)p.hall.stair=data.hall.stair;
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
    if((data.weapon===1&&p.weapons.includes('chalk'))||(data.weapon===3&&p.weapons.includes(p.melee)))p.weapon=data.weapon;
    join(p,data.membership);
    for(const id of ids(data.learned,Object.keys(techniques)))learn(p,id);
    if(p.learned.includes(data.technique))p.technique=data.technique;
    p.rightAction=rightAction(p,data.rightAction);
    p.memories=ids(data.memories,['chemistry','english','art','rugby','omura']);
    // Previous saves counted only the original events. New chapters insert two
    // milestones after the first event, so an old retry must keep its destination.
    if(data.entries===undefined){
      if(p.stage>0)p.stage+=2;
    }else{
      if(!Array.isArray(data.entries))return null;
      p.entries=inquiries.map((q,i)=>ids(data.entries[i],q.stops.map(s=>s.id))
        .slice(0,i+1>p.year?0:i+1===p.year&&p.stage<2?p.stage:2));
    }
    p.chalk=p.weapons.includes('chalk')&&count(data.chalk)?Math.min(12,data.chalk):0;
    const bag=data.bag;
    if(count(bag?.food)&&['classroom','pool','dojo','soccer','relay','turf'].includes(bag.kind)){
      p.bag={food:bag.food,kind:bag.kind,label:homeroom(bag.label)};
      if(bag.confiscated===true)p.bag.confiscated=true;
    }else if(p.place==='nurse')return null;
    // Keep a completed term or a failed finale where it was. Unfinished terms
    // with no retry can still meet the teacher before the last assignment.
    // Haruo's written order survives a trip to the nurse even after the bag is reclaimed.
    const retry=p.bag?.kind===stages[p.year-1].at(-1).kind||p.year===3&&p.evidence.includes('pages');
    if(inserted&&(p.stage===previousLength||p.stage===previousLength-1&&retry))p.stage+=inserted;
    // The old sixth year went straight to the field. Keep its result and retries.
    if(p.year===6){
      if(p.place==='graduation'||p.place==='ending')p.stage=stages[5].length;
      else if(p.bag?.kind==='turf')p.stage=stages[5].length-1;
    }
    p.charred=p.year>5||p.year===5&&p.stage===stages[4].length;
    return p;
  }
  // charred records the first blast. The spring repairs need no new save flag.
  function repairing(p){
    return p.year===6&&p.charred&&p.place!=='ending';
  }
  function profile() {
    return {
      version:1,curriculum:4,name:'',face:0,year:1,stage:0,place:'road',direction:1,roadVersion:2,m:0,side:0,trip:0,
      hp:100,maxHp:100,money:500,weapon:0,melee:'wipe',rightAction:'chalk',weapons:[...weapons],chalk:12,bento:3,level:1,points:0,
      ability:[0,0,0],bald:false,baldDays:0,day:1,phone:'visible',tidy:false,outfit:'standard',
      bad:0,suspensions:0,summons:0,motherDue:false,styleYear:0,sampleYear:0,summonYear:0,
      evidence:[],lawUsed:false,owned:[],equipped:'',bag:null,psyWins:0,
      scolded:0,shaves:0,won:0,encounters:0,festival:'',arcadeBest:0,arcadeWin:false,
      targeted:false,giveWay:false,rivalType:'bullies',
      entries:inquiries.map(()=>[]),membership:'home',charred:false,
      learned:[],technique:'',memories:[],omuraPaid:false,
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
    const roll=rng(),adult=roll>=.64&&roll<.68;
    p.rivalType=p.giveWay?'yield':adult?'adult':'bullies';
    // Leave room to escape on either side of the shop without skipping the gate.
    const first=Math.ceil(R.stops[1].m)+10,buffer=30;
    p.threat=p.giveWay||adult||roll<(p.targeted?.50:.28)?Math.round(first+rng()*(R.length-first-3*buffer)):null;
    p.giveWay=false;
    if(p.threat!=null&&p.threat>R.shopTurn-buffer)p.threat+=2*buffer;
  }
  function travel(p,input,metres) {
    const old=p.m;
    R.walk(p,input,metres);
    const crossed=m=>m!=null&&(m-old)*(m-p.m)<=0;
    const store=p.shopStop!==p.trip && crossed(R.shopTurn);
    if(crossed(p.threat)&&(!store||Math.abs(p.threat-old)<Math.abs(R.shopTurn-old))) {
      p.m=p.threat;
      if(p.rivalType==='yield'){p.threat=null;return 'yield';}
      return 'rival';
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
  // The notebook can replay the duel, even from a save that saw the shop
  // before a challenge existed. Only the first defeat costs real pocket money.
  function omuraResult(p){
    if(p.omuraPaid)return 0;
    const taken=Math.min(100,p.money);
    p.money-=taken;p.omuraPaid=true;
    return taken;
  }
  function streetResult(p,outcome){
    if(p.threat==null||p.rivalType==='yield'||!['won','escaped','lost'].includes(outcome))return 0;
    p.threat=null;
    if(outcome==='lost')p.hp=Math.ceil(p.maxHp/2);
    if(outcome==='won')evidence(p,'witness');
    // The angry passer-by is unrelated to the bullies and never takes money.
    if(p.rivalType==='adult')return 0;
    p.encounters++;
    p.targeted=outcome!=='won';
    p.giveWay=outcome==='won';
    const taken=outcome==='lost'?Math.ceil(p.money/2):0;
    p.money-=taken;
    return taken;
  }
  function risk(p,outfit=p.outfit) {
    if(!['shirt','knit'].includes(outfit))return 0;
    const {risk,strict}=styles[outfit];
    return (risk*(100-p.bad)+strict*p.bad)/100;
  }
  function inspect(p,rng=Math.random) {
    // The teacher stays at his post. Only an inbound crossing counts.
    if(p.direction!==1||p.place!=='road')return {scolded:false,phone:false,caught:false};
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
  function win(p,kind,exam) {
    const s=nextStage(p);
    if(!s||s.kind!==kind||exam!==undefined&&exam!==s.exam)return '';
    if(kind==='rounds'&&p.entries[p.year-1].length!==2)return '';
    // The overlay is not a destination. Keep the current door or outdoor checkpoint.
    p.stage++;
    if(kind==='rounds'||kind==='errand'){
      advanceDay(p);
      if(kind==='errand')p.hp=p.maxHp;
      return '';
    }
    if(kind==='exam'){p.hp=p.maxHp;p.bento++;return '';}
    if(kind==='physics')return '';
    if(kind==='sugar')p.charred=true;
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
    if(teacher===true){p.bag.confiscated=true;p.weapons=[];p.weapon=0;p.melee='wipe';p.rightAction=rightAction(p);}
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
  globalThis.JohokuSchool={fresh,restore,arm,rightAction,clubs,join,rewards,visit,pupilName,grade,titles,stages,admissions,gear,proof,orders,styles,wearable,favor,goods,canBuy,buy,skills,snack,snacks,evidence,prepare,inspect,risk,mischief,meetMother,suspend,avoid,rollEvent,travel,
    begin,canCall,call,win,lose,award,recover,homeward,nextYear,nextStage,allocate,martial,signClub,flipScreens,streetResult,omuraResult,
    techniques,unspent,learn,repairing};
})();
