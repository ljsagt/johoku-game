"""Use real taps on a phone to check landing directions and mode changes during a pursuit."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from projection import observe

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()

def check(pw, engine):
    browser = pw.chromium.launch(channel="chrome") if engine=="chrome" else getattr(pw,engine).launch()
    page = browser.new_page(viewport={"width":390,"height":844},has_touch=True,locale="ja-JP")
    page.set_default_timeout(12000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    observe(page)
    page.goto(game)

    def tap(text):
        page.get_by_role("button",name=text,exact=True).tap()

    def outside(label):
        page.evaluate("""label=>{
          const p=Object.assign(JohokuSchool.fresh(),{place:'corridor',name:'岡田',year:1,hp:100,
              hall:JohokuHall.create(label).position});
          localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
          localStorage.setItem(JohokuSaves.key+'.graphics','classic');
        }""",label)
        page.reload()
        page.evaluate("""()=>{
          const A=JohokuHallArt,draw=A.draw,chase=A.chase,stairs=A.stairs;
          window.retreat=[];
          A.draw=(g,w,h,hall,...args)=>{
            window.track={w,h,hall};
            for(const a of hall.pupils())if(a.returning)retreat.push([a.x,a.y,a.dir,a.moving,a.year]);
            return draw(g,w,h,hall,...args);
          };
          A.chase=(g,w,h,hall,p,t,e,f)=>{
            window.track={w,h,hall};
            window.war=e;window.match=f;
            return chase(g,w,h,hall,p,t,e,f);
          };
          const ctx=field.getContext('2d'),text=ctx.fillText.bind(ctx);
          A.stairs=(g,w,h,flight,...args)=>{
            window.labels={};
            ctx.fillText=(s,x,y,...rest)=>{
              if(/^[0-9]階へ$/.test(s)){
                const r=field.getBoundingClientRect(),q=new DOMPoint(x,y).matrixTransform(g.getTransform());
                labels[s]=[r.left+q.x*r.width/field.width,r.top+q.y*r.height/field.height];
              }
              return text(s,x,y,...rest);
            };
            stairs(g,w,h,flight,...args);
            ctx.fillText=text;
          };
        }""")
        tap("続きから")
        page.wait_for_function("()=>window.track&&track.hall.near")

    def walk(dx,dy=0):
        x,y=page.evaluate("""([dx,dy])=>{
          const {w,h,hall}=track,r=field.getBoundingClientRect();
          const p=JohokuHallArt.project(hall,w,h,hall.actor.x+dx,hall.actor.y+dy);
          return [r.x+p.x*r.width/w,r.y+p.y*r.height/h];
        }""",[dx,dy])
        assert page.evaluate("([x,y])=>document.elementFromPoint(x,y)===field",[x,y])
        page.touchscreen.tap(x,y)

    outside("中1A組")
    walk(175)
    page.wait_for_function("()=>!track.hall.goal && !track.hall.near")
    # Both staircases are on the right, the B staircase around two turns.
    assert "Ａ階段" in page.locator("#detail").inner_text() and "→" in page.locator("#detail").inner_text()
    assert "←" not in page.locator("#detail").inner_text()
    walk(151)
    page.wait_for_function("()=>track.hall.near?.label==='Ａ階段'")
    assert "↓" in page.locator("#hint").inner_text(), "this stair opens on the bottom side"
    tap("Ａ階段を使う")
    page.wait_for_function("()=>window.labels")
    assert set(page.evaluate("Object.keys(labels)"))=={"2階へ"}, "there is no fourth floor"
    assert "上がる" not in page.locator("#detail").inner_text()
    assert page.evaluate("""()=>{
      const {width,height}=field;
      const row=field.getContext('2d').getImageData(0,height*.25,width,1).data;
      return row.filter((v,i)=>i%4===1&&v>110).length>width*.1;
    }"""), "keep the lit landing visible instead of filling the top third with blank ceiling"
    page.touchscreen.tap(*page.evaluate("labels['2階へ']"))
    page.wait_for_function("()=>track.hall.anchor.floor===2")
    tap("Ａ階段を使う")
    page.wait_for_function("()=>labels['3階へ']")
    assert set(page.evaluate("Object.keys(labels)"))=={"1階へ","3階へ"}
    page.touchscreen.tap(*page.evaluate("labels['3階へ']"))
    page.wait_for_function("()=>track.hall.anchor.floor===3")

    outside("中2D組")
    tap("中2D組に入る")
    tap("扉へ逃げる")
    page.wait_for_function("()=>window.war?.outside")
    walk(170)
    page.wait_for_function("()=>match.frame.people.some(({actor:a})=>a!==match.player && war.inHall(a))")
    tap("メニュー")
    tap("立体表示にする")
    page.wait_for_function("()=>frame3D.state?.encounter===war && frame3D.state.fight===match")
    tap("メニュー")
    tap("軽量表示にする")
    page.locator('#game[data-graphics="2d"][data-view=study][data-combat]').wait_for()
    assert page.evaluate("war.outside && match.status==='playing' && !war.escaped()")
    for _ in range(12):
        if page.evaluate("game.dataset.view!=='study'"):
            break
        walk(193)
        page.wait_for_timeout(350)
    page.locator('#game[data-view=corridor]:not([data-combat])').wait_for()
    assert page.evaluate("track.hall.onCorner(track.hall.actor)")
    page.wait_for_function("()=>retreat.some(a=>a[3])")
    assert page.evaluate("""()=>{
      const [x,y,dir]=retreat[0];
      return retreat.some(a=>a[4]===2&&!a[3]&&a[0]===x&&a[1]===y&&Math.abs(a[2]-dir)>.1);
    }""")
    assert not errors, errors
    print(engine,"PASS phone stairs, mid-chase mode changes and return",flush=True)
    browser.close()

with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["chrome"]:
        check(pw,engine)
