#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
宇宙線ミューオンによる建物スラブ厚推定
=====================================

Garden Central Towers (アルゼンチン・ネウケン, 28階建て) の
最上階(28F) と 1階 で測定した宇宙線データを解析し、
2点間のコンクリート総厚および1層あたりの床スラブ厚を推定する。

物理モデル
----------
1. エネルギー損失 : Bethe-Bloch をコンクリートに適用し CSDA 飛程を数値積分
2. 一次スペクトル : Reyna (2006) の海面ミューオン運動量スペクトル
                    Phi(p,th) = cos^3(th) * Phi_v(p*cos(th))
3. 天頂角積分     : 斜め入射の実効厚 X = rho*d/cos(th) を考慮し
                    acceptance cos^n(th) 重みで th = 0..85 deg を積分

出力
----
  data.json  : HTML レポートに埋め込むデータ一式
  標準出力   : 人が読める解析サマリ

使い方
------
  python analysis.py
"""

import base64
import io
import json
import os
import re
import sys
import numpy as np

try:
    from scipy.optimize import brentq
    from scipy import stats as sps
    HAVE_SCIPY = True
except ImportError:                                    # scipy 無しでも動くようにする
    HAVE_SCIPY = False

HERE = os.path.dirname(os.path.abspath(__file__))

# ============================================================================
#  設定
# ============================================================================
SITES = [
    dict(key="top", label="最上階 (28F)", short="28F",
         file="CosmicRay_2026-08-08_03-39-51.dat"),
    dict(key="g1",  label="1階",          short="1F",
         file="CosmicRay_2026-08-08_03-56-42.dat"),
]

BUILDING   = "Garden Central Towers (アルゼンチン・ネウケン)"
N_FLOORS   = 28          # 建物の階数
N_SLABS    = N_FLOORS - 1  # 28F と 1F の間の床スラブ枚数 = 27
ROOF_CM    = 20.0        # 最上階検出器の上にある屋根スラブの想定厚 [cm]

# コンクリートの物性 (Portland concrete)
RHO_CONCRETE = 2.3       # g/cm^3
ZA_CONCRETE  = 0.50932   # <Z/A>
I_CONCRETE   = 135.2     # 平均励起エネルギー [eV]

# 検出器 (Accel Kitchen / CosmicWatch 標準)
SCINT_SIDE = 5.0         # シンチレータ一辺 [cm]
I0_VERTICAL = 70e-4      # 鉛直ミューオン強度 /cm^2/s/sr (= 70 /m^2/s/sr)

# 物理定数
M_MU = 105.6583745       # ミューオン質量 [MeV]
M_E  = 0.51099895        # 電子質量 [MeV]
K_BB = 0.307075          # Bethe-Bloch 係数 [MeV cm^2/mol]


# ============================================================================
#  データ読み込み
# ============================================================================
def load_dat(path):
    """検出器の .dat (TSV) を読む。ヘッダは '#' 始まり。

    列: Event / PC_Timestamp / Time[ms] / ADC / Vadc[mV] / Deadtime[ms] /
        Temp[C] / Mode[0:Master,1:Slave]
    """
    out = []
    with open(path, encoding="utf-8", errors="replace") as fh:
        for line in fh:
            if line.startswith("#") or not line.strip():
                continue
            p = line.rstrip("\n").split("\t")
            if len(p) < 8:
                continue
            out.append(dict(ev=int(p[0]), ts=p[1], t_ms=float(p[2]),
                            adc=int(p[3]), vadc=float(p[4]),
                            dead_ms=float(p[5]), temp=float(p[6]),
                            mode=int(p[7])))
    return out


def rate_of(evts):
    """生存時間補正した計数率を返す。

    生存時間 = (t_last - t_first) - (deadtime_last - deadtime_first)
    最初のイベントで時計を started させるので、区間数 N = len-1 が
    生存時間に対応する不偏な計数となる。
    """
    if len(evts) < 2:
        return None
    t0, t1 = evts[0]["t_ms"], evts[-1]["t_ms"]
    d0, d1 = evts[0]["dead_ms"], evts[-1]["dead_ms"]
    span = (t1 - t0) / 1000.0
    dead = (d1 - d0) / 1000.0
    live = span - dead
    n = len(evts) - 1
    return dict(n=n, n_events=len(evts), span_s=span, dead_s=dead, live_s=live,
                rate_hz=n / live, err_hz=np.sqrt(n) / live,
                rate_min=n / live * 60.0, err_min=np.sqrt(n) / live * 60.0,
                dead_frac=dead / span)


# ============================================================================
#  物理: Bethe-Bloch → CSDA 飛程
# ============================================================================
def dedx_concrete(T):
    """コンクリート中のミューオンの阻止能 dE/dx [MeV cm^2/g]。T は運動エネルギー [MeV]。"""
    T = np.asarray(T, dtype=float)
    E = T + M_MU
    gamma = E / M_MU
    beta2 = 1.0 - 1.0 / gamma**2
    t_max = (2 * M_E * beta2 * gamma**2
             / (1 + 2 * gamma * M_E / M_MU + (M_E / M_MU) ** 2))
    i_mev = I_CONCRETE * 1e-6
    return (K_BB * ZA_CONCRETE / beta2
            * (0.5 * np.log(2 * M_E * beta2 * gamma**2 * t_max / i_mev**2) - beta2))


# 飛程テーブル (1 MeV .. 200 GeV)
_T_GRID = np.logspace(0.0, np.log10(2e5), 4000)
_R_GRID = np.concatenate([[0.0], np.cumsum(
    0.5 * (1.0 / dedx_concrete(_T_GRID)[1:] + 1.0 / dedx_concrete(_T_GRID)[:-1])
    * np.diff(_T_GRID))])          # g/cm^2


def tmin_to_cross(x_gcm2):
    """厚さ x [g/cm^2] を貫通するのに必要な最小運動エネルギー [MeV]。"""
    return np.interp(x_gcm2, _R_GRID, _T_GRID)


# ============================================================================
#  物理: Reyna (2006) 海面ミューオン運動量スペクトル
# ============================================================================
_REYNA_C = [0.00253, 0.2455, 1.288, -0.2555, 0.0209]


def phi_vertical(zeta):
    """鉛直方向の微分強度 [/cm^2/s/sr/(GeV/c)]。zeta = p*cos(theta) [GeV/c]。"""
    zeta = np.maximum(zeta, 1e-3)
    lg = np.log10(zeta)
    c = _REYNA_C
    return c[0] * zeta ** (-(c[1] + c[2] * lg + c[3] * lg**2 + c[4] * lg**3))


_P_GRID = np.logspace(np.log10(0.02), np.log10(2000.0), 1500)   # GeV/c


def transmitted_rate(d_cm, n_exp=3, th_max_deg=85.0, n_th=400):
    """厚さ d [cm] のコンクリートを貫通して検出器に届くミューオンの相対計数率。

    acceptance は cos^n_exp(theta) で近似する。
    """
    th = np.linspace(0.0, np.deg2rad(th_max_deg), n_th)
    total = 0.0
    for t in th:
        ct = np.cos(t)
        x = RHO_CONCRETE * d_cm / ct                 # 斜め入射の実効質量厚 [g/cm^2]
        e_min = tmin_to_cross(x) + M_MU              # 全エネルギー [MeV]
        p_min = np.sqrt(max(e_min**2 - M_MU**2, 0.0)) / 1000.0   # GeV/c
        sel = _P_GRID >= p_min
        if not sel.any():
            continue
        integ = np.trapezoid(ct**3 * phi_vertical(_P_GRID[sel] * ct), _P_GRID[sel])
        total += integ * ct**n_exp * np.sin(t)
    return total * (th[1] - th[0])


def solve_thickness(ratio, roof_cm=ROOF_CM, n_exp=3):
    """観測された透過率 ratio を与えるコンクリート厚 [cm] を逆算する。

    最上階の検出器の上にも屋根 roof_cm があるので、
    比較すべきは rate(roof + d) / rate(roof)。
    """
    base = transmitted_rate(roof_cm, n_exp)

    def f(d):
        return transmitted_rate(roof_cm + d, n_exp) / base - ratio

    if ratio >= 1.0:
        return 0.0
    try:
        if HAVE_SCIPY:
            return brentq(f, 0.05, 5000.0)
        # scipy 無し: 二分法を自前で
        lo, hi = 0.05, 5000.0
        for _ in range(200):
            mid = 0.5 * (lo + hi)
            if f(mid) > 0:
                lo = mid
            else:
                hi = mid
        return 0.5 * (lo + hi)
    except ValueError:
        return float("nan")


# ============================================================================
#  検出器の幾何アクセプタンス (モンテカルロ)
# ============================================================================
def telescope_acceptance(gap_cm, side_cm=SCINT_SIDE, n=400000, seed=1):
    """平行に置いた2枚の正方形シンチレータの幾何ファクタ G [cm^2 sr] (cos^2 分布)。"""
    rng = np.random.default_rng(seed)
    x1 = rng.uniform(-side_cm / 2, side_cm / 2, n)
    y1 = rng.uniform(-side_cm / 2, side_cm / 2, n)
    x2 = rng.uniform(-side_cm / 2, side_cm / 2, n)
    y2 = rng.uniform(-side_cm / 2, side_cm / 2, n)
    r = np.hypot(x2 - x1, y2 - y1)
    th = np.arctan2(r, gap_cm)
    return (side_cm**2) ** 2 / gap_cm**2 * np.mean(np.cos(th) ** 4)


# ============================================================================
#  図版・写真の埋め込み（HTML を自己完結にするため base64 で内包する）
# ============================================================================
ICHEP = r"F:\Document\Research\conference\ICHEP2026\assets\img"
PHOTO_DIR = os.path.join(HERE, "photo")


def encode_photo(path, max_w=1200, quality=75, crop=None):
    """写真を縮小・圧縮して data URI にする。crop=(l,t,r,b) は元画素での切り抜き。"""
    try:
        from PIL import Image
    except ImportError:
        return None
    if not os.path.exists(path):
        return None
    im = Image.open(path)
    im = im.convert("RGB")
    if crop:
        im = im.crop(crop)
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=quality, optimize=True, progressive=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


def load_detector_svg():
    """検出器の注釈つき図を読み込み、<text> に data-l 連番を振って多言語化できるようにする。"""
    path = os.path.join(ICHEP, "detector-labelled.svg")
    if not os.path.exists(path):
        return None
    svg = open(path, encoding="utf-8").read()
    svg = re.sub(r"<\?xml[^>]*\?>\s*", "", svg)
    n = [0]

    def tag(m):
        out = m.group(0)[:-1] + f' data-l="{n[0]}">'
        n[0] += 1
        return out

    svg = re.sub(r"<text\b[^>]*>", tag, svg)
    # インライン SVG の <style> は文書全体に効いてしまうので、必ず #det-plate 配下に限定する
    def scope(m):
        rules = m.group(1)
        rules = re.sub(r"(^|\})\s*([^{}@]+)\{",
                       lambda r: r.group(1) + " " + ", ".join(
                           "#det-plate " + s.strip() for s in r.group(2).split(",")) + "{",
                       rules)
        return "<style>" + rules + "</style>"
    svg = re.sub(r"<style>(.*?)</style>", scope, svg, flags=re.S)
    # 日本語・スペイン語のラベルは英語より長いので、左右に余白を足し文字を少し小さくする
    svg = svg.replace('viewBox="0 0 927 350"', 'viewBox="-96 0 1080 350"')
    svg = svg.replace('<rect width="927" height="350" fill="#fff"/>',
                      '<rect x="-96" y="0" width="1080" height="350" fill="#fff"/>')
    svg = svg.replace("font-size: 24.69px", "font-size: 22px")
    svg = svg.replace("<svg ", '<svg style="width:100%;height:auto;display:block" ', 1)
    return svg


def build_assets(log):
    a = {}
    a["photo_setup"] = encode_photo(os.path.join(PHOTO_DIR, "MHXD7847.JPG"),
                                    crop=(0, 0, 3380, 2160))
    a["photo_1f"] = encode_photo(os.path.join(PHOTO_DIR, "IMG_20260807_160623.jpg"))
    a["detector_cad"] = encode_photo(os.path.join(ICHEP, "cosmic-ray-detector-v2.png"),
                                     max_w=900, quality=80)
    a["detector_svg"] = load_detector_svg()
    for k, v in a.items():
        log(f"  {k:14s} : " + ("なし" if not v else f"{len(v)/1024:7.1f} KB"))
    return {k: v for k, v in a.items() if v}


# ============================================================================
#  メイン
# ============================================================================
def main():
    out = dict(building=BUILDING, n_floors=N_FLOORS, n_slabs=N_SLABS,
               roof_cm=ROOF_CM, rho_concrete=RHO_CONCRETE,
               scint_side_cm=SCINT_SIDE, sites=[])

    say = []

    def p(s=""):
        say.append(s)
        print(s)

    p("=" * 74)
    p(" 宇宙線ミューオンによる建物スラブ厚推定")
    p(" " + BUILDING + f"  {N_FLOORS}階建て / 間のスラブ {N_SLABS} 層")
    p("=" * 74)

    # ---- 各測定点 --------------------------------------------------------
    per = {}
    for site in SITES:
        path = os.path.join(HERE, site["file"])
        evts = load_dat(path)
        master = [e for e in evts if e["mode"] == 0]
        slave  = [e for e in evts if e["mode"] == 1]

        r_m = rate_of(master)
        r_s = rate_of(slave)
        per[site["key"]] = dict(slave=slave, r_s=r_s, r_m=r_m)

        t0 = slave[0]["t_ms"]
        d0 = slave[0]["dead_ms"]
        # 生存時間ベースの相対時刻 (デッドタイムを除いた「実際に測っていた時間」)
        ev_rows = [[round((e["t_ms"] - t0) / 1000.0, 3),
                    round(((e["t_ms"] - t0) - (e["dead_ms"] - d0)) / 1000.0, 3),
                    e["adc"], round(e["vadc"], 1), round(e["temp"], 1)]
                   for e in slave]

        adc = np.array([e["adc"] for e in slave], dtype=float)
        # 生存時間補正した到来間隔
        tt = np.array([e["t_ms"] for e in slave]) / 1000.0
        dd = np.array([e["dead_ms"] for e in slave]) / 1000.0
        gaps = np.diff(tt) - np.diff(dd)

        # 一定レートの検定 (生存時間を6等分)
        live = r_s["live_s"]
        lt = (tt - tt[0]) - (dd - dd[0])
        nb = 6
        hist, _ = np.histogram(lt, np.linspace(0, live, nb + 1))
        expct = len(slave) / nb
        chi2 = float(((hist - expct) ** 2 / expct).sum())

        ks_p = None
        if HAVE_SCIPY:
            ks_p = float(sps.kstest(gaps, "expon", args=(0, gaps.mean())).pvalue)

        # 120秒窓のレート推移
        rel = (tt - tt[0])
        windows = []
        w = 120.0
        for lo in np.arange(0, rel[-1] + 1e-9, w):
            k = int(((rel >= lo) & (rel < lo + w)).sum())
            windows.append([float(lo), float(min(lo + w, rel[-1])), k])

        s_out = dict(
            key=site["key"], label=site["label"], short=site["short"],
            file=site["file"],
            utc_start=slave[0]["ts"], utc_end=slave[-1]["ts"],
            slave=dict(n_events=r_s["n_events"], n=r_s["n"],
                       live_s=round(r_s["live_s"], 2),
                       span_s=round(r_s["span_s"], 2),
                       dead_s=round(r_s["dead_s"], 2),
                       dead_frac=round(r_s["dead_frac"], 5),
                       rate_hz=r_s["rate_hz"], err_hz=r_s["err_hz"],
                       rate_min=r_s["rate_min"], err_min=r_s["err_min"]),
            master=dict(n_events=r_m["n_events"], live_s=round(r_m["live_s"], 3),
                        rate_hz=r_m["rate_hz"], rate_min=r_m["rate_min"]),
            events=ev_rows,
            adc=dict(mean=float(adc.mean()), median=float(np.median(adc)),
                     min=int(adc.min()), max=int(adc.max()),
                     n_sat=int((adc >= 4095).sum())),
            gaps=[round(float(g), 3) for g in gaps],
            gap_mean=float(gaps.mean()),
            chi2=chi2, chi2_ndf=nb - 1, chi2_bins=[int(h) for h in hist],
            ks_p=ks_p,
            windows=windows,
            temp=dict(min=float(min(e["temp"] for e in slave)),
                      max=float(max(e["temp"] for e in slave)),
                      start=slave[0]["temp"], end=slave[-1]["temp"]),
        )
        out["sites"].append(s_out)

        p("")
        p(f"[{site['label']}]  {site['file']}")
        p(f"  Master(単独計数)  : {r_m['n_events']:3d} events / {r_m['live_s']:6.2f} s"
          f"  -> {r_m['rate_hz']:.3f} Hz")
        p(f"  Slave (同時計数)  : {r_s['n_events']:3d} events / {r_s['live_s']:6.2f} s"
          f"  (deadtime {r_s['dead_frac']*100:.2f}%)")
        p(f"    計数率 = {r_s['rate_min']:.3f} +- {r_s['err_min']:.3f} /min"
          f"   ({r_s['rate_hz']:.5f} Hz)")
        p(f"    Master/Slave 比 = {r_m['rate_hz']/r_s['rate_hz']:.1f} 倍"
          f"  -> コインシデンスがノイズを除去")
        p(f"    ADC : median={np.median(adc):.0f} mean={adc.mean():.0f}"
          f" max={int(adc.max())}  飽和={int((adc>=4095).sum())}")
        p(f"    一定レート検定 chi2/ndf = {chi2:.2f}/{nb-1}   bins={list(hist)}")
        if ks_p is not None:
            p(f"    到来間隔 KS検定 vs 指数分布 : p = {ks_p:.3f}")
        p(f"    温度 : {s_out['temp']['min']:.1f} - {s_out['temp']['max']:.1f} degC")

    # ---- 透過率 ----------------------------------------------------------
    rt = per["top"]["r_s"]
    r1 = per["g1"]["r_s"]
    ratio = r1["rate_hz"] / rt["rate_hz"]
    rel_err = float(np.hypot(1 / np.sqrt(rt["n"]), 1 / np.sqrt(r1["n"])))
    ratio_err = ratio * rel_err
    sigma = (rt["rate_hz"] - r1["rate_hz"]) / np.hypot(rt["err_hz"], r1["err_hz"])

    # 比の厳密な95%信頼区間 (二項分布の Clopper-Pearson を生存時間比でスケール)
    if HAVE_SCIPY:
        k, n = r1["n"], r1["n"] + rt["n"]
        blo = sps.beta.ppf(0.025, k, n - k + 1)
        bhi = sps.beta.ppf(0.975, k + 1, n - k)
        f = rt["live_s"] / r1["live_s"]
        ci_lo, ci_hi = blo / (1 - blo) * f, bhi / (1 - bhi) * f
    else:
        ci_lo, ci_hi = ratio - 1.96 * ratio_err, ratio + 1.96 * ratio_err

    p("")
    p("-" * 74)
    p(f"透過率 1F / 28F = {ratio:.4f} +- {ratio_err:.4f}   (減衰 {100*(1-ratio):.1f}%)")
    p(f"  有意度 = {sigma:.2f} sigma ,  厳密95%CI = {ci_lo:.3f} - {ci_hi:.3f}")

    # ---- 厚み推定 --------------------------------------------------------
    p("")
    p("コンクリート厚の逆算 (Bethe-Bloch + Reyna スペクトル + 天頂角積分)")
    d_best = solve_thickness(ratio)
    d_lo   = solve_thickness(min(ci_hi, 0.999))     # 透過率が高い = 薄い
    d_hi   = solve_thickness(ci_lo)
    p(f"  2点間コンクリート総厚 = {d_best:.0f} cm  ({d_best/100:.2f} m)")
    p(f"    95%CI : {d_lo:.0f} - {d_hi:.0f} cm")
    p(f"    質量厚 : {d_best*RHO_CONCRETE:.0f} g/cm^2 = {d_best*RHO_CONCRETE/100:.1f} m.w.e.")
    p(f"  1層あたり ({N_SLABS} 層) = {d_best/N_SLABS:.1f} cm"
      f"   [95%CI {d_lo/N_SLABS:.1f} - {d_hi/N_SLABS:.1f} cm]")

    # 屋根厚の仮定に対する感度
    roof_scan = []
    for roof in (0.0, 10.0, 20.0, 30.0, 50.0):
        d = solve_thickness(ratio, roof_cm=roof)
        roof_scan.append([roof, round(d, 1), round(d / N_SLABS, 2)])
    p(f"  屋根厚の仮定に対する感度 : " +
      ", ".join(f"{r[0]:.0f}cm->{r[1]:.0f}cm" for r in roof_scan))

    # acceptance の仮定に対する感度 (cos^n)
    acc_scan = []
    for n_exp in (2, 3, 4, 6):
        d = solve_thickness(ratio, n_exp=n_exp)
        acc_scan.append([n_exp, round(d, 1)])
    spread = (max(a[1] for a in acc_scan) - min(a[1] for a in acc_scan)) / d_best
    p(f"  acceptance cos^n の仮定に対する感度 : " +
      ", ".join(f"n={a[0]}->{a[1]:.0f}cm" for a in acc_scan) +
      f"   (ばらつき {100*spread:.1f}%)")

    # 系統: 1F 冒頭を除外した場合
    sysn = []
    for cut in (0, 60, 120):
        s = per["g1"]["slave"]
        t0 = s[0]["t_ms"]
        sub = [e for e in s if (e["t_ms"] - t0) / 1000.0 >= cut]
        rr = rate_of(sub)
        rat = rr["rate_hz"] / rt["rate_hz"]
        dd_ = solve_thickness(rat)
        sysn.append([cut, rr["n"], round(rr["rate_min"], 3), round(rat, 4),
                     round(dd_, 1), round(dd_ / N_SLABS, 2)])
        p(f"  [系統] 1F 冒頭 {cut:3d} 秒を除外 : 比={rat:.3f}"
          f" -> 総厚 {dd_:.0f} cm, 1層 {dd_/N_SLABS:.1f} cm")

    # ---- 透過率カーブ (HTML 埋め込み用ルックアップテーブル) ----------------
    d_grid = list(range(0, 1005, 10))
    base_roof = transmitted_rate(ROOF_CM)
    base_bare = transmitted_rate(0.0)
    curve_rel  = [round(transmitted_rate(ROOF_CM + d) / base_roof, 5) for d in d_grid]
    curve_bare = [round(transmitted_rate(float(d)) / base_bare, 5) for d in d_grid]

    # ---- 検出器の妥当性チェック ------------------------------------------
    p("")
    p("検出器の妥当性チェック (実測レートから幾何アクセプタンスを逆算)")
    acc_rows = []
    for gap in (2, 3, 4, 5, 7, 10):
        g = telescope_acceptance(float(gap))
        acc_rows.append([gap, round(float(g), 2), round(float(I0_VERTICAL * g * 60), 3)])
        p(f"  間隔 {gap:4.1f} cm : G = {g:6.2f} cm^2 sr -> 予測 {I0_VERTICAL*g*60:5.2f} /min")
    g_implied = rt["rate_hz"] / I0_VERTICAL
    p(f"  実測 28F = {rt['rate_min']:.2f} /min -> G = {g_implied:.1f} cm^2 sr"
      f"  => 間隔 約 4-5 cm (2台重ねの実機と一致)")

    # ---- 測定時間 vs 精度 -------------------------------------------------
    p("")
    p("必要な測定時間 (1層あたりの厚みの 1 sigma 幅)")
    time_rows = []
    # 1行目は今回の実測そのもの（投影値ではなく実際のイベント数を使う）
    for hrs, n_t, n_1, rel in (
            [0.2, rt["n"], r1["n"], rel_err],
            *[[h, rt["rate_hz"] * 3600 * h, r1["rate_hz"] * 3600 * h, None]
              for h in (1, 3, 6, 12, 24)]):
        if rel is None:
            rel = float(np.hypot(1 / np.sqrt(n_t), 1 / np.sqrt(n_1)))
        lo = solve_thickness(min(ratio * (1 + rel), 0.999)) / N_SLABS
        hi = solve_thickness(ratio * (1 - rel)) / N_SLABS
        time_rows.append([hrs, int(n_t), int(n_1), round(100 * rel, 2),
                          round(lo, 2), round(hi, 2)])
        p(f"  {hrs:5.1f} h : N = {n_t:5.0f} / {n_1:5.0f}   比 +-{100*rel:4.1f}%"
          f"   -> 1層 {lo:5.1f} - {hi:5.1f} cm")

    # ---- 飛程の参考値 -----------------------------------------------------
    range_rows = []
    for t_mev in (100, 200, 500, 1000, 2000, 5000):
        r_g = float(np.interp(t_mev, _T_GRID, _R_GRID))
        range_rows.append([t_mev, round(r_g, 1), round(r_g / RHO_CONCRETE, 1)])

    # ---- JSON 出力 --------------------------------------------------------
    out.update(
        ratio=dict(value=ratio, err=ratio_err, rel_err=rel_err,
                   sigma=float(sigma), ci_lo=float(ci_lo), ci_hi=float(ci_hi),
                   attenuation_pct=100 * (1 - ratio)),
        thickness=dict(total_cm=d_best, total_lo_cm=d_lo, total_hi_cm=d_hi,
                       per_slab_cm=d_best / N_SLABS,
                       per_slab_lo_cm=d_lo / N_SLABS,
                       per_slab_hi_cm=d_hi / N_SLABS,
                       mwe=d_best * RHO_CONCRETE / 100.0,
                       gcm2=d_best * RHO_CONCRETE,
                       roof_scan=roof_scan, acc_scan=acc_scan,
                       acc_spread_pct=100 * spread,
                       syst_cut=sysn),
        curve=dict(d_cm=d_grid, t_rel=curve_rel, t_bare=curve_bare),
        acceptance=dict(rows=acc_rows, implied_G=float(g_implied),
                        i0_vertical=I0_VERTICAL),
        runtime=dict(rows=time_rows),
        muon_range=dict(rows=range_rows),
    )

    json_txt = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    json_path = os.path.join(HERE, "data.json")
    with open(json_path, "w", encoding="utf-8") as fh:
        fh.write(json_txt)

    p("")
    p("図版・写真の埋め込み")
    assets = build_assets(p)
    assets_txt = json.dumps(assets, ensure_ascii=False, separators=(",", ":"))

    p("")
    p("-" * 74)
    p(f"data.json          : {os.path.getsize(json_path)/1024:6.1f} KB")

    # ---- HTML レポートの生成 ---------------------------------------------
    tpl_path = os.path.join(HERE, "report-template.html")
    rep_path = os.path.join(HERE, "index.html")
    if os.path.exists(tpl_path):
        with open(tpl_path, encoding="utf-8") as fh:
            tpl = fh.read()
        missing = [k for k in ("__DATA_JSON__", "__ASSETS_JSON__") if k not in tpl]
        if missing:
            p(f"警告: テンプレートに {', '.join(missing)} が見つかりません。HTML は生成しませんでした。")
        else:
            # </script> がデータ中に現れても HTML を壊さないようにエスケープ
            html = tpl.replace("__DATA_JSON__", json_txt.replace("</", "<\\/"))
            html = html.replace("__ASSETS_JSON__", assets_txt.replace("</", "<\\/"))
            with open(rep_path, "w", encoding="utf-8") as fh:
                fh.write(html)
            p(f"index.html         : {os.path.getsize(rep_path)/1024:6.1f} KB  <- 完成したレポート")
    else:
        p("警告: report-template.html が見つかりません。HTML は生成しませんでした。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
