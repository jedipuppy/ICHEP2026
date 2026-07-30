# `#research2` 上段「Citizen science, with real labs」（2026-07-30 撤去）

`#research2`（BEYOND THE KIT）は 2 段構成だった。上段が本物の研究室との共同研究
（ミューオグラフィ東京・雷雲京都・金鉱山・両極 ARAON・深海 JAMSTEC・ファイバー クラレ
の写真 6 枚）、下段が生徒の自作機。**上段を撤去し、下段（`research.zoo.*`）だけのスライド
にした。** 同じ日に自作機へ「Segmented detector」を 1 枚足しているので、下段は 6 枚。

- **撤去したもの**: `research.cs.title` の見出しと `.cs-grid`（`sec3-muography` /
  `sec3-thundercloud` / `sec3-goldmine` / `sec3-araon` / `sec3-jamstec` / `sec3-fiber`）
- **撤去先**: ICHEP 版 `index.html` と Neuquén 版 `argentina/index.html` の両方
- **残っているもの**: 台本（`script.html` カード 05）の 2 段落目は共同研究の話をそのまま
  していて、スライドから写真だけが消えた状態。見出しも
  `research2.title`「Real labs — and detectors they design themselves」のまま。
  どちらも本人判断待ちで手を付けていない。

## このフォルダの中身

| ファイル | 中身 | 戻し先 |
|---|---|---|
| `stage-block.html` | 見出し `<p>` + `.cs-grid` そのまま | `index.html` の `#research2` 内、`research.zoo.title` の `<p>` の直前 |

## 本体に残してあるもの（消していない）

- `assets/js/content-en.js` — `research.cs.title` と `research.cs.1`〜`.6`。印を付けてある。
- `argentina/assets/js/content-es.js` — 同じキーのスペイン語。こちらも印付き。
- `assets/css/style.css` — `.cs-grid`（本体側と `@media (max-width: 1100px)` の両方）。
  `.cs-title` は自作機の見出しがまだ使っているので、そのまま現役。
- `assets/img/` — `sec3-muography.webp` / `sec3-thundercloud.webp` / `sec3-goldmine.webp` /
  `sec3-araon.webp` / `sec3-jamstec.webp` / `sec3-fiber.webp`。参照は無くなったが置いたまま。

## 戻しかた

1. `stage-block.html` の中身を `index.html` の `#research2` 内、`research.zoo.title` の
   `<p>` の直前に貼る（`argentina/index.html` は `src` を `../assets/img/…` に読み替える）。
2. `assets/css/style.css` の `.zoo-grid` を `repeat(6, 1fr)` から戻すか決める。
   撤去時に自作機が 1 段で 6 列になったため 6 に変えてある。2 段に戻すなら、
   自作機が 6 枚あるので 6 列のままでも成立する。
3. `.cs-grid` / `research.cs.*` に付けた「archive 専用」の印を外す。
