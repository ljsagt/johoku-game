"""A scene is recorded once, can be replayed, and never writes its camera as the school position."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser=pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        page=browser.new_page(viewport={"width":390,"height":844},locale="ja-JP",has_touch=engine!="firefox")
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.set_default_timeout(6500)
        page.goto(game)
        def pick(s):
            b=page.get_by_role("button",name=s,exact=True)
            b.click() if engine=="firefox" else b.tap()
        def saved():
            return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")
        def resume():
            page.reload()
            pick("続きから")
        page.evaluate("""()=>{
          const p=Object.assign(JohokuSchool.fresh(),{name:'佐々木',stage:1,place:'walk',
            outside:{x:343,y:141},memories:['chemistry']});
          localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        resume()
        page.locator('#game[data-view=memory]').wait_for()
        pick("背景を見る")
        pick("会話に戻る")
        pick("続きを見る")
        pick("結末へ")
        assert "ポール" in page.locator('dialog[open]').inner_text()
        a=saved()
        assert a["place"]=="walk" and a["memories"]==["chemistry","rugby"]
        pick("もう一度見る")
        page.keyboard.press("Escape")
        assert "一時停止" in page.locator("dialog[open]").inner_text()
        pick("戻る")
        pick("結末へ")
        pick("先へ")
        resume()
        page.locator("#game[data-view=walk]").wait_for()
        page.wait_for_timeout(350)
        assert not page.locator('dialog[open]').count()
        pick("メニュー")
        pick("思い出")
        pick("金家くんの質問")
        pick("続きを見る")
        assert "金家くん" in page.locator("#words").inner_text()
        pick("結末へ")
        pick("先へ")
        assert "2 / 5" in page.locator('dialog[open]').inner_text()
        pick("戻る")
        pick("戻る")
        assert saved()==a, "replaying a school memory must preserve the original checkpoint"
        # Older saves without the new fields can read the missed scenes.
        page.evaluate("""()=>{
          const p=Object.assign(JohokuSchool.fresh(),{name:'太郎',year:5,place:'corridor',hall:{label:'高2C組'}});
          delete p.memories;
          localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
        }""")
        resume()
        pick("メニュー")
        pick("思い出")
        for title,clue,line in [("黒板の裏", "サザエ", "イギリス最高"),("二人のザビエル", "フランシスコ・ザビエルの肖像", "自画像")]:
            pick(title+"　初見")
            assert clue in page.locator("dialog[open]").inner_text()
            pick("続きを見る")
            assert line in page.locator("#words").inner_text()
            pick("結末へ")
            if title=="二人のザビエル":
                assert "天使の輪" in page.locator("dialog[open]").inner_text(), "the joke belongs to the teacher, not the copy on paper"
            pick("先へ")
        pick("川島屋の大村先輩　初見")
        pick("続きを見る")
        assert "メンチになってるぞ" in page.locator("#words").inner_text()
        pick("結末へ")
        pick("先へ")
        pick("戻る")
        pick("戻る")
        page.locator("#game[data-view=corridor]").wait_for()
        b=saved()
        assert b["year"]==5 and b["stage"]==0 and b["hall"]["label"]=="高2C組" and b["memories"]==["english","art","omura"]
        assert b["money"]==500, "watching or skipping the confrontation is free"
        for i,key in enumerate(['Space','ArrowDown','d']):
            if i:
                resume()
            pick("メニュー")
            pick("思い出")
            pick("川島屋の大村先輩")
            pick("続きを見る")
            pick("結末へ")
            pick("再挑戦（無料）" if i else "大村先輩に挑む")
            page.locator("#game[data-view=road][data-combat]").wait_for()
            assert "大村先輩" in page.locator("#location").inner_text()
            assert not page.locator("dialog[open]").count()
            if not i:
                pick("メニュー")
                assert "戦闘をやり直す" not in page.locator("dialog[open]").inner_text()
                pick("今の目的と操作")
                assert "半分" not in page.locator("dialog[open]").inner_text()
                pick("戻る")
            page.keyboard.press("q")
            if i==1:
                page.keyboard.press("1")
                assert "チョーク" in page.locator("#detail").inner_text().split("｜")[0]
                assert saved()["weapon"]==b["weapon"], "a weapon tried in a memory must stay in that memory"
            page.keyboard.down(key)
            page.get_by_role("heading",name="大村先輩に完敗").wait_for(timeout=30000)
            page.keyboard.up(key)
            assert ("再戦" if i else "100円") in page.locator("dialog[open]").inner_text()
            assert saved()=={**b,"money":400,"omuraPaid":True}, "every strategy loses, but the charge happens only once"
            pick("先へ")
            pick("戻る")
            pick("戻る")
            page.locator("#game[data-view=corridor]").wait_for()
        # An old save that only saw the illustration still owes the encounter.
        # Going straight to the shop, skipping the line or reloading must not skip it.
        page.evaluate("""()=>{
          const p=Object.assign(JohokuSchool.fresh(),{name:'佐々木',year:1,stage:3,direction:-1,
            m:JohokuRoute.shopTurn+3,side:1,money:37,memories:['omura'],trip:2});
          delete p.omuraPaid;
          localStorage.clear();
          localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
          localStorage.setItem(JohokuSaves.key+'.graphics','classic');
        }""")
        for attempt in range(2):
            resume()
            pick("川島商店")
            pick("続きを見る")
            pick("対決へ")
            page.locator('#game[data-view=road][data-combat][data-graphics="2d"]').wait_for()
            assert not page.locator("dialog[open]").count()
            attack=page.locator('#dock [data-do=secondary]')
            attack.click() if engine=="firefox" else attack.tap()
            page.wait_for_function("()=>!document.querySelector('#detail').innerText.includes('12本')")
            assert saved()['money']==37 and saved()['chalk']==12
        page.get_by_role("heading",name="大村先輩に完敗").wait_for(timeout=30000)
        assert '37円' in page.locator("dialog[open]").inner_text()
        pick("先へ")
        page.locator('#game[data-view=sweets]').wait_for()
        resume()
        page.locator('#game[data-view=sweets]').wait_for()
        record=saved()
        assert record["omuraPaid"] and record["money"]==0 and record["chalk"]==12 and record["hp"]==100
        assert not errors,errors
        browser.close()
        print(engine,"PASS location, pause, replay, resume, old save and 5 memories")
