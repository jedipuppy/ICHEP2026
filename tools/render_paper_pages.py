#!/usr/bin/env python3
"""
render_paper_pages.py — bake the two student papers into slide artwork.

    assets/misc/A compact two-dimensional radiation detector ….pdf   (NIM-A)
        p.1 -> assets/img/paper-sakura-p1.webp    top sheet — the cover
        p.2 -> assets/img/paper-sakura-p2.webp    Fig. 1/2 · also the zoom alternate
        p.4 -> assets/img/paper-sakura-p3.webp    Fig. 4/5 — CERN T10 setup, waveforms
        p.6 -> assets/img/paper-sakura-p4.webp    Fig. 8/9 — residuals, hit maps
    assets/misc/Using_Consumer_Cameras_… -rev2.pdf                   (Phys. Educ.)
        p.1 -> assets/img/paper-camera-p1.webp    top sheet — the cover
        p.5 -> assets/img/paper-camera-p2.webp    Fig. 4/5/6 · also the zoom alternate
        p.3 -> assets/img/paper-camera-p3.webp    Fig. 1/2 — the light-tight rig
        p.8 -> assets/img/paper-camera-p4.webp    Fig. 9 — intensity profiles

#papers spreads each paper into four overlapping sheets, so all four are real
pages and the three behind the cover are picked for their FIGURES: what shows
through the fan is a strip about a fifth of a page wide, and a strip of a plot
is recognisable where a strip of body text is just grey. p2 doubles as the
lightbox alternate (data-zoom-alt), so the page you can half-see on the slide is
the page you get when you click.

REDACTION. The camera paper is the accepted manuscript on IOP's template, and
the template's own fields are still unfilled — "Journal vv (yyyy) aaaaaa" across
the top of every page, "RECEIVED dd Month yyyy" down the left margin of page 1.
Those are invisible on the slide and embarrassing in the lightbox, so they are
painted out before rasterising. The NIM-A paper is the published version and
needs none of this.

ONE SHEET SHAPE. The two publishers use different page sizes — Elsevier's is
595x794 pt (1:1.333), IOP's is A4 (1:1.414) — and `.sheets` in style.css is one
fixed frame, so `object-fit: cover` would quietly shave the edges off the wider
one. Each render is therefore padded with white to A4 before it is written: the
sheets end up the same shape as each other and as the frame, and no page loses
a millimetre of its margin. Re-run only when a paper is replaced (e.g. when the
Physics Education version of record arrives).

    pip install pymupdf pillow
    python tools/render_paper_pages.py
"""

import io
import os

DPI = 150                # 595x842 pt A4 -> 1240x1754 px
QUALITY = 82
SHEET = 1.4142           # A4 portrait; must match `.sheets` aspect-ratio in style.css

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MISC = os.path.join(ROOT, 'assets', 'misc')
IMG = os.path.join(ROOT, 'assets', 'img')

# (pdf, page number 1-based, output stem, redact?)
# The stem numbers the sheet's place in the fan, front to back — NOT the page
# it came from. The CSS only cares about the order.
SAKURA = 'A compact two-dimensional radiation detector for educational applications.pdf'
CAMERA = 'Using_Consumer_Cameras_to_Observe_Scintillation_Light_from_Radiation-rev2.pdf'
JOBS = [
    (SAKURA, 1, 'paper-sakura-p1', False),
    (SAKURA, 2, 'paper-sakura-p2', False),
    (SAKURA, 4, 'paper-sakura-p3', False),
    (SAKURA, 6, 'paper-sakura-p4', False),
    (CAMERA, 1, 'paper-camera-p1', True),
    (CAMERA, 5, 'paper-camera-p2', True),
    (CAMERA, 3, 'paper-camera-p3', True),
    (CAMERA, 8, 'paper-camera-p4', True),
]

# Unfilled IOP template fields, in PDF points on a 595x842 page. The running
# header sits above the title on every page; the received/revised block is in
# the left margin of page 1 only, and painting that band on later pages costs
# nothing because the margin is empty there anyway.
BLANKS = [
    (0, 0, 595, 95),        # IOP Publishing / Journal vv (yyyy) aaaaaa / Author et al
    (40, 100, 120, 152),    # RECEIVED dd Month yyyy / REVISED dd Month yyyy
]


def main():
    try:
        import fitz                                          # noqa: F401
        from PIL import Image                                # noqa: F401
    except ImportError:
        raise SystemExit('needs pymupdf + pillow:  pip install pymupdf pillow')
    import fitz
    from PIL import Image

    zoom = DPI / 72.0
    for name, pageno, stem, redact in JOBS:
        src = os.path.join(MISC, name)
        if not os.path.exists(src):
            raise SystemExit(f'missing {src}')

        doc = fitz.open(src)
        if pageno > doc.page_count:
            raise SystemExit(f'{name}: no page {pageno} (has {doc.page_count})')
        page = doc[pageno - 1]

        if redact:
            for rect in BLANKS:
                page.add_redact_annot(fitz.Rect(*rect), fill=(1, 1, 1))
            # images=NONE: the figure pages carry photographs, and the default
            # would wipe any picture merely touching a redaction rectangle
            page.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE)

        pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
        im = Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB')

        # pad to A4, centred, so a short page gains margin instead of losing text
        raw = im.size
        w = max(im.width, round(im.height / SHEET))
        h = max(im.height, round(im.width * SHEET))
        if (w, h) != im.size:
            sheet = Image.new('RGB', (w, h), (255, 255, 255))
            sheet.paste(im, ((w - im.width) // 2, (h - im.height) // 2))
            im = sheet

        out = os.path.join(IMG, stem + '.webp')
        im.save(out, 'WEBP', quality=QUALITY, method=6)
        doc.close()
        print(f'{stem:22s} p.{pageno}  {raw[0]}x{raw[1]} -> {im.width}x{im.height}  '
              f'{os.path.getsize(out) / 1024:.0f} KB'
              f'{"  (redacted)" if redact else ""}')


if __name__ == '__main__':
    main()
