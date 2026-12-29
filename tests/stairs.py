"""Explore the school without spending a story event, then recover from a loss."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game=(Path(__file__).resolve().parents[1]/"johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser=pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        page=browser.new_page(viewport={"width":1280,"height":800}, has_touch=True, locale="ja-JP")
        page.set_default_timeout(14000)
        errors=[]
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.goto(game)

        def tap(name):
            page.get_by_role("button",name=name,exact=True).tap()

        def move(key,button):
            page.keyboard.down(key)
            try:
                page.get_by_role("button",name=button,exact=True).wait_for()
            finally:
                page.keyboard.up(key)

        def state():
            return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

        def check(wing,floor):
            page.locator("#game[data-view=corridor]").wait_for()
            assert page.locator("#chapter").inner_text()==f"{wing}　{floor}階"
            assert not page.locator("dialog[open]").count()
            assert state()["stage"]==0 and not state()["won"]

        # A record made with the previous release should still open on its map.
        page.evaluate("""() => {
            const p=JohokuSchool.fresh();
            Object.assign(p,{name:'散歩',place:'campus',tidy:true,hp:1,phone:'hidden',outfit:'shirt'});
            localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        page.reload()
        tap("続きから")
        tap("教室一覧")
        tap("高２")
        page.get_by_role("button",name="高2E組",exact=False).tap()
        check("高校棟",4)
        move("ArrowLeft","Ａ階段を使う")
        tap("Ａ階段を使う")
        tap("5階へ上がる")
        check("高校棟",5)
        move("ArrowRight","ＰＣルームに入る")
        tap("ＰＣルームに入る")
        page.get_by_text("49台目の幽霊",exact=True).wait_for()
        tap("廊下へ")
        check("高校棟",5)
        page.reload()
        tap("続きから")
        check("高校棟",5)
        assert "ＰＣルーム" in page.locator("#location").inner_text()
        move("ArrowLeft","Ａ階段を使う")
        tap("Ａ階段を使う")
        tap("4階へ下りる")
        check("高校棟",4)
        tap("屋外へ")
        # Interrupting guidance must cancel the destination and preserve position.
        page.locator("#dock [data-do=guide]").tap()
        page.wait_for_timeout(280)
        page.keyboard.down("ArrowDown")
        page.wait_for_timeout(240)
        page.keyboard.up("ArrowDown")
        page.locator("#game[data-view=walk]").wait_for()
        assert "移動中" not in page.locator("#location").inner_text()
        tap("校内図")
        pos=state()["outside"]
        tap("校内散策")
        page.reload()
        tap("続きから")
        page.locator("#game[data-view=walk]").wait_for()
        assert pos==state()["outside"]
        page.locator("#dock [data-do=guide]").tap()
        check("中学棟",3)
        tap("中1A組に入る")
        tap("開始する")
        page.locator("#game[data-view=fight]").wait_for()
        # With one hit point, leave the enemy AI to run the real defeat path.
        page.locator("#game[data-view=nurse]").wait_for(timeout=30000)
        tap("カバンを取りに行く")
        assert "スクールバッグ" in page.locator("#sheetTitle").inner_text()
        tap("受け取る")
        check("中学棟",3)
        assert state()["bag"] is None
        page.locator("#dock [data-do=bag] .item.satchel").wait_for()
        tap("中1A組に入る")
        page.get_by_text("見学者名簿を取り返す",exact=True).wait_for()
        tap("廊下に戻る")
        check("中学棟",3)
        assert not errors,errors
        print("PASS",engine,"legacy save, stairs, PC, route interruption, outdoor recall and defeat to doorway",flush=True)
        browser.close()
