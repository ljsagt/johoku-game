"""The classroom door is open in earlier years. Calculus is reserved for seniors."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width":390,"height":844},has_touch=True,locale="ja-JP")
        page.set_default_timeout(8000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(game)

        def tap(name):
            page.get_by_role("button",name=name,exact=True).tap()

        def visit(year):
            page.evaluate("""year => {
                const p = JohokuSchool.fresh();
                Object.assign(p,{name:'北野',year,tidy:true,phone:'hidden',place:'corridor',
                    hall:{label:'高3I組'},won:year===6?9:0});
                localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
            }""",year)
            page.reload()
            tap("続きから")
            tap("高3I組に入る")

        for year in range(1,6):
            visit(year)
            page.locator("#game[data-view=study]").wait_for()
            assert not page.locator("dialog[open]").count(), year
            tap("黒板を調べる")
            assert not any(term in page.locator("dialog").inner_text() for term in ("ENSTEIN","積分","微分","λ"))
            tap("教室に戻る")

        visit(6)
        page.locator("#game[data-view=physics]").wait_for()
        page.reload()
        tap("続きから")
        page.locator("#game[data-view=corridor]").wait_for()
        assert not page.locator("dialog[open]").count(), "a reload should stop outside the classroom"
        tap("高3I組に入る")
        page.locator("#game[data-view=physics]").wait_for()
        # The lecturer stands behind the front row. Both pupils in front of
        # the raised desk must keep their dark hair in all three lessons.
        assert page.evaluate("""async()=>{
            const plate=document.querySelector('#lessonArt');
            await plate.decode();
            const c=document.createElement('canvas');
            c.width=960;c.height=600;
            const g=c.getContext('2d',{willReadFrequently:true});
            const hair=x=>{
                const px=g.getImageData(x-6,246,12,11).data;
                let sum=0;
                for(let i=0;i<px.length;i+=4)sum+=px[i];
                return sum/(px.length/4);
            };
            g.drawImage(plate,0,0,960,600);
            const xs=[542,678],before=xs.map(hair);
            return ['science','english','physics'].every(kind=>{
                JohokuScenery.draw(g,kind,0);
                return xs.every((x,i)=>Math.abs(hair(x)-before[i])<9);
            });
        }"""), "the lecturer's desk covers a pupil in the new six-seat front row"
        for w,h in [(390,844),(320,568),(844,390),(1280,800)]:
            page.set_viewport_size({"width":w,"height":h})
            page.wait_for_timeout(230)
            # Measure before tapping. A test runner can scroll a clipped button into view.
            assert page.evaluate("""() => {
                const s = document.querySelector('dialog[open]');
                const button = s.querySelector('.primary').getBoundingClientRect();
                return button.bottom <= s.getBoundingClientRect().bottom && s.scrollWidth===s.clientWidth
                    && [...s.querySelectorAll('[role=math]')].every(line=>line.scrollWidth===line.clientWidth);
            }"""), (w,h)
            tap("背景を見る")
            tap("会話に戻る")
        tap("授業を終える")
        page.locator("#game[data-view=study] #location").filter(has_text="高3I組").wait_for()
        assert not page.locator("dialog[open]").count()
        page.reload()
        tap("続きから")
        page.locator("#game[data-view=corridor] #location").filter(has_text="高3I組").wait_for()
        assert not page.locator("dialog[open]").count()
        assert page.evaluate("""() => {
            const p=JSON.parse(localStorage.getItem('johoku.rokunen.v1'));
            return p.won===9 && JohokuSchool.nextStage(p).kind==='rounds'
                && JohokuSchool.stages[5].slice(p.stage).map(s=>s.kind).join(',')==='rounds,errand,turf';
        }""")
        # The globe suit is an opt-in challenge, never a required first-year lesson.
        page.evaluate("""()=>{
          const p=Object.assign(JohokuSchool.fresh(),{name:'北野',place:'corridor',hall:{label:'中1C組'}});
          localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        page.reload()
        tap("続きから")
        tap("中1C組に入る")
        page.locator("#game[data-view=study]:not([data-combat])").wait_for()
        tap("社会科の模擬戦")
        page.locator("#game[data-view=study][data-combat]").wait_for()
        assert "ガンダム" in page.locator("#words").inner_text()
        page.locator("#speech").tap()
        assert all(w in page.locator("dialog[open]").inner_text() for w in ("ビームライフル","ビームサーベル","経線"))
        tap("戻る")
        assert "口答え" not in page.locator("#dock").inner_text()
        assert page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1')).stage") == 0
        assert not errors, errors
        print(engine, "PASS six grades, no early calculus, optional geography sparring and classroom reload")
        browser.close()
