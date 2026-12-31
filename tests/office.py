"""Only the side passage changes camera. The ordinary school stays put on return."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game=(Path(__file__).resolve().parents[1]/'johoku-game.html').as_uri()

def check(pw,engine):
    browser=pw.chromium.launch(channel='chrome') if engine=='chrome' else getattr(pw,engine).launch()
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
    assert page.evaluate("frame3D.state.office.seats.length===8&&frame3D.state.office.actor.y===0")
    tap('奥へ進む')
    button('点呼簿を開く').wait_for()
    page.keyboard.press('e')
    button('点呼簿を閉じる').wait_for()
    assert '北野' in page.locator('[data-pupil]:visible').first.text_content()
    assert page.locator('.ledger tbody tr').count()==9
    assert page.locator('.ledger tbody tr').last.locator('[data-pupil]').text_content()=='北野一二三四五六七八'
    assert page.evaluate("""()=>{
        const names=frame3D.state.office.seats.map(s=>JohokuSchool.teachers[s.coach]);
        return !frame3D.state.office.marked&&names.every(name=>sheet.innerText.includes(name));
    }""")
    # All nine rows and the warning must fit, even with a ten-character name.
    for w,h in [(390,844),(320,480),(320,568),(360,640),(844,390),(568,320),(480,320),(1180,760)]:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_timeout(220)
        assert page.evaluate("""()=>{
            const b=sheet.querySelector('.primary').getBoundingClientRect();
            const card=sheet.getBoundingClientRect(),warning=sheet.querySelector('.sheetText p').getBoundingClientRect();
            const pupil=sheet.querySelector('[data-pupil]');
            return b.right<card.right-10&&(b.right<=warning.left||b.top>=warning.bottom+5)&&
              pupil.offsetHeight<=parseFloat(getComputedStyle(pupil).lineHeight)+1&&
              b.top>0&&b.bottom<=innerHeight&&sheet.scrollWidth<=sheet.clientWidth+1&&
              sheet.scrollHeight<=sheet.clientHeight+1;
        }"""),(engine,w,h)
    tap('点呼簿を閉じる')
    page.wait_for_function('()=>frame3D.state.office.marked&&tones.size===1')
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
    print(engine,'common 2F → staffroom, roll book, both cameras, return and reload passed')
    browser.close()

with sync_playwright() as pw:
    for engine in sys.argv[1:] or ['webkit']: check(pw,engine)
