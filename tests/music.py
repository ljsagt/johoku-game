"""Exercise actual Web Audio, the local file picker and a fight in the standalone build."""
import io
import math
from pathlib import Path
import struct
import sys
import wave
from playwright.sync_api import sync_playwright

game = (Path(__file__).resolve().parents[1] / "johoku-game.html").as_uri()


def test_tone(seconds=1):
    data = io.BytesIO()
    with wave.open(data, "wb") as wav:
        wav.setparams((1, 2, 16000, 0, "NONE", ""))
        tone=b"".join(struct.pack("<h", int(900 * math.sin(i * 2 * math.pi * 320 / 16000))) for i in range(16000))
        wav.writeframes(tone*seconds)
    return data.getvalue()


with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["webkit"]:
        browser = pw.chromium.launch(channel="chrome") if engine == "chrome" else getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width": 320, "height": 568}, has_touch=True,
                                is_mobile=engine != "firefox", locale="ja-JP")
        errors, requests = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda req: requests.append(req.url) if req.url.startswith("http") else None)
        page.set_default_timeout(10000)
        page.add_init_script("""(() => {
          window.cues=[];window.starts=[];window.fx=[];
          let music,sounds;
          Object.defineProperty(window,'JohokuMusic',{get:()=>music,set(api){
            music=api;
            const create=api.create;
            api.create=ctx=>{
              window.engine=ctx;
              window.decodes=0;
              const decode=ctx.decodeAudioData.bind(ctx);
              ctx.decodeAudioData=(data)=>{++decodes;return decode(data);};
              const score=create(ctx), play=score.play;
              score.play=name=>{
                if(cues.at(-1)!==name)cues.push(name);
                play(name);
              };
              return score;
            };
          }});
          Object.defineProperty(window,'JohokuSounds',{get:()=>sounds,set(api){
            sounds=api;
            const create=api.create;
            // Observe individual cues while retaining the ambient loop controls.
            api.create=(...args)=>new Proxy(create(...args),{
              apply(play,receiver,args){
                fx.push(args[0]);
                return Reflect.apply(play,receiver,args);
              }
            });
          }});
          const connect=AudioNode.prototype.connect;
          window.output=[];
          AudioNode.prototype.connect=function(dest,...rest){
            if(dest===this.context.destination){
              const meter=this.context.createAnalyser();
              meter.fftSize=4096;
              output.push(meter);
              connect.call(this,meter);
              return connect.call(meter,dest,...rest);
            }
            return connect.call(this,dest,...rest);
          };
          window.audible=()=>output.some(meter=>{
            const samples=new Float32Array(meter.fftSize);
            meter.getFloatTimeDomainData(samples);
            return samples.some(v=>Math.abs(v)>.0001);
          });
          const start=AudioBufferSourceNode.prototype.start;
          AudioBufferSourceNode.prototype.start=function(...args){
            const data=this.buffer.getChannelData(0);
            let power=0;
            for(let i=0;i<data.length;i+=16)power+=data[i]**2;
            starts.push([this.loop,this.buffer.numberOfChannels,power]);
            return start.apply(this,args);
          };
        })()""")

        def tap(label):
            page.get_by_role("button", name=label, exact=True).tap()

        def cue(name):
            assert not errors,errors
            page.wait_for_function("name=>cues.at(-1)===name", arg=name)

        def slider(name, value):
            page.locator("#"+name).evaluate("""(e,n)=>{
              e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}));
            }""", value)

        page.goto(game)
        assert not page.evaluate("starts.length"), "no autoplay before a gesture"
        assert page.locator("#titleScreen [data-do=audio]").count() == 1
        tap("2D 軽量")
        cue("title")
        page.wait_for_function("()=>engine.state==='running' && engine.currentTime>0 && starts.some(s=>s[1]===2 && s[2]>0)")
        tap("音の設定")
        page.wait_for_function("()=>audible()")
        page.locator(".mixer button.primary").press("ArrowLeft")
        assert page.evaluate("document.activeElement.id") == "chooseTrack"
        tap("効果音を消音")
        tap("音楽を消音")
        page.wait_for_function("()=>!audible()")
        tap("音楽を戻す")
        page.wait_for_function("()=>audible()")
        for name in ["explore", "battle", "final", "festival", "arcade", "graduation"]:
            page.locator("#audition").select_option(name)
            cue(name)
        slider("musicVolume", 0)
        cue(None)
        slider("effectsVolume", 0)
        slider("musicVolume", 53)
        cue("graduation")
        tap("閉じる")
        cue("title")
        page.evaluate("""()=>{
          const p=JohokuSchool.fresh();
          Object.assign(p,{name:'試聴',place:'campus',tidy:true});
          localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
        }""")
        page.reload()
        tap("音の設定")
        assert page.locator("#musicVolume").input_value() == "53"
        assert page.locator("#effectsVolume").input_value() == "0"
        page.locator("#audition").select_option("explore")
        cue("explore")
        picker = page.locator("#localTrack")
        picker.set_input_files({"name": "wrong.wav", "mimeType": "audio/wav", "buffer": b"bad"})
        page.locator("#trackStatus").filter(has_text="読み込めません").wait_for()
        decoded = page.evaluate("decodes")
        picker.set_input_files({"name": "long.wav", "mimeType": "audio/wav", "buffer": test_tone(361)})
        page.locator("#trackStatus").filter(has_text="6分以内").wait_for()
        assert page.evaluate("decodes") == decoded, "reject long audio before allocating the decoded buffer"
        picker.set_input_files({"name": "test.wav", "mimeType": "audio/wav", "buffer": test_tone()})
        page.locator("#trackStatus").filter(has_text="test.wav").wait_for()
        page.wait_for_function("()=>starts.at(-1)[0]")
        tap("閉じる")
        cue("title")
        tap("続きから")
        cue("explore")
        page.wait_for_function("()=>starts.at(-1)[0]")
        page.evaluate("""()=>{
          window.dispatchEvent(new Event('pagehide'));
          window.dispatchEvent(new Event('pageshow'));
          window.afterReturn=engine.currentTime;
        }""")
        page.wait_for_function("()=>engine.state==='running' && engine.currentTime>afterReturn+.24 && audible()", timeout=3000)
        page.evaluate("window.dispatchEvent(new Event('pagehide'))")
        cue(None)
        page.wait_for_function("()=>engine.state==='suspended'")
        page.evaluate("window.dispatchEvent(new Event('pageshow'))")
        cue("explore")
        page.wait_for_function("()=>engine.state==='running' && audible()")
        assert not page.evaluate("fx.length")
        tap("メニュー")
        tap("音の設定")
        slider("effectsVolume", 80)
        tap("閉じる")
        tap("戻る")
        page.locator("#dock [data-do=guide]").tap()
        page.get_by_role("button", name="中1A組に入る").tap(timeout=55000)
        page.locator("#game[data-view=study][data-combat]").wait_for()
        cue("battle")
        page.wait_for_function("()=>!starts.filter(s=>s[0]||s[1]===2).at(-1)[0]")
        tap("メニュー")
        tap("廊下へ戻る")
        cue("explore")
        assert page.evaluate("cues.slice(-3)") == ["explore", "battle", "explore"]
        page.wait_for_function("()=>starts.filter(s=>s[0]||s[1]===2).at(-1)[0]")
        tap("メニュー")
        tap("音の設定")
        tap("内蔵曲に戻す")
        page.wait_for_function("()=>!starts.at(-1)[0] && starts.at(-1)[1]===2")
        page.evaluate("""()=>{
          localStorage.clear();
          const p=Object.assign(JohokuSchool.fresh(),{name:'試聴',money:200});
          localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
          localStorage.setItem(JohokuSaves.key+'.graphics','classic');
        }""")
        page.reload()
        tap("続きから")
        cue("explore")
        tap("北口ゲーセン")
        tap("遊ぶ")
        cue("arcade")
        tap("店を出る")
        cue("explore")
        page.evaluate("""()=>{
          localStorage.removeItem(JohokuSaves.key+'.music');
          localStorage.removeItem(JohokuSaves.key+'.effects');
          localStorage.setItem(JohokuSaves.key+'.mute','1');
        }""")
        page.reload()
        tap("音の設定")
        assert page.locator("#musicVolume").input_value() == "0"
        assert page.locator("#effectsVolume").input_value() == "0"
        assert not page.evaluate("starts.length")
        slider("effectsVolume", 70)
        page.reload()
        tap("音の設定")
        assert page.locator("#musicVolume").input_value() == "0"
        assert page.locator("#effectsVolume").input_value() == "70"
        browser.close()
        print(engine, browser.version, "audio errors", errors, "external requests", requests, flush=True)
        assert not errors and not requests
