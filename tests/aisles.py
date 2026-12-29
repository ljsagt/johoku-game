"""Walk a full lap of all five classroom aisles from the actual rendered floor in both aspect ratios."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game=(Path(__file__).resolve().parents[1]/"johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser=pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        page=browser.new_page(has_touch=True,locale="ja-JP")
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.set_default_timeout(8000)
        page.goto(game)
        def tap(text):
            page.get_by_role('button',name=text,exact=True).tap()

        for w,h in [(1280,800),(390,844)]:
            page.set_viewport_size({'width':w,'height':h})
            page.evaluate("""()=>{
                const p=Object.assign(JohokuSchool.fresh(),{name:'石川',place:'corridor',
                  hall:JohokuHall.create('中1C組').position,tidy:true,phone:'hidden'});
                localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
            }""")
            page.reload()
            page.evaluate("""()=>{
                const study=JohokuHallArt.study;
                JohokuHallArt.study=(g,room,...args)=>{
                  const a=room.actor,r=field.getBoundingClientRect(),m=g.getTransform();
                  window.floorPoint=([x,y])=>{
                    const s=new DOMPoint(x,y).matrixTransform(m);
                    const u=r.x+s.x*r.width/field.width,v=r.y+s.y*r.height/field.height;
                    return [u,v,document.elementFromPoint(u,v)?.id];
                  };
                  field.dataset.at=a.moving?'walking':Math.round(a.x)+','+Math.round(a.y);
                  return study(g,room,...args);
                };
            }""")
            tap("続きから")
            tap("中1C組に入る")
            page.locator('#field[data-at]').wait_for()

            def walk(x,y,wait=True):
                u,v,target=page.evaluate("point=>floorPoint(point)",[x,y])
                assert target=="field",(w,h,x,y,target)
                page.touchscreen.tap(u,v)
                if wait:
                    # A touch is quantized to display pixels. In the zoomed
                    # view a single pixel can represent two units of floor.
                    arrived=page.evaluate("""async ([x,y])=>{
                      const end=performance.now()+7000;
                      do {
                        const [u,v]=field.dataset.at.split(',').map(Number);
                        if(Math.hypot(x-u,y-v)<=2)return true;
                        await new Promise(requestAnimationFrame);
                      } while(performance.now()<end);
                      return false;
                    }""",[x,y])
                    assert arrived,(w,h,x,y,page.locator("#field").get_attribute("data-at"),errors)

            # Pan in small steps on a portrait phone. The back crosswalk is
            # the only place a student can change files behind the last row.
            for x in (802,642,480,318,158):
                walk(x,516)
                walk(x,198)
            walk(318,198)
            walk(480,198)
            walk(480,117,False)
            tap("教室に戻る")
            walk(642,198)
            walk(802,198)
            walk(810,109,False)
            page.locator('#game[data-view=corridor]').wait_for()
            assert not errors,errors
            print(engine,w,h,"PASS 5 aisles, return to blackboard and exit")
        browser.close()
