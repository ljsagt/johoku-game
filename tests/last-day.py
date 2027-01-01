"""From an old graduation checkpoint to the gate, the public street and the diploma."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
def admissions(browser,engine):
    campuses = ['東京大学','慶應大学','早稲田大学','日本体育大学']
    for index,(width,height) in enumerate([(320,480),(844,390),(390,844),(1280,800)]):
        page=browser.new_page(viewport={"width":width,"height":height},has_touch=True,locale="ja-JP")
        page.set_default_timeout(9500)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(game)
        page.evaluate("""()=>{
            const p=Object.assign(JohokuSchool.fresh(),{name:'小川',place:'graduation',year:6,
              stage:JohokuSchool.stages[5].length,application:'choose',hp:180,maxHp:180});
            localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
            localStorage.setItem(JohokuSaves.key+'.graphics','classic');
        }""")
        def resume():
            page.reload()
            page.locator('#start').tap()
            page.locator('#game[data-view=university] dialog[open]').wait_for()
        def visible():
            assert page.locator('dialog[open]').evaluate("""d=>d.scrollWidth<=d.clientWidth+1&&
                d.scrollHeight<=d.clientHeight+1&&d.offsetHeight<=innerHeight"""),(width,height)
        def options():
            return [' '.join(label.split()) for label in page.locator('dialog[open] .choices button').all_inner_texts()]
        resume()
        visible()
        assert options()==[str(i+1)+' '+college for i,college in enumerate(campuses)]
        if index==0: page.keyboard.press("1")
        else: page.locator('dialog[open] .choices button').nth(index).tap()
        assert options()==[str(i+1)+' 日本体育大学' for i in range(4)]
        if index==2:
            resume()
            assert options()==[str(i+1)+' 日本体育大学' for i in range(4)]
        visible()
        page.locator('dialog[open] .choices button').nth(3-index).tap()
        if index==1: resume()
        visible()
        report=page.locator('dialog[open]').inner_text()
        assert 'あなたの浪人は決まりました。' in report and '視力' not in report
        assert page.locator('dialog[open] tr').all_inner_texts()==[
            '体罰テスト\t合格','知力テスト\t合格','体力テスト\t不合格'],report
        page.get_by_role('button',name='卒業式へ',exact=True).tap()
        page.get_by_role('button',name='帰りの礼',exact=True).wait_for()
        assert not page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key)).application||false")
        assert not errors,errors
        page.close()
    print(engine,"PASS all four choices, rewritten form, result, reload and ceremony",flush=True)

with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        admissions(browser,engine)
        page = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True, locale="ja-JP")
        page.set_default_timeout(6500)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("""(()=>{
          let api,old=-1;
          window.shots=[];
          Object.defineProperty(window,'JohokuFinale',{get:()=>api,set(a){
            api=a;
            const draw=a.draw;
            api.draw=(ctx,t,p)=>{
              const shot=t<0?'school':t<1.8?'run':t<3.35?'road':t<5.6?'police':t<a.impact?'empty':'car';
              if(shot!==old)shots.push(old=shot);
              return draw(ctx,t,p);
            };
          }});
        })()""")
        page.goto(game)

        def tap(name):
            page.get_by_role("button", name=name, exact=True).tap()

        def saved():
            return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

        page.evaluate("""()=>{
          const p=Object.assign(JohokuSchool.fresh(),{name:'田中',place:'graduation',year:6,won:10,
            stage:JohokuSchool.stages[5].length,phone:'hidden',charred:true});
          localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        page.reload()
        tap("続きから")
        dialog = page.locator("dialog[open]")
        for replay in range(2):
            tap("帰りの礼")
            tap("正門まで歩く")
            assert "体罰" in dialog.inner_text() and "肉" in dialog.inner_text()
            tap("校門の外へ逃げる")
            page.get_by_role("button",name="最後の点呼").wait_for(timeout=30000)
            assert all(k in dialog.inner_text() for k in ["公道","警察","逮捕","無人","修理途中","パジェロ","黒焦げ"])
            assert page.evaluate("shots.splice(0)") == ["school","run","road","police","empty","car"]
            tap("最後の点呼")
            assert "算数ができる" in dialog.inner_text()
            tap("卒業する")
            assert all(k in dialog.inner_text() for k in ["2004年３月","卒業証書","田中"])
            a=saved()
            assert a["place"]=="ending" and a["charred"] and a["won"]==10
            if not replay:
                tap("卒業式をもう一度")
        page.reload()
        tap("校内アルバム")
        assert "黒焦げのパジェロ" in page.locator("#game").inner_text()
        tap("タイトルへ")
        tap("続きから")
        page.locator("#game[data-view=ending]").wait_for()
        tap("卒業記録")
        assert "2004年３月" in dialog.inner_text()
        assert not errors, errors
        print(engine, "PASS gate, arrest before the empty-car blast, replay and saved diploma")
        browser.close()
