"""Use the pavement, the stores and the walk back to the road in both renderers."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game=(Path(__file__).resolve().parents[1]/"johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser=pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        page=browser.new_page(has_touch=True,locale="ja-JP")
        page.set_default_timeout(6500)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        observe(page)
        page.goto(game)

        def tap(name):
            page.get_by_role("button",name=name,exact=True).tap()

        def saved():
            return page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key))")

        def load(at_shop):
            page.evaluate("""([mode,shop])=>{
                const p={...JohokuSchool.fresh(),name:'小川',m:shop?JohokuRoute.shopTurn-2:0,
                    threat:shop?null:8,money:500};
                localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
                localStorage.setItem(JohokuSaves.key+'.graphics',mode);
            }""",[mode,at_shop])
            page.reload()
            page.evaluate("""()=>{
                const draw=JohokuTown.draw;
                JohokuTown.draw=(ctx,w,h,p,view,hero)=>{
                    window.painted={w,h,view,hero,p};
                    draw(ctx,w,h,p,view,hero);
                };
                window.town=()=>game.dataset.graphics==='3d'?frame3D.state:painted;
                window.pupil=()=>town().hero;
            }""")
            tap("続きから")
            graphics="2d" if mode=="classic" else "3d"
            page.locator(f"#game[data-view=road][data-graphics='{graphics}']").wait_for()

        # A facade has a different painted location in each renderer. The
        # pavement in both uses 24 drawing units per metre.
        def point(u,v,model=None):
            return page.evaluate("""([u,v,model])=>{
                if(game.dataset.graphics==='3d'){
                    const [x,y,z]=model||[u/24,v/24,0];
                    return frame3D.screen({x,y},z);
                }
                const {w,h,view}=painted,r=field.getBoundingClientRect();
                const z=Math.min(1.38,w/(view==='north'?550:676),h/445);
                return [r.left+r.width*(.5+u*z/w),r.top+r.height*(.52+v*z/h)];
            }""",[u,v,model])

        def pavement(u,v):
            page.touchscreen.tap(*point(u,v))
            assert not page.locator("dialog[open]").count(),(mode,"a bare tile opened a dialog")
            page.wait_for_function("([x,y])=>Math.hypot(pupil().plazaX-x,pupil().plazaY-y)<3",arg=[u,v])

        for mode in ["classic","auto"]:
            for w,h in [(390,844),(844,390)]:
                page.set_viewport_size({"width":w,"height":h})
                load(True)
                page.keyboard.press("g")
                tap("店先へ")
                page.locator("#game[data-view=sweets]").wait_for()
                start=saved()
                pavement(-48,86)
                page.touchscreen.tap(*point(-127,-104,[-4,.26,1.4]))
                page.get_by_role("button",name="きなこ棒",exact=False).tap()
                assert saved()["money"]==490 and saved()["treats"]==1
                tap("店の前でしゃべる")
                tap("もう少しいる")
                page.touchscreen.tap(*point(126,-103,[4,.26,1.4]))
                page.locator("#sheet[open] h2",has_text="ローソン").wait_for()
                page.keyboard.press("Escape")
                page.touchscreen.tap(*point(-82,-64,[-3.8,3.14,0]))
                tap("もう少しいる")
                page.touchscreen.tap(*point(0,126))
                page.locator("#game[data-view=road]").wait_for()
                assert saved()["m"]==start["m"] and saved()["shopStop"]==start["trip"]
                page.keyboard.press("g")
                page.wait_for_function("m=>town().p.m>m+2",arg=start["m"])
                assert not page.locator("dialog[open]").count(),"the sweets stop repeated on exit"

                load(False)
                tap("北口ゲーセン")
                page.locator("#game[data-view=north]").wait_for()
                if mode=="classic":
                    page.touchscreen.tap(*point(-195,-59))
                    assert saved()["money"]==500,"the station sign must not cost a game"
                pavement(53,93)
                page.keyboard.down("ArrowRight")
                try:
                    page.wait_for_function("t=>pupil().time>t+.86",arg=page.evaluate("pupil().time"))
                finally:
                    page.keyboard.up("ArrowRight")
                x,y=point(*page.evaluate("[pupil().plazaX,pupil().plazaY]"))
                assert 8<x<w-8 and 0<y<h,(mode,w,h,x,y)
                page.touchscreen.tap(*point(0,-103,[0,.26,1.4]))
                page.locator("#game[data-view=arcade]").wait_for()
                assert saved()["money"]==400 and saved()["bad"]==5
                tap("店を出る")
                page.keyboard.down("ArrowDown")
                try:
                    page.locator("#game[data-view=road]").wait_for()
                finally:
                    page.keyboard.up("ArrowDown")
                assert saved()["m"]==0 and saved()["threat"]==8
                page.keyboard.press("g")
                page.locator("#game[data-view=road][data-combat]").wait_for()
                page.keyboard.press("n")
                assert page.locator("#game[data-view=road][data-combat]").count()
                assert saved()["place"]=="road" and saved()["money"]==400
                assert not errors,errors
                print("PASS",engine,mode,w,"shop, friends, arcade, walk back, street encounter",flush=True)
        browser.close()
