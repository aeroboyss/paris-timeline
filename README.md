# 旅の手帳｜パリ年表パズル

パリの名所で実物の手がかりを探し、年表の9個の枠を埋めるWebアプリ（PWA）です。3つ目のタブから、名画ガイドも読めます。

- 素のHTML・CSS・JavaScript。ビルド不要
- 進み具合は端末内（localStorage）だけに保存
- 一度開けばオフラインで動作。名画ガイドの画像（63枚、約20MB）は続けて自動で保存し、途中で切れたら次に開いたときに続きから保存

| ファイル | 内容 |
|---|---|
| `data.js` | カード9枚（お題・2段階のヒント・解説）と、秘密の手紙3通の文章 |
| `art.js`、`art.css` | 名所9か所の絵（自作のSVG）と、灯りがともる色の変化 |
| `proofs.js` | 「見つけた」の後に出る、場所ごとに違う9種類の仕掛け |
| `app.js` | 画面と操作、進み具合の保存 |
| `style.css` | 見た目 |
| `sw.js` | オフライン用の保存 |
| `guide/index.html`、`guide/img/` | 名画ガイド（絵画42点・名所11か所・王と皇帝10人）。配色は元のまま |
| `guide/back.js`、`guide/back.css` | ガイドから手帳に戻るボタン |
| `guide/save.js` | ガイドの画像の保存と、進み具合の数 |
| `manifest.webmanifest`、`icon-*.png` | ホーム画面用の設定とアイコン |

## 更新するとき
ファイルを変えたら、`sw.js` の `VERSION` を1つ上げます（例：`v1` → `v2`）。上げないと、端末に古い内容が残ります。

ガイドの画像を差し替えたときは、`guide/save.js` の `GUIDE_CACHE` と `sw.js` の `GUIDE` を、同じ新しい名前にします（例：`paris-guide-v2`）。

## 出典
名画ガイドの画像と文章の出典・ライセンスは、ガイドの末尾に記載しています。

- https://en.wikipedia.org/wiki/Mus%C3%A9e_d'Orsay
- https://en.wikipedia.org/wiki/Medieval_Louvre_Castle
- https://en.chateauversailles.fr/marvels-palace
- https://pixidia.com/en/palais-garnier-stage-closed-2027/
- https://vaux-le-vicomte.com/?p=873
- https://www.visitparisregion.com/fr/chateau-de-vaux-le-vicomte
- https://victorianweb.org/art/architecture/vld/2.html
- https://parisjetaime.com/eng/article/notre-dame-the-current-situation-a741
- https://www.historytoday.com/node/50331
- https://www.cnrs.fr/en/update/women-scientists-be-showcased-eiffel-tower-soon
