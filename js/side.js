// sprites.js : キャラクターとアイテムのドット絵
(function () {
  'use strict';
  var TD = window.TD;
  var S = (TD.S = {});
  var PI = Math.PI;

  function ell(x, cx, cy, rx, ry, col, rot) {
    x.fillStyle = col;
    x.beginPath();
    x.ellipse(cx, cy, Math.max(rx, 0.1), Math.max(ry, 0.1), rot || 0, 0, PI * 2);
    x.fill();
  }
  function rect(x, a, b, w, h, col) { x.fillStyle = col; x.fillRect(a, b, w, h); }
  function poly(x, pts, col) {
    x.fillStyle = col; x.beginPath(); x.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
    x.closePath(); x.fill();
  }

  // ---------------- シャル（マルチーズ・白） ----------------
  var SHAR_PAL = ['#ffffff', '#ece6ee', '#d9d0dc', '#f4ebdc', '#1b1418', '#ff86b4', '#ffc2d6', '#e0507e'];
  // pose: {legs:[bx1,bx2,fx1,fx2] 足のずれ, bob, ear, tail, kind}
  function drawShar(x, p) {
    var bob = p.bob || 0, ear = p.ear || 0;
    var by = 20 + bob;
    // しっぽ（ふさふさ）
    ell(x, 7, by - 8 + (p.tail || 0), 5, 3.5, '#ece6ee', -0.6);
    ell(x, 6, by - 10 + (p.tail || 0), 3, 2.5, '#ffffff', -0.6);
    // 足
    var L = p.legs || [0, 0, 0, 0];
    var lift = p.lift || [0, 0, 0, 0];
    var lx = [11, 14, 23, 26];
    for (var i = 0; i < 4; i++) {
      var col = (i === 0 || i === 2) ? '#d9d0dc' : '#ffffff';
      rect(x, lx[i] + L[i], by + 2 - lift[i], 3, 8 - (p.kind === 'sit' && i < 2 ? 3 : 0), col);
    }
    // 胴体
    ell(x, 18, by, 11, 7, '#ffffff');
    ell(x, 18, by + 4, 11, 3.5, '#ece6ee');
    ell(x, 17, by - 2, 8, 4, '#ffffff');
    // 頭
    var hx = 28, hy = 12 + bob;
    if (p.kind === 'sit') { hy -= 2; }
    ell(x, hx, hy, 8, 7.5, '#ffffff');
    ell(x, hx + 5, hy + 2.5, 4, 3, '#ffffff'); // 鼻先
    // 長い耳
    ell(x, hx - 4, hy + 4, 3.6, 7.5, '#f4ebdc', 0.15 + ear);
    ell(x, hx - 4.5, hy + 3, 2.4, 6, '#ffffff', 0.15 + ear);
    // 目・鼻
    rect(x, hx + 1, hy - 2, 2, 3, '#1b1418');
    rect(x, hx + 1, hy - 2, 1, 1, '#ffffff');
    rect(x, hx + 7, hy + 1, 2, 2, '#1b1418');
    if (p.happy) { rect(x, hx + 4, hy + 4, 2, 1, '#e0507e'); }
    rect(x, hx, hy + 2, 2, 1, '#ffc2d6');
    // ピンクのリボン
    poly(x, [hx - 4, hy - 9, hx - 1, hy - 7, hx - 4, hy - 5], '#ff86b4');
    poly(x, [hx + 2, hy - 10, hx - 1, hy - 7, hx + 2, hy - 4], '#ff86b4');
    rect(x, hx - 2, hy - 8, 2, 2, '#e0507e');
  }

  function dogFrames(drawFn, w, h, pal, outline) {
    var out = { run: [], jump: null, fall: null, sit: [], happy: null, w: w, h: h };
    var N = 6;
    for (var f = 0; f < N; f++) {
      var a = (f / N) * PI * 2;
      var s = Math.sin(a), c = Math.cos(a);
      out.run.push(TD.pix(w, h, function (x) {
        drawFn(x, {
          legs: [Math.round(-s * 2.5), Math.round(s * 2.5), Math.round(s * 2.5), Math.round(-s * 2.5)],
          lift: [Math.max(0, Math.round(c * 2)), Math.max(0, Math.round(-c * 2)), Math.max(0, Math.round(-c * 2)), Math.max(0, Math.round(c * 2))],
          bob: Math.round(-Math.abs(s) * 1.2),
          ear: s * 0.35, tail: Math.round(c)
        });
      }, { palette: pal, outline: outline }));
    }
    out.jump = TD.pix(w, h, function (x) {
      drawFn(x, { legs: [-3, -2, 3, 4], lift: [1, 2, 3, 2], bob: -1, ear: -0.5, tail: -1 });
    }, { palette: pal, outline: outline });
    out.fall = TD.pix(w, h, function (x) {
      drawFn(x, { legs: [-2, -1, 2, 3], lift: [0, 1, 0, 1], bob: 0, ear: 0.45, tail: 1 });
    }, { palette: pal, outline: outline });
    for (var k = 0; k < 2; k++) {
      out.sit.push(TD.pix(w, h, function (x) {
        drawFn(x, { kind: 'sit', legs: [1, 2, 0, 0], lift: [0, 0, 0, 0], bob: 0, ear: 0, tail: k ? -2 : 1, happy: true });
      }, { palette: pal, outline: outline }));
    }
    out.happy = TD.pix(w, h, function (x) {
      drawFn(x, { legs: [-1, 1, 1, -1], lift: [0, 0, 0, 0], bob: -1, ear: -0.3, tail: -2, happy: true });
    }, { palette: pal, outline: outline });
    out.hurt = TD.pix(w, h, function (x) {
      drawFn(x, { legs: [2, 3, -2, -1], lift: [0, 0, 0, 0], bob: 1, ear: 0.6, tail: 2 });
    }, { palette: pal, outline: outline });
    return out;
  }

  // ---------------- チャチャ（タイニープードル・赤茶） ----------------
  var CHA_PAL = ['#b8622f', '#d4854f', '#e9a56e', '#8a4019', '#5e2a10', '#1b1418', '#ffffff', '#2bb3a8', '#1f7f78', '#ffc2d6'];
  function drawChacha(x, p) {
    var bob = p.bob || 0;
    var by = 17 + bob;
    // しっぽ（ぽんぽん）
    ell(x, 5, by - 7 + (p.tail || 0), 3, 3, '#b8622f');
    ell(x, 4.5, by - 8 + (p.tail || 0), 1.6, 1.6, '#d4854f');
    var L = p.legs || [0, 0, 0, 0];
    var lift = p.lift || [0, 0, 0, 0];
    var lx = [9, 12, 19, 22];
    for (var i = 0; i < 4; i++) {
      var col = (i === 0 || i === 2) ? '#8a4019' : '#b8622f';
      var hh = 7 - (p.kind === 'sit' && i < 2 ? 3 : 0);
      rect(x, lx[i] + L[i], by + 2 - lift[i], 3, hh, col);
      ell(x, lx[i] + L[i] + 1.5, by + 2 - lift[i] + hh - 1, 2, 1.6, col);
    }
    // 胴体（もこもこ）
    ell(x, 15, by, 9, 6, '#b8622f');
    ell(x, 10, by - 1, 4.5, 4.5, '#b8622f');
    ell(x, 20, by - 1, 5, 5, '#b8622f');
    ell(x, 14, by - 3, 4, 2.5, '#d4854f');
    // くるくるの毛の影
    var dots = [[9, by + 2], [13, by + 3], [17, by + 2], [11, by - 3], [19, by + 3], [16, by - 1]];
    for (var d = 0; d < dots.length; d++) rect(x, dots[d][0], dots[d][1], 1, 1, '#8a4019');
    // 頭
    var hx = 24, hy = 10 + bob;
    if (p.kind === 'sit') hy -= 2;
    ell(x, hx, hy, 6.5, 6, '#b8622f');
    ell(x, hx - 2, hy - 6, 3, 2.6, '#b8622f');
    ell(x, hx + 2, hy - 6.5, 3, 2.6, '#d4854f');
    ell(x, hx + 4.5, hy - 4.5, 2.2, 2, '#b8622f');
    ell(x, hx + 5, hy + 2, 3.2, 2.6, '#d4854f'); // マズル
    // 耳（もこもこ）
    ell(x, hx - 4, hy + 2, 2.8, 3, '#8a4019');
    ell(x, hx - 4, hy + 5.5, 2.6, 2.6, '#8a4019');
    // 目・鼻
    rect(x, hx + 1, hy - 1, 2, 2, '#1b1418');
    rect(x, hx + 1, hy - 1, 1, 1, '#ffffff');
    rect(x, hx + 7, hy + 1, 2, 2, '#1b1418');
    if (p.happy) rect(x, hx + 4, hy + 4, 2, 1, '#5e2a10');
    rect(x, hx + 1, hy + 2, 1, 1, '#ffc2d6');
    // 青緑の蝶ネクタイ
    poly(x, [hx - 3, hy + 6, hx, hy + 8, hx - 3, hy + 10], '#2bb3a8');
    poly(x, [hx + 3, hy + 6, hx, hy + 8, hx + 3, hy + 10], '#2bb3a8');
    rect(x, hx - 1, hy + 7, 2, 2, '#1f7f78');
  }

  // ---------------- ティーカップのプードル（ブランデーの入れ物） ----------------
  var ITEM_PAL = ['#ffffff', '#ece6ee', '#cfc6d2', '#f2c14e', '#e39a1e', '#ffd98a', '#f08a24', '#1b1418', '#ff9fc0', '#c98a1a', '#fff0a8', '#ff6a9a'];
  function drawItem(x, f, gold) {
    var pink = gold === 'pink'; if (pink) gold = false;
    var CUP = gold ? '#f2c14e' : pink ? '#ff9fc0' : '#ffffff', CUP2 = gold ? '#e39a1e' : pink ? '#ff6a9a' : '#ece6ee', SAU = gold ? '#c98a1a' : pink ? '#ff6a9a' : '#cfc6d2';
    var RIM = gold ? '#fff0a8' : '#f2c14e', HEART = gold || pink ? '#ff6a9a' : '#f08a24', DOG = gold ? '#ffd98a' : pink ? '#ffc0d8' : '#ffffff';
    // ソーサー
    ell(x, 8, 18, 7.5, 1.6, SAU);
    // カップ
    x.fillStyle = CUP;
    x.beginPath();
    x.moveTo(1.5, 10); x.lineTo(14.5, 10);
    x.quadraticCurveTo(14.5, 17.5, 8, 17.5);
    x.quadraticCurveTo(1.5, 17.5, 1.5, 10);
    x.fill();
    rect(x, 1, 9, 14, 2, RIM); // 金のふち
    // とって
    x.strokeStyle = CUP; x.lineWidth = 1.6;
    x.beginPath(); x.arc(15, 13, 2, -PI / 2, PI / 2); x.stroke();
    // ハート（ブランデー）
    ell(x, 6.6, 13, 2, 2, HEART); ell(x, 9.4, 13, 2, 2, HEART);
    poly(x, [4.6, 13.5, 11.4, 13.5, 8, 17], HEART);
    rect(x, 6, 12, 1, 1, '#ffd98a');
    // プードルの頭
    ell(x, 8, 6.5, 3.6, 3.4, DOG);
    ell(x, 4.3, 7.5, 1.9, 2.3, CUP2);
    ell(x, 11.7, 7.5, 1.9, 2.3, CUP2);
    rect(x, 6, 6, 1, 1, '#1b1418'); rect(x, 9, 6, 1, 1, '#1b1418');
    rect(x, 7, 8, 2, 1, '#1b1418');
    // 王冠
    poly(x, [5, 3.4, 5, 0.5, 6.5, 2, 8, 0, 9.5, 2, 11, 0.5, 11, 3.4], '#f2c14e');
    if (f) rect(x, 8, 1, 1, 1, '#ff9fc0');
    if (gold) { rect(x, 3, 12, 1, 1, '#fff0a8'); rect(x, 2, 14, 1, 1, '#fff0a8'); }
  }

  // ---------------- 障害物 ----------------
  function drawCone(x) {
    poly(x, [6, 0, 9, 0, 13, 15, 2, 15], '#ff7a1a');
    rect(x, 4, 5, 7, 2, '#ffffff');
    rect(x, 3, 10, 9, 2, '#ffffff');
    rect(x, 0, 15, 15, 3, '#e05a10');
  }
  function drawBags(x) {
    ell(x, 7, 13, 7, 6, '#4a4f63');
    ell(x, 17, 14, 6, 5, '#3c4052');
    ell(x, 12, 7, 6, 5.5, '#565c74');
    rect(x, 11, 1, 2, 3, '#565c74');
    rect(x, 10, 1, 4, 1, '#3c4052');
    rect(x, 5, 10, 2, 1, '#7a809a'); rect(x, 13, 5, 2, 1, '#7a809a');
  }
  function drawBike(x) {
    x.strokeStyle = '#2a2a33'; x.lineWidth = 2;
    x.beginPath(); x.arc(5, 14, 4.5, 0, PI * 2); x.stroke();
    x.beginPath(); x.arc(21, 14, 4.5, 0, PI * 2); x.stroke();
    x.strokeStyle = '#d23c3c'; x.lineWidth = 1.6;
    x.beginPath(); x.moveTo(5, 14); x.lineTo(11, 7); x.lineTo(19, 7); x.lineTo(21, 14);
    x.moveTo(11, 7); x.lineTo(13, 14); x.lineTo(19, 7); x.stroke();
    rect(x, 9, 4, 5, 2, '#2a2a33');
    rect(x, 18, 3, 2, 4, '#2a2a33'); rect(x, 17, 3, 4, 1, '#2a2a33');
    ell(x, 22, 6, 3, 2, '#b9c0cc');
  }

  // ---------------- 女の子（正面） ----------------
  // 共通の制服（赤茶チェック・オリーブの縁・白襟）
  var DREAMY = false;   // どりちゅみの制服（水色と白のストライプ）で描くか
  function plaid(x, ox, oy, w, h) {
    if (DREAMY) { rect(x, ox, oy, w, h, '#a6d8f0'); for (var q = 0; q < w; q += 4) rect(x, ox + q, oy, 2, h, '#ffffff'); return; }
    rect(x, ox, oy, w, h, '#a8343a');
    for (var i = 0; i < w; i += 4) rect(x, ox + i, oy, 1, h, '#6e2626');
    for (var j = 0; j < h; j += 4) rect(x, ox, oy + j, w, 1, '#6e2626');
    for (var k = 2; k < w; k += 8) rect(x, ox + k, oy, 1, h, '#b9784a');
    for (var m = 2; m < h; m += 8) rect(x, ox, oy + m, w, 1, '#b9784a');
  }
  function clipPoly(x, pts, fn) {
    x.save(); x.beginPath(); x.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
    x.closePath(); x.clip(); fn(); x.restore();
  }
  var SKIN = '#f8dccc', SKIN2 = '#eebfac';
  // girl: {hair, hair2, style:'twin'|'bob'|'braid'|'long', ribbon, acc, tie:'bow'|'tie', pose:'idle'|'wave'|'hug'|'cheer', blink, legs}
  function drawGirl(x, g) {
    var cx = 18;
    var pose = g.pose || 'idle', D = DREAMY = !!g.dreamy, EDGE = D ? '#ffffff' : '#6f7a2a';
    if (g.style === 'wavy') {   // ゆるふわのロング
      [-1, 1].forEach(function (sd) { for (var wk = 0; wk <= 9; wk++) { var wt = wk / 9; ell(x, cx + sd * (11 + wt * 2.5 + Math.sin(wt * 7) * 1.3), 18 + wt * 27, 4.2 - wt * 1.2, 3.4, g.hair); } ell(x, cx + sd * 12.5, 46, 2.4, 2, g.hair2); });
      rect(x, 8, 18, 20, 20, g.hair);
    }
    // 後ろ髪・ツインテール
    if (g.style === 'twin') {
      ell(x, 3.5, 33, 3.6, 13, g.hair, 0.22);
      ell(x, 32.5, 33, 3.6, 13, g.hair, -0.22);
      ell(x, 4.5, 44, 2.6, 6, g.hair, 0.1);
      ell(x, 31.5, 44, 2.6, 6, g.hair, -0.1);
    }
    if (g.style === 'long') {
      x.fillStyle = g.hair;
      x.beginPath(); x.moveTo(6, 16); x.lineTo(30, 16); x.lineTo(32, 46); x.quadraticCurveTo(18, 50, 4, 46); x.closePath(); x.fill();
    }
    if (g.style === 'braid') {
      ell(x, cx, 30, 11, 10, g.hair);
    }
    ell(x, cx, 21, 13.5, 13.5, g.hair);
    // 脚・靴下・ローファー
    var lg = g.legs || 0;
    rect(x, 13, 56, 4, 4, SKIN); rect(x, 20, 56, 4, 4, SKIN);
    rect(x, 13, 60, 4, 6, '#ffffff'); rect(x, 20, 60, 4, 6, '#ffffff');
    ell(x, 14.5, 67.5, 3.2, 2, '#241a1c'); ell(x, 22.5, 67.5, 3.2, 2, '#241a1c');
    // スカート
    var sk = [10, 44, 26, 44, 31 + lg, 57, 5 - lg, 57];
    clipPoly(x, sk, function () { plaid(x, 4, 44, 30, 14); });
    rect(x, 5 - lg, 56, 27 + lg * 2, 1, EDGE);
    if (D) { poly(x, [14, 45, 22, 45, 24, 55, 12, 55], '#ffffff'); rect(x, 7, 50, 5, 1, '#5aa2d2'); rect(x, 24, 50, 5, 1, '#5aa2d2'); }   // 白いエプロンとフリル
    // 胴（ブレザー）
    clipPoly(x, [11, 33, 25, 33, 26, 45, 10, 45], function () { plaid(x, 9, 32, 18, 14); });
    if (D) { rect(x, 16, 37, 4, 6, '#82c2e6'); rect(x, 16, 38, 4, 1, '#ffffff'); rect(x, 16, 41, 4, 1, '#ffffff'); }
    else { rect(x, 17, 37, 1, 1, '#f2c14e'); rect(x, 17, 41, 1, 1, '#f2c14e'); }
    // 袖と腕
    function sleeve(sx, sy, rot) {
      x.save(); x.translate(sx, sy); x.rotate(rot);
      clipPoly(x, [-3.5, -2, 3.5, -2, 4, 9, -4, 9], function () { plaid(x, -5, -3, 10, 13); });
      if (D) { rect(x, -4, 3, 8, 6, SKIN); ell(x, 0, 0.5, 4.6, 3.6, '#ffffff'); }   // 白いパフスリーブ
      rect(x, -4, 8, 8, 1, EDGE);
      ell(x, 0, 11, 2.2, 2.2, SKIN);
      x.restore();
    }
    if (pose === 'wave') {
      sleeve(9, 36, 0.35);
      sleeve(28, 34, -2.4);
    } else if (pose === 'cheer') {
      sleeve(8, 34, 2.5);
      sleeve(28, 34, -2.5);
    } else if (pose === 'hug') {
      sleeve(9, 35, -0.45);
      sleeve(27, 35, 0.45);
    } else if (pose === 'peace') {
      sleeve(9, 36, 0.3);
      sleeve(27, 35, -2.7);
    } else {
      sleeve(10, 36, -0.75);
      sleeve(26, 36, 0.75);
    }
    // 白い襟
    poly(x, [13, 31, 18, 36, 18, 33], '#ffffff');
    poly(x, [23, 31, 18, 36, 18, 33], '#ffffff');
    // リボン・ネクタイ
    if (D) {
      poly(x, [13.5, 32, 18, 34.5, 13.5, 37], '#5aa2d2'); poly(x, [22.5, 32, 18, 34.5, 22.5, 37], '#5aa2d2'); ell(x, 18, 34.5, 1.5, 1.5, '#ffffff');
    } else if (g.tie === 'velvet') {
      poly(x, [13, 32, 18, 34.5, 13, 37], '#8a1426');
      poly(x, [23, 32, 18, 34.5, 23, 37], '#8a1426');
      rect(x, 16, 35, 2, 5, '#8a1426'); rect(x, 19, 35, 2, 4, '#8a1426');
      rect(x, 17, 33.5, 2, 2, '#ffffff');
    } else if (g.tie === 'tie') {
      poly(x, [17, 34, 19, 34, 19.5, 40, 18, 41.5, 16.5, 40], '#d62a33');
    } else {
      poly(x, [14, 32.5, 18, 34.5, 14, 36.5], '#e0242c');
      poly(x, [22, 32.5, 18, 34.5, 22, 36.5], '#e0242c');
      rect(x, 17, 33.5, 2, 2, '#a8141c');
    }
    // 首・顔
    rect(x, 16, 29, 4, 3, SKIN2);
    ell(x, cx, 20, 10.5, 10.5, SKIN);
    // 前髪
    if (g.style === 'bob' || g.style === 'twin' || g.style === 'long' || g.style === 'short') {
      x.fillStyle = g.hair;
      x.beginPath();
      x.moveTo(6.5, 23); x.quadraticCurveTo(6, 8, 18, 8.5); x.quadraticCurveTo(30, 8, 29.5, 23);
      x.lineTo(28, 23); x.lineTo(27, 16); x.lineTo(9, 16); x.lineTo(8, 23);
      x.closePath(); x.fill();
      // 横の毛
      rect(x, 6, 16, 3, g.style === 'bob' ? 14 : 12, g.hair);
      rect(x, 27, 16, 3, g.style === 'bob' ? 14 : 12, g.hair);
      if (g.style === 'bob') { rect(x, 5, 22, 3, 9, g.hair); rect(x, 28, 22, 3, 9, g.hair); }
      if (g.style === 'short') {
        rect(x, 5, 20, 3, 8, g.hair); rect(x, 28, 20, 3, 8, g.hair);
        rect(x, 12, 8, 12, 1, g.hair2); rect(x, 15, 9, 6, 1, g.hair2);
      }
    }
    if (g.style === 'wavy') {   // うすく下ろした前髪
      x.fillStyle = g.hair; x.beginPath();
      x.moveTo(6.5, 24); x.quadraticCurveTo(6, 8, 18, 8.5); x.quadraticCurveTo(30, 8, 29.5, 24);
      x.lineTo(28, 24); x.lineTo(27, 14); x.lineTo(9, 14); x.lineTo(8, 24); x.closePath(); x.fill();
      [10, 13, 16.5, 20, 23].forEach(function (fx, fi) { poly(x, [fx, 13, fx + 2.6, 13, fx + 1.6, 16.5 + fi % 2], g.hair); });
      rect(x, 6, 16, 3, 15, g.hair); rect(x, 27, 16, 3, 15, g.hair);
      rect(x, 12, 9, 5, 1, g.hair2); rect(x, 19, 9, 4, 1, g.hair2);
    }
    if (g.style === 'braid') {
      // 金髪の編み込み（前髪は横流し）
      x.fillStyle = g.hair;
      x.beginPath();
      x.moveTo(7, 22); x.quadraticCurveTo(6, 8, 18, 8); x.quadraticCurveTo(30, 8, 29, 22);
      x.lineTo(27.5, 22); x.lineTo(26, 15); x.lineTo(14, 13.5); x.lineTo(9, 18); x.lineTo(8.5, 22);
      x.closePath(); x.fill();
      for (var b = 0; b < 6; b++) rect(x, 9 + b * 3.4, 9 + (b % 2), 2, 1, g.hair2);
      rect(x, 6, 16, 3, 12, g.hair); rect(x, 27, 16, 3, 12, g.hair);
    }
    // 目
    if (g.blink) {
      rect(x, 11, 21, 4, 1, '#3a2420'); rect(x, 21, 21, 4, 1, '#3a2420');
    } else {
      rect(x, 11, 18, 4, 5, '#3a2420'); rect(x, 21, 18, 4, 5, '#3a2420');
      rect(x, 11, 18, 2, 2, '#ffffff'); rect(x, 21, 18, 2, 2, '#ffffff');
      rect(x, 13, 22, 2, 1, g.eye2 || '#7a4a3a'); rect(x, 23, 22, 2, 1, g.eye2 || '#7a4a3a');
    }
    rect(x, 10, 24, 3, 1, '#ff9fb0'); rect(x, 23, 24, 3, 1, '#ff9fb0');
    if (pose === 'hug' || pose === 'cheer' || g.smile) { rect(x, 16, 25, 4, 1, '#c8404c'); rect(x, 17, 26, 2, 1, '#c8404c'); }
    else rect(x, 17, 25, 2, 1, '#c8404c');
    // 髪飾り
    if (g.ribbon) {
      poly(x, [0, 16, 3, 18.5, 0, 21], g.ribbon); poly(x, [6, 16, 3, 18.5, 6, 21], g.ribbon);
      poly(x, [30, 16, 33, 18.5, 30, 21], g.ribbon); poly(x, [36, 16, 33, 18.5, 36, 21], g.ribbon);
      rect(x, 2, 18, 2, 2, g.ribbon2 || g.ribbon); rect(x, 32, 18, 2, 2, g.ribbon2 || g.ribbon);
      rect(x, 2, 20, 1, 4, g.ribbon); rect(x, 33, 20, 1, 4, g.ribbon);
    }
    if (g.acc === 'bluebow') { poly(x, [24, 5, 28, 8, 24, 11], '#a6d8f0'); poly(x, [33, 6, 28, 8, 32, 12], '#a6d8f0'); rect(x, 27, 7, 2, 2, '#5aa2d2'); }
    if (g.acc === 'frill') { for (var fl = 0; fl < 6; fl++) ell(x, 9.5 + fl * 3.4, 8.5 - Math.sin((fl + 0.5) / 6 * PI) * 2.5, 2, 1.8, '#ffffff'); }
    if (g.acc === 'clip') {
      ell(x, 28, 13, 2.4, 2, '#ffffff'); rect(x, 27, 12, 2, 2, '#e0242c');
    }
    if (g.acc === 'rose') {
      ell(x, 28.5, 11.5, 2.6, 2.4, '#c8242c'); rect(x, 28, 11, 1, 1, '#ff6a7a'); rect(x, 26, 13, 2, 1, '#3f7a34');
    }
    if (g.acc === 'headband') {
      x.strokeStyle = '#c8242c'; x.lineWidth = 2;
      x.beginPath(); x.arc(cx, 20, 12, PI * 1.12, PI * 1.88); x.stroke();
    }
    if (g.acc === 'bigbow') {
      poly(x, [11, 5, 18, 8, 11, 11], '#f4e7c4'); poly(x, [25, 5, 18, 8, 25, 11], '#f4e7c4');
      rect(x, 17, 7, 2, 2, '#d9c690');
    }
  }

  var GIRL_PAL_BASE = ['#a8343a', '#6e2626', '#b9784a', '#6f7a2a', '#ffffff', '#241a1c', SKIN, SKIN2, '#e0242c', '#a8141c', '#d62a33',
    '#3a2420', '#7a4a3a', '#ff9fb0', '#c8404c', '#f2c14e', '#f4e7c4', '#d9c690', '#c8242c', '#ff6a7a', '#3f7a34', '#8a1426'];
  var DREAMY_PAL = ['#a6d8f0', '#ffffff', '#82c2e6', '#5aa2d2', '#241a1c', SKIN, SKIN2, '#3a2420', '#7a4a3a', '#ff9fb0', '#c8404c'];

  function girlSprites(g) {
    var pal = (g.dreamy ? DREAMY_PAL : GIRL_PAL_BASE).concat([g.hair, g.hair2 || g.hair, g.ribbon || g.hair, g.ribbon2 || g.hair, g.eye2 || '#7a4a3a']);
    var res = {};
    ['idle', 'wave', 'hug', 'cheer', 'peace'].forEach(function (p) {
      res[p] = TD.pix(36, 71, function (x) { drawGirl(x, Object.assign({}, g, { pose: p })); }, { palette: pal, outline: g.dreamy ? '#2a3050' : '#2a1a1e' });
    });
    res.blink = TD.pix(36, 71, function (x) { drawGirl(x, Object.assign({}, g, { pose: 'idle', blink: true })); }, { palette: pal, outline: '#2a1a1e' });
    return res;
  }

  S.build = function () {
    S.shar = dogFrames(drawShar, 38, 30, SHAR_PAL, '#6d5a66');
    S.chacha = dogFrames(drawChacha, 32, 26, CHA_PAL, '#3d1a08');
    S.item = [0, 1].map(function (f) {
      return TD.pix(17, 20, function (x) { drawItem(x, f); }, { palette: ITEM_PAL, outline: '#6a4a2a' });
    });
    S.gold = [0, 1].map(function (f) {
      return TD.pix(17, 20, function (x) { drawItem(x, f, true); }, { palette: ITEM_PAL, outline: '#7a4a00' });
    });
    S.pink = [0, 1].map(function (f) {
      return TD.pix(17, 20, function (x) { drawItem(x, f, 'pink'); }, { palette: ITEM_PAL.concat(['#ffc0d8']), outline: '#7a1a3a' });
    });
    S.cone = TD.pix(15, 18, drawCone, { outline: '#4a1a00' });
    S.bags = TD.pix(24, 20, drawBags, { outline: '#1a1c26' });
    S.bike = TD.pix(27, 20, drawBike, { outline: null, threshold: 90 });
    S.erii = girlSprites({ style: 'twin', hair: '#1c1416', ribbon: '#4f9a3c', ribbon2: '#2f6a24' });
    S.cast = {};
    S.cast.c1 = girlSprites({ style: 'bob', hair: '#1f1a1e', acc: 'clip', tie: 'bow' });
    S.cast.c2 = girlSprites({ style: 'long', hair: '#211b20', acc: 'rose', tie: 'tie' });
    S.cast.c3 = girlSprites({ style: 'short', hair: '#f3dfa6', hair2: '#4a3a30', tie: 'velvet', eye2: '#8a5a3a' });
  };
  function drawLillySign(x) {
    // ふちのスカラップ
    var Lx = 4, Ty = 5, Rx = 44, By = 44;
    x.fillStyle = '#c81e3c';
    for (var i = Lx; i <= Rx; i += 4) { x.beginPath(); x.arc(i, Ty, 2.6, 0, PI * 2); x.arc(i, By, 2.6, 0, PI * 2); x.fill(); }
    for (var j = Ty; j <= By; j += 4) { x.beginPath(); x.arc(Lx, j, 2.6, 0, PI * 2); x.arc(Rx, j, 2.6, 0, PI * 2); x.fill(); }
    rect(x, Lx, Ty, Rx - Lx, By - Ty, '#ffffff');
    // チェック
    x.save(); x.beginPath(); x.rect(Lx + 3, Ty + 3, Rx - Lx - 6, By - Ty - 6); x.clip();
    rect(x, 0, 0, 50, 50, '#8a5a4a');
    for (var a = 0; a < 50; a += 10) { rect(x, a, 0, 5, 50, '#a8283c'); rect(x, 0, a, 50, 5, '#a8283c'); }
    for (var b2 = 3; b2 < 50; b2 += 10) { rect(x, b2, 0, 1, 50, '#5a1a24'); rect(x, 0, b2, 50, 1, '#5a1a24'); }
    x.restore();
    // ★★★
    function star(cx, cy, r) {
      x.fillStyle = '#ffffff'; x.beginPath();
      for (var k = 0; k < 10; k++) { var rr = k % 2 ? r * 0.45 : r; var an = -PI / 2 + k * PI / 5; x.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); }
      x.closePath(); x.fill();
    }
    star(15, 13, 2.6); star(24, 11.5, 3.4); star(33, 13, 2.6);
    // 文字
    x.fillStyle = '#ffffff'; x.font = 'bold 9px ' + TD.FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('Lilly＊', 24, 22); x.fillText('Rose', 24, 31);
    // ハート
    function heart(cx, cy) { ell(x, cx - 1.2, cy, 1.4, 1.4, '#ffffff'); ell(x, cx + 1.2, cy, 1.4, 1.4, '#ffffff'); poly(x, [cx - 2.6, cy + 0.4, cx + 2.6, cy + 0.4, cx, cy + 3], '#ffffff'); }
    heart(9, 36); heart(39, 36);
    // リボン
    ell(x, 15, 44, 9, 5.5, '#c81e3c', -0.2); ell(x, 33, 44, 9, 5.5, '#c81e3c', 0.2);
    ell(x, 15, 44, 5, 2.5, '#8a0f24', -0.2); ell(x, 33, 44, 5, 2.5, '#8a0f24', 0.2);
    poly(x, [21, 46, 25, 46, 18, 57, 13, 55], '#c81e3c'); poly(x, [23, 46, 27, 46, 35, 55, 30, 57], '#c81e3c');
    ell(x, 24, 44.5, 3.4, 3.4, '#e02c4c');
    // バラ
    function rose(cx, cy, r) { ell(x, cx, cy, r + 1, r + 1, '#ffffff'); ell(x, cx, cy, r, r, '#d8243c'); ell(x, cx - 0.5, cy - 0.5, r * 0.45, r * 0.45, '#ff6a7a'); }
    rose(4, 6, 4); rose(43, 4, 4.5); rose(46, 12, 3); rose(4, 46, 3.2); rose(45, 46, 3.6);
    // ユリ
    function lily(cx, cy) { for (var q = 0; q < 5; q++) { var an = q * PI * 2 / 5; ell(x, cx + Math.cos(an) * 2.2, cy + Math.sin(an) * 2.2, 1.6, 1, '#ffffff', an); } rect(x, cx, cy, 1, 1, '#f2c14e'); }
    lily(10, 2); lily(38, 12); lily(2, 40);
  }

  S.buildLate = function () {
    S.lillySign = TD.pix(50, 58, drawLillySign, { outline: '#3a0a14', threshold: 100, palette: ['#c81e3c', '#ffffff', '#8a5a4a', '#a8283c', '#5a1a24', '#8a0f24', '#e02c4c', '#d8243c', '#ff6a7a', '#f2c14e'] });
  };
  S.drawGirl = drawGirl;
  S.girlSprites = girlSprites;
})();
