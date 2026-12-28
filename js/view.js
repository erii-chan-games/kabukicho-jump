// view.js : 歌舞伎町の道（真上から）を描く
(function () {
  'use strict';
  var TD = window.TD, T = TD.T;
  var V = (TD.V = {});
  var W = 180, H = 320;
  V.W = W; V.H = H;
  V.LANE_X = [64, 116];
  V.ROAD_L = 38; V.ROAD_R = 142;
  V.HITY = 232; V.DOGY = 268;
  var R = T.rect;
  function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }
  V.hash = hash;

  var ROOF = ['#4a4658', '#3e4652', '#544a4a', '#46504a', '#4e4460', '#3a3a48'];
  var ROOF_L = ['#5e5a70', '#505a68', '#6a5c5c', '#5a665e', '#62567a', '#4c4c5e'];
  var FACE = ['#2c2740', '#382c36', '#222b3a', '#3b2f29', '#2a3330', '#34263a'];
  var NEON = ['#ff3d8b', '#3dd6ff', '#ffd23d', '#a46cff', '#ff7a3d', '#5dff9a'];
  var SIGNS = [
    ['キャバクラ', '#ffd86b', '#2a0b3d'], ['ホスト', '#e8eeff', '#0e1838'], ['カラオケ', '#ffffff', '#c8242c'],
    ['居酒屋', '#ffffff', '#8a1a1a'], ['ラーメン', '#ffe07a', '#7a1010'], ['寿司', '#c8242c', '#f3ead6'],
    ['焼肉', '#ffffff', '#5a2a10'], ['BAR', '#3dd6ff', '#101028'], ['コンビニ', '#ffffff', '#1a8a4a'],
    ['ダーツ', '#ffd23d', '#202040'], ['占い', '#e8c0ff', '#3a1050'], ['ネイル', '#ffffff', '#ff4fa0'],
    ['飲み放題', '#ffe07a', '#a0105a'], ['天ぷら', '#ffffff', '#3a5a2a'], ['GIRLS', '#ffffff', '#ff4fa0']
  ];

  // ---- ビル（屋上 + 道に向いた正面） ----
  var FACE_H = 14;
  function makeBuilding(seed, len, right) {
    var w = 40; // 30（ビル）+ 突き出した縦看板
    var c = TD.mk(w, len), x = c.getContext('2d');
    var ci = Math.floor(hash(seed * 3 + 1) * ROOF.length);
    var bx = right ? 10 : 0; // ビル本体の左端
    var top = 0, roofH = len - FACE_H;
    // 屋上
    R(x, bx, top, 30, roofH, ROOF[ci]);
    R(x, bx, top, 30, 2, ROOF_L[ci]); R(x, bx, top, 2, roofH, ROOF_L[ci]); R(x, bx + 28, top, 2, roofH, ROOF_L[ci]);
    for (var d = 0; d < 14; d++) R(x, bx + 3 + Math.floor(hash(seed * 31 + d) * 24), top + 3 + Math.floor(hash(seed * 17 + d * 5) * (roofH - 5)), 1, 1, ROOF_L[ci]);
    // 室外機・タンク
    var nAc = 1 + Math.floor(hash(seed * 7) * 3);
    for (var a = 0; a < nAc; a++) {
      var ax = bx + 4 + Math.floor(hash(seed * 11 + a) * 16), ay = top + 4 + Math.floor(hash(seed * 13 + a * 3) * Math.max(1, roofH - 16));
      R(x, ax, ay, 8, 7, '#9aa0aa'); R(x, ax, ay + 6, 8, 2, '#6a707a');
      x.fillStyle = '#5a606a'; x.beginPath(); x.arc(ax + 4, ay + 3.5, 2.4, 0, Math.PI * 2); x.fill();
    }
    if (hash(seed * 19) < 0.4 && roofH > 30) {
      var tx = bx + 16, ty = top + roofH - 18;
      R(x, tx, ty + 4, 10, 8, '#c8ccd4'); x.fillStyle = '#e0e4ea'; x.beginPath(); x.ellipse(tx + 5, ty + 4, 5, 2.5, 0, 0, Math.PI * 2); x.fill();
      R(x, tx, ty + 11, 10, 2, '#8a8e96');
    }
    // 屋上の看板（横書き）
    var s = SIGNS[Math.floor(hash(seed * 23 + 3) * SIGNS.length)];
    if (roofH > 26 && hash(seed * 29) < 0.75) {
      var sy = top + roofH - 13;
      R(x, bx + 2, sy, 26, 11, '#141020'); R(x, bx + 3, sy + 1, 24, 9, s[2]);
      var t = TD.text(s[0], 7, s[1], null, true);
      var sc = Math.min(1, 22 / t.width);
      x.imageSmoothingEnabled = false;
      x.drawImage(t, Math.round(bx + 15 - t.width * sc / 2), sy + 1, Math.round(t.width * sc), t.height);
    }
    // 正面（道側を向いた壁）
    var fy = len - FACE_H;
    R(x, bx, fy, 30, FACE_H, FACE[ci]);
    R(x, bx, fy, 30, 1, '#141020');
    var neon = NEON[Math.floor(hash(seed * 37) * NEON.length)];
    for (var wx = 0; wx < 5; wx++) {
      var v = hash(seed * 41 + wx);
      R(x, bx + 2 + wx * 6, fy + 3, 4, 4, v < 0.5 ? '#ffd27a' : (v < 0.7 ? '#ff9ac8' : '#262234'));
    }
    R(x, bx + 1, fy + 9, 28, 2, neon); // 1階のネオン帯
    R(x, bx + 1, fy + 11, 28, 3, '#1a1426');
    // 縦の突き出し看板（道側）
    var s2 = SIGNS[Math.floor(hash(seed * 43 + 9) * SIGNS.length)];
    if (len > 40 && hash(seed * 47) < 0.85) {
      var vt = TD.vtext(s2[0].length > 5 ? s2[0].slice(0, 5) : s2[0], 7, s2[1], null);
      var vh = Math.min(vt.height + 4, len - FACE_H - 4);
      var vx = right ? 1 : 30;
      R(x, vx, 3, 9, vh, '#141020'); R(x, vx + 1, 4, 7, vh - 2, s2[2]);
      x.save(); x.beginPath(); x.rect(vx + 1, 4, 7, vh - 2); x.clip();
      x.drawImage(vt, vx + 1, 5); x.restore();
    }
    return c;
  }

  var bldCache = { l: [], r: [] };
  var LENS = [44, 52, 60, 68, 76, 88];
  V.buildCity = function () {
    for (var i = 0; i < 18; i++) {
      bldCache.l.push(makeBuilding(i * 2 + 1, LENS[i % LENS.length], false));
      bldCache.r.push(makeBuilding(i * 2 + 2 + 100, LENS[(i * 5 + 2) % LENS.length], true));
    }
    V.lilly = makeLilly(); V.dreamy = makeDreamy(); V.shop = V.lilly;
    // 道のタイル
    roadTile = TD.mk(W, 64);
    var x = roadTile.getContext('2d');
    R(x, V.ROAD_L, 0, V.ROAD_R - V.ROAD_L, 64, '#2a2734');
    for (var k = 0; k < 90; k++) R(x, V.ROAD_L + Math.floor(hash(k * 3 + 7) * 104), Math.floor(hash(k * 5 + 1) * 64), 1, 1, hash(k) < 0.5 ? '#34313f' : '#221f2b');
    R(x, V.ROAD_L + 2, 0, 1, 64, '#d8d4e0'); R(x, V.ROAD_R - 3, 0, 1, 64, '#d8d4e0');
    R(x, 89, 8, 2, 22, '#e8e4ee'); R(x, 89, 40, 2, 22, '#e8e4ee');
    // 歩道
    R(x, 30, 0, 8, 64, '#5a5266'); R(x, 142, 0, 8, 64, '#5a5266');
    for (var yy = 0; yy < 64; yy += 8) { R(x, 30, yy, 8, 1, '#4a4356'); R(x, 142, yy, 8, 1, '#4a4356'); }
    R(x, 37, 0, 1, 64, '#7a7286'); R(x, 142, 0, 1, 64, '#7a7286');
  };
  var roadTile = null;

  function makeLilly() {
    var w = 124, h = 124, c = TD.mk(w, h), x = c.getContext('2d');
    // 屋上
    R(x, 0, 30, w, 34, '#5a3a4a'); R(x, 0, 30, w, 2, '#7a5466'); R(x, 0, 30, 2, 34, '#7a5466'); R(x, w - 2, 30, 2, 34, '#7a5466');
    // 屋上の大看板（Lilly＊Roseriumのロゴふう）
    if (TD.S && TD.S.lillySign) {
      var sg = TD.S.lillySign;
      R(x, 60, 40, 4, 22, '#2a1a22');
      x.drawImage(sg, Math.round(w / 2 - sg.width / 2), 0);
    }
    // 正面（ピンクの壁）
    var fy = 64;
    R(x, 0, fy, w, h - fy, '#f6c6d6'); R(x, 0, fy, w, 2, '#c81e3c');
    for (var r = 0; r < 2; r++) for (var k = 0; k < 7; k++) {
      var wx = 6 + k * 17, wy = fy + 6 + r * 14;
      R(x, wx, wy, 10, 9, '#ffe9b0'); R(x, wx, wy, 10, 1, '#c81e3c'); R(x, wx + 4, wy, 1, 9, '#f6c6d6');
    }
    // 名前の帯
    R(x, 8, fy + 34, w - 16, 12, '#c81e3c');
    var t = TD.text('5F  Lilly＊Roserium', 9, '#ffffff', '#8a0f24', true);
    var sc = Math.min(1, (w - 20) / t.width);
    x.imageSmoothingEnabled = false;
    x.drawImage(t, Math.round(w / 2 - t.width * sc / 2), fy + 34, Math.round(t.width * sc), t.height);
    // 入り口
    R(x, w / 2 - 14, fy + 47, 28, h - fy - 47, '#3a1a24'); R(x, w / 2 - 13, fy + 48, 12, h - fy - 48, '#7a3a54'); R(x, w / 2 + 1, fy + 48, 12, h - fy - 48, '#7a3a54');
    // バラとユリの鉢
    function rose(cx, cy) { T.ell(x, cx, cy, 2.4, 2.4, '#d8243c'); R(x, cx - 1, cy - 1, 1, 1, '#ff6a7a'); }
    R(x, 20, h - 10, 14, 10, '#8a5a3a'); R(x, w - 34, h - 10, 14, 10, '#8a5a3a');
    rose(24, h - 12); rose(29, h - 13); rose(w - 30, h - 12); rose(w - 25, h - 13);
    T.ell(x, 26, h - 15, 2, 1.4, '#ffffff'); T.ell(x, w - 27, h - 15, 2, 1.4, '#ffffff');
    return TD.pix(w, h, function (xx) { xx.drawImage(c, 0, 0); }, { outline: '#2a0a14', threshold: 60 });
  }

  // どりちゅみ：水色と白の建物。屋上は夜空（月と星）、雲の形の看板
  function makeDreamy() {
    var w = 124, h = 124, c = TD.mk(w, h), x = c.getContext('2d'), i;
    var DB = '#a6d8f0', DB2 = '#7cc4ea', NAVY = '#1e2a5a', cx = w / 2, fy = 64;
    function star(cx, cy, r, col) { T.poly(x, [cx, cy - r, cx + r * 0.35, cy - r * 0.35, cx + r, cy, cx + r * 0.35, cy + r * 0.35, cx, cy + r, cx - r * 0.35, cy + r * 0.35, cx - r, cy, cx - r * 0.35, cy - r * 0.35], col); }
    // 屋上（紺の夜空）
    R(x, 0, 30, w, 34, NAVY); R(x, 0, 30, w, 2, '#4a62a8'); R(x, 0, 30, 2, 34, '#4a62a8'); R(x, w - 2, 30, 2, 34, '#4a62a8');
    for (i = 0; i < 16; i++) R(x, 4 + Math.floor(hash(i * 7 + 3) * 114), 34 + Math.floor(hash(i * 11 + 5) * 26), 1, 1, i % 3 ? '#ffffff' : '#ffe07a');
    T.ell(x, 13, 46, 8, 8, '#ffe9a0'); T.ell(x, 17, 44, 7, 7, NAVY); star(111, 40, 4, '#ffe07a'); star(104, 55, 2.5, '#ffffff');
    // 雲の看板
    var CL = [[-30, 34, 11], [-16, 24, 14], [2, 20, 15], [19, 25, 13], [32, 35, 10], [-12, 40, 12], [10, 40, 13]];
    CL.forEach(function (b) { T.ell(x, cx + b[0], b[1], b[2] + 1.5, b[2] * 0.82 + 1.5, DB2); });
    CL.forEach(function (b) { T.ell(x, cx + b[0], b[1], b[2], b[2] * 0.82, '#ffffff'); });
    x.imageSmoothingEnabled = false;
    var t1 = TD.text('Dreamy', 13, '#3a7ab8', null, true), t2 = TD.text('chuume', 12, '#e07aa8', null, true);
    x.drawImage(t1, Math.round(cx - t1.width / 2), 14); x.drawImage(t2, Math.round(cx - t2.width / 2), 29);
    // 正面（白と水色のストライプの壁・アーチの窓）
    R(x, 0, fy, w, h - fy, '#eef8fe');
    for (i = 0; i < w; i += 8) R(x, i, fy, 4, h - fy, '#d8eefa');
    R(x, 0, fy, w, 3, DB2); for (i = 2; i < w; i += 6) T.ell(x, i + 1, fy + 3, 3, 2.2, '#ffffff');
    for (i = 0; i < 5; i++) {
      var wx = 8 + i * 23;
      T.ell(x, wx + 8, fy + 14, 9, 7.5, DB2); R(x, wx - 1, fy + 14, 18, 14, DB2);
      T.ell(x, wx + 8, fy + 14.5, 7.5, 6, '#fff3c0'); R(x, wx + 0.5, fy + 14, 15, 13, '#fff3c0');
      R(x, wx + 7.5, fy + 8, 1, 19, '#ffffff'); R(x, wx, fy + 19, 16, 1, '#ffffff');
      T.poly(x, [wx + 0.5, fy + 10, wx + 5, fy + 9, wx + 0.5, fy + 24], DB); T.poly(x, [wx + 15.5, fy + 10, wx + 11, fy + 9, wx + 15.5, fy + 24], DB);   // カーテン
    }
    // 名前の帯
    R(x, 8, fy + 33, w - 16, 13, NAVY); R(x, 8, fy + 33, w - 16, 1, DB); R(x, 8, fy + 45, w - 16, 1, DB);
    var t = TD.text('Dreamy chuume', 9, '#ffffff', null, true), sc = Math.min(1, (w - 34) / t.width);
    x.drawImage(t, Math.round(w / 2 - t.width * sc / 2), fy + 33, Math.round(t.width * sc), t.height);
    star(14, fy + 39.5, 3, '#ffe07a'); star(w - 14, fy + 39.5, 3, '#ffe07a');
    // 入り口（白い扉と金のふち）
    R(x, w / 2 - 15, fy + 47, 30, h - fy - 47, '#d8b25a'); R(x, w / 2 - 13, fy + 48, 12, h - fy - 48, '#ffffff'); R(x, w / 2 + 1, fy + 48, 12, h - fy - 48, '#ffffff');
    R(x, w / 2 - 11, fy + 50, 8, 8, DB); R(x, w / 2 + 3, fy + 50, 8, 8, DB);
    // 鉢（水色と白とピンクの花）
    [22, w - 30].forEach(function (gx) { R(x, gx - 2, h - 9, 14, 9, '#ffffff'); R(x, gx - 2, h - 9, 14, 2, DB2); T.ell(x, gx + 1, h - 11, 2.6, 2.4, DB2); T.ell(x, gx + 8, h - 11, 2.6, 2.4, '#ffb0cc'); T.ell(x, gx + 4.5, h - 14, 2.6, 2.4, '#ffffff'); });
    return TD.pix(w, h, function (xx) { xx.drawImage(c, 0, 0); }, { outline: '#24305c', threshold: 60 });
  }
  V.setTheme = function (th) { V.dreamyOn = th === 'dreamy'; V.shop = V.dreamyOn ? V.dreamy : V.lilly; };

  // ---- ビルの並び（片側ずつ、距離に沿って）----
  function blockAt(side, idx) {
    var arr = bldCache[side];
    return arr[Math.floor(hash(idx * 7 + (side === 'l' ? 3 : 11)) * arr.length)];
  }
  var rows = { l: [], r: [] };
  V.layout = function (totalDist) {
    ['l', 'r'].forEach(function (side) {
      var a = [], w = -400, i = 0;
      while (w < totalDist + 900) { var b = blockAt(side, i); a.push({ w: w, img: b }); w += b.height; i++; }
      rows[side] = a;
    });
  };

  // 横断歩道（タイトルの背景だけ）
  V.crosswalk = function (x, cy) { for (var sx = V.ROAD_L + 6; sx < V.ROAD_R - 6; sx += 10) R(x, sx, cy - 8, 6, 16, '#cfcad8'); };

  // 小節線。色は、障害物・たたく線・白い破線のどれとも重ならない緑
  V.BAR = '#6dffc0';
  V.barLine = function (x, cy) {
    var l = V.ROAD_L - 7, w = V.ROAD_R - V.ROAD_L + 14;
    R(x, l, cy - 3, w, 7, 'rgba(109,255,192,0.13)');
    R(x, l, cy - 2, w, 5, 'rgba(109,255,192,0.20)');
    R(x, l, cy - 1, w, 2, V.BAR);
    R(x, l, cy - 3, 5, 6, V.BAR); R(x, l + w - 5, cy - 3, 5, 6, V.BAR);   // 歩道の上の、光る留め具
  };
  V.eachBar = function (goal, dist, fn) {
    if (goal && goal.bars) goal.bars.forEach(function (bw) { var by = Math.round(V.DOGY - (bw - dist)); if (by > -8 && by < H + 8) fn(by); });
  };
  // 長押しの道の上にも、うすく続ける（小節の頭が道にかくれないように）
  V.barsOver = function (x, dist, goal) {
    V.eachBar(goal, dist, function (by) { R(x, V.ROAD_L, by - 1, V.ROAD_R - V.ROAD_L, 2, 'rgba(109,255,192,0.45)'); });
  };

  // dist: 進んだ距離。画面の y = DOGY - (w - dist) が、距離 w の場所
  V.drawCity = function (x, dist, t, goal) {
    // 道
    var off = ((dist % 64) + 64) % 64;
    for (var y = off - 64; y < H; y += 64) x.drawImage(roadTile, 0, Math.round(y));
    if (V.dreamyOn) {   // どりちゅみの曲：道がほんのり夜空の青に。小さな星がきらっと光る
      R(x, V.ROAD_L, 0, V.ROAD_R - V.ROAD_L, H, 'rgba(70,120,230,0.20)');
      for (var q = 0; q < 18; q++) {
        var qy = ((hash(q * 13 + 2) * 340 + dist) % 340) - 10, qx = Math.round(V.ROAD_L + 5 + hash(q * 7 + 9) * 92), tw = Math.sin(t * 3 + q * 1.7);
        qy = Math.round(qy);
        if (tw > 0) R(x, qx, qy, 1, 1, q % 3 ? '#bfe4ff' : '#ffe9a0');
        if (tw > 0.75) { R(x, qx - 1, qy, 3, 1, 'rgba(255,255,255,0.35)'); R(x, qx, qy - 1, 1, 3, 'rgba(255,255,255,0.35)'); }
      }
    }
    // 小節線：道と歩道を横切る、1本の光る線。まん中が、小節の頭にたたく線をちょうど通る
    V.eachBar(goal, dist, function (by) { V.barLine(x, by); });
    // タイトルの背景では、ときどき
    var cw0 = Math.floor((dist - 400) / 1200), cw1 = Math.ceil((dist + H) / 1200);
    for (var ci = cw0; !goal && ci <= cw1; ci++) {
      var cwW = ci * 1200 + 600, cy = Math.round(V.DOGY - (cwW - dist));
      if (cy < -20 || cy > H + 20 || ci < 0) continue;
      V.crosswalk(x, cy);
    }
    // スタートの線
    var sy = Math.round(V.DOGY - (0 - dist)) - 20;
    if (sy > -20 && sy < H + 20) {
      for (var k = 0; k < 13; k++) R(x, V.ROAD_L + k * 8, sy, 8, 4, k % 2 ? '#ffffff' : (V.dreamyOn ? '#5ab4e6' : '#ff4fa0'));
      var st = TD.text('START', 12, '#ffffff', V.dreamyOn ? '#2a5a9a' : '#a0105a', true);
      x.drawImage(st, Math.round(90 - st.width / 2), sy + 8);
    }
    // 歩道の小物（街灯・ちょうちん）
    var p0 = Math.floor((dist - 120) / 56), p1 = Math.ceil((dist + H + 60) / 56);
    for (var pi = p0; pi <= p1; pi++) {
      var pw = pi * 56, py = Math.round(V.DOGY - (pw - dist));
      if (py < -30 || py > H + 30) continue;
      var kind = Math.floor(hash(pi * 5 + 1) * 4);
      [0, 1].forEach(function (s) {
        var px = s ? 145 : 33, kk = (kind + s) % 4;
        if (kk === 0) { // 街灯
          x.fillStyle = 'rgba(255,220,150,0.14)'; x.beginPath(); x.arc(px + 1, py, 9, 0, Math.PI * 2); x.fill();
          R(x, px, py - 1, 3, 3, '#fff2c0');
        } else if (kk === 1) { // ちょうちん
          R(x, px - 1, py - 3, 5, 6, '#e2302c'); R(x, px, py - 2, 1, 4, '#ff8a70');
        } else if (kk === 2) { // 自販機
          R(x, s ? 143 : 31, py - 4, 6, 8, s ? '#e84a4a' : '#3a8ae8'); R(x, s ? 144 : 32, py - 3, 4, 3, '#dfe8ff');
        }
      });
    }
    // ビル（左右）
    ['l', 'r'].forEach(function (side) {
      var arr = rows[side];
      for (var i = 0; i < arr.length; i++) {
        var b = arr[i], bottom = Math.round(V.DOGY - (b.w - dist)), top = bottom - b.img.height;
        if (bottom < -10 || top > H + 10) continue;
        x.drawImage(b.img, side === 'l' ? 0 : W - b.img.width, top);
      }
    });
    // ゴールのビル
    if (goal) {
      var gb = Math.round(V.DOGY - (goal.w - dist));
      if (gb > -10 && gb - V.shop.height < H) {
        // ビルの奥は道が続かない
        R(x, V.ROAD_L - 8, gb - V.shop.height - 400, V.ROAD_R - V.ROAD_L + 16, V.shop.height + 400 - 40, '#1a1426');
        x.drawImage(V.shop, Math.round(90 - V.shop.width / 2), gb - V.shop.height);
      }
      goal.screenBottom = gb;
    }
  };
})();
