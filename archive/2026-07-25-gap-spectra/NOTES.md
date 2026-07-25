# `#gap` — 「And it gives back real spectra.」（2026-07-25 撤去）

デッキの3枚目にあったスライド。左に検出器の実写CAD（表・裏）、右に実測スペクトル2枚
（プラスチックシンチレータ／CsI）を並べ、「本物のデータが返ってくる」を見せていた。

- **見出し**: And it gives back <span class="hl-red">real spectra</span>.
- **位置**: `#demo`（Chemistry has beakers…）と `#model`（The Model）のあいだ
- **持ち時間**: 3:10 → 3:50（40 秒）

## このフォルダの中身

| ファイル | 中身 | 戻し先 |
|---|---|---|
| `slide.html` | `<section id="gap">` そのまま | `index.html` の `#demo` と `#model` のあいだ |
| `script-card.html` | 発表台本のカード 03 そのまま | `script.html` の 02 と 04 のあいだ |

## 本体に残してあるもの（消していない）

戻すときに「貼り直し」で済むよう、markup 以外は撤去していない。

- `assets/css/style.css` — `.gap-inner` / `.gap-left` / `.gap-right` / `.detector-fig` /
  `.det-badge` / `.spectra-row` / `.spectrum`（本体と `@media` 内の両方）。
  いま使っているのはこの archive の `slide.html` だけ、という印を付けてある。
- `assets/js/content-en.js` — `gap.*` の文言一式（kicker / title / body / badge /
  spec / alt）。同じく印を付けてある。
- `assets/img/` — `plastic-spectrum.svg`、`csi-spectrum.svg`、`sec1-detector-v2.webp`、
  `sec1-detector-v2-board.webp`。参照が無くなっただけで、置いたまま。

## 戻しかた

1. `slide.html` の `<section>` を `index.html` の `#demo` の直後に貼る。
2. `script-card.html` の `<article>` を `script.html` のカード 02 の直後に貼り、
   以降のカードの `data-slide` と `.num` を 1 つずつ繰り下げる。
3. `script.html` 冒頭の「スライド ◯ ステップ」を 1 増やし、
   時間設計のただし書き（40 秒の空き）の一文を消す。
4. `index.html` の `#demo` 見出しコメントと `assets/js/sigchain.js` の冒頭コメントは
   「次に実スペクトルのスライドが来る」前提の書き方に戻してよい。

## 影響（撤去時に本体側で直したこと）

- `script.html`: カード 03 を撤去、以降を 03〜11 に振り直し。
  **`data-start` / `data-end` は動かしていない**ので、3:10→3:50 の 40 秒が空いている。
  12:00 ちょうどを狙う設計なので、どこに充てるかは要判断（冒頭の callout に明記した）。
- `index.html` / `assets/js/sigchain.js`: 「次のスライドの実スペクトル」を指していた
  コメントを、パネル内の ADC ヒストグラムで完結する書き方に直した。
