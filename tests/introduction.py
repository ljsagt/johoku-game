"""Inspect the actual classroom boards and play from admission to the first explicit fight."""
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

        def tap(label, exact=True):
            page.get_by_role("button", name=label, exact=exact).tap()

        def view(name):
            page.locator(f"#game[data-view={name}]").wait_for()

        def check_buttons():
            for w,h in [(320,568),(568,320),(1280,800),(390,844)]:
                page.set_viewport_size({"width":w, "height":h})
                # Measure before a runner can automatically scroll a hidden button into view.
                assert dialog.evaluate("""s => s.clientWidth === s.scrollWidth &&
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
        page.get_by_label("主人公の名前").fill("北野")
        tap("登校する")
        tap("早送り")
        tap("先へ進む")
        view("walk")
        assert not dialog.count()
        tap("中1A組前へ")
        view("corridor")
        assert not dialog.count()
        tap("中1A組に入る")
        view("study")
        story = dialog.inner_text()
        for term in ["1999年４月１日","入学","北野","帰宅部","小川","ラグビー部","仮入部主任",
                     "見学者名簿を取り返す","全員入部","勧誘係","腕章","移動","長押し","威勢","心理戦"]:
            assert term in story, (term,story)
        check_buttons()
        tap("戦い方")
        for term in ["素手","チョーク","弁当","黒板消し","没収"]:
            assert term in dialog.inner_text(), term
        check_buttons()
        tap("事件に戻る")
        tap("廊下に戻る")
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
            tap(label+"に入る")
            view("study")
            assert not dialog.count()
            assert names[label] in page.locator("#detail").inner_text()
            tap("黒板を調べる")
            assert names[label] in dialog.inner_text() and "日直" in dialog.inner_text()
            if label=="中3F組":
                assert "ヨウスケ" in dialog.inner_text()
            tap("教室に戻る")
            tap("廊下へ")

        tap("中1A組前へ")
        tap("中1A組に入る")
        tap("開始する")
        view("fight")

        # A returning student can see an extra preparation button and an active club.
        page.goto(game)
        page.evaluate("""() => {
            localStorage.clear();
            const p=Object.assign(JohokuSchool.fresh(),{name:'トウキョウジョウホク',place:'corridor',
                hall:{label:'中1A組'},weapons:[],club:'judo',ally:'柔道部'});
            localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        page.reload()
        tap("続きから")
        tap("中1A組に入る")
        view("study")
        check_buttons()
        tap("教室で準備")
        assert not dialog.count()
        assert not errors, errors
        page.close()
        browser.close()
        print("PASS",engine,"45 blackboards, duty labels, free movement, optional help and direct fight",flush=True)
