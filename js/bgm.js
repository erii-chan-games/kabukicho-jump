// bgm.js : これまでのゲームのBGM（どれもこのシリーズのためのオリジナル曲）の楽譜と楽器。tools/build_bgm.py で各ゲームから集めたもの
// window.BGM(ac, out, e8, china, tap) → { 曲の名前: function (小節, 時刻, 何周目) }。OfflineAudioContext に鳴らして1曲ぶんの音にする（audio.js）
// e8 = 8分音符の長さ（秒）、china = 中華版（主旋律だけ二胡・古筝ふう。「リリロゼてんてこまい」の中国ふうの音と同じ）、tap = 譜面づくり用の記録
(function (root) {
  'use strict';
  var noiseData = {};
  root.BGM = function (ac, out, E, china, tap) {
  tap = tap || function () {};
  var bgm = { e8: E }, bgmGain = out, PLAY = {};
  function freq(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  var noiseBuf = null;
  function getNoise() {
    if (noiseBuf) return noiseBuf;
    var len = ac.sampleRate, d = noiseData[len], i;
    if (!d) { d = noiseData[len] = new Float32Array(len); for (i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    noiseBuf.getChannelData(0).set(d);
    return noiseBuf;
  }

  // ==================== リリロゼてんてこまい・どりちゅみてんてこまい ====================
  (function () {
  function RL(dest) { return dest; }
  // 中華版の主旋律の大きさ（曲ごと）
  var chinaG = null, chinaUp = 1;   // chinaUp: 静かなブレイクだけ主旋律を少し前に
  function chinaNode() { if (!chinaG) { chinaG = ac.createGain(); chinaG.gain.value = 0.8 * china; chinaG.connect(bgmGain); } return chinaG; }
  function erhu(t, n, dur, vol, dest) {   // 二胡ふう：下からすべって入り、あとからゆれるビブラート。ひずませない
    dur = Math.max(0.1, dur);
    var o = ac.createOscillator(), f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(freq(n - 0.8), t); o.frequency.exponentialRampToValueAtTime(freq(n), t + 0.07);
    l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(freq(n) * 0.013, t + Math.min(0.45, dur)); l.connect(lg); lg.connect(o.frequency);
    f.type = 'bandpass'; f.frequency.value = Math.min(2600, freq(n) * 2.5); f.Q.value = 0.8;
    f2.type = 'lowpass'; f2.frequency.value = 3600;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.05);
    g.gain.setValueAtTime(vol * 0.85, t + Math.max(0.06, dur - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    o.connect(f); f.connect(f2); f2.connect(g); g.connect(dest);
    o.start(t); l.start(t); o.stop(t + dur + 0.15); l.stop(t + dur + 0.15);
  }
  function zheng(t, n, vol, dest) {   // 古筝ふう：つめで弾いた明るい音が、少し高いところから落ちる
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(freq(n) * 1.02, t); o.frequency.exponentialRampToValueAtTime(freq(n), t + 0.04);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.72);
  }
  function chinaNote(t, n, dur) {
    var m = n, v = chinaUp; while (m > 83) m -= 12; while (m < 57) m += 12;   // 二胡の鳴りやすい高さに
    var d = chinaNode();
    erhu(t, m, dur * 0.92, 0.05 * v, d);
    if (dur >= 0.22) zheng(t, m + 12, 0.024 * v, d);   // 古筝ふうは長めの音にだけ
  }
  // 主旋律をなぞる（中華版では、ふだんの音のかわりに二胡・古筝ふうの音）
  function leadPlay(m, t0, e8, fn) {
    var tt = t0;
    for (var i = 0; i < m.length; i += 2) {
      if (m[i]) { tap('lead', tt, m[i], m[i + 1] * e8, 1); if (china) chinaNote(tt, m[i], m[i + 1] * e8); else fn(tt, m[i], m[i + 1]); }
      tt += m[i + 1] * e8;
    }
  }
  // ---- 楽器 ----
  function osc(type, t, n, dur, vol, dest, opt) {
    opt = opt || {}; dest = RL(dest);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq(n);
    if (opt.vib) {
      var l = ac.createOscillator(), lg = ac.createGain();
      l.frequency.value = 6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(freq(n) * 0.012, t + Math.min(0.3, dur));
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.1);
    }
    var at = opt.at || 0.005, rel = opt.rel || 0.06;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at);
    g.gain.setValueAtTime(vol * (opt.sus || 0.8), t + Math.max(at, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    if (opt.lp) { var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(dest); o.start(t); o.stop(t + dur + rel + 0.02);
  }
  function pluck(t, n, vol, dest) {
    dest = RL(dest);
    var o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    o.type = 'square'; o.frequency.value = freq(n);
    f.type = 'lowpass'; f.frequency.setValueAtTime(freq(n) * 6, t); f.frequency.exponentialRampToValueAtTime(freq(n) * 1.2, t + 0.25);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(f); f.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.4);
  }
  function kick(t, vol, dest) {
    tap('kick', t, 0, 0, vol);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.22);
  }
  function nz(t, dur, vol, type, f, dest) {
    dest = RL(dest);
    var s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = getNoise(); fl.type = type; fl.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02);
  }


  // ---- BGM「リリロゼ・オーダー」（変ロ長調・4/4・16小節をくりかえし。このゲームのためのオリジナル曲） ----
  var F4 = 65, G4 = 67, A4 = 69, Bb4 = 70, C5 = 72, D5 = 74, Eb5 = 75, E5 = 76, F5 = 77, Fs5 = 78, G5 = 79, A5 = 81, Bb5 = 82, C6 = 84, R = 0;
  var MEL = [
    [F5, 1, D5, 1, F5, 1, G5, 1, F5, 2, D5, 2], [Bb4, 1, C5, 1, D5, 2, G5, 2, F5, 2],
    [Eb5, 1, D5, 1, C5, 1, Bb4, 1, C5, 2, G4, 2], [A4, 2, C5, 1, Eb5, 1, D5, 2, C5, 2],
    [F5, 1, D5, 1, F5, 1, G5, 1, Bb5, 2, A5, 1, G5, 1], [F5, 2, D5, 1, Bb4, 1, G5, 3, F5, 1],
    [Eb5, 1, G5, 1, C6, 2, A5, 1, F5, 1, Eb5, 2], [D5, 2, C5, 1, Bb4, 1, Bb4, 2, R, 2],
    [G5, 1, G5, 1, Bb5, 1, G5, 1, F5, 2, Eb5, 2], [Fs5, 1, A5, 1, Fs5, 1, D5, 1, A4, 2, D5, 2],
    [Bb4, 1, D5, 1, G5, 2, F5, 1, G5, 1, A5, 2], [Bb5, 2, A5, 1, G5, 1, E5, 2, C5, 2],
    [Eb5, 1, Eb5, 1, G5, 1, Eb5, 1, C6, 2, Bb5, 2], [A5, 1, G5, 1, F5, 1, Eb5, 1, C5, 2, A4, 2],
    [Bb4, 1, D5, 1, F5, 1, Bb5, 1, A5, 1, G5, 1, F5, 1, G5, 1], [Eb5, 2, D5, 1, C5, 1, D5, 1, F5, 1, Bb5, 2]
  ];
  var CH = { Bb: [58, 62, 65, 69], Gm: [55, 58, 62, 65], Cm: [55, 58, 60, 63], F: [57, 60, 63, 65], Eb: [58, 62, 63, 67], D: [54, 57, 60, 62], C: [55, 58, 60, 64], G: [55, 59, 62, 65] };
  var ROOT = { Bb: 34, Gm: 43, Cm: 36, F: 41, Eb: 39, D: 38, C: 36, G: 43 };
  var PROG = [['Bb'], ['Gm'], ['Cm'], ['F'], ['Bb'], ['Gm'], ['Cm', 'F'], ['Bb'], ['Eb'], ['D'], ['Gm'], ['C'], ['Cm'], ['F'], ['Bb', 'G'], ['Cm', 'F']];
  function bar1(bar, t0, loop) {
    var e8 = bgm.e8, prog = PROG[bar];
    for (var k = 0; k < 8; k++) {
      var t = t0 + k * e8;
      var cn = prog[prog.length > 1 && k >= 4 ? 1 : 0], ch = CH[cn], root = ROOT[cn];
      // ウォーキングベース（4分音符）
      if (k % 2 === 0) {
        var bn = [root, root + 7, root + 12, root + 10][k / 2];
        osc('triangle', t, bn, e8 * 1.6, 0.17, bgmGain, { rel: 0.04 });
      }
      // ハイハット（少しはねる）
      nz(t + (k % 2 ? e8 * 0.12 : 0), 0.035, k % 2 ? 0.045 : 0.07, 'highpass', 7500, bgmGain);
      // コード（2拍目と4拍目のうら）
      if (k === 1 || k === 3 || k === 5 || k === 7) ch.forEach(function (n) { pluck(t + e8 * 0.12, n, 0.02, bgmGain); });
    }
    kick(t0, 0.45, bgmGain); kick(t0 + 4 * e8, 0.45, bgmGain);
    if (bar % 4 === 3) kick(t0 + 7 * e8, 0.25, bgmGain);
    // クラップ
    nz(t0 + 2 * e8, 0.12, 0.16, 'bandpass', 1600, bgmGain); nz(t0 + 6 * e8, 0.12, 0.16, 'bandpass', 1600, bgmGain);
    if (bar === 15) { nz(t0 + 7 * e8, 0.08, 0.12, 'bandpass', 2400, bgmGain); nz(t0 + 7.5 * e8, 0.08, 0.14, 'bandpass', 2400, bgmGain); }
    // メロディ（2周目からオクターブ上のベルを重ねる）
    leadPlay(MEL[bar], t0, e8, function (tt, n, d) {
      osc('square', tt, n, d * e8 * 0.82, 0.05, bgmGain, { vib: d >= 3, lp: 3000, rel: 0.04 });
      if (loop % 2 === 1) osc('sine', tt, n + 12, d * e8 * 0.6, 0.04, bgmGain, { rel: 0.06 });
    });
  }

  // ---- 楽器（2曲目・3曲目用） ----
  // ギラッとしたスーパーソウ（のこぎり波を少しずつずらして3枚かさねる）
  function saw3(t, n, dur, vol, dest, lp, at) {
    dest = RL(dest);
    var g = ac.createGain(), f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = lp || 3200;
    [-14, 0, 14].forEach(function (d) {
      var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq(n); o.detune.value = d;
      o.connect(f); o.start(t); o.stop(t + dur + 0.12);
    });
    at = at || 0.008;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at);
    g.gain.setValueAtTime(vol * 0.8, t + Math.max(at, dur - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);
    f.connect(g); g.connect(dest);
  }
  // ピアノっぽいポロン
  function ping(t, n, vol, dest, dur) {
    dur = dur || 0.3; dest = RL(dest);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.value = freq(n);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 1.3, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  function snare(t, vol, dest) {
    tap('snare', t, 0, 0, vol);
    nz(t, 0.13, vol, 'bandpass', 1900, dest);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.06);
    g.gain.setValueAtTime(vol * 0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.1);
  }
  function hardKick(t, vol, dest) { kick(t, vol, dest); nz(t, 0.012, vol * 0.35, 'highpass', 3000, dest); }
  function play(n, d, e8, t, fn) { leadPlay(n, t, e8, fn); }   // 主旋律

  // ---- 2曲目「きらきら☆カウンター」（ニ長調・BPM180くらい・アイドルソングの王道っぽく。このゲームのためのオリジナル曲） ----
  var D5_ = 74, E5_ = 76, Fs5_ = 78, G5_ = 79, A5_ = 81, B5_ = 83, Cs6 = 85, D6_ = 86, E6_ = 88, B4_ = 71, Cs5 = 73;
  var MEL2 = [
    [Fs5_, 1, G5_, 1, A5_, 2, A5_, 1, B5_, 1, A5_, 2], [E5_, 2, Cs5, 1, E5_, 1, A5_, 3, R, 1],
    [D5_, 1, E5_, 1, Fs5_, 2, Fs5_, 1, A5_, 1, B5_, 2], [A5_, 1, Fs5_, 1, E5_, 1, Cs5, 1, E5_, 4],
    [D5_, 1, D5_, 1, G5_, 2, B5_, 1, A5_, 1, G5_, 2], [Fs5_, 1, G5_, 1, A5_, 2, D6_, 2, A5_, 2],
    [G5_, 1, Fs5_, 1, E5_, 2, B4_, 1, E5_, 1, G5_, 2], [A5_, 2, Cs6, 2, E5_, 2, R, 2],
    [D6_, 2, B5_, 1, A5_, 1, B5_, 2, D6_, 2], [Cs6, 1, B5_, 1, A5_, 2, E5_, 2, A5_, 2],
    [A5_, 1, B5_, 1, Cs6, 2, A5_, 1, Fs5_, 1, A5_, 2], [B5_, 3, A5_, 1, Fs5_, 2, D5_, 2],
    [G5_, 1, A5_, 1, B5_, 2, D6_, 1, B5_, 1, A5_, 2], [A5_, 1, B5_, 1, Cs6, 2, E6_, 2, Cs6, 2],
    [D6_, 3, A5_, 1, Fs5_, 2, A5_, 2], [D6_, 4, A5_, 1, B5_, 1, Cs6, 2]
  ];
  var CH2 = { D: [62, 66, 69], A: [61, 64, 69], Bm: [62, 66, 71], Fsm: [61, 66, 69], G: [62, 67, 71], Em: [64, 67, 71] };
  var RT2 = { D: 38, A: 45, Bm: 35, Fsm: 42, G: 43, Em: 40 };
  var PROG2 = [['D'], ['A'], ['Bm'], ['Fsm'], ['G'], ['D'], ['Em'], ['A'], ['G'], ['A'], ['Fsm'], ['Bm'], ['G'], ['A'], ['D'], ['D', 'A']];
  function bar2(bar, t0, loop) {
    var e8 = bgm.e8, prog = PROG2[bar], chorus = bar >= 8;
    for (var k = 0; k < 8; k++) {
      var t = t0 + k * e8, cn = prog[prog.length > 1 && k >= 4 ? 1 : 0], ch = CH2[cn], rt = RT2[cn];
      // オクターブではねるベース
      osc('square', t, k % 2 ? rt + 12 : rt, e8 * 0.7, 0.07, bgmGain, { lp: 900, rel: 0.03 });
      // 4つ打ち＋うらのオープンハイハット
      if (k % 2 === 0) kick(t, 0.5, bgmGain);
      nz(t, k % 2 ? 0.09 : 0.03, k % 2 ? 0.06 : 0.04, 'highpass', 8000, bgmGain);
      // サビはうらで「ハイ！ハイ！」っぽいクラップ
      if (chorus && k % 2) nz(t, 0.07, 0.07, 'bandpass', 1300, bgmGain);
      // コード：Aメロはうらでチャカチャカ、サビはのばす
      if (!chorus && k % 2) ch.forEach(function (n) { pluck(t, n, 0.022, bgmGain); });
    }
    if (chorus) { var hc = PROG2[bar]; hc.forEach(function (cn, i) { CH2[cn].forEach(function (n) { saw3(t0 + i * 4 * e8 * (hc.length > 1 ? 1 : 0), n, (hc.length > 1 ? 4 : 8) * e8 * 0.95, 0.012, bgmGain, 1800, 0.03); }); }); }
    snare(t0 + 2 * e8, 0.14, bgmGain); snare(t0 + 6 * e8, 0.14, bgmGain);
    if (bar === 7 || bar === 15) { snare(t0 + 6.5 * e8, 0.1, bgmGain); snare(t0 + 7 * e8, 0.12, bgmGain); snare(t0 + 7.5 * e8, 0.14, bgmGain); }
    // メロディ（キラキラのシンセ。サビはオクターブ上のベルもかさねる）
    play(MEL2[bar], 0, e8, t0, function (tt, n, d) {
      osc('square', tt, n, d * e8 * 0.85, 0.045, bgmGain, { vib: d >= 3, lp: 3600, rel: 0.04 });
      if (chorus || loop % 2 === 1) osc('sine', tt, n + 12, d * e8 * 0.5, 0.035, bgmGain, { rel: 0.08 });
    });
  }

  // ---- 3曲目「ローズ・オーバードライブ」（ロ短調・BPM200くらい・アートコアっぽいゴリゴリ。このゲームのためのオリジナル曲） ----
  var As5 = 82, Fs6 = 90;
  var MEL3 = [
    [Fs5_, 2, B5_, 2, D6_, 2, Cs6, 2], [B5_, 4, R, 2, G5_, 2], [A5_, 2, D6_, 2, Fs6, 2, E6_, 2], [Cs6, 4, R, 4],
    [Fs5_, 2, B5_, 2, D6_, 2, E6_, 2], [Fs6, 4, E6_, 2, D6_, 2], [E6_, 2, D6_, 2, B5_, 2, G5_, 2], [As5, 4, R, 4],
    [B5_, 2, A5_, 1, B5_, 1, D6_, 2, B5_, 2], [Cs6, 2, A5_, 2, E5_, 1, A5_, 1, Cs6, 2],
    [D6_, 1, Cs6, 1, D6_, 2, Fs6, 2, E6_, 2], [D6_, 3, Cs6, 1, B5_, 4],
    [B5_, 1, Cs6, 1, D6_, 2, E6_, 2, D6_, 2], [Cs6, 1, D6_, 1, E6_, 2, A5_, 2, Cs6, 2],
    [B5_, 2, Fs6, 2, E6_, 1, D6_, 1, Cs6, 2], [As5, 4, Cs6, 2, Fs6, 2]
  ];
  var CH3 = { Bm: [59, 62, 66], G: [59, 62, 67], D: [62, 66, 69], A: [61, 64, 69], Em: [59, 64, 67], Fs: [61, 66, 70] };
  var RT3 = { Bm: 35, G: 31, D: 38, A: 33, Em: 40, Fs: 30 };
  var PROG3 = ['Bm', 'G', 'D', 'A', 'Bm', 'G', 'Em', 'Fs', 'G', 'A', 'D', 'Bm', 'G', 'A', 'Bm', 'Fs'];
  var ARP = [0, 1, 2, 3, 1, 2, 3, 2, 0, 1, 2, 3, 2, 3, 1, 2];
  function bar3(bar, t0, loop) {
    var e8 = bgm.e8, e16 = e8 / 2, cn = PROG3[bar], ch = CH3[cn], rt = RT3[cn], full = bar >= 8;
    var tones = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24];
    for (var k = 0; k < 16; k++) {
      var t = t0 + k * e16;
      // かけあがるピアノ（16分）
      ping(t, tones[ARP[k]], full ? 0.022 : 0.03, bgmGain, 0.22);
      // 16分のハイハット
      nz(t, 0.02, k % 4 === 2 ? 0.05 : 0.025, 'highpass', 9000, bgmGain);
      // うらうちのゴリッとしたベース
      if (k % 4 === 2) osc('sawtooth', t, rt + 12, e16 * 1.6, 0.075, bgmGain, { lp: 700, rel: 0.02 });
    }
    // ハードなキック（ときどきタタッとたたみかける）
    [0, 4, 8, 12].forEach(function (k) { hardKick(t0 + k * e16, 0.6, bgmGain); });
    if (bar % 2 === 1) hardKick(t0 + 14 * e16, 0.45, bgmGain);
    if (bar % 4 === 2) hardKick(t0 + 10 * e16, 0.4, bgmGain);
    snare(t0 + 4 * e16, 0.17, bgmGain); snare(t0 + 12 * e16, 0.17, bgmGain);
    // 区切りはスネア連打
    if (bar === 7 || bar === 15) for (var r = 8; r < 16; r++) snare(t0 + r * e16, 0.05 + (r - 8) * 0.016, bgmGain);
    if (full) {
      // ストリングスっぽいパッド
      ch.forEach(function (n) { saw3(t0, n, 8 * e8 * 0.95, 0.01, bgmGain, 1400, 0.06); });
      // スーパーソウのリード
      play(MEL3[bar], 0, e8, t0, function (tt, n, d) { saw3(tt, n, d * e8 * 0.9, 0.022, bgmGain, 4200); });
    } else {
      // ベルの合図
      play(MEL3[bar], 0, e8, t0, function (tt, n, d) { osc('sine', tt, n, d * e8 * 0.7, 0.05, bgmGain, { rel: 0.1 }); if (loop % 2) osc('square', tt, n - 12, d * e8 * 0.5, 0.02, bgmGain, { lp: 2400 }); });
    }
  }


  // ---- 4曲目「書架のトッカータ」（ニ短調・BPM200くらい。チェンバロのバロック風から、間奏でメタルになる。このゲームのためのオリジナル曲） ----
  // 24小節：1〜8 チェンバロと通奏低音だけ／9〜16 ドラムが入る／17〜24 間奏のメタル（刻み・ツーバス・パワーコード・速弾き）
  var Cs6_ = 85, Eb6 = 87, F6 = 89, G6 = 91, A6 = 93, F5_ = 77, G5x = 79, Bb5_ = 82, C6_ = 84;
  var MEL4 = [
    [A5_, 2, D6_, 2, F6, 2, E6_, 1, D6_, 1], [Bb5_, 2, G5x, 2, D6_, 2, C6_, 1, Bb5_, 1],
    [C6_, 2, G5x, 2, E6_, 2, D6_, 1, C6_, 1], [A5_, 3, G5x, 1, F5_, 2, A5_, 2],
    [D6_, 2, Bb5_, 2, F6, 2, Eb6, 1, D6_, 1], [G5x, 2, E6_, 2, Bb5_, 2, A5_, 1, G5x, 1],
    [Cs6_, 2, E6_, 2, A6, 2, G6, 2], [F6, 2, E6_, 1, D6_, 1, D6_, 4],
    [D6_, 1, E6_, 1, F6, 2, D6_, 2, Bb5_, 2], [E6_, 1, F6, 1, G6, 2, E6_, 2, C6_, 2],
    [F6, 2, C6_, 2, A5_, 2, F5_, 2], [D6_, 2, F6, 2, A6, 2, F6, 2],
    [G6, 2, F6, 1, E6_, 1, D6_, 2, Bb5_, 2], [A5_, 2, Cs6_, 2, E6_, 2, G6, 2],
    [F6, 2, D6_, 2, A5_, 2, F5_, 2], [E5_, 2, A5_, 2, Cs6_, 2, E6_, 2]
  ];
  var CH4 = { Dm: [62, 65, 69], Gm: [62, 67, 70], C: [64, 67, 72], F: [65, 69, 72], Bb: [62, 65, 70], Edim: [64, 67, 70], A: [61, 64, 69] };
  var RT4 = { Dm: 38, Gm: 43, C: 36, F: 41, Bb: 34, Edim: 40, A: 33 };
  var PROG4 = ['Dm', 'Gm', 'C', 'F', 'Bb', 'Edim', 'A', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Gm', 'A', 'Dm', 'A',
               'Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Bb', 'A'];
  var HSC = [74, 76, 77, 79, 81, 82, 85];   // ニ短調の和声的短音階（D E F G A B♭ C♯）
  var RUN = [7, 6, 8, 7, 9, 8, 6, 5];       // 間奏の速弾き：小節ごとの出だしの高さ
  function hsc(i) { var o = Math.floor(i / 7); return HSC[((i % 7) + 7) % 7] + 12 * o; }
  function bar4(bar, t0, loop) {
    var e8 = bgm.e8, e16 = e8 / 2, cn = PROG4[bar], ch = CH4[cn], rt = RT4[cn];
    if (bar < 16) {
      var drums = bar >= 8;
      // チェンバロ：16分で分散和音（バッハのプレリュードふう）
      var fig = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 2, 3], tn = [ch[0], ch[1], ch[2], ch[0] + 12];
      for (var k = 0; k < 16; k++) {
        pluck(t0 + k * e16, tn[fig[k]], 0.026, bgmGain);
        if (drums) nz(t0 + k * e16, 0.02, k % 2 ? 0.02 : 0.035, 'highpass', 9000, bgmGain);
      }
      // 通奏低音（8分で歩く）
      for (var b = 0; b < 8; b++) osc('triangle', t0 + b * e8, [rt, rt + 12, rt + 7, rt + 12][b % 4], e8 * 0.9, 0.12, bgmGain, { rel: 0.03 });
      if (drums) {
        [0, 4, 8, 12].forEach(function (q) { hardKick(t0 + q * e16, 0.5, bgmGain); });
        snare(t0 + 4 * e16, 0.15, bgmGain); snare(t0 + 12 * e16, 0.15, bgmGain);
        if (bar === 15) for (var r = 8; r < 16; r++) snare(t0 + r * e16, 0.05 + (r - 8) * 0.018, bgmGain);
      }
      // 主旋律（オルガンふうの矩形波。くり返しの2周目からオクターブ下もかさねる）
      play(MEL4[bar], 0, e8, t0, function (tt, n, d) {
        osc('square', tt, n, d * e8 * 0.9, drums ? 0.04 : 0.045, bgmGain, { lp: 2600, rel: 0.04, vib: d >= 3 });
        if (loop % 2 === 1 || drums) osc('sine', tt, n - 12, d * e8 * 0.8, 0.03, bgmGain, { rel: 0.05 });
      });
      return;
    }
    // ---- 間奏：メタル ----
    var mb = bar - 16;
    // ツーバス（16分）とスネア、小節のあたまにクラッシュ
    for (var q = 0; q < 16; q++) { if (q % 4 === 0) hardKick(t0 + q * e16, 0.55, bgmGain); else kick(t0 + q * e16, 0.32, bgmGain); }   // 軽めに：うらはふつうのキック
    snare(t0 + 4 * e16, 0.2, bgmGain); snare(t0 + 12 * e16, 0.2, bgmGain);
    nz(t0, mb % 2 === 0 ? 0.6 : 0.25, 0.09, 'highpass', 5000, bgmGain);
    if (mb === 7) for (var r2 = 8; r2 < 16; r2++) snare(t0 + r2 * e16, 0.06 + (r2 - 8) * 0.02, bgmGain);
    // ブリッジミュートの刻み（ざらっとしたのこぎり波を低めのフィルターで）
    for (var c = 0; c < 16; c++) {
      var acc = c === 0 || c === 3 || c === 6 || c === 10 || c === 12;
      osc('sawtooth', t0 + c * e16, rt + 12 + (acc ? 0 : 0), e16 * (acc ? 0.9 : 0.5), acc ? 0.09 : 0.06, bgmGain, { lp: acc ? 1100 : 520, rel: 0.02 });
    }
    // パワーコード（ルート＋5度＋オクターブ）を2拍ずつ
    [0, 8].forEach(function (s) { [rt + 24, rt + 31, rt + 36].forEach(function (n) { saw3(t0 + s * e16, n, 6 * e16, 0.012, bgmGain, 2200, 0.005); }); });
    // 速弾きのリード（和声的短音階を4音ずつずらしておりる、バロックふうのシーケンス）
    var st0 = RUN[mb];
    for (var l = 0; l < 16; l++) {
      var idx = st0 - Math.floor(l / 4) - [0, 1, 2, 1][l % 4];
      osc('sawtooth', t0 + l * e16, hsc(idx), e16 * 0.85, 0.05, bgmGain, { lp: 4200, rel: 0.02 });   // のこぎり波1枚で軽く
    }
  }

  // ======== どりちゅみの4曲（このゲームのためのオリジナル曲。お店のテーマが どりちゅみ のときだけ） ========
  // どりちゅみの曲は、曲ごとに音量をそろえる小さな出口を通す
  var DO = null, dNode = null;
  function dOut(v) { if (!dNode) { dNode = ac.createGain(); dNode.connect(bgmGain); } dNode.gain.value = v; DO = dNode; }
  // オルゴール（すぐ消えるやわらかい音）
  function mbox(t, n, vol) {
    osc('sine', t, n, 0.06, vol, DO, { at: 0.003, rel: 0.9, sus: 0.7 });
    osc('sine', t, n + 12, 0.04, vol * 0.3, DO, { at: 0.002, rel: 0.4, sus: 0.6 });
  }
  // ベル
  function bell(t, n, vol) {
    osc('triangle', t, n, 0.05, vol, DO, { at: 0.003, rel: 0.6, sus: 0.7 });
    osc('sine', t, n + 24, 0.03, vol * 0.25, DO, { at: 0.002, rel: 0.3, sus: 0.5 });
  }
  // やわらかいパッド（ゆっくり立ちあがる三角波の和音）
  function pad(t, notes, dur, vol) { notes.forEach(function (n) { osc('triangle', t, n, dur, vol, DO, { at: Math.min(0.25, dur * 0.3), rel: 0.25, sus: 0.9 }); }); }
  function shaker(t, vol) { nz(t, 0.04, vol, 'highpass', 8500, DO); }
  function softKick(t, vol) { kick(t, vol, DO); }
  function mel(m, t0, e8, fn) { leadPlay(m, t0, e8, fn); }   // 主旋律

  // 1曲目「ゆめみるカウンター」：ヘ長調。オルゴールとパッドでのんびり
  var D1_CH = { F: [53, 57, 60], Dm: [50, 53, 57], Bb: [50, 53, 58], C: [52, 55, 60], Am: [52, 57, 60], Gm: [50, 55, 58] };
  var D1_RT = { F: 41, Dm: 38, Bb: 46, C: 36, Am: 45, Gm: 43 };
  var D1_PR = [['F'], ['Dm'], ['Bb'], ['C'], ['F'], ['Am'], ['Bb'], ['C'], ['Dm'], ['Am'], ['Bb'], ['F'], ['Gm'], ['C'], ['F'], ['Bb', 'C']];
  var D1_MEL = [
    [77, 2, 76, 1, 77, 1, 81, 2, 79, 2], [77, 2, 74, 2, 76, 1, 77, 1, 74, 2], [74, 2, 72, 1, 74, 1, 77, 2, 70, 2], [72, 3, 79, 1, 76, 4],
    [77, 2, 76, 1, 77, 1, 84, 2, 81, 2], [81, 2, 79, 1, 77, 1, 76, 2, 72, 2], [74, 1, 77, 1, 82, 2, 81, 1, 79, 1, 77, 2], [79, 4, 0, 4],
    [74, 1, 77, 1, 81, 2, 79, 2, 77, 2], [76, 1, 72, 1, 76, 2, 79, 2, 76, 2], [74, 2, 77, 2, 82, 3, 81, 1], [81, 2, 77, 2, 72, 4],
    [79, 2, 82, 1, 79, 1, 77, 2, 74, 2], [76, 2, 79, 2, 84, 2, 82, 2], [81, 1, 79, 1, 77, 1, 76, 1, 77, 2, 72, 2], [74, 2, 76, 2, 77, 4]
  ];
  function dbar1(bar, t0, loop) {
    dOut(1.75);
    var e8 = bgm.e8, pr = D1_PR[bar];
    pr.forEach(function (cn, i) { var half = pr.length > 1, st = t0 + i * 4 * e8; pad(st, D1_CH[cn], (half ? 4 : 8) * e8 * 0.98, 0.022); osc('triangle', st, D1_RT[cn], 2 * e8, 0.12, DO, { rel: 0.08 }); osc('triangle', st + 4 * e8 * (half ? 0.5 : 1), D1_RT[cn] + 7, 2 * e8, 0.09, DO, { rel: 0.08 }); });
    softKick(t0, 0.18); softKick(t0 + 4 * e8, 0.15);
    for (var k = 1; k < 8; k += 2) shaker(t0 + k * e8, 0.03);
    mel(D1_MEL[bar], t0, e8, function (tt, n, d) { mbox(tt, n, 0.075); if (loop % 2 === 1) bell(tt, n + 12, 0.018); });
    if (loop % 2 === 1 && bar % 2 === 1) [0, 2, 4, 6].forEach(function (k, i) { mbox(t0 + k * e8 + e8, D1_CH[pr[0]][i % 3] + 24, 0.025); });   // 2周目はきらきらの合いの手
  }

  // 2曲目「ふわふわリボン」：ト長調。ベルとピチカートで軽くはねる
  var D2_CH = { G: [55, 59, 62], Em: [52, 55, 59], C: [52, 55, 60], D: [54, 57, 62], Bm: [54, 59, 62], Am: [52, 57, 60] };
  var D2_RT = { G: 43, Em: 40, C: 36, D: 38, Bm: 35, Am: 45 };
  var D2_PR = [['G'], ['Em'], ['C'], ['D'], ['G'], ['Bm'], ['C'], ['D'], ['Em'], ['Bm'], ['C'], ['G'], ['Am'], ['D'], ['G'], ['C', 'D']];
  var D2_MEL = [
    [79, 1, 81, 1, 83, 2, 86, 2, 83, 2], [81, 2, 79, 1, 76, 1, 79, 4], [76, 1, 79, 1, 84, 2, 83, 1, 81, 1, 79, 2], [78, 2, 81, 2, 86, 4],
    [83, 1, 86, 1, 91, 2, 88, 2, 86, 2], [86, 2, 83, 1, 81, 1, 78, 2, 83, 2], [84, 1, 83, 1, 81, 1, 79, 1, 76, 2, 79, 2], [81, 4, 0, 2, 74, 2],
    [76, 1, 79, 1, 83, 2, 81, 2, 79, 2], [78, 1, 81, 1, 86, 2, 83, 2, 78, 2], [79, 2, 84, 2, 88, 2, 86, 2], [86, 2, 83, 2, 79, 4],
    [84, 1, 83, 1, 81, 2, 76, 2, 81, 2], [78, 2, 81, 1, 84, 1, 86, 2, 90, 2], [91, 1, 88, 1, 86, 1, 83, 1, 86, 2, 79, 2], [81, 2, 83, 2, 79, 4]
  ];
  function dbar2(bar, t0, loop) {
    dOut(2.4);
    var e8 = bgm.e8, pr = D2_PR[bar], sw = e8 * 0.16;
    for (var k = 0; k < 8; k++) {
      var cn = pr[pr.length > 1 && k >= 4 ? 1 : 0], t = t0 + k * e8 + (k % 2 ? sw : 0);
      if (k % 2 === 0) pluck(t, D2_RT[cn] + (k === 4 ? 7 : 0) + 12, 0.11, DO);                    // ピチカートふうのベース
      else D2_CH[cn].forEach(function (n) { pluck(t, n + 12, 0.016, DO); });                       // うらでぽろん
      shaker(t, k % 2 ? 0.028 : 0.018);
    }
    softKick(t0, 0.21); softKick(t0 + 4 * e8, 0.18);
    nz(t0 + 2 * e8, 0.09, 0.07, 'bandpass', 1800, DO); nz(t0 + 6 * e8, 0.09, 0.07, 'bandpass', 1800, DO);   // やわらかいクラップ
    mel(D2_MEL[bar], t0, e8, function (tt, n, d) { bell(tt, n, 0.06); if (d >= 2) osc('sine', tt, n, d * e8 * 0.7, 0.022, DO, { at: 0.04, rel: 0.1 }); if (loop % 2 === 1) mbox(tt, n - 12, 0.03); });
  }

  // 3曲目「きらきら☆スリープ」：ニ長調。16分のきらきらアルペジオで少し速め
  var D3_CH = { D: [57, 62, 66], A: [57, 61, 64], Bm: [54, 59, 62], G: [55, 59, 62], 'F#m': [54, 57, 61], Em: [52, 55, 59] };
  var D3_RT = { D: 38, A: 45, Bm: 35, G: 43, 'F#m': 42, Em: 40 };
  var D3_PR = [['D'], ['A'], ['Bm'], ['G'], ['D'], ['A'], ['G'], ['A'], ['Bm'], ['F#m'], ['G'], ['D'], ['Em'], ['A'], ['D'], ['G', 'A']];
  var D3_MEL = [
    [78, 2, 81, 2, 86, 2, 85, 1, 83, 1], [81, 3, 76, 1, 81, 2, 83, 2], [86, 2, 83, 1, 81, 1, 78, 2, 83, 2], [79, 1, 81, 1, 83, 2, 86, 4],
    [90, 2, 88, 1, 86, 1, 85, 2, 86, 2], [88, 2, 85, 1, 81, 1, 76, 2, 81, 2], [83, 1, 86, 1, 91, 2, 90, 2, 88, 2], [88, 4, 0, 4],
    [83, 1, 86, 1, 90, 2, 88, 2, 86, 2], [85, 2, 81, 1, 85, 1, 88, 4], [86, 1, 83, 1, 79, 2, 83, 2, 86, 2], [90, 4, 86, 4],
    [88, 2, 86, 1, 83, 1, 79, 2, 83, 2], [85, 2, 88, 2, 93, 4], [90, 1, 88, 1, 86, 1, 85, 1, 86, 2, 81, 2], [83, 2, 85, 2, 86, 4]
  ];
  function dbar3(bar, t0, loop) {
    dOut(1.2);
    var e8 = bgm.e8, e16 = e8 / 2, pr = D3_PR[bar];
    for (var q = 0; q < 16; q++) {
      var cn = pr[pr.length > 1 && q >= 8 ? 1 : 0], ch = D3_CH[cn];
      pluck(t0 + q * e16, ch[[0, 1, 2, 1][q % 4]] + 24, q % 4 === 0 ? 0.024 : 0.015, DO);          // きらきらアルペジオ
      if (q % 4 === 0) { softKick(t0 + q * e16, 0.24); osc('triangle', t0 + q * e16, D3_RT[cn] + (q === 8 ? 12 : 0), 3 * e16, 0.12, DO, { rel: 0.05 }); }
      if (q % 4 === 2) shaker(t0 + q * e16, 0.04);
    }
    pr.forEach(function (cn, i) { pad(t0 + i * 4 * e8, D3_CH[cn], (pr.length > 1 ? 4 : 8) * e8 * 0.98, 0.016); });
    nz(t0 + 2 * e8, 0.1, 0.08, 'bandpass', 2000, DO); nz(t0 + 6 * e8, 0.1, 0.08, 'bandpass', 2000, DO);
    mel(D3_MEL[bar], t0, e8, function (tt, n, d) { osc('sine', tt, n, d * e8 * 0.8, 0.055, DO, { rel: 0.08, vib: d >= 4 }); bell(tt, n + 12, 0.022); if (loop % 2 === 1) osc('square', tt, n - 12, d * e8 * 0.6, 0.012, DO, { lp: 2000 }); });
  }

  // 4曲目「ドリーム・アンセム」：イ短調・BPM200。アンセム×トランス（24小節：駆けだし8→ブレイク4→ビルドアップ4→ドロップ8）
  var D4_CH = { Am: [57, 60, 64], F: [57, 60, 65], C: [55, 60, 64], G: [55, 59, 62] };
  var D4_RT = { Am: 33, F: 41, C: 36, G: 43 };
  var D4_PR = ['Am', 'F', 'C', 'G'];
  var D4_MEL = [
    [76, 2, 76, 1, 79, 1, 81, 2, 84, 2], [83, 2, 81, 1, 79, 1, 81, 4], [79, 2, 79, 1, 81, 1, 84, 2, 88, 2], [86, 3, 84, 1, 83, 4],
    [76, 2, 76, 1, 79, 1, 81, 2, 84, 2], [88, 2, 86, 1, 84, 1, 86, 4], [84, 2, 83, 1, 84, 1, 88, 2, 91, 2], [91, 3, 88, 1, 86, 2, 83, 2]
  ];
  function dbar4(bar, t0, loop) {
    dOut(1.0); chinaUp = bar >= 8 && bar < 12 ? 1.9 : 1;
    var e8 = bgm.e8, e16 = e8 / 2, cn = D4_PR[bar % 4], ch = D4_CH[cn], rt = D4_RT[cn], k;
    var drive = bar < 8, brk = bar >= 8 && bar < 12, build = bar >= 12 && bar < 16, drop = bar >= 16;
    // キック（ブレイクではお休み。ビルドアップの後半でもどってくる）
    if (drive || drop) for (k = 0; k < 4; k++) hardKick(t0 + k * 2 * e8, drop ? 0.62 : 0.55, DO);
    if (build && bar >= 14) for (k = 0; k < 4; k++) kick(t0 + k * 2 * e8, 0.25 + (bar - 14) * 0.12 + k * 0.03, DO);
    // 裏打ちのベース
    if (drive || drop) for (k = 0; k < 4; k++) { osc('sawtooth', t0 + (k * 2 + 1) * e8, rt + 12, e8 * 0.85, 0.09, DO, { lp: drop ? 900 : 700, rel: 0.02 }); osc('sine', t0 + (k * 2 + 1) * e8, rt, e8 * 0.8, 0.12, DO, { rel: 0.02 }); }
    // ハイハット・クラップ
    if (drive || drop) { for (k = 0; k < 4; k++) nz(t0 + (k * 2 + 1) * e8, 0.06, drop ? 0.07 : 0.05, 'highpass', 7000, DO); snare(t0 + 2 * e8, 0.14, DO); snare(t0 + 6 * e8, 0.14, DO); }
    if (drop && (bar === 16 || bar === 20)) nz(t0, 1.0, 0.1, 'highpass', 4500, DO);   // クラッシュ
    // 駆けだし：8分のアルペジオ（後半4小節はリードの予告）
    if (drive) for (k = 0; k < 8; k++) pluck(t0 + k * e8, ch[k % 3] + 12 + (k >= 4 && bar >= 4 ? 12 : 0), 0.035, DO);
    if (drive && bar >= 4) mel(D4_MEL[bar % 4], t0, e8, function (tt, n, d) { osc('square', tt, n - 12, d * e8 * 0.7, 0.025, DO, { lp: 1800, rel: 0.04 }); });
    // ブレイク：スーパーソウのパッドと、歌うメロディ
    if (brk || build) ch.forEach(function (n) { saw3(t0, n, 8 * e8 * 0.98, brk ? 0.014 : 0.014 + (bar - 12) * 0.002, DO, brk ? 1500 : 1500 + (bar - 12) * 700, 0.2); });
    if (brk) mel(D4_MEL[bar - 8], t0, e8, function (tt, n, d) { osc('sine', tt, n, d * e8 * 0.9, 0.1, DO, { vib: d >= 3, rel: 0.12 }); osc('triangle', tt, n + 12, d * e8 * 0.6, 0.025, DO, { rel: 0.1 }); });
    // ビルドアップ：スネアロールがこまかくなり、ノイズがのぼっていく
    if (build) {
      var step = bar === 12 ? 2 * e8 : (bar === 13 ? e8 : e16), n2 = Math.round(8 * e8 / step);
      for (k = 0; k < n2; k++) snare(t0 + k * step, 0.05 + ((bar - 12) * n2 + k) / (4 * n2) * 0.14, DO);
      nz(t0, 8 * e8, 0.04 + (bar - 12) * 0.015, 'bandpass', 1200 + (bar - 12) * 1500, DO);
      mel(D4_MEL[bar - 8], t0, e8, function (tt, n, d) { saw3(tt, n, d * e8 * 0.85, 0.022 + (bar - 12) * 0.003, DO, 2000 + (bar - 12) * 600); });
    }
    // ドロップ：裏で刻むスーパーソウの和音と、大きく歌うアンセムのリード
    if (drop) {
      for (k = 0; k < 4; k++) ch.forEach(function (n) { saw3(t0 + (k * 2 + 1) * e8, n + 12, e8 * 0.9, 0.009, DO, 3000, 0.004); });
      mel(D4_MEL[bar - 16], t0, e8, function (tt, n, d) { saw3(tt, n, d * e8 * 0.9, 0.03, DO, 4500); saw3(tt, n - 12, d * e8 * 0.9, 0.012, DO, 2500); osc('sine', tt, n + 12, d * e8 * 0.7, 0.03, DO, { rel: 0.06 }); });
    }
  }
  // ======== ギターふうのシンセと和の楽器 ========
  // ギターふうのシンセ：のこぎり波2枚を1音ずつフィルターに通す。いちばん低い音は E2 より下にしない（低すぎる音はこもってにごる）
  var GTR = [];
  function gtrBus(dest, tone) {
    for (var i = 0; i < GTR.length; i++) if (GTR[i].dest === dest && GTR[i].tone === tone) return GTR[i].inp;
    var hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90;
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = tone;
    var g = ac.createGain(); g.gain.value = 0.6;
    hp.connect(lp); lp.connect(g); g.connect(dest);
    GTR.push({ dest: dest, tone: tone, inp: hp });
    return hp;
  }
  // notes をいっしょに鳴らす（パワーコードは [根音, 5度]）。mute：ブリッジミュート（こもった短い刻み）
  function gtr(bus, t, notes, dur, vol, mute) {
    var g = ac.createGain(), f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.setValueAtTime(mute ? 900 : 2600, t); f.frequency.exponentialRampToValueAtTime(mute ? 380 : 1300, t + Math.min(0.25, dur)); f.connect(g);   // はじいた直後だけ明るい
    notes.forEach(function (n) {
      while (n < 40) n += 12;
      [-7, 7].forEach(function (d) { var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq(n); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + dur + 0.06); });
    });
    var v = vol / Math.sqrt(notes.length);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004);
    g.gain.setValueAtTime(v * (mute ? 0.45 : 0.8), t + Math.max(0.005, dur - 0.03)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
    g.connect(bus);
  }
  // 尺八ふうの笛（少し下からすくいあげて、息の音とビブラートつき）
  function shaku(t, n, dur, vol, dest) {
    dest = RL(dest);
    var o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq(n - 0.8), t); o.frequency.exponentialRampToValueAtTime(freq(n), t + 0.07);
    o2.type = 'triangle'; o2.frequency.setValueAtTime(freq(n + 11.2), t); o2.frequency.exponentialRampToValueAtTime(freq(n + 12), t + 0.07);
    l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(freq(n) * 0.012, t + Math.min(0.35, dur)); l.connect(lg); lg.connect(o.frequency);
    var og = ac.createGain(); og.gain.value = 0.12; o2.connect(og); og.connect(g); o.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.05);
    g.gain.setValueAtTime(vol * 0.85, t + Math.max(0.06, dur - 0.06)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    g.connect(dest);
    [o, o2, l].forEach(function (x) { x.start(t); x.stop(t + dur + 0.15); });
    nz(t, 0.09, vol * 0.35, 'bandpass', Math.min(6000, freq(n) * 3), dest);   // 息の音
  }
  // 琴ふうのはじく音（つめで弾いた直後に少し高い音から落ちる）
  function koto(t, n, vol, dest, len) {
    len = len || 0.9; dest = RL(dest);
    var o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(freq(n) * 1.025, t); o.frequency.exponentialRampToValueAtTime(freq(n), t + 0.05);
    o2.type = 'sine'; o2.frequency.value = freq(n) * 2;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(vol * 0.4, t + 0.002); g2.gain.exponentialRampToValueAtTime(0.0001, t + len * 0.35);
    o.connect(g); o2.connect(g2); g.connect(dest); g2.connect(dest);
    o.start(t); o2.start(t); o.stop(t + len + 0.02); o2.stop(t + len * 0.35 + 0.02);
  }
  // 和太鼓（低い「ドン」）
  function taiko(t, vol, dest, hi) {
    tap(hi ? 'snare' : 'kick', t, 0, 0, vol);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(hi ? 160 : 105, t); o.frequency.exponentialRampToValueAtTime(hi ? 95 : 52, t + 0.25);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (hi ? 0.3 : 0.55));
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.6);
    nz(t, 0.05, vol * 0.4, 'lowpass', 900, dest);
  }
  function seq(m, t0, e8, fn) { leadPlay(m, t0, e8, fn); }   // 主旋律

  // ---- 「禁書庫の門番」：ホ短調・BPM200・ボス曲。ギターふうの刻みとスーパーソウ（このゲームのためのオリジナル曲） ----
  // 24小節：1〜4 前奏（ギターのギャロップとブラスの合図）／5〜12 Aメロ（チップチューンふうのリード）／13〜16 盛りあげ／17〜24 サビ（スーパーソウのリード）
  var GA_CH = { Em: [52, 55, 59], C: [48, 52, 55], D: [50, 54, 57], Bm: [47, 50, 54], Am: [45, 48, 52], B: [47, 51, 54], G: [43, 47, 50] };
  var GA_PR = ['Em', 'Em', 'C', 'D', 'Em', 'C', 'D', 'Bm', 'Em', 'C', 'Am', 'B', 'C', 'D', 'Bm', 'B', 'Em', 'C', 'G', 'D', 'Em', 'C', 'B', 'Em'];
  var GA_MEL = [
    null, null, null, null,
    [76, 2, 79, 1, 78, 1, 76, 2, 71, 2], [72, 2, 76, 2, 79, 3, 78, 1], [74, 1, 76, 1, 78, 2, 81, 2, 79, 1, 78, 1], [78, 4, 71, 2, 74, 2],
    [76, 2, 79, 1, 81, 1, 83, 2, 81, 1, 79, 1], [79, 2, 76, 2, 72, 2, 79, 2], [81, 1, 79, 1, 76, 1, 72, 1, 76, 2, 81, 2], [78, 4, 75, 2, 71, 2],
    [72, 2, 76, 2, 79, 2, 84, 2], [74, 2, 78, 2, 81, 2, 86, 2], [83, 2, 78, 2, 74, 2, 71, 2], [75, 2, 78, 2, 81, 2, 83, 2],
    [83, 3, 81, 1, 79, 2, 83, 2], [84, 3, 83, 1, 79, 2, 76, 2], [79, 2, 83, 2, 86, 3, 84, 1], [83, 2, 81, 2, 78, 4],
    [83, 3, 81, 1, 79, 2, 88, 2], [86, 2, 84, 2, 83, 2, 79, 2], [81, 1, 83, 1, 84, 2, 81, 2, 75, 2], [76, 6, 0, 2]
  ];
  var GALLOP = [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1];
  function gbarA(bar, t0, loop) {
    lOut(0.86);
    var e8 = bgm.e8, e16 = e8 / 2, cn = GA_PR[bar], ch = GA_CH[cn], r = ch[0] - 12, k;
    var intro = bar < 4, verse = bar >= 4 && bar < 12, build = bar >= 12 && bar < 16, chorus = bar >= 16;
    var bus = gtrBus(LO, 3400);
    // ドラム
    for (k = 0; k < 4; k++) hardKick(t0 + k * 2 * e8, 0.55, LO);
    if (chorus) for (k = 0; k < 4; k++) kick(t0 + (k * 2 + 1.5) * e8, 0.3, LO);   // サビはツーバスふう
    if (!intro || bar >= 2) { snare(t0 + 2 * e8, 0.16, LO); snare(t0 + 6 * e8, 0.16, LO); }
    for (k = 0; k < 4; k++) nz(t0 + (k * 2 + 1) * e8, 0.07, 0.05, 'highpass', 7500, LO);
    if (bar === 0 || bar === 4 || bar === 16 || bar === 20) nz(t0, 0.9, 0.09, 'highpass', 4500, LO);   // クラッシュ
    if (bar === 15 || bar === 3) for (k = 8; k < 16; k++) snare(t0 + k * e16, 0.05 + (k - 8) * 0.018, LO);
    // ギター：ギャロップの刻み（ブリッジミュート）と、小節のあたまのパワーコード
    if (!build) {
      for (k = 0; k < 16; k++) if (GALLOP[k] && k !== 0 && k !== 8) gtr(bus, t0 + k * e16, [r], e16 * 0.8, 0.22, true);
      [0, 8].forEach(function (s) { gtr(bus, t0 + s * e16, [r, r + 7], e16 * (chorus ? 3.5 : 1.6), 0.2, false); });
    } else {
      [0, 8].forEach(function (s) { gtr(bus, t0 + s * e16, [r, r + 7], e16 * 7.4, 0.2, false); });   // 盛りあげはのばす
    }
    // ベース（8分でうねる）
    for (k = 0; k < 8; k++) osc('sawtooth', t0 + k * e8, (k % 2 ? r + 12 : r), e8 * 0.8, 0.05, LO, { lp: 600, rel: 0.02 });
    // 前奏：ブラスの合図（タン・タン・ターン）
    if (intro) [[0, 1.5], [3, 1.5], [6, 2]].forEach(function (h) { ch.forEach(function (n) { saw3(t0 + h[0] * e8, n + 12, h[1] * e8 * 0.8, 0.011, LO, 2600, 0.01); }); });
    // メロディ
    var m = GA_MEL[bar]; if (!m) return;
    if (verse) seq(m, t0, e8, function (tt, n, d) { osc('square', tt, n, d * e8 * 0.88, 0.04, LO, { lp: 3400, rel: 0.04, vib: d >= 3 }); if (loop % 2 === 1) osc('sine', tt, n + 12, d * e8 * 0.6, 0.02, LO, { rel: 0.06 }); });
    if (build) seq(m, t0, e8, function (tt, n, d) { saw3(tt, n, d * e8 * 0.9, 0.018, LO, 3000); });
    if (chorus) {
      ch.forEach(function (n) { saw3(t0, n + 12, 8 * e8 * 0.97, 0.006, LO, 1600, 0.08); });   // うすいパッド
      seq(m, t0, e8, function (tt, n, d) { saw3(tt, n, d * e8 * 0.9, 0.026, LO, 4400); osc('square', tt, n - 12, d * e8 * 0.85, 0.016, LO, { lp: 2200, rel: 0.03 }); });
    }
  }

  // ---- 「書架に眠る軍記」：イ短調（都節ふう）・BPM184。本棚の奥で眠っていた古い軍記が目をさます、重めのラスボス曲（このゲームのためのオリジナル曲） ----
  // 24小節：1〜4 琴と太鼓だけ／5〜12 ギターの重い刻み＋琴の16分／13〜16 太鼓のたたみかけ／17〜24 サビ（尺八ふうの笛と琴で歌う）
  var GB_CH = { Am: [57, 60, 64], Bb: [58, 62, 65], Dm: [57, 62, 65], E: [56, 59, 64], F: [57, 60, 65], G: [55, 59, 62] };
  var GB_RT = { Am: 45, Bb: 46, Dm: 38, E: 40, F: 41, G: 43 };
  var GB_PR = ['Am', 'Am', 'Bb', 'E', 'Am', 'Bb', 'Am', 'Bb', 'Dm', 'Bb', 'E', 'E', 'F', 'G', 'Am', 'E', 'Am', 'F', 'G', 'Dm', 'Am', 'Bb', 'E', 'Am'];
  var GB_MEL = [
    [81, 1, 77, 1, 76, 2, 74, 1, 70, 1, 69, 2], [76, 1, 77, 1, 81, 2, 82, 2, 81, 2], [82, 1, 81, 1, 77, 1, 76, 1, 74, 2, 70, 2], [69, 2, 70, 2, 76, 4],
    [69, 2, 74, 2, 76, 3, 77, 1], [76, 2, 74, 1, 70, 1, 69, 4], [69, 2, 74, 2, 76, 2, 81, 2], [82, 3, 81, 1, 77, 4],
    [74, 2, 77, 2, 81, 3, 82, 1], [81, 2, 77, 1, 76, 1, 74, 4], [76, 2, 80, 2, 83, 2, 80, 2], [76, 6, 0, 2],
    [77, 2, 81, 2, 84, 4], [79, 2, 83, 2, 86, 4], [88, 3, 86, 1, 84, 2, 81, 2], [80, 2, 83, 2, 86, 2, 88, 2],
    [88, 3, 84, 1, 81, 2, 88, 2], [89, 3, 88, 1, 84, 2, 81, 2], [86, 2, 83, 2, 79, 2, 86, 2], [81, 2, 86, 2, 89, 3, 88, 1],
    [88, 3, 86, 1, 82, 2, 81, 2], [82, 2, 86, 2, 89, 2, 86, 2], [88, 2, 86, 1, 83, 1, 80, 2, 83, 2], [81, 6, 0, 2]
  ];
  var GB_ARP = [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 2, 1, 0, 1];
  function gbarB(bar, t0, loop) {
    lOut(0.74);
    var e8 = bgm.e8, e16 = e8 / 2, cn = GB_PR[bar], ch = GB_CH[cn], rt = GB_RT[cn], r = rt < 40 ? rt + 12 : rt, k;
    var intro = bar < 4, verse = bar >= 4 && bar < 12, build = bar >= 12 && bar < 16, chorus = bar >= 16;
    var bus = gtrBus(LO, 2600);
    // 太鼓とドラム
    if (intro) { taiko(t0, 0.5, LO); taiko(t0 + 3 * e8, 0.35, LO, true); taiko(t0 + 6 * e8, 0.45, LO); if (bar === 3) for (k = 0; k < 4; k++) taiko(t0 + (4 + k) * e8, 0.3 + k * 0.06, LO, true); }
    if (verse || chorus) {
      for (k = 0; k < 16; k++) if (k % 2 === 0 || chorus) (k % 4 === 0 ? hardKick : kick)(t0 + k * e16, k % 4 === 0 ? 0.55 : 0.28, LO);   // ツーバス（サビは16分）
      snare(t0 + 4 * e16, 0.17, LO); snare(t0 + 12 * e16, 0.17, LO);
      nz(t0 + 2 * e16, 0.05, 0.04, 'highpass', 8000, LO); nz(t0 + 10 * e16, 0.05, 0.04, 'highpass', 8000, LO);
      if (bar === 4 || bar === 16 || bar === 20) nz(t0, 1.0, 0.09, 'highpass', 4500, LO);
    }
    if (build) {
      var step = bar < 14 ? e8 : e16;
      for (k = 0; k * step < 8 * e8 - 1e-6; k++) taiko(t0 + k * step, 0.25 + (bar - 12) * 0.05 + k * 0.004, LO, k % 2 === 1);
      if (bar === 15) for (k = 8; k < 16; k++) snare(t0 + k * e16, 0.06 + (k - 8) * 0.02, LO);
    }
    // ギター：重い刻み（5〜12）、のばすパワーコード（盛りあげ）、サビは刻み＋リード
    if (verse || chorus) {
      for (k = 0; k < 16; k++) { var acc = k === 0 || k === 3 || k === 6 || k === 10; if (acc) gtr(bus, t0 + k * e16, [r - 12, r - 5], e16 * 2.6, 0.2, false); else if (k % 2 === 0 || k === 13) gtr(bus, t0 + k * e16, [r - 12], e16 * 0.75, 0.22, true); }
      osc('triangle', t0, r - 24, 8 * e8 * 0.95, 0.08, LO, { at: 0.01, rel: 0.05 });   // 低い支え
    }
    if (build) [0, 8].forEach(function (s) { gtr(bus, t0 + s * e16, [r - 12, r - 5], e16 * 7.4, 0.2, false); });
    // 琴：前奏はメロディ、5〜12は16分の分散和音で後ろを走る、サビは合いの手
    if (intro) seq(GB_MEL[bar], t0, e8, function (tt, n, d) { koto(tt, n, 0.09, LO, d >= 4 ? 1.4 : 0.9); if (loop % 2 === 1) koto(tt, n - 12, 0.04, LO, 0.6); });
    if (verse) for (k = 0; k < 16; k++) koto(t0 + k * e16, ch[GB_ARP[k]] + 12, k % 4 === 0 ? 0.04 : 0.026, LO, 0.35);
    if (chorus && bar % 2 === 1) [0, 1, 2, 3].forEach(function (i) { koto(t0 + (4 + i) * e8, ch[i % 3] + 24, 0.035, LO, 0.5); });
    // 主旋律：Aメロは三味線ふう（こもった矩形波）、盛りあげはスーパーソウ、サビは尺八ふうの笛と琴
    var m = GB_MEL[bar];
    if (verse) seq(m, t0, e8, function (tt, n, d) { osc('square', tt, n, d * e8 * 0.8, 0.042, LO, { lp: 2200, rel: 0.03, vib: d >= 3 }); koto(tt, n, 0.03, LO, 0.4); });
    if (build) seq(m, t0, e8, function (tt, n, d) { saw3(tt, n, d * e8 * 0.9, 0.02, LO, 3200); });
    if (chorus) {
      ch.forEach(function (n) { saw3(t0, n, 8 * e8 * 0.97, 0.006, LO, 1500, 0.1); });
      seq(m, t0, e8, function (tt, n, d) { shaku(tt, n - 12, d * e8 * 0.95, 0.1, LO); koto(tt, n, 0.04, LO, d >= 3 ? 1.0 : 0.6); });   // サビのメロディは尺八ふうの笛と琴
    }
  }

  // ---- どりちゅみ「雲上の夢見城」：ニ長調（民謡の音階ふう）・BPM190。雲の上の夢のお城で、裏ボスが待っている。オルゴールとベルのきらきらから、和風のメロディとロックが駆けこんでくる（このゲームのためのオリジナル曲） ----
  // 24小節：1〜4 オルゴールとベルだけ（雲とお月さま）／5〜12 ロックが入る（琴のメロディ）／13〜16 太鼓とスーパーソウで盛りあげ／17〜24 サビ（夜空の下の裏ボス戦。後半は前奏のメロディがはげしくなってもどる）
  var GC_CH = { D: [62, 66, 69], Bm: [59, 62, 66], G: [59, 62, 67], A: [61, 64, 69], Em: [59, 64, 67] };
  var GC_RT = { D: 38, Bm: 35, G: 43, A: 45, Em: 40 };
  var GC_PR = ['D', 'D', 'Bm', 'A', 'D', 'Bm', 'G', 'A', 'D', 'Bm', 'Em', 'A', 'G', 'A', 'Bm', 'A', 'D', 'A', 'Bm', 'G', 'D', 'D', 'Bm', 'A'];
  var GC_MEL = [
    [86, 1, 83, 1, 81, 2, 79, 1, 76, 1, 74, 2], [76, 1, 79, 1, 81, 2, 83, 2, 81, 2], [83, 1, 86, 1, 88, 2, 86, 1, 83, 1, 81, 2], [79, 2, 81, 2, 76, 4],
    [74, 2, 76, 2, 79, 2, 81, 2], [83, 3, 81, 1, 79, 4], [79, 2, 81, 2, 83, 2, 86, 2], [88, 3, 86, 1, 81, 4],
    [74, 2, 79, 2, 81, 3, 83, 1], [86, 2, 83, 1, 81, 1, 79, 4], [76, 2, 79, 2, 81, 2, 79, 2], [76, 6, 0, 2],
    [79, 2, 83, 2, 86, 4], [81, 2, 85, 2, 88, 4], [83, 2, 86, 2, 90, 4], [88, 2, 85, 2, 81, 2, 88, 2],
    [86, 3, 88, 1, 90, 2, 86, 2], [88, 3, 86, 1, 81, 2, 85, 2], [86, 2, 83, 2, 90, 2, 88, 2], [86, 3, 83, 1, 79, 4],
    null, null, null, null   // サビの後半（21〜24小節）は、前奏のあまいメロディがはげしい中にもどってくる
  ];
  for (var gci = 0; gci < 4; gci++) GC_MEL[20 + gci] = GC_MEL[gci];
  function gbarC(bar, t0, loop) {
    dOut(0.85);
    var e8 = bgm.e8, e16 = e8 / 2, cn = GC_PR[bar], ch = GC_CH[cn], rt = GC_RT[cn], r = rt + 12, k;
    var intro = bar < 4, verse = bar >= 4 && bar < 12, build = bar >= 12 && bar < 16, chorus = bar >= 16;
    var bus = gtrBus(DO, 3000);
    // 前奏：オルゴールとベルのきらきら、うすいパッド（雲の上）
    if (intro) {
      pad(t0, ch, 8 * e8 * 0.98, 0.014);
      for (k = 0; k < 8; k++) mbox(t0 + k * e8, ch[[0, 1, 2, 1][k % 4]] + 24, k % 4 === 0 ? 0.03 : 0.02);
      seq(GC_MEL[bar], t0, e8, function (tt, n, d) { bell(tt, n, 0.06); mbox(tt, n - 12, 0.035); });
      if (bar === 3) for (k = 0; k < 4; k++) taiko(t0 + (4 + k) * e8, 0.25 + k * 0.08, DO, true);
      return;
    }
    // ドラムと太鼓
    for (k = 0; k < 4; k++) hardKick(t0 + k * 2 * e8, verse ? 0.5 : 0.58, DO);
    if (chorus) for (k = 0; k < 4; k++) kick(t0 + (k * 2 + 1.5) * e8, 0.26, DO);
    if (!build || bar >= 14) { snare(t0 + 2 * e8, 0.15, DO); snare(t0 + 6 * e8, 0.15, DO); }
    for (k = 0; k < 4; k++) nz(t0 + (k * 2 + 1) * e8, 0.06, 0.05, 'highpass', 8000, DO);
    if (bar === 4 || bar === 16 || bar === 20) nz(t0, 1.0, 0.09, 'highpass', 4800, DO);
    if (bar % 2 === 1 || build) taiko(t0 + 7 * e8, 0.3, DO, true);
    if (build) { for (k = 0; k < 4; k++) taiko(t0 + k * 2 * e8, 0.35, DO); if (bar === 15) for (k = 8; k < 16; k++) snare(t0 + k * e16, 0.05 + (k - 8) * 0.018, DO); }
    // ギター：8分の刻み（あかるめ）と2拍ごとのパワーコード
    if (verse || chorus) {
      for (k = 0; k < 8; k++) if (k % 4) gtr(bus, t0 + k * e8, [r - 12], e8 * 0.6, 0.18, true);
      [0, 4].forEach(function (s) { gtr(bus, t0 + s * e8, [r - 12, r - 5], e8 * (chorus ? 3.6 : 1.2), 0.17, false); });
      osc('sawtooth', t0, rt, 8 * e8 * 0.9, 0.04, DO, { lp: 500, rel: 0.05 });
    }
    if (build) ch.forEach(function (n) { saw3(t0, n, 8 * e8 * 0.98, 0.012 + (bar - 12) * 0.002, DO, 1600 + (bar - 12) * 600, 0.15); });
    // きらきら：5〜12は琴の16分、サビはベルの合いの手
    if (verse) for (k = 0; k < 16; k += 2) koto(t0 + k * e16, ch[[0, 1, 2, 1, 2, 0, 1, 2][k / 2]] + 12, 0.032, DO, 0.4);
    if (chorus) for (k = 1; k < 8; k += 2) bell(t0 + k * e8, ch[(k >> 1) % 3] + 24, 0.025);
    // メロディ
    var m = GC_MEL[bar];
    if (verse) seq(m, t0, e8, function (tt, n, d) { koto(tt, n, 0.085, DO, d >= 3 ? 1.2 : 0.7); osc('sine', tt, n, d * e8 * 0.85, 0.035, DO, { at: 0.02, rel: 0.08, vib: d >= 3 }); });
    if (build) seq(m, t0, e8, function (tt, n, d) { saw3(tt, n, d * e8 * 0.9, 0.02, DO, 3000); bell(tt, n + 12, 0.02); });
    if (chorus) {
      ch.forEach(function (n) { saw3(t0, n, 8 * e8 * 0.97, 0.007, DO, 1800, 0.1); });
      seq(m, t0, e8, function (tt, n, d) { saw3(tt, n, d * e8 * 0.9, 0.027, DO, 4500); osc('sine', tt, n + 12, d * e8 * 0.7, 0.025, DO, { rel: 0.06 }); koto(tt, n - 12, 0.03, DO, 0.5); });
    }
  }

  // ---- タイトル画面の曲（お店ごとに1曲。ゲーム中より小さめの音で、長く流れても疲れないループ） ----
  // リリロゼ「開店前の書架」：ヘ長調・BPM96・スイング。エレピふうのピアノとウッドベース、ブラシ。16小節
  var LO = null, lNode = null;
  function lOut(v) { if (!lNode) { lNode = ac.createGain(); lNode.connect(bgmGain); } lNode.gain.value = v; LO = lNode; }
  function epiano(t, n, dur, vol) {
    osc('sine', t, n, dur, vol, LO, { at: 0.006, rel: 0.35, sus: 0.55 });
    osc('sine', t, n + 12, Math.min(dur, 0.18), vol * 0.28, LO, { at: 0.003, rel: 0.25, sus: 0.4 });
    osc('triangle', t, n, Math.min(dur, 0.3), vol * 0.35, LO, { at: 0.004, rel: 0.2, sus: 0.5, lp: 2400 });
  }
  function upright(t, n, dur, vol) {
    osc('triangle', t, n, dur, vol, LO, { at: 0.006, rel: 0.12, sus: 0.45, lp: 700 });
    osc('sine', t, n + 12, 0.05, vol * 0.25, LO, { at: 0.002, rel: 0.06, sus: 0.3 });   // 弦をはじく音
  }
  function brush(t, vol) { nz(t, 0.16, vol, 'bandpass', 3200, LO); }
  var T1_CH = { F: [57, 60, 64, 67], Dm: [53, 57, 60, 64], Gm: [53, 57, 58, 62], C7: [52, 57, 58, 62], Am: [55, 60, 64, 67], D7: [54, 57, 60, 64], F7: [57, 60, 63, 67], Bb: [57, 62, 65, 69], Bbm: [55, 58, 61, 65] };
  var T1_RT = { F: 41, Dm: 38, Gm: 43, C7: 36, Am: 45, D7: 38, F7: 41, Bb: 46, Bbm: 46 };
  var T1_PR = [['F'], ['Dm'], ['Gm'], ['C7'], ['Am'], ['D7'], ['Gm'], ['C7'], ['F'], ['F7'], ['Bb'], ['Bbm'], ['Am'], ['D7'], ['Gm', 'C7'], ['F', 'C7']];
  var T1_MEL = [
    [69, 3, 72, 1, 76, 2, 74, 2], [72, 3, 69, 1, 65, 4], [70, 2, 74, 2, 77, 2, 76, 1, 74, 1], [72, 4, 0, 2, 67, 1, 69, 1],
    [72, 3, 76, 1, 79, 2, 76, 2], [78, 3, 74, 1, 72, 2, 69, 2], [70, 2, 72, 1, 74, 1, 77, 2, 74, 2], [76, 6, 0, 2],
    [81, 3, 79, 1, 76, 2, 72, 2], [75, 3, 72, 1, 69, 2, 67, 2], [74, 2, 77, 2, 81, 3, 79, 1], [77, 4, 73, 2, 70, 2],
    [72, 3, 76, 1, 79, 2, 77, 1, 76, 1], [78, 2, 81, 2, 78, 2, 74, 2], [74, 2, 70, 2, 76, 2, 72, 2], [77, 4, 0, 2, 72, 1, 74, 1]
  ];
  function tbar1(bar, t0, loop) {
    lOut(1.2);
    var e8 = bgm.e8, sw = e8 * 0.32, pr = T1_PR[bar], nx = T1_PR[(bar + 1) % 16][0];
    // ウォーキングベース（4分）：根音 → 3度か5度 → 5度 → 次の根音へ半音で寄る
    var r1 = T1_RT[pr[0]], r2 = T1_RT[pr[pr.length - 1]], rn = T1_RT[nx], minor = /m/.test(pr[0]) && pr[0] !== 'Bbm' ? 3 : 4;
    var walk = pr.length > 1 ? [r1, r1 + 7, r2, rn + (rn > r2 ? -1 : 1)] : [r1, r1 + minor, r1 + 7, rn + (rn > r1 + 7 ? -1 : 1)];
    walk.forEach(function (n, q) { upright(t0 + q * 2 * e8, n, e8 * 1.7, q === 0 ? 0.2 : 0.16); });
    // ピアノのコード（チャールストン：1拍目と2拍目のうら。ときどき4拍目のうらも）
    pr.forEach(function (cn, i) {
      var st = t0 + i * 4 * e8;
      T1_CH[cn].forEach(function (n) { epiano(st, n, e8 * 0.9, 0.022); epiano(st + 3 * e8 + sw, n, e8 * 1.4, 0.018); });
    });
    if (pr.length === 1 && bar % 4 === 1) T1_CH[pr[0]].forEach(function (n) { epiano(t0 + 7 * e8 + sw, n, e8 * 0.8, 0.014); });
    // ブラシ（2拍目と4拍目）とライドの刻み
    brush(t0 + 2 * e8, 0.05); brush(t0 + 6 * e8, 0.05);
    for (var k = 0; k < 8; k++) if (k % 2 === 0 || k === 3 || k === 7) nz(t0 + k * e8 + (k % 2 ? sw : 0), 0.05, k % 2 ? 0.012 : 0.018, 'highpass', 7000, LO);
    // メロディ（うらの8分ははねる）。2周目はビブラフォンふうの音を1オクターブ上に重ねる
    var tt = 0, m = T1_MEL[bar];
    for (var i = 0; i < m.length; i += 2) {
      var n = m[i], d = m[i + 1], at = t0 + tt * e8 + (tt % 2 === 1 ? sw : 0);
      if (n) { tap('lead', at, n, d * e8, 1); epiano(at, n, d * e8 * 0.92, 0.06); if (loop % 2 === 1) osc('sine', at, n + 12, d * e8 * 0.6, 0.014, LO, { at: 0.004, rel: 0.4, sus: 0.5, vib: d >= 3 }); }
      tt += d;
    }
  }
  // ---- タイトル曲「本日のおすすめ」：ハ長調・BPM120・16小節。昔の料理番組ふうののオリジナル曲 ----
  // シロフォン（木琴）とグロッケン、ピッコロ、ピチカート、チューバ、スネアの軽いマーチ。頭2小節で始まりの合図、最後の2小節で「できあがり！」
  var CK = null;
  function ckOut() { if (!CK) { CK = ac.createGain(); CK.gain.value = 1.7; CK.connect(bgmGain); } return CK; }
  function ckEnv(g, t, vol, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); }
  function ckSine(t, f, vol, dec, type) {
    if (f > 15000) return;
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.value = f; ckEnv(g, t, vol, dec);
    o.connect(g); g.connect(ckOut()); o.start(t); o.stop(t + dec + 0.02);
  }
  function xylo(t, n, vol) {   // 木琴：かたいマレットの「コッ」と、すぐ消える明るい音
    var f = freq(n);
    ckSine(t, f, vol, 0.32); ckSine(t, f * 3, vol * 0.42, 0.09); ckSine(t, f * 6.2, vol * 0.12, 0.03);
    nz(t, 0.018, vol * 0.5, 'bandpass', 3400, ckOut());
  }
  function glock(t, n, vol) { var f = freq(n); ckSine(t, f, vol, 0.9); ckSine(t, f * 2.76, vol * 0.35, 0.35); ckSine(t, f * 5.4, vol * 0.12, 0.12); }
  function pizz(t, n, vol) {   // ピチカート：ポン、とはじく
    var o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter(), f = freq(n);
    o.type = 'sawtooth'; o.frequency.value = f;
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(f * 5, t); fl.frequency.exponentialRampToValueAtTime(f * 1.1, t + 0.15);
    ckEnv(g, t, vol, 0.2); o.connect(fl); fl.connect(g); g.connect(ckOut()); o.start(t); o.stop(t + 0.24);
  }
  function tuba(t, n, dur, vol) {
    tap('kick', t, 0, 0, vol);   // ブンッ（チューバのオンパ）
    var o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = freq(n); fl.type = 'lowpass'; fl.frequency.value = 420;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol * 0.7, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(ckOut()); o.start(t); o.stop(t + dur + 0.02);
  }
  function picc(t, n, dur, vol) {   // ピッコロ：息まじりで、のばす音にだけビブラート
    osc('sine', t, n, dur, vol, ckOut(), { at: 0.025, rel: 0.05, sus: 0.85, vib: dur > 0.3 });
    osc('triangle', t, n, dur, vol * 0.25, ckOut(), { at: 0.025, rel: 0.05, sus: 0.8 });
    nz(t, Math.min(dur, 0.12), vol * 0.25, 'bandpass', freq(n) * 2, ckOut());
  }
  function ckSnare(t, vol) { if (vol > 0.045) tap('snare', t, 0, 0, vol); nz(t, 0.1, vol, 'bandpass', 2100, ckOut()); nz(t, 0.05, vol * 0.6, 'highpass', 6000, ckOut()); ckSine(t, 190, vol * 0.5, 0.06, 'triangle'); }
  function ckCym(t, vol) { nz(t, 1.1, vol, 'highpass', 6500, ckOut()); }
  function ckTri(t, vol) { ckSine(t, 2650, vol, 1.1); ckSine(t, 4150, vol * 0.5, 0.7); }   // トライアングル「チーン」
  var CK_CH = { C: [60, 64, 67], G7: [59, 65, 67], F: [60, 65, 69], D7: [60, 62, 66], Am: [60, 64, 69], Dm: [62, 65, 69] };
  var CK_RT = { C: 36, G7: 31, F: 29, D7: 38, Am: 33, Dm: 38, G: 31 };
  var CK_PR = [['C'], ['C'], ['C'], ['G7'], ['F', 'C'], ['D7', 'G7'], ['C'], ['G7'], ['Am', 'F'], ['G7', 'C'], ['F'], ['C'], ['Dm'], ['G7'], ['C'], ['C']];
  // メロディ（16分音符いくつぶんか）
  var CK_MEL = [
    [67, 1, 69, 1, 71, 1, 72, 1, 76, 2, 79, 2, 84, 2, 0, 2, 79, 1, 0, 1, 84, 2],
    [72, 2, 0, 2, 72, 2, 0, 2, 74, 1, 76, 1, 77, 1, 79, 1, 0, 4],
    [76, 2, 72, 1, 76, 1, 79, 2, 76, 2, 81, 3, 79, 1, 76, 4],
    [77, 2, 74, 1, 77, 1, 79, 2, 77, 2, 76, 2, 74, 2, 71, 4],
    [72, 2, 77, 2, 81, 2, 84, 2, 83, 1, 81, 1, 79, 2, 76, 2, 72, 2],
    [74, 2, 78, 2, 81, 2, 78, 2, 79, 3, 0, 1, 67, 1, 69, 1, 71, 2],
    [76, 2, 72, 1, 76, 1, 79, 2, 76, 2, 81, 3, 79, 1, 76, 4],
    [77, 2, 74, 1, 77, 1, 79, 2, 77, 2, 76, 2, 74, 2, 71, 4],
    [72, 1, 76, 1, 81, 2, 79, 1, 77, 1, 76, 2, 77, 1, 81, 1, 84, 2, 83, 2, 81, 2],
    [79, 2, 77, 2, 74, 2, 71, 2, 72, 4, 0, 4],
    [81, 4, 77, 2, 81, 2, 84, 4, 81, 4],
    [79, 4, 76, 2, 79, 2, 84, 6, 0, 2],
    [77, 2, 81, 2, 77, 2, 74, 2, 79, 2, 77, 2, 76, 2, 74, 2],
    [71, 2, 74, 2, 77, 2, 79, 2, 83, 4, 79, 2, 0, 2],
    [72, 1, 74, 1, 76, 1, 77, 1, 79, 1, 81, 1, 83, 1, 84, 1, 88, 2, 0, 2, 91, 2, 0, 2],
    [84, 3, 0, 13]
  ];
  function tbarCook(bar, t0, loop) {
    var s16 = bgm.e8 / 2, pr = CK_PR[bar];
    // オンパ：1・3拍目にチューバ、2・4拍目にピチカートの和音
    if (bar !== 15 && bar !== 0) pr.forEach(function (cn, i) {
      var st = t0 + i * 8 * s16 * (pr.length > 1 ? 1 : 1), half = pr.length > 1, rt = CK_RT[cn];
      var beats = half ? [0, 4] : [0, 4, 8, 12];
      beats.forEach(function (b, k) {
        var tt = st + b * s16;
        if (k % 2 === 0) tuba(tt, k === 0 ? rt : rt + 7, s16 * 3, 0.16);
        else CK_CH[cn].forEach(function (n) { pizz(tt, n, 0.035); });
      });
    });
    // スネア：軽いマーチ（タッ・タタ）。フレーズの終わりはロール
    if (bar === 0) { for (var r = 0; r < 12; r++) ckSnare(t0 + r * s16, 0.02 + r * 0.006); }
    else if (bar === 1) { [0, 4].forEach(function (b) { ckSnare(t0 + b * s16, 0.11); CK_CH.C.forEach(function (n) { pizz(t0 + b * s16, n, 0.05); }); tuba(t0 + b * s16, 36, s16 * 2, 0.18); }); ckCym(t0, 0.05); ckSnare(t0 + 13 * s16, 0.05); ckSnare(t0 + 14 * s16, 0.06); ckSnare(t0 + 15 * s16, 0.08); }
    else if (bar === 15) { ckSnare(t0, 0.13); ckCym(t0, 0.09); tuba(t0, 36, s16 * 4, 0.22); tuba(t0, 24, s16 * 4, 0.12); CK_CH.C.forEach(function (n) { pizz(t0, n, 0.06); pizz(t0, n + 12, 0.04); }); ckTri(t0 + 8 * s16, 0.035); }
    else {
      for (var k = 0; k < 16; k += 2) ckSnare(t0 + k * s16, k % 8 === 0 ? 0.07 : (k % 4 === 0 ? 0.05 : 0.025));
      ckSnare(t0 + 3 * s16, 0.03); ckSnare(t0 + 11 * s16, 0.03);
      if (bar === 9 || bar === 13) { ckSnare(t0 + 13 * s16, 0.04); ckSnare(t0 + 15 * s16, 0.05); }
      if (bar === 2 || bar === 10) ckCym(t0, 0.035);
    }
    // メロディ：Aは木琴（強拍にグロッケンをうすく）、Bはピッコロ（木琴が和音のキラキラ）
    var m = CK_MEL[bar], pos = 0, useP = bar >= 10 && bar <= 13;
    for (var i = 0; i < m.length; i += 2) {
      var n = m[i], d = m[i + 1], at = t0 + pos * s16;
      if (n) {
        tap('lead', at, n, d * s16, 1);
        if (useP) picc(at, n + 12, d * s16 * 0.9, 0.055);
        else { xylo(at, n, bar === 15 ? 0.2 : 0.13); if (pos % 4 === 0 || bar >= 14 || bar === 0) glock(at, n + 12, 0.025 + (bar === 15 ? 0.03 : 0)); }
        if (bar === 15) { xylo(at, n - 5, 0.12); xylo(at, n - 8, 0.12); xylo(at, n + 12, 0.1); }
      }
      pos += d;
    }
    if (useP) for (var q = 2; q < 16; q += 4) { var cs = CK_CH[pr[0]]; xylo(t0 + q * s16, cs[(q >> 2) % 3] + 24, 0.05); }
    if (loop % 2 === 1 && bar >= 2 && bar <= 9) for (var q2 = 6; q2 < 16; q2 += 8) glock(t0 + q2 * s16, CK_CH[pr[pr.length - 1]][2] + 24, 0.014);
  }

  // ---- はじまりの合図と、終わりの一撃（この音ゲー用） ----
  // 合図：4分でカチ・カチ、最後の小節のおしりでタタッ。soft はオルゴール
  function countIn(t0, bars, ch, soft, last) {
    var e8 = bgm.e8, n = bars * 4;
    if (soft) dOut(soft); else lOut(1);
    for (var q = 0; q < n; q++) {
      var t = t0 + q * 2 * e8;
      if (soft) { mbox(t, ch[q % ch.length] + 24, 0.07); shaker(t, 0.04); }
      else { nz(t, 0.03, q % 4 ? 0.2 : 0.3, 'bandpass', 2600, bgmGain); pluck(t, ch[q % ch.length] + 12, 0.07, bgmGain); }
      if (last && q === n - 1) { if (soft) bell(t + e8, ch[2] + 24, 0.04); else { snare(t, 0.1, bgmGain); snare(t + e8, 0.14, bgmGain); } }
    }
  }
  function endHit(t, rt, ch, top, soft) {
    if (soft) {
      dOut(soft);
      ch.forEach(function (n, i) { mbox(t + i * 0.03, n + 12, 0.06); bell(t + 0.09 + i * 0.03, n + 24, 0.04); });
      pad(t, ch, 1.6, 0.03); osc('triangle', t, rt, 1.4, 0.14, DO, { rel: 0.5 }); kick(t, 0.35, DO); nz(t, 1.0, 0.05, 'highpass', 6000, DO);
      if (china) chinaNote(t, top, 1.4); else osc('sine', t, top, 1.2, 0.08, DO, { vib: true, rel: 0.4 });
    } else {
      lOut(1);
      hardKick(t, 0.6, bgmGain); snare(t, 0.16, bgmGain); nz(t, 1.3, 0.12, 'highpass', 4500, bgmGain);
      ch.forEach(function (n) { saw3(t, n, 1.3, 0.02, bgmGain, 2400, 0.005); pluck(t, n + 12, 0.04, bgmGain); });
      osc('triangle', t, rt, 1.5, 0.2, bgmGain, { rel: 0.5 });
      if (china) chinaNote(t, top, 1.4); else osc('square', t, top, 1.3, 0.05, bgmGain, { vib: true, lp: 3200, rel: 0.4 });
    }
  }
  PLAY.countIn = countIn; PLAY.endHit = endHit;
  PLAY.order = bar1; PLAY.kirakira = bar2; PLAY.rose = bar3; PLAY.toccata = bar4; PLAY.monban = gbarA; PLAY.gunki = gbarB; PLAY.shoka = tbar1;
  PLAY.yumemiru = dbar1; PLAY.fuwafuwa = dbar2; PLAY.sleep = dbar3; PLAY.anthem = dbar4; PLAY.yumemijo = gbarC; PLAY.osusume = tbarCook;
  })();

  // ==================== 歌舞伎町ぼよーん ====================
  (function () {
  // ---- 楽器 ----
  function osc(type, t, n, dur, vol, dest, opt) {
    opt = opt || {};
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq(n);
    if (opt.vib) {
      var l = ac.createOscillator(), lg = ac.createGain();
      l.frequency.value = 6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(freq(n) * 0.012, t + Math.min(0.3, dur));
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.1);
    }
    var at = opt.at || 0.005, rel = opt.rel || 0.06;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at);
    g.gain.setValueAtTime(vol * (opt.sus || 0.8), t + Math.max(at, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    if (opt.lp) { var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(dest); o.start(t); o.stop(t + dur + rel + 0.02);
  }
  function pluck(t, n, vol, dest) {
    var o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    o.type = 'square'; o.frequency.value = freq(n);
    f.type = 'lowpass'; f.frequency.setValueAtTime(freq(n) * 6, t); f.frequency.exponentialRampToValueAtTime(freq(n) * 1.2, t + 0.25);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(f); f.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.4);
  }
  function kick(t, vol, dest) {
    tap('kick', t, 0, 0, vol);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.22);
  }
  function nz(t, dur, vol, type, f, dest) {
    var s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = getNoise(); fl.type = type; fl.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02);
  }

  // ---- BGM「ぼよんとジャンプ」（ヘ長調・4/4・16小節をくりかえし） ----
  var F4 = 65, G4 = 67, A4 = 69, Bb4 = 70, C5 = 72, D5 = 74, E5 = 76, F5 = 77, G5 = 79, A5 = 81, Bb5 = 82, C6 = 84, E4 = 64, R = 0;
  var MEL = [
    [C5, 2, A4, 1, C5, 1, F5, 2, E5, 1, D5, 1], [D5, 3, C5, 1, A4, 2, F4, 2],
    [D5, 2, D5, 1, F5, 1, E5, 1, D5, 1, C5, 2], [G4, 2, A4, 1, Bb4, 1, C5, 4],
    [C5, 2, A4, 1, C5, 1, F5, 2, G5, 1, A5, 1], [G5, 2, F5, 1, E5, 1, D5, 2, F5, 2],
    [E5, 1, D5, 1, C5, 2, Bb4, 1, A4, 1, G4, 2], [A4, 2, G4, 1, E4, 1, F4, 4],
    [F5, 1, F5, 1, D5, 1, F5, 1, G5, 2, F5, 2], [E5, 1, E5, 1, C5, 1, E5, 1, G5, 4],
    [A5, 2, G5, 1, E5, 1, C5, 2, E5, 2], [F5, 3, E5, 1, D5, 4],
    [D5, 1, F5, 1, Bb5, 2, A5, 1, G5, 1, F5, 2], [E5, 2, G5, 2, C6, 2, Bb5, 2],
    [A5, 3, G5, 1, F5, 2, C5, 2], [F5, 2, R, 2, C5, 1, D5, 1, E5, 2]
  ];
  var CH = { F: [53, 57, 60], Dm: [50, 53, 57], Bb: [50, 53, 58], C: [52, 55, 60], Am: [52, 57, 60] };
  var ROOT = { F: 41, Dm: 38, Bb: 34, C: 36, Am: 45 };
  var PROG = ['F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Bb', 'C', 'Bb', 'C', 'Am', 'Dm', 'Bb', 'C', 'F', 'F'];

  function scheduleBar(bar, t0, loop) {
    var e8 = bgm.e8, ch = CH[PROG[bar]], root = ROOT[PROG[bar]];
    for (var k = 0; k < 8; k++) {
      var t = t0 + k * e8;
      // ベース（オクターブではねる）
      osc('triangle', t, root + (k % 2 ? 12 : 0), e8 * 0.8, 0.16, bgmGain, { rel: 0.03 });
      // ハイハット
      nz(t, 0.04, k % 2 ? 0.05 : 0.08, 'highpass', 7000, bgmGain);
      // 裏拍のコード
      if (k % 2 === 1) ch.forEach(function (n) { pluck(t, n + 12, 0.025, bgmGain); });
    }
    kick(t0, 0.5, bgmGain); kick(t0 + 4 * e8, 0.5, bgmGain);
    if (bar % 2) kick(t0 + 7 * e8, 0.3, bgmGain);
    tap('snare', t0 + 2 * e8, 0, 0, 0.18); tap('snare', t0 + 6 * e8, 0, 0, 0.18);
    nz(t0 + 2 * e8, 0.14, 0.18, 'bandpass', 1800, bgmGain); nz(t0 + 6 * e8, 0.14, 0.18, 'bandpass', 1800, bgmGain);
    if (bar === 15) { nz(t0 + 7 * e8, 0.1, 0.14, 'bandpass', 2200, bgmGain); nz(t0 + 7.5 * e8, 0.1, 0.16, 'bandpass', 2200, bgmGain); }
    // メロディ
    var m = MEL[bar], tt = t0;
    for (var i = 0; i < m.length; i += 2) {
      var n = m[i], d = m[i + 1];
      if (n) {
        tap('lead', tt, n, d * e8, 1);
        osc('square', tt, n, d * e8 * 0.86, 0.055, bgmGain, { vib: d >= 3, lp: 3200, rel: 0.04 });
        if (loop % 2 === 1) osc('triangle', tt, n + 12, d * e8 * 0.7, 0.04, bgmGain, { rel: 0.04 });
      }
      tt += d * e8;
    }
  }
  PLAY.boyon = scheduleBar;
  })();

  // ==================== 芦毛のおさんぽ ====================
  (function () {
  function osc(type, t, n, dur, vol, dest, opt) {
    opt = opt || {};
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = opt.hz || freq(n);
    if (opt.vib) {
      var l = ac.createOscillator(), lg = ac.createGain();
      l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.frequency.value * 0.012, t + Math.min(0.3, dur));
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.1);
    }
    var at = opt.at || 0.006, rel = opt.rel || 0.06;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at);
    g.gain.setValueAtTime(vol * (opt.sus || 0.8), t + Math.max(at, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    if (opt.lp) { var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(dest); o.start(t); o.stop(t + dur + rel + 0.02);
  }
  function pluck(t, n, vol, dest, len) {
    var o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    o.type = 'square'; o.frequency.value = freq(n);
    f.type = 'lowpass'; f.frequency.setValueAtTime(freq(n) * 6, t); f.frequency.exponentialRampToValueAtTime(freq(n) * 1.2, t + 0.25);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + (len || 0.35));
    o.connect(f); f.connect(g); g.connect(dest); o.start(t); o.stop(t + (len || 0.35) + 0.05);
  }
  function nz(t, dur, vol, type, f, dest, q) {
    var s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = getNoise(); fl.type = type; fl.frequency.value = f; if (q) fl.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
  }
  // ---- BGM「ぽかぽか おさんぽ日和」（ト長調・2拍子ふう・16小節をくりかえし） ----
  var G4 = 67, A4 = 69, B4 = 71, C5 = 72, D5 = 74, E5 = 76, Fs5 = 78, G5 = 79, A5 = 81, R = 0;
  var MEL = [
    [D5, 2, B4, 1, D5, 1, G5, 2, D5, 2], [E5, 1, D5, 1, B4, 2, G4, 2, B4, 2],
    [C5, 2, E5, 1, G5, 1, E5, 2, C5, 2], [D5, 3, B4, 1, D5, 4],
    [E5, 2, G5, 1, E5, 1, B4, 2, E5, 2], [C5, 1, E5, 1, A5, 2, G5, 1, E5, 1, C5, 2],
    [D5, 2, Fs5, 1, A5, 1, Fs5, 2, D5, 2], [A4, 2, B4, 1, C5, 1, D5, 4],
    [G5, 2, Fs5, 1, G5, 1, D5, 2, B4, 2], [C5, 1, B4, 1, A4, 1, B4, 1, G4, 4],
    [E5, 2, G5, 1, E5, 1, C5, 2, E5, 2], [D5, 2, B4, 1, G4, 1, B4, 4],
    [C5, 1, D5, 1, E5, 2, G5, 2, E5, 2], [D5, 1, E5, 1, Fs5, 2, A5, 2, Fs5, 2],
    [G5, 3, D5, 1, B4, 2, D5, 2], [G5, 4, R, 2, D5, 1, Fs5, 1]
  ];
  var CH = { G: [55, 59, 62], C: [55, 60, 64], D: [54, 57, 62], Em: [55, 59, 64], Am: [57, 60, 64] };
  var ROOT = { G: 43, C: 36, D: 38, Em: 40, Am: 45 };
  var FIFTH = { G: 50, C: 43, D: 45, Em: 47, Am: 40 };
  var PROG = ['G', 'G', 'C', 'G', 'Em', 'Am', 'D', 'D', 'G', 'G', 'C', 'G', 'C', 'D', 'G', 'G'];

  function scheduleBar(bar, t0, loop) {
    var e8 = bgm.e8, ch = CH[PROG[bar]];
    for (var k = 0; k < 8; k++) {
      var t = t0 + k * e8;
      // ベース：ぽん・ぽん（ルートと5度）
      if (k % 4 === 0) tap('kick', t, 0, 0, 0.3); if (k % 4 === 2) tap('snare', t, 0, 0, 0.2);
      if (k % 2 === 0) osc('triangle', t, k % 4 === 0 ? ROOT[PROG[bar]] : FIFTH[PROG[bar]], e8 * 0.9, 0.17, bgmGain, { rel: 0.04 });
      // うら拍のコード（ぽろん）
      if (k % 2 === 1) ch.forEach(function (n) { pluck(t, n + 12, 0.022, bgmGain, 0.22); });
      // シェイカー
      nz(t, 0.03, k % 2 ? 0.035 : 0.02, 'highpass', 8000, bgmGain);
    }
    // メロディ（リコーダーふう）
    var m = MEL[bar], tt = t0;
    for (var i = 0; i < m.length; i += 2) {
      var n = m[i], d = m[i + 1];
      if (n) {
        tap('lead', tt, n, d * e8, 1);
        osc('triangle', tt, n, d * e8 * 0.86, 0.11, bgmGain, { vib: d >= 3, rel: 0.05, at: 0.02 });
        osc('square', tt, n, d * e8 * 0.8, 0.02, bgmGain, { lp: 1800, rel: 0.04 });
        if (loop % 2 === 1) osc('sine', tt, n + 12, d * e8 * 0.6, 0.035, bgmGain, { rel: 0.05 });
      }
      tt += d * e8;
    }
  }
  PLAY.pokapoka = scheduleBar;
  })();

  // ==================== 歌舞伎町わんわん ====================
  (function () {
  var revIn = null;
  function makeReverb(c) {
    var len = Math.floor(c.sampleRate * 2.4), b = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = b.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    var cv = c.createConvolver(); cv.buffer = b; return cv;
  }
  function out(node, dest, wet) {
    node.connect(dest);
    if (revIn && wet) { var g = ac.createGain(); g.gain.value = wet; node.connect(g); g.connect(revIn); }
  }

  // ---- 楽器 ----
  // 琴・ハープふうのはじく音
  function pluck(t, n, vol, dest, wet) {
    var f = freq(n);
    var o1 = ac.createOscillator(), o2 = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
    o1.type = 'triangle'; o2.type = 'sawtooth';
    o1.frequency.value = f; o2.frequency.value = f * 1.002;
    var g2 = ac.createGain(); g2.gain.value = 0.35;
    lp.type = 'lowpass'; lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(Math.min(9000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.6), t + 0.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.18); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); out(g, dest, wet);
    o1.start(t); o2.start(t); o1.stop(t + 1.7); o2.stop(t + 1.7);
  }
  // 尺八・ティンホイッスルふうの笛（息の音とビブラート）
  function flute(t, n, dur, vol, dest) {
    var f = freq(n);
    var o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2;
    g2.gain.value = 0.08;
    var lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.5, dur * 0.6));
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    // 音の入りを少ししゃくる（尺八っぽく）
    o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.09);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.09);
    g.gain.setValueAtTime(vol, t + Math.max(0.1, dur - 0.12)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    o.connect(g); o2.connect(g2); g2.connect(g); out(g, dest, 0.9);
    // 息の音
    var len = Math.floor(ac.sampleRate * 0.12), nb = ac.createBuffer(1, len, ac.sampleRate), d = nb.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var ns = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain();
    ns.buffer = nb; bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 2; ng.gain.value = vol * 0.5;
    ns.connect(bp); bp.connect(ng); out(ng, dest, 0.6);
    o.start(t); o2.start(t); lfo.start(t); ns.start(t);
    o.stop(t + dur + 0.2); o2.stop(t + dur + 0.2); lfo.stop(t + dur + 0.2);
  }
  // バウロン（ケルトの太鼓）ふうのやわらかい音
  function drum(t, vol, dest) {
    tap(vol > 0.05 ? 'kick' : 'snare', t, 0, 0, vol * 5);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.22);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g); out(g, dest, 0.2); o.start(t); o.stop(t + 0.35);
  }

  // ---- BGM（6/8拍子・ニ調のヨナ抜き。ドローンの上を笛と琴が歌う） ----
  var E8 = bgm.e8; // 8分音符の長さ（秒）
  var D4 = 62, E4 = 64, G4 = 67, A4 = 69, B4 = 71, D5 = 74, E5 = 76;
  var MEL = [
    [A4, 3, B4, 1, A4, 1, G4, 1], [E4, 3, D4, 3], [G4, 2, A4, 1, B4, 3], [A4, 6],
    [D5, 3, B4, 1, A4, 2], [G4, 2, E4, 1, G4, 3], [A4, 2, G4, 1, E4, 2, D4, 1], [E4, 6],
    [B4, 2, D5, 1, E5, 3], [D5, 2, B4, 1, A4, 3], [G4, 2, A4, 1, B4, 2, D5, 1], [E5, 6],
    [D5, 3, B4, 1, A4, 2], [G4, 2, E4, 1, D4, 3], [E4, 2, G4, 1, E4, 2, D4, 1], [D4, 6]
  ];
  var ARP = { D: [50, 57, 62, 64, 62, 57], G: [43, 50, 55, 57, 55, 50], E: [52, 59, 64, 67, 64, 59], A: [45, 52, 57, 59, 57, 52] };
  var ROOTS = 'DDGDGEAAGDGEGDAD';
  function scheduleBar(bar, t0, loop) {
    var root = ROOTS[bar], arp = ARP[root];
    var harpVol = loop % 2 ? 0.045 : 0.055;
    for (var k = 0; k < 6; k++) pluck(t0 + k * E8, arp[k], k === 0 ? harpVol * 1.3 : harpVol, bgmGain, 0.7);
    drum(t0, 0.07, bgmGain);
    drum(t0 + 3 * E8, 0.035, bgmGain);
    // 旋律：偶数回目は笛、奇数回目は琴でそっと
    var m = MEL[bar], tt = t0;
    for (var i = 0; i < m.length; i += 2) {
      var n = m[i], d = m[i + 1];
      tap('lead', tt, n, d * E8, 1);
      if (loop % 2 === 0) flute(tt, n + 12, d * E8 * 0.96, 0.075, bgmGain);
      else { pluck(tt, n + 12, 0.07, bgmGain, 0.9); if (d >= 3) pluck(tt + E8 * 1.5, n + 12, 0.035, bgmGain, 0.9); }
      tt += d * E8;
    }
  }
  // もとの曲でずっと鳴っている低い音（ドローン）。小節ごとに少しずつ重ねてつなぐ
  function drone(t0, dur) {
    var g = ac.createGain(), lp = ac.createBiquadFilter(), x = 0.25;
    lp.type = 'lowpass'; lp.frequency.value = 520;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.028, t0 + x); g.gain.setValueAtTime(0.028, t0 + dur); g.gain.linearRampToValueAtTime(0.0001, t0 + dur + x);
    [38, 45, 50].forEach(function (n, i) { var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq(n) * (1 + i * 0.0015); o.connect(lp); o.start(t0); o.stop(t0 + dur + x + 0.02); });
    lp.connect(g); out(g, bgmGain, 0.5);
  }
  PLAY.wanwan = function (bar, t0, loop) {
    if (!revIn) { var rv = makeReverb(ac), wet = ac.createGain(); wet.gain.value = 0.32 / 0.85; revIn = ac.createGain(); revIn.connect(rv); rv.connect(wet); wet.connect(bgmGain); }
    drone(t0, 6 * E8);
    scheduleBar(bar, t0, loop);
    if (loop === 2) { var m = MEL[bar], tt = t0; for (var i = 0; i < m.length; i += 2) { pluck(tt, m[i] + 24, 0.03, bgmGain, 0.9); tt += m[i + 1] * E8; } drum(t0 + 5 * E8, 0.03, bgmGain); }   // 3回目は笛に琴をそえる
  };
  PLAY.wanwanEnd = function (t) { tap('kick', t, 0, 0, 0.3); [38, 50, 57, 62, 69, 74].forEach(function (n, i) { pluck(t + i * 0.035, n, 0.07, bgmGain, 0.9); }); flute(t, 86, 1.8, 0.075, bgmGain); drum(t, 0.12, bgmGain); drone(t, 1.6); };
  PLAY.wanwanIn = function (t0, bars) { for (var b = 0; b < bars; b++) { drone(t0 + b * 6 * E8, 6 * E8); drum(t0 + b * 6 * E8, 0.09, bgmGain); drum(t0 + (b * 6 + 3) * E8, 0.05, bgmGain); for (var k = 0; k < 6; k++) pluck(t0 + (b * 6 + k) * E8, ARP.D[k], 0.05, bgmGain, 0.7); } };
  })();

  // ==================== 歌舞伎町ダッシュ ====================
  // もとは8小節・約13秒のくりかえし。1分遊べるように、同じメロディのまま、周ごとに楽器をふやしてある
  (function () {
  var MEL = [76, 79, 84, 79, 76, 79, 84, 86, 84, 81, 76, 81, 84, 81, 76, 0, 77, 81, 84, 81, 77, 81, 86, 84, 83, 79, 74, 79, 83, 86, 83, 0,
    76, 79, 84, 88, 86, 84, 79, 76, 81, 84, 88, 86, 84, 81, 76, 0, 77, 81, 84, 86, 83, 79, 86, 83, 84, 0, 79, 0, 84, 0, 0, 0];
  var BASS = [48, 45, 41, 43, 48, 45, 41, 48];
  function tone(type, n, t0, dur, vol, lp) {
    var o = ac.createOscillator(), g = ac.createGain(), f;
    o.type = type; o.frequency.value = freq(n);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (lp) { f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(bgmGain); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function nz(t, dur, vol, type, f) {
    var s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = getNoise(); fl.type = type; fl.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(bgmGain); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02);
  }
  function kick(t, vol) {
    tap('kick', t, 0, 0, vol);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(bgmGain); o.start(t); o.stop(t + 0.22);
  }
  function clap(t, vol) { tap('snare', t, 0, 0, vol); nz(t, 0.12, vol, 'bandpass', 1700); }
  PLAY.dash = function (bar, t0, loop) {
    var e8 = bgm.e8, bn = BASS[bar], chord = { 48: [60, 64, 67], 45: [57, 60, 64], 41: [57, 60, 65], 43: [59, 62, 67] }[bn];
    for (var k = 0; k < 8; k++) {
      var t = t0 + k * e8, n = MEL[bar * 8 + k];
      if (n) { tap('lead', t, n, e8, 1); tone('square', n, t, e8 * 0.85, 0.05); if (loop >= 2) tone('triangle', n + (loop === 3 ? 12 : -12), t, e8 * 0.8, 0.045); }
      if (k % 2 === 0) tone('triangle', bn, t, e8 * 1.6, 0.16);
      else if (loop >= 1) tone('triangle', bn + 12, t, e8 * 0.8, 0.07);
      if (loop >= 1 && k % 2) chord.forEach(function (c) { tone('square', c + 12, t, e8 * 0.6, 0.012, 2600); });
      nz(t, 0.03, k % 4 === 2 ? 0.06 : 0.025, 'highpass', 6500);
      if (loop >= 3) tone('square', chord[k % 3] + 24, t + e8 / 2, e8 * 0.4, 0.014, 4000);
    }
    if (loop >= 1) { kick(t0, 0.4); kick(t0 + 4 * e8, 0.4); clap(t0 + 2 * e8, 0.12); clap(t0 + 6 * e8, 0.12); if (loop >= 2) kick(t0 + 3 * e8, 0.25); }
    else { tap('kick', t0, 0, 0, 0.3); tap('snare', t0 + 4 * e8, 0, 0, 0.2); }
    if (bar === 7) for (var r = 4; r < 8; r++) clap(t0 + r * e8, 0.05 + (r - 4) * 0.03);
  };
  })();

  return PLAY;
  };
})(typeof window !== 'undefined' ? window : globalThis);
