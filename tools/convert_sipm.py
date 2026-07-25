#!/usr/bin/env python3
"""
convert_sipm.py — bake the SiPM STEP into a placed, coloured binary STL.

    assets/img/MICROFC-60035-SMT-TR1.STEP   onsemi MicroFC-60035-SMT, in metres
        -> assets/img/sipm-placed.stl       mm, in the main model's coordinates

The detector's own CAD export has only a flat 6.3 x 6.3 mm gold land pattern at
the centre of the sensor board — the SiPM package itself was never modelled.
This puts the real part there.

Run once. build_detector.py consumes the STL, so the everyday build needs no
STEP reader (cascadio pulls in OpenCascade and takes seconds to parse).

    pip install cascadio        # only needed to re-run this
    python tools/convert_sipm.py
"""

import os
import struct
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
STEP = os.path.join(ROOT, 'assets', 'img', 'MICROFC-60035-SMT-TR1.STEP')
OUT = os.path.join(ROOT, 'assets', 'img', 'sipm-placed.stl')

# Where the part sits, measured off the land pattern in the detector's own STL:
# component "1036@-34.50,-446.70,31.50", a 6.3 x 6.3 x 0.04 mm gold pad whose
# plane is the top face of the sensor board.
PAD_X, PAD_Y, PAD_Z = -34.50, -446.70, 31.51

PACKAGE = '#2b2f36'      # dark ceramic body
WINDOW = '#42587a'       # silicon entrance window, reads blue-grey under light
WINDOW_HALF = 3.1        # |x|,|z| within this on the top face is the window


def color_attr(hexrgb):
    """'#rrggbb' -> Magics 5-bit-per-channel STL attribute (see build_detector)."""
    r, g, b = (int(hexrgb[i:i + 2], 16) for i in (1, 3, 5))
    return (round(r * 31 / 255)
            | (round(g * 31 / 255) << 5)
            | (round(b * 31 / 255) << 10))


def main():
    try:
        import trimesh                                    # noqa: F401
        import cascadio                                   # noqa: F401
    except ImportError:
        raise SystemExit('needs trimesh + cascadio:  pip install cascadio')
    import trimesh

    if not os.path.exists(STEP):
        raise SystemExit(f'missing {STEP}')
    scene = trimesh.load(STEP)
    mesh = scene.to_geometry() if hasattr(scene, 'to_geometry') else scene
    v = np.asarray(mesh.triangles, np.float64) * 1000.0   # metres -> mm
    print(f'loaded        {len(v)} triangles, '
          f'extents {np.round(np.ptp(v.reshape(-1, 3), axis=0), 3)} mm')

    # Classify BEFORE moving: in the STEP the part is centred on X/Z with Y as
    # its thickness, so the entrance window is the +Y-facing geometry at the top
    # inside a 6.2 mm square.
    top = v[:, :, 1].max()
    n = np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    is_window = ((v[:, :, 1].min(1) >= top - 0.02) & (n[:, 1] > 0.9)
                 & (np.abs(v[:, :, 0]).max(1) <= WINDOW_HALF)
                 & (np.abs(v[:, :, 2]).max(1) <= WINDOW_HALF))
    print(f'window faces  {is_window.sum()} of {len(v)}')

    # STEP (x, y, z) -> model (x, -z, y). A bare axis swap would mirror the part
    # and invert every winding; negating one axis keeps it a proper rotation.
    out = np.empty_like(v)
    out[..., 0] = v[..., 0] + PAD_X
    out[..., 1] = -v[..., 2] + PAD_Y
    out[..., 2] = v[..., 1] + PAD_Z
    lo, hi = out.reshape(-1, 3).min(0), out.reshape(-1, 3).max(0)
    print(f'placed        x {lo[0]:.2f}..{hi[0]:.2f}  y {lo[1]:.2f}..{hi[1]:.2f}'
          f'  z {lo[2]:.2f}..{hi[2]:.2f}')

    attr = np.where(is_window, color_attr(WINDOW), color_attr(PACKAGE)).astype('<u2')
    nrm = np.cross(out[:, 1] - out[:, 0], out[:, 2] - out[:, 0])
    nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-12)

    with open(OUT, 'wb') as fh:
        fh.write(b'SiPM MicroFC-60035-SMT placed by tools/convert_sipm.py'.ljust(80))
        fh.write(struct.pack('<I', len(out)))
        for i in range(len(out)):
            fh.write(nrm[i].astype('<f4').tobytes())
            fh.write(out[i].astype('<f4').tobytes())
            fh.write(struct.pack('<H', int(attr[i])))
    print(f'wrote         {os.path.relpath(OUT, ROOT)} '
          f'({os.path.getsize(OUT):,} B)')


if __name__ == '__main__':
    main()
