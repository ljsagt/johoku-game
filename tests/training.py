"""Enter the four sports rooms on foot, practise in place and walk back out."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from projection import observe

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width": 1280, "height": 800}, has_touch=True, locale="ja-JP")
        page.set_default_timeout(12000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        observe(page)
        page.goto(game)

        def at_entrance(club, mode, inquiry_year=0):
            page.evaluate("""([club, mode, inquiryYear])=>{
              const p=Object.assign(JohokuSchool.fresh(),{name:'鈴木',place:'walk',
                tidy:true,phone:'hidden',threat:null,year:6,level:14,
                owned:['stamp'],equipped:'stamp',ability:[3,0,0],hp:mode==='2d'?1:100});
              if(inquiryYear){p.year=inquiryYear;p.stage=1;}
              if(club==='basket'){
                const H=JohokuHall,label='共通棟3階',gym=H.create(label).doors.find(d=>d.link==='gym');
                p.place='corridor';
                p.hall={label,...H.inset(gym,103)};
              }else{
                p.outside=JohokuWalk.spots.find(s=>s.id===(club==='judo'?'budo':club));
              }
              localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
              localStorage.setItem(JohokuSaves.key+'.graphics',mode==='2d'?'classic':'auto');
            }""", [club, mode, inquiry_year])
            page.reload()
            # Observe the room actually painted by either renderer and the exact
            # instant combat starts, before the opponent takes its first step.
            page.evaluate("""()=>{
              const draw=JohokuHallArt.study,paint=JohokuRooms.draw,create=JohokuCombat.create;
              frame3D.onFrame=({state,people})=>{
                window.floorSeen=state.inside;
                const club=state.inside?.activity;
                if(club&&people.some(p=>p.sport===club||p.martial===club)){
                  if(state.fight)window.battleFloor=state.inside.floor;
                  else window.waitingSenior=club;
                }
              };
              JohokuHallArt.study=(ctx,room,...rest)=>{
                window.floorSeen=room;
                return draw(ctx,room,...rest);
              };
              JohokuRooms.draw=(ctx,kind,...rest)=>{
                if(document.querySelector('#game[data-combat]'))window.battleFloor=kind;
                return paint(ctx,kind,...rest);
              };
              window.xy=({x,y})=>[x,y];
              JohokuCombat.create=options=>{
                const fight=window.matchSeen=create(options);
                const senior=fight.frame.people.find(p=>p.chief).actor;
                window.startFrame=[options.kind===floorSeen.floor,fight.player===floorSeen.actor,
                  xy(fight.player),xy(senior)];
                return fight;
              };
            }""")
            page.locator("#start").tap()
            place = "corridor" if club == "basket" else "walk"
            page.locator(f'#game[data-view="{place}"][data-graphics="{mode}"]').wait_for()
            page.keyboard.press("e")
            page.locator("#game[data-view=study], dialog[open]").first.wait_for()
            assert page.locator("#game[data-view=study]:not([data-combat])").count(), (club, mode, "expected a walkable practice floor")
            assert not page.locator("dialog[open]").count(), (club, mode, "no forced conversation on entry")
            page.wait_for_function("id=>window.floorSeen?.activity===id", arg=club)
            assert page.evaluate("floorSeen.floor") == club+"Match"
            return place

        def tap_dialog(name):
            page.locator("dialog[open]").get_by_role("button", name=name, exact=True).tap()

        # A story lead does not turn the doorway into a forced conversation.
        for club, year, clue in (("judo", 1, "道着の刺繍"), ("archery", 4, "的紙の月")):
            at_entrance(club, "3d", year)
            page.keyboard.press("e")
            page.locator("dialog[open]").filter(has_text=clue).wait_for()
            tap_dialog("あとで来る")
            page.keyboard.press("f")
            page.locator("dialog[open]").get_by_role("button").filter(has_text=clue).tap()
            page.locator("#game[data-view=study] dialog[open]").filter(has_text=clue).wait_for()
            tap_dialog("名簿の裏に記録")
            assert page.evaluate("y=>JSON.parse(localStorage.getItem(JohokuSaves.key)).entries[y-1]", year) == [
                "budo" if club == "judo" else club]
            print("PASS", engine, club, "manual entry, optional clue and guided inquiry", flush=True)

        for mode in ("3d", "2d"):
            if mode == "2d":
                page.set_viewport_size({"width": 390, "height": 844})
            for club in ("basket", "archery", "judo", "kendo"):
                place = at_entrance(club, mode)
                page.keyboard.down("ArrowLeft")
                try:
                    page.wait_for_function("()=>floorSeen.actor.x < floorSeen.entry.start.x-90")
                finally:
                    page.keyboard.up("ArrowLeft")
                if mode == "3d":
                    page.keyboard.press("e")
                    tap_dialog("手合わせ")
                    assert page.evaluate("window.waitingSenior") == club, "the senior must appear while exploring"
                else:
                    page.keyboard.press("g")
                page.get_by_role("button", name="稽古開始", exact=True).wait_for()
                before = page.evaluate("[xy(floorSeen.actor),xy(floorSeen.partner)]")
                tap_dialog("稽古開始")
                page.locator('#game[data-view=study][data-combat]').wait_for()
                start = page.evaluate("startFrame")
                assert start == [True, True, *before], (club, mode, "combat moved to a separate arena", before, start)
                # Attack with a trained senior, then let the next tired pupil lose.
                # Either result should leave the door and free walking available.
                win = mode == "3d"
                if win:
                    page.keyboard.down("Space")
                try:
                    page.get_by_role("button", name="稽古を終える", exact=True).wait_for(timeout=30000)
                finally:
                    if win:
                        page.keyboard.up("Space")
                assert page.evaluate("matchSeen.status") == ("won" if win else "lost"), (club, mode)
                assert page.evaluate("window.battleFloor") == club+"Match", (club, mode, "wrong floor during practice")
                finish = page.evaluate("xy(matchSeen.player)")
                tap_dialog("稽古を終える")
                page.locator('#game[data-view=study]:not([data-combat])').wait_for()
                page.get_by_role("button", name="先輩と話す", exact=True).wait_for()
                assert page.evaluate("xy(floorSeen.actor)") == finish, (club, mode, "returned to the entrance")
                saved = page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key))")
                assert saved["hp"] == (100 if win else 1)
                assert (club in saved["sparred"]) == win
                page.keyboard.press("q")
                page.locator(f'#game[data-view="{place}"]').wait_for()
                assert not page.locator("dialog[open]").count()
                page.keyboard.press("e")
                page.locator('#game[data-view=study]:not([data-combat])').wait_for()
                assert not page.locator("dialog[open]").count(), "a rematch must remain optional"
                assert not errors, errors
                print("PASS", engine, mode, club, "enter, walk, spar in place, finish and leave", flush=True)
        browser.close()
