---
name: johoku-playtest
description: 城北学園「仁義なき六年間」の配布HTMLを作成し、Playwrightで通学、校内、メニュー、戦闘、保存と卒業を検証する。城北ゲームの操作確認や公開前の回帰テストに使う。
---

# 城北ゲームのプレイテスト

`build.mjs` のあるディレクトリから実行する。ゲームは `index.html` をもとにした単体の `johoku-game.html` を配布する。修正先は元の JS・CSS・HTML。配布版はビルドし直す。

```sh
node build.mjs
node --test tests/*.test.cjs
```

Python の Playwright で、変更した箇所に対応するテストを選ぶ。全体確認では各行を実行する。ブラウザは独立した一時プロファイルで起動する。

| 確認対象 | コマンド |
| --- | --- |
| 校内図と縦横の切り替え | `python3 -B tests/campus-touch.py` |
| アルバムとセーブの独立 | `python3 -B tests/album.py` |
| 長押しの発射と残数 | `python3 -B tests/attack-hold.py` |
| 売店、手合わせ、ＰＣ室と再開 | `python3 -B tests/after-school.py` |
| 校内・戦闘の小画面メニュー | `python3 -B tests/pause-menu.py` |
| 入学から卒業までの通しプレイ | `python3 -B tests/six-years.py` |

既定は WebKit。Chrome と Playwright 用 Firefox があれば `python3 -B tests/pause-menu.py webkit chrome firefox` で３種類を比較できる。画面外のボタンは自動スクロールで不具合が隠れるので、タップ前に画面上の中心を押せるか確認する。

通しプレイではイベントの抽選を固定している。卒業を確認する場合は最後の証書と保存結果まで待つ。エラーが出たらブラウザ、画面サイズ、再現操作を記録し、同じ条件で再検証する。実施したテストと未確認の環境を分けて伝える。
