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
                  const p=Object.assign(JohokuSchool.fresh(),{year,stage,hp,name:'北野',tidy:true,phone:'hidden'},
                    room?{place:'corridor',hall:{label:room}}:{place:'walk',outside:{x:46,y:216}});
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
                      const {actor,appearance}=f.frame.people.find(a=>a.chief);
                      log.first??={hp:options.profile.hp,coach:appearance.coach,pose:appearance.melee,
                        martial:appearance.martial,forecast:!!actor.cast};
                      log.thrown ||= f.frame.people[0].appearance.thrown>0;
                      log.violence ||= !!actor.cast||['attack','bow','down'].includes(appearance.pose);
                    };
                    return f;
                  };
                }""")
                tap("続きから")
                page.locator(f'#game[data-graphics="{mode}"]:not([data-view=title])').wait_for()
                if room:
                    tap(room+"に入る")
                else:
                    page.keyboard.press("e")
                page.locator('#game[data-view=study]').wait_for()

            if mode=='2d':
                tap("2D 軽量")
            resume(2,2)
            # Immediate input should queue the tapes, never cut the greeting short.
            page.keyboard.press("f")
            page.locator("#game[data-errand]").wait_for()
            assert page.evaluate("bouts.length===1 && bouts[0].first.pose==='throw' && bouts[0].thrown && bouts[0].f.frame.time>=.4"), "no greeting throw"
            assert not page.locator('[data-combat]').count() and saved()['hp']==100
            assert saved()['stage']==2
            resume(2,4)
            page.locator("#game[data-combat]").wait_for()
            page.wait_for_timeout(380)
            assert page.evaluate("bouts[0].first")==dict(hp=84,coach='dojo',pose='throw',martial='judo',forecast=False)
            assert '柔道が大好き' in page.locator("#words").inner_text()
            assert page.evaluate("window.speakerArt")=="judoCoachArt"
            page.keyboard.press("q")
            page.locator("#game:not([data-combat])").wait_for()
            assert saved()['hp']==100 and saved()['stage']==4
            resume(2,5)
            page.wait_for_timeout(550)
            assert page.evaluate("!bouts.length"), "a cleared dojo should be free for training"

            for manual in [True,False]:
                page.set_viewport_size({"width":390,"height":844} if manual else {"width":1024,"height":720})
                resume(5,4,"高2I組",1)
                before=saved()
                page.locator('#game[data-combat]').wait_for()
                assert page.evaluate("bouts[0].f.friendly && bouts[0].f.frame.leader==='倉本先生'")
                assert page.evaluate("window.speakerArt")=="kuramotoArt"
                assert all(s in page.locator('#words').inner_text() for s in ['浅子','チンリー','田村','倉光'])
                assert not page.locator('#dock [data-do=area],#dock [data-do=door]').count()
                if manual:
                    page.locator("#menu").tap()
                    tap("今の目的と操作")
                    note=page.locator("dialog[open]").inner_text()
                    assert "会話" in note and "攻撃" not in note and "範囲技" not in note
                    tap("戻る")
                page.keyboard.down("Space")
                try:
                    for key in ["1","2","4","5","6","t","l","v"]:
                        page.keyboard.press(key)
                    page.mouse.click(209,458,button='right')
                    if manual:
                        page.locator("#speech").tap()
                    page.locator("#words").filter(has_text="おう、倉光お前もか").wait_for()
                    assert "セ◯クス" in page.locator("#words").text_content()
                    if manual:
                        page.locator("#speech").tap()
                    popup=page.locator("dialog[open]")
                    popup.filter(has_text="二十歳").wait_for()
                finally:
                    page.keyboard.up("Space")
                assert page.evaluate("!bouts[0].violence && bouts[0].f.frame.people.every(a=>a.appearance.pose==='idle')")
                assert saved()['stage']==5 and saved()['won']==before['won']
                assert saved()['bento']==before['bento']+1 and saved()['weapons']==before['weapons']
                tap("約束の日へ")
                assert 'ゴールデン街' in popup.inner_text() and '二十歳' in popup.inner_text()
                assert popup.locator("img").evaluate("el=>el.complete && el.naturalWidth>0")
                if manual:
                    page.set_viewport_size({"width":568,"height":320})
                    page.wait_for_timeout(330)
                    assert popup.locator(".sheetText").evaluate("el=>el.scrollHeight<=el.clientHeight+1"), "punch line is offscreen"
                    page.set_viewport_size({"width":390,"height":844})
                tap("高2I組に戻る")
                assert "高2C組" in page.locator("#dock").inner_text()
                for name,word in [('浅子','行間'),('チンリー','倉本'),('田村','スケート'),('倉光','空白')]:
                    tap('クラスメイト')
                    tap(name)
                    popup.filter(has_text=word).wait_for()
                    tap('教室に戻る')
                page.reload()
                tap("続きから")
                tap("高2I組に入る")
                page.locator('#game[data-view=study]').wait_for()
                assert not page.locator('#game[data-combat]').count(), 'replayed a completed encounter'
            # A graduate of this classroom can revisit the conversation without
            # advancing the current physics practical or earning a second lunch.
            resume(6,3,"高2I組",65)
            old=saved()
            page.keyboard.press("t")
            page.locator('#dock [data-do=door]').filter(has_text='設置済み').wait_for()
            tap("クラスメイト")
            tap("倉本先生の授業を振り返る")
            page.locator('#game[data-combat]').wait_for()
            page.keyboard.press("e")
            page.keyboard.press("e")
            tap("約束の日へ")
            tap("高2I組に戻る")
            assert '設置済み' in page.locator('#dock [data-do=door]').inner_text(), 'revisiting the lesson must leave the unused eraser in place'
            for stat in ('year','stage','hp','bento','won','money'):
                assert saved()[stat]==old[stat],stat
            assert not errors,errors
            print(engine,mode,"instant greeting, tape, dojo, friendly encounter, reunion, four classmates, reload PASS",flush=True)
            page.close()
        browser.close()
