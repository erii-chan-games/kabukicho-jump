// game.js : ゲーム本体（タイトル・プレイ・ゴール・結果）
(function () {
  'use strict';
  var TD = window.TD, T = TD.T, V = TD.V, A = TD.A, S = TD.S, SONGS = window.SONGS;
  var G = (TD.G = {});
  var W = V.W, H = V.H;
  var SONG = SONGS.by.run, SPB = SONG.SPB;   // いま選んでいる曲
  var cv = document.getElementById('game'), ctx = cv.getContext('2d');
  cv.width = W; cv.height = H;
  ctx.imageSmoothingEnabled = false;

  // 難易度：かんたん・ちょいむず。中華版は同じ名前でも一段むずかしい（かんたん＝原曲のちょいむずくらい、ちょいむず＝おにむずくらい）
  var DIFF = {
    easy: { name: 'かんたん', speed: 165, cool: 0.075, good: 0.17 },
    normal: { name: 'ちょいむず', speed: 215, cool: 0.06, good: 0.15 }
  };
  var DIFF_C = {
    easy: { name: 'かんたん', speed: 215, cool: 0.06, good: 0.15 },
    normal: { name: 'ちょいむず', speed: 255, cool: 0.05, good: 0.125 }
  };
  // 曲ごとの走る子とゴール（リリロゼ／どりちゅみ）
  var TH = {
    lilly: { l: 'シャル', r: 'チャチャ', dogs: function () { return [T.shar, T.cha]; }, hero: 'えりい', shop: 'リリロゼ', pets: 'wan', line: '#ff86b4', glow: '255,134,180' },
    dreamy: { l: 'みるく', r: 'ましゅ', dogs: function () { return [T.milk, T.mash]; }, hero: 'はるな', shop: 'どりちゅみ', pets: 'pyon', line: '#6cc8f4', glow: '120,200,250' }
  };
  function theme() { return TH[SONG.theme] || TH.lilly; }
  function girls() { return SONG.theme === 'dreamy' ? { hero: S.haruna, c: S.castD } : { hero: S.erii, c: S.cast }; }
  G.names = function () { var t = theme(); return { l: t.l, r: t.r, shop: t.shop }; };
  G.song = function () { return SONG; };
  var AIR = 0.42;
  var EARLY = 0.15;   // 長押し：終わりより、これだけ早く離してもOK（短い長押しでは長さの半分まで）
  var $ = function (id) { return document.getElementById(id); };

  // ---- 画面の大きさ ----
  var scale = 1, offX = 0, offY = 0;
  function resize() {
    var iw = window.innerWidth, ih = window.innerHeight;
    scale = Math.min(iw / W, ih / H);
    var cw = Math.floor(W * scale), ch = Math.floor(H * scale);
    offX = Math.floor((iw - cw) / 2); offY = Math.floor((ih - ch) / 2);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    cv.style.left = offX + 'px'; cv.style.top = offY + 'px';
    document.documentElement.style.setProperty('--gw', cw + 'px');
    document.documentElement.style.setProperty('--gx', offX + 'px');
  }
  window.addEventListener('resize', resize);
  resize();

  // ---- 設定 ----
  function lsGet(k, d) { try { var v = window.localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  var userOffsetMs = parseInt(lsGet('erh_offset', '0'), 10) || 0;
  var swapped = lsGet('erh_swap', '0') === '1'; // シャルとチャチャの左右いれかえ
  var EDIT = /[?&]edit\b/.test(window.location.search) || /edit/.test(window.location.hash);
  G.EDIT = EDIT;

  // ---- 状態 ----
  var st = { mode: 'title' };
  G.state = st;

  function buildNotes(chart, startBeat, mirror) {
    var ns = (chart || []).map(function (c) {
      // c = [拍, レーン] または [拍, レーン, 離す拍]（長押し）。st: 0まだ 1たたいた 2いたい 3テストで飛ばした。h: 1乗っている最中 2乗りきった
      var hold = c[2] > c[0], n = { b: c[0], l: mirror ? 1 - c[1] : c[1], t: c[0] * SPB, e: (hold ? c[2] : c[0]) * SPB, hold: hold, h: 0, k: hold ? T.railKind(c[0], c[1], T.rails[SONG.theme].length) : T.obKind(c[0], c[1]), st: c[0] < startBeat - 0.01 ? 3 : 0, jt: 0 };
      n.grace = Math.min(EARLY, (n.e - n.t) / 2);
      return n;
    });
    ns.sort(function (a, b) { return a.t - b.t || a.l - b.l; });
    return ns;
  }

  G.start = function (diffKey, opt) {
    opt = opt || {};
    var D = (SONG.china ? DIFF_C : DIFF)[diffKey];
    var startBeat = opt.startBeat || 0;
    var chart = opt.chart || (window.CHARTS[SONG.id] && window.CHARTS[SONG.id][diffKey]) || [];
    var he = SONGS.holdError(SONG, diffKey, chart); if (he) { console.error(he); return he; }   // かんたんに長押しがあれば始めない
    st = G.state = {
      mode: 'play', diff: diffKey, D: D, test: !!opt.test, onDone: opt.onDone || null,
      swap: swapped && !opt.test,
      notes: buildNotes(chart, startBeat, swapped && !opt.test), startBeat: startBeat,
      passOff: (V.DOGY - V.HITY) / D.speed,
      cool: 0, good: 0, itai: 0, early: 0, late: 0, sumD: 0, nHit: 0, combo: 0, maxCombo: 0,
      dogs: [{ jt: -9, ht: -9, flash: -9 }, { jt: -9, ht: -9, flash: -9 }],
      fx: [], paused: false, finished: false
    };
    st.total = st.notes.reduce(function (a, n) { return a + (n.st === 0 ? (n.hold ? 2 : 1) : 0); }, 0);   // 長押しは、乗るときと降りるときで2つ
    press[0] = {}; press[1] = {};
    var live = st.notes.filter(function (n) { return n.st === 0; }), t0 = live.length ? live[0].t : 9, t1 = Math.max.apply(null, live.map(function (n) { return n.e; }).concat(0));
    st.tStop = Math.max(SONG.endBeat * SPB, t1 + 0.35);   // 最後の障害物が遅めでも、ゴールの前にたたける
    st.goal = { w: st.tStop * D.speed + 0.4 * D.speed + V.DOGY - 204 };
    st.goal.bars = SONG.measures.map(function (m) { return m.beat * SPB * D.speed + V.DOGY - V.HITY; });   // 小節線の場所
    V.layout(st.goal.w + 200);
    hide('title'); hide('select'); hide('result'); show('hud');
    // はじめの3秒だけ曲名を出す
    var tag = $('song-tag'); tag.classList.remove('go');
    $('tag-title').textContent = SONG.title; $('tag-sub').textContent = (SONG.china ? '中華版　' : '') + 'BPM' + SONG.BPM + '　' + D.name;
    void tag.offsetWidth; tag.classList.add('go');
    var off = startBeat > 0 ? startBeat * SPB - 2.2 : 0;
    A.unlock();
    // 曲の頭に障害物があるときは、道の上から見えてくるぶんだけ、音の前に間をとる
    A.play(off, t0 - off < 1.9 ? 2 - (t0 - off) : 0.12);
    st.t0Wall = performance.now();
  };

  function dist(now) {
    var sp = st.D.speed;
    if (now <= st.tStop) return now * sp;
    var u = Math.min(0.8, now - st.tStop);
    return st.tStop * sp + sp * (u - u * u / 1.6);
  }

  // ---- 入力 ----
  function tap(lane) {
    if (st.mode !== 'play' || st.paused) return;
    var now = A.songTime(userOffsetMs / 1000);
    if (now > st.tStop) return;
    var dog = st.dogs[lane];
    dog.jt = now; dog.flash = now;
    A.sfx('jump', lane);
    var best = null, bd = 9;
    for (var i = 0; i < st.notes.length; i++) {
      var n = st.notes[i];
      if (n.st !== 0 || n.l !== lane) continue;
      var d = now - n.t;
      if (d < -st.D.good) break;
      // いちばん古い（先に来た）障害物から判定する
      if (Math.abs(d) > st.D.good) continue;
      if (!best) { bd = Math.abs(d); best = n; if (bd <= 0.09) break; continue; }
      // 同じ手の連打で1つとばしたとき、次の障害物にぴったりなら次のほうで判定する（ずれが続かないように）
      if (Math.abs(d) < 0.045) { bd = Math.abs(d); best = n; }
      break;
    }
    if (best) {
      best.st = 1; best.jt = now;
      var dd = now - best.t;
      st.sumD += dd; st.nHit++;
      if (bd <= st.D.cool) { st.cool++; pop(lane, 'COOL!', now); A.sfx('cool', lane); }
      else {
        st.good++; if (dd < 0) st.early++; else st.late++;
        pop(lane, 'GOOD', now, dd < 0 ? 'early' : 'late'); A.sfx('good', lane);
      }
      st.combo++; if (st.combo > st.maxCombo) st.maxCombo = st.combo;
      if (best.hold) best.h = 1;
    }
  }
  // 長押し：いま押している指やキー（レーンごと）。free = 押しているかどうかを問わない（中断のあとなど）
  var press = [{}, {}];
  function riding(lane) { return st.notes ? st.notes.filter(function (n) { return n.l === lane && n.h === 1; }) : []; }
  function down(lane, id) { press[lane][id] = 1; tap(lane); }
  function up(id) {
    [0, 1].forEach(function (lane) {
      if (!press[lane][id]) return;
      delete press[lane][id];
      if (Object.keys(press[lane]).length || st.mode !== 'play' || st.paused) return;
      release(lane);
    });
  }
  function release(lane) {
    var now = A.songTime(userOffsetMs / 1000);
    riding(lane).forEach(function (n) { if (n.free) return; if (now >= n.e - n.grace) rideEnd(n, now); else crash(n, now); });
  }
  function rideEnd(n, now) {   // 乗りきった：出口はいつもCOOL
    n.h = 2; st.cool++; st.combo++; if (st.combo > st.maxCombo) st.maxCombo = st.combo;
    pop(n.l, 'COOL!', now); A.sfx('cool', n.l);
  }
  function crash(n, now) {   // ぶつかった・早く離しすぎた：1回だけITAI!で、もう押さなくてよい
    n.st = 2; n.h = 0; n.jt = now;
    st.itai++; st.combo = 0; st.dogs[n.l].ht = now;
    pop(n.l, 'ITAI!', now); A.sfx('itai', n.l);
  }
  // 画面が止まった・指を取り上げられたときは、離したことにしない（乗っている分は最後まで乗れる）
  function letFree() { [0, 1].forEach(function (l) { press[l] = {}; riding(l).forEach(function (n) { n.free = true; }); }); }
  function pop(lane, txt, now, sub) { st.fx.push({ kind: 'txt', lane: lane, txt: txt, t: now, sub: sub }); }

  var KEYL = { KeyF: 1, KeyD: 1, KeyA: 1, KeyS: 1, ArrowLeft: 1, KeyZ: 1 };
  var KEYR = { KeyJ: 1, KeyK: 1, KeyL: 1, Semicolon: 1, ArrowRight: 1, Slash: 1 };
  window.addEventListener('keydown', function (e) {
    if (st.mode === 'edit') return;
    if (e.repeat) return;
    if (st.mode === 'play') {
      if (st.paused) { resume(); e.preventDefault(); return; }
      if (KEYL[e.code]) { down(0, e.code); e.preventDefault(); }
      else if (KEYR[e.code]) { down(1, e.code); e.preventDefault(); }
      else if (e.code === 'Escape') quit();
    }
  });
  window.addEventListener('keyup', function (e) { up(e.code); });
  document.addEventListener('pointerdown', function (e) {
    // 盤面の外（横の余白）をたたいてもOK
    if (st.mode !== 'play' || e.target.closest('button')) return;
    e.preventDefault();
    if (st.paused) { resume(); return; }
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}   // 外で離しても分かるように
    down(e.clientX < window.innerWidth / 2 ? 0 : 1, 'p' + e.pointerId);
  }, { passive: false });
  document.addEventListener('pointerup', function (e) { up('p' + e.pointerId); });
  document.addEventListener('pointercancel', function (e) {
    var id = 'p' + e.pointerId; [0, 1].forEach(function (l) { if (press[l][id]) { delete press[l][id]; riding(l).forEach(function (n) { n.free = true; }); } });
  });
  window.addEventListener('blur', letFree);
  // スマホで長押ししても、拡大・文字の選択・メニューが出ないように
  document.addEventListener('touchstart', function (e) { if (st.mode === 'play' && !e.target.closest('button') && e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', function (e) { if (st.mode === 'play') e.preventDefault(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && st.mode === 'play' && !st.paused) pause();
  });
  function pause() { letFree(); st.paused = true; A.suspend(true); show('pause'); }
  function resume() { st.paused = false; A.suspend(false); hide('pause'); }
  function quit() {
    A.stop(); hide('pause'); hide('hud');
    st.paused = false;
    var cb = st.onDone; st.mode = 'title';
    if (cb) cb(null); else G.select();
  }
  G.quit = quit;
  G._step = function () { step(); }; G._tap = tap; G._down = down; G._up = up;   // テスト用

  // ---- 1コマ ----
  function step() {
    if (st.mode !== 'play' && st.mode !== 'goal') return;
    var now = A.songTime(userOffsetMs / 1000);
    st.now = now;
    var D = st.D;
    // 見のがし → いたい！
    var lateBy = Math.max(D.good, st.passOff) + 0.01;
    for (var i = 0; i < st.notes.length; i++) {
      var n = st.notes[i];
      if (n.t > now + D.good) break;
      if (n.h === 1 && now >= n.e) rideEnd(n, now);   // 押したまま最後まで来た。このあと押し続けていてもよい
      if (n.st === 0 && now > n.t + lateBy) crash(n, now);
    }
    if (st.mode === 'play' && now > st.tStop + 0.2) {
      st.mode = 'goal'; st.gt0 = now;
      hide('hud');
    }
    if (st.mode === 'goal') {
      var g = now - st.gt0;
      if (!st.barked && g > 1.1) { st.barked = true; A.sfx('bark'); }
      if (!st.finished && g > 3.0) { st.finished = true; showResult(); }
    }
  }

  // ---- 描く ----
  var textCache = {};
  function txt(s, size, col, ol) { return TD.text(s, size, col, ol, true); }
  function drawGirl(img, cx, feetY) { ctx.drawImage(img, Math.round(cx - img.width / 2), Math.round(feetY - img.height + 2)); }

  function render(tWall) {
    ctx.fillStyle = '#0a0920'; ctx.fillRect(0, 0, W, H);
    if (st.mode === 'title' || st.mode === 'edit' || !st.D) { drawAttract(tWall); return; }
    var now = st.now == null ? 0 : st.now, D = st.D;
    var d = dist(now);
    V.drawCity(ctx, d, now, st.goal);
    var beat = now / SPB;

    // ゴールの女の子たち
    var gb = st.goal.screenBottom;
    var g = st.mode === 'goal' ? now - st.gt0 : -1;
    if (gb > 0 && gb < H + 80) {
      var tb = Math.floor(now * 2.5) % 2;
      var hugging = g > 1.0;
      var GL = girls(), hero = GL.hero;
      drawGirl(tb ? GL.c.c3.wave : GL.c.c3.idle, 112, gb - 6);
      drawGirl(GL.c.c1[hugging ? 'cheer' : (tb ? 'wave' : 'idle')], 46, gb + 2);
      drawGirl(GL.c.c2[hugging ? 'cheer' : (tb ? 'idle' : 'wave')], 134, gb + 2);
      drawGirl(hugging ? hero.hug : (Math.floor(now * 3) % 2 ? hero.wave : hero.idle), 90, gb + 6);
    }

    // たたく線
    var th = theme(), pets = th.dogs();
    if (st.mode === 'play') {
      for (var x = V.ROAD_L + 4; x < V.ROAD_R - 4; x += 6) T.rect(ctx, x, V.HITY, 3, 1, th.line);
      V.LANE_X.forEach(function (lx, li) {
        var dg = st.dogs[li];
        var fl = Math.max(0, 1 - (now - dg.flash) / 0.18);
        if (riding(li).length) fl = Math.max(fl, 0.75);
        if (fl > 0) { ctx.fillStyle = 'rgba(' + th.glow + ',' + (0.22 * fl) + ')'; ctx.fillRect(lx - 26, 0, 52, H); }
        var pulse = (beat % 1) < 0.15 ? 1 : 0;
        ctx.strokeStyle = pulse ? '#ffe07a' : th.line; ctx.lineWidth = 1;
        ctx.strokeRect(lx - 22.5, V.HITY - 10.5, 45, 21);
      });
    }

    // 長押しの道（障害物より下に描く）
    var under = [false, false];
    st.notes.forEach(function (n) {
      if (!n.hold || n.st === 3) return;
      var y0 = V.HITY - (n.t - now) * D.speed, y1 = V.HITY - (n.e - now) * D.speed, rail = T.rails[SONG.theme][n.k], lx = V.LANE_X[n.l];
      if (n.st === 2) {
        var u = (now - n.jt) / 0.75, j0 = V.HITY - (n.t - n.jt) * D.speed, j1 = V.HITY - (n.e - n.jt) * D.speed;
        if (u < 1 && u >= 0) T.flyRail(ctx, rail, lx, j0, j1, n.l ? 1 : -1, u);
        return;
      }
      if (y0 < -20 || y1 > H + 20) return;
      T.drawRail(ctx, rail, lx, y0, y1, n.h === 1, now);
      if (n.st === 1 && y0 > V.DOGY - 4 && y1 < V.DOGY + 2) under[n.l] = true;   // いま足もとに道がある
    });
    V.barsOver(ctx, d, st.goal);
    // 障害物
    for (var i = 0; i < st.notes.length; i++) {
      var n = st.notes[i];
      if (n.st === 3 || n.hold) continue;
      var y = V.HITY - (n.t - now) * D.speed;
      if (y < -40) break;
      if (y > H + 40) continue;
      var img = T.ob[n.k], lx = V.LANE_X[n.l];
      if (n.st === 2) { // ぶつかって飛んでいく
        var u = now - n.jt;
        if (u > 0.7) continue;
        var dir = n.l ? 1 : -1;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - u / 0.7);
        ctx.translate(Math.round(lx + dir * u * 90), Math.round(V.DOGY - 12 - u * 60 + u * u * 120));
        ctx.rotate(dir * u * 6);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        ctx.restore();
        continue;
      }
      ctx.drawImage(img, Math.round(lx - img.width / 2), Math.round(y - img.height / 2));
    }

    // 犬
    var gp = Math.max(0, Math.min(1, (g - 0.2) / 0.8));
    [0, 1].forEach(function (li) {
      var set = pets[li ^ (st.swap ? 1 : 0)], dg = st.dogs[li];
      var x0 = V.LANE_X[li], y0 = V.DOGY;
      if (st.mode === 'goal' && g > 0) { x0 = x0 + ((li ? 104 : 76) - x0) * gp; y0 = V.DOGY + (gb + 18 - V.DOGY) * gp; }
      var ua = now - dg.jt, air = (st.mode === 'play' && ua >= 0 && ua < AIR) ? Math.sin(Math.PI * ua / AIR) : 0;
      if (st.mode === 'goal' && g > 1.0) air = Math.abs(Math.sin((g - 1) * 7)) * 0.4;
      // 長押しの道の上では、少し高い所をトコトコ走る。道が切れたら、ぴょんと降りる
      if (st.mode === 'play' && under[li]) { dg.ride = now; air = Math.max(air, 0.42); }
      else if (dg.ride > 0 && now - dg.ride < 0.22 && now >= dg.ride && air < 0.3) air = Math.max(air, 0.42 + 0.3 * Math.sin(Math.PI * (now - dg.ride) / 0.22) - 0.42 * (now - dg.ride) / 0.22);
      var hurt = st.mode === 'play' && now - dg.ht < 0.45 && now >= dg.ht;
      // かげ
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(x0, y0 + set.h / 2 - 3, 7 - air * 2, 3, 0, 0, Math.PI * 2); ctx.fill();
      var fr;
      if (hurt) fr = set.hurt;
      else if (air > 0.05 && !(under[li] && air <= 0.42)) fr = set.jump;
      else fr = set.run[((Math.floor(beat * (st.mode === 'goal' && gp >= 1 ? 1 : 2) * 2) % 4) + 4) % 4];
      var sc = 1 + air * 0.38;
      var shake = hurt ? Math.round(Math.sin(now * 60) * 2) : 0;
      var w = Math.round(fr.width * sc), h = Math.round(fr.height * sc);
      ctx.drawImage(fr, Math.round(x0 - w / 2 + shake), Math.round(y0 - h / 2 - air * 12), w, h);
      if (hurt) {
        for (var s = 0; s < 3; s++) {
          var an = now * 8 + s * 2.1;
          ctx.drawImage(T.star, Math.round(x0 + Math.cos(an) * 10 - 3), Math.round(y0 - 18 + Math.sin(an) * 3 - 3));
        }
      }
    });

    // ハートが出る
    if (st.mode === 'goal' && g > 1.0) {
      for (var hk = 0; hk < 5; hk++) {
        var hu = ((g - 1) * 0.8 + hk * 0.2) % 1;
        var hx = 90 + Math.sin(hk * 2.3 + g * 2) * 22, hy = gb - 20 - hu * 50;
        ctx.globalAlpha = 1 - hu;
        T.ell(ctx, hx - 2, hy, 2.4, 2.4, '#ff4fa0'); T.ell(ctx, hx + 2, hy, 2.4, 2.4, '#ff4fa0'); T.poly(ctx, [hx - 4.4, hy + 0.6, hx + 4.4, hy + 0.6, hx, hy + 5], '#ff4fa0');
        ctx.globalAlpha = 1;
      }
    }

    // 判定の文字
    st.fx = st.fx.filter(function (f) { return now - f.t < 0.6 && now >= f.t - 0.05; });
    st.fx.forEach(function (f) {
      var u = Math.max(0, now - f.t);
      var im = f.txt === 'COOL!' ? txt('COOL!', 13, '#ffe07a', '#a0105a') : f.txt === 'GOOD' ? txt('GOOD', 12, '#8dffb0', '#145a2a') : txt('ITAI!', 13, '#ff5a5a', '#4a0a0a');
      var big = u < 0.06 ? 1.3 : 1;
      var iw = Math.round(im.width * big), ih = Math.round(im.height * big);
      ctx.globalAlpha = Math.min(1, (0.6 - u) / 0.2);
      var ty = Math.round(V.DOGY - 42 - u * 24 - ih / 2);
      ctx.drawImage(im, Math.round(V.LANE_X[f.lane] - iw / 2), ty, iw, ih);
      if (f.sub) {
        var si = f.sub === 'early' ? txt('early', 8, '#8ad0ff', '#0e1838') : txt('late', 8, '#ffb07a', '#4a1a08');
        ctx.drawImage(si, Math.round(V.LANE_X[f.lane] - si.width / 2), ty + ih - 2);
      }
      ctx.globalAlpha = 1;
    });

    if (st.mode === 'play') drawHud(now);
  }

  function drawHud(now) {
    // 進みぐあい
    var p = Math.max(0, Math.min(1, now / st.tStop));
    T.rect(ctx, 44, 8, 92, 4, '#1a1030'); T.rect(ctx, 45, 9, Math.round(90 * p), 2, theme().line);
    T.ell(ctx, 45 + 90 * p, 10, 3, 3, '#ffffff');
    T.rect(ctx, 136, 4, 8, 10, '#c81e3c'); T.rect(ctx, 138, 6, 4, 3, '#ffe9b0'); T.rect(ctx, 139, 10, 2, 4, '#3a1a24');
    // コンボ
    if (st.combo >= 3) {
      var c = txt(String(st.combo), 18, '#ffffff', '#a0105a'), cl = txt('COMBO', 8, '#ffc2d6', '#3a1030');
      ctx.globalAlpha = 0.9;
      ctx.drawImage(c, Math.round(90 - c.width / 2), 96);
      ctx.drawImage(cl, Math.round(90 - cl.width / 2), 96 + c.height - 2);
      ctx.globalAlpha = 1;
    }
    if (st.test) { var tt = txt('テストプレイ', 8, '#ffe07a', '#2a0b3d'); ctx.drawImage(tt, 46, 16); }
    // 最初だけ操作のヒント
    var firstT = st.notes.length ? st.notes.filter(function (n) { return n.st !== 3; })[0] : null;
    if (firstT && now < firstT.t - 0.4 && now > st.startBeat * SPB - 3) {
      var tn = theme(), hl = txt('← ' + (st.swap ? tn.r : tn.l), 9, '#ffffff', '#2a0b3d'), hr = txt((st.swap ? tn.l : tn.r) + ' →', 9, '#ffffff', '#2a0b3d');
      ctx.drawImage(hl, Math.round(V.LANE_X[0] - hl.width / 2), V.HITY + 14);
      ctx.drawImage(hr, Math.round(V.LANE_X[1] - hr.width / 2), V.HITY + 14);
    }
  }

  // タイトル中の背景（ゆっくり走る）
  var attractT0 = performance.now();
  function drawAttract(tWall) {
    if (!V.ready) return;
    var t = Math.max(0, (tWall - attractT0) / 1000);
    V.drawCity(ctx, t * 60 + 300, t, null);
    var beat = t * 2;
    [0, 1].forEach(function (li) {
      var set = theme().dogs()[li ^ (swapped ? 1 : 0)], fr = set.run[Math.floor(beat * 2) % 4];
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(V.LANE_X[li], V.DOGY + set.h / 2 - 3, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(fr, Math.round(V.LANE_X[li] - fr.width / 2), Math.round(V.DOGY - fr.height / 2));
    });
  }

  function loop(tw) {
    requestAnimationFrame(loop);
    step();
    render(tw);
  }

  // ---- 画面（DOM） ----
  function show(id) { var e = $(id); if (e) e.classList.remove('hide'); }
  function hide(id) { var e = $(id); if (e) e.classList.add('hide'); }
  G.show = show; G.hide = hide;

  // ベストは曲ごと（1曲目は今までの記録をそのまま使う）
  // rev = 譜面を差しかえた回数（差しかえた譜面だけ、ベストが新しくなる）
  // 2 = 12/27に作り直した譜面のベスト（前の譜面の記録とまぜない）
  // リリロゼ・ランの中華版かんたんは、前のちょいむずと同じ譜面なので、その記録を引きつぐ
  function bestKey(d, song) { song = song || SONG; if (song.id === 'run_c' && d === 'easy' && !(window.CHARTS.run_c.rev || {}).easy) return 'erh_best_normal'; var rv = (window.CHARTS[song.id] || {}).rev; return (song.id === 'run' ? 'erh_best_' + d : 'erh_best2_' + song.id + '_' + d) + (rv && rv[d] ? '_v' + rv[d] : ''); }
  function refreshTitle() {
    var any = Object.keys(window.CHARTS).some(function (k) { return ['easy', 'normal'].some(function (d) { return (window.CHARTS[k][d] || []).some(function (n) { return n[2] > n[0]; }); }); });
    $('how-hold').classList.toggle('hide', !any);   // 長押しのある譜面が入ったら、遊び方にも出す
    $('offset-val').textContent = (userOffsetMs > 0 ? '+' : '') + userOffsetMs + 'ms';
    $('swap').textContent = swapped ? 'チャチャ：左　シャル：右　⇄' : 'シャル：左　チャチャ：右　⇄';
    $('how-l').textContent = swapped ? 'チャチャ' : 'シャル';
    $('how-r').textContent = swapped ? 'シャル' : 'チャチャ';
  }
  G.title = function () {
    st = G.state = { mode: 'title' };
    stopListen(); hide('select'); hide('result'); hide('hud'); hide('pause');
    show('title');
    refreshTitle();
  };

  // ---- 曲をえらぶ画面 ----
  function mmss(sec) { return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
  // むずかしさの目安（1秒あたりの数と、いちばん忙しい2秒から）
  G.level = function (song, d) {
    var c = window.CHARTS[song.id] && window.CHARTS[song.id][d]; if (!c || c.length < 2) return 0;
    var lv = window.CHARTS[song.id].level; if (lv && lv[d] != null) return lv[d];   // 譜面を書いた人が決めたレベル
    var pk = 0, j = 0, w = 2 / song.SPB;
    for (var i = 0; i < c.length; i++) { while (c[i][0] - c[j][0] > w) j++; pk = Math.max(pk, (i - j + 1) / 2); }
    // 同じ手の速い連打（0.22秒より短い）が多いほど、少し上げる
    var last = [-9, -9], jk = 0, holds = 0;   // 長押しは、乗るときと降りるときで2つ
    c.forEach(function (n) { if (n[2] > n[0]) holds++; if ((n[0] - last[n[1]]) * song.SPB < 0.22) jk++; last[n[1]] = n[0]; });
    return Math.max(1, Math.round(0.8 * (c.length + holds) / ((c[c.length - 1][0] - c[0][0]) * song.SPB) + 0.4 * pk + 4 * jk / c.length));
  };
  var rowsEl = {};
  function buildList() {
    var box = $('list'), g = '';
    SONGS.list.forEach(function (s) {
      if (s.group !== g) { g = s.group; var h = document.createElement('div'); h.className = 'grp'; h.textContent = g; box.appendChild(h); }
      var b = document.createElement('button'); b.type = 'button'; b.className = 'row1' + (s.theme === 'dreamy' ? ' dr' : '');
      var t = document.createElement('span'); t.className = 't'; t.textContent = s.title;
      var m = document.createElement('span'); m.className = 'm'; m.textContent = 'BPM' + s.BPM;
      if (s.chinaSong) { var c = document.createElement('i'); c.textContent = '中華'; m.appendChild(c); }
      var k = document.createElement('span'); k.className = 'k';
      b.appendChild(t); b.appendChild(k); b.appendChild(m);
      b.addEventListener('click', function () { A.unlock(); A.sfx('select'); if (s !== (SONG.origin || SONG)) G.setSong(s.id); });
      box.appendChild(b); rowsEl[s.id] = { b: b, k: k };
    });
  }
  function best(d, song) { return parseFloat(lsGet(bestKey(d, song), '0')) || 0; }
  function refreshSelect() {
    var base = SONG.origin || SONG;
    SONGS.list.forEach(function (s) {
      var r = rowsEl[s.id], m = 0, all = [['easy', s], ['normal', s]];
      if (s.chinaSong) all.push(['easy', s.chinaSong], ['normal', s.chinaSong]);
      all.forEach(function (p) { if (best(p[0], p[1])) m++; });
      r.b.classList.toggle('on', s === base);
      r.k.textContent = m ? '★'.repeat(m) : '';   // 走りきった譜面の数
    });
    $('now-title').textContent = SONG.title;
    $('now-sub').textContent = 'BPM' + SONG.BPM + '・' + mmss(SONG.sec) + (SONG.from ? '・「' + SONG.from + '」の曲' : '') + (SONG.theme === 'dreamy' ? '・みるくとましゅが走る' : '');
    $('ver').classList.toggle('hide', !base.chinaSong);
    $('ver-o').classList.toggle('on', !SONG.china); $('ver-c').classList.toggle('on', !!SONG.china);
    var he = SONGS.holdError(SONG, 'easy', (window.CHARTS[SONG.id] || {}).easy);
    $('ver-note').textContent = he || (SONG.china ? '中華版は、かんたんでも原曲のちょいむずくらいです' + (SONG.audio ? '（曲は同じで、譜面だけ別）' : '') : '');
    ['easy', 'normal'].forEach(function (d) {
      var b = best(d);
      $('lv-' + d).textContent = 'Lv.' + G.level(SONG, d);
      $('best-' + d).textContent = b ? 'ベスト ' + b.toFixed(1) + '%' : '';
    });
    var ok = A.ready(SONG.id);
    $('btn-easy').disabled = $('btn-normal').disabled = $('btn-edit').disabled = $('listen').disabled = !ok;
    if (he) $('btn-easy').disabled = true;
    $('loading').classList.toggle('off', ok);
    $('listen').textContent = listening ? '■ 止める' : '♪ 試聴';
  }
  // 曲をえらぶ → その場で音を作る（作りおわるまでボタンは押せない）
  G.setSong = function (id) {
    stopListen(); A.stop();
    SONG = SONGS.by[id] || SONGS.by.run; SPB = SONG.SPB;
    lsSet('erh_song', SONG.id);
    V.setTheme(SONG.theme); A.pets = theme().pets;
    if (TD.E && TD.E.setSong) TD.E.setSong(SONG);
    var bar = $('load-bar'), want = SONG; bar.style.width = '0%'; $('load-text').textContent = '曲を準備中…';
    var p = A.prepare(SONG, function (q) { bar.style.width = Math.round(q * 100) + '%'; });
    refreshSelect();
    return p.then(function (ok) { if (ok && SONG === want) { bar.style.width = '100%'; refreshSelect(); } return ok; })
      .catch(function (e) { if (SONG === want) $('load-text').textContent = '音の準備に失敗しました'; console.error(e); });
  };
  G.select = function () {
    st = G.state = { mode: 'title' };
    hide('title'); hide('result'); hide('hud'); hide('pause');
    show('select'); refreshSelect();
    var r = rowsEl[(SONG.origin || SONG).id].b, L = $('list');
    if (r.offsetTop < L.scrollTop || r.offsetTop + r.offsetHeight > L.scrollTop + L.clientHeight) L.scrollTop = r.offsetTop - L.clientHeight / 2 + r.offsetHeight / 2;
  };
  // 試聴：サビ（なければBのところ）から12秒
  var listening = 0;
  function stopListen() { if (!listening) return; clearTimeout(listening); listening = 0; A.fade(0.2); }
  function listen() {
    A.unlock();
    if (listening) { stopListen(); refreshSelect(); return; }
    if (!A.ready(SONG.id)) return;
    var m = SONG.measures.filter(function (q) { return /サビ|ドロップ|メタル|^C/.test(q.label); })[0] || SONG.measures.filter(function (q) { return /^B|^A/.test(q.label); }).pop() || SONG.measures[0];
    A.play(m.beat * SPB, 0.05);
    listening = setTimeout(function () { A.fade(1); listening = 0; refreshSelect(); }, 12000);
    refreshSelect();
  }

  function score() { return st.total ? Math.round((st.cool + st.good * 0.5) / st.total * 1000) / 10 : 0; }
  function showResult() {
    st.mode = 'result';
    var sc = score();
    $('r-cool').textContent = st.cool; $('r-good').textContent = st.good; $('r-itai').textContent = st.itai;
    $('r-early').textContent = st.early; $('r-late').textContent = st.late;
    // ずれ調整のおすすめ（たたいた全部の平均のずれから）
    var adv = $('r-advice'), applyBtn = $('r-apply');
    applyBtn.classList.add('hide'); st.recOffset = null;
    if (st.nHit >= 10) {
      var mean = st.sumD / st.nHit * 1000; // ms。＋なら遅め
      var rec = Math.max(-200, Math.min(200, userOffsetMs + Math.round(mean / 10) * 10));
      var cur = (userOffsetMs > 0 ? '+' : '') + userOffsetMs + 'ms', recS = (rec > 0 ? '+' : '') + rec + 'ms';
      if (Math.abs(mean) < 15 || rec === userOffsetMs) adv.textContent = 'タイミングはばっちり。ずれ調整は今のまま（' + cur + '）でOK';
      else {
        adv.textContent = 'たたくのが平均 ' + Math.abs(Math.round(mean)) + 'ms ' + (mean > 0 ? '遅め（late）' : '早め（early）') + '。ずれ調整を ' + cur + ' → ' + recS + ' にするのがおすすめ';
        st.recOffset = rec; applyBtn.textContent = recS + ' にする'; applyBtn.classList.remove('hide');
      }
    } else adv.textContent = '';
    $('r-combo').textContent = st.maxCombo; $('r-score').textContent = sc.toFixed(1) + '%';
    $('r-diff').textContent = SONG.title + (SONG.china ? '（中華版）' : '') + '　' + st.D.name + (st.test ? '（テストプレイ）' : '');
    var cm, tn = theme(), HN = tn.hero + 'ちゃん';
    if (st.total && st.cool === st.total) cm = 'ぜんぶCOOL！ ' + HN + 'も大よろこび！';
    else if (st.total && st.itai === 0) cm = 'ノーミス！ 一回もぶつからなかった！';
    else if (sc >= 85) cm = 'いい走り！ ' + tn.l + 'も' + tn.r + 'もごきげん';
    else if (sc >= 60) cm = 'ゴール！ ' + HN + 'が待ってたよ';
    else cm = 'ちょっとぶつかりすぎたかも… もう一回！';
    $('r-comment').textContent = cm;
    var bestEl = $('r-best');
    bestEl.textContent = '';
    if (!st.test) {
      var prev = parseFloat(lsGet(bestKey(st.diff), '0')) || 0;
      if (sc > prev) { lsSet(bestKey(st.diff), sc.toFixed(1) + '%'); if (prev > 0) bestEl.textContent = 'ベスト更新！'; }
    }
    $('again').textContent = st.test ? 'もう一回テスト' : 'もういちど';
    $('to-title').textContent = st.test ? 'エディットにもどる' : '曲をえらぶ';
    show('result');
  }

  // ---- ボタン ----
  function startDiff(d) {
    if (!A.ready(SONG.id)) return;
    stopListen();
    A.sfx('select');
    G.start(d);
  }
  $('btn-easy').addEventListener('click', function () { A.unlock(); startDiff('easy'); });
  $('btn-normal').addEventListener('click', function () { A.unlock(); startDiff('normal'); });
  $('again').addEventListener('click', function () {
    A.unlock();
    var s = st;
    if (s.test) G.start(s.diff, { test: true, chart: s.testChart, startBeat: s.startBeat, onDone: s.onDone });
    else G.start(s.diff);
    if (s.test) st.testChart = s.testChart;
  });
  $('to-title').addEventListener('click', function () {
    var cb = st.onDone; hide('result');
    A.fade(0.3);
    if (cb) { st.mode = 'title'; cb(score()); } else G.select();
  });
  $('quit').addEventListener('click', function (e) { e.stopPropagation(); quit(); });
  $('mute').addEventListener('click', function (e) {
    e.stopPropagation();
    A.setMute(!A.muted()); $('mute').textContent = A.muted() ? '🔇' : '🔊';
  });
  $('mute').textContent = A.muted() ? '🔇' : '🔊';
  $('off-minus').addEventListener('click', function () { userOffsetMs = Math.max(-200, userOffsetMs - 10); lsSet('erh_offset', userOffsetMs); refreshTitle(); });
  $('r-apply').addEventListener('click', function () {
    if (st.recOffset == null) return;
    userOffsetMs = st.recOffset; lsSet('erh_offset', userOffsetMs);
    $('r-advice').textContent = 'ずれ調整を ' + (userOffsetMs > 0 ? '+' : '') + userOffsetMs + 'ms にしました';
    $('r-apply').classList.add('hide');
  });
  $('swap').addEventListener('click', function () { swapped = !swapped; lsSet('erh_swap', swapped ? '1' : '0'); A.unlock(); A.sfx('bark'); refreshTitle(); });
  $('off-plus').addEventListener('click', function () { userOffsetMs = Math.min(200, userOffsetMs + 10); lsSet('erh_offset', userOffsetMs); refreshTitle(); });
  $('go-select').addEventListener('click', function () { A.unlock(); A.sfx('select'); G.select(); });
  $('sel-back').addEventListener('click', function () { A.unlock(); G.title(); });
  $('listen').addEventListener('click', listen);
  $('ver-o').addEventListener('click', function () { if (SONG.china) { A.unlock(); A.sfx('select'); G.setSong(SONG.base); } });
  $('ver-c').addEventListener('click', function () { if (SONG.chinaSong) { A.unlock(); A.sfx('select'); G.setSong(SONG.chinaSong.id); } });
  if (EDIT) {
    show('btn-edit');
    $('btn-edit').addEventListener('click', function () { A.unlock(); stopListen(); TD.E.open(); });
  }

  // エディットからのテストプレイ
  G.testPlay = function (diff, chart, startBeat, onDone) {
    var he = G.start(diff, { test: true, chart: chart, startBeat: startBeat, onDone: onDone });
    if (he) return he;
    st.testChart = chart;
  };
  G.userOffset = function () { return userOffsetMs / 1000; };
  G.setMode = function (m) { st = G.state = { mode: m }; };

  // ---- はじめ ----
  function boot() {
    S.build && (S.erii = S.girlSprites({ style: 'twin', hair: '#1c1416', ribbon: '#4f9a3c', ribbon2: '#2f6a24' }));
    S.cast = {
      c1: S.girlSprites({ style: 'bob', hair: '#1f1a1e', acc: 'clip', tie: 'bow' }),
      c2: S.girlSprites({ style: 'long', hair: '#211b20', acc: 'rose', tie: 'tie' }),
      c3: S.girlSprites({ style: 'short', hair: '#f3dfa6', hair2: '#4a3a30', tie: 'velvet', eye2: '#8a5a3a' })
    };
    // どりちゅみのゴールの女の子たち（まんなかがはるなちゃん）
    S.haruna = S.girlSprites({ dreamy: 1, style: 'wavy', hair: '#4a2e24', hair2: '#7e5442', acc: 'bluebow' });
    S.castD = {
      c1: S.girlSprites({ dreamy: 1, style: 'bob', hair: '#e6c8a8', acc: 'frill' }),
      c2: S.girlSprites({ dreamy: 1, style: 'twin', hair: '#2a2228', ribbon: '#a6d8f0', ribbon2: '#5aa2d2' }),
      c3: S.girlSprites({ dreamy: 1, style: 'long', hair: '#6a4430', acc: 'bluebow' })
    };
    S.buildLate();
    T.build();
    V.buildCity();
    V.layout(20000);
    V.ready = true;
    buildList();
    G.setSong(lsGet('erh_song', 'run'));   // 前に選んだ曲から
    G.title();
    requestAnimationFrame(loop);
  }
  if (document.fonts && document.fonts.load) {
    Promise.race([document.fonts.load('16px "DotGothic16"'), new Promise(function (r) { setTimeout(r, 1500); })]).then(boot, boot);
  } else boot();
})();
