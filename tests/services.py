"""Enter the same four facilities on foot in both renderers. A switch must keep the same walker."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

url = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
def exercise(pw, engine):
    browser = pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
    page = browser.new_page(viewport={"width":1240,"height":800},has_touch=engine!="firefox",locale="ja-JP")
    page.set_default_timeout(15000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    observe(page)
    page.goto(url)

    def press(label):
        button=page.get_by_role("button",name=label,exact=True)
        button.click() if engine=="firefox" else button.tap()

    def tap(x,y):
        field=page.locator("#field").bounding_box()
        x,y=field["x"]+x*field["width"]/960,field["y"]+y*field["height"]/600
        (page.mouse.click if engine=="firefox" else page.touchscreen.tap)(x,y)

    for site,label,action in [("library","図書館","書架"),("hall","講堂","壇上"),
                              ("junior","中学棟の中庭","中庭"),("senior","高校棟の中庭","中庭")]:
        page.evaluate("""id=>{
          const H=JohokuHall,p=Object.assign(JohokuSchool.fresh(),{name:'鈴木',year:4,place:'corridor'});
          if(id==='hall'){
            p.place='walk';p.outside=JohokuWalk.spots.find(d=>d.id==='hall');
          }else{
            const s=H.services[id],label=H.floor(s.wing,s.floor).label;
            const door=H.create(label).doors.find(d=>d.link===id);
            p.hall={label,...H.inset(door,103)};
          }
          localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
          localStorage.setItem(JohokuSaves.key+'.graphics','classic');
        }""",site)
        page.reload()
        page.evaluate("""()=>{
          const original=JohokuHallArt.study;
          JohokuHallArt.study=(g,s,...args)=>{window.walked=s;return original(g,s,...args)};
        }""")
        press("続きから")
        origin="walk" if site=="hall" else "corridor"
        page.locator(f'#game[data-view={origin}][data-graphics="2d"]').wait_for()
        press(label+"に入る")
        page.locator('#game[data-view=study][data-graphics="2d"]').wait_for()
        page.wait_for_function("id => window.walked?.service===id",arg=site)
        tap(455,372)
        page.wait_for_function("() => Math.hypot(walked.actor.x-455,walked.actor.y-372)<3 && !walked.goal")
        start=page.evaluate("[walked.actor.x,walked.actor.y]")
        press(action+"を調べる")
        press("探索に戻る")
        assert page.evaluate("[walked.actor.x,walked.actor.y]")==start
        press("メニュー")
        press("立体表示にする")
        page.locator('#game[data-view=study][data-graphics="3d"]').wait_for()
        page.wait_for_function("() => frame3D.state?.inside===walked")
        assert page.evaluate("[walked.actor.x,walked.actor.y]")==start
        # A GPU reset must not eject the player, either.
        if site=="library":
            page.evaluate("""()=>{
              window.ext=world.getContext('webgl2').getExtension('WEBGL_lose_context');
              ext.loseContext();
            }""")
            page.locator('#game[data-view=study][data-graphics="2d"]').wait_for()
            assert page.evaluate("[walked.actor.x,walked.actor.y]")==start
            page.evaluate("ext.restoreContext()")
            page.locator('#game[data-view=study][data-graphics="3d"]').wait_for()
            page.wait_for_function("() => frame3D.state?.inside===walked")
        page.keyboard.down("ArrowUp")
        try:
            page.wait_for_function("() => walked.actor.y<358")
        finally:
            page.keyboard.up("ArrowUp")
        moved=page.evaluate("[walked.actor.x,walked.actor.y]")
        press("メニュー")
        press("軽量表示にする")
        page.locator('#game[data-view=study][data-graphics="2d"]').wait_for()
        assert page.evaluate("[walked.actor.x,walked.actor.y]")==moved
        tap(802,149)
        page.locator(f'#game[data-view={origin}][data-graphics="2d"]').wait_for()
        assert not errors, errors
        print(engine,site,"PASS")
    browser.close()

with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["chrome"]:
        exercise(pw, engine)
