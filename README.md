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
| `lecture/lecture.html` | 初期講習（読み物版） |
| `lecture/lecture2.html` | 初期講習（3Dビュー版）。しくみ → 信号処理 → 測定の 4 課題 |
| `archive/` | デッキから**外したもの**の置き場。消さずにここへ積む（[方針](archive/README.md)） |
| `assets/` | 画像・動画・フォント・データ。**使っていないものも消さない** |
| `tools/` | 補助スクリプト（検出器メッシュの生成など） |

## 開きかた

```sh
# そのまま開いてもよいが、ローカルサーバ越しのほうが確実
python -m http.server 8765
# → http://127.0.0.1:8765/index.html
```

デッキと講習ページで使えるクエリ:

- `?static` … アニメーションを止めて 1 フレームだけ描く（配布・印刷・スクショ用）
- `?only=<slideId>` … そのスライドだけ描く（`index.html`）
- `?lang=ja|en` … 表示言語（`lecture/lecture2.html`）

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
