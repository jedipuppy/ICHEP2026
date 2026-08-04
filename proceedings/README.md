# ICHEP2026 — PoS 講演集原稿

ICHEP 2026（2026-07-30〜08-05, ブラジル・ナタール / Education & Outreach）で話した
**Global expansion of a student-built cosmic-ray detector and an international observation
network for schools** の、PoS — Proceedings of Science 提出原稿。

出すのは **`paper.pdf` の 1 ファイルだけ**。それ以外は全部その作り方。

| | |
|---|---|
| Contribution ID | 56 |
| 種別 | **parallel talk**（15 分） |
| トラック | Education & Outreach |
| 原稿 | **6 ページ以内**（title ページと reference ページを含む） |
| 出版 | PoS（SISSA Medialab, オープンアクセス） |
| 査読 | トラックのコンビーナが 1 名 |
| **締切** | **2026-10-09** |
| 問い合わせ | ichep2026.proceedings@cern.ch |

## 中身

| パス | 何 |
|---|---|
| `pos-mail.txt` | Proceedings Committee からの案内メール。**原本として書き換えない** |
| `proceedings.txt` | 講演内容の日本語書き起こし。**本文の内容はここが正**（下記） |
| `paper.tex` | **原稿。編集するのはここだけ** |
| `pos.sty` | PoS 公式スタイル（SISSA Medialab v2.2）。**編集しない** |
| `PoSlogo.pdf` | 1 ページ目のロゴ。`pos.sty` が読む |
| `JHEP.bst` | bibtex に切り替えるとき用。いまは `thebibliography` 直書きなので未使用 |
| `build_pdf.py` | 図の下ごしらえ → pdflatex ×2 → 提出要件の自己検査 |
| `fig/` | 刷り上がり解像度の図。`build_pdf.py` の生成物なので直接いじらない |
| `paper.pdf` | 提出物 |
| `paper-ja.tex` | 中身を日本語で読んで確かめるための対訳版。**提出物ではない**（下記） |
| `build_pdf_ja.py` | 上を lualatex で焼く。図の下ごしらえは `build_pdf.py` を呼んで共有する |
| `paper-ja.pdf` | 日本語版。確認用 |

## 本文の内容は `proceedings.txt` から来ている

本文は講演内容の日本語書き起こしである `proceedings.txt` に基づいて書いてある。
**そこに無い話題は載せない**という方針で全面的に書き直したので、以前あった
波高分布としきい値の議論、$\pm\sqrt{N}$ と温度・気圧補正、ミューオン寿命の Z 依存、
古墳ミュオグラフィ、砕氷船の地磁気カットオフ、LEGO の飛行時間測定器、
ICD 参加団体の列挙、都市単位の訪問歴は落としてある。**戻すときは
`proceedings.txt` 側も直すこと。**

逆に `proceedings.txt` に無くても意図的に残しているものが 3 つある。

- **参考文献 6 件とその並び順。** `proceedings.txt` の `[2]` `[3]` `[5]` は現行の並び
  （[2] SAKURA / [3] カメラ / [5] BL4S）を指しているので、**並べ替えると本文の引用が壊れる**
- **謝辞の三菱みらい育成財団と文部科学大臣表彰。** 資金提供と受賞の謝辞なので落とさない
- **「海面高度で 1 cm² あたり毎分およそ 1 個のミューオン」。** `proceedings.txt` 冒頭の
  「宇宙線はどこにでも降る」を支える教科書的事実として 1 文だけ残している

`proceedings.txt` と食い違っていて**採らなかった**もの（本人確認済み）:

| `proceedings.txt` | 原稿 | 理由 |
|---|---|---|
| 東北大学 ELPH の重イオン実験 | **CYRIC (2018–20)** | 施設名は CYRIC が正 |
| 100 名超に検出器を配布 | **300 台超を無償貸与／約 100 名が 1 年超継続** | 数え方が違うだけ |
| ワークショップ年 10 回ほど・数百人 | **年 10 回以上・年約 300 名** | 同上 |

採ったもの: プロジェクト数を**約 100 件**に（以前の「17 分野・約 50 件」は分野数ごと落とした）、
訪問国に**台湾**を追加（タイ・台湾・セネガル・アルゼンチン・ドミニカ共和国）。

## 作りかた

```sh
python proceedings/build_pdf.py          # 生成 → 検査
python proceedings/build_pdf.py --png    # 併せて preview-p1.png … を出す（目視用）
```

必要なもの:

```sh
pip install playwright pymupdf pillow
playwright install chromium
winget install --id MiKTeX.MiKTeX -e     # 不足パッケージは自動で入る（newtx など）
```

`build_pdf.py` は焼いたあと PDF 自身を読み直して、

1. **6 ページ以内**か
2. 用紙が **A4** か（PoS author manual §2.6「must be A4 and not letter」）
3. フォントが全部埋め込まれているか
4. 余白へのはみ出し（Overfull \hbox）が無いか
5. 未解決の参照・引用が無いか
6. 図が落ちていないか

を検査し、ひとつでも落ちたら非ゼロで終了する。**通ったときだけ提出する。**

## 日本語版（確認用）

中身を日本語で読んで確かめるための対訳版が `paper-ja.tex` にある。**提出するのは英語版の
`paper.pdf` だけで、`paper-ja.pdf` は出さない。** 誤って出さないよう、日本語版は 1 ページ目に
その旨を刷ってある。

```sh
python proceedings/build_pdf_ja.py          # 生成 → 検査
python proceedings/build_pdf_ja.py --png    # 併せて preview-ja-p1.png … を出す
```

英語版との違いはエンジンだけ。pdflatex は日本語を組めないので、日本語版は
**lualatex + luatexja** で通している。和文フォントは luatexja-preset の `haranoaji`
（原ノ味明朝／ゴシック。MiKTeX・TeX Live 同梱で PDF に埋め込まれる）、欧文は英語版と同じく
`pos.sty` が読む newtx のまま。図は `build_pdf.py` の `prepare_figs()` をそのまま呼んで
`fig/` を共有するので、下ごしらえが二重にならない。不足パッケージは MiKTeX が自動で入れるが、
初回だけ数分かかる。

検査も英語版と同じもの（A4・フォント埋め込み・未解決参照・図の欠落・はみ出し）に加えて、
**和文が字として PDF に乗っているか**を抽出文字数で見る。和文フォントの取り違えは豆腐や
白紙になって出るまで気づけないため。**ページ数だけは警告に留める** —— 6 ページ制限は提出物に
かかるものなので、確認用のこちらで落とす理由が無い。

英語版が正で、日本語版がそれを追う。並べて読めるよう節・図・参考文献の番号は一致させてあり、
本文を直したら**両方**直すこと。いまはちょうど 6 ページに収まっているが、余裕は英語版より
小さい（行送りを `\linespread{1.10}` まで緩めてあり、これ以上緩めると 7 ページに割れる）。

## 書式（`PoSauthmanual.pdf` の実物から起こしたもの）

- `\documentclass[a4paper,11pt]{article}` ＋ `\usepackage{pos}`。
  **版面・フォント・セクション体裁には触れない。** PoS は提出後に本文右の余白へ
  `PoS(ICHEP2026)NNN` の透かしを自動で刷り込むので、幅を変えると本文と重なる
- 発表者は `\author*{}`（星付き）で示す。1 ページ目に「*Speaker」の脚注が出る
- 図表のキャプションは**必ず下**に置く
- 参考文献は番号形式・著者はイニシャル付きのローマン体・**題目はイタリック**・
  雑誌名と巻号、あれば DOI と arXiv 番号

## 手を入れるときの注意

**6 ページにちょうど収まっている。** 6 ページ目の下は参考文献 [6] で終わっていて、
本文を数行足すと 7 ページに膨らむ。膨らんだら `build_pdf.py` が落ちるので気づけるが、
足すときはどこかを削ること。詰める順に効くのは、図の `width`/`height`（`paper.tex` の
`\includegraphics` と `build_pdf.py` の `RASTER` を**両方**直す）→ 本文。

**図は必ず `fig/` 経由で貼る。** pdflatex は webp も svg も読めない。`build_pdf.py` が
`assets/img/` の原本から、ラスタは刷り上がり寸法の JPEG に、SVG は Chromium で
**ベクタのままの PDF** に焼き直している。原寸の webp を貼ると PDF 内で可逆圧縮に
展開されて 1 枚 1.3 MB になる（JPS2026 で実際に提出上限を超えた）。

**横並びの図は高さで揃える。** `RASTER` の第 3 要素は幅ではなく**高さ mm**で、
`paper.tex` の `\includegraphics[height=...]` と対になっている。

**図は 3 枚。** 図 1 が検出器と組立ワークショップの 2 枚組（33 mm）、図 2 が生徒の自作装置の
4 枚組（23 mm、左から 三角 CsI・アクリルチェレンコフ・5 層スタック・5×5 二次元）、
図 3 が Forbush（`width=0.60\linewidth`）。図 1 だけ `\hfill` ではなく `\hspace{10mm}` で
繋いである —— 2 枚組を `\hfill` で繋ぐと左右の端まで開いて真ん中が抜けるため。
以前あった富士山のプロットと波高分布（`fuji.svg` / `plastic-spectrum.svg`）、
LEGO 飛行時間測定器（`sec3-det-tof.webp`）は使っていないので `RASTER` / `VECTOR` から
外してある。`fig/` に残っている `cherenkov.png` / `sakura.png` / `segmented.png` は
どちらの `.tex` からも参照されていない生成物の残骸。

**数字は論文本文から取る。** リポジトリ本体の [`README.md`](../README.md) と同じ約束。
SAKURA の分解能は **16.5 / 7.93 mm**、費用は **1,000 USD 未満**（プレスリリースの
13.4 / 7.68 mm・約15万円ではない）。**19 か国**（加速キッチンが直接支援した実績）と
**28 か国 112 グループ**（International Cosmic Day 2025 の全体規模、他団体を含む）は
別の数字なので混同しない。

## 差し替え待ち・未確定

- **マイコンが ESP32 か Arduino か。要確認。** `proceedings.txt` は ESP32 と書いており、
  本文もそれに従っている。しかしリポジトリの他のすべて（`script.html`・`lecture/`・
  `assets/js/exploded.js`・`sigchain.js`・`origination2026/index.html`）は Arduino と
  書いている。`proceedings.txt` の挙げる Bluetooth 制御・ウェブアプリ・クラウド
  アップロードは Arduino Nano では成立せず ESP32 なら自然なので、**基板が新しくなっていて
  他が古い**と解釈した。この解釈のため、Arduino 世代を写している
  `sec1-detector-v2-board.webp` は図に使っていない。**提出前に実機で確かめること**
- **CosmicWatch の引用 [1]。** `proceedings.txt` は CosmicWatch に触れていないが、
  由来の帰属なので残した。ただし現行機は CosmicWatch からかなり離れているため、
  "based on" ではなく **"developed from the CosmicWatch concept"** という書き方にしてある
- **`\FullConference{}` を公式スキルトンで置き換えること。** PoS author manual §2.1 は
  「著者ページのスキルトンで既に埋まっているので通常は変更不要」としているが、
  ICHEP2026 事務局のテンプレート配布メールが**まだ届いていない**（案内文いわく大会後）。
  いま入っている値は公開情報（ichep2026.org / CERN Indico）から起こした暫定版で、
  `paper.tex` の冒頭に囲みコメントで印を付けてある。届いたらそこだけ差し替える
- **`pos.sty` / `PoSlogo.pdf` / `JHEP.bst` の入手元。** 本来は PoS にログインして
  Workarea → template files and instructions から取るものだが、著者ページがまだ開いて
  いないため、arXiv に投稿された PoS 講演集（arXiv:2512.05035）のソース同梱物から
  取得した v2.2 を置いている。**大会専用のものが届いたら差し替える**
  （manual 冒頭に「過去に PoS で出したことがあっても古いファイルは使うな、
  今回の大会専用のものを使え」と明記されている）
- **所属の住所。** 早稲田大学理工学術院総合研究所を `3-4-1 Okubo, Shinjuku-ku, Tokyo
  169-8555`、加速キッチンを `Sendai, Miyagi` としている（後者はリポジトリの
  `assets/data/gcg-projects.js` の座標 38.256, 140.839 から）。**本人確認のこと**
- **参考文献 [4][5] の題目**。`JPS2026/abstract.html` が題目を持っておらず、
  応用物理 94 (2025) 249 / 232 の巻号ページだけで引いている。PoS は題目をイタリックで
  入れることを推奨しているので、分かれば足す
- **参考文献 [6] の寄稿番号**。`PoS Vol. 444 (2024)` までしか分からず、
  `PoS(ICRC2023)NNN` の NNN が入っていない
- **Forbush 減少の深さは本文に書いていない**（本人判断）。台本のチップは「約15%」だが
  `assets/js/charts.js` の再現図は 4.4–6.4%、`forbush-goes.svg` の実データも 5〜6% に
  見えるため、数値を出さず「数日にわたる低下」「回復に約 4 日」とだけ書いている
- **キットの実原価は書いていない**（リポジトリに記載が無い）。金額は「無償貸与」とだけ。
  合同会社化の年（2020 年）は `proceedings.txt` に記載があるので第 6 節に書いてあるが、
  これは**起業の年であって活動開始の年ではない**。大学のアウトリーチとして始まった年は
  分からないので書いていない
