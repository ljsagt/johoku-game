"""Check the same desks from the hall and from inside, then tap through combat and classroom visits."""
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

        # The dojo must enter the live fight through the same physical door
        # as free sparring. Keep open mat taps clear of the teacher's label.
        page.evaluate("""()=>{
          const p=Object.assign(JohokuSchool.fresh(),{name:'小川',year:2,stage:1,
            place:'walk',outside:{x:46,y:216},tidy:true,phone:'hidden'});
          localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
        }""")
        page.reload()
        page.locator('#start').tap()
        page.keyboard.press("e")
        page.locator('#game[data-view=study][data-combat]').wait_for()
        page.wait_for_function("()=>frame3D.state?.fight?.frame.leader==='柔道部顧問'")
        assert page.evaluate("""()=>{
          const {scene,people}=frame3D;
          return people.length===2&&people.some(a=>a.coach==='dojo'&&a.martial==='judo')&&
            [{x:171,y:415},{x:423,y:224},{x:763,y:312}].every(t=>{
              const q=scene.project(t),hit=scene.point(q.x,q.y);
              return Math.hypot(t.x-hit.x,t.y-hit.y)<1;
            });
        }"""), "the free-sparring partner must not appear in the teacher fight or steal mat taps"

        # Follow the left aisle through the camera turn. The HUD must leave
        # that route open for a tap even during the teacher's first line.
        stand_at("中3F組",0,3)
        page.evaluate("""()=>{
          window.doorTaps=[];
          frame3D.onFrame=({state,screen})=>{
            if(!state.inside||!state.fight)return;
            const [x,y]=screen({x:130,y:403});
            doorTaps.push([x,y,document.elementFromPoint(x,y)?.id]);
          };
        }""")
        page.keyboard.press("e")
        page.locator("#game[data-combat] #speech").wait_for()
        page.wait_for_timeout(550)
        points=page.evaluate("()=>{frame3D.onFrame=null;return doorTaps}")
        assert points and points[-1][1]-points[0][1]>100, "the camera must still turn smoothly"
        assert all(hit=="field" for _,_,hit in points),[p for p in points if p[2]!="field"]
        page.locator("#speech").tap()
        page.locator("dialog[open] h2",has_text="チョウサ先生").wait_for()
        page.get_by_role("button",name="戻る",exact=True).tap()
        page.touchscreen.tap(*points[-1][:2])
        page.wait_for_function("""()=>{
          const hero=frame3D.state.fight.frame.people[0].actor;
          return Math.hypot(hero.x-130,hero.y-403)<8;
        }""")
        assert not page.locator('dialog[open]').count()

        # The four readers still sit in 高2I組. Tapping a desk or the former
        # name label is an ordinary movement command, even after Japanese.
        literature=page.evaluate("JohokuSchool.stages[4].findIndex(s=>s.exam==='literature')")
        for width,height,overview in [(844,390,False),(1280,800,False),(1280,800,True),(390,844,True)]:
            page.set_viewport_size({"width":width,"height":height})
            stand_at("高2I組",0 if width==844 else literature+1,5)
            page.keyboard.press("e")
            page.locator("#game[data-view=study]:not([data-combat])").wait_for()
            page.wait_for_function("()=>frame3D.state.inside?.readers?.length===4")
            if overview:
                page.get_by_role("button",name="全景",exact=True).tap()
                page.wait_for_function("() => frame3D.state.fullScene")
                assert len(readers("高2I組"))==10
            assert page.evaluate("""()=>{
              const {scene,state:{inside}}=frame3D;
              const selectable=(p,h)=>{const q=scene.project(p,h);return scene.point(q.x,q.y).classmate;};
              return inside.readers.every(a=>!selectable(a,.77)&&!selectable(a,1.88)&&!selectable(inside.desks[a.seat],.75));
            }"""), "no pupil, label or desk should accept a conversation tap"
            for name,desk in [("A子",True),("チンリー",False),("T村",True),("K光",False)]:
                x,y,hit=page.evaluate("""([name,desk])=>{
                  const {inside}=frame3D.state,a=inside.readers.find(a=>a.name===name);
                  const [x,y]=desk?frame3D.screen(inside.desks[a.seat],.75):frame3D.screen(a,1.88);
                  return [x,y,document.elementFromPoint(x,y)?.id];
                }""",[name,desk])
                assert hit=="field",(name,width,overview,x,y,hit)
                if name=="A子" and width==1280 and not overview:
                    # Release on the original pixel after the camera turns.
                    page.mouse.move(x,y)
                    page.mouse.down()
                    page.wait_for_timeout(390)
                    page.mouse.up()
                else:
                    page.touchscreen.tap(x,y)
                page.wait_for_function("()=>!frame3D.state.inside.goal")
                assert not page.locator("dialog[open]").count(), (name,width,overview)
                assert not page.locator("#dock [data-do=use]").count()
            assert not errors,errors
        print("PASS",engine,"four physical approaches, right-facing seats, pool, nurse, dojo, teacher fight and four background readers",flush=True)
        page.close()
        browser.close()
