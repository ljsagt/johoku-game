"""Cross the three files, centre aisle and both ends on the actual floor, in both aspect ratios."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game=(Path(__file__).resolve().parents[1]/"johoku-game.html").as_uri()
with sync_playwright() as pw:
    flat="2d" in sys.argv
    for engine in [arg for arg in sys.argv[1:] if arg!="2d"] or ["webkit"]:
        browser=pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        page=browser.new_page(has_touch=True,locale="ja-JP")
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.set_default_timeout(8000)
        observe(page)
        page.goto(game)
        def tap(text):
            page.get_by_role('button',name=text,exact=True).tap()

        if flat:
            tap("2D 軽量")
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
            page.locator('#game[data-view=study]').wait_for()
            # A rotating entry shares the hall camera for the first frames.
            webgl=page.evaluate("""async ()=>{
              const end=performance.now()+7000;
              let start;
              do {
                if(field.dataset.at)return false;
                if(frame3D.state?.view==='study'){
                  start??=frame3D.state.now;
                  if(frame3D.state.now-start>.46)return true;
                }
                await new Promise(requestAnimationFrame);
              }while(performance.now()<end);
              throw new Error('Classroom was never rendered');
            }""")
            assert webgl!=flat,(engine,w,h,"wrong display")
            if webgl:
                page.evaluate("""()=>{
                  window.floorPoint=([x,y,z])=>{
                    const [u,v]=frame3D.screen({x,y},z);
                    return [u,v,document.elementFromPoint(u,v)?.id];
                  };
                }""")

            def walk(x,y,wait=True,z=0):
                u,v,target=page.evaluate("point=>floorPoint(point)",[x,y,z])
                assert target=="field",(w,h,x,y,target)
                page.touchscreen.tap(u,v)
                if wait:
                    # A touch is quantized to a screen pixel. On a phone
                    # this can represent several units of the oblique floor.
                    arrived=page.evaluate("""async ([x,y])=>{
                      const end=performance.now()+7000;
                      do {
                        const a=frame3D.state?.inside?.actor;
                        if(a){
                          if(!a.moving&&Math.hypot(x-a.x,y-a.y)<4.5)return true;
                        }else if(field.dataset.at){
                          const [u,v]=field.dataset.at.split(',').map(Number);
                          if(Math.hypot(x-u,y-v)<=2)return true;
                        }
                        await new Promise(requestAnimationFrame);
                      } while(performance.now()<end);
                      return false;
                    }""",[x,y])
                    assert arrived,(w,h,x,y,page.evaluate("frame3D.state?.inside?.actor||field.dataset.at"),errors)

            # Every row faces right. Trace all three horizontal aisles, then
            # the crosswalk, using distances that fit a portrait follow camera.
            for y,direction in [(471,1),(353,-1),(235,1)]:
                path=[128,318,511,696,870]
                for x in path[::direction]:
                    walk(x,y)
            walk(696,235)
            walk(511,235)
            walk(511,178)
            walk(511,520)
            walk(511,353)
            walk(696,353)
            walk(870,353)
            walk(944 if webgl else 925,353,False,1.42)
            tap("教室に戻る")
            for x in (696,511,318,128):
                walk(x,353)
            walk(158,482)
            walk(158,568,False,.88)
            page.locator('#game[data-view=corridor]').wait_for()
            assert not errors,errors
            print(engine,w,h,"3D" if webgl else "Canvas","PASS all aisles, crossing, blackboard and exit",flush=True)
        page.close()
        browser.close()
