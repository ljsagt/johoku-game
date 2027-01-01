"""Visit the seniors in both renderers. Inspect a desk with a real tap, then save and return."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game=(Path(__file__).resolve().parents[1]/"johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ['webkit']:
        browser=pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        for mode in ('2d','3d'):
            page=browser.new_page(viewport={'width':1280,'height':840},has_touch=True,locale="ja-JP")
            page.set_default_timeout(9000)
            errors=[]
            page.on('pageerror',lambda err: errors.append(str(err)))
            observe(page)
            page.goto(game)
            def button(label):
                return page.get_by_role('button',name=label,exact=True)
            def tap(label):
                button(label).tap()
            def saved():
                return page.evaluate('JSON.parse(localStorage.getItem(JohokuSaves.key))')
            def visit():
                page.reload()
                page.evaluate("""()=>{
                    const paint=JohokuHallArt.study;
                    JohokuHallArt.study=(g,room,...args)=>{
                        const m=g.getTransform(),rect=g.canvas.getBoundingClientRect();
                        window.seat=(a,z)=>[rect.x+(a.x*m.a+m.e)*rect.width/g.canvas.width,
                            rect.y+((a.y-z*53)*m.d+m.f)*rect.height/g.canvas.height];
                        window.classroom=room;
                        return paint(g,room,...args);
                    };
                }""")
                tap("続きから")
                tap("高3I組に入る")
                page.locator('#game[data-view=study][data-graphics="'+mode+'"]').wait_for()
                button("クラスメイト").wait_for()
                page.wait_for_function("()=>!!(window.classroom||frame3D.state?.inside)?.classmates")
                page.wait_for_timeout(500)
            if mode=='2d':
                tap('2D 軽量')
            page.evaluate("""()=>{
                // Visit after homeroom, with the staffroom duel still pending.
                const p=Object.assign(JohokuSchool.fresh(),{name:'北野',year:6,stage:3,
                    place:'corridor',hall:{label:'高3I組'},tidy:true,phone:'hidden'});
                localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
            }""")
            visit()
            popup=page.locator('dialog[open]')
            assert not popup.count()
            # Both renderers must let the player call out to a moving boy by tapping the call itself.
            page.wait_for_function("""()=>{
                const room=window.classroom||frame3D.state.inside;
                return room.classmates.some(a=>a.name==='達也'&&a.say==='ウフフー');
            }""")
            point=page.evaluate("""()=>{
                const room=window.classroom||frame3D.state.inside;
                const a=room.classmates.find(a=>a.name==='達也');
                return window.seat?seat(a,107/53):frame3D.screen(a,2.08);
            }""")
            page.touchscreen.tap(*point)
            popup.wait_for()
            assert 'ウフーウフフーA子ー！' in popup.inner_text()
            tap('教室に戻る')
            # A reader's label sits above his sprite. Touching it must reach him in either view.
            point=page.evaluate("""()=>{
                const room=window.classroom||frame3D.state.inside;
                const a=room.classmates.find(a=>a.id==='tamura');
                return window.seat?seat(a,98/53):frame3D.screen(a,1.88);
            }""")
            page.touchscreen.tap(*point)
            popup.wait_for()
            assert 'フィギュアスケート' in popup.inner_text()
            tap('教室に戻る')
            # The boy and his desk must be selectable directly without a room list.
            point=page.evaluate("""()=>{
                const room=window.classroom||frame3D.state.inside;
                const a=room.classmates.find(a=>a.id==='hata');
                return (window.seat||frame3D.screen)({x:a.x+25,y:a.y},.86);
            }""")
            page.touchscreen.tap(*point)
            popup.wait_for()
            # The ruined handout is separate from the usable flashcards. Hata
            # still talks in his sleep after a reload with the cards equipped.
            sleep_talk=['「ﾎﾜｯ..ﾎﾜｧｰｰ」','寝言','プリント','よだれ','解読不能']
            assert all(word in popup.inner_text() for word in sleep_talk),popup.inner_text()
            assert 'flashcards' not in saved()['owned']
            tap('机を調べる')
            assert '睡眠学習の単語帳' in popup.inner_text()
            tap('教室に戻る')
            after=saved()
            assert after['owned']==['flashcards'] and after['stage']==3
            page.set_viewport_size({'width':390,'height':844})
            visit()
            for name,words in [('畑の机',sleep_talk),('A子',['達也','ウフーウフフーA子ー']),
                    ('達也',['ウフーウフフーA子ー','A子','しつこい！']),
                    ('K光',['東大','慶應大学','総合政策']),('T村',['大学に入ったら','フィギュアスケート']),
                    ('F島',['拳禅一如','力愛不二','法衣'])]:
                tap('クラスメイト')
                tap(name)
                popup.wait_for()
                assert all(term in popup.inner_text() for term in words),(name,popup.inner_text())
                assert not button('机を調べる').count()
                tap('教室に戻る')
            assert saved()['owned']==['flashcards'] and saved()['money']==after['money']
            tap("黒板を調べる")
            tap("教室に戻る")
            tap("模擬戦")
            page.locator('#game[data-combat] #dock [data-do=fire]').wait_for()
            assert not button('クラスメイト').count()
            assert not errors,errors
            page.close()
            print(engine, mode, 'PASS 高3I組 desktop desk, six visits, mobile reload, combat')
        browser.close()
