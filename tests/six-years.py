"""Play the self-contained release from admission to graduation without injecting a save."""
from pathlib import Path
from projection import observe
import sys
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()
with sync_playwright() as playwright:
    engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
    mode = sys.argv[2] if len(sys.argv) > 2 else "3d"
    assert mode in ("2d", "3d")
    browser = playwright.chromium.launch(channel="chrome") if engine == "chrome" else getattr(playwright,engine).launch()
    page = browser.new_page(viewport={"width": 1280, "height": 800}, locale="ja-JP")
    page.set_default_timeout(30000)
    errors, outbound = [], []
    def log_error(error):
        errors.append(str(error))
        print(engine, "page error", error, flush=True)

    page.on("pageerror", log_error)
    page.on("request", lambda req: outbound.append(req.url) if req.url.startswith("http") else None)
    # Keep random encounters out of this route. All movement, damage and saves run in real time.
    page.add_init_script("Math.random = () => 0.53")
    observe(page)
    page.goto(game)
    dialog = page.locator("dialog[open]")

    def cast_check():
        # Check the actors that actually reach each renderer. A visitor on a
        # normal school day or an incorrect coach should be visible to the test.
        page.evaluate("""() => {
            window.cast = {guests: [], staff: {}};
            const make=JohokuCombat.create;
            JohokuCombat.create=(...args)=>cast.fight=make(...args);
            // Use the same pointer tests on both displays. Read the coordinates
            // painted on the canvas, with the room or field camera applied.
            const study=JohokuHallArt.study;
            JohokuHallArt.study=(g,inside,p,time)=>{
                const m=g.getTransform(),r=g.canvas.getBoundingClientRect();
                cast.walk=[inside.actor.x,inside.actor.y];
                cast.screen=a=>{
                    const q=m.transformPoint(a);
                    return [r.x+q.x*r.width/field.width,r.y+q.y*r.height/field.height];
                };
                return study(g,inside,p,time);
            };
            frame3D.onFrame=({state,people,screen,graph})=>{
                cast.screen=screen;
                if(state.inside)cast.walk=[state.inside.actor.x,state.inside.actor.y];
                for(const actor of people){
                    if(actor.kind==='visitor'&&!cast.guests.includes(state.view))cast.guests.push(state.view);
                    // The gatekeeper has the same model as the final opponent.
                    if(state.view==='office'&&actor.coach!=='turf')continue;
                    if(state.fight&&actor.key!=='duty'&&actor.kind==='teacher'&&actor.coach){
                        const role=['recruit','math','turf','physics'].indexOf(actor.coach);
                        cast.staff.field=role;
                        field.dataset.coach=role;
                        // Read the actual skinned head UVs independently from the story role.
                        const m=graph.children.find(o=>o.isSkinnedMesh&&o.visible&&
                            Math.hypot(o.position.x-actor.x,o.position.z-actor.y)<.01);
                        if(!m?.material.map||!m.skeleton.getBoneByName('head'))continue;
                        const uv=m.geometry.getAttribute('uv');
                        for(let i=0;i<uv.count;i++){
                            const u=uv.getX(i),v=uv.getY(i);
                            if(u===.875&&v===.125)continue;
                            field.dataset.model=Math.floor(4*u)+4*Math.floor((1-v)*4)-10;
                            break;
                        }
                    }
                }
            };
            const paint = JohokuPeople.draw;
            JohokuPeople.draw = function(g,x,y,options) {
                if (options?.kind==='visitor' && !cast.guests.includes(game.dataset.view))
                    cast.guests.push(game.dataset.view);
                if(g.canvas===field&&game.hasAttribute('data-combat')&&options?.kind==='teacher'&&options.coach){
                    const role=['recruit','math','turf','physics'].indexOf(options.coach);
                    cast.staff.field=role;
                    field.dataset.coach=role;
                }
                return paint(g,x,y,options);
            };
            // The illustrated science lesson still uses the original portrait.
            const draw = CanvasRenderingContext2D.prototype.drawImage;
            CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
                if (image.id==='headsArt' && this.canvas===field && game.hasAttribute('data-combat'))
                    field.dataset.model=Math.floor(args[1]/(image.naturalWidth/4));
                if (image.id === 'staffArt' || image.id === 'staffRightArt') {
                    const col = image.id === 'staffRightArt' ? 1 : 0;
                    cast.staff[this.canvas.id] = col+2*Math.floor(args[1]/image.naturalWidth);
                    if (this.canvas.id === 'field') this.canvas.dataset.coach = cast.staff.field;
                }
                return draw.call(this, image, ...args);
            };
        }""")
    cast_check()

    def save():
        return page.evaluate("JSON.parse(localStorage.getItem('johoku.rokunen.v1'))")

    def failure(name):
        state=page.evaluate("""()=>({
          page:game.dataset.view,place:document.querySelector('#location').textContent,
          choices:dock.innerText,story:document.querySelector('dialog[open]')?.innerText,
          focused:document.hasFocus(),hidden:document.hidden
        })""")
        pupil=save() or {}
        return AssertionError((name,state,pupil.get("m"),pupil.get("side"),errors))

    def click(name, exact=True):
        try:
            page.get_by_role("button", name=name, exact=exact).click()
        except Exception as cause:
            raise failure(name) from cause

    def view(name):
        try:
            page.locator(f"#game[data-view={name}]").wait_for()
        except Exception as cause:
            raise failure(name) from cause

    def recollection(key,opener,speaker,last):
        view("memory")
        assert opener in dialog.inner_text(), dialog.inner_text()
        click("続きを見る")
        page.locator("#speech:not([hidden])").wait_for()
        assert speaker in page.locator("#words").inner_text()
        dialog.wait_for()
        assert last in dialog.inner_text(),dialog.inner_text()
        assert save()["memories"].count(key)==1
        click("先へ")

    def commute():
        view("road")
        # The six chapters are grades, not a year offset from admission.
        pupil = save()
        grade = ("中１", "中２", "中３", "高１", "高２", "高３")[pupil["year"]-1]
        label = page.locator("#chapter").inner_text()
        if pupil["direction"] == -1:
            assert label.startswith(grade+" 下校"), label
        elif pupil["year"] == 1:
            assert label.startswith("1999年４月１日"), label
        else:
            assert label.startswith(grade+"の春 登校"), label
        click("早送り")
        if pupil["year"]==1 and pupil["direction"]<0:
            recollection("omura","大村先輩","メンチになってるぞ","メンチ")
        click("先へ進む")

    visits=[]
    def arrive():
        stage = page.evaluate("JohokuSchool.nextStage(JSON.parse(localStorage.getItem('johoku.rokunen.v1')))")
        visits.append(stage.get("coach",stage["kind"]))
        print("Visit",stage["name"],flush=True)
        view_before = page.locator("#game").get_attribute("data-view")
        page.locator("#dock [data-do=guide],#dock [data-do=venue]").click()
        room = stage.get("room")
        if room and not (view_before == "study" and stage.get("exam")=="physics"):
            view("corridor")
            enter = page.get_by_role("button", name=room + "に入る", exact=True)
            enter.wait_for()
            assert not dialog.count(), "travelling to the classroom must leave the player in control"
            enter.click()
        return stage

    def start(coach=None):
        page.evaluate("() => {cast.staff = {};delete field.dataset.model;delete field.dataset.coach;}")
        stage = arrive()
        if stage["kind"]=="turf":
            click("体育科教員室に入る")
            view("office")
            assert "階段脇" in page.locator("#location").inner_text()
            assert not page.locator("[data-combat]").count()
            click("奥へ進む")
            click("扉を開ける")
            site = "office"
        else:
            site = "walk" if stage["kind"] in ("relay","soccer") else "study"
        page.locator(f"#game[data-view={site}][data-combat]").wait_for()
        assert not dialog.count()
        actual = page.evaluate("cast.fight.frame.leader")
        assert actual == page.evaluate("c=>JohokuSchool.teachers[c]", stage["coach"]), (actual, stage)
        assert not page.locator("#game[data-errand]").count()
        if coach is not None:
            page.locator(f'#field[data-coach="{coach}"]').wait_for()
            page.locator(f'#field[data-model="{coach}"]').wait_for()
        elif stage["kind"]=="dojo":
            assert page.evaluate("cast.fight.frame.people.some(a=>a.chief&&a.appearance.martial==='judo')")

    def win():
        page.locator("#game:not([data-combat])").wait_for()
        assert not dialog.count(), dialog.inner_text() if dialog.count() else errors
        assert page.locator("#game").get_attribute("data-view") in ("walk","study","office")
        assert page.locator("#more").text_content() == "顛末", errors

    def story():
        page.locator("#speech").click()
        click("続きを見る")

    def object_to(*answers):
        for answer in answers:
            page.locator("[data-do=object].emerald").wait_for()
            page.keyboard.press("v")
            assert "北野は何と返す？" in dialog.inner_text()
            option = dialog.get_by_role("button",name=answer)
            line = option.inner_text().strip()
            option.click()
            # Even the winning retort belongs to the pupil. It must stay
            # visible after the letter of withdrawal replaces the orders.
            spoken = page.locator("#words").inner_text()
            assert spoken.startswith("北野「"+line+"」"), (line, spoken)
        win()

    def battle(classroom):
        start(coach=2 if save()["year"]==4 else None)
        if classroom:
            click("扉に設置")
        page.keyboard.press("1")
        page.keyboard.down("Space")
        # Let the UI drive replenishment and both independently timed skills.
        for _ in range(210):
            if errors:
                raise AssertionError(errors)
            state = page.evaluate("""() => game.hasAttribute('data-combat') ? [
                Number(health.textContent.split(' ')[1]),
                Number(detail.textContent.match(/([0-9]+)本/)[1]),
                !!document.querySelector('#dock [data-do=w0].active'),
                !!document.querySelector('#dock [data-do=area]:enabled'),
                !!document.querySelector('#dock [data-do=special]:enabled')
            ] : null""")
            if not state:
                break
            hp,chalk,unarmed,area,special = state
            if hp < 50:
                page.keyboard.press("4")
            if area:
                page.keyboard.press("2")
            if special:
                page.keyboard.press("5")
            if chalk < 3:
                page.keyboard.press("r")
            elif unarmed:
                page.keyboard.press("1")
            page.wait_for_timeout(400)
        else:
            raise AssertionError((page.locator("#game").get_attribute("data-view"),hp,chalk,errors))
        page.keyboard.up("Space")
        win()

    def practical(teacher, coach=None):
        previous = save()["stage"]
        start(coach)
        assert page.evaluate("cast.fight.frame.leader") == teacher
        assert not page.locator("#dock [data-do=object], #dock [data-do=law]").count()
        page.keyboard.press("0")
        page.keyboard.down("Space")
        try:
            win()
        finally:
            page.keyboard.up("Space")
        assert save()["stage"]==previous+1

    def open_floor():
        # The non-classroom back wall is walkable except at its actual exit (x=802).
        for x in (475,675):
            page.mouse.click(*page.evaluate("x=>cast.screen({x,y:142})",x))
            for _ in range(60):
                assert not errors and not dialog.count(), errors
                if page.evaluate('x=>cast.walk[1]<164 && Math.abs(cast.walk[0]-x)<4',x): break
                page.wait_for_timeout(100)
            else:
                raise AssertionError((x,page.evaluate("cast.walk")))
            view("study")

    def next_year(year):
        click("カバン")
        assert ("スクールバッグ" if year-1 in (2,4) else "黒いリュック") in dialog.inner_text()
        while page.locator(".keyGrid .paper:not(:disabled)").count():
            page.locator(".keyGrid .paper").filter(has_text="勤勉").click()
        click("戻る")
        click("下校する")
        if year==6:
            assert "俺がまとめたグラフだ" in dialog.inner_text()
            assert dialog.locator("[data-intake]").count()==27
            click("先生の宣言を聞く")
            assert "東大に20人" in dialog.inner_text()
            click("授業を終えて下校する")
        commute()
        click("次の学年へ")
        click("登校する")
        assert save()["year"] == year
        click("身支度")
        outfit = {2: "指定外のシャツ", 4: "指定外のセーター"}.get(year, "標準の学ラン")
        page.locator(".outfits button").filter(has_text=outfit).click()
        commute()
        view("walk")
        assert not dialog.count()
        assert save()["phone"] == "hidden"
        bag = "satchel" if year in (2,4) else "backpack"
        page.locator(f'#dock [data-do=bag] .item.{bag}').wait_for()
        print("Entering school year", year, flush=True)

    click("2D 軽量" if mode == "2d" else "3D 立体")
    click("新規ゲーム")
    assert "1999年４月１日" in dialog.inner_text()
    page.get_by_label("主人公の名前").fill("北野")
    click("登校する")
    assert page.locator("#game").get_attribute("data-graphics")==mode
    click("メニュー")
    click("これまでの話")
    assert "1999年４月１日" in dialog.inner_text()
    click("戻る")
    click("制作メモ")
    assert "1999年４月１日" in dialog.inner_text() and "2004年３月" in dialog.inner_text()
    click("戻る")
    click("戻る")
    commute()
    view("walk")
    assert not dialog.count()
    assert save()["phone"] == "held"
    start(coach=0)
    page.keyboard.press("t")
    object_to("来ない自由", "背番号も書くなら", "今から帰る")
    story()
    recollection("chemistry","二宮先生","金家くん「自殺ですか？」","黒板消し")
    view("science")
    assert page.evaluate("cast.staff.actor") == 3
    blackboard = dialog.inner_text()
    assert "入射角" in blackboard and "反射角" in blackboard and "窓" in blackboard
    assert not any(symbol in blackboard for symbol in ("ENSTEIN","アインシュタイン","∫","λ","微分","積分"))
    click("次の授業へ")
    view("english")
    assert "I am" in dialog.inner_text() and "We are" in dialog.inner_text()
    assert "サザエさん" in dialog.inner_text()
    assert dialog.get_by_role("button",name="教室へ戻る",exact=True).is_visible()
    click("黒板を裏返す")
    recollection("english","サザエさん","イギリス最高","高木")
    assert dialog.get_by_role("button",name="教室へ戻る",exact=True).is_visible()
    click("美術の授業へ")
    recollection("art","ザビエル","自画像","小川")
    practical("ムチオ先生")
    practical("サザエさん")
    # The rugby memory is a free detour. The school year is already complete.
    assert save()["stage"] == 3
    click("廊下へ")
    click("屋外へ")
    click("行き先")
    click("土のグラウンド")
    recollection("rugby","ラグビー部","小川","ポール")

    next_year(2)
    battle(classroom=False)
    assert "witness" in save()["evidence"]
    open_floor()
    start()
    page.keyboard.press("2")
    object_to("ここ、畳", "一本勝負で二本", "今の礼で終わり")
    open_floor()
    practical("ヒャックマン")

    next_year(3)
    battle(classroom=True)
    story()
    click("教室へ戻る")
    practical("ジャミ", coach=1)
    start()
    page.locator("[data-do=law].emerald").wait_for()
    page.keyboard.press("l")
    click("まだ呼ばない")
    assert not save()["lawUsed"]
    page.keyboard.press("l")
    click("ヨウスケの親を呼ぶ")
    win()
    story()
    click("校庭に戻る")
    assert page.evaluate("cast.guests") == []
    assert (page.evaluate("frame3D.count")>0) == (mode=="3d")
    page.reload()
    cast_check()
    click("続きから")
    view("walk")
    assert page.locator("#game").get_attribute("data-graphics")==mode
    assert save()["lawUsed"]

    next_year(4)
    battle(classroom=False)
    practical("ザビエル")
    arrive()
    click("幕を上げる")
    click("ＪＯＹ焼きそばを買いに行く")
    assert "私、北野と二人" in dialog.inner_text()
    click("澪の誘いに応じる")
    click("今すぐ行く")
    click("ＭＤをしまう")
    assert save()["festival"] == "caught"

    next_year(5)
    page.keyboard.press("x")
    click("ハッキング開始")
    for grade in ["中3", "高1", "中1", "中2", "高1"]:
        click(grade, False)
    click("カバンにしまう")
    assert save()["owned"].count("disk") == 1 and save()["stage"] == 0
    battle(classroom=True)
    assert arrive()["room"]=="第1化学室"
    click("角砂糖を取る")
    click("カバンにしまう")
    assert save()["stage"]==2 and not save()["charred"]
    practical("ガンダム")
    start()
    assert page.evaluate("cast.fight.friendly && cast.fight.frame.leader==='倉本先生'")
    assert "チンリー" in page.locator("#words").text_content()
    page.locator("#speech").click()
    assert "K光" in page.locator("#words").text_content()
    page.locator("#speech").click()
    click("約束の日へ")
    click("高2I組に戻る")
    assert not page.locator("#dock [data-do=use]").count()
    assert save()["stage"]==page.evaluate("JohokuSchool.stages[4].findIndex(s=>s.kind==='sugar')") and save()["won"]==8
    arrive()
    click("角砂糖の魔法をかける")
    click("正門前に戻る")
    assert save()["charred"]

    next_year(6)
    click("部活")
    click("同盟・応援を選ぶ")
    page.locator(".gear").filter(has_text="ラグビー部").click()
    assert save()["won"] == 9
    arrive()
    view("physics")
    assert page.evaluate("cast.staff.actor") == 3
    assert "私立文系" in dialog.inner_text() and "20人" in dialog.inner_text()
    click("先生の返事を聞く")
    assert "物理" in dialog.inner_text()
    click("授業を始める")
    assert "ファインマン物理学" in dialog.inner_text() and "ENSTEIN" not in dialog.inner_text()
    click("後ろの席からひと言")
    assert "でも先生、青山大学の物理科ですよね" in dialog.inner_text()
    click("先生が黒板を向く")
    blackboard = dialog.inner_text()
    for symbol in ("高３","大学物理","アインシュタイン","ENSTEIN","L君「先生、Iが抜けています」"):
        assert symbol in blackboard, blackboard
    click("先生の手元を見る")
    assert "EINSTEIN" in dialog.inner_text() and "えー、なんだっけ" in dialog.inner_text()
    click("前の席を見る")
    assert all(s in dialog.inner_text() for s in ("T村君「先生、そこはλです」","∫","−λt","−λT"))
    click("最後の板書を見る")
    assert "ハッタリ dt ＝ アキ〇" in dialog.inner_text() and "チャイム" in dialog.inner_text()
    click("授業を終える")
    view("study")
    assert "高3I組" in page.locator("#location").inner_text() and not dialog.count()
    assert save()["won"] == 9 and save()["stage"] == 1
    practical("ハッタリ先生", coach=3)
    start(coach=2)
    page.keyboard.press("l")
    assert "もう相談済み" in dialog.inner_text()
    click("戦闘に戻る")
    object_to("それだと自主", "23人です", "８組と１人")
    story()
    assert "2004年３月" in page.locator("#detail").text_content()
    click("帰りの礼")
    click("正門まで歩く")
    click("校門の外へ逃げる")
    page.get_by_role("button",name="最後の点呼").wait_for(timeout=30000)
    assert "公道" in dialog.inner_text() and "逮捕" in dialog.inner_text()
    click("最後の点呼")
    click("卒業する")
    assert "北野" in dialog.inner_text() and "2004年３月" in dialog.inner_text()
    for teacher in ("二宮先生", "ムチオ先生", "大塚先生", "近藤先生", "倉本先生", "肉"):
        assert teacher in dialog.inner_text()
    assert visits == ["recruit","mentor","english","pool","dojo","kendo","pe","math","soccer",
                      "turf","artist","festival","proof","lab","geography","literature","sugar",
                      "physics","physics","turf"], visits
    click("記録を閉じる")
    view("ending")
    final = save()
    assert (final["place"], final["won"], final["psyWins"]) == ("ending", 10, 3)
    assert final["curriculum"] == 6 and "entries" not in final
    assert final["charred"] and final["lawUsed"] and final["festival"] == "caught" and "disk" in final["owned"]
    assert page.evaluate("cast.guests") == ["festival"]
    # A new document resets the frame counters. The diploma itself is a still image.
    assert (page.evaluate("frame3D.count")>0) == (mode=="3d")
    # A diploma opened from an existing record must retain the graduation month.
    page.reload()
    click("続きから")
    view("ending")
    assert "2004年３月" in page.locator("#detail").text_content()
    click("卒業記録")
    assert "北野" in dialog.inner_text() and "2004年３月" in dialog.inner_text()
    assert not errors, errors
    assert not outbound, outbound
    print("PASS", engine, mode, "1999-04-01 to 2004-03, six grades, 20 stages, seven practicals, one friendly literature class, no errands, desktop quest, reload, one lawyer and diploma")
    page.close()
    browser.close()
