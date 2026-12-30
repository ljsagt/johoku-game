"""The selected face belongs to the save slot, including after a rename and a reload."""
from pathlib import Path
from projection import observe
import sys
from playwright.sync_api import sync_playwright

url=(Path(__file__).resolve().parents[1]/"johoku-game.html").as_uri()
with sync_playwright() as pw:
    engine=sys.argv[1] if len(sys.argv)>1 else "webkit"
    browser=pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
    touch=engine!="firefox"
    page=browser.new_page(viewport={"width":390,"height":844},locale="ja-JP",has_touch=touch)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.set_default_timeout(10000)
    observe(page)
    page.add_init_script('''(()=>{
        let people;
        Object.defineProperty(window,'JohokuPeople',{get:()=>people,set(api){
          people=api;
          const draw=api.draw;
          api.draw=(g,x,y,a)=>{
            if(a?.kind==='hero'&&g.canvas?.id==='field')window.lead=a.face;
            return draw(g,x,y,a);
          };
        }});
    })()''')
    page.goto(url)

    def field_face(i):
        page.wait_for_function('i=>document.getElementById("game").dataset.graphics==="3d"?frame3D.people.find(a=>a.kind==="hero")?.face===i:window.lead===i',arg=i)

    def tap(name):
        b=page.get_by_role("button",name=name,exact=True)
        b.tap() if touch else b.click()

    def face(i):
        b=page.locator(f"[data-face='{i}']")
        b.tap() if touch else b.click()
        assert b.get_attribute("aria-pressed")=="true"

    def picture(selector):
        return page.locator(selector).evaluate("c=>c.toDataURL()")

    def first():
        return page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key))")

    tap("新規ゲーム")
    assert page.locator("[data-face]").count()==5
    choices=set()
    for i in range(5):
        face(i)
        choices.add(picture("#actor"))
    assert len(choices)==5,"all five previews should be different"
    for w,h in [(320,568),(568,320),(820,1180),(1280,800)]:
        page.set_viewport_size({"width":w,"height":h})
        assert page.locator("dialog").evaluate("d=>d.scrollWidth<=d.clientWidth+1")
        face(3)
    page.get_by_label("主人公の名前").fill("直人")
    tap("登校する")
    page.locator('#game[data-view="road"]').wait_for()
    field_face(3)
    original=picture("#face")
    assert first()["face"]==3
    tap("メニュー")
    tap("名前・顔を変更")
    face(1)
    tap("戻る")
    tap("戻る")
    assert original==picture("#face") and first()["face"]==3,"a cancelled change leaked"
    tap("メニュー")
    tap("名前・顔を変更")
    face(1)
    tap("変更する")
    field_face(1)
    updated=picture("#face")
    assert first()["face"]==1 and updated!=original
    page.reload()
    tap("続きから")
    field_face(1)
    assert picture("#face")==updated
    tap("メニュー")
    tap("タイトルへ")
    tap("新規ゲーム")
    assert page.locator("[data-face='0']").get_attribute("aria-pressed")=="true"
    page.get_by_label("主人公の名前").fill("次郎")
    tap("登校する")
    assert first()["face"]==1 and picture("#face") not in (original,updated)
    field_face(0)
    assert not errors,errors
    print("PASS",engine,"five distinct previews, cancel, rename, reload and new slot")
    browser.close()
