"""Guide and manual travel both cross the outdoor landing. Opening a map must not move the pupil."""
from pathlib import Path
from projection import observe
import sys
from playwright.sync_api import sync_playwright

url=(Path(__file__).resolve().parents[1]/'johoku-game.html').as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ['webkit']:
        b=pw.chromium.launch(channel='chrome') if engine=='chrome' else getattr(pw,engine).launch()
        p=b.new_page(viewport={"width":844,"height":390},has_touch=engine!='firefox',locale="ja-JP")
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(9000)
        observe(p)
        p.goto(url)
        def choose(name):
            btn=p.get_by_role('button',name=name,exact=True)
            btn.click() if engine=='firefox' else btn.tap()
        def resume():
            p.reload()
            choose('続きから')
        def place():
            return p.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")
        p.evaluate("""()=>{
          const s=Object.assign(JohokuSchool.fresh(),{name:'橋本',year:3,place:'campus',
            hall:JohokuHall.fromEntrance('common','atrium').position,hp:52});
          localStorage.setItem('johoku.rokunen.v1',JSON.stringify(s));
        }""")
        resume()
        p.locator('#game[data-view=corridor]').wait_for()
        pos=place()['hall']
        choose('校内図')
        p.locator('#game[data-view=corridor] #sheet.atlas[open]').wait_for()
        assert place()['hall']==pos
        resume()
        p.locator('#game[data-view=corridor]').wait_for()
        assert not p.locator('dialog[open]').count()
        assert place()['hall']==pos
        choose('吹き抜けに出る')
        p.locator('#game[data-view=walk]').wait_for()
        assert place()['outside']['x']<250 and 'hall' not in place()
        # Moving toward the right-hand door should bring us to the high school.
        p.keyboard.down('ArrowRight')
        try:
            p.locator("#game[data-view=corridor] #chapter").filter(has_text='高校棟　2階').wait_for()
        finally:
            p.keyboard.up('ArrowRight')
        assert place()['hall']['label'].startswith(('高','中3'))
        # Follow a cross-wing destination, and record the actual path, not just the label.
        p.evaluate("""()=>{
            window.crossed=[];
            const record=()=>{
              const s=frame3D.state;
              if(s?.view==='walk')crossed.push([s.trip.actor.x,s.trip.actor.y]);
              requestAnimationFrame(record);
            };
            record();
        }""")
        p.keyboard.press("k")
        p.locator('#game[data-view=study] #location').filter(has_text='図書館').wait_for(timeout=35000)
        assert p.evaluate("frame3D.state.inside.service==='library'")
        x=p.evaluate('crossed.map(a=>a[0])')
        assert len(x)>5 and x[0]>282 and min(x)<250 and any(261<u<271 for u in x),x
        choose('廊下へ')
        p.locator('#game[data-view=corridor]').wait_for()
        assert '共通棟　2階' in p.locator('#chapter').inner_text()
        # A wing chosen by name used to go downstairs and all the way around
        # to the first-floor front entrance, unlike guidance to a classroom.
        for name,wing in [('高校棟','senior'),('中学棟','junior')]:
            p.reload()
            p.evaluate("""()=>{
              const s=Object.assign(JohokuSchool.fresh(),{name:'橋本',year:3,place:'walk',
                outside:JohokuWalk.spots.find(a=>a.id==='passage')});
              localStorage.setItem('johoku.rokunen.v1',JSON.stringify(s));
            }""")
            resume()
            p.locator('#game[data-view=walk]').wait_for()
            p.evaluate("""()=>{
              window.route=[];
              frame3D.onFrame=({state:s})=>{
                if(s.view==='walk')route.push(['outside',s.trip.actor.x,JohokuWalk.onLanding(s.trip.actor)?2:1]);
                if(s.view==='corridor')route.push([s.hall.anchor.wing,s.hall.actor.x,s.hall.anchor.floor]);
              };
            }""")
            choose('行き先')
            choose(name)
            p.wait_for_function("wing=>route.some(a=>a[0]===wing)",arg=wing,timeout=35000)
            route=p.evaluate("route")
            assert all(floor==2 for _,_,floor in route),route[-4:]
            common=[x for w,x,_ in route if w=='common']
            if wing=='junior':
                assert len(common)>5 and max(common)-min(common)>1300,common
            else:
                assert not common,common
            assert not p.evaluate('!!frame3D.state.itinerary')
        # Return on foot, then tap the actual second-floor entrance across the landing.
        choose('共通棟へ')
        p.locator("#game[data-view=corridor] #chapter").filter(has_text='共通棟　2階').wait_for()
        p.keyboard.down('ArrowRight')
        try:
            p.locator('#game[data-view=walk]').wait_for(timeout=18000)
        finally:
            p.keyboard.up('ArrowRight')
        assert p.evaluate('JohokuWalk.onLanding(frame3D.state.trip.actor)')
        entry=p.evaluate("frame3D.screen(JohokuWalk.upper.senior)")
        p.mouse.click(*entry) if engine=='firefox' else p.touchscreen.tap(*entry)
        p.locator("#game[data-view=corridor] #chapter").filter(has_text='高校棟　2階').wait_for()
        assert not errors,errors
        b.close()
        print(engine,"PASS map resume, manual crossing and guided crossing via 2F",len(x),"draws")
