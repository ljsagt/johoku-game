"""Two independent attack slots work on a mouse, on touch and across an interrupted battle."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

url = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as playwright:
    engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
    browser = playwright.chromium.launch(channel="chrome") if engine == "chrome" else getattr(playwright, engine).launch()
    touch = engine != "firefox"
    page = browser.new_page(viewport={"width":1280,"height":800}, locale="ja-JP", has_touch=touch)
    page.set_default_timeout(16000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    observe(page)
    page.goto(url)
    page.evaluate("""() => {
      const p=Object.assign(JohokuSchool.fresh(),{name:'日直',place:'campus',level:4,
        hp:300,maxHp:300,learned:['guard','scatter','return'],technique:'guard'});
      localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
    }""")

    def resume():
        page.reload()
        page.get_by_role("button", name="続きから").click()

    def stored():
        return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

    def dock(action):
        return page.locator("#dock [data-do="+action+"]")

    def pick(name):
        page.locator("dialog[open]").get_by_role("button", name=name).click()

    resume()
    dock("guide").click()
    page.get_by_role("button", name="中1A組に入る", exact=True).click()
    dock("fire").wait_for()
    assert dock("rightMenu").count(), "no right-hand assignment during battle"
    initial = stored()
    # The first line is still visible when a phone turns sideways on entry.
    for w in (480,568):
        page.set_viewport_size({"width":w,"height":320})
        page.wait_for_timeout(500)
        assert page.locator("#speech").is_visible()
        if page.evaluate("frame3D.scene.active"):
            assert page.evaluate("""()=>{
              const [x,y]=frame3D.screen(frame3D.state.fight.player);
              return document.elementFromPoint(x,y)?.id==='field';
            }"""),(w,"a player entering combat should not be hidden by the opening line")
    page.set_viewport_size({"width":1280,"height":800})
    page.evaluate("""() => {
      window.paces=[];
      const f=frame3D.state.fight, advance=f.step;
      f.step=(dt,input)=>{
        if(input.x || input.y)paces.push(input.run);
        return advance(dt,input);
      };
    }""")
    for key in (None,"ShiftLeft","ShiftRight",None):
        if key:
            page.keyboard.down(key)
        page.evaluate("paces.length=0")
        page.keyboard.down("ArrowRight")
        page.wait_for_function("() => paces.length>0")
        page.keyboard.up("ArrowRight")
        if key:
            page.keyboard.up(key)
        assert page.evaluate("paces[0]") == (not key),"run by default, either Shift temporarily walks"
    assert "素手" in dock("fire").inner_text() and "チョーク" in dock("secondary").inner_text()
    # A click on the floor near an opponent should use the right slot, never move or set the left weapon.
    page.mouse.click(640,410,button="right")
    page.wait_for_function("() => frame3D.state.p.chalk===11")
    assert dock("w0").get_attribute("class").endswith("active")
    page.keyboard.press("3")
    dock("rightMenu").click()
    assert "帰宅本能" in page.locator("dialog[open]").inner_text()
    pick("往復チョーク")
    assert "往復チョーク" in dock("secondary").inner_text()
    page.mouse.click(610,397,button="right")
    page.wait_for_function("() => frame3D.state.fight.techniqueWait>0")
    assert "受け流し" in dock("technique").inner_text()
    assert dock("technique").is_disabled()
    page.keyboard.press("b")
    pick("掃除ほうき")
    assert "掃除ほうき" in dock("fire").inner_text() and "往復チョーク" in dock("secondary").inner_text()
    # A reload can keep the bindings but must not load injuries, spent chalk or rewards from mid-combat.
    p = stored()
    assert (p['weapon'],p['melee'],p['rightAction'],p['technique']) == (3,'broom','return','guard')
    assert (p['hp'],p['chalk'],p['stage']) == (initial['hp'],initial['chalk'],initial['stage'])
    resume()
    dock("bag").click()
    assert "往復チョーク" in page.locator("dialog[open]").inner_text()
    pick("右の攻撃を選ぶ")
    pick("一斉下校")
    assert stored()["rightAction"] == "area"
    pick("戻る")
    if dock("guide").count():
        dock("guide").click()
    page.get_by_role("button", name="中1A組に入る", exact=True).click()
    dock("fire").wait_for()
    for w,h in [(320,568),(390,844),(480,320),(568,320),(680,480),(820,1180),(960,640),(1090,690),(1280,800)]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        failed = page.locator("#dock button").evaluate_all("""buttons=>buttons.filter(b=>{
          const r=b.getBoundingClientRect();
          return r.left<0||r.top<0||r.bottom>innerHeight+.5||r.right>innerWidth+.5||
            !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }).map(b=>b.dataset.do)""")
        assert not failed,(w,h,failed)
        if page.evaluate("frame3D.scene.active"):
            assert page.evaluate("""()=>{
              const [x,y]=frame3D.screen(frame3D.state.fight.player);
              return document.elementFromPoint(x,y)?.id==='field';
            }"""),(w,h,"attack controls or speech obscure the player")
        if w<=820:
            left,right=[dock(a).bounding_box() for a in ("fire","secondary")]
            assert left['x']<w*.15 and right['x']+right['width']>w*.85,(w,h,left,right)
            assert min(left['height'],right['height'],left['width'],right['width'])>=54,(w,h,left,right)
    page.set_viewport_size({"width":390,"height":844})
    dock("rightMenu").tap() if touch else dock("rightMenu").click()
    pick("帰宅本能")
    dock("secondary").tap() if touch else dock("secondary").click()
    page.wait_for_function("() => frame3D.state.fight.specialWait>0")
    assert "掃除ほうき" in dock("fire").inner_text()
    assert not errors,errors
    print("PASS",engine,"independent mouse, touch and keyboard attacks, 9 layouts, checkpoint and bag")
    browser.close()
