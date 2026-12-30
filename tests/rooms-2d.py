"""The floor, camera and cutaway should agree after a live switch or a rotation."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width":1280, "height":800}, locale="ja-JP", has_touch=engine!="firefox")
        page.set_default_timeout(9000)
        errors = []
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto(game)
        page.evaluate("""()=>{
            const p=Object.assign(JohokuSchool.fresh(),{name:'直人',place:'corridor',hall:{label:'中1C組'},
                tidy:true,phone:'hidden'});
            localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
        }""")
        page.reload()
        page.evaluate("""()=>{
            const paint=JohokuHallArt.study;
            JohokuHallArt.study=(g,room,...args)=>{
                const m=g.getTransform(),r=field.getBoundingClientRect();
                window.tapPoint=([x,y])=>{
                    const pt=m.transformPoint({x,y});
                    const u=r.left+pt.x*r.width/field.width,v=r.top+pt.y*r.height/field.height;
                    return [u,v,document.elementFromPoint(u,v)?.id];
                };
                window.walker=room.actor;
                return paint(g,room,...args);
            };
        }""")

        def press(name):
            page.get_by_role("button",name=name,exact=True).click()

        def tap(x,y):
            u,v,hit=page.evaluate("a=>tapPoint(a)",[x,y])
            assert hit=="field",(x,y,u,v,hit)
            if engine!="firefox":
                page.touchscreen.tap(u,v)
            else:
                page.mouse.click(u,v)

        press("続きから")
        press("中1C組に入る")
        page.locator('#game[data-view=study][data-graphics="3d"]').wait_for()
        press("メニュー")
        press("軽量表示にする")
        page.wait_for_function("()=>window.walker!=null")
        for w,h in [(1280,800),(390,844),(844,390),(820,1180),(1024,768),(320,568)]:
            page.set_viewport_size({"width":w,"height":h})
            page.wait_for_function("""async w=>{
                await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
                return innerWidth===w;
            }""",arg=w)
            # Switching in place used to leave a blank or unrelated blurred screenshot around the room.
            painted=page.evaluate("""()=>{
                const c=document.getElementById('ambience'),g=c.getContext('2d');
                return g.getImageData(c.width>>1,c.height-2,1,1).data[3]>0;
            }""")
            assert painted,(engine,w,h,"the current room needs its surroundings immediately")
            if w==1280:
                assert page.locator('#field').bounding_box()['width']>=960,"show at least the native classroom width"
            tap(128,353)
            page.wait_for_function("()=>!walker.moving&&Math.hypot(walker.x-128,walker.y-353)<3")
            tap(158,490)
            page.wait_for_function("()=>!walker.moving&&Math.hypot(walker.x-158,walker.y-490)<3")
        tap(158,568)
        page.locator('#game[data-view=corridor]').wait_for()
        assert not errors,errors
        print("PASS",engine,"3D to 2D at the desk, six layouts, tap to walk and return to the corridor")
        browser.close()
