"""The gate is not a quest trigger. Walk up to a door before entering a lesson."""
from pathlib import Path
from projection import observe
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw,engine).launch()
        for w,h in [(1280,800),(390,844)]:
            page=browser.new_page(viewport={"width":w,"height":h}, has_touch=True,
                                  is_mobile=w<700 and engine!="firefox",locale="ja-JP")
            page.set_default_timeout(12500)
            page.add_init_script("Math.random = () => 0.53")
            errors, external=[],[]
            page.on("pageerror",lambda e: (errors.append(str(e)),print(engine,"page error",e,flush=True)))
            page.on("request",lambda r: external.append(r.url) if r.url.startswith("http") else None)
            observe(page)
            page.goto(game)

            def tap(label):
                page.get_by_role("button",name=label,exact=True).tap()
            def view(label):
                page.locator(f'#game[data-view="{label}"]').wait_for()
            def saved():
                return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")
            def peaceful():
                assert not page.locator("dialog[open]").count()
                assert not page.locator("#game[data-combat]").count()
                assert saved()["stage"]==0 and saved()["won"]==0
                assert saved()["scolded"]==1
            def encounter():
                page.locator("#game[data-view=study][data-combat] #speech").wait_for()
                assert "名簿" in page.locator("#words").inner_text()
                assert not page.locator("dialog[open]").count(), "entry should leave the player free to act"
            def lens():
                # Small screens need a close view and a way to see the full room.
                field=page.locator("#field")
                page.get_by_role("button",name="全景",exact=True).wait_for()
                # A viewport change is asynchronous. Compare zoom modes only once
                # the field has been resized for the requested orientation.
                page.wait_for_function("""({width,height}) => {
                    const r=document.querySelector('#field').getBoundingClientRect();
                    return Math.abs(r.width-width)<1 && Math.abs(r.height-height)<1;
                }""",arg=page.viewport_size)
                close=field.bounding_box()
                assert close["height"]>close["width"]*.76, close
                tap("全景")
                page.wait_for_function("frame3D.state?.fullScene===true")
                full=field.bounding_box()
                assert full==close and page.evaluate("""() => {
                    const corners=[[76,170],[884,170],[884,528],[76,528]];
                    return corners.every(([x,y])=>{
                      const [u,v]=frame3D.screen({x,y});
                      return document.elementFromPoint(u,v)?.id==='field';
                    });
                }"""),full
                tap("追従")
                page.wait_for_function("frame3D.state?.fullScene===false")
                assert abs(field.bounding_box()["height"]-close["height"])<1
            def door(label):
                corridor=page.locator("#game[data-view=corridor]:not([data-guiding]):not([data-stairs])")
                corridor.get_by_role("button",name=label+"に入る",exact=True).wait_for(timeout=45000)
                peaceful()

            tap("新規ゲーム")
            page.get_by_label("主人公の名前").fill("寄り道")
            tap("登校する")
            tap("早送り")
            tap("先へ進む")
            page.locator('#game:not([data-view="road"]):not([data-view="sweets"])').wait_for()
            assert page.locator('#game').get_attribute('data-view')=="walk", "gate must leave control with the player"
            peaceful()
            assert saved()["phone"]=="held"
            notice=page.locator('#toast').text_content()
            assert "肉" in notice and "携帯を没収" in notice,notice
            assert "独裁寡頭制" in notice and "人生で1番難しい日本語使った" in notice,notice
            assert page.locator("#toast").evaluate("t=>t.scrollWidth<=t.clientWidth+1&&t.getBoundingClientRect().bottom<=innerHeight")
            tap("行き先")
            tap("白いパジェロ")
            view("gate")
            assert "窓" in page.locator("dialog").inner_text()
            tap("散策に戻る")
            view("walk")
            peaceful()
            page.keyboard.down("ArrowUp")
            page.wait_for_timeout(290)
            page.keyboard.up("ArrowUp")
            tap("校内図")
            page.locator("#game[data-view=walk] #sheet.atlas[open]").wait_for()
            tap("教室一覧")
            page.get_by_role("button",name="中1B組",exact=False).tap()
            # Optional guidance starts a walk. Crossing the threshold of the building
            # and climbing the stairs must not start a lesson.
            page.locator("#game[data-view=walk][data-guiding]").wait_for()
            page.locator("#game[data-view=corridor][data-guiding][data-stairs]").wait_for(timeout=30000)
            peaceful()
            door("中1B組")
            tap("中1B組に入る")
            view("study")
            peaceful()
            if w<h:
                lens()
            tap("黒板を調べる")
            assert "中1B組" in page.locator("dialog").inner_text()
            page.keyboard.press("Escape")
            # Tap the projected threshold after the camera has followed us in.
            page.wait_for_timeout(500)
            page.touchscreen.tap(*page.evaluate("frame3D.screen({x:158,y:568},.32)"))
            view("corridor")
            page.locator('#dock [data-do="guide"]').tap()
            page.locator("#game[data-view=corridor][data-guiding]").wait_for()
            door("中1A組")
            at_door=saved()["hall"]
            page.reload()
            tap("続きから")
            view("corridor")
            door("中1A組")
            assert saved()["hall"]==at_door
            page.set_viewport_size({"width":h,"height":w})
            page.keyboard.down("ArrowUp")
            try:
                encounter()
            finally:
                page.keyboard.up("ArrowUp")
            page.locator("#speech").tap()
            assert "二宮先生の見学者名簿" in page.locator("dialog").inner_text()
            tap("戻る")
            encounter()
            page.keyboard.press("q")
            view("corridor")
            peaceful()
            # Observe the real target from the very first input in the classroom.
            page.evaluate("""() => {
                const create=JohokuCombat.create;
                JohokuCombat.create=opts=>{
                    const fight=create(opts),step=fight.step;
                    window.doorway=fight.player.x;
                    fight.step=(dt,input)=>{
                        if(input.target && !window.aimed){
                            window.aimed={...input.target};
                            document.querySelector('#field').dataset.aimed='yes';
                        }
                        step(dt,input);
                    };
                    return fight;
                };
            }""")
            page.wait_for_timeout(520)
            page.touchscreen.tap(*page.evaluate("frame3D.screen(frame3D.state.hall.near,1)"))
            encounter()
            page.set_viewport_size({"width":390,"height":844})
            lens()
            # The rear aisle is clear from the sliding door to the centre crossing.
            page.wait_for_timeout(520)
            doorway=page.evaluate("window.doorway")
            assert 100<doorway<175,doorway
            page.touchscreen.tap(*page.evaluate("frame3D.screen({x:129,y:365})"))
            page.locator('#field[data-aimed]').wait_for()
            point=page.evaluate("window.aimed")
            assert abs(point["x"]-129)<4 and abs(point["y"]-365)<3,point
            assert not errors and not external,(errors,external)
            print("PASS",engine,w,h,"gate, side room, guidance, reload, keyboard, tap re-entry, portrait camera and aim",flush=True)
            page.close()
        browser.close()
