"""Approach the relay coach, escape, win and return to a clear field in both renderers."""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright
from projection import observe

url = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()


def exercise(browser, engine, mode):
    touch = engine != 'firefox'
    page = browser.new_page(viewport={"width": 1280, "height": 800}, has_touch=touch, locale='ja-JP')
    page.set_default_timeout(14000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    observe(page)
    page.goto(url)

    def resume(x, y, legacy=False):
        page.evaluate("""([mode, x, y, legacy])=>{
          const p=Object.assign(JohokuSchool.fresh(),{name:'直人',place:'walk',year:4,
            outside:{x,y},hp:125,maxHp:125,level:7,tidy:true,phone:'hidden',threat:null});
          if(legacy)Object.assign(p,{curriculum:4,stage:2,entries:[[],[],[],['common','south'],[],[]]});
          localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
          localStorage.setItem(JohokuSaves.key+'.graphics',mode==='2d'?'classic':'auto');
        }""", [mode,x,y,legacy])
        page.reload()
        # Observe the active renderers, never advance a timer or issue an in-game order here.
        page.evaluate("""()=>{
          window.seen={count:0,walkOnly:true};
          function read(trip,p,fight,hero,opponents){
            ++seen.count;
            seen.walkOnly&&=game.dataset.view==='walk';
            seen.trip=trip;seen.stage=p.stage;seen.fight=fight;
            if(!fight&&opponents.length)seen.rival=opponents.find(a=>a.variant===1)?.tap;
            if(fight){
              seen.battle=fight;
              seen.swung||=hero?.pose==='attack';
              seen.coach||=fight.frame.people.some(a=>a.chief&&a.appearance.kind==='teacher'&&a.appearance.coach==='turf');
              seen.target=opponents.find(a=>a.pose!=='down')?.tap;
            }
          }
          const art=JohokuWalkArt,draw=art.draw,person=JohokuPeople.draw;
          let people=[],sign;
          const g=field.getContext('2d'),fill=g.fillText;
          g.fillText=function(text,x,y,...rest){
            if(text==='土のグラウンド'){
              const pt=g.getTransform().transformPoint({x,y}),r=field.getBoundingClientRect();
              sign=[r.left+pt.x*r.width/field.width,r.top+pt.y*r.height/field.height];
            }
            return fill.call(this,text,x,y,...rest);
          };
          JohokuPeople.draw=(g,x,y,look)=>{
            if(g.canvas===field){
              const pt=g.getTransform().transformPoint({x,y:y-look.height*.5});
              const r=field.getBoundingClientRect();
              people.push({...look,tap:[r.left+pt.x*r.width/field.width,r.top+pt.y*r.height/field.height]});
            }
            return person(g,x,y,look);
          };
          art.draw=(g,w,h,trip,p,time,objective,album,fight,...rest)=>{
            people=[];sign=null;
            draw(g,w,h,trip,p,time,objective,album,fight,...rest);
            read(trip,p,fight,people.find(a=>a.kind==='hero'),people.filter(a=>a.kind==='enemy'));
            seen.covered=!!sign&&people.some(a=>a.kind==='enemy'&&
              Math.abs(a.tap[0]-sign[0])<98&&Math.abs(a.tap[1]-sign[1])<55);
          };
          frame3D.onFrame=({state,people,screen})=>{
            if(state.view!=='walk')return;
            const enemies=people.filter(a=>a.kind==='enemy').map(a=>({...a,tap:screen(
              state.fight?JohokuLocations3D.worldToPitch(a):JohokuLocations3D.plan(a),.82)}));
            read(state.trip,state.p,state.fight,people.find(a=>a.kind==='hero'),enemies);
          };
        }""")
        page.locator('#start').click()
        page.locator(f'#game[data-view=walk][data-graphics="{mode}"]').wait_for()
        page.wait_for_function("()=>seen.count>1")
        assert not errors, errors

    def shot(name):
        if os.environ.get('FIELD_SHOTS'):
            page.screenshot(path=str(Path(os.environ['FIELD_SHOTS']) / f'{mode}-{name}.png'))

    def tap(q):
        x,y = q[:2]
        assert 0<x<page.viewport_size['width'] and 0<y<page.viewport_size['height'],q
        assert page.evaluate('([x,y])=>document.elementFromPoint(x,y)?.id', [x,y])=='field',q
        page.touchscreen.tap(x,y) if touch else page.mouse.click(x,y)

    # A visible armband is tappable just outside the true approach ellipse.
    resume(305,166)
    assert page.evaluate('!seen.fight && !!seen.rival')
    shot('approach')
    assert not page.evaluate('seen.covered'), 'the field sign covered an armband'
    tap(page.evaluate('seen.rival'))
    page.wait_for_function('()=>!!seen.fight && !!seen.swung')
    assert page.evaluate('seen.walkOnly && seen.fight.frame.leader==="肉"')
    shot('fight')
    # Flee through the handball end of the pitch, going past the old boundary.
    page.keyboard.down('ArrowDown')
    try:
        page.wait_for_function('()=>seen.trip.actor.y>190')
        assert page.evaluate('seen.fight===seen.battle')
        page.wait_for_function('()=>!seen.fight')
    finally:
        page.keyboard.up('ArrowDown')
    assert page.evaluate('seen.walkOnly && !JohokuWalk.onField(seen.trip.actor) && seen.stage===0')

    resume(296.5,151)
    page.wait_for_function('()=>seen.target')
    assert "肉「６人ずつ２組" in page.locator('#words').inner_text()
    assert '根上' not in page.locator('#words').inner_text()
    tap(page.evaluate('seen.target'))
    page.wait_for_function('()=>seen.swung')
    page.keyboard.down('Space')
    checked_order=False
    try:
        for _ in range(140):
            state=page.evaluate("""()=>seen.fight?[seen.fight.areaWait,seen.fight.specialWait,
                                 +health.textContent.split(' ')[1]]:null""")
            if not state:
                break
            if not checked_order and page.locator('[data-do=object].emerald').count():
                page.keyboard.press('v')
                assert '全員アンカー' in page.locator('dialog[open]').inner_text()
                page.get_by_role("button",name="最初の人は誰につなぎますか？").click()
                page.keyboard.up('Space')
                page.keyboard.down('Space')
                checked_order=True
            if not state[0]:
                page.keyboard.press('2')
            if not state[1]:
                page.keyboard.press('5')
            if state[2]<49:
                page.keyboard.press('4')
            page.wait_for_timeout(230)
    finally:
        page.keyboard.up('Space')
    assert not errors, errors
    assert checked_order, 'the first encounter has its own relay call'
    assert page.evaluate('seen.walkOnly && seen.coach && seen.stage===1 && seen.battle.status==="won"')
    assert page.evaluate("""()=>seen.trip.fallen.length && seen.trip.fallen.every(p=>
        seen.battle.frame.people.some(({actor})=>actor.retired!=null &&
        Math.hypot(actor.x-JohokuLocations3D.pitch.locate(p).x,
                   actor.y-JohokuLocations3D.pitch.locate(p).y)<.01))""")
    shot('won')

    # An old save paused on the ticket gates should open at the same location,
    # with the relay cleared and guidance directly to the art teacher.
    for legacy in (False,True):
        if legacy:
            resume(296.5,151,legacy=True)
        assert page.evaluate('seen.walkOnly && !seen.fight && seen.stage===1')
        assert "美術室" in page.locator("#dock [data-do=guide]").inner_text()
        assert "改札" not in page.locator("#location").inner_text()
    assert not page.locator('dialog[open]').count()
    assert not errors,errors
    print('PASS',engine,mode,'approach, retreat, relay coach, fallen coordinates and old field save',flush=True)
    page.close()


with sync_playwright() as pw:
    for engine in sys.argv[1:] or ['webkit']:
        browser = pw.chromium.launch(channel='chrome') if engine=='chrome' else getattr(pw,engine).launch()
        for mode in ('2d','3d'):
            exercise(browser,engine,mode)
        browser.close()
