"""A renderer belongs to the device, never to a character or a particular fight."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        touch = engine != "firefox"
        page=browser.new_page(viewport={"width":1280,"height":800},has_touch=touch,locale="ja-JP")
        page.set_default_timeout(9500)
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.add_init_script("""(()=>{
            const get=HTMLCanvasElement.prototype.getContext;
            window.glRequests=0;
            HTMLCanvasElement.prototype.getContext=function(type,...args){
              if(type==='webgl2'){++glRequests;if(window.withoutGL)return null;}
              return get.call(this,type,...args);
            };
            let combat;
            Object.defineProperty(window,'JohokuCombat',{get:()=>combat,set(api){
              combat=api;
              const create=api.create;
              api.create=opts=>window.currentFight=create(opts);
            }});
        })()""")
        page.goto(game)

        def press(name):
            b=page.get_by_role("button",name=name,exact=True)
            b.tap() if touch else b.click()

        def mode(name):
            page.locator(f'#game[data-graphics="{name}"]:not([data-view=title])').wait_for()

        def raw():
            return page.evaluate("localStorage.getItem(JohokuSaves.key)")

        def choose(name):
            press(name)
            assert page.get_by_role("button",name=name,exact=True).get_attribute("aria-pressed")=='true'
            assert page.locator("#displayChoice [aria-pressed=true]").count()==1

        assert page.locator("#displayChoice").count(),"2D and 3D must be visible before a new game"
        notice=page.locator("#titleScreen .fiction")
        assert notice.is_visible() and notice.text_content()==(
            "このゲームはフィクションです。登場する人物・店舗・場所はすべて架空であり、"
            "実在の人物・団体・店舗・場所とは関係ありません。"
        ),"the fiction notice must be visible before starting, without opening a menu"
        assert not raw()
        choose("2D 軽量")
        assert not raw(),"switching views should not create a game"
        page.reload()
        assert page.get_by_role("button",name="2D 軽量",exact=True).get_attribute("aria-pressed")=='true'
        press("新規ゲーム")
        page.get_by_label("主人公の名前").fill("長谷川")
        press("登校する")
        mode("2d")
        assert page.evaluate("glRequests===0"),"2D should not even request WebGL"
        # A 4px stripe expanded across an entire canvas stalled WebKit even when
        # no pedestrians were near the player. Only repeat a small painted tile.
        oversized=page.evaluate("""()=>[game,...document.querySelectorAll('.plate,.key')].filter(node=>{
            const style=getComputedStyle(node);
            if(!style.backgroundImage.startsWith('repeating-linear-gradient'))return false;
            const edges=style.backgroundSize.split(',')[0].trim().split(' ');
            return !edges.every(edge=>edge.endsWith('px')&&parseFloat(edge)<=32);
        }).map(node=>node.id||node.className)""")
        assert not oversized,("grain should be a small texture at any viewport size",oversized)
        press("メニュー")
        press("タイトルへ")
        before=raw()
        for w,h in [(320,568),(390,844),(480,320),(568,320),(844,390),(820,1180),(1024,768),(1280,800)]:
            page.set_viewport_size({"width":w,"height":h})
            page.wait_for_timeout(100)
            blocked=page.locator("#titleScreen button:visible").evaluate_all("""items=>items.filter(b=>{
                const r=b.getBoundingClientRect();
                return r.left<0||r.top<0||r.right>innerWidth+.1||r.bottom>innerHeight+.1||
                     !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
            }).map(b=>b.textContent)""")
            assert not blocked,(engine,w,h,blocked)
            assert notice.evaluate("""e=>{
                const r=e.getBoundingClientRect();
                return r.height>0&&r.bottom<=innerHeight+.1&&r.left>=0&&r.right<=innerWidth+.1&&
                    r.top>=document.querySelector('#titleScreen .start').getBoundingClientRect().bottom;
            }"""),(engine,w,h,"the full notice must fit below the save and start controls")
        choose("3D 立体")
        assert raw()==before
        press("続きから")
        mode("3d")
        assert page.locator("#pupilName").text_content()=="長谷川"
        assert page.evaluate("glRequests>0")
        press("メニュー")
        press("軽量表示にする")
        mode("2d")
        assert page.evaluate("world.hidden&&world.width*world.height<=1"),"retire the large 3D drawing buffer"
        page.evaluate("""()=>{
            const p=Object.assign(JohokuSchool.fresh(),{place:'corridor',hall:{label:'美術室'},name:'長谷川',
                year:4,stage:1,tidy:true,phone:'hidden',face:3});
            localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
        }""")
        page.reload()
        press("続きから")
        mode("2d")
        page.set_viewport_size({"width":390,"height":844})
        page.evaluate("""()=>{
            const draw=JohokuPeople.draw;
            JohokuPeople.draw=(g,x,y,look)=>{
                if(g.canvas===field&&look.coach==='artist'&&window.teacherMargin==null){
                    const m=g.getTransform(),pos=m.transformPoint({x,y});
                    window.teacherMargin=Math.min(field.width-pos.x,pos.x)/Math.hypot(m.a,m.b);
                }
                return draw(g,x,y,look);
            };
        }""")
        press("美術室に入る")
        page.locator("#game[data-combat]").wait_for()
        page.wait_for_function("()=>window.teacherMargin!=null")
        assert page.evaluate("teacherMargin")>=45,"show the full teacher name and health bar when the duel starts"
        page.keyboard.press("1")
        page.keyboard.press("Space")
        page.wait_for_function("() => currentFight?.frame.time>0")
        page.evaluate("window.firstDuel=currentFight")
        for name,dest in [("立体表示にする","3d"),("軽量表示にする","2d")]*2:
            press("メニュー")
            before=raw()
            press(name)
            mode(dest)
            assert before==raw()
            assert page.evaluate("firstDuel===currentFight&&currentFight.frame.leader==='ザビエル'")
            assert page.locator('#game[data-combat]').count()
            if dest=="3d":
                # Old GL state can leave a black frame after reinitialization.
                page.wait_for_function("""()=>{
                    if(world.hidden||world.width<2)return false;
                    const gl=world.getContext('webgl2'),rgba=new Uint8Array(4);
                    gl.readPixels(world.width>>1,world.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
                    return rgba[0]+rgba[1]+rgba[2]>50;
                }""")
        page.keyboard.press("q")
        page.reload()
        choose("3D 立体")
        press("続きから")
        mode("3d")
        assert page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key)).stage") == 1
        # A missing graphics driver still permits the same game and position.
        page.add_init_script("window.withoutGL=true")
        page.reload()
        press("続きから")
        mode("2d")
        assert "2D" in page.locator("#toast").inner_text()
        press("美術室に入る")
        page.locator("#game[data-combat][data-graphics='2d']").wait_for()
        assert not errors,errors
        print("PASS",engine,"2D/3D title, eight sizes, same save, live battle switch and no-WebGL fallback")
        browser.close()
