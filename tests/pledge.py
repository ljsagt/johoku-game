"""The teacher predicts the future. His 2003 handout must match all 27 years in the archive."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game=(Path(__file__).resolve().parents[1]/'johoku-game.html').as_uri()
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ['webkit']:
        browser=pw.chromium.launch(channel='chrome') if engine=='chrome' else getattr(pw,engine).launch()
        page=browser.new_page(viewport={'width':390,'height':844},locale='ja-JP',has_touch=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(7000)
        page.goto(game)
        def tap(name):
            page.get_by_role('button',name=name,exact=True).tap()
        def check_bars():
            bars=page.locator('dialog[open] [data-intake]')
            assert bars.count()==27,bars.count()
            return bars.evaluate_all("""bars=>bars.map(bar=>{
                const box=node=>node.getBoundingClientRect();
                const key=['current science','current arts','former science','former arts','current other','former other'];
                const counts=key.map(()=>0);
                const blocks=[...bar.querySelectorAll('span')].sort((a,b)=>box(b).bottom-box(a).bottom);
                let bottom=box(bar).bottom;
                for(const v of blocks){
                    const i=key.indexOf(v.className), n=Number(v.textContent);
                    if(i<0||counts[i]||n<=0)throw Error('unexpected or repeated category');
                    counts[i]=n;
                    const style=getComputedStyle(v),h=box(v).height;
                    if(Math.abs(bottom-box(v).bottom)>1 || Math.abs(h/n-box(bar).height/30)>.15)
                        throw Error('bars must be continuous and on the same scale');
                    bottom=box(v).top;
                    if(style.backgroundColor!==(v.classList.contains('current')?'rgb(32, 94, 175)':'rgb(192, 49, 56)'))
                        throw Error('blue for current students, red for alumni');
                    const stripe=getComputedStyle(document.querySelector('figcaption .current.arts')).backgroundImage;
                    if(!stripe.includes('repeating-linear-gradient') ||
                        (v.classList.contains('arts')?style.backgroundImage!==stripe:
                         v.classList.contains('other')?!style.backgroundImage.includes('radial-gradient'):style.backgroundImage!=='none'))
                        throw Error('both humanities sections need the same hatch and unknown data must be distinct');
                }
                const correct=[0,1,4,2,3,5].filter(i=>counts[i]);
                if(blocks.some((el,k)=>key[correct[k]]!==el.className))throw Error('wrong bottom-up order');
                const year=bar.querySelector('small');
                if(box(year).height>parseFloat(getComputedStyle(year).fontSize)*1.3)
                    throw Error('years must stay on one baseline even in the full chart');
                const first=counts[0]+counts[1]+counts[4],later=counts[2]+counts[3]+counts[5];
                const sum=Number(bar.querySelector('strong').textContent);
                if(first+later!==sum)throw Error('total does not match breakdown');
                if(!bar.getAttribute('aria-label').includes('合計'+sum+'人'))throw Error('unlabelled bar');
                return [Number(bar.dataset.intake),first,later,sum,counts];
            })""")
        def check_handout():
            for w,h in [(320,568),(390,844),(480,320),(844,390),(768,1024),(1180,820)]:
                page.set_viewport_size({'width':w,'height':h})
                page.wait_for_timeout(230)
                sheet.locator('[data-intake="2004"]').tap()
                assert '2004年 現役18' in sheet.locator('output').inner_text()
                assert sheet.evaluate("""s=>{
                    const box=el=>el.getBoundingClientRect(),text=s.querySelector('.sheetText');
                    const heading=box(s.querySelector('.sheetHead')),buttons=box(s.querySelector('.choices'));
                    const key=box(s.querySelector('figcaption')),labels=[...s.querySelectorAll('.years small')].map(box);
                    return [...s.querySelectorAll('[data-intake] strong')].every(el=>box(el).top>=key.bottom-1 && el.scrollWidth<=el.clientWidth+1) &&
                        labels.every((v,i)=>!i||v.top>=labels[i-1].bottom||v.left>=labels[i-1].right-1) &&
                        box(s.querySelector('.boast')).top>=heading.bottom-1 && box(s.querySelector('output')).bottom<=buttons.top+1 &&
                        buttons.bottom<=innerHeight && text.scrollHeight<=text.clientHeight+1 && text.scrollWidth<=text.clientWidth+1;
                }"""),(w,h,'keep the dialogue, all 27 bars and the selected breakdown visible together')

        page.evaluate("""()=>{
            const p=Object.assign(JohokuSchool.fresh(),{name:'学年末',year:5,place:'walk',
              stage:JohokuSchool.stages[4].length,phone:'hidden',tidy:true});
            localStorage.setItem(JohokuSaves.key,JSON.stringify(p));
        }""")
        sheet=page.locator('dialog[open]')
        for step in range(2):
            page.reload()
            tap('続きから')
            tap('下校する')
            sheet.wait_for()
            text=sheet.inner_text()
            assert all(x in text for x in ('高２','最後の物理','ハッタリ先生','俺がまとめたグラフだ','全校','現役','浪人'))
            current=check_bars()
            assert '2003年' in text and '2000〜2026年' in text and '20人入れる' not in text
            assert '来年の入試問題' in text
            assert [x[:4] for x in current[:4]]==[[2000,17,9,26],[2001,18,5,23],[2002,11,11,22],[2003,21,2,23]]
            assert current[1][4]==[0,0,0,0,18,5] # No cross-tabulation available.
            assert current[2][4]==[7,4,6,4,0,1]
            assert current[3][4]==[13,8,1,1,0,0]
            sheet.locator('[data-intake="2003"]').tap()
            assert '現役21' in sheet.locator('output').inner_text()
            sheet.locator('[data-intake="2001"]').tap()
            assert '文理不明' in sheet.locator('output').inner_text()
            sheet.locator('[data-intake="2026"]').tap()
            assert '2026年 現役6（理1 文5）' in sheet.locator('output').inner_text()
            assert sheet.locator('[aria-pressed=true]').count()==1
            if step==0:
                tap('先生の宣言を聞く')
                continue # A reload before dismissal should stay in year five.
            check_handout()
            tap('科類別・出典')
            full=check_bars()
            assert current==full and full[4]==[2004,18,11,29,[13,5,9,2,0,0]]
            assert full[-1]==[2026,6,0,6,[1,5,0,0,0,0]]
            assert [f'{a}+{b}' for _,a,b,_,_ in full]==('17+9 18+5 11+11 21+2 18+11 8+6 9+7 11+6 8+4 10+5 '
                '9+11 20+6 11+5 7+5 10+8 6+2 9+2 10+6 10+2 7+5 7+1 5+4 6+3 3+3 5+2 7+3 6+0').split()
            assert [x[0] for x in full if any(x[-1][4:])]==[2001,2002]
            sheet.locator('[data-intake="2004"]').tap()
            assert '現役18' in sheet.locator('output').first.inner_text()
            sheet.locator('summary').filter(has_text='科類別').tap()
            rows=sheet.locator('table tbody tr').evaluate_all('rows=>rows.map(r=>[...r.cells].map(c=>c.textContent))')
            assert ['文科二類','4','1','5','2','2','4'] in rows
            assert ['理科一類','9','1','10','12〜13','3〜4','16'] in rows # 2004 full-year cohort split unavailable.
            assert ['理系計','13','1','14','13','9','22'] in rows
            assert ['合計','21','2','23','18','11','29'] in rows
            assert [x[0] for x in full]==list(range(2000,2027))
            for source in ['heisei15_05_06.pdf#page=4','heisei16_11_25.pdf#page=4','2004t.php','2011/detail.php?s=9','2026/schools/13/']:
                assert sheet.locator(f'a[href*="{source}"]').count(),source
            for w,h in [(320,568),(390,844),(480,320),(844,390),(1180,820),(1440,900)]:
                page.set_viewport_size({'width':w,'height':h})
                page.wait_for_timeout(230)
                assert sheet.evaluate("""s=>s.scrollWidth<=s.clientWidth+1 &&
                   s.querySelector('.sheetText').scrollWidth<=s.querySelector('.sheetText').clientWidth+1 &&
                   [...s.querySelectorAll('[data-intake] strong')].every(v=>v.scrollWidth<=v.clientWidth+1) &&
                   [...s.querySelectorAll('.years small')].every(v=>v.clientHeight<18) &&
                   s.querySelector('output').getBoundingClientRect().top>=s.querySelector('.sheetText').getBoundingClientRect().bottom-1 &&
                   s.querySelector('output').scrollHeight<39"""),(w,h,'keep all four counts visible without covering the bars')
            tap('戻る')
            tap('先生の宣言を聞く')
            assert '来年' in sheet.inner_text() and '俺のクラスから東大に20人入れる' in sheet.inner_text()
            assert check_bars()==current
            tap('科類別・出典')
            tap('戻る')
            assert '東大に20人入れる' in sheet.inner_text() and check_bars()==current
            check_handout()
            tap('授業を終えて下校する')
            page.locator('#game[data-view=road]').wait_for()
            assert page.evaluate("JSON.parse(localStorage.getItem(JohokuSaves.key)).direction===-1")
        assert not errors,errors
        browser.close()
        print(engine,'PASS march lesson, archive, pledge and dismissal')
