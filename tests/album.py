"""Offline album controls must never create or overwrite a campaign save."""
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as playwright:
    browser = playwright.webkit.launch()
    page = browser.new_page(viewport={"width": 820, "height": 1180},
                            has_touch=True, is_mobile=True, locale="ja-JP")
    page.set_default_timeout(3000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(game)

    def tap(label):
        page.get_by_role("button", name=label, exact=True).tap()

    def location(name):
        expect(page.locator("#location")).to_have_text(name,use_inner_text=True)

    def save():
        return page.evaluate("localStorage.getItem('johoku.rokunen.v1')")

    def covered():
        return page.evaluate("""() => {
            const c = document.querySelector('#field');
            const pixels = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            for (let k = 3; k < pixels.length; k += 4093*4)
                if (pixels[k] < 255) return false;
            return pixels.at(-1) === 255;
        }""")

    tap("校内アルバム")
    location("校内全景")
    # The staff page dates the class in the Japanese calendar.
    page.evaluate("""() => {
        const paint = CanvasRenderingContext2D.prototype.fillText;
        const portrait = CanvasRenderingContext2D.prototype.drawImage;
        window.facultyPictures = new Set();
        window.facultyNames = new Set();
        window.nameWidths = {};
        CanvasRenderingContext2D.prototype.drawImage = function(image,...args){
            if (this.canvas.id==='field' && image.id) facultyPictures.add(image.id);
            return portrait.call(this,image,...args);
        };
        CanvasRenderingContext2D.prototype.fillText = function(text, ...args) {
            if (text.includes('帰宅部の卒業アルバム')) window.albumCaption = text;
            if (this.canvas.id==='field') {
                facultyNames.add(text);
                if (['チョウサ先生','マガラ先生','ハッタリ先生','柔道部顧問'].includes(text))
                    nameWidths[text]=Math.min(this.measureText(text).width,args[2]??Infinity);
            }
            if (String(text).includes('点Ｐ')) window.mathCaption = true;
            return paint.call(this, text, ...args);
        };
    }""")
    tap("前へ")
    location("先生たち")
    caption = page.evaluate("window.albumCaption")
    assert "平成十一年四月一日" in caption and "平成十六年三月" in caption, caption
    assert page.evaluate("window.mathCaption"), "the album should identify Jami by his maths lesson"
    assert page.evaluate("""['ジャミ','倉本先生','柔道部顧問','肉','ハッタリ先生','二宮先生'].every(n=>facultyNames.has(n))"""), "the teachers get separate entries"
    assert page.evaluate("facultyPictures.has('kuramotoArt') && facultyPictures.has('judoCoachArt')"), "show the new portraits large, even before starting a save"
    assert covered()
    page.locator("#field").tap()
    assert "ドラッグ" in page.locator("#hint").inner_text()
    page.locator("#field").tap()
    tap("前へ")
    location("先生たちの得意技")
    assert page.evaluate("""['大塚先生','マガラ先生','ムチオ先生','チョウサ先生','サザエ','ハルオ'].every(n=>facultyNames.has(n))""")
    assert page.evaluate("facultyPictures.has('instructorsArt') && facultyPictures.has('sazaeArt') && facultyPictures.has('otsukaArt') && facultyPictures.has('magaraArt') && !facultyNames.has('近藤先生') && facultyPictures.has('mentorArt') && !facultyPictures.has('negamiArt') && !facultyNames.has('根上先生') && facultyPictures.has('haruoArt')")
    # Portrait frames end 67 px left of the name centre. Leave 5 px clearance.
    assert page.evaluate("Object.keys(nameWidths).length===4 && Object.values(nameWidths).every(w=>w<=124)"),page.evaluate('nameWidths')
    assert covered()
    tap("全景図")
    location("校内全景")
    # The left building is the junior school on the same plan used for walking.
    rect = page.locator("#field").bounding_box()
    page.touchscreen.tap(rect["x"] + rect["width"] * 80 / 448,
                         rect["y"] + rect["height"] * (310 * 4 - 164) / 2181)
    location("中学棟の中庭")
    page.locator("#field").tap()
    location("中学棟の中庭")
    expect(page.locator("#hint")).to_contain_text("ドラッグ")
    page.set_viewport_size({"width": 390, "height": 844})
    rect = page.locator("#field").bounding_box()
    page.mouse.move(rect["x"]+15,rect["y"]+15)
    page.mouse.down()
    page.mouse.move(rect["x"]+rect["width"]-8,rect["y"]+rect["height"]-8,steps=6)
    page.mouse.up()
    assert "ドラッグ" in page.locator("#hint").inner_text(), "a pan should not page through the album"
    assert covered(), "the corner of a panned picture should fill the canvas"
    page.locator("#field").tap()
    location("中学棟の中庭")
    assert "ドラッグ" not in page.locator("#hint").inner_text()
    rect = page.locator("#field").bounding_box()
    page.touchscreen.tap(rect["x"]+rect["width"]-4,rect["y"]+rect["height"]-4)
    page.set_viewport_size({"width": 844, "height": 390})
    assert page.locator("#field").evaluate("c=>new Promise(ok=>requestAnimationFrame(()=>ok(c.clientWidth>390)))")
    assert covered(), "rotating after magnifying an edge must not reveal a blank border"
    assert page.locator("#game").get_attribute("data-zoom") is not None
    tap("風景一覧")
    tap("柔道場")
    location("柔道場")
    assert page.locator("#game").get_attribute("data-zoom") is None
    page.keyboard.press("ArrowRight")
    location("剣道場")
    tap("前へ")
    location("柔道場")
    tap("全景図")
    location("校内全景")
    tap("タイトルへ")
    assert save() is None
    page.evaluate("""() => {
        const pupil = JohokuSchool.fresh();
        Object.assign(pupil, { name: '帰宅太郎', year: 5, place: 'campus', stage: 1,
            curriculum:4, entries:[[],[],[],[],['car'],[]] });
        localStorage.setItem('johoku.rokunen.v1', JSON.stringify(pupil));
    }""")
    page.reload()
    initial = save()
    tap("校内アルバム")
    visited = set()
    for _ in range(25):
        title = page.locator("#location").inner_text()
        assert title not in visited
        visited.add(title)
        assert covered(), title
        tap("次へ")
    location("校内全景")
    assert {"先生たち","先生たちの得意技", "文実の夏", "J北祭の朝", "物理の授業", "理科の授業", "英語の授業", "ＰＣルーム", "少林寺拳法部", "売店", "弓道場"} <= visited
    page.evaluate("window.dispatchEvent(new Event('pagehide'))")
    page.keyboard.press("Escape")
    assert save() == initial, "browsing the album must leave even a legacy map save untouched"
    tap("続きから")
    page.locator("#game[data-view=walk]").wait_for()
    location("正門")
    assert "高2C組" in page.locator("#detail").inner_text(), "a former clue hunt now points to the next teacher"
    assert page.evaluate("JohokuSchool.nextStage(JSON.parse(localStorage.getItem(JohokuSaves.key))).exam==='geography'")
    assert not page.locator("dialog[open]").count()
    assert not errors, errors
    print(f"PASS {len(visited)} views, aerial hit, zoom, pan, rotation, index, arrows and unchanged save")
    browser.close()
