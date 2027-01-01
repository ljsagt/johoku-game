"""A teacher's opening line must stay above the action, including the 作戦 tap target."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

url = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw,engine).launch()
        page = browser.new_page(viewport={"width":390,"height":844},has_touch=True,locale="ja-JP")
        page.set_default_timeout(10000)
        errors = []
        page.on("pageerror",lambda e:errors.append(str(e)))
        observe(page)
        page.goto(url)
        # Both teachers use the centre aisle. A longer line must not hide the second teacher's head.
        for mode,stage in [("3d",2),("2d",2),("2d",1),("3d",1)]:
            teacher,move=("ハッタリ先生","λ減衰波") if stage==1 else ("ヨーサン先生","アンケート")
            page.evaluate("""stage=>{
                const hp=stage===1?125:130;
                const p=Object.assign(JohokuSchool.fresh(),{name:'北野',year:6,level:8,stage,place:'corridor',
                    hp,maxHp:hp,hall:{label:'高3I組'}});
                localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
            }""",stage)
            page.reload()
            page.get_by_role("button",name="2D 軽量" if mode=="2d" else "3D 立体").tap()
            page.get_by_role("button",name="続きから").tap()
            page.get_by_role("button",name="高3I組に入る").tap()
            caption = page.locator("#game[data-combat] #speech")
            caption.wait_for()
            assert teacher in caption.inner_text() and "作戦" in caption.inner_text()
            for w,h in [(390,844),(820,1180),(1280,800),(844,390),(480,320),(568,320),(320,568)]:
                page.set_viewport_size({"width":w,"height":h})
                page.wait_for_timeout(250)
                assert caption.evaluate("""s=>{
                    const rect=b=>b.getBoundingClientRect();
                    const r=rect(s), label=rect(more), x=label.x+label.width/2,y=label.y+label.height/2;
                    const clear=b=>b.hidden||rect(b).right<=r.left||rect(b).left>=r.right||
                        rect(b).bottom<=r.top||rect(b).top>=r.bottom;
                    const f=window.frame3D;
                    const player=f.scene.active?f.state.fight.player:null;
                    const head=player&&f.screen(player,1.5);
                    if(player){
                        const boss=f.state.fight.frame.people.find(a=>a.chief).actor;
                        const [x,y]=f.screen(boss,2.11);
                        // The label is drawn 16 units above the bar, plus half the glyph height.
                        const labelTop=y-27*rect(field).height/f.height;
                        if(labelTop<r.bottom||document.elementFromPoint(x,y)!==field)return false;
                    }
                    // A wrapped ideographic space can extend beyond its line in Chrome.
                    // Check the visible words, including lines beside the portrait.
                    const within=q=>q.top>=r.top-1 && q.left>=r.left-1 &&
                        q.bottom<=r.bottom+1 && q.right<=r.right+1;
                    const ink=document.createRange();
                    const tactic=words.querySelector('strong');
                    if(!tactic||!tactic.textContent.includes(words.textContent.includes('ヨーサン先生')?'アンケート':'予告線')||
                        getComputedStyle(tactic).color===getComputedStyle(words).color)return false;
                    ink.selectNodeContents(words.firstChild);
                    const bottom=ink.getBoundingClientRect().bottom;
                    ink.selectNodeContents(tactic);
                    if(innerHeight>=560&&ink.getBoundingClientRect().top<bottom-1)return false;
                    const fits=[words.firstChild,tactic.firstChild].every(node=>
                        [...node.data.matchAll(/\\S+/g)].every(m=>{
                            ink.setStart(node,m.index);
                            ink.setEnd(node,m.index+m[0].length);
                            return [...ink.getClientRects()].every(within);
                        }));
                    // A pickup notification may arrive during the opening line.
                    const message=document.createTextNode('弁当は満杯');
                    toast.append(message);
                    const clearNotice=clear(toast)&&rect(toast).bottom<rect(dock).top;
                    message.remove();
                    return r.bottom<=innerHeight/2+1 && r.left>=0 && r.right<=innerWidth+1 &&
                        parseFloat(getComputedStyle(words).fontSize)>=14 &&
                        [s,health].every(b=>b.scrollWidth<=b.clientWidth+1 && b.scrollHeight<=b.clientHeight+1) &&
                        fits && clearNotice && within(label) && within(rect(speaker)) &&
                        [mission,document.querySelector('.profile'),menu,lens,dock].every(clear) &&
                        s.contains(document.elementFromPoint(x,y)) &&
                        (!player||head[1]>r.bottom && document.elementFromPoint(...f.screen(player))===field);
                }"""), (engine,mode,teacher,w,h,"the portrait, words and 作戦 must fit above the player")
            box=page.locator("#more").bounding_box()
            page.touchscreen.tap(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
            assert move in page.locator("dialog[open]").inner_text()
            page.get_by_role("button",name="戻る",exact=True).tap()
            page.set_viewport_size({"width":568,"height":320})
            page.keyboard.press("0")
            page.keyboard.down("Space")
            try:
                page.locator("#location").filter(has_text=teacher+"を倒せ").wait_for()
                for _ in range(100):
                    state=page.evaluate("""()=>game.hasAttribute('data-combat') ? [
                        ...health.textContent.match(/[0-9]+/g).map(Number),
                        !!dock.querySelector('[data-do=area]:enabled'),
                        !!dock.querySelector('[data-do=special]:enabled')
                    ] : null""")
                    if not state:
                        break
                    hp,maximum,area,special=state
                    if maximum-hp >= 40:
                        page.keyboard.press("4")
                    if area:
                        page.keyboard.press("2")
                    if special:
                        page.keyboard.press("5")
                    page.wait_for_timeout(300)
                page.locator("#game:not([data-combat]) #speech").wait_for()
            finally:
                page.keyboard.up("Space")
            assert page.locator("#more").inner_text()=="顛末"
            assert page.locator("#speech").evaluate("s=>s.getBoundingClientRect().bottom<=innerHeight/2")
            page.locator("#speech").tap()
            report=page.locator("dialog[open]")
            assert "弁当" in report.inner_text()
            # Opening the full outcome should not send the eye back to the foot of the screen.
            for w,h in [(568,320),(390,844),(1280,800)]:
                page.set_viewport_size({"width":w,"height":h})
                page.wait_for_timeout(220)
                assert report.evaluate("""s=>{
                    const text=s.querySelector('.sheetText'),r=text.getBoundingClientRect();
                    const button=s.querySelector('.choices button').getBoundingClientRect();
                    return r.top<innerHeight/2 && r.bottom<=innerHeight/2+2 &&
                        parseFloat(getComputedStyle(text).fontSize)>=15 &&
                        button.bottom<=innerHeight && s.scrollWidth<=s.clientWidth+1;
                }"""),(mode,w,h,"the teacher’s verdict should also appear in the top half")
            assert not errors,errors
            print("PASS",engine,mode,teacher,"upper-half battle and victory dialogue")
        page.close()
        browser.close()
