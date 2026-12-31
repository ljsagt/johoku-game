"""Explore the school without spending a story event, then recover from a loss."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe as observe_scene

game=(Path(__file__).resolve().parents[1]/"johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser=pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        page=browser.new_page(viewport={"width":1280,"height":800}, has_touch=True, locale="ja-JP")
        page.set_default_timeout(14000)
        errors=[]
        page.on("pageerror",lambda err:errors.append(str(err)))
        observe_scene(page)
        # This walk crosses 高3H組 on the way to the PC room. Leave the
        # spontaneous challenge to hall-fights.py and test the stairs here.
        page.add_init_script("Math.random = () => .53")
        page.goto(game)

        def tap(name):
            page.get_by_role("button",name=name,exact=True).tap()

        def move(key,button):
            page.keyboard.down(key)
            try:
                # At running speed an entire doorway can pass between two
                # locator polls. Its button must match on the first near frame.
                shown=page.evaluate("""async name=>{
                    const end=performance.now()+14000;
                    while(performance.now()<end){
                        const label=walkingHall.near?.label;
                        if(label&&name.startsWith(label))
                            return document.querySelector('#dock [data-do="use"]')?.getAttribute('aria-label');
                        await new Promise(requestAnimationFrame);
                    }
                }""",button)
                assert shown==button,(engine,key,button,shown,state()['hall'])
            finally:
                page.keyboard.up(key)

        # Read the live floor so browser speed does not decide when the pupil
        # turns at a corner. Only the arrow keys move the pupil.
        def observe():
            page.evaluate("""()=>{
                const create=JohokuHall.create;
                JohokuHall.create=(...args)=>window.walkingHall=create(...args);
                const trip=JohokuWalk.create;
                JohokuWalk.create=(...args)=>window.walkingTrip=trip(...args);
            }""")

        def outside():
            return page.evaluate("()=>{const {x,y}=walkingTrip.actor;return {x,y};}")

        def turn(key,edge):
            page.keyboard.down(key)
            try:
                assert page.evaluate("""async edge=>{
                    const h=window.walkingHall;
                    const axis=edge==='bottom'?'y':'x', side=edge==='left'?-1:1;
                    const end=performance.now()+30000;
                    do {
                        if((h.layout[edge]-h.actor[axis])*side<55)return true;
                        await new Promise(requestAnimationFrame);
                    }while(performance.now()<end);
                    return false;
                }""",edge), (engine,key,edge,state()['hall'])
            finally:
                page.keyboard.up(key)

        def state():
            return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

        def check(wing,floor):
            # A landing, a staircase and a door all use the corridor camera.
            arrived=page.locator("#game[data-view=corridor]:not([data-guiding]):not([data-stairs])")
            arrived.locator("#chapter").filter(has_text=f"{wing}　{floor}階").wait_for(timeout=45000)
            assert not page.locator("dialog[open]").count()
            assert state()["stage"]==0 and not state()["won"]

        stairs=page.locator("#game[data-view=corridor][data-stairs]")
        walking=page.locator("#game[data-view=walk]:not([data-guiding])")

        def finish_flight(key,button):
            stairs.wait_for()
            if stairs.get_attribute("data-graphics")!="3d":
                tap(button)
                return
            # Stop after passing the marker's world position. The moving
            # camera must not turn a tap on that label into a U-turn.
            page.keyboard.down(key)
            try:
                assert page.evaluate("""async ()=>{
                    const end=performance.now()+10000;
                    while(performance.now()<end){
                        if(Math.abs(frame3D.state?.flight?.offset)>.76)return true;
                        await new Promise(requestAnimationFrame);
                    }
                    return false;
                }""")
            finally:
                page.keyboard.up(key)
            point=page.evaluate("""async label=>{
                const ctx=document.getElementById('field').getContext('2d'),draw=ctx.fillText;
                let point;
                ctx.fillText=function(text,x,y,...rest){
                    draw.call(this,text,x,y,...rest);
                    if(text===label)point=frame3D.client({x,y});
                };
                try{
                    for(let i=0;i<5&&!point;i++)await new Promise(requestAnimationFrame);
                    return point;
                }finally{ctx.fillText=draw;}
            }""",button[:3])
            assert point,(engine,button)
            page.touchscreen.tap(*point)
            stairs.wait_for(state="hidden")
            assert button[:2] in page.locator("#chapter").inner_text(),(engine,button,point,state()["hall"])

        # The previous release saved on the map. Resume at the gate and
        # explicitly open the overlay before asking for directions.
        page.evaluate("""() => {
            const p=JohokuSchool.fresh();
            Object.assign(p,{name:'散歩',place:'campus',tidy:true,hp:1,phone:'hidden',outfit:'shirt',
                memories:['chemistry','rugby','omura']});
            localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        page.reload()
        observe()
        tap("続きから")
        walking.wait_for()
        assert not page.locator("dialog[open]").count()
        tap("校内図")
        page.locator("#sheet.atlas[open]").wait_for()
        tap("教室一覧")
        tap("高２")
        page.get_by_role("button",name="高2E組",exact=False).tap()
        page.locator("#game[data-view=walk][data-guiding]").wait_for()
        page.locator("#game[data-view=corridor][data-guiding][data-stairs]").wait_for()
        assert "高校棟　1階" in page.locator("#chapter").inner_text()
        check("高校棟",4)
        assert "高2E組" in page.locator("#location").inner_text()
        move("ArrowDown","Ａ階段を使う")
        tap("Ａ階段を使う")
        stairs.wait_for()
        # Stop halfway up by releasing the key. A reload must restore the
        # actual step, not the next storey and not an automatic destination.
        page.keyboard.down("ArrowUp")
        try:
            assert page.evaluate("""async () => {
                const end=performance.now()+5000;
                while(performance.now()<end) {
                    const p=JSON.parse(localStorage.getItem('johoku.rokunen.v1'));
                    // Release between autosaves, not on the very frame of one.
                    const offset=frame3D.state?.flight?.offset;
                    if(p.hall?.stair>.1 && p.hall.stair<.8 &&
                       (offset===undefined||offset>p.hall.stair+.04))return true;
                    await new Promise(requestAnimationFrame);
                }
                return false;
            }"""), (engine,'missing mid-flight checkpoint',state()['hall'])
        finally:
            page.keyboard.up("ArrowUp")
        if stairs.get_attribute("data-graphics")=="3d":
            page.wait_for_function("() => frame3D.state.flight?.velocity===0")
            stopped=page.evaluate("frame3D.state.flight.offset")
            assert state()["hall"]["stair"]==stopped,(engine,'stopped step',stopped,state()["hall"])
        page.reload()
        observe()
        tap("続きから")
        stairs.wait_for()
        saved=state()["hall"]["stair"]
        assert .1<saved<1 and not page.locator("#game[data-guiding]").count()
        assert "4階 → 5階" in page.locator("#location").inner_text()
        tap("廊下に戻る")
        check("高校棟",4)
        assert "stair" not in state()["hall"]
        tap("Ａ階段を使う")
        stairs.wait_for()
        finish_flight("ArrowUp","5階へ上がる")
        check("高校棟",5)
        # From the inside landing, turn twice around the courtyard to reach
        # the PC room opposite. A straight walk would cut through its void.
        turn("ArrowDown","bottom")
        turn("ArrowRight","right")
        move("ArrowUp","ＰＣルームに入る")
        tap("ＰＣルームに入る")
        page.get_by_text("49台目の幽霊",exact=True).wait_for()
        tap("廊下へ")
        check("高校棟",5)
        page.reload()
        observe()
        tap("続きから")
        check("高校棟",5)
        assert "ＰＣルーム" in page.locator("#location").inner_text()
        turn("ArrowDown","bottom")
        turn("ArrowLeft","left")
        move("ArrowUp","Ａ階段を使う")
        tap("Ａ階段を使う")
        page.set_viewport_size({"width":390,"height":844})
        finish_flight("ArrowDown","4階へ下りる")
        page.set_viewport_size({"width":1280,"height":800})
        check("高校棟",4)
        tap("屋外へ")
        page.locator("#game[data-guiding][data-stairs]").wait_for()
        walking.wait_for(timeout=45000)
        # Interrupting guidance must cancel the destination and preserve position.
        page.locator("#dock [data-do=guide]").tap()
        page.wait_for_timeout(280)
        page.keyboard.down("ArrowDown")
        page.wait_for_timeout(240)
        page.keyboard.up("ArrowDown")
        walking.wait_for()
        assert "移動中" not in page.locator("#location").inner_text()
        # The overlay no longer changes scene or forces a save. Compare
        # the live position, then verify the same point survives reload.
        pos=outside()
        tap("校内図")
        page.locator("#game[data-view=walk] #sheet.atlas[open]").wait_for()
        assert pos==outside()
        page.keyboard.press("m")
        assert not page.locator("dialog[open]").count()
        assert pos==outside()
        page.reload()
        tap("続きから")
        walking.wait_for()
        assert pos==state()["outside"]
        page.locator("#dock [data-do=guide]").tap()
        check("中学棟",3)
        tap("中1A組に入る")
        page.locator("#game[data-view=study][data-combat] #speech").wait_for()
        assert not page.locator("dialog[open]").count()
        # Give the pupil one step to leave the introductory grace period, then
        # let the opponents land a real hit against the one-point save.
        page.keyboard.press("ArrowLeft",delay=180)
        page.locator("#game[data-view=nurse]").wait_for(timeout=30000)
        assert state()["bag"]["kind"]=="classroom" and state()["shaves"]==1
        tap("カバンを取りに行く")
        assert "スクールバッグ" in page.locator("#sheetTitle").inner_text()
        tap("受け取る")
        check("中学棟",3)
        assert state()["bag"] is None
        page.locator("#dock [data-do=bag] .item.satchel").wait_for()
        tap("中1A組に入る")
        page.locator("#game[data-view=study][data-combat] #speech").wait_for()
        assert "名簿" in page.locator("#words").inner_text()
        page.keyboard.press("Escape")
        tap("廊下へ戻る")
        check("中学棟",3)
        assert not errors,errors
        print("PASS",engine,"legacy save, stairs, PC, route interruption, outdoor recall and defeat to doorway",flush=True)
        browser.close()
