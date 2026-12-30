"""A beaten sparring partner stays where he fell until the next practice."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from projection import observe

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()


def exercise(browser, engine, mode):
    page = browser.new_page(viewport={"width": 1280, "height": 800}, has_touch=True, locale="ja-JP")
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    observe(page)
    page.goto(game)
    page.evaluate("""mode=>{
      const p=Object.assign(JohokuSchool.fresh(),{name:'鈴木',place:'walk',tidy:true,
        phone:'hidden',threat:null,year:6,level:14,owned:['stamp'],equipped:'stamp',
        ability:[3,0,0],hp:100,outside:JohokuWalk.spots.find(s=>s.id==='budo')});
      localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
      localStorage.setItem(JohokuSaves.key+'.graphics',mode==='2d'?'classic':'auto');
    }""", mode)
    page.reload()
    # Observe actual calls to both figure renderers. The combatant is retained
    # only in the test so we can compare the last hit to the exploration frame.
    page.evaluate("""mode=>{
      const create=JohokuCombat.create,study=JohokuHallArt.study,draw=JohokuPeople.draw;
      window.ticks=0;
      window.seen=[];
      window.positions=()=>seen.filter(p=>p.kind==='enemy'||p.pose==='down')
        .map(({x,y,dir,pose,moving,martial})=>({x,y,dir,pose,moving,martial}));
      window.project=a=>mode==='3d'?JohokuScene3D.space(frame3D.state).to(a):a;
      JohokuCombat.create=options=>{
        const match=window.matchSeen=create(options);
        window.senior=match.frame.people.find(p=>p.chief).actor;
        const paint=match.draw;
        match.draw=(...args)=>{ticks++;window.seen=[];return paint(...args);};
        return match;
      };
      JohokuHallArt.study=(ctx,inside,...args)=>{
        ticks++;window.seen=[];window.walker=inside.actor;
        return study(ctx,inside,...args);
      };
      JohokuPeople.draw=(ctx,x,y,look)=>{
        if(ctx.canvas.id==='field'&&mode==='2d')seen.push({...look,x,y});
        return draw(ctx,x,y,look);
      };
      frame3D.onFrame=({state,people})=>{
        ticks++;window.seen=people;window.walker=state.inside?.actor;
      };
    }""", mode)

    def fresh_frame():
        page.wait_for_function("n=>ticks>n+1", arg=page.evaluate("ticks"))
        assert not errors, errors
        return page.evaluate("positions()")

    def enter():
        page.keyboard.press("e")
        page.locator(f'#game[data-view=study][data-graphics="{mode}"]:not([data-combat])').wait_for()
        figures = fresh_frame()
        assert len(figures) == 1 and figures[0]["martial"] == "judo", ("entrance", figures)
        return figures[0]

    def spar():
        page.keyboard.press("g")
        page.get_by_role("button", name="稽古開始", exact=True).tap()
        page.locator("#game[data-view=study][data-combat]").wait_for()
        figures = fresh_frame()
        assert len(figures) == 1 and figures[0]["pose"] != "down", ("active partner", figures)

    page.locator("#start").tap()
    page.locator(f'#game[data-view=walk][data-graphics="{mode}"]').wait_for()
    waiting = enter()
    spar()
    page.keyboard.down("Space")
    try:
        finish = page.get_by_role("button", name="稽古を終える", exact=True)
        finish.wait_for(timeout=30000)
    finally:
        page.keyboard.up("Space")
    assert page.evaluate("matchSeen.status==='won' && senior.resolve===0")
    x, y = page.evaluate("()=>{ const {x,y}=project(senior);return [x,y]; }")
    assert (x, y) != (waiting["x"], waiting["y"]), "the opponent must have moved before falling"
    finish.tap()
    page.locator("#game[data-view=study]:not([data-combat])").wait_for()
    down = fresh_frame()
    assert len(down) == 1 and down[0]["pose"] == "down" and down[0]["moving"] is False, (mode, down)
    assert down[0]["martial"] == "judo", "the defeated boy still wears his club uniform"
    assert (down[0]["x"], down[0]["y"]) == (x, y), ("last hit", x, y, down)
    start = page.evaluate("walker.x")
    key = "ArrowLeft" if start > 480 else "ArrowRight"
    page.keyboard.down(key)
    try:
        # Walk long enough to exceed the old two-thirds-of-a-second fade.
        page.wait_for_function("x=>Math.abs(walker.x-x)>200", arg=start)
    finally:
        page.keyboard.up(key)
    assert fresh_frame() == down, "walking must neither move nor respawn the defeated partner"
    spar()
    page.keyboard.press("q")
    page.locator("#game[data-view=walk]").wait_for()
    assert enter()["pose"] != "down", "the interrupted rematch must not create a second defeat"
    page.close()
    print("PASS", engine, mode, "defeat at impact, walk, rematch, withdraw and return", flush=True)


with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        for mode in ("2d", "3d"):
            exercise(browser, engine, mode)
        browser.close()
