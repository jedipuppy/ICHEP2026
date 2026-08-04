#!/usr/bin/env python3
"""
render_research_figs.py — cut the figures out of the research papers for the
Neuquén research deck (argentina-research/).

    argentina-research/assets/research/*.pdf  ->  argentina-research/assets/img/fig-*.webp

Same job as tools/render_paper_pages.py, different shape. That one bakes WHOLE
PAGES, because #papers shows a fan of overlapping sheets and what matters is
that each sheet is a real page. Here the deck shows ONE FIGURE at a time, big,
as the substance of the slide — so the crop has to be tight, and a page render
with two columns of body text around it would be useless on a projector.

WHY THE RECTANGLES ARE NOT TYPED IN. Hard-coded crop boxes rot the moment a
publisher reflows a page, and they are miserable to re-derive by hand. Instead
each job names a paper and a FIGURE LABEL; the script finds that figure's
caption in the text, then takes the union of every vector drawing and raster
image that sits directly above the caption inside the same column, and stops at
the first vertical gap wider than GAP_PT (which is what separates one figure
from the body text or the figure above it). Move a figure to another page and
this still finds it.

The .pdf sources are NOT in Git — argentina-research/.gitignore excludes
assets/research/ because they are publisher versions of record (APS, AIP,
Elsevier) in a public repo, and because forest2025-application-lite.pdf is a
grant application carrying career, budget and conflict-of-interest detail. The
derived fig-*.webp ARE tracked, exactly as assets/img/paper-*.webp are. Keep the
PDFs safe separately; without them this script cannot run, but the deck still
renders from the webp files.

FOREST'S FIGURES ARE IN JAPANESE. 図1 and 図4 are relabelled for the talk —
see argentina-research/README.md. The crops here are the raw source; the
English/Spanish versions are separate files.

    pip install pymupdf pillow
    python tools/render_research_figs.py            # all jobs
    python tools/render_research_figs.py --list     # show what was found, write nothing

Re-run only when a paper is replaced.
"""

import argparse
import io
import os
import re

DPI = 200                # figures are read on a projector and zoomed in a lightbox
QUALITY = 86
PAD_PT = 6               # breathing room around the found bounding box, in points
GAP_PT = 26              # a vertical gap this big ends a cluster of graphics
EXPAND_PT = 40           # how far past the cluster to reach for stray panels
MIN_AREA = 12.0          # ignore hairline rules and stray glyph boxes
TRIM_TOL = 12            # a pixel this far off the page white counts as content

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DECK = os.path.join(ROOT, 'argentina-research')
SRC = os.path.join(DECK, 'assets', 'research')
IMG = os.path.join(DECK, 'assets', 'img')

# (pdf, figure label, output stem, note[, clip])
# The label is matched against the start of the caption block, case-insensitively
# and ignoring the punctuation publishers disagree about ("FIG. 1." / "Figure 1:").
#
# `clip` overrides the search with an explicit rectangle in PDF points. Three
# figures need it, all for the same reason: the search finds figures by their
# GRAPHICS, and these three carry a band of pure TEXT — rotated axis titles,
# Japanese callouts — outside the drawn area, which is invisible to
# get_drawings()/get_image_info() and so gets cropped off. Widening the search
# until it caught them would have swallowed body text elsewhere. These PDFs are
# frozen versions of record, so a fixed rectangle is safe here in a way it would
# not be for a preprint that may be recompiled.
JOBS = [
    # ---- #antihydrogen — ASACUSA cusp trap, PRL 105 243401 (2010) ----
    ('prl-cusp.pdf', 'FIG. 1', 'fig-antihydrogen-setup',
     'p̄ + e⁺ -> cusp trap -> microwave cavity -> sextupole -> detector, in one line'),
    ('prl-cusp.pdf', 'FIG. 4', 'fig-antihydrogen-evidence',
     'time spectra with and without positrons: the peak only exists with them'),

    # ---- #muonium — MuSEUM Rabi-oscillation, PRA 104 L020801 (2021) ----
    ('PhysRevA.104.L020801.pdf', 'FIG. 2', 'fig-muonium-method',
     'the whole argument: conventional bell curve (a) vs the Rabi V (b)',
     (306, 78, 566, 598)),      # 3 stacked panels + rotated axis titles
    ('PhysRevA.104.L020801.pdf', 'FIG. 5', 'fig-muonium-result',
     'the V fit that gives nu_HFS'),

    # ---- #francium — beam profile monitor, NIM-A 1017 165803 (2021) ----
    ('nima-beammonitor.pdf', 'Fig. 4', 'fig-francium-sequence',
     'A cleared / B beam on, buried in gold / C Fr emerges / D beam off, only Fr'),
    ('nima-beammonitor.pdf', 'Fig. 1', 'fig-francium-beamline',
     'the CYRIC low-energy Fr+ beam line'),

    # ---- #neutron — n -> n' search at the PSI UCN source, arXiv:2602.23487 ----
    ('prl-mirror-neutron.pdf', 'Figure 1', 'fig-neutron-setup',
     'CAD cut through the UCN apparatus, parts (1)-(9)'),
    ('prl-mirror-neutron.pdf', 'Figure 2', 'fig-neutron-cycle',
     'one storage cycle: fill 48 s, monitor 9 s, store 180 s, count 95 s'),
    ('prl-mirror-neutron.pdf', 'Figure 4', 'fig-neutron-exclusion',
     'the claimed anomaly regions against this work’s limit'),

    # ---- #satellite — INSPIRE / ComptonUNet, ApJ 999 231 (2026) ----
    ('apl-grb-comptonnet.pdf', 'Figure 1', 'fig-satellite-ccbox',
     'the CC-Box as built, both photon paths labelled'),
    ('apl-grb-comptonnet.pdf', 'Figure 4', 'fig-satellite-skymaps',
     'all-sky maps, five models x five burst durations'),
    # method beat, from the companion paper APL 124 253702 (2024)
    ('apl-comptonnet.pdf', 'FIG. 1', 'fig-satellite-pipeline',
     'conventional pipeline vs direct: the "event selection" box disappears'),
    ('apl-comptonnet.pdf', 'FIG. 6', 'fig-satellite-events',
     '2 events vs 100 events, six reconstruction methods'),

    # ---- #therapy — proton range verification, APL 124 213701 (2024) ----
    ('apl-proton-therapy.pdf', 'FIG. 1', 'fig-therapy-corset',
     'the detector corset strapped to the torso phantom'),
    ('apl-proton-therapy.pdf', 'FIG. 3', 'fig-therapy-range',
     'estimated dose range drawn on the phantom CT, R80 marked',
     (48, 318, 394, 707)),      # caption sits beside it, body text directly above
    # second medical example, APL 126 103702 (2025), Featured + Scilight
    ('apl-koshikawa.pdf', 'FIG. 1', 'fig-therapy-activation',
     'activation imaging: the label IS the drug carrier'),
    ('apl-koshikawa.pdf', 'FIG. 3', 'fig-therapy-mice',
     'activity heat maps over photographs of the mice, days 0/3/4'),

    # ---- #muography — JST FOREST 2026-32 (Japanese labels; see README) ----
    ('forest2025-application-lite.pdf', '図1', 'fig-muography-scene',
     'city block in section: cosmic rays, the drone in the sewer, voids, strata'),
    ('forest2025-application-lite.pdf', '図4', 'fig-muography-readout',
     '1681 scintillator pixels read out through four wires',
     (58, 26, 542, 166)),       # the ライトガイド / SiPM callouts are text, left of the art
    ('forest2025-application-lite.pdf', '図2', 'fig-muography-method',
     'arrival-angle distributions stacked into a 3-D density map'),
]


def norm(s):
    """Caption labels, with the punctuation publishers disagree about removed."""
    return re.sub(r'[.:\s]+', ' ', s).strip().lower()


def find_caption(page, label):
    want = norm(label)
    best = None
    for blk in page.get_text('blocks'):
        x0, y0, x1, y1, text = blk[0], blk[1], blk[2], blk[3], blk[4]
        head = norm(' '.join(text.split())[:24])
        if not head.startswith(want):
            continue
        # the label has to END there — "FIG. 1" must not match "FIG. 12"
        rest = head[len(want):].lstrip()
        if rest[:1].isdigit():
            continue
        # prefer the topmost match on the page
        if best is None or y0 < best[1]:
            best = (x0, y0, x1, y1)
    return best


def is_rule(page, r):
    """A publisher's decoration — the orange AIP header bar, a footer rule.

    Wide, flat, and never part of a figure. They have to be recognised because
    the crop is expanded generously and would otherwise catch one along an edge.

    The margin test is not decoration: FOREST's 図2 draws the soil strata as wide
    flat colour bands, which are indistinguishable from a rule by shape alone and
    were being cut out of the middle of the figure. Running heads and footers
    live in the top and bottom twelfth of the page; figures do not.
    """
    # 40 pt, not 20: AIP's orange masthead bar measures 31 pt tall. The margin
    # test below is what keeps that generous height from eating figure content.
    if not (r.width > page.rect.width * 0.6 and r.height < 40):
        return False
    edge = page.rect.height * 0.12
    return r.y1 < page.rect.y0 + edge or r.y0 > page.rect.y1 - edge


def graphics(page):
    import fitz

    boxes = [d['rect'] for d in page.get_drawings()
             if d['rect'].width * d['rect'].height >= MIN_AREA
             and not is_rule(page, d['rect'])]
    boxes += [fitz.Rect(i['bbox']) for i in page.get_image_info()]
    return boxes


def clamp_to_rules(page, rect):
    """Pull `rect` back inside any decoration rule it has run over."""
    mid = (rect.y0 + rect.y1) / 2
    for d in page.get_drawings():
        r = d['rect']
        if not is_rule(page, r):
            continue
        if r.y1 <= mid and r.y1 > rect.y0:          # rule above the figure
            rect.y0 = r.y1 + 2
        if r.y0 >= mid and r.y0 < rect.y1:          # rule below it
            rect.y1 = r.y0 - 2
    return rect


def figure_rect(page, cap):
    """The figure belonging to `cap`.

    Usually the figure is directly ABOVE its caption in the same column, so walk
    upwards from the caption accepting bands until a gap wider than GAP_PT ends
    the figure. But APL sets some wide figures with the caption BESIDE them in
    the right-hand column, and then nothing is above it at all — so fall back to
    the graphics level with the caption and to its left.
    """
    import fitz

    cx0, cy0, cx1, cy1 = cap
    # A caption spanning the page belongs to a full-width figure; a caption in
    # one column belongs to a figure in that column. Widen slightly either way —
    # panel labels and axis numbers often overhang the caption's own measure.
    col0, col1 = cx0 - 14, cx1 + 14
    boxes = graphics(page)

    def cluster(cands):
        """Grow outward from the biggest graphic, absorbing anything within GAP_PT.

        Seeding from the box nearest the caption looks natural and is wrong:
        publishers leave 2-pt artifacts sitting right on the caption's top edge,
        and a cluster seeded on one of those never reaches the actual figure.
        The largest graphic on the page is always part of the figure, so start
        there and iterate to a fixpoint.
        """
        box = max(cands, key=lambda r: r.width * r.height)
        taken, changed = set(), True
        while changed:
            changed = False
            for i, r in enumerate(cands):
                if i in taken:
                    continue
                if (r.x0 <= box.x1 + GAP_PT and r.x1 >= box.x0 - GAP_PT
                        and r.y0 <= box.y1 + GAP_PT and r.y1 >= box.y0 - GAP_PT):
                    box, changed = box | r, True
                    taken.add(i)
        return box

    above = [r for r in boxes
             if r.y1 <= cy0 + 2 and r.x1 > col0 and r.x0 < col1 and r.y1 > 0]
    beside = [r for r in boxes
              if r.x1 <= cx0 + 2 and r.y1 > cy0 - GAP_PT and r.y0 < cy1 + GAP_PT]

    cands = []
    if above:
        cands.append((cluster(above), True))
    if beside:
        cands.append((cluster(beside), False))
    if not cands:
        return None

    # Both readings can produce a rectangle — a stray rule above the caption
    # looks like a figure. The real figure is the bigger one by a long way.
    box, upward = max(cands, key=lambda c: c[0].width * c[0].height)

    # The cluster is a floor, not the answer: multi-panel figures put more than
    # GAP_PT of air between (a) and (b), so clustering alone lops panels off.
    # Reach EXPAND_PT further in every direction, then stop at things that are
    # definitely not the figure — the caption below, and the nearest text block
    # above within this column. Whatever slack is left is whitespace, and
    # trim_white() removes it from the render.
    if upward:
        ceil_pts = [b[3] for b in page.get_text('blocks')
                    if b[3] <= box.y0 + 2 and b[2] > col0 + 6 and b[0] < col1 - 6]
        ceiling = max(ceil_pts) if ceil_pts else page.rect.y0
        return fitz.Rect(max(box.x0 - EXPAND_PT, col0, page.rect.x0),
                         max(box.y0 - EXPAND_PT, ceiling + 3, page.rect.y0),
                         min(box.x1 + EXPAND_PT, col1, page.rect.x1),
                         min(box.y1 + PAD_PT, cy0 - 2))
    return fitz.Rect(max(box.x0 - EXPAND_PT, page.rect.x0),
                     max(box.y0 - EXPAND_PT, page.rect.y0),
                     min(box.x1 + PAD_PT, cx0 - 2),
                     min(box.y1 + EXPAND_PT, page.rect.y1))


def trim_white(im):
    """Drop uniform page-white margins from a rendered crop.

    The rectangles above are deliberately generous — better to include slack and
    remove it here than to shave a panel off a figure. Anything that is not
    within TRIM_TOL of the paper colour is content.
    """
    from PIL import Image, ImageChops

    bg = Image.new('RGB', im.size, im.getpixel((0, 0)))
    diff = ImageChops.difference(im, bg).convert('L').point(
        lambda v: 255 if v > TRIM_TOL else 0)
    box = diff.getbbox()
    if not box:
        return im
    m = round(DPI / 72.0 * 3)                       # keep ~3 pt of margin
    return im.crop((max(box[0] - m, 0), max(box[1] - m, 0),
                    min(box[2] + m, im.width), min(box[3] + m, im.height)))


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--list', action='store_true',
                    help='report what would be cut, write nothing')
    args = ap.parse_args()

    try:
        import fitz                                          # noqa: F401
        from PIL import Image                                # noqa: F401
    except ImportError:
        raise SystemExit('needs pymupdf + pillow:  pip install pymupdf pillow')
    import fitz
    from PIL import Image

    if not os.path.isdir(SRC):
        raise SystemExit(
            f'missing {SRC}\n'
            'The paper PDFs are deliberately not in Git (see '
            'argentina-research/.gitignore). Restore them from your own copy.')
    os.makedirs(IMG, exist_ok=True)

    zoom = DPI / 72.0
    failures = []
    for job in JOBS:
        name, label, stem, note = job[:4]
        override = job[4] if len(job) > 4 else None
        path = os.path.join(SRC, name)
        if not os.path.exists(path):
            failures.append(f'{stem}: missing {name}')
            continue

        doc = fitz.open(path)
        hit = None
        for pno in range(doc.page_count):
            cap = find_caption(doc[pno], label)
            if cap:
                hit = (pno, cap)
                break
        if not hit:
            failures.append(f'{stem}: no caption "{label}" in {name}')
            doc.close()
            continue

        pno, cap = hit
        page = doc[pno]
        rect = fitz.Rect(*override) if override else figure_rect(page, cap)
        if rect is not None:
            rect = clamp_to_rules(page, rect)
        if rect is None or rect.width < 40 or rect.height < 40:
            failures.append(f'{stem}: found "{label}" on p.{pno+1} but no graphics above it')
            doc.close()
            continue

        if args.list:
            print(f'{stem:28s} {name:34s} p.{pno+1:>2}  '
                  f'{rect.width:.0f}x{rect.height:.0f} pt  @({rect.x0:.0f},{rect.y0:.0f})')
            doc.close()
            continue

        pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=rect, alpha=False)
        im = trim_white(Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB'))
        out = os.path.join(IMG, stem + '.webp')
        im.save(out, 'WEBP', quality=QUALITY, method=6)
        doc.close()
        print(f'{stem:28s} p.{pno+1:>2}  {im.width}x{im.height} px  '
              f'{os.path.getsize(out) / 1024:>5.0f} KB   {note}')

    if failures:
        print('\n'.join(['', 'FAILED:'] + ['  ' + f for f in failures]))
        raise SystemExit(1)


if __name__ == '__main__':
    main()
