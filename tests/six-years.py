"""Play the self-contained release from admission to graduation without injecting a save."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as playwright:
    engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
    browser = playwright.chromium.launch(channel="chrome") if engine == "chrome" else getattr(playwright,engine).launch()
    page = browser.new_page(viewport={"width": 1280, "height": 800}, locale="ja-JP")
    page.set_default_timeout(16000)
    errors, outbound = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: outbound.append(req.url) if req.url.startswith("http") else None)
    # Keep random encounters out of this route. All movement, damage and saves run in real time.
    page.add_init_script("Math.random = () => 0.53")
    page.goto(game)
    dialog = page.locator("dialog[open]")

    def cast_check():
        # Check the sprites that actually reach the canvas. A visitor on a
        # normal school day or an incorrect coach should be visible to the test.
        page.evaluate("""() => {
            window.cast = {guests: [], staff: {}};
            const paint = JohokuPeople.draw;
            JohokuPeople.draw = function(g,x,y,options) {
                if (options?.kind==='visitor' && !cast.guests.includes(game.dataset.view))
                    cast.guests.push(game.dataset.view);
                return paint(g,x,y,options);
            };
            const draw = CanvasRenderingContext2D.prototype.drawImage;
            CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
                if (image.id === 'staffArt' || image.id === 'staffRightArt') {
                    const col = image.id === 'staffRightArt' ? 1 : 0;
                    cast.staff[this.canvas.id] = col+2*Math.floor(args[1]/image.naturalWidth);
                    if (this.canvas.id === 'field') this.canvas.dataset.coach = cast.staff.field;
                }
                return draw.call(this, image, ...args);
            };
        }""")
    cast_check()

    def click(name, exact=True):
        page.get_by_role("button", name=name, exact=exact).click()

    def save():
        return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

    def view(name):
        page.locator(f"#game[data-view={name}]").wait_for()

    def commute():
        view("road")
        # The six chapters are grades, not a year offset from admission.
        pupil = save()
        grade = ("中１", "中２", "中３", "高１", "高２", "高３")[pupil["year"]-1]
        label = page.locator("#chapter").inner_text()
        if pupil["direction"] == -1:
            assert label.startswith(grade+" 下校"), label
        elif pupil["year"] == 1:
            assert label.startswith("1999年４月１日"), label
        else:
            assert label.startswith(grade+"の春 登校"), label
        click("早送り")
        click("先へ進む")

    def arrive():
        next_room = page.evaluate("JohokuSchool.nextStage(JSON.parse(localStorage.getItem('johoku.rokunen.v1'))).room || null")
        page.locator("#dock [data-do=guide]").click()
        if next_room:
            view("corridor")
            enter = page.get_by_role("button", name=next_room + "に入る", exact=True)
        else:
            view("walk")
            enter = page.locator("#dock [data-do=venue]")
        enter.wait_for()
        assert not dialog.count(), "travelling to an entrance must leave the player in control"
        enter.click()

    def start(coach=None):
        page.evaluate("() => {cast.staff = {};delete document.querySelector('#field').dataset.coach;}")
        arrive()
        dialog.wait_for()
        if coach is not None:
            assert page.evaluate("cast.staff.actor") == coach, page.evaluate("cast.staff")
        click("開始する")
        view("fight")
        if coach is not None:
            page.locator(f'#field[data-coach="{coach}"]').wait_for()
        else:
            assert page.evaluate("cast.staff.field") is None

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
        # Slow devices advance fewer simulation ticks per second. Keep playing
        # until the result arrives, including when the tabs share a busy GPU.
        for _ in range(180):
            if errors:
                raise AssertionError(errors)
            if dialog.count():
                break
            hp, chalk, unarmed = page.evaluate("""() => [
                Number(health.textContent.split(' ')[1]),
                Number(detail.textContent.match(/([0-9]+)本/)[1]),
                !!document.querySelector('#dock [data-do=w0].active')
            ]""")
            if hp < 50:
                page.keyboard.press("4")
            if chalk < 3:
                page.keyboard.press("r")
            elif unarmed:
                # Empty shots switch to fists. Restocking at the board does
                # not change weapons, so resume the ranged build deliberately.
                page.keyboard.press("2")
            page.wait_for_timeout(520)
        else:
            raise AssertionError((page.locator("#game").get_attribute("data-view"),hp,chalk,errors))
        page.keyboard.up("Space")
        win()

    def next_year(year):
        click("カバン")
        assert ("スクールバッグ" if year-1 in (2,4) else "黒いリュック") in dialog.inner_text()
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
        view("walk")
        assert not dialog.count()
        assert save()["phone"] == "hidden"
        bag = "satchel" if year in (2,4) else "backpack"
        page.locator(f'#dock [data-do=bag] .item.{bag}').wait_for()
        print("Entering school year", year, flush=True)

    click("新規ゲーム")
    assert "1999年４月１日" in dialog.inner_text()
    page.get_by_label("主人公の名前").fill("北野")
    click("登校する")
    click("メニュー")
    click("これまでの話")
    assert "1999年４月１日" in dialog.inner_text()
    click("戻る")
    click("制作メモ")
    assert "1999年４月１日" in dialog.inner_text() and "2004年３月" in dialog.inner_text()
    click("戻る")
    click("戻る")
    commute()
    view("walk")
    assert not dialog.count()
    assert save()["phone"] == "held"
    start(coach=0)
    page.keyboard.press("t")
    object_to("来ない自由", "背番号も書くなら", "今から帰る")
    view("science")
    assert page.evaluate("cast.staff.actor") == 3
    blackboard = dialog.inner_text()
    assert "入射角" in blackboard and "反射角" in blackboard and "窓" in blackboard
    assert not any(symbol in blackboard for symbol in ("ENSTEIN","アインシュタイン","∫","λ","微分","積分"))
    click("次の授業へ")
    view("english")
    assert "I am" in dialog.inner_text() and "We are" in dialog.inner_text()
    click("終礼へ")

    next_year(2)
    start()
    for _ in range(6):
        if dialog.count():
            break
        page.keyboard.press("e")
        page.wait_for_timeout(2300)
    win()
    start(coach=1)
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
    assert page.evaluate("cast.guests") == []
    page.reload()
    cast_check()
    click("続きから")
    view("campus")
    assert save()["lawUsed"]

    next_year(4)
    battle(classroom=False)
    arrive()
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
    arrive()
    click("「糖」に魔法の角砂糖をはめる")
    click("ラグビー部と握手する")

    next_year(6)
    click("校内図")
    click("連絡網")
    page.locator(".gear").filter(has_text="ラグビー部").click()
    assert save()["won"] == 9
    arrive()
    view("physics")
    assert page.evaluate("cast.staff.actor") == 3
    blackboard = dialog.inner_text()
    for symbol in ("高３","数学Ⅲ","アインシュタイン","ENSTEIN","EINSTEIN","微分","∫","−λt","−λT","チャイム"):
        assert symbol in blackboard, blackboard
    click("授業を終える")
    view("campus")
    assert save()["won"] == 9 and save()["stage"] == 1
    start(coach=2)
    page.keyboard.press("l")
    assert "もう相談済み" in dialog.inner_text()
    click("戦闘に戻る")
    object_to("それだと自主", "23人です", "８組と１人")
    assert "2004年３月" in page.locator("#detail").text_content()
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
    assert page.evaluate("cast.guests") == ["festival"]
    # A diploma opened from an existing record must retain the graduation month.
    page.reload()
    click("続きから")
    view("ending")
    assert "2004年３月" in page.locator("#detail").text_content()
    click("卒業記録")
    assert "北野" in dialog.inner_text() and "2004年３月" in dialog.inner_text()
    assert not errors, errors
    assert not outbound, outbound
    print("PASS 1999-04-01 to 2004-03, six grades, ten story events, desktop quest, reload, one lawyer and diploma")
    browser.close()
