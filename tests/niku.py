"""Fight the final coach with held attacks. His one-off reveal must keep this very bout."""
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
      const p=Object.assign(JohokuSchool.fresh(),{name:'北野',year:6,stage:2,level:8,
        place:'walk',outside:{x:291,y:154},hp:180,maxHp:180,phone:'hidden',tidy:true});
      localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
      localStorage.setItem(JohokuSaves.key+'.graphics',mode==='2d'?'classic':'auto');
    }""",mode)
    page.reload()
    # Observe actual draws and the shared clock. No actor edits or injected game actions.
    page.evaluate("""()=>{
      window.seen={announcements:0,changes:0};
      const create=JohokuCombat.create,paint=JohokuPeople.draw;
      JohokuCombat.create=opts=>seen.fight=create(opts);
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
    page.locator(f'#game[data-view=walk][data-combat][data-graphics="{mode}"]').wait_for()
    page.keyboard.down("Space")
    try:
        page.wait_for_function("()=>seen.suit",timeout=75000)
        assert page.evaluate("seen.plain && seen.fight.frame.leader==='肉'")
        assert not page.locator("#speech").is_hidden()
        words=page.locator("#words").inner_text()
        assert all(part in words for part in ("肉","亭主改造計画","参加","1.5倍")),words
        state="()=>[seen.fight.frame.time,seen.fight.areaWait,seen.fight.frame.people.find(a=>a.chief).actor.resolve]"
        still=page.evaluate(state)
        page.keyboard.press("2")
        page.wait_for_timeout(250)
        assert page.evaluate(state)==still,"the makeover pauses attacks and the whole combat clock"
        if os.environ.get("FIELD_SHOTS"):
            page.screenshot(path=str(Path(os.environ["FIELD_SHOTS"])/f"{mode}-niku.png"))
        if mode=="2d":
            page.locator("#speech").click()
        page.wait_for_function("t=>seen.fight.frame.time>t+.3",arg=still[0],timeout=15000)
        page.locator("#game:not([data-combat])").wait_for(timeout=75000)
    finally:
        page.keyboard.up("Space")
    assert page.evaluate("seen.fight.status==='won'&&seen.announcements===1&&seen.changes===1")
    assert page.evaluate("seen.tackle&&seen.press"),"both motions should be visible during a normal encounter"
    assert not errors,errors
    page.close()
    print(engine,mode,"OK",flush=True)


with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser=pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
        for mode in ("2d","3d"):
            exercise(browser,engine,mode)
        browser.close()
