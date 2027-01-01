"""Only the side passage changes camera. The ordinary school stays put on return."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game=(Path(__file__).resolve().parents[1]/'johoku-game.html').as_uri()

def early_visit(browser,engine,stage):
    # Neither reading the lesson nor restarting lets a third-year pupil skip the practical.
    mode='3d' if stage else '2d'
    page=browser.new_page(viewport={'width':568,'height':320} if stage else {'width':320,'height':480},
                          has_touch=engine!='firefox',locale='ja-JP')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def press(target):
        target.click() if engine=='firefox' else target.tap()
    def saved():
        return page.evaluate('JSON.parse(localStorage.getItem(JohokuSaves.key))')
    page.goto(game)
    page.evaluate("""stage=>{
        const p=Object.assign(JohokuSchool.fresh(),{name:'北野一二三四五六七八',year:6,stage,place:'corridor',
            hall:JohokuHall.fromEntrance('common','office').position});
        localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
        localStorage.setItem(JohokuSaves.key+'.graphics',stage?'auto':'classic');
        localStorage.setItem(JohokuSaves.key+'.effects',stage?'100':'0');
    }""",stage)
    for attempt in range(2):
        page.reload()
        page.evaluate("""()=>{
            const office=JohokuOffice.create,audio=JohokuSounds.create;
            window.cues=[];
            JohokuOffice.create=(...args)=>window.visit=office(...args);
            JohokuSounds.create=(...args)=>new Proxy(audio(...args),{
                apply(play,receiver,args){
                    if(['door','scream'].includes(args[0]))cues.push(args[0]);
                    return Reflect.apply(play,receiver,args);
                }
            });
        }""")
        press(page.locator('#start'))
        press(page.get_by_role('button',name='体育科教員室に入る',exact=True))
        page.locator(f'#game[data-view=office][data-graphics="{mode}"]').wait_for()
        page.keyboard.press('f')
        door=page.get_by_role('button',name='扉を開ける',exact=True)
        door.wait_for()
        assert page.evaluate('visit.near&&!visit.inside&&!cues.length')
        if stage: press(door if attempt else page.locator('#field'))
        else: page.keyboard.press('f' if attempt else 'e')
        assert page.evaluate('!visit.inside&&!visit.seats.length&&sheet.open'), 'the scream must stop entry at the door'
        words=page.locator('dialog[open]').inner_text()
        assert all(part in words for part in ('生徒','悲鳴','北野一二三四五六七八','とても入れる雰囲気ではない')),words
        page.keyboard.press('e')
        assert page.evaluate('cues')==(['scream'] if stage else []), 'one scream per attempt, even if E is pressed again'
        assert saved()['place']=='corridor' and saved()['stage']==stage
        if not attempt: continue  # Reopen the game with the warning still showing.
        if stage: press(page.get_by_role('button',name='引き返す',exact=True))
        else: page.keyboard.press('Escape')
        page.wait_for_function('()=>visit.actor.y>-8&&visit.actor.moving&&!visit.inside')
        page.locator('#game[data-view=corridor]:not([data-combat])').wait_for()
        assert saved()['stage']==stage
    assert not errors,errors
    page.close()
    print(engine,mode,'early staffroom visit, refusal, reload and walk back passed',flush=True)

def check(pw,engine):
    browser=pw.chromium.launch(channel='chrome') if engine=='chrome' else getattr(pw,engine).launch()
    for stage in (0,1,2): early_visit(browser,engine,stage)
    page=browser.new_page(viewport={'width':1180,'height':760},has_touch=engine!='firefox',locale='ja-JP')
    page.set_default_timeout(14000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    observe(page)
    page.add_init_script("""{
      window.tones=new Set();
      if (window.AudioBufferSourceNode) {
        const proto=AudioBufferSourceNode.prototype;
        const start=proto.start,stop=proto.stop;
        proto.start=function(...args){
          if(this.loop&&this.buffer?.duration===3) tones.add(this);
          return start.apply(this,args);
        };
        proto.stop=function(...args){ tones.delete(this); return stop.apply(this,args); };
      }
    }""")
    page.goto(game)
    def button(label):
        return page.get_by_role('button',name=label,exact=True)
    def tap(label):
        target=button(label)
        target.click() if engine=='firefox' else target.tap()
    def saved():
        return page.evaluate('JSON.parse(localStorage.getItem(JohokuSaves.key))')
    def walk(key,condition):
        page.keyboard.down(key)
        try: page.wait_for_function('()=>'+condition)
        finally: page.keyboard.up(key)
    def restore_graphics():
        # Recreating the camera must preserve this visit, including the name on the seals.
        assert page.evaluate("""()=>{
            window.originalVisit=frame3D.state.office;
            window.ext=world.getContext('webgl2').getExtension('WEBGL_lose_context');
            if(ext)ext.loseContext();
            return !!ext;
        }""")
        page.locator('#game[data-view=office][data-graphics="2d"]').wait_for()
        page.locator('#world').wait_for(state='hidden')
        page.evaluate('ext.restoreContext()')
        page.locator('#game[data-view=office][data-graphics="3d"]').wait_for()
        page.wait_for_function("()=>frame3D.scene.active&&frame3D.state.office===window.originalVisit&&frame3D.people.some(a=>a.kind==='hero')")
        assert page.evaluate('tones.size===1')
    hall=page.locator('#game[data-view=corridor]')
    side=page.locator('#game[data-view=office]')
    page.evaluate("""()=>{
        const p=Object.assign(JohokuSchool.fresh(),{name:'北野一二三四五六七八',year:5,stage:1,place:'corridor',
            hall:JohokuHall.fromEntrance('common','atrium').position});
        localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
    }""")
    page.reload()
    tap('続きから')
    hall.wait_for()
    walk('ArrowLeft',"frame3D.state?.hall?.near?.link==='office'")
    assert hall.is_visible() and not page.evaluate("!!frame3D.state.office")
    tap('体育科教員室に入る')
    side.wait_for()
    page.wait_for_function('()=>frame3D.state?.office?.time>.1')
    assert not page.evaluate('frame3D.state.office.seats.length')
    page.wait_for_function('()=>tones.size===1')
    at_bend=saved()
    assert at_bend['place']=='corridor' and at_bend['stage']==1
    walk('ArrowUp','frame3D.state.office.actor.y < -2')
    tap('メニュー')
    stopped=page.evaluate('frame3D.state.office.actor.y')
    page.wait_for_function('()=>tones.size===0')
    page.wait_for_timeout(200)
    assert page.evaluate('frame3D.state.office.actor.y')==stopped
    tap('音の設定')
    tap('効果音を消音')
    tap('閉じる')
    tap('戻る')
    walk('ArrowUp','frame3D.state.office.actor.y < -3.4')
    assert page.evaluate('tones.size===0')
    tap('メニュー')
    tap('音の設定')
    tap('効果音を戻す')
    tap('閉じる')
    tap('戻る')
    page.wait_for_function('()=>tones.size===1')
    restore_graphics()
    tap('メニュー')
    tap('軽量表示にする')
    assert side.is_visible()
    page.set_viewport_size({'width':390,'height':844})
    tap('奥へ進む')
    button('扉を開ける').wait_for()
    assert button('廊下へ戻る').is_visible()
    tap('扉を開ける')
    button('扉まで戻る').wait_for()
    tap('メニュー')
    tap('立体表示にする')
    page.wait_for_function('()=>frame3D.state?.office?.inside')
    assert page.evaluate("frame3D.state.office.seats.length===6&&frame3D.state.office.actor.y===0")
    tap('奥へ進む')
    button('体罰記録帳を開く').wait_for()
    page.keyboard.press('e')
    button('記録帳を閉じる').wait_for()
    record=page.locator('.ledger')
    text=record.inner_text()
    assert '2024年3月' in text and '点呼' not in text
    assert record.get_by_role('heading',name='体罰記録帳').is_visible()
    assert record.locator('h2').inner_text()=='体罰記録帳','the scribble belongs only on the flag'
    assert record.get_by_role('img',name='㊙').is_visible()
    assert record.locator('table + .targets').text_content()=='次のターゲット石井、小川、原田'
    assert '北野' not in text,'the final line names three targets, not whoever opened the book'
    assert page.evaluate("""()=>{
        const names=frame3D.state.office.seats.map(s=>JohokuSchool.teachers[s.coach]);
        return !frame3D.state.office.marked&&names.every(name=>!sheet.textContent.includes(name));
    }""")
    def entries():
        return record.locator('tbody tr').evaluate_all("""rows=>rows.map(r=>[
          r.cells[0].textContent,parseInt(r.cells[2].textContent),
          [...r.querySelectorAll('svg g')].map(g=>[g.getAttribute('transform'),g.querySelectorAll('path').length])])""")
    first=entries()
    assert len(set(label for label,_,_ in first))==8
    assert len({pos for _,_,marks in first for pos,_ in marks})>10,'handwritten tally placement should vary'
    for label,count,marks in first:
        assert sum(lines for _,lines in marks)==count,(label,count,marks)
        assert all(lines==5 for _,lines in marks[:-1]) and 1<=marks[-1][1]<=5
    assert record.locator('tfoot td').inner_text()==str(sum(n for _,n,_ in first))+'回'
    # The seal belongs in the upper right, clear of the heading, date and tally marks.
    # Keep the handwritten postscript below the total, away from the close button.
    for w,h in [(390,844),(320,480),(320,568),(360,640),(844,390),(568,320),(480,320),(466,510),(1180,760)]:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_timeout(220)
        assert page.evaluate("""()=>{
            const b=sheet.querySelector('.primary').getBoundingClientRect();
            const card=sheet.getBoundingClientRect(),warning=sheet.querySelector('.targets').getBoundingClientRect();
            const stamp=sheet.querySelector('[aria-label="㊙"]').getBoundingClientRect();
            const table=sheet.querySelector('table').getBoundingClientRect();
            const header=document.createRange();
            header.selectNodeContents(sheet.querySelector('.sheetHead small'));
            return b.right<card.right-10&&(b.right<=warning.left||b.top>=warning.bottom+5)&&
              warning.top>=table.bottom&&warning.left>=card.left&&warning.right<=card.right&&
              stamp.left>card.left+card.width*.7&&stamp.top<card.top+card.height*.15&&
              stamp.right<=card.right&&stamp.top>=card.top&&
              (stamp.bottom<=table.top||stamp.left>=table.right)&&
              stamp.left>=header.getBoundingClientRect().right&&
              b.top>0&&b.bottom<=innerHeight&&sheet.scrollWidth<=sheet.clientWidth+1&&
              sheet.scrollHeight<=sheet.clientHeight+1;
        }"""),(engine,w,h)
    tap('記録帳を閉じる')
    page.wait_for_function('()=>frame3D.state.office.marked&&tones.size===1')
    tap('体罰記録帳を開く')
    assert entries()==first,'closing and reopening a record must not move or recount the marks'
    tap('記録帳を閉じる')
    restore_graphics()
    assert page.evaluate('frame3D.state.office.marked&&frame3D.state.office.inside')
    page.set_viewport_size({'width':844,'height':390})
    tap('扉まで戻る')
    button('廊下へ戻る').wait_for()
    page.keyboard.press('q')
    hall.wait_for()
    page.wait_for_function("()=>!frame3D.state?.office&&frame3D.state?.hall?.near?.link==='office'")
    assert saved()['stage']==1 and saved()['hp']==at_bend['hp']
    assert page.evaluate("tones.size===0&&!('marked' in frame3D.state.p)")
    tap('体育科教員室に入る')
    side.wait_for()
    page.wait_for_function('()=>frame3D.state?.office&&!frame3D.state.office.marked')
    page.reload()
    tap('続きから')
    hall.wait_for()
    button('体育科教員室に入る').wait_for()
    assert not errors,errors
    page.close()
    browser.close()
    print(engine,'common 2F → staffroom, tally book, both cameras, return and reload passed')

with sync_playwright() as pw:
    for engine in sys.argv[1:] or ['webkit']: check(pw,engine)
