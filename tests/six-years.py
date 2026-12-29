"""Play the self-contained release from admission to graduation without injecting a save."""
from pathlib import Path
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as playwright:
    browser = playwright.webkit.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 800}, locale="ja-JP")
    page.set_default_timeout(16000)
    errors, outbound = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: outbound.append(req.url) if req.url.startswith("http") else None)
    # Keep random encounters out of this route. All movement, damage and saves run in real time.
    page.add_init_script("Math.random = () => 0.53")
    page.goto(game)
    dialog = page.locator("dialog[open]")

    def click(name, exact=True):
        page.get_by_role("button", name=name, exact=exact).click()

    def save():
        return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

    def view(name):
        page.locator(f"#game[data-view={name}]").wait_for()

    def commute():
        view("road")
        click("早送り")
        click("先へ進む")

    def start():
        click("物語を進める")
        click("開始する")
        view("fight")

    def win():
        dialog.wait_for()
        assert page.locator("#game").get_attribute("data-view") == "result", dialog.inner_text()
        click("続ける")

    def object_to(*answers):
        for answer in answers:
            page.locator("[data-do=object].emerald").wait_for()
            page.keyboard.press("v")
            click(answer, False)
        win()

    def battle(classroom):
        start()
        if classroom:
            click("扉に設置")
            page.wait_for_timeout(1900)
        page.keyboard.press("2")
        page.keyboard.down("Space")
        # Take decisions from the displayed HP and chalk counters.
        for _ in range(90):
            if dialog.count():
                break
            hp, chalk = page.evaluate("""() => [
                Number(health.textContent.split(' ')[1]),
                Number(detail.textContent.match(/([0-9]+)本/)[1])
            ]""")
            if hp < 50:
                page.keyboard.press("4")
            if chalk < 3:
                page.keyboard.press("r")
            page.wait_for_timeout(520)
        page.keyboard.up("Space")
        win()

    def next_year(year):
        click("カバン")
        while page.locator(".keyGrid .paper:not(:disabled)").count():
            page.locator(".keyGrid .paper").filter(has_text="勤勉").click()
        click("戻る")
        click("下校する")
        commute()
        click("次の学年へ")
        click("登校する")
        assert save()["year"] == year
        click("身支度")
        outfit = {2: "指定外のシャツ", 4: "指定外のセーター"}.get(year, "標準の学ラン")
        page.locator(".outfits button").filter(has_text=outfit).click()
        commute()
        click("校内へ")
        view("campus")
        assert save()["phone"] == "hidden"
        print("Entering school year", year, flush=True)

    click("入学する")
    assert "1998年４月１日" in dialog.inner_text()
    page.get_by_label("主人公の名前").fill("北野")
    click("登校する")
    commute()
    click("校内へ")
    view("campus")
    assert save()["phone"] == "held"
    start()
    page.keyboard.press("t")
    object_to("来ない自由", "背番号も書くなら", "今から帰る")
    view("physics")
    click("次の授業へ")
    view("english")
    click("終礼へ")

    next_year(2)
    start()
    for _ in range(6):
        if dialog.count():
            break
        page.keyboard.press("e")
        page.wait_for_timeout(2300)
    win()
    start()
    object_to("返事も声", "止めたら", "廊下はあちら")

    next_year(3)
    battle(classroom=True)
    click("指示書を探す")
    start()
    page.locator("[data-do=law].emerald").wait_for()
    page.keyboard.press("l")
    click("まだ呼ばない")
    assert not save()["lawUsed"]
    page.keyboard.press("l")
    click("ヨウスケの親を呼ぶ")
    win()
    click("終礼へ")
    page.reload()
    click("続きから")
    view("campus")
    assert save()["lawUsed"]

    next_year(4)
    battle(classroom=False)
    click("物語を進める")
    click("幕を上げる")
    click("ＪＯＹ焼きそばを買いに行く")
    assert "私、北野と二人" in dialog.inner_text()
    click("澪の誘いに応じる")
    click("今すぐ行く")
    click("ＭＤをしまう")
    assert save()["festival"] == "caught"

    next_year(5)
    page.keyboard.press("x")
    click("ハッキング開始")
    for grade in ["中3", "高1", "中1", "中2", "高1"]:
        click(grade, False)
    click("カバンにしまう")
    assert save()["owned"].count("disk") == 1 and save()["stage"] == 0
    battle(classroom=True)
    click("物語を進める")
    click("「糖」に魔法の角砂糖をはめる")
    click("ラグビー部と握手する")

    next_year(6)
    click("連絡網")
    page.locator(".gear").filter(has_text="ラグビー部").click()
    start()
    page.keyboard.press("l")
    assert "もう相談済み" in dialog.inner_text()
    click("戦闘に戻る")
    object_to("それだと自主", "23人です", "８組と１人")
    click("帰りの礼")
    click("正門まで歩く")
    click("最後の点呼")
    click("卒業する")
    assert "北野" in dialog.inner_text() and "2004年３月" in dialog.inner_text()
    click("記録を閉じる")
    view("ending")
    final = save()
    assert (final["place"], final["won"], final["psyWins"]) == ("ending", 10, 3)
    assert final["lawUsed"] and final["festival"] == "caught" and "disk" in final["owned"]
    assert not errors, errors
    assert not outbound, outbound
    print("PASS 1998–2004, ten story events, desktop quest, reload, one lawyer and diploma")
    browser.close()
