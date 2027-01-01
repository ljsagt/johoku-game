"""Inspect every classroom board and play from admission to an in-class victory."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width":390, "height":844}, has_touch=True, locale="ja-JP")
        page.set_default_timeout(15000)
        page.add_init_script("Math.random = () => .53")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(game)
        dialog = page.locator("dialog[open]")
        combat = page.locator("#game[data-view=study][data-combat]")
        speech = page.locator("#speech[data-do=story]")

        def tap(label, exact=True):
            page.get_by_role("button", name=label, exact=exact).tap()

        def view(name):
            page.locator(f"#game[data-view={name}]").wait_for()

        def at_door(label):
            # A trip between wings crosses more than one corridor and stairway.
            hall = page.locator("#game[data-view=corridor]:not([data-guiding]):not([data-stairs])")
            hall.get_by_role("button", name=label+"に入る", exact=True).wait_for(timeout=60000)
            assert label in page.locator("#location").inner_text()

        def guide():
            button = page.locator("#dock [data-do=guide]")
            assert "中1A組" in button.get_attribute("aria-label")
            button.tap()
            at_door("中1A組")

        def check_buttons():
            for w,h in [(320,568),(568,320),(1280,800),(390,844)]:
                page.set_viewport_size({"width":w, "height":h})
                # Measure before a runner can automatically scroll a hidden button into view.
                assert dialog.evaluate("""s => s.clientWidth === s.scrollWidth &&
                    s.querySelector('.sheetText').scrollWidth<=s.querySelector('.sheetText').clientWidth &&
                    [...s.querySelectorAll('.choices button')].every(b => {
                        const r=b.getBoundingClientRect();
                        return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
                    })"""), (w,h,dialog.inner_text())

        # Verify the two glyphs actually painted on the board, including rooms on shared floors.
        names = page.evaluate("""() => {
            const context=document.createElement('canvas').getContext('2d');
            const proto=CanvasRenderingContext2D.prototype, fill=proto.fillText;
            let letters='';
            const names={};
            proto.fillText=function(text,...args){
                letters+=text;
                return fill.call(this,text,...args);
            };
            try {
                for(const {year,label} of JohokuCampus.classrooms){
                    letters='';
                    JohokuRooms.draw(context,'classroom',{year,label});
                    const duty=JohokuHall.duty(label);
                    if(!letters.includes(duty)||letters.includes('オカ'))throw Error(label+' '+letters);
                    names[label]=duty;
                }
            } finally {proto.fillText=fill}
            return names;
        }""")
        assert len(set(names.values())) == 45
        tap("新規ゲーム")
        assert "1999年４月１日" in dialog.inner_text() and "入学" in dialog.inner_text()
        page.get_by_label("主人公の名前").fill("北野")
        tap("登校する")
        tap("早送り")
        tap("先へ進む")
        view("walk")
        assert not dialog.count()
        guide()
        assert not dialog.count()
        tap("中1A組に入る")
        combat.wait_for()
        assert not dialog.count(), "entering the room should not interrupt play"
        chapter = page.locator("#chapter").inner_text()
        assert "中1A組" in chapter and "帰宅部" in chapter
        assert "二宮先生の見学者名簿" in page.locator("#location").inner_text()
        for term in ("隣の席の小川", "ラグビー部", "二宮先生", "全員入部", "名簿を取り返そう", "作戦"):
            assert term in speech.inner_text(), term
        speech.tap()
        story = dialog.inner_text()
        for term in ["入試","北野","部活","小川","ラグビー部","ニノキン","二宮先生の見学者名簿",
                     "全員入部","移動","長押し","範囲技","所属技","予告なし","横にかわす","没収"]:
            assert term in story, (term,story)
        assert "黒板消しアタック" in story and "脇の匂い" in story
        check_buttons()
        tap("戻る")
        page.keyboard.press("Escape")
        tap("遊び方")
        guide_text = dialog.inner_text()
        for term in ["素手","チョーク","弁当は最大3個","黒板消しなどの近接武器","没収","相手を倒せば勝利","範囲技","所属技"]:
            assert term in guide_text, term
        for term in ("パチンコ","腕章","口答え","弁護士","黒板消しをセット","威勢を削れ"):
            assert term not in story+guide_text, term
        check_buttons()
        tap("先生の技一覧")
        assert dialog.get_by_role("row").count()==16  # 15 opponents and one header
        for instructor,near,far in [("マガラ先生","痛くも痒くもない格闘","論理破綻している理詰め"),("ヨーサン先生","プラスα","アンケート")]:
            row=dialog.get_by_role("row").filter(has_text=instructor).inner_text()
            assert near in row and far in row,row
        assert "近距離" in dialog.inner_text() and "遠距離" in dialog.inner_text()
        assert "予告なし" in dialog.inner_text() and "点呼タックル" in dialog.inner_text()
        assert all(term in dialog.inner_text() for term in ("高３の変身後","三連パス","連帯責任"))
        assert dialog.evaluate("""s=>[...s.querySelectorAll('tbody tr')].every((row,i)=>{
            const [id,m]=Object.entries(JohokuCombat.teacherMoves)[i];
            return row.cells[0].innerText===JohokuSchool.teachers[id] &&
              row.cells[1].innerText===m.near && row.cells[2].innerText===m.far;
        })""")
        check_buttons()
        tap("しおりへ戻る")
        tap("メニューへ")
        tap("廊下へ戻る")
        view("corridor")
        assert not dialog.count()

        for label in ["中1B組","中3F組"]:
            tap("教室一覧")
            if label=="中3F組":
                page.set_viewport_size({"width":320,"height":568})
                tap("高１")
                assert dialog.evaluate("""s => [...s.querySelectorAll('.keyGrid button small')].every(note =>
                    note.getBoundingClientRect().bottom <= note.closest('button').getBoundingClientRect().bottom)""")
                tap("中３")
                assert "対決" in dialog.inner_text()
            choice=dialog.get_by_role("button", name=label,exact=False)
            assert names[label] in choice.inner_text()
            choice.tap()
            at_door(label)
            tap(label+"に入る")
            view("study")
            assert not combat.count() and not dialog.count()
            assert names[label] in page.locator("#detail").inner_text()
            tap("黒板を調べる")
            assert names[label] in dialog.inner_text() and "日直" in dialog.inner_text()
            if label=="中3F組":
                assert "ヨウスケ" in dialog.inner_text()
            tap("教室に戻る")
            tap("廊下へ")
            at_door(label)

        guide()
        tap("中1A組に入る")
        combat.wait_for()
        assert not dialog.count()
        # Ignore the optional instructions. Combat ends on the same classroom floor.
        page.keyboard.down("Space")
        try:
            page.locator("#location").filter(has_text="二宮先生を倒せ").wait_for()
            page.locator("#game[data-view=study]:not([data-combat])").wait_for(timeout=48000)
        finally:
            page.keyboard.up("Space")
        assert not dialog.count() and "中1A組" in page.locator("#location").inner_text()
        assert "顛末" in speech.inner_text() and "小川" in speech.inner_text()
        speech.tap()
        for term in ("帰宅部","獲得","続きを見る"):
            assert term in dialog.inner_text(), term

        # Even an unarmed returning member gets their club skill immediately.
        page.goto(game)
        page.evaluate("""() => {
            localStorage.clear();
            const p=Object.assign(JohokuSchool.fresh(),{name:'トウキョウジョウホク',place:'corridor',
                hall:{label:'中1A組'},weapons:[],club:'judo',ally:'柔道部',membership:'judo'});
            localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        page.reload()
        tap("続きから")
        tap("中1A組に入る")
        combat.wait_for()
        assert not dialog.count() and page.locator("[data-do=w0].active").count()
        assert page.locator("[data-do=special]").get_attribute("aria-label") == "一本背負い"
        speech.tap()
        check_buttons()
        tap("戻る")
        page.keyboard.press("q")
        view("corridor")
        assert not dialog.count()
        assert not errors, errors
        page.close()
        browser.close()
        print("PASS",engine,"45 blackboards, duty labels, free movement, optional briefing and in-class victory",flush=True)
