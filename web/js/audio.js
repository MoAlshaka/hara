/* حارة - audio engine.
   Every sound is synthesised at runtime: no audio files, so the APK stays small
   and nothing has to be decoded on a slow phone. The context is created lazily
   on the first real touch, because Android WebView refuses to start audio before
   a user gesture and an AudioContext built too early stays suspended for ever. */
var Sfx = (function () {
  'use strict';

  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, master = null, sfxBus = null, musicBus = null, duckG = null, analyser = null, anData = null;
  var sfxOn = true, musicOn = true;
  var sfxVol = 1.0, musicVol = 1.0;
  var unlocked = false, tries = 0, states = [];
  var started = 0, counts = {};
  var peak = 0, rmsNow = 0, sampler = null;
  var noiseSrc = null;

  function logState(why) {
    states.push(why + '=' + (ctx ? ctx.state : 'none'));
    if (states.length > 30) states.shift();
  }

  function ensure() {
    if (ctx) return ctx;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    master = ctx.createGain(); master.gain.value = 0.9;
    analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
    anData = new Float32Array(analyser.fftSize);
    /* a compressor on the master: sounds landing together duck instead of clipping */
    var comp = null;
    try {
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10; comp.knee.value = 8; comp.ratio.value = 6;
      comp.attack.value = 0.003; comp.release.value = 0.12;
    } catch (e) { comp = null; }
    if (comp) { master.connect(comp); comp.connect(analyser); } else { master.connect(analyser); }
    analyser.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? sfxVol : 0; sfxBus.connect(master);
    duckG = ctx.createGain(); duckG.gain.value = 1; duckG.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 0.32 * musicVol : 0; musicBus.connect(duckG);
    /* one second of white noise, reused by every percussive effect */
    noiseSrc = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2.5), ctx.sampleRate);
    var d = noiseSrc.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (!sampler) sampler = setInterval(sample, 16);
    return ctx;
  }

  /* ---------- unlock: the one thing that made the sound dead before ---------- */
  function unlock() {
    if (!ensure()) return false;
    tries++;
    logState('unlock' + tries);
    if (ctx.state !== 'running' && ctx.resume) {
      try {
        var pr = ctx.resume();
        if (pr && pr.then) pr.then(function () { unlocked = ctx.state === 'running'; logState('resolved'); },
                                   function () { logState('resumeFail'); });
      } catch (e) { }
    }
    /* a silent buffer played inside the gesture is what actually wakes WebView */
    try {
      var b = ctx.createBuffer(1, 1, ctx.sampleRate);
      var s = ctx.createBufferSource(); s.buffer = b; s.connect(master); s.start(0);
    } catch (e) { }
    if (!sampler) sampler = setInterval(sample, 16);
    unlocked = ctx.state === 'running';
    /* the theme that was asked for before any gesture can start now */
    if (pending && musicOn && !music.timer) api.startMusic(pending);
    return unlocked;
  }

  function sample() {
    if (!analyser || ctx.state !== 'running') return;
    analyser.getFloatTimeDomainData(anData);
    var p = 0, sum = 0;
    for (var i = 0; i < anData.length; i++) {
      var v = anData[i] < 0 ? -anData[i] : anData[i];
      if (v > p) p = v;
      sum += anData[i] * anData[i];
    }
    rmsNow = Math.sqrt(sum / anData.length);
    if (p > peak) peak = p;
    else peak *= 0.9985;
  }

  function live() {
    if (!ensure()) return false;
    if (ctx.state !== 'running') { unlock(); return false; }
    return true;
  }
  function gate(name) {
    if (!sfxOn || !live()) return false;
    started++; counts[name] = (counts[name] || 0) + 1;
    return true;
  }

  function now() { return ctx.currentTime; }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function env(node, t, attack, dur, vol) {
    var g = node.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.exponentialRampToValueAtTime(0.0001, t + attack + dur);
  }

  /* a tone: optional pitch slide, optional filter, optional detuned second voice */
  function tone(o) {
    var t = now() + (o.delay || 0);
    var dur = o.dur || 0.15;
    var g = ctx.createGain();
    var f = ctx.createBiquadFilter();
    f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.cut || 6000, t);
    if (o.cut2) f.frequency.exponentialRampToValueAtTime(Math.max(120, o.cut2), t + dur);
    f.Q.value = o.q || 0.9;
    f.connect(g); g.connect(o.bus || sfxBus);
    env(g, t, o.attack || 0.005, dur, o.vol == null ? 0.22 : o.vol);
    var mk = function (det, vol) {
      var osc = ctx.createOscillator();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.f * det, t);
      if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(18, o.f2 * det), t + (o.slide || dur));
      if (det !== 1) osc.detune.setValueAtTime((det - 1) * 1200, t);
      var vg = ctx.createGain(); vg.gain.value = vol;
      osc.connect(vg); vg.connect(f);
      osc.start(t); osc.stop(t + dur + 0.08);
    };
    mk(1, 1);
    if (o.detune) mk(1 + o.detune, 0.45);
  }

  /* noise: one shared buffer, offset per call so repeats never phase-lock */
  function noise(o) {
    var t = now() + (o.delay || 0);
    var dur = o.dur || 0.2;
    var src = ctx.createBufferSource();
    src.buffer = noiseSrc;
    var f = ctx.createBiquadFilter();
    f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(o.f || 1800, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(80, o.f2), t + dur);
    f.Q.value = o.q == null ? 0.7 : o.q;
    var g = ctx.createGain();
    src.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
    env(g, t, o.attack || 0.004, dur, o.vol == null ? 0.18 : o.vol);
    src.start(t, Math.random() * 0.6, dur + 0.05);
  }

  /* a phone speaker rolls off everything below about 500 Hz, so every impact
     gets a short bright transient on top of its body: that is the part the
     player actually hears */
  function crack(vol, freq, dur) {
    if (!ctx) return;
    var t = now();
    var src = ctx.createBufferSource();
    src.buffer = noiseSrc;
    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.setValueAtTime(freq || 2400, t);
    var g = ctx.createGain();
    src.connect(hp); hp.connect(g); g.connect(sfxBus);
    var d = dur || 0.035;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol == null ? 0.4 : vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.start(t, Math.random() * 0.8, d + 0.02);
  }

  /* ---------- music: six worlds, a title theme and a boss theme ---------- */
  var SCALES = {
    hijaz: [0, 1, 4, 5, 7, 8, 11],
    rast: [0, 2, 4, 5, 7, 9, 11],
    bayati: [0, 1, 3, 5, 7, 8, 10],
    nahawand: [0, 2, 3, 5, 7, 8, 10],
    kurd: [0, 1, 3, 5, 7, 8, 10],
    saba: [0, 1, 3, 4, 6, 8, 10]
  };
  function degreeMidi(root, scale, d) {
    var n = scale.length, oct = Math.floor(d / n), i = d - oct * n;
    return root + scale[i] + oct * 12;
  }
  function parsePattern(str) {
    return str.split(/\s+/).filter(function (s) { return s.length; }).map(function (s) {
      return s === '.' ? null : +s;
    });
  }

  /* drums: D = dum (low), t = tak (rim), k = ka (soft) */
  var DRUMS = {
    maqsum: 'D . t . . t D . t . . t D . t .',
    baladi: 'D D . t D . . t D . t . D . t .',
    saidi: 'D . t D . t D . t . D . t D . .',
    ayoub: 'D . . t D . . t D . . t D . t .',
    desert: 'D . . . t . D . . . t . D . t .',
    march: 'D . t . D . t . D . t . D t t .',
    soft: 'D . . . t . . . D . . . t . . .'
  };

  var TRACKS = {
    /* 1 - الحارة: the alley, hijaz on D, oud and dumbek */
    w0: { bpm: 104, root: 62, scale: 'hijaz', motif: '0 1 2 3 4 . 3 2 1 . 0 -1 0 . . .',
          resp: 2, resp2: -2, bass: '-7 . . . -7 . . -4 . . . . -7 . -4 .',
          drums: 'maqsum', mel: 'triangle', melCut: 2600, melVol: 0.115, melDur: 0.42,
          bassType: 'sine', bassVol: 0.13, drumVol: 0.085, pad: 0 },
    /* 2 - السوق: the market, rast on C, bright qanun, riq */
    w1: { bpm: 122, root: 60, scale: 'rast', motif: '0 2 4 2 5 . 4 2 3 . 2 0 1 . 0 .',
          resp: 2, resp2: 4, bass: '-7 . -7 . -4 . -7 . -7 . -4 . -7 . -4 .',
          drums: 'baladi', mel: 'square', melCut: 3400, melVol: 0.085, melDur: 0.26,
          bassType: 'triangle', bassVol: 0.12, drumVol: 0.09, pad: 0 },
    /* 3 - كورنيش النيل: the corniche, bayati on A, airy, water */
    w2: { bpm: 92, root: 57, scale: 'bayati', motif: '0 2 1 0 3 . 4 3 2 1 0 . 0 1 2 .',
          resp: 3, resp2: -1, bass: '-7 . . . -4 . . . -7 . . . -4 . . .',
          drums: 'ayoub', mel: 'sine', melCut: 2200, melVol: 0.13, melDur: 0.55,
          bassType: 'sine', bassVol: 0.11, drumVol: 0.055, pad: 0.5 },
    /* 4 - الصحراء: the desert, nahawand on G, sparse and wide */
    w3: { bpm: 86, root: 55, scale: 'nahawand', motif: '0 . . 2 . 3 . . 4 . 3 2 0 . . .',
          resp: -2, resp2: 2, bass: '-7 . . . . . -4 . . . . . -7 . . .',
          drums: 'desert', mel: 'triangle', melCut: 1800, melVol: 0.13, melDur: 0.6,
          bassType: 'sine', bassVol: 0.14, drumVol: 0.07, pad: 0.4 },
    /* 5 - الأهرامات: the pyramids, kurd on E, mysterious */
    w4: { bpm: 100, root: 52, scale: 'kurd', motif: '0 1 2 . 3 . 2 1 0 . 0 3 2 . 0 .',
          resp: 2, resp2: -3, bass: '-7 . . . -7 . -4 . . . -7 . . . -4 .',
          drums: 'saidi', mel: 'sine', melCut: 2400, melVol: 0.125, melDur: 0.5,
          bassType: 'triangle', bassVol: 0.12, drumVol: 0.075, pad: 0.55 },
    /* 6 - القلعة: the citadel, hijaz on F, martial brass */
    w5: { bpm: 128, root: 53, scale: 'hijaz', motif: '0 . 2 3 . 4 . 3 4 . 5 . 4 3 2 0',
          resp: 2, resp2: -2, bass: '-7 . -7 . -7 . -4 . -7 . -7 . -4 . -7 .',
          drums: 'march', mel: 'sawtooth', melCut: 2600, melVol: 0.075, melDur: 0.3,
          bassType: 'sawtooth', bassVol: 0.1, drumVol: 0.1, pad: 0.35 },
    /* title: quiet bayati on A */
    title: { bpm: 80, root: 57, scale: 'bayati', motif: '0 . 2 . 1 . 0 . 4 . 3 . 2 . 0 .',
             resp: 2, resp2: -1, bass: '-7 . . . -4 . . . -7 . . . -4 . . .',
             drums: 'soft', mel: 'triangle', melCut: 2000, melVol: 0.12, melDur: 0.6,
             bassType: 'sine', bassVol: 0.11, drumVol: 0.05, pad: 0.6 },
    /* boss: hijaz on D, driving */
    boss: { bpm: 142, root: 62, scale: 'hijaz', motif: '0 0 1 . 0 . -1 . 0 0 2 . 1 0 -1 .',
            resp: 1, resp2: -2, bass: '-7 -7 . -7 -7 . -4 . -7 -7 . -7 -4 . -7 .',
            drums: 'saidi', mel: 'square', melCut: 3000, melVol: 0.085, melDur: 0.22,
            bassType: 'sawtooth', bassVol: 0.13, drumVol: 0.1, pad: 0.2 }
  };

  var music = { id: null, step: 0, next: 0, timer: null, t: null, len: 0, dur: 0 };
  var pending = null;   /* the track asked for before the first gesture */

  function buildTrack(def) {
    var scale = SCALES[def.scale];
    var motif = parsePattern(def.motif);
    var bass = parsePattern(def.bass);
    var drum = parsePattern(DRUMS[def.drums] || DRUMS.maqsum);
    var bars = 4, mel = [];
    for (var b = 0; b < bars; b++) {
      var shift = b === 1 ? def.resp : b === 3 ? def.resp2 : 0;
      for (var i = 0; i < 16; i++) {
        var d = motif[i % motif.length];
        if (d === null || d === undefined) { mel.push(null); continue; }
        var v = d + shift;
        if ((b === 1 || b === 3) && i >= 12) v = 0;   /* answer resolves to the tonic */
        mel.push(v);
      }
    }
    return {
      def: def, scale: scale, mel: mel, bass: bass, drum: drum,
      len: 64, dur: 60 / def.bpm / 4, root: def.root
    };
  }

  function musNote(midi, t, dur, vol, type, cut) {
    var osc = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    osc.type = type;
    osc.frequency.setValueAtTime(mtof(midi), t);
    f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(300, cut * 0.45), t + dur * 0.8);
    osc.connect(f); f.connect(g); g.connect(musicBus);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.start(t); osc.stop(t + dur + 0.04);
  }

  function musDrum(t, kind, vol) {
    var src = ctx.createBufferSource();
    src.buffer = noiseSrc;
    var f = ctx.createBiquadFilter();
    var g = ctx.createGain();
    if (kind === 'D') {
      f.type = 'lowpass'; f.frequency.setValueAtTime(260, t);
      src.connect(f); f.connect(g); g.connect(musicBus);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      src.start(t, Math.random() * 0.4, 0.2);
      var o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(130, t);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.13);
      o.connect(og); og.connect(musicBus);
      og.gain.setValueAtTime(vol * 0.85, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.start(t); o.stop(t + 0.22);
    } else {
      f.type = 'bandpass'; f.frequency.setValueAtTime(kind === 't' ? 3600 : 2200, t);
      f.Q.value = 1.4;
      src.connect(f); f.connect(g); g.connect(musicBus);
      g.gain.setValueAtTime(vol * (kind === 't' ? 0.85 : 0.5), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      src.start(t, Math.random() * 0.5, 0.1);
    }
  }

  function padSwell(midi, t, dur, vol) {
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o1.type = 'sine'; o2.type = 'sine';
    o1.frequency.setValueAtTime(mtof(midi), t);
    o2.frequency.setValueAtTime(mtof(midi + 7), t);
    f.type = 'lowpass'; f.frequency.setValueAtTime(1200, t);
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(musicBus);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o1.start(t); o2.start(t);
    o1.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
  }

  function tick() {
    if (!ctx || !music.t) return;
    var t = ctx.currentTime;
    /* a backgrounded phone throttles timers; never replay a backlog of notes */
    if (music.next < t) music.next = t + 0.06;
    while (music.next < t + 0.20) {
      var i = music.step % music.len;
      var d = music.t.def;
      var m = music.t.mel[i];
      if (m !== null && m !== undefined) {
        musNote(degreeMidi(music.t.root, music.t.scale, m), music.next, music.dur * (d.melDur ? 3 : 2), d.melVol, d.mel, d.melCut);
      }
      if (i % 2 === 0) {
        var b = music.t.bass[(i / 2) % music.t.bass.length];
        if (b !== null && b !== undefined) {
          musNote(degreeMidi(music.t.root, music.t.scale, b), music.next, music.dur * 4.2, d.bassVol, d.bassType, 1400);
        }
      }
      var dr = music.t.drum[i % 16];
      if (dr) musDrum(music.next, dr === 'D' ? 'D' : dr === 'k' ? 'k' : 't', d.drumVol);
      if (d.pad && i === 0) padSwell(degreeMidi(music.t.root, music.t.scale, -7), music.next, music.dur * 64, d.pad * 0.09);
      music.next += music.dur;
      music.step++;
    }
  }

  /* ---------- ducking: big effects push the music down, then it comes back ---------- */
  function duckMusic(to, ms) {
    if (!ctx || !duckG) return;
    var t = ctx.currentTime;
    duckG.gain.cancelScheduledValues(t);
    duckG.gain.setValueAtTime(duckG.gain.value, t);
    duckG.gain.linearRampToValueAtTime(to, t + 0.02);
    duckG.gain.linearRampToValueAtTime(1, t + 0.02 + (ms || 300) / 1000);
  }

  var api = {
    /* ---- lifecycle ---- */
    init: function () { ensure(); },
    unlock: unlock,
    resume: function () {
      if (!ctx) return;   /* the context is born on a gesture, never before one */
      if (ctx.state !== 'running') {
        logState('resume');
        try { var pr = ctx.resume(); if (pr && pr.then) pr.then(function () { logState('resumed'); }); } catch (e) { }
      }
    },
    state: function () { return ctx ? ctx.state : 'none'; },
    probe: function () {
      return { state: ctx ? ctx.state : 'none', unlocked: unlocked, tries: tries,
               started: started, counts: counts, peak: +peak.toFixed(4), rms: +rmsNow.toFixed(4),
               sampleRate: ctx ? ctx.sampleRate : 0, states: states.slice(-8),
               duck: duckG ? +duckG.gain.value.toFixed(2) : 1,
               music: music.id, musicOn: musicOn, sfxOn: sfxOn };
    },
    resetProbe: function () { started = 0; counts = {}; peak = 0; },

    /* ---- switches, saved by the caller ---- */
    isEnabled: function () { return sfxOn; },
    isMusicOn: function () { return musicOn; },
    setEnabled: function (v) {
      sfxOn = !!v;
      if (sfxBus) sfxBus.gain.value = sfxOn ? 0.92 : 0;
    },
    setMusicOn: function (v) {
      musicOn = !!v;
      if (musicBus) musicBus.gain.value = musicOn ? 0.32 : 0;
      if (!musicOn) api.stopMusic();
    },
    toggle: function () { api.setEnabled(!sfxOn); return sfxOn; },
    toggleMusic: function () { api.setMusicOn(!musicOn); return musicOn; },

    /* ---- music ---- */
    startMusic: function (id) {
      pending = id;
      /* nothing is built before the first touch: WebView would keep it suspended */
      if (!ctx) return;
      if (!musicOn) return;
      if (ctx.state !== 'running') api.resume();
      if (music.id === id && music.timer) return;
      api.stopMusic();
      var def = TRACKS[id] || TRACKS.title;
      music.id = id; music.t = buildTrack(def); music.step = 0;
      music.dur = music.t.dur; music.len = music.t.len;
      music.next = ctx.currentTime + 0.08;
      music.timer = setInterval(tick, 40);
      logState('music:' + id);
    },
    stopMusic: function () {
      if (music.timer) clearInterval(music.timer);
      music.timer = null; music.t = null; music.id = null;
    },
    currentMusic: function () { return music.id; },
    pauseAll: function () { if (ctx && ctx.state === 'running') { api.stopMusic(); ctx.suspend(); logState('pause'); } },
    resumeAll: function () { if (ctx && ctx.state === 'suspended') { ctx.resume(); logState('resumeAll'); } },

    /* ---- effects ---- */
    click: function () {
      if (!gate('tap')) return;
      crack(0.5, 3000, 0.032);
      tone({ f: 720, f2: 940, type: 'triangle', dur: 0.08, vol: 0.3 });
    },
    jump: function () {
      if (!gate('jump')) return;
      crack(0.2, 2000, 0.02);
      tone({ f: 300, f2: 660, type: 'square', dur: 0.12, vol: 0.26, cut: 3200 });
    },
    doubleJump: function () {
      if (!gate('jump2')) return;
      crack(0.22, 2400, 0.022);
      tone({ f: 430, f2: 940, type: 'square', dur: 0.11, vol: 0.24, cut: 3600 });
      tone({ f: 880, f2: 1560, type: 'sine', dur: 0.1, vol: 0.12, delay: 0.035 });
    },
    land: function () {
      if (!gate('land')) return;
      crack(0.26, 1800, 0.03);
      noise({ f: 900, f2: 200, dur: 0.12, vol: 0.34 });
      tone({ f: 150, f2: 70, type: 'sine', dur: 0.11, vol: 0.22 });
    },
    swing: function () {
      if (!gate('swing')) return;
      crack(0.24, 2600, 0.05);
      noise({ f: 600, f2: 3200, dur: 0.16, vol: 0.38, attack: 0.012 });
      tone({ f: 240, f2: 150, type: 'triangle', dur: 0.1, vol: 0.1 });
    },
    hit: function () {
      if (!gate('hit')) return;
      duckMusic(0.45, 260);
      crack(0.34, 2600, 0.045);
      noise({ f: 1600, f2: 400, dur: 0.13, vol: 0.28 });
      tone({ f: 190, f2: 62, type: 'sine', dur: 0.16, vol: 0.22 });
      tone({ f: 1400, f2: 900, type: 'square', dur: 0.06, vol: 0.1, cut: 3600 });
    },
    block: function () {
      if (!gate('block')) return;
      crack(0.42, 3200, 0.04);
      noise({ f: 2600, f2: 1200, dur: 0.11, vol: 0.26 });
      tone({ f: 900, f2: 620, type: 'square', dur: 0.08, vol: 0.16, cut: 3800 });
    },
    enemyHurt: function () {
      if (!gate('enemyHurt')) return;
      crack(0.24, 2200, 0.03);
      tone({ f: 420, f2: 210, type: 'sawtooth', dur: 0.13, vol: 0.2, cut: 2600 });
      noise({ f: 1200, dur: 0.07, vol: 0.14 });
    },
    enemyDeath: function () {
      if (!gate('enemyDeath')) return;
      duckMusic(0.6, 200);
      crack(0.34, 1800, 0.05);
      tone({ f: 330, f2: 70, type: 'sawtooth', dur: 0.3, vol: 0.24, cut: 2200 });
      noise({ f: 1400, f2: 200, dur: 0.24, vol: 0.2 });
    },
    stomp: function () {
      if (!gate('stomp')) return;
      crack(0.34, 2000, 0.04);
      noise({ f: 1200, dur: 0.12, vol: 0.36 });
      tone({ f: 240, f2: 90, type: 'square', dur: 0.14, vol: 0.24 });
    },
    gunshot: function () {
      if (!gate('gunshot')) return;
      crack(0.42, 3200, 0.03);
      noise({ f: 3200, f2: 500, dur: 0.13, vol: 0.4 });
      tone({ f: 190, f2: 55, type: 'square', dur: 0.12, vol: 0.26 });
      tone({ f: 900, f2: 300, type: 'sawtooth', dur: 0.06, vol: 0.12 });
    },
    throwStone: function () {
      if (!gate('throw')) return;
      crack(0.24, 2800, 0.04);
      noise({ f: 1400, f2: 3400, dur: 0.11, vol: 0.26 });
      tone({ f: 620, f2: 380, type: 'triangle', dur: 0.07, vol: 0.12 });
    },
    stoneBreak: function () {
      if (!gate('stoneBreak')) return;
      crack(0.5, 2600, 0.05);
      noise({ f: 2400, f2: 700, dur: 0.16, vol: 0.32 });
      tone({ f: 130, f2: 70, type: 'square', dur: 0.09, vol: 0.16 });
    },
    coin: function () {
      if (!gate('coin')) return;
      tone({ f: 1180, type: 'triangle', dur: 0.08, vol: 0.2 });
      tone({ f: 1760, type: 'triangle', dur: 0.12, vol: 0.15, delay: 0.05 });
    },
    star: function () {
      if (!gate('star')) return;
      [1046, 1318, 1568, 2093].forEach(function (f, i) {
        tone({ f: f, type: 'sine', dur: 0.16, vol: 0.1, delay: i * 0.055 });
      });
    },
    achievement: function () {
      if (!gate('achievement')) return;
      duckMusic(0.6, 420);
      [523, 659, 784, 1046].forEach(function (f, i) {
        tone({ f: f, type: 'triangle', dur: 0.22, vol: 0.14, delay: i * 0.09 });
      });
    },
    buy: function () {
      if (!gate('buy')) return;
      [880, 1108, 1318].forEach(function (f, i) {
        tone({ f: f, type: 'triangle', dur: 0.1, vol: 0.12, delay: i * 0.06 });
      });
      tone({ f: 1760, type: 'sine', dur: 0.24, vol: 0.09, delay: 0.19 });
    },
    spring: function () {
      if (!gate('spring')) return;
      tone({ f: 220, f2: 1020, type: 'sine', dur: 0.2, vol: 0.18 });
      tone({ f: 440, f2: 1600, type: 'triangle', dur: 0.16, vol: 0.08, delay: 0.03 });
    },
    crate: function () {
      if (!gate('crate')) return;
      crack(0.42, 2000, 0.05);
      noise({ f: 1800, f2: 600, dur: 0.18, vol: 0.3 });
      tone({ f: 180, f2: 70, type: 'square', dur: 0.12, vol: 0.16 });
    },
    plankCrack: function () {
      if (!gate('plankCrack')) return;
      crack(0.42, 1800, 0.05);
      noise({ f: 1100, f2: 1900, dur: 0.1, vol: 0.22 });
      tone({ f: 320, f2: 260, type: 'triangle', dur: 0.07, vol: 0.12 });
    },
    plankFall: function () {
      if (!gate('plankFall')) return;
      for (var i = 0; i < 3; i++) {
        noise({ f: 700 + i * 420, f2: 300, dur: 0.1, vol: 0.13 - i * 0.03, q: 0.9, delay: i * 0.06 });
      }
      tone({ f: 140, f2: 60, type: 'sine', dur: 0.2, vol: 0.1, delay: 0.16 });
    },
    checkpoint: function () {
      if (!gate('checkpoint')) return;
      [523, 659, 784].forEach(function (f, i) {
        tone({ f: f, type: 'triangle', dur: 0.16, vol: 0.14, delay: i * 0.075 });
      });
    },
    hurt: function () {
      if (!gate('hurt')) return;
      duckMusic(0.7, 200);
      tone({ f: 340, f2: 90, type: 'sawtooth', dur: 0.3, vol: 0.18, cut: 1800 });
      noise({ f: 700, dur: 0.15, vol: 0.11 });
    },
    death: function () {
      if (!gate('death')) return;
      duckMusic(0.35, 700);
      [392, 330, 262, 196].forEach(function (f, i) {
        tone({ f: f, f2: f * 0.92, type: 'sawtooth', dur: 0.34, vol: 0.15, delay: i * 0.16, cut: 1400 });
      });
      noise({ f: 400, f2: 120, dur: 0.8, vol: 0.1, q: 0.4 });
    },
    lose: function () { api.death(); },
    win: function () {
      if (!gate('win')) return;
      duckMusic(0.3, 900);
      [523, 659, 784, 1046, 1318].forEach(function (f, i) {
        tone({ f: f, type: 'triangle', dur: 0.26, vol: 0.16, delay: i * 0.095 });
      });
      tone({ f: 261, type: 'sine', dur: 0.9, vol: 0.11, delay: 0.1 });
    },
    bossHit: function () {
      if (!gate('bossHit')) return;
      duckMusic(0.35, 320);
      noise({ f: 300, dur: 0.28, vol: 0.26, q: 0.6 });
      tone({ f: 150, f2: 55, type: 'sawtooth', dur: 0.3, vol: 0.2 });
      tone({ f: 900, f2: 500, type: 'square', dur: 0.1, vol: 0.07, cut: 2600 });
    },
    bossDeath: function () {
      if (!gate('bossDeath')) return;
      duckMusic(0.2, 1400);
      tone({ f: 110, f2: 38, type: 'sawtooth', dur: 1.4, vol: 0.24, cut: 1200 });
      noise({ f: 500, f2: 90, dur: 1.2, vol: 0.2, q: 0.4 });
      [392, 330, 262].forEach(function (f, i) {
        tone({ f: f, type: 'triangle', dur: 0.5, vol: 0.12, delay: 0.3 + i * 0.22 });
      });
    },
    bossRoar: function () {
      if (!gate('bossRoar')) return;
      duckMusic(0.4, 500);
      tone({ f: 120, f2: 58, type: 'sawtooth', dur: 0.7, vol: 0.2, cut: 900 });
      noise({ f: 400, dur: 0.6, vol: 0.15, q: 0.4 });
    },
    glide: function () { if (!gate('glide')) return; noise({ f: 1800, dur: 0.32, vol: 0.22 }); },
    powerup: function () {
      if (!gate('powerup')) return;
      [523, 659, 784, 1046].forEach(function (f, i) {
        tone({ f: f, type: 'triangle', dur: 0.14, vol: 0.16, delay: i * 0.055 });
      });
    },
    shieldBreak: function () {
      if (!gate('shieldBreak')) return;
      tone({ f: 880, f2: 260, type: 'sine', dur: 0.24, vol: 0.18 });
      crack(0.32, 2600, 0.04);
    },
    setSfxVol: function (v) {
      sfxVol = Math.max(0, Math.min(1, +v));
      if (sfxBus) sfxBus.gain.value = sfxOn ? sfxVol : 0;
    },
    getSfxVol: function () { return sfxVol; },
    setMusicVol: function (v) {
      musicVol = Math.max(0, Math.min(1, +v));
      if (musicBus) musicBus.gain.value = musicOn ? 0.32 * musicVol : 0;
    },
    getMusicVol: function () { return musicVol; },
    select: function () { api.click(); }
  };

  return api;
})();
