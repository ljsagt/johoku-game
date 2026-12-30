"""People sharing an oblique pavement should be on the same scale as the hero."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        page = browser.new_page(locale="ja-JP")
        page.goto(game)
        groups = page.evaluate("""() => {
            const canvas = document.createElement('canvas');
            canvas.width = 1100; canvas.height = 655;
            const ctx = canvas.getContext('2d');
            const p = JohokuSchool.fresh();
            const hero = {time:7.5, dir:1.24, moving:false, phase:0};
            const groups = {}, draw = JohokuPeople.draw;
            let group;
            // A seated pupil is painted once at double resolution onto a
            // desk sprite. Check its final displayed size on each blit.
            const sprites=new WeakMap();
            function measure(m,x,y,o) {
                const foot=m.transformPoint({x,y});
                if (foot.x>=0 && foot.x<canvas.width && foot.y>=0 && foot.y<canvas.height) {
                    const scale=Math.hypot(m.c,m.d);
                    group.push([o.kind, o.height * scale, JohokuPeople.apparentHeight(o) * scale, o.year]);
                }
            }
            JohokuPeople.draw = (g,x,y,o) => {
                if(g===ctx)measure(g.getTransform(),x,y,o);
                else sprites.set(g.canvas,{m:g.getTransform(),x,y,o});
            };
            const blit=ctx.drawImage.bind(ctx);
            ctx.drawImage=(img,...args)=>{
                const s=sprites.get(img);
                if(s){
                    const [x,y,w=img.width,h=img.height]=args;
                    const m=ctx.getTransform().translate(x,y).scale(w/img.width,h/img.height);
                    measure(m.multiply(s.m),s.x,s.y,s.o);
                }
                blit(img,...args);
            };
            try {
                for (const [name, mode, m] of [
                    ['station','road',0], ['lane','road',70], ['shops','road',JohokuRoute.shopTurn],
                    ['gate','road',JohokuRoute.length-12], ['north','north',0], ['sweets','sweets',0]
                ]) {
                    for(const year of [1,6]) {
                        groups[name+year] = group = [];
                        JohokuTown.draw(ctx,1100,655,{...p,m,year},mode,hero);
                    }
                }
                groups.campus = group = [];
                JohokuWalkArt.draw(ctx,1100,655,JohokuWalk.create(),p,hero.time,null);
                groups.corridor = group = [];
                JohokuHallArt.draw(ctx,1100,655,JohokuHall.create('中1A組'),p,hero.time,'中1A組');
                groups.study = group = [];
                JohokuHallArt.study(ctx,JohokuHall.study('中1B組'),p,hero.time);
                return groups;
            } finally { JohokuPeople.draw = draw; }
        }""")
        for place, people in groups.items():
            hero, = [height for kind, height, *_ in people if kind == "hero"]
            assert len(people) > 1, place
            if place=="study":
                assert len(people)>=7, "the check must include the four seated students"
            for kind, height, seen, year in people:
                minimum = 1 if kind in ("passer", "clerk", "teacher") else .94
                assert minimum <= height / hero <= 1.1, (place, kind, height, hero)
                if kind in ("passer", "clerk", "teacher"):
                    assert height == seen, (place, kind)
                if place[-1].isdigit() and kind in ("hero", "student"):
                    assert year in range(1, 7), (place, kind, year)
                    if kind == "hero":
                        assert year == int(place[-1]), place
                        if year == 6:
                            first, = [n for k, _, n, _ in groups[place[:-1]+"1"] if k == "hero"]
                            assert 1.11 < seen / first < 1.2, (place, seen, first)
        assert len({year for kind, _, _, year in groups["sweets1"] if kind=="student"}) >= 4
        print(engine, "PASS street, shop, campus, corridor and classroom scale")
        browser.close()
