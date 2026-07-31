# archive/ — 外したものを捨てずに置いておく場所

このデッキから**外したもの**はここに貯める。消さない。

## 方針

- スライドやカードを外すときは、**削除ではなくここへ退避**する。
  1 回の撤去につき 1 フォルダ、`YYYY-MM-DD-<短い名前>/` で日付順に積み上がる。
- 各フォルダには、**そのまま貼り戻せる状態**の素材を入れる。
  - `slide.html` … `index.html` から切り出した `<section>` そのもの
  - `script-card.html` … `script.html` から切り出した `<article class="card">` そのもの
  - `NOTES.md` … 何を・なぜ外したか、戻すとき何をすればいいか、本体側に何を残したか
- **本体側に残すもの**（CSS と文言）は消さない。消すと戻すのが「貼り直し」ではなく
  「作り直し」になるため。該当箇所には「archive/ の◯◯だけが使う」と印を付けてある。
- 画像・CAD などの素材も消さない。参照が無くなっても `assets/` に置いたままにする。
  未使用のまま貯まっていくのが正しい状態。
- **動画だけは例外**で、ローカルには貯めるが Git には入れない（重いため）。
  詳しくは [`assets/video/SOURCES.md`](../assets/video/SOURCES.md)。

## 中身

| 日付 | 撤去したもの | フォルダ |
|---|---|---|
| 2026-07-25 | `#gap`「And it gives back real spectra.」スライド | [`2026-07-25-gap-spectra/`](2026-07-25-gap-spectra/) |
| 2026-07-30 | `#research2` 上段「Citizen science, with real labs」 | [`2026-07-30-research2-citizen-science/`](2026-07-30-research2-citizen-science/) |
| 2026-07-31 | `#storm` のチップ列（G5 / ~15% / ~4 days）と、見出しの語調 | [`2026-07-31-storm-chips/`](2026-07-31-storm-chips/) |
