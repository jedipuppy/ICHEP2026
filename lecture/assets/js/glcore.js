/* ============================================================
 * glcore.js — lecture2 の 3D レンダラ（ライブラリなしの手書き WebGL）
 *
 * 技法の出どころは assets/js/exploded.js（トークサイトの分解ビュー）。
 * 二重シェーダ方言・法線を導関数から出す方式・投影ヘルパ・
 * ポリゴンオフセット・半透明の深度ソートはそこから流用している。
 *
 * ■ 絶対に守ること（あとから「直さない」でほしいこと）
 *
 *  1. gl.lineWidth は ANGLE/Windows で 1 に固定される。効かない。
 *     → 太い線に見せたいもの（経路長の帯・寸法線・実寸ゴースト・
 *       グリップリング）は **すべてボックスジオメトリ** で描く。
 *       P_LINE は 1px の加算合成トレイル専用。
 *
 *  2. 法線は dFdx/dFdy から出す。頂点に法線は持たない。
 *     どんなアフィン変換でも正しいので法線行列は要らないが、
 *     **負のスケールだけは禁止**（巻き順が反転して半透明のカリングが逆になる）。
 *     鏡像が要るときは180°回す。
 *
 *  3. project() は CSS ピクセルで割る。canvas.width（バッキングストア）で
 *     割ると Retina でラベルが2倍ずれる。
 *
 *  4. 不透明パスは CULL_FACE を切る。CADの銅箔が同一平面の板で
 *     巻き順が揃っておらず、カリングすると半分消える。
 *
 * ■ 公開API
 *     GL3.available()           WebGLが使えるか（一度だけ判定）
 *     GL3.boot()                コンテキストとメッシュを用意する
 *     GL3.attach(stageEl)       単一キャンバスをその画面へ移す
 *     GL3.setScene(sceneObj)    描画対象を差し替える
 *     GL3.meshBuilder()         手続きジオメトリのビルダ
 * ============================================================ */
(function () {
  'use strict';

  var QS = location.search;
  var PERF = /[?&]perf/.test(QS);
  var TEST = /[?&]test/.test(QS);
  var SEED = (QS.match(/[?&]seed=(\d+)/) || [])[1];

  /* 非力な端末の判定。描画予算を落とす基準 */
  var LOWEND = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
    || (navigator.deviceMemory && navigator.deviceMemory <= 4)
    || window.matchMedia('(max-width: 560px)').matches;

  /* ══════════════ 行列 ══════════════ */
  function m4persp(o, fovY, aspect, near, far) {
    var f = 1 / Math.tan(fovY / 2), nf = 1 / (near - far);
    o[0] = f / aspect; o[1] = 0; o[2] = 0; o[3] = 0;
    o[4] = 0; o[5] = f; o[6] = 0; o[7] = 0;
    o[8] = 0; o[9] = 0; o[10] = (far + near) * nf; o[11] = -1;
    o[12] = 0; o[13] = 0; o[14] = 2 * far * near * nf; o[15] = 0;
    return o;
  }
  function m4lookAt(o, ex, ey, ez, cx, cy, cz) {
    var zx = ex - cx, zy = ey - cy, zz = ez - cz;
    var l = Math.hypot(zx, zy, zz) || 1;
    zx /= l; zy /= l; zz /= l;
    /* up=(0,1,0) との外積は (z.z, 0, -z.x) に縮む。仰角は極を避けてあるので破綻しない */
    var xx = zz, xy = 0, xz = -zx;
    l = Math.hypot(xx, xy, xz) || 1;
    xx /= l; xy /= l; xz /= l;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
    o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
    o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * ex + xy * ey + xz * ez);
    o[13] = -(yx * ex + yy * ey + yz * ez);
    o[14] = -(zx * ex + zy * ey + zz * ez);
    o[15] = 1;
    return o;
  }
  function mul(o, a, b) {            /* o = a * b（列優先） */
    for (var c = 0; c < 4; c++) {
      for (var r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1]
          + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }
  function xform(m, x, y, z, out) {
    out[0] = m[0] * x + m[4] * y + m[8] * z + m[12];
    out[1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    out[2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    out[3] = m[3] * x + m[7] * y + m[11] * z + m[15];
    return out;
  }
  function ident(o) {
    o[0] = 1; o[1] = 0; o[2] = 0; o[3] = 0;
    o[4] = 0; o[5] = 1; o[6] = 0; o[7] = 0;
    o[8] = 0; o[9] = 0; o[10] = 1; o[11] = 0;
    o[12] = 0; o[13] = 0; o[14] = 0; o[15] = 1;
    return o;
  }
  /* 平行移動 + 回転(Rz*Ry*Rx) + 一様スケール。負のスケールは受け付けない（規則2） */
  function trs(o, tx, ty, tz, rx, ry, rz, s) {
    s = s == null ? 1 : Math.abs(s);
    var cx = Math.cos(rx || 0), sx = Math.sin(rx || 0);
    var cy = Math.cos(ry || 0), sy = Math.sin(ry || 0);
    var cz = Math.cos(rz || 0), sz = Math.sin(rz || 0);
    var m00 = cz * cy, m01 = cz * sy * sx - sz * cx, m02 = cz * sy * cx + sz * sx;
    var m10 = sz * cy, m11 = sz * sy * sx + cz * cx, m12 = sz * sy * cx - cz * sx;
    var m20 = -sy, m21 = cy * sx, m22 = cy * cx;
    o[0] = m00 * s; o[1] = m10 * s; o[2] = m20 * s; o[3] = 0;
    o[4] = m01 * s; o[5] = m11 * s; o[6] = m21 * s; o[7] = 0;
    o[8] = m02 * s; o[9] = m12 * s; o[10] = m22 * s; o[11] = 0;
    o[12] = tx; o[13] = ty; o[14] = tz; o[15] = 1;
    return o;
  }
  function applyM(m, x, y, z, out) {      /* モデル行列で点を変換（w=1前提） */
    out[0] = m[0] * x + m[4] * y + m[8] * z + m[12];
    out[1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    out[2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    return out;
  }

  /* ══════════════ シェーダ ══════════════ */
  function vertSolid(es3) {
    return [
      es3 ? '#version 300 es' : '',
      es3 ? 'in vec3 aPos;' : 'attribute vec3 aPos;',
      'uniform mat4 uProj, uView, uModel;',
      'uniform vec3 uQuantScale, uQuantOffset;',
      es3 ? 'out vec3 vView;' : 'varying vec3 vView;',
      'void main() {',
      /* 量子化uint8メッシュは scale/offset で実寸へ。手続きメッシュは scale=1/offset=0 */
      '  vec3 q = aPos * uQuantScale + uQuantOffset;',
      '  vec4 v = uView * (uModel * vec4(q, 1.0));',
      '  vView = v.xyz;',
      '  gl_Position = uProj * v;',
      '}'
    ].filter(Boolean).join('\n');
  }
  function fragSolid(es3) {
    return [
      es3 ? '#version 300 es' : '#extension GL_OES_standard_derivatives : enable',
      'precision highp float;',
      es3 ? 'in vec3 vView;' : 'varying vec3 vView;',
      'uniform vec4 uColor;',
      'uniform vec3 uKeyDir, uFillDir, uFlashColor;',
      'uniform float uFlash;',
      es3 ? 'out vec4 fragColor;' : '',
      'void main() {',
      /* 頂点に法線を持たず、ビュー空間位置の導関数から面法線を出す */
      '  vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));',
      '  n *= gl_FrontFacing ? 1.0 : -1.0;',
      '  float key  = max(dot(n, uKeyDir),  0.0);',
      '  float fill = max(dot(n, uFillDir), 0.0);',
      '  float rim  = pow(1.0 - max(dot(n, normalize(-vView)), 0.0), 2.5);',
      '  vec3 c = uColor.rgb * (0.32 + 0.56 * key + 0.18 * fill)',
      '         + vec3(0.15, 0.17, 0.21) * rim;',
      '  c = pow(clamp(c, 0.0, 1.0), vec3(0.72));',
      /* 発光。アルファも持ち上げるので半透明シンチが「光っている」ように見える */
      '  c = mix(c, uFlashColor, uFlash);',
      '  float a = mix(uColor.a, min(1.0, uColor.a + 0.35), uFlash);',
      (es3 ? '  fragColor' : '  gl_FragColor') + ' = vec4(c, a);',
      '}'
    ].filter(Boolean).join('\n');
  }
  function vertLine(es3) {
    return [
      es3 ? '#version 300 es' : '',
      es3 ? 'in vec3 aPos;' : 'attribute vec3 aPos;',
      es3 ? 'in vec4 aCol;' : 'attribute vec4 aCol;',
      'uniform mat4 uProj, uView;',
      'uniform float uPointSize;',
      es3 ? 'out vec4 vCol;' : 'varying vec4 vCol;',
      'void main() {',
      '  vCol = aCol;',
      '  gl_PointSize = uPointSize;',
      '  gl_Position = uProj * (uView * vec4(aPos, 1.0));',
      '}'
    ].filter(Boolean).join('\n');
  }
  function fragLine(es3) {
    return [
      es3 ? '#version 300 es' : '',
      'precision mediump float;',
      es3 ? 'in vec4 vCol;' : 'varying vec4 vCol;',
      es3 ? 'out vec4 fragColor;' : '',
      'void main() {',
      /* 加算合成なので、色にアルファを掛けたものを出す */
      (es3 ? '  fragColor' : '  gl_FragColor') + ' = vec4(vCol.rgb * vCol.a, vCol.a);',
      '}'
    ].filter(Boolean).join('\n');
  }

  /* ══════════════ 状態 ══════════════ */
  var gl = null, es3 = true, canvas = null, host = null, svg = null, chipBox = null;
  var pSolid = null, pLine = null, uS = {}, uL = {};
  var meshDet = null, meshWorld = null;
  var cssW = 0, cssH = 0, dpr = 1, lost = false, booted = false, availChecked = null;
  var scene = null, raf = 0, tPrev = 0, tScene = 0;
  var proj = new Float32Array(16), view = new Float32Array(16), pv = new Float32Array(16);
  var _p = [0, 0, 0, 0], _q = [0, 0, 0];
  var chips = [], leaders = [];
  var perfEMA = 16, perfBad = 0, perfTier = 0, drawCount = 0, perfBox = null;
  var IDENT = ident(new Float32Array(16));

  /* カメラ。g* が目標値で、実値はそこへ減衰追従する */
  var cam = {
    az: 0.6, el: 0.3, fov: 0.62, r: 1,
    tx: 0, ty: 0, tz: 0, dist: 6,
    gaz: 0.6, gel: 0.3, gtx: 0, gty: 0, gtz: 0, gdist: 6,
    azMin: -Math.PI, azMax: Math.PI, dragged: false
  };

  /* ══════════════ 使えるかどうか ══════════════ */
  function available() {
    if (availChecked !== null) return availChecked;
    try {
      var c = document.createElement('canvas');
      var g = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
      availChecked = !!g;
      if (g && g.getExtension) { var lc = g.getExtension('WEBGL_lose_context'); if (lc) lc.loseContext(); }
    } catch (e) { availChecked = false; }
    return availChecked;
  }

  /* ══════════════ メッシュ ══════════════ */
  function decodeDetector() {
    if (window.__DET_MESH) return window.__DET_MESH;
    var model = window.DETECTOR_MODEL;
    if (!model || !window.DETECTOR_MESH_B64) return null;
    var bin = atob(window.DETECTOR_MESH_B64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var vBytes = model.vertexCount * 4;   /* 4バイトストライドで uint16 索引が2バイト境界に乗る */
    window.__DET_MESH = {
      verts: bytes.subarray(0, vBytes),
      index: new Uint16Array(bytes.buffer, vBytes, model.triangleCount * 3),
      model: model
    };
    return window.__DET_MESH;
  }

  /* 隣接する同系色のパーツを1回の描画にまとめる。
     ポリゴンオフセットの層番号は **マージ前の元インデックス** から取ること
     （さもないと同一平面のデカールがZファイトを再発する）。 */
  function mergeParts(model) {
    if (model._merged) return model._merged;
    var out = {};
    model.groups.forEach(function (g) {
      var src = g.parts, dst = [];
      for (var i = 0; i < src.length; i++) {
        var p = src[i], last = dst[dst.length - 1];
        var contiguous = last && (last.first + last.count === p.first);
        var similar = last && Math.max(
          Math.abs(last.c[0] - p.c[0]), Math.abs(last.c[1] - p.c[1]), Math.abs(last.c[2] - p.c[2])) < 0.06;
        if (contiguous && similar) last.count += p.count;
        else dst.push({ c: p.c.slice(), first: p.first, count: p.count, layer: Math.min(i, 8) });
      }
      out[g.id] = dst;
    });
    model._merged = out;
    return out;
  }

  /* 手続きジオメトリのビルダ。全シーンぶんを1本のバッファにまとめる。 */
  function meshBuilder() {
    var pos = [], idx = [];
    function push(vs, tris) {
      var base = pos.length / 3, i;
      for (i = 0; i < vs.length; i++) pos.push(vs[i]);
      for (i = 0; i < tris.length; i++) idx.push(base + tris[i]);
    }
    /* 8頂点の六面体。導関数から法線を出すので24頂点に割る必要がない */
    var BOX_TRIS = [
      0, 2, 1, 0, 3, 2,
      4, 5, 6, 4, 6, 7,
      0, 1, 5, 0, 5, 4,
      3, 7, 6, 3, 6, 2,
      0, 4, 7, 0, 7, 3,
      1, 2, 6, 1, 6, 5
    ];
    var api = {
      box: function (cx, cy, cz, hx, hy, hz) {
        var first = idx.length;
        push([
          cx - hx, cy - hy, cz - hz, cx + hx, cy - hy, cz - hz,
          cx + hx, cy + hy, cz - hz, cx - hx, cy + hy, cz - hz,
          cx - hx, cy - hy, cz + hz, cx + hx, cy - hy, cz + hz,
          cx + hx, cy + hy, cz + hz, cx - hx, cy + hy, cz + hz
        ], BOX_TRIS);
        return { first: first, count: idx.length - first };
      },
      /* 2つの四角形をつなぐ角錐台（立体角のくさび・受容コーン）。
         a,b は同じ巻き順の [x,y,z] × 4 */
      frustum: function (a, b) {
        var v = [], i;
        for (i = 0; i < 4; i++) v.push(a[i][0], a[i][1], a[i][2]);
        for (i = 0; i < 4; i++) v.push(b[i][0], b[i][1], b[i][2]);
        var first = idx.length;
        push(v, BOX_TRIS);
        return { first: first, count: idx.length - first };
      },
      /* 半球シェル（大気ドーム）。内側から見るので inside:true で描く */
      dome: function (cx, cy, cz, r, su, sv) {
        var vs = [], tris = [], u, v2;
        for (v2 = 0; v2 <= sv; v2++) {
          var ph = (v2 / sv) * (Math.PI / 2);
          for (u = 0; u <= su; u++) {
            var th = (u / su) * Math.PI * 2;
            vs.push(cx + r * Math.cos(ph) * Math.cos(th), cy + r * Math.sin(ph),
              cz + r * Math.cos(ph) * Math.sin(th));
          }
        }
        var w = su + 1;
        for (v2 = 0; v2 < sv; v2++) {
          for (u = 0; u < su; u++) {
            var a = v2 * w + u, b = a + 1, c = a + w, d = c + 1;
            tris.push(a, c, b, b, c, d);
          }
        }
        var first = idx.length;
        push(vs, tris);
        return { first: first, count: idx.length - first };
      },
      cyl: function (cx, cy, cz, r, h, seg) {
        var vs = [], tris = [], i;
        for (i = 0; i < seg; i++) {
          var t = i / seg * Math.PI * 2;
          vs.push(cx + r * Math.cos(t), cy - h / 2, cz + r * Math.sin(t));
          vs.push(cx + r * Math.cos(t), cy + h / 2, cz + r * Math.sin(t));
        }
        for (i = 0; i < seg; i++) {
          var a = i * 2, b = a + 1, c = ((i + 1) % seg) * 2, d = c + 1;
          tris.push(a, c, b, b, c, d);
        }
        var top = vs.length / 3, bot = top + 1;
        vs.push(cx, cy + h / 2, cz, cx, cy - h / 2, cz);
        for (i = 0; i < seg; i++) {
          tris.push(top, i * 2 + 1, ((i + 1) % seg) * 2 + 1);
          tris.push(bot, ((i + 1) % seg) * 2, i * 2);
        }
        var first = idx.length;
        push(vs, tris);
        return { first: first, count: idx.length - first };
      },
      /* 細いボックスで線を引く。gl.lineWidth が効かないので線はこれ（規則1） */
      bar: function (ax, ay, az, bx, by, bz, r) {
        var dx = bx - ax, dy = by - ay, dz = bz - az;
        var len = Math.hypot(dx, dy, dz) || 1e-6;
        var ux = dx / len, uy = dy / len, uz = dz / len;
        /* 軸に平行でない任意ベクトルとの外積で直交基底を作る */
        var ax2 = Math.abs(uy) < 0.9 ? 0 : 1, ay2 = Math.abs(uy) < 0.9 ? 1 : 0;
        var px = uy * 0 - uz * ay2, py = uz * ax2 - ux * 0, pz = ux * ay2 - uy * ax2;
        var pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
        var qx = uy * pz - uz * py, qy = uz * px - ux * pz, qz = ux * py - uy * px;
        var v = [], i;
        for (i = 0; i < 2; i++) {
          var ox = i ? bx : ax, oy = i ? by : ay, oz = i ? bz : az;
          v.push(ox - px * r - qx * r, oy - py * r - qy * r, oz - pz * r - qz * r);
          v.push(ox + px * r - qx * r, oy + py * r - qy * r, oz + pz * r - qz * r);
          v.push(ox + px * r + qx * r, oy + py * r + qy * r, oz + pz * r + qz * r);
          v.push(ox - px * r + qx * r, oy - py * r + qy * r, oz - pz * r + qz * r);
        }
        var first = idx.length;
        push(v, BOX_TRIS);
        return { first: first, count: idx.length - first };
      },
      /* 直方体のワイヤーフレーム（12本の細いバー） */
      wire: function (cx, cy, cz, hx, hy, hz, r) {
        var first = idx.length, i, j;
        var xs = [-hx, hx], ys = [-hy, hy], zs = [-hz, hz];
        for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) {
          api.bar(cx - hx, cy + ys[i], cz + zs[j], cx + hx, cy + ys[i], cz + zs[j], r);
          api.bar(cx + xs[i], cy - hy, cz + zs[j], cx + xs[i], cy + hy, cz + zs[j], r);
          api.bar(cx + xs[i], cy + ys[j], cz - hz, cx + xs[i], cy + ys[j], cz + hz, r);
        }
        return { first: first, count: idx.length - first };
      },
      /* 人型（身長 h）。スケールの手がかり用 */
      figure: function (cx, cy, cz, h) {
        var first = idx.length, u = h / 8;
        api.box(cx, cy + 7.3 * u, cz, u * 0.55, u * 0.7, u * 0.55);
        api.box(cx, cy + 5.2 * u, cz, u * 0.85, u * 1.5, u * 0.45);
        api.box(cx - u * 1.15, cy + 5.2 * u, cz, u * 0.3, u * 1.4, u * 0.3);
        api.box(cx + u * 1.15, cy + 5.2 * u, cz, u * 0.3, u * 1.4, u * 0.3);
        api.box(cx - u * 0.45, cy + 1.9 * u, cz, u * 0.35, u * 1.9, u * 0.35);
        api.box(cx + u * 0.45, cy + 1.9 * u, cz, u * 0.35, u * 1.9, u * 0.35);
        return { first: first, count: idx.length - first };
      },
      upload: function () {
        var vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
        var ibo = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
        if (pos.length / 3 > 65535) console.warn('glcore: 手続きメッシュの頂点が uint16 を超えた');
        return { vbo: vbo, ibo: ibo, float: true, verts: pos.length / 3 };
      }
    };
    return api;
  }

  /* ══════════════ 起動 ══════════════ */
  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s));
    return s;
  }
  function link(vs, fs, attrs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    attrs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
    return p;
  }
  function uniforms(p, names) {
    var o = {};
    names.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); });
    return o;
  }

  var LINE_CAP = LOWEND ? 90 : 220;
  var lineBuf = null, lineData = null, lineVerts = 0;
  var pointBuf = null, pointData = null, pointVerts = 0;

  function boot() {
    if (booted) return true;
    if (!available()) return false;

    host = document.createElement('div');
    host.className = 'g3-host';
    canvas = document.createElement('canvas');
    canvas.id = 'g3-canvas';
    host.appendChild(canvas);
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'g3-leaders');
    svg.setAttribute('aria-hidden', 'true');
    host.appendChild(svg);
    chipBox = document.createElement('div');
    chipBox.className = 'g3-chips';
    host.appendChild(chipBox);

    var opts = {
      alpha: false, antialias: !LOWEND, depth: true, stencil: false,
      premultipliedAlpha: false, powerPreference: 'high-performance',
      preserveDrawingBuffer: TEST
    };
    gl = canvas.getContext('webgl2', opts);
    if (!gl) {
      gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
      if (!gl) return false;
      if (!gl.getExtension('OES_standard_derivatives')) return false;
      es3 = false;
    }

    try {
      pSolid = link(vertSolid(es3), fragSolid(es3), ['aPos']);
      uS = uniforms(pSolid, ['uProj', 'uView', 'uModel', 'uQuantScale', 'uQuantOffset',
        'uColor', 'uKeyDir', 'uFillDir', 'uFlash', 'uFlashColor']);
      pLine = link(vertLine(es3), fragLine(es3), ['aPos', 'aCol']);
      uL = uniforms(pLine, ['uProj', 'uView', 'uPointSize']);
    } catch (err) {
      console.error('glcore:', err.message);
      return false;
    }

    var dm = decodeDetector();
    if (dm) {
      var vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, dm.verts, gl.STATIC_DRAW);
      var ibo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, dm.index, gl.STATIC_DRAW);
      meshDet = { vbo: vbo, ibo: ibo, float: false, model: dm.model, merged: mergeParts(dm.model) };
    }

    lineData = new Float32Array(LINE_CAP * 2 * 7);
    lineBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
    gl.bufferData(gl.ARRAY_BUFFER, lineData.byteLength, gl.DYNAMIC_DRAW);
    pointData = new Float32Array(LINE_CAP * 7);
    pointBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pointBuf);
    gl.bufferData(gl.ARRAY_BUFFER, pointData.byteLength, gl.DYNAMIC_DRAW);

    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; stop(); });
    canvas.addEventListener('webglcontextrestored', function () {
      lost = false; booted = false;
      if (boot() && scene) { if (scene.onGL) scene.onGL(); start(); }
    });

    bindPointer();
    booted = true;
    return true;
  }

  /* ══════════════ 画面への取り付け ══════════════ */
  function attach(stageEl) {
    if (!booted || !stageEl || host.parentNode === stageEl) return;
    host.style.visibility = 'hidden';
    stageEl.appendChild(host);
    /* 付け替え直後はレイアウトが未確定。1フレーム待ってから測る */
    requestAnimationFrame(function () {
      resize(true);
      render(0);
      host.style.visibility = '';
    });
  }

  function resize(force) {
    if (!canvas) return false;
    dpr = Math.min(window.devicePixelRatio || 1, LOWEND ? 1.5 : 2);
    if (perfTier >= 2) dpr = 1;
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return false;
    var changed = (w !== cssW || h !== cssH);
    cssW = w; cssH = h;
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    var bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw; canvas.height = bh;
      gl.viewport(0, 0, bw, bh);
      changed = true;
    }
    /* チップの実寸はここでだけ測る（毎フレーム offsetWidth を読むとカクつく） */
    if (changed || force) chips.forEach(function (c) { c._w = c.el.offsetWidth; c._h = c.el.offsetHeight; });
    return changed;
  }

  /* ══════════════ カメラ ══════════════ */
  function fitCamera() {
    if (!scene || !scene.fitPoints) return;
    var pts = scene.fitPoints();
    if (!pts || !pts.length) return;
    var i, k, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (i = 0; i < pts.length; i += 3) {
      for (k = 0; k < 3; k++) {
        if (pts[i + k] < lo[k]) lo[k] = pts[i + k];
        if (pts[i + k] > hi[k]) hi[k] = pts[i + k];
      }
    }
    var c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
    if (scene.camTarget) c = scene.camTarget(c);

    var gutter = parseFloat(getComputedStyle(host).getPropertyValue('--label-gutter')) || 0;
    var usable = Math.max(cssW - gutter, cssW * 0.35);
    var fovY = scene.fov || 0.62;
    var aspect = Math.max(cssW / Math.max(cssH, 1), 0.2);
    /* シーンが下端（ヒストグラムなど）に帯を要求したら、その分だけ
       縦の使える範囲を狭め、あとで視線を上へずらして中央に収める */
    var inset = scene.fitInset ? scene.fitInset() : null;
    var iTop = inset ? inset[0] : 0, iBot = inset ? inset[1] : 0;
    var usableH = Math.max(cssH - iTop - iBot, cssH * 0.35);
    var ty = Math.tan(fovY / 2) * (usableH / Math.max(cssH, 1));
    var tx = Math.tan(Math.atan(Math.tan(fovY / 2) * aspect) * (usable / Math.max(cssW, 1)));

    var ce = Math.cos(cam.gel), se = Math.sin(cam.gel);
    var zx = ce * Math.sin(cam.gaz), zy = se, zz = ce * Math.cos(cam.gaz);
    var xx = zz, xy = 0, xz = -zx;
    var xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;

    var dist = 0, rad = 0;
    for (i = 0; i < pts.length; i += 3) {
      var dx = pts[i] - c[0], dy = pts[i + 1] - c[1], dz = pts[i + 2] - c[2];
      rad = Math.max(rad, Math.hypot(dx, dy, dz));
      var vx = dx * xx + dy * xy + dz * xz;
      var vy = dx * yx + dy * yy + dz * yz;
      var vz = dx * zx + dy * zy + dz * zz;
      dist = Math.max(dist, Math.max(Math.abs(vx) / tx, Math.abs(vy) / ty) + vz);
    }
    dist = (scene.fitPad || 1.08) * Math.max(dist, 0.5);
    /* 下端に帯を確保したぶん、注視点を下げて被写体を上へ寄せる。
       （注視点を上げると被写体は画面の下へ行くので符号は逆） */
    if (iTop || iBot) {
      var shift = dist * Math.tan(fovY / 2) * ((iTop - iBot) / Math.max(cssH, 1));
      c[0] += yx * shift; c[1] += yy * shift; c[2] += yz * shift;
    }
    cam.gtx = c[0]; cam.gty = c[1]; cam.gtz = c[2];
    cam.gdist = dist;
    cam.fov = fovY;
    cam.r = rad;
  }

  function stepCam(dt) {
    var k = window.ENGINE.REDUCED ? 1 : 1 - Math.exp(-7 * Math.max(dt, 1e-4));
    cam.az += (cam.gaz - cam.az) * k;
    cam.el += (cam.gel - cam.el) * k;
    cam.tx += (cam.gtx - cam.tx) * k;
    cam.ty += (cam.gty - cam.ty) * k;
    cam.tz += (cam.gtz - cam.tz) * k;
    cam.dist += (cam.gdist - cam.dist) * k;
  }

  function bindPointer() {
    var dragging = false, px = 0, py = 0, mode = '';
    canvas.style.touchAction = 'none';
    function lx(e) { return e.clientX - canvas.getBoundingClientRect().left; }
    function ly(e) { return e.clientY - canvas.getBoundingClientRect().top; }
    canvas.addEventListener('pointerdown', function (e) {
      canvas.setPointerCapture(e.pointerId);
      px = e.clientX; py = e.clientY;
      cam.dragged = true;
      /* まずシーンの掴める物体を当たり判定。外れたら軌道回転 */
      mode = (scene && scene.hitTest && scene.hitTest(lx(e), ly(e))) ? 'obj' : 'orbit';
      dragging = true;
      canvas.style.cursor = 'grabbing';
      if (window.__G3_HINT) window.__G3_HINT();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) {
        if (scene && scene.hitTest) canvas.style.cursor = scene.hitTest(lx(e), ly(e)) ? 'grab' : 'default';
        return;
      }
      var dx = e.clientX - px, dy = e.clientY - py;
      px = e.clientX; py = e.clientY;
      if (mode === 'obj' && scene.onDrag) scene.onDrag(dx, dy, lx(e), ly(e));
      else {
        cam.gaz = Math.max(cam.azMin, Math.min(cam.azMax, cam.gaz + dx * 0.006));
        cam.gel = Math.max(-0.15, Math.min(1.30, cam.gel - dy * 0.006));
      }
      redraw();
    });
    ['pointerup', 'pointercancel'].forEach(function (t) {
      canvas.addEventListener(t, function () { dragging = false; canvas.style.cursor = ''; });
    });
  }

  /* ══════════════ 投影とチップ ══════════════ */
  /* CSSピクセルで割る（規則3） */
  function project(x, y, z, out) {
    xform(pv, x, y, z, _p);
    if (_p[3] <= 0) return false;
    out[0] = (_p[0] / _p[3] * 0.5 + 0.5) * cssW;
    out[1] = (1 - (_p[1] / _p[3] * 0.5 + 0.5)) * cssH;
    return true;
  }

  var STUB = 12, RAIL_GAP = 6;
  function relax(items, height) {
    if (!items.length) return;
    items.sort(function (a, b) { return a.y - b.y; });
    for (var pass = 0; pass < 3; pass++) {
      for (var i = 1; i < items.length; i++) {
        var need = items[i - 1].y + items[i - 1].h + RAIL_GAP - items[i].y;
        if (need > 0) { items[i].y += need / 2; items[i - 1].y -= need / 2; }
      }
      items[0].y = Math.max(items[0].y, 4);
      var last = items[items.length - 1];
      last.y = Math.min(last.y, height - last.h - 4);
    }
  }

  function chipBudget() {
    if (cssH < 260 || window.matchMedia('(max-height: 420px)').matches) return 2;
    if (cssW < 480) return 3;
    if (cssW < 760) return 6;
    return 8;
  }

  /* チップの文言。関数で渡されたものは呼ぶたびに評価する
     （言語切り替えと、値が変わるチップの両方をこれで賄う） */
  function chipText(d) {
    return (typeof d.text === 'function' ? d.text() : d.text) || '';
  }

  function setChips(defs) {
    chips.forEach(function (c) { c.el.remove(); });
    leaders.forEach(function (l) { l.remove(); });
    chips = []; leaders = [];
    /* 優先度の低い（数字の小さい）ものから、画面に入るぶんだけ。
       落としたチップの情報は必ずレールの読み出しにも出ている。 */
    defs.slice()
      .sort(function (a, b) { return (a.priority || 0) - (b.priority || 0); })
      .slice(0, chipBudget())
      .forEach(function (d) {
        var el = document.createElement('div');
        el.className = 'chip' + (d.kind ? ' k-' + d.kind : '');
        el.textContent = chipText(d);
        chipBox.appendChild(el);
        var ld = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        ld.setAttribute('fill', 'none');
        ld.setAttribute('stroke', 'currentColor');
        ld.setAttribute('stroke-width', '1.3');
        svg.appendChild(ld);
        chips.push({ el: el, def: d, _w: el.offsetWidth, _h: el.offsetHeight, y: 0, init: false });
        leaders.push(ld);
      });
  }
  function setChipText(idOrIdx, text) {
    var c = typeof idOrIdx === 'number' ? chips[idOrIdx]
      : chips.filter(function (x) { return x.def.id === idOrIdx; })[0];
    if (!c || c.el.textContent === text) return;
    c.el.textContent = text;
    c._w = c.el.offsetWidth; c._h = c.el.offsetHeight;
  }
  /* 出ているチップを定義から引き直す（言語切り替え） */
  function refreshChips() {
    chips.forEach(function (c) {
      var s = chipText(c.def);
      if (c.el.textContent === s) return;
      c.el.textContent = s;
      c._w = c.el.offsetWidth; c._h = c.el.offsetHeight;
    });
  }

  function placeChips() {
    var rails = { L: [], R: [] };
    chips.forEach(function (c, i) {
      var a = c.def.anchor && c.def.anchor();
      if (!a || !project(a[0], a[1], a[2], _q)) {
        c.el.style.opacity = '0';
        leaders[i].setAttribute('d', '');
        return;
      }
      c.el.style.opacity = '1';
      var side = c.def.side || (_q[0] > cssW * 0.5 ? 'R' : 'L');
      rails[side].push({ i: i, ax: _q[0], ay: _q[1], w: c._w, h: c._h, y: _q[1] - c._h / 2, side: side });
    });
    ['L', 'R'].forEach(function (side) {
      var items = rails[side];
      relax(items, cssH);
      items.forEach(function (it) {
        var c = chips[it.i];
        var x = side === 'L' ? 6 : Math.max(6, cssW - it.w - 6);
        if (!c.init) { c.y = it.y; c.init = true; }
        c.y += (it.y - c.y) * 0.35;             /* 揺れないよう減衰追従 */
        c.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px,0)';
        var cy = c.y + it.h / 2;
        var ix = side === 'L' ? x + it.w : x;
        var s = side === 'L' ? -STUB : STUB;
        leaders[it.i].setAttribute('d',
          'M' + it.ax.toFixed(1) + ',' + it.ay.toFixed(1) +
          'L' + (it.ax + s).toFixed(1) + ',' + it.ay.toFixed(1) +
          'L' + (ix - s).toFixed(1) + ',' + cy.toFixed(1) +
          'L' + ix.toFixed(1) + ',' + cy.toFixed(1));
        leaders[it.i].style.opacity = '0.5';
      });
    });
  }

  /* ══════════════ 描画 ══════════════ */
  function bindMesh(m) {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo);
    gl.enableVertexAttribArray(0);
    gl.disableVertexAttribArray(1);
    if (m.float) {
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
      gl.uniform3f(uS.uQuantScale, 1, 1, 1);
      gl.uniform3f(uS.uQuantOffset, 0, 0, 0);
    } else {
      gl.vertexAttribPointer(0, 3, gl.UNSIGNED_BYTE, false, 4, 0);
      gl.uniform3fv(uS.uQuantScale, m.model.quantScale);
      gl.uniform3fv(uS.uQuantOffset, m.model.quantOffset);
    }
  }

  /* 画面上の大きさで詳細度を決める。
     パーツの色は隣接同士でも大きく違うので描画コールはまとめきれない
     （まとめると見た目が変わる）。効くのは頂点数を落とすこちら側。 */
  function lodFor(inst) {
    if (inst.lod && inst.lod !== 'auto') return inst.lod;
    applyM(inst.m, 0, -0.63, 0, _q);
    var loY, hiY;
    if (!project(_q[0], _q[1], _q[2], _t2)) return 'full';
    loY = _t2[1];
    applyM(inst.m, 0, 0.51, 0, _q);
    if (!project(_q[0], _q[1], _q[2], _t2)) return 'full';
    hiY = _t2[1];
    var px = Math.abs(hiY - loY);
    var lim = LOWEND ? 140 : 90;
    return px >= lim ? 'full' : 'simple';
  }
  var _t2 = [0, 0];

  function drawDetectorOpaque(inst) {
    var model = meshDet.model, merged = meshDet.merged;
    var lod = lodFor(inst);
    if (lod === 'proxy') return;
    gl.uniformMatrix4fv(uS.uModel, false, inst.m);
    gl.uniform1f(uS.uFlash, 0);
    for (var gi = 0; gi < model.groups.length; gi++) {
      var g = model.groups[gi];
      if (g.alpha < 1) continue;              /* 半透明は後段 */
      /* 小さく写っているときは、基板と土台だけ描けば形は保てる */
      if (lod === 'simple' && g.id !== 'pcb' && g.id !== 'sensor' && g.id !== 'nano') continue;
      var parts = merged[g.id];
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i], k = p.layer;
        gl.polygonOffset(-1.0 * k, -8.0 * k / Math.max(inst.scale || 1, 0.25));
        gl.uniform4f(uS.uColor, p.c[0], p.c[1], p.c[2], 1);
        gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_SHORT, p.first * 2);
        drawCount++;
      }
    }
  }
  function drawDetectorScint(inst) {
    var model = meshDet.model, merged = meshDet.merged;
    gl.uniformMatrix4fv(uS.uModel, false, inst.m);
    gl.uniform1f(uS.uFlash, inst.flash || 0);
    for (var gi = 0; gi < model.groups.length; gi++) {
      var g = model.groups[gi];
      if (g.alpha >= 1) continue;
      var parts = merged[g.id];
      /* CADのシンチはほぼ無色で、暗い背景だと白っぽく飛ぶ。
         「青いプラスチック」と分かるように少し着色して描く。 */
      var tint = inst.scintTint;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        if (tint) gl.uniform4f(uS.uColor, tint[0], tint[1], tint[2], inst.scintAlpha || g.alpha);
        else gl.uniform4f(uS.uColor, p.c[0], p.c[1], p.c[2], inst.scintAlpha || g.alpha);
        gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_SHORT, p.first * 2);
        drawCount++;
      }
    }
  }

  function objCentre(o) {
    if (o.centre) return o.centre;
    var m = o.m || IDENT;
    return [m[12], m[13], m[14]];
  }
  function detCentre(d) {
    applyM(d.m, 0, 0.38, 0, _q);     /* シンチのおおよその中心 */
    return [_q[0], _q[1], _q[2]];
  }

  function drawTracks() {
    if (!scene.tracks) { lineVerts = 0; return; }
    var tr = scene.tracks();
    lineVerts = 0; pointVerts = 0;
    var li = 0, pi = 0, i;
    for (i = 0; i < tr.length && lineVerts + 2 <= LINE_CAP * 2; i++) {
      var t = tr[i];
      lineData[li++] = t.ax; lineData[li++] = t.ay; lineData[li++] = t.az;
      lineData[li++] = t.r; lineData[li++] = t.g; lineData[li++] = t.b; lineData[li++] = t.a0;
      lineData[li++] = t.bx; lineData[li++] = t.by; lineData[li++] = t.bz;
      lineData[li++] = t.r; lineData[li++] = t.g; lineData[li++] = t.b; lineData[li++] = t.a1;
      lineVerts += 2;
      if (t.dot && pointVerts < LINE_CAP) {
        pointData[pi++] = t.bx; pointData[pi++] = t.by; pointData[pi++] = t.bz;
        pointData[pi++] = t.r; pointData[pi++] = t.g; pointData[pi++] = t.b; pointData[pi++] = t.a1;
        pointVerts++;
      }
    }
    if (!lineVerts) return;

    gl.useProgram(pLine);
    gl.uniformMatrix4fv(uL.uProj, false, proj);
    gl.uniformMatrix4fv(uL.uView, false, view);
    gl.uniform1f(uL.uPointSize, Math.min(6 * dpr, 32));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);       /* 加算合成: 飛跡は互いを隠さない */
    gl.depthMask(false);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, lineData.subarray(0, li));
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
    gl.drawArrays(gl.LINES, 0, lineVerts);
    drawCount++;

    if (pointVerts) {
      gl.bindBuffer(gl.ARRAY_BUFFER, pointBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pointData.subarray(0, pi));
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
      gl.drawArrays(gl.POINTS, 0, pointVerts);
      drawCount++;
    }
    gl.disableVertexAttribArray(1);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.useProgram(pSolid);
  }

  function render(dt) {
    if (!gl || lost || !scene || !cssW) return;
    drawCount = 0;
    fitCamera();
    stepCam(dt);

    var ce = Math.cos(cam.el), se = Math.sin(cam.el);
    var ex = cam.tx + cam.dist * ce * Math.sin(cam.az);
    var ey = cam.ty + cam.dist * se;
    var ez = cam.tz + cam.dist * ce * Math.cos(cam.az);
    var rad = cam.r || cam.dist * 0.5;
    /* near/far はシーンを抱き込む。緩いと基板上の小物がZファイトする */
    m4persp(proj, cam.fov, Math.max(cssW / Math.max(cssH, 1), 0.2),
      Math.max(0.05, cam.dist - rad * 1.6), cam.dist + rad * 1.6);
    m4lookAt(view, ex, ey, ez, cam.tx, cam.ty, cam.tz);
    mul(pv, proj, view);

    gl.clearColor(0.078, 0.106, 0.180, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);            /* 規則4 */
    gl.enable(gl.POLYGON_OFFSET_FILL);

    gl.useProgram(pSolid);
    gl.uniformMatrix4fv(uS.uProj, false, proj);
    gl.uniformMatrix4fv(uS.uView, false, view);
    gl.uniform3f(uS.uKeyDir, 0.35, 0.72, 0.60);
    gl.uniform3f(uS.uFillDir, -0.55, 0.20, 0.45);
    gl.uniform3f(uS.uFlashColor, 0.86, 0.93, 1.0);

    var objs = scene.objects ? scene.objects() : [];
    var dets = scene.detectors ? scene.detectors() : [];
    var i, d;

    if (meshWorld && objs.length) {
      bindMesh(meshWorld);
      gl.polygonOffset(0, 0);
      for (i = 0; i < objs.length; i++) {
        var o = objs[i];
        if (o.hidden || (o.alpha != null && o.alpha < 1)) continue;
        gl.uniformMatrix4fv(uS.uModel, false, o.m || IDENT);
        gl.uniform1f(uS.uFlash, o.flash || 0);
        gl.uniform4f(uS.uColor, o.c[0], o.c[1], o.c[2], 1);
        gl.drawElements(gl.TRIANGLES, o.r.count, gl.UNSIGNED_SHORT, o.r.first * 2);
        drawCount++;
      }
    }

    if (meshDet && dets.length) {
      bindMesh(meshDet);
      for (d = 0; d < dets.length; d++) drawDetectorOpaque(dets[d]);
    }

    drawTracks();

    /* 半透明。明示バイアス付きで奥から手前へ（ドームは重心が原点なので必須） */
    var clear = [];
    for (i = 0; i < objs.length; i++) {
      if (objs[i].hidden) continue;
      if (objs[i].alpha != null && objs[i].alpha < 1) clear.push({ kind: 'obj', o: objs[i] });
    }
    for (d = 0; d < dets.length; d++) if (dets[d].lod !== 'proxy') clear.push({ kind: 'det', o: dets[d] });

    if (clear.length) {
      for (i = 0; i < clear.length; i++) {
        var it = clear[i];
        var cen = it.kind === 'det' ? detCentre(it.o) : objCentre(it.o);
        xform(view, cen[0], cen[1], cen[2], _p);
        it.z = _p[2] + (it.o.sortBias || 0);
      }
      clear.sort(function (a, b) { return a.z - b.z; });
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.enable(gl.CULL_FACE);
      for (i = 0; i < clear.length; i++) {
        var e2 = clear[i];
        if (e2.kind === 'det') {
          gl.cullFace(gl.BACK);
          bindMesh(meshDet);
          drawDetectorScint(e2.o);
        } else {
          bindMesh(meshWorld);
          gl.uniformMatrix4fv(uS.uModel, false, e2.o.m || IDENT);
          gl.uniform1f(uS.uFlash, e2.o.flash || 0);
          gl.uniform4f(uS.uColor, e2.o.c[0], e2.o.c[1], e2.o.c[2], e2.o.alpha);
          if (e2.o.twoSided) {
            gl.cullFace(gl.FRONT);
            gl.drawElements(gl.TRIANGLES, e2.o.r.count, gl.UNSIGNED_SHORT, e2.o.r.first * 2);
            drawCount++;
          }
          gl.cullFace(e2.o.inside ? gl.FRONT : gl.BACK);
          gl.drawElements(gl.TRIANGLES, e2.o.r.count, gl.UNSIGNED_SHORT, e2.o.r.first * 2);
          drawCount++;
        }
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
    }
    gl.polygonOffset(0, 0);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    placeChips();
    if (scene.onFrame2D) scene.onFrame2D(project, cssW, cssH);
  }

  /* ══════════════ ループ ══════════════ */
  function frame(now) {
    if (!raf) return;
    var dt = Math.min((now - tPrev) / 1000, 0.05);
    tPrev = now; tScene += dt;
    if (scene && scene.step) scene.step(dt, tScene);
    resize();
    render(dt);
    if (PERF) {
      perfEMA = perfEMA * 0.92 + (dt * 1000) * 0.08;
      if (perfEMA > 22) { perfBad++; if (perfBad > 45) { perfTier = Math.min(perfTier + 1, 2); perfBad = 0; } }
      else perfBad = 0;
      if (perfBox) perfBox.textContent = perfEMA.toFixed(1) + ' ms / ' + drawCount + ' draws / tier ' + perfTier;
    }
    raf = requestAnimationFrame(frame);
  }
  function start() {
    if (raf || window.ENGINE.REDUCED || !scene) return;
    tPrev = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function redraw() { if (!raf) { resize(); render(0); } }

  function setScene(s) {
    stop();
    scene = s;
    tScene = 0;
    cam.dragged = false;
    if (!s) return;
    cam.gaz = cam.az = s.azim != null ? s.azim : 0.6;
    cam.gel = cam.el = s.elev != null ? s.elev : 0.3;
    cam.azMin = s.azMin != null ? s.azMin : -Math.PI;
    cam.azMax = s.azMax != null ? s.azMax : Math.PI;
    setChips(s.chips || []);
    resize(true);
    fitCamera();
    cam.dist = cam.gdist;
    cam.tx = cam.gtx; cam.ty = cam.gty; cam.tz = cam.gtz;
    if (window.ENGINE.REDUCED) {
      /* 静止フレームでも粒子が居る状態にする（空のシーンはバグに見える） */
      if (s.staticFrame) s.staticFrame();
      resize(true);
      render(0);
    } else {
      start();
    }
  }

  /* 検査フック（?test のときだけ意味がある） */
  function probe() {
    if (!gl || !cssW) return null;
    render(0);
    var px = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, px);
    var seen = {}, clearN = 0, total = 0, hash = 0;
    var sx = Math.max(1, Math.floor(canvas.width / 32)), sy = Math.max(1, Math.floor(canvas.height / 32));
    for (var y = 0; y < canvas.height; y += sy) {
      for (var x = 0; x < canvas.width; x += sx) {
        var o = (y * canvas.width + x) * 4;
        var key = ((px[o] >> 3) << 10) | ((px[o + 1] >> 3) << 5) | (px[o + 2] >> 3);
        seen[key] = 1; total++;
        if (Math.abs(px[o] - 20) < 8 && Math.abs(px[o + 1] - 27) < 8 && Math.abs(px[o + 2] - 46) < 8) clearN++;
        hash = (hash * 31 + key) | 0;
      }
    }
    return {
      hex: (hash >>> 0).toString(16),
      distinctColors: Object.keys(seen).length,
      clearFraction: clearN / Math.max(total, 1),
      lineVerts: lineVerts,
      draws: drawCount
    };
  }

  window.GL3 = {
    available: available,
    boot: boot,
    attach: attach,
    setScene: setScene,
    scene: function () { return scene; },
    redraw: redraw,
    start: start,
    stop: stop,
    resize: resize,
    meshBuilder: meshBuilder,
    setWorld: function (m) { meshWorld = m; },
    host: function () { return host; },
    svg: function () { return svg; },
    size: function () { return [cssW, cssH]; },
    project: project,
    setChipText: setChipText,
    refreshChips: refreshChips,
    cam: cam,
    lowend: LOWEND,
    lineCap: LINE_CAP,
    seed: SEED ? +SEED : null,
    detModel: function () { return meshDet && meshDet.model; },
    mat: { persp: m4persp, lookAt: m4lookAt, mul: mul, xform: xform, ident: ident, trs: trs, apply: applyM },
    perfBox: function (el) { perfBox = el; },
    ready: function () { return booted && !lost; },
    __probe: probe,
    __lineVertCount: function () { return lineVerts; },
    __drawCount: function () { return drawCount; }
  };
})();
