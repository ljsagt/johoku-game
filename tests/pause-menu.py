"""Check the first visible menu before Playwright can scroll a covered button into view.
Run with no arguments for WebKit or pass a list such as webkit chrome firefox.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()


def check_menu(page, state):
    dimensions=(page.viewport_size["width"],page.viewport_size["height"])
    page.locator("#menu").tap()
    sheet = page.locator("dialog[open]")
    sheet.wait_for()
    if state == "study":
        assert "戦闘を一時停止中" in sheet.inner_text()
        assert "今の目的と操作" in sheet.inner_text()
    sheet.evaluate("e => Promise.all(e.getAnimations().map(a => a.finished))")
    covered = sheet.evaluate("""sheet => {
        const covered = [];
        for (const button of sheet.querySelectorAll('button')) {
            const r = button.getBoundingClientRect();
            const target = document.elementFromPoint(r.x+r.width/2, r.y+r.height/2);
            if (!button.contains(target)) covered.push(button.textContent);
        }
        return covered;
    }""")
    # A coordinate tap on the centre is independent of an automatic scroll.
    box = sheet.get_by_role("button", name="戻る", exact=True).bounding_box()
    if covered:
        page.keyboard.press("Escape")
    else:
        page.touchscreen.tap(box["x"]+box["width"]/2, box["y"]+box["height"]/2)
    sheet.wait_for(state="hidden")
    assert page.locator("#game").get_attribute("data-view") == state
    assert bool(page.locator("#game[data-combat]").count()) == (state == "study")
    return [(state, dimensions, name) for name in covered]


with sync_playwright() as playwright:
    failures = []
    for engine in sys.argv[1:] or ["webkit"]:
        if engine == "chrome":
            browser = playwright.chromium.launch(channel="chrome")
        else:
            browser = getattr(playwright, engine).launch()
        errors, covered = [], []
        page = browser.new_page(viewport={"width": 320, "height": 568}, has_touch=True,
                                is_mobile=engine != "firefox", locale="ja-JP")
        page.set_default_timeout(12500)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(game)
        page.evaluate("""() => {
            const p = JohokuSchool.fresh();
            Object.assign(p, {name:'トウキョウジョウホク', place:'campus', tidy:true});
            localStorage.setItem('johoku.rokunen.v1', JSON.stringify(p));
        }""")
        page.reload()
        page.get_by_role("button", name="続きから").tap()
        for state in ["campus", "study"]:
            if state == "study":
                page.locator("#dock [data-do=guide]").tap()
                # Opening the menu in transit cancels the destination. It
                # must leave the pupil on the stairs, free to turn around.
                page.locator("#game[data-guiding][data-stairs]").wait_for(timeout=30000)
                covered.extend(check_menu(page, "corridor"))
                page.locator("#game[data-stairs]:not([data-guiding])").wait_for()
                page.get_by_role("button", name="廊下に戻る").tap()
                page.locator("#game[data-view=corridor]:not([data-stairs]) [data-do=guide]").tap()
                page.get_by_role("button", name="中1A組に入る").tap(timeout=45000)
                page.locator("#game[data-view=study][data-combat] #speech").wait_for()
                assert not page.locator("dialog[open]").count()
            for w, h in [(320,568), (568,320), (390,844), (844,390), (820,1180), (1280,800)]:
                page.set_viewport_size({"width": w, "height": h})
                covered.extend(check_menu(page, state))
        browser.close()
        print(engine, browser.version, "hidden", covered, "errors", errors, flush=True)
        if covered or errors:
            failures.append(engine)
    assert not failures, failures
