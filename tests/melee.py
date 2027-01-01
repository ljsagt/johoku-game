"""Switch weapons, run out of chalk and recover from a real PE defeat with no money."""
from pathlib import Path
from projection import observe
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
    observe(page)
    page.goto(game)
    page.evaluate("""() => {
        const pupil = JohokuSchool.fresh();
        Object.assign(pupil, {name:'日直', place:'campus', money:0, chalk:3, bento:12});
        localStorage.setItem('johoku.rokunen.v1', JSON.stringify(pupil));
    }""")
    page.reload()
    dialog = page.locator("dialog[open]")
    active = page.locator("#dock [data-do^=w].active")
    combat = page.locator("#game[data-view=study][data-combat]")

    def tap(name, exact=True):
        target = (page if exact else dialog).get_by_role("button", name=name, exact=exact)
        if touch:
            target.tap()
        else:
            target.click()

    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

    def enter_fight():
        tap("中1A組に入る")
        combat.wait_for()
        assert not dialog.count(), "entry must leave the pupil in control"
        assert not page.locator("#dock [data-do=w2]").count(), "no slingshot slot"
        assert not page.locator("#dock [data-do=door], #dock [data-do=object], #dock [data-do=law]").count()

    tap("続きから")
    tap("カバン")
    assert all(label in dialog.inner_text() for label in ("ワル度", "母親呼び出し", "停学"))
    assert "弁当 3/3" in dialog.inner_text(), "cap old saves before the first fight"
    tap("戻る")
    tap("中1A組へ")
    enter_fight()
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
    assert page.locator("[data-do=board]").is_enabled(), "the blackboard remains available with a melee weapon"
    assert page.locator("[data-do=special]").get_attribute("aria-label") == "帰宅本能"
    page.keyboard.press("5")
    assert page.locator("[data-do=special]").is_disabled()
    assert active.get_attribute("aria-label") == "掃除ほうき"
    page.keyboard.press("1")
    assert active.get_attribute("aria-label") == "チョーク"
    page.locator("[data-do=fire]").hover()
    page.mouse.down()
    try:
        page.locator("[data-do=w0].active").wait_for()
        assert "チョーク 0本" in page.locator("#detail").text_content()
    finally:
        page.mouse.up()
    # Wait for the nearest opponent to come within reach. The area skill costs no chalk.
    area = page.locator("[data-do=area]")
    for _ in range(45):
        page.keyboard.press("2")
        if area.is_disabled():
            break
        page.wait_for_timeout(100)
    assert area.is_disabled() and active.get_attribute("aria-label") == "素手"
    assert "チョーク 0本" in page.locator("#detail").text_content()

    # The coach enters after six seconds. Let the actual opponents win.
    page.locator("#location").filter(has_text="二宮先生を倒せ").wait_for()
    page.locator("#game[data-view=nurse]").wait_for(timeout=45000)
    assert "没収" in dialog.inner_text()
    tap("カバンを取りに行く")
    tap("受け取る")
    pupil = state()
    assert pupil["weapons"] == [] and pupil["weapon"] == pupil["chalk"] == 0
    assert pupil["bento"] == 3 and pupil["money"] == 0, "food returns separately from the confiscated weapons"
    enter_fight()
    for key in ("w1", "w3"):
        assert page.locator(f"[data-do={key}]").is_disabled()
    assert area.is_enabled() and page.locator("[data-do=special]").is_enabled()
    page.keyboard.press("3")
    assert active.get_attribute("aria-label") == "素手"
    page.reload()
    tap("続きから")
    # Supplies can still be collected in a nearby class before retrying the story room.
    tap("教室一覧")
    tap("中1B組", False)
    tap("中1B組に入る")
    page.locator("#game[data-view=study]:not([data-combat])").wait_for()
    tap("黒板を調べる")
    tap("教室に戻る")
    assert state()["weapons"] == ["chalk"] and state()["chalk"] == 12
    for key, name in (("wipe","黒板消し"), ("ruler","長定規"), ("broom","掃除ほうき"), ("bag","通学カバン")):
        before = state()["weapons"]
        tap("忘れ物の机")
        assert "パチンコ" not in dialog.inner_text()
        tap(name, False)
        assert set(state()["weapons"]) == {*before, key}, "each classroom pickup returns just one weapon"
    tap("カバン")
    tap("武器を選ぶ")
    tap("通学カバン", False)
    tap("戻る")
    tap("廊下へ")
    tap("中1A組へ")
    enter_fight()
    assert active.get_attribute("aria-label") == "通学カバン"
    # Count the middle shortcuts independently from the two stacked attack/selector pairs.
    # A long weapon name and the bento counter must fit even on the narrowest phone.
    for width, height, rows in ((320, 568, 2), (568, 320, 2), (755, 440, 2), (881, 620, 1), (1180, 820, 1)):
        page.set_viewport_size({"width": width, "height": height})
        layout = page.evaluate("""async () => {
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const rect = id => document.getElementById(id).getBoundingClientRect();
            const keys = [...document.querySelectorAll('#dock button')];
            const rendered=frame3D.state.fight.player;
            const [x,y]=frame3D.screen(rendered);
            const feetClear=rect('dock').top>y&&document.elementFromPoint(x,y)?.id==='field';
            return [new Set(keys.filter(b=>!b.closest('.attackSlot')).map(b=>b.offsetTop)).size,feetClear,
                    keys.every(b => {
                        const r=b.getBoundingClientRect();
                        return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
                    })];
        }""")
        assert layout == [rows, True, True], (width, height, layout)
    tap("素手")
    assert active.get_attribute("aria-label") == "素手"
    assert not errors, errors
    print("PASS", engine, "weapon switching, held fallback, PE confiscation, lunch and free rearmament")
    browser.close()
