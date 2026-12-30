"""Regression test for tapping the standalone school map in mobile WebKit.
Run after node build.mjs with Python Playwright and its WebKit browser installed.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as playwright:
    browser = playwright.webkit.launch()
    for width, height in [(820, 1180), (390, 844)]:
        page = browser.new_page(viewport={"width": width, "height": height},
                                has_touch=True, is_mobile=True, locale="ja-JP")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(12500)
        page.goto(game)
        page.evaluate("""() => {
            const pupil = JohokuSchool.fresh();
            Object.assign(pupil, { name: '散策生', year: 2, place: 'campus',
                memories:['chemistry','rugby','omura'] });
            localStorage.setItem('johoku.rokunen.v1', JSON.stringify(pupil));
        }""")
        page.reload()
        def tap(name):
            page.get_by_role("button", name=name, exact=True).tap()

        def expect_view(name):
            page.locator('#game[data-view="' + name + '"]:not([data-guiding]):not([data-stairs])').wait_for(timeout=45000)

        tap("続きから")
        expect_view("campus")
        def progress():
            state = page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")
            return {k:v for k,v in state.items() if k not in ("outside","hall")}
        initial = progress()
        # A real touch on the canvas must deliver exactly one click after lift-off.
        rect = page.locator("#field").bounding_box()
        page.touchscreen.tap(rect["x"] + rect["width"] * 181 / 960,
                             rect["y"] + rect["height"] * 348 / 600)
        page.locator("#game[data-guiding][data-stairs]").wait_for()
        expect_view("study")
        assert "図書館" in page.locator("#location").inner_text()
        tap("書架を調べる")
        expect_view("library")
        tap("背景を見る")
        assert not page.locator(".sheetText").is_visible()
        box = page.get_by_role("button", name="会話に戻る").bounding_box()
        assert box["y"] > height / 2, "preview control must stay clear of the pupil name"
        page.set_viewport_size({"width": height, "height": width})
        tap("会話に戻る")
        assert page.locator(".sheetText").is_visible()
        tap("古い写真をめくる")
        expect_view("clock")
        tap("背景を見る")
        page.keyboard.press("Escape")
        assert page.locator(".sheetText").is_visible()
        tap("探索に戻る")
        expect_view("study")
        tap("廊下へ")
        expect_view("corridor")
        assert "図書館" in page.locator("#location").inner_text()
        tap("校内図")
        expect_view("campus")
        tap("廊下へ")
        tap("屋外へ")
        expect_view("walk")
        tap("行き先")
        back = page.get_by_role("button", name="戻る", exact=True).bounding_box()
        assert back["y"] + back["height"] <= width, "landscape needs room for the exit"
        tap("戻る")
        tap("校内図")
        page.set_viewport_size({"width": width, "height": height})
        tap("配置図を拡大")
        school = page.locator("#field").bounding_box()
        assert school["height"] > rect["height"] * 1.35
        # A wing opens the corresponding classroom diagram. On the right-hand
        # page the same finger now points to a different part of the canvas.
        page.touchscreen.tap(school["x"] + school["width"] * 74 / 445,
                             school["y"] + school["height"] * 325 / 600)
        page.locator('#mapScale [aria-pressed="true"][data-panel="floors"]').wait_for()
        plan = page.locator("#field").bounding_box()
        page.touchscreen.tap(plan["x"] + plan["width"] * (516 - 445) / 515,
                             plan["y"] + plan["height"] * 339 / 600)
        page.locator("#game[data-guiding]").wait_for()
        expect_view("corridor")
        assert "中1E組" in page.locator("#location").inner_text()
        assert not page.locator("dialog[open]").count()
        tap("中1E組に入る")
        expect_view("study")
        assert not page.locator("dialog[open]").count()
        room = page.locator("#field").bounding_box()
        tap("模擬戦")
        page.locator("#game[data-view=study][data-combat]").wait_for()
        assert not page.locator("dialog[open]").count()
        assert "中1E組" in page.locator("#chapter").inner_text()
        assert page.locator("#field").bounding_box() == room
        tap("メニュー")
        tap("廊下へ戻る")
        expect_view("corridor")
        tap("校内図")
        tap("全体")
        assert abs(page.locator("#field").bounding_box()["width"] - rect["width"]) < 1
        assert progress() == initial
        assert not errors, errors
        print(f"PASS WebKit {width}×{height} and rotated")
        page.close()
    browser.close()
