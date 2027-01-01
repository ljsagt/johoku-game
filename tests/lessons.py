"""Calculus waits until 高３. The optional geography duel is visible from day one."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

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
            assert not any(term in page.locator("dialog").inner_text() for term in ("ファインマン","青山大学","ENSTEIN","積分","微分","λ"))
            tap("教室に戻る")

        visit(6)
        page.locator("#game[data-view=physics]").wait_for()
        page.reload()
        page.evaluate("""()=>{
            const connect=AudioNode.prototype.connect;
            // Measure the mix that reaches the speakers, including the fade out.
            window.meters=[];
            AudioNode.prototype.connect=function(dest,...args){
                if(dest===this.context.destination){
                    const meter=this.context.createAnalyser();
                    meters.push(meter);
                    connect.call(this,meter);
                    return connect.call(meter,dest,...args);
                }
                return connect.call(this,dest,...args);
            };
            window.heard=()=>meters.some(m=>{
                const data=new Float32Array(m.fftSize);
                m.getFloatTimeDomainData(data);
                return data.some(v=>Math.abs(v)>.0001);
            });
        }""")
        tap("続きから")
        page.locator("#game[data-view=corridor]").wait_for()
        assert not page.locator("dialog[open]").count(), "a reload should stop outside the classroom"
        tap("高3I組に入る")
        page.locator("#game[data-view=physics]").wait_for()
        dialogue=page.locator("dialog[open]")
        check=dialogue.inner_text()
        assert all(term in check for term in ("高3I組","最初の物理","K光","私立文系","担任","20人")),check
        assert 'ファインマン' not in check
        tap("先生の返事を聞く")
        assert "担任" in dialogue.inner_text() and "物理" in dialogue.inner_text()
        tap("授業を始める")
        boast=dialogue.inner_text()
        assert all(word in boast for word in ("昨日","ファインマン物理学","読んだんだよね","家で"))
        assert "青山大学" not in boast and "ENSTEIN" not in boast
        page.wait_for_function("()=>heard()")
        tap("後ろの席からひと言")
        retort=dialogue.inner_text()
        assert "でも先生、青山大学の物理科ですよね" in retort and "……" in retort
        assert "アインシュタイン" not in retort and "ENSTEIN" not in retort
        page.wait_for_function("()=>!heard()")
        page.wait_for_timeout(600)
        assert not page.evaluate("heard()")
        tap("先生が黒板を向く")
        page.wait_for_function("()=>heard()")
        opening=dialogue.inner_text()
        assert "今日は特別に大学物理を教える" in opening and "数学Ⅲ" not in opening
        assert "ENSTEIN" in opening and "L君「先生、Iが抜けています」" in opening
        assert "λ" not in opening and "アキ〇" not in opening
        tap("先生の手元を見る")
        pause=dialogue.inner_text()
        assert "EINSTEIN" in pause and "えー、なんだっけ" in pause and "λ" not in pause
        tap("前の席を見る")
        answer=dialogue.inner_text()
        assert "T村君「先生、そこはλです」" in answer and "−λT" in answer and "アキ〇" not in answer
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
        for final in (False,True):
            if final:
                tap("最後の板書を見る")
                assert "ハッタリ dt ＝ アキ〇" in dialogue.inner_text()
                assert page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1')).stage")==0
            for w,h in [(390,844),(320,568),(480,320),(568,320),(844,390),(1024,581),(1280,800)]:
                page.set_viewport_size({"width":w,"height":h})
                page.wait_for_timeout(230)
                # The new top panel leaves the board directly below it. Its formula, portrait
                # and progression button must still be visible without preview mode or scrolling.
                assert page.evaluate("""() => {
                    const s = document.querySelector('dialog[open]');
                    const box=s.getBoundingClientRect(),field=document.querySelector('#field').getBoundingClientRect();
                    const button = s.querySelector('.primary').getBoundingClientRect();
                    return button.bottom <= box.bottom && s.scrollWidth===s.clientWidth
                        && box.top<innerHeight*.16 && s.querySelector('.sheetText').getBoundingClientRect().top<innerHeight*.5
                        && parseFloat(getComputedStyle(s.querySelector('.sheetText')).fontSize)>=15
                        && box.bottom < field.top+field.height*.09 && field.top+.38*field.height+5<innerHeight
                        && [...s.querySelectorAll('[role=math]')].every(line=>line.scrollWidth===line.clientWidth);
                }"""), (w,h,final)
                tap("背景を見る")
                tap("会話に戻る")
        tap("授業を終える")
        page.locator("#game[data-view=study] #location").filter(has_text="高3I組").wait_for()
        assert not page.locator("dialog[open]").count()
        # A second fight in the room must still leave time to talk after the lecture.
        tap("クラスメイト")
        tap("T村")
        assert "フィギュアスケート" in dialogue.inner_text()
        tap("教室に戻る")
        page.locator("#dock [data-do=guide]").tap()
        page.locator("#game[data-combat] #words").filter(has_text="ハッタリ先生").wait_for()
        page.keyboard.press("q")
        page.locator("#game[data-view=corridor]").wait_for()
        page.reload()
        tap("続きから")
        page.locator("#game[data-view=corridor] #location").filter(has_text="高3I組").wait_for()
        assert not page.locator("dialog[open]").count()
        assert page.evaluate("""() => {
            const p=JSON.parse(localStorage.getItem('johoku.rokunen.v1'));
            return p.won===9 && JohokuSchool.nextStage(p).exam==='physics'
                && JohokuSchool.stages[5].slice(p.stage).map(s=>s.kind).join(',')==='exam,exam,turf';
        }""")
        # The first-year practice is optional. The required demonstration is in 高２.
        page.set_viewport_size({"width":390,"height":844})
        observe(page)
        page.evaluate("""()=>{
          const p=Object.assign(JohokuSchool.fresh(),{name:'北野',place:'corridor',hall:{label:'中1C組'}});
          localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        page.reload()
        page.evaluate("""()=>{
            const draw=JohokuPeople.draw;
            window.portraits=[];
            const image=CanvasRenderingContext2D.prototype.drawImage;
            CanvasRenderingContext2D.prototype.drawImage=function(art,...args){
                if(art.id==='geographyArt')portraits.push(this.canvas.id);
                return image.call(this,art,...args);
            };
            JohokuPeople.draw=(g,x,y,a)=>{
                if(a.kind==='cartographer'){
                    if(g.canvas===field){
                        const m=g.getTransform(),p=m.transformPoint({x,y});
                        window.aisleMargin=Math.min(p.x,field.width-p.x)/Math.hypot(m.a,m.b);
                    }
                }
                return draw(g,x,y,a);
            };
        }""")
        tap("続きから")
        tap("中1C組に入る")
        page.locator("#game[data-view=study]:not([data-combat])").wait_for()
        tap("社会科の模擬戦")
        page.locator("#game[data-view=study][data-combat]").wait_for()
        assert all(s in page.locator("#words").inner_text() for s in ("RX-78-2","ガンダム"))
        page.locator("#speech").tap()
        assert all(w in page.locator("dialog[open]").inner_text() for w in ("ビームライフル","ビームサーベル","経線"))
        tap("戻る")
        assert page.evaluate("portraits.includes('speaker')&&portraits.includes('actor')"), "the HUD and notes must show the same teacher portrait"
        page.wait_for_function("()=>frame3D.people.some(p=>p.kind==='cartographer')")
        assert page.evaluate("""()=>{
            const boss=frame3D.state.fight.frame.people.find(p=>p.chief).actor;
            const [x,y]=frame3D.screen(boss,2.11);
            return x>40&&x<innerWidth-40&&y>mission.getBoundingClientRect().bottom;
        }"""), "the teacher must appear on the phone before the first shot"
        tap("メニュー")
        tap("軽量表示にする")
        page.wait_for_function("()=>window.aisleMargin!=null")
        assert page.evaluate("aisleMargin")>45, "2D must show the same opponent in portrait"
        page.locator("#location").filter(has_text="ガンダムを倒せ").wait_for()
        assert page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1')).stage") == 0
        assert not errors, errors
        print(engine, "PASS six grades, no early calculus, optional geography sparring and classroom reload")
        browser.close()
