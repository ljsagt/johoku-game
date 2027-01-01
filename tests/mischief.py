"""Play each ワル度 choice from a legacy save in the self-contained release."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as playwright:
    engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
    browser = playwright.chromium.launch(channel="chrome") if engine == "chrome" else getattr(playwright, engine).launch()
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, locale="ja-JP")
    page.set_default_timeout(9000)
    # The same roll passes at low ワル度 but gets a repeat offender caught.
    page.add_init_script("Math.random = () => .53")
    errors, outbound = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda req: outbound.append(req.url) if req.url.startswith("http") else None)
    dialog = page.locator("dialog[open]")

    def tap(name, exact=True):
        button = page.get_by_role("button", name=name, exact=exact)
        button.wait_for()
        assert button.evaluate("""el => {
            const r=el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        }"""), f"Button is obscured before scrolling: {name}"
        button.tap()

    def saved():
        return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

    def resume():
        page.reload()
        tap("続きから")

    def load(**fields):
        page.goto(game)
        page.evaluate("""fields => {
            const p=Object.assign(JohokuSchool.fresh(),{name:'風紀委員',threat:null},fields);
            localStorage.clear();
            localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""", fields)
        resume()

    def canteen():
        page.locator("#game[data-view=walk]").wait_for()
        tap("校内図")
        page.locator("#sheet.atlas[open]").wait_for()
        tap("寄り道")
        tap("食堂", False)
        page.locator("#game[data-view=canteen]:not([data-guiding])").wait_for(timeout=30000)

    def mother():
        portrait = dialog.locator("img.portrait")
        portrait.wait_for()
        assert "母親呼び出し" in dialog.inner_text() and "長ネギ" in dialog.inner_text()
        assert portrait.evaluate("async img=>{await img.decode();return img.naturalWidth>0;}")
        assert portrait.bounding_box()["width"] >= 120
        tap("面談を終える")

    page.goto(game)
    approach=page.evaluate("JohokuRoute.length-10")
    load(m=approach)
    tap("身支度")
    assert "ワル度" in dialog.inner_text()
    assert "発見率 19％" in page.locator(".outfits button").filter(has_text="指定外のシャツ").inner_text()
    tap("指定外のシャツ", False)
    tap("身支度済み")
    tap("指定外のセーター", False)
    assert saved()["bad"] == 8
    tap("早送り")
    page.locator("#game[data-view=walk]").wait_for()
    assert not dialog.count() and saved()["scolded"] == 0

    load(year=2, m=approach, bad=100, summons=1, summonYear=1)
    tap("身支度")
    tap("指定外のシャツ", False)
    assert "正装" in dialog.inner_text() and saved()["summons"] == 2
    mother()
    tap("早送り")
    page.locator("#game[data-view=walk]").wait_for()
    assert not dialog.count() and saved()["scolded"] == 1 and saved()["phone"] == "hidden"

    load(place="campus")
    canteen()
    assert "停学" in dialog.inner_text()
    assert "弁当は満杯" in dialog.inner_text() and "弁当＋１" not in dialog.inner_text()
    tap("見本を食べる")
    assert "弁当は満杯" in dialog.inner_text() and "弁当＋１" not in dialog.inner_text()
    assert saved()["bad"] == 20 and saved()["bento"] == 3 and saved()["suspensions"] == 0
    tap("食堂を出る")
    resume()
    # The walk to lunch persists. Reload at the cafeteria door on the common wing's first floor.
    page.locator("#game[data-view=corridor]:not([data-guiding]):not([data-stairs])").wait_for()
    tap("食堂に入る")
    page.locator("#game[data-view=canteen]").wait_for()
    assert page.get_by_role("button", name="見本を食べる").is_disabled()
    assert saved()["bento"] == 3
    tap("食券を買う")
    for name in ("J北弁当", "母の二段弁当"):
        assert page.get_by_role("button", name=name).is_disabled()

    load(place="campus", year=3, stage=1, bad=80, hp=45, bento=2)
    canteen()
    tap("見本を食べる")
    assert "停学３日" in dialog.inner_text()
    assert "弁当＋１" in dialog.inner_text() and saved()["bento"] == 3
    p = saved()
    assert (p["bad"], p["hp"], p["day"], p["suspensions"]) == (100, 75, 4, 1)
    assert p["motherDue"] and p["summons"] == 1
    tap("食堂を出る")
    mother()
    p = saved()
    assert (p["year"], p["stage"], p["day"]) == (3, 1, 5) and not p["motherDue"]

    load(money=90)
    tap("北口ゲーセン")
    assert "ワル度" in page.locator("#hint").inner_text()
    tap("遊ぶ")
    assert saved()["bad"] == 0 and saved()["money"] == 90
    load(money=200, bad=95)
    tap("北口ゲーセン")
    tap("遊ぶ")
    assert saved()["bad"] == 100 and saved()["money"] == 100
    tap("店を出る")
    assert saved()["motherDue"]
    resume()
    assert not dialog.count()
    tap("南口へ戻る")
    mother()
    assert saved()["place"] == "road" and saved()["day"] == 2 and not saved()["motherDue"]
    tap("北口ゲーセン")
    tap("遊ぶ")
    tap("店を出る")
    assert saved()["summons"] == 1 and not dialog.count()

    for outcome, action in [("friends", None), ("caught", "今すぐ行く"), ("stars", "カノと当番を交代する")]:
        load(place="walk", year=4, stage=2, outside={"x":330,"y":452})
        # The assembly hall stays accessible. Only the passage hosts the preparations.
        page.keyboard.press("h")
        page.locator("#game[data-view=study] #location").filter(has_text="講堂").wait_for()
        assert not dialog.count()
        tap("壇上を調べる")
        page.locator("#game[data-view=hall]").wait_for()
        assert "最後に、一点だけ" in dialog.inner_text()
        tap("探索に戻る")
        tap("屋外へ")
        page.locator("#game[data-view=walk]").wait_for()
        page.locator("#dock [data-do=guide]").tap()
        # This route now walks around the building and up to the landing.
        # Check both ends of the walk, as well as the scene it leads into.
        page.locator("#game[data-view=walk][data-guiding]").wait_for()
        page.locator("#game[data-view=preparation]:not([data-guiding])").wait_for(timeout=30000)
        landing = page.evaluate("JohokuWalk.spots.find(s=>s.id==='passage')")
        assert saved()["outside"] == {"x":landing["x"], "y":landing["y"]}
        assert "吹き抜け" in dialog.inner_text()
        tap("幕を上げる")
        tap("ＪＯＹ焼きそばを買いに行く")
        assert "ワル度" in dialog.inner_text()
        if action:
            tap("二人で回ろうと誘う")
            tap(action)
        else:
            tap("友達と録音を手伝う")
        assert ("彼女" in dialog.inner_text()) == (outcome == "stars")
        tap("ＭＤをしまう")
        p=saved()
        assert p["festival"] == outcome and p["stage"] == 3
        assert p["bad"] == (12 if action else 0) and p["scolded"] == (1 if outcome == "caught" else 0)
    assert not errors, errors
    assert not outbound, outbound
    print("PASS", engine, "wardrobe, sample, suspension, paid arcade, parent visit after reload and all festival outcomes")
    browser.close()
