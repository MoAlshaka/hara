/* حارة - game core: physics, entities, level state, input, loop */
(function () {
  'use strict';

  var VIEW_W = 960, VIEW_H = 540, TILE = 40, GRAV = 2600;
  var GRAV_UP = 2350, GRAV_DOWN = 3150, MAX_FALL = 1320, JUMP_BUFFER = 0.12, COYOTE = 0.10;
  var STEP = 1 / 120;

  var CHARS = {
    hasan: { id: 'hasan', name: 'حسن', tag: 'ولد الحارة', desc: 'متوازن، ونطة مزدوجة', speed: 340, jump: 900, jumps: 2, hearts: 3, glide: false, accel: 3400, airAccel: 2300, friction: 3000 },
    noor: { id: 'noor', name: 'نور', tag: 'البنت بالشال', desc: 'بتطير بالشال وهي نازلة', speed: 310, jump: 880, jumps: 1, hearts: 3, glide: true, accel: 3200, airAccel: 2150, friction: 2900 },
    cat: { id: 'cat', name: 'سمسم', tag: 'القط', desc: 'أسرع وأنطّ، بس قلبه أضعف', speed: 425, jump: 950, jumps: 2, hearts: 2, glide: false, accel: 4200, airAccel: 2900, friction: 3400 }
  };
  var CHAR_ORDER = ['hasan', 'noor', 'cat'];

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d', { alpha: false });
  var dpr = 1, scl = 1, offX = 0, offY = 0;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = window.innerWidth, h = window.innerHeight;
    /* keep the pixel count in a range every phone can fill at 60fps */
    var BUDGET = 2300000;
    if (w * h * dpr * dpr > BUDGET) dpr = Math.max(1, Math.sqrt(BUDGET / (w * h)));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    scl = h / VIEW_H;
    VIEW_W = Math.max(860, Math.round(w / scl));
    offX = (w - VIEW_W * scl) / 2;
    offY = 0;
    if (window.Hara) { window.Hara.VIEW_W = VIEW_W; window.Hara.VIEW_H = VIEW_H; }
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function () { setTimeout(resize, 120); });

  function saveGame() {
    var json = JSON.stringify(G.save);
    try { localStorage.setItem('hara_save_v1', json); } catch (e) { }
    try { if (window.HaraBridge && window.HaraBridge.setSave) window.HaraBridge.setSave(json); } catch (e) { }
  }
  function loadGame() {
    var def = { unlocked: 1, stars: {}, coins: 0, char: 'hasan', sound: true, music: true,
                sfxVol: 1, musicVol: 1, skin: 'classic', skins: { classic: 1 }, endlessBest: 0, tips: {},
                up: { heart: 0, swing: 0, jump: 0, power: 0 },
                best: {}, kills: 0, won: 0, earned: 0, noHit: 0, cp: null,
                ctl: { left: { x: 0.075, y: 0.74, r: 0.075 }, right: { x: 0.185, y: 0.74, r: 0.075 },
                       jump: { x: 0.905, y: 0.74, r: 0.105 }, strike: { x: 0.775, y: 0.80, r: 0.085 },
                       throw: { x: 0.79, y: 0.55, r: 0.07 }, pause: { x: 0.955, y: 0.19, r: 0.042 } } };
    try {
      var raw = localStorage.getItem('hara_save_v1');
      if (!raw && window.HaraBridge && window.HaraBridge.getSave) raw = window.HaraBridge.getSave();
      if (raw) {
        var s = JSON.parse(raw);
        for (var k in def) if (s[k] === undefined) s[k] = def[k];
        /* merge nested defaults so older saves never miss new keys */
        s.up = s.up || {};
        for (var uk in def.up) if (s.up[uk] === undefined) s.up[uk] = def.up[uk];
        s.ctl = s.ctl || {};
        for (var ck in def.ctl) if (!s.ctl[ck]) s.ctl[ck] = def.ctl[ck];
        s.skins = s.skins || { classic: 1 };
        s.skins.classic = 1;
        s.tips = s.tips || {};
        /* anyone who already cleared world 1 keeps their place now that 60 levels exist */
        var maxStar = -1;
        for (var sk in s.stars) if (isFinite(+sk)) maxStar = Math.max(maxStar, +sk);
        s.unlocked = Math.max(s.unlocked || 1, maxStar + 2, 1);
        return s;
      }
    } catch (e) { }
    return def;
  }

  var G = {
    screen: 'title', level: 0, t: 0, acc: 0, last: 0,
    cam: { x: 0, y: 0, tx: null, zoom: 1, zoomTo: 1 }, p: null, L: null,
    coins: 0, totalCoins: 0, particles: [], floats: [],
    shake: 0, bossDead: false, deadTime: 0,
    save: loadGame(), charId: 'hasan', paused: false, stars: 0,
    menuAnim: 0, winT: 0, overT: 0,
    /* juice: a hit freezes the world for a few frames, and a boss death slows time */
    hitStop: 0, slow: 1, slowT: 0, rings: [], sparks: []
  };
  G.charId = G.save.char || 'hasan';

  var input = { left: false, right: false, jump: false, jumpPressed: false, attack: false, attackPressed: false, throwPressed: false };

  function tileAt(tx, ty) {
    if (!isFinite(tx) || !isFinite(ty)) return '.';
    if (ty < 0) return '.';
    if (tx < 0 || tx >= G.L.w) return '#';
    if (ty >= G.L.h) return '.';
    return G.L.grid[ty][tx];
  }
  function isSolid(ch) { return ch === '#' || ch === 'X'; }
  function isOneWay(ch) { return ch === '=' || ch === 'c'; }
  function isHazard(ch) { return ch === '^' || ch === '~'; }

  function loadLevel(idx) {
    var def = window.LEVELS[idx];
    G.level = idx;
    G.bossDead = false;
    G.coins = 0;
    G.dmgTaken = 0;
    G.ammo = 0;     /* no gun and no rounds: both are found in the level */
    G.armed = false; /* he finds the pistol in the level, he does not start with it */
    G.shots = [];
    G.waves = [];
    G.powerups = [];
    G.buffs = { shield: false, magnet: 0, tea: 0 };
    G.tip = null; G.tipT = 0;
    G.endless = false;
    G.endlessDist = 0;
    G.combo = 0;
    G.comboT = 0;
    G.particles = [];
    G.floats = [];
    G.shake = 0;
    G.deadTime = 0;
    G._lastLand = -9;
    G.winT = 0;
    G.overT = 0;
    var grid = def.grid.map(function (row) { return row.slice(); });
    var L = {
      def: def, grid: grid, w: def.width, h: def.height, theme: def.theme,
      name: def.name, time: 0,
      coins: def.coins.map(function (c, i) { return { x: c.x * TILE + TILE / 2, y: c.y * TILE + TILE / 2, taken: false, ph: i * 0.7 }; }),
      enemies: [], moving: [], springs: [], checkpoints: [],
      goal: { x: def.goal.x * TILE, y: def.goal.y * TILE - 200, w: 40, h: 300, open: !def.bossLevel },
      boss: null, spawn: { x: def.start[0] * TILE, y: (def.start[1] + 1) * TILE }
    };
    def.dogs.forEach(function (d) {
      var g1 = groundUnder(grid, L.w, L.h, d.x * TILE + 4, 44, 30, (d.y + 1) * TILE);
      L.enemies.push({ type: 'dog', x: g1.x, y: g1.y, w: 44, h: 30, vx: -70, vy: 0, facing: -1, alive: true, t: Math.random() * 6, state: 'patrol', timer: 0, hp: 2, hurtT: 0, dying: 0, falling: false });
    });
    def.birds.forEach(function (b) {
      var by = b[1] * TILE;
      L.enemies.push({ type: 'bird', x: b[0] * TILE, y: by, w: 34, h: 26, vx: 60, vy: 0, facing: 1, alive: true, t: Math.random() * 6, baseY: by, rangeX: 3 * TILE, homeX: b[0] * TILE, state: 'hover', timer: 0, hp: 1, hurtT: 0, dying: 0, dvx: 0, dvy: 0 });
    });
    def.moving.forEach(function (m) {
      L.moving.push({ x: m.x * TILE, y: m.y * TILE, w: m.w * TILE, h: 16, ox: m.x * TILE, oy: m.y * TILE, axis: m.axis, range: m.range * TILE, speed: m.speed, ph: m.phase, dx: 0, dy: 0, t: 0 });
    });
    def.springs.forEach(function (s) { L.springs.push({ x: s.x * TILE, y: s.y * TILE, anim: 0 }); });
    /* planks over the void that give way shortly after you land on them */
    L.crumble = (def.crumble || []).map(function (c) { return { tx: c[0], ty: c[1], timer: -1, gone: false, back: 0 }; });
    (def.thugs || []).forEach(function (d) {
      var g2 = groundUnder(grid, L.w, L.h, d.x * TILE + 2, 40, 42, (d.y + 1) * TILE);
      L.enemies.push({ type: 'thug', x: g2.x, y: g2.y, w: 40, h: 42, vx: -60, vy: 0, facing: -1, alive: true, t: Math.random() * 6, state: 'patrol', timer: 0, hp: 3, hurtT: 0, dying: 0, falling: false });
    });
    (def.cats || []).forEach(function (d) {
      var g3 = groundUnder(grid, L.w, L.h, d.x * TILE + 4, 44, 30, (d.y + 1) * TILE);
      L.enemies.push({ type: 'blackcat', x: g3.x, y: g3.y, w: 44, h: 30, vx: -110, vy: 0, facing: -1, alive: true, t: Math.random() * 6, state: 'patrol', timer: 0, hp: 1, hurtT: 0, dying: 0, stole: 0, falling: false });
    });
    G.stonePickups = (def.stones || []).map(function (st2) { return { x: st2[0] * TILE + 20, y: st2[1] * TILE + 20, n: 8, taken: false }; });
    if (!G.stonePickups.length) G.stonePickups = placeStones(grid, L.w, L.h);
    G.stoneHint = 0;
    /* the pipe lies in the level: one early, then spares further on */
    G.pipePickups = placeStones(grid, L.w, L.h, [0.06, 0.34, 0.64, 0.88]).map(function (o, i) {
      return { x: o.x, y: o.y, taken: false, seen: false, first: i === 0 };
    });
    G.pipeHint = 0;
    /* place 2 fun power-ups along each non-boss level */
    if (!def.bossLevel) {
      var pKinds = ['shield', 'magnet', 'tea'];
      G.powerups = placeStones(grid, L.w, L.h, [0.28, 0.68]).map(function (o, i) {
        return { x: o.x, y: o.y - 18, kind: pKinds[(idx + i) % pKinds.length], taken: false, ph: i * 1.7 };
      });
    }
    def.checkpoints.forEach(function (c) { L.checkpoints.push({ x: c.x * TILE, y: c.y * TILE, active: false }); });
    if (def.boss) {
      var hp = def.bossHp || 3;
      L.boss = {
        x: def.boss[0] * TILE, y: def.boss[1] * TILE - 90, w: 96, h: 90, vx: 0, vy: 0,
        facing: -1, hp: hp, maxHp: hp, onGround: false, state: 'idle', timer: 1.6,
        walkPhase: 0, hurtT: 0, alive: true,
        kind: def.bossKind || 'dog', name: def.bossName || 'الزعيم',
        speed: 1 + ((def.world || 1) - 1) * 0.09
      };
    }
    G.L = L;
    G.totalCoins = L.coins.length;
    resetPlayer(true);
    G.cam.x = Math.max(0, Math.min(Math.max(0, L.w * TILE - VIEW_W), G.p.x - VIEW_W * 0.42));
    G.cam.y = Math.max(0, Math.min(Math.max(0, L.h * TILE - VIEW_H), G.p.y - VIEW_H * 0.58));
    G.cam.tx = null; G.cam.zoom = 1; G.cam.zoomTo = 1;
    G.hitStop = 0; G.slow = 1; G.slowT = 0; G.rings = []; G.sparks = [];
  }

  /* nothing that walks may stand in the air: drop its feet onto the first solid or
     one-way tile below, and if that column has none, slide sideways to one that has */
  function groundUnder(grid, w, h, x, wid, ht, feetY) {
    var tx = Math.max(0, Math.min(w - 1, Math.floor((x + wid / 2) / TILE)));
    var ty0 = Math.max(0, Math.min(h - 1, Math.floor(feetY / TILE)));
    var solidAt = function (gx, gy) {
      var ch = grid[gy][gx];
      return ch === '#' || ch === 'X' || ch === '=' || ch === 'c';
    };
    for (var ty = ty0; ty < h; ty++) {
      if (solidAt(tx, ty)) return { x: x, y: ty * TILE - ht };
    }
    for (var d = 1; d < 16; d++) {
      for (var sg = -1; sg <= 1; sg += 2) {
        var nx = tx + d * sg;
        if (nx < 1 || nx > w - 2) continue;
        for (var ny = ty0; ny < h; ny++) {
          if (solidAt(nx, ny)) return { x: nx * TILE + Math.max(0, (TILE - wid) / 2), y: ny * TILE - ht };
        }
      }
    }
    return { x: x, y: ty0 * TILE - ht };
  }

  /* stone piles on the ground he actually walks on: three or four spread across
     the level, always on a flat solid tile with clear air above it */
  function placeStones(grid, w, h, fractions) {
    var out = [];
    var targets = fractions || [0.16, 0.40, 0.63, 0.86];
    for (var ti = 0; ti < targets.length; ti++) {
      var want = Math.round(w * targets[ti]);
      var found = -1;
      for (var d = 0; d < 14 && found < 0; d++) {
        for (var side = 0; side < 2 && found < 0; side++) {
          var tx = want + (side === 0 ? d : -d);
          if (tx < 3 || tx > w - 4) continue;
          /* the surface is the FIRST solid from the top of the lower band: that is
             the floor he walks on, not the bottom row of the block */
          var surf = -1;
          for (var ty = Math.floor(h * 0.55); ty < h; ty++) {
            if (grid[ty][tx] === '#' || grid[ty][tx] === 'X') { surf = ty; break; }
          }
          if (surf < 0) continue;
          if (grid[surf - 1][tx] !== '.' || grid[surf - 2][tx] !== '.') continue;
          var near = false;
          for (var k = 0; k < out.length; k++) if (Math.abs(out[k].x - (tx * TILE + 20)) < TILE * 7) near = true;
          if (near) continue;
          found = tx;
          out.push({ x: tx * TILE + TILE / 2, y: (surf - 1) * TILE + TILE / 2, n: 3, taken: false });
        }
      }
    }
    return out;
  }

  function resetPlayer(full) {
    var c = CHARS[G.charId];
    var sp = G.L.spawn;
    var bonus = (G.save.up && G.save.up.heart) || 0;
    var hearts = full ? c.hearts + bonus : (G.p ? G.p.hearts : c.hearts + bonus);
    G.p = {
      x: sp.x, y: sp.y - 54, w: 30, h: 54, vx: 0, vy: 0,
      onGround: false, jumpsLeft: c.jumps + ((G.save.up && G.save.up.jump) || 0),
      power: 1 + ((G.save.up && G.save.up.power) || 0),
      facing: 1, phase: 0, run: 0, air: true, atk: 0, atkHit: false,
      glide: false, invuln: 0, hearts: hearts, dead: false, deadT: 0,
      coyote: 0, jumpHeld: false, cut: false, landT: 0, onPlat: null, jumpBuf: 0, stepT: 0, jumpAt: 0,
      stretch: 0, wasRun: false, cool: 0, fire: 0, recoil: 0, throwCool: 0
    };
  }

  function showTip(key, text) {
    if (key && G.save.tips && G.save.tips[key]) return;
    if (key) { G.save.tips = G.save.tips || {}; G.save.tips[key] = 1; saveGame(); }
    G.tip = text;
    G.tipT = 4.2;
  }

  /* endless rooftop run: long procedural marathon with rising speed & power-ups */
  function startEndless() {
    var base = window.LEVELS[Math.floor(Math.random() * 10)];
    var W = 380, H = 15, GROUND = 13;
    var grid = [];
    for (var y = 0; y < H; y++) grid.push(new Array(W).fill('.'));
    var x = 0;
    var coins = [], dogs = [], birds = [], thugs = [], springs = [], crates = [];
    function fillG(x0, len) {
      for (var xx = x0; xx < Math.min(W, x0 + len); xx++) {
        grid[GROUND][xx] = '#'; grid[GROUND + 1][xx] = '#';
      }
    }
    fillG(0, 14); x = 14;
    while (x < W - 20) {
      var r = Math.random();
      if (r < 0.25) {
        var gw = 3 + (Math.random() < 0.45 ? 1 : 0);
        for (var ci = 0; ci < gw; ci++) coins.push({ x: (x + ci) * TILE + 20, y: 10 * TILE + 20, taken: false, ph: ci * 0.6 });
        x += gw;
        var fl = 6 + Math.floor(Math.random() * 5);
        fillG(x, fl);
        if (Math.random() < 0.65) dogs.push(x + Math.floor(fl / 2));
        x += fl;
      } else if (r < 0.48) {
        fillG(x, 8);
        grid[12][x + 3] = '^';
        if (Math.random() < 0.45) grid[12][x + 4] = '^';
        coins.push({ x: (x + 3) * TILE + 20, y: 9 * TILE + 20, taken: false, ph: 1 });
        coins.push({ x: (x + 4) * TILE + 20, y: 9 * TILE + 20, taken: false, ph: 2 });
        x += 8;
      } else if (r < 0.68) {
        fillG(x, 3);
        grid[11][x + 3] = '='; grid[11][x + 4] = '='; grid[11][x + 5] = '=';
        grid[9][x + 7] = '='; grid[9][x + 8] = '='; grid[9][x + 9] = '=';
        coins.push({ x: (x + 4) * TILE + 20, y: 9 * TILE + 20, taken: false, ph: 0 });
        coins.push({ x: (x + 8) * TILE + 20, y: 7 * TILE + 20, taken: false, ph: 1 });
        birds.push([x + 6, 6]);
        x += 11;
        fillG(x, 6);
        x += 6;
      } else if (r < 0.85) {
        fillG(x, 9);
        grid[12][x + 3] = 'X';
        if (Math.random() < 0.5) grid[11][x + 3] = 'X';
        if (Math.random() < 0.55) thugs.push(x + 6);
        else dogs.push(x + 6);
        x += 9;
      } else {
        fillG(x, 4);
        springs.push([x + 2, 12]);
        x += 7;
        fillG(x, 7);
        for (var sc = 0; sc < 4; sc++) coins.push({ x: (x - 4 + sc) * TILE + 20, y: 8 * TILE + 20, taken: false, ph: sc });
        x += 7;
      }
    }
    fillG(W - 20, 20);
    G.level = 0;
    G.bossDead = false; G.coins = 0; G.dmgTaken = 0;
    G.ammo = 6; G.armed = true;
    G.shots = []; G.waves = []; G.particles = []; G.floats = [];
    G.buffs = { shield: true, magnet: 0, tea: 0 };
    G.endless = true; G.endlessDist = 0;
    G.combo = 0; G.comboT = 0; G.shake = 0; G.deadTime = 0;
    var themes = ['sunset', 'night', 'market', 'nile', 'pyramid', 'citadel'];
    var L = {
      def: { name: 'السطوح بلا نهاية', worldName: 'تحدي مفتوح', world: 3, diff: 1.45, bossLevel: false },
      grid: grid, w: W, h: H, theme: themes[Math.floor(Math.random() * themes.length)],
      name: 'السطوح بلا نهاية', time: 0,
      coins: coins, enemies: [], moving: [], springs: springs.map(function (s) { return { x: s[0] * TILE, y: s[1] * TILE, anim: 0 }; }),
      checkpoints: [], crumble: [],
      goal: { x: (W - 6) * TILE, y: 12 * TILE - 200, w: 40, h: 300, open: true },
      boss: null, spawn: { x: 4 * TILE, y: GROUND * TILE }
    };
    dogs.forEach(function (dx) {
      var g1 = groundUnder(grid, W, H, dx * TILE + 4, 44, 30, GROUND * TILE);
      L.enemies.push({ type: 'dog', x: g1.x, y: g1.y, w: 44, h: 30, vx: -90, vy: 0, facing: -1, alive: true, t: Math.random() * 6, state: 'patrol', timer: 0, hp: 2, hurtT: 0, dying: 0, falling: false });
    });
    thugs.forEach(function (tx) {
      var g2 = groundUnder(grid, W, H, tx * TILE + 2, 40, 42, GROUND * TILE);
      L.enemies.push({ type: 'thug', x: g2.x, y: g2.y, w: 40, h: 42, vx: -70, vy: 0, facing: -1, alive: true, t: Math.random() * 6, state: 'patrol', timer: 0, hp: 3, hurtT: 0, dying: 0, falling: false });
    });
    birds.forEach(function (b) {
      L.enemies.push({ type: 'bird', x: b[0] * TILE, y: b[1] * TILE, w: 34, h: 26, vx: 75, vy: 0, facing: 1, alive: true, t: Math.random() * 6, baseY: b[1] * TILE, rangeX: 3 * TILE, homeX: b[0] * TILE, state: 'hover', timer: 0, hp: 1, hurtT: 0, dying: 0, dvx: 0, dvy: 0 });
    });
    G.stonePickups = placeStones(grid, W, H, [0.12, 0.28, 0.45, 0.62, 0.78, 0.90]);
    G.pipePickups = [];
    var pKinds = ['shield', 'magnet', 'tea'];
    G.powerups = placeStones(grid, W, H, [0.15, 0.35, 0.55, 0.75, 0.88]).map(function (o, i) {
      return { x: o.x, y: o.y - 18, kind: pKinds[i % 3], taken: false, ph: i * 1.4 };
    });
    G.L = L; G.totalCoins = coins.length;
    resetPlayer(true);
    G.cam.x = 0; G.cam.y = Math.max(0, L.h * TILE - VIEW_H);
    G.cam.tx = null; G.cam.zoom = 1; G.cam.zoomTo = 1;
    setScreen('play');
    G.paused = false;
    Sfx.resume();
    showTip(null, 'اجري لأبعد مسافة واكسر رقمك القياسي!');
  }

  /* one theme per world: الحارة، السوق، الكورنيش، الصحراء، الأهرامات، القلعة */
  function musicFor() {
    if (G.L && G.L.def && G.L.def.bossLevel) return 'boss';
    return 'w' + Math.floor((G.level || 0) / 10);
  }

  function setScreen(s) {
    G.screen = s;
    clearTouch();
    if (s === 'play') { Sfx.resume(); Sfx.startMusic(musicFor()); }
    else if (s === 'title' || s === 'map' || s === 'chars' || s === 'shop' || s === 'stats' || s === 'controls') {
      Sfx.resume();
      Sfx.startMusic('title');
    }
  }

  function startLevel(idx) {
    loadLevel(idx);
    /* if he left off at a checkpoint in this level, put him back on it */
    var cp2 = G.save.cp;
    if (cp2 && cp2.level === idx && cp2.x != null) {
      G.p.x = cp2.x; G.p.y = cp2.y; G.p.vx = 0; G.p.vy = 0;
    }
    setScreen('play');
    G.paused = false;
    Sfx.resume();
  }

  function buzz(ms) {
    try { if (navigator.vibrate && touchSeen) navigator.vibrate(ms); } catch (e) { }
  }

  function burst(x, y, n, color, spd, life) {
    var room = 200 - G.particles.length;
    if (room <= 0) return;
    if (n > room) n = room;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = (0.3 + Math.random()) * (spd || 200);
      G.particles.push({
        x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60,
        life: life || 0.6, max: life || 0.6, color: color || '#f5c945',
        size: 2 + Math.random() * 3, grav: 900
      });
    }
  }
  function floatText(x, y, text, color) {
    G.floats.push({ x: x, y: y, text: text, color: color || '#ffe9a8', life: 0.9, max: 0.9 });
  }

  /* the half second around a hit is what makes it feel heavy: the world holds
     still, a ring and a spark pop at the contact point, shards fly, the camera
     kicks, and a kill holds longer than a plain hit */
  function freeze(sec) { if (sec > G.hitStop) G.hitStop = sec; }

  function shards(x, y, n, color, dir, spd) {
    var room = 240 - G.particles.length;
    if (room <= 0) return;
    if (n > room) n = room;
    for (var i = 0; i < n; i++) {
      var a = (dir ? (dir > 0 ? -0.35 : Math.PI + 0.35) : Math.random() * 6.283) + (Math.random() - 0.5) * 2.1;
      var s = (0.5 + Math.random()) * (spd || 300);
      G.particles.push({
        x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80,
        life: 0.3 + Math.random() * 0.28, max: 0.58, color: color || '#ffd166',
        size: 2 + Math.random() * 3.2, grav: 1300,
        rot: Math.random() * 6.283, spin: (Math.random() - 0.5) * 20
      });
    }
  }

  function impact(x, y, kind, dir) {
    var kill = kind === 'kill', boss = kind === 'boss', block = kind === 'block', big = kind === 'bosskill';
    shards(x, y, big ? 26 : boss ? 14 : kill ? 18 : block ? 9 : 11,
      block ? '#dfe7ee' : '#ffd166', dir, big ? 430 : boss ? 340 : 300);
    G.rings.push({ x: x, y: y, r: 5, max: big ? 64 : boss ? 46 : kill ? 40 : 26,
      life: big ? 0.42 : 0.26, maxLife: big ? 0.42 : 0.26, color: block ? '#dfe7ee' : '#fff6d8' });
    G.sparks.push({ x: x, y: y, life: big ? 0.24 : 0.13, max: big ? 0.24 : 0.13,
      rot: Math.random() * 6.283, size: big ? 42 : boss ? 28 : kill ? 24 : 17 });
    G.shake = Math.max(G.shake, big ? 14 : boss ? 10 : kill ? 9 : block ? 3 : 6);
    freeze(big ? 0.18 : boss ? 0.10 : kill ? 0.085 : block ? 0.035 : 0.05);
    if (big) { G.slow = 0.34; G.slowT = 1.35; G.cam.zoomTo = 1.22; }
  }

  function collideX(dx) {
    var p = G.p;
    p.x += dx;
    var x0 = Math.floor(p.x / TILE), x1 = Math.floor((p.x + p.w - 1) / TILE);
    var y0 = Math.floor(p.y / TILE), y1 = Math.floor((p.y + p.h - 1) / TILE);
    for (var ty = y0; ty <= y1; ty++) {
      for (var tx = x0; tx <= x1; tx++) {
        if (isSolid(tileAt(tx, ty))) {
          if (dx > 0) { p.x = tx * TILE - p.w; p.vx = 0; }
          else if (dx < 0) { p.x = (tx + 1) * TILE; p.vx = 0; }
          return true;
        }
      }
    }
    return false;
  }

  function collideY(dy) {
    var p = G.p;
    var prevBottom = p.y + p.h;
    p.y += dy;
    var x0 = Math.floor(p.x / TILE), x1 = Math.floor((p.x + p.w - 1) / TILE);
    var y0 = Math.floor(p.y / TILE), y1 = Math.floor((p.y + p.h - 1) / TILE);
    p.onGround = false;
    for (var ty = y0; ty <= y1; ty++) {
      for (var tx = x0; tx <= x1; tx++) {
        var ch = tileAt(tx, ty);
        if (isSolid(ch)) {
          if (dy > 0) {
            p.y = ty * TILE - p.h; p.vy = 0; p.onGround = true;
            if (ch === 'X' && prevBottom < ty * TILE - 2 && Math.abs(dy) > 6) breakCrate(tx, ty);
          } else if (dy < 0) {
            p.y = (ty + 1) * TILE; p.vy = 0;
            if (ch === 'X') breakCrate(tx, ty);
          }
          return true;
        }
        if (isOneWay(ch) && dy > 0 && prevBottom <= ty * TILE + 6) {
          p.y = ty * TILE - p.h; p.vy = 0; p.onGround = true;
          return true;
        }
      }
    }
    for (var i = 0; i < G.L.moving.length; i++) {
      var m = G.L.moving[i];
      if (dy > 0 && prevBottom <= m.y + 10 && p.x + p.w > m.x + 2 && p.x < m.x + m.w - 2) {
        if (p.y + p.h >= m.y && p.y + p.h <= m.y + m.h + 14) {
          p.y = m.y - p.h; p.vy = 0; p.onGround = true; p.onPlat = m;
          return true;
        }
      }
    }
    return false;
  }

  function breakCrate(tx, ty) {
    if (G.L.grid[ty][tx] !== 'X') return;
    G.L.grid[ty][tx] = '.';
    var cx = tx * TILE + 20, cy = ty * TILE + 20;
    burst(cx, cy, 12, '#b07a3f', 240, 0.55);
    Sfx.crate();
    G.shake = Math.max(G.shake, 3);
    /* secret crate surprise: bonus coins, ammo, heart, or power-up */
    var r = Math.random();
    var ch = CHARS[G.charId];
    var maxH = ch.hearts + ((G.save.up && G.save.up.heart) || 0);
    if (r < 0.24 && G.p && G.p.hearts < maxH) {
      G.p.hearts++;
      Sfx.powerup();
      floatText(cx, cy - 12, '+١ قلب!', '#ff7a7a');
      burst(cx, cy, 10, '#ff6a5a', 180, 0.5);
    } else if (r < 0.48) {
      var kinds = ['shield', 'magnet', 'tea'];
      G.powerups = G.powerups || [];
      G.powerups.push({ x: cx, y: cy - 12, kind: kinds[Math.floor(Math.random() * kinds.length)], taken: false, ph: Math.random() * 6 });
      floatText(cx, cy - 14, 'هدية!', '#8bd450');
    } else if (r < 0.76) {
      G.coins += 3;
      Sfx.coin();
      floatText(cx, cy - 12, '+٣ عملات!', '#f5c945');
    } else {
      G.ammo = (G.ammo || 0) + 4;
      Sfx.coin();
      floatText(cx, cy - 12, '+٤ رصاص!', '#cfe3ff');
    }
  }

  function hurtPlayer(fromX) {
    var p = G.p;
    if (p.invuln > 0 || p.dead) return;
    /* shield power-up absorbs the hit cleanly */
    if (G.buffs && G.buffs.shield) {
      G.buffs.shield = false;
      p.invuln = 1.3;
      p.vy = -340;
      p.vx = (fromX != null && fromX > p.x) ? -200 : 200;
      Sfx.shieldBreak();
      G.shake = 6;
      burst(p.x + p.w / 2, p.y + p.h / 2, 16, '#5cd6ff', 260, 0.55);
      floatText(p.x + p.w / 2, p.y - 10, 'الدرع حماك!', '#7ce3ff');
      return;
    }
    if (p.hearts <= 0) { killPlayer(); return; }
    p.hearts--;
    G.dmgTaken = (G.dmgTaken || 0) + 1;
    Sfx.hurt();
    freeze(0.04);
    G.shake = 8;
    burst(p.x + p.w / 2, p.y + p.h / 2, 10, '#ff6a5a', 220, 0.5);
    if (p.hearts <= 0) { killPlayer(true); return; }
    floatText(p.x + p.w / 2, p.y - 6, 'قلب ضاع', '#ff9a8a');
    p.invuln = 1.6;
    p.vy = -420;
    p.vx = (fromX != null && fromX > p.x) ? -220 : 220;
  }

  /* a death always costs one heart, and the heart stays lost for the level */
  function killPlayer(counted) {
    var p = G.p;
    if (p.dead) return;
    if (!counted && p.hearts > 0) p.hearts--;
    p.dead = true;
    p.deadT = 0;
    p.vy = -520;
    G.shake = 10;
    Sfx.death();
    G.slow = 0.5; G.slowT = 0.4;
    G.deadTime = 0;
    floatText(p.x + p.w / 2, p.y - 10, p.hearts > 0 ? 'فاضل ' + p.hearts : 'خلصوا', '#ff8a7a');
  }

  function respawn() {
    var c = CHARS[G.charId];
    var bonus = (G.save.up && G.save.up.heart) || 0;
    var maxH = c.hearts + bonus;
    var cp = null;
    G.L.checkpoints.forEach(function (c2) { if (c2.active) cp = c2; });
    var p = G.p;
    p.dead = false;
    p.deadT = 0;
    p.hearts = Math.max(0, Math.min(maxH, p.hearts));
    p.invuln = 1.6;
    p.vx = 0; p.vy = 0;
    p.onGround = false;
    if (cp) { p.x = cp.x; p.y = cp.y + TILE - p.h; }
    else { p.x = G.L.spawn.x; p.y = G.L.spawn.y - p.h; }
  }

  /* after losing every heart: carry on from the last checkpoint with full hearts */
  function continueLevel() {
    var c = CHARS[G.charId];
    var bonus = (G.save.up && G.save.up.heart) || 0;
    var p = G.p;
    var cp = null;
    G.L.checkpoints.forEach(function (c2) { if (c2.active) cp = c2; });
    p.hearts = c.hearts + bonus;
    p.dead = false;
    p.deadT = 0;
    p.invuln = 1.8;
    p.vx = 0; p.vy = 0;
    p.onGround = false;
    if (cp) { p.x = cp.x; p.y = cp.y + TILE - p.h; }
    else { p.x = G.L.spawn.x; p.y = G.L.spawn.y - p.h; }
    G.deadTime = 0;
    G.overT = 0;
    G.paused = false;
    G.waves = [];
    setScreen('play');
    Sfx.resume();
    burst(p.x + p.w / 2, p.y + p.h / 2, 16, '#8bd450', 200, 0.7);
  }

  /* achievements: each one fires its own fanfare the first time it is earned */
  function checkAch() {
    var sv = G.save;
    if (!sv.ach) sv.ach = {};
    var fresh = false;
    var give = function (k) { if (!sv.ach[k]) { sv.ach[k] = 1; fresh = true; } };
    var starCount = 0, perfect = 0;
    for (var k in sv.stars) { starCount += sv.stars[k]; if (sv.stars[k] >= 3) perfect++; }
    if ((sv.won || 0) >= 1) give('first');
    if ((sv.won || 0) >= 10) give('ten');
    if (perfect >= 1) give('perfect');
    if ((sv.kills || 0) >= 50) give('hunter');
    if ((sv.earned || 0) >= 500) give('rich');
    if (starCount >= 30) give('stars30');
    if (fresh) {
      Sfx.achievement();
      if (G.p) floatText(G.p.x + G.p.w / 2, G.p.y - 26, 'إنجاز جديد!', '#f5c945');
    }
    return fresh;
  }

  function completeLevel() {
    if (G.screen !== 'play') return;
    var idx = G.level;
    G.stars = 1 + (G.coins >= G.totalCoins ? 1 : 0) + ((G.dmgTaken || 0) === 0 ? 1 : 0);
    G.save.stars[idx] = Math.max(G.save.stars[idx] || 0, G.stars);
    G.save.coins = (G.save.coins || 0) + G.coins;
    G.save.earned = (G.save.earned || 0) + G.coins;
    G.save.won = (G.save.won || 0) + 1;
    if ((G.dmgTaken || 0) === 0) G.save.noHit = (G.save.noHit || 0) + 1;
    if (!G.save.best) G.save.best = {};
    G.winTime = +G.L.time.toFixed(1);
    G.isNewBest = !G.save.best[idx] || G.winTime < G.save.best[idx];
    if (G.isNewBest) G.save.best[idx] = G.winTime;
    G.save.cp = null;
    if (G.save.unlocked < idx + 2) G.save.unlocked = Math.min(window.LEVELS.length, idx + 2);
    saveGame();
    checkAch();
    Sfx.star();
    Sfx.win();
    Sfx.stopMusic();
    G.winT = 0;
    setScreen('win');
    for (var i = 0; i < 40; i++) {
      burst(G.p.x + 13, G.p.y + 20, 1, ['#f5c945', '#ff8a5a', '#8bd450', '#5bc0de'][i % 4], 300, 1.2);
    }
  }

  function update(dt) {
    G.t += dt;
    G.menuAnim += dt;
    if (G.slowT > 0) {
      G.slowT -= dt;
      if (G.slowT <= 0) { G.slow = 1; G.cam.zoomTo = 1; }
    }
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 26);
    updateParticles(dt);
    if (G.screen === 'play' && !G.paused) updatePlay(dt);
    if (G.screen === 'win') G.winT += dt;
    if (G.screen === 'over') G.overT += dt;
  }

  function updateParticles(dt) {
    for (var i = G.particles.length - 1; i >= 0; i--) {
      var p = G.particles[i];
      p.vy += p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) G.particles.splice(i, 1);
    }
    for (var j = G.floats.length - 1; j >= 0; j--) {
      var f = G.floats[j];
      f.y -= 42 * dt; f.life -= dt;
      if (f.life <= 0) G.floats.splice(j, 1);
    }
    for (var ri = G.rings.length - 1; ri >= 0; ri--) {
      G.rings[ri].life -= dt;
      if (G.rings[ri].life <= 0) G.rings.splice(ri, 1);
    }
    for (var si = G.sparks.length - 1; si >= 0; si--) {
      G.sparks[si].life -= dt;
      if (G.sparks[si].life <= 0) G.sparks.splice(si, 1);
    }
  }

  function updatePlay(dt) {
    var p = G.p, c = CHARS[G.charId], L = G.L;
    L.time += dt;

    /* moving platforms always move */
    for (var mi = 0; mi < L.moving.length; mi++) {
      var m = L.moving[mi];
      m.t += dt;
      var prevX = m.x, prevY = m.y;
      var off = Math.sin(m.t * (m.speed / 60) + m.ph) * m.range;
      if (m.axis === 'x') m.x = m.ox + off; else m.y = m.oy + off;
      m.dx = m.x - prevX; m.dy = m.y - prevY;
    }

    if (p.dead) {
      p.deadT += dt;
      p.vy += GRAV * dt;
      p.y += p.vy * dt;
      G.deadTime += dt;
      if (G.deadTime > 1.1) {
        if (p.hearts <= 0 || G.endless) {
          if (G.endless) {
            var bonusC = Math.floor((G.endlessDist || 0) / 25) + G.coins;
            G.save.coins = (G.save.coins || 0) + bonusC;
            G.save.earned = (G.save.earned || 0) + bonusC;
            if ((G.endlessDist || 0) > (G.save.endlessBest || 0)) G.save.endlessBest = G.endlessDist;
            saveGame();
          }
          setScreen('over'); Sfx.stopMusic();
        }
        else respawn();
      }
      return;
    }

    if (G.endless) {
      G.endlessDist = Math.max(G.endlessDist || 0, Math.floor((p.x - L.spawn.x) / TILE));
    }
    if (G.tipT > 0) { G.tipT -= dt; if (G.tipT <= 0) G.tip = null; }
    if (G.buffs) {
      if (G.buffs.magnet > 0) G.buffs.magnet = Math.max(0, G.buffs.magnet - dt);
      if (G.buffs.tea > 0) {
        G.buffs.tea = Math.max(0, G.buffs.tea - dt);
        if (Math.random() < 0.25) burst(p.x + p.w / 2, p.y + p.h * 0.6, 1, '#ffe08a', 60, 0.28);
      }
    }

    var teaMul = (G.buffs && G.buffs.tea > 0) ? 1.24 : 1;
    var jumpMul = (G.buffs && G.buffs.tea > 0) ? 1.09 : 1;
    var dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var maxSpd = c.speed * teaMul;
    var target = dir * maxSpd;
    var acc = (p.onGround ? c.accel : c.airAccel) * teaMul;
    if (dir !== 0) {
      p.vx += Math.sign(target - p.vx) * acc * dt;
      if (Math.abs(p.vx) > maxSpd) p.vx = Math.sign(p.vx) * maxSpd;
      p.facing = dir;
    } else {
      var fr = (p.onGround ? (c.friction || 2800) : 900) * dt;
      if (Math.abs(p.vx) <= fr) p.vx = 0; else p.vx -= Math.sign(p.vx) * fr;
    }

    if (p.onGround) { p.jumpsLeft = c.jumps + ((G.save.up && G.save.up.jump) || 0); p.coyote = COYOTE; p.cut = false; }
    else p.coyote = Math.max(0, p.coyote - dt);

    /* a jump pressed just before landing still counts: no more dropped inputs */
    if (input.jumpPressed) p.jumpBuf = JUMP_BUFFER;
    else p.jumpBuf = Math.max(0, p.jumpBuf - dt);

    if (p.jumpBuf > 0) {
      if (p.onGround || p.coyote > 0) {
        p.vy = -c.jump * jumpMul; p.onGround = false; p.coyote = 0; p.jumpBuf = 0;
        p.jumpAt = G.t;
        p.jumpsLeft = c.jumps + ((G.save.up && G.save.up.jump) || 0) - 1;
        p.jumpHeld = true;
        p.stretch = 0.22; p.landT = 0;
        Sfx.jump();
        buzz(9);
        burst(p.x + p.w / 2, p.y + p.h, 5, 'rgba(255,255,255,0.7)', 90, 0.3);
      } else if (p.jumpsLeft > 0) {
        p.vy = -c.jump * jumpMul * 0.88;
        p.jumpsLeft--;
        p.jumpBuf = 0;
        p.jumpAt = G.t;
        p.jumpHeld = true;
        p.stretch = 0.2;
        Sfx.doubleJump();
        burst(p.x + p.w / 2, p.y + p.h, 9, '#ffe9a8', 170, 0.35);
      }
    }
    /* release early = shorter hop; a quick tap still gets a real jump */
    if (!input.jump && p.vy < -360 && !p.cut && (G.t - (p.jumpAt || 0)) > 0.055) { p.vy = -360; p.cut = true; }
    if (p.vy >= 0) p.jumpHeld = false;

    p.glide = false;
    if (c.glide && !p.onGround && p.vy > 40 && input.jump) {
      p.vy = Math.min(p.vy, 118);
      p.glide = true;
      p.vx += p.facing * 60 * dt;
      if (p.vx > c.speed * 1.08) p.vx = c.speed * 1.08;
      if (Math.random() < 0.2) burst(p.x + p.w / 2 - p.facing * 14, p.y + 20, 1, 'rgba(255,205,225,0.75)', 40, 0.4);
    }
    /* rise lighter than fall: jumps read crisp instead of floaty */
    p.vy += (p.vy < 0 ? GRAV_UP : GRAV_DOWN) * dt;
    if (p.vy > MAX_FALL) p.vy = MAX_FALL;

    var wasGround = p.onGround;
    p.onPlat = null;
    collideX(p.vx * dt);
    collideY(p.vy * dt);
    if (p.onPlat) { p.x += p.onPlat.dx; p.y += p.onPlat.dy; }

    /* stand firm: if a surface is within a pixel and a half of the soles, keep him on it.
       without this the ground flag flickered on and off, which made the walk pose play
       while standing still and fired a landing sound every other frame. */
    if (!p.onGround && p.vy >= 0) {
      var pbx0 = Math.floor(p.x / TILE), pbx1 = Math.floor((p.x + p.w - 1) / TILE);
      var pby = p.y + p.h;
      var pty = Math.floor((pby + 1.6) / TILE);
      var ptop = pty * TILE;
      if (pby >= ptop - 1.6) {
        for (var ptx = pbx0; ptx <= pbx1; ptx++) {
          var pch = tileAt(ptx, pty);
          if (isSolid(pch) || isOneWay(pch)) {
            p.y = ptop - p.h; p.vy = 0; p.onGround = true;
            break;
          }
        }
      }
    }

    if (!wasGround && p.onGround && G.t - (G._lastLand || -9) > 0.14) {
      G._lastLand = G.t;
      Sfx.land();
      buzz(5);
      burst(p.x + p.w / 2, p.y + p.h, 6, 'rgba(230,220,200,0.85)', 95, 0.32);
      p.landT = 0.14;
      p.stretch = 0;
    }
    if (p.landT > 0) p.landT -= dt;
    if (p.stretch > 0) p.stretch = Math.max(0, p.stretch - dt * 1.6);

    p.air = !p.onGround;
    var spd = Math.abs(p.vx);
    p.run = Math.min(1, spd / 200);
    p.phase += dt * (6 + spd * 0.035);
    /* a puff at the feet on the first frame of a run, and again at full sprint */
    if (p.onGround && spd > 60) {
      if (!p.wasRun) burst(p.x + p.w / 2 - p.facing * 8, p.y + p.h, 4, 'rgba(225,215,195,0.7)', 70, 0.26);
      else if (spd > 300 && Math.random() < 0.16) burst(p.x + p.w / 2 - p.facing * 10, p.y + p.h - 2, 1, 'rgba(225,215,195,0.5)', 45, 0.22);
    }
    p.wasRun = p.onGround && spd > 60;
    if (p.invuln > 0) p.invuln -= dt;

    var fx = Math.floor((p.x + p.w / 2) / TILE), fy = Math.floor((p.y + p.h - 4) / TILE);
    if (isHazard(tileAt(fx, fy))) {
      Sfx.hurt();
      impact(p.x + p.w / 2, p.y + p.h, 'kill', 0);
      burst(p.x + p.w / 2, p.y + p.h, 12, '#ff6a5a', 240, 0.5);
      killPlayer();
    }
    /* throw button: hurls a heavy spinning Egyptian brick in an arc (breaks crates & thug blocks!) */
    if (p.throwCool > 0) p.throwCool -= dt;
    if (input.throwPressed && !p.dead && p.throwCool <= 0) {
      p.throwCool = 0.52;
      G.shots.push({
        x: p.x + p.w / 2 + p.facing * 18, y: p.y + 18,
        vx: p.facing * 500, vy: -260, life: 1.4, kind: 'brick', rot: 0
      });
      Sfx.swing();
    }
    input.throwPressed = false;
    /* combo timer decays after 2.6 seconds without a kill */
    if (G.comboT > 0) {
      G.comboT -= dt;
      if (G.comboT <= 0) G.combo = 0;
    }

    /* boss projectiles & shockwaves */
    if (G.waves && G.waves.length) {
      for (var wi = G.waves.length - 1; wi >= 0; wi--) {
        var wv = G.waves[wi];
        if (wv.kind === 'fruit' || wv.kind === 'rock') wv.vy = (wv.vy || 0) + 1200 * dt;
        wv.x += (wv.vx || 0) * dt;
        wv.y += (wv.vy || 0) * dt;
        wv.life -= dt;
        if (wv.kind === 'fruit') {
          var fty = Math.floor((wv.y + 12) / TILE);
          if (wv.vy > 0 && isSolid(tileAt(Math.floor(wv.x / TILE), fty))) {
            wv.y = fty * TILE - 12;
            wv.vy = -Math.abs(wv.vy) * 0.72;
          }
        }
        if (wv.life <= 0 || wv.x < -60 || wv.x > L.w * TILE + 60 || wv.y > L.h * TILE + 80) {
          G.waves.splice(wi, 1);
          continue;
        }
        if (Math.random() < 0.30) burst(wv.x, wv.y + 8, 1, wv.kind === 'venom' ? '#7dff5a' : '#ffb35a', 60, 0.2);
        var rad = wv.kind === 'rock' ? 16 : 13;
        if (!p.dead && p.x + p.w > wv.x - rad && p.x < wv.x + rad && p.y + p.h > wv.y - rad && p.y < wv.y + rad + 6) {
          hurtPlayer(wv.x);
          G.waves.splice(wi, 1);
        }
      }
    }

    for (var sh = G.shots.length - 1; sh >= 0; sh--) {
      var shot = G.shots[sh];
      if (shot.kind !== 'bullet') {
        shot.vy += 980 * dt;
        shot.rot = (shot.rot || 0) + Math.sign(shot.vx || 1) * 14 * dt;
      }
      shot.x += shot.vx * dt; shot.y += shot.vy * dt;
      shot.life -= dt;
      var dead = shot.life <= 0;
      if (!dead) {
        var stx = Math.floor(shot.x / TILE), sty = Math.floor(shot.y / TILE);
        var tch = tileAt(stx, sty);
        if (tch === 'X') { breakCrate(stx, sty); dead = true; }
        else if (isSolid(tch)) { dead = true; Sfx.stoneBreak(); burst(shot.x, shot.y, 5, '#d8cfc0', 120, 0.3); }
      }
      if (!dead) {
        for (var se = 0; se < L.enemies.length; se++) {
          var sen = L.enemies[se];
          if (!sen.alive || sen.dying > 0) continue;
          /* a round passes at chest height over a short dog, so give it a little reach */
          var bb = shot.kind === 'bullet' ? 16 : 0;
          if (shot.x > sen.x - bb && shot.x < sen.x + sen.w + bb && shot.y > sen.y - bb && shot.y < sen.y + sen.h + bb) {
            var dmg = (p.power || 1);
            sen.hp -= dmg;
            sen.hurtT = 0.22;
            if (sen.hp <= 0) {
              sen.dying = 0.45;
              G.save.kills = (G.save.kills || 0) + 1;
              sen.vx = Math.sign(shot.vx) * 170;
              Sfx.stomp();
              addComboKill(sen.x + sen.w / 2, sen.y - 6);
            } else {
              sen.state = 'hurt'; sen.timer = 0.3; sen.vx = Math.sign(shot.vx) * 200;
            }
            burst(shot.x, shot.y, 8, '#ffd166', 200, 0.4);
            dead = true;
            break;
          }
        }
      }
      if (!dead && L.boss && L.boss.alive) {
        var bs = L.boss;
        if (shot.x > bs.x && shot.x < bs.x + bs.w && shot.y > bs.y && shot.y < bs.y + bs.h) {
          bs.hp -= 1;
          bs.hurtT = 0.28;
          Sfx.bossHit();
          impact(shot.x, shot.y, bs.hp <= 0 ? 'bosskill' : 'boss', Math.sign(shot.vx));
          if (bs.hp <= 0) killBoss(bs);
          dead = true;
        }
      }
      if (dead) G.shots.splice(sh, 1);
    }

    /* the strike: a short swing with a hitbox in front of him */
    if (p.atk > 0) p.atk -= dt;
    if (p.cool > 0) p.cool -= dt;
    if (p.fire > 0) p.fire -= dt;
    if (p.recoil > 0) p.recoil -= dt;
    /* with the pistol in hand the strike button fires: one round, a muzzle flash,
       a kick, and a cooldown so it cannot be held down like a machine gun */
    if (input.attackPressed && !p.dead) {
      if (G.armed && (G.ammo || 0) > 0 && p.cool <= 0) {
        G.ammo--;
        p.cool = 0.26;
        p.fire = 0.12;
        p.recoil = 0.1;
        var mx = p.x + p.w / 2 + p.facing * 30, my = p.y + p.h - 34;
        G.shots.push({ x: mx, y: my, vx: p.facing * 780, vy: 0, life: 1.05, kind: 'bullet' });
        Sfx.gunshot();
        G.shake = Math.max(G.shake, 2.2);
        burst(mx, my, 4, '#ffd166', 200, 0.2);
        /* eject a spinning brass shell casing */
        if (G.particles.length < 220) {
          G.particles.push({
            x: p.x + p.w / 2 + p.facing * 8, y: my - 4,
            vx: -p.facing * (95 + Math.random() * 55), vy: -(180 + Math.random() * 70),
            life: 0.55, max: 0.55, color: '#e6b84c',
            size: 4.5, grav: 980, rot: Math.random() * 6.283, spin: -p.facing * 18
          });
        }
        if ((G.ammo || 0) === 0) floatText(p.x + p.w / 2, p.y - 12, 'خلص الرصاص', '#ffd166');
      } else if (p.atk <= 0) {
        /* no gun, or an empty one: a short punch that still does something */
        p.atk = 0.26 * (1 - 0.18 * (((G.save.up && G.save.up.swing) || 0)));
        p.atkHit = false;
        Sfx.swing();
        if (!G.armed) floatText(p.x + p.w / 2, p.y - 12, 'بوكس بس', '#cfe3ff');
      }
    }
    input.attackPressed = false;
    if (p.atk > 0.12 && p.atk < 0.30 && !p.atkHit) {
      var reach = G.armed && (G.ammo || 0) > 0 ? 62 : 42, ax0 = p.facing > 0 ? p.x + p.w - 6 : p.x - reach + 6;
      var ax1 = ax0 + reach, ay0 = p.y + 6, ay1 = p.y + p.h + 4;
      /* the thug is fought by reach and side, not by the swing rectangle: a hit from
         behind has to land even when the box geometry is awkward */
      for (var ti = 0; ti < L.enemies.length; ti++) {
        var tg = L.enemies[ti];
        if (!tg.alive || tg.type !== 'thug' || tg.dying > 0) continue;
        var dxc = (tg.x + tg.w / 2) - (p.x + p.w / 2);
        var dyc = Math.abs((tg.y + tg.h / 2) - (p.y + p.h / 2));
        if (Math.abs(dxc) > 82 || dyc > 76) continue;
        var blocked = (dxc > 0 && tg.facing < 0) || (dxc < 0 && tg.facing > 0);
        p.atkHit = true;
        if (blocked) {
          Sfx.block();
          impact(tg.x + tg.w / 2 + (dxc > 0 ? -12 : 12), tg.y + tg.h / 2, 'block', dxc > 0 ? 1 : -1);
          floatText(tg.x + tg.w / 2, tg.y - 6, 'اتصد!', '#ffd166');
        } else {
          tg.hp -= (p.power || 1);
          tg.hurtT = 0.24;
          Sfx.hit();
          impact(tg.x + tg.w / 2, tg.y + tg.h / 2, tg.hp <= 0 ? 'kill' : 'hit', dxc > 0 ? 1 : -1);
          floatText(tg.x + tg.w / 2, tg.y - 6, 'من ورا!', '#8bd450');
          if (tg.hp <= 0) {
            tg.dying = 0.45;
            G.save.kills = (G.save.kills || 0) + 1;
            tg.vx = (dxc > 0 ? -1 : 1) * 200;
            burst(tg.x + tg.w / 2, tg.y + tg.h / 2, 20, '#f5c945', 280, 0.8);
            Sfx.enemyDeath();
            addComboKill(tg.x + tg.w / 2, tg.y - 6);
          } else {
            Sfx.enemyHurt();
            /* a hit from behind staggers it, and it spends its turn turning round */
            tg.state = 'hurt'; tg.timer = 0.45; tg.vx = 0;
            tg.facing = dxc > 0 ? -1 : 1;
          }
        }
      }
      for (var ei = 0; ei < L.enemies.length; ei++) {
        var en = L.enemies[ei];
        if (!en.alive) continue;
        if (en.type === 'thug') continue;
        if (en.x + en.w > ax0 && en.x < ax1 && en.y + en.h > ay0 && en.y < ay1) {
          if (en.type === 'blackcat' && en.stole > 0) {
            G.coins += en.stole;
            floatText(en.x + en.w / 2, en.y - 6, '+' + en.stole, '#f5c945');
            en.stole = 0;
          }
          en.hp -= (p.power || 1);
          en.hurtT = 0.22;
          p.atkHit = true;
          Sfx.hit();
          impact(en.x + en.w / 2, en.y + en.h / 2, en.hp <= 0 ? 'kill' : 'hit', p.facing);
          if (en.hp <= 0) {
            en.dying = 0.45;
            G.save.kills = (G.save.kills || 0) + 1;
            en.vx = p.facing * 190; en.vy = -170;
            floatText(en.x + en.w / 2, en.y, '+١٠');
            burst(en.x + en.w / 2, en.y + en.h / 2, 16, '#f5c945', 260, 0.7);
            Sfx.enemyDeath();
            addComboKill(en.x + en.w / 2, en.y - 6);
          } else {
            Sfx.enemyHurt();
            en.state = 'hurt'; en.timer = 0.3;
            en.vx = p.facing * 230;
          }
        }
      }
      if (L.boss && L.boss.alive && L.boss.x + L.boss.w > ax0 && L.boss.x < ax1 && L.boss.y + L.boss.h > ay0 && L.boss.y < ay1) {
        L.boss.hp -= (L.boss.state === 'recover' ? 2 : 1);
        L.boss.hurtT = 0.4;
        Sfx.bossHit();
        impact(L.boss.x + L.boss.w / 2, L.boss.y + 24, L.boss.hp <= 0 ? 'bosskill' : 'boss', p.facing);
        if (L.boss.hp <= 0) killBoss(L.boss);
        p.atkHit = true;
      }
    }

    /* crumbling planks: standing on one starts a short countdown, then it drops out
       from under him and comes back a few seconds later so a retry is possible */
    if (L.crumble && L.crumble.length) {
      var cty2 = Math.floor((p.y + p.h + 2) / TILE);
      var ctx3 = Math.floor((p.x + p.w / 2) / TILE);
      for (var ci = 0; ci < L.crumble.length; ci++) {
        var cr = L.crumble[ci];
        if (cr.gone) {
          cr.back -= dt;
          if (cr.back <= 0) { cr.gone = false; cr.timer = -1; L.grid[cr.ty][cr.tx] = 'c'; }
          continue;
        }
        if (cr.tx === ctx3 && cr.ty === cty2 && p.onGround && cr.timer < 0) {
          var wLvl = (L.def && L.def.world) || 1;
          cr.timer = Math.max(0.28, 0.44 - (wLvl - 1) * 0.025);
          Sfx.plankCrack();
        }
        if (cr.timer >= 0) {
          cr.timer -= dt;
          if (cr.timer <= 0) {
            L.grid[cr.ty][cr.tx] = '.';
            cr.gone = true; cr.back = 3.2;
            burst(cr.tx * TILE + TILE / 2, cr.ty * TILE + TILE / 2, 10, '#b98a52', 140, 0.45);
            Sfx.plankFall();
            G.shake = Math.max(G.shake, 3);
          }
        }
      }
    }

    if (p.y > L.h * TILE + 80) { killPlayer(); }

    for (var i = 0; i < L.coins.length; i++) {
      var co = L.coins[i];
      if (co.taken) continue;
      /* coin magnet smoothly pulls nearby coins right to the player */
      if (G.buffs && G.buffs.magnet > 0) {
        var mdx = (p.x + p.w / 2) - co.x, mdy = (p.y + p.h / 2) - co.y;
        var md = Math.sqrt(mdx * mdx + mdy * mdy);
        if (md > 4 && md < 250) {
          var pull = 540 * dt;
          co.x += (mdx / md) * pull;
          co.y += (mdy / md) * pull;
        }
      }
      if (Math.abs(co.x - (p.x + p.w / 2)) < 26 && Math.abs(co.y - (p.y + p.h / 2)) < 34) {
        co.taken = true; G.coins++;
        Sfx.coin();
        burst(co.x, co.y, 6, '#ffe9a8', 140, 0.4);
        floatText(co.x, co.y - 10, '+١');
      }
    }

    /* power-up pickups: shield, magnet, Egyptian tea speed boost */
    if (G.powerups && G.powerups.length) {
      for (var pui = 0; pui < G.powerups.length; pui++) {
        var pu = G.powerups[pui];
        if (pu.taken) continue;
        if (Math.abs(p.x + p.w / 2 - pu.x) < 38 && Math.abs(p.y + p.h / 2 - pu.y) < 48) {
          pu.taken = true;
          Sfx.powerup();
          if (pu.kind === 'shield') {
            G.buffs.shield = true;
            floatText(pu.x, pu.y - 16, 'درع حماية!', '#7ce3ff');
            burst(pu.x, pu.y, 16, '#5cd6ff', 210, 0.55);
          } else if (pu.kind === 'magnet') {
            G.buffs.magnet = 10;
            floatText(pu.x, pu.y - 16, 'مغناطيس عملات!', '#ffd166');
            burst(pu.x, pu.y, 16, '#ffd166', 210, 0.55);
          } else {
            G.buffs.tea = 8;
            floatText(pu.x, pu.y - 16, 'شاي بالنعناع! سرعة!', '#8bd450');
            burst(pu.x, pu.y, 16, '#8bd450', 210, 0.55);
          }
        }
      }
    }

    for (var s = 0; s < L.springs.length; s++) {
      var sp = L.springs[s];
      if (p.x + p.w > sp.x + 4 && p.x < sp.x + TILE - 4 && p.y + p.h >= sp.y + 12 && p.y + p.h <= sp.y + TILE + 14 && p.vy >= 0) {
        p.y = sp.y + TILE - p.h - 6;
        p.vy = -1320;
        p.jumpsLeft = c.jumps + ((G.save.up && G.save.up.jump) || 0);
        sp.anim = 1;
        Sfx.spring();
        burst(sp.x + 20, sp.y + 30, 8, '#cfd8e3', 180, 0.4);
      }
      if (sp.anim > 0) sp.anim = Math.max(0, sp.anim - dt * 4);
    }

    /* the pipe on the ground: walk over it and it is his */
    if (G.pipePickups) {
      for (var pp2 = 0; pp2 < G.pipePickups.length; pp2++) {
        var ppp = G.pipePickups[pp2];
        if (ppp.taken) continue;
        if (!ppp.seen && ppp.x > G.cam.x - 60 && ppp.x < G.cam.x + VIEW_W + 60) {
          ppp.seen = true;
          if (!G.pipeHint) { G.pipeHint = 1; floatText(ppp.x, ppp.y - 46, 'هات المسدس', '#eafff6'); }
        }
        if (!G.armed && Math.abs(p.x + p.w / 2 - ppp.x) < 44 && Math.abs(p.y + p.h / 2 - ppp.y) < 58) {
          ppp.taken = true;
          G.armed = true;
          G.ammo = (G.ammo || 0) + 6;
          Sfx.checkpoint();
          floatText(ppp.x, ppp.y - 14, 'المسدس معاك!', '#8bd450');
          burst(ppp.x, ppp.y, 14, '#dfe7ee', 180, 0.55);
          G.shake = Math.max(G.shake, 3);
        }
      }
    }

    /* stone piles: generous radius, and the first one on screen calls itself out */
    if (G.stonePickups) {
      for (var sp2 = 0; sp2 < G.stonePickups.length; sp2++) {
        var spk = G.stonePickups[sp2];
        if (spk.taken) continue;
        if (!spk.seen && spk.x > G.cam.x - 40 && spk.x < G.cam.x + VIEW_W + 40) {
          spk.seen = true;
          if (!G.stoneHint) {
            G.stoneHint = 1;
            floatText(spk.x, spk.y - 44, 'خد الرصاص', '#cfe3ff');
          }
        }
        if (Math.abs(p.x + p.w / 2 - spk.x) < 42 && Math.abs(p.y + p.h / 2 - spk.y) < 54) {
          spk.taken = true;
          G.ammo = (G.ammo || 0) + spk.n;
          Sfx.coin();
          floatText(spk.x, spk.y - 10, '+' + spk.n + ' رصاص', '#cfe3ff');
          burst(spk.x, spk.y, 10, '#cfe3ff', 160, 0.45);
        }
      }
    }

    for (var ci = 0; ci < L.checkpoints.length; ci++) {
      var cp = L.checkpoints[ci];
      if (!cp.active && Math.abs(p.x + p.w / 2 - (cp.x + 20)) < 36 && Math.abs(p.y + p.h / 2 - (cp.y + 10)) < 56) {
        cp.active = true;
        G.save.cp = { level: G.level, x: cp.x + 10, y: cp.y - 60 };
        saveGame();
        Sfx.checkpoint();
        floatText(cp.x + 20, cp.y - 20, 'نقطة حفظ', '#8bd450');
        burst(cp.x + 20, cp.y + 10, 14, '#f5c945', 160, 0.7);
      }
    }

    for (var e = 0; e < L.enemies.length; e++) {
      var en = L.enemies[e];
      if (!en.alive) continue;
      if (en.type === 'thug' && Math.abs(en.x - p.x) < 360) {
        showTip('thug', 'البلطجي بيصد من قدام — ارمي طوبة (Z) أو اضربه من ورا!');
      }
      updateEnemy(en, dt);
      if (rectsOverlap(p, en)) {
        if (p.vy > 120 && p.y + p.h - en.y < 30) {
          en.alive = false;
          G.save.kills = (G.save.kills || 0) + 1;
          p.vy = -560;
          Sfx.stomp();
          burst(en.x + en.w / 2, en.y + en.h / 2, 10, '#f0c060', 200, 0.5);
          floatText(en.x + en.w / 2, en.y, '+٥');
          addComboKill(en.x + en.w / 2, en.y - 4);
        } else if (en.state !== 'recover' && en.state !== 'hurt') {
          hurtPlayer(en.x + en.w / 2);
        }
      }
    }

    if (L.boss && L.boss.alive) updateBoss(L.boss, dt);

    var g = L.goal;
    if (g.open && p.x + p.w > g.x + 8 && p.x < g.x + g.w - 8 && p.y + p.h > g.y && p.y < g.y + g.h) {
      completeLevel();
    }

    updateCamera(dt);
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function updateEnemy(en, dt) {
    en.t += dt;
    if (en.hurtT > 0) en.hurtT -= dt;
    /* the floor can be taken away (a crate broken, a plank gone): fall, never hang */
    if (en.type !== 'bird') {
      /* it stands while any part of its footprint is supported: a thug can straddle
         a one-tile gap, so the middle alone is not the test */
      var ffy = Math.floor((en.y + en.h + 3) / TILE);
      var held = function (wx) {
        var ch = tileAt(Math.floor(wx / TILE), ffy);
        return isSolid(ch) || isOneWay(ch);
      };
      var centerOk = held(en.x + en.w / 2);
      var under = centerOk || held(en.x + 4) || held(en.x + en.w - 4);
      if (centerOk) {
        /* only a position with the whole body on the floor counts as safe */
        en.safeX = en.x; en.safeY = en.y;
        if (en.falling) { en.falling = false; en.vy = 0; }
      } else if (under) {
        /* straddling the edge: allowed for a moment, but it is not safe ground */
        if (en.falling) { en.falling = false; en.vy = 0; }
      } else if (en.safeX != null && Math.abs(en.x - en.safeX) < 90) {
        /* it walked off the edge: back to the last real footing, and turn round */
        en.x = en.safeX; en.y = en.safeY;
        en.vx = -(en.vx || 0);
        en.falling = false; en.vy = 0;
      } else {
        /* the floor really is gone (a broken crate, a collapsed plank): fall out */
        en.falling = true;
        en.vy = (en.vy || 0) + 2200 * dt;
        en.y += en.vy * dt;
        if (en.y > G.L.h * TILE + 200) en.alive = false;
        return;
      }
    }
    if (en.dying > 0) {
      en.dying -= dt;
      en.y += 40 * dt;
      if (en.dying <= 0) en.alive = false;
      return;
    }
    var pl = G.p;
    var diff = (G.L && G.L.def && G.L.def.diff) || 1;
    var ddx = (pl.x + pl.w / 2) - (en.x + en.w / 2);
    var ddy = (pl.y + pl.h / 2) - (en.y + en.h / 2);
    if (en.state === 'hurt') {
      en.timer -= dt;
      en.x += en.vx * dt;
      en.vx *= 0.86;
      if (en.timer <= 0) { en.state = 'patrol'; en.timer = 0; }
      return;
    }
    /* a thug in its windup or swing cannot turn: that is the commitment the player reads */
    if (en.type === 'thug') {
      /* a bigger one: walks him down, swings its stick, and blocks the pipe from the front */
      if (en.state === 'windup') {
        en.timer -= dt;
        /* it commits to its swing, so stepping round it while it winds up opens its back */
        if (en.timer <= 0) { en.state = 'swing'; en.timer = 0.22; }
        return;
      }
      if (en.state === 'swing') {
        en.timer -= dt;
        var reach2 = 54, sx0 = en.facing > 0 ? en.x + en.w - 4 : en.x - reach2 + 4;
        if (!en.didHit && pl.x + pl.w > sx0 && pl.x < sx0 + reach2 && Math.abs((pl.y + pl.h) - (en.y + en.h)) < 60) {
          en.didHit = true;
          hurtPlayer(en.x + en.w / 2);
        }
        if (en.timer <= 0) { en.state = 'recover'; en.timer = 0.85; en.didHit = false; }
        return;
      }
      if (en.state === 'recover') {
        en.timer -= dt;
        if (en.timer <= 0) en.state = 'patrol';
        return;
      }
      if (Math.abs(ddx) < 62 && Math.abs(ddy) < 60) { en.state = 'windup'; en.timer = 0.4; en.vx = 0; return; }
      en.facing = ddx > 0 ? 1 : -1;
      en.vx = Math.abs(ddx) < 300 ? (ddx > 0 ? 78 : -78) : (en.vx || -60);
      en.x += en.vx * dt;
      var twx = Math.floor((en.x + (en.vx > 0 ? en.w + 2 : -2)) / TILE);
      var twy = Math.floor((en.y + en.h + 4) / TILE);
      if (!isSolid(tileAt(twx, twy)) && !isOneWay(tileAt(twx, twy))) en.vx = 0;
      return;
    }
    if (en.type === 'blackcat') {
      /* a thief: grabs coins on contact and bolts */
      if (en.state === 'flee') {
        en.timer -= dt;
        en.x += en.vx * dt;
        var fwx = Math.floor((en.x + (en.vx > 0 ? en.w + 2 : -2)) / TILE);
        var fwy = Math.floor((en.y + en.h + 4) / TILE);
        if (!isSolid(tileAt(fwx, fwy)) && !isOneWay(tileAt(fwx, fwy))) en.vx *= -1;
        if (en.timer <= 0) en.state = 'patrol';
        return;
      }
      if (rectsOverlap(pl, en) && G.coins > 0) {
        var take = Math.min(3, G.coins);
        G.coins -= take; en.stole += take;
        floatText(en.x + en.w / 2, en.y, '-' + take, '#ff8a6a');
        Sfx.hurt();
        en.state = 'flee'; en.timer = 1.6; en.vx = (ddx > 0 ? -1 : 1) * 220;
        return;
      }
      if (Math.abs(ddx) < 190) { en.vx = ddx > 0 ? -95 : 95; }
      en.x += en.vx * dt;
      var cwx = Math.floor((en.x + (en.vx > 0 ? en.w + 2 : -2)) / TILE);
      var cwy = Math.floor((en.y + en.h + 4) / TILE);
      if (!isSolid(tileAt(cwx, cwy)) && !isOneWay(tileAt(cwx, cwy))) en.vx *= -1;
      en.facing = en.vx > 0 ? 1 : -1;
      return;
    }
    if (en.type === 'dog') {
      /* sees him, crouches, lunges, then has to catch its breath */
      if (en.state === 'patrol' && Math.abs(ddx) < 185 * diff && Math.abs(ddy) < 68) {
        en.state = 'alert'; en.timer = Math.max(0.24, 0.42 / diff);
        en.vx = 0;
        en.facing = ddx > 0 ? 1 : -1;
      } else if (en.state === 'alert') {
        en.timer -= dt;
        en.facing = ddx > 0 ? 1 : -1;
        if (en.timer <= 0) { en.state = 'lunge'; en.timer = 0.30; en.vx = en.facing * Math.min(430, 290 * diff); }
      } else if (en.state === 'lunge') {
        en.timer -= dt;
        en.x += en.vx * dt;
        if (en.timer <= 0) { en.state = 'recover'; en.timer = Math.max(0.45, 0.75 / diff); en.vx = 0; }
        return;
      } else if (en.state === 'recover') {
        en.timer -= dt;
        if (en.timer <= 0) en.state = 'patrol';
        return;
      }
      en.x += en.vx * dt;
      var aheadX = en.vx > 0 ? en.x + en.w + 2 : en.x - 2;
      var tx = Math.floor(aheadX / TILE);
      var tyBody = Math.floor((en.y + en.h - 12) / TILE);
      var tyFeet = Math.floor((en.y + en.h + 4) / TILE);
      var wall = isSolid(tileAt(tx, tyBody));
      var floorAhead = isSolid(tileAt(tx, tyFeet)) || isOneWay(tileAt(tx, tyFeet));
      if (wall || !floorAhead || isHazard(tileAt(tx, tyFeet))) en.vx *= -1;
      if (en.x < 0) { en.x = 0; en.vx = Math.abs(en.vx); }
      en.facing = en.vx > 0 ? 1 : -1;
      var midTx = Math.floor((en.x + en.w / 2) / TILE);
      var below = isSolid(tileAt(midTx, tyFeet)) || isOneWay(tileAt(midTx, tyFeet));
      if (!below) en.y += 260 * dt;
    } else if (en.type === 'bird') {
      if (en.state === 'telegraph') {
        en.timer -= dt;
        en.y -= 70 * dt;
        if (en.timer <= 0) {
          en.state = 'dive'; en.timer = 0.55;
          var dl = Math.max(1, Math.sqrt(ddx * ddx + ddy * ddy));
          var bSpd = Math.min(460, 340 * diff);
          en.dvx = (ddx / dl) * bSpd; en.dvy = (ddy / dl) * bSpd;
        }
        return;
      } else if (en.state === 'dive') {
        en.timer -= dt;
        en.x += en.dvx * dt; en.y += en.dvy * dt;
        en.facing = en.dvx > 0 ? 1 : -1;
        if (en.timer <= 0) { en.state = 'return'; en.timer = 0.7; }
        return;
      } else if (en.state === 'return') {
        en.timer -= dt;
        var ty2 = en.baseY + Math.sin(en.t * 2.2) * 26;
        en.y += (ty2 - en.y) * Math.min(1, dt * 5);
        if (en.timer <= 0) en.state = 'hover';
        return;
      }
      en.x += en.vx * dt;
      en.y = en.baseY + Math.sin(en.t * 2.2) * 26;
      if (en.x > en.homeX + en.rangeX) { en.vx = -Math.abs(en.vx); en.facing = -1; }
      if (en.x < en.homeX - en.rangeX) { en.vx = Math.abs(en.vx); en.facing = 1; }
      if (Math.abs(ddx) < 200 && Math.abs(ddy) < 130 && en.timer <= 0) { en.state = 'telegraph'; en.timer = 0.42; }
      else if (en.timer > 0) en.timer -= dt;
    }
  }

  function killBoss(b) {
    var L = G.L, p = G.p;
    b.alive = false;
    G.bossDead = true;
    L.goal.open = true;
    G.waves = [];
    G.save.kills = (G.save.kills || 0) + 1;
    Sfx.bossDeath();
    impact(b.x + b.w / 2, b.y + b.h / 2, 'bosskill', p.facing);
    burst(b.x + b.w / 2, b.y + b.h / 2, 42, '#f5c945', 340, 1.25);
    floatText(b.x + b.w / 2, b.y, 'الباب اتفتح!', '#8bd450');
  }

  function addComboKill(x, y) {
    G.combo = (G.combo || 0) + 1;
    G.comboT = 2.6;
    if (G.combo >= 2) {
      floatText(x, y - 18, '×' + G.combo + ' كومبو!', '#ffd166');
      if (G.combo % 3 === 0) {
        G.coins += 1;
        floatText(x, y - 38, '+١ عملة', '#8bd450');
      }
    }
  }

  function updateBoss(b, dt) {
    var p = G.p, L = G.L;
    if (!isFinite(b.x) || !isFinite(b.y)) return;
    var raged = b.hp <= Math.ceil(b.maxHp / 2);
    var sp = (b.speed || 1) * (raged ? 1.24 : 1.0);
    b.raged = raged;
    b.timer -= dt;
    b.walkPhase += dt * (raged ? 9 : 6);
    if (b.hurtT > 0) b.hurtT -= dt;
    if (b.state === 'windup') {
      b.vx = 0;
      b.facing = p.x > b.x ? 1 : -1;
      if (b.timer <= 0) {
        b.state = 'jump';
        var dx = (p.x - b.x);
        b.vx = Math.max(-340 * sp, Math.min(340 * sp, dx * 1.15 * sp));
        b.vy = raged ? -840 : -760;
        Sfx.bossRoar();
        G.shake = Math.max(G.shake, 6);
      }
    } else if (b.state === 'recover') {
      b.vx = 0;
      if (b.timer <= 0) {
        b.state = 'idle';
        b.timer = Math.max(0.42, (raged ? 0.55 : 0.95) / sp);
      }
    } else if (b.state === 'idle') {
      b.vx = 0;
      b.facing = p.x > b.x ? 1 : -1;
      if (b.timer <= 0) {
        b.state = 'windup';
        b.timer = raged ? 0.34 : 0.48;
      }
    } else if (b.state === 'jump') {
      b.vy += GRAV * dt;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    var feetTy = Math.floor((b.y + b.h) / TILE);
    if (b.vy > 0) {
      var ch = tileAt(Math.floor((b.x + b.w / 2) / TILE), feetTy);
      if (isSolid(ch) || isOneWay(ch)) {
        b.y = feetTy * TILE - b.h;
        b.vy = 0;
        if (b.state === 'jump') {
          /* the slam leaves it open: that is the window to hit it */
          b.state = 'recover';
          b.timer = Math.max(0.48, (raged ? 0.72 : 1.12) - (b.maxHp - b.hp) * 0.06);
          G.shake = Math.max(G.shake, raged ? 10 : 7);
          burst(b.x + b.w / 2, b.y + b.h, 14, raged ? '#ff8a5a' : 'rgba(220,210,190,0.9)', 240, 0.5);
          Sfx.stomp();
          /* signature attacks per boss world! */
          G.waves = G.waves || [];
          var bk = b.kind || 'dog';
          var dirB = p.x >= b.x ? 1 : -1;
          if (bk === 'monkey') {
            G.waves.push({ kind: 'fruit', x: b.x + b.w / 2, y: b.y + 20, vx: dirB * 270 * sp, vy: -360, life: 3.0 });
            if (raged) G.waves.push({ kind: 'fruit', x: b.x + b.w / 2, y: b.y + 20, vx: dirB * 180 * sp, vy: -440, life: 3.0 });
          } else if (bk === 'scorp') {
            G.waves.push({ kind: 'venom', x: b.x + b.w / 2, y: b.y + b.h - 32, vx: dirB * 370 * sp, vy: 0, life: 2.2 });
            if (raged) G.waves.push({ kind: 'venom', x: b.x + b.w / 2, y: b.y + b.h - 56, vx: dirB * 330 * sp, vy: 0, life: 2.2 });
          } else if (bk === 'sphinx') {
            var countR = raged ? 3 : 2;
            for (var ri2 = 0; ri2 < countR; ri2++) {
              G.waves.push({ kind: 'rock', x: Math.max(80, Math.min(L.w * TILE - 80, p.x + (ri2 - 1) * 110)), y: 30, vx: 0, vy: 90, life: 2.5 });
            }
          } else if (bk === 'croco') {
            var wSpdC = 320 * sp;
            G.waves.push({ kind: 'wave', x: b.x + b.w / 2, y: b.y + b.h - 18, vx: dirB * wSpdC, life: 2.2 });
            if (raged) G.waves.push({ kind: 'wave', x: b.x + b.w / 2, y: b.y + b.h - 18, vx: -dirB * wSpdC, life: 2.2 });
          } else if (bk === 'king') {
            G.waves.push({ kind: 'orb', x: b.x + b.w / 2, y: b.y + 28, vx: dirB * 320 * sp, vy: 0, life: 2.6 });
            if (raged) {
              G.waves.push({ kind: 'wave', x: b.x + b.w * 0.25, y: b.y + b.h - 18, vx: -300 * sp, life: 2.2 });
              G.waves.push({ kind: 'wave', x: b.x + b.w * 0.75, y: b.y + b.h - 18, vx: 300 * sp, life: 2.2 });
            }
          } else if (raged) {
            var wSpd = 290 * sp;
            G.waves.push({ kind: 'wave', x: b.x + b.w * 0.25, y: b.y + b.h - 18, vx: -wSpd, life: 2.2 });
            G.waves.push({ kind: 'wave', x: b.x + b.w * 0.75, y: b.y + b.h - 18, vx: wSpd, life: 2.2 });
          }
        }
      }
    }
    if (b.x < 0) b.x = 0;
    if (b.x + b.w > L.w * TILE) b.x = L.w * TILE - b.w;
    if (rectsOverlap(G.p, b)) {
      if (G.p.vy > 120 && G.p.y + G.p.h - b.y < 42) {
        b.hp--;
        b.hurtT = 0.4;
        G.p.vy = -660;
        Sfx.bossHit();
        impact(b.x + b.w / 2, b.y + 18, b.hp <= 0 ? 'bosskill' : 'boss', p.facing);
        if (b.hp <= 0) killBoss(b);
      } else {
        hurtPlayer(b.x + b.w / 2);
      }
    }
  }

  function updateCamera(dt) {
    var p = G.p, L = G.L;
    if (!p || !L) return;
    /* lead the frame in the direction he moves, then ignore small moves so the
       view sits still while he walks on the spot */
    var look = Math.max(-110, Math.min(110, p.vx * 0.30));
    var desired = p.x + p.w / 2 + look - VIEW_W * 0.42;
    if (G.cam.tx == null) G.cam.tx = desired;
    var dx = desired - G.cam.tx;
    if (Math.abs(dx) > 30) G.cam.tx += dx - (dx > 0 ? 30 : -30);
    var targetY = p.y + p.h / 2 - VIEW_H * 0.58;
    var maxX = Math.max(0, L.w * TILE - VIEW_W);
    var maxY = Math.max(0, L.h * TILE - VIEW_H);
    var tx = Math.max(0, Math.min(maxX, G.cam.tx));
    targetY = Math.max(0, Math.min(maxY, targetY));
    var kx = Math.min(1, dt * 7.5);
    var ky = Math.min(1, dt * (p.onGround ? 5.5 : 7.5));
    G.cam.x += (tx - G.cam.x) * kx;
    G.cam.y += (targetY - G.cam.y) * ky;
    /* a slow push in when a boss dies, then back out */
    var zt = G.cam.zoomTo || 1;
    G.cam.zoom = (G.cam.zoom || 1) + (zt - (G.cam.zoom || 1)) * Math.min(1, dt * 3.2);
  }

  /* ---------------- touch: one surface, many fingers ----------------
     The whole screen is the controller: the half on the movement side steers,
     the other half jumps. State is derived from the live pointer map on every
     event, so two thumbs never cancel each other and nothing can stick. */
  var pointers = {};
  var touchSeen = ('ontouchstart' in window) || ((navigator.maxTouchPoints || 0) > 0);

  function moveOnLeft() { return !(G.save && G.save.swapPads); }
  function moveCenterX() {
    var W = window.innerWidth;
    return moveOnLeft() ? W * 0.25 : W * 0.75;
  }
  function ctlRadiusPx(c) { return c.r * window.innerHeight; }
  function ctlAt(nx, ny) {
    var ctl = (G.save && G.save.ctl) || {};
    var W = window.innerWidth, H = window.innerHeight;
    var px = nx * W, py = ny * H;
    var best = null, bestD = 1e9;
    for (var k in ctl) {
      var c = ctl[k];
      var dx = px - c.x * W, dy = py - c.y * H;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < ctlRadiusPx(c) * 1.12 && d < bestD) { best = k; bestD = d; }
    }
    return best;
  }
  function zoneAt(x, y) {
    var W = window.innerWidth, H = window.innerHeight;
    var hit = ctlAt(x / W, y / H);
    if (hit === 'left') return 'moveL';
    if (hit === 'right') return 'moveR';
    if (hit === 'strike') return 'attack';
    if (hit === 'throw') return 'throw';
    if (hit === 'jump') return 'jump';
    if (hit === 'pause') return 'pauseTap';
    /* the whole-screen fallback is gone: it made him jump when he pressed under
       the arrows. Outside play, taps still reach the menu buttons on the overlays. */
    if (G.screen !== 'play' || G.paused) return 'ui';
    return 'none';
  }
  function dirAt(x, keep) {
    var c = moveCenterX();
    if (keep != null) {
      if (x < c - 20) return -1;
      if (x > c + 20) return 1;
      return keep;
    }
    return x < c ? -1 : 1;
  }
  function syncInput() {
    var left = false, right = false, jump = false, atk = false, thr = false;
    for (var id in pointers) {
      var p = pointers[id];
      if (p.zone === 'move' || p.zone === 'moveL' || p.zone === 'moveR') { if (p.dir < 0) left = true; else right = true; }
      else if (p.zone === 'jump') jump = true;
      else if (p.zone === 'attack') atk = true;
      else if (p.zone === 'throw') thr = true;
    }
    input.attack = atk;
    input.thr = thr;
    if (jump && !input.jump) input.jumpPressed = true;
    input.left = left; input.right = right; input.jump = jump;
  }
  function clearTouch() {
    pointers = {};
    input.left = false; input.right = false; input.jump = false; input.jumpPressed = false;
    input.attack = false; input.attackPressed = false;
  }
  function addPointer(id, x, y) {
    /* the settings screen drags controls around */
    if (G.screen === 'controls') {
      var k0 = ctlAt(x / window.innerWidth, y / window.innerHeight);
      if (k0) { G.ctlSel = k0; pointers[id] = { zone: 'ctl', x: x, y: y, dir: 0 }; return; }
      if (window.__haraUI && window.__haraUI.tapAt) window.__haraUI.tapAt(x, y);
      return;
    }
    var z = zoneAt(x, y);
    if (z === 'pauseTap') { G.paused = true; Sfx.stopMusic(); return; }
    if (z === 'ui') {
      if (window.__haraUI && window.__haraUI.tapAt) window.__haraUI.tapAt(x, y);
      return;
    }
    touchSeen = true;
    var dir = 0;
    if (z === 'move') dir = dirAt(x);
    else if (z === 'moveL') dir = -1;
    else if (z === 'moveR') dir = 1;
    pointers[id] = { zone: z, x: x, y: y, dir: dir };
    /* edge only: one press is one swing, one throw */
    if (z === 'attack') input.attackPressed = true;
    if (z === 'throw') input.throwPressed = true;
    syncInput();
  }
  function movePointer(id, x, y) {
    var p = pointers[id];
    if (!p) return;
    if (p.zone === 'ctl' && G.ctlSel && G.save.ctl[G.ctlSel]) {
      var c0 = G.save.ctl[G.ctlSel];
      c0.x = Math.max(0.04, Math.min(0.96, x / window.innerWidth));
      c0.y = Math.max(0.04, Math.min(0.96, y / window.innerHeight));
      return;
    }
    p.x = x; p.y = y;
    var z = zoneAt(x, y);
    if (z === 'ui') z = p.zone;
    if (z !== p.zone) { p.zone = z; p.dir = z === 'move' ? dirAt(x) : 0; }
    else if (z === 'move') p.dir = dirAt(x, p.dir);
    syncInput();
  }
  function dropPointer(id) {
    if (!pointers[id]) return;
    if (pointers[id].zone === 'ctl' && G.screen === 'controls') { saveGame(); G.ctlSel = null; }
    delete pointers[id];
    syncInput();
  }
  (function bindSurface() {
    var surface = document.getElementById('touch');
    if (!surface) return;
    surface.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (window.PointerEvent) {
      surface.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        try { surface.setPointerCapture(e.pointerId); } catch (err) { }
        Sfx.unlock();
        addPointer(e.pointerId, e.clientX, e.clientY);
      }, { passive: false });
      surface.addEventListener('pointermove', function (e) {
        if (!pointers[e.pointerId]) return;
        e.preventDefault();
        movePointer(e.pointerId, e.clientX, e.clientY);
      }, { passive: false });
      surface.addEventListener('pointerup', function (e) { dropPointer(e.pointerId); });
      surface.addEventListener('pointercancel', function (e) { dropPointer(e.pointerId); });
      surface.addEventListener('lostpointercapture', function (e) { dropPointer(e.pointerId); });
    } else {
      /* older WebViews: the same rules, driven by raw touch lists */
      var each = function (list, fn) { for (var i = 0; i < list.length; i++) fn(list[i]); };
      surface.addEventListener('touchstart', function (e) {
        e.preventDefault();
        Sfx.unlock();
        each(e.changedTouches, function (t) { addPointer('t' + t.identifier, t.clientX, t.clientY); });
      }, { passive: false });
      surface.addEventListener('touchmove', function (e) {
        e.preventDefault();
        each(e.changedTouches, function (t) { movePointer('t' + t.identifier, t.clientX, t.clientY); });
      }, { passive: false });
      var endTouch = function (e) {
        each(e.changedTouches, function (t) { dropPointer('t' + t.identifier); });
      };
      surface.addEventListener('touchend', endTouch);
      surface.addEventListener('touchcancel', endTouch);
    }
  })();
  window.addEventListener('blur', clearTouch);

  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') input.left = true;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') input.right = true;
    else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') { input.jump = true; input.jumpPressed = true; e.preventDefault(); }
    else if (k === 'x' || k === 'X' || k === 'j' || k === 'J') { input.attack = true; input.attackPressed = true; e.preventDefault(); }
    else if (k === 'z' || k === 'Z' || k === 'k' || k === 'K') { input.throwPressed = true; e.preventDefault(); }
    else if (k === 'Escape' || k === 'p' || k === 'P') togglePause();
    else if ((k === 'r' || k === 'R') && G.screen === 'play') startLevel(G.level);
    else if (k === 'Enter') tap(VIEW_W / 2, VIEW_H / 2);
  });
  window.addEventListener('keyup', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') input.left = false;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') input.right = false;
    else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') input.jump = false;
    else if (k === 'x' || k === 'X' || k === 'j' || k === 'J') input.attack = false;
  });

  function togglePause() {
    if (G.screen === 'play') {
      G.paused = !G.paused;
      clearTouch();
      Sfx.click();
      if (G.paused) Sfx.stopMusic(); else Sfx.startMusic(musicFor());
    }
  }

  window.__haraPause = function () {
    if (G.screen === 'play') G.paused = true;
    Sfx.pauseAll();
  };
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && G.screen === 'play') G.paused = true;
  });

  function tap(x, y) {
    if (window.__haraUI && window.__haraUI.tap) window.__haraUI.tap(x, y);
  }

  function frame(ts) {
    var dt = Math.min(0.05, (ts - G.last) / 1000 || 0.016);
    G.last = ts;
    if (G.hitStop > 0) {
      /* the world holds still for a few frames: this is what makes a hit land */
      G.hitStop -= dt;
      G.acc = 0;
    } else {
      G.acc += dt * (G.slow || 1);
      var guard = 0;
      while (G.acc >= STEP && guard < 10) {
        /* one bad frame must never stop the game for good */
        try { update(STEP); } catch (err) { G.errCount = (G.errCount || 0) + 1; }
        input.jumpPressed = false;
        G.acc -= STEP;
        guard++;
      }
    }
    if (window.__haraUI && window.__haraUI.render) window.__haraUI.render(ctx, G, VIEW_W, VIEW_H, TILE, scl, offX, offY, dpr);
    requestAnimationFrame(frame);
  }

  function boot() {
    resize();
    if (G.save && G.save.sfxVol != null && Sfx.setSfxVol) Sfx.setSfxVol(G.save.sfxVol);
    if (G.save && G.save.musicVol != null && Sfx.setMusicVol) Sfx.setMusicVol(G.save.musicVol);
    if (window.Art && Art.loadSprites) Art.loadSprites();
    setScreen('title');
    G.last = performance.now();
    requestAnimationFrame(frame);
  }

  window.Hara = {
    G: G, CHARS: CHARS, CHAR_ORDER: CHAR_ORDER, input: input,
    VIEW_W: VIEW_W, VIEW_H: VIEW_H, TILE: TILE,
    startLevel: startLevel, startEndless: startEndless, showTip: showTip,
    completeLevel: completeLevel, loadLevel: loadLevel, setScreen: setScreen,
    respawn: respawn, continueLevel: continueLevel, tap: tap, boot: boot, update: update,
    armed: function () { return G.armed; },
    clearTouch: clearTouch, touchActive: function () { for (var k in pointers) return true; return false; },
    isTouch: function () { return touchSeen; },
    burst: burst, floatText: floatText, saveGame: saveGame, musicFor: musicFor,
    impact: impact, checkAch: checkAch
  };
  window.__hara = window.Hara;
})();
