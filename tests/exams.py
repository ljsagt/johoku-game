"""Every teacher's practical is mandatory. They teach in the actual room and retry without confiscation."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

url = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
key = "johoku.rokunen.v1"
with sync_playwright() as pw:
    engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
    browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
    page = browser.new_page(viewport={"width":1024,"height":720}, locale="ja-JP")
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    observe(page)
    page.goto(url)

    def stored():
        return page.evaluate("key=>JSON.parse(localStorage.getItem(key))", key)

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def resume():
        page.reload()
        button("続きから").click()

    def enter():
        button(room + "に入る").click()
        page.locator("#game[data-view=study][data-combat]").wait_for()
        # Poll the rendered frame directly. A delayed string eval on the next frame is blocked by the release CSP.
        assert page.evaluate("""async teacher=>{
            const deadline=performance.now()+10000;
            while(performance.now()<deadline){
                if(frame3D.state?.fight?.frame.leader===teacher)return true;
                await new Promise(requestAnimationFrame);
            }
            return false;
        }""",teacher),(room,teacher,'teacher did not reach the rendered frame')
        if year==1 and page.evaluate("frame3D.scene.active"):
            # On entry the teacher's head and the hero's feet must both be on the playfield.
            for w,h in [(390,844),(568,320),(1000,680)]:
                page.set_viewport_size({"width":w,"height":h})
                page.wait_for_timeout(550)
                assert page.evaluate("""()=>{
                    const f=frame3D.state.fight, boss=f.frame.people.find(a=>a.chief).actor;
                    const [tx,ty]=frame3D.screen(boss,2.11), [x,y]=frame3D.screen(f.player);
                    return tx>40&&tx<innerWidth-40&&ty>mission.getBoundingClientRect().bottom+16&&
                      document.elementFromPoint(x,y)?.id==='field';
                }"""),(w,h,"both sides should be visible before the first attack")
            page.set_viewport_size({"width":1024,"height":720})
        opening=page.locator("#words").text_content()
        assert teacher in opening
        if room=="中1B組":
            assert "ハンドボール部" in opening and "イギリス" not in opening
        if room=="中1D組":
            assert "イギリス最高" in opening
        assert page.evaluate("frame3D.state.fight.frame.leader") == teacher
        assert page.evaluate("frame3D.state.fight.frame.people.length") == 2
        assert not page.locator("#dock [data-do=object], #dock [data-do=law], #dock [data-do=door]").count()
        page.locator("#speech").click()
        notes=page.locator("dialog[open]").inner_text()
        assert hint in notes
        assert "授業の手合わせ" in notes
        if teacher=="ヨーサン先生":
            assert "あなたはクラスの害虫です" in opening
            assert "プラスα" in notes and "アンケート" in notes
        button("戻る").click()

    for year,stage,room,teacher,hint in [
        (1,1,"中1B組","ムチオ先生","ループシュート"),
        (1,2,"中1D組","サザエ","だからダメなんだよ"),
        (2,2,"剣道場","ヒャックマン","踏み込み面"),
        (3,1,"中3A組","ジャミ","恫喝暴行"),
        (4,1,"美術室","ザビエル","金色の縁"),
        (5,2,"高2C組","ガンダム","ビームサーベル"),
        (6,1,"高3I組","ハッタリ先生","λ減衰波"),
        (6,2,"高3I組","ヨーサン先生","アンケート")
    ]:
        page.evaluate("""([year,stage,room,key])=>{
          const p=Object.assign(JohokuSchool.fresh(),{name:'小林',year,stage,tidy:true,phone:'hidden',
            memories:['english','art'],hp:year===4?1:100,bento:year===1?2:3,place:'corridor',hall:{label:room}});
          if(year===2)Object.assign(p,{place:'walk',outside:{x:75,y:96}});
          localStorage.setItem(key,JSON.stringify(p));
        }""",[year,stage,room,key])
        resume()
        enter()
        if year==4:
            before=stored()
            page.keyboard.press("1")
            page.keyboard.press("Space")
            button("もう一度挑む").wait_for(timeout=30000)
            assert stored()["stage"] == stage
            assert stored()["weapons"] == before["weapons"] and stored()["bad"] == 0
            button("もう一度挑む").click()
            page.locator("#game[data-combat]").wait_for()
        page.keyboard.press("q")
        page.locator("#game:not([data-combat])").wait_for()
        assert stored()["stage"] == stage and not stored()["bag"]
        resume()
        enter()
        before=stored()
        if year==4:
            # The deliberate loss restored one HP. Eat before closing in.
            page.keyboard.press("4")
            page.keyboard.press("4")
        page.keyboard.press("0")
        page.keyboard.down("Space")
        try:
            page.locator("#location").filter(has_text=teacher+"を倒せ").wait_for()
            for _ in range(100):
                state=page.evaluate("""()=>game.hasAttribute('data-combat') ? [
                    +health.textContent.split(' ')[1],
                    !!dock.querySelector('[data-do=area]:enabled'),
                    !!dock.querySelector('[data-do=special]:enabled')
                ] : null""")
                if not state:
                    break
                hp,area,special=state
                if hp <= 60:
                    page.keyboard.press("4")
                if area:
                    page.keyboard.press("2")
                if special:
                    page.keyboard.press("5")
                page.wait_for_timeout(300)
            else:
                raise AssertionError((teacher,state,errors))
        finally:
            page.keyboard.up("Space")
        assert not page.locator("dialog[open]").count(), teacher
        assert stored()["stage"] == stage+1
        assert stored()["bento"] == min(3,before["bento"]+1), "restore practice supplies before awarding lunch"
        # The physics demonstration carries the last year’s training bonus.
        assert stored()["hp"] == stored()["maxHp"] == before["maxHp"] + (5 if teacher=="ハッタリ先生" else 0)
        assert not stored()["bag"]
        assert page.locator("#more").text_content() == "顛末"
        victory=page.locator("#words").text_content()
        page.locator("#speech").click()
        reward="弁当は満杯" if before["bento"]==3 else "弁当＋１"
        assert reward in page.locator("dialog[open]").inner_text()
        if room=="中1B組":
            for text in (victory,page.locator("dialog[open]").inner_text()):
                assert "ムチオ先生" in text and "イギリス" not in text and "ラグビー" not in text
        button("戻る").click()
        if year==5:
            assert "高2I組" in page.locator("#dock").inner_text()
            assert "高2I組" in page.locator("#words").inner_text(), "the geography teacher must send the player to Japanese before the car"
        resume()
        assert stored()["stage"] == stage+1
        assert not errors, errors
        print(engine,year,room,teacher,"PASS")
    # A loss on the pitch must not turn the soccer coach into the kendo instructor.
    page.evaluate("""key=>{
        const p=Object.assign(JohokuSchool.fresh(),{name:'小林',year:3,stage:2,hp:1,
            place:'walk',outside:{x:291,y:154},phone:'hidden'});
        localStorage.setItem(key,JSON.stringify(p));
    }""",key)
    resume()
    page.evaluate("""()=>{
        const paint=JohokuPeople.draw;
        JohokuPeople.draw=(g,x,y,look)=>{
            if(game.dataset.view==='bow'&&look.kind==='teacher')field.dataset.bowCoach=look.coach||'generic';
            return paint(g,x,y,look);
        };
    }""")
    page.locator("#game[data-view=walk][data-combat]").wait_for()
    page.locator("#field[data-bow-coach]").wait_for(timeout=30000)
    assert "ハルオ" in page.locator("dialog[open]").inner_text()
    assert page.locator("#field").get_attribute("data-bow-coach")=="soccer"
    assert not errors,errors
    print(engine,"ハルオ stays for the bow")
    browser.close()
