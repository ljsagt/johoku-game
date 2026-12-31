"""Keep the chosen pupil through the mirror, a save reload and 高2I組 in both views."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game=(Path(__file__).resolve().parents[1]/"johoku-game.html").as_uri()
with sync_playwright() as pw:
    engine=sys.argv[1] if len(sys.argv)>1 else "webkit"
    browser=pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
    page=browser.new_page(viewport={"width":390,"height":844},has_touch=True,locale="ja-JP")
    page.set_default_timeout(10000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    observe(page)
    page.goto(game)
    dialog=page.locator("dialog[open]")

    def tap(name):
        page.get_by_role("button",name=name,exact=True).tap()

    def saved():
        return page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key))")

    def load(mode,**fields):
        page.evaluate("""([mode,fields])=>{
          const p={...JohokuSchool.fresh(),name:'北野',year:5,tidy:true,phone:'hidden',...fields};
          localStorage.clear();
          localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
          localStorage.setItem(JohokuSaves.key+'.graphics',mode==='2d'?'classic':'auto');
        }""",[mode,fields])
        resume(mode)

    def resume(mode):
        page.reload()
        page.evaluate("""()=>{
          const draw=JohokuPeople.draw;
          JohokuPeople.draw=(g,x,y,a)=>{
            if(a?.kind==='hero'&&g.canvas.id==='field')window.lead={...a,fight:game.hasAttribute('data-combat')};
            return draw(g,x,y,a);
          };
          const paint=CanvasRenderingContext2D.prototype.drawImage;
          window.photos={};
          CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
            if(['face','beforeStyle','afterStyle'].includes(this.canvas.id))
              photos[this.canvas.id]=[img.id,(args[0]+args[2]/2)/img.naturalWidth,args[1]];
            return paint.call(this,img,...args);
          };
        }""")
        tap("続きから")
        page.locator(f'#game[data-graphics="{mode}"]:not([data-view=title])').wait_for()

    def field(face,styled,bald=False):
        page.wait_for_function("""([face,styled,bald])=>{
          const depth=game.dataset.graphics==='3d';
          const a=depth?frame3D.people.find(p=>p.kind==='hero'):window.lead;
          return a?.face===face&&!!a.makeover===styled&&!!a.bald===bald&&
            (depth?!!frame3D.state.fight:a.fight)===game.hasAttribute('data-combat');
        }""",arg=[face,styled,bald])

    def picture(key="face"):
        # Chrome can encode identical crops differently after a reload.
        return tuple(page.evaluate("key=>photos[key]",key))

    mirror="メガネを外して髪を整える"
    load("2d",year=4)
    tap("身支度済み")
    assert mirror not in dialog.inner_text(),"wait until 高２"
    load("2d",bald=True,baldDays=2)
    tap("カバン")
    assert "髪が伸びたら" in dialog.inner_text() and mirror not in dialog.inner_text()
    shaved=picture()
    photos=set()
    for face in range(5):
        mode="3d" if face%2 else "2d"
        load(mode,face=face)
        field(face,False)
        original=picture()
        tap("カバン" if face%2 else "身支度済み")
        option=mirror if face in (0,3) else "髪型を整える"
        tap(option)
        assert "好感度 ＋1" in dialog.inner_text() and "ワル度 ＋10" in dialog.inner_text()
        assert picture("beforeStyle")==original
        expected=("makeoverArt",(face+.5)/5,0)
        assert picture("afterStyle")==expected
        assert page.evaluate("beforeStyle.toDataURL()!==afterStyle.toDataURL()")
        tap("今のまま")
        assert not saved()["makeover"] and saved()["bad"]==0 and picture()==original
        tap(option)
        tap("イメチェンする")
        assert "イメチェン済み" in dialog.inner_text() and option not in dialog.inner_text()
        tap("戻る")
        field(face,True)
        p=saved()
        assert (p["face"],p["makeover"],p["bad"])==(face,True,10)
        assert page.locator("#condition").inner_text()=="好感＋1"
        updated=picture()
        assert updated==expected and updated!=original
        photos.add(page.locator("#face").evaluate("c=>c.toDataURL()"))
        if face in (0,3):
            resume(mode)
            field(face,True)
            assert picture()==updated and saved()["bad"]==10
            if face==0:
                load(mode,**{**p,"bald":True,"baldDays":2})
                field(face,True,True)
                assert picture()==shaved and page.locator("#condition").inner_text()=="坊主"
            lesson=page.evaluate("JohokuSchool.stages[4].findIndex(s=>s.exam==='literature')")
            load(mode,**{**p,"place":"corridor","hall":{"label":"高2I組"},"stage":lesson})
            tap("高2I組に入る")
            page.locator("#game[data-combat]").wait_for()
            field(face,True)
            assert picture()==updated
    assert len(photos)==5 and not errors,errors
    print("PASS",engine,"five voluntary makeovers, cancel, shaved hair, reload and 高2I組 in 2D/3D")
    browser.close()
