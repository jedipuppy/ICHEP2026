#!/usr/bin/env python3
"""build_pdf.py — paper.tex を PoS — Proceedings of Science の提出用 PDF に焼く。

    pip install playwright pymupdf pillow && playwright install chromium
    winget install --id MiKTeX.MiKTeX -e
    python proceedings/build_pdf.py

書式は `pos.sty`（SISSA Medialab, v2.2）が全部持っている。**こちらでは余白も
フォントも一切いじらない** —— PoS は提出後に本文右側の余白へ
`PoS(ICHEP2026)NNN` の透かしを自動で刷り込むので、版面を動かすと透かしと
本文が重なる（PoS author manual §1.1）。

図の下ごしらえだけはこちらの仕事になる。pdflatex は webp も svg も読めないため:

  - ラスタ (webp/jpg/png) … Pillow で刷り上がり寸法まで縮めて JPEG に焼き直す。
    原寸のまま貼ると Chromium/pdfTeX が元解像度で埋め込み、webp は可逆圧縮に
    展開されて 1 枚 1.3 MB になる（JPS2026 で実際に提出上限を超えた）
  - ベクタ (svg) … Chromium で**ベクタのまま** PDF に変換する。Forbush はプロットなので、
    ラスタ化すると軸ラベルが潰れる

焼いたあと、提出要件を満たしているか PDF 自身を読んで検証する:

    1. 6 ページ以内（parallel talk。title と references を含む）
    2. 用紙が A4（PoS author manual §2.6「must be A4 and not letter」）
    3. 全フォントが埋め込み
    4. 余白へのはみ出し（Overfull \\hbox）が無い —— 透かしと衝突するため
    5. 未解決の参照・引用が無い
    6. 図が 1 枚も落ちていない

いずれかが落ちたら非ゼロで終了する。**通ったときだけ提出する。**
--png を付けると各ページを目視用に書き出す（提出物ではない）。
"""

import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
IMG = os.path.join(ROOT, 'assets', 'img')
FIG = os.path.join(HERE, 'fig')
SRC = os.path.join(HERE, 'paper.tex')
OUT = os.path.join(HERE, 'paper.pdf')

MM = 72 / 25.4                      # mm -> PDF point
MAX_PAGES = 6                       # parallel talk。title と reference のページも含む
MAX_BYTES = 10.0 * 1024 * 1024      # PoS に明示の上限は無いが、常識的なところで頭打ちにする
A4_PT = (210 * MM, 297 * MM)
A4_SLACK = 2.0                      # pt。用紙判定の丸め誤差
OVERFULL_SLACK_PT = 5.0             # これを超えるはみ出しは透かしに当たるので落とす

FIG_DPI = 350                       # 刷り上がりの解像度。300 でも足りるが少し余裕を持たせる
FIG_QUALITY = 88

# (原本, fig/ での名前, 刷り上がりの高さ mm) —— 高さは paper.tex の \includegraphics と揃える。
# 横並びの図は高さを揃えないと天地がガタつくので、幅ではなく高さで指定している。
RASTER = [
    ('assembling-primary.jpg',       'assembling.jpg',    35),
    ('sec3-det-triangle.webp',       'det-triangle.jpg',  23),
    ('sec3-det-cherenkov.webp',      'det-cherenkov.jpg', 23),
    ('segmented-detector-photo.jpg', 'det-segmented.jpg', 23),
    ('sec3-det-sakura.webp',         'det-sakura.jpg',    23),
]

# ベクタはベクタのまま PDF にする（拡大しても潰れず、PDF 内でも軽い）
# detector-labelled.svg は tools/make_detector_figure.py が焼く。引き出し線と
# キャプションはベクタのまま、中の CG だけがラスタとして埋まっている。
# 字の大きさは paper.tex 側の height=35mm と対で決まるので、片方だけ変えないこと。
VECTOR = [
    ('forbush-goes.svg',      'forbush-goes.pdf'),
    ('detector-labelled.svg', 'detector-labelled.pdf'),
]

PDFLATEX_CANDIDATES = [
    os.path.expandvars(r'%LOCALAPPDATA%\Programs\MiKTeX\miktex\bin\x64\pdflatex.exe'),
    r'C:\Program Files\MiKTeX\miktex\bin\x64\pdflatex.exe',
    '/usr/bin/pdflatex',
]


def find_pdflatex():
    exe = shutil.which('pdflatex')
    if exe:
        return exe
    for c in PDFLATEX_CANDIDATES:
        if os.path.exists(c):
            return c
    raise SystemExit('pdflatex が見つからない。MiKTeX か TeX Live を入れること:\n'
                     '  winget install --id MiKTeX.MiKTeX -e')


def viewbox_size(path):
    """viewBox から intrinsic なピクセル寸法を取る。3 枚とも width/height を持たない。"""
    with open(path, encoding='utf-8') as fh:
        head = fh.read(4096)
    m = re.search(r'viewBox\s*=\s*["\']\s*([\d.eE+-]+)[,\s]+([\d.eE+-]+)'
                  r'[,\s]+([\d.eE+-]+)[,\s]+([\d.eE+-]+)', head)
    if not m:
        raise SystemExit(f'viewBox が読めない: {path}')
    return float(m.group(3)), float(m.group(4))


def prepare_rasters():
    from PIL import Image

    total = 0
    for src, dst, height_mm in RASTER:
        s = os.path.join(IMG, src)
        if not os.path.exists(s):
            raise SystemExit(f'原本が無い: {s}')
        im = Image.open(s).convert('RGB')
        h = round(height_mm / 25.4 * FIG_DPI)
        if im.height > h:
            im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
        d = os.path.join(FIG, dst)
        im.save(d, 'JPEG', quality=FIG_QUALITY, optimize=True, progressive=False)
        total += os.path.getsize(d)
    return total


def prepare_vectors():
    """SVG を Chromium でベクタ PDF にする。

    SVG を HTML に**インラインで**流し込む。<img src="*.svg"> だと印刷経路で
    ラスタに落ちることがあるが、インラインなら確実にベクタのまま出る。
    相対参照が解けるよう <base> を原本のディレクトリに向けておく。
    """
    from playwright.sync_api import sync_playwright

    total = 0
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        for src, dst in VECTOR:
            s = os.path.join(IMG, src)
            if not os.path.exists(s):
                browser.close()
                raise SystemExit(f'原本が無い: {s}')

            w, h = viewbox_size(s)
            svg = open(s, encoding='utf-8').read()
            svg = re.sub(r'<\?xml[^>]*\?>', '', svg)
            svg = re.sub(r'<!DOCTYPE[^>]*>', '', svg, flags=re.I)
            # width/height を先頭に差し込む。HTML の属性は先勝ちなので、原本が
            # 持っていても（3 枚とも持っていないが）こちらが優先される。
            svg = re.sub(r'<svg\b', f'<svg width="{w}" height="{h}"', svg, count=1)

            base = 'file:///' + IMG.replace('\\', '/') + '/'
            page.set_content(
                f'<!doctype html><meta charset="utf-8"><base href="{base}">'
                '<style>html,body{margin:0;padding:0}svg{display:block}</style>'
                + svg,
                wait_until='load')
            page.wait_for_timeout(400)

            d = os.path.join(FIG, dst)
            page.pdf(path=d, width=f'{w}px', height=f'{h}px', print_background=True,
                     margin={'top': '0', 'bottom': '0', 'left': '0', 'right': '0'})
            total += os.path.getsize(d)
        browser.close()
    return total


def prepare_figs():
    """assets/img/ の原本から fig/ を作り直す。fig/ は生成物なので直接編集しない。"""
    os.makedirs(FIG, exist_ok=True)
    total = prepare_rasters() + prepare_vectors()
    print(f'fig/  {len(RASTER) + len(VECTOR)} files  {total / 1024:.0f} KB')


def render():
    """pdflatex を 2 回。1 回目で .aux を作り、2 回目で参照と目次を解決する。"""
    pdflatex = find_pdflatex()
    log = os.path.join(HERE, 'paper.log')
    for i in (1, 2):
        r = subprocess.run(
            [pdflatex, '-interaction=nonstopmode', '--enable-installer',
             '-file-line-error', 'paper.tex'],
            cwd=HERE, capture_output=True, text=True, encoding='utf-8', errors='replace')
        if r.returncode != 0:
            tail = (r.stdout or '')[-3000:]
            raise SystemExit(f'pdflatex がパス {i} で失敗した (exit {r.returncode}):\n{tail}')
    if not os.path.exists(OUT):
        raise SystemExit('PDF が出来ていない')
    return log


def check_log(log_path):
    """pdflatex のログから、提出に響くものを拾う。"""
    problems, warnings = [], []
    if not os.path.exists(log_path):
        return ['paper.log が無い'], []
    with open(log_path, encoding='utf-8', errors='replace') as fh:
        log = fh.read()

    for m in re.finditer(r'Overfull \\hbox \(([\d.]+)pt too wide\)', log):
        pt = float(m.group(1))
        (problems if pt > OVERFULL_SLACK_PT else warnings).append(
            f'Overfull \\hbox {pt:.1f}pt（版面外＝透かしに当たる）')

    if re.search(r'(Reference|Citation)[^\n]*undefined', log):
        for m in re.finditer(r"((?:Reference|Citation) `[^']+' [^\n]*undefined)", log):
            problems.append(m.group(1).strip())

    for m in re.finditer(r'File `([^\']+)\' not found', log):
        problems.append(f'図/ファイルが見つからない: {m.group(1)}')
    if 'LaTeX Warning: There were missing' in log:
        problems.append('参照されているファイルが欠けている（ログ参照）')

    for m in re.finditer(r'Missing character: There is no (\S+)', log):
        warnings.append(f'フォントに無い文字: {m.group(1)}')

    return problems, warnings


def verify(log_path):
    import fitz

    doc = fitz.open(OUT)
    size = os.path.getsize(OUT)
    problems, warnings = check_log(log_path)

    print(f'{os.path.relpath(OUT, ROOT)}  {doc.page_count} pages  {size / 1024:.0f} KB')

    if doc.page_count > MAX_PAGES:
        problems.append(f'{doc.page_count} 枚（parallel talk は {MAX_PAGES} 枚以内）')
    if size > MAX_BYTES:
        problems.append(f'{size / 1024 / 1024:.2f} MB（{MAX_BYTES / 1024 / 1024:.0f} MB 以内に）')

    for i, page in enumerate(doc, 1):
        r = page.rect
        if (abs(r.width - A4_PT[0]) > A4_SLACK) or (abs(r.height - A4_PT[1]) > A4_SLACK):
            problems.append(f'p.{i}: A4 でない（{r.width / MM:.0f}x{r.height / MM:.0f} mm）')
        for f in page.get_fonts(full=True):
            # (xref, ext, type, basefont, name, encoding, ...) — ext が空なら未埋め込み
            if not f[1]:
                problems.append(f'p.{i}: フォント未埋め込み {f[3]}')
        n_img = len(page.get_images())
        fonts = sorted({f[3].split('+')[-1] for f in page.get_fonts(full=True)})
        print(f'  p.{i}: {r.width / MM:.0f}x{r.height / MM:.0f} mm  images={n_img}  '
              f'fonts={", ".join(fonts) or "-"}')

    if '--png' in sys.argv:
        # 前回のほうがページ数が多かったときに、余った preview-pN.png が残らないように
        for old in os.listdir(HERE):
            if re.fullmatch(r'preview-p\d+\.png', old):
                os.remove(os.path.join(HERE, old))
        for i, page in enumerate(doc, 1):
            pix = page.get_pixmap(matrix=fitz.Matrix(150 / 72, 150 / 72), alpha=False)
            out = os.path.join(HERE, f'preview-p{i}.png')
            pix.save(out)
            print(f'  -> {os.path.basename(out)}')

    doc.close()

    if warnings:
        print('\n警告（提出は止めない）:')
        for w in sorted(set(warnings)):
            print('  - ' + w)

    if problems:
        print('\nNG:')
        for p in problems:
            print('  - ' + p)
        raise SystemExit(1)
    print('\nOK — 提出できる形式です。')


if __name__ == '__main__':
    prepare_figs()
    verify(render())
