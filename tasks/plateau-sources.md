# 上板橋の通学路と校地の出典

## 街区

国土交通省「[3D都市モデル（Project PLATEAU）東京都板橋区 2025年度版](https://api.plateauview.mlit.go.jp/datacatalog/citygml/13119?types=bldg,tran)」を加工して作成。公開元は[G空間情報センターのPLATEAUポータル](https://front.geospatial.jp/plateau_portal_site/)。利用条件と加工時の出典表記は[国土交通省のサイトポリシー](https://www.mlit.go.jp/plateau/site-policy/)に従う。

PLATEAUの標準製品仕様書第5.0版に対応したCityGMLの配布セット `13119_itabashi-ku_pref_2025_citygml_1_op` のメッシュ 53395514、53395504 から、建築物（bldg）と道路（tran）だけを抽出した。`tools/plateau.py` には再取得用に4ファイルの配布パスを固定してある。遊ぶときは `plateau-data.js` を読み込むだけで、PLATEAUの配信サーバーへの通信は発生しない。

- 読み込む範囲は上板橋駅南口からJ北学園正門までの約820 m。通学路の各区間と、外接矩形を38 m広げた地物が交差するかで絞り込む。駅と校舎以外に建物358件、道路ポリゴン115枚が残る。うち建物48件に屋根・壁の詳細形状がある。
- ゲームでは住宅街を道路の進行方向だけ縮め、駅前・道幅・横断歩道と曲がり角を残して駅から正門を約431 mで歩けるようにした。元の地図データは変更せず、建物と路面には共通の座標変換を使う。
- 位置は EPSG:6697 の緯度経度を東経139.675度、北緯35.764度起点の近似平面座標に変換。東へ1度を90,434 m、南へ1度を110,956 m として `route.js` の縮尺に合わせた。標高は地物の地面を基準にした高さに変換し、通学路の歩行面は平らにした。
- 上板橋駅の地物 ID は `bldg_be321854-c779-4fd3-a94e-377ed2026b92`。2021年の調査値は11.87 m。LOD2の屋根21面と壁50面を保持している。
- 校舎の地物 ID は `bldg_039b8b81-e955-422e-b3e1-9645dbb14804`。2021年の調査値26.4 mとLOD1の立体の高さ19.85 mは別々に記録した。校舎の外周と中庭の内周を保持している。教室・階段・運動場の当時の配置は別資料と卒業生の記憶を参考にしている。

## 1999年の風景への調整

道路の中心線と通行位置には既存の `route.js` を使用。© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)、ODbL 1.0。[通学路の参考写真](https://www.johoku.ac.jp/contents/wp-content/uploads/2016/09/6b8370ec34b1cf84b014d20bb443a25b.pdf)も参照。

2025年度版の地物には1999年以降の変化が含まれる。通学路に張り出す壁の後退、見下ろし視点を遮る手前側の上階の省略、横断歩道や歩道幅の調整は描画時に行う。南口の駅名板、東上線の電車、店の外観、川島商店と旧ローソンの並び、北口のゲームセンター、住宅の窓や看板は当時の雰囲気を補うゲーム用の創作で、個別の商店や住宅が当時その場所にあったことを保証しない。

## 校内と教室の見え方

ゲーム上の学校名は「J北学園」、英字は「J-Poku」。建物や各部屋の参考資料は、東京都板橋区にある学校の[施設・設備](https://www.johoku.ac.jp/introduction/faclility/)。学校が[公式アカウントとして案内](https://www.johoku.ac.jp/introduction/sns/)する [@johoku_gakuen](https://www.instagram.com/johoku_gakuen/) の投稿で、PLATEAUから読み取れない室内や外構を照合した。写真の画素や投稿の本文をゲーム素材として取り込まず、建物や小物をゲーム用の立体で作った。

| 場所 | 写真を参考にして作ったもの |
| --- | --- |
| [普通教室の壁と床](https://www.instagram.com/johoku_gakuen/p/DhCXMBcmPfZ/)・[机まわり](https://www.instagram.com/johoku_gakuen/p/DU4phBBjxme/) | 正方形を交互に組んだ寄木床、黒板横の掲示、スピーカー、欄間付きの引き戸、カーテン、机の灰白色の脚、木の背もたれ、教科書と黒い鞄 |
| [正門](https://www.instagram.com/johoku_gakuen/p/DUM8BiQjxgZ/)・[前庭](https://www.instagram.com/johoku_gakuen/p/DUhP7yHj0fQ/)・[時計塔](https://www.instagram.com/johoku_gakuen/p/DYV5K0QD0Ne/) | 英字の校名、丸時計、植え込み、２基の台座と胸像、舗装と横断排水溝 |
| [文化祭の準備](https://www.instagram.com/johoku_gakuen/p/DckzNoSPTbo/) | 吹き抜けの丸柱や筋交い、床に広げる青いシート、鞄を並べて共同で描く様子。絵柄と物語はゲーム側の設定 |
| [図書館](https://www.instagram.com/johoku_gakuen/p/DdDpPZfOs8C/) | 緑のじゅうたん、木の書架と閲覧机、白い円筒の回転棚、ロッカー |
| [講堂](https://www.instagram.com/johoku_gakuen/p/DW0tDhHj6bM/) | 赤紫の石張りに銀の取っ手、金色の舞台幕とえんじ色の上飾り、ピアノ、長机付きの座席 |

[Google マップの航空写真](https://www.google.com/maps/@35.75600,139.67905,18z/data=!3m1!1e3?hl=ja)と、国土地理院の2007年度の航空写真（[校舎側](https://cyberjapandata.gsi.go.jp/xyz/nendophoto2007/18/232783/103159.png)・[西側](https://cyberjapandata.gsi.go.jp/xyz/nendophoto2007/18/232782/103159.png)）で外形とコートの並びを比較した。ゲームの校内図は正門を下に置き、上が南。サッカー側の東隣には金網で囲んだ屋外バスケ、その北にテニス。体育館にも別にバスケの床がある。

[学校案内の立体図](https://www.johoku.ac.jp/contents/wp-content/uploads/2023/09/1892c58a697b28c8f89814f71ea31618.pdf#page=7)と[国土地理院の2014年度の航空写真](https://cyberjapandata.gsi.go.jp/xyz/nendophoto2014/18/232783/103158.png)を照合。共通棟へ続く舗装路を空け、弓道場寄りの１面は脇に下げて、通路側に縁と植栽を設けた。グラウンド横の２面は別に残した。[2001年の同窓会報](https://johoku-obkai.com/wp/wp-content/uploads/heisei13_01_20.pdf#page=3)は前庭の様子を知る手がかりにした。1999年の境界の正確な位置、段差と通路幅は確認できないため、歩ける広さと見え方を優先した。

1999年の配置は推定を含む。吹き抜けから階段を下りる向きでは、手前にハンドボール、左にサッカー、右にラグビー。校庭は卒業生の記憶に合わせた土の面。教室の机・コンクリートの廊下・緑の階段扉・ロッカー・道場や射場のしつらえは、提供された写真や施設の紹介を参考にした。管理棟や体育施設の高さや間隔には、見下ろし視点で入口を区別しやすくするための調整を加えた。

階ごとの廊下、教室、階段のつながりは文化祭の案内図から起こし、中学のＧ組に当たる場所は別室とした。建物内部は外形から自動生成できないため、扉と接する部屋を同じ縮尺で接続する。中庭を含めた校舎内の位置と高さはゲーム向けの推定値。外の街区と各棟内部は別々の座標を使う。

普通教室の間口10 m、奥行き8.4 m、４列×４段の机は歩行・戦闘のための設計値。登場するクラスの人数は別に扱う。黒板が右、窓が奥、引き戸が左手前になるように、入室時にカメラを回す。廊下や教室を歩いているときと戦闘中で同じ机を使い、授業の一枚絵は黒板を正面から見る構図を残した。

現在の設備や催しは1999年当時の記録とは時期が違う。土のグラウンド、枯れかけた木、当時の売店やＰＣルーム、文化祭中に限った他校生の来場などは舞台設定に沿って再構成している。

## 更新と確認

リポジトリのルートで次のコマンドを実行する。Python 3の標準ライブラリだけを使い、大きな元ファイルは保存しない。再生成時だけ外部ネットワークが必要。

```sh
python3 -B tools/plateau.py
node --test tests/plateau.test.cjs tests/street.test.cjs tests/school.test.cjs
```
