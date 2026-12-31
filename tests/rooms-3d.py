"""Check the same desks from the hall and from inside, then walk the last school assignment."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        # With the steeper corridor camera a wide screen crops the back
        # rows. Keep all four readers in the render pass on both sides of E.
        page = browser.new_page(viewport={"width":1080,"height":1080},has_touch=True,locale="ja-JP")
        page.set_default_timeout(12000)
        errors=[]
        page.on("pageerror",lambda error: errors.append(str(error)))
        observe(page)
        page.goto(game)

        def readers(label):
            # The preview may include other classrooms through neighbouring
            # doors. Compare just the people sitting in this room.
            return page.evaluate("""label=>frame3D.people
              .filter(a=>a.pose==='sit'&&a.key.startsWith('seat:'+label+':'))
              .map(a=>[a.x,a.y,a.dir])""",label)

        def stand_at(label,stage=0,year=6):
            page.evaluate("""([label,stage,year])=>{
              const H=JohokuHall,service=Object.values(H.services).find(s=>s.label===label);
              let hall={label};
              if(service){
                hall.label=H.floor(service.wing,service.floor).label;
                const door=H.create(hall.label).doors.find(d=>d.label===label);
                Object.assign(hall,H.inset(door,103));
              }
              const p=Object.assign(JohokuSchool.fresh(),{name:'佐藤',year,stage,
                place:'corridor',hall,tidy:true,phone:'hidden'});
              localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
            }""",[label,stage,year])
            page.reload()
            page.locator('#start').tap()
            page.locator('#game[data-view=corridor][data-graphics="3d"]').wait_for()
            page.wait_for_function("label=>frame3D.state?.hall?.near?.label===label",arg=label)
            return readers(label)

        for label in ["中1C組","中2E組","高2C組","高1D組"]:
            before=stand_at(label)
            assert len(before)==4,(label,before)
            page.keyboard.press("e")
            page.locator('#game[data-view=study]').wait_for()
            page.wait_for_function("""label=>{
              const {scene,state,people}=frame3D;
              if(!state.inside)return false;
              const boys=people.filter(a=>a.pose==='sit'&&a.key.startsWith('seat:'+label+':'));
              return boys.length===4&&boys.every(a=>Math.cos(a.dir+scene.turn)>.75);
            }""",arg=label)
            after=readers(label)
            assert after==before,(label,before,after)
            assert page.evaluate("""() => {
              const room=frame3D.state.inside;
              const p=frame3D.screen(room.seating.board),q=frame3D.screen({x:776,y:353});
              return p[0]>q[0] && room.desks.length===16;
            }"""),label
            page.keyboard.press("q")
            page.locator('#game[data-view=corridor]').wait_for()

        page.set_viewport_size({"width":1280,"height":800})
        # The two pool labels differ. Both must step through the real hall
        # door, and the nurse must retain her own E action at that doorway.
        for label,year in [("保健室",6),("温水プール",6),("温水プール",2)]:
            stand_at(label,year=year)
            page.keyboard.press("e")
            page.locator('#game[data-view=study]').wait_for()
            distance=page.evaluate("""()=>{
              const s=frame3D.state,q=JohokuScene3D.space(s).base;
              const d=JohokuLocations3D.hall(s.hall.near);
              return Math.hypot(q.x-d.x,q.y-d.y);
            }""")
            assert 0.4<distance<1.2,(label,year,distance)
            if year==2:
                page.locator('#game[data-combat]').wait_for()
                continue
            if label=="保健室":
                page.get_by_role("button",name="養護の先生に相談",exact=True).wait_for()
                page.keyboard.down("ArrowUp")
                try:
                    page.locator('#game[data-view=corridor]').wait_for()
                finally:
                    page.keyboard.up("ArrowUp")
            else:
                page.wait_for_timeout(500)
                page.touchscreen.tap(*page.evaluate("frame3D.screen({x:802,y:148},1.75)"))
                page.locator('#game[data-view=corridor]').wait_for()
            page.wait_for_function("name=>frame3D.state.hall.near?.label===name",arg=label)

        # In the dojo the label above the senior would intercept tape B.
        # The same doorway serves free sparring and the second-year mission.
        page.evaluate("""()=>{
          const p=Object.assign(JohokuSchool.fresh(),{name:'小川',year:2,stage:2,
            place:'walk',outside:{x:46,y:216},tidy:true,phone:'hidden'});
          localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
        }""")
        page.reload()
        page.locator('#start').tap()
        page.keyboard.press("e")
        page.locator('#game[data-view=study]:not([data-errand]) #location').filter(has_text="柔道場").wait_for()
        page.keyboard.press("f")
        page.wait_for_function("()=>frame3D.state?.errand?.targets.length>0")
        assert page.evaluate("""()=>{
          const {scene,state}=frame3D;
          return state.errand.targets.every(t=>{
            const q=scene.project(t),hit=scene.point(q.x,q.y);
            return Math.hypot(t.x-hit.x,t.y-hit.y)<1;
          });
        }"""), "a practice partner must not steal taps from the recording assignment"

        # A freshly projected envelope used to sit under the bottom two pixels
        # of the help button. Track it across the turn, before it reaches the aisle.
        page.set_viewport_size({"width":1280,"height":800})
        stand_at("中3F組",2,3)
        page.evaluate("""()=>{
          window.doorTaps=[];
          frame3D.onFrame=({state,screen})=>{
            const t=state.errand?.targets.find(t=>t.active);
            if(t?.label!=='星印')return;
            const [x,y]=screen(t);
            doorTaps.push([x,y,document.elementFromPoint(x,y)?.id]);
          };
        }""")
        page.keyboard.press("e")
        page.locator("#game[data-errand] #speech").wait_for()
        page.wait_for_timeout(550)
        points=page.evaluate("()=>{frame3D.onFrame=null;return doorTaps}")
        assert points and points[-1][1]-points[0][1]>100, "the camera must still turn smoothly"
        assert all(hit=="field" for _,_,hit in points),[p for p in points if p[2]!="field"]
        page.locator("#speech").tap()
        page.locator("dialog[open] h2",has_text="開封厳禁、本人限定").wait_for()
        page.get_by_role("button",name="戻る",exact=True).tap()
        page.touchscreen.tap(*points[-1][:2])
        page.locator("#location",has_text="三角の封筒").wait_for()
        assert not page.locator('dialog[open]').count()

        # At running speed the fourth seat in the normal camera used to be
        # under the nine-second introduction, reopening the instructions.
        for width,height,overview in [(844,390,False),(1280,800,False),(1280,800,True),(390,844,True)]:
            page.set_viewport_size({"width":width,"height":height})
            # The portrait hall camera culls the students furthest inside.
            stand_at("高3I組",2)
            page.keyboard.press("e")
            page.locator("#game[data-view=study][data-errand]").wait_for()
            if overview:
                page.get_by_role("button",name="全景",exact=True).tap()
                page.wait_for_function("() => frame3D.state.fullScene")
                assert len(readers("高3I組"))==10
            if overview or width!=1280:
                page.locator("#speech").wait_for()
            for name in ["ＭＤ再生","17番","６番","48番","49番"]:
                page.wait_for_function("label=>frame3D.state.errand?.targets.some(t=>t.label===label&&t.active)",arg=name)
                if name=="17番":
                    assert page.locator("#speech").is_hidden(),"leave the seats clear once the MD starts"
                    if height==390:
                        # As the camera follows the pupil, seat 49 crosses the
                        # footer. Keep its short reminder in the mission panel.
                        assert page.locator("#hint").is_hidden(),"keep the path to seat 49 visible"
                        page.locator("#detail",has_text="忘れたら").wait_for()
                        page.keyboard.press("e")
                    else:
                        assert page.locator("#hint").is_visible()
                        if overview:
                            page.get_by_role("button",name="やり方",exact=True).tap()
                    if overview or height==390:
                        page.locator("dialog[open] h2",has_text="49脚目の音").wait_for()
                        page.get_by_role("button",name="戻る",exact=True).tap()
                x,y,hit=page.evaluate("""() => {
                  const t=frame3D.state.errand.targets.find(t=>t.active);
                  const [x,y]=frame3D.screen(t);
                  return [x,y,document.elementFromPoint(x,y)?.id];
                }""")
                assert hit=="field",(name,width,overview,x,y,hit)
                if name=="ＭＤ再生" and width==1280 and not overview:
                    # The door camera is still turning. Hold across the turn,
                    # then release on the screen pixel where we first saw the MD.
                    page.mouse.move(x,y)
                    page.mouse.down()
                    page.wait_for_timeout(390)
                    page.mouse.up()
                else:
                    page.touchscreen.tap(x,y)
            page.locator("#game:not([data-errand])").wait_for()
            assert page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key)).stage===3")
            assert not errors,errors
        print("PASS",engine,"four physical approaches, right-facing seats, pool, nurse, MiniDisc replay and four desk targets",flush=True)
        page.close()
        browser.close()
