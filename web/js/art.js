/* حارة - all artwork is drawn in code (no image files). */
var Art = (function () {
  var T = 40;

  function cv(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }
  function mulberry(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function roundRect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  /* gradient helpers */
  function lg(c, x0, y0, x1, y1, stops) {
    var g = c.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function rg(c, x, y, r0, r1, stops) {
    var g = c.createRadialGradient(x, y, r0, x, y, r1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    else { r *= (1 + f); g *= (1 + f); b *= (1 + f); }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }

  var THEMES = {
    day: {
      sky: ['#4fa8d4', '#9bd4ea', '#ffe9c4'], sun: '#fff8dc', glow: 'rgba(255,248,214,0.55)',
      far: '#8fa6c4', mid: '#b98a63', midDark: '#8d6244', near: '#8a5a3f', nearDark: '#5f3b28',
      brick: '#c98a5e', brick2: '#bd7f52', brickDark: '#8f5c3c', brickLight: '#e3ab7c',
      plank: '#9c6a3c', plankDark: '#6f4626', window: '#ffe6a8', windowOff: '#5f7488',
      haze: 'rgba(255,240,205,0.30)', star: 0, moon: 0, water: '#4a90b8',
      mortar: '#9c6a49', stone: '#d9c8ac', stoneDark: '#a89a82', metal: '#8d99a8'
    },
    sunset: {
      sky: ['#2f2450', '#9c4a63', '#ffb26b'], sun: '#ffd9a0', glow: 'rgba(255,180,110,0.5)',
      far: '#6a4c73', mid: '#7d4e5c', midDark: '#5f3947', near: '#4a2b39', nearDark: '#31202a',
      brick: '#a06a55', brick2: '#96604c', brickDark: '#6f4437', brickLight: '#c48a70',
      plank: '#8a5a35', plankDark: '#5f3d23', window: '#ffcf87', windowOff: '#4b3a52',
      haze: 'rgba(255,170,110,0.22)', star: 0.35, moon: 0, water: '#3f6a8f',
      mortar: '#7a4c3f', stone: '#c9b394', stoneDark: '#8f7a60', metal: '#8d99a8'
    },
    market: {
      sky: ['#e8894a', '#f9c88b', '#ffe6bd'], sun: '#fff0c0', glow: 'rgba(255,220,150,0.55)',
      far: '#b0917a', mid: '#c08050', midDark: '#9a5f3a', near: '#8d5334', nearDark: '#66381f',
      brick: '#d09565', brick2: '#c48a5b', brickDark: '#96603d', brickLight: '#eeb887',
      plank: '#a06a3c', plankDark: '#714826', window: '#ffe0a0', windowOff: '#7d6a5a',
      haze: 'rgba(255,220,160,0.30)', star: 0, moon: 0, water: '#4f8fa0',
      mortar: '#a3744c', stone: '#e2cda8', stoneDark: '#b09a72', metal: '#8d99a8'
    },
    night: {
      sky: ['#070d24', '#152544', '#2d4374'], sun: '#f6f2d8', glow: 'rgba(200,220,255,0.32)',
      far: '#1b2947', mid: '#2a3350', midDark: '#1d2540', near: '#141c30', nearDark: '#0b1120',
      brick: '#4a4560', brick2: '#443f58', brickDark: '#2c2940', brickLight: '#615a7a',
      plank: '#5a4630', plankDark: '#3b2d1e', window: '#ffd98a', windowOff: '#26304a',
      haze: 'rgba(120,160,255,0.14)', star: 1, moon: 1, water: '#25456e',
      mortar: '#332f45', stone: '#6a6480', stoneDark: '#3c3850', metal: '#5a6478'
    },
    nile: {
      style: 'nile',
      sky: ['#3f95cc', '#9ed6e8', '#ffeccb'], sun: '#fff6d0', glow: 'rgba(255,246,208,0.5)',
      far: '#8fb0c8', mid: '#c8a274', midDark: '#9a7750', near: '#a9814f', nearDark: '#6f5334',
      brick: '#d0a373', brick2: '#c69a6a', brickDark: '#8f6c46', brickLight: '#e8c193',
      plank: '#a2743f', plankDark: '#714e29', window: '#ffe6a8', windowOff: '#5f7f88',
      haze: 'rgba(210,240,255,0.26)', star: 0, moon: 0, water: '#3f8fbe',
      mortar: '#a87f52', stone: '#e0cba6', stoneDark: '#a89272', metal: '#8d99a8'
    },
    desert: {
      style: 'desert',
      sky: ['#e08f3c', '#f6c883', '#ffeecb'], sun: '#fff4cc', glow: 'rgba(255,240,190,0.55)',
      far: '#d9b784', mid: '#cf9f62', midDark: '#a87b45', near: '#c08a4a', nearDark: '#8a6032',
      brick: '#d2a26a', brick2: '#c8985f', brickDark: '#9a6f42', brickLight: '#ecc38c',
      plank: '#a2743f', plankDark: '#714e29', window: '#ffe0a0', windowOff: '#8a7358',
      haze: 'rgba(255,225,170,0.34)', star: 0, moon: 0, water: '#4f8fa0',
      mortar: '#a87f52', stone: '#e2cda8', stoneDark: '#b09a72', metal: '#8d99a8'
    },
    pyramid: {
      style: 'pyramid', pyramids: true,
      sky: ['#c85f3a', '#f0a860', '#ffe2ae'], sun: '#ffdca0', glow: 'rgba(255,190,120,0.55)',
      far: '#c9a373', mid: '#c08a52', midDark: '#96683c', near: '#a9743f', nearDark: '#7a5029',
      brick: '#c99763', brick2: '#c08d58', brickDark: '#91663c', brickLight: '#e3b684',
      plank: '#a2743f', plankDark: '#714e29', window: '#ffd98a', windowOff: '#7a6244',
      haze: 'rgba(255,200,140,0.30)', star: 0, moon: 0, water: '#4f8fa0',
      mortar: '#9c7146', stone: '#dcc39c', stoneDark: '#a8906a', metal: '#8d99a8'
    },
    citadel: {
      style: 'citadel',
      sky: ['#262a4a', '#6b5068', '#d99a72'], sun: '#ffd9b0', glow: 'rgba(255,200,150,0.42)',
      far: '#4a4058', mid: '#6a5a5a', midDark: '#4a3f42', near: '#7d6a56', nearDark: '#54463a',
      brick: '#8d7a62', brick2: '#84725a', brickDark: '#5f5142', brickLight: '#a8927a',
      plank: '#8a6a42', plankDark: '#5c4529', window: '#ffcf87', windowOff: '#4a4458',
      haze: 'rgba(230,170,140,0.20)', star: 0.55, moon: 0, water: '#3f6a8f',
      mortar: '#6f6152', stone: '#b3a08a', stoneDark: '#7a6a58', metal: '#8d99a8'
    }
  };

  var bgCache = {}, tileCache = {}, moonCache = {}, skyCache = {};

  /* ---------------- backgrounds ---------------- */
  function buildCity(theme, w, h, kind, nile) {
    var c = cv(w, h), x = c.getContext('2d');
    var r = mulberry(kind === 'far' ? 1337 : kind === 'mid' ? 4242 : 909);
    var pal = THEMES[theme];
    var base = h - 4;

    if (kind === 'far') {
      var bx = -20;
      while (bx < w) {
        var bw = 46 + r() * 100;
        var bh = 110 + r() * 200;
        x.fillStyle = lg(x, 0, base - bh, 0, base, [[0, shade(pal.far, 0.10)], [1, pal.far]]);
        x.fillRect(bx, base - bh, bw, bh);
        if (r() < 0.35) {
          var dr = 16 + r() * 20;
          x.beginPath();
          x.arc(bx + bw / 2, base - bh, dr, Math.PI, 0);
          x.fill();
          x.beginPath();
          x.moveTo(bx + bw / 2, base - bh - dr - 8);
          x.lineTo(bx + bw / 2 - 3, base - bh - dr);
          x.lineTo(bx + bw / 2 + 3, base - bh - dr);
          x.closePath(); x.fill();
        }
        if (r() < 0.4) {
          var mx = bx + bw * (0.2 + r() * 0.6), mh = bh + 90 + r() * 110;
          x.fillRect(mx - 4, base - mh, 8, mh);
          x.beginPath(); x.arc(mx, base - mh, 6, Math.PI, 0); x.fill();
          x.fillRect(mx - 1.5, base - mh - 16, 3, 10);
        }
        bx += bw + 6 + r() * 14;
      }
      x.globalCompositeOperation = 'source-atop';
      x.fillStyle = lg(x, 0, 0, 0, h, [[0, pal.haze], [1, 'rgba(0,0,0,0)']]);
      x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = 'source-over';
    } else if (kind === 'mid') {
      var bx2 = -20;
      while (bx2 < w) {
        var bw2 = 105 + r() * 135, bh2 = 220 + r() * 260;
        var top = base - bh2;
        x.fillStyle = lg(x, bx2, 0, bx2 + bw2, 0, [[0, shade(pal.mid, -0.12)], [0.45, pal.mid], [1, shade(pal.mid, -0.2)]]);
        x.fillRect(bx2, top, bw2, bh2);
        x.fillStyle = pal.midDark;
        x.fillRect(bx2, top, bw2, 6);
        x.fillStyle = 'rgba(255,255,255,0.12)';
        x.fillRect(bx2, top, bw2, 2);
        var cols = Math.max(2, Math.floor(bw2 / 26)), rows = Math.max(2, Math.floor(bh2 / 34));
        for (var cy = 0; cy < rows; cy++) {
          for (var cx = 0; cx < cols; cx++) {
            var lit = r() < 0.45;
            var wx = bx2 + 10 + cx * (bw2 - 16) / cols;
            var wy = top + 18 + cy * (bh2 - 24) / rows;
            x.fillStyle = pal.midDark;
            x.fillRect(wx - 1.5, wy - 1.5, 14, 18);
            x.fillStyle = lit ? pal.window : pal.windowOff;
            x.fillRect(wx, wy, 11, 15);
            if (lit) {
              x.fillStyle = 'rgba(255,230,170,0.16)';
              x.fillRect(wx - 4, wy - 4, 19, 23);
            } else {
              x.fillStyle = 'rgba(255,255,255,0.10)';
              x.fillRect(wx, wy, 11, 4);
            }
          }
        }
        if (r() < 0.6) {
          x.fillStyle = pal.midDark;
          x.fillRect(bx2 + bw2 * 0.6, top - 16, 16, 16);
        }
        if (r() < 0.5) {
          x.strokeStyle = pal.midDark; x.lineWidth = 2;
          x.beginPath(); x.arc(bx2 + bw2 * 0.25, top - 10, 8, 0, Math.PI * 2); x.stroke();
        }
        bx2 += bw2 + 8 + r() * 18;
      }
    } else {
      var bx3 = -30;
      while (bx3 < w) {
        var bw3 = 150 + r() * 170, bh3 = 320 + r() * 330;
        var tp = base - bh3;
        x.fillStyle = lg(x, bx3, 0, bx3 + bw3, 0, [[0, shade(pal.near, -0.10)], [0.42, pal.near], [1, shade(pal.near, -0.22)]]);
        x.fillRect(bx3, tp, bw3, bh3);
        x.fillStyle = pal.nearDark;
        x.fillRect(bx3 - 4, tp - 4, bw3 + 8, 9);
        x.fillStyle = 'rgba(255,255,255,0.13)';
        x.fillRect(bx3 - 4, tp - 4, bw3 + 8, 2);
        x.fillStyle = 'rgba(0,0,0,0.30)';
        x.fillRect(bx3 - 4, tp + 5, bw3 + 8, 4);
        for (var st2 = 0; st2 < 3; st2++) {
          var sx0 = bx3 + r() * bw3;
          x.fillStyle = 'rgba(0,0,0,' + (0.03 + r() * 0.05) + ')';
          x.fillRect(sx0, tp + 10, 2 + r() * 5, bh3);
        }
        var n = Math.max(2, Math.floor(bw3 / 52));
        var rows3 = Math.max(4, Math.floor(bh3 / 52));
        for (var i = 0; i < n; i++) {
          var ax = bx3 + 14 + i * (bw3 - 20) / n;
          for (var rowI = 0; rowI < rows3; rowI++) {
            var ay = tp + 26 + rowI * 56;
            var lit2 = r() < 0.5;
            x.fillStyle = 'rgba(0,0,0,0.28)';
            x.beginPath();
            x.moveTo(ax - 3, ay + 32); x.lineTo(ax - 3, ay + 10);
            x.arc(ax + 11, ay + 10, 14, Math.PI, 0);
            x.lineTo(ax + 25, ay + 32);
            x.closePath(); x.fill();
            x.fillStyle = lg(x, ax, ay, ax, ay + 32, lit2
              ? [[0, shade(pal.window, 0.15)], [1, shade(pal.window, -0.25)]]
              : [[0, shade(pal.windowOff, 0.05)], [1, shade(pal.windowOff, -0.35)]]);
            x.beginPath();
            x.moveTo(ax, ay + 30); x.lineTo(ax, ay + 10);
            x.arc(ax + 11, ay + 10, 11, Math.PI, 0);
            x.lineTo(ax + 22, ay + 30);
            x.closePath(); x.fill();
            x.strokeStyle = 'rgba(20,12,8,0.45)'; x.lineWidth = 1.6;
            x.beginPath(); x.moveTo(ax + 11, ay + 1); x.lineTo(ax + 11, ay + 30); x.stroke();
            x.fillStyle = pal.nearDark;
            x.fillRect(ax - 3, ay + 30, 28, 4);
            x.fillStyle = 'rgba(255,255,255,0.12)';
            x.fillRect(ax - 3, ay + 30, 28, 1.5);
            if (lit2) {
              /* a warm pool of light spilling onto the wall, not a flat rectangle */
              var gl = x.createRadialGradient(ax + 11, ay + 16, 2, ax + 11, ay + 16, 34);
              gl.addColorStop(0, 'rgba(255,206,120,0.34)');
              gl.addColorStop(0.55, 'rgba(255,186,96,0.13)');
              gl.addColorStop(1, 'rgba(255,186,96,0)');
              x.fillStyle = gl;
              x.fillRect(ax - 24, ay - 18, 70, 74);
              /* a sill highlight and sometimes a curtain or a silhouette */
              x.fillStyle = 'rgba(255,238,190,0.55)';
              x.fillRect(ax, ay + 26, 22, 2);
              var deco = r();
              if (deco < 0.3) {
                x.fillStyle = 'rgba(120,60,30,0.55)';
                x.fillRect(ax + 1, ay + 4, 9, 24);
                x.fillRect(ax + 13, ay + 4, 8, 24);
              } else if (deco < 0.45) {
                x.fillStyle = 'rgba(40,24,14,0.5)';
                x.beginPath();
                x.arc(ax + 11, ay + 20, 5, 0, Math.PI * 2);
                x.fill();
                x.fillRect(ax + 6, ay + 22, 10, 9);
              }
            }
            if (r() < 0.45) {
              x.fillStyle = 'rgba(70,45,30,0.85)';
              x.fillRect(ax - 8, ay + 4, 6, 26);
              x.fillRect(ax + 24, ay + 4, 6, 26);
              x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 1;
              for (var sl = 0; sl < 5; sl++) {
                x.beginPath(); x.moveTo(ax - 8, ay + 8 + sl * 5); x.lineTo(ax - 2, ay + 8 + sl * 5); x.stroke();
                x.beginPath(); x.moveTo(ax + 24, ay + 8 + sl * 5); x.lineTo(ax + 30, ay + 8 + sl * 5); x.stroke();
              }
            }
          }
        }
        if (r() < 0.7) {
          var by = tp + 70 + r() * (bh3 - 140);
          x.fillStyle = 'rgba(0,0,0,0.25)';
          x.fillRect(bx3 + 6, by + 4, bw3 - 12, 5);
          x.fillStyle = pal.nearDark;
          x.fillRect(bx3 + 8, by, bw3 - 16, 6);
          x.fillStyle = 'rgba(255,255,255,0.12)';
          x.fillRect(bx3 + 8, by, bw3 - 16, 2);
          for (var b = 0; b < 6; b++) {
            x.fillStyle = pal.nearDark;
            x.fillRect(bx3 + 12 + b * (bw3 - 24) / 6, by - 16, 3, 16);
          }
          x.fillStyle = pal.nearDark;
          x.fillRect(bx3 + 10, by - 18, bw3 - 20, 3);
          if (r() < 0.5) {
            x.fillStyle = '#3f6b3a';
            x.beginPath(); x.ellipse(bx3 + bw3 * 0.35, by - 26, 10, 8, 0, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#547f45';
            x.beginPath(); x.ellipse(bx3 + bw3 * 0.35 + 5, by - 31, 7, 6, 0, 0, Math.PI * 2); x.fill();
          }
        }
        if (r() < 0.45) {
          var ly = tp + 40 + r() * 120;
          x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 1.5;
          x.beginPath(); x.moveTo(bx3, ly); x.quadraticCurveTo(bx3 + bw3 / 2, ly + 12, bx3 + bw3, ly); x.stroke();
          for (var k = 0; k < 4; k++) {
            var cxk = bx3 + 20 + k * (bw3 - 40) / 4;
            var cyk = ly + 4 + Math.sin(k) * 2;
            x.fillStyle = ['#e05b5b', '#5bc0de', '#f0c040', '#8bd450'][k % 4];
            x.fillRect(cxk, cyk, 12, 15);
            x.fillStyle = 'rgba(0,0,0,0.16)';
            x.fillRect(cxk + 8, cyk, 4, 15);
          }
        }
        if (r() < 0.55) {
          var tx0 = bx3 + bw3 * (0.1 + r() * 0.6);
          x.fillStyle = pal.nearDark;
          x.fillRect(tx0, tp - 30, 22, 26);
          x.fillStyle = 'rgba(255,255,255,0.12)';
          x.fillRect(tx0, tp - 30, 22, 4);
        }
        if (r() < 0.4) {
          var dx0 = bx3 + bw3 * (0.2 + r() * 0.5);
          x.fillStyle = pal.nearDark;
          x.beginPath(); x.arc(dx0, tp - 18, 11, 0, Math.PI * 2); x.fill();
          x.fillStyle = 'rgba(255,255,255,0.16)';
          x.beginPath(); x.arc(dx0 - 3, tp - 21, 7, 0, Math.PI * 2); x.fill();
          x.fillStyle = pal.nearDark;
          x.fillRect(dx0 - 2, tp - 12, 4, 12);
        }
        if (r() < 0.45) {
          var ax0 = bx3 + bw3 * (0.3 + r() * 0.5);
          x.strokeStyle = pal.nearDark; x.lineWidth = 2;
          x.beginPath(); x.moveTo(ax0, tp); x.lineTo(ax0, tp - 26); x.stroke();
          x.lineWidth = 1.4;
          x.beginPath();
          x.moveTo(ax0 - 9, tp - 26); x.lineTo(ax0 + 9, tp - 26);
          x.moveTo(ax0 - 6, tp - 20); x.lineTo(ax0 + 6, tp - 20);
          x.stroke();
        }
        if (r() < 0.35) {
          var acx = bx3 + bw3 * (0.05 + r() * 0.7);
          x.fillStyle = shade(pal.near, -0.3);
          x.fillRect(acx, tp + 14, 26, 18);
          x.fillStyle = 'rgba(255,255,255,0.10)';
          x.fillRect(acx, tp + 14, 26, 3);
          x.fillStyle = 'rgba(0,0,0,0.22)';
          for (var acf = 0; acf < 4; acf++) x.fillRect(acx + 2, tp + 17 + acf * 4, 22, 1.4);
        }
        /* a rooftop water tank on legs */
        if (r() < 0.45) {
          var tkx = bx3 + bw3 * (0.12 + r() * 0.6), tk = shade(pal.nearDark, 0.1);
          x.fillStyle = tk;
          x.fillRect(tkx - 12, tp - 34, 24, 26);
          x.beginPath(); x.ellipse(tkx, tp - 34, 12, 4, 0, 0, Math.PI * 2); x.fill();
          x.fillStyle = 'rgba(255,255,255,0.14)';
          x.fillRect(tkx - 10, tp - 32, 4, 22);
          x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 2;
          x.beginPath();
          x.moveTo(tkx - 9, tp - 8); x.lineTo(tkx - 9, tp);
          x.moveTo(tkx + 9, tp - 8); x.lineTo(tkx + 9, tp);
          x.stroke();
        }
        /* a little room on the roof with a door and a window */
        if (r() < 0.3) {
          var rmx = bx3 + bw3 * (0.1 + r() * 0.55), rmw = 34 + r() * 22, rmh = 30 + r() * 18;
          x.fillStyle = shade(pal.near, 0.05);
          x.fillRect(rmx, tp - rmh, rmw, rmh);
          x.fillStyle = pal.nearDark;
          x.fillRect(rmx - 3, tp - rmh - 4, rmw + 6, 5);
          x.fillStyle = 'rgba(0,0,0,0.42)';
          x.fillRect(rmx + 6, tp - 18, 10, 18);
          x.fillStyle = 'rgba(255,196,110,0.5)';
          x.fillRect(rmx + rmw - 16, tp - rmh + 8, 9, 10);
        }
        /* a balcony with an iron railing */
        if (r() < 0.4) {
          var bly = tp + 90 + r() * Math.max(40, bh3 - 200);
          var blx = bx3 + bw3 * (0.12 + r() * 0.4), blw = Math.min(64, bw3 * 0.5);
          x.fillStyle = 'rgba(0,0,0,0.28)';
          x.fillRect(blx, bly + 12, blw, 5);
          x.fillStyle = pal.nearDark;
          x.fillRect(blx - 2, bly + 10, blw + 4, 5);
          x.fillStyle = 'rgba(255,255,255,0.12)';
          x.fillRect(blx - 2, bly + 10, blw + 4, 1.5);
          x.strokeStyle = pal.nearDark; x.lineWidth = 1.6;
          for (var rr = 0; rr < blw / 7; rr++) {
            x.beginPath();
            x.moveTo(blx + 2 + rr * 7, bly + 10);
            x.lineTo(blx + 2 + rr * 7, bly - 14);
            x.stroke();
          }
          x.beginPath(); x.moveTo(blx - 2, bly - 14); x.lineTo(blx + blw + 2, bly - 14); x.stroke();
          /* something hanging over the rail: a rug or washing */
          if (r() < 0.6) {
            var cols = ['#c0553f', '#3f6fc0', '#d8a13a', '#3fa06a'];
            for (var cl2 = 0; cl2 < 3; cl2++) {
              x.fillStyle = cols[Math.floor(r() * 4)];
              x.globalAlpha = 0.75;
              x.fillRect(blx + 6 + cl2 * (blw / 3), bly - 13, blw / 4, 14 + r() * 6);
              x.globalAlpha = 1;
            }
          }
        }
        /* a washing line strung across the facade */
        if (r() < 0.4) {
          var ly2 = tp + 60 + r() * Math.max(30, bh3 - 150);
          x.strokeStyle = 'rgba(20,14,10,0.5)'; x.lineWidth = 1.4;
          x.beginPath();
          x.moveTo(bx3 + 6, ly2);
          x.quadraticCurveTo(bx3 + bw3 / 2, ly2 + 10, bx3 + bw3 - 6, ly2);
          x.stroke();
          var clothes = ['#e8e2d2', '#c05a45', '#5f8fc0', '#e0b64a', '#7fb37a'];
          for (var cl3 = 0; cl3 < 4; cl3++) {
            var cx3 = bx3 + 14 + cl3 * (bw3 - 28) / 4;
            var sag = Math.sin((cx3 - bx3) / bw3 * Math.PI) * 9;
            x.fillStyle = clothes[Math.floor(r() * 5)];
            x.globalAlpha = 0.85;
            x.fillRect(cx3, ly2 + sag, 12 + r() * 6, 16 + r() * 10);
            x.globalAlpha = 1;
          }
        }
        bx3 += bw3 + 14 + r() * 20;
      }
      if (nile) {
        /* palms along the corniche */
        for (var pi = 0; pi < 6; pi++) {
          var px = r() * w, ph = 60 + r() * 40;
          x.strokeStyle = 'rgba(30,40,30,0.55)'; x.lineWidth = 4;
          x.beginPath(); x.moveTo(px, base); x.quadraticCurveTo(px + 6, base - ph * 0.6, px + 2, base - ph); x.stroke();
          x.strokeStyle = 'rgba(40,80,45,0.6)'; x.lineWidth = 3;
          for (var fr = 0; fr < 6; fr++) {
            var a = -Math.PI / 2 + (fr - 2.5) * 0.45;
            x.beginPath();
            x.moveTo(px + 2, base - ph);
            x.quadraticCurveTo(px + 2 + Math.cos(a) * 18, base - ph + Math.sin(a) * 12,
              px + 2 + Math.cos(a) * 30, base - ph + Math.sin(a) * 8 + 14);
            x.stroke();
          }
        }
      }
      x.globalCompositeOperation = 'source-atop';
      x.fillStyle = lg(x, 0, h * 0.45, 0, h, [[0, 'rgba(0,0,0,0)'], [1, pal.haze]]);
      x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = 'source-over';
    }
    return c;
  }

  function duneCurve(x, w, base, amp, seed, step) {
    var r = mulberry(seed);
    var p1 = r() * 6.28, p2 = r() * 6.28;
    var pts = [];
    for (var i = 0; i <= w; i += step) {
      /* long rolling dunes, not sharp peaks */
      var hh = 0.42 + 0.34 * Math.sin(i * 0.0032 + p1) + 0.16 * Math.sin(i * 0.0091 + p2);
      pts.push(base - Math.max(0.08, hh) * amp - r() * 4);
    }
    return pts;
  }

  function buildDunes(theme, w, h, kind) {
    var c = cv(w, h), x = c.getContext('2d');
    var pal = THEMES[theme];
    var base = h - 4;
    var seed = kind === 'far' ? 11 : kind === 'mid' ? 22 : 33;
    var col = kind === 'far' ? pal.far : kind === 'mid' ? pal.mid : pal.near;
    var amp = kind === 'far' ? 210 : kind === 'mid' ? 300 : 400;

    /* pyramids on the horizon */
    if (kind !== 'near' && pal.pyramids) {
      var px = 120;
      while (px < w) {
        var pw = 420 + (seed % 3) * 90, ph = pw * 0.66;
        x.fillStyle = lg(x, px, base - ph, px + pw, base, [[0, shade(pal.far, 0.16)], [1, shade(pal.far, -0.05)]]);
        x.beginPath();
        x.moveTo(px, base - amp * 0.25);
        x.lineTo(px + pw / 2, base - ph - amp * 0.25);
        x.lineTo(px + pw, base - amp * 0.25);
        x.closePath(); x.fill();
        /* shaded face */
        x.fillStyle = 'rgba(0,0,0,0.10)';
        x.beginPath();
        x.moveTo(px + pw / 2, base - ph - amp * 0.25);
        x.lineTo(px + pw, base - amp * 0.25);
        x.lineTo(px + pw / 2, base - amp * 0.25);
        x.closePath(); x.fill();
        px += pw + 200 + (seed % 2) * 120;
      }
    }

    /* dunes */
    var pts = duneCurve(x, w, base, amp, seed, 8);
    x.fillStyle = lg(x, 0, base - amp, 0, base, [[0, shade(col, 0.14)], [0.6, col], [1, shade(col, -0.14)]]);
    x.beginPath();
    x.moveTo(0, base + 10);
    for (var i = 0; i < pts.length; i++) x.lineTo(i * 8, pts[i]);
    x.lineTo(w, base + 10);
    x.closePath(); x.fill();
    /* dune crest highlight */
    x.strokeStyle = 'rgba(255,255,255,0.16)'; x.lineWidth = 2;
    x.beginPath();
    for (var j = 0; j < pts.length; j++) { if (j === 0) x.moveTo(0, pts[j]); else x.lineTo(j * 8, pts[j]); }
    x.stroke();
    /* wind ripples */
    if (kind === 'near') {
      x.strokeStyle = 'rgba(0,0,0,0.06)'; x.lineWidth = 2;
      for (var rp = 0; rp < 14; rp++) {
        var ry0 = base - 20 - rp * 16;
        x.beginPath();
        x.moveTo(0, ry0);
        for (var rx0 = 0; rx0 <= w; rx0 += 16) x.lineTo(rx0, ry0 + Math.sin(rx0 * 0.02 + rp) * 3);
        x.stroke();
      }
    }

    if (kind === 'near') {
      /* palms and rocks */
      var r2 = mulberry(seed);
      for (var k = 0; k < 7; k++) {
        var px2 = r2() * w, ph2 = 70 + r2() * 50;
        x.strokeStyle = 'rgba(70,55,35,0.65)'; x.lineWidth = 4;
        x.beginPath(); x.moveTo(px2, base); x.quadraticCurveTo(px2 + 7, base - ph2 * 0.6, px2 + 3, base - ph2); x.stroke();
        x.strokeStyle = 'rgba(58,86,50,0.7)'; x.lineWidth = 3;
        for (var fr = 0; fr < 6; fr++) {
          var a = -Math.PI / 2 + (fr - 2.5) * 0.42;
          x.beginPath();
          x.moveTo(px2 + 3, base - ph2);
          x.quadraticCurveTo(px2 + 3 + Math.cos(a) * 18, base - ph2 + Math.sin(a) * 12,
            px2 + 3 + Math.cos(a) * 32, base - ph2 + Math.sin(a) * 6 + 16);
          x.stroke();
        }
      }
      for (var rk = 0; rk < 5; rk++) {
        var rx = r2() * w, ry = base - 10 - r2() * 40, rw = 12 + r2() * 18;
        x.fillStyle = 'rgba(90,72,50,0.55)';
        x.beginPath(); x.ellipse(rx, ry, rw, rw * 0.6, 0, 0, Math.PI * 2); x.fill();
      }
    }
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = lg(x, 0, h * 0.4, 0, h, [[0, 'rgba(0,0,0,0)'], [1, pal.haze]]);
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'source-over';
    return c;
  }

  function buildCitadel(theme, w, h, kind) {
    var c = cv(w, h), x = c.getContext('2d');
    var pal = THEMES[theme];
    var base = h - 4;
    var r = mulberry(kind === 'far' ? 77 : kind === 'mid' ? 88 : 99);

    if (kind === 'far') {
      /* the citadel on its hill, with domes and minarets */
      x.fillStyle = pal.far;
      x.beginPath();
      x.moveTo(0, base);
      x.quadraticCurveTo(w * 0.5, base - 170, w, base);
      x.closePath(); x.fill();
      var cx0 = w * 0.5;
      x.fillStyle = shade(pal.far, -0.1);
      x.fillRect(cx0 - 90, base - 150, 180, 90);
      x.beginPath(); x.arc(cx0 - 30, base - 150, 34, Math.PI, 0); x.fill();
      x.beginPath(); x.arc(cx0 + 40, base - 150, 26, Math.PI, 0); x.fill();
      x.fillRect(cx0 - 74, base - 220, 10, 74);
      x.beginPath(); x.arc(cx0 - 69, base - 220, 7, Math.PI, 0); x.fill();
      x.fillRect(cx0 + 62, base - 200, 8, 54);
      x.beginPath(); x.arc(cx0 + 66, base - 200, 6, Math.PI, 0); x.fill();
    } else if (kind === 'mid') {
      /* long curtain wall with towers */
      var bx = -20;
      while (bx < w) {
        var bw = 120 + r() * 90, bh = 150 + r() * 90;
        x.fillStyle = lg(x, 0, base - bh, 0, base, [[0, pal.mid], [1, shade(pal.mid, -0.2)]]);
        x.fillRect(bx, base - bh, bw, bh);
        x.fillStyle = pal.midDark;
        x.fillRect(bx, base - bh, bw, 8);
        for (var m = 0; m < bw / 26; m++) {
          x.fillRect(bx + 6 + m * 26, base - bh - 10, 14, 10);
        }
        for (var wnd = 0; wnd < 3; wnd++) {
          var wy = base - bh + 40 + wnd * 44;
          x.fillStyle = pal.windowOff;
          roundRect(x, bx + bw * 0.5 - 7, wy, 14, 22, 6); x.fill();
        }
        bx += bw + 30 + r() * 40;
      }
    } else {
      /* near wall: stone courses, arrow slits, crenellations */
      var bx3 = -30;
      while (bx3 < w) {
        var bw3 = 180 + r() * 160, bh3 = 200 + r() * 200;
        var tp = base - bh3;
        x.fillStyle = lg(x, bx3, tp, bx3 + bw3, base, [[0, shade(pal.near, 0.06)], [0.5, pal.near], [1, shade(pal.near, -0.22)]]);
        x.fillRect(bx3, tp, bw3, bh3);
        /* crenellations */
        for (var cr = 0; cr < bw3 / 34; cr++) {
          x.fillStyle = pal.near;
          x.fillRect(bx3 + cr * 34, tp - 18, 20, 20);
          x.fillStyle = 'rgba(255,255,255,0.10)';
          x.fillRect(bx3 + cr * 34, tp - 18, 20, 3);
        }
        /* stone courses */
        x.strokeStyle = 'rgba(0,0,0,0.18)'; x.lineWidth = 1.5;
        for (var row = 0; row < bh3 / 26; row++) {
          x.beginPath(); x.moveTo(bx3, tp + row * 26); x.lineTo(bx3 + bw3, tp + row * 26); x.stroke();
          var off = (row % 2) * 26;
          for (var col = 0; col < bw3 / 52; col++) {
            x.beginPath(); x.moveTo(bx3 + off + col * 52, tp + row * 26); x.lineTo(bx3 + off + col * 52, tp + row * 26 + 26); x.stroke();
          }
        }
        /* arrow slits */
        for (var sl2 = 0; sl2 < 3; sl2++) {
          var sx2 = bx3 + 40 + sl2 * (bw3 - 80) / 3;
          var sy2 = tp + 60 + r() * 60;
          x.fillStyle = 'rgba(10,8,6,0.75)';
          roundRect(x, sx2, sy2, 9, 34, 4); x.fill();
          x.fillStyle = 'rgba(255,255,255,0.08)';
          x.fillRect(sx2 - 3, sy2 - 3, 15, 3);
        }
        /* a banner */
        if (r() < 0.5) {
          var bx4 = bx3 + bw3 * 0.5;
          x.fillStyle = '#8a2b2b';
          x.beginPath();
          x.moveTo(bx4, tp + 30); x.lineTo(bx4 + 34, tp + 38); x.lineTo(bx4, tp + 74);
          x.closePath(); x.fill();
          x.fillStyle = '#f0c060';
          x.beginPath(); x.arc(bx4 + 12, tp + 46, 5, 0, Math.PI * 2); x.fill();
        }
        bx3 += bw3 + 16 + r() * 26;
      }
    }
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = lg(x, 0, h * 0.45, 0, h, [[0, 'rgba(0,0,0,0)'], [1, pal.haze]]);
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'source-over';
    return c;
  }

  function buildSkyline(theme, w, h, kind) {
    var pal = THEMES[theme];
    var style = pal.style || 'city';
    if (style === 'desert' || style === 'pyramid') return buildDunes(theme, w, h, kind);
    if (style === 'citadel') return buildCitadel(theme, w, h, kind);
    return buildCity(theme, w, h, kind, style === 'nile');
  }

  function getBg(theme) {
    if (bgCache[theme]) return bgCache[theme];
    var W = 1600, H = 720;
    var o = {
      far: buildSkyline(theme, W, H, 'far'),
      mid: buildSkyline(theme, W, H, 'mid'),
      near: buildSkyline(theme, W, H, 'near')
    };
    bgCache[theme] = o;
    return o;
  }

  function buildSky(theme, w, h) {
    var pal = THEMES[theme];
    var c = cv(w, h), x = c.getContext('2d');
    x.fillStyle = lg(x, 0, 0, 0, h, [[0, pal.sky[0]], [0.55, pal.sky[1]], [1, pal.sky[2]]]);
    x.fillRect(0, 0, w, h);
    /* stars baked in */
    if (pal.star > 0) {
      var r = mulberry(77);
      for (var i = 0; i < 90; i++) {
        var sx = r() * w, sy = r() * h * 0.62, s = r() * 1.8 + 0.4;
        x.globalAlpha = pal.star * (0.3 + 0.7 * r());
        x.fillStyle = '#fff';
        x.fillRect(sx, sy, s, s);
      }
      x.globalAlpha = 1;
    }
    var cx = w * 0.78, cy = h * 0.24, rad = pal.moon ? 34 : 46;
    x.fillStyle = rg(x, cx, cy, rad * 0.4, rad * 3.2, [[0, pal.glow], [1, 'rgba(255,255,255,0)']]);
    x.beginPath(); x.arc(cx, cy, rad * 3.2, 0, Math.PI * 2); x.fill();
    if (pal.moon) {
      var size = rad * 3, mc = cv(size, size), mx = mc.getContext('2d');
      mx.fillStyle = rg(mx, size / 2 - 6, size / 2 - 6, 2, rad, [[0, '#ffffff'], [1, pal.sun]]);
      mx.beginPath(); mx.arc(size / 2, size / 2, rad, 0, Math.PI * 2); mx.fill();
      mx.globalCompositeOperation = 'destination-out';
      mx.beginPath(); mx.arc(size / 2 - rad * 0.5, size / 2 - rad * 0.28, rad * 0.95, 0, Math.PI * 2); mx.fill();
      x.drawImage(mc, cx - size / 2, cy - size / 2);
    } else {
      x.fillStyle = rg(x, cx - rad * 0.3, cy - rad * 0.3, 2, rad, [[0, '#ffffff'], [0.6, pal.sun], [1, shade(pal.sun, -0.18)]]);
      x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fill();
    }
    /* soft cloud bands */
    if (!pal.moon) {
      var rc = mulberry(31);
      for (var cl = 0; cl < 5; cl++) {
        var cyy = h * (0.1 + rc() * 0.32), cxx = rc() * w, cw = 120 + rc() * 220, chh = 14 + rc() * 16;
        x.globalAlpha = 0.16;
        x.fillStyle = '#ffffff';
        for (var puff = 0; puff < 5; puff++) {
          x.beginPath();
          x.ellipse(cxx + puff * cw * 0.22, cyy + Math.sin(puff) * 4, cw * 0.3, chh * 0.5, 0, 0, Math.PI * 2);
          x.fill();
        }
        x.globalAlpha = 1;
      }
    }
    return c;
  }

  function drawSky(ctx, theme, t, viewW, viewH) {
    var pal = THEMES[theme];
    var key = theme + '|' + Math.round(viewW) + 'x' + Math.round(viewH);
    if (!skyCache[key]) skyCache[key] = buildSky(theme, viewW, viewH);
    ctx.drawImage(skyCache[key], 0, 0);
    /* a few stars twinkle over the baked ones */
    if (pal.star > 0) {
      var r = mulberry(707);
      ctx.fillStyle = '#ffffff';
      for (var i = 0; i < 14; i++) {
        var sx = r() * viewW, sy = r() * viewH * 0.6, s = 1 + r() * 1.4;
        ctx.globalAlpha = pal.star * (0.25 + 0.75 * Math.abs(Math.sin(t * 0.9 + i * 1.7)));
        ctx.fillRect(sx, sy, s, s);
      }
      ctx.globalAlpha = 1;
    }
  }

  var hazeGrad = {};
  function drawParallax(ctx, theme, camX, camY, viewW, viewH) {
    var b = getBg(theme);
    var layers = [[b.far, 0.10, 0.02], [b.mid, 0.28, 0.05], [b.near, 0.52, 0.09]];
    for (var i = 0; i < layers.length; i++) {
      var img = layers[i][0], f = layers[i][1], vf = layers[i][2];
      var lw = img.width;
      var off = -((camX * f) % lw);
      var oy = viewH - img.height + 40 + camY * vf;
      ctx.drawImage(img, off, oy);
      if (off + lw < viewW) ctx.drawImage(img, off + lw, oy);
    }
    var hk = theme + Math.round(viewH);
    if (!hazeGrad[hk]) {
      hazeGrad[hk] = lg(ctx, 0, viewH * 0.55, 0, viewH, [[0, 'rgba(0,0,0,0)'], [1, THEMES[theme].haze]]);
    }
    ctx.fillStyle = hazeGrad[hk];
    ctx.fillRect(0, viewH * 0.55, viewW, viewH * 0.45);
  }

  /* one shared ink pass for every figure: render the sprite once into a small
     buffer, stamp its dark silhouette around the edge, then lay a single rim
     light on it from the top left. Every character and enemy gets the same
     treatment, so nothing looks pasted on. */
  var inkBuf = null, inkCtx = null, inkSil = null, inkSilCtx = null;
  function ink(ctx, bx, by, bw, bh, fn) {
    var pad = 5;
    var W = Math.ceil(bw) + pad * 2, H = Math.ceil(bh) + pad * 2;
    if (!inkBuf) {
      inkBuf = cv(W, H); inkCtx = inkBuf.getContext('2d');
      inkSil = cv(W, H); inkSilCtx = inkSil.getContext('2d');
    }
    if (inkBuf.width < W || inkBuf.height < H) {
      inkBuf.width = W; inkBuf.height = H;
      inkSil.width = W; inkSil.height = H;
    }
    inkCtx.setTransform(1, 0, 0, 1, 0, 0);
    inkCtx.clearRect(0, 0, inkBuf.width, inkBuf.height);
    inkCtx.save();
    inkCtx.translate(pad - bx, pad - by);
    fn(inkCtx);
    inkCtx.restore();
    /* one light direction for the whole game */
    inkCtx.globalCompositeOperation = 'source-atop';
    var rim = inkCtx.createLinearGradient(pad, pad, pad + bw * 0.7, pad + bh);
    rim.addColorStop(0, 'rgba(255,244,214,0.22)');
    rim.addColorStop(0.45, 'rgba(255,244,214,0.04)');
    rim.addColorStop(1, 'rgba(0,0,0,0.16)');
    inkCtx.fillStyle = rim;
    inkCtx.fillRect(0, 0, inkBuf.width, inkBuf.height);
    inkCtx.globalCompositeOperation = 'source-over';

    inkSilCtx.setTransform(1, 0, 0, 1, 0, 0);
    inkSilCtx.clearRect(0, 0, inkSil.width, inkSil.height);
    inkSilCtx.drawImage(inkBuf, 0, 0);
    inkSilCtx.globalCompositeOperation = 'source-in';
    inkSilCtx.fillStyle = 'rgba(14,9,6,0.9)';
    inkSilCtx.fillRect(0, 0, inkSil.width, inkSil.height);
    inkSilCtx.globalCompositeOperation = 'source-over';

    for (var a = 0; a < 6; a++) {
      var ang = a * Math.PI / 3;
      ctx.drawImage(inkSil, bx - pad + Math.cos(ang) * 1.6, by - pad + Math.sin(ang) * 1.6);
    }
    ctx.drawImage(inkBuf, bx - pad, by - pad);
  }

  /* the layer in front of the camera: a wire across the street with a lamp on it.
     It is what turns a flat painting into a street. */
  function drawForeground(ctx, theme, camX, camY, t, viewW, viewH) {
    var pal = THEMES[theme];
    var night = (pal.star || 0) > 0.2;
    ctx.save();
    ctx.strokeStyle = night ? 'rgba(10,12,18,0.85)' : 'rgba(24,18,14,0.55)';
    ctx.lineWidth = 2;
    for (var i = 0; i < 2; i++) {
      var y0 = viewH * (0.16 + i * 0.1) - (camY * 0.06);
      var x0 = -60 + (((-camX * 0.9) + i * 520) % 760);
      for (var k = 0; k < 3; k++) {
        var sx = x0 + k * 700;
        ctx.beginPath();
        ctx.moveTo(sx, y0);
        ctx.quadraticCurveTo(sx + 350, y0 + 46, sx + 700, y0 - 6);
        ctx.stroke();
        /* colorful Egyptian street bunting (زينة الحارة) + glowing fanous lantern */
        if (i === 0) {
          var bColors = ['#f5c945', '#e85d4a', '#4ecdc4', '#ff9f43', '#a55eea'];
          for (var bf = 1; bf <= 7; bf++) {
            var bt = bf / 8;
            var bx = sx + bt * 700;
            var by = (1 - bt) * (1 - bt) * y0 + 2 * (1 - bt) * bt * (y0 + 46) + bt * bt * (y0 - 6);
            var sway = Math.sin(t * 2.4 + bf * 0.9) * 2.5;
            ctx.fillStyle = bColors[bf % bColors.length];
            ctx.globalAlpha = night ? 0.85 : 0.72;
            ctx.beginPath();
            ctx.moveTo(bx - 7, by); ctx.lineTo(bx + 7, by); ctx.lineTo(bx + sway, by + 13);
            ctx.closePath(); ctx.fill();
          }
          ctx.globalAlpha = 1;
          var lx = sx + 350, ly = y0 + 24;
          var swing = Math.sin(t * 1.9 + k) * 0.08;
          ctx.save();
          ctx.translate(lx, ly - 14);
          ctx.rotate(swing);
          ctx.strokeStyle = night ? 'rgba(10,12,18,0.85)' : 'rgba(24,18,14,0.6)';
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 14); ctx.stroke();
          var g = ctx.createRadialGradient(0, 22, 2, 0, 22, night ? 92 : 44);
          g.addColorStop(0, night ? 'rgba(255,214,120,0.45)' : 'rgba(255,220,140,0.22)');
          g.addColorStop(1, 'rgba(255,214,120,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(0, 22, night ? 92 : 44, 0, Math.PI * 2); ctx.fill();
          /* fanous body */
          ctx.fillStyle = '#3a2414';
          ctx.beginPath(); ctx.moveTo(-6, 15); ctx.lineTo(6, 15); ctx.lineTo(0, 9); ctx.closePath(); ctx.fill();
          ctx.fillStyle = night ? '#ffe28a' : '#f5c945';
          ctx.beginPath(); ctx.moveTo(-6, 15); ctx.lineTo(6, 15); ctx.lineTo(9, 24); ctx.lineTo(5, 31); ctx.lineTo(-5, 31); ctx.lineTo(-9, 24); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = '#3a2414';
          ctx.fillRect(-6, 31, 12, 3);
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  /* ---------------- tiles ---------------- */
  function tileSet(theme) {
    if (tileCache[theme]) return tileCache[theme];
    var pal = THEMES[theme];
    var set = {};

    /* solid block: old masonry with mortar, chips and moss */
    var c = cv(T, T), x = c.getContext('2d');
    x.fillStyle = lg(x, 0, 0, 0, T, [[0, pal.brick], [1, pal.brickDark]]);
    x.fillRect(0, 0, T, T);
    var r = mulberry(9);
    /* irregular brick courses */
    var courses = [[0, 13], [13, 14], [27, 13]];
    for (var ci = 0; ci < courses.length; ci++) {
      var cy0 = courses[ci][0], chh = courses[ci][1];
      var n = ci === 1 ? 2 : 2;
      var offs = ci === 1 ? [-9, 11] : [4, 26];
      for (var bi = 0; bi < n + 1; bi++) {
        var bxx = offs[bi % 2] + (bi > 1 ? 40 : 0);
        var bww = 18 + r() * 3;
        var tint = r() < 0.5 ? 0.05 : -0.06;
        x.fillStyle = shade(ci % 2 ? pal.brick2 : pal.brick, tint);
        x.fillRect(bxx + 1, cy0 + 1, bww, chh - 2);
        x.fillStyle = 'rgba(255,255,255,0.07)';
        x.fillRect(bxx + 1, cy0 + 1, bww, 1.5);
      }
      /* mortar line */
      x.fillStyle = 'rgba(0,0,0,0.24)';
      x.fillRect(0, cy0 + chh - 1.5, T, 1.8);
      x.fillStyle = 'rgba(255,255,255,0.06)';
      x.fillRect(0, cy0 + chh + 0.4, T, 1);
    }
    /* grime speckle */
    for (var i = 0; i < 70; i++) {
      x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.045)';
      x.fillRect(r() * T, r() * T, 1 + r() * 4, 1 + r() * 3);
    }
    /* inner shadow: blocks read as solid volume */
    x.fillStyle = lg(x, 0, 0, 0, 10, [[0, 'rgba(0,0,0,0.22)'], [1, 'rgba(0,0,0,0)']]);
    x.fillRect(0, 0, T, 10);
    x.fillStyle = lg(x, 0, 0, 10, 0, [[0, 'rgba(0,0,0,0.18)'], [1, 'rgba(0,0,0,0)']]);
    x.fillRect(0, 0, 10, T);
    x.fillStyle = 'rgba(255,255,255,0.05)';
    x.fillRect(T - 6, 0, 6, T);
    /* moss in the joints */
    x.fillStyle = 'rgba(74,110,52,0.30)';
    x.fillRect(0, T - 4, T, 4);
    x.fillStyle = 'rgba(74,110,52,0.18)';
    x.fillRect(0, T - 8, T, 3);
    set.block = c;

    /* top cap: a stone coping you can stand on */
    var c2 = cv(T, T), x2 = c2.getContext('2d');
    x2.fillStyle = lg(x2, 0, 0, 0, T, [[0, pal.brick], [1, pal.brickDark]]);
    x2.fillRect(0, 0, T, T);
    var r2 = mulberry(11);
    for (var b2 = 0; b2 < 2; b2++) {
      var bx2 = b2 * 20 + 1;
      x2.fillStyle = shade(pal.brick2, r2() < 0.5 ? 0.04 : -0.05);
      x2.fillRect(bx2, 13, 18, 12);
      x2.fillStyle = shade(pal.brick, r2() < 0.5 ? 0.04 : -0.05);
      x2.fillRect(bx2, 27, 18, 12);
      x2.fillStyle = 'rgba(0,0,0,0.2)';
      x2.fillRect(bx2, 25, 18, 1.6);
      x2.fillRect(bx2, T - 1, 18, 1.6);
    }
    x2.fillStyle = 'rgba(0,0,0,0.22)';
    x2.fillRect(0, 25, T, 1.8);
    /* coping slab */
    x2.fillStyle = lg(x2, 0, 0, 0, 12, [[0, pal.stone], [0.55, shade(pal.stone, -0.12)], [1, pal.stoneDark]]);
    x2.fillRect(0, 0, T, 12);
    x2.fillStyle = 'rgba(255,255,255,0.34)';
    x2.fillRect(0, 0, T, 2.2);
    x2.fillStyle = 'rgba(0,0,0,0.34)';
    x2.fillRect(0, 12, T, 3.5);
    /* stone joints in the slab */
    x2.fillStyle = 'rgba(0,0,0,0.20)';
    x2.fillRect(19, 0, 1.6, 12);
    x2.fillRect(0, 6, T, 1.2);
    for (var j2 = 0; j2 < 40; j2++) {
      x2.fillStyle = r2() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
      x2.fillRect(r2() * T, 12 + r2() * (T - 12), 1 + r2() * 4, 1 + r2() * 3);
    }
    set.top = c2;

    /* plank: wood grain, knots, nails */
    var c3 = cv(T, 16), x3 = c3.getContext('2d');
    x3.fillStyle = lg(x3, 0, 0, 0, 16, [[0, shade(pal.plank, 0.14)], [0.5, pal.plank], [1, pal.plankDark]]);
    x3.fillRect(0, 0, T, 16);
    var r3 = mulberry(23);
    x3.strokeStyle = 'rgba(0,0,0,0.14)'; x3.lineWidth = 1;
    for (var g3 = 0; g3 < 7; g3++) {
      var gy3 = 3 + r3() * 10;
      x3.beginPath();
      x3.moveTo(0, gy3);
      x3.bezierCurveTo(12, gy3 + r3() * 3 - 1.5, 26, gy3 - r3() * 3 + 1.5, T, gy3);
      x3.stroke();
    }
    x3.fillStyle = 'rgba(0,0,0,0.18)';
    x3.beginPath(); x3.ellipse(14, 8, 2.6, 1.5, 0, 0, Math.PI * 2); x3.fill();
    x3.fillStyle = 'rgba(255,255,255,0.30)';
    x3.fillRect(0, 0, T, 2);
    x3.fillStyle = 'rgba(0,0,0,0.32)';
    x3.fillRect(0, 13, T, 3);
    x3.fillStyle = 'rgba(0,0,0,0.35)';
    x3.fillRect(0, 0, 1.5, 16); x3.fillRect(T - 1.5, 0, 1.5, 16);
    x3.fillStyle = '#c9d2dd';
    x3.fillRect(5, 6.5, 2.2, 2.2); x3.fillRect(T - 8, 6.5, 2.2, 2.2);
    set.plank = c3;

    /* spike: polished steel on a dark plate */
    var c4 = cv(T, T), x4 = c4.getContext('2d');
    x4.fillStyle = '#2b323b';
    x4.fillRect(0, T - 5, T, 5);
    x4.fillStyle = 'rgba(255,255,255,0.12)';
    x4.fillRect(0, T - 5, T, 1.4);
    for (var s4 = 0; s4 < 2; s4++) {
      var bx4 = s4 * 20;
      var gr = lg(x4, bx4 + 2, T, bx4 + 16, 6, [[0, '#6b7784'], [0.35, '#d8e2ee'], [0.55, '#f2f6fb'], [1, '#7d8896']]);
      x4.beginPath();
      x4.moveTo(bx4 + 2, T - 3); x4.lineTo(bx4 + 10, 6); x4.lineTo(bx4 + 18, T - 3);
      x4.closePath();
      x4.fillStyle = gr; x4.fill();
      x4.strokeStyle = '#1d232a'; x4.lineWidth = 1.4; x4.stroke();
      x4.fillStyle = 'rgba(255,255,255,0.55)';
      x4.beginPath();
      x4.moveTo(bx4 + 8.4, 10); x4.lineTo(bx4 + 10, 8); x4.lineTo(bx4 + 10.4, T - 6); x4.lineTo(bx4 + 8.6, T - 6);
      x4.closePath(); x4.fill();
      x4.fillStyle = 'rgba(150,80,40,0.35)';
      x4.beginPath();
      x4.moveTo(bx4 + 14, T - 8); x4.lineTo(bx4 + 18, T - 3); x4.lineTo(bx4 + 11, T - 3);
      x4.closePath(); x4.fill();
    }
    set.spike = c4;

    /* crate: planks, metal corners, stencil */
    var c5 = cv(T, T), x5 = c5.getContext('2d');
    x5.fillStyle = lg(x5, 0, 0, T, T, [[0, '#c08a52'], [0.5, '#a97539'], [1, '#8a5a2a']]);
    x5.fillRect(1, 1, T - 2, T - 2);
    var r5 = mulberry(41);
    for (var p5 = 0; p5 < 4; p5++) {
      x5.fillStyle = p5 % 2 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.05)';
      x5.fillRect(2, 2 + p5 * 9, T - 4, 9);
      x5.fillStyle = 'rgba(0,0,0,0.22)';
      x5.fillRect(2, 2 + p5 * 9 + 8.4, T - 4, 1.2);
    }
    x5.strokeStyle = 'rgba(0,0,0,0.28)'; x5.lineWidth = 1;
    for (var g5 = 0; g5 < 6; g5++) {
      var gy5 = 4 + r5() * 32;
      x5.beginPath(); x5.moveTo(3, gy5); x5.lineTo(T - 3, gy5 + r5() * 2 - 1); x5.stroke();
    }
    /* frame + diagonal brace */
    x5.fillStyle = lg(x5, 0, 0, 0, 5, [[0, '#d9a56a'], [1, '#a97539']]);
    x5.fillRect(1, 1, T - 2, 4); x5.fillRect(1, T - 5, T - 2, 4);
    x5.fillRect(1, 1, 4, T - 2); x5.fillRect(T - 5, 1, 4, T - 2);
    x5.strokeStyle = '#a97539'; x5.lineWidth = 4;
    x5.beginPath(); x5.moveTo(5, T - 5); x5.lineTo(T - 5, 5); x5.stroke();
    x5.strokeStyle = 'rgba(255,255,255,0.18)'; x5.lineWidth = 1.2;
    x5.beginPath(); x5.moveTo(5, T - 6); x5.lineTo(T - 6, 5); x5.stroke();
    /* metal corners + nails */
    x5.fillStyle = '#7d8896';
    [[1, 1], [T - 9, 1], [1, T - 9], [T - 9, T - 9]].forEach(function (p) {
      x5.fillRect(p[0], p[1], 8, 8);
      x5.fillStyle = '#aab4c0';
      x5.fillRect(p[0], p[1], 8, 2);
      x5.fillStyle = '#7d8896';
    });
    x5.fillStyle = '#4a4f58';
    x5.beginPath(); x5.arc(5, 5, 1.4, 0, Math.PI * 2); x5.fill();
    x5.beginPath(); x5.arc(T - 5, 5, 1.4, 0, Math.PI * 2); x5.fill();
    x5.beginPath(); x5.arc(5, T - 5, 1.4, 0, Math.PI * 2); x5.fill();
    x5.beginPath(); x5.arc(T - 5, T - 5, 1.4, 0, Math.PI * 2); x5.fill();
    /* stencil mark */
    x5.save();
    x5.translate(T / 2, T / 2);
    x5.rotate(-Math.PI / 4);
    x5.fillStyle = 'rgba(40,24,10,0.35)';
    x5.fillRect(-9, -4, 18, 8);
    x5.fillStyle = 'rgba(245,201,69,0.55)';
    x5.font = 'bold 7px Tahoma, sans-serif';
    x5.textAlign = 'center'; x5.textBaseline = 'middle';
    x5.fillText('حارة', 0, 0.5);
    x5.restore();
    x5.strokeStyle = 'rgba(0,0,0,0.30)'; x5.lineWidth = 1.6;
    x5.strokeRect(1.5, 1.5, T - 3, T - 3);
    set.crate = c5;

    tileCache[theme] = set;
    return set;
  }

  function drawTile(ctx, ch, px, py, theme, t, above) {
    var set = tileSet(theme);
    if (ch === '#') {
      ctx.drawImage(above === '.' || above === undefined ? set.top : set.block, px, py);
    } else if (ch === '=') {
      ctx.drawImage(set.plank, px, py);
    } else if (ch === '^') {
      ctx.drawImage(set.spike, px, py);
    } else if (ch === 'X') {
      ctx.drawImage(set.crate, px, py);
    } else if (ch === '~') {
      var pal = THEMES[theme];
      ctx.fillStyle = lg(ctx, px, py, px, py + T, [[0, shade(pal.water, 0.18)], [1, shade(pal.water, -0.3)]]);
      ctx.fillRect(px, py, T, T);
      ctx.fillStyle = 'rgba(255,255,255,0.30)';
      for (var i = 0; i < 3; i++) {
        var wy = py + 8 + i * 12 + Math.sin(t * 2 + px * 0.05 + i) * 3;
        ctx.fillRect(px + 4 + (i % 2) * 8, wy, 18, 2);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(px, py, T, 3);
    }
  }

  /* ---------------- characters ---------------- */
  /* every figure is built from shaded limbs, a sculpted torso and a real face,
     so it reads as a person instead of a flat sticker */

  function bone(ctx, ax, ay, bx, by, w, c1, c2, cap) {
    ctx.lineCap = cap || 'round';
    ctx.strokeStyle = 'rgba(44,26,16,0.30)';
    ctx.lineWidth = w + 1.6;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = lg(ctx, ax, ay, bx, by, [[0, c1], [1, c2]]);
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.13)';
    ctx.lineWidth = w * 0.40;
    ctx.beginPath(); ctx.moveTo(ax + w * 0.2, ay + w * 0.16); ctx.lineTo(bx + w * 0.2, by + w * 0.16); ctx.stroke();
  }

  function leg(ctx, hx, hy, ang, bend, len, w1, w2, c1, c2, L, paw) {
    var kx = hx + Math.sin(ang) * len * 0.55, ky = hy + Math.cos(ang) * len * 0.55;
    var a2 = ang - bend;
    var ax = kx + Math.sin(a2) * len * 0.52, ay = ky + Math.cos(a2) * len * 0.52;
    bone(ctx, hx, hy, kx, ky, w1, c1, c2);
    /* butt cap: the shin ends exactly at the ankle, so no rounded stub pokes under the shoe */
    bone(ctx, kx, ky, ax, ay, w2, c1, c2, 'butt');
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(a2 * 0.75);
    /* the sole ends exactly at y=0, which is the surface he stands on */
    if (paw) {
      ctx.fillStyle = lg(ctx, 0, -5, 0, 0, [[0, L.trim], [1, shade(L.trim, -0.18)]]);
      roundRect(ctx, -2.6, -4.6, 8.4, 4.6, 2.2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,90,60,0.35)'; ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(1.2, -4.2); ctx.lineTo(1.2, -0.4);
      ctx.moveTo(3.6, -4.2); ctx.lineTo(3.6, -0.4);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      roundRect(ctx, -2.8, -3.9, 9.6, 3.9, 2); ctx.fill();
      ctx.fillStyle = lg(ctx, 0, -5.4, 0, 0, [[0, L.shoe], [1, shade(L.shoe, -0.20)]]);
      roundRect(ctx, -3, -4.6, 9.4, 4.6, 2); ctx.fill();
      ctx.fillStyle = L.shoeDark;
      roundRect(ctx, -3, -1.7, 9.4, 1.7, 0.8); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.fillRect(-1.6, -4.2, 4.2, 1);
      /* toe cap + laces */
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.ellipse(3.4, -2.6, 2.4, 1.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(-1.4, -3.8); ctx.lineTo(1.4, -3.8); ctx.moveTo(-1.4, -2.9); ctx.lineTo(1.4, -2.9); ctx.stroke();
    }
    ctx.restore();
    return { x: ax, y: ay };
  }

  function head(ctx, o) {
    /* neck */
    ctx.fillStyle = lg(ctx, -2, -32, 2, -26, [[0, o.skinDark], [1, o.skin]]);
    roundRect(ctx, -2.6, -33, 5.2, 7, 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    roundRect(ctx, -2.6, -33, 5.2, 3, 1.6); ctx.fill();
    /* face */
    var fx = 0.4, fy = -40.2, rx = 6.4, ry = 7.3;
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.beginPath(); ctx.ellipse(fx + 0.6, fy + 0.8, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rg(ctx, fx - 2.6, fy - 3.4, 1.5, ry * 1.7, [[0, shade(o.skin, 0.16)], [0.6, o.skin], [1, o.skinDark]]);
    ctx.beginPath(); ctx.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    /* the face is drawn at the head's own scale, so a smaller head keeps its features */
    ctx.save();
    ctx.translate(fx, fy); ctx.scale(0.84, 0.84); ctx.translate(-fx, -fy);
    /* jaw shadow */
    ctx.fillStyle = 'rgba(120,70,40,0.16)';
    ctx.beginPath(); ctx.ellipse(fx + 0.4, fy + 5.4, rx * 0.78, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    /* ear */
    ctx.fillStyle = o.skinDark;
    ctx.beginPath(); ctx.ellipse(fx - 7.4, fy + 0.6, 2.1, 2.8, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(90,50,30,0.35)';
    ctx.beginPath(); ctx.ellipse(fx - 7.4, fy + 0.6, 1.1, 1.7, -0.2, 0, Math.PI * 2); ctx.fill();
    /* blush */
    ctx.fillStyle = 'rgba(214,110,90,0.16)';
    ctx.beginPath(); ctx.ellipse(fx + 2.6, fy + 2.6, 3.2, 2.1, 0, 0, Math.PI * 2); ctx.fill();
    /* eye */
    var ey = fy - 1.2;
    /* far eye, mostly turned away: a sliver of white and a hint of iris */
    ctx.fillStyle = 'rgba(251,246,238,0.92)';
    ctx.beginPath(); ctx.ellipse(fx - 3.4, ey + 0.1, 1.05, 1.35, -0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = o.eye || '#4a2f1c';
    ctx.beginPath(); ctx.arc(fx - 3.1, ey + 0.2, 0.66, 0, Math.PI * 2); ctx.fill();
    /* near eye */
    ctx.fillStyle = '#fbf6ee';
    ctx.beginPath(); ctx.ellipse(fx + 3.5, ey, 1.95, 1.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = o.eye || '#4a2f1c';
    ctx.beginPath(); ctx.arc(fx + 4.0, ey, 1.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#150d08';
    ctx.beginPath(); ctx.arc(fx + 4.2, ey, 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(fx + 3.7, ey - 0.65, 0.46, 0, Math.PI * 2); ctx.fill();
    /* upper lid + lash line */
    ctx.strokeStyle = 'rgba(55,32,22,0.65)'; ctx.lineWidth = 0.9; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx + 1.7, ey - 1.1);
    ctx.quadraticCurveTo(fx + 3.5, ey - 2.5, fx + 5.3, ey - 1.1);
    ctx.stroke();
    /* brow */
    ctx.strokeStyle = o.hair; ctx.lineWidth = 1.25; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx + 1.6, ey - 3.1);
    ctx.quadraticCurveTo(fx + 3.5, ey - 3.9, fx + 5.4, ey - 2.9);
    ctx.stroke();
    /* nose */
    ctx.strokeStyle = 'rgba(150,90,60,0.55)'; ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(fx + 5.2, ey + 0.9);
    ctx.quadraticCurveTo(fx + 5.9, ey + 2.7, fx + 4.6, ey + 3.0);
    ctx.stroke();
    /* mouth */
    ctx.strokeStyle = 'rgba(132,62,50,0.72)'; ctx.lineWidth = 1.05; ctx.lineCap = 'round';
    ctx.beginPath();
    if (o.happy === false) {
      ctx.moveTo(fx + 1.4, ey + 5.4);
      ctx.quadraticCurveTo(fx + 3.0, ey + 4.7, fx + 4.4, ey + 5.6);
    } else {
      ctx.moveTo(fx + 1.4, ey + 5.0);
      ctx.quadraticCurveTo(fx + 2.9, ey + 5.9, fx + 4.5, ey + 4.9);
    }
    ctx.stroke();
    ctx.restore();
    return { x: fx, y: fy, rx: rx, ry: ry };
  }

  var LOOK = {
    hasan: {
      skin: '#e6b78d', skinDark: '#c08c60', hair: '#231710', eye: '#4a2f1c',
      shirt: '#d9483a', shirtDark: '#a5301f', shirtLight: '#f06a58',
      pants: '#2f4f7f', pantsDark: '#20365a',
      shoe: '#f2f0ea', shoeDark: '#2a2a30', trim: '#f7f4ec'
    },
    noor: {
      skin: '#f3c9a2', skinDark: '#cfa07a', hair: '#2a1a20', eye: '#3a2420',
      shirt: '#1f8a7a', shirtDark: '#12604f', shirtLight: '#37b39c',
      pants: '#4a3a5c', pantsDark: '#332844',
      shoe: '#8a4258', shoeDark: '#4a2230', trim: '#e8dcc4',
      shawl: '#e2735f', shawlDark: '#b4523f', shawlLight: '#f59d86'
    },
    cat: {
      skin: '#e08b3f', skinDark: '#b05f20', hair: '#b05f20', eye: '#3f8f3a',
      shirt: '#f6e7cc', shirtDark: '#d8c2a2', shirtLight: '#fff6e4',
      pants: '#e08b3f', pantsDark: '#b05f20',
      shoe: '#8a4a1a', shoeDark: '#5c2f0e', trim: '#fff6e4'
    }
  };

  function drawHasan(ctx, L, st) {
    var bob = st.bob, run = st.run, air = st.air, ph = st.phase;
    /* back leg */
    var backAng = air ? -0.55 : Math.sin(ph + Math.PI) * 0.72 * run;
    var frontAng = air ? 0.26 : Math.sin(ph) * 0.72 * run;
    var backBend = air ? 1.35 : Math.max(0, -Math.sin(ph + Math.PI)) * 0.85 * run;
    var frontBend = air ? 0.45 : Math.max(0, Math.sin(ph)) * 0.85 * run;
    leg(ctx, -3.4, -17 + bob, backAng, backBend, 16, 6.6, 5.6, shade(L.pants, -0.14), shade(L.pantsDark, -0.1), L, false);
    /* back arm */
    var armB = air ? 2.0 : -Math.sin(ph) * 1.0 * run;
    var bsh = -6.6;
    var bex = bsh + Math.sin(armB) * 5.6, bey = -27 + bob + Math.cos(armB) * 5.6;
    bone(ctx, bsh, -27 + bob, bex, bey, 5, shade(L.shirt, -0.34), shade(L.shirtDark, -0.2));
    bone(ctx, bex, bey, bex + Math.sin(armB) * 4.2, bey + Math.cos(armB) * 4.2, 4.2, shade(L.skin, -0.34), shade(L.skinDark, -0.2));
    /* torso */
    ctx.fillStyle = lg(ctx, -8, -31 + bob, 8, -12 + bob, [[0, L.shirtLight], [0.45, L.shirt], [1, L.shirtDark]]);
    ctx.beginPath();
    ctx.moveTo(-7.6, -30.2 + bob);
    ctx.quadraticCurveTo(-9.2, -21 + bob, -6.6, -14.6 + bob);
    ctx.quadraticCurveTo(0, -13 + bob, 6.6, -14.6 + bob);
    ctx.quadraticCurveTo(9.2, -21 + bob, 7.6, -30.2 + bob);
    ctx.quadraticCurveTo(0, -33 + bob, -7.6, -30.2 + bob);
    ctx.closePath();
    ctx.fill();
    /* shadow down the right side of the body */
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-7.6, -30.2 + bob);
    ctx.quadraticCurveTo(-9.2, -21 + bob, -6.6, -14.6 + bob);
    ctx.quadraticCurveTo(0, -13 + bob, 6.6, -14.6 + bob);
    ctx.quadraticCurveTo(9.2, -21 + bob, 7.6, -30.2 + bob);
    ctx.quadraticCurveTo(0, -33 + bob, -7.6, -30.2 + bob);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = 'rgba(60,10,6,0.20)';
    ctx.fillRect(1.6, -34, 12, 26);
    ctx.fillStyle = lg(ctx, -9, 0, -3, 0, [[0, 'rgba(255,255,255,0.16)'], [1, 'rgba(255,255,255,0)']]);
    ctx.fillRect(-9, -34, 6, 26);
    ctx.restore();
    /* shirt folds */
    ctx.strokeStyle = 'rgba(90,20,12,0.16)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-3.2, -26 + bob); ctx.quadraticCurveTo(-1.6, -20 + bob, -3.4, -14 + bob);
    ctx.moveTo(3.4, -25 + bob); ctx.quadraticCurveTo(4.8, -20 + bob, 3.2, -14.5 + bob);
    ctx.stroke();
    /* collar */
    ctx.fillStyle = L.trim;
    ctx.beginPath();
    ctx.moveTo(-3.4, -29.4 + bob);
    ctx.quadraticCurveTo(0, -27 + bob, 3.4, -29.4 + bob);
    ctx.quadraticCurveTo(0, -28.4 + bob, -3.4, -29.4 + bob);
    ctx.closePath(); ctx.fill();
    /* hem */
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    roundRect(ctx, -6.6, -16.4 + bob, 13.2, 2.2, 1); ctx.fill();
    /* shorts */
    ctx.fillStyle = lg(ctx, 0, -16 + bob, 0, -8 + bob, [[0, L.pants], [1, L.pantsDark]]);
    ctx.beginPath();
    ctx.moveTo(-6.6, -17 + bob);
    ctx.quadraticCurveTo(-7.4, -13 + bob, -5.6, -11.4 + bob);
    ctx.lineTo(-0.6, -11.4 + bob);
    ctx.lineTo(-0.6, -17 + bob);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6.6, -17 + bob);
    ctx.quadraticCurveTo(7.4, -13 + bob, 5.6, -11.4 + bob);
    ctx.lineTo(0.6, -11.4 + bob);
    ctx.lineTo(0.6, -17 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(-6.2, -14.4 + bob, 12.4, 1.2);
    /* front leg over the shorts */
    leg(ctx, 3.4, -17 + bob, frontAng, frontBend, 16, 6.6, 5.6, L.pants, L.pantsDark, L, false);
    /* head + hair */
    var hd = head(ctx, L);
    ctx.save();
    ctx.translate(hd.x, hd.y); ctx.scale(0.84, 0.84); ctx.translate(-hd.x, -hd.y);
    ctx.fillStyle = L.hair;
    ctx.beginPath();
    ctx.moveTo(hd.x - 8.6, hd.y - 1.2);
    ctx.quadraticCurveTo(hd.x - 9.6, hd.y - 11.4, hd.x - 0.4, hd.y - 11.6);
    ctx.quadraticCurveTo(hd.x + 7.4, hd.y - 11.6, hd.x + 8.4, hd.y - 3.4);
    ctx.quadraticCurveTo(hd.x + 5.2, hd.y - 5.4, hd.x + 2.4, hd.y - 7.2);
    ctx.quadraticCurveTo(hd.x - 2.6, hd.y - 8.4, hd.x - 6.4, hd.y - 4.2);
    ctx.quadraticCurveTo(hd.x - 7.6, hd.y - 2.4, hd.x - 8.6, hd.y - 1.2);
    ctx.closePath(); ctx.fill();
    /* hair shine */
    ctx.strokeStyle = 'rgba(255,235,200,0.22)'; ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(hd.x - 5.4, hd.y - 9.6);
    ctx.quadraticCurveTo(hd.x - 0.4, hd.y - 11.2, hd.x + 4.6, hd.y - 8.6);
    ctx.stroke();
    ctx.restore();
    /* front arm: hangs on the outside edge of the body */
    var armF = air ? -2.0 : 0.16 + Math.sin(ph) * 1.0 * run;
    var shx = 7.1, shy = -27.4 + bob;
    var hx2 = shx + Math.sin(armF) * 6.0, hy2 = shy + Math.cos(armF) * 6.0;
    bone(ctx, shx, shy, hx2, hy2, 5.0, L.shirt, shade(L.shirt, -0.16));
    /* rim light along the outside of the sleeve */
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(shx + 1.5, shy + 0.6); ctx.lineTo(hx2 + 1.5, hy2 - 0.4); ctx.stroke();
    bone(ctx, hx2, hy2, hx2 + Math.sin(armF) * 4.6, hy2 + Math.cos(armF) * 4.6, 4.2, L.skin, L.skinDark);
    /* hand */
    var handX = hx2 + Math.sin(armF) * 5.4, handY = hy2 + Math.cos(armF) * 5.4;
    ctx.fillStyle = lg(ctx, handX - 3, handY - 3, handX + 3, handY + 3, [[0, shade(L.skin, 0.1)], [1, L.skinDark]]);
    ctx.beginPath();
    ctx.ellipse(handX, handY, 2.2, 2.6, armF * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,70,45,0.30)'; ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(handX - 0.9, handY + 0.9); ctx.quadraticCurveTo(handX, handY + 1.5, handX + 1.1, handY + 0.8);
    ctx.stroke();
    /* sleeve hem: a thin, quiet line, not a bright ring */
    ctx.strokeStyle = 'rgba(90,20,12,0.30)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hx2 - 2.2, hy2 - 0.4); ctx.lineTo(hx2 + 2.2, hy2 - 0.4);
    ctx.stroke();
  }

  function drawNoor(ctx, L, st) {
    var bob = st.bob, run = st.run, air = st.air, ph = st.phase;
    var spread = st.glide ? 1 : 0;
    /* long hair behind */
    ctx.fillStyle = lg(ctx, -4, -44 + bob, -14, -16 + bob, [[0, shade(L.hair, 0.18)], [1, L.hair]]);
    ctx.beginPath();
    ctx.moveTo(-4, -42 + bob);
    ctx.quadraticCurveTo(-15 - Math.sin(ph) * 2, -36 + bob, -14 - Math.sin(ph * 0.8) * 3, -20 + bob);
    ctx.quadraticCurveTo(-9, -24 + bob, -5, -26 + bob);
    ctx.closePath(); ctx.fill();
    /* shawl: three ribbons trailing behind, spread wide while gliding */
    var tail = st.glide ? 1 : 0;
    var wob = Math.sin(ph) * 2.4, wob2 = Math.sin(ph * 0.7 + 1) * 2.6;
    var ribbons = [
      { x0: -4, y0: -37, x1: -16 - tail * 6 + wob, y1: -33, x2: -26 - tail * 12 + wob2, y2: -24 - tail * 5, w: 5.4 },
      { x0: -4, y0: -33, x1: -14 - tail * 8 + wob2, y1: -28, x2: -22 - tail * 14 + wob, y2: -19 - tail * 6, w: 4.6 },
      { x0: -3, y0: -29, x1: -12 - tail * 7 + wob, y1: -24, x2: -18 - tail * 12 + wob2, y2: -16 - tail * 4, w: 3.6 }
    ];
    for (var rb = 0; rb < ribbons.length; rb++) {
      var R = ribbons[rb];
      ctx.fillStyle = lg(ctx, R.x0, R.y0, R.x2, R.y2,
        [[0, L.shawlLight], [0.55, L.shawl], [1, L.shawlDark]]);
      ctx.beginPath();
      ctx.moveTo(R.x0, R.y0 - R.w * 0.5);
      ctx.quadraticCurveTo(R.x1, R.y1 - R.w * 0.7, R.x2, R.y2 - 0.6);
      ctx.quadraticCurveTo(R.x1, R.y1 + R.w * 0.7, R.x0, R.y0 + R.w * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(R.x0, R.y0 - R.w * 0.25);
      ctx.quadraticCurveTo(R.x1, R.y1 - R.w * 0.4, R.x2, R.y2 - 0.4);
      ctx.stroke();
    }
    /* back leg */
    var backAng = air ? -0.45 : Math.sin(ph + Math.PI) * 0.66 * run;
    var frontAng = air ? 0.24 : Math.sin(ph) * 0.66 * run;
    leg(ctx, -2.4, -17 + bob, backAng, air ? 1.2 : Math.max(0, -Math.sin(ph + Math.PI)) * 0.8 * run, 16, 6, 5.1, L.pants, L.pantsDark, L, false);
    /* dress */
    ctx.fillStyle = lg(ctx, -9, -32 + bob, 9, -8 + bob, [[0, L.shirtLight], [0.45, L.shirt], [1, L.shirtDark]]);
    ctx.beginPath();
    ctx.moveTo(-6.4, -31 + bob);
    ctx.quadraticCurveTo(-9, -23 + bob, -11.4, -11 + bob);
    ctx.quadraticCurveTo(0, -8.6 + bob, 11.4, -11 + bob);
    ctx.quadraticCurveTo(9, -23 + bob, 6.4, -31 + bob);
    ctx.quadraticCurveTo(0, -33.4 + bob, -6.4, -31 + bob);
    ctx.closePath(); ctx.fill();
    /* dress folds + hem */
    ctx.strokeStyle = 'rgba(0,40,34,0.26)'; ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2.6, -26 + bob); ctx.quadraticCurveTo(-4, -19 + bob, -5.4, -11.6 + bob);
    ctx.moveTo(2.8, -26 + bob); ctx.quadraticCurveTo(4.4, -19 + bob, 5.8, -11.6 + bob);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath();
    ctx.moveTo(-11.4, -11 + bob); ctx.quadraticCurveTo(0, -8.6 + bob, 11.4, -11 + bob);
    ctx.quadraticCurveTo(0, -9.6 + bob, -11.4, -11 + bob);
    ctx.closePath(); ctx.fill();
    /* belt */
    ctx.fillStyle = L.shawlDark;
    roundRect(ctx, -7.4, -22.4 + bob, 14.8, 3.2, 1.4); ctx.fill();
    ctx.fillStyle = '#f0c060';
    roundRect(ctx, -1.8, -22.2 + bob, 3.6, 2.8, 1); ctx.fill();
    /* front leg */
    leg(ctx, 2.4, -17 + bob, frontAng, air ? 0.42 : Math.max(0, Math.sin(ph)) * 0.8 * run, 16, 6, 5.1, L.pants, L.pantsDark, L, false);
    /* arms */
    var armBack = air ? 2.1 : -Math.sin(ph) * 0.95 * run;
    bone(ctx, -6.6, -28 + bob, -6.6 + Math.sin(armBack) * 6, -28 + bob + Math.cos(armBack) * 6, 4.6, shade(L.shawl, -0.26), shade(L.shawlDark, -0.12));
    bone(ctx, -6.6 + Math.sin(armBack) * 6, -28 + bob + Math.cos(armBack) * 6,
      -6.6 + Math.sin(armBack) * 10.2, -28 + bob + Math.cos(armBack) * 10.2, 4, shade(L.skin, -0.22), shade(L.skinDark, -0.1));
    var armFront = st.glide ? 0.15 : air ? -2.1 : 0.14 + Math.sin(ph) * 0.95 * run;
    var shx = 6.8, shy = -28 + bob;
    var elx = shx + Math.sin(armFront) * 5.8, ely = shy + Math.cos(armFront) * 5.8;
    bone(ctx, shx, shy, elx, ely, 4.6, L.shawl, L.shawlDark);
    ctx.strokeStyle = 'rgba(255,225,205,0.16)'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(shx + 1.4, shy + 0.5); ctx.lineTo(elx + 1.4, ely - 0.4); ctx.stroke();
    bone(ctx, elx, ely, elx + Math.sin(armFront) * 4.4, ely + Math.cos(armFront) * 4.4, 4, L.skin, L.skinDark);
    ctx.fillStyle = L.skin;
    ctx.beginPath(); ctx.arc(elx + Math.sin(armFront) * 5.2, ely + Math.cos(armFront) * 5.2, 2.2, 0, Math.PI * 2); ctx.fill();
    /* head */
    var hd = head(ctx, L);
    /* hair: bangs + side locks */
    ctx.fillStyle = lg(ctx, hd.x - 8, hd.y - 12, hd.x + 8, hd.y + 2, [[0, shade(L.hair, 0.22)], [1, L.hair]]);
    ctx.beginPath();
    ctx.moveTo(hd.x - 8.8, hd.y - 0.6);
    ctx.quadraticCurveTo(hd.x - 10.2, hd.y - 12.4, hd.x - 0.6, hd.y - 12.2);
    ctx.quadraticCurveTo(hd.x + 7.8, hd.y - 12.2, hd.x + 8.6, hd.y - 3);
    ctx.quadraticCurveTo(hd.x + 5, hd.y - 6.4, hd.x + 1.2, hd.y - 7.6);
    ctx.quadraticCurveTo(hd.x - 3.4, hd.y - 8.6, hd.x - 6.6, hd.y - 3.6);
    ctx.closePath(); ctx.fill();
    /* shawl over the head */
    ctx.fillStyle = lg(ctx, hd.x - 10, hd.y - 14, hd.x + 10, hd.y + 6, [[0, L.shawlLight], [0.55, L.shawl], [1, L.shawlDark]]);
    ctx.beginPath();
    ctx.moveTo(hd.x - 9.6, hd.y + 1.4);
    ctx.quadraticCurveTo(hd.x - 11.6, hd.y - 12.6, hd.x - 0.4, hd.y - 13);
    ctx.quadraticCurveTo(hd.x + 10.6, hd.y - 12.4, hd.x + 9.2, hd.y + 1.2);
    ctx.quadraticCurveTo(hd.x + 6, hd.y - 5.2, hd.x + 1.6, hd.y - 7.4);
    ctx.quadraticCurveTo(hd.x - 4.4, hd.y - 8.4, hd.x - 9.6, hd.y + 1.4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,205,0.30)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(hd.x - 6.4, hd.y - 8.6);
    ctx.quadraticCurveTo(hd.x - 0.4, hd.y - 11.6, hd.x + 5.6, hd.y - 7.6);
    ctx.stroke();
    /* fringe peeking under the shawl */
    ctx.fillStyle = L.hair;
    ctx.beginPath();
    ctx.moveTo(hd.x - 6.6, hd.y - 4.6);
    ctx.quadraticCurveTo(hd.x - 1.4, hd.y - 9.2, hd.x + 3.4, hd.y - 5.4);
    ctx.quadraticCurveTo(hd.x - 1.4, hd.y - 6.2, hd.x - 6.6, hd.y - 4.6);
    ctx.closePath(); ctx.fill();
  }

  function drawCat(ctx, L, st) {
    var bob = st.bob, run = st.run, air = st.air, ph = st.phase;
    /* tail: one tapered curve, stripes laid across it */
    var tw = Math.sin(ph) * 4, tw2 = Math.sin(ph) * 3;
    var t0 = { x: -9, y: -18 + bob }, t1 = { x: -22, y: -22 + bob + tw }, t2 = { x: -19, y: -34 + bob + tw2 };
    ctx.strokeStyle = 'rgba(44,26,16,0.28)'; ctx.lineWidth = 6.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.quadraticCurveTo(t1.x, t1.y, t2.x, t2.y); ctx.stroke();
    ctx.strokeStyle = lg(ctx, t0.x, t0.y, t2.x, t2.y, [[0, shade(L.skin, -0.1)], [0.5, L.skin], [1, shade(L.skin, 0.12)]]);
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.quadraticCurveTo(t1.x, t1.y, t2.x, t2.y); ctx.stroke();
    /* stripe rings */
    ctx.strokeStyle = L.skinDark; ctx.lineWidth = 3.4; ctx.lineCap = 'butt';
    for (var ts = 1; ts <= 3; ts++) {
      var u = ts / 4.4;
      var qx = (1 - u) * (1 - u) * t0.x + 2 * (1 - u) * u * t1.x + u * u * t2.x;
      var qy = (1 - u) * (1 - u) * t0.y + 2 * (1 - u) * u * t1.y + u * u * t2.y;
      var dx = 2 * (1 - u) * (t1.x - t0.x) + 2 * u * (t2.x - t1.x);
      var dy = 2 * (1 - u) * (t1.y - t0.y) + 2 * u * (t2.y - t1.y);
      var dl = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / dl * 2.6, ny = dx / dl * 2.6;
      ctx.beginPath(); ctx.moveTo(qx - nx, qy - ny); ctx.lineTo(qx + nx, qy + ny); ctx.stroke();
    }
    ctx.lineCap = 'round';
    /* back leg */
    var backAng = air ? -0.62 : Math.sin(ph + Math.PI) * 0.8 * run;
    leg(ctx, -4.4, -17 + bob, backAng, air ? 1.1 : Math.max(0, -Math.sin(ph + Math.PI)) * 0.85 * run, 17, 6.2, 5.2, L.skinDark, L.skinDark, L, true);
    /* body */
    ctx.fillStyle = lg(ctx, -10, -28 + bob, 10, -10 + bob, [[0, shade(L.skin, 0.16)], [0.5, L.skin], [1, L.skinDark]]);
    ctx.beginPath(); ctx.ellipse(0, -20 + bob, 11.4, 10.6, -0.06, 0, Math.PI * 2); ctx.fill();
    /* belly */
    ctx.fillStyle = L.shirt;
    ctx.beginPath(); ctx.ellipse(2.4, -17.4 + bob, 6.4, 7.4, -0.05, 0, Math.PI * 2); ctx.fill();
    /* stripes */
    ctx.strokeStyle = L.skinDark; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-5.4 + i * 5.4, -24 + bob, 5.2, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
    /* front leg */
    leg(ctx, 4.4, -17 + bob, air ? 0.34 : Math.sin(ph) * 0.8 * run, air ? 0.45 : Math.max(0, Math.sin(ph)) * 0.85 * run, 17, 6.2, 5.2, L.skin, L.skin, L, true);
    /* front paw arm */
    var armAng = air ? -1.9 : -Math.sin(ph) * 0.9 * run;
    bone(ctx, 6.4, -26 + bob, 6.4 + Math.sin(armAng) * 9, -26 + bob + Math.cos(armAng) * 9, 4.8, L.skin, L.skinDark);
    ctx.fillStyle = L.skinLight || L.shirt;
    ctx.beginPath();
    ctx.arc(6.4 + Math.sin(armAng) * 9.6, -26 + bob + Math.cos(armAng) * 9.6, 2.6, 0, Math.PI * 2);
    ctx.fill();
    /* head */
    var hx = 8.4, hy = -33 + bob;
    ctx.fillStyle = rg(ctx, hx - 3, hy - 4, 2, 12, [[0, shade(L.skin, 0.2)], [0.6, L.skin], [1, L.skinDark]]);
    ctx.beginPath(); ctx.arc(hx, hy, 9.2, 0, Math.PI * 2); ctx.fill();
    /* ears */
    ctx.fillStyle = L.skin;
    ctx.beginPath(); ctx.moveTo(hx - 6.6, hy - 5.4); ctx.lineTo(hx - 5.4, hy - 14); ctx.lineTo(hx + 0.6, hy - 8.4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx + 4.4, hy - 7.6); ctx.lineTo(hx + 8.6, hy - 14); ctx.lineTo(hx + 9.4, hy - 5.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e29a9a';
    ctx.beginPath(); ctx.moveTo(hx - 5.6, hy - 6.6); ctx.lineTo(hx - 5, hy - 11.6); ctx.lineTo(hx - 1.6, hy - 8.2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx + 5.6, hy - 7.6); ctx.lineTo(hx + 8, hy - 11.4); ctx.lineTo(hx + 8.4, hy - 6.4); ctx.closePath(); ctx.fill();
    /* muzzle */
    ctx.fillStyle = L.shirt;
    ctx.beginPath(); ctx.ellipse(hx + 4.6, hy + 3.4, 5, 3.8, 0, 0, Math.PI * 2); ctx.fill();
    /* eyes */
    ctx.fillStyle = L.eye;
    ctx.beginPath(); ctx.ellipse(hx + 1.6, hy - 0.6, 2.5, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + 6.6, hy - 0.6, 2.3, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0e0e12';
    ctx.beginPath(); ctx.ellipse(hx + 1.8, hy - 0.6, 0.9, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + 6.8, hy - 0.6, 0.85, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(hx + 1.1, hy - 1.8, 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 6.2, hy - 1.8, 0.65, 0, Math.PI * 2); ctx.fill();
    /* nose + mouth + whiskers */
    ctx.fillStyle = '#c9705e';
    ctx.beginPath(); ctx.moveTo(hx + 4.2, hy + 2.2); ctx.lineTo(hx + 5.6, hy + 3.4); ctx.lineTo(hx + 4.2, hy + 3.8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(60,35,20,0.7)'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(hx + 4.8, hy + 3.8); ctx.lineTo(hx + 4.8, hy + 5); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(hx + 6, hy + 3); ctx.lineTo(hx + 13, hy + 1.4);
    ctx.moveTo(hx + 6, hy + 4.2); ctx.lineTo(hx + 13, hy + 5);
    ctx.stroke();
    /* stripes on the head */
    ctx.strokeStyle = L.skinDark; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(hx - 1, hy - 8.4); ctx.lineTo(hx - 0.4, hy - 5.2);
    ctx.moveTo(hx + 2.6, hy - 8.8); ctx.lineTo(hx + 2.8, hy - 5.6);
    ctx.stroke();
  }

  /* ---------- real sprite art (Kenney, CC0) ----------
     The two people are drawn from PNG poses; the cat and the enemies are still
     vector until a pack with those creatures is in the repo. */
  var SPRITE_CHARACTERS = true;
  var SPR = {}, SPR_READY = {};
  var BG_IMG = {};
  var SPR_MAP = { hasan: 'malePerson', noor: 'femalePerson' };
  var SPR_POSES = ['idle', 'walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7',
                   'run0', 'run1', 'run2', 'jump', 'fall', 'attack0', 'attack1', 'attack2', 'hurt'];
  function loadSprites() {
    ['bg_title', 'bg_worlds'].forEach(function (bk) {
      var im = new Image();
      im.src = 'art/' + bk + '.jpg';
      BG_IMG[bk] = im;
    });
    Object.keys(SPR_MAP).forEach(function (id) {
      var pre = SPR_MAP[id];
      SPR[id] = {};
      SPR_POSES.forEach(function (pose) {
        var img = new Image();
        /* the id must be captured here: a plain loop variable would be shared */
        img.onload = function () { SPR_READY[id] = true; };
        img.src = 'art/chars/' + pre + '_' + pose + '.png';
        SPR[id][pose] = img;
      });
    });
  }
  function poseFor(st) {
    if (st.dead) return 'hurt';
    if (st.hurt) return 'hurt';
    if (st.atk > 0) {
      var k = 1 - st.atk / 0.34;
      return k < 0.34 ? 'attack0' : k < 0.68 ? 'attack1' : 'attack2';
    }
    if (st.air) return (st.vy != null && st.vy < 0) ? 'jump' : 'fall';
    if (st.run > 0.12) {
      var f = Math.floor(st.phase * 1.6) % 8;
      if (f < 0) f += 8;
      return 'walk' + f;
    }
    return 'idle';
  }
  function drawSpriteCharacter(ctx, id, st) {
    var set = SPR[id];
    if (!set || !SPR_READY[id]) return false;
    var img = set[poseFor(st)] || set.idle;
    if (!img || !img.complete || !img.naturalWidth) return false;
    /* the caller has already put the origin at his feet and scaled the figure,
       so this draws in that space: the sprite is 46 units tall like the vector art */
    var hh = 46 * 1.35;
    var ww = hh * (img.naturalWidth / img.naturalHeight);
    ctx.save();
    if (st.invuln && Math.floor(st.t * 14) % 2 === 0) ctx.globalAlpha = 0.45;
    if (st.landT > 0) {
      ctx.scale(1, 1 - Math.min(0.1, st.landT * 0.8));
    } else if (st.stretch > 0) {
      ctx.scale(1, 1 + Math.min(0.1, st.stretch * 0.6));
    }
    ctx.drawImage(img, -ww / 2, -hh, ww, hh);
    ctx.restore();
    return true;
  }

  function drawCharacter(ctx, id, st) {
    var L = LOOK[id] || LOOK.hasan;
    ctx.save();
    ctx.translate(st.x + st.w / 2, st.y + st.h);
    if (st.dead) { ctx.rotate(st.deadT * 5); ctx.globalAlpha = 0.85; }
    var sc = (st.h || 46) / 46;
    var squash = 1;
    if (st.landT > 0) squash = 1 - Math.min(0.16, st.landT * 1.1);
    /* stretch on the way up so a jump reads as a push, squash on the way down */
    if (st.stretch > 0) squash = 1 + Math.min(0.16, st.stretch * 0.9);
    ctx.scale(sc * (st.facing || 1), sc * squash);
    /* the box bottom is the ground line: nothing this figure paints may go below it,
       so no pose, no bend and no rounded limb end can ever sink into the surface */
    ctx.beginPath();
    ctx.rect(-80, -220, 160, 220);
    ctx.clip();
    if (st.invuln && Math.floor(st.t * 14) % 2 === 0) ctx.globalAlpha = 0.45;
    var pose = {
      armed: !!st.armed,
      bob: st.air ? -1 : Math.abs(Math.sin(st.phase)) * 1.6 * Math.min(1, (st.run || 0) * 1.4),
      run: st.run, air: st.air, glide: st.glide, phase: st.phase,
      atk: st.atk || 0, facing: st.facing || 1,
      fire: st.fire || 0, recoil: st.recoil || 0, t: st.t || 0
    };
    /* the sprite path is written but not switched on: it drew nothing in testing,
       so the vector figure stays until that is fixed (see NOTES-art.md) */
    if (SPRITE_CHARACTERS && drawSpriteCharacter(ctx, id, st)) {
      if (st.armed) drawWeapon(ctx, L, pose);
      ctx.restore();
      return;
    }
    if (id === 'noor') drawNoor(ctx, L, pose);
    else if (id === 'cat') drawCat(ctx, L, pose);
    else drawHasan(ctx, L, pose);
    if (st.armed) drawWeapon(ctx, L, pose);
    ctx.restore();
  }

  /* the neighbourhood thug: cap, rolled sleeves, a stick and a block */
  function drawThug(ctx, e, t) {
    var moving = Math.abs(e.vx || 0) > 8 && e.state !== 'windup' && e.state !== 'swing' && e.state !== 'recover';
    var walk = moving ? Math.sin(t * 11 + e.x * 0.03) * 4.5 : 0;
    var bob = moving ? Math.abs(Math.sin(t * 11 + e.x * 0.03)) * 1.8 : Math.sin(t * 4 + e.x * 0.02) * 1.1;
    ctx.save();
    ctx.translate(e.x + e.w / 2, e.y + e.h);
    ctx.scale(e.facing || 1, 1);
    if (e.state === 'windup') ctx.scale(1.06, 0.91);
    else if (e.state === 'swing') ctx.scale(1.14, 0.96);
    else if (e.state === 'recover') ctx.scale(0.96, 0.93);
    /* shadow */
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(0, 0, 18, 4.5, 0, 0, 6.283); ctx.fill();
    /* legs */
    ctx.strokeStyle = '#1f232c'; ctx.lineWidth = 8.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5, -16); ctx.lineTo(-6 - walk, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, -16); ctx.lineTo(6 + walk, -2); ctx.stroke();
    ctx.strokeStyle = '#3f4552'; ctx.lineWidth = 6.2;
    ctx.beginPath(); ctx.moveTo(-5, -16); ctx.lineTo(-6 - walk, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, -16); ctx.lineTo(6 + walk, -2); ctx.stroke();
    /* sneakers */
    ctx.fillStyle = '#e6e9ef';
    ctx.fillRect(-9 - walk, -4, 7, 3);
    ctx.fillRect(3 + walk, -4, 7, 3);
    /* body */
    ctx.fillStyle = lg(ctx, 0, -38, 0, -14, [[0, '#72869c'], [1, '#364454']]);
    roundRect(ctx, -12, -38 + bob, 24, 24, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(12,18,26,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    /* jacket stripe */
    ctx.fillStyle = 'rgba(255,210,120,0.28)';
    ctx.fillRect(-10, -30 + bob, 20, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    roundRect(ctx, -12, -20 + bob, 24, 6, 4); ctx.fill();
    /* arms: one holds the stick, the other is the guard */
    var swingA = e.state === 'swing' ? -0.35 : (e.state === 'windup' ? -1.85 : -0.65);
    ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(10, -34 + bob); ctx.lineTo(16, -24 + bob); ctx.stroke();
    /* the stick */
    ctx.save();
    ctx.translate(16, -24 + bob);
    ctx.rotate(swingA);
    if (e.state === 'windup' || e.state === 'swing') {
      ctx.strokeStyle = 'rgba(255,140,80,0.5)'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, 0); ctx.stroke();
    }
    ctx.strokeStyle = '#3b2410'; ctx.lineWidth = 6.6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, 0); ctx.stroke();
    ctx.strokeStyle = '#a0723e'; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, 0); ctx.stroke();
    ctx.restore();
    /* the guard arm across the chest */
    ctx.strokeStyle = '#a06a42'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-10, -33 + bob); ctx.lineTo(-4, -22 + bob); ctx.stroke();
    /* head */
    ctx.fillStyle = rg(ctx, -3, -50, 2, 14, [[0, '#c89266'], [1, '#8a5a3a']]);
    ctx.beginPath(); ctx.arc(0, -45 + bob, 8.6, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(30,18,10,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
    /* cap */
    ctx.fillStyle = '#25313e';
    ctx.beginPath(); ctx.arc(0, -47 + bob, 9.0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#d9534f';
    ctx.fillRect(-8, -49 + bob, 16, 2.2);
    ctx.fillStyle = '#1b242e';
    ctx.fillRect(-2, -48 + bob, 13, 3.2);
    /* eyes + scowl */
    ctx.fillStyle = '#1a1410';
    ctx.beginPath(); ctx.arc(2.6, -45 + bob, 1.6, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(6.4, -45 + bob, 1.4, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(1.2, -48.6 + bob); ctx.lineTo(7.8, -46.8 + bob); ctx.stroke();
    ctx.restore();
  }

  /* the black cat: same build as سمسم, different coat */
  var BLACKCAT = {
    skin: '#2b2b33', skinDark: '#141419', hair: '#141419', eye: '#e8d24a',
    shirt: '#4a4a56', shirtDark: '#2a2a33', shirtLight: '#6a6a78',
    pants: '#2b2b33', pantsDark: '#141419',
    shoe: '#1a1a20', shoeDark: '#0d0d10', trim: '#4a4a56'
  };
  function drawBlackCat(ctx, e, t) {
    /* a thief, not the player's cat: low to the ground, long, ears flat back,
       tail up and hooked, and a coin bag on its back */
    ctx.save();
    ctx.translate(e.x + e.w / 2, e.y + e.h);
    ctx.scale(e.facing || 1, 1);
    var bob = Math.sin(t * (e.state === 'flee' ? 18 : 10)) * 1.4;
    var stride = Math.sin(t * (e.state === 'flee' ? 20 : 12) + e.x * 0.04) * (e.state === 'flee' ? 6 : 3.5);
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 4.5, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#15131a'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, -12 + bob);
    ctx.quadraticCurveTo(-30, -18 + bob + Math.sin(t * 9) * 3, -26, -34 + bob);
    ctx.stroke();
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-10, -11 + bob); ctx.lineTo(-12 - stride, -1);
    ctx.moveTo(-4, -11 + bob); ctx.lineTo(-2 + stride * 0.7, -1);
    ctx.moveTo(9, -11 + bob); ctx.lineTo(11 + stride, -1);
    ctx.moveTo(14, -11 + bob); ctx.lineTo(17 - stride * 0.7, -1);
    ctx.stroke();
    ctx.fillStyle = lg(ctx, 0, -20 + bob, 0, -6 + bob, [[0, '#2a2733'], [1, '#12101a']]);
    ctx.beginPath(); ctx.ellipse(0, -12 + bob, 19, 8, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = rg(ctx, 12, -18 + bob, 2, 10, [[0, '#332f3d'], [1, '#15121c']]);
    ctx.beginPath(); ctx.ellipse(17, -15 + bob, 8, 6.6, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#0f0d14';
    ctx.beginPath();
    ctx.moveTo(13, -20 + bob); ctx.lineTo(15, -27 + bob); ctx.lineTo(18, -20 + bob);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(18, -21 + bob); ctx.lineTo(21, -27 + bob); ctx.lineTo(23, -19 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2e9a8';
    ctx.beginPath(); ctx.ellipse(20, -16 + bob, 2.4, 1.8, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#0b0a10';
    ctx.beginPath(); ctx.arc(20.6, -16 + bob, 1, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#6b5330';
    ctx.beginPath(); ctx.ellipse(-6, -19 + bob, 6, 5, -0.2, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#d8b24a';
    ctx.fillRect(-9, -23 + bob, 6, 2);
    ctx.restore();
  }

  /* ---------------- the pistol ----------------
     Drawn with the origin at the top of the grip and the muzzle pointing +x, so the
     same shape serves the man in the level, the pickup lying on the ground and the
     HUD. Grip, frame, trigger guard and slide, because a tube does not read as a gun. */
  function pistolBody(ctx, flash) {
    var steel = lg(ctx, 0, -7, 0, 1, [[0, '#9aa5b2'], [0.42, '#5c6570'], [1, '#2b323a']]);
    /* slide */
    ctx.fillStyle = steel;
    ctx.beginPath();
    ctx.moveTo(-2.4, -7.2); ctx.lineTo(20.4, -7.2); ctx.lineTo(22.6, -5.4);
    ctx.lineTo(22.6, 0.2); ctx.lineTo(-2.4, 0.2); ctx.closePath(); ctx.fill();
    /* top rib */
    ctx.fillStyle = 'rgba(230,240,250,0.35)';
    ctx.fillRect(-1.6, -7.0, 20, 1.0);
    /* muzzle */
    ctx.fillStyle = '#10151b';
    ctx.beginPath(); ctx.ellipse(22.2, -3.5, 1.5, 2.6, 0, 0, 6.283); ctx.fill();
    /* slide serrations at the back */
    ctx.strokeStyle = 'rgba(16,20,26,0.6)'; ctx.lineWidth = 0.9;
    for (var i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-0.8 + i * 2.0, -6.4); ctx.lineTo(-0.8 + i * 2.0, -0.8); ctx.stroke();
    }
    /* frame and trigger guard */
    ctx.fillStyle = '#3a424c';
    ctx.beginPath();
    ctx.moveTo(-2.4, 0.2); ctx.lineTo(13.6, 0.2); ctx.lineTo(12.8, 3.0);
    ctx.lineTo(4.6, 3.0); ctx.lineTo(2.6, 8.0); ctx.lineTo(-1.8, 8.0);
    ctx.lineTo(-1.2, 2.2); ctx.closePath(); ctx.fill();
    /* trigger */
    ctx.fillStyle = '#8f9aa8';
    ctx.beginPath(); ctx.ellipse(5.6, 4.3, 1.0, 2.0, 0.22, 0, 6.283); ctx.fill();
    /* grip */
    ctx.fillStyle = lg(ctx, 0, 2.6, 0, 12.8, [[0, '#6d4a2b'], [1, '#38260f']]);
    ctx.beginPath();
    ctx.moveTo(-1.6, 2.6); ctx.lineTo(5.6, 2.6); ctx.lineTo(4.4, 12.8); ctx.lineTo(-2.8, 12.8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,228,180,0.16)'; ctx.lineWidth = 0.8;
    for (var g2 = 0; g2 < 3; g2++) {
      ctx.beginPath();
      ctx.moveTo(-1.3 + g2 * 0.25, 5.4 + g2 * 2.4); ctx.lineTo(5.1, 5.0 + g2 * 2.4);
      ctx.stroke();
    }
    /* muzzle flash */
    if (flash > 0) {
      var fs = 0.9 + flash * 1.15;
      ctx.save();
      ctx.translate(23.4, -3.5);
      var gl = rg(ctx, 0, 0, 1, 15 * fs, [[0, 'rgba(255,226,140,' + (0.5 * flash) + ')'], [1, 'rgba(255,190,80,0)']]);
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(0, 0, 15 * fs, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255,214,110,' + (0.5 + flash * 0.4) + ')';
      ctx.beginPath();
      for (var f = 0; f < 10; f++) {
        var aa = f * Math.PI / 5, rr = (f % 2 ? 3.2 : 9.5) * fs;
        if (f === 0) ctx.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
        else ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,238,0.92)';
      ctx.beginPath(); ctx.arc(0, 0, 3.0 * fs, 0, 6.283); ctx.fill();
      ctx.restore();
    }
  }

  /* the gun in his hand: level, pointing where he faces, kicking back when it fires.
     With an empty magazine the strike falls back to a short swing of the same gun. */
  function drawWeapon(ctx, L, st) {
    if (!st.armed) return;
    var a = st.atk > 0 ? st.atk : 0;
    var t = a > 0 ? 1 - (a / 0.26) : 0;
    var rec = Math.max(0, st.recoil || 0);
    var ang = a > 0 ? (-1.05 + t * 1.75) : (-0.03 + Math.sin((st.t || 0) * 2.4) * 0.02);
    var hx = 10.5, hy = -16;
    ctx.save();
    ctx.translate(hx - rec * 22, hy - rec * 10);
    ctx.rotate(ang);
    ctx.scale(0.62, 0.62);
    /* the arm holding it: sleeve, then hand on the grip */
    ctx.strokeStyle = 'rgba(40,24,14,0.28)'; ctx.lineWidth = 6.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(-1, 3); ctx.stroke();
    ctx.strokeStyle = L.skin; ctx.lineWidth = 5.2;
    ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(-1, 3); ctx.stroke();
    ctx.fillStyle = L.skin;
    ctx.beginPath(); ctx.arc(1.6, 4.2, 3.4, 0, 6.283); ctx.fill();
    pistolBody(ctx, Math.max(0, (st.fire || 0) / 0.12));
    ctx.restore();
  }

  /* the pistol on its own: the pickup in the level and any icon that needs it */
  function drawPistolIcon(ctx, x, y, s, rot, flash) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    var k = s || 1;
    ctx.scale(k, k);
    pistolBody(ctx, flash || 0);
    ctx.restore();
  }

  /* ---------------- enemies & props ---------------- */
  function drawDog(ctx, e, t) {
    ctx.save();
    ctx.translate(e.x + e.w / 2, e.y + e.h);
    ctx.scale(e.facing || 1, 1);
    /* crouches before it lunges, stretches out during the lunge */
    if (e.state === 'alert') ctx.scale(1.05, 0.87);
    else if (e.state === 'lunge') ctx.scale(1.15, 0.95);
    else if (e.state === 'recover') ctx.scale(1.0, 0.94);
    var bob = Math.abs(Math.sin(t * 8 + e.x * 0.01)) * 1.6;
    var leg = Math.sin(t * 12 + e.x * 0.02) * 4;
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath(); ctx.ellipse(0, 0, 23, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    /* back legs */
    ctx.strokeStyle = '#5f3c20'; ctx.lineWidth = 5.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-11, -13); ctx.lineTo(-11 - leg, -1.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -13); ctx.lineTo(8 - leg * 0.6, -1.5); ctx.stroke();
    /* tail */
    ctx.strokeStyle = '#7d4f2b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-17, -20 + bob);
    ctx.quadraticCurveTo(-27, -26 + bob + Math.sin(t * 10) * 3, -23, -33 + bob); ctx.stroke();
    /* body */
    ctx.fillStyle = lg(ctx, 0, -30 + bob, 0, -6 + bob, [[0, '#a4713f'], [0.55, '#8a5a34'], [1, '#5f3c20']]);
    ctx.beginPath(); ctx.ellipse(0, -18 + bob, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(32,18,8,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    /* front legs (opposite stride) */
    ctx.strokeStyle = '#704626'; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-7, -12); ctx.lineTo(-7 + leg, -1.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11, -12); ctx.lineTo(11 + leg * 0.75, -1.5); ctx.stroke();
    /* lighter chest */
    ctx.fillStyle = lg(ctx, 4, -24 + bob, 4, -8 + bob, [[0, '#c08a52'], [1, '#8a5a34']]);
    ctx.beginPath(); ctx.ellipse(7, -15 + bob, 12, 7.5, -0.08, 0, Math.PI * 2); ctx.fill();
    /* fur strokes */
    ctx.strokeStyle = 'rgba(60,35,18,0.30)'; ctx.lineWidth = 1;
    for (var f = 0; f < 5; f++) {
      var fx0 = -12 + f * 6;
      ctx.beginPath();
      ctx.moveTo(fx0, -24 + bob); ctx.quadraticCurveTo(fx0 + 2, -19 + bob, fx0 - 1, -14 + bob);
      ctx.stroke();
    }
    /* head */
    var hx = 18, hy = -25 + bob;
    ctx.fillStyle = rg(ctx, hx - 3, hy - 4, 2, 13, [[0, '#b07c46'], [0.6, '#8a5a34'], [1, '#5f3c20']]);
    ctx.beginPath(); ctx.arc(hx, hy, 10, 0, Math.PI * 2); ctx.fill();
    /* snout */
    ctx.fillStyle = lg(ctx, hx + 4, hy + 2, hx + 12, hy + 6, [[0, '#c08a52'], [1, '#8a5a34']]);
    ctx.beginPath(); ctx.ellipse(hx + 9, hy + 3, 7.4, 5.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#241610';
    ctx.beginPath(); ctx.ellipse(hx + 14.6, hy + 1.4, 2.4, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(hx + 13.8, hy + 0.6, 0.8, 0, Math.PI * 2); ctx.fill();
    /* ear */
    ctx.fillStyle = '#5f3c20';
    ctx.beginPath();
    ctx.moveTo(hx - 7, hy - 7); ctx.quadraticCurveTo(hx - 9, hy - 17, hx - 1, hy - 11);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath();
    ctx.moveTo(hx - 6, hy - 8); ctx.quadraticCurveTo(hx - 7.4, hy - 14, hx - 3, hy - 10.4);
    ctx.closePath(); ctx.fill();
    /* eye */
    ctx.fillStyle = '#f6efdc';
    ctx.beginPath(); ctx.ellipse(hx + 3.4, hy - 2.6, 2.9, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1a10';
    ctx.beginPath(); ctx.arc(hx + 4.2, hy - 2.6, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(hx + 3.6, hy - 3.4, 0.6, 0, Math.PI * 2); ctx.fill();
    /* angry brow */
    ctx.strokeStyle = '#3a2312'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(hx + 0.6, hy - 5.6); ctx.lineTo(hx + 6, hy - 4.2); ctx.stroke();
    /* teeth + tongue */
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(hx + 7, hy + 6.2); ctx.lineTo(hx + 9, hy + 9.4); ctx.lineTo(hx + 10.6, hy + 6.2);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx + 10.8, hy + 6.2); ctx.lineTo(hx + 12.4, hy + 9); ctx.lineTo(hx + 13.6, hy + 6.2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9605a';
    ctx.beginPath(); ctx.ellipse(hx + 10, hy + 8.4, 2.6, 1.8, 0, 0, Math.PI * 2); ctx.fill();
    /* collar */
    ctx.fillStyle = '#b02a2a';
    roundRect(ctx, hx - 9, hy + 7.6, 8, 4, 2); ctx.fill();
    ctx.fillStyle = '#f0c060';
    ctx.beginPath(); ctx.arc(hx - 8.4, hy + 10.6, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawBird(ctx, e, t) {
    ctx.save();
    ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
    ctx.scale(e.facing || 1, 1);
    /* tips over into the dive, wings swept back */
    if (e.state === 'dive') {
      ctx.rotate((e.dvx >= 0 ? 1 : -1) * 0.5);
      ctx.strokeStyle = 'rgba(255,240,200,0.45)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-26, -8); ctx.lineTo(-10, -8);
      ctx.moveTo(-22, 6); ctx.lineTo(-8, 6);
      ctx.stroke();
    }
    else if (e.state === 'telegraph') ctx.scale(0.94, 1.1);
    var flap = Math.sin(t * 14 + e.x * 0.05);
    /* body */
    ctx.fillStyle = lg(ctx, 0, -10, 0, 10, [[0, '#5a7cad'], [0.6, '#3f5f8f'], [1, '#2a4468']]);
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
    /* belly */
    ctx.fillStyle = lg(ctx, 0, 2, 0, 8, [[0, '#eef4ff'], [1, '#c9d8ee']]);
    ctx.beginPath(); ctx.ellipse(2.4, 3.4, 8.4, 5.2, 0, 0, Math.PI * 2); ctx.fill();
    /* tail */
    ctx.fillStyle = '#2a4468';
    ctx.beginPath();
    ctx.moveTo(-10, -1); ctx.lineTo(-20, -5); ctx.lineTo(-19, 2); ctx.lineTo(-9, 4);
    ctx.closePath(); ctx.fill();
    /* wing */
    ctx.save();
    ctx.translate(-1.5, -3);
    ctx.rotate(flap * 0.7);
    ctx.fillStyle = lg(ctx, 0, -18, 0, 4, [[0, '#4d70a3'], [1, '#26405f']]);
    ctx.beginPath(); ctx.ellipse(0, -7, 6.4, 12.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(15,30,50,0.45)'; ctx.lineWidth = 1;
    for (var w = 0; w < 3; w++) {
      ctx.beginPath(); ctx.moveTo(-3.4, -10 + w * 4); ctx.lineTo(3.4, -12 + w * 4); ctx.stroke();
    }
    ctx.restore();
    /* head */
    var hx = 10.5, hy = -6.5;
    ctx.fillStyle = rg(ctx, hx - 2, hy - 3, 1, 9, [[0, '#6a8cbd'], [0.7, '#3f5f8f'], [1, '#2a4468']]);
    ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 2); ctx.fill();
    /* beak */
    ctx.fillStyle = lg(ctx, hx + 5, hy - 2, hx + 12, hy + 1, [[0, '#ffd66b'], [1, '#e0a020']]);
    ctx.beginPath();
    ctx.moveTo(hx + 5.4, hy - 1.6); ctx.lineTo(hx + 13, hy + 1.2); ctx.lineTo(hx + 5.4, hy + 2.4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,70,0,0.5)'; ctx.lineWidth = 0.8; ctx.stroke();
    /* eye */
    ctx.fillStyle = '#f7fbff';
    ctx.beginPath(); ctx.arc(hx + 1.6, hy - 1.6, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c0482a';
    ctx.beginPath(); ctx.arc(hx + 2.2, hy - 1.6, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#120c08';
    ctx.beginPath(); ctx.arc(hx + 2.4, hy - 1.6, 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(hx + 1.4, hy - 2.4, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  var coinCache = {};
  function drawCoin(ctx, x, y, t, phase) {
    var spin = Math.cos(t * 4 + (phase || 0));
    var w = Math.max(2.5, Math.abs(spin) * 9);
    ctx.save();
    ctx.translate(x, y);
    /* soft golden halo so coins pop against every background */
    var gl = 0.16 + 0.10 * Math.sin(t * 5 + (phase || 0));
    ctx.fillStyle = 'rgba(255,214,90,' + gl + ')';
    ctx.beginPath(); ctx.arc(0, 0, 14.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rg(ctx, -2, -2, 1, 11, [[0, '#fff8cc'], [0.55, '#f5c945'], [1, '#b8831f']]);
    ctx.beginPath(); ctx.ellipse(0, 0, w, 9.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5f12'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(0, 0, w, 9.4, 0, 0, Math.PI * 2); ctx.stroke();
    if (w > 4) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(0, 0, w * 0.62, 6.4, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(140,92,16,0.75)';
      ctx.font = 'bold 10px Tahoma, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('١', 0, 0.5);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(-w * 0.34, -3.4, 1.4, 2.6, -0.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawSpring(ctx, s, t, anim) {
    var squash = anim > 0 ? anim * 10 : 0;
    ctx.save();
    ctx.translate(s.x, s.y + 40);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(0, -1, 18, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    /* base */
    ctx.fillStyle = lg(ctx, 0, -8, 0, 0, [[0, '#7d8896'], [1, '#3d454f']]);
    roundRect(ctx, -16, -7, 32, 7, 2.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    roundRect(ctx, -15, -6.6, 30, 2, 1); ctx.fill();
    /* coil */
    ctx.strokeStyle = '#c9d2dd'; ctx.lineWidth = 3;
    var top = -22 + squash;
    ctx.beginPath();
    for (var i = 0; i <= 4; i++) {
      var yy = -6 + (top + 6) * (i / 4);
      ctx.moveTo(-13, yy); ctx.lineTo(13, yy + (top + 6) / 8);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (var j = 0; j <= 4; j++) {
      var y2 = -6.6 + (top + 6) * (j / 4);
      ctx.moveTo(-13, y2); ctx.lineTo(13, y2 + (top + 6) / 8);
    }
    ctx.stroke();
    /* plate */
    ctx.fillStyle = lg(ctx, 0, top - 7, 0, top + 2, [[0, '#ff8a7a'], [0.5, '#e0483a'], [1, '#a02a1e']]);
    roundRect(ctx, -17, top - 6, 34, 8, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    roundRect(ctx, -14, top - 5, 28, 2.4, 1.2); ctx.fill();
    ctx.restore();
  }

  function drawCheckpoint(ctx, c, t, active) {
    ctx.save();
    ctx.translate(c.x + 20, c.y + 40);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lg(ctx, -2, 0, 2, 0, [[0, '#9aa4b0'], [0.5, '#6b7280'], [1, '#454c56']]);
    ctx.fillRect(-2, -78, 4, 78);
    ctx.fillStyle = '#8b95a3';
    ctx.beginPath(); ctx.arc(0, -80, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(-1.2, -81.2, 1.4, 0, Math.PI * 2); ctx.fill();
    var wave = Math.sin(t * 3) * 4;
    ctx.fillStyle = active
      ? lg(ctx, 0, -76, 34, -54, [[0, '#ffe9a8'], [1, '#e0a020']])
      : lg(ctx, 0, -76, 34, -54, [[0, '#b4bec8'], [1, '#79828c']]);
    ctx.beginPath();
    ctx.moveTo(2, -74);
    ctx.quadraticCurveTo(20, -70 + wave, 34, -64);
    ctx.quadraticCurveTo(20, -58 - wave, 2, -54);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.20)'; ctx.lineWidth = 1; ctx.stroke();
    if (active) {
      var cg = rg(ctx, 0, -78, 2, 28, [[0, 'rgba(255,235,140,0.42)'], [1, 'rgba(255,210,80,0)']]);
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(0, -78, 28 + Math.sin(t * 4) * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,200,0.85)';
      for (var cm = 0; cm < 3; cm++) {
        var cp2 = (t * 0.7 + cm * 0.33) % 1;
        ctx.globalAlpha = (1 - cp2) * 0.8;
        ctx.beginPath(); ctx.arc(Math.sin(t * 3 + cm * 2) * 10, -68 - cp2 * 30, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawGoal(ctx, gx, gy, t, open) {
    ctx.save();
    ctx.translate(gx + 20, gy + 40);
    /* stone arch */
    ctx.fillStyle = lg(ctx, -26, 0, 26, 0, [[0, '#8a5c40'], [0.45, '#6d452f'], [1, '#4a2c1c']]);
    ctx.beginPath();
    ctx.moveTo(-26, 0); ctx.lineTo(-26, -60);
    ctx.arc(0, -60, 26, Math.PI, 0);
    ctx.lineTo(26, 0); ctx.closePath(); ctx.fill();
    /* opening */
    var grad = lg(ctx, 0, -84, 0, 0, open
      ? [[0, '#fff8d0'], [0.6, '#ffd970'], [1, '#e0a020']]
      : [[0, '#3a2c20'], [0.5, '#241a12'], [1, '#120d09']]);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-19, 0); ctx.lineTo(-19, -58);
    ctx.arc(0, -58, 19, Math.PI, 0);
    ctx.lineTo(19, 0); ctx.closePath(); ctx.fill();
    if (open) {
      ctx.globalAlpha = 0.30 + Math.sin(t * 3) * 0.12;
      ctx.fillStyle = '#fff8d0';
      ctx.beginPath(); ctx.arc(0, -46, 28, 0, Math.PI * 2); ctx.fill();
      /* inviting golden sparkles rising in the open doorway */
      ctx.globalAlpha = 0.85;
      for (var spk = 0; spk < 5; spk++) {
        var ph = (t * 0.9 + spk * 0.21) % 1;
        var sx = Math.sin(t * 2.5 + spk * 1.9) * 12;
        var sy = -8 - ph * 64;
        var sr = (1 - ph) * 2.8 + 0.6;
        ctx.fillStyle = spk % 2 ? '#fffbe0' : '#ffd166';
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    /* stone courses on the arch */
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (var i = 0; i < 4; i++) {
      var yy = -14 - i * 14;
      ctx.moveTo(-26, yy); ctx.lineTo(-19, yy);
      ctx.moveTo(19, yy); ctx.lineTo(26, yy);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(-26, -60, 2, 60);
    /* keystone */
    ctx.fillStyle = '#8a5c40';
    ctx.beginPath();
    ctx.moveTo(-5, -86); ctx.lineTo(5, -86); ctx.lineTo(4, -76); ctx.lineTo(-4, -76);
    ctx.closePath(); ctx.fill();
    /* lantern */
    ctx.fillStyle = '#3a2a18'; ctx.fillRect(-4, -102, 8, 6);
    ctx.fillStyle = open ? '#ffd970' : '#7a6a4a';
    roundRect(ctx, -6, -98, 12, 14, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,130,' + (open ? 0.85 : 0.18) + ')';
    ctx.beginPath(); ctx.arc(0, -91, 15, 0, Math.PI * 2); ctx.fill();
    if (!open) {
      /* chain across the door */
      ctx.strokeStyle = '#9aa4b0'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-22, -30); ctx.lineTo(22, -46); ctx.stroke();
      ctx.fillStyle = '#6b7280';
      roundRect(ctx, -6, -42, 12, 14, 2); ctx.fill();
      ctx.fillStyle = '#2b2118'; ctx.beginPath(); ctx.arc(0, -37, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-5, -41, 10, 1.6);
    }
    ctx.restore();
  }

  var BOSS_LOOK = {
    dog:    { body: '#5c3a20', light: '#8a5a30', dark: '#3a2412', eye: '#ff4a3a', trim: '#b02a2a' },
    monkey: { body: '#6b4a2a', light: '#8a6440', dark: '#42301c', eye: '#ffd24a', trim: '#c9a227' },
    croco:  { body: '#3f6b3a', light: '#5c8a4a', dark: '#26401f', eye: '#ffe14a', trim: '#2b4a24' },
    scorp:  { body: '#a8763f', light: '#c99a5f', dark: '#6b4a24', eye: '#ff7a2a', trim: '#8a5a28' },
    sphinx: { body: '#c9a86a', light: '#e2c48c', dark: '#8a6a3a', eye: '#2a4a8a', trim: '#3a6a8a' },
    king:   { body: '#4a3a6a', light: '#6a5a8a', dark: '#2a2040', eye: '#ffd24a', trim: '#f0c060' }
  };

  function drawBoss(ctx, b, t) {
    var kind = b.kind || 'dog';
    var P = BOSS_LOOK[kind] || BOSS_LOOK.dog;
    var scl = kind === 'king' ? 1.06 : kind === 'scorp' ? 0.98 : 1;
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h);
    var stx = 1, sty = 1;
    if (b.state === 'windup') { stx = 1.12; sty = 0.84; }
    else if (b.state === 'jump') { stx = 0.92; sty = 1.12; }
    else if (b.state === 'recover') { stx = 1.08; sty = 0.9; }
    ctx.scale((b.facing || 1) * scl * stx, scl * sty);
    var bob = Math.sin(t * (b.raged ? 8 : 4)) * (b.raged ? 3 : 2);
    if (b.raged) {
      var aura = rg(ctx, 0, -48, 12, 74, [[0, 'rgba(255,90,40,' + (0.28 + 0.14 * Math.sin(t * 14)) + ')'], [1, 'rgba(255,60,20,0)']]);
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, -48, 74, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(0, 0, 48, 10, 0, 0, Math.PI * 2); ctx.fill();

    /* legs */
    var leg = b.walkPhase ? Math.sin(b.walkPhase) * 8 : 0;
    ctx.strokeStyle = P.dark; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(20, -30 + bob); ctx.lineTo(20 + leg, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, -30 + bob); ctx.lineTo(-20 - leg, -2); ctx.stroke();

    /* tail */
    if (kind === 'scorp') {
      ctx.strokeStyle = P.body; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-30, -50 + bob);
      ctx.quadraticCurveTo(-64, -74 + bob, -44, -104 + bob + Math.sin(t * 5) * 4);
      ctx.stroke();
      ctx.fillStyle = P.dark;
      ctx.beginPath();
      ctx.moveTo(-44, -104 + bob + Math.sin(t * 5) * 4);
      ctx.lineTo(-54, -112 + bob); ctx.lineTo(-36, -110 + bob);
      ctx.closePath(); ctx.fill();
    } else if (kind === 'king') {
      /* cape */
      ctx.fillStyle = '#6a1f2a';
      ctx.beginPath();
      ctx.moveTo(-26, -70 + bob);
      ctx.quadraticCurveTo(-58, -40 + bob, -46, -2 + bob);
      ctx.lineTo(-14, -2 + bob);
      ctx.quadraticCurveTo(-22, -40 + bob, -10, -66 + bob);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeStyle = P.dark; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(-38, -44 + bob);
      ctx.quadraticCurveTo(-62, -60 + bob + Math.sin(t * 6) * 6, -52, -78 + bob); ctx.stroke();
    }

    /* body */
    ctx.fillStyle = lg(ctx, 0, -72 + bob, 0, -16 + bob, [[0, P.light], [0.5, P.body], [1, P.dark]]);
    ctx.beginPath(); ctx.ellipse(0, -44 + bob, 44, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lg(ctx, 0, -56 + bob, 0, -20 + bob, [[0, shade(P.light, 0.1)], [1, P.body]]);
    ctx.beginPath(); ctx.ellipse(6, -38 + bob, 32, 18, 0, 0, Math.PI * 2); ctx.fill();

    /* croc: ridge along the back */
    if (kind === 'croco') {
      ctx.fillStyle = P.dark;
      for (var rs = 0; rs < 5; rs++) {
        var rx = -34 + rs * 15;
        ctx.beginPath();
        ctx.moveTo(rx, -70 + bob);
        ctx.lineTo(rx + 6, -82 + bob);
        ctx.lineTo(rx + 12, -68 + bob);
        ctx.closePath(); ctx.fill();
      }
    }

    /* fur / texture strokes */
    ctx.strokeStyle = 'rgba(30,16,6,0.22)'; ctx.lineWidth = 1.6;
    for (var f = 0; f < 6; f++) {
      var fx = -30 + f * 11;
      ctx.beginPath();
      ctx.moveTo(fx, -62 + bob); ctx.quadraticCurveTo(fx + 3, -50 + bob, fx - 2, -40 + bob);
      ctx.stroke();
    }

    /* head */
    var hx = 38, hy = -58 + bob;
    ctx.fillStyle = rg(ctx, hx - 4, hy - 6, 4, 34, [[0, P.light], [0.6, P.body], [1, P.dark]]);
    ctx.beginPath(); ctx.arc(hx, hy, 24, 0, Math.PI * 2); ctx.fill();

    if (kind === 'croco') {
      /* long snout */
      ctx.fillStyle = lg(ctx, hx + 10, hy + 2, hx + 44, hy + 8, [[0, P.light], [1, P.body]]);
      roundRect(ctx, hx + 8, hy - 2, 40, 16, 7); ctx.fill();
      ctx.strokeStyle = P.dark; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(hx + 10, hy + 8); ctx.lineTo(hx + 46, hy + 8); ctx.stroke();
      ctx.fillStyle = '#fff';
      for (var tth = 0; tth < 6; tth++) {
        ctx.beginPath();
        ctx.moveTo(hx + 12 + tth * 6, hy + 7); ctx.lineTo(hx + 15 + tth * 6, hy + 12); ctx.lineTo(hx + 18 + tth * 6, hy + 7);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = P.dark;
      ctx.beginPath(); ctx.arc(hx + 46, hy - 2, 2.6, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'monkey') {
      /* round ears + wide muzzle */
      ctx.fillStyle = P.body;
      ctx.beginPath(); ctx.arc(hx - 22, hy - 6, 11, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(hx + 20, hy - 8, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = P.light;
      ctx.beginPath(); ctx.ellipse(hx + 10, hy + 8, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = P.dark;
      ctx.beginPath(); ctx.ellipse(hx + 14, hy + 2, 3, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(hx + 22, hy + 2, 3, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'sphinx') {
      /* nemes headdress */
      ctx.fillStyle = lg(ctx, hx - 26, hy - 26, hx + 26, hy + 10, [[0, '#3a6a8a'], [1, '#2a4a6a']]);
      ctx.beginPath();
      ctx.moveTo(hx - 26, hy + 6);
      ctx.quadraticCurveTo(hx - 30, hy - 30, hx, hy - 30);
      ctx.quadraticCurveTo(hx + 30, hy - 30, hx + 26, hy + 6);
      ctx.lineTo(hx + 18, hy + 10);
      ctx.quadraticCurveTo(hx + 20, hy - 18, hx, hy - 20);
      ctx.quadraticCurveTo(hx - 20, hy - 18, hx - 18, hy + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f0c060';
      for (var stp = 0; stp < 4; stp++) {
        ctx.fillRect(hx - 26 + stp * 3, hy - 24 + stp * 8, 8, 3);
        ctx.fillRect(hx + 18 - stp * 3, hy - 24 + stp * 8, 8, 3);
      }
      ctx.fillStyle = P.light;
      ctx.beginPath(); ctx.ellipse(hx + 2, hy + 2, 16, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = P.dark;
      ctx.beginPath(); ctx.ellipse(hx + 6, hy + 10, 6, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'king') {
      /* crown + beard */
      ctx.fillStyle = '#f0c060';
      ctx.beginPath();
      ctx.moveTo(hx - 18, hy - 16);
      ctx.lineTo(hx - 12, hy - 32);
      ctx.lineTo(hx - 4, hy - 20);
      ctx.lineTo(hx + 4, hy - 34);
      ctx.lineTo(hx + 12, hy - 20);
      ctx.lineTo(hx + 18, hy - 32);
      ctx.lineTo(hx + 20, hy - 12);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b8860b';
      ctx.fillRect(hx - 18, hy - 14, 38, 5);
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath(); ctx.ellipse(hx + 4, hy + 6, 15, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a2a1a';
      ctx.beginPath();
      ctx.moveTo(hx - 6, hy + 6);
      ctx.quadraticCurveTo(hx + 4, hy + 26, hx + 16, hy + 6);
      ctx.quadraticCurveTo(hx + 4, hy + 16, hx - 6, hy + 6);
      ctx.closePath(); ctx.fill();
    } else if (kind === 'scorp') {
      /* claws in front */
      ctx.strokeStyle = P.body; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(28, -50 + bob); ctx.lineTo(54, -44 + bob); ctx.stroke();
      ctx.fillStyle = P.dark;
      ctx.beginPath();
      ctx.moveTo(54, -52 + bob); ctx.lineTo(70, -44 + bob); ctx.lineTo(54, -36 + bob);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = P.body; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(20, -34 + bob); ctx.lineTo(48, -30 + bob); ctx.stroke();
      ctx.fillStyle = P.dark;
      ctx.beginPath();
      ctx.moveTo(48, -38 + bob); ctx.lineTo(62, -30 + bob); ctx.lineTo(48, -22 + bob);
      ctx.closePath(); ctx.fill();
    }

    /* eyes */
    var ey = hy - 6;
    ctx.fillStyle = P.eye;
    ctx.beginPath(); ctx.ellipse(hx + 6, ey, 5.4, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx - 8, ey - 2, 4.2, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,160,0.9)';
    ctx.beginPath(); ctx.arc(hx + 7.6, ey - 1, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a0a06';
    ctx.beginPath(); ctx.ellipse(hx + 6.4, ey, 1.3, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    /* brow */
    ctx.strokeStyle = P.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx - 2, ey - 8); ctx.lineTo(hx + 12, ey - 6); ctx.stroke();

    /* dog-style mouth */
    if (kind === 'dog' || kind === 'monkey' || kind === 'king') {
      ctx.fillStyle = '#f7f2e2';
      for (var i2 = 0; i2 < 4; i2++) {
        ctx.beginPath();
        ctx.moveTo(hx + 2 + i2 * 7, -40 + bob);
        ctx.lineTo(hx + 5 + i2 * 7, -30 + bob);
        ctx.lineTo(hx + 8 + i2 * 7, -40 + bob);
        ctx.closePath(); ctx.fill();
      }
    }

    /* collar */
    if (kind !== 'king') {
      ctx.fillStyle = lg(ctx, 0, -48 + bob, 0, -36 + bob, [[0, shade(P.trim, 0.12)], [1, P.trim]]);
      roundRect(ctx, 18, -46 + bob, 30, 10, 4); ctx.fill();
      ctx.fillStyle = '#f0c060';
      for (var k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(22 + k * 9, -46 + bob);
        ctx.lineTo(26 + k * 9, -53 + bob);
        ctx.lineTo(29 + k * 9, -46 + bob);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }

  /* a worn plank that gives way under your feet */
  function drawCrumblePlank(ctx, px, py, shake, life, t) {
    var x = px + shake;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x + 2, py + 15, 38, 4);
    /* splintered board: a notched silhouette so it never reads as a solid plank */
    var g = lg(ctx, x, py, x, py + 16, [[0, life < 0.45 ? '#d09a63' : '#b08154'], [0.45, life < 0.45 ? '#b07440' : '#94663c'], [1, '#5d3c1f']]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x + 40, py);
    ctx.lineTo(x + 40, py + 12);
    ctx.lineTo(x + 34, py + 15);
    ctx.lineTo(x + 28, py + 12);
    ctx.lineTo(x + 22, py + 15);
    ctx.lineTo(x + 16, py + 12);
    ctx.lineTo(x + 9, py + 15);
    ctx.lineTo(x + 3, py + 12);
    ctx.lineTo(x, py + 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,16,6,0.55)'; ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,36,16,0.30)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 2, py + 4); ctx.lineTo(x + 38, py + 3.4);
    ctx.moveTo(x + 2, py + 9); ctx.lineTo(x + 38, py + 9.6);
    ctx.stroke();
    ctx.strokeStyle = life < 0.45 ? 'rgba(30,16,6,0.85)' : 'rgba(40,22,10,0.45)';
    ctx.lineWidth = life < 0.45 ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(x + 12, py + 1); ctx.lineTo(x + 15, py + 7); ctx.lineTo(x + 13, py + 14);
    ctx.moveTo(x + 27, py + 1); ctx.lineTo(x + 24, py + 8); ctx.lineTo(x + 28, py + 14);
    ctx.stroke();
    ctx.fillStyle = 'rgba(220,220,225,0.55)';
    ctx.beginPath(); ctx.arc(x + 5, py + 7, 1.3, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 35, py + 7, 1.3, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,210,0.22)';
    ctx.fillRect(x, py, 40, 1.6);
    if (life < 0.45) {
      ctx.globalAlpha = 0.26 + Math.sin(t * 30) * 0.14;
      ctx.fillStyle = '#ff5a3c';
      ctx.fillRect(x - 1, py - 1, 42, 17);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawBgImage(ctx, key, vw, vh, alpha) {
    var img = BG_IMG[key];
    if (!img || !img.complete || !img.naturalWidth) return false;
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    var ir = img.naturalWidth / img.naturalHeight;
    var vr = vw / vh;
    var dw = vw, dh = vh, dx = 0, dy = 0;
    if (ir > vr) { dh = vh; dw = vh * ir; dx = (vw - dw) / 2; }
    else { dw = vw; dh = vw / ir; dy = (vh - dh) / 2; }
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
    return true;
  }

  function drawPowerup(ctx, pu, t) {
    var y = pu.y + Math.sin(t * 4 + (pu.ph || 0)) * 4;
    var x = pu.x;
    var col = pu.kind === 'shield' ? '#5cd6ff' : pu.kind === 'magnet' ? '#ffd166' : '#8bd450';
    ctx.save();
    ctx.translate(x, y);
    var gl = rg(ctx, 0, 0, 2, 26, [[0, col], [0.55, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']]);
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 5);
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(8,26,24,0.88)';
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.stroke();
    if (pu.kind === 'shield') {
      ctx.fillStyle = '#7ce3ff';
      ctx.beginPath();
      ctx.moveTo(0, -8); ctx.lineTo(7, -4); ctx.lineTo(6, 3); ctx.lineTo(0, 8); ctx.lineTo(-6, 3); ctx.lineTo(-7, -4);
      ctx.closePath(); ctx.fill();
    } else if (pu.kind === 'magnet') {
      ctx.strokeStyle = '#ff6a5a'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -1, 6, Math.PI, 0, false); ctx.lineTo(6, 6); ctx.moveTo(-6, -1); ctx.lineTo(-6, 6); ctx.stroke();
      ctx.fillStyle = '#dfe7ee';
      ctx.fillRect(-8, 4, 4, 3); ctx.fillRect(4, 4, 4, 3);
    } else {
      /* Egyptian mint tea cup */
      ctx.fillStyle = '#e08a3a';
      roundRect(ctx, -6, -4, 12, 11, 2); ctx.fill();
      ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(6, 1, 3.2, -1.2, 1.2); ctx.stroke();
      ctx.fillStyle = '#8bd450';
      ctx.beginPath(); ctx.ellipse(-1, -5, 4, 2.2, -0.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  return {
    THEMES: THEMES,
    drawSky: drawSky,
    drawBgImage: drawBgImage,
    drawPowerup: drawPowerup,
    drawParallax: drawParallax,
    drawTile: drawTile,
    drawCharacter: drawCharacter,
    drawPistol: drawPistolIcon,
    drawDog: drawDog,
    drawBird: drawBird,
    drawCoin: drawCoin,
    drawSpring: drawSpring,
    drawCheckpoint: drawCheckpoint,
    drawGoal: drawGoal,
    drawCrumblePlank: drawCrumblePlank,
    drawThug: drawThug,
    drawBlackCat: drawBlackCat,
    drawBoss: drawBoss,
    roundRect: roundRect,
    drawForeground: drawForeground,
    loadSprites: loadSprites,
    spriteState: function () { return { ready: SPR_READY, ids: Object.keys(SPR) }; },
    useSprites: function (v) { SPRITE_CHARACTERS = !!v; },
    ink: ink,
    shade: shade
  };
})();
