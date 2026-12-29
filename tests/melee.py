"""Switch weapons, run out of chalk and recover from a real PE defeat with no money."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as playwright:
    engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
    browser = playwright.chromium.launch(channel="chrome") if engine == "chrome" else getattr(playwright, engine).launch()
    # In Firefox touch emulation a subsequent mouse hold emits no pointerdown.
    touch = engine != "firefox"
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=touch, locale="ja-JP")
    page.set_default_timeout(14000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(game)
    page.evaluate("""() => {
        const pupil = JohokuSchool.fresh();
        Object.assign(pupil, {name:'日直', place:'campus', money:0, chalk:3, bento:12});
        localStorage.setItem('johoku.rokunen.v1', JSON.stringify(pupil));
    }""")
    page.reload()
    dialog = page.locator("dialog[open]")
    active = page.locator("#dock .active")

    def tap(name, exact=True):
        target = (page if exact else dialog).get_by_role("button", name=name, exact=exact)
        if touch:
            target.tap()
        else:
            target.click()

    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

    tap("続きから")
    tap("カバン")
    assert all(label in dialog.inner_text() for label in ("ワル度", "母親呼び出し", "停学"))
    tap("戻る")
    tap("中1A組前へ")
    tap("中1A組に入る")
    tap("開始する")
    assert active.get_attribute("aria-label") == "素手"
    page.keyboard.press("3")
    assert active.get_attribute("aria-label") == "黒板消し"
    tap("黒板消し")
    tap("長定規", False)
    assert active.get_attribute("aria-label") == "長定規"
    page.keyboard.press("b")
    tap("掃除ほうき", False)
    assert active.get_attribute("aria-label") == "掃除ほうき"
    page.keyboard.press("0")
    assert active.get_attribute("aria-label") == "素手"
    page.keyboard.press("3")
    assert active.get_attribute("aria-label") == "掃除ほうき"
    assert page.locator("[data-do=door]").is_enabled(), "the eraser trap is independent of the selected weapon"
    page.keyboard.press("2")
    page.locator("[data-do=fire]").hover()
    page.mouse.down()
    try:
        page.locator("[data-do=w0].active").wait_for()
        assert "チョーク 0本" in page.locator("#detail").text_content()
    finally:
        page.mouse.up()

    # The coach enters after six seconds. Let the actual opponents win.
    page.locator("[data-do=object].emerald").wait_for()
    page.locator("#game[data-view=nurse]").wait_for(timeout=45000)
    assert "没収" in dialog.inner_text()
    tap("カバンを取りに行く")
    tap("受け取る")
    pupil = state()
    assert pupil["weapons"] == [] and pupil["weapon"] == pupil["chalk"] == 0
    assert pupil["bento"] == 12 and pupil["money"] == 0, "food returns separately from the confiscated weapons"
    tap("中1A組に入る")
    tap("開始する")
    for key in ("w1", "w2", "w3", "door"):
        assert page.locator(f"[data-do={key}]").is_disabled()
    page.keyboard.press("3")
    assert active.get_attribute("aria-label") == "素手"
    page.reload()
    tap("続きから")
    tap("中1A組に入る")
    tap("教室で準備")
    tap("黒板を調べる")
    tap("教室に戻る")
    assert state()["weapons"] == ["chalk"] and state()["chalk"] == 12
    for key, name in (("sling","パチンコ"), ("wipe","黒板消し"), ("ruler","長定規"), ("broom","掃除ほうき"), ("bag","通学カバン")):
        before = state()["weapons"]
        tap("忘れ物の机")
        tap(name, False)
        assert set(state()["weapons"]) == {*before, key}, "each classroom pickup returns just one weapon"
    tap("カバン")
    tap("武器を選ぶ")
    tap("通学カバン", False)
    tap("戻る")
    tap("事件に戻る")
    tap("開始する")
    assert active.get_attribute("aria-label") == "通学カバン"
    # A long weapon name, two-digit item counts and both PE commands must all fit.
    for width, height, rows in ((320, 568, 2), (568, 320, 1), (755, 440, 1), (881, 620, 1), (1180, 820, 1)):
        page.set_viewport_size({"width": width, "height": height})
        layout = page.evaluate("""async () => {
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const rect = id => document.getElementById(id).getBoundingClientRect();
            return [new Set([...document.querySelectorAll('#dock button')].map(b=>b.offsetTop)).size,
                    rect('dock').top >= rect('field').bottom];
        }""")
        assert layout == [rows, True], (width, height, layout)
    tap("素手")
    assert active.get_attribute("aria-label") == "素手"
    assert not errors, errors
    print("PASS", engine, "weapon switching, held fallback, PE confiscation, lunch and free rearmament")
    browser.close()
