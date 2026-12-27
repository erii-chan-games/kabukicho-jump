// editor.js : 譜面エディット（URLに ?edit をつけたときだけタイトルにボタンが出ます）
(function () {
  'use strict';
  var TD = window.TD, T = TD.T, A = TD.A, G = TD.G, SONGS = window.SONGS, SONG = G.song();
  var E = (TD.E = {});
  var SPB = SONG.SPB, M = SONG.measures;
  var root = document.getElementById('editor');
  // 下書きは曲ごと（1曲目は今までの下書きをそのまま使う）
  function draftKey() { return 'erh_draft_v1' + (SONG.id === 'run' ? '' : '_' + SONG.id); }
  E.setSong = function (s) { SONG = s; SPB = s.SPB; M = s.measures; ed.undo = []; ed.view = 0; };
  var DNAME = { easy: 'かんたん', normal: 'ちょいむず' };

  var ed = {
    diff: 'easy', snap: 0.5, ppb: 56, view: 0, playing: false, rec: false,
    charts: null, undo: [], built: false, lastBeat: 0
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function official() { var c = (window.CHARTS && window.CHARTS[SONG.id]) || { easy: [], normal: [] }; return clone({ easy: c.easy, normal: c.normal }); }
  function load() {
    try { var s = window.localStorage.getItem(draftKey()); if (s) { var o = JSON.parse(s); if (o && o.easy && o.normal) return o; } } catch (e) {}
    return official();
  }
  function save() { try { window.localStorage.setItem(draftKey(), JSON.stringify(ed.charts)); } catch (e) {} updInfo(); }
  function pushUndo() { ed.undo.push(JSON.stringify(ed.charts)); if (ed.undo.length > 200) ed.undo.shift(); }
  function sortChart(c) { c.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  // ---- 画面を作る ----
  var cv, cx, stage, msgEl, infoEl, playBtn, recBtn, diffSel, snapSel;
  function build() {
    root.innerHTML =
      '<div class="tb">' +
      '<button data-a="close">✕ もどる</button>' +
      '<select data-a="diff"><option value="easy">かんたん</option><option value="normal">ちょいむず</option></select>' +
      '<button data-a="play" class="go">▶ 再生</button>' +
      '<button data-a="rec">● たたいて入力</button>' +
      '<button data-a="test" class="go">テストプレイ</button>' +
      '<button data-a="undo">↶ もどす</button>' +
      '<select data-a="snap"><option value="1">1拍ごと</option><option value="0.5" selected>半拍ごと</option><option value="0.3333333333333333">1/3拍ごと（はねる曲）</option><option value="0.25">1/4拍ごと</option></select>' +
      '<button data-a="zin">＋</button><button data-a="zout">－</button>' +
      '<button data-a="top">⏮</button>' +
      '<button data-a="export">書き出し</button>' +
      '<button data-a="import">読み込み</button>' +
      '<button data-a="more">…</button>' +
      '<span class="info"></span>' +
      '</div>' +
      '<div class="stage"><canvas></canvas><div class="msg hide"></div></div>';
    stage = root.querySelector('.stage'); cv = root.querySelector('canvas'); cx = cv.getContext('2d');
    msgEl = root.querySelector('.msg'); infoEl = root.querySelector('.info');
    playBtn = root.querySelector('[data-a=play]'); recBtn = root.querySelector('[data-a=rec]');
    diffSel = root.querySelector('[data-a=diff]'); snapSel = root.querySelector('[data-a=snap]');
    root.querySelector('.tb').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      act(b.getAttribute('data-a'));
    });
    diffSel.addEventListener('change', function () { ed.diff = diffSel.value; updInfo(); });
    snapSel.addEventListener('change', function () { ed.snap = parseFloat(snapSel.value); });
    cv.addEventListener('pointerdown', pDown);
    cv.addEventListener('pointermove', pMove);
    cv.addEventListener('pointerup', pUp);
    cv.addEventListener('pointercancel', function () { drag = null; });
    cv.addEventListener('pointerleave', function () { hover = null; });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); ed.view = clampView(ed.view - e.deltaY / ed.ppb * 0.6); }, { passive: false });
    window.addEventListener('keydown', key);
    window.addEventListener('resize', fit);
    ed.built = true;
  }
  function fit() {
    if (!cv) return;
    var r = stage.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ed.w = r.width; ed.h = r.height;
  }
  var msgTimer = 0;
  function msg(s, ms) {
    msgEl.textContent = s; msgEl.classList.remove('hide');
    clearTimeout(msgTimer); msgTimer = setTimeout(function () { msgEl.classList.add('hide'); }, ms || 1800);
  }
  function updInfo() {
    if (!infoEl) return;
    var c = ed.charts[ed.diff].length;
    var draft = !same(ed.charts, official());
    infoEl.textContent = SONG.title + (SONG.china ? '（中華版）' : '') + ' ・ ' + DNAME[ed.diff] + ' ' + c + 'こ ・ ' + (SONGS.holdError(SONG, ed.diff, ed.charts[ed.diff]) || (draft ? 'このブラウザに自動保存中（公式とちがう下書き）' : '公式の譜面と同じ'));
  }

  E.open = function () {
    if (!ed.built) build();
    ed.charts = load();
    G.setMode('edit');
    G.hide('title'); G.hide('select');
    root.classList.remove('hide');
    diffSel.value = ed.diff;
    fit(); updInfo();
    if (!ed.loop) { ed.loop = true; requestAnimationFrame(frame); }
  };
  function close() {
    stop();
    root.classList.add('hide');
    G.select();
  }

  // ---- 座標 ----
  function lanes() {
    var lw = Math.min(130, Math.max(70, (ed.w - 90) / 2));
    var x0 = Math.max(70, (ed.w - lw * 2) / 2 + 20);
    return { x: [x0, x0 + lw], w: lw };
  }
  function lineY() { return ed.h - 70; }
  function beatToY(b) { return lineY() - (b - ed.view) * ed.ppb; }
  function yToBeat(y) { return ed.view + (lineY() - y) / ed.ppb; }
  function snapB(b) {
    // 小節の頭から刻む（7/8でもずれないように）
    var m = measureAt(b), s = ed.snap;
    var r = m.beat + Math.round((b - m.beat) / s) * s;
    return Math.max(0, Math.min(SONG.lastBeat, Math.round(r * 1000) / 1000));
  }
  function measureAt(b) {
    var m = M[0];
    for (var i = 0; i < M.length; i++) { if (M[i].beat <= b + 1e-6) m = M[i]; else break; }
    return m;
  }
  function measureIndex(b) { var k = 0; for (var i = 0; i < M.length; i++) if (M[i].beat <= b + 1e-6) k = i; return k; }
  function clampView(v) { return Math.max(-2, Math.min(SONG.endBeat, v)); }
  function laneAt(x) {
    var L = lanes();
    if (x >= L.x[0] && x < L.x[0] + L.w) return 0;
    if (x >= L.x[1] && x < L.x[1] + L.w) return 1;
    return -1;
  }

  // ---- 音符の出し入れ ----
  function findNote(b, l) {
    var c = ed.charts[ed.diff];
    for (var i = 0; i < c.length; i++) if (Math.abs(c[i][0] - b) < 0.01 && c[i][1] === l) return i;
    return -1;
  }
  function inHold(b, l) { return ed.charts[ed.diff].some(function (n) { return n[1] === l && n[2] > n[0] && b > n[0] - 0.01 && b < n[2] + 0.01; }); }
  function toggle(b, l) {
    pushUndo();
    var i = findNote(b, l), c = ed.charts[ed.diff];
    if (i < 0 && inHold(b, l)) { ed.undo.pop(); msg('長押しの途中には置けません（長押しは txt で直せます）', 2600); return; }
    if (i >= 0) c.splice(i, 1); else { c.push([b, l]); sortChart(c); }
    save();
  }
  function addIfEmpty(b, l) {
    if (findNote(b, l) >= 0 || inHold(b, l)) return;
    pushUndo();
    ed.charts[ed.diff].push([b, l]); sortChart(ed.charts[ed.diff]); save();
    flash[l] = performance.now();
  }
  var flash = [0, 0];

  // ---- 操作 ----
  var drag = null, hover = null;
  function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function pDown(e) {
    e.preventDefault();
    var p = pos(e);
    if (ed.playing && ed.rec) {
      var l = p.x < ed.w / 2 ? 0 : 1;
      addIfEmpty(snapB(curBeat()), l);
      return;
    }
    drag = { id: e.pointerId, x: p.x, y: p.y, v0: ed.view, moved: false };
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  }
  function pMove(e) {
    var p = pos(e);
    hover = p;
    if (!drag || drag.id !== e.pointerId) return;
    if (Math.abs(p.y - drag.y) > 8 || Math.abs(p.x - drag.x) > 12) drag.moved = true;
    if (drag.moved && !ed.playing) ed.view = clampView(drag.v0 + (p.y - drag.y) / ed.ppb);
  }
  function pUp(e) {
    if (!drag || drag.id !== e.pointerId) return;
    var p = pos(e), d = drag; drag = null;
    if (d.moved || ed.playing) return;
    var l = laneAt(p.x);
    if (l < 0) return;
    var b = snapB(yToBeat(p.y));
    if (Math.abs(beatToY(b) - p.y) > Math.max(14, ed.snap * ed.ppb * 0.6)) return;
    toggle(b, l);
  }
  function key(e) {
    if (root.classList.contains('hide') || root.querySelector('.modal')) return;
    if (e.repeat && (e.code === 'KeyF' || e.code === 'KeyJ')) return;
    if (e.code === 'Space') { e.preventDefault(); act('play'); }
    else if (e.code === 'ArrowUp') { e.preventDefault(); if (!ed.playing) ed.view = clampView(snapB(ed.view) + ed.snap); }
    else if (e.code === 'ArrowDown') { e.preventDefault(); if (!ed.playing) ed.view = clampView(snapB(ed.view) - ed.snap); }
    else if ((e.code === 'KeyZ' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); act('undo'); }
    else if (ed.playing && ed.rec && (e.code === 'KeyF' || e.code === 'KeyD' || e.code === 'ArrowLeft')) { e.preventDefault(); addIfEmpty(snapB(curBeat()), 0); }
    else if (ed.playing && ed.rec && (e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'ArrowRight')) { e.preventDefault(); addIfEmpty(snapB(curBeat()), 1); }
  }
  function curBeat() { return A.songTime(G.userOffset()) / SPB; }

  function play() {
    if (!A.ready(SONG.id)) { msg('曲を準備中です'); return; }
    A.unlock();
    var from = Math.max(0, ed.view);
    A.play(from * SPB, 0.08);
    ed.playing = true; ed.lastBeat = from - 0.001;
    playBtn.textContent = '■ 止める';
  }
  function stop() {
    if (!ed.playing) return;
    A.stop(); ed.playing = false;
    ed.view = clampView(snapB(ed.view));
    if (playBtn) playBtn.textContent = '▶ 再生';
  }

  function act(a) {
    switch (a) {
      case 'close': close(); break;
      case 'play': if (ed.playing) stop(); else play(); break;
      case 'rec':
        ed.rec = !ed.rec; recBtn.classList.toggle('on', ed.rec);
        msg(ed.rec ? '再生中に左半分/右半分（F/J）をたたくと、その位置に置きます' : 'たたいて入力をやめました', 2600);
        break;
      case 'test': {
        stop();
        var from = Math.max(0, Math.floor(snapB(ed.view)));
        var chart = clone(ed.charts[ed.diff]);
        var he = SONGS.holdError(SONG, ed.diff, chart); if (he) { msg(he, 4000); break; }
        root.classList.add('hide');
        G.testPlay(ed.diff, chart, from, function () {
          root.classList.remove('hide');
          G.setMode('edit'); fit();
        });
        break;
      }
      case 'undo':
        if (!ed.undo.length) { msg('もどせるものがありません'); break; }
        ed.charts = JSON.parse(ed.undo.pop()); save(); break;
      case 'zin': ed.ppb = Math.min(140, ed.ppb * 1.25); break;
      case 'zout': ed.ppb = Math.max(18, ed.ppb / 1.25); break;
      case 'top': stop(); ed.view = 0; break;
      case 'export': exportModal(); break;
      case 'import': importModal(); break;
      case 'more': moreModal(); break;
    }
  }

  // ---- 書き出し・読み込み ----
  function chartText(c) {
    function arr(a) {
      var lines = [], cur = [], curM = -1;
      a.forEach(function (n) {
        var mi = measureIndex(n[0]);
        if (mi !== curM && cur.length) { lines.push('    ' + cur.join(', ')); cur = []; }
        curM = mi;
        cur.push('[' + n.join(',') + ']');
      });
      if (cur.length) lines.push('    ' + cur.join(', '));
      return '[\n' + lines.join(',\n') + '\n  ]';
    }
    return '// 「' + SONG.title + '」' + (SONG.china ? '中華版' : '') + 'の譜面。[拍, レーン] の並び（レーン 0 = 左、1 = 右。1拍 = 4分音符。3つめの数字があれば長押しで、離す拍）\n' +
      '// 「譜面をつくる」画面の「書き出し」で作れます。\n' +
      'window.CHARTS[' + JSON.stringify(SONG.id) + '] = {\n  "easy": ' + arr(c.easy) + ',\n  "normal": ' + arr(c.normal) + '\n};\n';
  }
  function modal(html) {
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="box">' + html + '</div>';
    stage.appendChild(m);
    m.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    return m;
  }
  function exportModal() {
    stop();
    var text = chartText(ed.charts);
    var m = modal('<h2 style="font-size:20px">書き出し</h2>' +
      '<p>これが今の譜面（かんたん ' + ed.charts.easy.length + 'こ・ちょいむず ' + ed.charts.normal.length + 'こ）です。' +
      'ファイルで保存して、GitHubの <b>js/charts/' + SONG.id + '.js</b> と入れ替えると、みんなが遊ぶ譜面になります。コピーしてClaudeに送ってもOKです。</p>' +
      '<textarea readonly></textarea>' +
      '<div class="row"><button data-m="copy">コピー</button><button data-m="file">ファイルで保存</button><button data-m="x" class="sub">とじる</button></div>');
    var ta = m.querySelector('textarea'); ta.value = text;
    m.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var k = b.getAttribute('data-m');
      if (k === 'x') m.remove();
      if (k === 'copy') {
        var done = function () { msg('コピーしました'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { ta.select(); document.execCommand('copy'); done(); });
        else { ta.select(); document.execCommand('copy'); done(); }
      }
      if (k === 'file') {
        var blob = new Blob([text], { type: 'text/javascript' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = SONG.id + '.js';
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      }
    });
  }
  function parseCharts(s) {
    var i = s.indexOf('{'), j = s.lastIndexOf('}');
    if (i < 0 || j < i) throw new Error('形が読めません');
    var o = JSON.parse(s.slice(i, j + 1).replace(/\/\/[^\n]*/g, ''));
    ['easy', 'normal'].forEach(function (k) {
      if (!Array.isArray(o[k])) throw new Error(k + ' がありません');
      o[k] = o[k].filter(function (n) { return Array.isArray(n) && typeof n[0] === 'number' && (n[1] === 0 || n[1] === 1); })
        .map(function (n) { var r = function (v) { return Math.round(v * 1000) / 1000; }; return typeof n[2] === 'number' && n[2] > n[0] ? [r(n[0]), n[1], r(n[2])] : [r(n[0]), n[1]]; });
      sortChart(o[k]);
    });
    var he = SONGS.holdError(SONG, 'easy', o.easy, function (n) {   // 何行目か
      var a = s.indexOf('"easy"'), at = s.slice(a).search(new RegExp('\\[\\s*' + String(n[0]).replace('.', '\\.') + '\\s*,\\s*' + n[1] + '\\s*,'));
      return at < 0 ? 0 : s.slice(0, a + at).split('\n').length;
    });
    if (he) throw new Error(he);
    return o;
  }
  function importModal() {
    stop();
    var m = modal('<h2 style="font-size:20px">読み込み</h2><p>書き出した文字（譜面ファイルの中身）を貼りつけてください。今の下書きは上書きされます（「↶ もどす」で戻せます）。</p>' +
      '<textarea></textarea><div class="row"><button data-m="ok">読み込む</button><button data-m="x" class="sub">とじる</button></div>');
    var ta = m.querySelector('textarea');
    m.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var k = b.getAttribute('data-m');
      if (k === 'x') m.remove();
      if (k === 'ok') {
        try { var o = parseCharts(ta.value); pushUndo(); ed.charts = o; save(); m.remove(); msg('読み込みました'); }
        catch (er) { msg('読み込めませんでした：' + er.message, 5000); }
      }
    });
  }
  function moreModal() {
    stop();
    var m = modal('<h2 style="font-size:20px">そのほか</h2>' +
      '<p>・この画面で作った譜面は、このブラウザの中だけに保存されます。公開中のゲームは変わりません。<br>' +
      '・障害物の見た目（バリケード・コーンなど）は場所で自動で決まります。<br>' +
      '・タイミングがずれて聞こえるときは、タイトルの「判定のずれ調整」がエディットにも効きます。</p>' +
      '<div class="row"><button data-m="clear">' + DNAME[ed.diff] + 'を全部消す</button><button data-m="copyeasy">かんたんをちょいむずへコピー</button><button data-m="reset">公式の譜面にもどす</button><button data-m="x" class="sub">とじる</button></div>');
    m.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var k = b.getAttribute('data-m');
      if (k === 'x') m.remove();
      if (k === 'x') return;
      // 2回押しで実行（うっかり防止）
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.dataset.label = b.textContent; b.textContent = 'もう一度押すと実行'; return; }
      if (k === 'clear') { pushUndo(); ed.charts[ed.diff] = []; save(); m.remove(); msg('消しました（↶ もどすで戻せます）'); }
      if (k === 'copyeasy') { pushUndo(); ed.charts.normal = clone(ed.charts.easy); save(); m.remove(); msg('コピーしました'); }
      if (k === 'reset') { pushUndo(); ed.charts = official(); save(); m.remove(); msg('公式の譜面にもどしました'); }
    });
  }

  // ---- 描く ----
  var LANE_COL = ['rgba(255,134,180,0.10)', 'rgba(255,160,80,0.10)'];
  var NOTE_COL = ['#ff86b4', '#ffa050'];
  function frame() {
    requestAnimationFrame(frame);
    if (root.classList.contains('hide')) return;
    if (ed.playing) {
      var b = curBeat();
      // 通りすぎた障害物で「カッ」と鳴らす（ずれの確認用）
      var c = ed.charts[ed.diff];
      for (var i = 0; i < c.length; i++) if (c[i][0] > ed.lastBeat && c[i][0] <= b) A.sfx('tick', c[i][1]);
      ed.lastBeat = b;
      ed.view = b;
      if (b > SONG.endBeat + 1) stop();
    }
    draw();
  }
  function draw() {
    var w = ed.w, h = ed.h, L = lanes();
    cx.fillStyle = '#120c22'; cx.fillRect(0, 0, w, h);
    for (var l = 0; l < 2; l++) { cx.fillStyle = LANE_COL[l]; cx.fillRect(L.x[l], 0, L.w, h); }
    var fl = performance.now();
    for (var l2 = 0; l2 < 2; l2++) {
      var a = Math.max(0, 1 - (fl - flash[l2]) / 200);
      if (a > 0) { cx.fillStyle = 'rgba(255,224,122,' + 0.25 * a + ')'; cx.fillRect(L.x[l2], 0, L.w, h); }
    }
    var bTop = yToBeat(-20), bBot = yToBeat(h + 20);
    cx.font = '12px "DotGothic16", sans-serif'; cx.textBaseline = 'middle';
    // 細かい線
    for (var mi = 0; mi < M.length; mi++) {
      var m = M[mi];
      if (m.beat > bTop + 1 || m.beat + m.len < bBot - 1) continue;
      for (var s = 0; s < m.len - 1e-6; s += ed.snap) {
        var bb = m.beat + s, y = Math.round(beatToY(bb)) + 0.5;
        var onBeat = Math.abs(s - Math.round(s)) < 1e-6;
        cx.strokeStyle = s === 0 ? '#ffe07a' : (onBeat ? '#5a4a7a' : '#2e2446');
        cx.lineWidth = s === 0 ? 2 : 1;
        cx.beginPath(); cx.moveTo(L.x[0] - (s === 0 ? 50 : 0), y); cx.lineTo(L.x[1] + L.w, y); cx.stroke();
      }
      var yb = beatToY(m.beat);
      cx.fillStyle = '#ffe07a'; cx.textAlign = 'right';
      cx.fillText(String(mi + 1), L.x[0] - 6, yb - 8);
      if (m.label) { cx.fillStyle = '#ff86b4'; cx.fillText(m.label, L.x[0] - 6, yb - 22); }
      if (m.len !== 4) { cx.fillStyle = '#8f84a8'; cx.fillText(m.len === 3 ? '6/8' : (m.len === 3.5 ? '7/8' : ''), L.x[0] - 6, yb - (m.label ? 36 : 22)); }
    }
    // 終わり
    var ye = beatToY(SONG.endBeat);
    if (ye > 0) { cx.fillStyle = 'rgba(200,30,60,0.25)'; cx.fillRect(L.x[0], 0, L.w * 2, ye); cx.fillStyle = '#ff86b4'; cx.textAlign = 'center'; cx.fillText('ゴール（' + G.names().shop + '）', L.x[0] + L.w, ye - 12); }
    // 障害物
    var c = ed.charts[ed.diff];
    cx.imageSmoothingEnabled = false;
    for (var i = 0; i < c.length; i++) {
      var n = c[i], yn = beatToY(n[0]);
      if (n[2] > n[0]) {   // 長押し
        var ye2 = beatToY(n[2]); if (ye2 > h + 30 || yn < -30) continue;
        var rl = T.rails[SONG.theme], ri = rl[T.railKind(n[0], n[1], rl.length)].img, rx = L.x[n[1]] + L.w / 2;
        for (var ry = ye2; ry < yn; ry += 16) { var rh = Math.min(16, yn - ry); if (ry > -20 && ry < h + 20) cx.drawImage(ri, 0, 0, 32, rh, Math.round(rx - 16), ry, 32, rh); }
        cx.fillStyle = NOTE_COL[n[1]]; cx.fillRect(L.x[n[1]] + 3, Math.round(ye2) - 1, L.w - 6, 3); cx.drawImage(T.railHead, Math.round(rx - 24), Math.round(yn - 6));
        continue;
      }
      if (yn < -30 || yn > h + 30) continue;
      var img = T.obSmall[T.obKind(n[0], n[1])];
      var sc = Math.min(1.6, (L.w - 14) / img.width, Math.max(0.6, ed.ppb * ed.snap / img.height));
      var iw = img.width * sc, ih = img.height * sc, xc = L.x[n[1]] + L.w / 2;
      cx.fillStyle = NOTE_COL[n[1]];
      cx.fillRect(L.x[n[1]] + 3, Math.round(yn) - 1, L.w - 6, 3);
      cx.drawImage(img, Math.round(xc - iw / 2), Math.round(yn - ih / 2), Math.round(iw), Math.round(ih));
    }
    // マウスの位置（どこに置かれるか）
    if (hover && !ed.playing && !drag) {
      var hl = laneAt(hover.x);
      if (hl >= 0) {
        var hb = snapB(yToBeat(hover.y)), hy = beatToY(hb);
        cx.strokeStyle = 'rgba(255,255,255,0.5)'; cx.setLineDash([4, 3]);
        cx.strokeRect(L.x[hl] + 4, hy - 9, L.w - 8, 18); cx.setLineDash([]);
      }
    }
    // 今の位置
    var ly = lineY();
    cx.strokeStyle = ed.playing ? '#ffe07a' : '#ffffff'; cx.lineWidth = 2;
    cx.beginPath(); cx.moveTo(0, ly); cx.lineTo(w, ly); cx.stroke();
    cx.fillStyle = 'rgba(18,12,34,0.85)'; cx.fillRect(0, ly + 2, w, h - ly);
    cx.textAlign = 'center'; cx.fillStyle = '#ffc2d6';
    cx.fillText(G.names().l + '（左）', L.x[0] + L.w / 2, ly + 18);
    cx.fillStyle = '#ffd0a0';
    cx.fillText(G.names().r + '（右）', L.x[1] + L.w / 2, ly + 18);
    var vb = Math.max(0, ed.view), mm = measureIndex(vb), m0 = M[mm];
    cx.fillStyle = '#c8bcd8'; cx.textAlign = 'left';
    cx.fillText(mm + 1 + '小節目 ' + (Math.round((vb - m0.beat) * 100) / 100 + 1).toFixed(2).replace(/\.00$/, '') + '拍', 8, ly + 40);
    cx.textAlign = 'right';
    cx.fillText(ed.rec ? (ed.playing ? '● 入力中：左右をたたく' : '● たたいて入力：▶で再生') : 'タップで置く／消す・ドラッグで移動', w - 8, ly + 40);
  }
})();
