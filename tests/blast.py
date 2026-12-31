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
            button.wait_for()
            assert button.evaluate("""b => {
                const r=b.getBoundingClientRect();
                return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
            }"""), (engine, page.viewport_size, label)
            button.tap()

        def view(name):
            page.locator(f"#game[data-view={name}]").wait_for()

        def saved():
            return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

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
            const stage=JohokuSchool.stages[4].findIndex(s=>s.kind==='errand');
            const p=Object.assign(JohokuSchool.fresh(),{name:'五年目',year:5,stage,place:'corridor',
                hall:{label:'高2C組'},phone:'hidden',tidy:true});
            localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        page.reload()
        page.evaluate("""() => {
            const audio=JohokuSounds.create;
            window.blasts=0;
            JohokuSounds.create=ctx=>{
                const play=audio(ctx);
                return (cue,count)=>{if(cue==='blast')blasts++;play(cue,count);};
            };
        }""")
        tap("続きから")
        tap("高2C組に入る")
        page.locator("#game[data-view=study][data-errand]").wait_for()
        page.wait_for_function("()=>frame3D.state?.errand?.targets.some(t=>t.label==='糖'&&t.active)")
        # Wait for the right board to settle inside the frame after entry.
        page.wait_for_timeout(520)
        page.touchscreen.tap(*page.evaluate("frame3D.screen(JohokuHall.seating.board)"))
        ready = page.locator("#hint").filter(has_text="今だ")
        for wave in range(1, 4):
            current = page.locator("#location").filter(has_text=f"第{wave}波")
            current.wait_for()
            # A pen from the back can enter the ring before the others.
            # Respond to the next signal if the first sweep misses a flank.
            for _ in range(2):
                ready.wait_for(state="attached")
                tap("範囲技")
                ready.wait_for(state="detached")
                if not current.count():
                    break
            assert not current.count(), (engine, wave)
        page.locator("#dock [data-do=guide]").tap()
        page.locator("#game[data-view=study][data-combat]").wait_for()
        assert "RX-78-2" in page.locator("#words").text_content()
        # The geography practical must finish before the sugar becomes usable.
        assert "黒板の「糖」" not in page.locator("#dock").inner_text()
        page.keyboard.down("Space")
        try:
            page.locator("#game[data-view=study]:not([data-combat])").wait_for(timeout=30000)
        finally:
            page.keyboard.up("Space")
        page.locator("#dock [data-do=guide]").filter(has_text="高2I組").tap()
        tap("高2I組に入る")
        page.locator("#game[data-view=study][data-combat]").wait_for()
        page.locator("#speech").tap()
        page.locator("#speech").tap()
        tap("約束の日へ")
        tap("高2I組に戻る")
        page.locator("#dock [data-do=guide]").filter(has_text="高2C組").tap()
        tap("高2C組に入る")
        view("sugar")
        tap("凍に直す")
        assert not saved().get("charred"), "correcting the typo must leave the Pajero alone"
        tap("黒板に戻る")
        before = saved()
        tap("「糖」に魔法の角砂糖をはめる")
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
