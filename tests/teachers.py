"""Use the actual door, wait for the first combat tick and follow the friendly class to its end."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ['webkit']:
        browser = pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        for mode in ("2d","3d"):
            page=browser.new_page(viewport={"width":1024,"height":720},has_touch=True,locale="ja-JP")
            page.set_default_timeout(9000)
            errors=[]
            page.on("pageerror",lambda e: errors.append(str(e)))
            page.goto(game)

            def tap(text):
                page.get_by_role("button",name=text,exact=True).tap()

            def saved():
                return page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key))")

            def resume(year,stage,room=None,hp=100):
                page.evaluate("""([year,stage,room,hp])=>{
                  const hall={label:room};
                  if(room==='温水プール'){
                    const H=JohokuHall,service=H.services.pool;
                    hall.label=H.floor(service.wing,service.floor).label;
                    Object.assign(hall,H.inset(H.create(hall.label).doors.find(d=>d.link==='pool'),103));
                  }
                  const p=Object.assign(JohokuSchool.fresh(),{year,stage,hp,level:year,name:'北野',tidy:true,phone:'hidden'},
                    room?{place:'corridor',hall}:{place:'walk',outside:{x:46,y:216}});
                  localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
                }""",[year,stage,room,hp])
                page.reload()
                # Observe without advancing game time or changing a combatant.
                page.evaluate("""()=>{
                  window.bouts=[];
                  const paint=CanvasRenderingContext2D.prototype.drawImage;
                  CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
                    if(this.canvas.id==='speaker')window.speakerArt=img.id;
                    return paint.call(this,img,...args);
                  };
                  const create=JohokuCombat.create;
                  JohokuCombat.create=options=>{
                    const f=create(options), step=f.step, log={f,hp:options.profile.hp};
                    bouts.push(log);
                    f.step=(dt,input)=>{
                      step(dt,input);
                      const chief=f.frame.people.find(a=>a.chief);
                      if(!chief)return;
                      const {actor,appearance}=chief;
                      log.first??={hp:options.profile.hp,coach:appearance.coach,pose:appearance.melee,
                        martial:appearance.martial,forecast:!!actor.cast};
                      log.thrown ||= f.frame.people[0].appearance.thrown>0;
                      if(actor.cast?.type==='kickboard')log.warning=actor.cast.end-actor.cast.start;
                      log.kickboard ||= f.frame.shots.some(shot=>shot.type==='kickboard');
                      log.twist ||= !actor.cast && appearance.melee==='twist' &&
                        f.frame.effects.some(effect=>effect.text==='乳首捻り');
                      log.genericMelee ||= !actor.cast&&['fists','kick'].includes(appearance.melee);
                      log.violence ||= !!actor.cast||['attack','bow','down'].includes(appearance.pose);
                    };
                    return f;
                  };
                }""")
                tap("続きから")
                page.locator(f'#game[data-graphics="{mode}"]:not([data-view=title])').wait_for()
                if room and room!='温水プール':
                    tap(room+"に入る")
                else:
                    page.keyboard.press("e")
                page.locator('#game[data-view=study]').wait_for()

            if mode=='2d':
                tap("2D 軽量")
            resume(2,0,"温水プール")
            page.locator("#game[data-combat]").wait_for()
            assert page.evaluate("bouts[0].f.frame.leader")== "大塚先生", "the pool should be a teacher fight, not a searchlight puzzle"
            for action in ('fire','secondary','area'):
                page.locator(f'#dock [data-do={action}]').wait_for()
            assert "札" not in page.locator('#dock').inner_text()
            assert "大塚" in page.locator("#words").inner_text()
            assert page.evaluate("window.speakerArt")=="otsukaArt"
            # Stay at range for the opening shot, then test melee on retry.
            page.wait_for_function("()=>bouts[0].kickboard")
            assert abs(page.evaluate("bouts[0].warning")-.8*.7)<1e-6, "the board's warning is 30% shorter"
            page.keyboard.press("q")
            page.locator("#game:not([data-combat])").wait_for()
            assert saved()['stage']==0 and saved()['hp']==100
            # Re-enter through the same door. The pool still requires a
            # fight at close range without collecting anything first.
            page.keyboard.press("e")
            page.locator("#game[data-combat]").wait_for()
            page.keyboard.down("Space")
            try:
                page.locator("#location").filter(has_text="大塚先生を倒せ").wait_for()
                for _ in range(120):
                    if not page.locator("#game[data-combat]").count():
                        break
                    if int(page.locator("#health").text_content().split()[1]) <= 60:
                        page.keyboard.press("4")
                    page.wait_for_timeout(250)
            finally:
                page.keyboard.up("Space")
            assert page.locator("#game[data-view=study]:not([data-combat])").count()
            assert page.evaluate("bouts[1].first.coach==='pool' && bouts[1].f.status==='won'")
            assert page.evaluate("bouts[1].twist && !bouts[1].genericMelee"), "the pool teacher's only close move is the instant twist"
            assert saved()['stage']==1 and saved()['won']==1
            page.locator("#dock [data-do=guide]").filter(has_text="柔道場").wait_for()
            resume(2,1)
            page.locator("#game[data-combat]").wait_for()
            page.wait_for_timeout(380)
            first=page.evaluate("bouts[0].first")
            assert 0 < first.pop('hp') < 100, "the first contact deals damage immediately"
            assert first==dict(coach='dojo',pose='throw',martial='judo',forecast=False)
            assert '柔道部顧問「俺は柔道が大好き' in page.locator("#words").inner_text()
            assert page.evaluate("window.speakerArt")=="judoCoachArt"
            page.keyboard.press("q")
            page.locator("#game:not([data-combat])").wait_for()
            assert page.evaluate("bouts[0].f.frame.leader==='柔道部顧問' && bouts[0].thrown")
            assert saved()['hp']==100 and saved()['stage']==1
            resume(2,2)
            page.wait_for_timeout(550)
            assert page.evaluate("!bouts.length"), "a cleared dojo should be free for training"

            def quiet_class():
                assert "クラスメイト" not in page.locator("#dock").inner_text()
                assert not page.locator("#dock [data-do=use]").count()
                page.keyboard.press("e")
                page.locator("dialog[open]").filter(has_text="黒板の伝言").wait_for()
                tap("教室に戻る")

            literature=page.evaluate("JohokuSchool.stages[4].findIndex(s=>s.exam==='literature')")
            resume(5,0,"高2I組")
            quiet_class()
            assert not page.locator("#dock [data-do=review]").count()
            for manual in [True,False]:
                page.set_viewport_size({"width":390,"height":844} if manual else {"width":1024,"height":720})
                resume(5,literature,"高2I組",1)
                before=saved()
                page.locator('#game[data-combat]').wait_for()
                assert page.evaluate("bouts[0].f.friendly && bouts[0].f.frame.leader==='倉本先生'")
                assert page.evaluate("window.speakerArt")=="kuramotoArt"
                assert all(s in page.locator('#words').inner_text() for s in ['A子','チンリー','T村','K光'])
                assert not page.locator('#dock [data-do=area],#dock [data-do=door]').count()
                if manual:
                    page.locator("#menu").tap()
                    tap("今の目的と操作")
                    note=page.locator("dialog[open]").inner_text()
                    assert "会話" in note and "攻撃" not in note and "範囲技" not in note
                    tap("戻る")
                page.keyboard.down("Space")
                try:
                    for key in ["1","2","4","5","6"]:
                        page.keyboard.press(key)
                    page.mouse.click(209,458,button='right')
                    if manual:
                        page.locator("#speech").tap()
                    page.locator("#words").filter(has_text="おう、K光お前もか").wait_for()
                    assert "セ◯クス" in page.locator("#words").text_content()
                    if manual:
                        page.locator("#speech").tap()
                    popup=page.locator("dialog[open]")
                    popup.filter(has_text="二十歳").wait_for()
                finally:
                    page.keyboard.up("Space")
                assert page.evaluate("!bouts[0].violence && bouts[0].f.frame.people.every(a=>a.appearance.pose==='idle')")
                assert saved()['stage']==literature+1 and saved()['won']==before['won']
                assert '正門脇の白いパジェロ' in popup.inner_text()
                assert saved()['bento']==min(3,before['bento']+1) and saved()['weapons']==before['weapons']
                tap("約束の日へ")
                assert 'ゴールデン街' in popup.inner_text() and '二十歳' in popup.inner_text()
                assert popup.locator("img").evaluate("el=>el.complete && el.naturalWidth>0")
                if manual:
                    page.set_viewport_size({"width":568,"height":320})
                    page.wait_for_timeout(330)
                    assert popup.locator(".sheetText").evaluate("el=>el.scrollHeight<=el.clientHeight+1"), "punch line is offscreen"
                    page.set_viewport_size({"width":390,"height":844})
                tap("高2I組に戻る")
                assert "パジェロ" in page.locator("#dock [data-do=guide]").inner_text()
                quiet_class()
                page.reload()
                tap("続きから")
                tap("高2I組に入る")
                page.locator('#game[data-view=study]').wait_for()
                assert not page.locator('#game[data-combat]').count(), 'replayed a completed encounter'
                quiet_class()
            # A graduate of this classroom can revisit the conversation without
            # advancing the current physics practical or earning a second lunch.
            resume(6,1,"高2I組",65)
            old=saved()
            assert not page.locator('#dock [data-do=door]').count()
            tap("倉本先生の授業")
            page.locator('#game[data-combat]').wait_for()
            page.keyboard.press("e")
            page.keyboard.press("e")
            tap("約束の日へ")
            tap("高2I組に戻る")
            assert not page.locator('#dock [data-do=door]').count()
            for stat in ('year','stage','hp','bento','won','money','weapons','chalk'):
                assert saved()[stat]==old[stat],stat
            assert not errors,errors
            print(engine,mode,"pool battle, immediate dojo throw, friendly encounter, reunion, quiet 高2I組, reload PASS",flush=True)
            page.close()
        browser.close()
