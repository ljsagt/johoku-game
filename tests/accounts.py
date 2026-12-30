"""Independent browser profiles, local and cloud slots, failures, and mobile controls."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import contextlib
import os
import secrets
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
offline = (root / "johoku-game.html").as_uri()


@contextlib.contextmanager
def server():
    port = os.getenv("JOHOKU_TEST_PORT")
    if port:
        yield "https://127.0.0.1/" if port == "443" else f"https://127.0.0.1:{int(port)}/"
        return
    with tempfile.TemporaryDirectory() as directory:
        cert, key = [str(Path(directory)/s) for s in ("cert.pem", "key.pem")]
        subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes",
                        "-keyout", key, "-out", cert, "-subj", "/CN=localhost", "-days", "1"],
                       stderr=subprocess.DEVNULL, check=True)
        app = subprocess.Popen(["node", str(root/"tests/account-server.cjs"), cert, key],
                               stdout=subprocess.PIPE, text=True)
        try:
            yield f"https://127.0.0.1:{int(app.stdout.readline())}/"
        finally:
            app.terminate()
            app.wait(timeout=10)


def tap(p, name):
    p.get_by_role("button", name=name, exact=True).tap()


def fresh(p, name):
    tap(p, "新規ゲーム")
    enroll(p, name)


def enroll(p, name):
    p.get_by_label("主人公の名前").fill(name)
    tap(p, "登校する")
    p.locator('#game[data-view="road"]').wait_for()


def title(p):
    tap(p, "メニュー")
    tap(p, "タイトルへ")
    p.locator('#game[data-view="title"]').wait_for()


def layout(p):
    for w, h in [(320,568), (568,320), (390,844), (844,390), (820,1180), (1280,800)]:
        p.set_viewport_size({"width":w,"height":h})
        covered = p.locator("#titleScreen").evaluate("""e => {
            const controls=[...e.querySelectorAll('button')].filter(b=>b.offsetWidth);
            return controls.filter(b=>{
                const r=b.getBoundingClientRect();
                return r.left<0 || r.top<0 || r.right>innerWidth+0.5 || r.bottom>innerHeight+0.5 ||
                  !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            }).map(b=>b.textContent);
        }""")
        assert not covered, (w, h, covered)
    p.set_viewport_size({"width":390,"height":844})


def check_form(p):
    """The three actions must not wrap into disjointed syllables on small phones."""
    for w,h in [(320,568),(568,320),(390,844)]:
        p.set_viewport_size({"width":w,"height":h})
        p.locator('.credentials').evaluate("e => Promise.all(e.getAnimations().map(a=>a.finished))")
        bad=p.locator(".credentials .choices button").evaluate_all("""buttons=>buttons.filter(b=>{
            const r=b.getBoundingClientRect();
            const range=new Range();
            range.selectNodeContents(b);
            return range.getClientRects().length!==1 ||
              !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }).map(b=>b.textContent)""")
        assert not bad,(w,h,bad)


def signin(p, username, password, button="ログイン"):
    p.get_by_label("ユーザー名", exact=True).fill(username)
    p.get_by_label("パスワード", exact=True).fill(password)
    tap(p, button)


def run(engine, browser, url):
    errors = []
    def page(location,context=None):
        if context is None:
            context = browser.new_context(viewport={"width":390,"height":844},has_touch=True,
                                          is_mobile=engine!="firefox",locale="ja-JP",ignore_https_errors=True)
        p = context.new_page()
        p.set_default_timeout(28000 if os.getenv("JOHOKU_TEST_PORT") else 9000)
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("console",lambda msg: errors.append(msg.text) if "content security policy" in msg.text.lower() else None)
        p.goto(location)
        return p

    local = page(offline)
    layout(local)
    fresh(local, "一人目")
    title(local)
    first = local.evaluate("localStorage.getItem('johoku.rokunen.v1')")
    tap(local,"新規ゲーム")
    tap(local,"戻る")
    tap(local,"続きから")
    assert local.locator("#pupilName").text_content()=="一人目"
    title(local)
    fresh(local,"二人目")
    title(local)
    local.reload()
    layout(local)
    tap(local,"セーブ一覧")
    assert local.locator(".saveSlot").count()==2
    assert local.locator(".saveSlot i").first.evaluate(
        "e=>e.clientHeight<=parseFloat(getComputedStyle(e).lineHeight)+3"), "slot numbers must fit on one line"
    local.locator(".saveSlot").filter(has_text="一人目").tap()
    assert local.locator("#pupilName").text_content()=="一人目"
    assert first==local.evaluate("localStorage.getItem('johoku.rokunen.v1')")
    local.context.close()
    print(engine, "offline slots and cancelled admission OK", flush=True)

    a = page(url)
    user="帰宅部"+secrets.token_hex(4)
    password=secrets.token_urlsafe(14)
    a.evaluate("""() => {
        const p=JohokuSchool.fresh();
        Object.assign(p,{name:'昔の記録',money:789,bad:71,weapon:0,weapons:[],chalk:0});
        localStorage.setItem('johoku.rokunen.v1',JSON.stringify(p));
    }""")
    a.reload()
    a.get_by_role("button",name="続きから",exact=True).wait_for()
    layout(a)
    tap(a,"2D 軽量")
    tap(a,"新規ゲーム")
    check_form(a)
    signin(a,user,password,"登録して始める")
    enroll(a,"太郎")
    assert a.locator("#game").get_attribute("data-graphics")=="2d"
    tap(a,"メニュー")
    tap(a,"今すぐ同期")
    a.locator(".pause").get_by_text("クラウドに保存済み",exact=False).wait_for()
    tap(a,"タイトルへ")
    tap(a,"セーブ一覧")
    assert a.locator(".saveSlot").count()==1
    tap(a,"この端末から取り込む")
    a.locator(".saveSlot").filter(has_text="昔の記録").tap()
    tap(a,"コピーする")
    a.locator(".saveSlot").filter(has_text="昔の記録").wait_for()
    assert a.locator(".saveSlot").count()==2
    tap(a,"戻る")
    fresh(a,"太郎")
    title(a)
    a.locator("#storageNote[hidden]").wait_for(state="attached")
    a.reload()
    a.get_by_text(user,exact=True).wait_for()
    layout(a)
    assert password not in a.evaluate("JSON.stringify(localStorage)+JSON.stringify(sessionStorage)+document.cookie")
    assert "__Host-johoku" not in a.evaluate("document.cookie")

    b = page(url)
    tap(b,"登録・ログイン")
    signin(b,user,"wrong-password")
    b.get_by_text("ユーザー名かパスワードが違います。",exact=False).wait_for()
    signin(b,user,password)
    b.get_by_text(user,exact=True).wait_for()
    # A single account may use the light display on a phone and 3D on another device.
    assert b.get_by_role("button",name="3D 立体",exact=True).get_attribute("aria-pressed")=="true"
    assert a.get_by_role("button",name="2D 軽量",exact=True).get_attribute("aria-pressed")=="true"
    tap(b,"セーブ一覧")
    assert b.locator(".saveSlot").count()==3
    b.locator(".saveSlot").filter(has_text="昔の記録").tap()
    assert b.locator("#pupilName").text_content()=="昔の記録"
    assert b.locator("#game").get_attribute("data-graphics")=="3d"
    assert "789" in b.locator("#money").text_content()
    assert b.evaluate("localStorage.getItem('johoku.rokunen.v1')")==None
    print(engine, "cross-device login, duplicate names, manual sync and import OK",flush=True)

    tap(a,"セーブ一覧")
    a.locator(".saveSlot").filter(has_text="昔の記録").tap()
    def rename(p,name):
        tap(p,"メニュー")
        tap(p,"名前・顔を変更")
        p.get_by_label("主人公の名前").fill(name)
        tap(p,"変更する")
        tap(p,"メニュー")
        tap(p,"今すぐ同期")
        p.locator(".pause").get_by_text("クラウドに保存済み",exact=False).wait_for()
        tap(p,"タイトルへ")

    rename(b,"端末Ｂ")
    rename(a,"端末Ａ")
    tap(a,"セーブ一覧")
    assert a.locator(".saveSlot").count()==4
    for wanted in ["端末Ａ","端末Ｂ"]:
        assert a.locator(".saveSlot").filter(has_text=wanted).count()==1
    tap(a,"戻る")
    tap(a,user)
    tap(a,"ログアウト")
    a.get_by_role("button",name="登録・ログイン",exact=True).wait_for()
    tap(a,"続きから")
    assert a.locator("#pupilName").text_content()=="昔の記録"
    b.reload()
    b.get_by_text(user,exact=True).wait_for()
    tap(b,"セーブ一覧")
    assert b.locator(".saveSlot").count()==4
    assert not errors,errors
    print(engine, "both branches preserved, independent logout OK", flush=True)

    # A second tab shares the cookie. Refreshing the first player's list
    # must never start using this new player's slots without an explicit login.
    other = page(url,b.context)
    tap(other,user)
    tap(other,"ログアウト")
    tap(other,"登録・ログイン")
    tap(other,"新規登録へ")
    newcomer="別の部員"+secrets.token_hex(4)
    signin(other,newcomer,secrets.token_urlsafe(14),"登録する")
    other.get_by_text(newcomer,exact=True).wait_for()
    fresh(other,"別の人")
    title(other)
    other.locator("#storageNote[hidden]").wait_for(state="attached")
    tap(b,"更新")
    b.get_by_text("ログイン状態が変わった",exact=False).wait_for()
    assert b.locator(".saveSlot").count()==0
    tap(b,"戻る")
    tap(b,"登録・ログイン")
    signin(b,user,password)
    b.get_by_text(user,exact=True).wait_for()
    tap(b,"セーブ一覧")
    assert b.locator(".saveSlot").count()==4
    assert not b.locator(".saveSlot").filter(has_text="別の人").count()
    assert not errors,errors
    print(engine, "account change in another tab requires explicit sign-in OK",flush=True)
    b.context.close()
    a.context.close()


with sync_playwright() as pw:
    for name in sys.argv[1:] or ["webkit"]:
        with server() as url:
            browser = pw.chromium.launch(channel="chrome") if name=="chrome" else getattr(pw,name).launch()
            try:
                run(name,browser,url)
            finally:
                browser.close()
