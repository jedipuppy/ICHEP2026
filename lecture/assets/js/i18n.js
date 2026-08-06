/* ============================================================
 * i18n.js — 日本語 / English / Español の切り替え
 *
 *   ・辞書は ja / en / es の3本。キーは平坦なドット区切り。
 *     値は文字列か、引数を取る関数（数値を埋め込む文言）。
 *   ・静的な HTML は data-i18n（textContent）/ data-i18n-html（innerHTML）/
 *     data-i18n-attr（"属性:キー" をカンマ区切り）で印を付ける。
 *     I18N.apply() が文書全体を歩いて貼り替える。
 *   ・動的に作る文字列は T('キー', 引数…) をその都度呼ぶ。
 *     言語が変わったら I18N.onChange で登録した再描画が走る。
 *   ・初期言語: ?lang= → 保存値 → ブラウザの言語
 *     （ja → 日本語、es → スペイン語、それ以外は英語）。
 *
 * 他のスクリプトより先に読み込むこと（window.I18N / window.T を張る）。
 * ============================================================ */
(function () {
  'use strict';

  var STORE = 'l2lang';
  var LANGS = { ja: 1, en: 1, es: 1 };

  /* ---------- 辞書 ----------
     ja / en / es でキーの集合は必ず一致させる。
     欠けたキーは FALL の順にたどる（虫食いでも空欄にはしない）。 */
  var DICT = {

    /* ══════════════ 日本語 ══════════════ */
    ja: {
      'doc.title': '初期講習 3Dビュー — どう置いて、何を測る？ | 加速キッチン',
      'doc.desc': '宇宙線探究の4つの課題を、検出器の3Dモデルで1画面ずつ見せるビジュアル版。',

      /* ── ヘッダー・ナビ ── */
      'hdr.brand': '初期講習',
      'hdr.brandSub': '3Dビュー',
      'hdr.manual': 'くわしい手順',
      'hdr.manualTitle': '読み物版のくわしい手順を開く',
      'lang.group': '表示言語',
      'lang.ja': '日本語',
      'lang.en': 'English',
      'lang.es': 'Español',
      'nav.aria': '課題を選ぶ',

      'tab.cover.em': 'とびら', 'tab.cover.name': '課題一覧',
      'tab.cosmic.em': '準備1', 'tab.cosmic.name': '宇宙線',
      'tab.det.em': '準備2', 'tab.det.name': 'しくみ',
      'tab.sig.em': '準備3', 'tab.sig.name': '信号処理',
      'tab.intro.em': '準備4', 'tab.intro.name': 'はじめに',
      'tab.floors.em': '課題A', 'tab.floors.name': 'フロア数',
      'tab.zenith.em': '課題B', 'tab.zenith.name': '天頂角',
      'tab.shield.em': '課題C', 'tab.shield.name': '遮へい',
      'tab.distance.em': '課題D', 'tab.distance.name': '距離',

      /* ── 扉 ── */
      'cover.premise': '検出器を<b>どう置いて、何を測るか</b>。まず<b>何を測るのか</b>と<b>しくみ</b>を知り、そのうえで<b>4つの課題</b>を測ろう。',
      'cover.stepsLead': 'まず、ここから',
      'cover.stepRay': '宇宙線とは',
      'cover.stepDet': '検出器のしくみ',
      'cover.stepSig': '信号処理',
      'cover.stepHist': 'ADCヒストグラム',
      'cover.a.sub': '同じ検出器を、階だけ変えて置く。届くミュオンの数はどう変わる？',
      'cover.b.sub': '2台を重ねて傾ける。斜めから来るミュオンはどれくらい減る？',
      'cover.c.sub': '線源との間にアルミ板。β線とγ線で通り抜け方はどう違う？',
      'cover.d.sub': '線源を遠ざけると、検出器に届く量はどう減っていく？',

      /* ── 各画面の前提文 ── */
      'premise.cosmic': '宇宙線は<b>遠い宇宙から降ってくる粒子</b>。大気にぶつかって<b>空気シャワー</b>になり、地表まで来るのは<b>ミュオン</b>。それをこれから測る。',
      'premise.det': '粒子が<b>プラスチックを光らせ</b>、その光を<b>SiPM が電気に変え</b>、基板が数える。この一本道が検出器の中身。',
      'premise.sig': '電気のパルスは<b>増幅 → ピークホールド → しきい値</b>を通って、はじめて1つの<b>ADC値</b>になる。それを積み上げたものがヒストグラム。',
      'premise.intro': '検出器に粒子が入ると、中のプラスチックが光る。その光の大きさを数えたものが<b>ADCヒストグラム</b>。',
      'premise.floors': '<b>同じ検出器を、階だけ変えて置く。</b>上にあるコンクリートが厚いほど、届くミュオンは減る。',
      'premise.zenith': '<b>2台を重ねて傾ける。</b>その向きから来たミュオンだけが2台を貫き、斜めほど厚い大気を通ってくる。',
      'premise.shield': '<b>線源と検出器の間にアルミ板を入れる。</b>β線は板で止まり、γ線は通り抜ける。',
      'premise.distance': '<b>線源を遠ざける。</b>出ている量は同じでも、検出器に当たるぶんは距離の2乗で減っていく。',

      /* ── 極小画面 ── */
      'toosmall.h': '画面が小さすぎます',
      'toosmall.p': '端末を横向きにするか、大きな画面で開いてください。',
      'toosmall.link': '読み物版を開く →',

      /* ── 測定シミュレータ ── */
      'sim.label': '測定',
      'sim.dur.10': '10分',
      'sim.dur.60': '60分',
      'sim.dur.night': 'ひと晩',
      'sim.go': '測定する',
      'sim.clear': '消す',
      'sim.hint': '「測定する」を押すと結果がグラフに増えます。同じ条件でも毎回少しズレます。',
      'sim.cleared': '測定点を消しました。',
      'sim.result': function (label, dur, n, rate, err) {
        return '<b>' + label + '</b> を ' + dur + ' → <b>' + n + '</b> カウント　' +
          rate + ' ± ' + err + ' /分';
      },

      /* ── 初回ヒント ── */
      'hint.cosmic': 'スライダーで旅のどこへでも行けます',
      'hint.intro': 'ドラッグで回せます',
      'hint.floors': '階をタップすると検出器が移動します',
      'hint.zenith': '検出器をドラッグして傾けられます',
      'hint.shield': '板の枚数を変えてみよう',
      'hint.distance': '線源をドラッグして動かせます',

      /* ── WebGL が無いとき ── */
      'fb.note': 'この端末では3D表示が使えないため、簡易版を表示しています。',
      'fb.link': '読み物版で見る →',

      /* ── 共通 ── */
      'card.exp': '期待されるレート',
      'unit.perMin': '/分',
      'chart.bg': 'バックグラウンド',

      /* ══ 準備1: 宇宙線とは ══
         超新星で生まれた粒子1個を、手のひらまで切らずに追う。
         6章ぶんの題（.t）と、その章にいるあいだ出る解説（.d）。 */
      'cr.ch0.t': '超新星で生まれる',
      'cr.ch0.d': '重い星が一生の最後に爆発する。あとに残った<b>衝撃波</b>が、まわりの陽子を何度も跳ね返して光の速さ近くまで加速する。宇宙線の大もとはこれ。',
      'cr.ch1.t': '銀河を旅する',
      'cr.ch1.d': '銀河の磁場に何度も曲げられ、<b>まっすぐには来ない</b>。数百万年さまよってから地球へ。だから、どの向きからも同じだけ降ってくる。',
      'cr.ch2.t': '太陽系に入る',
      'cr.ch2.d': '太陽も粒子を吹き出しているが、こちらは<b>ずっとエネルギーが低い</b>。地表まで届くミュオンのもとになるのは、銀河から来たほうの粒子。',
      'cr.ch3.t': '磁気圏に入る',
      'cr.ch3.d': '地球は大きな磁石。<b>弱い粒子は磁場に弾かれて</b>入って来られず、極へ流されたぶんは<b>オーロラ</b>になる。追っている陽子はそれを突き抜けるだけの勢いがある。',
      'cr.ch4.t': '大気で砕ける',
      'cr.ch4.d': '高度20kmあたりで空気の原子核に当たり、<b>空気シャワー</b>が開く。π⁰は光の雪崩に、π±はミュオンに変わる。降りるほど e・γ は吸われ、ミュオンが残っていく。',
      'cr.ch5.t': '手のひらを抜ける',
      'cr.ch5.d': '最後まで残ったミュオンが地面に降る。<b>手のひらほどの広さを、毎秒1〜2個</b>。いま、あなたの手も通り抜けられている。',
      'cr.note': '<b>これから測るのは、いちばん下に残ったミュオン</b>。数百万年かけて銀河を旅してきた粒子が、大気で砕けたなごりとして、いま手のひらを通り抜けている。課題A〜Dは、この降りかたを条件を変えて測っていく。',

      /* 出発点。カメラが止まっているあいだに、加速のしくみを順に見せる */
      'cr.sn.c1': '重い星が爆発した',
      'cr.sn.c2': '衝撃波が広がっていく',
      'cr.sn.c3': '陽子が衝撃波の面を何度も行き来する',
      'cr.sn.c4': '一往復するたびに少し速くなる（実際は何万回）',
      'cr.sn.c5': '速すぎて捕まえておけなくなり、飛び出す ＝ 宇宙線',
      'cr.sn.energy': 'エネルギー',

      /* ステージ上のキャプション（旅の該当区間だけ出る） */
      'cr.cap.mag': '銀河磁場で曲げられる — 数百万年',
      'cr.cap.sun': '太陽の表面から絶えず吹き出している ＝ 太陽風',
      'cr.cap.sunFlare': 'フレアが起きると、速い粒子がどっと出る',
      'cr.cap.sunE': 'ただし 10⁶ eV ほど。銀河宇宙線より1000倍以上弱く、地表までは届かない',
      'cr.cap.geo': '地球の磁場。弱い粒子はここで弾かれる',
      'cr.cap.aurora': '極へ流された粒子がオーロラになる',
      'cr.cap.atm': '大気に入る（高度100km）',
      'cr.cap.hit': '空気の原子核とぶつかる',
      'cr.cap.em': 'π⁰ → γγ → 電磁シャワー',
      'cr.cap.mu': 'π± → μ± + ν',
      'cr.cap.live': 'μ の寿命は 2.2µs。時間の遅れで地表まで届く',
      'cr.cap.palm': '手のひら ≒ 10cm角',
      'cr.cap.det': '検出器が数えているのはこれ',

      /* 成分比グラフ */
      'cr.ch.primary': '大気に入る前の成分',
      'cr.ch.depth': '高度と成分',
      'cr.n.p': '陽子',
      'cr.n.he': 'ヘリウム核',
      'cr.n.z': '重い原子核',
      'cr.n.had': 'ハドロン',
      'cr.n.em': 'e・γ',
      'cr.n.mu': 'ミュオン',

      /* 距離の単位。光年 → au → km → m → cm と続けて使う */
      'cr.u.ly': '光年',
      'cr.u.au': 'au',
      'cr.u.km': 'km',
      'cr.u.m': 'm',
      'cr.u.cm': 'cm',

      /* つまみと読み出し */
      'cr.ctl.journey': 'あと',
      'cr.ctl.play': '再生',
      'cr.ctl.pause': '一時停止',
      'cr.a11y.journey': '旅のどこを見るか',
      'cr.replay': '最初から',
      'cr.ro.dist': function (v, unit) {
        return '<b>' + v + '</b> ' + unit;
      },
      'cr.ro.count': function (n, rate) {
        return '<b>' + n + '</b> 個　毎秒 <b>' + rate + '</b> 個';
      },

      /* ══ 準備2: 検出器のしくみ ══ */
      'det.g.scint': 'プラスチック シンチレータ',
      'det.g.sensor': '受光基板',
      'det.g.sipm': 'SiPM（受光素子）',
      'det.g.pcb': 'メイン基板',
      'det.g.oled': 'OLED（表示）',
      'det.g.jacks': '同時計測ポート',
      'det.g.nano': 'Arduino・SDロガー',
      'det.alt': '宇宙線検出器の分解図',
      'det.fx.muon': '宇宙線が入る',
      'det.fx.light': 'シンチレーション光',
      'det.fx.pulse': '電気のパルス',
      'det.fx.count': '1カウント',
      'det.s1.h': '1 · 入ってくる',
      'det.s1.t': '宇宙線が貫く',
      'det.s1.d': '上から降ってきたミュオンが、箱の中のプラスチックを突き抜ける。',
      'det.s2.h': '2 · 光になる',
      'det.s2.t': 'シンチレータが光る',
      'det.s2.d': '通り道で落としたエネルギーの一部が、青白い光にかわる。落としたぶんが多いほど光も多い。',
      'det.s3.h': '3 · 電気になる',
      'det.s3.t': 'SiPM が光を数える',
      'det.s3.d': '数個の光でも内部で雪崩のように増やし、電流のパルスにする。ここから先は光ではなく電気。',
      'det.s4.h': '4 · 数になる',
      'det.s4.t': '基板が記録する',
      'det.s4.d': 'Arduino がパルスの大きさを読み、SD に書き、画面のカウントを1つ増やす。',
      'det.note': '中身は<b>光をつくる</b>（シンチレータ）・<b>光を数える</b>（SiPM）・<b>記録する</b>（基板）の3つだけ。側面の同時計測ポートで2台つなぐと、<b>両方が同時に鳴ったときだけ</b>数えるようになる — これが課題B（天頂角）の仕掛け。',
      'det.replay': 'もう一度見る',
      'det.hint': 'ドラッグで回せます',

      /* ══ 準備3: 信号処理 ══ */
      'sig.raw': '生の信号',
      'sig.amp': '増幅した信号',
      'sig.hold': 'ピークホールド',
      'sig.detect': 'しきい値',
      'sig.full': '満スケール ADC 1023',
      'sig.hist': 'ADCヒストグラム',
      'sig.gamma': 'γ・β線',
      'sig.cosmic': '宇宙線',
      'sig.s1.h': '1 · 生の信号',
      'sig.s1.t': '小さくて、とても速い',
      'sig.s1.d': 'SiPM が出すのは幅がマイクロ秒のパルス。鋭く立ち上がって指数関数で落ちる。',
      'sig.s2.h': '2 · 増幅',
      'sig.s2.t': '高さだけを大きくする',
      'sig.s2.d': '形も幅もそのまま、背だけ伸ばす。何倍にするかは自分で決める（下のつまみ）。',
      'sig.s3.h': '3 · ピークホールド',
      'sig.s3.t': '同じ波を、横に伸ばす',
      'sig.s3.d': 'µs のままでは Arduino が読み終わらない。てっぺんの高さを保ったまま ms まで引き伸ばす。',
      'sig.s4.h': '4 · しきい値',
      'sig.s4.t': '超えた波だけ、数に変える',
      'sig.s4.d': '赤い線を超えたときだけ、てっぺんの高さを ADC 値として記録する。超えなければ捨てる。',
      'sig.note': 'つまみを動かしてみよう。<b>増幅率</b>を上げると山は右へ動き、上げすぎると右端でつぶれる。<b>しきい値</b>を上げると左の γ・β の山が削られていく。ここで作った ADC 値を積み上げたものが、次の画面で読むヒストグラム。',
      'sig.gainHint': '上げすぎると、山が右端でつぶれる',
      'sig.thr': 'しきい値',
      'sig.counts': 'カウント',
      'sig.state.sat': '振り切れています',
      'sig.replay': 'もう一度見る',
      'sig.a11y.gain': '増幅率',
      'sig.a11y.thr': 'しきい値',

      /* ══ 準備4: はじめに ══ */
      'i.card.total': '数えた粒子',
      'i.card.gb': 'γ線・β線 50–150ch',
      'i.card.mu': '宇宙線 300–650ch',
      'i.card.err': '統計誤差',
      'i.ctl.speed': '早送り',
      'i.ctl.reset': 'リセット',
      'i.axis': 'ADC値（落としたエネルギー）→',
      'i.band.gb': 'γ線・β線',
      'i.band.mu': '宇宙線',
      'i.ro.count': function (n) { return n + ' <small>個</small>'; },
      'i.ro.elapsed': function (m, s) { return '模擬時間 ' + m + '分' + s + '秒'; },
      'i.ro.gbSub': '低いADC側の鋭い山',
      'i.ro.muSub': '高いADC側の広い山',
      'i.ro.errBig': '1万個で ±1%',
      'i.ro.errSub': '数えるほど誤差は小さくなる（±√N）',
      'i.chip.scint': 'シンチレータ（ここが光る）',
      'i.chip.sipm': 'SiPM（光を数える）',
      'i.chip.nano': '記録する基板',

      /* ══ 課題A: フロア数 ══ */
      'f.card.pos': 'いま測っている階',
      'f.card.hit': '同時ヒット（ミュオン）',
      'f.card.single': '1台だけの反応',
      'f.chart.x': '上にある床の枚数',
      'f.chart.aria': '上の階ほどミュオンが多く、下の階ほど減るグラフ。',
      'f.ctl.level': '階',
      'f.level.0': '屋上',
      'f.level.1': '4F',
      'f.level.2': '3F',
      'f.level.3': '2F',
      'f.level.4': '1F',
      'f.ro.pos': function (name, n) { return name + ' <small>上の床 ' + n + ' 枚</small>'; },
      'f.ro.posSub': function (pct) { return '屋上を100%とすると ' + pct + '%'; },
      'f.ro.expSub': '2台を貫いたミュオンだけ',
      'f.ro.times': function (n) { return n + ' <small>回</small>'; },
      'f.ro.hitSub': 'これがミュオン',
      'f.ro.singleSub': '1台だけでは数えない',
      'f.chip.same': '同じ検出器を、階だけ変える',
      'f.chip.coin': '2台とも光ったときだけ数える',
      'f.chip.above': function (n) { return '上にあるコンクリート ' + n + ' 枚'; },
      'f.chip.roof': '上には何もない（屋上）',
      'f.chip.scale': '実物の大きさ',
      'f.chip.exagg': '検出器は見やすいように大きく描いています',

      /* ══ 課題B: 天頂角 ══ */
      'z.card.ang': '天頂角',
      'z.card.path': '大気の通過距離',
      'z.card.hit': '2台を貫いた回数',
      'z.chart.x': '天頂角',
      'z.chart.aria': '天頂角が大きいほどレートが下がるグラフ。cos²θ に沿う。',
      'z.chart.hline': '真横でも残る',
      'z.ctl.angle': '角度',
      'z.ro.up': '真上（天頂）を向いている',
      'z.ro.side': 'ほぼ真横',
      'z.ro.path': function (v) { return v + ' <small>倍</small>'; },
      'z.ro.pathSub': '真上のときと比べた大気の厚さ',
      'z.ro.times': function (n) { return n + ' <small>回</small>'; },
      'z.ro.hitSub': function (n) { return '素通りは ' + n + ' 回'; },
      'z.chip.axis': 'この向きから来たものだけ数える',
      'z.chip.path': function (v) { return '大気を通る距離 ×' + v; },
      'z.chip.pair': '2台を重ねて同じ方向へ',

      /* ══ 課題C: 遮へい ══ */
      's.card.n': 'アルミ板',
      's.card.mix': '内訳 β／γ／背景',
      's.card.arr': '届いた回数',
      's.chart.x': 'アルミ板の枚数',
      's.chart.aria': '板を増やすと最初は急に減り、そのあとゆるやかになるグラフ。',
      's.ctl.plates': '板',
      's.btn.plates': function (n) { return n + '枚'; },
      's.lab.plates': function (n) { return n + '枚'; },
      's.lab.noSrc': '線源なし',
      's.ctl.srcOff': '線源を外す',
      's.ctl.srcOn': '線源を戻す',
      's.ro.n': function (n) { return n + ' <small>枚</small>'; },
      's.ro.nSub': '1枚 ≒ 1mm',
      's.ro.nSubOff': '線源を外している（背景のみ）',
      's.ro.expSub': function (pct) { return '0枚のときの ' + pct + '%'; },
      's.ro.expSubOff': 'これが下げ止まりの正体',
      's.ro.mixSub': function (pct) { return 'β線は板1枚で約' + pct + '%止まる'; },
      's.ro.arr': function (b, g) { return 'β' + b + ' <small>／</small> γ' + g; },
      's.ro.arrSub': function (b, g) { return '板で止まった β' + b + ' ／ γ' + g; },
      's.chip.beta': 'β線は板でほぼ止まる',
      's.chip.gamma': 'γ線は通り抜ける',
      's.chip.src': 'モナズ石（線源）',
      's.chip.bg': '線源がなくても来る自然放射線',
      's.chip.det': '検出器',

      /* ══ 課題D: 距離 ══ */
      'd.card.r': '距離',
      'd.card.rr': 'レート × r²',
      'd.card.hit': '検出器に届いた回数',
      'd.chart.x': '距離 [cm]',
      'd.chart.aria': '距離が離れるほどレートが急に下がり、遠くでは背景に近づくグラフ。',
      'd.chart.anno': 'この先は背景に埋もれる',
      'd.ctl.dist': '距離',
      'd.ro.r': function (n) { return n + ' <small>cm</small>'; },
      'd.ro.rSub': function (ref, pct) { return ref + 'cm のときの立体角の ' + pct + '%'; },
      'd.ro.expSub': function (b) { return 'うち背景が ' + b + ' /分'; },
      'd.ro.rrSub': '距離を変えてもほぼ一定＝1/r²の証拠',
      'd.ro.times': function (n) { return n + ' <small>回</small>'; },
      'd.ro.hitSub': function (n) { return '受光面に当たった数（出たのは ' + n + ' 個）'; },
      'd.chip.iso': 'どの向きにも同じだけ出ている',
      'd.chip.det': '検出器（動かさない）',
      'd.chip.bg': '遠ざけても背景は残る'
    },

    /* ══════════════ English ══════════════ */
    en: {
      'doc.title': 'Intro Course 3D View — Where to put it, what to measure | Accel Kitchen',
      'doc.desc': 'A visual companion to the four cosmic-ray tasks: one screen each, built on a 3D model of the detector.',

      /* ── Header / nav ── */
      'hdr.brand': 'Intro Course',
      'hdr.brandSub': '3D VIEW',
      'hdr.manual': 'Full guide',
      'hdr.manualTitle': 'Open the step-by-step reading version',
      'lang.group': 'Language',
      'lang.ja': '日本語',
      'lang.en': 'English',
      'lang.es': 'Español',
      'nav.aria': 'Choose a task',

      'tab.cover.em': 'Start', 'tab.cover.name': 'All tasks',
      'tab.cosmic.em': 'Step 1', 'tab.cosmic.name': 'Cosmic rays',
      'tab.det.em': 'Step 2', 'tab.det.name': 'Detector',
      'tab.sig.em': 'Step 3', 'tab.sig.name': 'Signal',
      'tab.intro.em': 'Step 4', 'tab.intro.name': 'Basics',
      'tab.floors.em': 'Task A', 'tab.floors.name': 'Floors',
      'tab.zenith.em': 'Task B', 'tab.zenith.name': 'Zenith angle',
      'tab.shield.em': 'Task C', 'tab.shield.name': 'Shielding',
      'tab.distance.em': 'Task D', 'tab.distance.name': 'Distance',

      /* ── Cover ── */
      'cover.premise': '<b>Where do you put the detector, and what do you measure?</b> First learn <b>what you are measuring</b> and <b>how it works</b>, then measure the <b>four tasks</b>.',
      'cover.stepsLead': 'Start here',
      'cover.stepRay': 'What cosmic rays are',
      'cover.stepDet': 'Inside the detector',
      'cover.stepSig': 'Signal processing',
      'cover.stepHist': 'ADC histogram',
      'cover.a.sub': 'Same detector, only the floor changes. How does the number of muons change?',
      'cover.b.sub': 'Stack two and tilt them. How much do the slanted muons drop off?',
      'cover.c.sub': 'Aluminium between source and detector. How differently do β and γ get through?',
      'cover.d.sub': 'Move the source away. How fast does the amount reaching the detector fall?',

      /* ── Premise lines ── */
      'premise.cosmic': 'Cosmic rays are <b>particles raining down from deep space</b>. They smash into the atmosphere, become an <b>air shower</b>, and what reaches the ground is the <b>muon</b>. That is what you are about to measure.',
      'premise.det': 'A particle <b>makes the plastic flash</b>, the <b>SiPM turns that light into electricity</b>, and the board counts it. That one-way street is the whole detector.',
      'premise.sig': 'The electrical pulse only becomes a single <b>ADC value</b> after <b>amplify → peak hold → threshold</b>. Stack those values up and you have a histogram.',
      'premise.intro': 'When a particle enters the detector, the plastic inside flashes. Counting how big those flashes are gives the <b>ADC histogram</b>.',
      'premise.floors': '<b>Same detector, only the floor changes.</b> The more concrete overhead, the fewer muons get through.',
      'premise.zenith': '<b>Stack two and tilt them.</b> Only muons from that direction cross both, and the more slanted, the thicker the air they came through.',
      'premise.shield': '<b>Put aluminium plates between the source and the detector.</b> β rays stop in the plates; γ rays pass straight through.',
      'premise.distance': '<b>Move the source away.</b> It emits just as much, but the share that hits the detector falls with the square of the distance.',

      /* ── Too small ── */
      'toosmall.h': 'This screen is too small',
      'toosmall.p': 'Turn your device sideways, or open this page on a larger screen.',
      'toosmall.link': 'Open the reading version →',

      /* ── Measurement simulator ── */
      'sim.label': 'Time',                 /* 測定時間ボタンの見出し。ボタン側の Measure と重ねない */
      'sim.dur.10': '10 min',
      'sim.dur.60': '60 min',
      'sim.dur.night': 'Overnight',
      'sim.go': 'Measure',
      'sim.clear': 'Clear',
      /* レールは狭く .simlog は2行までなので、90字あたりが上限 */
      'sim.hint': 'Press “Measure” to add a point to the graph. The same setting differs a little each time.',
      'sim.cleared': 'Measured points cleared.',
      'sim.result': function (label, dur, n, rate, err) {
        return '<b>' + label + '</b> for ' + dur + ' → <b>' + n + '</b> counts &nbsp; ' +
          rate + ' ± ' + err + ' /min';
      },

      /* ── First-time hints ── */
      'hint.cosmic': 'Drag the slider to go anywhere along the journey',
      'hint.intro': 'Drag to rotate',
      'hint.floors': 'Tap a floor to move the detector',
      'hint.zenith': 'Drag the detector to tilt it',
      'hint.shield': 'Try changing the number of plates',
      'hint.distance': 'Drag the source to move it',

      /* ── No WebGL ── */
      'fb.note': '3D is not available on this device, so a simplified version is shown.',
      'fb.link': 'Open the reading version →',

      /* ── Shared ── */
      'card.exp': 'Expected rate',
      'unit.perMin': '/min',
      'chart.bg': 'Background',

      /* ══ Step 1: what cosmic rays are ══
         One particle, followed without a cut from a supernova to your palm.
         Six chapters: title (.t) and the note shown while you are in it (.d). */
      'cr.ch0.t': 'Born in a supernova',
      'cr.ch0.d': 'A heavy star ends its life in an explosion. The <b>shock wave</b> it leaves behind bounces nearby protons back and forth until they are near light speed. That is where cosmic rays come from.',
      'cr.ch1.t': 'Crossing the galaxy',
      'cr.ch1.d': 'Galactic magnetic fields bend them again and again, so they <b>never travel in a straight line</b>. Millions of years of wandering later they reach Earth — arriving equally from every direction.',
      'cr.ch2.t': 'Into the solar system',
      'cr.ch2.d': 'The Sun blows out particles too, but at <b>far lower energy</b>. The muons that reach the ground come from the galactic ones, not from the Sun.',
      'cr.ch3.t': 'Into the magnetosphere',
      'cr.ch3.d': 'Earth is a large magnet. <b>Weaker particles are turned away</b> and never get in; those funnelled to the poles become the <b>aurora</b>. The proton we are following has more than enough momentum to punch through.',
      'cr.ch4.t': 'Shattering in the air',
      'cr.ch4.d': 'Around 20 km up it hits an air nucleus and an <b>air shower</b> opens out. π⁰ becomes an avalanche of light, π± becomes muons. The deeper it goes, the more e・γ is soaked up and the more muons are left.',
      'cr.ch5.t': 'Through your palm',
      'cr.ch5.d': 'The surviving muons rain onto the ground — <b>one or two per second through a patch the size of your palm</b>. Some are passing through your hand right now.',
      'cr.note': '<b>What you are about to measure is the muon left at the very bottom.</b> A particle that spent millions of years crossing the galaxy, shattered in the air, is passing through your palm right now. Tasks A–D measure how that rain changes when you change the conditions.',

      /* The starting point. The camera holds while the acceleration plays out. */
      'cr.sn.c1': 'A heavy star has exploded',
      'cr.sn.c2': 'The shock wave spreads outward',
      'cr.sn.c3': 'A proton crosses the shock front, back and forth',
      'cr.sn.c4': 'Each round trip makes it a little faster (really, tens of thousands of them)',
      'cr.sn.c5': 'Too fast to be held any longer — it breaks away. That is a cosmic ray.',
      'cr.sn.energy': 'Energy',

      /* Stage captions (shown over their stretch of the journey) */
      'cr.cap.mag': 'Bent by galactic fields — for millions of years',
      'cr.cap.sun': 'Blowing off the surface, without pause — the solar wind',
      'cr.cap.sunFlare': 'A flare sends out a burst of faster particles',
      'cr.cap.sunE': 'But only about 10⁶ eV — over 1000× weaker than galactic rays, and it never reaches the ground',
      'cr.cap.geo': "Earth's magnetic field turns the weak ones away",
      'cr.cap.aurora': 'Those funnelled to the poles become the aurora',
      'cr.cap.atm': 'Entering the air (100 km up)',
      'cr.cap.hit': 'Hits an air nucleus',
      'cr.cap.em': 'π⁰ → γγ → electromagnetic shower',
      'cr.cap.mu': 'π± → μ± + ν',
      'cr.cap.live': 'The muon lives 2.2 µs — time dilation gets it here',
      'cr.cap.palm': 'A palm ≒ 10 cm square',
      'cr.cap.det': 'This is what the detector counts',

      /* Composition chart */
      'cr.ch.primary': 'Before it enters the air',
      'cr.ch.depth': 'Altitude and composition',
      'cr.n.p': 'Protons',
      'cr.n.he': 'Helium nuclei',
      'cr.n.z': 'Heavier nuclei',
      'cr.n.had': 'Hadrons',
      'cr.n.em': 'e・γ',
      'cr.n.mu': 'Muons',

      /* Distance units, in the order the readout walks through them */
      'cr.u.ly': 'light-years',
      'cr.u.au': 'au',
      'cr.u.km': 'km',
      'cr.u.m': 'm',
      'cr.u.cm': 'cm',

      /* Controls and readout */
      'cr.ctl.journey': 'To go',
      'cr.ctl.play': 'Play',
      'cr.ctl.pause': 'Pause',
      'cr.a11y.journey': 'Position along the journey',
      'cr.replay': 'From the start',
      'cr.ro.dist': function (v, unit) {
        return '<b>' + v + '</b> ' + unit;
      },
      'cr.ro.count': function (n, rate) {
        return '<b>' + n + '</b> counted &nbsp; <b>' + rate + '</b> per second';
      },

      /* ══ Step 2: inside the detector ══ */
      'det.g.scint': 'Plastic scintillator',
      'det.g.sensor': 'Photosensor board',
      'det.g.sipm': 'SiPM (photosensor)',
      'det.g.pcb': 'Main board',
      'det.g.oled': 'OLED counter',
      'det.g.jacks': 'Coincidence ports',
      'det.g.nano': 'Arduino & SD logger',
      'det.alt': 'Exploded view of the cosmic-ray detector',
      'det.fx.muon': 'A muon arrives',
      'det.fx.light': 'Scintillation light',
      'det.fx.pulse': 'Electrical pulse',
      'det.fx.count': 'One more count',
      'det.s1.h': '1 · It arrives',
      'det.s1.t': 'A muon passes through',
      'det.s1.d': 'A muon raining down from above goes straight through the plastic inside the box.',
      'det.s2.h': '2 · It becomes light',
      'det.s2.t': 'The scintillator flashes',
      'det.s2.d': 'Some of the energy dropped along the way turns into blue-white light. More energy dropped, more light.',
      'det.s3.h': '3 · It becomes electricity',
      'det.s3.t': 'The SiPM counts the light',
      'det.s3.d': 'Even a few photons are avalanched into a current pulse. From here on it is a signal, not light.',
      'det.s4.h': '4 · It becomes a number',
      'det.s4.t': 'The board records it',
      'det.s4.d': 'The Arduino reads how big the pulse was, writes it to the SD card, and adds one to the count on screen.',
      'det.note': 'Inside there are only three jobs: <b>make light</b> (scintillator), <b>count light</b> (SiPM), <b>write it down</b> (board). Wire two units through the coincidence ports on the side and it only counts <b>when both fire at once</b> — the trick behind Task B.',
      'det.replay': 'Replay',
      'det.hint': 'Drag to rotate',

      /* ══ Step 3: signal processing ══ */
      'sig.raw': 'Raw signal',
      'sig.amp': 'Amplified',
      'sig.hold': 'Peak hold',
      'sig.detect': 'Threshold',
      'sig.full': 'full scale — ADC 1023',
      'sig.hist': 'ADC histogram',
      'sig.gamma': 'γ / β',
      'sig.cosmic': 'cosmic μ',
      'sig.s1.h': '1 · Raw signal',
      'sig.s1.t': 'Tiny, and very fast',
      'sig.s1.d': 'What the SiPM puts out is a pulse microseconds wide: a sharp rise, then an exponential fall.',
      'sig.s2.h': '2 · Amplify',
      'sig.s2.t': 'Only the height grows',
      'sig.s2.d': 'Same shape, same width — just taller. How many times taller is yours to set (the knob below).',
      'sig.s3.h': '3 · Peak hold',
      'sig.s3.t': 'The same wave, stretched',
      'sig.s3.d': 'At µs the Arduino cannot finish reading it. Hold the top of the pulse and stretch it out to ms.',
      'sig.s4.h': '4 · Threshold',
      'sig.s4.t': 'Only what clears it counts',
      'sig.s4.d': 'Cross the red line and the height of the peak is recorded as an ADC value. Fall short and it is thrown away.',
      'sig.note': 'Try the knobs. Raise the <b>gain</b> and the peaks slide right — too far and they pile up at the edge. Raise the <b>threshold</b> and the γ/β peak on the left is cut away. Stack up the ADC values made here and you get the histogram read on the next screen.',
      'sig.gainHint': 'too high and the peaks pile up at full scale',
      'sig.thr': 'Threshold',
      'sig.counts': 'counts',
      'sig.state.sat': 'saturating',
      'sig.replay': 'Replay',
      'sig.a11y.gain': 'Amplifier gain',
      'sig.a11y.thr': 'Trigger threshold',

      /* ══ Step 4: basics ══ */
      'i.card.total': 'Particles counted',
      'i.card.gb': 'γ / β rays  50–150 ch',
      'i.card.mu': 'Cosmic rays  300–650 ch',
      'i.card.err': 'Statistical error',
      'i.ctl.speed': 'Speed',
      'i.ctl.reset': 'Reset',
      'i.axis': 'ADC value (energy deposited) →',
      'i.band.gb': 'γ / β rays',
      'i.band.mu': 'Cosmic rays',
      'i.ro.count': function (n) { return n + ' <small>events</small>'; },
      'i.ro.elapsed': function (m, s) { return 'Simulated time ' + m + ' min ' + s + ' s'; },
      'i.ro.gbSub': 'The sharp peak at low ADC',
      'i.ro.muSub': 'The broad bump at high ADC',
      'i.ro.errBig': '±1% at 10,000 events',
      'i.ro.errSub': 'The more you count, the smaller the error (±√N)',
      'i.chip.scint': 'Scintillator (this is what flashes)',
      'i.chip.sipm': 'SiPM (counts the light)',
      'i.chip.nano': 'The board that records it',

      /* ══ Task A: floors ══ */
      'f.card.pos': 'Floor being measured',
      'f.card.hit': 'Coincidences (muons)',
      'f.card.single': 'One detector only',
      'f.chart.x': 'Concrete slabs overhead',
      'f.chart.aria': 'Graph: more muons on the upper floors, fewer as you go down.',
      'f.ctl.level': 'Floor',
      'f.level.0': 'Roof',
      'f.level.1': '4F',
      'f.level.2': '3F',
      'f.level.3': '2F',
      'f.level.4': '1F',
      'f.ro.pos': function (name, n) {
        return name + ' <small>' + n + (n === 1 ? ' slab' : ' slabs') + ' above</small>';
      },
      'f.ro.posSub': function (pct) { return pct + '% of the value on the roof'; },
      'f.ro.expSub': 'Only muons that cross both detectors',
      'f.ro.times': function (n) { return n + ' <small>hits</small>'; },
      'f.ro.hitSub': 'These are the muons',
      'f.ro.singleSub': 'One detector alone does not count',
      'f.chip.same': 'Same detector — only the floor changes',
      'f.chip.coin': 'Counted only when both flash',
      'f.chip.above': function (n) {
        return n + (n === 1 ? ' slab' : ' slabs') + ' of concrete above';
      },
      'f.chip.roof': 'Nothing above (the roof)',
      'f.chip.scale': 'Actual size',
      'f.chip.exagg': 'The detector is drawn oversized so you can see it',

      /* ══ Task B: zenith angle ══ */
      'z.card.ang': 'Zenith angle',
      'z.card.path': 'Path length through the air',
      'z.card.hit': 'Crossed both detectors',
      'z.chart.x': 'Zenith angle',
      'z.chart.aria': 'Graph: the rate falls as the zenith angle grows, following cos²θ.',
      'z.chart.hline': 'Still some at the horizon',
      'z.ctl.angle': 'Angle',
      'z.ro.up': 'Pointing straight up (the zenith)',
      'z.ro.side': 'Almost horizontal',
      'z.ro.path': function (v) { return '× ' + v; },
      'z.ro.pathSub': 'Air thickness compared with straight up',
      'z.ro.times': function (n) { return n + ' <small>hits</small>'; },
      'z.ro.hitSub': function (n) { return n + ' passed by without counting'; },
      'z.chip.axis': 'Only particles from this direction count',
      'z.chip.path': function (v) { return 'Air path × ' + v; },
      'z.chip.pair': 'Two detectors stacked, facing the same way',

      /* ══ Task C: shielding ══ */
      's.card.n': 'Aluminium plates',
      's.card.mix': 'Breakdown β / γ / background',
      's.card.arr': 'Reached the detector',
      's.chart.x': 'Number of aluminium plates',
      's.chart.aria': 'Graph: adding plates cuts the rate sharply at first, then only slowly.',
      's.ctl.plates': 'Plates',
      's.btn.plates': function (n) { return String(n); },
      's.lab.plates': function (n) { return n + (n === 1 ? ' plate' : ' plates'); },
      's.lab.noSrc': 'no source',
      's.ctl.srcOff': 'Remove source',
      's.ctl.srcOn': 'Put source back',
      's.ro.n': function (n) { return n + ' <small>' + (n === 1 ? 'plate' : 'plates') + '</small>'; },
      's.ro.nSub': '1 plate ≈ 1 mm',
      's.ro.nSubOff': 'Source removed (background only)',
      's.ro.expSub': function (pct) { return pct + '% of the no-plate value'; },
      's.ro.expSubOff': 'This is what the floor of the curve is made of',
      's.ro.mixSub': function (pct) { return 'One plate stops about ' + pct + '% of the β rays'; },
      's.ro.arr': function (b, g) { return 'β ' + b + ' <small>/</small> γ ' + g; },
      's.ro.arrSub': function (b, g) { return 'Stopped by the plates: β ' + b + ' / γ ' + g; },
      's.chip.beta': 'β rays are stopped by the plates',
      's.chip.gamma': 'γ rays pass through',
      's.chip.src': 'Monazite (the source)',
      's.chip.bg': 'Natural radiation — here even without a source',
      's.chip.det': 'Detector',

      /* ══ Task D: distance ══ */
      'd.card.r': 'Distance',
      'd.card.rr': 'Rate × r²',
      'd.card.hit': 'Reached the detector',
      'd.chart.x': 'Distance [cm]',
      'd.chart.aria': 'Graph: the rate drops steeply with distance and approaches the background far away.',
      'd.chart.anno': 'Beyond here it is buried in background',
      'd.ctl.dist': 'Distance',
      'd.ro.r': function (n) { return n + ' <small>cm</small>'; },
      'd.ro.rSub': function (ref, pct) { return pct + '% of the solid angle at ' + ref + ' cm'; },
      'd.ro.expSub': function (b) { return 'of which ' + b + ' /min is background'; },
      'd.ro.rrSub': 'Nearly constant at any distance — that is 1/r²',
      'd.ro.times': function (n) { return n + ' <small>hits</small>'; },
      'd.ro.hitSub': function (n) { return 'Hits on the sensor face (' + n + ' emitted)'; },
      'd.chip.iso': 'The same amount in every direction',
      'd.chip.det': 'Detector (stays put)',
      'd.chip.bg': 'The background stays, however far you go'
    },

    /* ══════════════ Español ══════════════
       Registro: español latinoamericano neutro, con voseo argentino
       ("arrastrá", "probá") cuando la página le habla al lector — igual que
       argentina/assets/js/content-es.js, para que las dos piezas del mismo
       viaje suenen a la misma voz.

       ⚠ Escrito por el autor del curso, no por un hablante nativo. Conviene
         que lo lean los anfitriones antes de usarlo en clase; ?lang=en y
         ?lang=ja siempre están completos.

       Dos límites que el español rompe fácil (corre ~20 % más largo):
         · 'tab.*.name' entra en una pestaña angosta — 2 palabras como mucho.
         · '*.ro.*' vive en el riel de 230–300 px: .ro-v es de una línea con
           ellipsis y .ro-s se corta a dos. 'sim.hint' termina en ~90 signos.
       El marcado en línea (<b>, <small>) tiene que sobrevivir la traducción:
       el estilo cuelga de él. */
    es: {
      'doc.title': 'Curso inicial · Vista 3D — Dónde ponerlo y qué medir | Accel Kitchen',
      'doc.desc': 'Versión visual de las cuatro tareas de rayos cósmicos: una pantalla para cada una, sobre el modelo 3D del detector.',

      /* ── Encabezado / navegación ── */
      'hdr.brand': 'Curso inicial',
      'hdr.brandSub': 'VISTA 3D',
      'hdr.manual': 'Guía completa',
      'hdr.manualTitle': 'Abrir la versión de lectura, con los pasos detallados',
      'lang.group': 'Idioma',
      'lang.ja': '日本語',
      'lang.en': 'English',
      'lang.es': 'Español',
      'nav.aria': 'Elegí una tarea',

      'tab.cover.em': 'Inicio', 'tab.cover.name': 'Las tareas',
      'tab.cosmic.em': 'Paso 1', 'tab.cosmic.name': 'Rayos cósmicos',
      'tab.det.em': 'Paso 2', 'tab.det.name': 'El detector',
      'tab.sig.em': 'Paso 3', 'tab.sig.name': 'La señal',
      'tab.intro.em': 'Paso 4', 'tab.intro.name': 'Lo básico',
      'tab.floors.em': 'Tarea A', 'tab.floors.name': 'Pisos',
      'tab.zenith.em': 'Tarea B', 'tab.zenith.name': 'Ángulo cenital',
      'tab.shield.em': 'Tarea C', 'tab.shield.name': 'Blindaje',
      'tab.distance.em': 'Tarea D', 'tab.distance.name': 'Distancia',

      /* ── Portada ── */
      'cover.premise': '<b>¿Dónde ponés el detector y qué medís?</b> Primero mirá <b>qué es lo que estás midiendo</b> y <b>cómo funciona</b>; recién después medí las <b>cuatro tareas</b>.',
      'cover.stepsLead': 'Empezá por acá',
      'cover.stepRay': 'Qué son los rayos cósmicos',
      'cover.stepDet': 'Cómo funciona el detector',
      'cover.stepSig': 'Procesamiento de la señal',
      'cover.stepHist': 'Histograma ADC',
      'cover.a.sub': 'El mismo detector, cambiando solo el piso. ¿Cómo cambia la cantidad de muones?',
      'cover.b.sub': 'Apilá dos y inclinalos. ¿Cuánto caen los muones que vienen de costado?',
      'cover.c.sub': 'Aluminio entre la fuente y el detector. ¿Qué tan distinto pasan β y γ?',
      'cover.d.sub': 'Alejá la fuente. ¿Qué tan rápido cae lo que llega al detector?',

      /* ── Frase de encuadre de cada pantalla ── */
      'premise.cosmic': 'Los rayos cósmicos son <b>partículas que caen desde el espacio profundo</b>. Chocan contra la atmósfera, se abren en una <b>cascada</b> y lo que llega al suelo es el <b>muón</b>. Eso es lo que vas a medir.',
      'premise.det': 'Una partícula <b>hace destellar el plástico</b>, el <b>SiPM convierte esa luz en electricidad</b> y la placa la cuenta. Ese camino de ida es todo el detector.',
      'premise.sig': 'El pulso eléctrico recién se vuelve un <b>valor ADC</b> después de <b>amplificar → retener el pico → umbral</b>. Apilás esos valores y tenés un histograma.',
      'premise.intro': 'Cuando entra una partícula, el plástico de adentro destella. Contar qué tan grandes son esos destellos da el <b>histograma ADC</b>.',
      'premise.floors': '<b>El mismo detector, cambiando solo el piso.</b> Cuanto más hormigón haya encima, menos muones pasan.',
      'premise.zenith': '<b>Apilá dos y inclinalos.</b> Solo los muones de esa dirección cruzan los dos, y cuanto más inclinados, más aire atravesaron.',
      'premise.shield': '<b>Poné placas de aluminio entre la fuente y el detector.</b> Los rayos β se frenan en las placas; los γ pasan de largo.',
      'premise.distance': '<b>Alejá la fuente.</b> Emite lo mismo, pero lo que le llega al detector cae con el cuadrado de la distancia.',

      /* ── Pantalla demasiado chica ── */
      'toosmall.h': 'La pantalla es demasiado chica',
      'toosmall.p': 'Girá el dispositivo, o abrí esta página en una pantalla más grande.',
      'toosmall.link': 'Abrir la versión de lectura →',

      /* ── Simulador de medición ── */
      'sim.label': 'Tiempo',
      'sim.dur.10': '10 min',
      'sim.dur.60': '60 min',
      'sim.dur.night': 'Toda la noche',
      'sim.go': 'Medir',
      'sim.clear': 'Borrar',
      /* el riel es angosto y .simlog llega a dos líneas: ~90 signos como tope */
      'sim.hint': 'Tocá “Medir” y se suma un punto al gráfico. La misma condición cambia un poco cada vez.',
      'sim.cleared': 'Puntos medidos borrados.',
      'sim.result': function (label, dur, n, rate, err) {
        return '<b>' + label + '</b> durante ' + dur + ' → <b>' + n + '</b> cuentas &nbsp; ' +
          rate + ' ± ' + err + ' /min';
      },

      /* ── Pistas de la primera visita ── */
      'hint.cosmic': 'Con el deslizador vas a cualquier punto del viaje',
      'hint.intro': 'Arrastrá para girar',
      'hint.floors': 'Tocá un piso y el detector se muda',
      'hint.zenith': 'Arrastrá el detector para inclinarlo',
      'hint.shield': 'Probá cambiar la cantidad de placas',
      'hint.distance': 'Arrastrá la fuente para moverla',

      /* ── Sin WebGL ── */
      'fb.note': 'Este dispositivo no puede mostrar 3D, así que se muestra una versión simplificada.',
      'fb.link': 'Verlo en la versión de lectura →',

      /* ── Común ── */
      'card.exp': 'Tasa esperada',
      'unit.perMin': '/min',
      'chart.bg': 'Fondo',

      /* ══ Paso 1: qué son los rayos cósmicos ══
         Una sola partícula, seguida sin cortes desde la supernova hasta tu
         palma. Seis capítulos: el título (.t) y la nota que se ve mientras
         estás en él (.d). */
      /* .cos-now は3行で切れる。日本語は78字、ラテン文字は135字あたりが上限
         （英語版は4〜5行あふれていて、長い章は文の途中で切れている）。 */
      'cr.ch0.t': 'Nace en una supernova',
      'cr.ch0.d': 'Una estrella pesada explota. La <b>onda de choque</b> acelera protones casi a la velocidad de la luz: ahí nacen los rayos cósmicos.',
      'cr.ch1.t': 'Cruza la galaxia',
      'cr.ch1.d': 'El campo galáctico los desvía: <b>nunca vienen derecho</b>. Tras millones de años de vueltas llegan por igual desde cualquier dirección.',
      'cr.ch2.t': 'Entra al sistema solar',
      'cr.ch2.d': 'El Sol también sopla partículas, pero con <b>muchísima menos energía</b>. Los muones que llegan al suelo vienen de las galácticas, no del Sol.',
      'cr.ch3.t': 'Entra en la magnetosfera',
      'cr.ch3.d': 'La Tierra es un imán: <b>rebota a las débiles</b> y las que van a los polos arman la <b>aurora</b>. Nuestro protón la atraviesa de largo.',
      'cr.ch4.t': 'Se rompe en el aire',
      'cr.ch4.d': 'A 20 km de altura choca contra un núcleo del aire y se abre una <b>cascada</b>: el π⁰ da luz, el π± da muones. Abajo quedan los muones.',
      'cr.ch5.t': 'Atraviesa tu mano',
      'cr.ch5.d': 'Los muones que sobreviven caen al suelo: <b>uno o dos por segundo por palma de la mano</b>. Ahora mismo hay varios pasando por la tuya.',
      'cr.note': '<b>Lo que vas a medir es el muón que queda al final de todo.</b> Una partícula que pasó millones de años cruzando la galaxia y se rompió en el aire está atravesando tu palma en este momento. Las tareas A–D miden cómo cambia esa lluvia cuando cambiás las condiciones.',

      /* El punto de partida. La cámara se queda quieta mientras se ve cómo acelera. */
      'cr.sn.c1': 'Explotó una estrella pesada',
      'cr.sn.c2': 'La onda de choque se abre',
      'cr.sn.c3': 'Un protón cruza el frente de choque, de ida y de vuelta',
      'cr.sn.c4': 'Cada ida y vuelta lo deja un poco más rápido (en realidad, decenas de miles)',
      'cr.sn.c5': 'Ya no hay con qué sujetarlo y se escapa: eso es un rayo cósmico',
      'cr.sn.energy': 'Energía',

      /* Rótulos sobre el escenario (solo en su tramo del viaje) */
      'cr.cap.mag': 'Desviado por el campo galáctico — millones de años',
      'cr.cap.sun': 'Sale de la superficie sin parar: el viento solar',
      'cr.cap.sunFlare': 'Cuando hay una fulguración salen de golpe partículas más rápidas',
      'cr.cap.sunE': 'Pero apenas unos 10⁶ eV — más de 1000 veces más débil que los galácticos, y no llega al suelo',
      'cr.cap.geo': 'El campo magnético de la Tierra rebota a las débiles',
      'cr.cap.aurora': 'Las que caen hacia los polos arman la aurora',
      'cr.cap.atm': 'Entra al aire (100 km de altura)',
      'cr.cap.hit': 'Choca contra un núcleo del aire',
      'cr.cap.em': 'π⁰ → γγ → cascada electromagnética',
      'cr.cap.mu': 'π± → μ± + ν',
      'cr.cap.live': 'El muón vive 2,2 µs — llega gracias a la dilatación del tiempo',
      'cr.cap.palm': 'Una palma ≒ 10 cm de lado',
      'cr.cap.det': 'Esto es lo que cuenta el detector',

      /* Gráfico de composición */
      'cr.ch.primary': 'Antes de entrar al aire',
      'cr.ch.depth': 'Altura y composición',
      'cr.n.p': 'Protones',
      'cr.n.he': 'Núcleos de helio',
      'cr.n.z': 'Núcleos pesados',
      'cr.n.had': 'Hadrones',
      'cr.n.em': 'e・γ',
      'cr.n.mu': 'Muones',

      /* Unidades de distancia, en el orden en que las va usando el riel */
      'cr.u.ly': 'años luz',
      'cr.u.au': 'ua',
      'cr.u.km': 'km',
      'cr.u.m': 'm',
      'cr.u.cm': 'cm',

      /* Controles y lectura */
      'cr.ctl.journey': 'Falta',
      'cr.ctl.play': 'Reproducir',
      'cr.ctl.pause': 'Pausa',
      'cr.a11y.journey': 'Punto del viaje',
      'cr.replay': 'Desde el principio',
      'cr.ro.dist': function (v, unit) {
        return '<b>' + v + '</b> ' + unit;
      },
      'cr.ro.count': function (n, rate) {
        return '<b>' + n + '</b> contados &nbsp; <b>' + rate + '</b> por segundo';
      },

      /* ══ Paso 2: cómo funciona el detector ══ */
      'det.g.scint': 'Centellador plástico',
      'det.g.sensor': 'Placa del fotosensor',
      'det.g.sipm': 'SiPM (fotosensor)',
      'det.g.pcb': 'Placa principal',
      'det.g.oled': 'Contador OLED',
      'det.g.jacks': 'Puertos de coincidencia',
      'det.g.nano': 'Arduino y registro SD',
      'det.alt': 'Vista despiezada del detector de rayos cósmicos',
      'det.fx.muon': 'Llega un muón',
      'det.fx.light': 'Luz de centelleo',
      'det.fx.pulse': 'Pulso eléctrico',
      'det.fx.count': 'Una cuenta más',
      'det.s1.h': '1 · Llega',
      'det.s1.t': 'Un muón lo atraviesa',
      'det.s1.d': 'Un muón que cae desde arriba pasa derecho por el plástico que hay dentro de la caja.',
      'det.s2.h': '2 · Se vuelve luz',
      'det.s2.t': 'El centellador destella',
      'det.s2.d': 'Parte de la energía que dejó en el camino se convierte en luz azulada. Cuanta más energía deja, más luz.',
      'det.s3.h': '3 · Se vuelve electricidad',
      'det.s3.t': 'El SiPM cuenta la luz',
      /* 3行で切れる。1280 幅で試すこと（100字あたりが上限） */
      'det.s3.d': 'Con pocos fotones adentro se arma una avalancha y sale un pulso de corriente: ya es señal, no luz.',
      'det.s4.h': '4 · Se vuelve número',
      'det.s4.t': 'La placa lo registra',
      'det.s4.d': 'El Arduino lee qué tan grande fue el pulso, lo escribe en la SD y suma uno a la cuenta de la pantalla.',
      /* .railnote は6行で切れる。1024 幅だと 240 字あたりが上限 */
      'det.note': 'Adentro hay solo tres trabajos: <b>hacer luz</b> (centellador), <b>contar la luz</b> (SiPM) y <b>anotarlo</b> (la placa). Si unís dos equipos por los puertos de coincidencia del costado, cuenta <b>solo cuando destellan los dos</b> — ese es el truco de la tarea B.',
      'det.replay': 'Verlo otra vez',
      'det.hint': 'Arrastrá para girar',

      /* ══ Paso 3: procesamiento de la señal ══ */
      'sig.raw': 'Señal cruda',
      'sig.amp': 'Amplificada',
      'sig.hold': 'Retención de pico',
      'sig.detect': 'Umbral',
      'sig.full': 'escala completa — ADC 1023',
      'sig.hist': 'Histograma ADC',
      'sig.gamma': 'γ / β',
      'sig.cosmic': 'μ cósmico',
      'sig.s1.h': '1 · Señal cruda',
      'sig.s1.t': 'Chiquita y muy rápida',
      'sig.s1.d': 'Lo que sale del SiPM es un pulso de microsegundos: sube de golpe y cae de forma exponencial.',
      'sig.s2.h': '2 · Amplificar',
      'sig.s2.t': 'Crece solo la altura',
      'sig.s2.d': 'Misma forma, mismo ancho: solo más alto. Cuántas veces más alto lo elegís vos (la perilla de abajo).',
      'sig.s3.h': '3 · Retención de pico',
      'sig.s3.t': 'La misma onda, estirada',
      'sig.s3.d': 'En µs el Arduino no llega a leerla. Se le sostiene la altura del pico y se la estira hasta los ms.',
      'sig.s4.h': '4 · Umbral',
      'sig.s4.t': 'Solo se cuenta lo que lo pasa',
      'sig.s4.d': 'Si cruza la línea roja, la altura del pico queda guardada como valor ADC. Si no llega, se descarta.',
      'sig.note': 'Probá las perillas. Si subís la <b>ganancia</b>, los picos se corren a la derecha y, de más, se amontonan en el borde. Si subís el <b>umbral</b>, se recorta el pico de γ/β de la izquierda. Apilando estos valores ADC se arma el histograma que sigue.',
      'sig.gainHint': 'si la subís de más, los picos se amontonan en el tope',
      'sig.thr': 'Umbral',
      'sig.counts': 'cuentas',
      'sig.state.sat': 'saturando',
      'sig.replay': 'Verlo otra vez',
      'sig.a11y.gain': 'Ganancia del amplificador',
      'sig.a11y.thr': 'Umbral de disparo',

      /* ══ Paso 4: lo básico ══ */
      'i.card.total': 'Partículas contadas',
      'i.card.gb': 'Rayos γ y β  50–150 ch',
      'i.card.mu': 'Rayos cósmicos  300–650 ch',
      'i.card.err': 'Error estadístico',
      'i.ctl.speed': 'Velocidad',
      'i.ctl.reset': 'Reiniciar',
      'i.axis': 'Valor ADC (energía depositada) →',
      'i.band.gb': 'Rayos γ y β',
      'i.band.mu': 'Rayos cósmicos',
      'i.ro.count': function (n) { return n + ' <small>eventos</small>'; },
      'i.ro.elapsed': function (m, s) { return 'Tiempo simulado ' + m + ' min ' + s + ' s'; },
      'i.ro.gbSub': 'El pico angosto, del lado del ADC bajo',
      'i.ro.muSub': 'La loma ancha, del lado del ADC alto',
      'i.ro.errBig': '±1 % con 10.000 eventos',
      'i.ro.errSub': 'Cuanto más contás, más chico el error (±√N)',
      'i.chip.scint': 'Centellador (esto es lo que destella)',
      'i.chip.sipm': 'SiPM (cuenta la luz)',
      'i.chip.nano': 'La placa que lo registra',

      /* ══ Tarea A: pisos ══ */
      'f.card.pos': 'Piso donde se mide',
      'f.card.hit': 'Coincidencias (muones)',
      'f.card.single': 'Un solo detector',
      'f.chart.x': 'Losas de hormigón encima',
      'f.chart.aria': 'Gráfico: más muones en los pisos de arriba, menos a medida que se baja.',
      'f.ctl.level': 'Piso',
      'f.level.0': 'Terraza',
      'f.level.1': '4.º',
      'f.level.2': '3.º',
      'f.level.3': '2.º',
      'f.level.4': '1.º',
      'f.ro.pos': function (name, n) {
        return name + ' <small>· ' + n + (n === 1 ? ' losa' : ' losas') + ' encima</small>';
      },
      'f.ro.posSub': function (pct) { return pct + ' % del valor en la terraza'; },
      'f.ro.expSub': 'Solo los muones que cruzan los dos detectores',
      'f.ro.times': function (n) { return n + ' <small>' + (n === 1 ? 'vez' : 'veces') + '</small>'; },
      'f.ro.hitSub': 'Estos son los muones',
      'f.ro.singleSub': 'Con un detector solo no se cuenta',
      'f.chip.same': 'El mismo detector — cambia solo el piso',
      'f.chip.coin': 'Se cuenta solo si destellan los dos',
      'f.chip.above': function (n) {
        return n + (n === 1 ? ' losa' : ' losas') + ' de hormigón encima';
      },
      'f.chip.roof': 'No hay nada arriba (la terraza)',
      'f.chip.scale': 'Tamaño real',
      'f.chip.exagg': 'El detector está dibujado más grande para que se vea',

      /* ══ Tarea B: ángulo cenital ══ */
      'z.card.ang': 'Ángulo cenital',
      'z.card.path': 'Camino a través del aire',
      'z.card.hit': 'Cruzaron los dos detectores',
      'z.chart.x': 'Ángulo cenital',
      'z.chart.aria': 'Gráfico: la tasa baja a medida que crece el ángulo cenital, siguiendo cos²θ.',
      'z.chart.hline': 'En el horizonte todavía queda algo',
      'z.ctl.angle': 'Ángulo',
      'z.ro.up': 'Apunta justo hacia arriba (al cenit)',
      'z.ro.side': 'Casi horizontal',
      'z.ro.path': function (v) { return '× ' + v; },
      'z.ro.pathSub': 'Espesor de aire comparado con la vertical',
      'z.ro.times': function (n) { return n + ' <small>' + (n === 1 ? 'vez' : 'veces') + '</small>'; },
      'z.ro.hitSub': function (n) { return n + ' pasaron sin contarse'; },
      'z.chip.axis': 'Solo cuentan las que vienen de esta dirección',
      'z.chip.path': function (v) { return 'Camino en el aire × ' + v; },
      'z.chip.pair': 'Dos detectores apilados, mirando al mismo lado',

      /* ══ Tarea C: blindaje ══ */
      's.card.n': 'Placas de aluminio',
      's.card.mix': 'Desglose β / γ / fondo',
      's.card.arr': 'Llegaron al detector',
      's.chart.x': 'Cantidad de placas de aluminio',
      's.chart.aria': 'Gráfico: al agregar placas la tasa cae de golpe al principio y después muy despacio.',
      's.ctl.plates': 'Placas',
      's.btn.plates': function (n) { return String(n); },
      's.lab.plates': function (n) { return n + (n === 1 ? ' placa' : ' placas'); },
      's.lab.noSrc': 'sin fuente',
      's.ctl.srcOff': 'Sacar la fuente',
      's.ctl.srcOn': 'Poner la fuente',
      's.ro.n': function (n) { return n + ' <small>' + (n === 1 ? 'placa' : 'placas') + '</small>'; },
      's.ro.nSub': '1 placa ≈ 1 mm',
      's.ro.nSubOff': 'Fuente sacada (solo el fondo)',
      's.ro.expSub': function (pct) { return pct + ' % del valor sin placas'; },
      's.ro.expSubOff': 'De esto está hecho el piso de la curva',
      's.ro.mixSub': function (pct) { return 'Una placa frena cerca del ' + pct + ' % de los rayos β'; },
      's.ro.arr': function (b, g) { return 'β ' + b + ' <small>/</small> γ ' + g; },
      's.ro.arrSub': function (b, g) { return 'Frenados por las placas: β ' + b + ' / γ ' + g; },
      's.chip.beta': 'Las placas frenan los rayos β',
      's.chip.gamma': 'Los rayos γ pasan de largo',
      's.chip.src': 'Monacita (la fuente)',
      's.chip.bg': 'Radiación natural — está incluso sin fuente',
      's.chip.det': 'Detector',

      /* ══ Tarea D: distancia ══ */
      'd.card.r': 'Distancia',
      'd.card.rr': 'Tasa × r²',
      'd.card.hit': 'Llegaron al detector',
      'd.chart.x': 'Distancia [cm]',
      'd.chart.aria': 'Gráfico: la tasa cae rápido con la distancia y de lejos se acerca al fondo.',
      /* グラフの右端に置く注記。ラテン文字は20字までしか入らない
         （英語版はここではみ出している） */
      'd.chart.anno': 'Tapado por el fondo',
      'd.ctl.dist': 'Distancia',
      'd.ro.r': function (n) { return n + ' <small>cm</small>'; },
      'd.ro.rSub': function (ref, pct) { return pct + ' % del ángulo sólido a ' + ref + ' cm'; },
      'd.ro.expSub': function (b) { return 'de eso, ' + b + ' /min es fondo'; },
      'd.ro.rrSub': 'Casi igual a cualquier distancia: esa es la prueba de 1/r²',
      'd.ro.times': function (n) { return n + ' <small>' + (n === 1 ? 'vez' : 'veces') + '</small>'; },
      'd.ro.hitSub': function (n) { return 'Impactos en la cara del sensor (salieron ' + n + ')'; },
      'd.chip.iso': 'Emite lo mismo en todas las direcciones',
      'd.chip.det': 'Detector (no se mueve)',
      'd.chip.bg': 'Por más que la alejes, el fondo queda'
    }
  };

  /* ---------- 現在の言語を決める ----------
     ?lang= → 保存値 → ブラウザ。file:// では localStorage が使えない
     ことがあるので、読み書きとも必ず try で包む。 */
  function stored() {
    try { return localStorage.getItem(STORE); } catch (e) { return null; }
  }
  function detect() {
    var q = /[?&]lang=(ja|en|es)/.exec(location.search);
    if (q) return q[1];
    var s = stored();
    if (s && LANGS[s]) return s;
    var n = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    return n.indexOf('ja') === 0 ? 'ja' : n.indexOf('es') === 0 ? 'es' : 'en';
  }

  var lang = detect();
  var listeners = [];

  /* 欠けたキーを拾いに行く順。スペイン語は日本語より英語のほうが読める人が
     多いので en を先に見る。 */
  var FALL = { ja: [], en: ['ja'], es: ['en', 'ja'] };

  /* ---------- 引き当て ----------
     関数なら引数を適用、無ければ FALL の順、それも無ければキーをそのまま返す。 */
  function t(key) {
    var v = DICT[lang][key], chain = FALL[lang] || [], i;
    for (i = 0; v == null && i < chain.length; i++) v = DICT[chain[i]][key];
    if (v == null) return key;
    if (typeof v !== 'function') return v;
    return v.apply(null, [].slice.call(arguments, 1));
  }

  /* 数字の区切り。es-AR は千を「.」で切る（この講習を使うのはまず
     アルゼンチンなので es-ES ではなくこちら）。 */
  var LOCALE = { ja: 'ja-JP', en: 'en-US', es: 'es-AR' };
  function locale() { return LOCALE[lang] || 'en-US'; }
  function num(n) { return Number(n).toLocaleString(locale()); }

  /* ---------- 印を付けた要素へ貼り替える ----------
     data-i18n       → textContent
     data-i18n-html  → innerHTML（<b> を含む文言）
     data-i18n-attr  → "属性:キー" のカンマ区切り（title / aria-label など） */
  function apply(root) {
    root = root || document;
    var i, els;
    els = root.querySelectorAll('[data-i18n]');
    for (i = 0; i < els.length; i++) els[i].textContent = t(els[i].getAttribute('data-i18n'));
    els = root.querySelectorAll('[data-i18n-html]');
    for (i = 0; i < els.length; i++) els[i].innerHTML = t(els[i].getAttribute('data-i18n-html'));
    els = root.querySelectorAll('[data-i18n-attr]');
    for (i = 0; i < els.length; i++) {
      els[i].getAttribute('data-i18n-attr').split(',').forEach(function (pair) {
        var kv = pair.split(':');
        if (kv.length === 2) this.setAttribute(kv[0].trim(), t(kv[1].trim()));
      }, els[i]);
    }
    if (root === document) {
      document.documentElement.setAttribute('lang', lang);
      document.title = t('doc.title');
      var m = document.querySelector('meta[name="description"]');
      if (m) m.setAttribute('content', t('doc.desc'));
    }
  }

  /* 生成した要素に印を付けつつ、いまの言語で埋める */
  function mark(el, key) {
    el.setAttribute('data-i18n', key);
    el.textContent = t(key);
    return el;
  }

  function set(l) {
    if (!LANGS[l] || l === lang) return;
    lang = l;
    try { localStorage.setItem(STORE, l); } catch (e) { /* file:// では失敗しうる */ }
    apply(document);
    syncSwitch();
    listeners.forEach(function (fn) { try { fn(lang); } catch (e) { /* 1つ倒れても他は進める */ } });
  }

  /* ---------- 国旗ボタン ---------- */
  function syncSwitch() {
    var bs = document.querySelectorAll('.langsw [data-lang]');
    for (var i = 0; i < bs.length; i++) {
      bs[i].setAttribute('aria-pressed', bs[i].getAttribute('data-lang') === lang ? 'true' : 'false');
    }
  }
  function wire() {
    var sw = document.querySelector('.langsw');
    if (!sw) return;
    sw.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-lang]');
      if (b) set(b.getAttribute('data-lang'));
    });
    syncSwitch();
  }

  window.I18N = {
    get lang() { return lang; },
    t: t, set: set, apply: apply, mark: mark, num: num, locale: locale,
    onChange: function (fn) { listeners.push(fn); }
  };
  window.T = t;

  function boot() { apply(document); wire(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
