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
    V.lilly = makeLilly();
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

  // dist: 進んだ距離。画面の y = DOGY - (w - dist) が、距離 w の場所
  V.drawCity = function (x, dist, t, goal) {
    // 道
    var off = ((dist % 64) + 64) % 64;
    for (var y = off - 64; y < H; y += 64) x.drawImage(roadTile, 0, Math.round(y));
    // 横断歩道（ときどき）
    var cw0 = Math.floor((dist - 400) / 1200), cw1 = Math.ceil((dist + H) / 1200);
    for (var ci = cw0; ci <= cw1; ci++) {
      var cwW = ci * 1200 + 600, cy = Math.round(V.DOGY - (cwW - dist));
      if (cy < -20 || cy > H + 20 || ci < 0) continue;
      for (var sx = V.ROAD_L + 6; sx < V.ROAD_R - 6; sx += 10) R(x, sx, cy, 6, 16, '#cfcad8');
    }
    // スタートの線
    var sy = Math.round(V.DOGY - (0 - dist)) - 20;
    if (sy > -20 && sy < H + 20) {
      for (var k = 0; k < 13; k++) R(x, V.ROAD_L + k * 8, sy, 8, 4, k % 2 ? '#ffffff' : '#ff4fa0');
      var st = TD.text('START', 12, '#ffffff', '#a0105a', true);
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
      if (gb > -10 && gb - V.lilly.height < H) {
        // ビルの奥は道が続かない
        R(x, V.ROAD_L - 8, gb - V.lilly.height - 400, V.ROAD_R - V.ROAD_L + 16, V.lilly.height + 400 - 40, '#1a1426');
        x.drawImage(V.lilly, Math.round(90 - V.lilly.width / 2), gb - V.lilly.height);
      }
      goal.screenBottom = gb;
    }
  };
})();
