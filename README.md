# ICHEP 2026 — Student-Built Cosmic-Ray Detector

ICHEP 2026（2026-07-31, Natal, Brazil / Education & Outreach, Contribution 56）
**Global Expansion of a Student-Built Cosmic-Ray Detector and an International
Observation Network for Schools** の発表一式。

すべて**オフラインで動く素の HTML/CSS/JS**。ビルドもパッケージも外部 CDN も無し。
`file://` で直接開いても動くので、会場のネットワークに依存しない。

## 中身

| パス | 何 |
|---|---|
| `index.html` | 本番のスライドデッキ（11 スライド＋クロージング）。矢印キーで送る |
| `script.html` | 発表台本。タイマー付きで、いま話すべきカードが光る |
| `argentina/index.html` | ネウケン公開講演のデッキ（13 スライド＋クロージング）。英西切替つき |
| `proposal/index.html` | 共同研究提案（6 スライド＋クロージング、5分）。日英西の3言語 |
| `hilton/index.html` | 建物の宇宙線測定レポート（日英西）。最上階と1階の差から床スラブ厚を推定する |
| `lecture/index.html` | 初期講習（3Dビュー版）。しくみ → 信号処理 → 測定の 4 課題 |
| `lecture/legacy/lecture.html` | 初期講習（読み物版）。旧版だが手順・考察の参照先として残す |
| `practice/practice.txt` | 発表練習の書き起こし。**原本として書き換えない** |
| `practice/review.html` | 上の書き起こしに対する英語レビュー。要修正／提案で絞り込める |
| `archive/` | デッキから**外したもの**の置き場。消さずにここへ積む（[方針](archive/README.md)） |
| `assets/` | 画像・動画・フォント・データ。**使っていないものも消さない** |
| `tools/` | 補助スクリプト（検出器メッシュの生成など） |
| `assets/misc/` | `#papers` が紹介している査読論文の PDF（下記）。デッキが読むのは派生画像のほう |

### `#papers` の紙束（`assets/misc/`）

スライド `#papers` は、2026 年に出た**高校生が筆頭著者の査読論文 2 本**を、紙が重なった束と
して 2 つ並べる。上に見えている紙は本物の 1 ページ目で、
[`tools/render_paper_pages.py`](tools/render_paper_pages.py) が
`assets/misc/*.pdf` から焼いている（`assets/img/paper-*.webp` の 4 枚）。
論文を差し替えたときだけ走らせ直せばよい。

| 出典 | 表 | 拡大時（`data-zoom-alt` で 1 クリック先） |
|---|---|---|
| NIM-A 1090 (2026) 171664 | `paper-sakura-p1.webp` | `paper-sakura-fig.webp`（Fig.1/2 = SAKURA 実物と正面図） |
| Physics Education, 受理済み | `paper-camera-p1.webp` | `paper-camera-fig.webp`（Fig.4/5/6 = 撮影されたシンチレーション光） |

> **スライドの数字はプレスリリースではなく論文本文から取ること。**
> プレスリリースは分解能を X = 13.4 / Y = 7.68 mm、費用を約 15 万円としているが、
> **掲載された版は 16.5 mm (x) / 7.93 mm (y)、1,000 USD 未満**。食い違うほうを載せると
> この聴衆には一発で見抜かれる。
>
> 2 本目は**まだ巻号も DOI も無い**。差し替えるのは `assets/js/content-en.js` の
> `papers.2.ref`（とスペイン語の同キー）の 1 行だけで済むようにしてある。
> IOP のテンプレートが未記入のままなので、レンダ時に
> `Journal vv (yyyy) aaaaaa` と `RECEIVED dd Month yyyy` を白で潰している
> （拡大すると読めてしまうため）。

### ネウケン版（`argentina/`）

コマウエ国立大学 工学部・MECEN での公開講演（2026-08-05〜09, アルゼンチン・ネウケン）。
先方から「アウトリーチに加えて研究の話も少し」と依頼があったため、**ICHEP のデッキの冒頭に
自己紹介 2 枚を足したもの**。それ以外は ICHEP 版と同じ内容。

- `#origin` — 反水素 → ミュオニウム → フランシウム → 中性子。**現地の写真が主役**で、
  作らないと測れない原子を順に組み立てるアニメーション（`argentina/assets/js/exotic.js`）は
  写真の角に添えるメダリオンとして小さく置く
- `#branches` — 同じ検出器が向いた三方向（軌道・体内・地下）。上が宇宙・中央が地表・
  下が地下という縦断面のイラストを背景に、3枚の丸い絵をそれぞれの層に落とし込む。
  枠もパネルも付けず、縁をぼかして背景に馴染ませてある

> **白文字の位置は目分量で決めないこと。** ラベルが乗る列で背景の輝度を測ると、
> 白文字が成立するのは **4–64% と 86–98%** だけで、その間（道路と土の帯）は
> 輝度 224 まで上がる。一番下の絵が参照先の下水道管と同じ高さに無いのも、
> そのラベルだけ円の下端に寄せてあるのも、この測定結果によるもの。
> 測り直しは `PIL` で背景を読むだけ（手順は `#branches` のコメントに記載）。
>
> 検出器のハブ（"the same detector"）と各カードへの接続線は**外した**。
> CSS の `.bhub*` と `argentina/assets/js/branches.js` は「消さずに残す」方針に
> 従って置いてあるが、`branches.js` はもう読み込んでいない。

> #### 生成画像について（`assets/img/bio-*` の4枚）
>
> 以下は **Lovart AI で生成したイラスト**であり、写真ではない。
> **実在の場所・装置・人物の記録として扱わないこと。**
>
> | ファイル | 内容 |
> |---|---|
> | `bio-three-directions.webp` | #branches の背景。上が宇宙・中央が地表・下が地下の縦断面 |
> | `bio-dir-up.webp` | 人工衛星が銀河の方向を観測している様子 |
> | `bio-dir-in.webp` | 粒子線治療のビームと、体から出た散乱線を横の検出器がとらえる様子 |
> | `bio-dir-down.webp` | 下水道管の中の検出器に、地面を貫通した宇宙線ミューオンが届く様子 |
>
> 2026-07-29〜30、同一スレッドで生成（画風を揃えるため）。指定は「フラットなベクター、
> 細線、マット、デッキのパレット（濃紺#141b2e・青#3860a8・赤#e85058・黄#f0b810・
> クリーム#f0f0d8）、文字は入れない」。元は 2048px の PNG 各 1.9〜2.8 MB を
> webp 72〜94 KB に変換して収録。
>
> カードのイラストは `data-zoom-alt` で**実写と対になっている** ―— クリックすると
> `bio-satellite.jpg` / `proton-therapy.jpg` / `bio-underground.jpg` の実物写真が出る。
> 小さいカードでは実写が灰色の塊になって読めないのでイラストを前に出し、
> 証拠としての写真は1クリック先に置く、という切り分け。

`assets/` は**コピーせず `../assets/` を共有する**（画像 54 MB ＋ 動画 250 MB を二重に
持たないため）。そのため 2 点だけ約束事がある：

- `argentina/index.html` は読み込み前に `window.ASSET_BASE = '../'` を設定する。
  `charts.js` が国旗ピンと写真バブルをドキュメント相対で組み立てるため（未設定なら `''`
  ＝ ICHEP 版の従来動作そのまま）
- `argentina/` 側のファイルは ICHEP 版のファイルを書き換えない。ツアー地図の「現在地」を
  ナタール→ネウケンに移すのも、データファイルではなく `argentina/assets/js/lang.js` で行う

言語は英語（既定）とスペイン語。右上の国旗ボタンで切り替わり、`?lang=` を付けて**リロード**
する（チャート SVG に焼き込み済みのラベルまで確実に切り替えるため。詳細は `lang.js` 冒頭）。
スペイン語訳は未ネイティブチェック — 上映前に現地の方に一読してもらうこと。

### 共同研究提案（`proposal/`）

**5分**のデッキ。3つの部屋で同じ話をする想定で、右上の国旗で日英西を切り替える。

- **在ドミニカ共和国日本国大使館への表敬**（日程は調整中）
- **UASD 理学部物理学科 物理教育部門 ＋ ASTRODOM** との意見交換
- **コマウエ国立大学**（ネウケン）での意見交換

> **このリポジトリは公開されている。** 先方の氏名・連絡先・宿泊先・日程表そのものは
> `argentina/private/` と `assets/misc/`（どちらも `.gitignore` 済み）にしか置かない。
> 「誰に校閲を頼むか」のような覚書を `proposal/` 側に書くときも、**役割で書いて
> 個人名は書かない**こと。

`#origin` 自己紹介 → `#network` 南北両半球の観測網 → `#why` 教育対象としての宇宙線 →
`#detector` 検出器の3D分解図 → `#reach` 配布実績の地図 → `#exchange` 交流の実績と具体提案。

> **既定は日本語で、ブラウザ言語を見ない。** 他のデッキは英語基底なので
> `navigator.language` に合わせているが、こちらは既定を「大使館の部屋」に合わせて
> 選んである。現地で借りた PC は `es-DO` なので、sniff すると日本語話者に
> スペイン語で出てしまう。上書きするのは `?lang=` と国旗ボタンだけ。

このデッキ固有の作り:

- `#reach` は ICHEP 版の `#global`（国旗ピン）と `#tour`（配送ルート）を**1枚に重ねた**もの。
  共有の `charts.js` は `#fuji`/`#storm`/`#global`/`#tour` を id で探すので**読み込まず**、
  `proposal/assets/js/reachmap.js` が同じデータから自前で描く。ダカール・サントドミンゴ・
  ネウケン・チェンマイ・ヤンゴンは**両方のデータに同じ座標で入っている**ので、重なる所は
  国旗ピンを残して経路側のドットを描かない
- `#network` の観測所座標は `proposal/assets/js/skymap.js`（表記であって文章ではないため）。
  全天図の帯は「緯度 ± 天頂角55°」の幾何で、TA/Auger 合同解析の切り方に合わせてある
- `#detector` は ICHEP 版の `.xv-wrap` から**信号処理レーンを外した**もの。5分に増幅と
  ピークホールドは入らない
- 数字の出どころは `proposal/assets/js/content-en.js` の冒頭にまとめてある。
  **フォーブッシュ減少の下げ幅は書いていない**（`assets/js/content-en.js:304-308` のとおり
  未確定のため）。日本の立ち位置も「TA 主導・CTAO の大口径望遠鏡を主導・Auger に参加」と
  書き分けてあり、分野全体を主導しているとは書いていない
- **`ex.ask.*` の校数・時期は仮置き。** 大使館に何を頼むかの表現も含め、出す前に確定させること

> `.xv-cap` は `max-width: 12ch`。和文・西文で12字を超えると2行になり、右のレールが
> 自分自身と重なる。部品名は1行に収めること（`content-ja.js` / `content-es.js` の
> `det.g.*` にコメントあり）。`proposal/assets/js/` を触ったら
> `?static` で3言語ぶん見て、吹き出しの重なりを確認する。

### 建物スラブ厚の測定（`hilton/`）

ネウケンの 28 階建て **Garden Central Towers** の**最上階（28F）と1階**で、同じ検出器を
順に置いて同時計数レートを測り、その比から**あいだにあるコンクリートの厚み**を逆算した
レポート。デッキではなく単ページの読み物で、右上で日英西を切り替える。**建物のオーナーに
説明する**のが目的なので、ミューオン・同時計数・デッドタイムは出てくるたびに開いてある。

生成はテンプレート方式で、**`index.html` を直接編集しない**。

```sh
cd hilton && python analysis.py     # numpy 必須、scipy は任意（無くても走る）
# .dat 2本 → data.json → report-template.html に流し込んで index.html を書き出す
```

`index.html` に手を入れたときは、**`report-template.html` 側にも同じ手を入れる**こと。
入れ忘れると次に `analysis.py` を走らせた瞬間に消える。

| ファイル | 何 |
|---|---|
| `CosmicRay_2026-08-08_03-39-51.dat` | 最上階（28F）の測定。ファイル名は現地時刻、中の `PC_Timestamp` は UTC |
| `CosmicRay_2026-08-08_03-56-42.dat` | 1階の測定。上と 16 分差の連続測定 |
| `plan.txt` | 最初の指示書。何を解析させたかの記録として残す |
| `photo/` | レポートに base64 で埋め込んである写真の元ファイル |

> **`Mode` 列が `1`（Slave）の区間だけが宇宙線の測定。** `0`（Master）は1枚だけで数えて
> いる区間で、自然放射線とセンサのノイズが混ざる。`analysis.py` はこの列で切り分けており、
> レートは生存時間（測定時間 − デッドタイム）で割って出している。

2本の `.dat` は**レポートから直接ダウンロードできる**。リンクは結果表の「測定ファイル」行と
脚注の2か所で、実体は `index.html` と同じディレクトリに置いてあるので相対リンクで届く。

> **`file://` で開いた場合、Chromium は `download` 属性を無視して `.dat` をそのまま
> 表示する**（ブラウザ側の制限で、ページの不具合ではない）。保存ダイアログを出したいなら
> ローカルサーバ越しか公開先から開くこと。`http://` では 7,000 / 3,191 バイトが正しく落ちる。

> **本文中の建物名は "Garden Central Towers" で、`hilton` はディレクトリ名にしか出てこない。**
> 本文の表記を変えるときは `analysis.py` の `BUILDING` を直して焼き直す（`index.html` を
> 直接置換しない）。

なお `argentina/CosmicRay_2026-08-07.dat` は**同じ晩の別機**（Arduino Nano、`18:22–18:39Z`）
のログで、この解析には使っていない。最上階の測定が始まる 18 秒前に終わっている。

## 開きかた

```sh
# そのまま開いてもよいが、ローカルサーバ越しのほうが確実
python -m http.server 8765
# → http://127.0.0.1:8765/index.html
```

## PDF に焼く

配布・印刷用に、1 枚 1 ページの PDF を書き出せる。

```sh
pip install playwright pymupdf pillow && playwright install chromium

python tools/build_slides_pdf.py                        # → dist/ichep2026-slides.pdf
python tools/build_slides_pdf.py argentina/index.html   # ネウケン版（英）
python tools/build_slides_pdf.py argentina/index.html --lang es
python tools/build_slides_pdf.py proposal/index.html --lang ja   # 提案（各7ページ）
python tools/build_slides_pdf.py --png                  # 可逆（重くなる）
```

**スクリーンショットを綴じた PDF であって、テキスト PDF ではない。** 3D（WebGL）・
粒子（canvas）・波形（SVG アニメ）は Chromium の印刷経路では再現されないため、
`?static` で最終フレームに固めた画面をそのまま撮っている。文字は選択できない。

焼いたあと PDF 自身を読み直して、ページ数・寸法・各ページに絵が載っているか
（撮り損ねた単色ページが無いか）を検査し、落ちたら非ゼロで終了する。

デッキと講習ページで使えるクエリ:

- `?static` … アニメーションを止めて 1 フレームだけ描く（配布・印刷・スクショ用）
- `?only=<slideId>` … そのスライドだけ描く（`index.html`, `argentina/index.html`,
  `proposal/index.html`）
- `?lang=ja|en|es` … 表示言語（`lecture/index.html`, `proposal/index.html`）。
  スペイン語訳は未ネイティブチェック
- `?lang=en|es` … 表示言語（`argentina/index.html`）

> `?only=` は残りのスライドを `display:none` にしたまま図を組み立てるので、大きさが
> 0 の要素に描き込もうとしてコンソールに NaN のエラーが数本出る。**以前からの挙動**で
> （`index.html?only=hero`、`proposal/index.html?only=reach` のどちらでも再現。後者は
> 隠れた `#detector` の `exploded.js` が原因）、このデバッグ用スイッチにしか影響しない。

## 大きいファイルについて

デッキが実際に読む動画（`assets/video/disc-*.mp4`、計 7.7 MB）と CAD
（`*.stl` `*.STEP`）は **Git LFS** で管理している。クローンするときは先に LFS を
入れておくこと。

```sh
git lfs install
git clone <このリポジトリ>
```

撮って出しの**元動画 246 MB はリポジトリに入っていない**。デッキから参照が無く、
LFS の枠を食うだけなので `.gitignore` で外してある。消してはおらず作業マシンには
残っているが、**GitHub にはバックアップされていない**ので別に保全すること。
手元に何があるかは [`assets/video/SOURCES.md`](assets/video/SOURCES.md) に一覧がある。

## 方針

- **使わなくなったものも捨てない。** スライドを外すときは削除せず `archive/` に退避し、
  素材は参照が無くなっても `assets/` に置いたままにする。
- **ただし動画だけは Git に入れない。** 重いわりに再利用が効かないため、
  「ローカルには貯める・GitHub には上げない」で切り分ける（上記のとおり）。
- **外部依存を増やさない。** ライブラリも CDN も使わない。3D も波形も自前の WebGL / SVG。
