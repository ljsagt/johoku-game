"""The gate is not a quest trigger. Walk up to a door before entering a lesson."""
from pathlib import Path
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
            page.on("pageerror",lambda e: errors.append(str(e)))
            page.on("request",lambda r: external.append(r.url) if r.url.startswith("http") else None)
            page.goto(game)

            def tap(label):
                page.get_by_role("button",name=label,exact=True).tap()
            def view(label):
                page.locator(f'#game[data-view="{label}"]').wait_for()
            def saved():
                return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")
            def peaceful():
                assert not page.locator("dialog[open]").count()
                assert saved()["stage"]==0 and saved()["won"]==0
                assert saved()["scolded"]==1
            def lens():
                # Small screens need a close view and a way to see the full room.
                field=page.locator("#field")
                page.get_by_role("button",name="全景",exact=True).wait_for()
                close=field.bounding_box()
                assert close["height"]>close["width"]*.76, close
                tap("全景")
                full=field.bounding_box()
                assert abs(full["width"]/full["height"]-1.6)<.02,full
                tap("追従")
                assert abs(field.bounding_box()["height"]-close["height"])<1
            def door(label):
                page.get_by_role("button",name=label+"に入る",exact=True).wait_for()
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
            tap("教室一覧")
            page.get_by_role("button",name="中1B組",exact=False).tap()
            view("corridor")
            door("中1B組")
            tap("中1B組に入る")
            view("study")
            peaceful()
            if w<h:
                lens()
            tap("黒板を調べる")
            assert "中1B組" in page.locator("dialog").inner_text()
            page.keyboard.press("Escape")
            # The quiet room opens on the right. In portrait its doorway moves
            # to 71% screen width, while the board still lies to the left.
            rect=page.locator("#field").bounding_box()
            page.touchscreen.tap(rect["x"]+rect["width"]*(.71 if w<h else .84), rect["y"]+rect["height"]*.15)
            view("corridor")
            page.locator('#dock [data-do="guide"]').tap()
            door("中1A組")
            page.reload()
            tap("続きから")
            view("corridor")
            door("中1A組")
            page.set_viewport_size({"width":h,"height":w})
            page.keyboard.down("ArrowUp")
            page.locator("dialog[open]").wait_for()
            page.keyboard.up("ArrowUp")
            assert "見学者名簿を取り返す" in page.locator("dialog").inner_text()
            tap("廊下に戻る")
            view("corridor")
            peaceful()
            # Touch the moving canvas itself. The centre of the door lies just
            # above and to the left of the pupil after stepping out of the room.
            floor=page.locator('#field').bounding_box()
            page.touchscreen.tap(floor["width"]*.45,floor["height"]*.34)
            page.evaluate("""() => {
                const create=JohokuCombat.create;
                JohokuCombat.create=opts=>{
                    const fight=create(opts),step=fight.step;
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
            tap("開始する")
            view("fight")
            page.set_viewport_size({"width":390,"height":844})
            lens()
            # Initial player x is 480. After the camera crop a centre tap must
            # still land there, never at x=260 (the centre of the cropped canvas).
            rect=page.locator("#field").bounding_box()
            page.touchscreen.tap(rect["x"]+rect["width"]*.5,rect["y"]+rect["height"]*.64)
            page.locator('#field[data-aimed]').wait_for()
            point=page.evaluate("window.aimed")
            assert abs(point["x"]-480)<3 and abs(point["y"]-384)<3,point
            assert not errors and not external,(errors,external)
            print("PASS",engine,w,h,"gate, side room, guidance, reload, keyboard, tap re-entry, portrait camera and aim",flush=True)
            page.close()
        browser.close()
