"""Learn a branch, close a save, and fire the equipped move alongside a club move in the same room."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser=pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        page=browser.new_page(viewport={"width":390,"height":844},locale="ja-JP",has_touch=engine!="firefox")
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.set_default_timeout(5000)
        page.goto(game)
        page.evaluate("""() => {
          const p=Object.assign(JohokuSchool.fresh(),{name:'太郎',level:3,points:2,place:'corridor',
            hall:{label:'中1A組'},hp:200,maxHp:200,membership:'judo'});
          localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        def tap(button):
            button.click() if engine=="firefox" else button.tap()
        def pick(label):
            tap(page.get_by_role("button",name=label,exact=True))
        def move(label):
            return page.locator("dialog[open] .move").filter(has_text=label)
        page.reload()
        pick("続きから")
        pick("カバン")
        pick("技の習得")
        assert move("連打").is_enabled() and move("回し突き").is_disabled()
        tap(move("受け流し"))
        assert move("返し技").is_enabled()
        tap(move("返し技"))
        assert move("三色チョーク").is_disabled() and "装備中" in move("返し技").inner_text()
        for label in ("受け流し","返し技"):
            tap(move(label))
            assert "装備中" in move(label).inner_text()
        assert page.locator('dialog').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        page.reload()
        pick("続きから")
        page.keyboard.press("6")
        assert "装備中" in move("返し技").inner_text()
        pick("戻る")
        pick("中1A組に入る")
        page.locator("#game[data-combat]").wait_for()
        guard=page.locator('[data-do=technique]')
        assert "返し技" in guard.inner_text()
        tap(guard)
        assert guard.is_disabled() and page.locator('[data-do=special]').is_enabled()
        for width,height in [(320,568),(390,844),(568,320),(667,375),(844,390),(1024,768),(1280,800)]:
            page.set_viewport_size({"width":width,"height":height})
            page.wait_for_timeout(130)
            clipped=page.evaluate("""() => Array.from(dock.querySelectorAll('button')).filter(b=>{
              const r=b.getBoundingClientRect(),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;
              return r.left<-.1||r.right>innerWidth+.1||r.bottom>innerHeight+.1||
                b.scrollWidth>b.clientWidth+2||document.elementFromPoint(x,y)?.closest('button')!==b;
            }).map(b=>b.dataset.do)""")
            assert not clipped,(width,height,clipped)
        assert not errors,errors
        browser.close()
        print(engine,"skill tree, prerequisites, load, HUD, 7 viewport sizes passed")
