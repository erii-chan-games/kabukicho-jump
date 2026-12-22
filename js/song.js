// song.js : オリジナル曲「リリロゼ・ラン」(BPM170・約1分) の楽譜と、その場で音を作るシンセ
// ブラウザでも Node でも動く（Node ではテスト用）
(function (root) {
  'use strict';
  var SONG = {};
  var BPM = 170, SPB = 60 / BPM; // 1拍の秒数
  SONG.BPM = BPM; SONG.SPB = SPB;
  SONG.title = 'リリロゼ・ラン';

  // ---- 小節の並び（エディットの小節線・区切りに使う）----
  // [拍子(1小節の拍数), 小節数, 区切りの名前]
  var PLAN = [
    [4, 4, 'イントロ'],
    [4, 8, 'A'],
    [3.5, 6, 'B（7/8）'],
    [4, 1, 'つなぎ'],
    [4, 8, 'C'],
    [4, 8, 'A\''],
    [4, 3, 'しめ（リフ）']
  ];
  var measures = [], b = 0;
  PLAN.forEach(function (p) {
    for (var i = 0; i < p[1]; i++) { measures.push({ beat: b, len: p[0], label: i === 0 ? p[2] : '' }); b += p[0]; }
  });
  SONG.measures = measures;
  SONG.endBeat = b;            // 149拍
  SONG.lastBeat = b - 1;       // 最後の一撃 = 148拍
  SONG.tail = 3.6;             // 最後の銅鑼の余韻（秒）
  SONG.duration = b * SPB + SONG.tail;

  // ---- 楽譜 ----
  var EV = [];
  function mtoN(s) { // "D5" "Bb4" "F#3" → MIDI
    var m = /^([A-G])(#|b)?(-?\d)$/.exec(s);
    var base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
    if (m[2] === '#') base++; if (m[2] === 'b') base--;
    return base + (parseInt(m[3], 10) + 1) * 12;
  }
  function add(inst, beat, dur, n, v, opt) {
    var e = { i: inst, b: beat, d: dur, n: typeof n === 'string' ? mtoN(n) : n, v: v == null ? 1 : v };
    if (opt) for (var k in opt) e[k] = opt[k];
    EV.push(e);
    return e;
  }
  // "A4/1.5 C5/.5 -/1 D5~/2" を並べる。~ はすべり込み、^ は前の音からつなぐ
  function seq(inst, beat, str, v, opt) {
    var toks = str.trim().split(/\s+/), t = beat, prev = null;
    toks.forEach(function (tk) {
      var p = tk.split('/'), d = parseFloat(p[1]), nm = p[0];
      if (nm !== '-') {
        var o = {}; if (opt) for (var k in opt) o[k] = opt[k];
        if (nm.indexOf('~') >= 0) { o.slide = 1; nm = nm.replace('~', ''); }
        if (nm.indexOf('^') >= 0) { o.from = prev; nm = nm.replace('^', ''); }
        var shift = (opt && opt.oct) ? opt.oct * 12 : 0;
        var e = add(inst, t, d, mtoN(nm) + shift, v, o);
        prev = e.n;
      }
      t += d;
    });
    return t;
  }
  function drum(kind, beat, v) { add(kind, beat, 0.25, 0, v == null ? 1 : v); }
  function rep(n, fn) { for (var i = 0; i < n; i++) fn(i); }

  // ======== イントロ (0-16) ========
  add('gong', 0, 4, 'D2', 1);
  add('tom', 0, 1, 0, 1, { tom: 0 });
  // 琴のアルペジオ（Dの五音）
  var ARP1 = ['D4', 'A4', 'D5', 'F5', 'A5', 'G5', 'F5', 'D5'];
  var ARP2 = ['C4', 'G4', 'C5', 'D5', 'G5', 'F5', 'D5', 'C5'];
  rep(4, function (bar) {
    var a = (bar % 2 === 0) ? ARP1 : ARP2;
    a.forEach(function (n, k) { add('pluck', bar * 4 + k * 0.5, 1.2, n, bar < 2 ? 0.7 : 0.8, { pan: -0.35 }); });
  });
  // 太鼓が入ってくる
  [8, 9.5, 10, 11, 12, 13.5, 14].forEach(function (t, k) { add('tom', t, 1, 0, 0.9, { tom: k % 3 === 2 ? 1 : 0 }); });
  [14.5, 14.75, 15, 15.25, 15.5, 15.75].forEach(function (t, k) { add('tom', t, 1, 0, 0.6 + k * 0.08, { tom: k < 2 ? 2 : (k < 4 ? 1 : 0) }); });
  rep(8, function (k) { add('wood', 8 + k, 0.2, 0, 0.5); });
  add('bass', 8, 3.5, 'D2', 0.9); add('bass', 12, 2, 'C2', 0.9); add('bass', 14, 2, 'A1', 0.9);

  // ======== ドラムの型 ========
  function beat4(bar0, nbars, style) {
    rep(nbars, function (i) {
      var t = bar0 + i * 4;
      if (style === 'drive') {
        drum('kick', t); drum('kick', t + 1.5); drum('kick', t + 2.5);
        drum('snare', t + 1); drum('snare', t + 3);
        rep(8, function (k) { drum('hat', t + k * 0.5, k % 2 ? 0.5 : 0.8); });
        if (i % 4 === 3) { drum('snare', t + 3.5, 0.6); drum('snare', t + 3.75, 0.8); }
      } else if (style === 'half') {
        drum('kick', t); drum('kick', t + 2.5, 0.7); drum('snare', t + 2);
        rep(4, function (k) { drum('hat', t + k, 0.6); });
        drum('cym', t + 3.5, 0.35);
      } else if (style === 'build') {
        rep(4, function (k) { drum('kick', t + k); });
        var sub = i < 2 ? 0.5 : 0.25, n = 4 / sub;
        rep(n, function (k) { drum('snare', t + k * sub, 0.3 + 0.6 * ((i * 4 + k * sub) / 16)); });
      } else if (style === 'full') {
        drum('kick', t); drum('kick', t + 0.75, 0.7); drum('kick', t + 1.5); drum('kick', t + 2.5);
        drum('snare', t + 1); drum('snare', t + 3);
        rep(8, function (k) { drum(k === 7 && i % 2 ? 'ohat' : 'hat', t + k * 0.5, k % 2 ? 0.55 : 0.85); });
        if (i % 2 === 1) drum('wood', t + 3.5, 0.5);
        if (i % 4 === 3) { drum('tom', t + 3, 0.8); EV[EV.length - 1].tom = 2; drum('tom', t + 3.25, 0.85); EV[EV.length - 1].tom = 1; drum('tom', t + 3.5, 0.9); EV[EV.length - 1].tom = 0; drum('tom', t + 3.75, 1); EV[EV.length - 1].tom = 0; }
      }
    });
  }

  // ======== A (16-48) ========
  var A0 = 16;
  drum('crash', A0, 0.9);
  beat4(A0, 8, 'drive');
  // 二胡のメロディ
  var MEL_A =
    'A4~/1.5 C5/.5 D5/1 F5/1 ' +
    'G5/1.5 F5/.5 D5/1 C5/1 ' +
    'D5/.5 C5/.5 A4/1 G4/1 A4/1 ' +
    'D5~/3 -/1 ' +
    'A4~/1.5 C5/.5 D5/1 F5/1 ' +
    'A5/1.5 G5/.5 F5/1 G5/.5 A5/.5 ' +
    'C6/1 A5/.5 G5/.5 F5/1 D5/1 ' +
    'E5/1 F5/.5 E5/.5 D5~/2';
  seq('erhu', A0, MEL_A, 1);
  // ベース（3+3+2のノリ）
  var ROOT_A = ['D2', 'Bb1', 'C2', 'D2', 'D2', 'Bb1', 'C2', 'A1'];
  function bassBar(t, root, pat) {
    var r = mtoN(root);
    (pat || [0, 0, 12, 0, 0, 12, 0, 7]).forEach(function (iv, k) { add('bass', t + k * 0.5, 0.45, r + iv, k === 0 || k === 3 || k === 6 ? 1 : 0.75); });
  }
  ROOT_A.forEach(function (r, i) { bassBar(A0 + i * 4, r); });
  // 琴の伴奏
  var CH_A = [['D4', 'F4', 'A4', 'D5'], ['D4', 'F4', 'Bb4', 'D5'], ['C4', 'E4', 'G4', 'C5'], ['D4', 'F4', 'A4', 'D5'],
    ['D4', 'F4', 'A4', 'D5'], ['D4', 'F4', 'Bb4', 'D5'], ['C4', 'E4', 'G4', 'C5'], ['C#4', 'E4', 'A4', 'C#5']];
  function arp(t, ch, v, pan) {
    var order = [0, 1, 2, 3, 2, 1, 2, 3];
    order.forEach(function (o, k) { add('pluck', t + k * 0.5, 0.8, ch[o], v, { pan: pan }); });
  }
  CH_A.forEach(function (ch, i) { arp(A0 + i * 4, ch, 0.42, -0.4); });

  // ======== B 7/8 (48-69) ========
  var B0 = 48;
  drum('crash', B0, 0.8); drum('cym', B0, 0.6);
  var RIFF = [
    'E5/.5 G5/.5 A5/.5 B5/.5 D6/.5 B5/.5 A5/.5',
    'E5/.5 G5/.5 A5/.5 B5/.5 A5/.5 G5/.5 E5/.5',
    'G5/.5 A5/.5 B5/.5 D6/.5 E6/.5 D6/.5 B5/.5',
    'G5/.5 A5/.5 B5/.5 D6/.5 B5/.5 A5/.5 G5/.5',
    'A5/.5 B5/.5 D6/.5 E6/.5 D6/.5 B5/.5 A5/.5',
    'E6/.5 D6/.5 B5/.5 A5/.5 G5/.5 E5/.5 D5/.5'
  ];
  var BASS_B = [
    ['E2', 'E3', 'E2', 'D3', 'E2', 'B2', 'D3'], ['E2', 'E3', 'E2', 'D3', 'E2', 'B2', 'G2'],
    ['G2', 'G3', 'G2', 'D3', 'G2', 'E3', 'D3'], ['G2', 'G3', 'G2', 'D3', 'G2', 'B2', 'A2'],
    ['A2', 'A3', 'A2', 'G3', 'A2', 'E3', 'G3'], ['B1', 'B2', 'B1', 'A2', 'B1', 'F#2', 'A2']
  ];
  var ERHU_B = ['B4~/3.5', 'A4/3.5', 'D5~/3.5', 'B4/3.5', 'E5~/3.5', 'F#5/3.5'];
  rep(6, function (i) {
    var t = B0 + i * 3.5;
    seq('dizi', t, RIFF[i], 0.9, { pan: 0.3 });
    seq('erhu', t, ERHU_B[i], 0.55);
    BASS_B[i].forEach(function (n, k) { add('bass', t + k * 0.5, 0.45, n, (k === 0 || k === 2 || k === 4) ? 1 : 0.7); });
    // 2+2+3
    drum('kick', t); drum('snare', t + 1); drum('kick', t + 2); drum('snare', t + 2.5, 0.7); drum('kick', t + 3, 0.6);
    rep(7, function (k) { drum('hat', t + k * 0.5, (k === 0 || k === 2 || k === 4) ? 0.85 : 0.5); });
    drum('wood', t + 3, 0.6);
    // 琴がベースの上をなぞる
    [0, 2, 4].forEach(function (k) { add('pluck', t + k * 0.5, 0.6, mtoN(BASS_B[i][k]) + 24, 0.45, { pan: -0.45 }); });
    if (i === 5) { drum('cym', t + 3, 0.6); }
  });

  // ======== つなぎ (69-73) ========
  var F0 = 69;
  seq('erhu', F0, 'E6/.5 D6/.5 B5/.5 A5/.5 G5/.5 E5/.5 D5/.5 B4/.5', 0.9);
  seq('dizi', F0, 'E6/.5 D6/.5 B5/.5 A5/.5 G5/.5 E5/.5 D5/.5 B4/.5', 0.7, { pan: 0.3 });
  seq('bass', F0, 'E2/.5 D2/.5 B1/.5 A1/.5 G1/.5 E2/.5 D2/.5 B1/.5', 0.9);
  rep(8, function (k) { drum('kick', F0 + k * 0.5, 0.8); });
  rep(8, function (k) { add('tom', F0 + 2 + k * 0.25, 1, 0, 0.55 + k * 0.06, { tom: k < 3 ? 2 : (k < 6 ? 1 : 0) }); });
  drum('snare', F0 + 1, 0.8); drum('snare', F0 + 3, 0.8);

  // ======== C (73-105) ========
  var C0 = 73;
  add('gong', C0, 4, 'D2', 0.8); drum('crash', C0, 0.8);
  beat4(C0, 4, 'half');
  beat4(C0 + 16, 4, 'build');
  var MEL_C =
    'D5~/2 F5/1 G5/1 ' +
    'A5~/4 ' +
    'G5/2 Bb5/1 A5/1 ' +
    'A5/2 G5/.5 A5/.5 C6/1 ' +
    'D6~/2 C6/1 A5/1 ' +
    'G5/1 A5/1 C6/1 D6/1 ' +
    'F6~/2 E6/1 D6/1 ' +
    'E6/1.5 D6/.5 A5/2';
  seq('erhu', C0, MEL_C, 1);
  // ベース：前半は長く、後半は刻む
  ['D2', 'Bb1', 'G1', 'A1'].forEach(function (r, i) {
    add('bass', C0 + i * 4, 3.6, r, 0.95);
    add('bass', C0 + i * 4 + 2.5, 1.2, mtoN(r) + 12, 0.6);
  });
  ['Bb1', 'C2', 'D2', 'A1'].forEach(function (r, i) {
    rep(8, function (k) { add('bass', C0 + 16 + i * 4 + k * 0.5, 0.42, mtoN(r) + (k % 4 === 3 ? 12 : 0), k % 2 ? 0.75 : 1); });
  });
  // 琴のトレモロ（前半）とアルペジオ（後半）
  var CH_C1 = [['D5', 'A5'], ['D5', 'F5'], ['D5', 'G5'], ['C#5', 'E5']];
  CH_C1.forEach(function (ch, i) {
    rep(16, function (k) { add('pluck', C0 + i * 4 + k * 0.25, 0.3, ch[k % 2], 0.22 + 0.1 * (k % 4 === 0), { pan: -0.4 }); });
  });
  var CH_C2 = [['D4', 'F4', 'Bb4', 'D5'], ['C4', 'E4', 'G4', 'C5'], ['D4', 'F4', 'A4', 'D5'], ['C#4', 'E4', 'A4', 'C#5']];
  CH_C2.forEach(function (ch, i) { arp(C0 + 16 + i * 4, ch, 0.42, -0.4); });
  // 笛の合いの手
  seq('dizi', C0 + 4, '-/2 A5/.5 C6/.5 D6/1', 0.55, { pan: 0.35 });
  seq('dizi', C0 + 12, '-/2 E6/.5 D6/.5 C#6/1', 0.55, { pan: 0.35 });
  // 終わりに太鼓のロール
  rep(8, function (k) { add('tom', C0 + 30 + k * 0.25, 1, 0, 0.6 + k * 0.05, { tom: k % 3 }); });

  // ======== A' (105-137) ========
  var D0 = 105;
  drum('crash', D0, 1); drum('cym', D0, 0.7);
  beat4(D0, 8, 'full');
  seq('erhu', D0, MEL_A, 1);
  // 後半は笛がオクターブ上で重なる
  var MEL_A2 =
    'A4~/1.5 C5/.5 D5/1 F5/1 ' +
    'A5/1.5 G5/.5 F5/1 G5/.5 A5/.5 ' +
    'C6/1 A5/.5 G5/.5 F5/1 D5/1 ' +
    'E5/1 F5/.5 E5/.5 D5~/2';
  seq('dizi', D0 + 16, MEL_A2, 0.6, { pan: 0.3, oct: 1 });
  seq('dizi', D0, '-/3 A5/.5 C6/.5 -/3 D6/.5 C6/.5 -/2 A5/.5 G5/.5 A5/1 -/4', 0.5, { pan: 0.35 });
  ROOT_A.forEach(function (r, i) { bassBar(D0 + i * 4, r, [0, 0, 12, 0, 0, 12, 7, 12]); });
  CH_A.forEach(function (ch, i) { arp(D0 + i * 4, ch, 0.38, -0.4); });
  // 最後の小節はためる
  drum('cym', D0 + 31, 0.6);

  // ======== しめのリフ (137-149) ========
  var E0 = 137;
  drum('crash', E0, 1);
  var RIFF_END =
    'A4/.5 A4/.5 C5/.5 D5/.5 F5/.5 D5/.5 C5/.5 A4/.5 ' +
    'G4/.5 A4/.5 C5/.5 D5/.5 C5/.5 -/.5 A4/.5 G4/.5 ' +
    'D5/.5 -/.5 C5/.5 D5/.5 F5/.5 G5/.5 A5/.25 G5/.25 F5/.25 G5/.25';
  seq('erhu', E0, RIFF_END, 1);
  seq('dizi', E0, RIFF_END, 0.7, { pan: 0.3, oct: 1 });
  seq('pluck', E0, RIFF_END, 0.6, { pan: -0.4 });
  seq('bass', E0, RIFF_END, 0.9, { oct: -2 });
  // リフに合わせて太鼓も一緒にたたく
  var hits = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 7.5, 8, 9, 9.5, 10, 10.5];
  hits.forEach(function (h, k) { drum('kick', E0 + h, 0.8); if (k % 2) drum('snare', E0 + h, 0.5); });
  rep(4, function (k) { add('tom', E0 + 11 + k * 0.25, 1, 0, 0.7 + k * 0.08, { tom: 2 - (k >> 1) }); });
  // 最後の一撃
  var LAST = E0 + 11;
  ['D4', 'A4', 'D5'].forEach(function (n) { add('erhu', LAST, 1.6, n, 0.75); });
  add('dizi', LAST, 1.6, 'D6', 0.7, { pan: 0.3 });
  add('pluck', LAST, 2.5, 'D4', 0.8, { pan: -0.4 }); add('pluck', LAST, 2.5, 'A4', 0.7, { pan: -0.4 });
  add('bass', LAST, 1.8, 'D1', 1); add('bass', LAST, 1.8, 'D2', 0.8);
  drum('kick', LAST, 1); drum('crash', LAST, 1); drum('cym', LAST, 0.9);
  add('tom', LAST, 1, 0, 1, { tom: 0 });
  add('gong', LAST, 8, 'D2', 1.1);

  SONG.events = EV;

  // ================= シンセ =================
  SONG.render = function (opt) {
    opt = opt || {};
    var SR = opt.sampleRate || 32000;
    var len = Math.ceil(SONG.duration * SR);
    var L = new Float32Array(len), Rr = new Float32Array(len);
    var seed = 12345;
    function rnd() { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296 * 2 - 1; }
    function mtof(n) { return 440 * Math.pow(2, (n - 69) / 12); }
    function biq(type, f, q) {
      var w = 2 * Math.PI * Math.min(f, SR * 0.45) / SR, cs = Math.cos(w), sn = Math.sin(w), al = sn / (2 * q);
      var b0, b1, b2, a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
      if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; }
      else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; }
      else { b0 = al; b1 = 0; b2 = -al; }
      b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
      var x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      return function (x) { var y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
    }
    function blep(t, dt) {
      if (t < dt) { t /= dt; return t + t - t * t - 1; }
      if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
      return 0;
    }
    function put(i, s, pan) {
      if (i < 0 || i >= len) return;
      var p = (pan || 0) * 0.5 + 0.5;
      L[i] += s * Math.cos(p * Math.PI / 2) * 1.414;
      Rr[i] += s * Math.sin(p * Math.PI / 2) * 1.414;
    }
    var VOL = { erhu: 0.2, dizi: 0.16, pluck: 0.3, bass: 0.25, kick: 0.55, snare: 0.32, hat: 0.07, ohat: 0.08, tom: 0.45, wood: 0.13, crash: 0.16, cym: 0.15, gong: 0.3 };

    function voice(e) {
      var t0 = e.b * SPB, i0 = Math.round(t0 * SR), dur = e.d * SPB, vol = (VOL[e.i] || 0.2) * e.v, pan = e.pan || 0;
      var i, n, tt, s, env, f, ph = 0;
      switch (e.i) {
        case 'erhu': {
          var rel = 0.07, N = Math.round((dur + rel) * SR), f0 = mtof(e.n);
          var lp = biq('lp', 2600, 0.8), bp = biq('bp', 1050, 1.6), bp2 = biq('bp', 2300, 2.5);
          var startSemi = e.slide ? -1.6 : (e.from ? e.from - e.n : 0), glideT = e.slide ? 0.09 : 0.05;
          var vibOn = dur > 0.45;
          for (i = 0; i < N; i++) {
            tt = i / SR;
            var g = tt < glideT ? startSemi * (1 - tt / glideT) * (1 - tt / glideT) : 0;
            var vd = vibOn ? Math.min(1, Math.max(0, (tt - 0.13) / 0.3)) * 0.28 : 0.06;
            f = f0 * Math.exp((g + vd * Math.sin(2 * Math.PI * 5.8 * tt)) * 0.0577623);
            var dt = f / SR; ph += dt; if (ph >= 1) ph -= 1;
            s = 2 * ph - 1 - blep(ph, dt);
            env = Math.min(1, tt / 0.03) * (tt > dur ? Math.max(0, 1 - (tt - dur) / rel) : 1) * (1 - 0.15 * Math.min(1, tt / 1.5));
            var y = lp(s) * 0.55 + bp(s) * 0.9 + bp2(s) * 0.35;
            put(i0 + i, y * env * vol, pan);
          }
          break;
        }
        case 'dizi': {
          var rel2 = 0.05, N2 = Math.round((dur + rel2) * SR), fd = mtof(e.n);
          var nb = biq('bp', fd * 2, 6), lp2 = biq('lp', 5000, 0.7);
          for (i = 0; i < N2; i++) {
            tt = i / SR;
            var g2 = e.slide && tt < 0.07 ? -1.2 * (1 - tt / 0.07) : 0;
            var vd2 = dur > 0.5 ? Math.min(1, Math.max(0, (tt - 0.18) / 0.3)) * 0.18 : 0;
            f = fd * Math.exp((g2 + vd2 * Math.sin(2 * Math.PI * 5.2 * tt)) * 0.0577623);
            ph += f / SR; if (ph >= 1) ph -= 1;
            s = Math.sin(2 * Math.PI * ph) + 0.22 * Math.sin(4 * Math.PI * ph) + 0.08 * Math.sin(6 * Math.PI * ph);
            var br = nb(rnd()) * (tt < 0.06 ? 0.9 : 0.25);
            env = Math.min(1, tt / 0.025) * (tt > dur ? Math.max(0, 1 - (tt - dur) / rel2) : 1);
            put(i0 + i, lp2(s + br) * env * vol, pan);
          }
          break;
        }
        case 'pluck': {
          var fp = mtof(e.n), P = Math.max(2, Math.round(SR / fp)), buf = new Float32Array(P);
          var lpi = biq('lp', 3500 + fp, 0.7);
          for (n = 0; n < P; n++) buf[n] = lpi(rnd());
          var N3 = Math.round(Math.min(Math.max(dur, 0.3) + 0.6, 3) * SR), idx = 0;
          var damp = 0.5 * (0.9985 - Math.min(0.006, fp / 400000));
          for (i = 0; i < N3; i++) {
            var nx = (idx + 1) % P;
            s = buf[idx];
            buf[idx] = (buf[idx] + buf[nx]) * damp;
            idx = nx;
            env = Math.min(1, i / 40);
            var tail = i > N3 - 800 ? (N3 - i) / 800 : 1;
            put(i0 + i, s * env * tail * vol, pan);
          }
          break;
        }
        case 'bass': {
          var rel3 = 0.04, N4 = Math.round((dur + rel3) * SR), fb = mtof(e.n);
          var lpb = biq('lp', 700 + fb * 2, 1.1);
          for (i = 0; i < N4; i++) {
            tt = i / SR;
            var dt3 = fb / SR; ph += dt3; if (ph >= 1) ph -= 1;
            var sq = (ph < 0.5 ? 1 : -1) + blep(ph, dt3) - blep((ph + 0.5) % 1, dt3);
            s = lpb(sq) * 0.7 + Math.sin(2 * Math.PI * ph) * 0.5;
            env = Math.min(1, tt / 0.004) * (0.6 + 0.4 * Math.exp(-tt / 0.12)) * (tt > dur ? Math.max(0, 1 - (tt - dur) / rel3) : 1);
            put(i0 + i, s * env * vol, 0);
          }
          break;
        }
        case 'kick': {
          var N5 = Math.round(0.32 * SR);
          for (i = 0; i < N5; i++) {
            tt = i / SR;
            f = 48 + 120 * Math.exp(-tt / 0.035);
            ph += f / SR;
            s = Math.sin(2 * Math.PI * ph) * Math.exp(-tt / 0.13) + (tt < 0.004 ? rnd() * 0.5 : 0);
            put(i0 + i, s * vol, 0);
          }
          break;
        }
        case 'snare': {
          var N6 = Math.round(0.22 * SR), bs = biq('bp', 2200, 0.8), hs = biq('hp', 900, 0.7);
          for (i = 0; i < N6; i++) {
            tt = i / SR; ph += 190 / SR;
            s = hs(bs(rnd()) * 1.6) * Math.exp(-tt / 0.07) + Math.sin(2 * Math.PI * ph) * Math.exp(-tt / 0.035) * 0.6;
            put(i0 + i, s * vol, 0.05);
          }
          break;
        }
        case 'hat': case 'ohat': {
          var dk = e.i === 'hat' ? 0.025 : 0.13, N7 = Math.round(dk * 5 * SR), hh = biq('hp', 7500, 0.8);
          for (i = 0; i < N7; i++) { tt = i / SR; put(i0 + i, hh(rnd()) * Math.exp(-tt / dk) * vol, 0.25); }
          break;
        }
        case 'tom': {
          var base = [85, 125, 175][e.tom || 0], N8 = Math.round(0.55 * SR), tn = biq('lp', 600, 0.7);
          for (i = 0; i < N8; i++) {
            tt = i / SR;
            f = base * (1 + 0.5 * Math.exp(-tt / 0.04));
            ph += f / SR;
            s = Math.sin(2 * Math.PI * ph) * Math.exp(-tt / 0.2) + tn(rnd()) * Math.exp(-tt / 0.03) * 0.8;
            put(i0 + i, s * vol, (e.tom || 0) * 0.15 - 0.15);
          }
          break;
        }
        case 'wood': {
          var N9 = Math.round(0.09 * SR);
          for (i = 0; i < N9; i++) { tt = i / SR; s = (Math.sin(2 * Math.PI * 1150 * tt) + 0.5 * Math.sin(2 * Math.PI * 1850 * tt)) * Math.exp(-tt / 0.02); put(i0 + i, s * vol, -0.3); }
          break;
        }
        case 'crash': case 'cym': {
          var long = e.i === 'crash' ? 1.3 : 0.55, N10 = Math.round(long * 2.5 * SR);
          var cf = e.i === 'crash' ? biq('hp', 4500, 0.7) : biq('bp', 3200, 1.2);
          for (i = 0; i < N10; i++) { tt = i / SR; put(i0 + i, cf(rnd()) * Math.exp(-tt / long) * vol * (e.i === 'cym' ? 1.6 : 1), e.i === 'crash' ? -0.2 : 0.2); }
          break;
        }
        case 'gong': {
          var gN = Math.round(Math.min(dur, 9) * SR), gf = mtof(e.n);
          var parts = [[1, 1, 2.8], [1.48, 0.6, 2.2], [2.02, 0.45, 1.8], [2.63, 0.35, 1.4], [3.31, 0.28, 1.1], [4.17, 0.2, 0.8], [5.4, 0.12, 0.6]];
          var gl = biq('lp', 1800, 0.7), phs = parts.map(function () { return 0; });
          for (i = 0; i < gN; i++) {
            tt = i / SR; s = 0;
            var bend = 1 + 0.012 * Math.exp(-tt / 0.4);
            for (var k = 0; k < parts.length; k++) {
              phs[k] += gf * parts[k][0] * bend * (1 + 0.003 * Math.sin(tt * 3 + k)) / SR;
              s += Math.sin(2 * Math.PI * phs[k]) * parts[k][1] * Math.exp(-tt / parts[k][2]);
            }
            s += gl(rnd()) * Math.exp(-tt / 0.15) * 0.8;
            env = Math.min(1, tt / 0.015) * (i > gN - 3000 ? (gN - i) / 3000 : 1);
            put(i0 + i, s * env * vol, 0);
          }
          break;
        }
      }
    }

    var evs = SONG.events.slice().sort(function (a, b) { return a.b - b.b; });
    var k = 0;
    function finish() {
      // 軽いコンプ風 + 正規化
      var peak = 0, j;
      for (j = 0; j < len; j++) {
        L[j] = Math.tanh(L[j] * 1.1); Rr[j] = Math.tanh(Rr[j] * 1.1);
        var a = Math.max(Math.abs(L[j]), Math.abs(Rr[j])); if (a > peak) peak = a;
      }
      var g = peak > 0 ? 0.92 / peak : 1;
      for (j = 0; j < len; j++) { L[j] *= g; Rr[j] *= g; }
      return { sampleRate: SR, left: L, right: Rr, length: len };
    }
    if (!opt.async) {
      for (; k < evs.length; k++) voice(evs[k]);
      return finish();
    }
    // 画面が固まらないよう、少しずつ作る
    return new Promise(function (resolve) {
      function chunk() {
        var tEnd = Date.now() + 24;
        while (k < evs.length && Date.now() < tEnd) { voice(evs[k]); k++; }
        if (opt.progress) opt.progress(k / evs.length);
        if (k < evs.length) setTimeout(chunk, 0); else resolve(finish());
      }
      chunk();
    });
  };

  root.SONG = SONG;
  if (typeof module !== 'undefined' && module.exports) module.exports = SONG;
})(typeof window !== 'undefined' ? window : globalThis);
