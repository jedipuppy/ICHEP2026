#!/usr/bin/env python3
"""make_detector_figure.py — build the labelled detector figure for the paper.

    assets/img/cosmic-ray-detector-v2.png   the slide CG (RGBA, 2255x1200)
        -> assets/img/detector-labelled.svg  CG + leader lines + captions

`proceedings/build_pdf.py` picks the SVG up from its VECTOR list and turns it
into `fig/detector-labelled.pdf` with Chromium, so the leaders and the type
stay vector; only the CG itself is a raster.

Units
    The viewBox is in tenths of a millimetre, so a unit is 0.1 mm **provided
    paper.tex includes the figure at exactly ART_H_MM**. Keep the two in step:
    changing the height in the .tex without changing it here silently rescales
    every caption. At height=35mm the captions come out at 7pt.

Anchors
    Fractions of the *cropped* CG (its alpha bounding box), in per cent, so
    they survive a re-export at a different resolution. They were read off a
    colour segmentation of the render rather than by eye — see the region
    classes in the git history of this file's sibling tools. Each one sits at
    the most interior point of its part, so a leader lands well inside it.

The microcontroller is the one part the render does not show: it mounts on the
underside of the main board and this camera looks down at the top. Its leader
is dashed and stops at the board's front edge, and the caption says so.
"""

import base64
import io
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, 'assets', 'img', 'cosmic-ray-detector-v2.png')
OUT = os.path.join(ROOT, 'assets', 'img', 'detector-labelled.svg')

ART_H_MM = 35.0                 # must match \includegraphics[height=..] in paper.tex
COL_L, COL_R = 220, 220         # caption columns, 0.1 mm units
PAD = 8                         # gap between a caption and the start of its leader
FONT_PT = 7.0
LINE = 30                       # caption line spacing
RASTER_W = 700                  # embedded CG width in px -> ~365 dpi at print size

PT = 25.4 / 72 * 10             # 1 pt in 0.1 mm units
FONT = FONT_PT * PT

# (side, lines, caption centre y, (anchor x%, anchor y%), dashed)
# Order top-to-bottom on each side must match the anchor order top-to-bottom,
# otherwise two leaders on the same side cross.
LABELS = [
    ('L', ['SiPM'],                              120, (51.5, 42.0), False),
    ('L', ['Coincidence', 'ports (×4)'],    185, (7.4, 50.6),  False),
    ('L', ['ESP32 + microSD', '(underside)'],    285, (38.0, 80.0), True),
    ('R', ['Plastic', 'scintillator'],            62, (73.0, 25.4), False),
    ('R', ['Photosensor', 'board'],              142, (63.0, 32.0), False),
    ('R', ['OLED counter'],                      215, (77.8, 61.4), False),
]


def art_raster():
    """-> (data URI, aspect ratio) for the CG, cropped to its own extent."""
    im = Image.open(SRC).convert('RGBA')
    im = im.crop(im.getchannel('A').getbbox())
    flat = Image.new('RGBA', im.size, (255, 255, 255, 255))
    flat.alpha_composite(im)
    im = flat.convert('RGB')
    aspect = im.width / im.height
    im = im.resize((RASTER_W, round(RASTER_W / aspect)), Image.LANCZOS)

    # Flat CAD shading compresses far better as PNG than as JPEG, and PNG
    # keeps the part edges crisp. Check rather than assume — the render has
    # enough gradient on the large faces that it is not a foregone conclusion.
    best = None
    for fmt, kw in (('PNG', {'optimize': True}), ('JPEG', {'quality': 90, 'optimize': True})):
        buf = io.BytesIO()
        im.save(buf, fmt, **kw)
        if best is None or buf.tell() < best[1]:
            best = (fmt, buf.tell(), buf.getvalue())
    fmt, size, blob = best
    mime = 'image/png' if fmt == 'PNG' else 'image/jpeg'
    print(f'  CG {im.width}x{im.height} as {fmt}  {size / 1024:.0f} KB')
    return f'data:{mime};base64,' + base64.b64encode(blob).decode('ascii'), aspect


def build():
    uri, aspect = art_raster()
    art_h = round(ART_H_MM * 10)
    art_w = round(art_h * aspect)
    art_x = COL_L
    W, H = COL_L + art_w + COL_R, art_h

    def anchor(px, py):
        return art_x + art_w * px / 100, art_h * py / 100

    o = []
    o.append('<?xml version="1.0" encoding="UTF-8"?>')
    o.append(f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
             f'viewBox="0 0 {W} {H}">')
    o.append('  <style>')
    o.append(f'    text {{ font-family: "Times New Roman", Times, serif; font-size: {FONT:.2f}px; '
             'fill: #111; }')
    o.append('    .ldr { stroke: #111; stroke-width: 2.2; fill: none; }')
    o.append('    .ldr.hid { stroke-dasharray: 9 6; }')
    o.append('    .dot { fill: #111; }')
    o.append('    .ring { fill: none; stroke: #111; stroke-width: 2.2; }')
    o.append('  </style>')
    o.append(f'  <rect width="{W}" height="{H}" fill="#fff"/>')
    o.append(f'  <image x="{art_x}" y="0" width="{art_w}" height="{art_h}" '
             f'preserveAspectRatio="none" xlink:href="{uri}"/>')

    for side, lines, ty, (px, py), hidden in LABELS:
        ax, ay = anchor(px, py)
        if side == 'L':
            tx, lx, tanch = COL_L - COL_L * 0.06 - PAD, COL_L - COL_L * 0.06, 'end'
        else:
            tx, lx, tanch = art_x + art_w + COL_R * 0.06 + PAD, art_x + art_w + COL_R * 0.06, 'start'

        o.append(f'  <path class="ldr{" hid" if hidden else ""}" '
                 f'd="M {lx:.1f} {ty:.1f} L {ax:.1f} {ay:.1f}"/>')
        if hidden:
            o.append(f'  <circle class="ring" cx="{ax:.1f}" cy="{ay:.1f}" r="4.5"/>')
        else:
            o.append(f'  <circle class="dot" cx="{ax:.1f}" cy="{ay:.1f}" r="4.5"/>')

        # Centre the block on ty. The 0.34em nudge puts the visual middle of a
        # cap-height line on the baseline maths, which "middle" alone does not.
        y0 = ty - (len(lines) - 1) * LINE / 2 + FONT * 0.34
        for i, s in enumerate(lines):
            o.append(f'  <text x="{tx:.1f}" y="{y0 + i * LINE:.1f}" '
                     f'text-anchor="{tanch}">{s}</text>')

    o.append('</svg>')
    svg = '\n'.join(o) + '\n'
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write(svg)
    print(f'  {os.path.relpath(OUT, ROOT)}  {W}x{H} units '
          f'({W / 10:.1f}x{H / 10:.1f} mm at height={ART_H_MM:g}mm)  {len(svg) / 1024:.0f} KB')


if __name__ == '__main__':
    build()
