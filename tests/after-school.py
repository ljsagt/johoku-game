"""Walk from the shops to club practice and an offline PC quest via optional guidance."""
from pathlib import Path
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as playwright:
    browser = playwright.webkit.launch()
    page = browser.new_page(viewport={"width": 820, "height": 1180},
                            has_touch=True, is_mobile=True, locale="ja-JP")
    page.set_default_timeout(12500)
    errors, outbound = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda req: outbound.append(req.url) if req.url.startswith("http") else None)
    page.goto(game)

    def tap(name, exact=True):
        page.get_by_role("button", name=name, exact=exact).tap()

    def atlas():
        tap("校内図")
        page.locator("#sheet.atlas[open]").wait_for()

    def at_door(label):
        arrived=page.locator("#game[data-view=corridor]:not([data-guiding]):not([data-stairs])")
        arrived.locator("#location").filter(has_text=label).wait_for(state="attached")
        assert not page.locator("dialog[open]").count()

    def detour(name):
        atlas()
        tap("寄り道")
        page.locator("#sheet[open]").get_by_role("button",name=name,exact=False).tap()

    def facility(kind):
        if kind in ("judo","kendo","gym","archery"):
            page.locator("#game[data-view=study] [data-do=use]").filter(has_text="先輩と話す").wait_for(timeout=60000)
            assert not page.locator("dialog[open]").count(), "the practice floor is open for walking"
            tap("先輩と話す")
            page.locator("#game[data-view=study] dialog[open]").wait_for()
            return
        if kind in ("junior","senior"):
            page.get_by_role("button",name="中庭を調べる").wait_for(timeout=60000)
            tap("中庭を調べる")
        page.locator(f"#game[data-view={kind}] dialog[open]").wait_for(timeout=60000)

    def data():
        return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

    def progress(saved):
        return {k:v for k,v in saved.items() if k not in ("outside","hall")}

    def text():
        return page.locator("dialog[open]").inner_text()

    def screen49(restored):
        # Sample the centre of the CRT glass, independent of screen size.
        # Poll the pixels directly across frames, without re-evaluating source
        # in the document (the standalone game's policy blocks eval).
        assert page.locator('#field').evaluate("""async (canvas,restored) => {
            const end=performance.now()+12500;
            while(performance.now()<end) {
                await new Promise(requestAnimationFrame);
                const {width:w,height:h} = canvas;
                const {data} = canvas.getContext('2d').getImageData(373*w/960,372*h/600,36*w/960,42*h/600);
                let red = 0, teal = 0;
                for (let i=0; i<data.length; i+=4) {
                    if (data[i]-data[i+1] > 64) red++;
                    if (data[i+1]-data[i] > 40) teal++;
                }
                if (restored ? teal > data.length/12 && !red : red > data.length/32) return true;
            }
            return false;
        }""", restored), ("CRT 49 restored",restored)

    page.set_viewport_size({"width":320,"height":568})
    tap("新規ゲーム")
    assert "1999年４月１日" in text()
    # On a narrow phone the day marker 日 must stay on the same line as the year.
    assert page.locator(".sheetHead small").evaluate("""el => {
        const range = document.createRange(), text = el.firstChild;
        range.setStart(text, text.data.indexOf("1999"));
        range.setEnd(text, text.data.indexOf("日")+1);
        return new Set([...range.getClientRects()].map(r=>Math.round(r.top))).size === 1;
    }""")
    page.set_viewport_size({"width":820,"height":1180})
    page.evaluate("""() => {
        const pupil = JohokuSchool.fresh();
        Object.assign(pupil, {name: '部員', place: 'campus', tidy: true, hp: 40, year: 5, money: 1200, bento: 2,
            memories:['chemistry','rugby','omura']});
        localStorage.setItem('johoku.rokunen.v1', JSON.stringify(pupil));
    }""")
    page.reload()
    tap("続きから")
    page.locator("#game[data-view=walk]").wait_for()
    detour("売店")
    facility("counter")
    assert "お弁当" not in text()
    tap("買い物をする")
    assert all(w in text() for w in ["校章入りシャツ","指定セーター","柔道着","剣道着"])
    assert not any(w in text() for w in ["ランチ","弁当","駄菓子","アイス","お菓子"])
    tap("柔道着",False)
    at_door("売店")
    assert data()["clothes"] == ["judoGi"] and data()["hp"] == 40
    detour("売店")
    facility("counter")
    tap("買い物をする")
    assert page.get_by_role("button",name="柔道着",exact=False).is_disabled()
    tap("指定セーター",False)
    at_door("売店")
    detour("食堂")
    facility("canteen")
    tap("食券を買う")
    assert "J北弁当" in text() and "柔道着" not in text()
    assert "弁当 2/3" in text()
    assert page.get_by_role("button",name="母の二段弁当",exact=False).is_disabled()
    tap("J北弁当",False)
    at_door("食堂")
    assert data()["bento"]==3
    for yard in ["中学棟の中庭","高校棟の中庭"]:
        detour(yard)
        facility("junior" if yard.startswith("中") else "senior")
        tap("自販機で飲む")
        assert "自動販売機" in text() and "弁当" not in text()
        tap("缶のお茶",False)
        tap("廊下へ")
        at_door(yard)
    assert data()["hp"]==70 and data()["treats"]==0
    tap("教室一覧")
    tap("高２")
    tap("高2D組",False)
    page.locator("#game[data-view=corridor]:not([data-guiding]) [data-do=use]").filter(has_text="高2D組").wait_for(timeout=45000)
    tap("高2D組に入る")
    page.locator("#game[data-view=study]").wait_for()
    tap("少林寺拳法部を見学")
    assert "手合わせ" in text()
    tap("教室に戻る")
    tap("廊下へ")
    at_door("高2D組")
    detour("高校棟の中庭")
    facility("senior")
    tap("ＰＣルームへ")
    page.locator("#game[data-guiding][data-stairs]").wait_for()
    facility("computer")
    screen49(False)
    tap("廊下へ")
    at_door("ＰＣルーム")
    tap("ＰＣルームに入る")
    facility("computer")
    assert "49台目" in text()
    screen49(False)
    tap("ハッキング開始")
    # Vertical arrows should go to the same year in the other school.
    for key, grade in [("ArrowDown","高1"),("ArrowRight","高2"),("ArrowUp","中2"),("ArrowLeft","中1")]:
        page.keyboard.press(key)
        assert page.locator("button:focus span").inner_text() == grade
    page.keyboard.press("Enter")
    assert page.locator("[data-lamp][aria-pressed=false]").count() == 3
    tap("一手戻す")
    assert page.locator("[data-lamp][aria-pressed=false]").count() == 0
    tap("高2",False)
    tap("やり直す")
    assert page.locator("[data-lamp][aria-pressed=false]").count() == 0
    tap("中断")
    tap("廊下へ")
    at_door("ＰＣルーム")
    assert "disk" not in data()["owned"]
    page.set_viewport_size({"width":390,"height":844})
    detour("ＰＣルーム")
    facility("computer")
    tap("ハッキング開始")
    tap("ヒント")
    assert "中3" in text()
    for name in ["中3","高1","中1","中2","高1"]:
        tap(name,False)
    assert "定時下校ディスク" in text()
    tap("カバンにしまう")
    at_door("ＰＣルーム")
    assert data()["owned"].count("disk")==1 and data()["stage"]==0
    page.reload()
    tap("続きから")
    at_door("ＰＣルーム")
    detour("ＰＣルーム")
    facility("computer")
    assert "ハッキング開始" not in text()
    screen49(True)
    tap("廊下へ")
    at_door("ＰＣルーム")
    assert data()["owned"].count("disk")==1
    # The album deliberately keeps the room as it appeared before the quest.
    page.reload()
    tap("校内アルバム")
    tap("風景一覧")
    tap("ＰＣルーム")
    screen49(False)
    page.keyboard.press("Escape")
    tap("続きから")
    at_door("ＰＣルーム")
    page.keyboard.press("x")
    facility("computer")
    screen49(True)
    tap("廊下へ")
    at_door("ＰＣルーム")
    # Club membership grants the pupil one move. A teammate can help without
    # replacing it, even when the pupil challenges an unrelated club.
    page.keyboard.press("c")
    clubs = page.locator("dialog[open] .clubs button")
    assert clubs.count() == 16
    assert clubs.evaluate_all("""items =>
        new Set(items.map(b=>b.querySelector('svg').outerHTML)).size===items.length
    """)
    tap("同盟・応援を選ぶ")
    tap("陸上部",False)
    assert data()["ally"]=="陸上部" and data()["membership"]=="home"
    for name,member,skill in [("柔道部","railway","快速通過"),("剣道部","chemistry","泡だらけ"),
                              ("少林寺拳法部","broadcast","下校放送")]:
        page.keyboard.press("c")
        clubs.filter(has_text=skill).tap()
        before = data()
        assert before["membership"]==member and before["ally"]=="陸上部"
        if member=="railway":
            page.reload()
            tap("続きから")
            at_door("ＰＣルーム")
            assert data()==before
        detour(name)
        facility({"柔道部":"judo","剣道部":"kendo","少林寺拳法部":"shorinji"}[name])
        if name=="剣道部":
            assert "剣道部顧問のヒャックマン" in text() and "先輩" in text()
            tap("靴を取りに走る")
            assert "一本、取り消し" in text() and "ヒャックマン" in text()
            tap("もう一本")
            tap("先輩に向き直る")
            assert "残心あり" in text() and "ヒャックマン" in text()
        arrived=data()
        tap("手合わせ")
        tap("稽古開始")
        speech=page.locator("#game[data-view=study][data-combat] #speech")
        speech.wait_for()
        assert not page.locator("dialog[open]").count()
        assert name+"の先輩を倒せ" in page.locator("#location").inner_text()
        speech.tap()
        assert name in text() and "手合わせ" in text()
        tap("戻る")
        tap(skill)
        assert page.locator("#dock [data-do=special]").is_disabled(), "the move is now cooling down"
        assert not page.locator("#dock [data-do=area]").is_disabled()
        page.keyboard.press("Escape")
        tap("戦闘をやり直す")
        tap("入口へ")
        page.locator(f"#game[data-view={arrived['place']}]").wait_for()
        assert not page.locator("dialog[open]").count()
        # Rewind to the entrance of this particular club, including gear.
        assert progress(data())==progress(arrived)
    assert not errors, errors
    assert not outbound, outbound
    print("PASS shops, PC puzzle, 16 clubs, saved membership, independent ally and 3 sparring moves")
    browser.close()
