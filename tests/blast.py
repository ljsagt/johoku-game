"""Follow the sugar spell through the explosion, a reload and a change of pupils."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width":1280, "height":800}, has_touch=True, locale="ja-JP")
        page.set_default_timeout(14000)
        page.add_init_script("Math.random = () => .53")
        errors, outbound = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda req: outbound.append(req.url) if req.url.startswith("http") else None)
        observe(page)
        page.goto(game)
        dialog = page.locator("dialog[open]")
        field = page.locator("#field")

        def tap(label, exact=True):
            button = page.get_by_role("button", name=label, exact=exact)
            # A guide walks at game speed through every intervening floor.
            button.wait_for(timeout=45000 if label.endswith("に入る") or label=="今は使わない" else 14000)
            assert button.evaluate("""b => {
                const r=b.getBoundingClientRect();
                return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
            }"""), (engine, page.viewport_size, label)
            button.tap()

        def view(name):
            page.locator(f"#game[data-view={name}]").wait_for()

        def saved():
            return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

        def finish_class(teacher):
            page.keyboard.down("Space")
            try:
                page.locator("#location").filter(has_text=teacher+"を倒せ").wait_for()
                if teacher=="マガラ先生":
                    page.wait_for_function("()=>frame3D.state.fight?.frame.people.some(a=>a.chief&&a.appearance.coach==='magara')")
                for _ in range(100):
                    state=page.evaluate("""()=>game.hasAttribute('data-combat') ? [
                        ...health.textContent.match(/[0-9]+/g).map(Number),
                        !!dock.querySelector('[data-do=area]:enabled'),
                        !!dock.querySelector('[data-do=special]:enabled')
                    ] : null""")
                    if not state:
                        break
                    hp,maximum,area,special=state
                    if maximum-hp >= 40:
                        page.keyboard.press("4")
                    if area:
                        page.keyboard.press("2")
                    if special:
                        page.keyboard.press("5")
                    page.wait_for_timeout(300)
            finally:
                page.keyboard.up("Space")
            page.locator("#game[data-view=study]:not([data-combat])").wait_for()
            assert not dialog.count(), (teacher,errors)

        # Read the painted panels, not just the dialogue or the flag in storage.
        def panel(x, y):
            return field.evaluate("""(c,[x,y]) => {
                const w=c.width/960,h=c.height/600;
                const {data}=c.getContext('2d').getImageData(x*w,y*h,36*w,12*h);
                let light=0;
                for(let i=0;i<data.length;i+=4)light+=data[i]+data[i+1]+data[i+2];
                return Math.round(light/(data.length*.75));
            }""", [x,y])

        def roof(at_gate):
            return panel(285,178) if at_gate else panel(503,150)

        def inspect_car(burnt):
            view("gate")
            assert ("洗車厳禁" in dialog.inner_text()) == burnt
            light = roof(True)
            assert (light < 85 if burnt else light > 160), (engine, burnt, light)
            tap("散策に戻る")
            view("walk")

        # A sixth-year save from before the repair art has no extra flags.
        page.evaluate("""() => {
            const p=Object.assign(JohokuSchool.fresh(),{name:'六年目',year:6,place:'walk',outside:{x:299,y:509}});
            delete p.charred;
            localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        page.reload()
        tap("校内アルバム")
        assert "修理途中のパジェロ" in page.locator("#game").inner_text()
        tap("タイトルへ")
        tap("続きから")
        view("walk")
        tap("行き先")
        tap("修理途中のパジェロ")
        view("gate")
        assert "ボンネット" in dialog.inner_text()
        assert roof(True) < 85 and panel(266,280) > 125, "the replacement door contrasts with the scorched roof"
        tap("散策に戻る")
        view("walk")
        page.keyboard.press("Escape")
        tap("タイトルへ")

        page.evaluate("""() => {
            const p=Object.assign(JohokuSchool.fresh(),{name:'五年目',year:5,stage:0,place:'corridor',
                level:7,hp:120,maxHp:120,ability:[3,0,0],
                hall:{label:'高2C組'},phone:'hidden',tidy:true});
            localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        page.reload()
        tap("続きから")
        tap("高2C組に入る")
        page.locator("#game[data-view=study][data-combat]").wait_for()
        assert page.evaluate("frame3D.state.fight.frame.leader")=="マガラ先生"
        words=page.locator("#words").inner_text()
        assert all(t in words for t in ("倫理","携帯","体育","取られ","舐められ")),words
        assert "小川" in words, "when we hid our phone, the missing phone belongs to a classmate"
        assert not page.evaluate("frame3D.state.fight.isTeacher"), "the ethics teacher is not a PE coach"
        # The lab visit starts after the fight. Neither the chalkboard here
        # nor the lab itself may affect the car at the school gate.
        finish_class("マガラ先生")
        assert saved()['stage']==1 and not saved().get('charred') and saved()['phone']=='hidden'
        # Follow both stairs, walk into the science room and get the sugar from Chosa immediately, without a second hunt.
        page.locator("#dock [data-do=guide]").filter(has_text="第1化学室").tap()
        tap("第1化学室に入る")
        view("study")
        words=dialog.inner_text()
        assert all(t in words for t in ("チョウサ先生","角砂糖","糖結注意")),words
        assert dialog.locator("#actor").is_visible()
        assert not page.locator("#game[data-combat]").count()
        tap("カバンにしまう")
        assert saved()["stage"]==2 and not saved()["charred"]
        assert not dialog.count()
        tap("廊下へ")
        tap("第1化学室に入る")
        view("study")
        assert saved()["stage"]==2 and not dialog.count(),"no repeat gift or extra progress on re-entry"
        page.reload()
        page.evaluate("""() => {
            const audio=JohokuSounds.create;
            window.blasts=0;
            // Count one-shot effects without dropping the mixer's destination or its ambient loop.
            JohokuSounds.create=(...args)=>new Proxy(audio(...args),{
                apply(play,receiver,cues){
                    if(cues[0]==='blast')blasts++;
                    return Reflect.apply(play,receiver,cues);
                }
            });
        }""")
        tap("続きから")
        view("corridor")
        page.locator("#dock [data-do=bag]").tap()
        assert "魔法の角砂糖 ×1" in dialog.inner_text()
        page.keyboard.press("Escape")
        assert not errors,errors
        page.locator("#dock [data-do=guide]").filter(has_text="高2C組").tap()
        tap("高2C組に入る")
        page.locator("#game[data-view=study][data-combat]").wait_for()
        assert "RX-78-2" in page.locator("#words").text_content()
        # The geography practical must finish before the sugar becomes usable.
        assert "黒板の「糖」" not in page.locator("#dock").inner_text()
        finish_class("ガンダム")
        page.locator("#dock [data-do=guide]").filter(has_text="高2I組").tap()
        tap("高2I組に入る")
        page.locator("#game[data-view=study][data-combat]").wait_for()
        page.locator("#speech").tap()
        page.locator("#speech").tap()
        tap("約束の日へ")
        tap("高2I組に戻る")
        assert not saved().get("charred") and saved()["stage"]==4
        page.locator("#dock [data-do=guide]").filter(has_text="パジェロ").tap()
        # Three flights down from 高2I組 and out through the lobby.
        page.locator("#game[data-view=walk]").wait_for(timeout=45000)
        tap("今は使わない")
        assert not saved().get("charred") and page.evaluate("frame3D.state.trip.near.id==='car'")
        page.locator("#dock [data-do=use]").tap()
        before = saved()
        tap("角砂糖の魔法をかける")
        view("sugar")
        p = saved()
        assert p.get("charred") and p["place"] == "walk", "save the choice before the first blast frame"
        assert p["stage"] == before["stage"] + 1 and p["won"] == before["won"] + 1
        assert not dialog.count(), "the explosion should be visible without closing a dialogue"
        assert roof(False) > 155, "let the player see the white vehicle before the blast"
        page.keyboard.press("Escape")
        assert not dialog.count(), "menu input should not interrupt the blast"

        # Sample a low resolution copy of the real screen. An orange fireball
        # should fill a substantial area even on a slow rendering device.
        assert field.evaluate("""async c => {
            const probe=document.createElement('canvas');
            probe.width=96;probe.height=60;
            const ctx=probe.getContext('2d',{willReadFrequently:true});
            const end=performance.now()+10000;
            while(performance.now()<end&&!document.querySelector('dialog[open]')){
                await new Promise(requestAnimationFrame);
                ctx.drawImage(c,0,0,96,60);
                const {data}=ctx.getImageData(0,0,96,60);
                let flames=0;
                for(let i=0;i<data.length;i+=4)
                    if(data[i]>240&&data[i+1]>100&&data[i]-data[i+2]>75)flames++;
                if(flames>500)return true;
            }
            return false;
        }"""), "the sugar spell never lit up the forecourt"
        dialog.wait_for()
        assert "黒焦げ" in dialog.inner_text() and roof(False) < 85
        assert page.evaluate("blasts") == 1
        tap("正門前に戻る")
        view("walk")
        tap("調べる")
        inspect_car(True)
        assert page.evaluate("blasts") == 1, "revisiting the wreck must not replay its sound"

        page.set_viewport_size({"width":390,"height":844})
        page.reload()
        tap("続きから")
        view("walk")
        tap("調べる")
        inspect_car(True)
        assert saved()["outside"] == p["outside"] and saved()["won"] == p["won"]

        # Open a second campaign without reloading. Cached artwork must follow
        # the active pupil both when starting afresh and when switching back.
        page.set_viewport_size({"width":1280,"height":800})
        page.keyboard.press("Escape")
        tap("タイトルへ")
        tap("新規ゲーム")
        page.get_by_label("主人公の名前").fill("一年目")
        tap("登校する")
        tap("早送り")
        tap("先へ進む")
        view("walk")
        tap("行き先")
        tap("白いパジェロ")
        inspect_car(False)
        page.keyboard.press("Escape")
        tap("タイトルへ")
        tap("セーブ一覧")
        assert dialog.locator(".saveSlot").count() == 2
        tap("五年目", False)
        view("walk")
        tap("行き先")
        tap("黒焦げのパジェロ")
        inspect_car(True)
        assert saved()["name"] == "五年目" and saved()["charred"]
        assert not errors and not outbound, (engine, errors, outbound)
        page.close()
        browser.close()
        print(engine, "PASS sugar blast, 高２ wreck, 高３ repair, reload and independent new game")
