// td.js : 真上（やや斜め上）から見たドット絵：犬・障害物・街
(function () {
  'use strict';
  var TD = window.TD;
  var T = (TD.T = {});
  var PI = Math.PI;
  function ell(x, cx, cy, rx, ry, col, rot) {
    x.fillStyle = col; x.beginPath();
    x.ellipse(cx, cy, Math.max(rx, 0.1), Math.max(ry, 0.1), rot || 0, 0, PI * 2); x.fill();
  }
  function rect(x, a, b, w, h, col) { x.fillStyle = col; x.fillRect(a, b, w, h); }
  function poly(x, pts, col) {
    x.fillStyle = col; x.beginPath(); x.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
    x.closePath(); x.fill();
  }
  T.ell = ell; T.rect = rect; T.poly = poly;

  // ---------------- 犬（うしろ姿・上を向いて走る） ----------------
  // p: {leg: -1..1 足の前後, tuck: ジャンプで足をたたむ, ear: 耳のゆれ, hurt}
  function drawSharTop(x, p) {
    var cx = 11, leg = p.leg || 0, ear = p.ear || 0;
    // 足
    var fy = 11 + (p.tuck ? 2 : 0), by = 24 - (p.tuck ? 2 : 0);
    ell(x, cx - 6, fy - leg * 2, 2, 2.6, '#e6dfe8'); ell(x, cx + 6, fy + leg * 2, 2, 2.6, '#e6dfe8');
    ell(x, cx - 6, by + leg * 2, 2.2, 2.8, '#e6dfe8'); ell(x, cx + 6, by - leg * 2, 2.2, 2.8, '#e6dfe8');
    // しっぽ（ふさふさ・背中にくるん）
    ell(x, cx + (p.hurt ? 4 : 2), 28, 4.2, 3.4, '#ece6ee', 0.5);
    ell(x, cx + (p.hurt ? 4 : 2), 27, 2.6, 2, '#ffffff', 0.5);
    // 胴
    ell(x, cx, 18, 7, 10, '#ffffff');
    ell(x, cx, 21, 6.5, 6, '#f4eff4');
    rect(x, cx - 1, 12, 2, 12, '#ece6ee'); // 背中のわけ目
    // 頭
    ell(x, cx, 7, 6, 5.6, '#ffffff');
    // 長い耳（両側にたれる）
    ell(x, cx - 6, 9 + ear, 2.8, 6, '#f4ebdc', 0.15);
    ell(x, cx + 6, 9 - ear, 2.8, 6, '#f4ebdc', -0.15);
    ell(x, cx - 5.5, 8 + ear, 1.6, 4.5, '#ffffff', 0.15);
    ell(x, cx + 5.5, 8 - ear, 1.6, 4.5, '#ffffff', -0.15);
    // ピンクのリボン（頭のてっぺん）
    poly(x, [cx - 4, 1, cx, 3, cx - 4, 5], '#ff86b4');
    poly(x, [cx + 4, 1, cx, 3, cx + 4, 5], '#ff86b4');
    rect(x, cx - 1, 2, 2, 2, '#e0507e');
    if (p.hurt) { rect(x, cx - 3, 6, 2, 1, '#1b1418'); rect(x, cx + 1, 6, 2, 1, '#1b1418'); }
  }
  function drawChaTop(x, p) {
    var cx = 10, leg = p.leg || 0, ear = p.ear || 0;
    var fy = 10 + (p.tuck ? 2 : 0), by = 21 - (p.tuck ? 2 : 0);
    ell(x, cx - 5.5, fy - leg * 2, 2, 2.4, '#8a4019'); ell(x, cx + 5.5, fy + leg * 2, 2, 2.4, '#8a4019');
    ell(x, cx - 5.5, by + leg * 2, 2.2, 2.6, '#8a4019'); ell(x, cx + 5.5, by - leg * 2, 2.2, 2.6, '#8a4019');
    // しっぽ（ぽんぽん）
    ell(x, cx, 26, 3, 3, '#b8622f'); ell(x, cx - 0.5, 25.5, 1.6, 1.4, '#d4854f');
    // 胴（もこもこ）
    ell(x, cx, 16, 6.2, 8.2, '#b8622f');
    ell(x, cx - 3, 13, 3.4, 3.4, '#b8622f'); ell(x, cx + 3, 19, 3.4, 3.4, '#b8622f');
    ell(x, cx - 1, 14, 3, 3, '#d4854f');
    var dots = [[cx - 4, 17], [cx + 3, 13], [cx - 1, 20], [cx + 4, 18], [cx - 3, 11], [cx + 1, 16]];
    for (var d = 0; d < dots.length; d++) rect(x, dots[d][0], dots[d][1], 1, 1, '#8a4019');
    // 青緑の首輪リボン
    rect(x, cx - 4, 9, 8, 2, '#2bb3a8'); rect(x, cx - 1, 9, 2, 2, '#1f7f78');
    // 頭（ぽんぽん）
    ell(x, cx, 5.5, 4.6, 4.4, '#b8622f');
    ell(x, cx - 2, 2.5, 2.6, 2.2, '#b8622f'); ell(x, cx + 2, 2.3, 2.6, 2.2, '#d4854f'); ell(x, cx, 1.6, 2.2, 1.8, '#d4854f');
    // 耳（もこもこ）
    ell(x, cx - 5, 7 + ear, 2.4, 3.6, '#8a4019'); ell(x, cx + 5, 7 - ear, 2.4, 3.6, '#8a4019');
    if (p.hurt) { rect(x, cx - 3, 5, 2, 1, '#1b1418'); rect(x, cx + 1, 5, 2, 1, '#1b1418'); }
  }
  // うさぎ（どりちゅみの2ひき）。毛・明るい所・影・リボン・リボンの位置
  var USA = {
    milk: { fur: '#d9b89a', lt: '#ecd6c2', dk: '#b8916e', rb: '#8fd3f4', rbd: '#4aa8d8', neck: 1 },   // みるく（ミルクティー色）
    mash: { fur: '#ffffff', lt: '#f4f0f8', dk: '#d8d2e0', rb: '#8fd3f4', rbd: '#4aa8d8', neck: 0 }    // ましゅ（白）
  };
  function drawUsaTop(C) {
    return function (x, p) {
      var cx = 11, leg = p.leg || 0, ear = p.ear || 0, o = 6;   // o: 耳のぶん下へ
      // 足：前足は小さく、うしろ足は大きく外へ
      var fy = 9 + o + (p.tuck ? 2 : 0), by = 22 + o - (p.tuck ? 3 : 0);
      ell(x, cx - 5, fy - leg * 2, 1.8, 2.4, C.dk); ell(x, cx + 5, fy - leg * 2, 1.8, 2.4, C.dk);
      ell(x, cx - 7, by + leg * 2.4, 2.4, 4, C.dk, 0.25); ell(x, cx + 7, by + leg * 2.4, 2.4, 4, C.dk, -0.25);
      // 胴（おしりがまるい）
      ell(x, cx, 16 + o, 6, 8.5, C.fur); ell(x, cx, 20 + o, 7.4, 6, C.fur); ell(x, cx, 18 + o, 4, 6, C.lt);
      // 頭
      ell(x, cx, 7 + o, 5.6, 5, C.fur);
      // 長い耳（上に2本。走るとゆれる）
      var e1 = -0.16 - ear * 0.12, e2 = 0.16 + ear * 0.12;
      ell(x, cx - 3, 5.6 - ear * 0.6, 2.3, 6.2, C.fur, e1); ell(x, cx + 3, 5.6 - ear * 0.6, 2.3, 6.2, C.fur, e2);
      ell(x, cx - 3, 6 - ear * 0.6, 1, 4.4, C.dk, e1); ell(x, cx + 3, 6 - ear * 0.6, 1, 4.4, C.dk, e2);
      // リボン
      var ry = C.neck ? 12 + o : 5 + o;
      poly(x, [cx - 5, ry - 2.5, cx, ry, cx - 5, ry + 2.5], C.rb); poly(x, [cx + 5, ry - 2.5, cx, ry, cx + 5, ry + 2.5], C.rb); rect(x, cx - 1, ry - 1, 2, 2, C.rbd);
      // まるいしっぽ
      ell(x, cx, 26 + o, 3.4, 3.1, C.lt); ell(x, cx - 0.6, 25.4 + o, 1.6, 1.4, '#ffffff');
      if (p.hurt) { rect(x, cx - 3, 8 + o, 2, 1, '#1b1418'); rect(x, cx + 1, 8 + o, 2, 1, '#1b1418'); }
    };
  }
  function usaPal(C) { return [C.fur, C.lt, C.dk, C.rb, C.rbd, '#ffffff', '#1b1418']; }
  var SHAR_PAL = ['#ffffff', '#ece6ee', '#e6dfe8', '#f4eff4', '#f4ebdc', '#ff86b4', '#e0507e', '#1b1418'];
  var CHA_PAL = ['#b8622f', '#d4854f', '#8a4019', '#2bb3a8', '#1f7f78', '#1b1418'];
  function frames(fn, w, h, pal, ol) {
    var o = { run: [], w: w, h: h };
    [-1, 0, 1, 0].forEach(function (lg, k) {
      o.run.push(TD.pix(w, h, function (x) { fn(x, { leg: lg, ear: k === 1 ? 0.6 : (k === 3 ? -0.6 : 0) }); }, { palette: pal, outline: ol }));
    });
    o.jump = TD.pix(w, h, function (x) { fn(x, { leg: 0, tuck: 1, ear: -1 }); }, { palette: pal, outline: ol });
    o.hurt = TD.pix(w, h, function (x) { fn(x, { leg: 0.5, ear: 1.4, hurt: 1 }); }, { palette: pal, outline: ol });
    return o;
  }

  // ---------------- 障害物（やや斜め上から） ----------------
  var OB = [];
  // 0 工事のバリケード（ハードル）
  OB.push({ w: 46, h: 22, name: 'バリケード', draw: function (x) {
    rect(x, 3, 9, 3, 12, '#6a6a78'); rect(x, 40, 9, 3, 12, '#6a6a78');
    rect(x, 1, 19, 7, 3, '#3a3a46'); rect(x, 38, 19, 7, 3, '#3a3a46');
    rect(x, 1, 3, 44, 9, '#ffd23d');
    for (var i = -8; i < 46; i += 8) poly(x, [i, 12, i + 4, 12, i + 8, 3, i + 4, 3], '#2a2430');
    rect(x, 1, 3, 44, 1, '#fff2a0');
    ell(x, 5, 2, 2, 2, '#ff3030'); ell(x, 41, 2, 2, 2, '#ff3030');
  } });
  // 1 三角コーン2本とバー
  OB.push({ w: 42, h: 24, name: 'コーン', draw: function (x) {
    function cone(cx) {
      rect(x, cx - 6, 19, 12, 4, '#d0500c');
      poly(x, [cx - 1.5, 2, cx + 1.5, 2, cx + 5, 20, cx - 5, 20], '#ff7a1a');
      rect(x, cx - 3, 8, 6, 2, '#ffffff'); rect(x, cx - 4, 14, 8, 2, '#ffffff');
    }
    cone(7); cone(35);
    rect(x, 7, 8, 28, 3, '#ffd23d');
    for (var i = 9; i < 34; i += 6) rect(x, i, 8, 3, 3, '#2a2430');
  } });
  // 2 ゴミ袋の山（カラスよけネット）
  OB.push({ w: 40, h: 22, name: 'ゴミ袋', draw: function (x) {
    ell(x, 10, 15, 9, 7, '#7f8fb0'); ell(x, 28, 15, 10, 7, '#6a7a9c'); ell(x, 19, 9, 9, 7, '#8fa0c4');
    ell(x, 19, 6, 3, 2, '#b8c6e0'); ell(x, 8, 12, 2, 1.5, '#b8c6e0'); ell(x, 30, 12, 2, 1.5, '#b8c6e0');
    x.strokeStyle = '#2860c8'; x.lineWidth = 1;
    for (var i = 2; i < 40; i += 5) { x.beginPath(); x.moveTo(i, 22); x.lineTo(i + 8, 2); x.stroke(); x.beginPath(); x.moveTo(i + 8, 22); x.lineTo(i, 2); x.stroke(); }
  } });
  // 3 ビールケース
  OB.push({ w: 40, h: 24, name: 'ケース', draw: function (x) {
    function crate(a, b, c, d) {
      rect(x, a, b, 18, 4, d); rect(x, a, b + 4, 18, 10, c);
      for (var i = 2; i < 18; i += 4) rect(x, a + i, b + 6, 2, 6, d);
      rect(x, a + 4, b + 1, 10, 2, '#5a3a10');
    }
    crate(1, 9, '#f2b21e', '#c4820c'); crate(21, 9, '#e04040', '#a02020'); crate(11, 0, '#f2b21e', '#c4820c');
  } });
  // 4 置き看板
  OB.push({ w: 36, h: 26, name: '看板', draw: function (x) {
    rect(x, 4, 22, 28, 3, '#3a3a46');
    rect(x, 3, 1, 30, 21, '#1a1030');
    rect(x, 4, 2, 28, 19, '#ff4fa0');
    rect(x, 5, 3, 26, 17, '#2a0b3d');
    var t = TD.text('飲み放題', 7, '#ffe07a', null, true);
    x.drawImage(t, Math.round(18 - t.width / 2), 4);
    var t2 = TD.text('60分', 7, '#ffffff', null, true);
    x.drawImage(t2, Math.round(18 - t2.width / 2), 12);
  } });
  // 5 段ボール
  OB.push({ w: 40, h: 24, name: '段ボール', draw: function (x) {
    function box(a, b, w, h) {
      rect(x, a, b, w, 5, '#d8a868'); rect(x, a, b + 5, w, h - 5, '#b07a3c');
      rect(x, a + w / 2 - 1, b, 2, 5, '#c8b890'); rect(x, a + 2, b + 8, 5, 2, '#8a5a24');
    }
    box(1, 8, 18, 15); box(20, 10, 19, 13); box(9, 0, 16, 12);
  } });
  T.OBN = OB.length;

  T.build = function () {
    T.buildRails();
    T.shar = frames(drawSharTop, 22, 32, SHAR_PAL, '#6d5a66');
    T.cha = frames(drawChaTop, 20, 30, CHA_PAL, '#3d1a08');
    T.milk = frames(drawUsaTop(USA.milk), 22, 36, usaPal(USA.milk), '#5a4a56');
    T.mash = frames(drawUsaTop(USA.mash), 22, 36, usaPal(USA.mash), '#5a4a56');
    T.ob = OB.map(function (o) { return TD.pix(o.w, o.h, o.draw, { outline: '#1a1424', threshold: 90 }); });
    T.obSmall = OB.map(function (o) { return TD.pix(o.w, o.h, o.draw, { outline: null, threshold: 90 }); });
    // 星（いたい！）
    T.star = TD.pix(7, 7, function (x) { poly(x, [3.5, 0, 4.5, 2.5, 7, 3, 5, 4.5, 5.5, 7, 3.5, 5.5, 1.5, 7, 2, 4.5, 0, 3, 2.5, 2.5], '#ffe07a'); }, { outline: '#a0105a' });
  };
  // ---- 長押しの道（細くて乗れそうなもの。16ドットごとのくり返しで、いくらでものびる） ----
  // fly = ぶつかったときの飛び方（spin くるくる、flut ひらひら、puff ぽふっと消える）
  var RW = 32, RAIL = {
    lilly: [
      { name: '足場板', fly: 'spin', draw: function (x) {
        rect(x, 4, 0, 24, 16, '#1a1424'); rect(x, 5, 0, 10, 16, '#c08a4c'); rect(x, 17, 0, 10, 16, '#b57e42'); rect(x, 15, 0, 2, 16, '#5a3a1e');
        rect(x, 5, 0, 1, 16, '#e0b070'); rect(x, 17, 0, 1, 16, '#d8a462'); rect(x, 9, 1, 1, 6, '#94642f'); rect(x, 12, 8, 1, 6, '#94642f'); rect(x, 21, 5, 1, 7, '#8c5c2a'); rect(x, 24, 0, 1, 4, '#8c5c2a');
        rect(x, 4, 13, 24, 3, '#6a707a'); rect(x, 5, 13, 22, 1, '#c8ced8'); rect(x, 7, 14, 1, 1, '#2a2e38'); rect(x, 24, 14, 1, 1, '#2a2e38');
      } },
      { name: '縁石', fly: 'spin', draw: function (x) {
        rect(x, 6, 0, 20, 16, '#1a1424'); rect(x, 7, 0, 18, 8, '#b4b2be'); rect(x, 7, 8, 18, 7, '#ffcc33'); rect(x, 7, 15, 18, 1, '#6a6674');
        rect(x, 7, 0, 3, 15, 'rgba(255,255,255,0.45)'); rect(x, 22, 0, 3, 15, 'rgba(0,0,0,0.22)'); rect(x, 13, 3, 1, 1, '#8a8896'); rect(x, 18, 5, 1, 1, '#8a8896'); rect(x, 15, 11, 1, 1, '#c89a1a');
      } },
      { name: 'はしご', fly: 'spin', draw: function (x) {
        rect(x, 7, 0, 5, 16, '#1a1424'); rect(x, 20, 0, 5, 16, '#1a1424'); rect(x, 8, 0, 3, 16, '#e8eef6'); rect(x, 21, 0, 3, 16, '#e8eef6'); rect(x, 10, 0, 1, 16, '#8a98ac'); rect(x, 23, 0, 1, 16, '#8a98ac');
        rect(x, 5, 5, 22, 6, '#1a1424'); rect(x, 6, 6, 20, 4, '#e8eef6'); rect(x, 6, 9, 20, 1, '#8a98ac');
      } },
      { name: 'のぼり旗', fly: 'flut', draw: function (x) {
        rect(x, 5, 0, 3, 16, '#1a1424'); rect(x, 5, 0, 2, 16, '#f0f0f4');
        rect(x, 8, 0, 19, 16, '#1a1424'); rect(x, 8, 0, 18, 16, '#d8243c'); rect(x, 8, 0, 2, 16, '#a81428'); rect(x, 24, 0, 2, 16, '#ffd23d');
        rect(x, 5, 1, 5, 2, '#f0f0f4');
        rect(x, 13, 3, 8, 1, '#ffffff'); rect(x, 13, 7, 8, 1, '#ffffff'); rect(x, 16, 2, 2, 9, '#ffffff'); rect(x, 13, 11, 3, 1, '#ffffff'); rect(x, 18, 11, 3, 1, '#ffffff');
      } }
    ],
    dreamy: [
      { name: 'リボンの道', fly: 'flut', draw: function (x) {
        rect(x, 5, 0, 22, 16, '#c85a8c'); rect(x, 6, 0, 20, 16, '#ff9ec8'); rect(x, 8, 0, 16, 16, '#ffc2dc'); rect(x, 7, 0, 1, 16, '#ffffff'); rect(x, 24, 0, 1, 16, '#ffffff');
        rect(x, 15, 3, 2, 2, '#ff7ab4'); rect(x, 11, 1, 4, 5, '#ff7ab4'); rect(x, 17, 1, 4, 5, '#ff7ab4'); rect(x, 13, 3, 1, 1, '#c85a8c'); rect(x, 18, 3, 1, 1, '#c85a8c'); rect(x, 12, 9, 1, 1, '#ffffff'); rect(x, 19, 12, 1, 1, '#ffffff');
      } },
      { name: '雲の道', fly: 'puff', draw: function (x) {
        [[8, 4, 5.5], [23, 5, 5.5], [9, 12, 5.5], [23, 13, 5.5], [8, 20, 5.5], [23, -3, 5.5], [8, -4, 5.5], [23, 21, 5.5]].forEach(function (c) { ell(x, c[0], c[1], c[2], c[2], '#6fb4e0'); });
        [[8.5, 4, 4.5], [22.5, 5, 4.5], [9.5, 12, 4.5], [22.5, 13, 4.5], [8.5, 20, 4.5], [22.5, -3, 4.5], [8.5, -4, 4.5], [22.5, 21, 4.5]].forEach(function (c) { ell(x, c[0], c[1], c[2], c[2], '#e8f6ff'); });
        rect(x, 9, 0, 14, 16, '#ffffff'); rect(x, 13, 5, 4, 1, '#cfe8f8'); rect(x, 17, 12, 4, 1, '#cfe8f8');
      } },
      { name: '虹の橋', fly: 'puff', draw: function (x) {
        rect(x, 5, 0, 22, 16, '#3a3a78'); ['#ff8a9c', '#ffc27a', '#fff08a', '#9ce8a8', '#8ad0ff'].forEach(function (c, i) { rect(x, 6 + i * 4, 0, 4, 16, c); });
        rect(x, 11, 3, 1, 3, '#ffffff'); rect(x, 10, 4, 3, 1, '#ffffff'); rect(x, 21, 10, 1, 3, '#ffffff'); rect(x, 20, 11, 3, 1, '#ffffff');
      } }
    ]
  };
  T.buildRails = function () {
    T.rails = {};
    Object.keys(RAIL).forEach(function (th) { T.rails[th] = RAIL[th].map(function (r) { var c = TD.mk(RW, 16); r.draw(c.getContext('2d')); return { name: r.name, fly: r.fly, img: c }; }); });
    // 始まりの印（どの道でも同じ）
    T.railHead = TD.mk(48, 13); var x = T.railHead.getContext('2d'), i, k;
    rect(x, 0, 0, 48, 13, '#3a1030'); rect(x, 1, 1, 46, 11, '#ffffff'); rect(x, 2, 2, 44, 9, '#ff4fa0');
    for (i = 0; i < 3; i++) for (k = 0; k < 5; k++) { rect(x, 9 + i * 15 - k, 4 + k, 2, 2, '#ffffff'); rect(x, 9 + i * 15 + k, 4 + k, 2, 2, '#ffffff'); }
  };
  T.railKind = function (beat, lane, n) { return Math.floor((Math.sin(Math.round(beat * 12) * 12.9898 + lane * 78.233) * 43758.5453 % 1 + 1) % 1 * n); };
  // 道を1本描く。y0 = 始まり（下）、y1 = 終わり（上）、on = 乗っている最中
  T.drawRail = function (x, rail, cx, y0, y1, on, t) {
    var top = Math.max(-20, Math.round(y1)), bot = Math.min(340, Math.round(y0)), y, off, h;
    if (bot > top) {
      x.fillStyle = on ? 'rgba(255,224,122,0.34)' : 'rgba(255,255,255,0.13)'; x.fillRect(cx - 23, top, 46, bot - top);
      for (y = top; y < bot; y += h) { off = ((y - Math.round(y1)) % 16 + 16) % 16; h = Math.min(16 - off, bot - y); x.drawImage(rail.img, 0, off, RW, h, cx - RW / 2, y, RW, h); }
      var col = on ? '#ffe07a' : '#ff86b4'; rect(x, cx - 23, top, 1, bot - top, col); rect(x, cx + 22, top, 1, bot - top, col);
    }
    // 終わりの印
    y = Math.round(y1); if (y > -10 && y < 330) { rect(x, cx - 23, y - 2, 46, 5, '#3a1030'); rect(x, cx - 22, y - 1, 44, 3, on ? '#ffe07a' : '#ffffff'); }
    y = Math.round(y0); if (y > -10 && y < 330) x.drawImage(T.railHead, cx - 24, y - 6);
  };
  // ぶつかって飛んでいく（u = 0〜1）
  T.flyRail = function (x, rail, cx, y0, y1, dir, u) {
    var top = Math.max(-16, y1), bot = Math.min(336, y0), k = 0, y;
    x.save();
    for (y = bot; y > top; y -= 16, k++) {
      var h = Math.min(16, y - top), s = (k % 3 - 1), a = Math.max(0, 1 - u);
      x.globalAlpha = a; x.setTransform(1, 0, 0, 1, 0, 0);
      if (rail.fly === 'puff') { var z = 1 + u * 1.1; x.translate(cx + dir * u * (18 + k % 4 * 9) + s * u * 10, y - h / 2 - u * 14); x.scale(z, z); x.globalAlpha = a * a; }
      else if (rail.fly === 'flut') { x.translate(cx + dir * u * 74 + Math.sin(u * 9 + k * 0.7) * 11, y - h / 2 - u * (40 + k % 3 * 12)); x.rotate(Math.sin(u * 8 + k * 0.6) * 0.7 * u * 2); }
      else { x.translate(cx + dir * u * (80 + k % 4 * 16), y - h / 2 - u * 70 + u * u * 110 + s * u * 24); x.rotate(dir * u * (4 + k % 3 * 2)); }
      x.drawImage(rail.img, 0, 0, RW, h, -RW / 2, -h / 2, RW, h);
    }
    x.restore();
  };
  T.obKind = function (beat, lane) {
    var n = Math.round(beat * 4) * 7 + lane * 13 + 5;
    n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15);
    return (n >>> 0) % OB.length;
  };
})();
