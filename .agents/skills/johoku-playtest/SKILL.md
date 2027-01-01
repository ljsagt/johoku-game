---
name: johoku-playtest
description: J北学園「仁義なき六年間」の配布HTMLを作成し、Playwrightで通学、校内、メニュー、戦闘、保存と卒業を検証する。J北ゲームの操作確認や公開前の回帰テストに使う。
---

# J北ゲームのプレイテスト

`build.mjs` のあるディレクトリから実行する。ゲームは `index.html` をもとにした単体の `johoku-game.html` を配布する。修正先は元の JS・CSS・HTML。配布版はビルドし直す。

```sh
node build.mjs
node --test tests/*.test.cjs
```

Python の Playwright で、変更した箇所に対応するテストを選ぶ。全体確認では各行を実行する。ブラウザは独立した一時プロファイルで起動する。

| 確認対象 | コマンド |
| --- | --- |
| 登録、別ブラウザでの再開、新規の別枠、旧記録の取り込みと競合 | `python3 -B tests/accounts.py webkit chrome firefox` |
| 校庭の接近・直接タップ・離脱と教室の継続 | `python3 -B tests/field-play.py webkit chrome firefox` |
| 高２のマガラ戦と第1化学室のチョウサ先生の手渡し、正門の車、再開・別の枠 | `python3 -B tests/blast.py webkit chrome firefox` |
| 入学初日の名簿、説明、初戦開始と引き返し | `python3 -B tests/introduction.py webkit chrome firefox` |
| 上級生に絡まれる条件、選抜、勝利と再訪 | `python3 -B tests/seniors.py webkit chrome firefox` |
| ヨーサン先生を含む実技８戦の開始・作戦・再挑戦・勝利・保存とハルオの敗北場面 | `python3 -B tests/exams.py webkit` |
| 大塚先生のビート板と接近戦、柔道部顧問の開幕の投げ、高2I組で攻撃せず終わる国語、同級生４人の授業後の会話停止・国語の再生 | `python3 -B tests/teachers.py webkit chrome firefox` |
| 主人公の顔の選択、表示、変更とセーブ枠 | `python3 -B tests/portraits.py webkit` |
| 左右の攻撃、持ち替え・歩行・小画面と再開 | `python3 -B tests/bindings.py webkit` |
| Chrome で移動と左右の攻撃の同時タッチ、両ボタンとキー入力 | `python3 -B tests/controls.py` |
| 素手、武器の持ち替え、没収と再調達 | `python3 -B tests/melee.py webkit` |
| ワル度、食堂の見本、停学と保護者呼び出し | `python3 -B tests/mischief.py webkit` |
| 通学路で不良２人と大人に遭遇し、同じ場所で交戦・逃走・再開 | `python3 -B tests/street-play.py webkit chrome firefox` |
| タイトルの2Dと3D、同一セーブと戦闘中の切り替え、WebGLのない端末 | `python3 -B tests/display-modes.py webkit chrome firefox` |
| 2Dでも同じ机を回り込み、黒板・入口を押す。表示切替と回転後の教室 | `python3 -B tests/aisles.py webkit chrome firefox 2d` と `python3 -B tests/rooms-2d.py webkit chrome firefox` |
| 2Dの左右の攻撃と移動、主武器を変えない右操作 | `python3 -B tests/controls.py 2d` |
| 両方の表示で校庭の部員・接敵・勝利・撤退・高１の肉との初戦と旧セーブの移行 | `python3 -B tests/field-parity.py webkit chrome firefox` |
| 図書館・講堂・中庭の歩行と切り替え、正門側の街への復帰 | `python3 -B tests/services.py webkit chrome firefox` と `python3 -B tests/plazas.py webkit chrome firefox` |
| スマホの階段の行先、廊下の追跡中の表示切り替えと先輩の帰路 | `python3 -B tests/hall-phone.py webkit chrome firefox` |
| 表示切り替えの保存、教室・校庭・通学路の WebGL 2 中断と復帰 | `python3 -B tests/graphics.py chrome firefox webkit` |
| 軽量表示での上板橋、校門、校内、廊下と教室の人物の縮尺 | `python3 -B tests/street-scale.py webkit chrome firefox` |
| 自由探索、教室に入る判定、向きの切り替えと戦闘 | `python3 -B tests/explore.py webkit chrome firefox` |
| 階段、ＰＣ室、案内中断、敗北とカバンの回収 | `python3 -B tests/stairs.py webkit chrome firefox` |
| 共通棟２階、角を曲がった先の視点・教員室・点呼簿・復帰 | `python3 -B tests/office.py webkit chrome firefox` |
| 廊下で声を掛けられてから同じ床で対決、逃走、敗北、再開 | `python3 -B tests/hall-fights.py webkit chrome firefox` |
| 高２以降の髪型と眼鏡、５種類の主人公、ワル度、再開 | `python3 -B tests/makeover.py webkit` |
| 高３の旧校庭セーブ、必ず歩く通路、教員室での再戦・記録帳・変身・敗北・カバン回収・受験・卒業を両表示で確認 | `python3 -B tests/niku.py webkit chrome firefox` |
| 校内図からの再開、吹き抜けの手動移動と案内 | `python3 -B tests/landing.py webkit chrome firefox` |
| 廊下の４方向と右向きの16席、柔道部顧問の柔道場でのタップ位置と高2I組の机 | `python3 -B tests/rooms-3d.py webkit chrome firefox` |
| 教室の横通路３本と中央の縦通路、黒板と出口をスマホ幅とＰＣ幅で往復 | `python3 -B tests/aisles.py webkit chrome firefox` |
| 高3I組の物理と担任の台詞、先生の顔と作戦ボタンを７画面サイズで両表示とも確認 | `python3 -B tests/speech.py webkit chrome firefox` |
| 高3I組の見学、特別授業と再開、画面内の数式 | `python3 -B tests/lessons.py webkit chrome firefox` |
| 習得条件、付け替え、再開、戦闘中の技と７画面サイズ | `python3 -B tests/techniques.py webkit chrome firefox` |
| 金家くん、小川、大村先輩の思い出、中断と再生 | `python3 -B tests/recollections.py webkit chrome firefox` |
| 体育館、柔道場、剣道場、弓道場の入退室と同じ場所で手合わせ | `python3 -B tests/training.py webkit chrome firefox` |
| 勝利地点の倒れた相手、再戦、退出・再入室、両描画の一致 | `python3 -B tests/fallen.py webkit chrome firefox` |
| 卒業の日、校内から公道へ、無人の車、卒業証書と旧記録 | `python3 -B tests/last-day.py webkit chrome firefox` |
| 校内図と縦横の切り替え | `python3 -B tests/campus-touch.py` |
| アルバムとセーブの独立 | `python3 -B tests/album.py` |
| 長押しの発射と残数 | `python3 -B tests/attack-hold.py` |
| 売店、手合わせ、ＰＣ室と再開 | `python3 -B tests/after-school.py` |
| 校内・戦闘の小画面メニュー | `python3 -B tests/pause-menu.py` |
| 同じ経路を新規入学から卒業まで、それぞれの表示で通す | `python3 -B tests/six-years.py webkit 2d` と `python3 -B tests/six-years.py webkit 3d` |

既定は WebKit。Chrome と Playwright 用 Firefox があれば `python3 -B tests/pause-menu.py webkit chrome firefox` で３種類を比較できる。画面外のボタンは自動スクロールで不具合が隠れるので、タップ前に画面上の中心を押せるか確認する。

立体表示のテストには WebGL 2 を利用できる環境を使う。`projection.py` は実際に描画したフレーム上の位置を取得する補助。単独では実行しない。`graphics.py` ではブラウザの `WEBGL_lose_context` 拡張で中断を試す。管理棟脇は歩いても窓が残り、吹き抜けの階段は主人公を遮る部分だけが開くことも確認する。表示はタイトル、散策中、戦闘中のメニューから切り替えられる。教室では４列×４段が右向き、黒板が右壁、引き戸が手前、窓が奥にあることを確認する。

`accounts.py` は OpenSSL で一時証明書を作り、ローカルの HTTPS とメモリ内の保存先を使う。公開サイトの利用者の記録には触れない。

通しプレイと `exams.py`、`bindings.py`、`portraits.py`、`melee.py`、`mischief.py` は１回につき１種類のブラウザで実行する。ほかの２種類はブラウザ名の `webkit` を `chrome` または `firefox` に変更する。通学路の偶発イベントの抽選を固定し、校門を通過しても操作が止まらないこと、対象の教室だけで授業が進むことを確認する。校庭での対決は散策のまま、教室では入った部屋のまま始まる。入場・開戦・結果画面の操作は不要。卒業を確認する場合は最後の証書と保存結果まで待つ。エラーが出たらブラウザ、画面サイズ、再現操作を記録し、同じ条件で再検証する。実施したテストと未確認の環境を分けて伝える。
