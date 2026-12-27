// songs.js : 曲の一覧と、1曲ぶんの組み立て（何小節目から何小節目までを何回・はじまりの合図・終わり方）。音は bgm.js の楽器で、選んだときにこの場で作る
// ブラウザでも Node でも動く（Node では譜面づくりとテスト用）
(function (root) {
  'use strict';
  // seq: [はじめの小節, おわりの小節の次, 何周目の弾き方か, 見出し]。inBars: はじまりの合図の小節数。end: 終わりの一撃 [低音, 和音, 上の音]
  // cv: 中華版の主旋律の大きさ（リリロゼてんてこまい・どりちゅみてんてこまいの中国ふうの音と同じ。あるものだけ中華版がある）
  // soft: どりちゅみの曲の音量（オルゴールの合図と終わり）。gain: 曲ごとの音量をそろえる倍率は作ったあとに自動で決める
  var DEF = [
    { id: 'run', title: 'リリロゼ・ラン', bpm: 170, group: '歌舞伎町ハードル' },
    { id: 'dash', title: 'ダッシュ！歌舞伎町', bpm: 152, group: 'これまでのゲーム', from: '歌舞伎町ダッシュ', inBars: 2, seq: [[0, 8, 0, 'A'], [0, 8, 1, 'A2'], [0, 8, 2, 'A3'], [0, 8, 3, 'A4'], [0, 8, 3, 'A5']], end: [36, [60, 64, 67], 84] },
    { id: 'wanwan', title: 'わんわん日和', bpm: 120, group: 'これまでのゲーム', from: '歌舞伎町わんわん', meter: 3, tail: 5, inBars: 2, seq: [[0, 16, 0, '笛'], [0, 16, 1, '琴'], [8, 16, 2, '笛と琴']], endBy: 'wanwanEnd', inBy: 'wanwanIn' },
    { id: 'boyon', title: 'ぼよんとジャンプ', bpm: 144, group: 'これまでのゲーム', from: '歌舞伎町ぼよーん', inBars: 2, seq: [[0, 8, 0, 'A'], [8, 16, 0, 'B'], [0, 8, 1, 'A2'], [8, 16, 1, 'B2'], [8, 16, 1, 'B3']], end: [41, [57, 60, 65], 77] },
    { id: 'pokapoka', title: 'ぽかぽか おさんぽ日和', bpm: 134, group: 'これまでのゲーム', from: '芦毛のおさんぽ', inBars: 2, seq: [[0, 8, 0, 'A'], [8, 16, 0, 'B'], [0, 8, 1, 'A2'], [8, 16, 1, 'B2']], end: [43, [59, 62, 67], 79] },
    { id: 'osusume', title: '本日のおすすめ', bpm: 120, group: 'これまでのゲーム', inBars: 0, seq: [[0, 2, 0, 'はじまり'], [2, 10, 0, 'A'], [10, 14, 0, 'B'], [14, 16, 0, 'できあがり'], [2, 10, 1, 'A2'], [10, 15, 1, 'B2']], endBar: ['osusume', 15] },
    { id: 'order', title: 'リリロゼ・オーダー', bpm: 136, group: 'リリロゼてんてこまい', cv: 1.5, inBars: 2, seq: [[0, 8, 0, 'A'], [8, 16, 0, 'B'], [0, 8, 1, 'A2'], [8, 16, 1, 'B2']], end: [34, [58, 62, 65], 82] },
    { id: 'kirakira', title: 'きらきら☆カウンター', bpm: 172, group: 'リリロゼてんてこまい', cv: 1.65, inBars: 2, seq: [[0, 8, 0, 'A'], [8, 16, 0, 'サビ'], [0, 8, 1, 'A2'], [8, 16, 1, 'サビ2'], [8, 16, 1, 'サビ3']], end: [38, [62, 66, 69], 86] },
    { id: 'rose', title: 'ローズ・オーバードライブ', bpm: 192, group: 'リリロゼてんてこまい', cv: 1.75, inBars: 2, seq: [[0, 8, 0, 'A'], [8, 16, 0, 'サビ'], [0, 8, 1, 'A2'], [8, 16, 1, 'サビ2'], [8, 16, 1, 'サビ3']], end: [35, [59, 62, 66], 83] },
    { id: 'toccata', title: '書架のトッカータ', bpm: 200, group: 'リリロゼてんてこまい', cv: 1.45, inBars: 2, seq: [[0, 8, 0, 'チェンバロ'], [8, 16, 0, 'ドラム'], [16, 24, 0, 'メタル'], [0, 8, 1, 'チェンバロ2'], [8, 16, 1, 'ドラム2'], [16, 24, 1, 'メタル2']], end: [38, [62, 65, 69], 86] },
    { id: 'monban', title: '禁書庫の門番', bpm: 200, group: 'リリロゼてんてこまい', cv: 2, inBars: 1, seq: [[0, 4, 0, '前奏'], [4, 12, 0, 'A'], [12, 16, 0, '盛りあげ'], [16, 24, 0, 'サビ'], [4, 12, 1, 'A2'], [12, 16, 1, '盛りあげ2'], [16, 24, 1, 'サビ2']], end: [40, [55, 59, 64], 88] },
    { id: 'gunki', title: '書架に眠る軍記', bpm: 184, group: 'リリロゼてんてこまい', cv: 1.7, inBars: 0, seq: [[0, 4, 0, '前奏'], [4, 12, 0, 'A'], [12, 16, 0, '盛りあげ'], [16, 24, 0, 'サビ'], [4, 12, 1, 'A2'], [12, 16, 1, '盛りあげ2'], [16, 24, 1, 'サビ2']], end: [45, [57, 60, 64], 81] },
    { id: 'shoka', title: '開店前の書架', bpm: 96, group: 'リリロゼてんてこまい', swing: 0.16, inBars: 1, seq: [[0, 8, 0, 'A'], [8, 16, 0, 'B'], [8, 16, 1, 'B2']], end: [41, [57, 60, 64], 77] },
    { id: 'yumemiru', title: 'ゆめみるカウンター', bpm: 112, group: 'どりちゅみてんてこまい', theme: 'dreamy', soft: 1.75, cv: 1, inBars: 1, seq: [[0, 8, 0, 'A'], [8, 16, 0, 'B'], [0, 8, 1, 'A2'], [8, 16, 1, 'B2']], end: [41, [53, 57, 60], 77] },
    { id: 'fuwafuwa', title: 'ふわふわリボン', bpm: 150, group: 'どりちゅみてんてこまい', theme: 'dreamy', soft: 2.4, cv: 1.4, inBars: 2, seq: [[0, 8, 0, 'A'], [8, 16, 0, 'B'], [0, 8, 1, 'A2'], [8, 16, 1, 'B2'], [8, 16, 1, 'B3']], end: [43, [55, 59, 62], 79] },
    { id: 'sleep', title: 'きらきら☆スリープ', bpm: 176, group: 'どりちゅみてんてこまい', theme: 'dreamy', soft: 1.2, cv: 1.05, inBars: 2, seq: [[0, 8, 0, 'A'], [8, 16, 0, 'B'], [0, 8, 1, 'A2'], [8, 16, 1, 'B2'], [8, 16, 1, 'B3']], end: [38, [57, 62, 66], 86] },
    { id: 'anthem', title: 'ドリーム・アンセム', bpm: 200, group: 'どりちゅみてんてこまい', theme: 'dreamy', soft: 1, cv: 1.25, inBars: 2, seq: [[0, 8, 0, '駆けだし'], [8, 12, 0, 'ブレイク'], [12, 16, 0, 'ビルド'], [16, 24, 0, 'ドロップ'], [4, 8, 1, '駆けだし2'], [8, 12, 1, 'ブレイク2'], [12, 16, 1, 'ビルド2'], [16, 24, 1, 'ドロップ2']], end: [33, [57, 60, 64], 81] },
    { id: 'yumemijo', title: '雲上の夢見城', bpm: 190, group: 'どりちゅみてんてこまい', theme: 'dreamy', soft: 0.85, cv: 1.2, inBars: 0, seq: [[0, 4, 0, '前奏'], [4, 12, 0, 'A'], [12, 16, 0, '盛りあげ'], [16, 24, 0, 'サビ'], [4, 12, 1, 'A2'], [12, 16, 1, '盛りあげ2'], [16, 24, 1, 'サビ2']], end: [38, [62, 66, 69], 86] }
  ];
  var SONGS = { list: [], by: {} };

  function make(d, china) {
    var meter = d.meter || 4, SPB = 60 / d.bpm;
    var s = { id: d.id + (china ? '_c' : ''), base: d.id, china: !!china, title: d.title, BPM: d.bpm, SPB: SPB, group: d.group, from: d.from || '', theme: d.theme || 'lilly', def: d, meter: meter, swing: d.swing || 0 };
    // 小節の並び：bar = bgm.js の何小節目か（-1 = はじまりの合図、-2 = 終わり）
    var ms = [], b = 0, i;
    function push(bar, loop, label) { ms.push({ beat: b, len: meter, label: label || '', bar: bar, loop: loop }); b += meter; }
    for (i = 0; i < d.inBars; i++) push(-1, 0, i ? '' : '合図');
    d.seq.forEach(function (q) { for (i = q[0]; i < q[1]; i++) push(i, q[2], i === q[0] ? q[3] : ''); });
    s.lastBeat = b;                       // 終わりの一撃
    ms.push({ beat: b, len: 1, label: 'しめ', bar: -2, loop: 0 });
    s.measures = ms; s.endBeat = b + 1;
    s.tail = d.tail || 3.4;
    s.duration = b * SPB + s.tail;
    s.sec = Math.round(s.endBeat * SPB);
    s.render = function (opt) { return render(s, opt || {}); };
    return s;
  }
  // 1小節ぶん（または合図・終わり）を鳴らす。t0 = 秒
  function playMeasure(P, s, m, t0) {
    var d = s.def;
    if (m.bar >= 0) P[d.id](m.bar, t0, m.loop);
    else if (m.bar === -1) { if (d.inBy) P[d.inBy](t0, 1); else P.countIn(t0, 1, d.end[1], d.soft || 0, m === s.measures[d.inBars - 1]); }
    else if (d.endBy) P[d.endBy](t0);
    else if (d.endBar) P[d.endBar[0]](d.endBar[1], t0, 1);
    else P.endHit(t0, d.end[0], d.end[1], d.end[2], d.soft || 0);
  }
  SONGS.playMeasure = playMeasure;

  // 1曲ぶんの音を作る：6秒くらいずつ区切って OfflineAudioContext で鳴らし、重ねてつなぐ（一度に全部予約すると重いので）
  function render(s, opt) {
    var OC = opt.OfflineAudioContext || root.OfflineAudioContext || root.webkitOfflineAudioContext;
    var SR = 32000, ms = s.measures, groups = [], cur = null;
    ms.forEach(function (m) {
      if (!cur || (m.beat - cur[0].beat) * s.SPB >= 6) { cur = []; groups.push(cur); }
      cur.push(m);
    });
    try { new OC(1, 128, SR); } catch (e) { SR = 44100; }   // 古い iPhone は 44100 だけ
    var len = Math.ceil(s.duration * SR), out = new Float32Array(len);
    function one(k) {
      if (opt.cancelled && opt.cancelled()) return Promise.reject(new Error('cancelled'));
      if (k >= groups.length) return Promise.resolve(finish(out, SR, len));
      var g = groups[k], i0 = Math.round(g[0].beat * s.SPB * SR), base = i0 / SR;
      var last = g[g.length - 1], n = Math.min(len - i0, Math.ceil(((last.beat + last.len) * s.SPB - base + s.tail) * SR));
      var ac = new OC(1, n, SR), bus = ac.createGain();
      bus.gain.value = 0.8; bus.connect(ac.destination);
      var P = root.BGM(ac, bus, s.SPB / 2, s.china ? s.def.cv : 0);
      g.forEach(function (m) { playMeasure(P, s, m, Math.max(0, m.beat * s.SPB - base)); });
      return new Promise(function (ok, ng) {
        ac.oncomplete = function (e) { ok(e.renderedBuffer); };
        var p = ac.startRendering(); if (p && p.then) p.then(ok, ng);
      }).then(function (buf) {
        var d = buf.getChannelData(0);
        for (var i = 0; i < d.length; i++) out[i0 + i] += d[i];
        if (opt.progress) opt.progress((k + 1) / groups.length);
        return one(k + 1);
      });
    }
    return one(0);
  }
  // 曲ごとの大きさをそろえる（1曲目「リリロゼ・ラン」とだいたい同じ）。はみ出しそうな所はやわらかく丸める
  var TARGET = 0.155;
  function finish(d, SR, len) {
    var sum = 0, i, a, n = 0;
    for (i = 0; i < len; i += 3) { sum += d[i] * d[i]; n++; }
    var g = Math.min(12, TARGET / Math.max(1e-5, Math.sqrt(sum / n)));
    for (i = 0; i < len; i++) { a = d[i] * g; if (a > 0.6 || a < -0.6) { var sg = a < 0 ? -1 : 1; a = sg * (0.6 + 0.35 * Math.tanh((Math.abs(a) - 0.6) / 0.35)); } d[i] = a; }
    var f = Math.min(len, Math.round(0.4 * SR));
    for (i = 0; i < f; i++) d[len - 1 - i] *= i / f;   // 余韻の最後
    return { sampleRate: SR, left: d, right: null, length: len, gain: g };
  }

  DEF.forEach(function (d) {
    var s;
    if (d.id === 'run') {   // 1曲目は song.js のまま（音も譜面も変えない）
      s = root.SONG; s.id = s.base = 'run'; s.china = false; s.group = d.group; s.from = ''; s.theme = 'lilly'; s.def = d; s.meter = 4; s.swing = 0; s.sec = Math.round(s.endBeat * s.SPB);
    } else s = make(d, false);
    SONGS.list.push(s); SONGS.by[s.id] = s;
    if (d.id === 'run') {   // 中華版は譜面だけ別。曲はもともと中華ふうなので、同じ音をそのまま使う（audio）
      var rc = {}; for (var k in s) rc[k] = s[k];
      rc.id = 'run_c'; rc.china = true; rc.audio = 'run'; s.chinaSong = rc; rc.origin = s; SONGS.by.run_c = rc;
    }
    if (d.cv) { var c = make(d, true); s.chinaSong = c; c.origin = s; SONGS.by[c.id] = c; }
  });
  // かんたんには長押しを入れない（通常・中華版とも）。譜面を読む所はどこでも、これで調べる。だめなら知らせる文
  SONGS.holdError = function (song, diff, chart, lineOf) {
    if (diff !== 'easy') return '';
    var bad = (chart || []).filter(function (n) { return n[2] > n[0]; });
    if (!bad.length) return '';
    return 'かんたんに長押しは入れられません：' + bad.slice(0, 5).map(function (n) {
      var k = 0; song.measures.forEach(function (m, i) { if (m.beat <= n[0] + 1e-6) k = i; });
      var ln = lineOf ? lineOf(n) : 0; return (ln ? ln + '行目（' + (k + 1) + '小節目）' : (k + 1) + '小節目');
    }).join('、') + (bad.length > 5 ? ' ほか' + (bad.length - 5) + 'か所' : '');
  };
  root.SONGS = SONGS;
  root.CHARTS = root.CHARTS || {};   // 譜面は js/charts/ に1曲1ファイル
  if (typeof module !== 'undefined' && module.exports) module.exports = SONGS;
})(typeof window !== 'undefined' ? window : globalThis);
