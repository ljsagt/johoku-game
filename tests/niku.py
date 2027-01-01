"""The only route to the rematch is through the haunted hall. Keep one bout through the reveal."""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright
from projection import observe

url=(Path(__file__).resolve().parents[1]/"johoku-game.html").as_uri()


def exercise(browser,engine,mode):
    page=browser.new_page(viewport={"width":1024,"height":720},has_touch=engine!="firefox",locale="ja-JP")
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    observe(page)
    page.goto(url)
    page.evaluate("""mode=>{
      const p=Object.assign(JohokuSchool.fresh(),{name:'北野',year:6,stage:3,level:8,
        place:'walk',outside:{x:291,y:154},hp:130,maxHp:130,phone:'hidden',tidy:true});
      localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
      localStorage.setItem(JohokuSaves.key+'.graphics',mode==='2d'?'classic':'auto');
    }""",mode)
    page.reload()
    # Observe actual draws and the shared clock. No actor edits or injected game actions.
    page.evaluate("""()=>{
      window.seen={announcements:0,changes:0};
      const create=JohokuCombat.create,paint=JohokuPeople.draw,office=JohokuOffice.create;
      JohokuOffice.create=()=>seen.visit=office();
      JohokuCombat.create=opts=>{
        seen.space=opts.space;
        seen.reached=seen.visit?.atDesks&&seen.visit.rise===1&&seen.visit.seats.length===6;
        return seen.fight=create(opts);
      };
      new MutationObserver(()=>{
        if(words.textContent.includes('亭主改造計画'))seen.announcements++;
      }).observe(words,{childList:true});
      function look(a){
        if(a.coach!=='turf'||seen.fight?.status!=='playing')return;
        if(a.outfit==='stylish'){
          if(!seen.suit)seen.changes++;
          seen.suit=true;
        }else {seen.plain=true;seen.suit=false;}
        if(a.melee)seen[a.melee]=true;
      }
      frame3D.onFrame=frame=>frame.people.forEach(look);
      JohokuPeople.draw=(g,x,y,a)=>{
        if(g.canvas===field)look(a);
        return paint(g,x,y,a);
      };
    }""")
    page.locator("#start").click()
    page.locator(f'#game[data-view=walk][data-graphics="{mode}"]').wait_for()
    page.wait_for_timeout(320)
    assert not page.locator('[data-combat]').count(), "a legacy save on the pitch must not start the final"
    assert "体育科教員室" in page.locator("#detail").inner_text()
    def press(name):
        b=page.get_by_role("button",name=name,exact=True)
        b.click() if engine=="firefox" else b.tap()
    # A pupil who has reached the last school year can ask a club for
    # support, even if the old save never spent a growth point.
    press("部活")
    press("同盟・応援を選ぶ")
    page.locator(".gear").filter(has_text="少林寺拳法部").click()
    assert page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key)).ally==='少林寺拳法部'")
    page.keyboard.press('f')
    press('体育科教員室に入る')
    page.locator('#game[data-view=office]:not([data-combat])').wait_for()
    assert page.evaluate("seen.visit.actor.y===0 && !seen.visit.inside && !seen.visit.goal")
    page.keyboard.press('f')
    page.wait_for_timeout(240)
    assert "階段脇" in page.locator("#location").inner_text()
    page.get_by_role("button",name="扉を開ける",exact=True).wait_for()
    assert not page.evaluate("!!seen.fight"), "guidance and walking may not fight through a closed door"
    press('扉を開ける')
    page.locator(f'#game[data-view=office][data-combat][data-graphics="{mode}"]').wait_for()
    assert page.locator("#health").is_visible()
    assert not page.locator('#dock [data-do=object], #dock [data-do=law], #dock [data-do=door]').count()
    assert page.evaluate("seen.reached && seen.space.office && seen.fight.frame.people.length===2")
    assert "高１のリレー" in page.locator("#words").text_content()
    assert "体育科教員室" in page.locator("#chapter").inner_text()
    press("メニュー")
    press("体罰記録帳を開く")
    record=page.locator(".ledger tbody").inner_html()
    targets=page.locator(".ledger .targets").text_content()
    assert "石井、小川、原田" in targets
    frozen=page.evaluate("seen.fight.frame.time")
    page.wait_for_timeout(220)
    assert page.evaluate("seen.fight.frame.time")==frozen
    press("記録帳を閉じる")
    page.keyboard.down("Space")
    try:
        page.locator("#location").filter(has_text="肉を倒せ").wait_for()
        page.wait_for_function("()=>seen.suit",timeout=75000)
        assert page.evaluate("seen.plain && seen.fight.frame.leader==='肉'")
        assert not page.locator("#speech").is_hidden()
        words=page.locator("#words").inner_text()
        assert all(part in words for part in ("肉","亭主改造計画","参加","1.5倍","防御力","20％","全回復")),words
        state="()=>[seen.fight.frame.time,seen.fight.areaWait,seen.fight.frame.people.find(a=>a.chief).actor.resolve]"
        still=page.evaluate(state)
        assert still[2]==page.evaluate("seen.fight.frame.people.find(a=>a.chief).actor.max"), "the jacket restores the whole bar"
        page.keyboard.press("2")
        page.wait_for_timeout(250)
        assert page.evaluate(state)==still,"the makeover pauses attacks and the whole combat clock"
        if os.environ.get("FIELD_SHOTS"):
            page.screenshot(path=str(Path(os.environ["FIELD_SHOTS"])/f"{mode}-niku.png"))
        if mode=="2d":
            page.locator("#speech").click()
        page.wait_for_function("t=>seen.fight.frame.time>t+.3",arg=still[0],timeout=15000)
        # Save the area attack for the miscount. Use the home club's
        # invulnerability when a warning appears, and eat after losing 40 HP.
        for _ in range(300):
            actions=page.evaluate("""()=>{
                if(!game.hasAttribute('data-combat'))return null;
                const {people,time}=seen.fight.frame, boss=people.find(a=>a.chief).actor;
                return [+health.textContent.split(' ')[1],
                    +dock.querySelector('[data-do=eat]').getAttribute('aria-label').match(/[0-9]+/)[0],
                    boss.weak>time && !seen.fight.areaWait, !!boss.cast && !seen.fight.specialWait];
            }""")
            if not actions:
                break
            hp,bento,counter,evade=actions
            assert 0 <= bento <= 3
            if hp<=90 and bento:
                page.keyboard.press("4")
            if evade:
                page.keyboard.press("5")
            if counter:
                page.keyboard.press("2")
            page.wait_for_timeout(250)
        else:
            raise AssertionError((engine,mode,actions,errors))
    finally:
        page.keyboard.up("Space")
    assert page.evaluate("seen.fight.status==='won'&&seen.announcements===1&&seen.changes===1")
    assert page.evaluate("seen.tackle&&seen.press"),"both motions should be visible during a normal encounter"
    assert page.evaluate("seen.visit.result.fight.frame.people.some(p=>p.appearance.pose==='down')")
    assert page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key)).place==='graduation'")
    assert page.locator('#game[data-view=office]').is_visible()
    assert '技の習得' not in page.locator('#toast').inner_text(), "there is no equipment menu after the last duel"
    press("体罰記録帳を開く")
    assert page.locator(".ledger tbody").inner_html()==record
    assert page.locator(".ledger .targets").text_content()==targets,"defeating the boss does not rewrite the ledger"
    press("記録帳を閉じる")
    press("顛末を見る")
    ending=page.locator('dialog[open]').inner_text()
    assert '回収に２年' in ending and '技の習得' not in ending
    press("続きを見る")
    page.locator('#game[data-view=university]').wait_for()
    press("3 早稲田大学")
    assert page.locator("dialog[open] .choices button").filter(has_text="日本体育大学").count()==4
    press("1 日本体育大学")
    assert all(t in page.locator("dialog[open]").inner_text() for t in ("知力テスト","体力テストで落ちました","あなたの浪人は決まりました"))
    press("卒業式へ")
    page.locator('#game[data-view=graduation]').wait_for()
    assert not errors,errors
    page.close()
    print(engine,mode,"OK",flush=True)


def retry(browser,engine):
    # A real loss and a reload during the approach. Even a save at the
    # nearest possible spot always puts the player outside the passage.
    page=browser.new_page(viewport={"width":320,"height":480},has_touch=engine!="firefox",locale="ja-JP")
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    def press(name):
        b=page.get_by_role("button",name=name,exact=True)
        b.click() if engine=="firefox" else b.tap()
    def bend():
        page.locator("#game[data-view=corridor]:not([data-combat])").wait_for()
        assert '体育科教員室' in page.locator("#location").inner_text()
        assert page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key)).stage===3")
    def enter():
        press('体育科教員室に入る')
        page.locator('#game[data-view=office]:not([data-combat])').wait_for()
        press('奥へ進む')
        press('扉を開ける')
        page.locator('#game[data-view=office][data-combat]').wait_for()
    page.goto(url)
    page.evaluate("""()=>{
      const p=Object.assign(JohokuSchool.fresh(),{name:'北野一二三四五六七八',year:6,stage:3,level:8,
        place:'corridor',hall:JohokuHall.fromEntrance('common','office').position,
        hp:1,maxHp:130,phone:'hidden',tidy:true});
      localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
    }""")
    page.reload()
    press('続きから')
    bend()
    press('体育科教員室に入る')
    press('奥へ進む')
    press('立ち止まる')
    page.reload()
    press('続きから')
    bend()
    enter()
    press('メニュー')
    press('遊び方')
    press('先生の技一覧')
    assert page.locator('dialog[open] .sheetText').evaluate("""scroller=>{
        const row=scroller.querySelector('tbody [aria-current="true"]');
        return row?.cells[0].textContent==='肉' &&
          row.getBoundingClientRect().top >= scroller.querySelector('thead th').getBoundingClientRect().bottom-1 &&
          row.getBoundingClientRect().bottom <= scroller.getBoundingClientRect().bottom+1;
    }"""),"show the current teacher's moves immediately, even on a short phone"
    press('しおりへ戻る')
    press('メニューへ')
    press('戦闘をやり直す')
    press('入口へ')
    bend()
    enter()
    press('メニュー')
    press('軽量表示にする')
    page.locator('#game[data-view=office][data-combat][data-graphics="2d"]').wait_for()
    page.keyboard.press("q")
    bend()
    enter()
    page.keyboard.press("2")
    page.locator("#speech[hidden]").wait_for(state="attached")
    assert page.locator("#hint").is_hidden(), "keep the threshold clear on short screens"
    page.set_viewport_size({"width":844,"height":390})
    page.locator("#game[data-view=nurse]").wait_for()
    assert page.evaluate("""()=>{
        const p=JSON.parse(localStorage.getItem(JohokuSaves.key));
        return p.bag?.kind==='turf' && p.bag.confiscated && !p.weapons.length && p.stage===3;
    }""")
    press("カバンを取りに行く")
    assert "体育科教員室" in page.locator("dialog[open]").inner_text()
    press("受け取る")
    bend()
    press('体育科教員室に入る')
    press('廊下へ戻る')
    bend()
    assert not errors,errors
    page.close()
    print(engine,"reload, restart, display switch, withdrawal, loss and bag all return to the bend",flush=True)


with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser=pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        for mode in ("2d","3d"):
            exercise(browser,engine,mode)
        retry(browser,engine)
        browser.close()
