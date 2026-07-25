#!/usr/bin/env python3
"""
build_detector.py — turn the detector CAD export into a compact web asset.

    assets/img/cosmic-ray-detector-v2.stl   17.9 MB, 358,187 triangles
        -> assets/data/detector-mesh.js     base64 mesh + manifest, ~300 KB

The deck must work from file:// (fetch is CORS-blocked there), so the mesh
ships base64-encoded inside a classic script that assigns window.* — same
shape as assets/data/worldmap-path.js.

Modes
    --seed   print a COMPONENT_GROUP literal for tools/detector_groups.py.
             Run once; after that the table is hand-edited and frozen.
    --qc     render preview PNGs into tools/preview/ for visual checking of
             the group assignment. Uses a coarse mesh so it finishes quickly.
    (none)   full build.

Only numpy + scipy are required; matplotlib is needed for --qc.
"""

import argparse
import base64
import importlib.util
import os
import struct
import sys

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
STL = os.path.join(ROOT, 'assets', 'img', 'cosmic-ray-detector-v2.stl')
OUT = os.path.join(ROOT, 'assets', 'data', 'detector-mesh.js')
PREVIEW = os.path.join(HERE, 'preview')

# Sub-visible gold via/pad barrels: half the triangle budget, 1-2 px on screen.
CULL_COLOR = 0x031A

# Field order of every row in detector_groups.GROUPS.
ID, TKEY, COLOR, ALPHA, TRANSP, TWOSIDED, DIR, DIST, DELAY, SIDE, CELL = range(11)

# uint8 positions => 256 levels => 255 intervals across the model's longest axis.
QUANT_LEVELS = 255
# Clustering cells are exactly 2 quantization steps wide, so every cluster
# centre lands on an odd grid index and quantization adds no error at all.
# Getting this relation wrong makes the 63x63 mm PCB face shimmer.
CLUSTER_STEPS = 2


# ---------------------------------------------------------------- STL parsing

def decode_color(v):
    """Magics convention: R = bits 0-4, G = 5-9, B = 10-14.

    Verified against assets/img/cosmic-ray-detector-v2*.png: 0x51a0 is the
    blue OLED carrier and 0x008bff the blue trimmer. Read the other way round
    both come out orange, which matches nothing in the renders.
    """
    return (
        round((v & 31) * 255 / 31),
        round(((v >> 5) & 31) * 255 / 31),
        round(((v >> 10) & 31) * 255 / 31),
    )


def color_attr(hexrgb):
    """'#rrggbb' -> the raw 2-byte STL attribute. Inverse of decode_color().

    Worth having rather than writing the constant inline: the attribute is
    5 bits per channel, so the raw value looks nothing like the RGB hex and
    mixing the two up silently matches no component at all.
    """
    r, g, b = (int(hexrgb[i:i + 2], 16) for i in (1, 3, 5))
    return (round(r * 31 / 255)
            | (round(g * 31 / 255) << 5)
            | (round(b * 31 / 255) << 10))


def parse_stl(path):
    """-> (tri[n,3,3] float64 mm, attr[n] uint16)"""
    with open(path, 'rb') as fh:
        head = fh.read(84)
        n = struct.unpack('<I', head[80:84])[0]
        raw = np.frombuffer(fh.read(n * 50), dtype=np.uint8)
    if raw.size != n * 50:
        raise SystemExit(f'truncated STL: want {n * 50} bytes, got {raw.size}')
    rec = raw.reshape(n, 50)
    # .copy() is required — the slice is not contiguous and .view() would throw.
    # rec[:, 0:12] is the exporter's face normal; it is unreliable in this file
    # so we drop it and recompute from winding.
    tri = rec[:, 12:48].copy().view('<f4').reshape(n, 3, 3).astype(np.float64)
    attr = rec[:, 48:50].copy().view('<u2').ravel()
    return tri, attr


def split_components(tri):
    """Weld vertices at 1e-4 mm, then label connected shells. -> (comp[n], vid[n,3], verts)"""
    v = tri.reshape(-1, 3)
    key = np.round(v * 1e4).astype(np.int64)
    verts, inv = np.unique(key, axis=0, return_inverse=True)
    vid = inv.reshape(-1, 3)
    # Graph over vertices (178k nodes, ~1M edges) rather than over triangles —
    # same components, a fraction of the memory.
    a = np.concatenate([vid[:, 0], vid[:, 1], vid[:, 2]])
    b = np.concatenate([vid[:, 1], vid[:, 2], vid[:, 0]])
    g = coo_matrix((np.ones(a.size, np.int8), (a, b)), shape=(len(verts), len(verts)))
    _, vlabel = connected_components(g, directed=False)
    return vlabel[vid[:, 0]], vid, verts * 1e-4


def comp_key(ntri, centroid):
    """Content-addressed component id.

    Never key the frozen group table on a label index — it is only stable for
    one exact input and one scipy version, and a stale table fails silently.
    The four identical 4474-triangle jacks share a triangle count but differ
    in centroid, so they stay distinct.
    """
    return '%d@%.2f,%.2f,%.2f' % (ntri, centroid[0], centroid[1], centroid[2])


def component_stats(tri, attr, comp):
    """-> list of dicts, one per connected component, sorted by descending size."""
    out = []
    for label in np.unique(comp):
        m = comp == label
        pts = tri[m].reshape(-1, 3)
        lo, hi = pts.min(0), pts.max(0)
        cols, counts = np.unique(attr[m], return_counts=True)
        ctr = (lo + hi) / 2
        out.append({
            'mask': m,
            'ntri': int(m.sum()),
            'lo': lo, 'hi': hi, 'size': hi - lo, 'ctr': ctr,
            'centroid': pts.mean(0),
            'color': int(cols[counts.argmax()]),
            'key': comp_key(int(m.sum()), ctr),
        })
    out.sort(key=lambda c: -c['ntri'])
    keys = [c['key'] for c in out]
    if len(set(keys)) != len(keys):
        dup = {k for k in keys if keys.count(k) > 1}
        raise SystemExit(f'component key collision: {dup} — widen comp_key precision')
    return out


# ------------------------------------------------------------------- grouping

def seed_groups(comps):
    """First-draft component -> group assignment. Run once via --seed, then freeze.

    Position rules against the measured layout, in model space (Z-up, mm):

        main PCB  63x63 plate at z 18.5..20.1, spanning y -485.7..-422.7
        below it  the Arduino sub-assembly, z 2..12
        above it  through-hole parts z 20..24, sensor board z 30.8, scint z 36.5
        beyond the board's y edge (y > -422) stands the OLED
        at the board's x edge (x > -16) sit the four jacks
        the enclosure encloses the lot, bbox diagonal ~ 128

    Deliberately NOT single-linkage clustering on centroids: at any link
    distance loose enough to glue the Nano to its headers, this assembly is
    dense enough that everything joins one blob and the majority vote paints
    all 565 components the same colour. Position rules are cruder but they
    fail visibly, which is what a seeder should do.
    """
    # Order matters. The OLED test has to beat the height tests: its module,
    # flex cable and glass sit at z 33..41, which would otherwise read as
    # "above the sensor board" and land in scint.
    def rule(c):
        x, y, z = c['ctr']
        if np.linalg.norm(c['size']) > 90:      return 'case'    # only the shell is this big
        if c['color'] == color_attr('#003aef'): return 'scint'   # the one blue cuboid
        if y > -422 and x > -45:                return 'oled'    # past the board's y edge
        if z < 17 and x < -45:                  return 'nano'    # under//beside the board
        if x > -16:                             return 'jacks'   # the connector edge
        if z > 27:                              return 'sensor'  # the 40x40 board above
        if 15 < z <= 27:                        return 'pcb'     # board + what sits on it
        return 'hw'

    assign = {i: rule(c) for i, c in enumerate(comps)}

    # Identical instances — same triangle count and same bbox dims means one
    # part placed more than once, so they must never land in different groups.
    # Ties the 4 jacks and the 4 OLED header pins together for free.
    shape = {}
    for i, c in enumerate(comps):
        shape.setdefault((c['ntri'], tuple(np.round(c['size'], 2))), []).append(i)
    for members in shape.values():
        votes = [assign[i] for i in members]
        win = max(set(votes), key=votes.count)
        for i in members:
            assign[i] = win
    return assign


def load_group_table():
    path = os.path.join(HERE, 'detector_groups.py')
    if not os.path.exists(path):
        raise SystemExit('tools/detector_groups.py missing — run with --seed first')
    spec = importlib.util.spec_from_file_location('detector_groups', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.COMPONENT_GROUP, mod.GROUPS, getattr(mod, 'EXTRA_PARTS', [])


def check_table(comps, table):
    """Hard-fail on drift between the STL and the frozen table.

    Only key presence matters here — a key mapped to None is a component the
    table says to leave out on purpose, which is still a covered component.
    """
    have = {c['key'] for c in comps}
    missing = sorted(have - set(table))
    stale = sorted(set(table) - have)
    if missing:
        print(f'ERROR: {len(missing)} component(s) not in detector_groups.py:', file=sys.stderr)
        for k in missing[:12]:
            print('   ', k, file=sys.stderr)
        if len(missing) > 12:
            print(f'    ... and {len(missing) - 12} more', file=sys.stderr)
    if stale:
        print(f'ERROR: {len(stale)} table key(s) match no component:', file=sys.stderr)
        for k in stale[:12]:
            print('   ', k, file=sys.stderr)
    if missing or stale:
        raise SystemExit(1)


# ----------------------------------------------------------------- decimation

def dedupe_key(t, idx, colour):
    """Uniqueness key for a triangle: its vertex set, plus its colour.

    Colour has to be in the key. A PCB's solder mask and its copper pour are
    modelled coplanar with overlapping triangulations, so after quantization a
    gold triangle and a green one land on the very same three vertices. A
    colour-blind dedupe throws one of them away, and the surface that loses
    ends up full of wedge-shaped holes — on the sensor board that silently ate
    30% of the copper pour.
    """
    key = np.sort(t, axis=1)
    return key if colour is None else np.column_stack([key, colour[idx]])


def decimate(pts_tri, origin, qstep, cell_mul=1.0, colour=None):
    """Rossignac-Borrel vertex clustering on a grid shared by every component.

    Clustering per component, never globally — a global grid would weld the
    jacks onto the PCB. Representative vertex is the cell centre snapped to
    the quantization grid, not the cluster centroid: centroids give a slightly
    better silhouette but destroy coplanarity, and this model is nearly all
    flat faces.

    -> (qverts[V,3] int, tris[T,3] int, src[T] int) where src indexes back into
    pts_tri, so each surviving triangle can be given its original STL colour.
    """
    cell = qstep * CLUSTER_STEPS * cell_mul
    pts = pts_tri.reshape(-1, 3)
    g = np.floor((pts - origin) / cell).astype(np.int64)
    key = (g[:, 0] * 100003 + g[:, 1]) * 100003 + g[:, 2]
    _, first, inv = np.unique(key, return_index=True, return_inverse=True)

    t = inv.reshape(-1, 3)
    keep = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])
    idx = np.flatnonzero(keep)
    t = t[keep]
    if len(t) == 0:
        return (np.zeros((0, 3), np.int64), np.zeros((0, 3), np.int64),
                np.zeros(0, np.int64))
    # Drop duplicate faces but keep the original winding of the survivor.
    _, uniq = np.unique(dedupe_key(t, idx, colour), axis=0, return_index=True)
    kept_tri = idx[np.sort(uniq)]
    t = inv.reshape(-1, 3)[kept_tri]

    # Cell centre in grid units: cell index i spans CLUSTER_STEPS grid steps,
    # so its centre is grid index 2i+1 when CLUSTER_STEPS == 2 and cell_mul is
    # 1 — exactly representable, which is the whole point of the 2x relation.
    # A group with cell_mul > 1 can put the last cell's centre past the model's
    # far face, so clip; the error is bounded by half a cell either way.
    gc = g[first]
    qverts = gc * (CLUSTER_STEPS * cell_mul) + (CLUSTER_STEPS * cell_mul) / 2.0
    qverts = np.clip(np.rint(qverts), 0, QUANT_LEVELS).astype(np.int64)

    # Vertex clustering flips faces near collapsed regions. Compare each
    # survivor's new normal against its original and flip when it inverted.
    orig = pts_tri[kept_tri]
    n_old = np.cross(orig[:, 1] - orig[:, 0], orig[:, 2] - orig[:, 0])
    new = qverts[t].astype(np.float64)
    n_new = np.cross(new[:, 1] - new[:, 0], new[:, 2] - new[:, 0])
    flip = np.einsum('ij,ij->i', n_old, n_new) < 0
    t[flip] = t[flip][:, ::-1]
    return qverts, t, kept_tri


def quantize_only(pts_tri, origin, qstep, colour=None):
    """Thin plates collapse under clustering, so snap them straight to the grid.

    Same (verts, tris, src) contract as decimate().
    """
    pts = pts_tri.reshape(-1, 3)
    q = np.clip(np.rint((pts - origin) / qstep), 0, QUANT_LEVELS).astype(np.int64)
    qv, inv = np.unique(q, axis=0, return_inverse=True)
    t = inv.reshape(-1, 3)
    keep = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])
    idx = np.flatnonzero(keep)
    t = t[keep]
    if len(t) == 0:
        return (np.zeros((0, 3), np.int64), np.zeros((0, 3), np.int64),
                np.zeros(0, np.int64))
    _, uniq = np.unique(dedupe_key(t, idx, colour), axis=0, return_index=True)
    order = np.sort(uniq)
    return qv, t[order], idx[order]


# ---------------------------------------------------------------------- build

def to_gl(v):
    """Model is Z-up and far from the origin; the runtime wants plain Y-up."""
    return np.stack([v[..., 0], v[..., 2], -v[..., 1]], axis=-1)


def make_box(centre, size):
    """Axis-aligned box (or a flat +Z quad if one dimension is 0) -> tris[N,3,3].

    Used only for SYNTHETIC parts — geometry the CAD never modelled. Winding is
    counter-clockwise seen from outside so the renderer lights it correctly.
    """
    c = np.asarray(centre, np.float64)
    h = np.asarray(size, np.float64) / 2
    if h[2] == 0:                       # flat decal facing +Z
        p = [c + [sx * h[0], sy * h[1], 0] for sx, sy in
             ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        return np.array([[p[0], p[1], p[2]], [p[0], p[2], p[3]]])
    v = np.array([c + [sx * h[0], sy * h[1], sz * h[2]]
                  for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)])
    #    indices: bit0 = x, bit1 = y, bit2 = z
    quads = [(0, 1, 3, 2), (4, 6, 7, 5),      # -Z, +Z
             (0, 4, 5, 1), (2, 3, 7, 6),      # -Y, +Y
             (0, 2, 6, 4), (1, 5, 7, 3)]      # -X, +X
    tris = []
    for a, b, cc, d in quads:
        tris.append([v[a], v[b], v[cc]])
        tris.append([v[a], v[cc], v[d]])
    return np.array(tris)


def build(args):
    tri, attr = parse_stl(STL)
    print(f'parsed        {len(tri):,} triangles')

    comp, _, _ = split_components(tri)
    comps = component_stats(tri, attr, comp)
    print(f'components    {len(comps)}')

    if args.seed:
        emit_seed(comps)
        return

    table, groups, extra_parts = load_group_table()
    check_table(comps, table)

    # Parts the CAD export never modelled, already placed in model coordinates
    # by tools/convert_sipm.py. They bypass the component table by design —
    # they are not STL components, so there is nothing for it to drift against.
    extras = []
    for gid, fname in extra_parts:
        path = os.path.join(ROOT, 'assets', 'img', fname)
        if not os.path.exists(path):
            raise SystemExit(f'{fname} missing — run tools/convert_sipm.py')
        etri, eattr = parse_stl(path)
        extras.append((gid, etri, eattr))
        print(f'extra part    {gid}: {len(etri):,} triangles from {fname}')

    # Cull sub-visible gold pad geometry before anything expensive touches it.
    def is_culled(c):
        return c['color'] == CULL_COLOR and c['size'].max() <= args.cull_mm
    culled = [c for c in comps if is_culled(c)]
    kept = [c for c in comps if not is_culled(c)]
    print(f'culled        {len(culled)} components, '
          f'{sum(c["ntri"] for c in culled):,} triangles '
          f'({sum(c["ntri"] for c in culled) / len(tri):.1%})')

    # Drop the deliberately-excluded components BEFORE the bbox is measured.
    # Doing it later would leave the quantization grid spanning the acrylic
    # case, which is the tallest thing in the file — every remaining part
    # would then be quantized against a box it does not fill.
    dropped = [c for c in kept if table[c['key']] is None]
    kept = [c for c in kept if table[c['key']] is not None]
    print(f'excluded      {len(dropped)} component(s) mapped to None in the table')
    print(f'kept          {len(kept)} components, {sum(c["ntri"] for c in kept):,} triangles')

    gl = to_gl(tri)
    extras_gl = [(gid, to_gl(etri), eattr) for gid, etri, eattr in extras]
    corners = ([gl[c['mask']].reshape(-1, 3) for c in kept]
               + [e.reshape(-1, 3) for _, e, _ in extras_gl])
    lo = np.min([p.min(0) for p in corners], axis=0)
    hi = np.max([p.max(0) for p in corners], axis=0)
    span = float((hi - lo).max())
    qstep = span / QUANT_LEVELS
    print(f'bbox(gl)      {np.round(hi - lo, 2)} mm, span {span:.2f}, qstep {qstep:.4f} mm')

    cell_mul = {g[0]: g[CELL] for g in groups}

    parts = {g[ID]: {'v': [], 't': [], 'pts': [], 'c': []} for g in groups}
    exempt = 0
    for c in kept:
        gid = table[c['key']]
        mul = cell_mul.get(gid, 1.0) * args.cell_mul
        pts = gl[c['mask']]
        col = attr[c['mask']]
        thin = c['size'].min() < 2 * qstep * CLUSTER_STEPS * mul and c['ntri'] < 2000
        if thin:
            qv, t, src = quantize_only(pts, lo, qstep, col)
            exempt += 1
        else:
            qv, t, src = decimate(pts, lo, qstep, mul, col)
        if len(t) == 0:
            continue
        p = parts[gid]
        p['t'].append(t + sum(len(x) for x in p['v']))
        p['v'].append(qv)
        p['pts'].append(pts.reshape(-1, 3))
        # carry each surviving triangle's original STL colour through
        p['c'].append(attr[c['mask']][src])
    for gid, epts, eattr in extras_gl:
        mul = cell_mul.get(gid, 1.0) * args.cell_mul
        size = epts.reshape(-1, 3).max(0) - epts.reshape(-1, 3).min(0)
        if size.min() < 2 * qstep * CLUSTER_STEPS * mul and len(epts) < 2000:
            qv, t, src = quantize_only(epts, lo, qstep, eattr)
            exempt += 1
        else:
            qv, t, src = decimate(epts, lo, qstep, mul, eattr)
        p = parts[gid]
        p['t'].append(t + sum(len(x) for x in p['v']))
        p['v'].append(qv)
        p['pts'].append(epts.reshape(-1, 3))
        p['c'].append(eattr[src])

    print(f'thin-plate    {exempt} component(s) quantized without clustering')

    # Concatenate group by group so each group is one contiguous index range
    # and therefore one drawElements call.
    all_v, all_t, meta = [], [], []
    vbase = ibase = 0
    for g in groups:
        gid = g[ID]
        p = parts[gid]
        if not p['v']:
            raise SystemExit(f'group "{gid}" ended up empty — check detector_groups.py')
        v = np.concatenate(p['v'])
        t = np.concatenate(p['t']) + vbase
        pts = np.concatenate(p['pts'])
        cols = np.concatenate(p['c'])

        # Group the triangles by colour so each colour is one contiguous index
        # range and therefore one drawElements call. This is why the runtime
        # needs no per-vertex colour: the vertex format and the shader stay as
        # they were, and vertices shared across a colour boundary cannot bleed
        # because the colour is a uniform, not a varying.
        #
        # Order the ranges by DESCENDING SURFACE AREA. The largest-area colour
        # is the substrate (solder mask); everything smaller is printed on top
        # of it, and the renderer gives each later range a slightly stronger
        # polygon offset so coplanar layers stop z-fighting. This matters: the
        # CAD models mask and copper at the same z on the main board (27k
        # triangles share z=20.050 exactly) and where it does separate them the
        # gap is 0.035 mm of copper thickness, far under our 0.30 mm
        # quantization step. Ordering by triangle count would get it backwards
        # — the gold has 57x the triangles of the green mask but half its area.
        tv = v.astype(np.float64)[t - vbase] * qstep
        area = np.linalg.norm(np.cross(tv[:, 1] - tv[:, 0],
                                       tv[:, 2] - tv[:, 0]), axis=1) / 2
        uc, inv_c = np.unique(cols, return_inverse=True)
        by_area = np.bincount(inv_c, weights=area, minlength=len(uc))
        rank = np.argsort(np.argsort(-by_area))[inv_c]
        order = np.argsort(rank, kind='stable')
        t = t[order]
        cols = cols[order]
        bnd = np.flatnonzero(np.r_[True, cols[1:] != cols[:-1]])
        ranges = [(int(cols[b]), ibase + int(b) * 3, int(n) * 3)
                  for b, n in zip(bnd, np.diff(np.r_[bnd, len(cols)]))]

        all_v.append(v)
        all_t.append(t)
        meta.append({'g': g, 'first': ibase, 'count': len(t) * 3,
                     'lo': pts.min(0), 'hi': pts.max(0), 'ranges': ranges})
        vbase += len(v)
        ibase += len(t) * 3

    verts = np.concatenate(all_v)
    tris = np.concatenate(all_t)
    if verts.max() > QUANT_LEVELS or verts.min() < 0:
        raise SystemExit(f'quantized position out of uint8 range: '
                         f'{verts.min()}..{verts.max()}')
    if len(verts) >= 65536:
        raise SystemExit(f'{len(verts)} vertices — uint16 indices overflow; '
                         f'raise --cull-mm or --cell-mul')
    print(f'decimated     {len(tris):,} triangles, {len(verts):,} vertices '
          f'({len(tris) / sum(c["ntri"] for c in kept):.1%} of kept)')

    # mm(GL) -> normalized GL units: centre the model, longest axis becomes 2.
    k = 2.0 / span
    centre = (lo + hi) / 2
    quant_scale = qstep * k
    quant_offset = (lo - centre) * k

    def to_units(p):
        return (np.asarray(p, np.float64) - centre) * k

    emit(args, verts, tris, meta, quant_scale, quant_offset, to_units, len(tri))


def emit(args, verts, tris, meta, qscale, qoffset, to_units, src_tris):
    V, T = len(verts), len(tris)
    buf = bytearray(V * 4 + T * 3 * 2)
    v8 = np.zeros((V, 4), np.uint8)
    v8[:, :3] = verts.astype(np.uint8)          # 4th byte: attribute alignment
    buf[:V * 4] = v8.tobytes()
    buf[V * 4:] = tris.astype('<u2').ravel().tobytes()
    b64 = base64.b64encode(bytes(buf)).decode('ascii')

    groups = []
    for m in meta:
        g = m['g']
        lo, hi = to_units(m['lo']), to_units(m['hi'])
        ctr = (lo + hi) / 2
        half = (hi - lo) / 2
        d = np.asarray(g[DIR], np.float64)
        n = np.linalg.norm(d)
        d = d / n if n else d
        # Anchor sits where the explode ray leaves the part's box, so the leader
        # lands on the silhouette instead of vanishing inside the geometry.
        # A bounding-sphere radius would put it far out in empty space for the
        # flat boards, which are most of this model.
        ts = [half[a] / abs(d[a]) for a in range(3) if abs(d[a]) > 1e-6]
        anchor = ctr + d * (0.9 * min(ts)) if ts else ctr
        # One entry per colour the group contains, straight from the STL.
        pieces = ',\n'.join(
            '        { c:[%s], first:%d, count:%d }'
            % (','.join('%.4f' % (v / 255) for v in decode_color(attr)), first, count)
            for attr, first, count in m['ranges'])
        groups.append(
            '    { id:"%s", t:"%s", alpha:%g, transparent:%s, twoSided:%s,\n'
            '      first:%d, count:%d, centroid:[%s], anchor:[%s], half:[%s],\n'
            '      dir:[%s], dist:%g, delay:%g, side:"%s",\n'
            '      parts: [\n%s\n      ] }' % (
                g[ID], g[TKEY], g[ALPHA],
                str(bool(g[TRANSP])).lower(), str(bool(g[TWOSIDED])).lower(),
                m['first'], m['count'],
                ','.join('%.4f' % c for c in ctr),
                ','.join('%.4f' % c for c in anchor),
                ','.join('%.4f' % c for c in half),
                ','.join('%g' % c for c in d), g[DIST], g[DELAY], g[SIDE],
                pieces,
            ))
    n_ranges = sum(len(m['ranges']) for m in meta)
    print(f'colours       {n_ranges} sub-ranges across {len(meta)} groups '
          f'({len({a for m in meta for a, _, _ in m["ranges"]})} distinct)')

    js = (
        '/* ============================================================\n'
        ' * detector-mesh.js — GENERATED by tools/build_detector.py\n'
        ' * DO NOT EDIT. Rebuild instead:  python tools/build_detector.py\n'
        ' *\n'
        ' * Source : assets/img/cosmic-ray-detector-v2.stl (%s triangles)\n'
        ' * Pipeline: cull <=%gmm gold pads -> union-find -> %d groups\n'
        ' *           -> vertex clustering -> uint8 quantization\n'
        ' * Result : %s verts / %s tris / %s KB raw / %s KB base64\n'
        ' *\n'
        ' * Assigned as window.* (not fetched) so the deck works from file://.\n'
        ' * ============================================================ */\n'
        'window.DETECTOR_MESH_B64 = "%s";\n'
        'window.DETECTOR_MODEL = {\n'
        '  version: 1,\n'
        '  vertexCount: %d, vertexStride: 4, triangleCount: %d, indexType: "uint16",\n'
        '  quantScale: [%.8f,%.8f,%.8f],\n'
        '  quantOffset: [%.6f,%.6f,%.6f],\n'
        '  camera: { azim: %g, elev: %g, dist: %g, fovY: %g },\n'
        '  groups: [\n%s\n  ]\n'
        '};\n'
    ) % (
        f'{src_tris:,}', args.cull_mm, len(meta),
        f'{V:,}', f'{T:,}', f'{len(buf) / 1024:.0f}', f'{len(b64) / 1024:.0f}',
        b64, V, T,
        qscale, qscale, qscale,
        qoffset[0], qoffset[1], qoffset[2],
        0.78, 0.52, 4.2, 0.62,
        ',\n'.join(groups),
    )
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(js)
    print(f'raw buffer    {len(buf):,} B ({len(buf) / 1024:.0f} KB)')
    print(f'base64        {len(b64):,} B ({len(b64) / 1024:.0f} KB)')
    print(f'wrote         {os.path.relpath(OUT, ROOT)} '
          f'({os.path.getsize(OUT):,} B, {os.path.getsize(OUT) / 1024:.0f} KB)')


SEED_HEADER = '''\
"""
detector_groups.py — which shell belongs to which labelled part.

GENERATED ONCE by `build_detector.py --seed`, then hand-corrected against the
sheets in tools/preview/ and FROZEN. build_detector.py only ever reads this
file; it never re-derives the assignment. Every build hard-fails on a
component missing from the table or a table key matching no component, so a
CAD revision announces itself instead of silently mis-colouring a part.

Keys are content-addressed: "<triangles>@<centroid x,y,z>" in model space.
"""

# id, copy key, colour, alpha, transparent, twoSided,
#     explode dir (GL: X right, Y up, Z toward viewer), distance, delay,
#     caption rail, clustering cell multiplier
GROUPS = [
    ("case",   "det.g.case",   "#9dbcfb", 0.16, True,  True,  ( 0,  1,  0),  1.55, 0.00, "R", 1.0),
    ("scint",  "det.g.scint",  "#3860a8", 0.62, True,  False, ( 0,  1,  0),  0.95, 0.06, "R", 1.0),
    ("sensor", "det.g.sensor", "#e85058", 1.00, False, False, ( 0,  1,  0),  0.55, 0.12, "R", 0.8),
    ("pcb",    "det.g.pcb",    "#5f8f6a", 1.00, False, False, ( 0,  0,  0),  0.00, 0.18, "L", 1.0),
    ("oled",   "det.g.oled",   "#f0b810", 1.00, False, False, ( 0,  0, -1),  0.55, 0.24, "L", 0.8),
    ("jacks",  "det.g.jacks",  "#b9c6e2", 1.00, False, False, ( 1,  0,  0),  0.50, 0.30, "R", 1.2),
    ("nano",   "det.g.nano",   "#8f98ad", 1.00, False, False, (-0.5, -1, 0), 0.85, 0.36, "L", 1.4),
    ("hw",     "det.g.hw",     "#6b7590", 1.00, False, False, (-0.3, -1, 0.3), 0.70, 0.42, "L", 1.4),
]

'''


def emit_seed(comps):
    path = os.path.join(HERE, 'detector_groups.py')
    if os.path.exists(path):
        raise SystemExit(f'{path} already exists — it is hand-edited and frozen. '
                         f'Delete it deliberately if you really want to reseed.')
    assign = seed_groups(comps)
    lines = [SEED_HEADER, 'COMPONENT_GROUP = {\n']
    for i, c in enumerate(comps):
        r, g, b = decode_color(c['color'])
        lines.append('    "%s": %-10s%s# %6d tri  %-22s #%02x%02x%02x\n' % (
            c['key'], '"%s",' % assign[i], ' ' * max(1, 40 - len(c['key'])),
            c['ntri'], str(np.round(c['size'], 1)), r, g, b))
    lines.append('}\n')
    with open(path, 'w', encoding='utf-8', newline='\n') as fh:
        fh.writelines(lines)
    counts = {}
    for v in assign.values():
        counts[v] = counts.get(v, 0) + 1
    print(f'wrote         {os.path.relpath(path, ROOT)} ({len(comps)} components)')
    for k, v in sorted(counts.items(), key=lambda kv: -kv[1]):
        print(f'    {k:8s} {v}')
    print('\nNow: python tools/build_detector.py --qc   and check tools/preview/')


# -------------------------------------------------------------------------- QC

def qc(args):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from mpl_toolkits.mplot3d.art3d import Poly3DCollection

    tri, attr = parse_stl(STL)
    comp, _, _ = split_components(tri)
    comps = component_stats(tri, attr, comp)
    table, groups, _ = load_group_table()

    kept = [c for c in comps
            if not (c['color'] == CULL_COLOR and c['size'].max() <= args.cull_mm)
            and not (c['key'] in table and table[c['key']] is None)]
    gl = to_gl(tri)
    lo = np.min([gl[c['mask']].reshape(-1, 3).min(0) for c in kept], axis=0)
    hi = np.max([gl[c['mask']].reshape(-1, 3).max(0) for c in kept], axis=0)
    span = float((hi - lo).max())
    qstep = span / QUANT_LEVELS

    # Coarse pass — QC is for identifying parts, not judging looks. Judge looks
    # in the browser; a full-detail Poly3DCollection sort takes ~a minute a sheet.
    bins, unassigned = {}, []
    for c in kept:
        key = c['key']
        # A key present but mapped to None is excluded on purpose. Only a key
        # that is genuinely absent counts as unassigned — otherwise the sheet
        # cries wolf about every part we chose to leave out.
        if key in table and table[key] is None:
            continue
        gid = table.get(key)
        qv, t, _ = decimate(gl[c['mask']], lo, qstep, args.qc_cell)
        if len(t) == 0:
            continue
        faces = (qv * qstep + lo)[t]
        (bins.setdefault(gid, []) if gid else unassigned).append(faces)

    os.makedirs(PREVIEW, exist_ok=True)
    colors = {g[ID]: g[COLOR] for g in groups}
    order = [g[ID] for g in groups]
    offsets = {g[ID]: np.asarray(g[DIR], float) / (np.linalg.norm(g[DIR]) or 1)
                      * g[DIST] * span / 2 for g in groups}

    # Our space is Y-up but matplotlib draws Z-up, so permute on the way in
    # or every board comes out standing on its edge.
    def mpl(a):
        return np.asarray(a)[..., [0, 2, 1]]

    lo_m = mpl(lo)

    def sheet(name, layers, title, pad=0.0):
        fig = plt.figure(figsize=(9, 7), dpi=110)
        ax = fig.add_subplot(111, projection='3d')
        for faces, color, alpha in layers:
            if not len(faces):
                continue
            pc = Poly3DCollection(mpl(faces), facecolor=color, edgecolor='none',
                                  alpha=alpha)
            ax.add_collection3d(pc)
        # exploded parts leave the assembled bbox, so that sheet needs headroom
        s = span * (1 + 2 * pad)
        o = lo_m - span * pad
        ax.set_xlim(o[0], o[0] + s); ax.set_ylim(o[1], o[1] + s)
        ax.set_zlim(o[2], o[2] + s)
        ax.set_box_aspect((1, 1, 1)); ax.view_init(elev=30, azim=45); ax.set_axis_off()
        ax.set_title(title, fontsize=11)
        fig.savefig(os.path.join(PREVIEW, name), bbox_inches='tight')
        plt.close(fig)
        print('  ', name)

    def cat(items):
        return np.concatenate(items) if items else np.zeros((0, 3, 3))

    print('rendering QC sheets into tools/preview/')
    for gid in order:
        mine = cat(bins.get(gid, []))
        rest = cat([f for g, v in bins.items() if g != gid for f in v])
        n = sum(1 for c in kept if table.get(c['key']) == gid)
        sheet(f'group-{gid}-solo.png', [(mine, colors[gid], 1.0)],
              f'{gid} — {n} components, {len(mine)} tri')
        sheet(f'group-{gid}-context.png',
              [(rest, '#dddddd', 0.15), (mine, colors[gid], 1.0)],
              f'{gid} in context')

    # Honour the authored alpha here too — an opaque enclosure just renders a
    # blue box and tells you nothing.
    alphas = {g[ID]: (g[ALPHA] if g[TRANSP] else 1.0) for g in groups}
    sheet('assembly.png',
          [(cat(bins.get(g, [])), colors[g], alphas[g]) for g in order],
          'assembled')
    sheet('exploded.png',
          [(cat(bins.get(g, [])) + offsets[g], colors[g], alphas[g]) for g in order],
          'exploded — check the direction vectors here', pad=0.55)
    sheet('unassigned.png', [(cat(unassigned), '#ff00ff', 1.0)],
          f'unassigned — {len(unassigned)} component(s), MUST be empty')
    if unassigned:
        print(f'WARNING: {len(unassigned)} component(s) unassigned', file=sys.stderr)


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--seed', action='store_true', help='print a first-draft group table')
    ap.add_argument('--qc', action='store_true', help='render preview sheets')
    ap.add_argument('--cull-mm', type=float, default=3.0,
                    help='drop gold pad components at or below this size (default 3.0)')
    ap.add_argument('--cell-mul', type=float, default=1.0,
                    help='global multiplier on the clustering cell (default 1.0)')
    ap.add_argument('--qc-cell', type=float, default=3.0,
                    help='clustering cell multiplier for --qc sheets (default 3.0)')
    args = ap.parse_args()
    if args.qc:
        qc(args)
    else:
        build(args)


if __name__ == '__main__':
    main()
