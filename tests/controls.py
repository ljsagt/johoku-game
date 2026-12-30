"""Native two-finger gestures and mouse chords. Chrome's touch protocol drives the actual DOM."""
from pathlib import Path
import sys
from projection import observe
from playwright.sync_api import sync_playwright

url=(Path(__file__).resolve().parents[1]/'johoku-game.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    page=browser.new_page(viewport={'width':820,'height':900},locale='ja-JP',has_touch=True,is_mobile=True)
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    observe(page)
    page.goto(url)
    flat='2d' in sys.argv
    if flat:
        page.get_by_role('button',name='2D 軽量',exact=True).tap()
    device=page.context.new_cdp_session(page)

    def touch(kind,*points):
        device.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[
            {'x':round(x),'y':round(y),'id':i,'force':1} for i,(x,y) in enumerate(points,1)]})

    def start(shift=False):
        page.evaluate("""()=>{
            const s=Object.assign(JohokuSchool.fresh(),{name:'学徒',place:'corridor',hp:500,maxHp:500,
               hall:JohokuHall.create('中1A組').position});
            localStorage.setItem(JohokuSaves.key,JSON.stringify(s));
        }""")
        page.reload()
        page.evaluate("""()=>{
            const make=JohokuCombat.create;
            JohokuCombat.create=(...args)=>window.currentFight=make(...args);
        }""")
        page.get_by_role('button',name='続きから').tap()
        page.locator('#game[data-view=corridor]').wait_for()
        if shift:
            page.keyboard.down('ShiftLeft')
        page.keyboard.press('e')
        page.locator('#dock [data-do=fire]').wait_for()
        assert page.locator('#game').get_attribute('data-graphics')==('2d' if flat else '3d')
        page.wait_for_function("()=>window.currentFight")
        page.evaluate("""()=>{
            window.inputs=[];
            const f=currentFight, step=f.step;
            f.step=(dt,i)=>{
                inputs.push({...i,target:i.target&&[i.target.x,i.target.y]});
                return step(dt,i);
            };
        }""")

    for slot in ('fire','secondary'):
        start()
        b=page.locator('#dock [data-do='+slot+']').bounding_box()
        key=(b['x']+b['width']/2,b['y']+b['height']/2)
        initial=(630,358)
        touch('Start',initial)
        page.wait_for_function("()=>inputs.some(i=>i.target)")
        touch('Start',initial,key)
        touch('Move',(480,265),key)
        page.wait_for_timeout(180)
        touch('End')
        orders=page.evaluate("inputs.filter(i=>i.fire&&i.target)")
        assert orders and orders[-1]['secondary']==(slot=='secondary'),(slot,'attack cancelled another finger')
        assert orders[-1]['target']!=page.evaluate("inputs.find(i=>i.target).target"),'held finger can keep dragging'
        page.wait_for_function("()=>!inputs.at(-1).fire")
    # An instant skill has its own cooldown and must work without lifting the attacking thumb.
    start()
    page.locator('#dock [data-do=rightMenu]').tap()
    page.locator('dialog[open]').get_by_role('button',name='帰宅本能').tap()
    def center(slot):
        b=page.locator('#dock [data-do='+slot+']').bounding_box()
        return (b['x']+b['width']/2,b['y']+b['height']/2)
    left,right=center('fire'),center('secondary')
    touch('Start',left)
    page.wait_for_function("()=>inputs.at(-1)?.fire")
    touch('Start',left,right)
    page.wait_for_timeout(150)
    assert page.evaluate("currentFight.specialWait>0&&inputs.at(-1).fire"),'second thumb must cast the skill'
    touch('End')
    start(shift=True)
    page.keyboard.down('ArrowRight')
    page.wait_for_function("()=>inputs.some(i=>i.x||i.y)")
    assert not page.evaluate("inputs.find(i=>i.x||i.y).run"),'held Shift must survive a door transition'
    page.keyboard.up('ShiftLeft')
    page.wait_for_function("()=>inputs.at(-1).run")
    if flat:
        page.wait_for_function("()=>currentFight.player.moving")
    else:
        page.wait_for_function("()=>frame3D.people.some(a=>a.kind==='hero'&&a.moving&&a.run)")
    page.keyboard.up('ArrowRight')
    page.keyboard.down('7')
    page.wait_for_function("()=>inputs.filter(i=>i.secondary).length>=3")
    page.keyboard.up('7')
    page.wait_for_function("()=>!inputs.at(-1).fire")
    page.evaluate("inputs.length=0")
    page.mouse.move(625,364)
    page.mouse.down(button='left')
    page.mouse.down(button='right')
    page.wait_for_function("()=>inputs.some(i=>i.secondary)")
    page.mouse.up(button='right')
    page.wait_for_function("()=>!inputs.at(-1).secondary")
    page.mouse.up(button='left')
    page.wait_for_function("()=>!inputs.at(-1).fire")
    assert not errors,errors
    print("PASS Chrome","2d" if flat else "3d","two-finger drag + both attacks, door with held Shift, stride, held 7 and mouse chord")
    browser.close()
