"""A switch or temporary WebGL loss must keep the same save and live encounter."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["chrome"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width": 1030, "height": 700}, locale="ja-JP")
        page.set_default_timeout(15000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        observe(page)
        page.goto(game)

        # Read back the real shader output. A red wall in front of the
        # pupil should reveal the green background only at the silhouette.
        probe=page.evaluate("""()=>{
          const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false});
          const display=JohokuWorld3D.display(canvas,gl);
          const sample=(subject,profile,tall=false,wing=false)=>{
            const lift=subject.lift||0;
            const camera=display.start(560,420,{x:0,y:0,lift},0,tall?16:8,0,true,false,1,subject);
            display.layer('occlusion'+profile+tall+lift+wing,w=>{
              w.box(0,-1.4,lift-4,16,.06,10,'#00ff00');
              const wall=()=>tall?w.box(4,14,lift+12,24,12,.12,'#ff0000'):w.box(0,1.1,lift,16,.1,6,'#ff0000');
              if(profile)w.cutaway(profile,()=>{
                wall();
                if(wing)w.poly([[-9,8],[16,8],[16,25],[-9,25]],19.85,'#ff0000');
              });else wall();
            });
            display.render();
            const q=camera.project(subject.x,subject.y,lift+1),pixel=new Uint8Array(4);
            return (tall?[0,-4,4]:[0,-1,1]).map(dx=>{
              gl.readPixels(Math.round(q.x+camera.scale*dx),419-Math.round(q.y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
              return pixel[1]>pixel[0]?'green':pixel[0]>pixel[1]?'red':'none';
            });
          };
          const result=['','prop','building'].flatMap(profile=>[0,1.8].map(x=>sample({x,y:0},profile)));
          // Passing the office at ground level must not open a hole in its
          // roof four metres to the side, even with the camera moving.
          for(const x of [-1.8,0,1.8])result.push(sample({x,y:0},'building',true));
          result.push(sample({x:0,y:0},'building',true,true));
          result.push(sample({x:0,y:0,lift:3.4},'building',true));
          display.dispose();
          return result;
        }""")
        # The overhead floors must also clear the width of the stairs.
        assert probe.pop()==["green"]*3, "roof over stair landing"
        assert probe.pop()==["green"]*3, "the projecting school wing must also clear the approach from the pitch"
        assert all(p==["green","red","red"] for p in probe),(engine,probe)

        def press(name):
            page.get_by_role("button", name=name, exact=True).click()

        def start(place, **opts):
            page.evaluate("""opt => {
              localStorage.clear();
              const p=Object.assign(JohokuSchool.fresh(),{name:'田中',tidy:true,phone:'hidden'},opt);
              localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
            }""", {"place": place, **opts})
            page.reload()
            press("続きから")
            page.locator(f'#game[data-view="{place}"][data-graphics="3d"]').wait_for()

        def recover(view):
            scene = f'#game[data-view="{view}"][data-combat]'
            page.locator(scene).wait_for()
            page.wait_for_function("frame3D.state?.fight && frame3D.state.view==='"+view+"'")
            supported = page.evaluate("""() => {
              window.battle=frame3D.state.fight;
              window.ext=world.getContext('webgl2').getExtension('WEBGL_lose_context');
              if(ext)ext.loseContext();
              return !!ext;
            }""")
            assert supported, "Browser lacks WEBGL_lose_context"
            page.locator(scene+'[data-graphics="2d"]').wait_for()
            page.locator("#world").wait_for(state="hidden")
            assert not page.locator("dialog[open]").count()
            page.evaluate("ext.restoreContext()")
            page.locator(scene+'[data-graphics="3d"]').wait_for()
            page.wait_for_function("frame3D.scene.active && frame3D.state.fight===battle && "
                                   "frame3D.people.some(a=>a.kind==='hero')")
            assert not errors, errors

        # The station reading and name are masked together in the corner,
        # while the exits, player name and unrelated place names stay clear.
        page.set_viewport_size({"width": 390, "height": 844})
        start("road", name="上板橋", m=0, threat=None)
        for exit_name in ("南口", "北口"):
            if exit_name == "北口":
                press("北口ゲーセン")
            assert page.locator("#pupilName").inner_text() == "上板橋"
            assert "駅 "+exit_name in page.locator("#location").inner_text()
            for line in (["location", "detail"] if exit_name == "北口" else ["location"]):
                assert page.locator("#"+line).evaluate("""el=>{
                  const badge=el.querySelector('img');
                  if(!badge || !badge.alt.includes('カミイタバシ') || !badge.naturalWidth)return false;
                  const size=badge.getBoundingClientRect(),em=parseFloat(getComputedStyle(el).fontSize);
                  return size.width>em*2 && size.width<=em*3.5 && size.height<=em*1.5
                    && el.scrollWidth<=el.clientWidth;
                }"""), (engine, exit_name, line)
        page.set_viewport_size({"width": 1030, "height": 700})
        start("road", m=page.evaluate("JohokuRoute.stops[3].m"), threat=None)
        # The same place also appears in a longer school name, the SVG map
        # and its adjacent directions. Keep the useful part of each sign.
        assert "第四小学校沿い" in page.locator("#location").inner_text()
        assert page.locator("#location .stationBadge").count() == 1
        page.keyboard.press("m")
        route = page.locator("dialog[open] .routeMap")
        route.wait_for()
        assert route.locator("svg image").count() == 1
        assert "駅 南口" in route.locator("svg").text_content()
        assert route.locator("ol .stationBadge").count() >= 2
        assert not any(word in page.locator("dialog[open]").text_content() for word in ("上板橋", "カミイタバシ"))
        page.keyboard.press("Escape")

        # The students still mention the station during free exploration.
        # The field should be clear after the relay, even in the same spot.
        start("walk", year=4, stage=1, outside={"x": 302, "y": 148})
        page.keyboard.press("e")
        page.locator("#words").filter(has_text="改札").wait_for()
        assert page.locator("#words .stationBadge").count() == 1
        assert "上板橋" not in page.locator("#words").text_content()

        start("corridor", hall={"label": "中1A組"})
        press("メニュー")
        press("軽量表示にする")
        page.locator('#game[data-view=corridor][data-graphics="2d"]').wait_for()
        page.reload()
        press("続きから")
        page.locator('#game[data-view=corridor][data-graphics="2d"]').wait_for()
        press("メニュー")
        press("立体表示にする")
        page.locator('#game[data-view=corridor][data-graphics="3d"]').wait_for()
        page.keyboard.press("e")
        recover("study")
        page.keyboard.press("q")
        page.locator('#game[data-view=corridor]:not([data-combat])').wait_for()

        # Follow the same upstairs window in the office while walking past
        # the Pajero. The window used to turn into the grey floor below.
        start("walk", year=2, outside={"x": 276, "y": 496})
        page.evaluate("""()=>{
          const gl=world.getContext('webgl2'),pixel=new Uint8Array(4);
          const [,a,b]=JohokuCampus.site.office;
          const pane={x:a[0]+.225*(b[0]-a[0]),y:a[1]+.225*(b[1]-a[1])};
          window.panes=[];
          frame3D.onFrame=({scene,state,width,height})=>{
            const {y,moving}=state.trip.actor;
            if(!moving||y<482)return;
            const q=scene.project(pane,5.1);
            gl.readPixels(Math.round(q.x*world.width/width),world.height-1-Math.round(q.y*world.height/height),
                          1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
            panes.push([y,pixel[2]-pixel[0]]);
          };
        }""")
        page.keyboard.down("ArrowUp")
        try:
            page.wait_for_function("()=>frame3D.state.trip.actor.y<481")
        finally:
            page.keyboard.up("ArrowUp")
        panes=page.evaluate("panes")
        assert panes and all(blue>9 for y,blue in panes),(engine, "office glass disappeared", panes)

        start("walk", year=3, stage=2, outside={"x": 310, "y": 211})
        page.keyboard.down("ArrowUp")
        page.locator("#game[data-view=walk][data-combat]").wait_for()
        page.keyboard.up("ArrowUp")
        # The two projections differ in scale. Far from centre, a raw copy
        # of the combat coordinates would place the player inside a building.
        page.keyboard.down("ArrowRight")
        try:
            page.wait_for_function("()=>!frame3D.state.fight||frame3D.state.trip.actor.x>350")
        finally:
            page.keyboard.up("ArrowRight")
        assert page.evaluate("!!frame3D.state.fight"), "sidestepping on dirt must not force a retry"
        recover("walk")
        assert page.evaluate("frame3D.state.trip.actor.x>348")
        page.keyboard.down("ArrowDown")
        page.locator("#game[data-view=walk]:not([data-combat])").wait_for()
        page.keyboard.up("ArrowDown")

        start("road", m=196, threat=212, rivalType="bullies")
        page.keyboard.press("g")
        recover("road")
        assert page.evaluate("frame3D.state.p.m===212")
        assert not errors, errors
        print("PASS", engine, "graphics preference, context loss and recovery in class, on field and street", flush=True)
        browser.close()
