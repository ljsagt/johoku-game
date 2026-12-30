"""Play the same high-school match and ticket challenge in both field renderers."""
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

    def resume(stage, x, y):
        page.evaluate("""([mode, stage, x, y])=>{
          const p=Object.assign(JohokuSchool.fresh(),{name:'直人',place:'walk',year:4,stage,
            outside:{x,y},hp:125,maxHp:125,level:7,tidy:true,phone:'hidden',threat:null});
          localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
          localStorage.setItem(JohokuSaves.key+'.graphics',mode==='2d'?'classic':'auto');
        }""", [mode,stage,x,y])
        page.reload()
        # Observe the active renderers, never advance a timer or issue an in-game order here.
        page.evaluate("""()=>{
          window.seen={count:0,walkOnly:true};
          function read(trip,p,fight,errand,hero,opponents){
            ++seen.count;
            seen.walkOnly&&=game.dataset.view==='walk';
            seen.trip=trip;seen.stage=p.stage;seen.fight=fight;seen.errand=errand;
            if(!fight&&opponents.length)seen.rival=opponents.find(a=>a.variant===1)?.tap;
            if(fight){
              seen.battle=fight;
              seen.swung||=hero?.pose==='attack';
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
            if(text.includes('番改札')&&(this.textAlign!=='center'||this.textBaseline!=='middle'))
              seen.badCaption=true;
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
          art.draw=(g,w,h,trip,p,time,objective,album,action,...rest)=>{
            people=[];sign=null;
            draw(g,w,h,trip,p,time,objective,album,action,...rest);
            const fight=action?.player?action:null,errand=fight?null:action;
            const r=field.getBoundingClientRect(),cam=art.pitch.camera(trip.actor,w,h);
            read(trip,p,fight,errand,people.find(a=>a.kind==='hero'),people.filter(a=>a.kind==='enemy'));
            seen.covered=!!sign&&people.some(a=>a.kind==='enemy'&&
              Math.abs(a.tap[0]-sign[0])<98&&Math.abs(a.tap[1]-sign[1])<55);
            const t=errand?.targets.find(a=>a.active);
            if(t){
              const q=cam.project(t);
              const y=q.y-(t.kind==='gate'?66:51);
              seen.gate=[r.left+q.x*r.width/w,r.top+y*r.height/h,t.label];
            }
          };
          frame3D.onFrame=({state,people,screen})=>{
            if(state.view!=='walk')return;
            const enemies=people.filter(a=>a.kind==='enemy').map(a=>({...a,tap:screen(
              state.fight?JohokuLocations3D.worldToPitch(a):JohokuLocations3D.plan(a),.82)}));
            read(state.trip,state.p,state.fight,state.errand,people.find(a=>a.kind==='hero'),enemies);
            const t=state.errand?.targets.find(a=>a.active);
            if(t)seen.gate=[...screen(t,t.kind==='gate'?1.72:.8),t.label];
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
    resume(0,305,166)
    assert page.evaluate('!seen.fight && !!seen.rival')
    shot('approach')
    assert not page.evaluate('seen.covered'), 'the field sign covered an armband'
    tap(page.evaluate('seen.rival'))
    page.wait_for_function('()=>!!seen.fight && !!seen.swung')
    assert page.evaluate('seen.walkOnly && seen.fight.frame.leader==="カノ"')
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

    resume(0,296.5,151)
    page.wait_for_function('()=>seen.target')
    tap(page.evaluate('seen.target'))
    page.wait_for_function('()=>seen.swung')
    page.keyboard.down('Space')
    try:
        for _ in range(140):
            state=page.evaluate("""()=>seen.fight?[seen.fight.areaWait,seen.fight.specialWait,
                                 +health.textContent.split(' ')[1]]:null""")
            if not state:
                break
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
    assert page.evaluate('seen.walkOnly && seen.stage===1 && seen.battle.status==="won"')
    assert page.evaluate("""()=>seen.trip.fallen.length && seen.trip.fallen.every(p=>
        seen.battle.frame.people.some(({actor})=>actor.retired!=null &&
        Math.hypot(actor.x-JohokuLocations3D.pitch.locate(p).x,
                   actor.y-JohokuLocations3D.pitch.locate(p).y)<.01))""")
    shot('won')

    resume(2,296.5,151)
    page.wait_for_function('()=>seen.gate')
    shot('gates')
    assert not page.evaluate('seen.badCaption'), 'center the caption in the ticket plaque'
    done=set()
    for _ in range(70):
        target=page.evaluate('seen.errand && seen.gate')
        if not target:
            break
        done.add(target[2])
        tap(target)
        page.wait_for_timeout(300)
    assert not errors,errors
    assert {'１番改札','２番改札','３番改札'}<=done,done
    assert page.evaluate('seen.walkOnly && !seen.errand && seen.stage===3')
    assert not page.locator('dialog[open]').count()
    print('PASS',engine,mode,'approach, touch, retreat, victory, fallen coordinates and three ticket gates',flush=True)
    page.close()


with sync_playwright() as pw:
    for engine in sys.argv[1:] or ['webkit']:
        browser = pw.chromium.launch(channel='chrome') if engine=='chrome' else getattr(pw,engine).launch()
        for mode in ('2d','3d'):
            exercise(browser,engine,mode)
        browser.close()
