// audio.js : 曲の再生と効果音（WebAudio）
(function () {
  'use strict';
  var TD = window.TD;
  var A = (TD.A = {});
  var ac = null, master = null, musicGain = null, sfxGain = null, muted = false;
  var buffer = null, src = null, startAt = 0, startOffset = 0, playing = false;

  try { muted = window.localStorage.getItem('erh_mute') === '1'; } catch (e) {}
  A.muted = function () { return muted; };

  A.ctx = function () {
    if (ac) return ac;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ac = new C();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ac.destination);
    musicGain = ac.createGain(); musicGain.gain.value = VOL; musicGain.connect(master);
    sfxGain = ac.createGain(); sfxGain.gain.value = 0.55; sfxGain.connect(master);
    return ac;
  };
  A.unlock = function () {
    var c = A.ctx(); if (!c) return;
    if (c.state === 'suspended') c.resume();
    // iOS: 無音を一度鳴らして音を出せるようにする
    var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);
  };
  A.setMute = function (m) {
    muted = m;
    try { window.localStorage.setItem('erh_mute', m ? '1' : '0'); } catch (e) {}
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ac.currentTime, 0.02);
  };

  // 曲を作る（非同期）。作った音は3曲ぶんまで覚えておく。途中で別の曲を選んだら、前の曲づくりはやめる
  var cache = [], job = 0, curId = null;
  var VOL = 1;
  A.prepare = function (song, progress) {
    var c = A.ctx(), my = ++job, k;
    var aid = song.audio || song.id;   // 同じ音を使う曲（リリロゼ・ランの中華版）は作り直さない
    curId = song.id; buffer = null; VOL = aid === 'run' ? 0.72 : 1;   // 1曲目だけ元の音が大きめなので、ほかの曲とそろえる
    if (musicGain) musicGain.gain.value = VOL;
    for (k = 0; k < cache.length; k++) if (cache[k].id === aid) { buffer = cache[k].b; cache.push(cache.splice(k, 1)[0]); return Promise.resolve(true); }
    return song.render({ async: true, sampleRate: 32000, progress: function (p) { if (my === job && progress) progress(p); }, cancelled: function () { return my !== job; } }).then(function (r) {
      if (!c) return false;
      var b = c.createBuffer(r.right ? 2 : 1, r.length, r.sampleRate);
      b.getChannelData(0).set(r.left); if (r.right) b.getChannelData(1).set(r.right);
      cache.push({ id: aid, b: b }); if (cache.length > 3) cache.shift();
      if (my !== job) return false;
      buffer = b;
      return true;
    }, function (e) { if (my !== job) return false; throw e; });
  };
  A.ready = function (id) { return !!buffer && (!id || id === curId); };

  // 音が耳に届くまでの遅れ（秒）
  A.latency = function () {
    if (!ac) return 0;
    var l = (ac.outputLatency || 0) + (ac.baseLatency || 0);
    return Math.min(0.3, l);
  };

  // 曲の offset 秒目から鳴らす。lead 秒後に始まる
  A.play = function (offset, lead) {
    A.stop();
    if (!ac || !buffer) return;
    lead = lead || 0.1;
    src = ac.createBufferSource(); src.buffer = buffer; src.connect(musicGain);
    startAt = ac.currentTime + lead; startOffset = offset;
    if (offset >= 0) src.start(startAt, offset);
    else src.start(startAt - offset, 0);
    playing = true;
  };
  A.stop = function () {
    fadeN++;   // 小さくしている途中なら、それは終わり
    if (musicGain) { musicGain.gain.cancelScheduledValues(ac.currentTime); musicGain.gain.value = VOL; }
    if (src) { try { src.stop(); } catch (e) {} src.disconnect(); src = null; }
    playing = false;
  };
  A.playing = function () { return playing; };
  // 今、耳に聞こえている曲の位置（秒）。userOffset は「ずれ調整」（秒）
  A.songTime = function (userOffset) {
    if (!ac || !playing) return startOffset;
    return ac.currentTime - startAt + startOffset - A.latency() - (userOffset || 0);
  };
  var fadeN = 0;
  A.fade = function (sec) {
    if (!musicGain || !playing) return;
    var t = ac.currentTime, my = ++fadeN;
    musicGain.gain.cancelScheduledValues(t);
    musicGain.gain.setValueAtTime(musicGain.gain.value, t);
    musicGain.gain.linearRampToValueAtTime(0.0001, t + sec);
    setTimeout(function () { if (my === fadeN) A.stop(); }, sec * 1000 + 50);
  };
  A.suspend = function (s) { if (!ac) return; if (s) ac.suspend(); else ac.resume(); };

  function freq(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function tone(type, f0, f1, t0, dur, vol) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(sfxGain);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(t0, dur, vol, f) {
    var len = Math.floor(ac.sampleRate * dur);
    var b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var s = ac.createBufferSource(); s.buffer = b;
    var fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f || 1200;
    var g = ac.createGain(); g.gain.value = vol;
    s.connect(fl); fl.connect(g); g.connect(sfxGain); s.start(t0);
  }
  A.pets = 'wan';   // どりちゅみの曲では 'pyon'
  A.sfx = function (name, lane) {
    if (!ac || muted) return;
    var t = ac.currentTime, up = lane ? 1.26 : 1;
    switch (name) {
      case 'jump': tone('square', 520 * up, 900 * up, t, 0.07, 0.07); break;
      case 'cool': tone('square', freq(88) * up, 0, t, 0.05, 0.08); tone('triangle', freq(95) * up, 0, t + 0.04, 0.1, 0.1); break;
      case 'good': tone('triangle', freq(84) * up, 0, t, 0.08, 0.1); break;
      case 'itai':
        noise(t, 0.12, 0.5, 600);
        tone('triangle', 1000 * up, 340 * up, t + 0.02, 0.2, 0.22);
        break;
      case 'tick': tone('square', lane ? 1320 : 990, 0, t, 0.035, 0.08); break;
      case 'select': tone('square', freq(79), 0, t, 0.06, 0.07); tone('square', freq(86), 0, t + 0.06, 0.1, 0.07); break;
      case 'bark': if (A.pets === 'pyon') { tone('sine', 520, 1180, t, 0.12, 0.16); tone('sine', 700, 1500, t + 0.13, 0.1, 0.13); break; }
        tone('sawtooth', 700, 380, t, 0.09, 0.1); noise(t, 0.06, 0.15, 1500);
        tone('sawtooth', 760, 400, t + 0.14, 0.09, 0.1); noise(t + 0.14, 0.06, 0.15, 1500);
        break;
    }
  };
})();
