# 2026-07-31 — `#storm` のチップ列と、見出しの語調

## 外したもの

`#storm`（The Storm）の見出し下にあった 3 つのチップ:

| キー | 英 | 西 |
|---|---|---|
| `storm.chip.1` | G5 — strongest since 2003 | G5 — la más fuerte desde 2003 |
| `storm.chip.2` | ~15 % dip | caída de ~15 % |
| `storm.chip.3` | ~4 days to recover | ~4 días para recuperarse |

マークアップは [`chips-block.html`](chips-block.html) にそのまま入れてある。

## なぜ外したか

**本人の指示**（2026-07-31）。チップ列は要らない、とのこと。

ついでに**懸案がひとつ片付いた**。`storm.chip.2` の「~15 %」は、リポジトリ本体の
[`README.md`](../../README.md) と `JPS2026/README.md` が以前から
**「本人確認待ち」**として挙げていた数字で、根拠が食い違っていた:

- 台本のチップ … 約 15 %
- `assets/js/charts.js` の再現図 … 4.4–6.4 %
- `assets/img/forbush-goes.svg` の実データ … 5〜6 % に見える

ICHEP の Proceedings 原稿（`proceedings/paper.tex`）でも、本人判断で
**減少率の数値は書かない**方針にしてある。チップが消えたことで、デッキ・台本・
原稿の 3 つとも「数値を出さない」で揃った。

## 見出しの語調も同時に直した

同じ指示で「ややセンセーショナルすぎる」とのことだったので `storm.title` を差し替えた。

| | 旧 | 新 |
|---|---|---|
| 英 | Teenagers caught the Sun **pushing back the Galaxy** | One solar storm, **two continents** |
| 西 | Adolescentes vieron al Sol **empujar a la Galaxia** | Una tormenta solar, **dos continentes** |

**長さの上限がある。** この見出しは 2 行に収めること。`.slide-head` が伸びると
その分だけ下のチャートが縮む —— 実測で 2 行なら 535px、3 行で 514px、
4 行だと 428px まで落ちる。いったん
「A solar storm, measured by students on two continents」にしたところ 4 行になり、
チャートが目に見えて小さくなったので短くした（2026-07-31、本人指摘）。
あわせて `.storm-stage` の列比も `1.62fr 1fr` → `2.1fr 1fr` に広げてある
（チャート幅 931 → 1020px）。

台本（`script.html`）の締めの一文も同じ理由で合わせた
（"Teenagers, with a free detector, measured the Sun pushing back the Galaxy." →
"School students, with a detector we lend them, measured a solar storm from two
continents."）。あわせて台本から「約15%、回復に約4日」の一文も落としている。

なお `storm.closing`（"A free school experiment measured a solar eruption." /
"Un experimento escolar gratuito midió una erupción solar."）は**指示に含まれて
いなかったのでそのまま残してある**。同じ語調が気になるならここも次の候補。

## 戻すとき

1. [`chips-block.html`](chips-block.html) を `index.html` と `argentina/index.html` の
   `#storm` の `</header>` 直後に貼り戻す
2. 文言（`storm.chip.1`〜`3`）は両方の content ファイルに残っているので何もしなくてよい。
   「archive/2026-07-31-storm-chips/ だけが使う」と印を付けた行を外すだけ
3. CSS（`.chips` / `.chip`）も `assets/css/style.css` に残っている。同じく印を外すだけ
4. `~15 %` を戻す場合は、**先に実測値を確定させること**（上記のとおり食い違っている）
