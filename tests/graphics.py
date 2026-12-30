"""A switch or temporary WebGL loss must keep the same save and live encounter."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["chrome"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width": 1030, "height": 700}, locale="ja-JP")
        page.set_default_timeout(15000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        observe(page)
        page.goto(game)

        def press(name):
            page.get_by_role("button", name=name, exact=True).click()

        def start(place, **opts):
            page.evaluate("""opt => {
              localStorage.clear();
              const p=Object.assign(JohokuSchool.fresh(),{name:'田中',tidy:true,phone:'hidden'},opt);
              localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
            }""", {"place": place, **opts})
            page.reload()
            press("続きから")
            page.locator(f'#game[data-view="{place}"][data-graphics="3d"]').wait_for()

        def recover(view):
            scene = f'#game[data-view="{view}"][data-combat]'
            page.locator(scene).wait_for()
            page.wait_for_function("frame3D.state?.fight && frame3D.state.view==='"+view+"'")
            supported = page.evaluate("""() => {
              window.battle=frame3D.state.fight;
              window.ext=world.getContext('webgl2').getExtension('WEBGL_lose_context');
              if(ext)ext.loseContext();
              return !!ext;
            }""")
            assert supported, "Browser lacks WEBGL_lose_context"
            page.locator(scene+'[data-graphics="2d"]').wait_for()
            page.locator("#world").wait_for(state="hidden")
            assert not page.locator("dialog[open]").count()
            page.evaluate("ext.restoreContext()")
            page.locator(scene+'[data-graphics="3d"]').wait_for()
            page.wait_for_function("frame3D.scene.active && frame3D.state.fight===battle && "
                                   "frame3D.people.some(a=>a.kind==='hero')")
            assert not errors, errors

        start("corridor", hall={"label": "中1A組"})
        press("メニュー")
        press("軽量表示にする")
        page.locator('#game[data-view=corridor][data-graphics="2d"]').wait_for()
        page.reload()
        press("続きから")
        page.locator('#game[data-view=corridor][data-graphics="2d"]').wait_for()
        press("メニュー")
        press("立体表示にする")
        page.locator('#game[data-view=corridor][data-graphics="3d"]').wait_for()
        page.keyboard.press("e")
        recover("study")
        page.keyboard.press("q")
        page.locator('#game[data-view=corridor]:not([data-combat])').wait_for()

        start("walk", year=3, stage=3, outside={"x": 310, "y": 211})
        page.keyboard.down("ArrowUp")
        page.locator("#game[data-view=walk][data-combat]").wait_for()
        page.keyboard.up("ArrowUp")
        recover("walk")
        page.keyboard.down("ArrowDown")
        page.locator("#game[data-view=walk]:not([data-combat])").wait_for()
        page.keyboard.up("ArrowDown")

        start("road", m=196, threat=212, rivalType="bullies")
        page.keyboard.press("g")
        recover("road")
        assert page.evaluate("frame3D.state.p.m===212")
        assert not errors, errors
        print("PASS", engine, "graphics preference, context loss and recovery in class, on field and street", flush=True)
        browser.close()
