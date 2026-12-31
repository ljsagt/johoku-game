"""Chrome mobile zoom and touch recovery. Run python3 tests/viewport.py [2d|3d]."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

bundle = Path(__file__).resolve().parents[1] / "johoku-game.html"
url = bundle.as_uri()


def check(browser, mode, width, height):
    print(mode, width, height, flush=True)
    page = browser.new_page(viewport=dict(width=width, height=height), locale="ja-JP",
                            has_touch=True, is_mobile=True, device_scale_factor=2)
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    device = page.context.new_cdp_session(page)
    page.add_init_script("""(() => {
        // A browser can restore page zoom without notifying the game's resize listeners.
        for (const event of ['resize','scroll','scrollend']) visualViewport.addEventListener(event,e=>{
            if (window.dropViewportEvents) { e.stopImmediatePropagation(); ++window.dropped; }
        },true);
    })()""")
    page.goto(url)
    page.evaluate("""()=>{
        const p=Object.assign(JohokuSchool.fresh(),{name:'学徒',place:'corridor',hp:500,maxHp:500,
            hall:JohokuHall.create('中1A組').position});
        localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
    }""")

    def touch(kind, *points):
        device.send("Input.dispatchTouchEvent", {"type":"touch"+kind, "touchPoints":[
            dict(id=i, x=round(x), y=round(y), force=1) for i,(x,y) in enumerate(points,1)]})

    # Chrome latches the original viewport policy. Exercise the real release, then
    # reload with only the meta limit lifted, as on browsers that ignore the limit.
    for unlocked in (False, True):
        if unlocked:
            html = bundle.read_bytes().replace(b"maximum-scale=1,user-scalable=no",
                                               b"maximum-scale=5,user-scalable=yes", 1)
            page.route(url, lambda route: route.fulfill(body=html, content_type="text/html"))
        page.reload()
        page.get_by_role("button", name="2D 軽量" if mode=="2d" else "3D 立体", exact=True).tap()
        page.get_by_role("button", name="続きから", exact=True).tap()
        page.locator('#game[data-view=corridor]').wait_for()
        assert page.locator("#game").get_attribute("data-graphics") == mode

        # Two fingers starting on the dock's padding used to pinch through to the browser.
        dock = page.locator("#dock").bounding_box()
        x, y, gap = width/2, round(dock["y"]+3), min(dock["width"]*.12, 75)
        assert page.evaluate("pts=>pts.every(([x,y])=>document.elementFromPoint(x,y).id==='dock')",
                             [[x-gap,y], [x+gap,y]])
        touch("Start", (x-gap,y), (x+gap,y))
        for i in range(1,10):
            dx = gap*(1+i/4)
            touch("Move", (x-dx,y), (x+dx,y))
            page.wait_for_timeout(16)
        touch("End")
        page.wait_for_timeout(180)
        scale = page.evaluate("visualViewport.scale")
        assert abs(scale-1)<.01, f"pinch on the action bar zoomed the page to {scale}×"

    page.evaluate("""()=>{
        const make=JohokuCombat.create;
        window.inputs=[];
        JohokuCombat.create=(...args)=>{
            const fight=make(...args),step=fight.step;
            fight.step=(dt,input)=>{ inputs.push(input); return step(dt,input); };
            return fight;
        };
    }""")
    page.keyboard.press("e")
    page.locator("#dock [data-do=fire]").wait_for()

    # CDP touch coordinates start at the visible corner, even when the page has panned.
    def point(selector, fx=.5, fy=.5):
        return page.locator(selector).evaluate("""(el,[x,y])=>{
            const r=el.getBoundingClientRect(),v=visualViewport;
            return [r.x+x*r.width-v.offsetLeft,r.y+y*r.height-v.offsetTop];
        }""", [fx,fy])

    def fitted():
        page.wait_for_function("""()=>{
            const v=visualViewport,r=document.querySelector('#game').getBoundingClientRect();
            const field=document.querySelector('#field'),canvas=field.getBoundingClientRect();
            // Compensating the browser scale must not shrink the canvas a second time.
            return Math.max(Math.abs(r.x-v.offsetLeft),Math.abs(r.y-v.offsetTop),
                Math.abs(r.width-v.width),Math.abs(r.height-v.height))<1 &&
                Math.abs(canvas.width*v.scale-field.clientWidth)<1 &&
                Math.abs(canvas.height*v.scale-field.clientHeight)<1;
        }""")

    fire = "#dock [data-do=fire]"
    for _ in range(6):
        touch("Start", point(fire))
        touch("End")
    page.wait_for_function("()=>inputs.some(i=>i.fire)")
    assert abs(page.evaluate("visualViewport.scale")-1)<.01, "rapid attacks must not zoom"
    resolution = page.locator("#field").evaluate("el=>[el.width,el.height]")

    # Force a browser-level zoom past the normal page policy, without changing the game.
    page.evaluate("window.dropped=0; window.dropViewportEvents=true")
    device.send("Emulation.setPageScaleFactor", {"pageScaleFactor":2})
    device.send("Input.synthesizeScrollGesture", dict(x=40,y=60,xDistance=-68,yDistance=-129,
                                                       gestureSourceType="mouse",speed=2000))
    page.wait_for_function("""()=>dropped && visualViewport.scale>1.9 &&
        visualViewport.offsetLeft>20 && visualViewport.offsetTop>20""")
    fitted()
    assert page.locator("#field").evaluate("el=>[el.width,el.height]") == resolution
    page.evaluate("window.dropViewportEvents=false")
    touch("Start", point("#menu"))
    touch("End")
    page.locator("dialog.pause[open]").wait_for()
    page.wait_for_function("""()=>{
        const el=document.querySelector('dialog'),r=el.getBoundingClientRect(),v=visualViewport;
        return Math.abs(r.x+r.width/2-v.offsetLeft-v.width/2)<2 &&
            Math.abs(r.y+r.height/2-v.offsetTop-v.height/2)<2 &&
            [...el.querySelectorAll('button')].every(b=>{
                const q=b.getBoundingClientRect(),x=q.x+q.width/2,y=q.y+q.height/2;
                return x>=v.offsetLeft && x<=v.offsetLeft+v.width &&
                    y>=v.offsetTop && y<=v.offsetTop+v.height && b.contains(document.elementFromPoint(x,y));
            });
    }""")
    touch("Start", point("dialog .primary"))
    touch("End")
    page.locator("dialog[open]").wait_for(state="hidden")
    fitted()

    # Both fingers must reach combat, including a moving target on the canvas.
    page.evaluate("inputs.length=0")
    # Start on the empty aisle. Tapping a pupil orders an attack instead of a move.
    start = point("#field", .31, .33)
    touch("Start", start)
    page.wait_for_function("()=>inputs.some(i=>i.target)")
    attack = point(fire)
    touch("Start", start, attack)
    touch("Move", point("#field", .47, .3), attack)
    page.wait_for_function("""()=>{
        const {x,y}=inputs.find(i=>i.target).target;
        return inputs.some(i=>i.fire && i.target && Math.hypot(x-i.target.x,y-i.target.y)>10);
    }""")
    touch("End")
    page.wait_for_function("()=>!inputs.at(-1).fire")
    page.set_viewport_size(dict(width=height,height=width))
    fitted()
    device.send("Emulation.setPageScaleFactor", {"pageScaleFactor":1})
    page.wait_for_function("()=>Math.abs(visualViewport.scale-1)<.01")
    fitted()
    assert not errors, errors
    page.close()
    print("PASS dock pinch, rapid attacks, dropped zoom events, menu, combat and rotation", flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    for mode in sys.argv[1:] or ["2d","3d"]:
        for size in [(390,844),(1180,820)]:
            check(browser, mode, *size)
    browser.close()
