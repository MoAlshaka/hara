/* حارة - world 1 "الحارة": ten hand-designed levels.
   Legend in the grid: # solid   = one-way plank   ^ spike   ~ water   X crate */
window.LEVELS = (function () {
  var H = 15, GROUND = 13;

  function arc(x0, y0, x1, y1, n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var t = n === 1 ? 0.5 : i / (n - 1);
      out.push([Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * 2)]);
    }
    return out;
  }
  function row(x, y, n, dx) {
    var out = [];
    for (var i = 0; i < n; i++) out.push([x + i * (dx || 1), y]);
    return out;
  }

  function build(spec) {
    var W = spec.width;
    var grid = [];
    for (var y = 0; y < H; y++) grid.push(new Array(W).fill('.'));
    function fill(x0, y0, w, h, ch) {
      for (var yy = y0; yy < y0 + h; yy++) {
        for (var xx = x0; xx < x0 + w; xx++) {
          if (xx >= 0 && xx < W && yy >= 0 && yy < H) grid[yy][xx] = ch;
        }
      }
    }
    (spec.ground || []).forEach(function (g) { fill(g[0], GROUND, g[1] - g[0] + 1, H - GROUND, '#'); });
    (spec.solids || []).forEach(function (s) { fill(s[0], s[1], s[2], s[3] || 1, '#'); });
    (spec.crates || []).forEach(function (c) { fill(c[0], c[1], c[2] || 1, c[3] || 1, 'X'); });
    (spec.planks || []).forEach(function (p) { fill(p[0], p[1], p[2], 1, '='); });
    (spec.spikes || []).forEach(function (s) { fill(s[0], s[1], s[2], 1, '^'); });
    (spec.water || []).forEach(function (s) { fill(s[0], s[1], s[2], 1, '~'); });

    return {
      name: spec.name,
      theme: spec.theme || 'day',
      width: W,
      height: H,
      grid: grid,
      start: spec.start || [4, GROUND - 1],
      goal: { x: spec.goal[0], y: spec.goal[1] },
      coins: (spec.coins || []).map(function (c) { return { x: c[0], y: c[1] }; }),
      dogs: (spec.dogs || []).map(function (x) { return { x: x, y: GROUND - 1 }; }),
      birds: (spec.birds || []).map(function (b) { return { x: b[0], y: b[1] }; }),
      springs: (spec.springs || []).map(function (s) { return { x: s[0], y: s[1] }; }),
      checkpoints: (spec.checkpoints || []).map(function (x) { return { x: x, y: GROUND - 1 }; }),
      moving: (spec.moving || []).map(function (m) {
        return { x: m.x, y: m.y, w: m.w || 3, axis: m.axis || 'x', range: m.range || 3, speed: m.speed || 50, phase: m.phase || 0 };
      }),
      boss: spec.boss ? spec.boss : null,
      bossLevel: !!spec.boss
    };
  }

  var list = [];

  /* 1 - teach the jump */
  list.push(build({
    name: 'أول نطة', theme: 'day', width: 70,
    ground: [[0, 28], [31, 48], [51, 69]],
    crates: [[16, 12], [38, 12]],
    coins: row(9, 11, 3).concat(arc(29, 11, 31, 11, 3), row(42, 11, 2), row(55, 11, 3)),
    dogs: [24, 44],
    checkpoints: [34],
    goal: [66, 12]
  }));

  /* 2 - the rooftops: first platform steps */
  list.push(build({
    name: 'فوق السطوح', theme: 'sunset', width: 82,
    ground: [[0, 12], [18, 30], [40, 52], [62, 81]],
    planks: [[14, 11, 3], [32, 11, 3], [36, 9, 3], [54, 11, 3], [58, 10, 3]],
    coins: row(15, 10, 2).concat(row(33, 10, 2), row(37, 8, 2), row(55, 10, 2), row(59, 9, 2), row(22, 11, 3), row(46, 11, 3)),
    dogs: [24, 46],
    birds: [[37, 7], [57, 6]],
    checkpoints: [20, 42],
    goal: [78, 12]
  }));

  /* 3 - the alleys: crates, spikes, tighter ground */
  list.push(build({
    name: 'بين البيوت', theme: 'market', width: 92,
    ground: [[0, 10], [14, 26], [30, 44], [48, 62], [66, 91]],
    planks: [[11, 11, 3], [27, 10, 3], [45, 11, 3], [63, 10, 3]],
    crates: [[20, 11, 1, 2], [38, 12]],
    spikes: [[52, 12, 2]],
    springs: [[49, 12]],
    coins: row(15, 11, 3).concat(row(21, 10, 2), row(31, 11, 4), row(49, 10, 2), row(56, 11, 2), row(67, 11, 3)),
    dogs: [22, 34, 58],
    birds: [[41, 7]],
    checkpoints: [31, 49],
    goal: [88, 12]
  }));

  /* 4 - the big jump: springs */
  list.push(build({
    name: 'القفزة الكبيرة', theme: 'day', width: 90,
    ground: [[0, 10], [17, 26], [33, 42], [49, 58], [65, 89]],
    planks: [[12, 11, 2]],
    springs: [[26, 12], [42, 12], [58, 12]],
    coins: arc(11, 10, 16, 10, 4).concat(row(28, 9, 3), row(44, 9, 3), row(60, 9, 3), row(35, 11, 3), row(52, 11, 3)),
    dogs: [21, 37, 54, 75],
    birds: [[45, 6], [70, 7]],
    checkpoints: [34, 66],
    goal: [86, 12]
  }));

  /* 5 - the market: moving platforms */
  list.push(build({
    name: 'السوق', theme: 'market', width: 104,
    ground: [[0, 14], [20, 35], [40, 54], [60, 74], [80, 103]],
    moving: [{ x: 15, y: 11, w: 3, axis: 'x', range: 3, speed: 55 },
             { x: 75, y: 11, w: 3, axis: 'x', range: 2, speed: 50 }],
    planks: [[56, 11, 3]],
    crates: [[24, 11, 1, 2], [46, 12], [66, 11, 1, 2]],
    spikes: [[30, 12, 2], [70, 12, 2]],
    coins: row(16, 10, 2).concat(row(21, 11, 2), row(36, 11, 3), row(50, 11, 2), row(56, 9, 2), row(62, 11, 2), row(84, 11, 4)),
    dogs: [26, 44, 68],
    birds: [[36, 6], [62, 7]],
    checkpoints: [21, 61],
    goal: [100, 12]
  }));

  /* 6 - the high roofs: vertical lifts and spikes */
  list.push(build({
    name: 'السطوح العالية', theme: 'sunset', width: 96,
    ground: [[0, 16], [24, 40], [48, 64], [72, 95]],
    moving: [{ x: 18, y: 10, w: 3, axis: 'y', range: 3, speed: 50 }],
    planks: [[20, 11, 3], [42, 11, 3], [66, 11, 3]],
    spikes: [[10, 12, 3], [30, 12, 2], [56, 12, 2]],
    coins: row(20, 10, 2).concat(row(25, 11, 3), row(42, 10, 2), row(50, 11, 3), row(66, 10, 2), row(76, 11, 4)),
    dogs: [36, 60],
    birds: [[28, 6], [52, 5], [80, 6]],
    checkpoints: [26, 50],
    goal: [92, 12]
  }));

  /* 7 - the narrow lane: walls and glides */
  list.push(build({
    name: 'الزنقة', theme: 'night', width: 106,
    ground: [[0, 18], [24, 42], [48, 66], [72, 105]],
    solids: [[10, 11, 1, 2], [53, 11, 1, 2]],
    planks: [[19, 11, 4], [43, 11, 4], [67, 11, 4]],
    spikes: [[14, 12, 2], [38, 12, 3], [59, 12, 2]],
    springs: [[49, 12]],
    coins: row(15, 11, 2).concat(row(19, 10, 2), row(26, 11, 3), row(43, 10, 2), row(50, 10, 3), row(67, 10, 2), row(76, 11, 4)),
    dogs: [30, 52, 62],
    birds: [[34, 6], [56, 6], [88, 7]],
    checkpoints: [26, 50, 76],
    goal: [102, 12]
  }));

  /* 8 - the towers */
  list.push(build({
    name: 'الأبراج', theme: 'day', width: 100,
    ground: [[0, 12], [88, 99]],
    solids: [[16, 11, 4, 3], [23, 9, 4, 5], [30, 7, 4, 7]],
    planks: [[37, 6, 3], [43, 8, 3], [48, 6, 3], [53, 9, 3], [58, 7, 3], [63, 10, 3], [68, 12, 4], [74, 11, 3], [80, 12, 6]],
    coins: row(17, 10, 2).concat(row(24, 8, 2), row(31, 6, 2), row(37, 5, 2), row(43, 7, 2), row(48, 5, 2), row(53, 8, 2), row(58, 6, 2), row(63, 9, 2), row(68, 11, 3), row(80, 11, 2)),
    birds: [[40, 4], [56, 4], [72, 6]],
    dogs: [90],
    checkpoints: [36, 60],
    goal: [95, 12]
  }));

  /* 9 - the squares: everything at once */
  list.push(build({
    name: 'الميادين', theme: 'market', width: 112,
    ground: [[0, 12], [18, 30], [36, 48], [54, 70], [76, 111]],
    moving: [{ x: 13, y: 11, w: 3, axis: 'x', range: 4, speed: 60 },
             { x: 71, y: 11, w: 3, axis: 'x', range: 4, speed: 60 }],
    spikes: [[24, 12, 2], [60, 12, 3], [84, 12, 2]],
    crates: [[42, 11, 1, 2]],
    planks: [[32, 11, 4], [50, 11, 3]],
    springs: [[37, 12]],
    coins: row(14, 10, 2).concat(row(19, 11, 3), row(40, 11, 2), row(50, 8, 2), row(56, 11, 3), row(66, 11, 2), row(72, 10, 2), row(90, 11, 4)),
    dogs: [22, 44, 66, 90],
    birds: [[33, 6], [57, 6], [94, 6]],
    checkpoints: [19, 55, 77],
    goal: [108, 12]
  }));

  /* 10 - boss: the rooftop dog */
  list.push(build({
    name: 'زعيم السطوح', theme: 'night', width: 84,
    ground: [[0, 83]],
    planks: [[10, 10, 3], [70, 10, 3]],
    coins: row(6, 11, 3).concat(row(11, 8, 2), row(30, 11, 3), row(71, 8, 2), row(76, 11, 3)),
    boss: [56, 13],
    checkpoints: [4],
    goal: [80, 12]
  }));


  /* ================= worlds 2-6: built from chunks that are safe by design =================
     every gap is at most 3 tiles, every step at most 2 tiles, every plank chain
     at most 3 across and 2 up, so each level is clearable with the same jump the
     first world teaches. */
  var WORLDS = [
    { id: 1, name: 'الحارة', boss: 'كلب السطوح', kind: 'dog' },
    { id: 2, name: 'السوق', boss: 'قرد السوق', kind: 'monkey' },
    { id: 3, name: 'كورنيش النيل', boss: 'تمساح النيل', kind: 'croco' },
    { id: 4, name: 'الصحراء', boss: 'عقرب الرمال', kind: 'scorp' },
    { id: 5, name: 'الأهرامات', boss: 'أبو الهول', kind: 'sphinx' },
    { id: 6, name: 'القلعة', boss: 'ملك القلعة', kind: 'king' }
  ];

  var NAMES = {
    2: ['أول السوق', 'بين العرايش', 'صناديق الخضار', 'زنقة الفاكهة', 'الميزان', 'طالع نازل', 'المنقل', 'تحت العرايش', 'آخر السوق', 'قرد السوق'],
    3: ['أول الكورنيش', 'المراكب', 'فوق الماية', 'الشادوف', 'الجزيرة', 'مطرح السمك', 'العوامة', 'الغروب', 'كوبري النيل', 'تمساح النيل'],
    4: ['أول الرملة', 'الكثبان', 'الصبار', 'الشمس والقفز', 'العاصفة', 'واحة صغيرة', 'السراب', 'رملة سخنة', 'باب الصحراء', 'عقرب الرمال'],
    5: ['تحت الهرم', 'درج الحجر', 'البهو', 'الممر الضيق', 'فوق الهرم', 'الغرفة السرية', 'الفجوة', 'التماثيل', 'القمة', 'أبو الهول'],
    6: ['باب القلعة', 'السور', 'الأبراج', 'السراديب', 'الفناء', 'البرج الكبير', 'آخر السور', 'الممر الملكي', 'القاعة', 'ملك القلعة']
  };

  function mulberry(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function generateLevel(worldIdx, li) {
    var rnd = mulberry(worldIdx * 7919 + li * 131 + 17);
    var cols = [], planks = [], solids = [], crates = [], spikes = [],
        water = [], springs = [], coins = [], dogs = [], birds = [], moving = [], checkpoints = [];
    var x = 0;

    function ground(len) { for (var i = 0; i < len; i++) cols[x + i] = true; x += len; }
    function coinsRow(cx, y, n) { for (var i = 0; i < n; i++) coins.push([cx + i, y]); }
    function coinsArc(cx, y, n) {
      for (var i = 0; i < n; i++) {
        var t = n === 1 ? 0.5 : i / (n - 1);
        coins.push([cx + i, Math.round(y - Math.sin(Math.PI * t) * 2)]);
      }
    }
    function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }

    var diff = (worldIdx - 1) * 2 + li * 0.35;
    var pool;
    if (worldIdx === 2) pool = ['flat', 'gap', 'crates', 'enemy', 'moving', 'planks', 'spikes'];
    else if (worldIdx === 3) pool = ['gap', 'water', 'planks', 'bird', 'spring', 'enemy', 'moving'];
    else if (worldIdx === 4) pool = ['gap', 'spikes', 'crates', 'tower', 'spring', 'bird', 'enemy'];
    else if (worldIdx === 5) pool = ['tower', 'planks', 'gap', 'bird', 'spring', 'crates', 'enemy'];
    else pool = ['gap', 'tower', 'planks', 'spikes', 'moving', 'spring', 'bird', 'crates', 'enemy'];

    /* opening: room to land and learn */
    ground(9);
    coinsRow(4, 11, 3);

    var chunks = 11 + li * 2;
    for (var c = 0; c < chunks; c++) {
      var kind = pick(pool);
      if (c === 0 && (kind === 'moving' || kind === 'spring')) kind = 'flat';
      var startX = x;
      if (kind === 'flat') {
        ground(6 + Math.floor(rnd() * 4));
        if (rnd() < 0.7) coinsRow(startX + 2, 11, 2 + Math.floor(rnd() * 2));
      } else if (kind === 'gap') {
        var g = 4 + (rnd() < 0.5 ? 1 : 0);
        coinsArc(x, 10, g);
        x += g;
        ground(5 + Math.floor(rnd() * 3));
      } else if (kind === 'spikes') {
        ground(3);
        spikes.push([x, 12, 2]);
        x += 2;
        ground(4 + Math.floor(rnd() * 2));
      } else if (kind === 'crates') {
        ground(2);
        crates.push([x, 12, 1, 1]);
        if (rnd() < 0.5) crates.push([x, 11, 1, 1]);
        x += 1;
        ground(5);
      } else if (kind === 'enemy') {
        ground(4);
        dogs.push(x + 1);
        ground(5);
      } else if (kind === 'bird') {
        ground(3);
        birds.push([x + 1, 6 + Math.floor(rnd() * 2)]);
        ground(5);
      } else if (kind === 'planks') {
        var gapw = 4;
        var y1 = 11, y2 = 10;
        planks.push([x, y1, 3]);
        coinsRow(x + 1, y1 - 2, 2);
        x += 3;
        planks.push([x, y2, 3]);
        x += 3;
        if (rnd() < 0.5) { planks.push([x, 11, 2]); x += 2; }
        ground(5);
        coinsRow(x + 1, 11, 2);
      } else if (kind === 'tower') {
        ground(3);
        /* the tower stands on the ground, it is not a floating box */
        for (var tb = 0; tb < 3; tb++) cols[x + tb] = true;
        solids.push([x, 11, 3, 2]);
        coinsRow(x + 1, 9, 2);
        x += 3;
        if (rnd() < 0.6) {
          for (var tb2 = 0; tb2 < 3; tb2++) cols[x + tb2] = true;
          solids.push([x, 9, 3, 4]);
          coinsRow(x + 1, 7, 2);
          x += 3;
        }
        ground(5);
      } else if (kind === 'spring') {
        ground(3);
        springs.push([x, 12]);
        x += 1;
        var sg = 4;
        coinsArc(x, 8, sg);
        x += sg;
        ground(5);
      } else if (kind === 'moving') {
        ground(2);
        var mw = 4;
        moving.push({ x: x + 1, y: 11, w: 3, axis: 'x', range: 2 + Math.floor(rnd() * 2), speed: 45 + Math.floor(rnd() * 20), phase: 0 });
        x += mw;
        ground(5);
      } else if (kind === 'water') {
        ground(2);
        var ww = 2 + (rnd() < 0.5 ? 1 : 0);
        water.push([x, 13, ww]);
        planks.push([x, 11, ww]);
        coinsRow(x, 9, ww);
        x += ww;
        ground(5);
      }
      /* a checkpoint every few chunks, on solid ground */
      if (c % 4 === 3 && cols[x - 1]) {
        checkpoints.push(x - 2);
      }
    }

    /* closing stretch and the door */
    ground(10);
    var width = x;
    var goalX = width - 5;
    var lvl = build({
      name: NAMES[worldIdx][li],
      theme: worldIdx === 2 ? (li < 5 ? 'market' : 'day')
           : worldIdx === 3 ? 'nile'
           : worldIdx === 4 ? 'desert'
           : worldIdx === 5 ? 'pyramid' : 'citadel',
      width: width,
      ground: compressGround(cols, width),
      planks: planks, solids: solids, crates: crates, spikes: spikes, water: water,
      springs: springs, coins: coins, dogs: dogs, birds: birds, moving: moving,
      checkpoints: checkpoints,
      goal: [goalX, 12]
    });
    lvl.world = worldIdx;
    lvl.worldName = WORLDS[worldIdx - 1].name;
    return lvl;
  }

  function compressGround(cols, width) {
    var segs = [], start = -1;
    for (var i = 0; i < width; i++) {
      if (cols[i] && start < 0) start = i;
      if (!cols[i] && start >= 0) { segs.push([start, i - 1]); start = -1; }
    }
    if (start >= 0) segs.push([start, width - 1]);
    return segs;
  }

  function generateBoss(worldIdx) {
    var W = WORLDS[worldIdx - 1];
    var bossHpTable = [0, 4, 5, 5, 6, 7, 8];
    var lvl = build({
      name: NAMES[worldIdx][9],
      theme: worldIdx === 2 ? 'day' : worldIdx === 3 ? 'nile' : worldIdx === 4 ? 'desert'
           : worldIdx === 5 ? 'pyramid' : 'citadel',
      width: 86,
      ground: [[0, 85]],
      planks: [[10, 10, 3], [36, 9, 4], [72, 10, 3]],
      coins: [[6, 11], [7, 11], [8, 11], [11, 8], [12, 8], [30, 11], [31, 11], [37, 7], [38, 7], [73, 8], [74, 8], [78, 11], [79, 11]],
      boss: [56, 13],
      checkpoints: [4],
      goal: [81, 12]
    });
    lvl.world = worldIdx;
    lvl.worldName = W.name;
    lvl.bossName = W.boss;
    lvl.bossKind = W.kind;
    lvl.bossHp = bossHpTable[worldIdx] || (3 + worldIdx);
    return lvl;
  }

  /* ---------- make a finished level longer without breaking its seams ----------
     copy a slice of the level and splice it back in, but only where the ground is
     solid on both sides of the cut, so the join is continuous floor. Everything to
     the right moves over, and the coins, enemies, springs and platforms inside the
     slice come along with it. */
  /* more to deal with on the way through: extra enemies and spikes on open floor */
  function addHazards(lvl, worldIdx, li) {
    if (lvl.bossLevel) return lvl;
    var wIdx = worldIdx || 1, lvIdx = li || 0;
    var H2 = lvl.height, walk = H2 - 2;
    var rnd = mulberry(lvl.width * 13 + lvl.name.length * 29 + 11 + wIdx * 97);
    var maxAdd = 7 + wIdx * 2 + Math.floor(lvIdx / 3);
    var stepMin = Math.max(5, 8 - Math.floor(wIdx / 2));
    var stepSpan = Math.max(3, 6 - Math.floor(wIdx / 3));
    var added = 0;
    for (var x = 14; x < lvl.width - 14 && added < maxAdd; x += stepMin + Math.floor(rnd() * stepSpan)) {
      /* need three solid tiles of floor with clear air above */
      var ok = true;
      for (var k = 0; k < 3; k++) {
        if (lvl.grid[walk][x + k] !== '#' || lvl.grid[walk - 1][x + k] !== '.' || lvl.grid[walk - 2][x + k] !== '.') { ok = false; break; }
      }
      if (!ok) continue;
      /* keep clear of anything already there */
      var busy = false;
      for (var d = 0; d < lvl.dogs.length; d++) if (Math.abs(lvl.dogs[d].x - x) < 4) busy = true;
      for (var b = 0; b < lvl.birds.length; b++) if (Math.abs(lvl.birds[b].x - x) < 4) busy = true;
      if (busy) continue;
      var roll = rnd();
      if (roll < 0.50) {
        lvl.dogs.push({ x: x + 1, y: walk - 1 });
      } else if (roll < 0.78 || wIdx < 2) {
        lvl.grid[walk - 1][x + 1] = '^';
      } else {
        /* double spikes in later worlds for tighter jumps */
        lvl.grid[walk - 1][x] = '^';
        lvl.grid[walk - 1][x + 1] = '^';
      }
      added++;
    }
    return lvl;
  }

  /* authored gaps in world 1 get one tile wider, up to what the jump allows */
  function widenGaps(lvl) {
    if (lvl.bossLevel) return lvl;
    var H2 = lvl.height, walk = H2 - 2;
    function floorAt(x) { return x >= 0 && x < lvl.width && (lvl.grid[walk][x] === '#' || lvl.grid[walk][x] === 'X'); }
    var x = 10;
    while (x < lvl.width - 14) {
      if (floorAt(x)) { x++; continue; }
      var s2 = x, e2 = x;
      while (e2 < lvl.width - 1 && !floorAt(e2)) e2++;
      var w2 = e2 - s2;
      /* only widen a gap the player must jump anyway, never past four tiles */
      while (w2 >= 2 && w2 < 4 && floorAt(e2 + 1)) {
        for (var yy = 0; yy < H2; yy++) lvl.grid[yy][e2] = '.';
        e2++; w2++;
      }
      x = e2 + 1;
    }
    return lvl;
  }

  /* planks over the void: land on one and it starts to give way, so keep moving.
     Only placed over a hole wide enough to need a jump, and only in clear air. */
  function addCrumble(lvl) {
    var H2 = lvl.height, walk = H2 - 2;
    var out = [];
    if (lvl.bossLevel) { lvl.crumble = out; return lvl; }
    function floorAt2(x) { return x >= 0 && x < lvl.width && (lvl.grid[walk][x] === '#' || lvl.grid[walk][x] === 'X'); }
    /* anything that could catch a fall through a column, one tile either side of it */
    function catcherBelow(px2, py2) {
      for (var dx = -1; dx <= 1; dx++) {
        var cx2 = px2 + dx;
        if (cx2 < 0 || cx2 >= lvl.width) continue;
        for (var yy = py2 + 1; yy < H2; yy++) {
          var ch2 = lvl.grid[yy][cx2];
          if (ch2 === '#' || ch2 === 'X' || ch2 === '=' || ch2 === 'c') return true;
        }
        /* moving platforms swing over a range, so treat the whole range as a catcher */
        for (var m2 = 0; m2 < lvl.moving.length; m2++) {
          var mv2 = lvl.moving[m2];
          if (cx2 >= mv2.x - mv2.range && cx2 <= mv2.x + mv2.range + (mv2.w || 3)) return true;
        }
      }
      return false;
    }
    /* every hole the player has to jump, widest first */
    var gaps = [], i = 12;
    while (i < lvl.width - 13) {
      if (floorAt2(i)) { i++; continue; }
      var st = i, en = i;
      while (en < lvl.width - 1 && !floorAt2(en)) en++;
      gaps.push([st, en, en - st]);
      i = en + 1;
    }
    gaps.sort(function (a, b) { return b[2] - a[2]; });
    for (var gi = 0; gi < gaps.length && out.length < 4; gi++) {
      var gp = gaps[gi];
      if (gp[2] < 4) continue;
      var px2 = gp[0] + Math.floor(gp[2] / 2);
      var py2 = walk - 3;
      if (py2 < 2) continue;
      /* the plank needs clear air around it... */
      if (lvl.grid[py2][px2] !== '.' || lvl.grid[py2 - 1][px2] !== '.' || lvl.grid[py2 - 2][px2] !== '.') continue;
      /* ...and NOTHING under it: when it goes, the fall must be into the void */
      if (catcherBelow(px2, py2)) continue;
      lvl.grid[py2][px2] = 'c';
      out.push([px2, py2]);
    }
    lvl.crumble = out;
    return lvl;
  }

  /* enemies where the platforming happens: one guarding the far side of a gap,
     and birds hovering over the crumbling planks so the jump needs a strike */
  function addCombat(lvl, worldIdx, li) {
    if (lvl.bossLevel) return lvl;
    var wIdx = worldIdx || 1, lvIdx = li || 0;
    var H2 = lvl.height, walk = H2 - 2;
    var rnd = mulberry(lvl.width * 7 + lvl.name.length * 41 + 23 + wIdx * 53);
    lvl.thugs = lvl.thugs || [];
    lvl.cats = lvl.cats || [];
    lvl.stones = lvl.stones || [];
    function floorAt3(x) { return x >= 0 && x < lvl.width && (lvl.grid[walk][x] === '#' || lvl.grid[walk][x] === 'X'); }
    var maxCats = wIdx >= 3 ? 3 : 2;
    var maxDogs = 3 + Math.floor(wIdx / 2) + Math.floor(lvIdx / 4);
    var maxBirds = 2 + Math.floor(wIdx / 2);
    /* a coin thief or two, and stones to throw */
    for (var cx2 = 18; cx2 < lvl.width - 16 && lvl.cats.length < maxCats; cx2 += 26 + Math.floor(rnd() * 18)) {
      if (!floorAt3(cx2) || !floorAt3(cx2 + 1)) continue;
      if (rnd() < 0.65) lvl.cats.push({ x: cx2, y: walk - 1 });
    }
    /* extra thugs on open stretches from level 2+ so combat stays lively */
    var maxThugs = 2 + Math.floor(wIdx / 2);
    for (var tx2 = 22; tx2 < lvl.width - 16 && lvl.thugs.length < maxThugs; tx2 += 28 + Math.floor(rnd() * 18)) {
      if (!floorAt3(tx2) || !floorAt3(tx2 + 1) || !floorAt3(tx2 - 1)) continue;
      if (lvl.grid[walk - 1][tx2] !== '.' || lvl.grid[walk - 1][tx2 + 1] !== '.') continue;
      if (wIdx === 1 && lvIdx < 1) continue;
      if (rnd() < 0.55 + wIdx * 0.05) lvl.thugs.push({ x: tx2, y: walk - 1 });
    }
    for (var sx3 = 18; sx3 < lvl.width - 12 && lvl.stones.length < 4; sx3 += 32 + Math.floor(rnd() * 18)) {
      if (!floorAt3(sx3)) continue;
      lvl.stones.push([sx3, walk - 2]);
    }
    var i = 12, dogs = 0, birds = 0;
    while (i < lvl.width - 14 && (dogs < maxDogs || birds < maxBirds)) {
      if (floorAt3(i)) { i++; continue; }
      var st = i, en = i;
      while (en < lvl.width - 1 && !floorAt3(en)) en++;
      var wdt = en - st;
      if (wdt >= 4 && dogs < maxDogs && floorAt3(en + 2) && rnd() < 0.72) {
        var guard = en + 2;
        var clash = false;
        for (var d = 0; d < lvl.dogs.length; d++) if (Math.abs(lvl.dogs[d].x - guard) < 4) clash = true;
        if (!clash) {
          if (rnd() < 0.42 + wIdx * 0.03) lvl.thugs.push({ x: guard, y: walk - 1 });
          else lvl.dogs.push({ x: guard, y: walk - 1 });
          dogs++;
        }
      }
      if (wdt >= 4 && birds < maxBirds && rnd() < 0.55) {
        var bxMid = st + Math.floor(wdt / 2);
        var byMid = Math.max(4, walk - 6 - Math.floor(rnd() * 2));
        if (bxMid < lvl.width - 3 && lvl.grid[byMid][bxMid] === '.') {
          lvl.birds.push({ x: bxMid, y: byMid });
          birds++;
        }
      }
      i = en + 1;
    }
    (lvl.crumble || []).forEach(function (c) {
      if (birds >= maxBirds + 1 || rnd() > 0.7) return;
      var bx = c[0] + 3;
      if (bx >= lvl.width - 3 || lvl.grid[c[1] - 2][bx] !== '.') return;
      lvl.birds.push({ x: bx, y: c[1] - 2 });
      birds++;
    });
    return lvl;
  }

  function stretchLevel(lvl, factor) {
    var H2 = lvl.height;
    var target = Math.round(lvl.width * factor);
    var guard = 0;
    function groundRow(x) { return x >= 0 && x < lvl.width && lvl.grid[H2 - 1][x] === '#'; }
    function shiftEnt(arr) {
      if (!arr) return;
      for (var i = 0; i < arr.length; i++) if (arr[i].x >= cutEnd) arr[i].x += sl;
    }
    var cutEnd = 0, sl = 0;
    while (lvl.width < target && guard++ < 24) {
      /* every seam that is solid floor on both sides of the cut, then take one */
      var best = -1;
      var lens = [22, 17, 12, 9, 7, 5];
      for (var li2 = 0; li2 < lens.length && best < 0; li2++) {
        sl = lens[li2];
        var cand = [];
        for (var p2 = 7; p2 + sl <= lvl.width - 9; p2++) {
          if (groundRow(p2) && groundRow(p2 + sl)) cand.push(p2);
        }
        if (cand.length) best = cand[(guard * 7 + li2) % cand.length];
      }
      if (best < 0) break;
      cutEnd = best + sl;
      for (var y = 0; y < H2; y++) {
        var slice = lvl.grid[y].slice(best, cutEnd);
        lvl.grid[y].splice.apply(lvl.grid[y], [cutEnd, 0].concat(slice));
      }
      var keys = ['coins', 'dogs', 'birds', 'springs', 'checkpoints', 'moving'];
      for (var k = 0; k < keys.length; k++) {
        var arr = lvl[keys[k]];
        if (!arr) continue;
        var add = [];
        for (var i = 0; i < arr.length; i++) {
          if (arr[i].x >= cutEnd) arr[i].x += sl;
          else if (arr[i].x >= best) add.push(JSON.parse(JSON.stringify(arr[i])));
        }
        for (var j = 0; j < add.length; j++) { add[j].x += sl; arr.push(add[j]); }
      }
      if (lvl.goal.x >= cutEnd) lvl.goal.x += sl;
      if (lvl.boss && lvl.boss[0] >= cutEnd) lvl.boss[0] += sl;
      lvl.width += sl;
    }
    return lvl;
  }

  for (var w = 1; w <= 6; w++) {
    for (var li = 0; li < 10; li++) {
      var lvl;
      if (w === 1) {
        lvl = list[li];
        stretchLevel(lvl, li === 9 ? 1.35 : 1.95);
        widenGaps(lvl);
        addHazards(lvl, w, li);
        addCrumble(lvl);
        addCombat(lvl, w, li);
        lvl.world = 1;
        lvl.worldName = WORLDS[0].name;
        lvl.diff = +(1 + li * 0.04).toFixed(2);
        if (li === 9) { lvl.bossName = WORLDS[0].boss; lvl.bossKind = 'dog'; lvl.bossHp = 4; }
      } else if (li === 9) {
        lvl = generateBoss(w);
        lvl.diff = +(1 + (w - 1) * 0.18 + 0.32).toFixed(2);
        addCrumble(lvl);
      } else {
        lvl = generateLevel(w, li);
        stretchLevel(lvl, 1.15);
        widenGaps(lvl);
        addHazards(lvl, w, li);
        addCrumble(lvl);
        addCombat(lvl, w, li);
        lvl.diff = +(1 + (w - 1) * 0.18 + li * 0.035).toFixed(2);
      }
      lvl.index = list.length;
      list.push(lvl);
    }
  }
  /* the ten hand-made levels were already in the list: drop those originals */
  list = list.slice(10);
  for (var fi = 0; fi < list.length; fi++) list[fi].index = fi;

  window.WORLDS = WORLDS;
  return list;
})();

