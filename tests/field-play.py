"""Approach the real field and an ordinary classroom. No second entrance, battle page or start prompt."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw,engine).launch()
        # Firefox ignores physical mouse presses when touch emulation is enabled.
        touch=engine!="firefox"
        page = browser.new_page(viewport={"width":1280,"height":800},has_touch=touch,locale="ja-JP")
        errors = []
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.set_default_timeout(12000)
        page.goto(url)

        def tap(name):
            button=page.get_by_role("button",name=name,exact=True)
            button.tap() if touch else button.click()

        def restore(year,grade_stage,spot,lost=False):
            page.evaluate("""([year,stage,outside,lost]) => {
                stage=Math.min(stage,JohokuSchool.stages[year-1].length-1);
                const p = Object.assign(JohokuSchool.fresh(),{name:'直人',place:outside?'walk':'corridor',year,stage,outside,
                    hall:{label:'中1A組'},tidy:true,phone:'hidden',hp:150,maxHp:150});
                if(lost)JohokuSchool.lose(p,'turf','',true);
                localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
            }""",[year,grade_stage,spot,lost])
            page.reload()
            page.evaluate("""() => {
              window.seen={walk:0,rooms:[],phases:[],desks:0};
              for(const [api,method] of [[JohokuWalkArt,'draw'],[JohokuRooms,'draw'],[JohokuHallArt,'desk']]){
                const f=api[method]; if(!f)continue;
                api[method]=function(...args){
                  if(api===JohokuWalkArt)seen.walk++;
                  else if(api===JohokuRooms)seen.rooms.push(args[1]);
                  else seen.desks++;
                  return f.apply(this,args);
                }
              }
              const study=JohokuHall.study;
              JohokuHall.study=(...args)=>{
                const room=study(...args),go=room.go;
                seen.walkOrders=0;
                room.go=(...args)=>{seen.walkOrders++;go(...args)};
                return room;
              };
              const draw=JohokuPeople.draw;
              JohokuPeople.draw=(g,x,y,o)=>{
                if(o.kind==='enemy' && o.variant===1 && !game.hasAttribute('data-combat')){
                  const z=new DOMPoint(x,y-32).matrixTransform(g.getTransform());
                  const r=field.getBoundingClientRect();
                  seen.rival=[r.x+z.x*r.width/field.width,r.y+z.y*r.height/field.height];
                }
                if(o.kind==='teacher'&&o.coach==='recruit'){
                  const z=new DOMPoint(x,y-40).matrixTransform(g.getTransform());
                  const r=field.getBoundingClientRect();
                  seen.coach=[r.x+z.x*r.width/field.width,r.y+z.y*r.height/field.height];
                  field.dataset.coach='recruit';
                }
                if(o.kind==='hero'&&o.pose==='attack')field.dataset.hit='yes';
                return draw(g,x,y,o);
              };
              new MutationObserver(()=>seen.phases.push(game.dataset.view)).observe(game,{attributes:true,attributeFilter:['data-view']});
            }""")
            tap("続きから")

        def active(name):
            page.locator(f'#game[data-view={name}][data-combat]').wait_for()
            assert not page.locator('dialog[open]').count()
            assert not page.locator('[data-do=w2]').count()
            assert not page.locator('[data-do=venue]').count()
            assert not errors,errors

        def visible():
            return page.evaluate("""() => Array.from(dock.querySelectorAll('button')).filter(b=>{
              const r=b.getBoundingClientRect(),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;
              return r.left<0||r.right>innerWidth+.1||r.bottom>innerHeight||document.elementFromPoint(x,y)?.closest('button')!==b;
            }).map(b=>b.dataset.do)""")

        # Recovering the bag after a defeat is a chance to restock, not
        # permission to start the very same fight with empty hands.
        restore(6,3,{"x":291,"y":154},lost=True)
        tap("カバンを取りに行く")
        tap("受け取る")
        page.locator("#game[data-view=walk]").wait_for()
        page.wait_for_timeout(400)
        assert not page.locator("[data-combat]").count()
        tap("カバン")
        assert "素手" in page.locator("dialog[open]").inner_text()

        # Cancelling a trial inside the playing area must survive a reload.
        # Re-entering is a deliberate step, not a pop-up loop on the same tile.
        restore(4,2,{"x":291,"y":154})
        page.locator("#game[data-view=walk][data-errand]").wait_for()
        tap("離れる")
        page.locator("#game[data-view=walk]:not([data-errand])").wait_for()
        page.reload()
        tap("続きから")
        page.locator("#game[data-view=walk]").wait_for()
        page.wait_for_timeout(300)
        assert not page.locator("#game[data-errand]").count(), "the player's decision to leave was lost"
        page.keyboard.press("f")
        page.locator("#game[data-view=walk][data-errand]").wait_for()

        # Walk across a real boundary using the keyboard only. Guidance is not necessary.
        for year,stage in [(3,3),(4,0),(6,3)]:
            restore(year,stage,{"x":310,"y":211})
            frame=page.locator('#field').bounding_box()
            assert not page.locator('[data-combat]').count()
            page.keyboard.down('ArrowUp')
            active('walk')
            page.keyboard.up('ArrowUp')
            assert frame==page.locator('#field').bounding_box()
            assert page.evaluate("seen.walk>0 && !seen.rooms.length && seen.phases.every(k=>k==='walk')"),page.evaluate("seen")
            page.keyboard.down('ArrowDown')
            page.locator("#game[data-view=walk]:not([data-combat])").wait_for()
            page.keyboard.up('ArrowDown')
            assert not page.locator('dialog[open]').count()
            assert page.evaluate("!seen.rooms.length")
        # A tap on a visible student should follow the target all the way
        # from free walking to a real first swing, without a second tap.
        restore(4,0,{"x":310,"y":211})
        rival=page.evaluate("seen.rival")
        assert rival and not page.locator('[data-combat]').count(),rival
        page.touchscreen.tap(*rival) if touch else page.mouse.click(*rival)
        active("walk")
        page.locator("#field[data-hit]").wait_for()
        assert page.evaluate("!seen.rooms.length && seen.phases.every(k=>k==='walk')")
        assert not page.locator('dialog[open]').count()
        restore(1,0,None)
        tap("中1A組に入る")
        active('study')
        assert page.evaluate("seen.desks>=24 && seen.rooms.every(k=>k==='classroom')")
        for w,h in [(320,568),(390,844),(667,375),(844,390),(1024,768),(1280,800)]:
            page.set_viewport_size({"width":w,"height":h})
            page.wait_for_timeout(120)
            assert visible()==[],(w,h,visible())
        # Wait without pressing a key. The opponents approach of their
        # own accord, even if the player merely reads the opening line.
        page.locator("[data-do=object].emerald").wait_for(timeout=22000)
        # A long press can last through the winning hit. Its release must
        # never be treated as a second tap on a door, board or floor.
        page.locator("#field[data-coach=recruit]").wait_for()
        page.mouse.move(*page.evaluate("seen.coach"))
        page.mouse.down()
        page.locator("#field[data-hit]").wait_for(timeout=7500)
        page.locator('#game[data-view=study]:not([data-combat])').wait_for(timeout=48000)
        page.mouse.up()
        assert page.evaluate("seen.walkOrders")==0, "releasing attack issued a movement order"
        floor = page.locator("#field").bounding_box()
        page.mouse.click(floor["x"]+floor["width"]*.5,floor["y"]+floor["height"]*.55)
        assert page.evaluate("seen.walkOrders")==1, "first deliberate move after victory was lost"
        assert not page.locator('dialog[open]').count()
        assert page.evaluate("seen.phases.every(k=>['corridor','study'].includes(k))")
        assert not errors,errors
        print(engine,'PASS field approach, direct tap, walk away, unbroken classroom and reachable controls')
        browser.close()
