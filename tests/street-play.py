"""Walk into trouble on the real street, reload, fight, lose or run without switching maps."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

from projection import observe

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()

with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width": 1024, "height": 680}, locale="ja-JP")
        page.set_default_timeout(25000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        observe(page)
        road = page.locator("#game[data-view=road]:not([data-combat])")
        combat = page.locator("#game[data-view=road][data-combat]")

        def saved():
            return page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key))")

        def resume():
            page.reload()
            page.evaluate("""() => {
                window.seen = {views: [], targets: [], attack: false, charge: false};
                frame3D.onFrame = ({state, people}) => {
                    if (!seen.views.includes(state.view)) seen.views.push(state.view);
                    if (!state.encounter?.street) return;
                    if (!seen.targets.length) {
                        seen.targets = people.filter(a => a.key.startsWith('opponent')).map(a => a.kind);
                        seen.start = state.p.m;
                    }
                    if (people.some(a => a.kind === 'hero' && a.pose === 'attack')) seen.attack = true;
                    if (state.fight.frame.people.some(p => p.actor.cast?.type === 'dash')) seen.charge = true;
                };
            }""")
            page.get_by_role("button", name="続きから", exact=True).click()
            page.locator("#world").wait_for()
            page.wait_for_function("() => frame3D.count > 0 && frame3D.scene.active")
            assert not errors, errors

        def approach(spots, **fields):
            start, threat = spots
            page.goto(game)
            page.evaluate("""fields => {
                const p = Object.assign(JohokuSchool.fresh(), {name:'佐藤', place:'road', money:501}, fields);
                localStorage.clear();
                localStorage.setItem(JohokuSaves.key, JSON.stringify(p));
            }""", {"m": start, "threat": threat, "direction": 1 if start < threat else -1,
                   "rivalType": "bullies", **fields})
            resume()
            road.wait_for()
            page.keyboard.press("g")
            battle(threat, fields.get("rivalType") == "adult")

        def battle(threat, adult=False):
            combat.wait_for()
            page.wait_for_function("() => seen.targets.length > 0")
            assert not page.locator("dialog[open]").count()
            assert page.evaluate("seen.targets") == (["passer"] if adult else ["rival", "rival"])
            assert page.evaluate("seen.start") == threat
            assert saved()["m"] == saved()["threat"] == threat
            assert not page.locator("#dock [data-do=object], #dock [data-do=law], #dock [data-do=door]").count()

        def finish(*keys):
            for key in keys:
                page.keyboard.down(key)
            try:
                road.wait_for()
            finally:
                for key in reversed(keys):
                    page.keyboard.up(key)
            page.wait_for_function("() => !frame3D.state.fight")
            assert page.evaluate("seen.views") == ["road"]
            assert not page.locator("dialog[open]").count()
            assert not errors, errors
            p = saved()
            assert p["threat"] is None and p["place"] == "road" and p["stage"] == 0
            return p

        # Measure rendered movement in game time so frame rate and graphics load
        # cannot turn a walk into a run. The plazas use 24 drawing units per metre.
        for place in ["road","north","sweets"]:
            page.goto(game)
            page.evaluate("""place => {
              const p=Object.assign(JohokuSchool.fresh(),{place,name:'佐藤',m:65,threat:null});
              localStorage.clear();localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
            }""", place)
            resume()
            page.evaluate("""() => {
              let prev;
              frame3D.onFrame=({state:{view,hero,p,now}})=>{
                const [x,y]=view==='road'?[p.m,p.side]:[hero.plazaX,hero.plazaY];
                if(!window.pace&&prev&&hero.moving&&now>prev.now)
                  window.pace=Math.hypot(x-prev.x,y-prev.y)/(now-prev.now);
                prev={x,y,now};
              };
            }""")
            speeds=[]
            for key,arrow in [(None,"ArrowRight"),("ShiftLeft","ArrowLeft"),("ShiftRight","ArrowRight"),(None,"ArrowLeft")]:
                if key:
                    page.keyboard.down(key)
                page.evaluate("window.pace=0")
                page.keyboard.down(arrow)
                page.wait_for_function("() => window.pace > 0")
                page.keyboard.up(arrow)
                speeds.append(page.evaluate("window.pace"))
                if key:
                    page.keyboard.up(key)
            assert min(speeds[0],speeds[-1])>1.5*max(speeds[1:-1]),(place,speeds)
            if place=="road":
                for key,speed in [("g",17),("f",165)]:
                    page.keyboard.press(key)
                    page.keyboard.down("ShiftLeft")
                    page.evaluate("window.pace=0")
                    page.wait_for_function("() => window.pace > 0")
                    page.keyboard.up("ShiftLeft")
                    page.keyboard.press(key)
                    assert abs(page.evaluate("window.pace")-speed)<.01,(key,"automatic travel changed speed")

        # Reload the automatically written checkpoint, without reseeding a fight.
        approach((196, 212))
        resume()
        battle(212)
        p = finish("Space")
        assert page.evaluate("seen.attack")
        assert p["money"] == 501 and p["giveWay"] and not p["targeted"]
        assert p["encounters"] == 1
        page.wait_for_function("() => !frame3D.state.fight")
        assert page.evaluate("frame3D.people.filter(a=>a.pose==='down' && a.kind==='rival').length")==2

        # An unrelated adult on the homeward trip must not reset the bullies' memory.
        approach((339, 323), rivalType="adult", targeted=True)
        p = finish("Space")
        assert page.evaluate("seen.attack")
        assert p["targeted"] and not p["giveWay"] and p["money"] == 501 and p["encounters"] == 0
        page.wait_for_function("() => !frame3D.state.fight")
        assert page.evaluate("frame3D.people.filter(a=>a.pose==='down').map(a=>a.kind)")==["passer"]

        # Wait for the actual charge to land. Only the first loss may take money.
        approach((202, 218), hp=1)
        before = saved()
        p = finish()
        assert page.evaluate("seen.charge")
        assert p["money"] == 250 and p["hp"] == 50 and p["targeted"]
        assert p["weapons"] == before["weapons"] and p["bag"] is None
        resume()
        road.wait_for()
        assert page.evaluate("frame3D.state.p.money === 250 && frame3D.state.p.targeted")
        assert saved()["encounters"] == 1 and saved()["threat"] is None

        # On this stretch the station is above the player on the screen.
        approach((225, 241))
        p = finish("ArrowUp")
        assert p["m"] <= 233 and p["targeted"] and p["money"] == 501
        assert p["encounters"] == 1 and not p["giveWay"]
        page.close()
        browser.close()
        print("PASS", engine, "street combat, checkpoint, adult, persistent loss and escape", flush=True)
