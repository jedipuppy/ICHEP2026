#!/usr/bin/env python3
"""build_slides_pdf.py — デッキを 1 枚 1 ページの PDF に焼く。

    pip install playwright pymupdf pillow && playwright install chromium

    python tools/build_slides_pdf.py                          # ICHEP 版
    python tools/build_slides_pdf.py argentina/index.html      # ネウケン版（英）
    python tools/build_slides_pdf.py argentina/index.html --lang es
    python tools/build_slides_pdf.py --png                     # 可逆（重い）

**スクリーンショットを貼った PDF であって、テキスト PDF ではない。** デッキは
WebGL の 3D（`exploded.js`）・canvas の粒子・手書き SVG アニメで出来ていて、
Chromium の印刷経路はそれらを再現しない。実際に描画させた画面をそのまま
撮るのが、見えているものと一致する唯一の方法。文字を選択したい用途には向かない。

`?static` を付けて開く（README の「配布・印刷用」スイッチ）。これで:
  - `.rv` の出現アニメが全セクション分いきなり `on` になる（main.js の reduced 経路）
  - 同時に `CHARTS.onEnter()` が全セクションに対して走り、図が描かれる
  - 3D・粒子・信号チェーンが最終フレームで止まる
`#storm` だけは → キーで送る 2 段のフラグメントを持つので、明示的に進めてから撮る。
"""

import argparse
import io
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DIST = os.path.join(ROOT, 'dist')

VIEWPORT = (1600, 900)        # 16:9。スライドは 100vh なので 1 画面 = 1 枚
SCALE = 2                     # 3200x1800 で撮る
PT = (960, 540)               # PDF のページ寸法 (pt) = 13.33in x 7.5in、16:9
JPEG_QUALITY = 90


def shoot(deck, lang, use_png):
    """デッキを開いて、スライドごとに 1 枚ずつ撮る。"""
    from playwright.sync_api import sync_playwright

    src = os.path.join(ROOT, deck.replace('/', os.sep))
    if not os.path.exists(src):
        raise SystemExit(f'デッキが無い: {src}')

    query = '?static' + (f'&lang={lang}' if lang else '')
    url = 'file:///' + src.replace('\\', '/') + query

    shots, errors = [], []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={'width': VIEWPORT[0], 'height': VIEWPORT[1]},
                                device_scale_factor=SCALE)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        page.on('console', lambda m: errors.append('console: ' + m.text)
                if m.type == 'error' else None)

        page.goto(url, wait_until='load')
        page.wait_for_timeout(3000)          # WebGL と SVG の描き切りを待つ

        # src を持っているのに読めていないものだけを見る。ライトボックスの
        # <img> は閉じている間 src を持たないので、これを弾かないと毎回落ちる。
        missing = page.evaluate(
            "Array.from(document.images)"
            ".filter(i => i.getAttribute('src'))"
            ".filter(i => !i.complete || i.naturalWidth === 0)"
            ".map(i => i.getAttribute('src'))")
        if missing:
            browser.close()
            raise SystemExit('画像が読めていない: ' + ', '.join(missing[:8]))

        ids = page.eval_on_selector_all(
            '.slide, .slide-footer', 'els => els.map(e => e.id || "")')
        print(f'{deck}{query}  {len(ids)} slides')

        for i, sid in enumerate(ids):
            page.evaluate(
                """(i) => {
                    const els = document.querySelectorAll('.slide, .slide-footer');
                    els[i].scrollIntoView({behavior: 'instant', block: 'start'});
                }""", i)
            page.wait_for_timeout(500)

            # #storm は → で送る 2 段のフラグメントを持つ。静止モードでも
            # 6s/12s のタイマー待ちになるので、こちらから最後まで進める。
            if sid == 'storm':
                page.evaluate("""() => {
                    if (!window.CHARTS || !window.CHARTS.stormAdvance) return;
                    for (let k = 0; k < 4 && window.CHARTS.stormAdvance(); k++) {}
                }""")
                page.wait_for_timeout(900)

            shots.append(page.screenshot(type='png'))
            print(f'  {i + 1:>2}. {sid or "(footer)"}')

        browser.close()

    if errors:
        print('\n※ ページ内エラー（撮影は続行した）:')
        for e in sorted(set(errors))[:8]:
            print('   - ' + e[:160])
    return shots, errors


def build_pdf(shots, out, use_png):
    """撮った画像を 1 枚 1 ページで綴じる。"""
    import fitz
    from PIL import Image

    doc = fitz.open()
    rect = fitz.Rect(0, 0, PT[0], PT[1])
    for raw in shots:
        if use_png:
            data = raw
        else:
            # PNG のままだと写真スライドが膨らむ。刷り上がりに要らない可逆性を
            # 捨てて JPEG に焼き直す（3200x1800 なら q90 で十分にもつ）。
            im = Image.open(io.BytesIO(raw)).convert('RGB')
            buf = io.BytesIO()
            im.save(buf, 'JPEG', quality=JPEG_QUALITY, optimize=True)
            data = buf.getvalue()
        page = doc.new_page(width=PT[0], height=PT[1])
        page.insert_image(rect, stream=data)

    os.makedirs(os.path.dirname(out), exist_ok=True)
    doc.save(out, deflate=True, garbage=4)
    doc.close()


def verify(out, n_slides):
    """焼いたあと PDF 自身を読み直して確かめる。"""
    import fitz

    doc = fitz.open(out)
    size = os.path.getsize(out)
    problems = []

    print(f'\n{os.path.relpath(out, ROOT)}  {doc.page_count} pages  '
          f'{size / 1024 / 1024:.1f} MB')

    if doc.page_count != n_slides:
        problems.append(f'{doc.page_count} ページ（スライドは {n_slides} 枚）')

    for i, page in enumerate(doc, 1):
        r = page.rect
        if abs(r.width - PT[0]) > 1 or abs(r.height - PT[1]) > 1:
            problems.append(f'p.{i}: 寸法が違う {r.width:.0f}x{r.height:.0f}')
        if not page.get_images():
            problems.append(f'p.{i}: 画像が載っていない')
            continue
        # 真っ白/真っ黒なページを弾く（撮影に失敗したページの検出）
        pix = page.get_pixmap(matrix=fitz.Matrix(0.25, 0.25), alpha=False)
        px = pix.samples
        lo, hi = min(px), max(px)
        if hi - lo < 12:
            problems.append(f'p.{i}: ほぼ単色（撮影に失敗している可能性）')

    doc.close()

    if problems:
        print('\nNG:')
        for p in problems:
            print('  - ' + p)
        return False
    print('OK — 全ページに絵が載っていて、寸法もそろっています。')
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('deck', nargs='?', default='index.html',
                    help='リポジトリ相対のデッキ（既定: index.html）')
    ap.add_argument('--lang', default=None, help='?lang= に渡す値（例: es, ja）')
    ap.add_argument('--png', action='store_true',
                    help='可逆で綴じる（既定は JPEG q90）')
    ap.add_argument('-o', '--out', default=None, help='出力先')
    a = ap.parse_args()

    stem = a.deck.replace('/', '-').replace('\\', '-').replace('.html', '')
    if stem == 'index':
        stem = 'ichep2026'
    if a.lang:
        stem += '-' + a.lang
    out = a.out or os.path.join(DIST, f'{stem}-slides.pdf')

    shots, _ = shoot(a.deck, a.lang, a.png)
    build_pdf(shots, out, a.png)
    sys.exit(0 if verify(out, len(shots)) else 1)


if __name__ == '__main__':
    main()
