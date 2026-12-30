"""A shot should appear on the counter in the same frame, even during a hold."""
from pathlib import Path
from projection import observe
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as playwright:
    browser = playwright.webkit.launch()
    page = browser.new_page(viewport={"width": 820, "height": 1180}, locale="ja-JP")
    page.set_default_timeout(12500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    observe(page)
    page.goto(game)
    page.evaluate("""() => {
        const pupil = JohokuSchool.fresh();
        Object.assign(pupil, {name: '日直', place: 'campus', tidy: true});
        localStorage.setItem('johoku.rokunen.v1', JSON.stringify(pupil));
    }""")
    page.reload()
    page.get_by_role("button", name="続きから").click()
    page.locator("#dock [data-do=guide]").click()
    # Observe actual shots. Ammunition can also increase when the player walks over loot.
    page.evaluate("""() => {
        const create = JohokuCombat.create;
        window.shots = 0;
        window.mismatch = [];
        JohokuCombat.create = options => {
            const battle = create({...options, onSound(cue, n) {
                if (cue === 'chalk' && ++window.shots === 6)
                    document.querySelector('#field').dataset.sixShots='yes';
                options.onSound(cue, n);
            }});
            frame3D.onFrame = ({state}) => {
                if (state.fight!==battle) return;
                const count = options.profile.chalk;
                const label = document.querySelector('#detail').textContent;
                if (battle.status === 'playing' && !label.endsWith('チョーク ' + count + '本'))
                    mismatch.push([count,label]);
                window.checked=(window.checked||0)+1;
            };
            return battle;
        };
    }""")
    page.get_by_role("button", name="中1A組に入る").click()
    page.locator("#game[data-view=study][data-combat] #speech").wait_for()
    assert not page.locator("dialog[open]").count()
    page.get_by_role("button", name="チョーク", exact=True).click()
    page.get_by_role("button", name="攻撃", exact=True).hover()
    page.mouse.down()
    page.locator('#field[data-six-shots]').wait_for()
    page.mouse.up()
    released = page.evaluate("shots")
    assert released >= 6 and page.evaluate("window.checked>0")
    page.wait_for_timeout(800)
    assert page.evaluate("shots") == released, "an extra shot was fired after release"
    delayed = page.evaluate("mismatch")
    assert not delayed, delayed[:3]
    assert not errors, errors
    print(f"PASS {released} shots, no stale counter or firing after release")
    browser.close()
