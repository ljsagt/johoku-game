"""Free movement can start one hallway brawl. The fighters stay on the same concrete."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game = (Path(__file__).resolve().parents[1] / 'johoku-game.html').as_uri()

def check(pw, engine):
    browser = pw.chromium.launch(channel='chrome') if engine=='chrome' else getattr(pw,engine).launch()
    page = browser.new_page(viewport={'width':390,'height':844},has_touch=True,locale='ja-JP')
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    observe(page)
    page.add_init_script("Math.random=()=>.12")
    page.goto(game)
    free=page.locator('#game[data-view=corridor]:not([data-combat])')
    combat=page.locator('#game[data-view=corridor][data-combat]')

    def tap(name):
        page.get_by_role('button',name=name,exact=True).tap()

    def saved():
        return page.evaluate('JSON.parse(localStorage.getItem(JohokuSaves.key))')

    def cross(label,year,hp=100):
        page.evaluate("""([label,year,hp])=>{
          const p=Object.assign(JohokuSchool.fresh(),{name:'岡田',place:'corridor',year,hp,
            hall:JohokuHall.create(label).position});
          localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
          localStorage.setItem(JohokuSaves.key+'.graphics','classic');
        }""",[label,year,hp])
        page.reload()
        page.evaluate("""()=>{
          const chase=JohokuHallArt.chase;
          JohokuHallArt.chase=(g,w,h,hall,p,t,encounter,fight)=>{
            window.bout={hall,encounter,fight};
            return chase(g,w,h,hall,p,t,encounter,fight);
          };
        }""")
        tap('続きから')
        free.wait_for()
        page.keyboard.down('ArrowLeft')
        try:
            combat.wait_for()
        finally:
            page.keyboard.up('ArrowLeft')
        page.wait_for_function('()=>window.bout?.encounter.challenger')
        assert page.evaluate("""()=>{
          const {hall,encounter,fight}=bout;
          return fight.player===hall.actor&&fight.frame.people.length===2&&
            !hall.pupils().includes(encounter.challenger)&&!fight.isTeacher;
        }""")
        assert not page.locator('#dock [data-do=door],#dock [data-do=board],#dock [data-do=road]').count()
        assert '角' in page.locator('#words').text_content()

    cross('中1A組',1)
    assert '同級生' in page.locator('#words').text_content()
    tap('メニュー')
    tap('立体表示にする')
    page.wait_for_function('()=>frame3D.state?.fight===bout.fight && frame3D.state.view==="corridor"')
    assert page.evaluate("frame3D.people.filter(a=>a.kind==='hero').length===1")
    page.keyboard.down('Space')
    try:
        free.wait_for()
    finally:
        page.keyboard.up('Space')
    assert page.evaluate("bout.hall.fallen.length===1 && bout.fight.status==='won'")
    assert saved()['stage']==0 and saved()['place']=='corridor'

    cross('中2D組',1)
    assert '先輩' in page.locator('#words').text_content()
    page.keyboard.down('ArrowRight')
    try:
        free.wait_for()
    finally:
        page.keyboard.up('ArrowRight')
    assert page.evaluate("bout.fight.status==='playing' && bout.hall.pupils().some(a=>a.returning)")
    assert saved()['stage']==0

    cross('高1G組',4,1)
    weapons=saved()['weapons']
    page.locator('#game[data-view=nurse]').wait_for()
    knocked=saved()
    assert knocked['bag']['kind']=='corridor' and knocked['weapons']==weapons
    page.reload()
    tap('続きから')
    tap('カバンを取りに行く')
    tap('受け取る')
    free.wait_for()
    assert saved()['bag'] is None and saved()['weapons']==weapons and saved()['stage']==0
    assert not errors,errors
    print('PASS',engine,'hallway challenge, mode switch, win, escape, defeat and recovery',flush=True)
    browser.close()

with sync_playwright() as pw:
    for engine in sys.argv[1:] or ['webkit']:
        check(pw,engine)
