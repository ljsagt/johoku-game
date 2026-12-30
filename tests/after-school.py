"""The map has separate school shops, independent sparring and an offline PC quest."""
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

    def campus():
        page.locator("#game[data-view=campus]").wait_for()

    def map_from_door(label):
        # Shops now let us out at the facility, not at a map screen.
        arrived=page.locator("#game[data-view=corridor]:not([data-guiding]):not([data-stairs])")
        arrived.locator("#location").filter(has_text=label).wait_for(state="attached")
        tap("校内図")
        campus()

    def facility(kind):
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

    def hit(x,y):
        rect = page.locator("#field").bounding_box()
        page.touchscreen.tap(rect["x"]+rect["width"]*x/960,rect["y"]+rect["height"]*y/600)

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
        Object.assign(pupil, {name: '部員', place: 'campus', tidy: true, hp: 40, year: 5, money: 1200,
            memories:['chemistry','rugby','omura']});
        localStorage.setItem('johoku.rokunen.v1', JSON.stringify(pupil));
    }""")
    page.reload()
    tap("続きから")
    campus()
    hit(248,300)
    facility("counter")
    assert "お弁当" not in text()
    tap("買い物をする")
    assert all(w in text() for w in ["校章入りシャツ","指定セーター","柔道着","剣道着"])
    assert not any(w in text() for w in ["ランチ","弁当","駄菓子","アイス","お菓子"])
    tap("柔道着",False)
    map_from_door("売店")
    assert data()["clothes"] == ["judoGi"] and data()["hp"] == 40
    tap("寄り道")
    tap("売店",False)
    facility("counter")
    tap("買い物をする")
    assert page.get_by_role("button",name="柔道着",exact=False).is_disabled()
    tap("指定セーター",False)
    map_from_door("売店")
    tap("寄り道")
    tap("食堂",False)
    facility("canteen")
    tap("食券を買う")
    assert "城北弁当" in text() and "柔道着" not in text()
    tap("城北弁当",False)
    map_from_door("食堂")
    assert data()["bento"]==4
    for yard in ["中学棟の中庭","高校棟の中庭"]:
        tap("寄り道")
        tap(yard,False)
        facility("junior" if yard.startswith("中") else "senior")
        tap("自販機で飲む")
        assert "自動販売機" in text() and "弁当" not in text()
        tap("缶のお茶",False)
        tap("廊下へ")
        map_from_door(yard)
    assert data()["hp"]==70 and data()["treats"]==0
    hit(516,309)
    page.locator("#game[data-view=corridor]:not([data-guiding]) [data-do=use]").filter(has_text="高2D組").wait_for(timeout=45000)
    tap("高2D組に入る")
    page.locator("#game[data-view=study]").wait_for()
    tap("少林寺拳法部を見学")
    assert "手合わせ" in text()
    tap("教室に戻る")
    tap("廊下へ")
    tap("校内図")
    tap("寄り道")
    tap("高校棟の中庭",False)
    facility("senior")
    tap("ＰＣルームへ")
    page.locator("#game[data-guiding][data-stairs]").wait_for()
    facility("computer")
    screen49(False)
    tap("廊下へ")
    map_from_door("ＰＣルーム")
    hit(885,43)
    hit(756,495)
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
    map_from_door("ＰＣルーム")
    assert "disk" not in data()["owned"]
    page.set_viewport_size({"width":390,"height":844})
    tap("寄り道")
    tap("ＰＣルーム",False)
    facility("computer")
    tap("ハッキング開始")
    tap("ヒント")
    assert "中3" in text()
    for name in ["中3","高1","中1","中2","高1"]:
        tap(name,False)
    assert "定時下校ディスク" in text()
    tap("カバンにしまう")
    map_from_door("ＰＣルーム")
    assert data()["owned"].count("disk")==1 and data()["stage"]==0
    page.reload()
    tap("続きから")
    tap("寄り道")
    tap("ＰＣルーム",False)
    facility("computer")
    assert "ハッキング開始" not in text()
    screen49(True)
    tap("廊下へ")
    map_from_door("ＰＣルーム")
    assert data()["owned"].count("disk")==1
    # The album deliberately keeps the room as it appeared before the quest.
    page.reload()
    tap("校内アルバム")
    tap("風景一覧")
    tap("ＰＣルーム")
    screen49(False)
    page.keyboard.press("Escape")
    tap("続きから")
    campus()
    page.keyboard.press("x")
    facility("computer")
    screen49(True)
    tap("廊下へ")
    map_from_door("ＰＣルーム")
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
        tap("部活")
        clubs.filter(has_text=skill).tap()
        before = data()
        assert before["membership"]==member and before["ally"]=="陸上部"
        if member=="railway":
            page.reload()
            tap("続きから")
            campus()
            assert data()==before
        tap("寄り道")
        tap(name,False)
        facility({"柔道部":"judo","剣道部":"kendo","少林寺拳法部":"shorinji"}[name])
        tap("手合わせ")
        tap("稽古開始")
        speech=page.locator("#game[data-view=study][data-combat] #speech")
        speech.wait_for()
        assert not page.locator("dialog[open]").count()
        assert name in page.locator("#location").inner_text()
        assert "弁護士" not in page.locator("#dock").inner_text()
        speech.tap()
        assert name in text() and "手合わせ" in text()
        tap("戻る")
        tap(skill)
        assert page.locator("#dock [data-do=special]").is_disabled(), "the move is now cooling down"
        assert not page.locator("#dock [data-do=area]").is_disabled()
        page.keyboard.press("Escape")
        tap("戦闘をやり直す")
        tap("入口へ")
        page.locator("#game[data-view=walk], #game[data-view=corridor]").wait_for()
        tap("校内図")
        campus()
        # The trip changes the doorway and outside coordinates. Rewinding
        # the sparring match must preserve everything else, including gear.
        assert progress(data())==progress(before)
    assert not errors, errors
    assert not outbound, outbound
    print("PASS shops, PC puzzle, 16 clubs, saved membership, independent ally and 3 sparring moves")
    browser.close()
