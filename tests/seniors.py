"""A senior's classroom is safe to walk past. Each actual visit requires a new win."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, locale="ja-JP")
        page.set_default_timeout(15000)
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        observe(page)
        page.goto(game)
        dialog = page.locator("dialog[open]")
        combat = page.locator("#game[data-view=study][data-combat]")
        speech = page.locator("#speech[data-do=story]")

        def tap(text):
            page.get_by_role("button", name=text, exact=True).tap()

        def view(name):
            page.locator(f"#game[data-view={name}]").wait_for()

        def at_door(label):
            hall = page.locator("#game[data-view=corridor]:not([data-guiding]):not([data-stairs])")
            hall.get_by_role("button", name=label+"に入る", exact=True).wait_for(timeout=45000)

        def saved():
            return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

        def outside(label, year=1, hp=85):
            page.evaluate("""([label, year, hp]) => {
                const pupil = JohokuSchool.fresh();
                Object.assign(pupil, {name:'北野', place:'corridor', year, hp, chalk:3,
                    hall:JohokuHall.create(label).position});
                localStorage.setItem('johoku.rokunen.v1', JSON.stringify(pupil));
            }""", [label, year, hp])
            page.reload()
            # The Canvas renderer uses a different projection and viewport.
            page.evaluate("""()=>{
              const draw=JohokuHallArt.draw;
              JohokuHallArt.draw=(g,w,height,h,...args)=>{
                if(h.near){
                  const p=JohokuHallArt.project(h,w,height,h.near.x,h.near.y);
                  const r=field.getBoundingClientRect();
                  window.canvasDoor=[r.x+p.x*r.width/w,r.y+p.y*r.height/height];
                }
                return draw(g,w,height,h,...args);
              };
            }""")
            tap("続きから")
            view("corridor")
            assert label in page.locator("#location").inner_text() and not dialog.count()

        def challenge(label):
            combat.wait_for()
            duty = page.evaluate("label => JohokuHall.duty(label)", label)
            assert not dialog.count(), "a senior should engage as soon as the pupil enters"
            assert duty+"先輩" in speech.inner_text() and label in page.locator("#chapter").inner_text()
            assert label+"の先輩を倒せ" in page.locator("#location").inner_text()
            for cmd in ("board", "object", "law", "door"):
                assert not page.locator(f"#dock [data-do={cmd}]").count(), cmd
            for cmd in ("road", "area", "special", "fire"):
                assert page.locator(f"#dock [data-do={cmd}]").is_enabled(), cmd
            assert page.locator("#dock [data-do=fire]").evaluate("""b => {
                const r=b.getBoundingClientRect();
                return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
            }"""), "the attack key must be reachable on a phone"

        # Check every class at every player grade, including 高入生 and all four 選抜.
        rooms = page.evaluate("""() => JohokuCampus.classrooms.map(r => {
            const hall = JohokuHall.create(r.label);
            const grades = [1,2,3,4,5,6].filter(year=>JohokuHall.senior(hall.near,year));
            const other = hall.doors.some(d=>!d.year && JohokuHall.senior(d,1));
            return [r.label,r.year,grades,other];
        })""")
        assert len(rooms) == 45
        for label, year, grades, other in rooms:
            expected = [] if label in ("中3F組", "高1F組", "高2I組", "高3I組") else list(range(1, year))
            assert grades == expected and not other, (label, grades)

        for label, year in (("中1B組", 1), ("高1H組", 5), ("中3F組", 1), ("高1F組", 1), ("高2I組", 1), ("高3I組", 1)):
            outside(label, year)
            assert "上級生と戦闘" not in page.locator("#detail").inner_text()
            tap(label+"に入る")
            view("study")
            assert not combat.count() and not dialog.count(), label

        outside("中2D組")
        assert "上級生と戦闘" in page.locator("#detail").inner_text()
        # The lower arm of the junior U reads F, E, D from the left.
        page.keyboard.down("ArrowLeft")
        try:
            page.get_by_role("button", name="中2E組に入る").wait_for()
        finally:
            page.keyboard.up("ArrowLeft")
        view("corridor")
        assert not dialog.count()
        first = saved()
        tap("中2E組に入る")
        challenge("中2E組")
        speech.tap()
        assert "先輩に勝ってから黒板" in dialog.inner_text() and "角か階段" in dialog.inner_text()
        tap("戻る")
        for key in ("r", "e"):
            page.keyboard.press(key)
        assert combat.count() and not dialog.count()
        assert "チョーク 3本" in page.locator("#detail").text_content()
        assert "85 / 100" in page.locator("#health").text_content()
        page.keyboard.press("Escape")
        assert "廊下へ戻る" not in dialog.inner_text()
        tap("戦闘をやり直す")
        tap("入口へ")
        view("corridor")
        assert not dialog.count()

        page.keyboard.press("e")
        challenge("中2E組")
        page.keyboard.down("Space")
        try:
            for _ in range(200):
                if not combat.count():
                    break
                if int(page.locator("#health").text_content().split()[1]) < 50:
                    page.keyboard.press("4")
                page.wait_for_timeout(200)
        finally:
            page.keyboard.up("Space")
        page.locator("#game[data-view=study]:not([data-combat])").wait_for()
        assert not dialog.count() and "中2E組" in page.locator("#location").inner_text()
        assert "通ってよし" in page.locator("#toast").inner_text()
        won = saved()
        for key in ("year", "stage", "won", "practiced", "level", "points", "money", "owned"):
            assert won[key] == first[key], key
        assert won["chalk"] == 3, "entry and victory must not replenish supplies"
        tap("黒板を調べる")
        tap("教室に戻る")
        assert saved()["chalk"] == 12
        tap("廊下へ")
        # Pressing ↑ during the walk out would cancel it inside the classroom.
        at_door("中2E組")
        page.keyboard.down("ArrowUp")
        try:
            combat.wait_for()
        finally:
            page.keyboard.up("ArrowUp")
        challenge("中2E組")

        # Q leads to the door, not a free retreat. Continue running past
        # the pursuers until the actual north stairs end the encounter.
        outside("中2D組")
        tap("中2D組に入る")
        challenge("中2D組")
        page.evaluate("""()=>{
          window.retreat=[];
          frame3D.onFrame=({people,state})=>{
            if(state.view!=='corridor')return;
            for(const a of people)if(a.returning)
              retreat.push([a.x,a.y,a.dir,a.moving,a.year]);
          };
        }""")
        page.keyboard.press("q")
        combat.locator("#dock [data-do=road]").wait_for(state="detached")
        assert combat.count() and "角か階段" in page.locator("#location").inner_text()
        page.keyboard.down("Shift")
        page.keyboard.down("ArrowRight")
        try:
            # Clear the doorway on foot. Sprint once a pursuer is two metres
            # down the hall, so his turn stays on the narrow phone screen.
            if page.evaluate("frame3D.scene.active"):
                page.wait_for_function("""()=>{
                  const {encounter,fight,hall,inside}=frame3D.state;
                  const door=hall.doors.find(d=>d.label===inside?.label);
                  return fight?.frame.people.some(({actor:a})=>a.resolve&&encounter.inHall(a)&&
                    encounter.toHall(a).x>door.x+2*JohokuHall.scale);
                }""")
            page.keyboard.up("Shift")
            view("corridor")
        finally:
            page.keyboard.up("ArrowRight")
            page.keyboard.up("Shift")
        assert not dialog.count() and saved()["chalk"] == 3 and saved()["hp"] <= 85
        if page.evaluate("frame3D.scene.active"):
            assert page.evaluate("frame3D.state.hall.onCorner(frame3D.state.hall.actor)")
            page.wait_for_function("()=>retreat.some(a=>a[3])")
            assert page.evaluate("""()=>{
              const [x,y,dir]=retreat[0];
              return retreat.some(a=>a[4]===2&&!a[3]&&a[0]===x&&a[1]===y&&Math.abs(a[2]-dir)>.1);
            }"""), "the pursuing senior must turn around in view before walking back"

        # A new-entrant senior can cause a real loss, but cannot confiscate weapons.
        outside("高1G組", 3, 1)
        assert "上級生と戦闘" in page.locator("#detail").inner_text()
        before = saved()
        # Hit the actual side-facing door. A fixed percentage of the old
        # corridor camera would point at a different wall on this floor.
        u,v=page.evaluate("""()=>{
          const a=frame3D.state?.hall?.near;
          return a?frame3D.screen(a,.97):canvasDoor;
        }""")
        assert page.evaluate("([u,v])=>document.elementFromPoint(u,v)?.id==='field'",[u,v])
        page.touchscreen.tap(u,v)
        challenge("高1G組")
        view("nurse")
        assert "上級生" in dialog.inner_text()
        lost = saved()
        assert lost["money"] < before["money"] and lost["bald"]
        assert lost["weapons"] == before["weapons"] and not lost["bag"].get("confiscated")
        assert lost["bag"]["label"] == "高1G組" and lost["stage"] == before["stage"]
        page.reload()
        tap("続きから")
        view("nurse")
        tap("カバンを取りに行く")
        assert "高1G組の前の廊下" in dialog.inner_text()
        tap("受け取る")
        at_door("高1G組")
        assert not dialog.count() and saved()["bento"] == before["bento"]
        tap("高1G組に入る")
        challenge("高1G組")
        page.keyboard.press("Escape")
        page.close()
        assert not errors, errors
        browser.close()
        print("PASS", engine, "45 classes × six grades, safe passing, pursuit, retry, win and loss", flush=True)
