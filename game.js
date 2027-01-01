// Browser shell. Checkpoints are taken on the street and between encounters.
// A fight reopens at its entrance with the supplies the pupil brought in.
(() => {
  'use strict';
  const R=JohokuRoute, S=JohokuSchool, H=JohokuHall;
  const byId=id=>document.getElementById(id);
  const game=byId('game'),field=byId('field'),frame=byId('frame'),dock=byId('dock');
  const ctx=field.getContext('2d'),sheet=byId('sheet');
  const key=JohokuSaves.key;
  // The six chapters follow school grades. Only the first and last dates are fixed.
  const admissionDate='1999年４月１日',graduationMonth='2004年３月';
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const keys=new Set();
  // A door transition clears movement commands, but Shift is still physically down.
  let shiftHeld=false;
  const running=()=>!shiftHeld;
  const weapons={
    fist:{name:'素手',hint:'すばやいパンチ。いつでも使える'},
    chalk:{name:'チョーク',hint:'１本ずつ投げて遠くから攻撃'},
    ...JohokuCombat.melee
  };
  const weaponIcon=id=>({ruler:'meleeRuler',broom:'meleeBroom'})[id]||id;
  const weaponSlots=()=>['fist','chalk',null,p.melee];
  const weaponBlock=id=>id!=='fist'&&!p.weapons.includes(id)?'未所持':'';
  const hero={time:0,phase:0,dir:1.24,moving:false,goal:null,plazaX:0,plazaY:78};
  const onlineEdition=location.protocol==='https:';
  let storage=null;
  try{storage=localStorage;}catch{}
  const book=JohokuSaves.create(storage,undefined,saveChanged);
  let checking=onlineEdition,cloudError='',lastWarning='';
  let p=book.open()||S.fresh(),view='title',selected=p.year;
  const walkFrom=start=>JohokuWalk.create(start,p.charred,S.repairing(p));
  let wide=960,high=600,now=0,since=0,prev=0,nextSave=0,noticeUntil=0;
  let hall=null,inside=null,flight=null,itinerary=null,office=null;
  const world=byId('world'),crowd=JohokuStreet.crowd();
  let classic=false;
  try{classic=storage?.getItem(key+'.graphics')==='classic';}catch{}
  const terrain=JohokuScene3D.create(world,classic,lost=>{
    resize();
    // Preserve encounter coordinates, including in-flight skills and loot.
    if(encounter?.outdoor)encounter.reproject(pitch);
    hud();paint();
    if(view==='title')displayChoice();
    if(lost&&!classic)tell('立体表示が中断したため、軽量表示に切り替えました。');
  });
  let pitch=JohokuWalkArt.pitch,encounter=null;
  let waiting=0,chapterNote=null,speechUntil=0,blastPlayed=false;
  const speech=byId('speech');
  // Share the sign's ink with the HUD. Render it once, even while the
  // distance and direction labels are being refreshed during the walk.
  let stationImage;
  function stationBadge(){
    if(!stationImage){
      const panel=document.createElement('canvas');
      panel.width=23;panel.height=10;
      const ctx=panel.getContext('2d');
      ctx.fillStyle='#203452';ctx.fillRect(0,0,23,4);
      ctx.fillStyle='#f4f0e4';ctx.fillRect(0,4,23,6);
      for(const i of [0,1,2,'kana']){
        JohokuLandmarks.stationMosaic(i,(x,y,color)=>{
          ctx.fillStyle=color;
          ctx.fillRect(i==='kana'?x:1+7*i+x,i==='kana'?y:y+4,1,1);
        });
      }
      stationImage=panel.toDataURL();
    }
    const badge=document.createElement('img');
    badge.className='stationBadge';badge.src=stationImage;
    badge.alt='上板橋（カミイタバシ）';
    return badge;
  }
  function stationReading(root){
    // Preserve inline controls and never interpret names or save data as markup.
    if(!root.textContent.includes('上板橋'))return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(node.data.includes('上板橋')&&!node.parentElement.closest('svg,[data-pupil]'))nodes.push(node);
    }
    for(const node of nodes){
      const [start,...tails]=node.data.split('上板橋'),line=document.createDocumentFragment();
      line.append(start);
      for(const tail of tails)line.append(stationBadge(),tail);
      node.replaceWith(line);
    }
  }
  function speak(text,who='student',more=null,seconds=8,label='詳しく'){
    byId('words').textContent=text;stationReading(byId('words'));
    portrait(byId('speaker'),who);
    byId('more').textContent=more?label:'';
    speech.hidden=false;
    speechUntil=now+seconds;
    chapterNote=more;
  }
  function quiet(){
    speech.hidden=true;chapterNote=null;
  }
  const lens=byId('lens');
  let sceneLeft=0,fullScene=false;
  const ambience=byId('ambience');
  let beforeLoss=null,trip=null,fight=null,practice='',stage=null,arcade=null,sceneStep=0;
  let auto=0,waypoint=null,fireFinger=null,rightFinger=null,finger=null,aim=null,axis=null,fireTap=false,secondaryFire=false;
  let menuItems=[],back=null,subtitle='',dockState='',faceState='',lastHud=-1,shownChalk=-1,shownWeapon=-1;
  // The device's mixer is independent of cloud accounts and character slots.
  const levels={music:62,effects:100};
  let audio=null,effectsBus=null,play=null,music=null,pageAway=false,trackName='';
  try{
    const silent=storage?.getItem(key+'.mute')==='1';
    for(const k in levels){
      const value=storage?.getItem(key+'.'+k);
      if(value!=null&&/^\d{1,3}$/.test(value))levels[k]=clamp(Number(value),0,100);
      else if(silent)levels[k]=0;
    }
  }catch{}
  function enableAudio(){
    if(document.hidden||pageAway||!window.AudioContext||(!levels.music&&!levels.effects))return;
    if(!audio){
      try{audio=new AudioContext();}catch{return;}
      effectsBus=audio.createGain();
      effectsBus.gain.value=levels.effects/100;
      effectsBus.connect(audio.destination);
      play=JohokuSounds.create(audio,effectsBus);
      music=JohokuMusic.create(audio);
      music.volume(levels.music);
    }
    if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{});
  }
  function sound(cue,n){
    if(levels.effects&&!document.hidden&&!pageAway){
      if(cue==='chairs')music?.duck();
      play?.(cue,n);
    }
  }
  function sceneMusic(){
    if(view==='office'&&!fight||view==='physics'&&sceneStep===1)return null;
    return JohokuMusic.cue(view,fight,stage);
  }
  function syncMusic(){
    if(!music)return;
    const preview=sheet.open&&sheet.classList.contains('mixer')&&byId('audition').value;
    play?.hum(!!(office&&!fight&&levels.effects&&!sheet.open&&!document.hidden&&!pageAway));
    music.play(!levels.music||document.hidden||pageAway?null:preview||sceneMusic());
  }
  function pageAudio(away){
    pageAway=away;
    if(!audio)return;
    // In WebKit a quick pageshow can arrive before suspend() takes effect.
    // Recheck visibility when it settles, even if the page already returned.
    if(away)audio.suspend().then(enableAudio).catch(()=>{});
    else enableAudio();
    syncMusic();
  }
  function changeVolume(k,value){
    levels[k]=value;
    // Persist both even on first use, so the legacy mute flag never couples them again.
    try{
      for(const part in levels)storage?.setItem(key+'.'+part,String(levels[part]));
      storage?.setItem(key+'.mute',levels.effects?'0':'1');
    }catch{}
    enableAudio();
    if(k==='music')music?.volume(value);
    else if(effectsBus)effectsBus.gain.setTargetAtTime(value/100,audio.currentTime,.012);
    syncMusic();
  }
  for(const event of ['pointerdown','pointerup','keydown','click'])
    document.addEventListener(event,enableAudio,true);

  function audioSettings(){
    const done=view==='title'?leave:menu;
    const row=(k,label)=>'<div class="volumeRow"><label for="'+k+'Volume">'+label+'</label>'+
      '<input type="range" id="'+k+'Volume" min="0" max="100" value="'+levels[k]+'">'+
      '<output for="'+k+'Volume"></output><button type="button"></button></div>';
    const names={title:'タイトル',explore:'探索',battle:'戦闘',final:'最終戦',festival:'文化祭',arcade:'ゲーセン',graduation:'卒業'};
    const options=Object.entries(JohokuMusic.titles).map(([id,name])=>'<option value="'+id+'">'+names[id]+'　'+name+'</option>').join('');
    show('J北学園　／　放送室','音の設定',
      row('music','音楽')+row('effects','効果音')+
      '<div class="listen"><label for="audition">試聴</label><select id="audition"><option value="">場面に合わせる</option>'+options+'</select></div>'+
      '<div class="walkTrack"><b>探索曲</b><button type="button" id="chooseTrack">音源を選ぶ</button>'+
      '<input id="localTrack" type="file" accept="audio/*" hidden><button type="button" id="restoreTrack">内蔵曲に戻す</button></div>'+
      '<div id="trackStatus" role="status"></div><div class="note">手持ちの歌なし音源をこのページでだけ再生します。6分・12 MBまで。外部には送信しません。</div>',
      [['決定',done,'primary']],{style:'notes mixer',back:done});
    for(const k in levels){
      const input=byId(k+'Volume'),row=input.parentElement,button=row.querySelector('button');
      let previous=levels[k]|| (k==='music'?62:100);
      function refresh(){
        input.value=levels[k];
        input.style.setProperty('--fill',levels[k]+'%');
        row.querySelector('output').textContent=levels[k]+'%';
        button.textContent=levels[k]?'消音':'戻す';
        button.setAttribute('aria-label',row.querySelector('label').textContent+(levels[k]?'を消音':'を戻す'));
        if(levels[k])previous=levels[k];
      }
      input.oninput=()=>{changeVolume(k,Number(input.value));refresh();};
      input.onchange=()=>{if(k==='effects')sound('tap');};
      button.onclick=()=>{
        changeVolume(k,levels[k]?0:previous);
        refresh();
        if(k==='effects')sound('tap');
      };
      refresh();
    }
    const select=byId('audition'),picker=byId('localTrack'),status=byId('trackStatus'),restore=byId('restoreTrack');
    select.onchange=syncMusic;
    function trackInfo(){
      select.options[0].textContent='場面に合わせる　'+(names[sceneMusic()]||'聞き取り中');
      select.querySelector('[value=explore]').textContent='探索　'+(trackName?'選んだ音源':JohokuMusic.titles.explore);
      status.textContent=trackName||'内蔵曲「放課後の窓」';
      restore.hidden=!trackName;
    }
    trackInfo();
    restore.onclick=()=>{
      music.local(null);
      trackName='';
      trackInfo();
    };
    byId('chooseTrack').onclick=()=>{
      if(!levels.music){status.textContent='音楽の音量を上げてから選んでください。';return;}
      picker.click();
    };
    picker.onchange=async()=>{
      const file=picker.files[0];
      if(!file)return;
      picker.value='';
      if(file.size>12*1024*1024){status.textContent='12 MBまでの音源を選んでください。';return;}
      const choose=byId('chooseTrack');
      choose.disabled=restore.disabled=true;
      status.textContent='読み込み中…';
      try{
        // Compressed files can expand beyond a phone's memory. Check the
        // duration from the local header before allocating a full PCM buffer.
        const probe=document.createElement('audio');
        probe.preload='metadata';
        const url=URL.createObjectURL(file);
        try{
          await new Promise((resolve,reject)=>{
            probe.onloadedmetadata=resolve;
            probe.onerror=reject;
            probe.src=url;
          });
        }finally{URL.revokeObjectURL(url);}
        if(!picker.isConnected||!sheet.open)return;
        if(!Number.isFinite(probe.duration)||probe.duration>360){
          status.textContent='6分以内の音源を選んでください。';return;
        }
        const buffer=await audio.decodeAudioData(await file.arrayBuffer());
        if(!picker.isConnected||!sheet.open)return;
        if(!buffer.duration||buffer.duration>360)throw Error('duration');
        music.local(buffer);
        trackName=file.name;
        trackInfo();
        select.value='explore';
        syncMusic();
      }catch{status.textContent='読み込めませんでした。MP3やWAVをお試しください。';}
      finally{choose.disabled=restore.disabled=false;}
    };
  }

  function save(){
    if(view==='title'||view==='album'||fight||!p.name)return;
    if(view==='walk'&&trip){
      delete p.hall;
      p.outside={x:trip.actor.x,y:trip.actor.y};
      if(trip.disengaged)p.outside.disengaged=true;
    }
    if(view==='corridor'&&hall){
      p.hall=hall.position;
      if(flight)p.hall.stair=flight.offset;
    }
    book.save(p);
  }
  function saveStatus(){
    if(book.issue==='stale')return '別のタブの記録を保護中。このタブの進行は保存されません。';
    if(book.issue==='corrupt')return '読み込めない記録があります。元のデータは残しました。';
    if(!book.user)return book.localOK?'この端末に自動保存中。':'端末に保存できていない記録があります。タブを閉じると未保存の進行が消えます。';
    if(book.issue==='account'||book.issue==='session')return '未同期。タイトルから元のアカウントで再ログインしてください。';
    if(book.pending&&!book.localOK)return '端末に仮保存できません。同期が終わるまで閉じないでください。';
    if(book.syncing)return 'クラウドと同期中…';
    if(book.pending)return book.issue?'未同期。端末に記録を残しました。接続後に再送します。':'端末に仮保存。自動同期を待っています。';
    return 'クラウドに保存済み。'+(book.forked?'別端末の進行と分けて保存しました。':'');
  }
  function saveChanged(){
    if(view==='title')renderTitle();
    const status=byId('saveStatus');
    if(status)status.textContent=saveStatus();
    const warning=book.issue||!book.localOK||book.forked?saveStatus():'';
    if(warning&&warning!==lastWarning&&view!=='title'&&!sheet.open)tell(warning,6);
    lastWarning=warning;
  }
  function tell(text,duration=2.65) {
    byId('toast').textContent=text;stationReading(byId('toast'));noticeUntil=now+duration;
  }
  function stopInput(){
    itinerary=null;
    flight?.stop();
    fight?.act('cancel');
    if(view==='walk')trip?.stop();
    if(view==='corridor')hall?.stop();
    office?.stop();
    if(view==='study')inside?.stop();
    keys.clear();fireTap=secondaryFire=false;waypoint=aim=finger=fireFinger=rightFinger=axis=null;
    hero.moving=false;auto=0;hero.goal=null;pan=null;
  }
  // iOS may still zoom a page when a second thumb lands outside a button.
  // Leave ordinary taps alone: doors, menus and blackboard labels need click.
  const viewport=window.visualViewport;
  let pageFit=1,nextFit=0;
  function cancelZoom(e){if(e.cancelable)e.preventDefault();}
  const captureTouch={capture:true,passive:false};
  for(const type of ['gesturestart','gesturechange','gestureend'])
    window.addEventListener(type,cancelZoom,captureTouch);
  for(const type of ['touchstart','touchmove'])
    window.addEventListener(type,e=>{if(e.touches.length>1)cancelZoom(e);},captureTouch);
  game.addEventListener('dblclick',e=>{if(!sheet.open)cancelZoom(e);});

  // Safari can keep a magnified visual viewport after rotation or a tab switch.
  // Fit the layout into the visible area without resizing the graphics buffers.
  // The modal lives in the browser's top layer and needs its own offset.
  function fitViewport(){
    nextFit=performance.now()+650;
    if(!viewport||document.hidden||!viewport.width||!viewport.height)return;
    const w=game.clientWidth,h=game.clientHeight;
    if(!w||!h)return;
    // A software keyboard by itself only reduces the height.
    const k=viewport.width<w-1?Math.min(viewport.width/w,viewport.height/h):1;
    if(k===1&&pageFit===1)return;
    pageFit=k;
    const x=viewport.pageLeft+(viewport.width-k*w)/2;
    const y=viewport.pageTop+(viewport.height-k*h)/2;
    for(const el of [game,sheet]){
      const visible=k!==1&&(el===game||sheet.open);
      el.style.translate=visible?
        (x-(1-k)*el.offsetLeft)+'px '+(y-(1-k)*el.offsetTop)+'px':'';
      el.style.scale=visible?String(k):'';
    }
  }
  function requestFit(){nextFit=0;}
  if(viewport){
    for(const type of ['scroll','resize','scrollend'])viewport.addEventListener(type,requestFit);
    for(const type of ['resize','orientationchange','pageshow','focusout','touchend','touchcancel','gestureend'])
      window.addEventListener(type,requestFit,{capture:true,passive:true});
    document.addEventListener('visibilitychange',requestFit);
    if(window.ResizeObserver)new ResizeObserver(requestFit).observe(sheet);
  }
  // Both office cameras use the same uncovered part of the canvas. Keep
  // the framing steady when the opening speech goes away or the boss falls.
  function sizeOffice(){
    if(!office||!fight&&!office.result)return;
    const box=field.getBoundingClientRect();
    if(!box.height)return;
    const top=(speech.hidden?speech.parentElement:speech).getBoundingClientRect().bottom-box.top;
    const bottom=(dock.getBoundingClientRect().top-box.top)/box.height;
    office.hud={top:clamp(top/box.height,.10,.36),bottom:clamp(bottom-.06,.56,.76)};
  }
  function resize(){
    const lessonOpen=sheet.open&&sheet.classList.contains('lesson')&&!sheet.classList.contains('inspecting');
    if(lessonOpen)frame.style.setProperty('--talk',sheet.offsetHeight+'px');
    const wasAvailable=!terrain.failed;
    const three=terrain.uses(view);
    if(wasAvailable&&terrain.failed)tell('この端末では3Dを開始できません。2Dで続けられます。',6);
    game.dataset.graphics=three?'3d':'2d';
    pitch=three?JohokuLocations3D.pitch:JohokuWalkArt.pitch;
    const w=frame.clientWidth,h=frame.clientHeight;
    const outdoor=['road','sweets','north','walk'].includes(view);
    sceneLeft=0;
    lens.hidden=true;
    let scale;
    if(view==='title'){
      wide=w;high=h;scale=1;
    } else if(three){
      scale=clamp(Math.max(Math.min(w/1060,h/650),w/1560,h/1190),.61,2);
      wide=w/scale;high=h/scale;
      lens.hidden=view!=='study';
      lens.textContent=fullScene?'追従':'全景';
    } else if(view==='corridor'||view==='office'){
      scale=Math.max(Math.min(w/965,h/565),w/1450,h/858,.54);
      wide=w/scale;high=h/scale;
    } else if(outdoor) {
      scale=clamp(Math.max(Math.min(w/1100,h/655),w/1480,h/1100),.64,2);
      wide=w/scale;high=h/scale;
    } else {
      wide=view==='arcade'?480:960;
      high=view==='arcade'?400:600;
      if(view==='study'){
        // Keep the entrance and the teacher's name on screen together on phones.
        const crop=Math.max(600,(w-14)*600/Math.max(60,h-6));
        lens.hidden=crop>=884;
        lens.textContent=fullScene?'追従':'全景';
        if(!lens.hidden&&!fullScene)wide=crop;
      }
      if(view==='album'&&albumPage===0){
        wide=JohokuWalkArt.overview.width;high=JohokuWalkArt.overview.height;
      }
      // The teacher and the board occupy the top half of the painting. On
      // short screens we can crop the back row, keeping the board readable.
      scale=Math.min((w-14)/wide,Math.max(60,h-6)/(lessonOpen?high*.67:high));
      if(view==='album'&&photoZoom){
        scale=Math.max(1,scale*2.35);
        wide=Math.min(960,(w-14)/scale);
        high=Math.min(600,(h-6)/scale);
        clampPhoto();
      }
    }
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const cw=wide*scale,ch=high*scale;
    if(view==='album'&&!albumPage)albumScale=clamp(2250/cw,1.85,5.25);
    field.width=Math.max(1,Math.round(cw*dpr));
    field.height=Math.max(1,Math.round(ch*dpr));
    field.style.width=cw+'px';field.style.height=ch+'px';
    world.style.width=field.style.width;world.style.height=field.style.height;
    ctx.setTransform(field.width/wide,0,0,field.height/high,0,0);
    if(view==='study'&&!three){
      // Align the cutaway with the playable floor, even when switching in place.
      const left=frame.offsetLeft+field.offsetLeft,top=frame.offsetTop+field.offsetTop;
      const extra=(960-wide)*scale;
      const w=game.clientWidth+extra,h=game.clientHeight;
      const ratio=Math.min(1,Math.sqrt(2000000/(w*h)));
      ambience.width=Math.round(w*ratio);ambience.height=Math.round(h*ratio);
      ambience.style.width=w+'px';
      ambience.style.transform='';
      const g=ambience.getContext('2d');
      g.setTransform(scale*ratio,0,0,scale*ratio,left*ratio,top*ratio);
      JohokuRooms.surround(g,inside,hall,w/scale,h/scale);
    }else if(ambience.width)ambience.width=0;
    sizeOffice();
  }
  function enter(name,persistent=false) {
    if(view!==name&&(view==='walk'||view==='corridor'))save();
    stopInput();quiet();view=name;since=now;game.dataset.view=name;
    if(name!=='office')office=null;
    if(name!=='corridor'){
      flight=null;
      if(hall)hall.fallen=null;
    }
    if(name!=='road')hero.fallen=null;
    if(name!=='walk'&&trip)trip.fallen=null;
    photoZoom=null;
    game.removeAttribute('data-zoom');
    if(persistent){p.place=name;save();}
    hero.plazaX=0;hero.plazaY=78;hero.dir=name==='road'?(p.direction===1?1.24:-1.58):-1.67;
    hero.message='';dockState='';byId('toast').textContent='';
    resize();hud();paint();
  }
  const faces=byId('facesArt');
  const pupilSheets=[faces,byId('pupils1Art'),byId('pupils2Art')];
  const faceNames=['丸眼鏡','丸顔','短髪','黒縁眼鏡','くせ毛'];
  const staff=[byId('staffArt'),byId('staffRightArt')];
  const faculty={recruit:16,math:17,turf:18,physics:19,pool:'otsukaArt',proof:22,english:'sazaeArt',magara:'magaraArt',yosan:'yosanArt',
    geography:'geographyArt',soccer:'haruoArt',mentor:'mentorArt',dojo:'judoCoachArt',literature:'kuramotoArt'};
  function teacherFace(lesson) {
    return faculty[lesson?.coach||lesson?.exam||lesson?.kind]??(lesson?.kind==='classroom'?faculty.recruit:12);
  }
  function paintFace(g,index,x,y,w,h,face=0){
    if(typeof index==='string'){
      const img=byId(index),width=img.naturalHeight*w/h;
      if(img.naturalWidth)g.drawImage(img,(img.naturalWidth-width)/2,0,width,img.naturalHeight,x,y,w,h);
      return;
    }
    if(index>=20){
      const img=byId('instructorsArt'),size=img.naturalWidth/2,width=size*w/h;
      if(size)g.drawImage(img,(index%2+.5)*size-width/2,Math.floor((index-20)/2)*size,width,size,x,y,w,h);
      return;
    }
    const teacher=index>=16, atlas=teacher?staff[index%2]:pupilSheets[Math.ceil(face/2)];
    // Each additional sheet has two pupils, two rows (middle/high school) per pupil.
    if(face && face%2===0)index+=8;
    if(!atlas.naturalWidth)return;
    const cols=teacher?1:4, id=teacher?Math.floor((index-16)/2):index;
    const cell=atlas.naturalWidth/cols,height=cell-4,width=height*w/h;
    g.drawImage(atlas,(id%cols+.5)*cell-width/2,Math.floor(id/cols)*cell+2,width,height,x,y,w,h);
  }
  function portrait(el,kind,pupil=p,lesson=stage) {
    const g=el.getContext('2d');
    g.clearRect(0,0,el.width,el.height);
    if(kind==='artist'){
      const painting=byId('artClassArt');
      if(painting.naturalWidth){
        // Crop the teacher and his halo, leaving the sketch on the easel.
        const size=painting.naturalHeight*.327,wide=size*el.width/el.height;
        g.drawImage(painting,painting.naturalWidth*.718-wide/2,0,wide,size,0,0,el.width,el.height);
        return;
      }
    }
    const face=kind==='hero'?pupil.face||0:0;
    const open=!pupil.tidy||pupil.outfit!=='standard';
    if(kind==='hero'&&pupil.makeover&&!pupil.bald&&byId('makeoverArt').naturalWidth){
      const image=byId('makeoverArt'),cell=image.naturalWidth/5,width=cell*el.width/el.height;
      g.drawImage(image,(face+.5)*cell-width/2,open?cell:0,width,cell,0,0,el.width,el.height);
      return;
    }
    const index=kind==='hero'?(pupil.year>=4?4:0)+(pupil.bald?2:0)+(open?1:0):
      {student:8,yosuke:9,visitor:10,rival:11,teacher:teacherFace(lesson),kendo:13,passer:14,clerk:15,
        cartographer:faculty.geography,kuramoto:faculty.literature}[kind]??faculty[kind];
    if(pupilSheets[Math.ceil(face/2)].naturalWidth&&index!=null){
      paintFace(g,index,0,0,el.width,el.height,face);
    }else{
      JohokuPeople.draw(g,el.width/2,kind==='hero'?166:120,{height:kind==='hero'?153:116,
        kind:kind==='yosuke'||kind==='physics'?'student':index===faculty.english?'teacher':kind,coach:index===faculty.english?'english':'',
        variant:kind==='yosuke'?1:0,face,makeover:pupil.makeover,bald:kind==='hero'&&pupil.bald,
        hasBag:!pupil.bag,t:1.24,untidy:kind==='hero'&&!pupil.tidy,outfit:pupil.outfit});
    }
  }
  // Four-by-four painted inventory sheet. Specialty equipment uses its own drawing.
  const items=['chalk',null,'wipe','bento','board','door','answer',null,
    null,'map','walk','school','uniform','arcade','train','book'];
  const bags=byId('bagsArt');
  game.style.setProperty('--bags','url("'+bags.src+'")');
  const bagStyle=(outfit=p.outfit)=>JohokuPeople.bagStyle({kind:'hero',outfit});
  const bagName=outfit=>bagStyle(outfit)==='satchel'?'スクールバッグ':'黒いリュック';
  const bentoCount=()=>'弁当 '+p.bento+'/'+S.maxBento;
  const bentoBonus=()=>p.bento<S.maxBento?'弁当＋１':'弁当は満杯';
  function icon(id){
    if(id==='bag')return '<i aria-hidden="true" class="item '+bagStyle()+'"></i>';
    const i=items.indexOf(id);
    if(i<0)return JohokuIcon(id);
    return '<i aria-hidden="true" class="item" style="background-position:'+
      (i%4*100/3)+'% '+(Math.floor(i/4)*100/3)+'%"></i>';
  }
  function keyButton(action,id,text,binding='',style='',small='',disabled=false) {
    return '<button type="button" data-do="'+action+'" aria-label="'+text+'" class="key '+style+'"'+(disabled?' disabled':'')+'>'+icon(id)
      +'<span>'+text+(small?'<small>'+small+'</small>':'')+'</span>'+(binding?'<kbd aria-hidden="true">'+binding+'</kbd>':'')+'</button>';
  }
  const moveIcons={combo:'fist',hook:'area',guard:'skill-judo',counter:'shorinji',scatter:'chalk',return:'skill-railway'};
  function actionInfo(id){
    if(id==='area')return {name:'一斉下校',icon:'area',hint:'周囲をまとめて押し返す。５秒',wait:fight?.areaWait};
    if(id==='special'){
      const team=S.clubs[p.membership];
      return {name:team.skill,icon:'skill-'+p.membership,hint:team.desc+'。８秒',wait:fight?.specialWait};
    }
    const t=S.techniques[id];
    if(t)return {name:t.name,icon:moveIcons[id],hint:t.desc+'　'+t.cooldown+'秒',wait:fight?.techniqueWait};
    return {name:weapons[id].name,icon:weaponIcon(id),hint:weapons[id].hint};
  }
  function attackSlot(right){
    const id=right?S.rightAction(p):weaponSlots()[p.weapon];
    const {name,icon:art,wait}=actionInfo(id);
    const side=right?'右':'左';
    const title=right?'右の攻撃を選ぶ':'左の武器を選ぶ';
    return '<div class="attackSlot">'+
      '<button type="button" class="key primary" data-do="'+(right?'secondary':'fire')+'" aria-label="'+(right?'右攻撃':'攻撃')+'"'+(wait?' disabled':'')+'>'+
      icon(art)+'<span>'+name+(wait?'<small>あと'+Math.ceil(wait)+'秒</small>':'')+'</span></button>'+
      '<button type="button" class="slotMenu" data-do="'+(right?'rightMenu':'bag')+'" aria-label="'+title+'">'+
      side+'<span>クリック</span> ▾</button></div>';
  }
  function refreshDock(){
    const next=S.nextStage(p);
    const close=p.m<=16,nearShop=Math.abs(p.m-R.shopTurn)<20;
    game.toggleAttribute('data-combat',!!fight);
    game.toggleAttribute('data-stairs',!!flight);
    game.toggleAttribute('data-guiding',!!itinerary);
    const state=[view,office?.inside,office?.near,office?.goal,inside?.floor,encounter?.outside,p.technique,Math.ceil(fight?.techniqueWait),!!flight,!!itinerary,!!fight,p.membership,next?.spot,
      Math.ceil(fight?.areaWait),Math.ceil(fight?.specialWait),close,nearShop,auto,p.tidy,p.outfit,p.phone,p.direction,p.points,p.stage,p.weapon,p.melee,p.rightAction,p.weapons.length,p.chalk,p.bento,
      arcade?.status,p.bag?.kind,p.year,trip?.near?.id,trip?.goal?.id,hall?.near?.label,hall?.goal?.action?.label].join('/');
    if(dockState===state)return;
    dockState=state;
    const b=keyButton, bag=b('bag','bag','カバン','B','',p.points?'成長 ＋'+p.points:'');
    const walk=b('auto','walk',auto?'立ち止まる':p.direction===1?'学校へ歩く':'駅へ歩く','G','primary');
    const destination=next&&(next.room||spotName(next.spot)||venue[next.kind]);
    const route=next?b('guide','walk',
      inside?.activity&&atVenue()?next.name:next.room&&next.room===inside?.label?
        (next.kind==='exam'?S.teachers[next.coach]+'と対決':next.name):destination+'へ','F','primary'):b('return','train',p.year===6?'卒業式へ':'下校する','F','primary');
    let html='';
    if(office?.result){
      html=b('ledger','book','体罰記録帳を開く')+b('story','book','顛末を見る','E','primary');
    }else if(office&&!fight){
      const advance=office.inside?'体罰記録帳を開く':'扉を開ける';
      html=b('road','door',office.inside?'扉まで戻る':'廊下へ戻る','Q')+
        b('use',office.near?'book':'walk',office.near?advance:office.goal<0?'立ち止まる':'奥へ進む','E','primary');
    }else if(fight?.friendly){
      html=b('use','book','会話を進める','E','primary');
    }else if(fight){
      const slots=weaponSlots(),team=S.clubs[p.membership];
      const remaining=t=>t>0?'あと'+Math.ceil(t)+'秒':'発動可';
      html=attackSlot(false);
      for(const i of [0,1,3]){
        const id=slots[i],blocked=weaponBlock(id);
        html+=b('w'+i,weaponIcon(id),weapons[id].name,String(i),p.weapon===i?'active':'',
          blocked||['格闘','１本','',p.weapon===3?'持ち替え▼':'近接'][i],!!blocked);
      }
      html+=b('area','area','範囲技','2','emerald',remaining(fight.areaWait),!!fight.areaWait)+
        b('special','skill-'+p.membership,team.skill,'5','emerald',remaining(fight.specialWait),!!fight.specialWait);
      const t=S.techniques[p.technique];
      if(t)html+=b('technique',moveIcons[p.technique],t.name,'6','emerald',
        fight.techniqueWait?remaining(fight.techniqueWait):t.chalk?'チョーク１本':'発動可',!!fight.techniqueWait);
      html+=b('eat','bento',bentoCount(),'4');
      if(!fight.isSenior&&!encounter?.street&&!encounter?.outside&&!encounter?.challenger)html+=b('board','board','補給','R','',p.chalk+' / 12');
      if(stage.kind==='campus')html+=b('road','walk','離脱','Q');
      if(fight.isSenior&&!encounter.outside)html+=b('road','door','扉へ逃げる','Q');
      html+=attackSlot(true);
    }else if(view==='album'){
      html=b('previous','prev','前へ','←')+b('overview','map','全景図','M')+b('index','board','風景一覧','G','emerald')+
        b('following','next','次へ','→','primary')+b('menu','school','タイトルへ','Esc');
    }else if(view==='road') {
      html=bag+b('map','map','通学路','M');
      if(p.direction>0)html+=b('uniform','uniform',p.tidy?'身支度済み':'身支度','U',p.tidy?'emerald':'');
      if(close)html+=b('north','arcade','北口ゲーセン','N');
      if(nearShop)html+=b('shopfront','candy','川島商店','E','emerald');
      if(close&&p.direction===-1)html+=b('next','school','次の学年へ','E','primary');
      else html+=walk;
      if(auto!==2&&!(close&&p.direction<0))html+=b('fast','train','早送り','F');
    }else if(view==='walk'){
      const spot=trip.near;
      const use=['junior','senior','common','budo','kendo','archery','hall'].includes(spot?.id)?spot.name+'に入る':'調べる';
      html=b('map','map','校内図','M')+bag+b('club','skill-'+p.membership,'部活','C')+b('directions','walk','行き先','G')+
        b('use','school',use,'E','emerald')+(atVenue()&&!onPitch(next)?
          b('venue','door',next.kind==='sugar'?'角砂糖を使う':destination+'へ','F','primary'):route);
    }else if(flight){
      const f=flight.door.floor;
      html=b('road','door','廊下に戻る','Q')+
        (flight.down?b('descend','walk',(f-1)+'階へ下りる','↓','emerald'):'')+
        (flight.up?b('ascend','walk',(f+1)+'階へ上がる','↑','primary'):'');
    }else if(view==='corridor'){
      const near=hall.near;
      const use=near?.link==='stairs'?near.label+'を使う':near?.link==='exit'?'玄関から出る':
        near?.link==='bridge'?near.label:near?.link==='atrium'?'吹き抜けに出る':near?.label+'に入る';
      html=b('road','walk','屋外へ','Q')+b('map','map','校内図','M')+bag+b('practice','book','教室一覧','G')+
        (itinerary?b('stop','walk','立ち止まる','E','primary'):(near&&near.label===destination?'':route)+
        (near?b('use','door',use,'E',near.label===destination||H.senior(near,p.year)?'primary':'emerald'):''));
    }else if(view==='study'){
      html=b('road','door',hall?'廊下へ':'屋外へ','Q')+b('map','map','校内図','M')+bag;
      if(inside.classmates)html+=b('use','book','クラスメイト','E','emerald');
      else if(canReplayLiterature())html+=b('review','book','倉本先生の授業','','emerald','振り返る');
      if(inside.floor==='classroom'&&H.room(inside.label)?.special){
        html+=b('board','board','黒板を調べる','R','emerald');
      }else if(inside.floor==='classroom')html+=b('board','board','黒板を調べる','R','emerald')+
        (missingTools().length?b('lost','book','忘れ物の机','Z','emerald'):'')+
        (inside.label==='高2D組'?b('shorinji','shorinji','少林寺拳法部を見学','J'):'')+
        b('practice','fist',inside.label===JohokuCombat.geographyRoom?'社会科の模擬戦':'模擬戦','G');
      else if(inside.activity)html+=b('use','book','先輩と話す','E','emerald')+b('practice','fist','手合わせする','G');
      else if(inside.service)html+=b('use','book',inside.service==='library'?'書架を調べる':inside.service==='hall'?'壇上を調べる':'中庭を調べる','E','emerald');
      else if(inside.floor==='infirmary')html+=b('use','bento','養護の先生に相談','E','emerald');
      else html+=b('club','skill-'+p.membership,'部活','C');
      html+=route;
    }else if(view==='north'){
      html=b('road','train','南口へ戻る','Q')+b('play','arcade','遊ぶ','E','primary','100円');
    }else if(view==='sweets'){
      html=b('road','walk','通学路に戻る','Q')+b('lawson','bento','ローソン')+b('snack','candy','川島商店','E','primary','買って食べる');
    }else if(view==='arcade'){
      html=b('exitArcade','train','店を出る','Q')+(arcade.status==='ready'?b('launch','arcade','決定','Space','primary'):
        arcade.status!=='playing'?b('play','coin','もう一回','E','primary','100円'):'');
    }else if(view==='memory'){
      html=b('use','next',memory.duel?'対決へ':'結末へ','E');
    }else if(view==='nurse'){
      html=b('recover','bag','カバンを取りに行く','E','primary');
    }else if(view==='ending')html=b('record','school','卒業記録','E','primary');
    dock.innerHTML=html;
    if(office&&fight&&!office.hud)sizeOffice();
  }
  const hallArrow=(x,y)=>Math.abs(x)>Math.abs(y)?(x>0?'→':'←'):(y>0?'↓':'↑');
  function nearestStair(){
    // The next walkable leg can point away from the staircase across a courtyard.
    let closest,shortest=Infinity;
    for(const door of hall.doors)if(door.link==='stairs'){
      const length=hall.distanceTo(H.inset(door));
      if(length<shortest){closest=door;shortest=length;}
    }
    if(!closest)return '';
    const a=hall.actor,q=hall.corner(a,H.inset(closest));
    return '最寄り　'+closest.label+'　'+hallArrow(q.x-a.x,q.y-a.y);
  }
  function hud(){
    if(view==='title')return;
    // A lost fight saves tomorrow immediately. Keep today's uniform and status through the apology.
    const present=view==='bow'?beforeLoss:p;
    const face=[present.face,present.year,present.bald,present.makeover,present.tidy,present.outfit,!!present.bag,pupilSheets[Math.ceil(present.face/2)].naturalWidth].join('/');
    if(faceState!==face){
      portrait(byId('face'),'hero',present);faceState=face;
    }
    byId('grade').textContent=S.grade[present.year-1];
    if(byId('pupilName').textContent!==present.name)byId('pupilName').textContent=present.name;
    byId('level').textContent='Lv.'+present.level;
    byId('health').textContent='HP '+present.hp+' / '+present.maxHp;
    byId('hp').style.width=(100*present.hp/present.maxHp)+'%';
    byId('money').textContent=present.money+'円';
    byId('condition').textContent=present.bald?'坊主':present.phone==='held'?'携帯没収':present.tidy?(S.favor(present)?'好感＋'+S.favor(present):S.clubs[present.membership].name):'服装注意';
    let title='',line='',hint='',tag='第'+p.year+'章　'+S.titles[p.year-1];
    const next=S.nextStage(p);
    if(fight?.friendly){
      tag=stage.label+'　／　選抜クラス';
      title=fight.objective;line='行間を読め';
      hint='そのまま聞く　・　台詞をタップして次へ';
    }else if(fight){
      shownChalk=p.chalk;shownWeapon=p.weapon;
      tag=stage.label+'　／　'+S.clubs[p.membership].name;
      title=waiting?stage.name:fight.objective;
      line=weapons[weaponSlots()[p.weapon]].name+'　｜　チョーク '+shownChalk+'本';
      hint=office?fight.hint:'床をタップして移動　・　長押しで攻撃　・　'+fight.hint;
    }else if(view==='album'){
      [,title,line]=album[albumPage];
      if(!albumPage)line='上板橋のJ北学園。正門の先に'+spotName('car')+'、その奥に丸時計。';
      tag='校内アルバム　／　'+String(albumPage+1).padStart(2,'0')+'　／　'+album.length;
      hint=photoZoom?'ドラッグで移動　・　押すと元の大きさに戻ります':
        albumPage?'絵を押して拡大　・　左右キーで風景をめくる':'校舎を押して見学　・　下が正門、上が南門';
    }else if(view==='road'){
      const morning=p.direction===1,spot=R.next(p.m,p.direction);
      const distance=Math.round(morning?R.length-p.m:p.m);
      const term=morning&&p.year===1?admissionDate:S.grade[p.year-1]+(morning?'の春':'');
      tag=term+(morning?' 登校':' 下校')+'　／　'+(morning?'正門':'南口')+'まで '+distance+' m';
      title=R.district(p.m);
      line=morning&&p.m<14?'階段を出て左、線路沿いを画面右へ':
        !morning&&p.m<15?'北口の寄り道もできる':'約'+Math.round(Math.abs(p.m-spot.m))+'m　'+(morning?spot.go:spot.back);
      byId('pathMeter').firstElementChild.style.width=(100*(morning?p.m:R.length-p.m)/R.length)+'%';
      if(auto)hint=(auto===2?'早送り':'道なりに移動中')+'　・　'+(morning&&!p.tidy?'校門の前に「身支度」で制服と携帯を確認':'画面をタップすると好きな場所で停止');
      else if(p.m<14&&morning&&p.year===1)hint='受験は突破。次は校門だ。　道をタップ、矢印キー、または「学校へ歩く」';
      else if(Math.abs(p.m-R.shopTurn)<20)hint='川越街道のJ北側。川島商店の前に、もうみんないる。';
      else if(!morning&&p.m<16)hint='お疲れさま。北口に寄るか、次の春へ。';
      else if(p.m>R.length-35&&morning)hint=p.tidy&&p.phone!=='visible'?'第一ボタンよし。携帯よし。':'正門で肉が検査中。「身支度」で携帯をカバンへ！';
      else hint='道をタップ、矢印キー・WASD で走る　／　Shift で歩く';
    } else if(view==='walk'){
      const target=indoorGoal(next);
      title=trip.goal?.name?trip.goal.name+'へ移動中':trip.near?.name||'校内散策';
      line=!next?'帰りのチャイムが鳴った。':target?
        H.wingName(target.wing)+' '+target.floor+'階　'+target.label:'行き先　'+(spotName(next.spot)||venue[next.kind]);
      hint=trip.goal?'道を押すと行き先を変更　・　矢印キーで自由に移動':
        atVenue()?'次の目的地に着いた。周りを自由に歩ける。':'地面を押して走る　・　看板で建物へ　・　Shift で歩く';
    } else if(office){
      tag='共通棟　２階';
      title=office.inside?'体育科教員室':'階段脇の通路';
      line=office.result?'もう、誰も数え直さない。':next?.kind==='turf'?
        (office.inside?office.rise?'誰も触っていないのに、机が動く。':'肉がこちらを見ている。':'奥の扉の向こうから、肉の号令が聞こえる。'):office.marked?(office.inside?'息を止めても、七人分の息がする。':'さっきは、俺の名前なんて……。'):
        office.inside?'椅子は、どれも空いている。':'足音が、ひとつ多い。';
      hint=office.result?'顛末を読んで大学受験へ':office.marked?'手前をタップして引き返す':office.near?
        (office.inside?'机の上に、開いたままの体罰記録帳':'扉の向こうで笛が鳴った'):'奥をタップして進む　・　手前で引き返す';
    } else if(flight){
      const {wing,floor,label}=flight.door;
      tag=H.wingName(wing)+'　'+floor+'階';
      const dir=Math.sign(flight.offset)||flight.goal||0;
      title=label+(dir?'　'+floor+'階 → '+(floor+dir)+'階':'　踊り場');
      line=itinerary?'案内中　'+itinerary.name:[flight.up&&'↑ 上がる',flight.down&&'↓ 下りる'].filter(Boolean).join('　');
      hint='行き先の階をタップ　・　矢印で一歩ずつ進む　・　Q で引き返す';
    } else if(view==='corridor'){
      const near=hall.near,door=H.room(next?.room),danger=H.senior(near,p.year);
      tag=H.wingName(hall.anchor.wing)+'　'+hall.anchor.floor+'階';
      title=itinerary?itinerary.name+'へ移動中':near?near.label+' 前':'廊下';
      line=danger?'入るたび上級生と戦闘':near?.link==='stairs'?'階段で別の階に移動できます。':near?.link==='computer'?'放送部のフロッピーを探そう。':near?.link==='office'?'階段脇の通路　／　奥に体育科教員室':
        near&&near.label===door?.label?'ここが次の教室です。':near?.special?near.tag:near?.year?near.tag+'　日直 '+H.duty(near.label):nearestStair();
      hint=itinerary?'地面を押すか矢印で案内を中断':danger?'日直の'+H.duty(near.label)+'先輩が待ち構えている　・　廊下で絡まれたら角へ':
        near?.link==='stairs'?'階段をタップ　・　'+hallArrow(near.dx,near.dy)+' または E で踊り場へ':
        '扉をタップして入室　・　E で最寄りの扉へ　・　角を曲がると別の棟や階段へ';
    } else if(view==='study'){
      const room=H.room(inside.label);
      title=inside.label+(room&&room.tag!=='普通教室'?'　'+room.tag:'');
      line=inside.floor==='infirmary'?'共通棟２階　／　体力を回復':room?(room.special?H.wingName(room.wing)+' '+room.floor+'階':'日直 '+H.duty(inside.label))+'　／　チョーク '+p.chalk+'本':next?.name||'放課後';
      hint=!room?(hall?'Q で廊下へ':'Q で屋外へ')+'　・　F で次の目的地へ':missingTools().length?'黒板でチョーク補給　・　忘れ物の机で武器を１つずつ入手':
        '右の黒板で補給　・　左手前から廊下へ　・　模擬戦は自由参加';
      if(room?.special)hint='右の黒板でチョーク補給　・　左手前から廊下へ';
      if(inside.classmates){
        line=inside.label+'の休み時間　／　チョーク '+p.chalk+'本';
        hint='生徒をタップして話す　・　E でクラスメイト　・　'+(inside.label==='高3I組'&&!p.owned.includes('flashcards')?'左手前の机に何か光っている':'R でチョーク補給');
      }
      if(inside.activity){
        line=S.martial[inside.activity].name+'　／　放課後の練習';
        hint=atVenue()?'F で本編を進める　・　E で先輩と話す　・　G で手合わせ':'床を押して移動　・　先輩を押して話す　・　G で手合わせ';
      }
    } else if(view==='north'){
      title='上板橋駅 北口';line='マジック上板橋　自己ベスト '+p.arcadeBest+'点';
      hint='１回100円・ワル度＋５。校則15枚で「早弁の達人の弁当箱」。手前の矢印で南口へ。';
    } else if(view==='sweets'){
      title='川島商店 と ローソン';line='川越街道　J北側　｜　寄り道 '+p.treats+'回';
      hint='店をタップして買い物。手前の矢印まで歩くと通学路に戻る。';
    } else if(view==='arcade'){
      title='放課後ブレイカー';line='北口　MAGIC　｜　自己ベスト '+p.arcadeBest+'点';
      hint=['won','lost'].includes(arcade.status)?'もう１回で100円・ワル度＋５。今のワル度 '+p.bad+' / 100':
        '左右のキーかドラッグで移動　・　15枚の校則を割ろう';
    } else if(view==='memory'){
      const data=recollections[memory.id];
      tag='思い出　／　'+data.site;
      title=data.name;line='帰宅部の手帳から';
    } else if(view==='nurse'){
      title='保健室で迎える朝';line='共通棟２階　｜　髪の毛は全ロスト';
    } else {
      title=sights[view]?.[0]||({festival:'J北祭',sugar:'パジェロ、糖結注意',bow:'漢字、十ページ',university:'大学受験',graduation:'卒業式',ending:'帰宅部の下校記録',gate:'J北学園 正門'})[view]||'J北学園';
      line=view==='ending'?graduationMonth+'　卒業':subtitle;
    }
    byId('chapter').textContent=tag;byId('location').textContent=title;
    byId('detail').textContent=line;byId('hint').textContent=hint;
    for(const id of ['chapter','location','detail','hint'])stationReading(byId(id));
    if(field.getAttribute('aria-label')!==title)field.setAttribute('aria-label',title);
    refreshDock();
  }
  // Every modal pauses combat. An option has a label, a callback and optional styling.
  function show(tag,title,body,items=[],opt={}) {
    stopInput();menuItems=items;back=opt.back||null;
    sheet.className=opt.style||'';
    if(opt.style==='scene'&&['physics','science','english','bow'].includes(view))sheet.classList.add('lesson');
    const itemHtml=items.map(([name,act,style,id],i)=>
      '<button type="button" data-i="'+i+'" '+(act?'':'disabled')+' class="'+(style||'')+'">'+
      (id?icon(id):'')+name+'</button>').join('');
    const preview=opt.style==='scene'&&(sights[view]||['festival','gate','graduation','sugar','memory'].includes(view));
    sheet.innerHTML='<div class="sheetHead">'+(opt.who?'<canvas width="102" height="124" id="actor"></canvas>':'')+
      '<div><small>'+tag+'</small><h2 id="sheetTitle">'+title+'</h2></div>'+
      (preview?'<button type="button" class="preview">背景を見る</button>':'')+
      (back?'<button type="button" class="close" aria-label="閉じる" data-i="back">×</button>':'')+
      '</div><div class="sheetText">'+body+'</div><div class="choices">'+itemHtml+'</div>';
    stationReading(sheet);
    // A nickname is always inserted as text, including in dialogue and on the diploma.
    for(const node of sheet.querySelectorAll('[data-pupil]'))node.textContent=p.name;
    if(opt.who)portrait(byId('actor'),opt.who,opt.pupil,opt.lesson);
    if(!sheet.open)sheet.showModal();
    sheet.scrollTop=0;
    const focus=sheet.querySelector('.choices button.primary:not(:disabled)')||sheet.querySelector('button');
    focus?.focus({preventScroll:true});
    if(sheet.classList.contains('lesson'))resize();
    fitViewport();
    hud();
  }
  const leave=()=>{};
  function choose(i){
    const fn=i==='back'?back:menuItems[i]?.[1];
    if(!fn)return;
    sheet.close();menuItems=[];back=null;stopInput();fn();hud();
    if(!sheet.open)(view==='title'?byId(byId('start').hidden?'newGame':'start'):field).focus({preventScroll:true});
  }
  function togglePreview(){
    const preview=sheet.querySelector('.preview');
    const open=sheet.classList.toggle('inspecting');
    preview.textContent=open?'会話に戻る':'背景を見る';
    preview.focus({preventScroll:true});
    if(sheet.classList.contains('lesson'))resize();
    fitViewport();
  }
  sheet.addEventListener('cancel',event=>{
    event.preventDefault();
    if(sheet.classList.contains('inspecting'))togglePreview();
    else if(back)choose('back');
  });
  sheet.addEventListener('click',event=>{
    if(event.target.closest('.preview')){togglePreview();return;}
    const bar=event.target.closest('[data-intake]');
    if(bar){
      const chart=bar.closest('figure');
      chart.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
      bar.setAttribute('aria-pressed','true');
      sheet.querySelector('output').textContent=bar.dataset.detail;
      return;
    }
    const btn=event.target.closest('button[data-i]');
    if(btn&&!btn.disabled)choose(btn.dataset.i);
  });
  function scene(title,line,items,who='student',tag='第'+p.year+'章　'+S.titles[p.year-1]) {
    show(tag,title,'<p>'+line+'</p>',items,{style:'scene',who});
  }
  function info(title,line,after=leave,who='student',btn='続ける'){
    scene(title,line,[[btn,after,'primary']],who);
  }
  function displayChoice(){
    const flat=classic||terrain.failed;
    const [two,three]=byId('displayChoice').querySelectorAll('button');
    two.setAttribute('aria-pressed',flat);
    three.setAttribute('aria-pressed',!flat);
    three.disabled=terrain.failed;
  }
  function setDisplay(flat){
    if(!flat&&terrain.failed)return;
    classic=flat;
    const mode=classic?'classic':'auto';
    try{storage?.setItem(key+'.graphics',mode);}catch{}
    terrain.select(mode);
    if(view==='title'){displayChoice();return;}
    resize();hud();paint();
  }
  function renderTitle(){
    displayChoice();
    const start=byId('start'),note=byId('storageNote'),files=byId('files'),account=byId('account');
    const slots=book.slots(),latest=slots[0]?.profile;
    start.hidden=checking||!latest;
    start.textContent='続きから';
    if(latest){
      const line=document.createElement('small');
      line.textContent=(latest.place==='ending'?'卒業':S.grade[latest.year-1])+'　'+(latest.name||'名前を設定');
      start.append(line);
    }
    files.hidden=checking||!latest&&!(book.user&&book.locals().length);
    files.innerHTML='セーブ一覧<small>'+slots.length+'</small>';
    account.hidden=!onlineEdition;
    account.disabled=byId('newGame').disabled=checking;
    account.textContent=checking?'確認中…':book.user?.username||'登録・ログイン';
    const warning=book.issue||book.pending||book.forked||!book.localOK;
    note.textContent=cloudError||(!checking&&warning?saveStatus():'');
    note.hidden=!note.textContent;
  }
  function titleScreen(){
    endAction();
    field.tabIndex=-1;
    field.setAttribute('aria-label','枯れかけの木が並ぶ昼のJ北学園');
    trip=hall=inside=null;enter('title');
    renderTitle();
    book.flush();
  }
  function playSlot(id){
    const entry=book.open(id);
    if(!entry){renderTitle();return;}
    p=entry;selected=p.year;stage=fight=arcade=null;practice='';
    if(p.name)resume();
    else admission('old');
  }
  function newGame(){
    if(onlineEdition&&!book.user)credentials(true,true);
    else admission();
  }
  function loading(message){
    show('J北学園　／　セーブ',message,'<p class="note" role="status">少しお待ちください。</p>');
  }
  function accountError(code){
    return ({
      credentials:'ユーザー名かパスワードが違います。',taken:'そのユーザー名はすでに使われています。',
      rate:'連続した試行がありました。１分後にもう一度お試しください。',
      account:'別のアカウントに切り替わりました。元のアカウントでログインしてください。',
      changed:'ログイン状態が変わったので、セーブ一覧を閉じました。もう一度ログインしてください。',
      session:'ログインの期限が切れました。もう一度ログインしてください。'
    })[code]||'クラウドに接続できません。しばらくしてからもう一度お試しください。';
  }
  function credentials(register=false,begin=false,error='',username=''){
    const submit=async()=>{
      const username=byId('loginName').value,password=byId('loginPassword').value;
      byId('loginPassword').value='';
      loading(register?'アカウントを登録中…':'記録を読み込み中…');
      try{
        await book.connect(register?'register':'login',{username,password});
      }catch(e){
        credentials(register,begin,accountError(e.code),username);return;
      }
      sheet.close();cloudError='';renderTitle();
      if(begin)admission();
    };
    const actions=[
      [register?'ログインへ':'新規登録へ',()=>credentials(!register,begin)],
      [register?(begin?'登録して始める':'登録する'):'ログイン',submit,'primary']
    ];
    if(begin)actions.push(['この端末だけで遊ぶ',()=>admission()]);
    show('セーブ　／　端末間で共有',register?'アカウント登録':'ログイン',
      '<p class="note">'+(register?'別の端末でも同じ記録で遊べます。主人公の名前は入学届で決めます。':
      '同じユーザー名とパスワードで、ほかの端末の続きから遊べます。')+'</p>'+
      '<form method="post">'+
      '<label>ユーザー名<input id="loginName" name="username" type="text" autocapitalize="none" spellcheck="false" autocomplete="username" placeholder="２〜24文字" enterkeyhint="next"></label>'+
      '<label>パスワード<input id="loginPassword" name="password" type="password" autocomplete="'+(register?'new-password':'current-password')+'" placeholder="８文字以上" enterkeyhint="done"></label></form>'+
      '<p id="authHelp" class="note" role="status"></p>'+
      (register?'<p class="note">ゲーム専用のパスワードを控えてください。忘れた場合の再発行はできません。</p>':''),
      actions,{style:'admission credentials',back:leave});
    const name=byId('loginName'),pass=byId('loginPassword'),button=sheet.querySelector('.primary');
    const validate=()=>{
      const valid=/^[\p{L}\p{N}_.-]{2,24}$/u.test(name.value.normalize('NFKC').trim());
      const long=/^.{8,128}$/u.test(pass.value);
      button.disabled=!valid||!long;
      byId('authHelp').textContent=!valid?'ユーザー名は２〜24文字。日本語、英数字、_ . - が使えます。':
        !long?'パスワードは８〜128文字で入力してください。':'';
    };
    name.value=username;
    name.addEventListener('input',validate);pass.addEventListener('input',validate);
    sheet.querySelector('form').addEventListener('submit',e=>{e.preventDefault();button.click();});
    validate();
    if(error)byId('authHelp').textContent=error;
    (username?pass:name).focus({preventScroll:true});
  }
  async function changeAccount(action,after=renderTitle){
    loading(action==='logout'?'ログアウト中…':'記録を確認中…');
    try{
      await book.connect(action);
      sheet.close();cloudError='';renderTitle();after();
    }catch(e){
      show('セーブ','接続の確認','<p>'+accountError(e.code)+'</p>',[['戻る',leave,'primary']],{back:leave});
    }
  }
  function accountMenu(){
    if(!book.user||['session','account'].includes(book.issue))return credentials();
    show('セーブ　／　アカウント','<span id="accountName"></span>',
      '<p>'+saveStatus()+'</p><p class="note">共有端末では遊び終えたらログアウトしてください。この端末でのログアウト後も、ほかの端末のログインとクラウドの記録は残ります。</p>',[
        ['ログアウト',()=>changeAccount('logout')],['セーブ一覧',()=>saveList(),'primary']
      ],{back:leave});
    byId('accountName').textContent=book.user.username;
  }
  function saveList(importing=false){
    const slots=importing?book.locals():book.slots(),actions=[];
    const body=slots.map(slot=>{
      const hero=slot.profile;
      const date=slot.updated?new Date(slot.updated).toLocaleString('ja-JP',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'以前の記録';
      return listButton(actions,()=>importing?copySave(slot):playSlot(slot.id),
        '<i>'+String(slot.number).padStart(2,'0')+'</i><span></span><small>Lv.'+hero.level+'　'+hero.money+'円　'+date+'</small>',
        false,'paper saveSlot');
    }).join('');
    const back=importing?()=>saveList():leave;
    const buttons=[['戻る',back]];
    if(!importing&&book.user){
      if(book.locals().length)buttons.push(['この端末から取り込む',()=>saveList(true)]);
      buttons.push(['更新',()=>changeAccount('session',()=>saveList()),'primary']);
    }
    show(importing?'端末からクラウドへ':book.user?'クラウド　／　'+slots.length+'件':'この端末　／　'+slots.length+'件',
      importing?'コピーする記録を選ぶ':'セーブ一覧',
      (body?'<div class="saveList">'+body+'</div>':'<p>まだ記録はありません。</p>')+
      '<p class="note">'+(importing?'端末の記録はそのまま残ります。':saveStatus())+'</p>',buttons,{style:'records',back});
    const offset=buttons.length;
    sheet.querySelectorAll('.saveSlot').forEach((el,i)=>{
      const hero=slots[i].profile;
      el.dataset.i=i+offset;
      el.querySelector('span').textContent=(hero.place==='ending'?'卒業':S.grade[hero.year-1])+'　'+(hero.name||'名前を設定');
    });
    menuItems.push(...actions);
  }
  function copySave(slot){
    const cancel=()=>saveList(true);
    show('端末からクラウドへ','新しい枠にコピー',
      '<p><strong id="copyName"></strong> の記録を <strong id="copyTo"></strong> にコピーします。元の記録も残ります。</p>',[
        ['戻る',cancel],['コピーする',async()=>{
          book.start();
          if(!slot.profile.name){p=slot.profile;selected=p.year;admission('old');return;}
          book.save(slot.profile);loading('コピー中…');
          await book.flush();saveList();
        },'primary']
      ],{back:cancel});
    byId('copyName').textContent=slot.profile.name||'名前未設定';
    byId('copyTo').textContent=book.user.username;
  }
  function resume(){
    field.tabIndex=0;
    if(p.place==='walk')freeWalk();
    else if(p.place==='campus'||p.place==='corridor'){
      trip=walkFrom(p.outside);
      if(H.address(p.hall?.label))openHall(p.hall.label,p.hall);
      else freeWalk();
    }else if(p.place==='graduation')graduation(0);
    else if(p.place==='nurse')nurse();
    else enter(p.place);
    if(view==='road'&&p.threat!=null&&p.m===p.threat&&p.rivalType!=='yield')rival();
    if(!book.localOK&&!book.user)tell(saveStatus(),5);
  }
  function admission(mode='new'){
    const rename=mode==='rename',old=mode==='old';
    const cancel=view==='title'?leave:view==='ending'&&!rename?record:menu;
    const draft=mode==='new'?{face:0,year:1,outfit:'standard',tidy:true}:{...p};
    const choices=faceNames.map((name,i)=>
      '<button type="button" data-face="'+i+'" aria-label="'+name+'" aria-pressed="'+(i===draft.face)+'">'+
      '<canvas width="136" height="152"></canvas><span>'+name+'</span></button>').join('');
    show('J北学園　／　'+(rename||old?'生徒手帳':admissionDate+'　中学一年'),rename?'名前・顔を変更':old?'名前を登録':'入学届',
      '<p>'+(rename?'今の学年や持ち物は変わりません。':old?'これまでの記録を引き継ぎます。':'合格おめでとう。みんなに何と呼ばれたい？')+'</p>'+
      (mode==='new'?'<p class="note">'+(book.user?'クラウド':'この端末')+'に新しいセーブを作ります。以前の記録も残ります。</p>':'')+
      '<label for="pupilInput">主人公の名前</label>'+
      '<input id="pupilInput" type="text" autocomplete="off" spellcheck="false" placeholder="名前を入力" aria-describedby="pupilHelp" enterkeyhint="done">'+
      '<div id="pupilHelp" class="note" aria-live="polite">１〜10文字。ニックネームでも遊べます。</div>'+
      '<div class="faceChoices" role="group" aria-label="主人公の顔">'+choices+'</div>',[
        ['戻る',cancel],[rename?'変更する':old?'続きから遊ぶ':'登校する',()=>{
          const name=S.pupilName(byId('pupilInput').value);
          if(!name)return admission(mode);
          if(mode==='new'){
            book.start();p=S.fresh();selected=1;stage=fight=arcade=null;practice='';
          }
          p.name=name;p.face=draft.face;
          sound('stamp');
          if(!rename)resume();
          save();
          if(rename)tell('生徒手帳を更新した。');
        },'primary']
      ],{style:'admission',back:cancel,who:'hero',pupil:draft});
    const buttons=sheet.querySelectorAll('[data-face]');
    buttons.forEach((button,face)=>{
      portrait(button.querySelector('canvas'),'hero',{...draft,face});
      button.addEventListener('click',()=>{
        buttons[draft.face].setAttribute('aria-pressed','false');
        draft.face=face;
        button.setAttribute('aria-pressed','true');
        portrait(byId('actor'),'hero',draft);
      });
    });
    const input=byId('pupilInput'),submit=sheet.querySelector('button.primary');
    function validate(){
      submit.disabled=!S.pupilName(input.value);
      byId('pupilHelp').textContent=submit.disabled&&input.value?'名前は１〜10文字で入力してください。':'１〜10文字。ニックネームでも遊べます。';
    }
    if(rename)input.value=p.name;
    input.addEventListener('input',validate);
    validate();input.focus();input.select();
  }
  function menu(){
    const active=!!fight;
    const opts=[['遊び方',howto],['これまでの話',journal],['制作メモ',credits]];
    if(!fight&&!flight&&['road','walk','study','corridor','north','sweets','ending'].includes(view))
      opts.push(['思い出',memories]);
    if(!terrain.failed)opts.push([classic?'<span aria-hidden="true">3D</span>立体表示にする':'<span aria-hidden="true">2D</span>軽量表示にする',()=>setDisplay(!classic),'displayMode']);
    if(window.AudioContext)opts.push(['音の設定',audioSettings]);
    if(book.user)opts.push(['今すぐ同期',async()=>{
      save();loading('同期中…');await book.flush();menu();
    }]);
    if(office?.inside&&fight)opts.push(['体罰記録帳を開く',penaltyBook]);
    if(fight)opts.push(['今の目的と操作',brief]);
    else if(['walk','road','corridor','study','north','sweets'].includes(view))opts.push(['技の習得',()=>skillTree(menu)]);
    if(active){
      if(!fight.friendly&&!encounter?.omura&&stage.kind!=='campus')opts.push(['戦闘をやり直す',retryFight]);
      if(view==='walk')opts.push([stage.kind==='campus'?'同級生から離れる':'グラウンドの勝負を離れる',withdraw]);
      if(!fight.isSenior&&(view==='study'||view==='office'))opts.push([hall?'廊下へ戻る':'屋外へ戻る',withdraw]);
    }
    else opts.push(['名前・顔を変更',()=>admission('rename')],['タイトルへ',()=>{save();titleScreen();}]);
    opts.push(['戻る',leave,'primary']);
    show('J北学園　／　帰宅部の生徒手帳',fight?.friendly?'授業を一時停止中':active?'戦闘を一時停止中':'仁義なき六年間',
      '<p><strong>'+S.grade[p.year-1]+'　<span data-pupil></span></strong></p>'+
      '<p class="note"><span id="saveStatus">'+saveStatus()+'</span> 戦闘は入口から再開。</p>',opts,{back:leave,style:'pause'});
  }
  function howto(){
    const guide=['先生の技一覧',teacherGuide];
    show('生徒手帳　／　操作','帰宅部のしおり',
      '<h3>上板橋から学校へ</h3><p>道をタップ、または矢印キー・WASD で走る。Shift を押している間だけ歩く。G で道なりに自動移動。F で早送り。M は地図、B はカバン。校門前に U で身支度。南口で N を押すと北口へ。<br>道をふさがれたら、突進を横にかわそう。８m以上走って引き離してもいい。不良に負けると所持金が半分に。逃げるか負けると、次に勝つまで絡まれやすくなる。</p>'+
      '<h3>校門から教室へ</h3><p>正門を通ったら自由時間。地面を押して歩き、建物の看板か「行き先」（G）から校舎へ。中庭に沿って廊下の角を曲がると、別の教室や階段がある。教室の扉をタップするか、近くで E を押すと入室。廊下に戻るときは Q。</p>'+
      '<p>机は右の黒板に向かって４列。中央で通路が交わる。チョークが切れたら黒板へ。左手前の引き戸が出口だ。「全景」で教室を見渡し、「追従」で主人公に戻れる。タイトルとメニューから2D・3Dを選べます。戦闘中も同じ場所で切り替えられ、物語と記録は共通です。</p>'+
      '<p>F は次の目的地の入口までの案内。途中で矢印キーを押せば寄り道できます。最初の事件は中学棟３階、中1A組。小川と一緒に、ラグビー部の見学者名簿を取り返そう。本編の教室に入るか、校庭で部員に近づくと対決が始まる。画面上部の台詞を押すと事情を読めます。</p>'+
      '<h3>先輩の教室は要注意</h3><p>教室一覧に赤字で「先輩と対決」と出たら、入るたびに戦闘。学年差が大きいほど苦戦します。上級生でも選抜クラスの中3F組、高1F組、高2I組、高3I組には自由に入れます。</p>'+
      '<p>廊下や校舎の間を自由に歩いていると、先輩や同級生に絡まれることがあります。その場で戦うか、18ｍ走って振り切ろう。廊下なら角か階段まで逃げても、屋外なら Q でも離脱できます。案内中は絡まれません。</p>'+
      '<h3>校内図の寄り道</h3><p>M で校内図を開閉。地図の上では移動しない。歩いて扉に近づき、E で入る。道案内は「行き先」か「教室一覧」で頼める。柔道場（J）、剣道場（I）、体育館（Y）、図書館（K）、講堂（H）、吹き抜け（P）。「寄り道」（O）で弓道場、売店、食堂、少林寺拳法部、ＰＣルーム（X）も選べる。飲み物は中庭の自販機で。「背景を見る」で会話を隠して絵を眺められる。J北祭の準備は共通棟と高校棟の吹き抜けで。</p>'+
      '<p>体育館、弓道場、柔道場、剣道場では、床を押すと歩ける。先輩を押すか E で会話、G で手合わせ。練習が終わると体力と道具は元通り。中1C組で G を押すと、社会科の先生とビームをかわす模擬戦に挑める。</p>'+
      '<h3>放課後の戦闘</h3><p>床をタップして移動。敵を選ぶと、届くところまで近づいて一撃。長押しで連射。敵を左クリックで主武器、右クリックで好きな武器や技。下の左右の ▾ で変更できる。タッチなら両端の絵を直接押す。Space は左の攻撃。相手を倒せば勝利だ。ただし、大村先輩には最後の一撃が通じない。</p>'+
      '<p>０ 素手　１ チョーク投げ　２ 周囲への範囲技「一斉下校」　３ 黒板消しなどの近接武器　４ 弁当　５ 所属技　６ 習得技<br>戦闘の前にカバンの「技の習得」で選ぼう。校訓の成長とは別に、Lv.２〜７で１点ずつ。<br>Ｃ 部活と同盟。所属すると使える技が変わります。範囲技は５秒、所属技は８秒で再使用。<br>教室や校庭の勝負から離れるには Q。グラウンドでは土の外へ歩いても離れられる。先輩から逃げるときは Q で扉へ。廊下を走って最初の角か階段まで行くと追跡が終わる。<br>戦闘中は B か、選択中の近接武器をもう一度押すと武器一覧。７ で右の攻撃。０・１・３は左の武器だけを切り替える。右のチョークが切れても左の武器はそのまま。<br>R 黒板で補給　E 調べる　Esc メニュー・一時停止</p>'+
      '<p>先生の攻撃力は進級ごとに中１の６％分ずつ上がる。近くでは予告なしで攻撃してくる。離れて床に線が出たら横へ。落下地点の円からは外へ。「作戦」で今の先生の技と対処法を読める。</p>'+
      '<p>体育教師が登場した後に負けると武器は全部没収。教室の黒板でチョークを、忘れ物の机（Z）でほかの武器を無料で取り直せる。</p>'+
      '<h3>ワル度と寄り道</h3><p>指定外の服でおしゃれをすると毎年初回＋８、ゲーセンで１回＋５、J北祭のデートに＋12。食堂の見本を食べると体力が最大30回復し、ワル度＋20。弁当は最大'+S.maxBento+'個。空きがあれば１個もらえる。バレたら停学３日。</p>'+
      '<p>カバンでワル度を確認。上がると服装検査が厳しくなり、体育教師は次の攻撃を急ぎます。70以上で母親が呼び出されることも。</p>'+
      '<h3>セーブと再入学</h3><p>「新規ゲーム」は毎回別の記録。以前の主人公は「セーブ一覧」から選べます。'+
      (onlineEdition?'端末を替える前にメニューの「今すぐ同期」で確認し、次の端末で同じアカウントにログイン。昔の記録はログイン後の「セーブ一覧」から取り込めます。':'このファイルの記録は、開いたブラウザ内に保存します。別の端末でも遊ぶにはオンライン版でアカウントを作成してください。')+'</p>'+
      '<h3>卒業の条件</h3><p>赤い旗の事件を解決し、駅まで帰って進級しよう。黄色い印は主人公。教室の模擬戦は任意。負けたら保健室から出発し、カバンを取り戻そう。縦画面の「全景」で部屋全体を表示。「追従」で主人公を中心に拡大します。</p>',
      view==='title'?[guide,['タイトルへ',leave,'primary']]:[guide,['メニューへ',menu],['ゲームに戻る',leave,'primary']],{back:view==='title'?leave:menu,style:'notes'});
  }
  function teacherGuide(){
    const rows=Object.entries(JohokuCombat.teacherMoves).map(([id,m])=>
      '<tr'+(m===fight?.moves?' aria-current="true"':'')+'><th scope="row">'+S.teachers[id]+'</th><td>'+m.near+'</td><td>'+m.far+'</td></tr>');
    show('生徒手帳　／　帰宅部の作戦ノート','先生の技一覧',
      '<table><thead><tr><th scope="col">先生</th><th scope="col">近距離<small>予告なし</small></th>'+
      '<th scope="col">遠距離<small>床に予告</small></th></tr></thead><tbody>'+rows.join('')+'</tbody></table>'+
      '<p class="note">肉は高３の変身後に「三連パス」と「連帯責任」も使う。倉本先生とは互いに手を出さない。</p>',
      [['しおりへ戻る',howto,'primary']],{back:howto,style:'notes moveGuide'});
    sheet.querySelector('tr[aria-current]')?.scrollIntoView({block:'nearest'});
  }
  function credits(){
    show('制作メモ','思い出と創作の境目',
      '<p>卒業生の記憶から生まれた創作ゲームです。'+admissionDate+'に入学し、'+graduationMonth+'に卒業。土のグラウンドと当時の売店に、近年のJ北祭の教室図と公式写真を重ねました。学校の公式作品ではありません。</p>'+
      '<p class="note">月桂樹の中に白いＪと北。J北学園（J-Poku Gakuen）専用に描き起こした校章です。</p>'+
      '<p>先生たちの絵は、資料を参考に当時の姿を想像して描いています。役柄やせりふ、指導、校則、通学路での出来事はゲームのための創作です。</p>'+
      '<p class="note">公道の線形は <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> の道路データを加工（ODbL 1.0）。街並みには、国土交通省「<a href="https://www.mlit.go.jp/plateau/open-data/" target="_blank" rel="noopener">3D都市モデル（Project PLATEAU）東京都板橋区（2025年度）</a>」を加工して作成したデータを使用。道や建物を1999年のイメージに合わせて補っています。立体表示には Three.js（MIT）を使用しています。川島商店・旧ローソンの位置と外観は記憶をもとにした概略です。現地案内には使えません。</p>'+
      '<p class="note">'+(onlineEdition?'ログインすると保存した記録を別の端末でも開けます。':'ファイル版では主人公の名前と進行を、お使いのブラウザ内に保存します。')+'</p>',
      [['東大合格者のグラフ',()=>admissionRecord(credits)],['戻る',menu,'primary']],{back:menu});
  }
  const chronicle=[
    '小川と帰宅部を結成。名簿の裏に最初の下校時刻を記した。','大塚先生の補習を終え、柔道部顧問に投げられ、ヒャックマンから一本。やっと下校だ。',
    'リトマス紙をかわし、ヨウスケに検算を教わった。選抜クラスの連絡網が味方になった。','リレーの点呼が合わず、カノのひと言で決着は卒業の日に。J北祭で録った49脚の音を、澪が置いていった。',
    '「糖結」の角砂糖が大爆発。黒焦げのパジェロを残し、肉は徒歩で巡回中。','点呼表から「全員参加」が消えた。次の放課後は、一人ずつが決められる。'
  ];
  function journal(){
    const done=p.year-1+(S.nextStage(p)?0:1);
    show('生徒手帳　／　物語の記録','見学者名簿の裏',
      '<p>'+admissionDate+'。帰宅部まで「自主練は全員参加」。<br>入試では、この手の矛盾を指摘すると点がもらえた。</p>'+
      chronicle.slice(0,p.year).map((line,i)=>{
        const names=S.stages[i].slice(0,i<done?undefined:p.stage).map(s=>S.teachers[s.coach]).filter(Boolean);
        return '<p><strong>'+S.grade[i]+'　'+S.titles[i]+'</strong><br>'+
          (i<done?line:S.nextStage(p).line)+(names.length?'<br>出会った先生　'+[...new Set(names)].join('、'):'')+'</p>';
      }).join('')+
      (S.nextStage(p)?'<p>次の目標　<strong>'+S.nextStage(p).name+'</strong></p>':'')+
      '<p class="note">模擬戦を終えた教室 '+p.practiced.length+' / 45　・　川島商店のお菓子 '+p.treats+'個</p>',
      [['戻る',menu,'primary']],{back:menu,style:'notes'});
  }
  function mapDrawing() {
    const pts=list=>list.map(a=>a.join(',')).join(' ');
    const route=pts(R.survey.points);
    const [east,south]=R.survey.onMap(p.m);
    let svg='<svg aria-label="上板橋駅から学校までの通学路" viewBox="0 0 566 767" xmlns="http://www.w3.org/2000/svg">'+
      '<rect width="566" height="767" rx="18" fill="#e3e3ce"/><path d="M0,611L184,584L222,767H0ZM373 15L566 0V165L481 151Z" fill="#bacba1"/>';
    for(const s of R.survey.sideStreets)svg+='<polyline points="'+pts(s)+'" fill="none" stroke="#faf4df" stroke-width="13"/>';
    svg+='<path d="M0,14L540,214" stroke="#617688" stroke-width="12"/><path d="M0,14L540,214" stroke="#f7dda3" stroke-width="4" stroke-dasharray="10,10"/>'+
      '<path d="M0 338L566 534" stroke="#fffaf0" stroke-width="36"/><path d="M0 338L566 534" stroke="#b4a38d" stroke-width="28"/>'+
      '<polyline points="'+route+'" fill="none" stroke-linejoin="round" stroke="#fffef4" stroke-width="21"/>'+
      '<polyline points="'+route+'" fill="none" stroke-linejoin="round" stroke="#bc4d3d" stroke-width="10"/>'+
      '<path d="M354 463L311 447" stroke="#bd573a" stroke-width="6" stroke-dasharray="5 3"/>';
    const marks=[[120,86,238,47,'駅 南口'],[249,122,290,101,'踏切'],[263,245,87,259,'Ｔ字路'],[280,242,306,228,'第四小学校'],[293,418,48,403,'⑥ 川越街道'],[362,442,401,426,'⑦ 信号'],[329,729,350,744,'J北 正門']];
    for(const [x,y,tx,ty,name] of marks)svg+='<circle cx="'+x+'" cy="'+y+'" r="9" fill="#193348" stroke="#fff6da" stroke-width="3"/><text x="'+tx+'" y="'+ty+'" fill="#193348" font-size="26" font-weight="800">'+name+'</text>';
    svg+='<image x="153" y="14" width="80" height="35" href="'+stationBadge().src+'" style="image-rendering:pixelated"/><text x="19" y="116" fill="#1b7069" font-size="20">北口 MAGIC</text><path d="M318 451 L267 493" stroke="#207568" stroke-width="3"/><text x="39" y="516" font-size="23" fill="#1b7069">川島商店 ・ ローソン</text>'+
      '<text x="496" y="54" font-size="23" fill="#142b3e">北 ↑</text><circle cx="'+east+'" cy="'+south+'" r="17" fill="#ffbb41" stroke="#142b3e" stroke-width="5"/></svg>';
    return svg;
  }
  function routeMap(){
    const opts=[['戻る',leave],['川島商店に寄る',()=>startWalk(2,true),'','candy'],['道なりに歩く',()=>startWalk(1),'primary','walk']];
    show('上板橋　／　駅から校門まで約'+Math.round(R.length/10)*10+'m','いつもの通学路',
      '<div class="routeMap"><div>'+mapDrawing()+'<a class="note" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a></div>'+
      '<div><ol>'+R.stops.map((a,i)=>'<li value="'+(i===0?1:i+2)+'">'+(i===0?'上板橋駅 南口':a.name)+'<br><small>'+a.go+'</small></li>'+
        (i===0?'<li>線路沿いの商店街<br><small>そのまま直進</small></li>':'')).join('')+
      '</ol><p class="note">黄色が現在地。⑥〜⑦のJ北側に川島商店と昔のローソン。信号を渡った先の店へ寄れる。北口へは南口に戻って駅の連絡通路へ。</p>'+
      '<p class="note">ゲーム内では住宅街を短縮しています。実際の道案内には使えません。</p></div></div>',opts,{back:leave,style:'wide'});
  }
  function badge(id,text){return '<span class="badge">'+icon(id)+text+'</span>';}
  function styleOption(actions,backTo){
    if(p.year<5)return '';
    if(p.bald)return '<p class="note">髪が伸びたら、また鏡を見てみよう。</p>';
    if(p.makeover)return '<span class="badge">イメチェン済み</span>';
    const label=[0,3].includes(p.face)?'メガネを外して髪を整える':'髪型を整える';
    const preview=()=>{
      const gain=Math.min(10,100-p.bad);
      show('身支度　／　高２から','イメチェン',
        '<div class="mirror"><figure><canvas id="beforeStyle" width="210" height="210"></canvas><figcaption>今の姿</figcaption></figure>'+
        '<span>→</span><figure><canvas id="afterStyle" width="210" height="210"></canvas><figcaption>イメチェン後</figcaption></figure></div>'+
        '<p>'+label+'。<strong>好感度 ＋1　ワル度 ＋'+gain+'</strong></p>'+
        '<p class="note">この髪型で卒業まで過ごす。坊主の間だけはおあずけ。</p>',
        [['今のまま',backTo],['イメチェンする',()=>{
          const change=S.mischief(p,'makeover');
          if(!change.used)return;
          save();hud();sound('stamp');
          motherVisit(()=>{backTo();tell('小川「どなたですか？　……お前かよ！」');});
        },'primary']],{back:backTo});
      portrait(byId('beforeStyle'),'hero');
      portrait(byId('afterStyle'),'hero',{...p,makeover:true});
    };
    return listButton(actions,preview,label,false,'paper');
  }
  function wardrobe(){
    const actions=[],resume=auto,shops=toShop;
    const extra=p.styleYear===p.year?0:Math.min(8,100-p.bad);
    let body='<p>詰め襟の下は何にする？　携帯はカバンへ。<br><strong>ワル度 '+p.bad+' / 100</strong>　指定外は毎年、初回＋８。</p><div class="outfits">';
    const mirror=styleOption(actions,wardrobe);
    if(mirror)body='<div class="row">'+mirror+'</div>'+body;
    const choices=Object.keys(S.styles).filter(id=>S.wearable(p,id));
    for(const id of choices){
      const {name}=S.styles[id],favor=S.favor({...p,outfit:id});
      const risk=S.risk({bad:p.bad+extra},id);
      body+=listButton(actions,()=>{
        S.prepare(p,id);
        const {gain}=S.mischief(p,'style');save();
        motherVisit(()=>{
          tell(name+'　携帯を収納。'+(favor?'　好感度＋'+favor:'　服装検査も安心。')+(gain?'　ワル度＋'+gain:''));
          if(resume)startWalk(resume,shops);
        });
      },'<canvas id="fit-'+id+'" width="160" height="212"></canvas><span>'+name+'</span><small>'+bagName(id)+'</small><small>好感度 ＋'+favor+'</small><small>発見率 '+Math.round(risk*100)+'％</small>',id===p.outfit&&p.tidy,'paper');
    }
    custom('第一ボタン、よし。　／　身支度','学ランの着こなし',
      body+'</div><p class="note">好感度が上がると、高１のJ北祭で澪の反応が変わる。発見率は着替えた後、校門で服を注意される確率。ワル度70以上で母親呼び出しの可能性あり。</p>',actions);
    for(const id of choices){
      JohokuPeople.draw(byId('fit-'+id).getContext('2d'),80,202,{kind:'hero',face:p.face,makeover:p.makeover,height:191,dir:Math.PI*.75,outfit:id,bald:p.bald,t:1});
    }
  }
  function listButton(actions,fn,body,active=false,style='gear'){
    actions.push(['',fn]);
    return '<button type="button" class="'+style+(active?' active':'')+'" data-i="'+(actions.length-1)+'"'+(!fn?' disabled':'')+'>'+body+'</button>';
  }
  function custom(tag,title,body,actions,exit=leave) {
    // Inline inventory entries share the keyboard handling of ordinary choices.
    show(tag,title,body,[],{style:'wide',back:exit});menuItems=actions;
    const close=document.createElement('button');close.className='primary';
    close.textContent='戻る';close.dataset.i='back';sheet.querySelector('.choices').append(close);
  }
  function saveLoadout(){
    if(!fight){save();return;}
    if(encounter?.omura)return;
    // Persist intentional selections, not the current fight's loot, injuries or spent items.
    const start=JSON.parse(checkpoint);
    if(start.weapons.includes(p.melee))start.melee=p.melee;
    if(!p.weapon||start.weapons.includes(weaponSlots()[p.weapon]))start.weapon=p.weapon;
    start.rightAction=S.rightAction(start,p.rightAction);
    checkpoint=JSON.stringify(start);
    book.save(start);
  }
  function weaponMenu(){
    const actions=[],battle=!!fight,current=weaponSlots()[p.weapon];
    let content='<div class="gearGrid">';
    for(const [id,tool] of Object.entries(weapons)){
      const blocked=weaponBlock(id),selected=id===current;
      content+=listButton(actions,blocked?null:()=>{
        if(JohokuCombat.melee[id])p.melee=id;
        p.weapon=weaponSlots().indexOf(id);
        saveLoadout();
        if(!battle)inventory();
      },icon(weaponIcon(id))+'<span>'+tool.name+(selected?'　使用中':'')+
        '<small>'+(blocked||tool.hint)+'</small></span>',selected);
    }
    content+='</div><p class="note">３で最後に選んだ近接武器に持ち替える。'+
      (encounter?.outside?'廊下ではチョークを補給できない。':stage?.kind==='campus'?'通路ではチョークを補給できない。':battle&&fight.isSenior?'先輩に勝つまで黒板は使えない。':'')+'</p>';
    if(missingTools().length||!p.weapons.includes('chalk'))content+='<p class="note">教室の黒板でチョークを補給。ほかの武器は忘れ物の机で探そう。</p>';
    custom(battle?'戦闘を一時停止中':'帰宅部　／　持ち物','武器を選ぶ',content,actions,battle?leave:inventory);
  }
  function rightMenu(){
    const actions=[],current=S.rightAction(p);
    let content='<p class="note">右クリック、右端の絵、または７で発動。左の武器と６の習得技はそのまま。技の待ち時間は共通です。</p>';
    for(const [label,ids] of [['範囲技・所属技',['area','special']],['習得技',p.learned],['武器',['fist',...p.weapons]]]){
      if(!ids.length)continue;
      content+='<h3>'+label+'</h3><div class="gearGrid">';
      for(const id of ids){
        const {name,icon:art,hint}=actionInfo(id);
        content+=listButton(actions,()=>{
          p.rightAction=id;
          saveLoadout();
          if(!fight)inventory();
        },icon(art)+'<span>'+name+(id===current?'　使用中':'')+'<small>'+hint+'</small></span>',id===current);
      }
      content+='</div>';
    }
    custom(fight?'戦闘を一時停止中':'帰宅部　／　持ち物','右の攻撃を選ぶ',content,actions,fight?leave:inventory);
  }
  function skillTree(exit=leave){
    const actions=[],points=S.unspent(p);
    let body='<p class="note">レベル２から７まで、上がるたびに１点。技を１つ選んで覚え、そのまま装備します。覚えた技の切り替えは無料。</p><div class="branches">';
    for(const [name,first,second] of [['打撃','combo','hook'],['防御','guard','counter'],['遠投','scatter','return']]){
      body+='<section><h3>'+name+'</h3>';
      for(const id of [first,second]){
        const t=S.techniques[id],known=p.learned.includes(id),ready=!t.requires||p.learned.includes(t.requires);
        const active=id===p.technique;
        const status=active?'装備中':known?'付け替え':!ready?'基本技が必要':p.level<t.level?'Lv.'+t.level+'から':points?'習得 １点':'残り０点';
        const enabled=known||points&&ready&&p.level>=t.level;
        body+=listButton(actions,enabled?()=>{
          if(S.learn(p,id)){sound('stamp');save();skillTree(exit);}
        }:null,icon(moveIcons[id])+'<strong>'+t.name+'</strong><small>'+t.desc+'</small><span>'+status+'</span>',active,'move paper');
        if(id===first)body+='<i aria-hidden="true">↓</i>';
      }
      body+='</section>';
    }
    body+='</div><p class="note">戦闘では「６」で発動。基本技は３秒、応用技は５秒で再使用。部活技「５」と一緒に使えます。</p>';
    custom('技の習得　／　Lv.'+p.level,'技の木　残り '+points+' 点',body,actions,exit);
  }
  function inventory(){
    const actions=[];
    let content='<div class="row">'+badge('bento',bentoCount())+badge('chalk','チョーク '+p.chalk+' / 12')+
      badge('phone',({held:'没収中',visible:'携帯が見えている',hidden:'携帯を収納'})[p.phone])+badge('coin',p.money+'円')+'</div>';
    const current=weaponSlots()[p.weapon],team=S.clubs[p.membership];
    content+='<div class="row">'+badge('skill-'+p.membership,team.name+'　'+team.skill)+listButton(actions,clubMenu,'部活・同盟',false,'paper')+'</div>';
    content+='<div class="row">'+badge(weaponIcon(current),'左　'+weapons[current].name)+
      listButton(actions,weaponMenu,'武器を選ぶ',false,'paper')+'</div>';
    const right=actionInfo(S.rightAction(p));
    content+='<div class="row">'+badge(right.icon,'右　'+right.name)+
      listButton(actions,rightMenu,'右の攻撃を選ぶ',false,'paper')+'</div>';
    content+='<div class="row">'+badge(moveIcons[p.technique]||'fist',(S.techniques[p.technique]?.name||'技　未装備')+'　残り '+S.unspent(p)+' 点')+
      listButton(actions,()=>skillTree(inventory),'技の習得',false,'paper')+'</div>';
    content+='<div class="row">'+badge('book','ワル度 '+p.bad+' / 100')+'母親呼び出し '+p.summons+'回　停学 '+p.suspensions+'回</div>'+
      '<p class="note">ワル度が高いほど服装検査が厳しく、体育教師の攻撃間隔も短くなる。70以上は母親呼び出し注意。</p>';
    content+='<div class="row">'+badge('uniform',S.styles[p.outfit].name)+'　好感度 ＋'+S.favor(p)+styleOption(actions,inventory)+'</div>';
    if(S.hasSugar(p))content+='<div class="row">'+badge('candy','魔法の角砂糖 ×1')+'第1化学室でチョウサ先生からもらった。「糖結注意」の札に反応する。</div>';
    if(p.festival==='stars')content+='<div class="row">'+badge('train','J北祭の切符　彼女の澪と一枚ずつ')+'</div>';
    if(p.clothes.length){
      content+='<div class="row">'+S.goods.counter.filter(g=>p.clothes.includes(g.id)).map(g=>badge(g.id,g.name)).join('')+'</div>';
      content+='<p class="note">指定のシャツとセーターは登校時に「身支度」で選べる。道着は稽古のときだけ自動で着る。</p>';
    }
    content+='<h3>校訓の成長　残り '+p.points+' 点</h3><div class="keyGrid">';
    S.skills.forEach(([name,desc],i)=>{
      content+=listButton(actions,p.points?()=>{S.allocate(p,i);save();inventory();}:null,
        name+' ＋'+p.ability[i]+'<small>'+desc+' / 点</small>',false,'paper');
    });
    content+='</div><h3>武器とは別に装備を１個選ぶ</h3><div class="gearGrid">';
    for (const id of p.owned){
      const [name,eff,gag]=S.gear[id];
      content+=listButton(actions,()=>{p.equipped=id;save();inventory();},
        icon(id)+'<span>'+(p.equipped===id?'装備中　':'')+name+'<small>'+eff+'</small><em>'+gag+'</em></span>',p.equipped===id);
    }
    if(!p.owned.length)content+='<small>校内の戦利品をここにしまう。</small>';
    content+='</div>';
    custom('帰宅部　／　Lv.'+p.level,'<span data-pupil></span>の'+bagName(),content,actions);
  }
  const teams=[
    [1,'陸上部','track','走る前に帰りの電車を調べてくれた。'],
    [1,'バドミントン部','soccer','体育館の風向きを味方にする。'],
    [2,'柔道部','judo','畳の外まで受け身を教えに来た。'],
    [2,'剣道部','kendo','号令よりでかい「メーン！」が響く。'],
    [2,'少林寺拳法部','shorinji','手を貸してくれと頼んだら、両手が来た。'],
    [3,'選抜クラス','study','走るのは苦手。数字が違うと最前列に来る。'],
    [4,'サッカー部','soccer','居残り命令ごとオフサイドにする。'],
    [4,'アメフト部','rugby','高入生のカノを先頭に壁を作る。'],
    [4,'ハンドボール部','hand','号令が出る前に笛を弾く。'],
    [2,'弓道部','archery','窓際から最後列まで、チョークを届ける。'],
    [4,'バスケ部','basket','チャイムと同時に速攻をかける。'],
    [4,'テニス部','soccer','遠くまで振り回すのが得意。'],
    [6,'ラグビー部','rugby','みんなで残る。帰りたい奴を帰すために。']
  ];
  const support={basket:'移動速度＋５％',archery:'チョークの射程＋25％',judo:'最初の一撃を防ぎ、近くの敵の足を止める',kendo:'大将の登場時に30ダメージを与え、２秒足止め',shorinji:'攻撃３回ごとに12ずつ２連撃',track:'移動速度＋５％',soccer:'開始15秒間、敵の移動速度を20％下げる',hand:'最初の号令を２秒間止める',rugby:'一撃だけ肩代わり',study:'ボスの予告＋0.21秒、計算ミスの隙＋１秒'};
  function clubMenu(){
    const current=S.clubs[p.membership],actions=[];
    let body='<div class="clubTop"><p><strong>所属　'+current.name+'　／　'+current.skill+'</strong><br>５で発動、８秒で再使用。転部すると今の技は交代。<br>応援　'+(p.ally||'なし')+'　自分の技と同時に使えます。</p>'+
      listButton(actions,teamMenu,'同盟・応援を選ぶ',false,'paper')+'</div><div class="gearGrid clubs">';
    for(const [id,t] of Object.entries(S.clubs)){
      const here=p.membership===id;
      body+=listButton(actions,()=>{
        S.join(p,id);save();sound('stamp');
        speak(t.name+'　'+t.line,'student',clubMenu,6,'部活');
        tell(t.skill+'　'+t.desc,3.8);
      },icon('skill-'+id)+'<span>'+t.name+(here?'　所属中':'')+'<small>'+t.skill+'　／　'+t.desc+'</small></span>',here);
    }
    custom('放課後　／　入部・転部はいつでも自由','自分の部活を選ぶ',body+'</div>',actions);
  }
  function teamMenu(){
    const actions=[];
    let body='<p>同盟相手を一つ選ぶと応援に来る。自分の所属と必殺技は変わらない。進級で仲間が増える。柔道部・剣道部・弓道部・バスケ部・少林寺拳法部は「寄り道」の手合わせに勝てば中１から同盟を組める。</p><div class="gearGrid">';
    for(const [year,name,id,quote] of teams) {
      const ready=year<=p.year||p.sparred.includes(id);
      body+=listButton(actions,ready?()=>{p.club=S.martial[id]?.support||id;p.ally=name;save();tell(name+'と同盟。'+support[id]);}:null,
        (S.martial[id]?icon(id==='shorinji'?id:['basket','archery'].includes(id)?'skill-'+id:id+'Gi'):'')+'<span>'+name+(ready?(p.ally===name?'　同行中':''):'　'+S.grade[year-1]+'〜')+'<small>'+support[id]+'</small><em>'+quote+'</em></span>',p.ally===name);
    }
    body+=listButton(actions,()=>{p.club=p.ally='';save();tell('今日は帰宅部だけで出発');},'応援なし',!p.club);
    custom('見学者名簿の裏　／　部活と選抜クラス','同盟相手の連絡網',body+'</div>',actions,clubMenu);
  }
  function practiceMenu(){
    const actions=[];
    let body='<p class="note">教室を選ぶと扉の前まで案内します。赤い印が次の目的地。入るまでは自由に歩けます。</p><div class="keyGrid">';
    for(let j=1;j<=6;j++)body+=listButton(actions,()=>{selected=j;practiceMenu();},S.grade[j-1],j===selected,'paper');
    body+='</div><div class="keyGrid">';
    for(let j=1;j<=(selected<=3?6:9);j++){
      const label=JohokuCampus.label(selected,j);
      const room=H.room(label),name=H.duty(label);
      const marked=label===S.nextStage(p)?.room;
      const duty=label===JohokuCombat.geographyRoom?'社会科の模擬戦':H.senior(room,p.year)?'<strong>'+name+'先輩と対決</strong>':'日直 '+name;
      body+=listButton(actions,()=>goToRoom(label),label+' '+room.floor+'階<small>'+
        (marked?'◆ ':p.practiced.includes(label)?'✓ ':'')+room.tag+'</small><small>'+duty+'</small>',marked,'paper');
    }
    custom('校内図　／　全45クラス','どの教室を見に行く？',body+'</div>',actions);
  }
  function facilities(){
    const actions=[];
    let body='<p>今日はどこへ寄って帰る？</p><div class="gearGrid">';
    for(const [id,name,note,art] of [
      ['counter','売店','共通棟３階　校章入りシャツ・道着','crestShirt'],
      ['nurse','保健室','共通棟２階　ベッドで休む','bento'],
      ['canteen','食堂','食券、弁当、二度目の昼飯','bento'],
      ['junior','中学棟の中庭','自販機と十円玉','tea'],
      ['senior','高校棟の中庭','自販機と木陰のベンチ','sportsDrink'],
      ['computer','ＰＣルーム','高校棟５階　'+(p.owned.includes('disk')?'通信復旧済み':'49台目の幽霊'),'disk'],
      ['geography','社会科の模擬戦',JohokuCombat.geographyRoom+'　ガンダム（RX-78-2）','map'],
      ['archery','弓道部','弓道場　的当ての手合わせ','skill-archery'],
      ['shorinji','少林寺拳法部','高2D組　連撃の手合わせ','shorinji'],
      ['judo','柔道部','柔道場　投げの手合わせ','judoGi'],
      ['kendo','剣道部','剣道場　面の手合わせ','kendoGi'],
      ['library','図書館','共通棟２階　古い卒業写真','board'],
      ['gym','体育館','共通棟３階　バスケ部','walk']
    ]){
      body+=listButton(actions,()=>visit(id),icon(art)+'<span>'+name+'<small>'+note+'</small></span>');
    }
    custom('J北学園　／　校内図','寄り道',body+'</div>',actions);
  }
  function purchase(place,backToScene=leave){
    const clothes=place==='counter',drinks=place==='vending',street=place==='lawson';
    const [tag,title,tip]={
      counter:['共通棟３階　／　Ｋ３１２','売店','シャツとセーターは次の登校時に「身支度」で選ぼう。道着は稽古のときに自動で着る。'],
      canteen:['昼休み　／　食券売場','食堂','ランチはここで食べる。弁当はカバンに入れて、戦闘中に４で食べよう。'],
      vending:[sights[view]?.[0]+'　／　飲み物','自動販売機','小川「もう一本当たるって書いてあるだろ。あれが俺の第一志望」'],
      lawson:['川越街道　／　川島商店の隣','ローソン','牛乳はその場で飲む。弁当はカバンに入れて持ち帰れる。']
    }[place];
    const actions=[];
    let body='<p>お小遣い　<strong>'+p.money+'円</strong>'+
      (clothes?'':('　　体力 '+p.hp+' / '+p.maxHp+(drinks?'':'　　'+bentoCount())))+'</p><div class="gearGrid">';
    for(const item of S.goods[place]){
      const {name,id,price,food,hp}=item;
      const owned=clothes&&p.clothes.includes(id);
      const desc=item.desc||(food&&p.bento+food>S.maxBento?'空きが'+food+'個分必要':food?'弁当 ＋'+food+'個':'体力 ＋'+(hp||'20〜50'));
      const art=clothes||drinks||id==='milk'?id:'bento';
      body+=listButton(actions,S.canBuy(p,place,item)?()=>{
        const before=p.hp;
        if(!S.buy(p,place,id))return;
        sound('tap');save();
        if(!street)backToScene();
        tell(name+'　'+(clothes?'購入済み':food?desc:'体力 ＋'+(p.hp-before)));
      }:null,icon(art)+'<span>'+name+'　'+(owned?'購入済み':price+'円')+'<small>'+desc+'</small></span>',owned);
    }
    custom(tag,title,body+'</div><p class="note">'+tip+'</p>',actions,backToScene);
  }
  function snackShop(){
    const actions=[];
    let html='<p>「ここで食べてく？」　みんな、袋を開ける前から手を出している。</p><p><strong>残り '+p.money+' 円</strong>　体力 '+p.hp+' / '+p.maxHp+'</p><div class="gearGrid">';
    S.snacks.forEach((s,i)=>{
      html+=listButton(actions,p.money>=s.price?()=>{
        const before=p.hp,first=p.snackYear!==p.year;
        if(!S.snack(p,i))return;
        sound('crunch');
        hero.message='ひとくち、くれよ！';save();paint();
        scene('店先で'+s.name+'を食べた',s.line+'<br><strong>体力 ＋'+(p.hp-before)+(first?'　みんなで寄り道　最大体力 ＋５':'')+'</strong>',[
          ['もう一個',snackShop],['店の前でしゃべる',chatShop],['通学路に戻る',leavePlaza,'primary']
        ],'student','川越街道　／　川島商店　−'+s.price+'円');
      }:null,icon('snack'+i)+'<span>'+s.name+'　'+s.price+'円<small>ここで食べる　体力＋'+s.hp+'</small></span>');
    });
    custom('J北側　／　ローソンの隣','川島商店の駄菓子',html+'</div><p class="note">'+(p.snackYear!==p.year?'この学年で初めての買い食いなら最大体力＋５。':'今年も店先に集合。次の学年でまた最大体力が上がる。')+'</p>',actions);
  }
  function chatShop(){
    const lines=[
      '「帰宅部なのに、なんでお前、毎日ここで部活してんの？」',
      '「『買い食い禁止』ってさ、買うのと食うの、どっちでアウトなんだ？」',
      'ヨウスケ「商店の前で偶然会う作戦、もう９日目だぞ。誘えよ」',
      'カノ「ここ学食より知ってる奴多いんだけど」',
      '小川「角砂糖はお菓子に入りますか」　ヨウスケ「今回は装備に入る」',
      '「受かったらまたここな」　どこの大学かは、誰も聞かなかった。'
    ];
    info('帰宅部 川越街道支部',lines[p.year-1],leave,'student','もう少しいる');
  }
  let toShop=false;
  function startWalk(speed,shops=false){
    stopInput();toShop=shops;
    if(shops&&Math.abs(p.m-R.shopTurn)<14){visitPlaza('sweets');return;}
    auto=speed;
    if(shops)p.shopStop=-1;
    hero.goal={m:shops?R.shopTurn:p.direction>0?R.length:0,side:0};
  }
  function visitPlaza(dest){
    if(dest==='sweets'&&p.direction<0&&!p.omuraPaid)return playMemory('omura',()=>visitPlaza(dest));
    if(dest==='sweets')p.shopStop=p.trip;
    enter(dest,true);
  }
  function leavePlaza(){
    const store=view==='sweets';enter('road',true);
    if(store)tell(p.direction===1?'次は、正門で身だしなみ検査。':'上板橋駅まで、もうひと歩き。');
  }
  function endOfRoad(){
    stopInput();p.m=0;p.side=0;save();
    scene('お疲れ、帰宅部。',chronicle[p.year-1]+'<br>明日も帰れるように、今日はちゃんと帰ろう。',[
      ['北口に寄る',()=>visitPlaza('north'),'','arcade'],['次の学年へ',advance,'primary','school']
    ],'student',S.grade[p.year-1]+'　／　上板橋駅 南口');
  }
  function advance(){
    if(p.direction!==-1||p.m>16||S.nextStage(p))return;
    S.nextYear(p);selected=p.year;
    enter('road',true);
    const lines=['','静座の最中に携帯が鳴った。誰の携帯かは、まだ誰も知らない。','今日から高校棟だ。ヨウスケの机に模試の答案と「今度みんなで」の下書きが積んである。','高入生が３クラス合流。廊下がいきなり９クラス分になった。','昨日まで別のクラスだった高入生と同じ教室。白いパジェロの主も、今日わかる。','新入生の見学者名簿に、まだ背番号の欄がある。あの春、小川が俺の名前を書いたのと同じ紙だ。今日だけは、チャイムが鳴っても帰らない。'];
    info(S.grade[p.year-1]+'の春',lines[p.year-1],leave,'student','登校する');
  }
  function motherVisit(after=leave){
    if(!p.motherDue)return after();
    const exchange=p.summons===1?
      '風邪の母が、首に長ネギを巻いて来た。</p><p>母「先生、このワル度って偏差値ですか」<br>体育教師「違います」<br>母「道理で。模試じゃ見ない数字です」':
      '母はまた、首に長ネギを巻いて来た。</p><p>体育教師「また風邪ですか？」<br>母「いえ。うちではこれが面談の正装です」';
    show('保護者面談　／　ワル度 '+p.bad+'　・　'+p.summons+'回目','母親呼び出し',
      '<img class="portrait" alt="首に長ネギを巻いた母"><div><p>'+exchange+'</p>'+
      '<p class="note">面談で１日経過。帰り道、母が小声で「おなかすいたでしょ。コロッケ、半分こしよっか」</p></div>',
      [['面談を終える',()=>{S.meetMother(p);save();after();},'primary']],{style:'mother'});
    sheet.querySelector('img.portrait').src=byId('motherArt').src;
  }
  function gate(){
    const a=S.inspect(p);
    const shaved=a.scolded&&p.scolded%3===0;
    if(shaved){p.bald=true;p.baldDays=3;p.shaves++;}
    trip=hall=inside=null;
    freeWalk();
    const line=a.phone?a.remark+'　携帯を没収された。':
      a.caught?(p.bad>=70?'肉「顔パスだ。お説教の列へ直行！」':'肉に指定外の服が見つかった。校門でお説教。'):
      a.scolded?'肉「第一ボタン！」　襟を直して校門を通過。':'肉「第一ボタン、よし！」　校門を通過した。';
    const notice=line+(shaved?'　お説教３回で坊主に。':'');
    tell(notice,Math.max(3.8,notice.length*.115));
  }
  function rival(afterOmura){
    stopInput();save();checkpoint=JSON.stringify(p);
    if(afterOmura){
      // A replay can start in a classroom. Only the first loss costs pocket money.
      p={...JSON.parse(checkpoint),m:R.shopTurn,side:0,direction:-1,threat:null};
      enter('road');
    }
    hero.fallen=null;
    encounter=JohokuEncounters.road(p,!!afterOmura);
    const adult=encounter.adult;
    stage=afterOmura?{kind:'street',name:recollections.omura.name,label:'川島商店の隣',face:'rival',afterOmura,
      line:'大村先輩「まだこっち見てんな。やるか？」　小川「おい、先輩、カバン置いてないぞ」'}:
      {kind:'street',name:adult?'肩がぶつかった':'かつあげに遭遇',label:R.district(p.m),
      line:adult?'「おい、どこ見て歩いてんだ！」　肩を引いたら横によけよう。道を走って離れてもいい。':
        '他校生「なあ、百円持ってない？」　２人に道をふさがれた。赤い帯の横へよけて反撃するか、走って逃げよう。'};
    fight=JohokuCombat.create({kind:'street',label:stage.label,year:p.year,profile:p,
      space:encounter,onToast:tell,onSound:sound});
    waiting=afterOmura?1.25:2.4;
    speak(stage.line,adult?'passer':'rival',brief,afterOmura?3.4:7,'作戦');hud();
  }
  function finishStreet(result){
    if(encounter.omura){
      const next=stage.afterOmura;
      endAction();
      p=JSON.parse(checkpoint);
      const replay=p.omuraPaid,taken=S.omuraResult(p);
      if(!p.memories.includes('omura'))p.memories.push('omura');
      enter('memory');
      save();
      const cost=replay?'再戦なので所持金は変わらない。':taken?'大村先輩に'+taken+'円取られた。':'財布は空っぽだった。';
      scene('大村先輩に完敗',recollections.omura.outro+'<br>先輩は最後までカバンを地面に置かなかった。<br><strong>'+cost+'</strong>',
        [['先へ',next,'primary']],'rival',recollections.omura.site);
      return;
    }
    const adult=encounter.adult,cost=S.streetResult(p,result);
    hero.dir=fight.player.dir;
    endAction();save();hud();
    if(result==='won')sound('stamp');
    tell(adult?(result==='won'?'通行人「悪かったよ」　道が空いた。':result==='escaped'?'角を曲がると声は遠ざかった。':'見かねた店主に助けられた。体力を半分まで回復。'):
      result==='won'?'不良たちが引き下がった。次の通学では向こうが道を譲る。':
      result==='escaped'?'振り切った！　制服を覚えられたようだ。':
      '財布から'+cost+'円取られた。体力を半分まで回復。顔も覚えられた。',4);
  }
  function walking(dt,x,y){
    if(x||y){auto=0;hero.goal=null;toShop=false;}
    if(!x&&!y&&!hero.goal){hero.moving=false;crowd.step(dt,p);return;}
    const old=R.position(p);
    const speed=auto===2?165:auto?17:running()?16:8.5;
    const event=crowd.travel(dt,p,{x,y,goal:hero.goal},speed*dt);
    const a=R.position(p),dx=a.x-old.x,dy=a.y-old.y;
    const d=Math.hypot(dx,dy);
    hero.moving=d>.001;
    if(hero.moving){
      const step=Math.floor(hero.phase/Math.PI);
      hero.dir=Math.atan2(dy*.72,dx);hero.phase+=dt*(speed>10?13:8.9);
      if(auto!==2&&Math.floor(hero.phase/Math.PI)!==step)sound('foot');
    }
    if(event) {
      if(event==='gate'){stopInput();gate();}
      if(event==='station')endOfRoad();
      if(event==='rival')rival();
      if(event==='yield')tell('「あ、あの学ラン……」　前に会った２人が道を空けた。');
      if(event==='sweets'){
        const go=auto;
        if(p.direction<0&&!p.omuraPaid)playMemory('omura',()=>atSweets(go));
        else atSweets(go);
      }
    }else if(hero.goal&&p.m===hero.goal.m&&p.side===hero.goal.side){
      hero.goal=null;hero.moving=false;auto=0;
    }
    if(now>nextSave){save();nextSave=now+1.2;}
  }
  function atSweets(go){
    p.shopStop=p.trip;save();
    if(toShop){toShop=false;visitPlaza('sweets');return;}
    if(p.year===1||p.treats===0||go===2){
      scene('川島商店、寄ってく？','信号を渡ったJ北側。昔のローソンの隣で、制服姿の連中がお菓子の袋を回している。<br>小川「みんな帰るはずなのに、ここで全員に会うんだよな」',[
        ['先へ進む',()=>{if(go)startWalk(go);}],['店先へ',()=>visitPlaza('sweets'),'primary','candy']
      ],'student','川越街道　／　⑥〜⑦の寄り道');
    }else tell('川島商店の前だ。Ｅで店先へ。',2.5);
  }
  function playArcade(){
    if(p.money<100){
      info('100円玉が足りない','店員「見ていくだけでもいいよ」　学校の模擬戦でもお小遣いを集められるよ。',()=>enter('north',true),'clerk','外に出る');
      return;
    }
    p.money-=100;S.mischief(p,'arcade');p.place='north';save();
    arcade=JohokuArcade.create();enter('arcade');
  }
  function arcadeRound(dt,dx){
    const before=arcade.status;
    arcade.step(dt,dx,axis,fireTap);fireTap=false;
    if(arcade.status!==before&&['won','lost'].includes(arcade.status)){
      p.arcadeBest=Math.max(arcade.score,p.arcadeBest);
      if(arcade.status==='won'){
        const loot=S.award(p,'box');p.arcadeWin=true;
        tell('15枚撃破！　'+loot,4);
      }
      save();hud();
    }
  }
  function campus(){
    // Inspect the current walk without changing scene, save position or target.
    const next=S.nextStage(p),destination=indoorGoal(next);
    const objective=walkObjective();
    selected=hall?.near?.year||p.year;
    let wing=hall?.anchor.wing||'',floor=hall?.anchor.floor||1;
    const goal=destination?H.wingName(destination.wing)+' '+destination.floor+'階　'+destination.label:
      spotName(objective)||next?.name||'正門';
    const options=['','junior','common','senior'].map(k=>'<button type="button" data-wing="'+k+'">'+(H.wingName(k)||'全体')+'</button>');
    const body='<nav class="wings" aria-label="棟を表示">'+options.join('')+'</nav>'+
      '<nav class="levels" aria-label="階を表示"></nav><div class="plan"></div>'+
      '<div class="legend"><span>◆ 現在地</span><strong>⚑ '+goal+'</strong></div>';
    show('J北学園','校内図',body,[['教室一覧',practiceMenu],['寄り道',facilities],['戻る',leave,'primary']],{style:'atlas',back:leave});
    const levels=sheet.querySelector('.levels'),wings=sheet.querySelector('.wings');
    function redraw(){
      for(const btn of wings.children)btn.setAttribute('aria-pressed',btn.dataset.wing===wing);
      let buttons='';
      if(wing){
        for(let n=1;n<=(wing==='junior'?3:5);n++){
          buttons+='<button type="button" data-floor="'+n+'" aria-pressed="'+(n===floor)+'">'+n+'階</button>';
        }
      }
      levels.innerHTML=buttons;
      sheet.querySelector('.plan').innerHTML=JohokuCampus.diagram({
        wing,floor,actor:trip?.actor,hall,objective,target:destination?.label,practiced:p.practiced
      });
    }
    wings.onclick=e=>{
      if(e.target.dataset.wing===undefined)return;
      wing=e.target.dataset.wing;
      floor=wing===hall?.anchor.wing?hall.anchor.floor:wing===destination?.wing?destination.floor:1;
      redraw();
    };
    levels.onclick=e=>{
      if(!e.target.dataset.floor)return;
      floor=Number(e.target.dataset.floor);redraw();
      levels.children[floor-1].focus({preventScroll:true});
    };
    redraw();
  }
  function freeWalk(){
    if(!trip)trip=walkFrom(p.outside);
    enter('walk',true);
    hall=inside=null;
  }
  function indoorGoal(next){
    return next?.kind==='turf'?H.staffroom:next?.kind==='pool'?H.services.pool:H.room(next?.room);
  }
  function walkObjective(){
    const next=S.nextStage(p);
    if(!next)return 'gate';
    if(next.spot)return next.spot;
    return indoorGoal(next)?.wing||{festival:'passage',dojo:'budo',relay:'field',soccer:'field'}[next.kind];
  }
  const spot=id=>(trip?.spots||JohokuWalk.spots).find(s=>s.id===id);
  const spotName=id=>spot(id)?.name;
  const onPitch=s=>s&&['relay','soccer'].includes(s.kind);
  const venue={pool:'温水プール',festival:'吹き抜け',dojo:'柔道場',relay:'グラウンド',turf:H.staffroom.label,soccer:'グラウンド'};
  function fieldRivals(){
    const next=S.nextStage(p);
    return !fight&&!p.bag&&onPitch(next)?JohokuCombat.fieldRivals(next.kind):[];
  }
  function atVenue(){
    const next=S.nextStage(p);
    if(next?.kind==='turf')return view==='office'&&office.atDesks;
    if(next?.kind==='dojo'||next?.spot==='budo')return view==='study'&&inside?.activity==='judo';
    if(next?.spot==='kendo'&&next.exam)return view==='study'&&inside?.activity==='kendo';
    if(next?.kind==='pool')return view==='corridor'&&hall?.near?.link==='pool';
    return view==='walk' && next && !next.room && trip.near?.id===walkObjective();
  }
  function openHall(label,pos){
    hall=H.create(label,pos);inside=null;
    flight=Number.isFinite(pos?.stair)&&hall.near?.link==='stairs'?H.flight(hall.near,pos.stair):null;
    selected=hall.anchor.year||p.year;
    enter('corridor',true);
  }
  function foyer(wing,link='exit',target){
    hall=H.fromEntrance(wing,link);
    inside=flight=null;
    selected=hall.anchor.year||p.year;
    enter('corridor',true);
    if(target&&target.spot!==wing)follow(target);
  }
  function exitHall(id,target){
    // The outdoor actor is placed on the other side of this very door.
    const exit=id==='passage'?JohokuWalk.upper[hall.anchor.wing]:spot(id);
    trip=walkFrom(exit);
    freeWalk();
    if(target&&target.spot!=='outside')follow(target);
  }
  function visit(id){
    if(id==='geography')return goToRoom(JohokuCombat.geographyRoom);
    if(id==='shorinji')return goToRoom('高2D組',id);
    const door=H.services[id];
    if(door)return follow({...door,name:door.label,service:id});
    const place={judo:'budo',plaza:'office'}[id]||id;
    follow({spot:place,name:spotName(place),visit:id});
  }
  const upperWing=id=>['junior','common','senior'].includes(id)&&JohokuWalk.onLanding(trip.actor);
  // The destination survives only while this walk is under way. User input
  // cancels it. Guide, map and keyboard all cross the same thresholds.
  function follow(target){
    if(view==='study'&&inside){
      itinerary=target;
      const exit=inside.entry?.exit||{x:480,y:530};
      inside.go(exit.x,exit.y,'depart');hud();
      return;
    }
    if(hall){
      if(view!=='corridor'){inside=null;enter('corridor',true);}
      const {door,delta}=H.nextDoor(hall,target);
      if(!door){tell('入口を見つけられません。');return;}
      itinerary=target;
      if(delta&&hall.near===door&&Math.hypot(hall.actor.x-door.x,hall.actor.y-door.y)<35){
        staircase(door,delta);return;
      }
      // The guide stops before the turn. Only a deliberate step leads into the dark.
      hall.approach(door.label,door.link!=='office'&&!!(door.link||target.service));hud();
      return;
    }
    if(view!=='walk')freeWalk();
    const place=target.wing||target.spot;
    if(place==='outside')return;
    if(place==='field')trip.disengaged=false;
    // A wing selected by name uses the same 2F doors as a classroom.
    if(upperWing(target.spot))target={...target,wing:place};
    const cross=JohokuWalk.onLanding(trip.actor)&&(target.wing||target.upper);
    const endpoint=cross?JohokuWalk.upper[place==='junior'?'common':place]:spot(place);
    if(!endpoint)return;
    itinerary=target;
    const court=JohokuCampus.site.courts[target.court];
    const pin={...endpoint,name:target.name,guide:true};
    if(court)Object.assign(pin,{x:court.x+court.w/2,y:court.y+court.h/2});
    if(!trip.go(pin)){itinerary=null;tell('足元の道を選び直してください。');}
    hud();
  }
  function arriveOutside(id,target){
    itinerary=null;
    if(JohokuWalk.onLanding(trip.actor)&&JohokuWalk.upper[id]){
      foyer(id,'atrium',target?.wing?target:null);return;
    }
    if(target?.wing){foyer(id,'exit',target);return;}
    if(target?.home){startReturn(true);return;}
    if(target?.visit&&['judo','kendo','archery'].includes(target.visit)){enterTraining(target.visit);return;}
    if(target?.visit&&target.visit!=='passage'&&target.visit!=='hall'){detour(target.visit);return;}
    if(target?.court)return;
    walkVisit(id);
  }
  function goToRoom(label,service){
    const door=H.room(label);
    if(door)follow({...door,name:label,service});
  }
  function guide(){
    const next=S.nextStage(p);
    if(!next)return;
    if(next.room){
      if(view==='study'&&inside.label===next.room)stageIntro();
      else goToRoom(next.room);
      return;
    }
    if(next.kind==='turf'){follow({...H.staffroom,name:H.staffroom.label});return;}
    if(next.kind==='pool'){visit('pool');return;}
    if(atVenue()&&inside?.activity){stageIntro();return;}
    const id=walkObjective();
    follow({spot:id,name:spotName(id)});
  }
  function leaveRoom(){
    inside=null;
    if(!hall){freeWalk();return;}
    enter('corridor',true);
  }
  function staircase(door,delta){
    flight=H.flight(door);
    if(delta)flight.go(delta);
    save();sound('tap');hud();
  }
  function finishFlight(delta){
    const target=itinerary;
    const stair=flight.door,pos=delta&&H.landing(stair,delta);
    flight=null;itinerary=null;
    if(pos){
      openHall(pos.label,pos);
      if(target)follow(target);
    }else{
      Object.assign(hall.actor,H.inset(stair,87));
      keys.clear();
      save();hud();
    }
  }
  function enterTraining(id,door){
    inside=H.study(S.martial[id].label,id+'Match',door);
    inside.partner.year=Math.min(6,p.year+1);
    enter('study');sound('tap');
    const next=S.nextStage(p);
    if(id==='kendo'&&next?.exam==='kendo'||id==='judo'&&next?.kind==='dojo')stageIntro();
  }
  function enterRoom(door){
    const target=itinerary;
    hall.stop();Object.assign(hall.actor,H.inset(door,28),{dir:Math.atan2(door.dy,door.dx)});
    if(door.link==='stairs'){
      staircase(door,target&&H.nextDoor(hall,target).delta);
      return;
    }
    itinerary=null;
    if(door.link==='exit'||door.link==='atrium'){
      exitHall(door.link==='exit'?door.wing:'passage',target);return;
    }
    if(door.link==='bridge'){
      foyer(door.wing==='common'?'junior':'common','bridge',target);return;
    }
    Object.assign(hall.actor,H.inset(door,103));save();
    if(['library','junior','senior'].includes(door.link)){
      inside=JohokuRooms3D.visit(door.link);inside.door=door;enter('study');return;
    }
    if(door.link==='office'){
      office=JohokuOffice.create();
      enter('office');sound('rattle');return;
    }
    if(door.link==='nurse'){
      inside=H.study(door.label,'infirmary',door);enter('study');return;
    }
    if(door.link==='pool'){
      if(atVenue())stageIntro();
      else {inside=H.study(door.label,'pool',door);enter('study');}
      return;
    }
    if(door.link==='gym'){enterTraining('basket',door);return;}
    if(door.link){detour(door.link);return;}
    inside=H.study(door.label);
    enter('study');sound('tap');
    if(H.senior(door,p.year)){
      startFight({kind:'classroom',name:'上級生の縄張り',label:door.label,room:door.label,seniorYear:door.year},'');
      return;
    }
    if(target?.service==='shorinji'){detour('shorinji');return;}
    if(S.nextStage(p)?.room===door.label)stageIntro();
    else if(door.label==='中1A組'&&p.year===1&&p.stage>0&&!p.memories.includes('chemistry'))
      playMemory('chemistry',()=>afterBattle('classroom',1));
  }
  // Older saves may be past this class already. Replay the teacher's
  // lesson separately, without making any of the four pupils selectable.
  const literature=S.stages[4].find(s=>s.exam==='literature');
  function canReplayLiterature(){
    return inside.label===literature.room&&!p.bag&&(p.year>5||p.year===5&&p.stage>S.stages[4].indexOf(literature));
  }
  function classmates(){
    const choices=inside.classmates.map(a=>[a.id==='hata'?'畑の机':a.name,()=>inside.approachClassmate(a)]);
    show(inside.label+'　／　選抜クラス','誰のところへ行く？',
      '<p>教室で直接、生徒や机をタップしても話せる。</p>',[...choices,['教室に戻る',leave,'primary']],{back:leave,style:'pause'});
  }
  function talkToClassmate(a){
    const actor=inside.actor;
    actor.dir=Math.atan2(a.y-actor.y,a.x-actor.x);
    const tag=inside.label+'　／　休み時間',back=['教室に戻る',leave,'primary'];
    const lines={
      kuramitsu:'「K光なら東大、余裕で受かるだろ」<br>「うん。でも僕は慶應大学の総合政策学部に行きたいんだ」<br>東大模試のＡ判定を裏返して、湘南台からのバスの時刻を書き込んでいる。',
      tamura:'「大学に入ったらフィギュアスケートをやるんだ」<br>物理のノートに小さなスケート靴が描いてある。<br>「ほら、腕を閉じると回転が速くなるだろ？」',
      asako:'A子「頼む、達也に俺の居場所言うなよ」<br>窓側から「ウフーウフフーA子ー！」<br>A子「なんで一周ごとにキー上げてくんだよ！」',
      tatsuya:'達也「ウフーウフフーA子ー！」<br>A子「しつこい！　もう六周目だぞ！」<br>達也「ウフー。数えててくれたんだあ」<br>A子「そこ喜ぶな！」',
      fukushima:'黒い法衣の裾がひるがえる。<br>「拳禅一如！」　突き。「力愛不二！」　蹴り。<br>「F島、次なんの授業？」<br>「拳禅一如！」'
    };
    if(a.id!=='hata'){
      show(tag,a.name,'<p>'+lines[a.id]+'</p>',[back],{back:leave});
      return;
    }
    const found=p.owned.includes('flashcards');
    const search=()=>{
      if(!p.owned.includes('flashcards')){S.award(p,'flashcards');sound('tap');save();}
      const [name,effect,gag]=S.gear.flashcards;
      show(tag,'「'+name+'」を手に入れた','<p>プリントの下で、単語帳だけは無事だった。'+gag+'</p><p class="note">'+
        effect+(p.equipped==='flashcards'?'　装備した。':'　カバンから装備できる。')+'</p>',[back],{back:leave});
    };
    show(tag,'畑','<p class="wetPrint">'+icon('wetPrint')+'<strong>「ﾎﾜｯ..ﾎﾜｧｰｰ」</strong><br>'+
      '……寝言だ。頬の下のプリントは、よだれで文字がにじんで解読不能。<br>'+
      (found?'単語帳があったところだけ、四角く乾いている。':'プリントの下で、銀色のリングが光った。')+'</p>',
      found?[back]:[['机を調べる',search,'primary'],['起こさずに戻る',leave]],{back:leave});
  }
  function blackboard(){
    const room=H.room(inside.label);
    const notices=[
      ['本日の目標　自分で考えて行動する。','※行動する前に、必ず先生の指示を待つこと。'],
      ['ケータイを拾った人は職員室まで。','届けた人の携帯もついでに没収されました。'],
      ['体育館のモップがけ当番、募集終了。','先着１クラス。うちのクラスは昨日申し込まれたらしい。'],
      ['図書館で自習中。話しかけないでください。','追伸　この貼り紙を持ってくるのに、三人で来ました。'],
      ['【服装検査】本日は抜き打ちです。','先週から書いてある。消すと当番が怒られる。'],
      ['「自主・勤勉・着実」を漢字で十ページ。','一行目の「自主」で、全員の手が止まった。'],
      ['食堂の大盛り券、残り一枚。','今これを見てるお前、もう遅い。'],
      ['体育祭、アンカーを決めておくように。','多数決の結果、全員がアンカーになりました。'],
      ['帰宅部の部員は、放課後ここに集合。','出席者　０人。顧問所見　たいへんよくできました。']
    ];
    const selected=room.tag==='選抜クラス';
    const subject={
      lab:['実験室内では飲食厳禁。','小川くん、読めたら職員室まで。'],
      studio:['月を描きなさい。','先生、頭の上の光ってるやつでいいですか。'],
      ink:['今日のお手本　無心','失敗した半紙の枚数は、成績に含みます。']
    };
    const [line,reply]=subject[room.special]||(selected?['廊下を走るな。','走ったら何秒早いか、計算しとく？']:notices[(room.n+room.year-2)%notices.length]);
    const count=12-p.chalk;S.arm(p,'chalk');save();sound('tap');
    show(room.label+'　／　黒板の伝言',line,'<p><strong>'+(room.special?'追伸':'日直 '+H.duty(room.label))+'</strong>「'+reply+'」'+
      (selected?'<br>ヨウスケ「そもそも走る予定がない」':'')+'</p><p class="note">'+
      (count?'黒板の溝からチョークを'+count+'本補給した。':'チョークはすでに12本。')+'</p>',
      [['教室に戻る',leave,'primary']],{back:leave});
  }
  function missingTools(){
    return Object.keys(weapons).filter(id=>id!=='fist'&&id!=='chalk'&&!p.weapons.includes(id));
  }
  function lostDesk(){
    const clues={
      wipe:'日直の'+H.duty(inside.label)+'が「ここにはない」と書き残した。',
      ruler:'「廊下を走るな」の下に引いた線の長さ。',
      broom:'六年間、掃除当番の引き継ぎ待ち。',
      bag:'中身は歴代の「明日必ず出す」プリント。'
    };
    const actions=[];
    let content='<p>持ち主不明につき、ひとり一品。もう一度来れば、またひとり。</p><div class="gearGrid">';
    for(const id of missingTools()){
      content+=listButton(actions,()=>{
        S.arm(p,id);save();sound('tap');
        tell(weapons[id].name+'を入手。カバンで武器を選べる。');
      },icon(weaponIcon(id))+'<span>'+weapons[id].name+'<small>'+clues[id]+'</small></span>');
    }
    custom(inside.label+'　／　無料','忘れ物の机',content+'</div>',actions);
  }
  function walkMenu(){
    const actions=[];
    let body='<p>目的地まで自動で歩きます。道を押すと進路変更。赤旗が本編です。</p><div class="keyGrid itinerary">';
    for(const s of trip.spots){
      body+=listButton(actions,()=>follow({spot:s.id,name:s.name}),s.name,s.id===walkObjective(),'paper');
    }
    custom('校内散策　／　行き先','どこへ行く？',body+'</div>',actions);
  }
  function walkVisit(id){
    const next=S.nextStage(p);
    if(JohokuWalk.onLanding(trip.actor)&&JohokuWalk.upper[id]){foyer(id,'atrium');return;}
    if(id==='field'&&p.year===1&&p.stage>0&&!p.memories.includes('rugby')){
      playMemory('rugby',()=>walkVisit(id));return;
    }
    if(['budo','kendo','archery'].includes(id)){
      enterTraining(id==='budo'?'judo':id);
      return;
    }
    if(id===walkObjective()&&next&&!next.room&&atVenue()){stageIntro();return;}
    if(['junior','senior','common'].includes(id)){foyer(id);return;}
    if(id==='hall'){inside=JohokuRooms3D.visit('hall');enter('study');return;}
    if(id==='field'){
      speak('小川「クラブ対抗リレー、何メートル？」　「帰宅部は約'+Math.round(R.length/10)*10+'メートル。上板橋の改札がゴールだ」');
      return;
    }
    if(id==='gate'){
      scene('帰宅部の集合場所','小川「集合場所を正門にしたの、天才だな。解散と同時に活動開始だ」',
        [['散策を続ける',leave],['校内図',campus],next?['目的地を示す',guide,'primary']:['下校する',startReturn,'primary']]);return;
    }
    if(id==='car'){
      subtitle='正門脇　／　駐車場';enter('gate');
      scene(spotName('car'),S.repairing(p)?
        'ボンネットと前のドアだけ真っ白。後ろの窓は黄色いテープで仮止め。<br>肉の字で「部品、17個と６個。計21個、受領」<br>小川「あと２個、どこ行ったんだよ」':
        p.charred?'窓に「洗車厳禁」。黒焦げのまま、昨日と同じ場所にいる。<br>小川「指定外の色だぞ。先生、校門で止めてください」':
        '窓に学ラン姿が一人だけ映った。第一ボタンを留めてみる。<br>小川「そっちじゃない。先生が見てるの、靴下」',
        [['散策に戻る',freeWalk]]);
      return;
    }
    const stops={
      basketball:['屋外バスケットコート','フェンスの向こうから小川が叫ぶ。「パス！」<br>金網に当たったボールが、そのまま自分の胸に戻ってきた。<br>小川「ほら。お前でもワンツーができた」'],
      tennis:['テニスコート','ボールを拾っているうちに、なぜかコート整備の列に加えられた。帰宅部は、よその部の一日体験だけやけに多い。'],
      south:['南門','小川「南門は上。西門は右。正門は下。校内図を描いたのは、たぶん帰宅部だ。帰る方向に紙を持ってる」'],
      west:['西門','「学校を西に出たら上板橋に近いですか」<br>ヨウスケ「君が近づきたいのは駅か、それとも自由か」']
    };
    if(stops[id]){info(...stops[id],leave,'student','散策に戻る');return;}
    const kind=({budo:'judo',office:'plaza'})[id]||id;
    if(sights[kind])detour(kind,next&&id===walkObjective());
  }
  // The assembly hall remains a separate stop throughout the festival.
  const anniversary=()=>p.year===4&&!!p.festival;
  const sights={
    library:['図書館','共通棟２階　／　試験前の昼休み'],
    hall:['講堂','学年集会　／　終礼まであと１分'],
    plaza:['前庭','管理棟の窓から　／　講堂と時計塔'],
    clock:['時計前','２月　／　図書館のアルバム'],
    passage:['共通棟と高校棟の吹き抜け','共通棟と高校棟の間　／　丸柱の下'],
    shorinji:['少林寺拳法部','高2D組　／　机を寄せた放課後'],
    computer:['ＰＣルーム','高校棟５階　／　Ａ階段の右'],
    judo:['柔道場','柔道場　／　中２からの武道'],
    kendo:['剣道場','剣道場　／　中２からの武道'],
    archery:['弓道場','射場　／　的紙の向こう'],
    gym:['体育館','共通棟３階　／　バスケ部の放課後'],
    junior:['中学棟の中庭','中１・中２　／　自動販売機の前'],
    senior:['高校棟の中庭','中３〜高３　／　木の下のベンチ'],
    canteen:['食堂','昼休み　／　あと４分'],
    counter:['売店','共通棟３階　／　Ｋ３１２'],
    science:['理科の授業','中１の夏　／　鏡と光'],
    physics:['物理の授業','高３の４月　／　高3I組の大学物理'],
    english:['英語の授業','中１の夏　／　英仏海峡'],
    preparation:['吹き抜けで垂れ幕作り','共通棟と高校棟の間　／　夏']
  };
  // A read-only tour for alumni. No campaign state or story triggers are used.
  let albumPage=0,albumScale=1,photoZoom=null,pan=null;
  const album=[
    ['overview','校内全景'],
    ['plaza','管理棟からの前庭','赤い煉瓦の講堂と、四角い植え枡に並ぶ細い木。'],
    ['junior','中学棟の中庭','丸いガラスの向こうは満席。自販機の下に十円。'],
    ['senior','高校棟の中庭','「1989」の数字は、こっちの入口にもある。'],
    ['science','理科の授業','中１の夏。鏡を傾けると、一番後ろの小川の顔が見えた。'],
    ['english','英語の授業','先生のチョークは今日も英仏海峡を渡る。'],
    ['library','図書館','実力試験の前日。回転棚の裏に、一人ぶんの空席。'],
    ['computer','ＰＣルーム','奥行きのあるWindowsのデスクトップ機。１台だけ、画面が赤い。'],
    ['counter','売店','Ｋ３１２。白いシャツの左胸に、小さなJ北の校章。'],
    ['canteen','食堂','柱の向こうまで続く机。早弁した人から順に座る。'],
    ['gym','体育館','黄色い梁の下で、床に照明がもう一列。'],
    ['judo','柔道場','中２の受け身。畳の音が初めてそろった。'],
    ['kendo','剣道場','素足と竹刀が、板の上で同じ拍子を刻む。'],
    ['archery','弓道場','板張りの射場に並ぶ長い弓。緑の網の下に白い的が並ぶ。'],
    ['shorinji','少林寺拳法部','机を壁に寄せれば、高2D組はたちまち道場に。'],
    ['pool','温水プール','水面とタイル。張り紙だけ、なぜか乾いている。'],
    ['passage','共通棟と高校棟の吹き抜け','共通棟と高校棟の間から土のグラウンドを望む。'],
    ['turf','土のグラウンド','靴をひっくり返すと、ここにもJ北砂漠。'],
    ['preparation','文実の夏','吹き抜けの丸柱に鞄を寄せ、シートの上で月を塗る。'],
    ['arch','J北祭の朝','塗り終えた月が玄関の上に。上板橋まで、片道で。'],
    ['hall','講堂','高１の秋。長机の向こうに、創立六十周年の文字。'],
    ['clock','２月の丸時計','まだ雪の残る朝。今日は高校入試の日だ。'],
    ['physics','物理の授業','高３の大学物理。L君が一文字、T村君がもう一文字、先生を助けた。'],
    ['instructors','先生たちの得意技','教室で、校庭で、プールで。先生の得意技は教科書に載っていない。'],
    ['faculty','先生たち','帰宅部の記憶に残った、六人の先生。']
  ];
  function facultyPage(kind){
    const gold='#dfbb79',paper='#ffedc7',serif='"Hiragino Mincho ProN","Yu Mincho",serif';
    const bg=ctx.createRadialGradient(480,250,10,480,300,572);
    bg.addColorStop(0,'#423327');bg.addColorStop(.62,'#231f1a');bg.addColorStop(1,'#0f1013');
    ctx.fillStyle=bg;ctx.fillRect(0,0,960,600);
    ctx.strokeStyle='#806440';ctx.lineWidth=1.5;
    for(const d of [14,20])ctx.strokeRect(d,d,960-d*2,600-d*2);
    ctx.fillStyle=gold;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 33px '+serif;ctx.fillText(kind==='instructors'?'先生たちの得意技':'先生たち',480,72);
    const rule=kind==='instructors'?254:300;
    for(const x of [70,890-rule])ctx.fillRect(x,71,rule,1);
    const people=kind==='instructors'?[
      [faculty.mentor,S.teachers.mentor,'ハンドボール部','ゴールは','どこだ？'],
      [faculty.pool,'大塚先生','中２　ビート板','水に流して','やる！'],
      [faculty.proof,S.teachers.proof,'中３　化学','はい、','いいかなー'],
      [faculty.english,S.teachers.english,'中１　英語','だからダメ','なんだよ'],
      [faculty.soccer,S.teachers.soccer,'サッカー部','責任者を','出せ！'],
      [faculty.magara,S.teachers.magara,'高２　倫理','ないなら','出しなさい']
    ]:[
      [faculty.recruit,'二宮先生','中１　理科','見学は','自由だ'],
      [faculty.dojo,S.teachers.dojo,'中２　柔道場','柔道、','大好きだ！'],
      [faculty.math,'ジャミ','中３　数学','動くのは','点Ｐだけだ！'],
      [faculty.literature,'倉本先生','高２　国語','行間、','読めたやつ？'],
      [faculty.physics,'ハッタリ先生','高３　物理','えー、','なんだっけ'],
      [faculty.turf,'肉','ラグビー部','最後に','もう一本']
    ];
    people.forEach(([face,name,role,line,reply],i)=>{
      const x=46+i%3*298,y=116+Math.floor(i/3)*206,cx=x+207;
      ctx.fillStyle='#100d0a';ctx.fillRect(x-5,y-5,147,178);
      ctx.strokeStyle='#bd965d';ctx.strokeRect(x-3,y-3,143,174);
      paintFace(ctx,face,x,y,137,168);
      ctx.fillStyle=gold;ctx.font='bold 16px '+serif;ctx.fillText(role,cx,y+25);
      ctx.fillStyle=paper;ctx.font='bold 24px '+serif;ctx.fillText(name,cx,y+59,124);
      ctx.fillStyle='#95724a';ctx.fillRect(cx-49,y+85,98,1);
      ctx.fillStyle=gold;ctx.font='18px '+serif;
      ctx.fillText('「'+line,cx-7,y+114);
      ctx.fillText(reply+'」',cx+7,y+141);
    });
    ctx.fillStyle='#95724a';ctx.fillRect(70,524,820,1);
    ctx.fillStyle='#ceb68f';ctx.font='16px '+serif;ctx.fillText('J北学園　　帰宅部の卒業アルバム　　平成十一年四月一日 〜 平成十六年三月',480,552);
  }
  function openPhoto(index){
    if(view!=='album')trip=walkFrom(null);
    albumPage=(index+album.length)%album.length;
    enter('album');
  }
  function albumIndex(){
    const actions=[];
    const buttons=album.map(([,name],i)=>listButton(actions,()=>openPhoto(i),name,i===albumPage,i?'board':'map'));
    custom('校内アルバム','あの場所をもう一度','<div class="keyGrid">'+buttons.join('')+'</div>',actions);
  }
  function clampPhoto(){
    photoZoom.x=clamp(photoZoom.x,wide/2,960-wide/2);
    photoZoom.y=clamp(photoZoom.y,high/2,600-high/2);
  }
  function albumHit(x,y){
    if(albumPage){
      if(pan?.moved){pan=null;return;}
      photoZoom=photoZoom?null:{x,y};
      game.toggleAttribute('data-zoom',!!photoZoom);
      resize();paint();hud();
      return;
    }
    const point=JohokuWalkArt.overview.point(trip,x,y,albumScale);
    const links={gate:'plaza',office:'plaza',car:'plaza',common:'library',budo:'judo',field:'turf'};
    const pitch=JohokuCampus.site.ground;
    const inField=point.x>=pitch.x&&point.x<=pitch.x+pitch.w&&point.y>=pitch.y&&point.y<=pitch.y+pitch.h;
    const kind=links[point.id]||point.id||(inField?'turf':'');
    const index=album.findIndex(([id])=>id===kind);
    if(index>=0)openPhoto(index);
    else albumIndex();
  }
  function sampleLunch(exit){
    const lunch=bentoBonus();
    const {used,caught,healed,gain}=S.mischief(p,'sample');
    if(!used)return exit();
    save();sound('crunch');
    info(caught?'現行犯。停学３日。':'見本、完食。',
      (caught?'体育教師「見本を食うやつがあるか！」<br>小川「先生、あいつ今、全校の悪い見本です」':
        '「見本」の札を空の皿に戻した。<br>小川「これ、何の見本？」<br>「完食の」')+
      '<br><strong>体力＋'+healed+'　'+lunch+'　ワル度＋'+gain+'</strong>'+(caught?'<br>３日後、同じ学年の続きから再開。':''),
      ()=>motherVisit(exit),caught?'teacher':'student','食堂を出る');
  }
  function detour(kind,atFlag=false){
    if(kind==='passage'&&S.nextStage(p)?.kind==='festival'){
      if(atVenue())stageIntro();else guide();
      return;
    }
    const training=view==='study'&&inside?.activity;
    if(!training){subtitle=sights[kind][1];enter(kind);}
    const exit=training?['練習に戻る',leave]:inside?.service?['探索に戻る',()=>enter('study')]:p.place==='walk'?['散策に戻る',freeWalk]:
      p.place==='corridor'?(inside?['教室に戻る',()=>enter('study')]:['廊下へ',leaveRoom]):['散策に戻る',freeWalk];
    const mission=atFlag?[[S.nextStage(p).name,guide,'primary']]:[];
    const shop=place=>purchase(place,exit[1]);
    const vending=['自販機で飲む',()=>shop('vending')];
    const duel=['手合わせ',()=>sparring(training||kind),atFlag?'':'primary'];
    if(kind==='plaza'){
      scene('上から見ると、みんな真面目だ',
        '窓の下で、学ランの列が講堂の階段を上がる。時計の針が一つ進んだ。<br>小川「あの枯れかけの木、植えたときからああなんだって。俺らより先輩だぞ」',
        [exit,['２月の時計前を思い出す',()=>detour('clock'),'primary']]);
    }else if(kind==='judo'){
      scene(p.year===1?'来年の今ごろは':'畳をたたく音がそろった',
        '先生「最初に覚えるのは、負けても痛くない転び方だ」<br>小川が真顔で聞いた。「それ、成績表のときにも使えますか」',
        [exit,duel,...mission]);
    }else if(kind==='kendo'){
      const retry=()=>detour('kendo');
      const faceBack=()=>scene('一本。残心あり！',
        '打ったあとも気を抜かず、すっと先輩に向き直った。ヒャックマンの旗が上がる。「面あり！」<br>小川「お前、下校中に後ろから呼ばれたときだけ、この動き一流だよな」',
        [exit,duel],'rival','剣道場　／　放課後の一本');
      const hurry=()=>info('一本、取り消し！',
        '小川「面が決まったのに？」<br>ヒャックマン「残心！　打った瞬間に竹刀をカバンにしまうな。相手を見ろ、相手を！」',retry,'rival','もう一本');
      scene('面、胴、帰宅。',
        '剣道部顧問のヒャックマンが紅白の旗を手にした。「先輩から一本取れたら、今日は帰っていいぞ」<br>借りた竹刀が先輩の面を捉えた。白い旗が上がりかける。次の動きは？',
        [exit,['靴を取りに走る',hurry],['先輩に向き直る',faceBack],duel],'student','剣道場　／　放課後の一本');
    }else if(kind==='shorinji'){
      scene('さっきまで、ここで英語をやっていた',
        '机を壁に寄せて、四角いマットをはめていく。<br>先輩「いいか、相手の目を見て」<br>「見てます」<br>「それ、さっきまで俺がいたところだ」',
        [exit,duel]);
    }else if(kind==='computer'){
      if(p.owned.includes('disk')){
        info('49台目、異常なし。','赤い画面は消えた。フロッピーのラベルに誰かが「持ち帰り可」と書き足してある。<br>小川「俺も、それ貼ってもらおうかな」',exit[1],'student',exit[0]);
      }else scene('49台目の幽霊',
        '一斉にWindowsが立ち上がる。分厚いブラウン管が一つだけ赤い。<br>「全校居残り。次回は2004年４月１日。卒業生も含む」<br>小川「卒業した次の月、また入学する気かよ」<br>49番の机に、放送部のフロッピーが置いてある。',
        [exit,['ハッキング開始',()=>terminal(exit),'primary','disk']],'student','高校棟５階　／　放課後の特別クエスト');
    }else if(kind==='archery'){
      scene('当たったら下校','的を射た音がした。<br>小川「今の音でチャイムを作ろう」<br>ヨウスケ「当たるまで帰れないぞ」',
        [exit,duel],'student','弓道場　／　放課後の一本');
    }else if(kind==='gym'){
      scene('帰宅部から、初のアシスト',
        '照明が全部映るほど磨いた床を、ボールが一個、靴下の俺に向かって転がってくる。<br>小川「パス！　早く！　ボールよりお前の方が滑ってる！」',
        [exit,['小川にパス',()=>info('記録、２点。','小川のシュートが決まった。<br>床のモップがけ当番表に、俺たち二人の名前が書き足された。',exit[1],'student',exit[0])],duel]);
    }else if(kind==='junior'){
      scene('十円、足りない。',
        '自販機の下をのぞくと、先客と目が合った。<br>小川「あった、十円！」　チャイムが鳴る。<br>貼り紙には「朝・昼休み・放課後」。小川は無言で「生徒の声」の箱に向かった。',
        [exit,vending,['高校棟の中庭へ',()=>visit('senior'),atFlag?'':'primary'],...mission]);
    }else if(kind==='senior'){
      scene('あのベンチ、予約してある？',
        '一人が弁当を置くと、全員が半分ずつ、尻をずらす。<br>ヨウスケ「このまま行くと無限に座れるはずなんだ」<br>小川が来た。証明はここで終わった。',
        [exit,vending,['ＰＣルームへ',()=>visit('computer')],['食堂へ',()=>visit('canteen'),atFlag?'':'primary'],...mission],'yosuke');
    }else if(kind==='canteen'){
      const taken=p.sampleYear===p.year;
      scene('二度目の昼飯',
        '小川「早弁は昼飯に含まれるか」<br>ヨウスケ「まだ午前だった。よって朝食だ」<br>'+
        (taken?'ケースには「見本」の札だけ。次の学年まで補充されない。':
          '見本の定食と弁当は本物だ。各学年で１回。<br><strong>体力＋30　'+bentoBonus()+'　ワル度＋20</strong><br>ワル度が高いほど、停学３日の確率が上がる。'),
        [exit,['見本を食べる',taken?null:()=>sampleLunch(exit[1])],['食券を買う',()=>shop('canteen'),'primary']],'yosuke');
    }else if(kind==='counter'){
      scene('店番のおばちゃんの特殊能力',
        '「はい、校章入りのシャツね。大きめでしょ」<br>「どうして分かるんですか」<br>「あんたのお母さん、入学前に三回も測りに来たもの」<br>隣に紺のセーター。奥に白い柔道着と紺の剣道着が下がっている。',
        [exit,['買い物をする',()=>shop('counter'),'primary']],'clerk');
    }else if(kind==='library'){
      scene('一番静かな席を探せ',
        '小川「窓際は先客。長机は満席。回転棚の裏に一人ぶん空いてる」<br>座ると、向こう側から参考書が回ってきた。次に来たのは、古い卒業アルバムだ。',
        [exit,['古い写真をめくる',()=>detour('clock'),'primary']]);
    }else if(kind==='clock'){
      info('朝８時。列の最後尾は川越街道',
        '写真の中で、旧校舎の前から列が伸びていく。やっと先頭に着いた。最後尾のやつが手を振っている。<br>受験票の名前は、<strong><span data-pupil></span></strong>。<br>「おい、どうだった。俺、受かった？」',
        exit[1],'hero',exit[0]);
    }else if(kind==='hall'&&anniversary()){
      subtitle='高１の秋　／　十月三十日・三十一日';
      info('創立六十周年記念講演会',
        '幕の前に「創立六十周年」。<br>小川「学校、還暦なんだって」<br>ヨウスケ「だから赤いチョークか」<br>「待てよ。じゃあ、来年は白に戻るのか？」',
        exit[1],'yosuke',exit[0]);
    }else if(kind==='hall'){
      scene('「最後に、一点だけ」',
        '長机の下で、ヨウスケが正の字を完成させた。<br>「今ので５点。次の『最後に』が来たら、追試は免れる」',
        [exit,['話の続きを聞く',()=>info('チャイムが鳴った。',
          '「今日は時間がないので、続きは明日」<br>全員が同時に椅子を引く。<br>ヨウスケ「明日も続くのか。この『最後』」',exit[1],'yosuke',exit[0]),'primary']],'yosuke');
    }else{
      scene('この一歩から、外履き',
        '柱の陰からハンドボールが転がってきた。<br>「そこの帰宅部、投げて！」<br>投げ返す。<br>「今の見た？　入部届、持ってこい！」',
        [exit,['共通棟２階へ',()=>follow({spot:'common',name:'共通棟２階',upper:true})],['高校棟２階へ',()=>follow({spot:'senior',name:'高校棟２階',upper:true})],['柱の陰に戻る',()=>info('勧誘をかわした。','コートの向こうから「いいフェイントだ！」と聞こえた。<br>小川が靴をひっくり返す。「おい、こっちにもJ北砂漠があるぞ」',exit[1],'student',exit[0]),'primary']]);
    }
  }
  function terminal(exit){
    sound('drive');
    const labels=['中1','中2','中3','高1','高2','高3'];
    const initial=[63,5],history=[];
    let round=0,state=initial[0];
    const quit=()=>detour('computer');
    show('J北学園　／　放送部　　FD  3.5','帰宅部ハッキング　・　49号機',
      '<div class="pcStatus"><span id="job"></span><span id="moves"></span></div>'+
      '<p>赤い「居残り」を全部「下校」にしよう。押した学年と、すぐ上下左右にある学年が切り替わる。</p>'+
      '<div class="pcGrid">'+labels.map((name,i)=>'<button type="button" data-lamp="'+i+'"><span>'+name+'</span><b></b></button>').join('')+'</div>'+
      '<p id="pcTip" aria-live="polite"></p>'+
      '<div class="pcTools"><button type="button" id="undo">一手戻す</button><button type="button" id="reset">やり直す</button>'+
      '<button type="button" id="clue">ヒント</button><button type="button" data-i="back">中断</button></div>',
      [],{style:'terminal',back:quit});
    const lamps=[...sheet.querySelectorAll('[data-lamp]')];
    function updateTip(tip=''){
      byId('job').textContent=(round?'再送予約':'全校放送')+'　'+(round+1)+' / 2';
      byId('moves').textContent=history.length+' 手';
      byId('undo').disabled=!history.length;
      byId('pcTip').textContent=tip||(round?'予約が残っていた。もう一度、全員を帰そう。':'小川「俺、高校の分も帰っとくわ」');
      lamps.forEach((button,i)=>{
        const red=!!(state & (1<<i));
        button.setAttribute('aria-pressed',red);
        button.lastElementChild.textContent=red?'居残り':'下校';
      });
    }
    lamps.forEach((button,i)=>button.onclick=()=>{
      sound('tap');
      history.push(state);state=S.flipScreens(state,i);
      if(state===0){
        if(round===1){
          sound('stamp');
          if(!p.owned.includes('disk')){S.award(p,'disk');save();}
          info('全員、下校しました。','プリンターが最後の一行を吐き出した。<br>「本日の居残り　１名　　49号機」<br>小川は電源を切ってやった。<br><strong>定時下校ディスク</strong>を入手。装備すると、体育教師の最初の号令を上書きできる。',
            exit[1],'student','カバンにしまう');
          return;
        }
        state=initial[++round];history.length=0;
      }
      updateTip();
    });
    byId('undo').onclick=()=>{if(history.length)state=history.pop();updateTip();};
    byId('reset').onclick=()=>{state=initial[round];history.length=0;updateTip();};
    byId('clue').onclick=()=>updateTip(round?'初期配置なら、中1、中2、高1の３か所だ。':'初期配置なら、右上の中3と左下の高1を押そう。');
    updateTip();lamps[0].focus({preventScroll:true});
  }
  function greetPartner(){
    const id=inside.activity;
    detour(id==='basket'?'gym':id,atVenue());
  }
  function sparring(id){
    const {name,label,hint}=S.martial[id],dressed=p.clothes.includes(id+'Gi');
    const lesson={kind:id+'Match',match:id,name:name+'と手合わせ',label,line:hint};
    const cancel=inside?.activity?leave:()=>detour(id);
    show(label,lesson.name,'<p><strong>'+hint+'</strong></p>'+
      '<p>'+(dressed?'売店の道着に着替えた。相手の必殺技のダメージが半分になる。':
        id==='basket'?'シュートの着地点が決まったら、走り込むチャンスだ。':
        id==='archery'?'弓を引いたら予告の帯に注目。狙いを決めた後は方向が変わらない。':
        id==='shorinji'?'一発目を受けたらすぐに離れるか、反撃して追撃を止めよう。':'道着がなくても挑める。売店で買った道着はここで着替える。')+'</p>'+
      '<p>'+(p.sparred.includes(id)?'握手済み。今日は練習試合だ。':'初勝利で同盟と50円。'+support[id]+'。')+'</p>'+
      '<p class="note">稽古が終わると、体力、チョーク、弁当は元に戻る。敗けても坊主にならない。</p>',
      [['戻る',cancel],['稽古開始',()=>startFight(lesson,''),'primary']],{back:cancel});
  }
  function infirmary(){
    const cost=p.firstAid?50:0;
    show('共通棟２階　／　保健室','「具合が悪い？ それとも体育？」',
      '<p>養護の先生「ここのベッドだけは、先着順じゃなくていいからね」</p><p>体力 '+p.hp+' / '+p.maxHp+'。'+(cost?'２回目からは自販機のお茶代50円で':'各学年の初回は無料で')+'全回復。</p>',
      [['戻る',leave],['休む',p.money>=cost&&p.hp<p.maxHp?()=>{p.money-=cost;p.hp=p.maxHp;p.firstAid=true;save();tell('体力が全回復した');}:null,'primary']],{back:leave});
  }
  function startReturn(atGate=false){
    if(S.nextStage(p))return;
    if(!atGate&&p.year!==6&&(hall||trip?.near?.id!=='gate')){
      follow({spot:'gate',name:'正門',home:true});return;
    }
    if(p.year===6){graduation(0);return;}
    if(p.year===5){
      sceneStep=-2;subtitle='高２　／　最後の物理';enter('physics');
      lastPhysics(false);
    }else walkHome();
  }
  function walkHome(){
    trip=null;S.homeward(p);enter('road',true);
    tell('終礼！　携帯も戻った。今日は上板橋まで一緒に帰ろう。',3);
  }
  // The 2003 handout deliberately reveals the archive's future results.
  const admissionsRange='2000〜'+(1999+S.admissions.length)+'年';
  function admissionsChart(archive){
    const years=S.admissions;
    const block=(kind,n)=>n?'<span class="'+kind+'" style="height:'+n*100/30+'%"><em>'+n+'</em></span>':'';
    const detail=(name,r,h,u)=>name+(r+h+u)+'（'+(r==null?'文理不明':'理'+r+' 文'+h+(u?' 不明'+u:''))+'）';
    let plot='';
    for(let i=0;i<years.length;i+=9){
      const bars=years.slice(i,i+9).map(([r,h,a,b,u=0,v=0],j)=>{
        const y=2000+i+j,total=r+h+a+b+u+v;
        const label=y+'年 '+detail('現役',r,h,u)+' '+detail('浪人',a,b,v);
        return '<button type="button" data-intake="'+y+'" data-detail="'+label+'" aria-pressed="false" '+
          'aria-label="'+label+' 合計'+total+'人">'+block('current science',r)+block('current arts',h)+
          block('current other',u)+block('former science',a)+block('former arts',b)+block('former other',v)+
          '<strong>'+total+'</strong><small><b>20</b>'+String(y).slice(-2)+'</small></button>';
      }).join('');
      plot+='<div class="years">'+bars+'</div>';
    }
    return '<figure class="admissions"><figcaption>東京大学合格者数　全校（人）'+(archive?'':'　'+admissionsRange)+
      '<span><i class="current science"></i>理系現役 <i class="current arts"></i>文系現役 '+
      '<i class="former science"></i>理系浪人 <i class="former arts"></i>文系浪人 <i class="other"></i>不明</span></figcaption>'+
      '<div class="bars">'+plot+'</div><output>棒を押すと内訳を表示</output></figure>';
  }
  function admissionRecord(back){
    const rows=[
      ['理科一類',9,1,10,'12〜13','3〜4',16],['理科二類',4,0,4,'0〜1','5〜6',6],['理科三類',0,0,0,0,0,0],
      ['理系計',13,1,14,13,9,22],
      ['文科一類',4,0,4,1,0,1],['文科二類',4,1,5,2,2,4],['文科三類',0,0,0,2,0,2],
      ['文系計',8,1,9,5,2,7],['合計',21,2,23,18,11,29]
    ];
    const table='<table><thead><tr><th rowspan="2" scope="col">科類</th>'+
      '<th colspan="3" scope="colgroup">2003年</th><th colspan="3" scope="colgroup">2004年</th></tr>'+
      '<tr>'+('<th scope="col">現役</th><th scope="col">浪人</th><th scope="col">計</th>').repeat(2)+'</tr></thead><tbody>'+
      rows.map(([name,...values])=>'<tr><th scope="row">'+name+'</th><td>'+values.join('</td><td>')+'</td></tr>').join('')+
      '</tbody></table>';
    const source=(title,url)=>'<a href="'+url+'" target="_blank" rel="noopener">'+title+'</a>';
    const report=(year,file,page=4)=>source(year+'年 同窓会報','https://johoku-obkai.com/wp/wp-content/uploads/'+file+'.pdf#page='+page);
    const snapshot=(year,time)=>source(year+'年','https://web.archive.org/web/'+time+
      '/http://www.inter-edu.com/univ/'+year+(year<2010?'t.php':'/detail.php?s=9'));
    const edu=year=>source(year+'年版','https://www.inter-edu.com/univ/'+year+'/schools/13/jisseki_hikaku/todai/');
    show('卒業アルバム　／　進路資料','東大合格者の推移　<span>'+admissionsRange+'</span>',
      admissionsChart(true)+'<p class="note">棒の上は全校の合計。青が現役、赤が浪人（既卒）。無地は理系、斜線は文系、点は文理の内訳が不明な分。先生の宣言は１クラスの話。</p>'+
      '<details><summary>2003・2004年の科類別内訳（人）</summary>'+table+
      '<p>2004年の後期合格は理科一類２人・二類１人。うち浪人１人の科類が不明のため、通年の現役・浪人の内訳を範囲で示した。</p>'+
      '<p>'+report(2003,'heisei15_05_06')+'　'+report(2004,'heisei16_11_25')+'　'+
      source('科類別の総数','https://www.shindeme.com/school/tk/13698a/')+'　インターエデュ保存版　'+
      snapshot(2003,'20110407034439')+'　'+
      source('2004年前期','https://web.archive.org/web/20100110213829/http://www.inter-edu.com/univ/2004t.php')+'</p></details>'+
      '<details><summary>出典と集計方法</summary>'+
      '<p>春の入試年で集計。2001年は理系10人・文系13人の現浪別内訳が不明。2002年は後から判明した浪人１人の文理が不明。該当する分を点で表した。</p>'+
      '<p>2011年は通年の科類別総数から前期を引き、現役の後期２人を理系に算入。2018年の工学部推薦１人も理系に含めた。</p>'+
      '<p>'+source('2000〜2021年　進学校データ名鑑（東京）','https://www.shindeme.com/school/tk/13698a/')+'　'+
      source('2002年 学校発表（５月）','https://web.archive.org/web/20020605185129/http://johoku.ac.jp/goukaku14.htm')+'</p>'+
      '<p>'+[report(2000,'heisei13_01_20',2),report(2002,'heisei14_04_25'),report(2005,'heisei18_03_15'),
        report(2006,'heisei19_03_15',6),report(2008,'heisei20_11_25')].join('　')+'</p>'+
      '<p>インターエデュ保存版　'+[snapshot(2007,'20091125001343'),snapshot(2009,'20091124212922'),
        snapshot(2010,'20160529035027'),snapshot(2011,'20160715100038'),snapshot(2012,'20160529030458'),
        snapshot(2013,'20160529045405')].join('　')+'</p>'+
      '<p>'+source('2014〜2016年　学校公表の文理別集計（PDF）','https://www.johoku.ac.jp/contents/wp-content/uploads/2016/09/16ae2d4ed098cc37904d5cf2a6675713.pdf#page=1')+'　'+
      source('2015〜2017年　学校公表の文理別集計（PDF）','https://www.johoku.ac.jp/contents/wp-content/uploads/2017/06/6e392199cc49458c3ebcc4f0f625324e.pdf#page=1')+'</p>'+
      '<p>インターエデュ　'+[2019,2021,2023,2025,2026].map(edu).join('　')+'</p>'+
      '<p>'+source('2024〜2026年　学校公表の入試結果（PDF）','https://www.johoku.ac.jp/contents/wp-content/uploads/2026/05/2c847deea8acee164551a4b2e3218f00-1.pdf#page=1')+'</p>'+
      '</details>',[['戻る',back,'primary']],{back,style:'notes results'});
    // Keep the selected year's figures beside the scroll area so they never cover a second row.
    sheet.querySelector('.sheetText').after(sheet.querySelector('output'));
  }
  function lastPhysics(pledged){
    const line=pledged?'「来年はな、俺のクラスから東大に20人入れる！」':
      '「これ、俺がまとめたグラフだ」<span>T村「未来が見えるなら、来年の入試問題も！」</span>';
    show('高２　／　2003年３月　最後の物理','ハッタリ先生',
      '<p class="boast">'+line+'</p>'+admissionsChart(false),
      [['科類別・出典',()=>admissionRecord(()=>lastPhysics(pledged))],
       pledged?['授業を終えて下校する',walkHome,'primary']:['先生の宣言を聞く',()=>lastPhysics(true),'primary']],
      {who:'physics',style:'notes handout'});
  }
  function physicsLesson(step){
    sceneStep=step;subtitle=sights.physics[1];enter('physics');
    if(step<0){
      const first=step===-2;
      scene('ハッタリ先生',first?
        'K光「先生、去年の最後に『俺のクラスから東大に20人』って言いましたよね。先生、今年は私立文系の担任ですよね？」<br>T村「しかも、あのクラスの東大志望、ゼロですよ」':
        '先生「だから今、選抜クラスに来てるんだよ」<br>K光「うちの担任、別の先生ですけど」<br>「……物理を始めます」',
        [[first?'先生の返事を聞く':'授業を始める',()=>physicsLesson(step+1),'primary']],'physics','高3I組　選抜クラス　／　高３最初の物理');
      return;
    }
    const lines=[
      ['「昨日ね、『ファインマン物理学』っていうのを読んだんだよね。家で」<br>'+
        '先生は、みんなが感心するのを待った。','後ろの席からひと言'],
      ['後ろの席の誰か「でも先生、青山大学の物理科ですよね」<br>'+
        '先生「……」<br><span class="quietBeat">壁の時計の秒針が、三つ進んだ。</span>','先生が黒板を向く'],
      ['「今日は特別に大学物理を教える。まずはアインシュタインだ」<br>'+
        '黒板には <strong>ENSTEIN</strong>。L君「先生、Iが抜けています」','先生の手元を見る'],
      ['「お、そうか」　先生が I を書き足した。<strong>EINSTEIN</strong>。<br>'+
        '「積分の上限 T は一定。指数のここは……えー、なんだっけ」','前の席を見る'],
      ['T村君「先生、そこはλです」<br>「そう、λ は正の定数。積分するとこうだ」'+
        '<span class="integral" role="math" aria-label="ゼロから T まで、e のマイナスラムダ t 乗を t で積分すると、1 引く e のマイナスラムダ T 乗をラムダで割ったもの">'+
        '<span class="sign">∫</span><span class="limits">T<br>0</span><span>e<sup>−λt</sup> dt ＝ (1 − e<sup>−λT</sup>) / λ</span></span>','最後の板書を見る'],
      ['「最後に一つ。ここは写さなくていいぞ」'+
        '<span class="integral" role="math" aria-label="ゼロから T まで、ハッタリを t で積分すると、アキまる">'+
        '<span class="sign">∫</span><span class="limits">T<br>0</span><span>ハッタリ dt ＝ アキ〇</span></span>'+
        'チャイムが鳴った。49人が、そこだけ写した。','授業を終える']
    ];
    const [line,button]=lines[step];
    function next(){
      if(step<lines.length-1)return physicsLesson(step+1);
      S.win(p,'physics');enter('study');save();
    }
    scene('ハッタリ先生',line,[[button,next,'primary']],'physics','高３　物理　／　高3I組');
  }
  let checkpoint=null;
  function stageIntro(room=''){
    const lesson=room===JohokuCombat.geographyRoom?{kind:'classroom',name:'社会科　経線をよけろ',label:room,
      line:'社会科のガンダム（RX-78-2）「これが経線だ」　「先生、机まで切れてます！」　ビームライフルは赤い帯の横へ。ビームサーベルは予告なし。間合いの外へ。'}:
      room?{kind:'classroom',name:'二宮先生との模擬戦',label:room,coach:'recruit',
      line:'日直の'+H.duty(room)+'「二宮先生が来るぞ。囲まれたら範囲技だ！」　模擬戦では本編は進まない。'}:S.nextStage(p);
    if(!lesson)return;
    if(room||lesson.room){
      if(view!=='study'||inside?.label!==(room||lesson.room))return;
    }else if(!atVenue()&&!(onPitch(lesson)&&view==='walk'&&pitch.near(trip.actor)))return;
    if(onPitch(lesson))trip.disengaged=false;
    if(lesson.kind==='festival'){
      subtitle=sights.preparation[1];enter('preparation');
      info('夏休み。吹き抜けで、月を塗る。',
        '共通棟と高校棟の間の吹き抜け。グラウンドへ下りる階段の上で、丸柱のそばに鞄を並べ、みんなで大きな紙を青く塗った。<br>小川「上板橋の切符、なんで片道なんだよ」<br>「帰宅部だぞ。往復にしたら学校に戻ってくるだろ」',
        ()=>festival(0),'student','幕を上げる');
      return;
    }
    if(lesson.kind==='lab'){
      S.win(p,'lab');quiet();save();sound('stamp');
      info('魔法の角砂糖をもらった',lesson.line,leave,lesson.face,'カバンにしまう');
      return;
    }
    if(lesson.kind==='sugar'){sugar();return;}
    if(lesson.kind==='physics')return physicsLesson(-2);
    startFight(lesson,room);
  }
  function schoolFight(student){
    const outdoor=view==='walk',place=outdoor?trip:hall;
    place.stop();save();checkpoint=JSON.stringify(p);
    place.fallen=null;
    const label=outdoor?S.grade[p.year-1]:student.door.label;
    if(outdoor){
      encounter=JohokuEncounters.field(pitch,trip.actor,student);
      stage={kind:'campus',name:'校舎の間で絡まれた',label,face:'rival',
        line:'同級生「帰宅部、今日は俺と勝負だ！」　18ｍ走るか Q で離脱。'};
    }else{
      encounter=JohokuEncounters.corridor(hall,student);
      const words=student.year>p.year?'先輩「おい、今、俺のこと追い越したよな？」':'同級生「おい、廊下を走るなよ！　俺が一番だからな！」';
      stage={kind:'corridor',name:'廊下で絡まれた',label,face:'rival',
        line:label+'の'+words+'　その場で応戦するか、角か階段まで逃げよう。'};
    }
    fight=JohokuCombat.create({kind:stage.kind,label,year:p.year,profile:p,space:encounter,onToast:tell,onSound:sound});
    waiting=1.6;
    speak(stage.line,stage.face,brief,6,'作戦');hud();
  }
  function brief(){
    if(!stage)return;
    const {kind,room,seniorYear,label,line,name}=stage;
    if(fight?.friendly){
      show(label+'　／　国語',name,'<p>'+stage.hint+'</p><p>待っていると会話が進む。台詞をタップするか、E で先に進める。</p>',
        [['戻る',leave,'primary']],{back:leave,style:'notes',who:stage.face});
      return;
    }
    const intro=room==='中1A組'?'入試を突破した<span data-pupil></span>は、部活を自分で選ぶつもりだった。<br>':'';
    const extra=kind==='campus'?'離脱しても、使った品と減った体力はそのまま。':
      kind==='corridor'?'長い廊下では18ｍ走っても振り切れる。使った品と減った体力はそのまま。':
      encounter?.omura?'川島商店の前で一騎打ち。走っても先輩が回り込む。'+(p.omuraPaid?'再戦は無料。':'初戦で失うのは最大100円。')+'体力と道具は元に戻る。':
      kind==='street'?'８m以上走って相手を引き離せば逃げ切れる。不良に負けると所持金の半分を取られる。':
      seniorYear?'先輩に勝ってから黒板が使える。扉から廊下に出て最初の角か階段まで逃げてもいい。使った品と減った体力はそのまま。':
      fight?.isTeacher?'体育教師がいる時に負けると武器は全部没収。':'';
    show(label+'　／　作戦ノート',name,
      '<p>'+intro+line.replaceAll('\n','<br>')+'</p>'+
        (fight?.moves?'<p><strong>近距離　'+fight.moves.near+'<br>遠距離　'+fight.moves.far+'</strong></p>':'')+
        '<p>地面を押して移動。敵か「攻撃」を長押し。近接は予告なし。飛び道具や突進の赤い線は横にかわす。範囲技は５秒、所属技は８秒ごとに使える。</p>'+
        (stage.coach?'<p><strong>'+(stage.hint||fight.hint)+'</strong></p>':'')+
        (kind==='turf'?'<p>「亭主改造計画」で体力全回復。三連パスは３本の射線を避け、連帯責任は足元の円から出よう。</p>':'')+
        (stage.exam?'<p>授業の手合わせ。終われば持ち物は元通り。勝つと体力全回復。空きがあれば弁当を１つもらえる。</p>':
          practice===JohokuCombat.geographyRoom?'<p>光線は横にかわし、光剣は間合いの外へ。初勝利は30円。本編は進まない。</p>':
          kind==='dojo'?'<p>投げられたら着地直後に反撃。売店の柔道着があれば、投げのダメージは半分になる。</p>':'')+
        '<p class="note">'+extra+'　今の技　'+S.clubs[p.membership].desc+'</p>',
      [['戻る',leave,'primary']],{back:leave,style:'notes',
        who:stage.face||(practice===JohokuCombat.geographyRoom?'cartographer':seniorYear?'rival':(stage.coach||fight?.isTeacher)?'teacher':'student')});
  }
  function endAction(){
    // Walking off the pitch cancels that bout and resets its whole lineup.
    // Street and corridor escapes keep the part of the fight that happened.
    if(fight?.status==='won'&&!fight.friendly||(fight?.status==='playing'&&(encounter?.street||encounter?.outside))){
      const place=encounter?.street?hero:encounter?.outside?hall:view==='walk'?trip:inside;
      if(place){
        place.fallen=JohokuEncounters.fallen(fight,encounter);
        if((stage.match||stage.exam==='kendo')&&inside?.activity&&place.fallen.length)inside.setPartner(false);
      }
    }
    fight=stage=encounter=null;practice='';waiting=0;
    fireTap=secondaryFire=false;fireFinger=rightFinger=finger=waypoint=aim=null;
    game.removeAttribute('data-combat');
    dockState='';quiet();
  }
  // The speech timer and a tap both clear chapterNote. Hold the same battle
  // in place until then, including when an attack key is already held.
  function resumeMakeover(){quiet();}
  function makeover(){
    speak('肉「俺は『亭主改造計画』に参加した！」','turf',resumeMakeover,4.6,'戦闘再開');
    const note=document.createElement('strong');
    note.textContent='体力全回復。防御力20％アップ、走りとタックルは1.5倍。計算力は据え置き。';
    byId('words').append(' ',note);
  }
  // The actor and floor already exist when the other students come over.
  // An introduction is an in-world subtitle, never a second entry door.
  function startFight(lesson,room=''){
    if(p.bag){retrieve();return;}
    const outside=onPitch(lesson);
    const kind=lesson.exam?(lesson.exam==='kendo'?'kendoMatch':'classroom'):lesson.kind;
    const final=lesson.kind==='turf';
    if(final&&!atVenue())return;
    if(!outside&&!final&&!lesson.room&&!room&&inside?.floor!==kind&&!(lesson.kind==='dojo'&&inside?.activity==='judo')){
      inside=H.study(lesson.label,kind,kind==='pool'?hall?.near:null);
      enter('study');
    }
    if(outside)trip.fallen=null;
    else if(final){
      stopInput();
      encounter=JohokuEncounters.office(office);
    }else{
      if(!lesson.replay)inside.fallen=null;
      if((lesson.match||lesson.exam==='kendo')&&inside.activity)inside.setPartner(true);
    }
    // If we got past the gate with our phone, Ogawa is the one being accused.
    if(lesson.coach==='magara'&&p.phone==='held')lesson={...lesson,line:lesson.line.replace('小川「','俺「')};
    stage=lesson;practice=room;
    save();checkpoint=JSON.stringify(p);
    const roomTag=H.room(room||lesson.room)?.tag;
    const chief=teacherFace(lesson);
    if(lesson.seniorYear)encounter=JohokuEncounters.pursuit(inside,hall,hall.near);
    // During a match the partner moves, so the waiting spot is no longer an obstacle.
    if(outside)encounter=JohokuEncounters.field(pitch,trip.actor);
    const space=inside?.partner?
      {actor:inside.actor,partner:inside.partner}:encounter||inside;
    if(outside){
      const rival=trip.goal?.rival;
      if(rival){aim={x:rival.x,y:rival.y-32};fireTap=true;}
      else if(trip.goal)waypoint=pitch.locate(trip.goal);
      trip.stop();
    }else if(!final)inside.stop();
    fight=JohokuCombat.create({kind,exam:lesson.exam,year:p.year,label:lesson.label,profile:p,practice:!!room,roomTag,space,
      onMakeover:makeover,
      seniorYear:lesson.seniorYear,roomYear:H.room(room||lesson.room)?.year,
      drawChief:lesson.seniorYear?undefined:(g,x,y,w,h)=>paintFace(g,chief,x,y,w,h),onToast:tell,onSound:sound});
    // Give the first line a head start. No action or confirmation is required.
    if(fight.friendly){
      speak(lesson.line,'kuramoto',listen,20,'次へ');
      hud();return;
    }
    waiting=!lesson.seniorYear&&!outside&&!lesson.match&&!['dojo','pool'].includes(lesson.kind)?4:0;
    let who=room===JohokuCombat.geographyRoom?'cartographer':(lesson.coach||fight.isTeacher)?'teacher':'student';
    let text=lesson.line;
    if(lesson.exam){
      who=lesson.face;
    }else if(fight.isSenior){
      who='rival';
      text='日直の'+H.duty(lesson.label)+'先輩「'+(roomTag==='高入生'?'高校から来たばっかりだ。先輩の練習に付き合え！':'上級生の教室だぞ。ノックしていいか、誰に聞いた？')+'」';
      stage.line=text;
    }else if(final)text='肉「高１のリレー、まだ点呼が終わってないぞ。17＋６は21だ！」　'+p.name+'「23人です。先生、また２人足りません」';
    else if(lesson.kind==='soccer')text='ハルオ「漢字を間違えたら十ページ！」　'+p.name+'「先生の命令書には『幹事』って書いてありますよ」';
    else if(lesson.kind==='relay')text='高入生のカノ「自主練なのに出欠とるの？」　ラグビー部顧問の肉「６人ずつ２組、計10名！　全員アンカー！」　ヨウスケ「２人どこ行った？」';
    else if(lesson.match)text=S.martial[lesson.match].hint;
    speak(text,who,brief,waiting?14:7,'作戦');
    if(lesson.exam){
      const advice=document.createElement('strong');
      advice.textContent=fight.hint;
      byId('words').append(' ',advice);
    }
    hud();
  }
  // Timer and tap share one dialogue cursor. Neither takes the combat-input path.
  function listen(dt){
    if(!fight?.friendly)return;
    const reply=fight.reply;
    if(dt===undefined)fight.act('listen');
    fight.step(dt||0);
    if(fight.status==='won')resolveFight();
    else if(reply!==fight.reply){
      speak('倉本「おう、K光お前もか、今の高校生はセ◯クスもするのか！」　K光「先生、行間に書き込みすぎです」　先生が一番でかい声で笑った。','kuramoto',listen,20,'次へ');
    }
  }
  function goldenGai(){
    show('二十歳の秋　／　新宿・ゴールデン街','空白の一行',
      '<img class="reunion" alt="雨の路地に面した小さな店。原稿用紙に丸眼鏡、隣にグラスが二つ。">'+
      '<div><p>倉本先生に連れられて、六席だけの店へ。<br>「おう。約束、覚えてたか」<br>先生のおごりで、ハイボールを一口。</p>'+
      '<p>俺「先生、あの二人、あのあとどうなったんですか」<br>倉本「さあな。……で、お前はどうしてた？」</p>'+
      '<p>卒業してからのことを話していたら、終電がなくなった。<br><strong>あの一行、こんなに長かったのか。</strong></p></div>',
      [['高2I組に戻る',leave,'primary']],{style:'notes reunionPage'});
    sheet.querySelector('.reunion').src=byId('goldenGaiArt').src;
  }
  function withdraw(){
    if(stage?.kind==='campus'){
      endAction();trip.stop();save();hud();
      tell('同級生を振り切った。');
      return;
    }
    const outdoor=view==='walk';
    if(fight)p=JSON.parse(checkpoint);
    endAction();
    if(outdoor){
      trip.stop();trip.disengaged=pitch.near(trip.actor);save();
      tell('勝負を中断。もう一度挑むには、中央に戻るか行き先を選ぼう。');
    }else leaveRoom();
    hud();
  }
  function retryFight(){
    show('一時停止　／　再挑戦','戦闘の入口に戻る？',
      '<p>この戦闘で使った品と拾った戦利品を開始時に戻します。敗北回数は増えません。</p>',
      [['続ける',leave,'primary'],['入口へ',()=>{p=JSON.parse(checkpoint);endAction();trip=hall=inside=null;resume();}]],{back:leave});
  }
  // These short scenes only advance while visible. They leave the actual
  // classroom, practice ground or street as the resume point.
  const recollections={
    chemistry:{
      site:'中1A組　／　生物・化学',name:'金家くんの質問',face:'recruit',
      intro:'二宮先生が温度計を指した。「今、72度だな。アルコールが蒸発してるの、わかるか？」<br>いつもは静かな金家くんが、珍しく手を挙げた。',
      voice:'student',words:'金家くん「自殺ですか？」',cue:1.45,sfx:'tap',end:3.45,
      title:'ポワッ。',outro:'黒板消しが金家くんの頭に当たり、白い粉がふわっと舞った。<br>小川「……今の、ノートに何て書く？」<br><span data-pupil></span>「観察結果。白いのはチョークの粉」<br>欄外のメモ　アルコールは室温でも蒸発する。'
    },
    english:{
      site:'中1A組　／　英語',name:'黒板の裏',face:'english',
      intro:'高木先生、あだ名は「サザエ」。夏休みの一か月をイギリスとフランスで過ごす。<br>「今日は裏を使います。消すのがもったいないほど、よくできた例文ですから」<br>小川「やばい。裏、消してない」',
      voice:'english',words:'サザエ「誰だッ！　裏に『イギリス最高』って書いたのはッ！」',cue:.42,sfx:'hit',end:3.8,
      title:'主語がない！',outro:'高木先生は真っ赤だ。「何度言ったらわかるんだ。英語の授業だぞ。英語で書け！」<br>小川がおそるおそる聞いた。「先生、イギリスのどこが最高なんですか」<br>高木「電車でパリに行ける」'
    },
    art:{
      site:'中１　／　美術',name:'二人のザビエル',face:'artist',
      intro:'今日の課題は、歴史の教科書に載っているフランシスコ・ザビエルの肖像を木炭で写すこと。<br>小川「うちの美術の先生、あだ名がザビエルなんだ。な、似てるだろ？」<br>小川だけ、さっきから一度も教科書を開いていない。',
      voice:'artist',words:'「小川。どうしてこの絵の題が『美術の先生の自画像』なんだ」',cue:.68,sfx:'tap',end:3.8,
      title:'モデルは目の前',outro:'小川「先生、天使の輪も描いたほうがいいですか」<br>先生「よく見ろ。教科書のどこに輪がある」<br>小川「いえ、先生の頭の上に……」<br>先生が右に一歩動く。全員の目が、すっと右に動いた。'
    },
    rugby:{
      site:'土のグラウンド　／　ラグビー部',name:'練習中の一本',face:'student',
      intro:'吹き抜けの階段を下りて右。ラグビー部の練習をのぞいていたら、小川が転がってきたボールを拾った。<br>「これ、向こうに返してくるわ」',
      voice:'hero',words:'「小川！　上だ、ポールが倒れる！」',cue:1.8,sfx:'hit',end:5.0,
      title:'笛が鳴りやんだ',outro:'倒れたポールに当たり、小川が気を失った。練習は中断。先生と部員がそばにつき、主将が救急車を呼んだ。<br>数日後。戻ってきた小川が真っ先に聞いた。<br>「俺、あれで入部したことになってないよな？」'
    },
    omura:{
      site:'川越街道　／　川島商店の隣',name:'川島屋の大村先輩',face:'rival',
      intro:'下校中、みんなが「川島屋」と呼ぶ店の隣。ローソンの前に、片手で通学カバンを提げた上級生が立っている。<br>小川が小声で言った。「大村先輩だ。お前、目が合ってるぞ」',
      voice:'rival',words:'大村先輩「おい。メンチになってるぞ」',cue:1.45,sfx:'foot',end:3.35,
      title:'目線の行き先',outro:'<span data-pupil></span>「すいません。先輩の後ろにある、メンチカツの値段を見てました」<br>大村先輩は振り向いた。「……あれはコロッケだ」<br>小川「お前、よく今しゃべれたな」'
    }
  };
  let memory=null;
  function playMemory(id,after){
    const sceneData=recollections[id],source=view;
    memory={id,t:0,duel:id==='omura'&&after!==memories};
    enter('memory');
    const play=()=>{
      memory.t=0;memory.playing=true;
      speak(sceneData.words,sceneData.voice,null,sceneData.end+1);
    };
    memory.done=()=>{
      quiet();memory.playing=false;
      const next=()=>{memory=null;enter(source);after();};
      if(memory.duel)return rival(next);
      if(!p.memories.includes(id)){p.memories.push(id);save();}
      const options=[['もう一度見る',play],['先へ',next,'primary']];
      let outro=sceneData.outro;
      if(id==='omura'){
        if(!p.omuraPaid)outro+='<br><strong>挑んで負けると、所持金から最大100円取られる。</strong>';
        options.unshift([p.omuraPaid?'再挑戦（無料）':'大村先輩に挑む',()=>rival(next)]);
      }
      scene(sceneData.title,outro,options,'hero',sceneData.site);
    };
    scene(sceneData.name,sceneData.intro,[['続きを見る',play,'primary']],sceneData.face,'思い出　／　'+sceneData.site);
  }
  function memories(){
    const options=Object.entries(recollections).map(([id,m])=>{
      const seen=p.memories.includes(id);
      // Keep skipped episodes accessible to graduates and to older saves.
      const open=seen||p.year>1||p.stage>0&&['chemistry','english','art'].includes(id);
      return [m.name+(seen?'':open?'　初見':'　未見'),open?()=>playMemory(id,memories):null,'',seen?'book':''];
    });
    show('帰宅部　／　手帳の余白','放課後の思い出　'+p.memories.length+' / '+options.length,
      '<p>中１の理科・英語・美術、右手のラグビー部、下校時の川島商店。見つけた場面は何度でも振り返れる。見逃した分も中２から読めます。</p>',
      [...options,['戻る',menu,'primary']],{back:menu});
  }
  function memoryStep(dt){
    const data=recollections[memory.id],t=memory.t;
    memory.t+=dt;
    if(t<data.cue&&memory.t>=data.cue)sound(data.sfx);
    if(memory.t>=data.end)memory.done();
  }
  function afterBattle(kind,year){
    const stay=()=>{if(hall&&inside)enter('study');else freeWalk();};
    if(kind==='classroom'&&year===1){
      if(!p.memories.includes('chemistry'))return playMemory('chemistry',()=>afterBattle(kind,year));
      subtitle=sights.science[1];enter('science');
      info('中１の夏。13歳になった。',
        '理科の「ハッタリ」先生が鏡に光を当てた。<br>「鏡に垂直な線から角度を測る。ほら、<strong>入射角＝反射角</strong>だ」<br>小川「正門のパジェロの窓に先生が映ったら、向こうからも俺が見えるんですか」<br>「今朝は第一ボタンまでよく見えたぞ」',()=>{
          subtitle=sights.english[1];enter('english');
          const nextClass=()=>scene('次は美術。持ち物は鉛筆と鏡。','小川「あと、歴史の教科書がいるぞ」<br><span data-pupil></span>「……美術だよな？」',
            [['教室へ戻る',stay],['美術の授業へ',()=>playMemory('art',stay),'primary']],'student','中１　／　休み時間');
          scene('英語の高木先生、47歳',
            'あだ名は「サザエ」。黒板の I と We を指して「<strong>I am</strong>、<strong>We are</strong>」。<br>両面黒板の留め金に先生が手をかけた。後ろの席で、誰かのシャープペンが床に落ちた。',
            [['教室へ戻る',stay],['黒板を裏返す',()=>playMemory('english',nextClass),'primary']],'english','中1A組　／　英語');
        },'physics','次の授業へ');
    }else if(kind==='classroom'&&year===3){
      info('選抜クラスの同級生、ヨウスケ',
        'ヨウスケが眼鏡を押し上げた。「点呼のときは自分でも数えとけよ。先生が数え直してる間に、こっちは動けるから」<br>小川「その間に帰ってもいい？」　ヨウスケ「また人数が合わなくなるだろ」',
        leave,'yosuke','教室へ戻る');
    }else if(kind==='soccer'){
      info('主語が、一つ足りない',
        '英語の先生が「みんなで行こう」の「みんな」に線を引いた。<br>「君が誘いたいんだろ。だったら主語は <strong>I</strong> だ」<br>ヨウスケが中１の英語のノートを開く。「We だと二文字。I なら、この欄に入るぞ」',leave,'yosuke','校庭に戻る');
    }else if(kind==='turf')graduation(0);
    else stay();
  }
  function resolveFight(){
    if(!fight||fight.status==='playing')return;
    const k=stage.kind,y=p.year,label=stage.label;
    if(k==='street'){finishStreet(fight.status);return;}
    if(encounter?.challenger&&fight.status==='won'){
      endAction();save();hud();sound('stamp');
      tell(k==='campus'?'同級生「……今日は先に帰っていいぞ」':'「……お先にどうぞ」　廊下が静かになった。',4);
      return;
    }
    if(fight.isSenior&&fight.status==='won'){
      // Access lasts only for this visit. Resuming still puts us outside the door.
      const outside=encounter.outside;
      endAction();if(outside)leaveRoom();save();hud();sound('stamp');
      tell(H.duty(label)+'先輩「通ってよし。次に入るときは、また最初からな」',4);
      return;
    }
    if(stage.exam){
      const lesson=stage,won=fight.status==='won';
      // Like club training, the demonstration spends no items, even on a retry.
      p=JSON.parse(checkpoint);
      const lunch=bentoBonus();
      if(won&&!lesson.replay){S.win(p,'exam',lesson.exam);sound('stamp');}
      endAction();save();hud();
      if(lesson.exam==='literature'){
        const reward=lesson.replay?'':'<br><strong>国語の授業、終了。体力全回復　'+lunch+'</strong><br>次は正門脇の白いパジェロへ。';
        scene('先生との約束',lesson.ending+reward,
          [['約束の日へ',goldenGai,'primary']],'kuramoto','高2I組　／　放課後');
      }else if(won){
        const reward=(lesson.exam==='physics'?'体力上限 ＋５　':'')+'体力全回復　'+lunch;
        const report=()=>scene('実技、合格。',lesson.ending+'<br><strong>'+reward+'</strong>',
          [['戻る',leave,'primary']],lesson.face,lesson.name);
        speak(lesson.ending,lesson.face,report,14,'顛末');
        tell('実技、合格。'+reward,3.5);
      }else{
        scene('追試、やってくか？',lesson.hint+'<br>持ち物は手合わせ前の状態に戻った。',
          [['もう一度挑む',()=>startFight(lesson),'primary'],[hall?'廊下へ':'屋外へ',leaveRoom]],lesson.face,lesson.name);
      }
      return;
    }
    if(stage.match){
      const id=stage.match,won=fight.status==='won',team=S.martial[id];
      p=JSON.parse(checkpoint);
      const first=won&&S.signClub(p,id);
      endAction();save();
      scene(won?'一本。礼！':'もう一本、お願いする？',
        won?team.quote+(first?'<br><strong>'+team.name+'と同盟　＋50円</strong><br>次の戦闘から同行。'+support[id]+'。':'<br>片付けまでが稽古。礼をして別れた。'):
          team.hint+'<br>体力と持ち物が稽古前の状態に戻った。',
        [['稽古を終える',inside?.activity?leave:leaveRoom,won?'primary':''],['もう一本',()=>sparring(id),won?'':'primary']],'student',team.name+'　／　手合わせ');
      return;
    }
    if(fight.status==='lost'){
      const cost=Math.ceil(p.money*.1);
      beforeLoss={...p};
      S.lose(p,k,fight.isSenior||k==='corridor'?label:practice,fight.teacherPresent);endAction();
      if(k==='soccer'){
        subtitle='敗北　／　校庭で土下座';enter('bow');save();
        scene('ハルオ「姿勢を正せ！」','<span data-pupil></span>は先生の前で深々と土下座した。<br><span data-pupil></span>「先生、今の姿勢でどうやって漢字を書くんですか」',
          [['翌朝へ',()=>nurse(cost),'primary']],'teacher');
      }else nurse(cost);
      return;
    }
    const isPractice=!!practice,place=p.place,story=stage.name,lunch=bentoBonus();
    sound('stamp');
    let reward='';
    if(isPractice){
      if(!p.practiced.includes(practice)){p.practiced.push(practice);p.money+=30;reward='初回ボーナス 30円';}
    }else reward=S.win(p,k);
    if(k!=='turf')p.place=place;
    const banner='放課後、奪還。';
    if(!isPractice&&k==='classroom'&&y===1)sound('chairs',49);
    const lines={
      pool:'大塚先生「よし、今日の補習は水に流す！」　ビート板の裏に「補習は毎日」と油性ペンで書いてある。<br>水泳部員「その字だけ、いくら泳いでも消えないんです」',
      dojo:'柔道部顧問「いい受け身だ。明日から毎日来い！」　俺「じゃあ今日は帰っていいんですね？」<br>放送が入る。委員長「携帯の持ち主だけ残ってください。……俺以外、帰っていいです」',
      soccer:'ハルオの命令書は漢字を一字間違えていた。先生の机にそっと、真っ白なノートを十ページ開いておいた。',
      relay:'肉「点呼が合うまで解散しないぞ！」　カノ「じゃ、続きは卒業の日で」<br>肉は本当に点呼簿の端に「卒業の日」と書いた。カノ「……冗談、通じねえな」',
      turf:'高１のリレーの点呼表から、やっと「全員参加」の四文字が消えた。<br>扉の向こうでカノが言った。「俺の冗談、回収に２年かかったな」　廊下を戻る足音は、今度はちゃんと二人分だった。',
      classroom:y===1?'小川「俺も見学者だったんだけど」　名簿を裏返し、二人で最初の下校時刻を書いた。帰宅部、部員２名。顧問不在。<br>「礼」の「れ」で49脚が鳴った。小川「うち、陸上部より速くない？」':
        y===3?'チョウサ先生「赤が２枚、青が２枚。配ったのは３枚です」　ヨウスケ「４枚です。先生、検算しましょう」　号令の数字の間違いを探す「検算」を教わった。':
        'チャイムが鳴った。マガラ先生「また携帯ですか」　全員「チャイムです」<br>日直「チョウサ先生が呼んでたぞ。高校棟５階の第1化学室に寄ってくれって」'
    };
    const geography=practice===JohokuCombat.geographyRoom;
    const learnable=!isPractice&&k!=='turf'&&S.unspent(p);
    const line=(geography?'ガンダム「では、ここから駅までの最短経路を示せ」<br><span data-pupil></span>「実際に帰ってみせます」':isPractice?label+'の日直、'+H.duty(label)+'と握手。「次はこっちが勝つからな」':lines[k])+
      (reward?'<br><strong>獲得　'+reward+'</strong>':'')+
      (!isPractice&&p.stage===1?'<br>体力上限 ＋５　体力全回復　'+lunch:'')+
      (!isPractice?'<br>お小遣い ＋100円　成長 ＋１点'+(learnable?'<br>カバンの「技の習得」で新しい技を覚えよう。':''):'');
    if(encounter?.office)office.result={fight:JohokuEncounters.officeResult(fight),encounter};
    endAction();save();hud();
    const extra=!isPractice&&(k==='classroom'&&[1,3].includes(y)||k==='soccer'||k==='turf');
    const voice=geography?'cartographer':'hero';
    const report=()=>scene(banner,line,[[extra?'続きを見る':'戻る',extra?()=>afterBattle(k,y):leave,'primary']],voice,story);
    const news=geography?'ガンダム「帰宅部の実技、合格。……おい、本当に帰るのか」':isPractice?label+'の日直と握手した。':lines[k].split('<br>')[0];
    speak(banner+'　'+news,voice,report,office?Infinity:12,'顛末');
    if(learnable)tell('カバン → 技の習得　残り '+learnable+' 点',4);
    else if(reward)tell('獲得　'+reward,3.5);
  }
  function nurse(cost=0) {
    subtitle='共通棟２階';enter('nurse',true);
    const seized=p.bag?.confiscated,senior=H.senior(H.room(p.bag?.label),p.year);
    info(seized?'残されたのは、両こぶし。':p.bag?.kind==='campus'?'校舎の外から、保健室へ。':p.bag?.kind==='corridor'?'廊下から、保健室へ。':senior?'上級生の教室から、保健室へ。':'髪の毛だけ、セーブされていない。',
      '翌朝。鏡の中の<span data-pupil></span>は坊主だった。'+(cost?'お小遣いも'+cost+'円減った。':'')+'<br>体力は全回復。'+
      (seized?'<strong>体育教師が武器を全て没収。</strong> チョークも黒板消しも、武器用の通学カバンまで持っていかれた。':
        senior?'武器は無事だ。廊下でカバンを受け取れば、教室に入らずに帰れる。':'レベル、装備、同盟は残った。')+
      (senior&&!seized?'':bagName()+'と弁当は昨日の場所だ。'),
      retrieve,'hero','カバンを取りに行く');
  }
  function retrieve(){
    if(!p.bag){leaveRoom();return;}
    const b=p.bag,where=b.kind==='campus'?'校舎の間の通路':b.label||S.nextStage(p)?.label||'教室';
    if(b.kind==='campus'){
      // Keep the nurse checkpoint until the handoff is acknowledged.
      if(!trip)trip=walkFrom(p.outside);
      enter('walk');
    }else{
      stage={kind:b.kind,label:where};subtitle=where;enter('retrieve');
    }
    const whereFound=b.kind==='corridor'||H.senior(H.room(where),p.year)?where+'の前の廊下':where;
    const food=Math.min(b.food,S.maxBento-p.bento);
    info(bagName()+'を発見',whereFound+'にいた仲間が見張っていた。「カバンも坊主にされるかと思った」<br>弁当 ×'+food+' を回収。'+
      (b.confiscated?'没収された武器は戻らない。教室の<strong>黒板</strong>でチョークを、<strong>忘れ物の机</strong>でほかの武器を無料で取り直せる。':'もう一度挑戦できる。'),()=>{
      S.recover(p);stage=null;
      const room=b.kind!=='campus'&&H.room(b.label||S.nextStage(p)?.room);
      if(b.kind==='turf'){
        if(!trip)trip=walkFrom(p.outside);
        foyer(H.staffroom.wing,'office');
      }else if(room){
        if(!trip)trip=walkFrom(p.outside);
        openHall(room.label,hall?.near?.label===room.label?hall.position:undefined);
      }else{
        freeWalk();trip.disengaged=pitch.near(trip.actor);save();
      }
      tell('カバンを回収。装備を整えたら、もう一度挑戦できる。',4);
    },'student','受け取る');
  }
  function festival(step,outcome=''){
    sceneStep=step;subtitle='高１の秋　／　文実の一日';enter('festival');
    if(step===0){
      scene('自動改札の中に、友達がいる',
        'あの月が、玄関の真上に上がった。男子校に他校の女子生徒がやって来た。放送部の澪が手作りの改札に切符を入れる。中から声がした。<br>小川「お前、今日、二人なんだ」<br>澪「今の、もう一回お願いします」　中の小川が急に駅員らしい美声を出した。<br>澪「あとさ、日本一速い帰り支度、録らせてくれる？」',
        [['ＪＯＹ焼きそばを買いに行く',()=>festival(1),'primary']],'visitor','一度きりのJ北祭　／　午前');
    }else if(step===1){
      const favor=S.favor(p);
      const replies=[
        '澪「片付けまで、20分だけ空いてるよ」',
        '澪「そのシャツいいね。私の学校の制服も水色なんだ。……それで、さっき何を言いかけたの？」',
        '澪「その赤いセーター、遠くからすぐ分かった。私、<span data-pupil></span>と二人で回りたいな」<br><span data-pupil></span>「……主語、そっちから来た」'
      ];
      scene('英語のノートの、あの一文字',
        '「みんなで行こう」の「みんな」に線を引く。<strong>I、つまり俺。</strong><br>'+replies[favor]+
        '<br><span class="note">二人で回ればデートのチャンス。ワル度＋12。見回りの先生には注意。</span>',
        [['友達と録音を手伝う',()=>festival(3,'friends')],[favor===2?'澪の誘いに応じる':'二人で回ろうと誘う',()=>festival(2),'primary']],'visitor','J北祭　／　昼　　好感度 ＋'+favor);
    }else if(step===2){
      scene('澪「じゃあ、プラネタリウム」',
        '「暗いところで改札の声を聞きたい」　笑って切符を２枚くれた。廊下では先生が当番表と俺の顔を交互に見ている。',
        [['今すぐ行く',()=>festival(3,'caught')],['カノと当番を交代する',()=>festival(3,'stars'),'primary']],'visitor','J北祭　／　午後');
    }else{
      p.festival=outcome;
      const choice={
        friends:'澪と放送係の手伝いに合流した。小川の「足元にご注意ください」だけでＭＤの一曲目が終わった。',
        caught:'見回りの先生「文化祭をデートに使うな！」　当番に戻った。ポケットの切符の裏には、澪の字で次に空いている時刻が書いてあった。',
        stars:'星が点いた。澪「次の日曜も、二人で。今度は彼女として行っていい？」<br>「はい！」<br>録音を聞き直した。俺より先に小川が「はい」と言っていた。<br><strong>澪と付き合うことになった。</strong>'
      };
      // Resolve the date with the festival checkpoint so a reload cannot charge it twice.
      const gain=outcome==='friends'?0:S.mischief(p,'date').gain;
      if(outcome==='caught')p.scolded++;
      S.win(p,'festival');p.hp=p.maxHp;save();
      sound('chairs',49);
      scene('放送部のＭＤ',choice[outcome]+(gain?'　<strong>ワル度＋'+gain+'</strong>':'')+
        '<br>閉会後、クラス49人で「帰りの礼」を再現した。澪がＭＤを１枚置いていく。',
        [['ＭＤをしまう',()=>motherVisit(freeWalk),'primary']],outcome==='caught'?'teacher':'visitor','J北祭　／　閉会');
    }
  }
  function sugar(){
    if(!atVenue()||trip.near?.id!=='car'||!S.hasSugar(p))return;
    scene('パジェロ、糖結注意',
      S.nextStage(p).line+'<br>ヨウスケ「『凍』と『糖』を間違えてる。あの先生の誤字、現実になるんだよな」<br>小川「誰も乗ってないぞ。あれ、お前のカバン、光ってる！」',
      [['今は使わない',leave],['角砂糖の魔法をかける',()=>{
        if(!atVenue()||S.nextStage(p)?.kind!=='sugar'||!S.hasSugar(p))return;
        subtitle='正門脇　／　角砂糖の魔法';sceneStep=1;blastPlayed=false;
        // Leaving the walking map saves the actual approach point and the
        // spent cube together, before the first frame of the animation.
        S.win(p,'sugar');enter('sugar');trip=null;
      },'primary','candy']],'yosuke','正門脇　／　駐車場');
  }
  // Keep the graduation checkpoint. A reload resumes the current application
  // page without repeating the duel or awarding its drops a second time.
  function university(){
    const step=p.application;
    subtitle=graduationMonth+'　／　大学入試';
    if(view!=='university')enter('university');
    const next=page=>{
      if(page)p.application=page;
      else delete p.application;
      save();
      if(page)university();else graduation(0);
    };
    if(step==='result'){
      show('日本体育大学　／　入学試験','合否通知書',
        '<p><b data-pupil></b> 殿　六年間の受験勉強は、まったく役に立たなかった。</p>'+
        '<table><tbody><tr><th>体罰テスト</th><td>合格</td></tr><tr><th>知力テスト</th><td>合格</td></tr>'+
        '<tr><th>体力テスト</th><td>不合格</td></tr></tbody></table>'+
        '<p>J北のおかげで、体罰テストおよび知力テストには合格しましたが、体力テストで落ちました。</p>'+
        '<strong>あなたの浪人は決まりました。</strong>',
        [['卒業式へ',()=>next(null),'primary']],{style:'application verdict'});
      return;
    }
    const rewritten=step==='rewrite';
    const options=['東京大学','慶應大学','早稲田大学','日本体育大学'].map((name,i)=>[
      '<b>'+(i+1)+'</b> '+(rewritten?'日本体育大学':name),()=>next(rewritten?'result':'rewrite')]);
    show('高３　／　進路希望調査票','受験する大学はどこにしますか？',
      rewritten?'<p>体育科の赤ペンが走った。<br>「希望どおり、四校から自由に選べ」</p>':
        '<p>小川「六年間、ここまで来たんだ。<br>最後ぐらいは自分で決めようぜ」</p>',
      options,{style:rewritten?'application rewritten':'application'});
  }
  let finaleTime=0;
  function graduation(step){
    if(step===0&&p.application)return university();
    sceneStep=step;
    subtitle=graduationMonth+'　／　'+(step<2?'一脚ぶんの遅刻':step<4?'最後の下校':'卒業写真');
    if(step===3){finaleTime=0;blastPlayed=false;}
    enter('graduation');
    if(step===0) {
      info('最後のドロップ','<strong>ただの赤いチョーク。攻撃力０。説明文は「書き直せる」。</strong><br><span data-pupil></span>は最初の見学者名簿に「次の帰宅部に渡す」と書き、チョークを添えた。裏は９クラスの名前でいっぱいだった。',
        ()=>graduation(1),'hero','帰りの礼');
    }else if(step===1) {
      sound('chairs',48);
      info('聞こえたのは、48脚。',
        '澪のＭＤの中では49脚が一斉に鳴る。今、鳴らなかったのは窓際の１脚だった。<br>小川「おい。帰宅部が最後まで残ってどうする」<br><span data-pupil></span>「……あと５分だけ、自主練」',
        ()=>graduation(2),'student','正門まで歩く');
    }else if(step===2) {
      sound('chairs',1);
      scene('最後の下校',
        '「礼が聞こえん！」　６年間、正門に立っていたラグビー部顧問の肉が、校内で<span data-pupil></span>を叩いた。<br>小川「もう我慢しなくていい。今の体罰、俺も見てた。警察に連絡した。門の外にいるぞ！」',
        [['校門の外へ逃げる',()=>graduation(3),'primary']],'student',graduationMonth+'　／　J北学園 正門');
    }else if(step===3){
      // Play the whole pursuit before the group returns for a photograph.
      return;
    }else if(step===4){
      info('公道で、笛が止まった。',
        '校門を飛び出した<span data-pupil></span>を警察官が保護。公道まで追ってきた肉は、体罰を目撃した生徒たちの証言で逮捕された。<br>全員が離れたあと、高２の角砂糖の魔法で、修理途中の無人のパジェロだけが大爆発。また黒焦げだ。<br>小川「校則だと二度目は親呼び出しだぞ。三菱、来るかな」',
        ()=>graduation(5),'hero','最後の点呼');
    }else {
      info('新任「２人組を７組。」','後日、撮り直した卒業写真。肩を組んだ僕らの後ろには、撮影を手伝う後輩が15人。<br>新任の体育教師「余った１人は笛を持ってくれ」<br><br><strong>ヨウスケ「……まずい。今度のは、算数ができる。」</strong>',
        ()=>{enter('ending',true);record();},'yosuke','卒業する');
    }
  }
  function record(){
    const names=Object.values(S.teachers);
    show('J北学園　／　卒業証書　'+graduationMonth,'帰宅部　<span data-pupil></span> 殿',
      '<p>一刻も早く帰りたかった。卒業の日を除いて。</p>'+
      '<p>６年間の先生たち　'+names.join('、')+'</p>'+
      '<div class="row">'+badge('school','全６学年 修了')+'</div>'+
      '<p>坊主 '+p.shaves+'回　／　先生のお説教 '+p.scolded+'回<br>川島商店のお菓子 '+p.treats+'個　／　ゲーセン '+p.arcadeBest+'点<br>模擬戦 '+p.practiced.length+'教室　／　他校生との遭遇 '+p.encounters+'回</p>'+
      '<p>ワル度 '+p.bad+' / 100　停学 '+p.suspensions+'回　母親呼び出し '+p.summons+'回</p>'+
      '<p class="note">改札の中の小川「ご卒業、おめでとうございます」</p>',[
        ['記録を閉じる',leave],['卒業式をもう一度',()=>graduation(0)],['新規ゲーム',()=>admission()]
      ],{back:leave,who:'hero'});
  }
  function penaltyBook(){
    sound('scrape');
    const counts=[
      ['号令ビンタ',17],['廊下正座',6],['地獄の兎跳び',21],['空気イス',14],
      ['連帯腕立て',8],['説教プランク',12],['無限もも上げ',15],['おかわり一周',7]
    ];
    // Stroke order of 正. Retain even a partly written group of five.
    // Seed the ink positions with the date so re-opening the book never rewrites it.
    const strokes=['M-10 -9 Q-3 -8 9 -10','M0 -8 Q1 1 0 9','M0 0 L8 -1','M-7 0 L-6 9','M-11 10 Q-5 9 11 9'];
    let seed=202403;
    const wobble=range=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return Math.round(range*(seed/2147483648-1));
    };
    function marks(count){
      let ink='';
      for(let i=0;i<count;i+=5){
        const x=17+i*6+wobble(3),y=15+wobble(2);
        ink+='<g transform="translate('+x+' '+y+') rotate('+wobble(12)+')">';
        for(const d of strokes.slice(0,count-i))ink+='<path d="'+d+'" stroke-width="'+(2.3+wobble(5)/10)+'"/>';
        ink+='</g>';
      }
      return '<svg viewBox="0 0 154 30" aria-hidden="true">'+ink+'</svg>';
    }
    const rows=counts.map(([label,n])=>'<tr><th scope="row">'+label+'</th><td>'+marks(n)+'</td><td>'+n+'回</td></tr>').join('');
    const total=counts.reduce((sum,[,n])=>sum+n,0);
    const close=()=>{office.closeBook();sound('ledger');};
    // The last line is scrawled by hand, independent of the device's Japanese fonts.
    const targets='<svg viewBox="0 0 284 56" role="img"><title>石井、小川、原田</title>'+
      '<path d="M6 12L40 7L44 11L8 15ZM23 11L29 11Q19 29 2 36Q19 20 23 11ZM16 25L37 22L42 24L37 39L40 41L22 42L19 45ZM21 28L22 38L34 37L36 26Z" fill-rule="evenodd"/>'+
      '<path d="M48 20L85 15L88 18L51 23ZM45 31Q68 26 87 26L90 29L47 34ZM58 10L63 11Q66 39 48 45Q61 35 58 10ZM72 6L78 8L75 45L72 40ZM90 35Q99 37 99 45Z"/>'+
      '<path d="M121 9L126 11L124 44Q118 42 113 35L120 38ZM112 21L116 25Q110 33 102 34ZM131 19Q141 21 142 31L138 29ZM151 12L156 14Q155 37 143 43Q152 30 151 12ZM162 10L166 12L166 36L163 33ZM174 7L179 8L178 46L175 40ZM184 35Q193 37 192 44Z"/>'+
      '<path d="M200 13L231 8L235 11L204 16Q204 39 192 45Q202 31 200 13ZM219 13L223 13L218 19L230 16L233 18L229 30L210 32L208 18L215 19ZM213 22L213 28L226 27L228 20ZM211 24L230 22L229 24L212 26ZM218 30H222L221 46L213 40L218 41ZM209 34L213 36L203 43ZM226 33L235 36L234 40Z" fill-rule="evenodd"/>'+
      '<path d="M240 13L245 14L276 9L280 12L275 44L272 40L246 42L243 44ZM245 17L247 38L271 36L275 13Z" fill-rule="evenodd"/>'+
      '<path d="M257 15L262 14L261 39L257 38ZM244 26L275 22L273 26L245 29ZM35 39Q37 41 36 48Q34 53 38 51L38 38ZM71 37Q73 40 72 51Q74 56 75 51L75 35ZM176 39L177 50Q179 54 179 48L178 36ZM270 38L271 47Q274 52 274 47L273 37Z"/>'+
      '<circle cx="9" cy="23" r="1.5"/><circle cx="77" cy="48" r="1"/><circle cx="132" cy="40" r="1.3"/><circle cx="233" cy="5" r="1.6"/><circle cx="279" cy="46" r="1.2"/></svg>';
    show('体育科教員室　／　2024年3月','体罰記録帳',
      '<span class="seal" role="img" aria-label="㊙">秘</span>'+
      '<table><thead><tr><th>種目</th><th>実施記録</th><th>回数</th></tr></thead><tbody>'+rows+
      '</tbody><tfoot><tr><th colspan="2">今月の合計</th><td>'+total+'回</td></tr></tfoot></table>'+
      '<p class="targets">次のターゲット'+targets+'</p>',
      [['記録帳を閉じる',close,'primary']],{style:'ledger',back:close});
  }
  function act(cmd){
    if(sheet.open||view==='sugar'&&sceneStep===1)return;
    if(view==='title'){
      if(cmd==='2d'||cmd==='3d')return setDisplay(cmd==='2d');
      if(cmd==='audio')return audioSettings();
      if(cmd==='album')openPhoto(0);
      if(checking)return;
      if(cmd==='start')byId('start').hidden?newGame():playSlot();
      if(cmd==='new')newGame();
      if(cmd==='slots')saveList();
      if(cmd==='account')accountMenu();
      if(cmd==='help')howto();
      return;
    }
    if(view==='album'){
      if(cmd==='menu')titleScreen();
      if(cmd==='map'||cmd==='overview')openPhoto(0);
      if(cmd==='auto'||cmd==='index')albumIndex();
      if(cmd==='previous')openPhoto(albumPage-1);
      if(cmd==='following'||cmd==='use')openPhoto(albumPage+1);
      return;
    }
    if(cmd==='lens'&&!lens.hidden){fullScene=!fullScene;resize();paint();return;}
    if(view==='memory'){
      if(cmd==='use'){memory.t=recollections[memory.id].end;memory.done();}
      else if(cmd==='menu')show('思い出','一時停止','',[['戻る',leave,'primary']],{back:leave});
      return;
    }
    if(cmd==='menu'){menu();return;}
    if(cmd==='ledger'&&office?.result)return penaltyBook();
    if(cmd==='story'||office?.result&&(cmd==='use'||cmd==='fast')){
      if(chapterNote)chapterNote();else quiet();
      return;
    }
    if(chapterNote===resumeMakeover){
      if(cmd==='use')resumeMakeover();
      return;
    }
    if(fight?.friendly){
      if(cmd==='use')listen();
      return;
    }
    if(fight){
      if((encounter?.outside||encounter?.challenger)&&['board','use'].includes(cmd)){
        tell(encounter.outside?'廊下ではチョークを補給できない。角か階段まで逃げよう。':'通路ではチョークを補給できない。Q で離脱。');return;
      }
      if(cmd==='road'&&fight.isSenior&&!encounter.outside){
        fight.act('cancel');waypoint=H.seating.door;waiting=0;quiet();return;
      }
      if(cmd==='road'&&(view==='study'||view==='walk'||office)&&!fight.isSenior){withdraw();return;}
      if(fight.isSenior&&cmd==='board'){
        tell('上級生との対決だ。先輩に勝つまで黒板は使えない。');return;
      }
      if(cmd==='rightMenu')rightMenu();
      else if(cmd==='bag'||(cmd==='w3'&&p.weapon===3))weaponMenu();
      else if(['w0','w1','w3'].includes(cmd)){
        const slot=Number(cmd[1]),id=weaponSlots()[slot],blocked=weaponBlock(id);
        if(blocked)tell(weapons[id].name+'　'+blocked);
        else {p.weapon=slot;saveLoadout();}
      }
      if(cmd==='technique'&&!p.technique){tell('戦闘前にカバンの「技の習得」で技を選ぼう。');return;}
      if(['board','use','eat','fire','area','special','technique','secondary'].includes(cmd)){
        if(['board','use'].includes(cmd)||finger===null&&['fire','secondary'].includes(cmd))waypoint=null;
        waiting=0;
        fight.act(cmd);
      }
      if(fight.status!=='playing')resolveFight();
      hud();return;
    }
    if(cmd==='technique'&&['road','walk','corridor','study','north','sweets'].includes(view)){skillTree();return;}
    // If the player reloaded before a meeting, wait for a deliberate action. Never stop gate entry.
    if(p.motherDue&&['road','north','sweets','walk','corridor','study'].includes(view)&&
      !['save','pause','title'].includes(cmd))return motherVisit(()=>act(cmd));
    if(office){
      if(office.result)return;
      if(cmd==='road')office.go(1);
      else if(cmd==='use'||cmd==='fast'){
        if(!office.near){
          if(office.goal<0)office.stop();else office.go(-1);
        }else if(!office.inside){
          const next=S.nextStage(p);
          if(p.year===6&&next&&next.kind!=='turf'){
            sound('scream');
            const retreat=()=>office.go(1);
            return show('共通棟２階　／　体育科教員室前','扉の奥から生徒の悲鳴',
              '<p>「うわああああっ！」<br><strong><span data-pupil></span></strong>「とても入れる雰囲気ではない……」</p>',
              [['引き返す',retreat,'primary']],{style:'scene',who:'hero',back:retreat});
          }
          office.enter(next?.kind==='turf');sound('door');quiet();
          hud();paint();
        }else penaltyBook();
      }
    }else if(view==='road') {
      if(cmd==='map')routeMap();
      if(cmd==='uniform'&&p.direction>0)wardrobe();
      if(cmd==='auto'||cmd==='fast'){
        const speed=cmd==='auto'?1:2;
        if(auto===speed)stopInput();else startWalk(speed);
      }
      if(cmd==='north'&&p.m<=16)visitPlaza('north');
      if(cmd==='shopfront'&&Math.abs(p.m-R.shopTurn)<20)visitPlaza('sweets');
      if(cmd==='next')advance();
      if(cmd==='use'){
        if(p.m<=16&&p.direction<0)advance();
        else if(Math.abs(p.m-R.shopTurn)<20)visitPlaza('sweets');
        else if(p.m<=16)visitPlaza('north');
        else if(p.m>R.length-28&&p.direction===1)gate();
        else startWalk(1);
      }
      if(cmd==='bag')inventory();
    }else if(view==='walk'||view==='corridor'){
      if(cmd==='bag')inventory();
      else if(cmd==='club')clubMenu();
      else if(cmd==='places')facilities();
      else if(flight){
        itinerary=null;
        if(cmd==='road')flight.go(0);
        if(cmd==='ascend')flight.go(1);
        if(cmd==='descend')flight.go(-1);
        if(cmd==='use')flight.go(flight.up?1:-1);
      }
      else if(cmd==='stop'||cmd==='use'&&itinerary)stopInput();
      else if(['library','hall','passage','judo','kendo','gym','computer'].includes(cmd))visit(cmd);
      else if(cmd==='return')startReturn();
      else if(cmd==='venue'&&atVenue())stageIntro();
      else if(cmd==='guide'||cmd==='fast'){
        if(!S.nextStage(p))startReturn();
        else if(cmd==='fast'&&atVenue())stageIntro();
        else guide();
      }else if(view==='walk'){
        if(cmd==='map')campus();
        if(cmd==='directions'||cmd==='auto')walkMenu();
        if(cmd==='use')trip.near?walkVisit(trip.near.id):walkMenu();
      }else if(view==='corridor'){
        if(cmd==='map')campus();
        if(cmd==='road')follow({spot:'outside',name:'玄関'});
        if(cmd==='auto'||cmd==='practice')practiceMenu();
        if(cmd==='use'&&hall.near)hall.approach(hall.near.label,true);
      }
    }else if(view==='study'){
      if(cmd==='map')campus();
      else if(cmd==='road')follow({name:'廊下',leave:true});
      else if(inside.classmates&&cmd==='use')classmates();
      else if(cmd==='review'&&canReplayLiterature())startFight({...literature,replay:true});
      else if(inside.activity&&cmd==='use')greetPartner();
      else if(inside.activity&&(cmd==='practice'||cmd==='auto'))sparring(inside.activity);
      else if(inside.service&&cmd==='use')detour(inside.service);
      else if(inside.floor==='infirmary'&&cmd==='use')inside.go(477,303,'rest');
      else if(cmd==='bag')inventory();
      else if(cmd==='club')clubMenu();
      else if(cmd==='return')startReturn();
      else if(cmd==='guide'||cmd==='fast')S.nextStage(p)?guide():startReturn();
      else if(inside.floor==='classroom'){
        if(cmd==='board'||cmd==='use')blackboard();
        if(H.room(inside.label)?.special)return;
        if(cmd==='lost'&&missingTools().length)lostDesk();
        if(cmd==='practice'||cmd==='auto')stageIntro(inside.label);
        if((cmd==='shorinji'||cmd==='judo')&&inside.label==='高2D組')detour('shorinji');
      }
    }else if(view==='north'||view==='sweets'){
      if(cmd==='road')leavePlaza();
      if(cmd==='use'||cmd==='play'||cmd==='snack'){
        if(view==='north')playArcade();else snackShop();
      }
      if(cmd==='lawson')purchase('lawson');
    }else if(view==='arcade'){
      if(cmd==='exitArcade'||cmd==='road'){enter('north',true);motherVisit();}
      if(cmd==='play'||cmd==='use'||cmd==='launch'){
        if(arcade.status==='ready')fireTap=true;
        else if(arcade.status!=='playing')playArcade();
      }
    }else if(view==='nurse'&&['use','recover'].includes(cmd))retrieve();
    else if(view==='ending'&&['record','use'].includes(cmd))record();
    hud();
  }
  const shortcuts={KeyO:'places',KeyM:'map',KeyB:'bag',KeyC:'club',KeyF:'fast',KeyG:'auto',KeyN:'north',KeyU:'uniform',KeyE:'use',
    KeyX:'computer',KeyJ:'judo',KeyI:'kendo',KeyY:'gym',KeyK:'library',KeyH:'hall',KeyP:'passage',KeyR:'board',KeyQ:'road',KeyZ:'lost',Digit0:'w0',Digit1:'w1',Digit2:'area',Digit5:'special',Digit6:'technique',Digit7:'secondary',Digit3:'w3',Digit4:'eat',Escape:'menu'};
  document.addEventListener('keydown',e=>{
    shiftHeld=e.shiftKey;
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(sheet.open){
      if(view==='university'&&sheet.classList.contains('application')&&p.application!=='result'&&/^[1-4]$/.test(e.key)){
        e.preventDefault();if(!e.repeat)choose(Number(e.key)-1);return;
      }
      if(sheet.classList.contains('atlas')&&e.code==='KeyM'){
        e.preventDefault();if(!e.repeat)choose('back');return;
      }
      if(sheet.classList.contains('mixer')&&e.target.matches('input,select'))return;
      if(e.target instanceof HTMLInputElement){
        // Let the IME consume its own keys before an Enter can submit the name.
        if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&!e.repeat){
          e.preventDefault();
          if(e.target.id==='loginName')byId('loginPassword').focus();
          else sheet.querySelector('button.primary')?.click();
        }
        return;
      }
      if(e.repeat&&(e.code==='Enter'||e.code==='Space'))e.preventDefault();
      if(!e.repeat&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
        e.preventDefault();
        if(e.target.matches('button[data-lamp]')){
          const i=Number(e.target.dataset.lamp);
          const row=Math.floor(i/3),col=i%3;
          const x=clamp(col+(e.code==='ArrowLeft'?-1:e.code==='ArrowRight'?1:0),0,2);
          const y=clamp(row+(e.code==='ArrowUp'?-1:e.code==='ArrowDown'?1:0),0,1);
          sheet.querySelector('[data-lamp="'+(3*y+x)+'"]').focus();
          return;
        }
        const list=[...sheet.querySelectorAll('button:not(:disabled):not([hidden])')];
        const i=list.indexOf(document.activeElement);
        list[(i+(e.code==='ArrowLeft'||e.code==='ArrowUp'?-1:1)+list.length)%list.length]?.focus();
      }
      return;
    }
    if(view==='title'){
      if(e.target instanceof HTMLButtonElement)return;
      if(!e.repeat&&(e.code==='Enter'||e.code==='Space')){e.preventDefault();act('start');}
      return;
    }
    if(e.target instanceof HTMLButtonElement&&e.code==='Enter')return;
    if(view==='album'&&['ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault();
      if(!e.repeat)act(e.code==='ArrowLeft'?'previous':'following');
      return;
    }
    if(e.code.startsWith('Arrow')||e.code==='Space'||e.code in shortcuts)e.preventDefault();
    keys.add(e.code);
    if(e.repeat)return;
    if(e.code==='Space'){
      if(view==='album'&&albumPage){pan=null;albumHit(wide/2,high/2);return;}
      if(fight){act('fire');return;}
      if(view==='arcade'){fireTap=true;return;}
      if(view==='road'){act('auto');return;}
    }
    if(e.code==='Enter')act('use');
    if(shortcuts[e.code])act(shortcuts[e.code]);
  });
  document.addEventListener('keyup',e=>{shiftHeld=e.shiftKey;keys.delete(e.code);});
  game.addEventListener('click',e=>{
    const b=e.target.closest('button[data-do]');
    if(!b||sheet.open)return;
    if(!['fire','secondary'].includes(b.dataset.do)||e.detail===0)act(b.dataset.do);
    if(!sheet.open)field.focus({preventScroll:true});
  });
  dock.addEventListener('pointerdown',e=>{
    const button=e.target.closest('[data-do="fire"],[data-do="secondary"]');
    if(!button||!fight||button.disabled)return;
    // Capture on the dock because the buttons are replaced as ammo and cooldowns change.
    // A second thumb must be able to cast a skill while the first keeps attacking.
    const right=button.dataset.do==='secondary';
    if(right?rightFinger!==null:fireFinger!==null)return;
    dock.setPointerCapture(e.pointerId);
    if(right){
      if(weapons[S.rightAction(p)])rightFinger=e.pointerId;
    }else{
      fireFinger=e.pointerId;secondaryFire=false;aim=null;
    }
    act(button.dataset.do);e.preventDefault();
  });
  function classmateLabelY(a){
    return a.y-(a.seat===undefined?104:a.pose==='sleep'?78:94);
  }
  function fieldPoint(e){
    const r=field.getBoundingClientRect();
    const x=(e.clientX-r.left)*wide/r.width,y=(e.clientY-r.top)*high/r.height;
    if(office&&!fight)return {x,y};
    if(terrain.active)return terrain.point(x,y);
    if(office)return JohokuOffice2D.point(wide,high,fight,x,y,office.hud);
    if(encounter?.street)return JohokuTown.streetPoint(x,y,encounter,fight);
    if(encounter?.outside)return encounter.fromHall(JohokuHallArt.point(hall,wide,high,x,y));
    if(view==='walk'&&fight){
      return pitch.point(trip.actor,wide,high,x,y,fight);
    }
    const local={x:sceneLeft+x,y};
    if(view==='study'&&inside.seating){
      if(!fight&&inside.classmates){
        // A moving boy may pass behind another name. Pick the visible label first.
        const hit=inside.classmates.findLast(a=>Math.abs(y-classmateLabelY(a)+3)<=14&&
          Math.abs(local.x-a.x)<=(a.say||a.name).length*8+12)||inside.classmates.findLast(a=>{
          const seated=a.seat!==undefined;
          return Math.abs(local.x-a.x-(seated?12:0))<(seated?57:34)&&y>=a.y-(seated?83:124)&&y<=a.y+11;
        });
        if(hit)local.classmate=hit;
      }
      local.board=local.x>891&&y>=187&&y<=473;
      local.door=Math.abs(local.x-inside.seating.door.x)<74&&y>=539;
    }
    return local;
  }
  field.addEventListener('contextmenu',e=>e.preventDefault());
  let fieldPress=null;
  function rememberPress(e,loc){
    fieldPress={scene:fight?'combat':view,loc,x:e.clientX,y:e.clientY};
  }
  // A mouse on a touch-enabled Firefox page can send only mouse events.
  // Keep the original touch point when it synthesizes a mousedown on release.
  field.addEventListener('mousedown',e=>{
    if(!fieldPress&&e.button===0&&!sheet.open)rememberPress(e,fieldPoint(e));
  });
  function fieldAttack(e,loc){
    const right=e.button===2;
    if(finger===null)waypoint=null;
    if(right&&!weapons[S.rightAction(p)]){
      fight.act('secondary',loc);
      if(fight.status!=='playing')resolveFight();
      hud();return;
    }
    fireFinger=e.pointerId;secondaryFire=right;aim=loc;fireTap=true;
  }
  field.addEventListener('pointerdown',e=>{
    if(sheet.open||e.button===1||fight?.friendly||chapterNote===resumeMakeover)return;
    // The canvas already has touch-action:none. Cancelling touch here suppresses
    // WebKit's click on release, which is how doors and map labels open.
    if(e.pointerType!=='touch')e.preventDefault();
    field.focus({preventScroll:true});
    const loc=fieldPoint(e),{x,y}=loc;
    if(e.isPrimary&&e.button===0)rememberPress(e,loc);
    field.setPointerCapture(e.pointerId);
    if(fight){
      waiting=0;
      if(fireFinger===null&&(e.button===2||fight.isEnemy(x,y))){
        fieldAttack(e,loc);return;
      }
      if(fight.isSenior&&(loc.exit||loc.door)){act('road');return;}
      if(loc.board){act('board');return;}
      if(finger===null){finger=e.pointerId;waypoint=loc;}
      return;
    }
    finger=e.pointerId;
    if(view==='album'&&photoZoom)pan={x:x+photoZoom.x,y:y+photoZoom.y,startX:e.clientX,startY:e.clientY,moved:false};
    if(view==='road'){
      if(auto){stopInput();return;}
      toShop=false;hero.goal=terrain.active?R.goal(x,y):JohokuTown.goal(x,y);
    }else if(view==='arcade'){axis=x;fireTap=true;}
  });
  // Open dialogs only after the original tap has ended. Otherwise a touch may
  // select a newly mounted item under that same finger (notably in the shop).
  field.addEventListener('click',e=>{
    const press=fieldPress;fieldPress=null;
    if(sheet.open||e.button!==0||fight)return;
    // Releasing the winning attack must not also send the pupil to a door.
    if(e.detail&&press&&press.scene!==view)return;
    // A tap belongs to the target under the finger at press time, even as the
    // doorway camera turns. A drag still uses the final point on the floor.
    const tap=e.detail&&press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<10*pageFit;
    const destination=tap?press.loc:fieldPoint(e),{x,y}=destination;
    if(view==='album')albumHit(x,y);
    else if(office)act(y>high*.75?'road':'use');
    else if(flight){
      itinerary=null;
      flight.go(y<high*.54?1:-1);
    }
    else if(view==='corridor'){
      itinerary=null;
      const dest=terrain.active?destination:JohokuHallArt.point(hall,wide,high,x,y);
      if(dest.door)hall.approach(dest.door.label,true);
      else hall.go(dest.x,dest.y);
    }else if(view==='study'){
      itinerary=null;
      const peer=inside.partner;
      if(destination.classmate)inside.approachClassmate(destination.classmate);
      else if(peer&&(destination.partner||!terrain.active&&Math.abs(x-peer.x)<54&&y>peer.y-135&&y<peer.y+10)){
        inside.go(peer.x+72,peer.y+26,'greet');
      }else if(inside.floor==='infirmary'&&(x<92||x>868||Math.hypot(x-540,y-260)<66))inside.go(477,303,'rest');
      else if(inside.seating&&(destination.exit||destination.door||destination.board)){
        const {exit,board}=inside.seating;
        const target=destination.board?board:exit;
        inside.go(target.x,target.y,destination.board?'board':'exit');
      }else if(!inside.seating&&inside.entry&&(destination.exit||y<170&&Math.abs(x-inside.entry.door.x)<78)){
        inside.go(inside.entry.exit.x,inside.entry.exit.y,'exit');
      }else inside.go(x,y);
    }
    else if(view==='walk'){
      itinerary=null;
      const pin=terrain.active?destination:JohokuWalkArt.point(trip,wide,high,x,y,fieldRivals());
      if(pin.rival)trip.disengaged=false;
      if(upperWing(pin.id)&&!JohokuWalk.onLanding(pin)){follow({spot:pin.id,name:pin.name});return;}
      if(!trip.go(pin))tell('校内の道か、建物の看板を選ぼう。');
    }
    else if(view==='sweets'||view==='north'){
      const target=terrain.active?destination:JohokuTown.plazaPoint(wide,high,view,x,y);
      if(target.action==='chat')chatShop();
      else if(target.action)act(target.action);
      else hero.goal={x:target.x,y:clamp(target.y,14/24,126/24)};
    }else if(view==='ending')record();
  });
  field.addEventListener('pointermove',e=>{
    if(sheet.open)return;
    const loc=fieldPoint(e);
    if(view==='arcade'&&(finger===e.pointerId||e.pointerType==='mouse'))axis=loc.x;
    // Pressing/releasing right while left is already down is a pointermove on a mouse.
    if(fight&&e.pointerType==='mouse'&&e.button===2&&(e.buttons&1)){
      if(e.buttons&2){fieldAttack(e,loc);return;}
      if(fireFinger===e.pointerId&&secondaryFire){
        if(finger===e.pointerId)fireFinger=null;
        else secondaryFire=false;
      }
    }
    if(fight&&fireFinger===e.pointerId)aim=loc;
    if(finger!==e.pointerId)return;
    if(view==='album'&&photoZoom&&pan){
      if(Math.hypot(e.clientX-pan.startX,e.clientY-pan.startY)>4*pageFit)pan.moved=true;
      if(pan.moved){photoZoom.x=pan.x-loc.x;photoZoom.y=pan.y-loc.y;clampPhoto();}
      return;
    }
    if(fight){
      waypoint=loc;
    }else if(view==='road'&&!auto)hero.goal=terrain.active?R.goal(loc.x,loc.y):JohokuTown.goal(loc.x,loc.y);
  });
  function release(e){
    if(e.type==='pointercancel'&&e.isPrimary)fieldPress=null;
    if(e.pointerId===rightFinger)rightFinger=null;
    if(e.pointerId===fireFinger){
      fireFinger=null;
      if(e.type==='pointercancel'){fireTap=false;fight?.act('cancel');}
      if(!fireTap)aim=null;
    }
    if(e.pointerId===finger){
      finger=null;
      if(e.type==='pointercancel'){waypoint=hero.goal=axis=null;}
    }
  }
  document.addEventListener('pointerup',release);document.addEventListener('pointercancel',release);
  document.addEventListener('lostpointercapture',release);
  window.addEventListener('blur',()=>{
    shiftHeld=false;stopInput();save();
    if(!sheet.open&&(fight||view==='arcade'&&arcade.status==='playing'))menu();
  });
  window.addEventListener('pagehide',()=>{pageAudio(true);save();book.flush();});
  window.addEventListener('pageshow',()=>pageAudio(document.hidden));
  window.addEventListener('online',()=>book.flush());
  document.addEventListener('visibilitychange',()=>{
    pageAudio(document.hidden);
    if(document.hidden){shiftHeld=false;stopInput();save();book.flush();}
    prev=performance.now();
  });
  function input(){
    const on=(a,b)=>Number(keys.has(a)||keys.has(b));
    const dx=on('KeyD','ArrowRight')-on('KeyA','ArrowLeft'),dy=on('KeyS','ArrowDown')-on('KeyW','ArrowUp');
    const size=Math.hypot(dx,dy)||1;
    return {x:dx/size,y:dy/size};
  }
  function update(dt){
    if(chapterNote===resumeMakeover)return;
    let {x,y}=input();
    if(x||y)itinerary=null;
    if(terrain.active&&(view==='road'||view==='north'||view==='sweets'))({x,y}=JohokuWorld3D.direction(x,y));
    if(view==='walk'&&fight)({x,y}=pitch.direction(x,y));
    if(encounter?.outside)({x,y}=encounter.direction(x,y));
    if(hall&&(view==='study'||view==='corridor'&&fight))hall.movePupils(dt,!!fight);
    if(fight?.friendly){listen(dt);return;}
    if(fight){
      if(x||y)waypoint=null;
      const aimed=fireTap||fireFinger!==null;
      const right=rightFinger!==null||(keys.has('Digit7')&&!!weapons[S.rightAction(p)]);
      const fire=right||aimed||keys.has('Space');
      if(waiting&&!x&&!y&&!fire&&!waypoint){
        waiting=Math.max(0,waiting-dt);
        if(waiting)return;
      }
      waiting=0;
      if(office&&chapterNote===brief)quiet();
      if(waypoint&&Math.hypot(fight.player.x-waypoint.x,fight.player.y-waypoint.y)<3)waypoint=null;
      const chasing=encounter?.outside;
      fight.step(dt,{x,y,target:waypoint,run:running(),fire,secondary:right||secondaryFire&&aimed,aim:aimed?aim:null});
      fireTap=false;
      if(encounter?.street)crowd.step(dt,p,true);
      if(fight.status!=='playing'){
        if(view==='walk')encounter.sync();
        resolveFight();
       }else if(encounter?.street){
        if(encounter.escaped(fight.frame))finishStreet('escaped');
      }else if(encounter?.outside){
        if(!chasing){
          waypoint=null;quiet();fight.act('cancel');
          tell('先輩が追ってくる！　廊下の角か階段まで逃げろ。');
        }
        if(encounter.escaped()){
          encounter.returnToClass(fight.frame);
          endAction();
          if(view==='study')leaveRoom();
          save();hud();tell('「そこから先は隣のクラスの管轄だ！」　追っ手が引き返した。',4);
        }
      }else if(encounter?.outdoor){
        encounter.sync();
        if(encounter.challenger?encounter.escaped():!JohokuWalk.onField(trip.actor))withdraw();
      }
      return;
    }
    if(office){
      if(office.result)return;
      const near=office.near;
      const action=office.step(dt,x,y,sound);
      if(action==='exit'){
        const corner=hall.doors.find(d=>d.link==='office');
        Object.assign(hall.actor,H.inset(corner),{dir:Math.PI/2});
        enter('corridor',true);
      }else if(action==='door'){sound('door');hud();}
      else if(office.atDesks&&S.nextStage(p)?.kind==='turf')stageIntro();
      else if(near!==office.near)hud();
      return;
    }
    const guided=!!(itinerary||p.bag||p.motherDue||!speech.hidden);
    if(view==='memory')memoryStep(dt);
    else if(view==='road')walking(dt,x,y);
    else if(view==='walk'){
      const dest=trip.goal;
      const a=trip.actor;
      // The landing and its flight have rails. Align straight arrow presses
      // with the corresponding rail instead of sliding off the open edge.
      const along=(JohokuWalk.onLanding(a)||JohokuWalk.onStairs(a))&&!x;
      const motion=along?{x,y}:terrain.active?JohokuWorld3D.direction(x,y):JohokuWalkArt.direction(x,y);
      const pace=dest?.guide||itinerary?1:JohokuWalk.unit;
      const reached=trip.step(dt*pace,{...motion,run:running(),guided});
      const next=S.nextStage(p);
      if(!pitch.near(trip.actor))trip.disengaged=false;
      if(!trip.disengaged&&onPitch(next)&&pitch.near(trip.actor)&&!p.bag){
        stageIntro();
      }else if(reached)arriveOutside(reached,itinerary);
      else if(!itinerary&&p.year===1&&p.stage>0&&!p.memories.includes('rugby')){
        const r=JohokuCampus.site.courts.rugby;
        if(a.x>=r.x&&a.x<=r.x+r.w&&a.y>=r.y&&a.y<=r.y+r.h)playMemory('rugby',leave);
      }
      if(!reached&&view==='walk'&&!fight&&!guided){
        const challenger=trip.challenge(p.year);
        if(challenger)schoolFight(challenger);
      }
      if(reached||now>nextSave){save();nextSave=now+1;}
    }else if(flight){
      const tread=Math.floor(flight.offset*11),wasMoving=flight.velocity;
      const floor=flight.step(dt,{x,y,run:running()});
      if(Math.floor(flight.offset*11)!==tread)sound('foot');
      if(floor!==undefined)finishFlight(floor);
      // Running a flight takes less than the corridor's one-second save interval.
      // Start its own clock on the first step and keep the exact step on release.
      else if(!wasMoving&&flight.velocity)nextSave=now+.4;
      else if(now>nextSave||wasMoving&&!flight.velocity){save();nextSave=now+.4;}
    }else if(view==='corridor'){
      const near=hall.near;
      const crossed=hall.step(dt,{x,y,run:running(),guided});
      const challenger=!crossed&&!guided&&(!hall.near||hall.near.label!==indoorGoal(S.nextStage(p))?.label)&&hall.challenge(p.year);
      if(crossed)enterRoom(crossed);
      else if(challenger)schoolFight(challenger);
      else if(!hall.goal&&itinerary){itinerary=null;save();hud();}
      else if(hall.near!==near)hud();
      if(now>nextSave){save();nextSave=now+1;}
    }else if(view==='study'){
      if(inside.classmates)inside.moveClassmates(dt);
      const action=inside.step(dt,{x,y,run:running()});
      if(action==='depart'){
        const dest=itinerary;leaveRoom();
        if(dest&&!dest.leave)follow(dest);
      }else if(action==='exit'||inside.seating&&y>.5&&inside.actor.y>=527&&Math.abs(inside.actor.x-inside.seating.door.x)<56||
        !inside.seating&&inside.entry&&y<-.5&&inside.actor.y<=171&&Math.abs(inside.actor.x-inside.entry.door.x)<56)leaveRoom();
      else if(action&&inside.classmates?.includes(action))talkToClassmate(action);
      else if(action==='greet')greetPartner();
      else if(action==='rest')infirmary();
      else if(action==='board')blackboard();
    }else if(view==='graduation'&&sceneStep===3){
      finaleTime+=dt;
      if(!blastPlayed&&finaleTime>=JohokuFinale.impact){sound('blast');blastPlayed=true;}
      if(finaleTime>=JohokuFinale.end)graduation(4);
    }else if(view==='sugar'&&sceneStep===1){
      const age=now-since;
      if(age>=JohokuLandmarks.blastAt&&!blastPlayed){sound('blast');blastPlayed=true;}
      if(age>=JohokuLandmarks.blastEnd){
        sceneStep=2;
        info('白い悪魔、黒焦げ。',
          '角砂糖の魔法で無人のパジェロが大爆発。全校、自由下校！<br>小川「先生の車も学ランになった」<br>黒焦げの四駆は正門脇に残り、翌日から肉が徒歩で巡回し始めた。車より小回りが利く。しかも階段を上がれる。',
          freeWalk,'student','正門前に戻る');
      }
    }else if(view==='arcade')arcadeRound(dt,x);
    else if(view==='north'||view==='sweets'){
      const run=running(),step=(run?300:160)*dt;
      // The oblique camera is fixed outside these shops. Leave space for
      // the slant of the kerb and the pupil's shoulders on narrow phones.
      const edge=terrain.active?clamp(wide/(2*terrain.scale)-1.25,1,8.5):8.5;
      if(x||y)hero.goal=null;
      const leaving=hero.goal?hero.goal.y>=5&&Math.abs(hero.goal.x)<=2:y>.5;
      if(hero.goal){
        hero.goal.x=clamp(hero.goal.x,-edge,edge);
        x=hero.goal.x*24-hero.plazaX;y=hero.goal.y*24-hero.plazaY;
        const d=Math.hypot(x,y);
        if(d<=step){hero.plazaX+=x;hero.plazaY+=y;hero.goal=null;x=y=0;}
        else{x/=d;y/=d;}
      }
      hero.moving=!!(x||y);
      if(hero.moving){
        hero.phase+=dt*(run?13:8.5);hero.dir=Math.atan2(y,x);
        hero.plazaX+=x*step;hero.plazaY=clamp(hero.plazaY+y*step,14,126);
      }
      hero.plazaX=clamp(hero.plazaX,-edge*24,edge*24);
      if(leaving&&hero.plazaY>=120&&Math.abs(hero.plazaX)<=48)act('road');
    }
  }
  function actor(x,y,kind,dir,variant=0,pose='idle'){
    JohokuPeople.draw(ctx,x,y,{kind:kind==='yosuke'?'student':kind,year:p.year,height:kind==='teacher'?91:78,dir,
      coach:view==='bow'&&kind==='teacher'?'soccer':undefined,
      variant:kind==='yosuke'?1:variant,face:kind==='hero'?p.face:undefined,makeover:p.makeover,t:now,pose,moving:pose==='walk',phase:now*10+variant,
      bald:kind==='hero'&&(view==='bow'?beforeLoss.bald:p.bald),hasBag:!p.bag,outfit:p.outfit});
  }
  function drawScene() {
    if(view==='graduation'&&sceneStep>=2&&sceneStep<=4){
      JohokuFinale.draw(ctx,sceneStep===2?-1:finaleTime,p);
      return;
    }
    const grad=view==='graduation'||view==='ending';
    if(view==='gate'||view==='sugar'||view==='graduation'&&sceneStep>=2) {
      JohokuLandmarks.drawGateScene(ctx,{time:view==='sugar'?now-since:now,charred:p.charred,repairing:view==='gate'&&S.repairing(p),
        face:p.face,makeover:p.makeover,outfit:p.outfit,bald:p.bald,arrival:view==='gate',sugar:view==='sugar'});
      return;
    }
    const room={bow:'soccer',nurse:'infirmary',festival:'festival',retrieve:stage?.kind}[view]||'classroom';
    const label=grad?'卒業おめでとう':view==='university'?'大学入学試験':view==='retrieve'?stage.label:undefined;
    JohokuRooms.draw(ctx,room,{time:now,year:p.year,label,open:true});
    if(view==='bow'){
      actor(542,298,'teacher',2,1);
      const bow=now-since>.47;
      actor(bow?412:448,329,'hero',-.14,0,bow?'bow':'idle');
      actor(208,290,'yosuke',.4);
    }else if(view==='nurse'){
      actor(442,309,'hero',1.45);actor(542,300,'passer',2.6,0);
    }else if(view==='retrieve'){
      actor(416,302,'hero',.1);actor(536,304,'student',3,2);
      const side=bags.naturalHeight;
      if(side)ctx.drawImage(bags,bagStyle()==='satchel'?side:0,0,side,side,456,274,43,43);
    }else if(view==='festival'){
      for(let i=0;i<8;i++)actor(120+i*102,232+Math.sin(i*3.6)*35,i%3?'visitor':'student',i%2?2.55:.25,i);
      actor(423,348,'hero',.18);actor(514,353,'visitor',3.06);
      if(sceneStep===3&&p.festival==='caught')actor(640,339,'teacher',3,2);
      if(sceneStep===3&&p.festival==='stars'){
        ctx.fillStyle='#102441b9';ctx.fillRect(0,0,960,600);
        for(let i=0;i<90;i++){
          ctx.fillStyle=i%2?'#f8d385':'#e7f8ee';
          ctx.beginPath();ctx.arc(i*433%950,9+(i*293%425),1.6+Math.sin(now+i)*1.1,0,Math.PI*2);ctx.fill();
        }
      }
    }else if(grad){
      for(let j=0;j<11;j++)actor(108+74*j,225+(j%2)*30,'student',1.5,j);
      actor(372,344,'student',.23,2);actor(577,342,'yosuke',2.9);actor(473,357,'hero',1.57);
      if(view==='ending'){
        ctx.fillStyle='#0e223bc9';ctx.fillRect(0,0,960,600);ctx.textAlign='center';
        ctx.fillStyle='#fed483';ctx.font='bold 62px "Hiragino Mincho ProN",serif';ctx.fillText('J北学園',480,230);
        ctx.font='bold 38px "Hiragino Mincho ProN",serif';ctx.fillStyle='#fff7e8';ctx.fillText('〜 仁義なき六年間 〜',480,310);
        ctx.font='700 24px sans-serif';ctx.fillText('帰宅部、活動終了。',480,410);
      }
    }
  }
  function paintSchool(kind){
    if(kind==='overview')JohokuWalkArt.overview.draw(ctx,trip,now,albumScale,p.charred,p);
    else if(kind==='faculty'||kind==='instructors')facultyPage(kind);
    else if(['library','hall','gym','science','physics','english'].includes(kind))
      // The first two lines of the physics scene happen before any chalk reaches the board.
      JohokuScenery.draw(ctx,kind,now,view==='album'||anniversary(),view==='physics'?Math.max(-1,sceneStep-2):undefined);
    else if(['junior','senior','counter','canteen'].includes(kind))JohokuGrounds.draw(ctx,kind,now);
    else if(kind==='computer')JohokuPC.draw(ctx,now,view!=='album'&&p.owned.includes('disk'));
    else if(['judo','kendo','archery','shorinji','pool','turf'].includes(kind))JohokuRooms.draw(ctx,kind,{time:now,year:view==='album'?2:p.year});
    else JohokuCourtyard.draw(ctx,kind,now-since,p);
  }
  function paint(){
    ctx.save();
    // Leave the finished duel on the same floor until the pupil reads the result.
    const bout=office?.result?.fight||fight;
    if(terrain.active){
      terrain.draw(ctx,wide,high,{view,p,office,run:running(),hero,hall,inside,flight,trip,crowd,now,
        encounter:office?.result?.encounter||encounter,fight:bout,
        itinerary,waypoint,fullScene:fullScene&&view==='study',objective:walkObjective(),rivals:fieldRivals()});
      if(view==='north'||view==='sweets'){
        const {x,y}=terrain.project({x:0,y:126/24});
        JohokuTown.plazaExit(ctx,x,y);
      }
    }else if(office&&bout)JohokuOffice2D.battle(ctx,wide,high,office,p,bout,now,waypoint);
    else if(office)JohokuOffice2D.draw(ctx,wide,high,office,p);
    else if(view==='title')JohokuTitle.draw(ctx,wide,high,now);
    else if(['road','north','sweets'].includes(view))JohokuTown.draw(ctx,wide,high,p,view,{...hero,crowd,fight,encounter});
    else if(view==='walk')JohokuWalkArt.draw(ctx,wide,high,trip,p,now,walkObjective(),0,fight,fieldRivals(),waypoint);
    else if(flight)JohokuHallArt.stairs(ctx,wide,high,flight,p,now);
    else if(encounter?.outside)JohokuHallArt.chase(ctx,wide,high,hall,p,now,encounter,fight);
    else if(view==='corridor')JohokuHallArt.draw(ctx,wide,high,hall,p,now,itinerary?.label||indoorGoal(S.nextStage(p))?.label);
    else if(view==='study'){
      const actor=inside.actor;
      const edge=clamp(actor.x-wide/2,0,960-wide);
      if(sceneLeft!==edge){
        sceneLeft=edge;
        ambience.style.transform=edge?'translateX('+(-edge*parseFloat(field.style.width)/wide)+'px)':'';
      }
      ctx.translate(-sceneLeft,0);
      if(fight)fight.draw(ctx,sceneLeft,wide);
      else{
        JohokuHallArt.study(ctx,inside,p,now);
        if(inside.classmates){
          ctx.textAlign='center';ctx.font='bold 16px sans-serif';
          for(const a of inside.classmates){
            const label=a.say||a.name,x=a.x,y=classmateLabelY(a);
            const w=ctx.measureText(label).width+16;
            ctx.fillStyle='#151311eb';ctx.fillRect(x-w/2,y-14,w,22);
            ctx.fillStyle=a.say?'#a2efd6':a.id==='hata'&&!p.owned.includes('flashcards')?'#ffcd70':'#fff1d8';
            ctx.fillText(label,x,y+2);
          }
        }
      }
    }
    else if(view==='album'){
      if(photoZoom)ctx.translate(wide/2-photoZoom.x,high/2-photoZoom.y);
      paintSchool(album[albumPage][0]);
    }
    else if(view==='memory')JohokuMemories.draw(ctx,memory.id,memory.t,p);
    else if(sights[view])paintSchool(view);
    else if(view==='festival'&&sceneStep===0)paintSchool('arch');
    else if(view==='arcade')arcade.draw(ctx);
    else drawScene();
    ctx.restore();
  }
  function loop(stamp){
    const dt=Math.max(0,Math.min(.055,(stamp-prev)/1000));prev=stamp;now+=dt;hero.time=now;
    // Recover even when a mobile browser drops the last viewport event.
    if(viewport&&stamp>=nextFit&&(navigator.maxTouchPoints||nextFit===0||pageFit!==1))fitViewport();
    if(!sheet.open&&!document.hidden)update(dt);
    else if(!speech.hidden)speechUntil+=dt;
    if(now>noticeUntil&&byId('toast').textContent)byId('toast').textContent='';
    if(!speech.hidden&&!waiting&&now>speechUntil)quiet();
    // A shot or pickup must be visible before the next pointer release.
    if(now-lastHud>.09||(fight&&(shownChalk!==p.chalk||shownWeapon!==p.weapon))){hud();lastHud=now;}
    syncMusic();
    paint();requestAnimationFrame(loop);
  }
  byId('coin').innerHTML=icon('coin');
  byId('displayChoice').querySelector('[data-do=audio]').hidden=!window.AudioContext;
  window.addEventListener('resize',()=>{
    if(finger!==null||fireFinger!==null||rightFinger!==null)stopInput();
    resize();
  });
  titleScreen();
  if(onlineEdition)book.connect('session').catch(()=>{
    cloudError='クラウドに接続できません。この端末の記録を表示しています。';
  }).finally(()=>{checking=false;renderTitle();});
  requestAnimationFrame(loop);
})();
