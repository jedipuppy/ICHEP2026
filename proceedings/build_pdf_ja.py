#!/usr/bin/env python3
"""build_pdf_ja.py — paper-ja.tex（日本語版）を paper-ja.pdf に焼く。

    python proceedings/build_pdf_ja.py
    python proceedings/build_pdf_ja.py --png    # 目視用に preview-ja-p1.png … も出す

**これは提出物を作るスクリプトではない。** PoS に出すのは英語版の `paper.pdf` で、
そちらは `build_pdf.py` が焼く。こちらは中身を日本語で読んで確かめるための対訳版。

`build_pdf.py` との違いはエンジンだけ:

  - pdflatex は日本語を組めないので **lualatex + luatexja** を使う。和文フォントは
    luatexja-preset の `haranoaji`（原ノ味明朝／ゴシック。TeX Live・MiKTeX 同梱で、
    PDF に埋め込まれる）。欧文は英語版と同じく pos.sty が読む newtx のまま
  - 図の下ごしらえ（webp/svg → JPEG/ベクタ PDF）は英語版とまったく同じものが要るので、
    `build_pdf.py` の `prepare_figs()` をそのまま呼ぶ。fig/ は両版で共有する

検査も英語版と同じものを掛ける（A4・フォント埋め込み・未解決参照・図の欠落・はみ出し）。
ただし **ページ数だけは警告に留める**。6 ページ制限は提出物にかかるものなので、
確認用のこちらが多少あふれても落とす理由が無い。
"""

import os
import re
import shutil
import subprocess
import sys

import build_pdf as en

HERE = en.HERE
ROOT = en.ROOT
SRC = os.path.join(HERE, 'paper-ja.tex')
OUT = os.path.join(HERE, 'paper-ja.pdf')
LOG = os.path.join(HERE, 'paper-ja.log')

LUALATEX_CANDIDATES = [
    os.path.expandvars(r'%LOCALAPPDATA%\Programs\MiKTeX\miktex\bin\x64\lualatex.exe'),
    r'C:\Program Files\MiKTeX\miktex\bin\x64\lualatex.exe',
    '/usr/bin/lualatex',
]


def find_lualatex():
    exe = shutil.which('lualatex')
    if exe:
        return exe
    for c in LUALATEX_CANDIDATES:
        if os.path.exists(c):
            return c
    raise SystemExit('lualatex が見つからない。MiKTeX か TeX Live を入れること:\n'
                     '  winget install --id MiKTeX.MiKTeX -e')


def render():
    """lualatex を 2 回。1 回目で .aux を作り、2 回目で参照を解決する。

    luatexja と haranoaji は MiKTeX なら --enable-installer で自動的に入る。
    初回だけ数分かかることがある。
    """
    if not os.path.exists(SRC):
        raise SystemExit(f'原稿が無い: {SRC}')
    lualatex = find_lualatex()
    for i in (1, 2):
        r = subprocess.run(
            [lualatex, '-interaction=nonstopmode', '--enable-installer',
             '-file-line-error', os.path.basename(SRC)],
            cwd=HERE, capture_output=True, text=True, encoding='utf-8', errors='replace')
        if r.returncode != 0:
            tail = (r.stdout or '')[-3000:]
            raise SystemExit(f'lualatex がパス {i} で失敗した (exit {r.returncode}):\n{tail}')
    if not os.path.exists(OUT):
        raise SystemExit('PDF が出来ていない')
    return LOG


def verify(log_path):
    import fitz

    doc = fitz.open(OUT)
    size = os.path.getsize(OUT)
    problems, warnings = en.check_log(log_path)

    print(f'{os.path.relpath(OUT, ROOT)}  {doc.page_count} pages  {size / 1024:.0f} KB')

    # 確認用なので枚数超過は落とさない。ただし英語版と並べて読むものなので気づけるようにする。
    if doc.page_count > en.MAX_PAGES:
        warnings.append(f'{doc.page_count} 枚（英語版は {en.MAX_PAGES} 枚以内。'
                        f'確認用なので落とさないが、対応は崩れている）')
    if size > en.MAX_BYTES:
        warnings.append(f'{size / 1024 / 1024:.2f} MB')

    n_cjk = 0
    for i, page in enumerate(doc, 1):
        r = page.rect
        if (abs(r.width - en.A4_PT[0]) > en.A4_SLACK) or (abs(r.height - en.A4_PT[1]) > en.A4_SLACK):
            problems.append(f'p.{i}: A4 でない（{r.width / en.MM:.0f}x{r.height / en.MM:.0f} mm）')
        for f in page.get_fonts(full=True):
            # (xref, ext, type, basefont, name, encoding, ...) — ext が空なら未埋め込み
            if not f[1]:
                problems.append(f'p.{i}: フォント未埋め込み {f[3]}')
        text = page.get_text()
        n_cjk += sum(1 for ch in text if '\u3040' <= ch <= '\u30ff' or '\u4e00' <= ch <= '\u9fff')
        n_img = len(page.get_images())
        fonts = sorted({f[3].split('+')[-1] for f in page.get_fonts(full=True)})
        print(f'  p.{i}: {r.width / en.MM:.0f}x{r.height / en.MM:.0f} mm  images={n_img}  '
              f'fonts={", ".join(fonts) or "-"}')

    # 和文フォントの取り違えは PDF を開くまで気づけない（豆腐や白紙になる）。
    # 抽出できる仮名・漢字の数で、和文が本当に字として乗っているかを見る。
    print(f'  和文 {n_cjk} 字を抽出')
    if n_cjk < 2000:
        problems.append(f'和文が {n_cjk} 字しか取り出せない（フォント未適用か組版事故）')

    if '--png' in sys.argv:
        for old in os.listdir(HERE):
            if re.fullmatch(r'preview-ja-p\d+\.png', old):
                os.remove(os.path.join(HERE, old))
        for i, page in enumerate(doc, 1):
            pix = page.get_pixmap(matrix=fitz.Matrix(150 / 72, 150 / 72), alpha=False)
            out = os.path.join(HERE, f'preview-ja-p{i}.png')
            pix.save(out)
            print(f'  -> {os.path.basename(out)}')

    doc.close()

    if warnings:
        print('\n警告:')
        for w in sorted(set(warnings)):
            print('  - ' + w)

    if problems:
        print('\nNG:')
        for p in problems:
            print('  - ' + p)
        raise SystemExit(1)
    print('\nOK — 日本語版が焼けました（確認用。提出は英語版 paper.pdf）。')


if __name__ == '__main__':
    en.prepare_figs()
    verify(render())
