/* حارة - drawing of the world and all screens */
(function () {
  'use strict';
  var H = window.Hara, G = H.G, Art = window.Art, TILE = H.TILE, input = H.input;
  var VW = H.VIEW_W, VH = H.VIEW_H;
  var FONT = 'Tahoma, "Noto Naskh Arabic", "Segoe UI", sans-serif';
  var buttons = [];
  var view = { scl: 1, offX: 0, offY: 0 };

  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) { return String(n).split('').map(function (d) { return AR[+d] || d; }).join(''); }

  function txt(c, s, x, y, size, color, align, weight) {
    c.font = (weight || 'bold') + ' ' + size + 'px ' + FONT;
    c.fillStyle = color;
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    c.direction = 'rtl';
    c.fillText(s, x, y);
  }
  function shadowTxt(c, s, x, y, size, color, align, weight) {
    c.save();
    c.font = (weight || 'bold') + ' ' + size + 'px ' + FONT;
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    c.direction = 'rtl';
    c.fillStyle = 'rgba(0,0,0,0.45)';
    c.fillText(s, x + 3, y + 4);
    c.fillStyle = color;
    c.fillText(s, x, y);
    c.restore();
  }
  function panel(c, x, y, w, h, r, fill, stroke) {
    Art.roundRect(c, x, y, w, h, r || 18);
    c.fillStyle = fill || 'rgba(10,30,26,0.86)';
    c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3; c.stroke(); }
  }
  function addBtn(id, x, y, w, h, action) { buttons.push({ id: id, x: x, y: y, w: w, h: h, action: action }); }

  function drawButton(c, id, x, y, w, h, label, opts) {
    opts = opts || {};
    var gold = opts.gold;
    var disabled = opts.disabled;
    c.save();
    /* shadow */
    c.fillStyle = 'rgba(0,0,0,0.35)';
    Art.roundRect(c, x + 2, y + 5, w, h, h / 2); c.fill();
    var g = c.createLinearGradient(0, y, 0, y + h);
    if (disabled) { g.addColorStop(0, '#5a6a66'); g.addColorStop(1, '#3c4a47'); }
    else if (gold) { g.addColorStop(0, '#ffe08a'); g.addColorStop(0.5, '#f5c945'); g.addColorStop(1, '#d9a32a'); }
    else { g.addColorStop(0, '#1f6b5c'); g.addColorStop(1, '#12544a'); }
    Art.roundRect(c, x, y, w, h, h / 2);
    c.fillStyle = g; c.fill();
    c.strokeStyle = gold && !disabled ? '#8a5f12' : 'rgba(255,255,255,0.22)';
    c.lineWidth = 2.5; c.stroke();
    /* top highlight */
    c.save();
    Art.roundRect(c, x + 6, y + 4, w - 12, h * 0.42, h * 0.21);
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.fill();
    c.restore();
    txt(c, label, x + w / 2, y + h / 2 + 1, opts.size || Math.min(30, h * 0.44), gold && !disabled ? '#3a2405' : '#eafff6');
    c.restore();
    if (!disabled) addBtn(id, x, y, w, h, opts.action);
  }

  function drawHeart(c, x, y, s, filled) {
    c.save();
    c.translate(x, y); c.scale(s / 18, s / 18);
    c.beginPath();
    c.moveTo(0, 6);
    c.bezierCurveTo(-10, -2, -9, -11, 0, -6);
    c.bezierCurveTo(9, -11, 10, -2, 0, 6);
    c.closePath();
    c.fillStyle = filled ? '#e0483a' : 'rgba(20,30,30,0.45)';
    c.fill();
    c.strokeStyle = filled ? '#8a1f18' : 'rgba(255,255,255,0.35)';
    c.lineWidth = 1.6; c.stroke();
    if (filled) {
      c.fillStyle = 'rgba(255,255,255,0.45)';
      c.beginPath(); c.ellipse(-3.5, -4, 2.4, 1.6, -0.5, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  function drawStar(c, x, y, r, filled) {
    c.save(); c.translate(x, y);
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var rr = i % 2 ? r * 0.45 : r;
      c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
    c.fillStyle = filled ? '#f5c945' : 'rgba(255,255,255,0.18)';
    c.fill();
    c.strokeStyle = filled ? '#8a5f12' : 'rgba(255,255,255,0.3)';
    c.lineWidth = 1.5; c.stroke();
    c.restore();
  }

  /* ---------------- world ---------------- */
  var bandGrad = {}, hudGrad = null, vigGrad = null, streetCache = {};

  /* a hazy street far below, so a pit reads as depth instead of a black hole */
  function getStreet(theme) {
    if (streetCache[theme]) return streetCache[theme];
    var w = 800, h = 220;
    var cv2 = document.createElement('canvas');
    cv2.width = w; cv2.height = h;
    var x = cv2.getContext('2d');
    var seed = theme === 'night' ? 21 : 13;
    function rnd() {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    var bx = -10;
    while (bx < w) {
      var bw = 40 + rnd() * 70, bh = 40 + rnd() * 120;
      x.fillStyle = 'rgba(30,37,50,0.92)';
      x.fillRect(bx, h - bh, bw, bh);
      for (var wy = h - bh + 10; wy < h - 8; wy += 14) {
        for (var wx = bx + 6; wx < bx + bw - 8; wx += 12) {
          if (rnd() < 0.30) {
            x.fillStyle = theme === 'night' ? 'rgba(255,214,140,0.55)' : 'rgba(255,226,160,0.35)';
            x.fillRect(wx, wy, 4, 5);
          }
        }
      }
      bx += bw + 8 + rnd() * 16;
    }
    for (var i = 0; i < 10; i++) {
      var lx = 30 + i * 80 + rnd() * 20;
      x.fillStyle = 'rgba(255,214,140,0.55)';
      x.beginPath(); x.arc(lx, h - 34, 2.6, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(255,214,140,0.12)';
      x.beginPath(); x.arc(lx, h - 34, 12, 0, Math.PI * 2); x.fill();
    }
    streetCache[theme] = cv2;
    return cv2;
  }

  function drawWorld(c) {
    var L = G.L, cam = G.cam;
    Art.drawSky(c, L.theme, G.t, VW, VH);
    Art.drawParallax(c, L.theme, cam.x, cam.y, VW, VH);
    /* subtle themed ambient motes drifting across the sky */
    var mColor = (L.theme === 'night' || L.theme === 'citadel') ? '#cde6ff'
               : (L.theme === 'nile' || L.theme === 'day') ? '#fff9e6' : '#ffd88a';
    c.save();
    for (var am = 0; am < 14; am++) {
      var mx = ((am * 97 + G.t * (10 + (am % 4) * 4) - cam.x * 0.18) % (VW + 40) + (VW + 40)) % (VW + 40) - 20;
      var my = ((am * 53 + Math.sin(G.t * 0.7 + am) * 18) % (VH * 0.75)) + 20;
      c.globalAlpha = 0.16 + 0.14 * Math.sin(G.t * 1.9 + am * 1.7);
      c.fillStyle = mColor;
      c.beginPath(); c.arc(mx, my, 1.3 + (am % 3) * 0.6, 0, Math.PI * 2); c.fill();
    }
    c.restore();

    c.save();
    /* a slow push-in on a boss death, scaled about the middle of the screen */
    var zoom = G.cam.zoom || 1;
    if (zoom !== 1) {
      c.translate(VW / 2, VH / 2);
      c.scale(zoom, zoom);
      c.translate(-VW / 2, -VH / 2);
    }
    c.translate(-Math.round(cam.x), -Math.round(cam.y));
    /* the street far below: pits read as depth, never as empty black */
    var bandTop = (L.h - 2) * TILE;
    var bk = L.theme + bandTop;
    if (!bandGrad[bk]) {
      /* a gap between rooftops: the sky still shows at the top, then it goes deep */
      bandGrad[bk] = c.createLinearGradient(0, bandTop - 12, 0, bandTop + 150);
      bandGrad[bk].addColorStop(0, 'rgba(10,14,22,0)');
      bandGrad[bk].addColorStop(0.30, 'rgba(10,14,22,0.72)');
      bandGrad[bk].addColorStop(0.72, 'rgba(7,10,15,0.96)');
      bandGrad[bk].addColorStop(1, 'rgba(4,6,9,1)');
    }
    c.fillStyle = bandGrad[bk];
    c.fillRect(0, bandTop - 12, L.w * TILE, 470);
    var street = getStreet(L.theme);
    c.globalAlpha = 0.9;
    for (var sx0 = 0; sx0 < L.w * TILE; sx0 += 800) c.drawImage(street, sx0, bandTop - 58);
    c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,255,255,0.07)';
    c.fillRect(0, bandTop - 12, L.w * TILE, 3);
    /* tiles */
    var x0 = Math.max(0, Math.floor(cam.x / TILE) - 1), x1 = Math.min(L.w - 1, Math.ceil((cam.x + VW) / TILE) + 1);
    var y0 = Math.max(0, Math.floor(cam.y / TILE) - 1), y1 = Math.min(L.h - 1, Math.ceil((cam.y + VH) / TILE) + 1);
    for (var ty = y0; ty <= y1; ty++) {
      for (var tx = x0; tx <= x1; tx++) {
        var ch = L.grid[ty][tx];
        if (ch === '.') continue;
        Art.drawTile(c, ch, tx * TILE, ty * TILE, L.theme, G.t, ty > 0 ? L.grid[ty - 1][tx] : '.');
      }
    }
    /* the pipe waiting to be picked up */
    if (G.pipePickups) {
      for (var ppi = 0; ppi < G.pipePickups.length; ppi++) {
        var pip = G.pipePickups[ppi];
        if (pip.taken) continue;
        var ppx = pip.x, ppy = pip.y + Math.sin(G.t * 2.6 + ppi) * 3;
        c.save();
        var pg = c.createRadialGradient(ppx, ppy, 2, ppx, ppy, 30);
        pg.addColorStop(0, 'rgba(220,240,255,' + (0.26 + 0.18 * Math.sin(G.t * 3)) + ')');
        pg.addColorStop(1, 'rgba(220,240,255,0)');
        c.fillStyle = pg;
        c.beginPath(); c.arc(ppx, ppy, 30, 0, Math.PI * 2); c.fill();
        c.restore();
        c.save();
        c.translate(ppx - 9, ppy - 4);
        c.rotate(-0.1 + Math.sin(G.t * 1.4) * 0.06);
        c.scale(0.85, 0.85);
        Art.drawPistol(c, 0, 0, 1, 0, 0);
        c.restore();
        c.fillStyle = 'rgba(8,26,24,0.7)';
        Art.roundRect(c, ppx - 12, ppy - 40, 24, 14, 5); c.fill();
        c.fillStyle = '#eafff6';
        c.font = 'bold 11px Tahoma'; c.textAlign = 'center';
        c.fillText('خدها', ppx, ppy - 29);
      }
    }
    /* stones to throw */
    if (G.stonePickups) {
      for (var sp3 = 0; sp3 < G.stonePickups.length; sp3++) {
        var sk3 = G.stonePickups[sp3];
        if (sk3.taken) continue;
        var sx4 = sk3.x, sy4 = sk3.y + Math.sin(G.t * 3 + sp3) * 3;
        var pulse = 0.5 + 0.5 * Math.sin(G.t * 3.4 + sp3);
        c.save();
        var gr = c.createRadialGradient(sx4, sy4, 2, sx4, sy4, 26);
        gr.addColorStop(0, 'rgba(190,220,255,' + (0.30 + pulse * 0.22) + ')');
        gr.addColorStop(1, 'rgba(190,220,255,0)');
        c.fillStyle = gr;
        c.beginPath(); c.arc(sx4, sy4, 26, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(0,0,0,0.22)';
        c.beginPath(); c.ellipse(sx4, sy4 + 13, 15, 4, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#aeb7c1';
        c.beginPath(); c.arc(sx4 - 7, sy4 + 5, 7.5, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(sx4 + 7, sy4 + 6, 7, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#c3ccd6';
        c.beginPath(); c.arc(sx4, sy4 - 4, 8.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.5)';
        c.beginPath(); c.arc(sx4 - 3, sy4 - 7, 2.6, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(sx4 - 9, sy4 + 3, 2, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(8,26,24,0.72)';
        Art.roundRect(c, sx4 + 10, sy4 - 22, 26, 16, 6); c.fill();
        c.fillStyle = '#cfe3ff';
        c.font = 'bold 12px Tahoma'; c.textAlign = 'center';
        c.fillText('+' + sk3.n, sx4 + 23, sy4 - 10);
        c.restore();
      }
    }
    if (G.shots) {
      for (var sh2 = 0; sh2 < G.shots.length; sh2++) {
        var sht = G.shots[sh2];
        var shx2 = sht.x, shy2 = sht.y;
        if (sht.kind === 'bullet') {
          c.save();
          c.strokeStyle = 'rgba(255,206,90,0.85)'; c.lineWidth = 3.2; c.lineCap = 'round';
          c.beginPath();
          c.moveTo(shx2 - Math.sign(sht.vx) * 16, shy2);
          c.lineTo(shx2, shy2);
          c.stroke();
          c.fillStyle = '#fff8dc';
          c.beginPath(); c.arc(shx2, shy2, 2.6, 0, Math.PI * 2); c.fill();
          c.restore();
        } else if (sht.kind === 'brick') {
          c.save();
          c.translate(shx2, shy2);
          c.rotate(sht.rot || 0);
          c.fillStyle = '#c45b3b';
          Art.roundRect(c, -8, -5, 16, 10, 2); c.fill();
          c.strokeStyle = '#6b2916'; c.lineWidth = 1.4; c.stroke();
          c.fillStyle = 'rgba(255,220,180,0.35)';
          c.fillRect(-6, -3.5, 12, 2.2);
          c.restore();
        } else {
          c.fillStyle = '#b8c0c9';
          c.beginPath(); c.arc(shx2, shy2, 5, 0, Math.PI * 2); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.45)';
          c.beginPath(); c.arc(shx2 - 1.5, shy2 - 1.5, 1.8, 0, Math.PI * 2); c.fill();
        }
      }
    }
    /* boss projectiles & shockwaves */
    if (G.waves && G.waves.length) {
      for (var wvi = 0; wvi < G.waves.length; wvi++) {
        var wv = G.waves[wvi];
        var dirW = Math.sign(wv.vx || 1) || 1;
        c.save();
        if (wv.kind === 'fruit') {
          c.translate(wv.x, wv.y);
          c.fillStyle = '#ff922b';
          c.beginPath(); c.arc(0, 0, 11, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#a84300'; c.lineWidth = 1.6; c.stroke();
          c.fillStyle = '#51cf66';
          c.beginPath(); c.ellipse(2, -10, 5, 2.4, -0.4, 0, Math.PI * 2); c.fill();
        } else if (wv.kind === 'venom') {
          c.translate(wv.x, wv.y);
          c.scale(dirW, 1);
          c.fillStyle = 'rgba(110,255,80,0.35)';
          c.beginPath(); c.arc(0, 0, 16, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#7dff5a';
          c.beginPath(); c.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#eaffd0';
          c.beginPath(); c.arc(4, -1, 3, 0, Math.PI * 2); c.fill();
        } else if (wv.kind === 'rock') {
          c.translate(wv.x, wv.y);
          c.fillStyle = '#c9a86a';
          c.beginPath(); c.moveTo(-14, -6); c.lineTo(-4, -15); c.lineTo(12, -10); c.lineTo(14, 8); c.lineTo(-2, 14); c.lineTo(-15, 7); c.closePath(); c.fill();
          c.strokeStyle = '#6b4c24'; c.lineWidth = 2; c.stroke();
        } else if (wv.kind === 'orb') {
          c.translate(wv.x, wv.y);
          var og = c.createRadialGradient(0, 0, 2, 0, 0, 20);
          og.addColorStop(0, '#fff4b8'); og.addColorStop(0.5, '#c77dff'); og.addColorStop(1, 'rgba(120,40,220,0)');
          c.fillStyle = og;
          c.beginPath(); c.arc(0, 0, 20, 0, Math.PI * 2); c.fill();
        } else {
          c.translate(wv.x, wv.y + 18);
          c.scale(dirW, 1);
          var wg = c.createRadialGradient(0, -10, 2, 0, -10, 26);
          wg.addColorStop(0, 'rgba(255,240,160,0.95)');
          wg.addColorStop(0.5, 'rgba(255,110,45,0.8)');
          wg.addColorStop(1, 'rgba(255,60,20,0)');
          c.fillStyle = wg;
          c.beginPath(); c.arc(0, -10, 26, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#fff3c4';
          c.beginPath();
          c.moveTo(-14, 0); c.quadraticCurveTo(0, -34, 14, -10); c.lineTo(10, 0);
          c.closePath(); c.fill();
        }
        c.restore();
      }
    }
    /* power-up pickups */
    if (G.powerups && G.powerups.length) {
      for (var pui = 0; pui < G.powerups.length; pui++) {
        if (!G.powerups[pui].taken) Art.drawPowerup(c, G.powerups[pui], G.t);
      }
    }
    /* props */
    if (L.crumble) {
      var crMax = Math.max(0.28, 0.44 - ((L.def.world || 1) - 1) * 0.025);
      for (var cr2 = 0; cr2 < L.crumble.length; cr2++) {
        var cpl = L.crumble[cr2];
        if (cpl.gone) continue;
        var life2 = cpl.timer >= 0 ? Math.max(0, cpl.timer) / crMax : 1;
        var shk = cpl.timer >= 0 ? Math.sin(G.t * 62) * 3.0 * (1 - life2) : 0;
        Art.drawCrumblePlank(c, cpl.tx * TILE, cpl.ty * TILE, shk, life2, G.t);
      }
    }
    for (var s = 0; s < L.springs.length; s++) Art.drawSpring(c, L.springs[s], G.t, L.springs[s].anim);
    for (var cp = 0; cp < L.checkpoints.length; cp++) Art.drawCheckpoint(c, L.checkpoints[cp], G.t, L.checkpoints[cp].active);
    for (var m = 0; m < L.moving.length; m++) {
      var mv = L.moving[m];
      c.save();
      c.translate(mv.x, mv.y);
      c.fillStyle = 'rgba(0,0,0,0.25)';
      Art.roundRect(c, 2, 5, mv.w, mv.h, 5); c.fill();
      c.fillStyle = '#9c6a3c';
      Art.roundRect(c, 0, 0, mv.w, mv.h, 5); c.fill();
      c.fillStyle = '#c08a54';
      Art.roundRect(c, 2, 1, mv.w - 4, 5, 3); c.fill();
      c.fillStyle = '#6f4626';
      for (var r = 0; r < mv.w / 24; r++) c.fillRect(6 + r * 24, 6, 3, 3);
      c.restore();
    }
    Art.drawGoal(c, L.goal.x, L.goal.y, G.t, L.goal.open);
    for (var i = 0; i < L.coins.length; i++) {
      if (!L.coins[i].taken) Art.drawCoin(c, L.coins[i].x, L.coins[i].y + Math.sin(G.t * 3 + L.coins[i].ph) * 3, G.t, L.coins[i].ph);
    }
    for (var e = 0; e < L.enemies.length; e++) {
      var en = L.enemies[e];
      if (!en.alive) continue;
      /* every enemy goes through the same ink pass: dark edge, one light direction */
      Art.ink(c, en.x - 16, en.y - 40, en.w + 32, en.h + 46, (function (ee) {
        return function (ic) {
          if (ee.type === 'dog') Art.drawDog(ic, ee, G.t);
          else if (ee.type === 'thug') Art.drawThug(ic, ee, G.t);
          else if (ee.type === 'blackcat') Art.drawBlackCat(ic, ee, G.t);
          else Art.drawBird(ic, ee, G.t);
        };
      })(en));
      /* combat read: a warning before it attacks, a white flash when it is hit,
         and a spin-out when it dies */
      var ex = en.x, ey = en.y;
      if (en.state === 'alert' || en.state === 'telegraph') {
        var k2 = 1 - Math.max(0, en.timer) / 0.45;
        c.fillStyle = 'rgba(255,90,60,' + (0.5 + 0.5 * Math.sin(G.t * 22)) + ')';
        c.font = 'bold 20px Tahoma'; c.textAlign = 'center';
        c.fillText('!', ex + en.w / 2, ey - 8 - k2 * 6);
      }
      if (en.hurtT > 0) {
        c.save();
        c.globalAlpha = Math.min(1, en.hurtT * 3.6) * 0.58;
        c.fillStyle = '#fff';
        c.beginPath();
        c.ellipse(ex + en.w / 2, ey + en.h / 2, en.w * 0.5, en.h * 0.55, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      if (en.dying > 0) {
        c.save();
        c.globalAlpha = Math.max(0, en.dying / 0.45) * 0.9;
        c.strokeStyle = '#ffd166'; c.lineWidth = 3;
        c.beginPath();
        c.arc(ex + en.w / 2, ey + en.h / 2, (1 - en.dying / 0.45) * 26 + 6, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    }
    if (L.boss && L.boss.alive) {
      c.save();
      if (L.boss.hurtT > 0) c.globalAlpha = 0.6;
      Art.drawBoss(c, L.boss, G.t);
      c.restore();
    }
    /* player */
    var p = G.p;
    /* soft shadow under the player so jumps read against the background */
    var gy = null;
    var ptx = Math.floor((p.x + p.w / 2) / TILE);
    for (var sty = Math.floor((p.y + p.h) / TILE); sty < Math.min(L.h, Math.floor((p.y + p.h) / TILE) + 6); sty++) {
      var tch = L.grid[sty][ptx];
      if (tch === '#' || tch === 'X' || tch === '=') { gy = sty * TILE + 3; break; }
    }
    if (gy != null && !p.dead) {
      var dd = Math.max(0, 1 - (gy - (p.y + p.h)) / 220);
      c.save();
      c.globalAlpha = 0.22 * dd;
      c.fillStyle = '#000';
      c.beginPath();
      c.ellipse(p.x + p.w / 2, gy, p.w * 0.62 * (0.6 + 0.4 * dd), 6 * (0.6 + 0.4 * dd), 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    Art.ink(c, p.x - 34, p.y - 34, p.w + 68, p.h + 40, function (ic) {
      Art.drawCharacter(ic, G.charId, {
        x: p.x, y: p.y, w: p.w, h: p.h, facing: p.facing, phase: p.phase, run: p.run,
        air: p.air, glide: p.glide, invuln: p.invuln > 0, t: G.t, dead: p.dead, deadT: p.deadT, atk: p.atk,
        landT: p.landT, stretch: p.stretch, armed: G.armed, vy: p.vy, hurt: false, shadowY: null,
        fire: p.fire || 0, recoil: p.recoil || 0
      });
    });
    /* equipped skin aura + active power-up visuals around player */
    if (!p.dead) {
      var pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
      if (G.save.skin === 'gold') {
        c.save();
        c.strokeStyle = 'rgba(255,215,75,' + (0.45 + 0.2 * Math.sin(G.t * 6)) + ')';
        c.lineWidth = 2.4;
        c.beginPath(); c.ellipse(pcx, pcy, 24, 34, 0, 0, Math.PI * 2); c.stroke();
        c.restore();
      } else if (G.save.skin === 'ramadan') {
        c.save();
        for (var rs = 0; rs < 3; rs++) {
          var ra = G.t * 2.8 + rs * 2.094;
          c.fillStyle = rs % 2 ? '#ffe08a' : '#ff9f43';
          c.beginPath(); c.arc(pcx + Math.cos(ra) * 26, pcy + Math.sin(ra) * 30, 2.8, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      }
      if (G.buffs && G.buffs.magnet > 0) {
        c.save();
        c.strokeStyle = 'rgba(255,210,80,0.45)'; c.lineWidth = 2;
        var mr = 24 + ((G.t * 48) % 30);
        c.globalAlpha = Math.max(0, 1 - (mr - 24) / 30) * 0.6;
        c.beginPath(); c.arc(pcx, pcy, mr, 0, Math.PI * 2); c.stroke();
        c.restore();
      }
      if (G.buffs && G.buffs.shield) {
        c.save();
        var sg = c.createRadialGradient(pcx, pcy, 12, pcx, pcy, 38);
        sg.addColorStop(0, 'rgba(92,214,255,0.06)');
        sg.addColorStop(0.8, 'rgba(92,214,255,0.28)');
        sg.addColorStop(1, 'rgba(180,245,255,0.75)');
        c.fillStyle = sg;
        c.beginPath(); c.arc(pcx, pcy, 36 + Math.sin(G.t * 7) * 2, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
    /* impact rings and sparks sit under the debris */
    for (var rgi = 0; rgi < (G.rings || []).length; rgi++) {
      var rg = G.rings[rgi];
      var k3 = 1 - rg.life / rg.maxLife;
      c.globalAlpha = Math.max(0, 1 - k3) * 0.9;
      c.strokeStyle = rg.color;
      c.lineWidth = 4 * (1 - k3) + 1;
      c.beginPath(); c.arc(rg.x, rg.y, rg.r + (rg.max - rg.r) * k3, 0, Math.PI * 2); c.stroke();
    }
    for (var spi = 0; spi < (G.sparks || []).length; spi++) {
      var sk = G.sparks[spi];
      var a2 = Math.max(0, sk.life / sk.max);
      var sz = sk.size * (1.4 - a2 * 0.4);
      c.save();
      c.globalAlpha = a2;
      c.translate(sk.x, sk.y);
      c.rotate(sk.rot);
      c.fillStyle = '#fffdf2';
      c.beginPath();
      c.moveTo(0, -sz * 0.5); c.lineTo(sz * 0.14, -sz * 0.14); c.lineTo(sz * 0.5, 0);
      c.lineTo(sz * 0.14, sz * 0.14); c.lineTo(0, sz * 0.5); c.lineTo(-sz * 0.14, sz * 0.14);
      c.lineTo(-sz * 0.5, 0); c.lineTo(-sz * 0.14, -sz * 0.14);
      c.closePath(); c.fill();
      c.restore();
    }
    /* particles */
    for (var pi = 0; pi < G.particles.length; pi++) {
      var pt = G.particles[pi];
      c.globalAlpha = Math.max(0, pt.life / pt.max);
      c.fillStyle = pt.color;
      if (pt.rot != null) {
        c.save();
        c.translate(pt.x, pt.y);
        c.rotate(pt.rot + (pt.spin || 0) * (1 - pt.life / pt.max));
        c.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.7);
        c.restore();
      } else {
        c.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
    }
    c.globalAlpha = 1;
    /* floating texts */
    for (var fi = 0; fi < G.floats.length; fi++) {
      var f = G.floats[fi];
      c.globalAlpha = Math.max(0, f.life / f.max);
      txt(c, f.text, f.x, f.y, 20, f.color);
    }
    c.globalAlpha = 1;
    c.restore();
    /* wires and a lamp in front of the camera: the street now has depth */
    Art.drawForeground(c, L.theme, cam.x, cam.y, G.t, VW, VH);
    /* level intro banner */
    if (L.time < 2.2) {
      var a = L.time < 1.7 ? 1 : Math.max(0, 1 - (L.time - 1.7) / 0.5);
      c.save();
      c.globalAlpha = a;
      var bw2 = 420, bh2 = 92, bx2 = VW / 2 - bw2 / 2, by2 = VH * 0.42 - bh2 / 2 + (1 - Math.min(1, L.time * 3)) * -20;
      panel(c, bx2, by2, bw2, bh2, 18, 'rgba(6,26,22,0.82)', 'rgba(245,201,69,0.55)');
      txt(c, (L.def.worldName || '') + ' · المرحلة ' + ar((G.level % 10) + 1), VW / 2, by2 + 28, 18, '#f5c945');
      txt(c, L.name, VW / 2, by2 + 62, 28, '#eafff6');
      c.restore();
    }
    /* first-time friendly tip banner at bottom-center */
    if (G.tip && G.tipT > 0) {
      c.save();
      c.globalAlpha = Math.min(1, G.tipT / 0.4);
      var tw = 460, th = 42, tx = VW / 2 - tw / 2, ty = VH - 62;
      panel(c, tx, ty, tw, th, 14, 'rgba(6,28,24,0.88)', 'rgba(245,201,69,0.65)');
      txt(c, G.tip, VW / 2, ty + 21, 15, '#ffe9a8');
      c.restore();
    }
    drawHUD(c);
    drawTouchControls(c);
  }

  function drawHUD(c) {
    var L = G.L, p = G.p;
    /* top bar */
    if (!hudGrad) {
      hudGrad = c.createLinearGradient(0, 0, 0, 70);
      hudGrad.addColorStop(0, 'rgba(4,20,18,0.62)');
      hudGrad.addColorStop(1, 'rgba(4,20,18,0)');
    }
    c.fillStyle = hudGrad; c.fillRect(0, 0, VW, 70);

    /* hearts, right side (rtl) — includes shop heart upgrades */
    var ch = H.CHARS[G.charId];
    var maxHearts = ch.hearts + ((G.save.up && G.save.up.heart) || 0);
    for (var i = 0; i < maxHearts; i++) {
      drawHeart(c, VW - 34 - i * 30, 34, 26, i < p.hearts);
    }
    /* coins, left */
    Art.drawCoin(c, 34, 34, G.t, 0);
    c.direction = 'ltr';
    txt(c, ar(G.coins) + '/' + ar(G.totalCoins), 54, 35, 21, '#ffe9a8', 'left');
    c.direction = 'rtl';
    /* combo badge */
    if ((G.combo || 0) >= 2 && (G.comboT || 0) > 0) {
      var cScale = 1 + Math.sin(G.t * 14) * 0.05;
      c.save();
      c.translate(82, 74);
      c.scale(cScale, cScale);
      panel(c, -48, -14, 96, 28, 12, 'rgba(60,36,8,0.86)', '#f5c945');
      txt(c, '×' + ar(G.combo) + ' كومبو', 0, 1, 15, '#ffe9a8');
      c.restore();
    }
    /* level name, with the world it belongs to + progress bar */
    var wName = L.def.worldName || '';
    txt(c, L.name, VW / 2, 24, 21, '#eafff6');
    if (G.endless) {
      txt(c, 'المسافة: ' + ar(G.endlessDist || 0) + ' م · الأفضل: ' + ar(Math.max(G.endlessDist || 0, G.save.endlessBest || 0)) + ' م', VW / 2, 48, 15, '#ffd166');
    } else {
      txt(c, wName + ' · ' + ar((G.level % 10) + 1), VW / 2, 44, 13, 'rgba(255,255,255,0.65)', 'center', 'normal');
      /* thin progress bar toward the goal door */
      if (!L.def.bossLevel) {
        var pbW = 160, pbX = VW / 2 - pbW / 2, pbY = 58;
        var prog = Math.max(0, Math.min(1, (p.x - L.spawn.x) / Math.max(1, L.goal.x - L.spawn.x)));
        c.fillStyle = 'rgba(0,0,0,0.42)';
        Art.roundRect(c, pbX, pbY, pbW, 6, 3); c.fill();
        var pg = c.createLinearGradient(pbX, 0, pbX + pbW, 0);
        pg.addColorStop(0, '#ffd166'); pg.addColorStop(1, '#8bd450');
        c.fillStyle = pg;
        Art.roundRect(c, pbX, pbY, Math.max(6, pbW * prog), 6, 3); c.fill();
        c.fillStyle = '#fff8dc';
        c.beginPath(); c.arc(pbX + pbW * prog, pbY + 3, 4.2, 0, Math.PI * 2); c.fill();
      }
    }
    /* compact armed pistol + ammo pill under coins, plus active power-up pills */
    var pillY = 56;
    if (G.armed) {
      c.save();
      panel(c, 18, pillY, 74, 24, 10, 'rgba(6,24,20,0.72)', (G.ammo || 0) > 0 ? 'rgba(245,201,69,0.55)' : 'rgba(224,72,58,0.55)');
      Art.drawPistol(c, 28, pillY + 13, 0.56, 0, 0);
      c.direction = 'ltr';
      txt(c, ar(G.ammo || 0), 74, pillY + 12, 14, (G.ammo || 0) > 0 ? '#ffe9a8' : '#ff8a7a', 'center');
      c.restore();
      pillY += 30;
    }
    if (G.buffs) {
      if (G.buffs.shield) {
        panel(c, 18, pillY, 78, 22, 9, 'rgba(8,36,48,0.82)', '#5cd6ff');
        txt(c, 'درع ✓', 57, pillY + 11, 13, '#7ce3ff');
        pillY += 26;
      }
      if (G.buffs.magnet > 0) {
        panel(c, 18, pillY, 90, 22, 9, 'rgba(48,34,8,0.82)', '#ffd166');
        txt(c, 'مغناطيس ' + ar(Math.ceil(G.buffs.magnet)), 63, pillY + 11, 12, '#ffe9a8');
        pillY += 26;
      }
      if (G.buffs.tea > 0) {
        panel(c, 18, pillY, 82, 22, 9, 'rgba(18,46,20,0.82)', '#8bd450');
        txt(c, 'شاي ' + ar(Math.ceil(G.buffs.tea)), 59, pillY + 11, 12, '#b8f28a');
      }
    }
    /* pause lives where the player put it, drawn with the other controls */
    /* the top strip is for the score and lives only; the controls are thumb buttons */

    if (L.boss && L.boss.alive) {
      var bw = 320, bx = VW / 2 - bw / 2, by = 112;
      c.fillStyle = 'rgba(0,0,0,0.5)';
      Art.roundRect(c, bx - 3, by - 3, bw + 6, 22, 11); c.fill();
      c.fillStyle = '#3a1010';
      Art.roundRect(c, bx, by, bw, 16, 8); c.fill();
      var frac = Math.max(0, L.boss.hp / L.boss.maxHp);
      var hg = c.createLinearGradient(bx, 0, bx + bw, 0);
      if (L.boss.raged) { hg.addColorStop(0, '#ff4d2e'); hg.addColorStop(1, '#ffcf40'); }
      else { hg.addColorStop(0, '#ff8a5a'); hg.addColorStop(1, '#e0281a'); }
      c.fillStyle = hg;
      Art.roundRect(c, bx + (bw * (1 - frac)), by, bw * frac, 16, 8); c.fill();
      txt(c, ((L.boss && L.boss.name) || 'الزعيم') + (L.boss.raged ? ' 🔥' : ''), VW / 2, by - 14, 17, L.boss.raged ? '#ffd166' : '#ffd0c0');
    }
  }

  /* ---------------- touch controls ---------------- */
  /* the whole half-screen is the hit area; these are the visual anchors */
  function padDisc(c, x, y, r, active) {
    c.save();
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = active ? 'rgba(245,201,69,0.30)' : 'rgba(6,26,22,0.22)';
    c.fill();
    c.lineWidth = active ? 4 : 2.5;
    c.strokeStyle = active ? 'rgba(255,226,140,0.85)' : 'rgba(255,255,255,0.22)';
    c.stroke();
    if (active) {
      c.beginPath(); c.arc(x, y, r * 0.72, 0, Math.PI * 2);
      c.fillStyle = 'rgba(255,235,160,0.22)';
      c.fill();
    }
    c.restore();
  }

  function ctlPx(key) {
    var c = (G.save.ctl && G.save.ctl[key]) || { x: 0.5, y: 0.5, r: 0.08 };
    return { x: c.x * VW, y: c.y * VH, r: c.r * VH };
  }

  /* every control is a disc the player can move and size from the settings screen */
  function drawControls(c, editing) {
    var keys = ['left', 'right', 'jump', 'strike', 'throw', 'pause'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var p2 = ctlPx(k);
      var on = (k === 'left' && input.left) || (k === 'right' && input.right) ||
               (k === 'jump' && input.jump) || (k === 'strike' && input.attack) ||
               (k === 'throw' && input.thr);
      var sel = editing && G.ctlSel === k;
      c.save();
      c.globalAlpha = editing ? 0.95 : 0.88;
      c.beginPath();
      c.arc(p2.x, p2.y, p2.r, 0, Math.PI * 2);
      c.fillStyle = on ? 'rgba(255,244,214,0.34)' : (sel ? 'rgba(245,201,69,0.24)' : 'rgba(8,26,24,0.36)');
      c.fill();
      c.lineWidth = sel ? 3.2 : 2.2;
      c.strokeStyle = sel ? '#f5c945' : (on ? 'rgba(255,244,214,0.95)' : (k === 'strike' && G.armed && (G.ammo || 0) > 0 ? 'rgba(245,201,69,0.85)' : 'rgba(255,255,255,0.5)'));
      c.stroke();
      /* the icon */
      var r = p2.r, x = p2.x, y = p2.y;
      c.fillStyle = on ? '#fff6d8' : 'rgba(255,255,255,0.85)';
      if (k === 'left' || k === 'right') {
        var sgn = k === 'left' ? -1 : 1;
        c.beginPath();
        c.moveTo(x + sgn * r * 0.36, y);
        c.lineTo(x - sgn * r * 0.22, y - r * 0.34);
        c.lineTo(x - sgn * r * 0.22, y + r * 0.34);
        c.closePath(); c.fill();
      } else if (k === 'jump') {
        c.beginPath();
        c.moveTo(x, y - r * 0.46); c.lineTo(x + r * 0.34, y - r * 0.02);
        c.lineTo(x + r * 0.13, y - r * 0.02); c.lineTo(x + r * 0.13, y + r * 0.4);
        c.lineTo(x - r * 0.13, y + r * 0.4); c.lineTo(x - r * 0.13, y - r * 0.02);
        c.lineTo(x - r * 0.34, y - r * 0.02);
        c.closePath(); c.fill();
      } else if (k === 'strike') {
        if (G.armed && (G.ammo || 0) > 0 && !editing) {
          c.save();
          c.translate(x - r * 0.25, y - r * 0.04);
          var gs = r * 0.026;
          Art.drawPistol(c, 0, 0, gs, 0, 0);
          c.restore();
          c.fillStyle = '#ffe9a8';
          c.font = 'bold ' + Math.round(r * 0.42) + 'px Tahoma';
          c.textAlign = 'center';
          c.fillText(String(G.ammo || 0), x + r * 0.46, y - r * 0.42);
        } else {
          /* crisp fist / punch icon */
          c.strokeStyle = on ? '#fff6d8' : 'rgba(255,255,255,0.85)';
          c.lineWidth = Math.max(2.5, r * 0.12);
          c.lineCap = 'round';
          Art.roundRect(c, x - r * 0.32, y - r * 0.24, r * 0.64, r * 0.48, r * 0.14);
          c.fillStyle = on ? '#fff6d8' : 'rgba(255,255,255,0.82)';
          c.fill();
          c.strokeStyle = 'rgba(12,30,26,0.5)';
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(x - r * 0.12, y - r * 0.22); c.lineTo(x - r * 0.12, y + r * 0.02);
          c.moveTo(x + r * 0.12, y - r * 0.22); c.lineTo(x + r * 0.12, y + r * 0.02);
          c.stroke();
        }
      } else if (k === 'throw') {
        /* crisp Egyptian red brick icon */
        c.save();
        c.translate(x, y);
        c.rotate(-0.22);
        c.fillStyle = on ? '#ff8b6a' : '#d46a4a';
        Art.roundRect(c, -r * 0.38, -r * 0.22, r * 0.76, r * 0.44, r * 0.09); c.fill();
        c.strokeStyle = 'rgba(255,240,210,0.75)'; c.lineWidth = 1.6; c.stroke();
        c.restore();
      } else if (k === 'pause') {
        c.fillRect(x - r * 0.3, y - r * 0.34, r * 0.22, r * 0.68);
        c.fillRect(x + r * 0.08, y - r * 0.34, r * 0.22, r * 0.68);
      }
      c.restore();
    }
  }

  function drawTouchControls(c) {
    if (G.screen !== 'play' || G.paused) return;
    drawControls(c, false);
  }

  /* ---------------- controls settings ---------------- */
  function drawControlsScreen(c) {
    Art.drawSky(c, 'night', G.t * 0.25, VW, VH);
    dim(c, 0.72);
    if (!G.ctlSel) G.ctlSel = 'strike';
    txt(c, 'أماكن وأحجام الأزرار', VW / 2, 34, 24, '#f5c945');
    txt(c, 'المحدد: ' + ({ left: 'شمال', right: 'يمين', jump: 'نطة', strike: 'اضرب', throw: 'ارمي', pause: 'وقف' }[G.ctlSel || 'strike'] || '') + ' — اسحب أي زرار لمكانه', VW / 2, 60, 14, '#bfe6d8');
    /* the controls themselves, drawn live so he drags the real thing */
    drawControls(c, true);
    var sel = G.ctlSel || 'strike';
    var cur = ctlPx(sel);
    drawButton(c, 'ctlsmall', VW / 2 - 140, 76, 54, 40, '−', {
      size: 24,
      action: function () {
        var cc = G.save.ctl[sel];
        cc.r = Math.max(0.035, +(cc.r - 0.01).toFixed(3));
        H.saveGame(); Sfx.click();
      }
    });
    drawButton(c, 'ctlbig', VW / 2 - 78, 76, 54, 40, '+', {
      size: 24,
      action: function () {
        var cc = G.save.ctl[sel];
        cc.r = Math.min(0.16, +(cc.r + 0.01).toFixed(3));
        H.saveGame(); Sfx.click();
      }
    });
    drawButton(c, 'ctlreset', VW / 2 - 14, 76, 150, 40, 'رجّع الأصلي', {
      size: 15,
      action: function () {
        G.save.ctl = {
          left: { x: 0.075, y: 0.74, r: 0.075 }, right: { x: 0.185, y: 0.74, r: 0.075 },
          jump: { x: 0.905, y: 0.74, r: 0.105 }, strike: { x: 0.775, y: 0.80, r: 0.085 },
          throw: { x: 0.79, y: 0.55, r: 0.07 }, pause: { x: 0.955, y: 0.19, r: 0.042 }
        };
        H.saveGame(); Sfx.click();
      }
    });
    drawButton(c, 'ctlback', 20, 76, 110, 40, 'رجوع', { action: function () { Sfx.click(); H.saveGame(); H.setScreen('map'); } });
    var mOn = Sfx.isMusicOn(), sOn = Sfx.isEnabled();
    drawButton(c, 'ctlmusic', VW / 2 - 210, 124, 200, 40, mOn ? 'الموسيقى: مفتوحة' : 'الموسيقى: مقفولة', {
      size: 16, gold: mOn,
      action: function () {
        var v = Sfx.toggleMusic();
        G.save.music = v; H.saveGame();
        if (v) Sfx.startMusic('title'); else Sfx.stopMusic();
        Sfx.click();
      }
    });
    drawButton(c, 'ctlsfx', VW / 2 + 10, 124, 200, 40, sOn ? 'الصوت: مفتوح' : 'الصوت: مقفول', {
      size: 16, gold: sOn,
      action: function () {
        var v = Sfx.toggle();
        G.save.sound = v; H.saveGame(); Sfx.click();
      }
    });
    var mvPct = Math.round((Sfx.getMusicVol ? Sfx.getMusicVol() : 1) * 100);
    var svPct = Math.round((Sfx.getSfxVol ? Sfx.getSfxVol() : 1) * 100);
    drawButton(c, 'mvol-', VW / 2 - 210, 172, 42, 34, '−', { size: 20, action: function () { var v = Math.max(0, +((Sfx.getMusicVol() - 0.2).toFixed(1))); Sfx.setMusicVol(v); G.save.musicVol = v; H.saveGame(); Sfx.click(); } });
    txt(c, 'موسيقى ' + ar(mvPct) + '%', VW / 2 - 110, 189, 14, '#ffe9a8');
    drawButton(c, 'mvol+', VW / 2 - 52, 172, 42, 34, '+', { size: 20, action: function () { var v = Math.min(1, +((Sfx.getMusicVol() + 0.2).toFixed(1))); Sfx.setMusicVol(v); G.save.musicVol = v; H.saveGame(); Sfx.click(); } });
    drawButton(c, 'svol-', VW / 2 + 10, 172, 42, 34, '−', { size: 20, action: function () { var v = Math.max(0, +((Sfx.getSfxVol() - 0.2).toFixed(1))); Sfx.setSfxVol(v); G.save.sfxVol = v; H.saveGame(); Sfx.click(); } });
    txt(c, 'مؤثرات ' + ar(svPct) + '%', VW / 2 + 110, 189, 14, '#ffe9a8');
    drawButton(c, 'svol+', VW / 2 + 168, 172, 42, 34, '+', { size: 20, action: function () { var v = Math.min(1, +((Sfx.getSfxVol() + 0.2).toFixed(1))); Sfx.setSfxVol(v); G.save.sfxVol = v; H.saveGame(); Sfx.click(); } });
  }

  /* ---------------- overlays ---------------- */
  function dim(c, a) { c.fillStyle = 'rgba(3,12,10,' + (a || 0.62) + ')'; c.fillRect(0, 0, VW, VH); }

  function applyPads() {
    document.body.classList.toggle('swap-pads', !!G.save.swapPads);
  }

  function drawPaused(c) {
    dim(c, 0.6);
    var w = 440, h = 452, x = VW / 2 - w / 2, y = VH / 2 - h / 2;
    panel(c, x, y, w, h, 22, 'rgba(9,34,29,0.95)', 'rgba(245,201,69,0.5)');
    txt(c, 'وقفة', VW / 2, y + 42, 32, '#f5c945');
    drawButton(c, 'resume', x + 60, y + 76, w - 120, 54, 'كمّل', { gold: true, action: function () { G.paused = false; Sfx.click(); Sfx.startMusic(H.musicFor()); } });
    drawButton(c, 'restart', x + 60, y + 142, w - 120, 50, 'من الأول', { action: function () { Sfx.click(); H.startLevel(G.level); } });
    drawButton(c, 'tomap', x + 60, y + 204, w - 120, 50, 'الخريطة', { action: function () { Sfx.click(); H.setScreen('map'); } });
    var snd = Sfx.isEnabled(), mus = Sfx.isMusicOn();
    drawButton(c, 'sound', x + 60, y + 266, (w - 136) / 2, 48, snd ? 'الصوت: مفتوح' : 'الصوت: مقفول', { size: 16, action: function () { Sfx.toggle(); G.save.sound = Sfx.isEnabled(); H.saveGame(); Sfx.click(); } });
    drawButton(c, 'music', x + 60 + (w - 136) / 2 + 16, y + 266, (w - 136) / 2, 48, mus ? 'الموسيقى: مفتوحة' : 'الموسيقى: مقفولة', {
      size: 16, action: function () {
        var v = Sfx.toggleMusic();
        G.save.music = v; H.saveGame();
        if (v) Sfx.startMusic(H.musicFor()); else Sfx.stopMusic();
        Sfx.click();
      }
    });
    drawButton(c, 'swap', x + 60, y + 326, w - 120, 48, G.save.swapPads ? 'الأزرار: معكوسة' : 'الأزرار: عادية', {
      size: 20, action: function () {
        G.save.swapPads = !G.save.swapPads; H.saveGame(); applyPads(); Sfx.click();
      }
    });
    txt(c, 'لو الحركة لسه بالعكس، دوس «الأزرار»', VW / 2, y + 400, 14, 'rgba(255,255,255,0.55)', 'center', 'normal');
  }

  function drawWin(c) {
    dim(c, 0.55);
    var w = 460, h = 426, x = VW / 2 - w / 2, y = VH / 2 - h / 2;
    panel(c, x, y, w, h, 24, 'rgba(9,34,29,0.96)', 'rgba(245,201,69,0.65)');
    txt(c, 'المرحلة خلصت!', VW / 2, y + 46, 34, '#f5c945');
    for (var i = 0; i < 3; i++) {
      var filled = i < G.stars;
      var sc = filled ? 1 + Math.sin(G.winT * 4 + i) * 0.06 : 1;
      drawStar(c, VW / 2 + (i - 1) * 60, y + 106, 26 * sc, filled);
    }
    txt(c, 'العملات: ' + ar(G.coins) + ' من ' + ar(G.totalCoins), VW / 2, y + 150, 20, '#eafff6');
    var tStr = (G.winTime != null ? G.winTime : G.L.time.toFixed(1));
    txt(c, 'الوقت: ' + tStr + ' ث' + (G.isNewBest ? '  ★ رقم قياسي!' : ''), VW / 2, y + 178, 16, G.isNewBest ? '#8bd450' : '#bfe6d8');
    var last = G.level >= window.LEVELS.length - 1;
    var nextLvl = last ? null : window.LEVELS[G.level + 1];
    var crosses = nextLvl && nextLvl.world && nextLvl.world !== (window.LEVELS[G.level].world || 1);
    if (!last) {
      var label = crosses ? ('العالم الجديد: ' + nextLvl.worldName) : 'المرحلة اللي بعدها';
      drawButton(c, 'next', x + 60, y + 204, w - 120, 58, label, { gold: true, size: crosses ? 22 : 26, action: function () { Sfx.click(); H.startLevel(G.level + 1); } });
    } else {
      drawButton(c, 'next', x + 60, y + 204, w - 120, 58, 'خلصت اللعبة كلها!', { gold: true, disabled: true });
    }
    drawButton(c, 'winshop', x + 60, y + 276, (w - 132) / 2, 50, 'المتجر', { gold: (G.save.coins || 0) >= 25, size: 18, action: function () { Sfx.click(); H.setScreen('shop'); } });
    drawButton(c, 'winmap', x + 60 + (w - 132) / 2 + 12, y + 276, (w - 132) / 2, 50, 'الخريطة', { size: 18, action: function () { Sfx.click(); H.setScreen('map'); } });
    drawButton(c, 'winagain', x + 60, y + 340, w - 120, 46, 'المرحلة تاني', { size: 20, action: function () { Sfx.click(); H.startLevel(G.level); } });
  }

  function drawOver(c) {
    c.save();
    c.globalAlpha = Math.min(1, Math.max(0, (G.overT || 0) / 0.35));
    dim(c, 0.68);
    var w = 440, h = 344, x = VW / 2 - w / 2, y = VH / 2 - h / 2;
    panel(c, x, y, w, h, 24, 'rgba(40,10,10,0.95)', 'rgba(224,72,58,0.6)');
    if (G.endless) {
      txt(c, 'انتهى التحدي!', VW / 2, y + 48, 32, '#ffd166');
      txt(c, 'وصلت: ' + ar(G.endlessDist || 0) + ' متر · الأفضل: ' + ar(G.save.endlessBest || 0) + ' متر', VW / 2, y + 92, 18, '#ffe9c0');
      drawButton(c, 'endagain', x + 56, y + 132, w - 112, 56, 'العب تاني', { gold: true, size: 24, action: function () { Sfx.click(); H.startEndless(); } });
      drawButton(c, 'overhome', x + 56, y + 206, w - 112, 50, 'الرئيسية', { action: function () { Sfx.click(); H.setScreen('title'); } });
      c.restore();
      return;
    }
    txt(c, 'خلصت القلوب!', VW / 2, y + 46, 32, '#ff8a7a');
    var hasCp = false;
    G.L.checkpoints.forEach(function (cp) { if (cp.active) hasCp = true; });
    txt(c, hasCp ? 'تقدر تكمّل من آخر نقطة حفظ' : 'تقدر تبدأ المرحلة تاني', VW / 2, y + 84, 19, '#ffd6cf', 'center', 'normal');
    drawButton(c, 'cont', x + 56, y + 112, w - 112, 56, hasCp ? 'كمّل من نقطة الحفظ' : 'جرّب تاني', { gold: true, size: 24, action: function () { Sfx.click(); H.continueLevel(); } });
    if (hasCp) {
      drawButton(c, 'retry', x + 56, y + 182, w - 112, 50, 'من الأول', { action: function () { Sfx.click(); H.startLevel(G.level); } });
    }
    drawButton(c, 'overmap', x + 56, hasCp ? y + 244 : y + 182, w - 112, 48, 'الخريطة', { action: function () { Sfx.click(); H.setScreen('map'); } });
    c.restore();
  }

  /* ---------------- title ---------------- */
  function drawTitle(c) {
    if (!Art.drawBgImage(c, 'bg_title', VW, VH, 1)) {
      Art.drawSky(c, 'sunset', G.t * 0.4, VW, VH);
      Art.drawParallax(c, 'sunset', G.t * 14, 0, VW, VH);
    } else {
      /* subtle warm gradient vignette so the logo & buttons pop crisply */
      var tg = c.createLinearGradient(0, 0, 0, VH);
      tg.addColorStop(0, 'rgba(18,8,24,0.34)');
      tg.addColorStop(0.55, 'rgba(12,6,18,0.22)');
      tg.addColorStop(1, 'rgba(10,6,14,0.62)');
      c.fillStyle = tg; c.fillRect(0, 0, VW, VH);
    }
    /* ground silhouette */
    c.fillStyle = '#2a1a22';
    c.beginPath();
    c.moveTo(0, VH - 70);
    for (var x = 0; x <= VW; x += 40) {
      c.lineTo(x, VH - 70 - (Math.sin(x * 0.02) * 10 + (x % 120 === 0 ? 14 : 0)));
    }
    c.lineTo(VW, VH); c.lineTo(0, VH); c.closePath(); c.fill();

    /* floating golden dust motes for atmosphere */
    c.save();
    for (var dm = 0; dm < 18; dm++) {
      var dx = (dm * 73 + G.t * (12 + (dm % 5) * 4)) % (VW + 40) - 20;
      var dy = (dm * 41 + Math.sin(G.t * 0.9 + dm) * 26) % (VH - 120) + 40;
      var da = 0.25 + 0.35 * Math.sin(G.t * 2.2 + dm * 1.3);
      c.globalAlpha = da;
      c.fillStyle = dm % 3 === 0 ? '#fff6cc' : '#f5c945';
      c.beginPath(); c.arc(dx, dy, 1.4 + (dm % 3) * 0.7, 0, Math.PI * 2); c.fill();
    }
    c.restore();

    /* top-left coin badge on title */
    panel(c, 22, 20, 118, 38, 16, 'rgba(8,28,24,0.72)', 'rgba(245,201,69,0.45)');
    Art.drawCoin(c, 44, 39, G.t, 0);
    c.direction = 'ltr';
    txt(c, ar(G.save.coins || 0), 66, 40, 18, '#ffe9a8', 'left');
    c.direction = 'rtl';

    /* logo */
    c.save();
    c.translate(VW / 2, 150 + Math.sin(G.t * 1.6) * 5);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
    c.font = 'bold 120px ' + FONT;
    c.fillStyle = 'rgba(0,0,0,0.4)';
    c.fillText('حارة', 5, 8);
    var lg = c.createLinearGradient(0, -60, 0, 60);
    lg.addColorStop(0, '#fff3c0'); lg.addColorStop(0.45, '#f5c945'); lg.addColorStop(1, '#c98a1a');
    c.fillStyle = lg;
    c.fillText('حارة', 0, 0);
    c.strokeStyle = 'rgba(80,40,10,0.55)'; c.lineWidth = 3; c.strokeText('حارة', 0, 0);
    c.restore();
    txt(c, 'مغامرة على أسطح القاهرة', VW / 2, 232, 26, '#ffe9c0');

    /* characters on the roof */
    var bob = Math.sin(G.t * 3) * 2;
    var feetY = VH - 92;
    Art.drawCharacter(c, 'hasan', { x: VW - 300, y: feetY - 46 + bob, w: 26, h: 46, facing: -1, phase: G.t * 7, run: 0.35, air: false, t: G.t });
    Art.drawCharacter(c, 'noor', { x: VW - 200, y: feetY - 50 - bob, w: 26, h: 46, facing: -1, phase: G.t * 6, run: 0.2, air: false, t: G.t });
    Art.drawCharacter(c, 'cat', { x: VW - 110, y: feetY - 44 + bob, w: 26, h: 46, facing: -1, phase: G.t * 9, run: 0.7, air: false, t: G.t });

    var unlocked = G.save.unlocked || 1;
    var next = Math.min(unlocked - 1, window.LEVELS.length - 1);
    /* gentle pulsing halo behind the primary Play CTA */
    c.save();
    var pulseR = 178 + Math.sin(G.t * 3.2) * 8;
    c.globalAlpha = 0.18 + Math.sin(G.t * 3.2) * 0.08;
    c.fillStyle = '#f5c945';
    Art.roundRect(c, VW / 2 - pulseR, 280, pulseR * 2, 78, 39); c.fill();
    c.restore();
    drawButton(c, 'play', VW / 2 - 170, 286, 340, 66, 'ابدأ اللعب', { gold: true, size: 32, action: function () { Sfx.click(); H.startLevel(next); } });
    drawButton(c, 'mapbtn', VW / 2 - 220, 364, 140, 50, 'المراحل', { size: 22, action: function () { Sfx.click(); H.setScreen('map'); } });
    drawButton(c, 'endlessbtn', VW / 2 - 70, 364, 140, 50, 'بلا نهاية', { size: 20, action: function () { Sfx.click(); H.startEndless(); } });
    drawButton(c, 'charsbtn', VW / 2 + 80, 364, 140, 50, 'الشخصيات', { size: 22, action: function () { Sfx.click(); H.setScreen('chars'); } });
    var sndOn = Sfx.isEnabled();
    drawButton(c, 'snd', VW - 76, 20, 56, 44, sndOn ? '🔊' : '🔇', { size: 22, action: function () { Sfx.toggle(); G.save.sound = Sfx.isEnabled(); H.saveGame(); } });
    txt(c, ar((window.WORLDS || []).length || 6) + ' عوالم · ' + ar(window.LEVELS.length) + ' مرحلة', VW / 2, VH - 26, 18, 'rgba(255,240,210,0.75)');
  }

  /* ---------------- character select ---------------- */
  function drawChars(c) {
    Art.drawSky(c, 'night', G.t * 0.3, VW, VH);
    Art.drawParallax(c, 'night', G.t * 8, 0, VW, VH);
    dim(c, 0.35);
    txt(c, 'اختار شخصيتك', VW / 2, 56, 34, '#f5c945');
    var ids = H.CHAR_ORDER;
    var cw = 250, gap = 26, totalW = ids.length * cw + (ids.length - 1) * gap;
    var x0 = VW / 2 - totalW / 2;
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], ch = H.CHARS[id];
      var x = x0 + i * (cw + gap), y = 108;
      var sel = G.charId === id;
      c.save();
      if (sel) {
        c.shadowColor = 'rgba(245,201,69,0.75)'; c.shadowBlur = 26;
      }
      panel(c, x, y, cw, 344, 20, sel ? 'rgba(16,60,52,0.96)' : 'rgba(8,24,22,0.85)', sel ? '#f5c945' : 'rgba(255,255,255,0.16)');
      c.restore();
      /* character preview */
      var bob = Math.sin(G.t * 3 + i) * 2;
      Art.drawCharacter(c, id, {
        x: x + cw / 2 - 17, y: y + 64 + bob, w: 34, h: 88, facing: 1,
        phase: G.t * (4 + i), run: sel ? 0.85 : 0.3, air: false, t: G.t
      });
      txt(c, ch.name, x + cw / 2, y + 172, 30, '#ffe9a8');
      txt(c, ch.tag, x + cw / 2, y + 202, 17, '#bfe6d8');
      txt(c, ch.desc, x + cw / 2, y + 232, 15, 'rgba(255,255,255,0.78)', 'center', 'normal');
      /* stat bars */
      var stats = [
        ['سرعة', ch.speed / 420],
        ['نطة', ch.jump / 960],
        ['قلب', ch.hearts / 3]
      ];
      for (var s = 0; s < stats.length; s++) {
        var sy = y + 262 + s * 22;
        txt(c, stats[s][0], x + cw - 20, sy, 13, '#bfe6d8', 'right', 'normal');
        c.fillStyle = 'rgba(255,255,255,0.15)';
        Art.roundRect(c, x + 20, sy - 5, cw - 100, 10, 5); c.fill();
        c.fillStyle = '#f5c945';
        Art.roundRect(c, x + 20, sy - 5, (cw - 100) * Math.min(1, stats[s][1]), 10, 5); c.fill();
      }
      if (sel) {
        c.fillStyle = '#f5c945';
        c.beginPath(); c.arc(x + cw - 26, y + 26, 13, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#0d2b26'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(x + cw - 32, y + 26); c.lineTo(x + cw - 27, y + 31); c.lineTo(x + cw - 19, y + 20); c.stroke();
      }
      addBtn('char-' + id, x, y, cw, 344, (function (cid) {
        return function () { G.charId = cid; G.save.char = cid; H.saveGame(); Sfx.select(); };
      })(id));
    }
    drawButton(c, 'charsback', 40, VH - 78, 170, 52, 'رجوع', { action: function () { Sfx.click(); H.setScreen('title'); } });
    drawButton(c, 'charsgo', VW - 250, VH - 78, 210, 52, 'يلا نلعب', { gold: true, action: function () { Sfx.click(); H.startLevel(Math.min(G.save.unlocked - 1, window.LEVELS.length - 1)); } });
  }

  /* ---------------- shop ---------------- */
  var UPGRADES = [
    { key: 'heart', name: 'قلب زيادة', max: 3, base: 30, step: 30, note: 'قلب زيادة في كل مرحلة' },
    { key: 'swing', name: 'ضربة أسرع', max: 2, base: 25, step: 25, note: 'الضربة ترجع أسرع' },
    { key: 'jump', name: 'نطة زيادة', max: 1, base: 60, step: 0, note: 'نطة إضافية في الهوا' },
    { key: 'power', name: 'سلاح أقوى', max: 2, base: 35, step: 35, note: 'الضربة تأذي أكتر' }
  ];
  function upLevel(k) { return (G.save.up && G.save.up[k]) || 0; }
  function upPrice(u) { return u.base + u.step * upLevel(u.key); }

  function drawShop(c) {
    Art.drawSky(c, 'sunset', G.t * 0.3, VW, VH);
    dim(c, 0.74);
    txt(c, 'المتجر', VW / 2, 44, 30, '#f5c945');
    txt(c, 'عملاتك: ' + (G.save.coins || 0), VW / 2, 74, 17, '#eafff6');
    var bw = 300, bh = 108, gx = 20, gy = 16;
    var startX = VW / 2 - (bw + gx) / 2, startY = 96;
    for (var i = 0; i < UPGRADES.length; i++) {
      var u = UPGRADES[i];
      var col = i % 2, row = Math.floor(i / 2);
      var x = startX + col * (bw + gx), y = startY + row * (bh + gy);
      var lvl2 = upLevel(u.key), maxed = lvl2 >= u.max;
      var price = upPrice(u);
      panel(c, x, y, bw, bh, 14, maxed ? 'rgba(20,40,34,0.9)' : 'rgba(12,52,46,0.95)', maxed ? 'rgba(140,200,160,0.4)' : 'rgba(245,201,69,0.5)');
      txt(c, u.name, x + bw / 2, y + 26, 19, '#ffe9a8');
      txt(c, u.note, x + bw / 2, y + 48, 13, '#bfe6d8');
      txt(c, 'المستوى \u200E' + lvl2 + ' / ' + u.max, x + bw / 2, y + 68, 13, '#9fd6c4');
      if (maxed) {
        txt(c, 'خلص', x + bw / 2, y + 88, 15, '#8bd450');
      } else {
        var afford = (G.save.coins || 0) >= price;
        drawButton(c, 'buy-' + u.key, x + bw / 2 - 70, y + 74, 140, 28, price + ' عملة', {
          size: 14, gold: afford,
          action: (function (uu, pp) {
            return function () {
              if ((G.save.coins || 0) < pp || upLevel(uu.key) >= uu.max) { Sfx.hurt(); return; }
              G.save.coins -= pp;
              G.save.up[uu.key] = upLevel(uu.key) + 1;
              H.saveGame(); Sfx.coin();
            };
          })(u, price)
        });
      }
    }
    /* Skins row below upgrades */
    var SKINS = [
      { id: 'classic', name: 'الزي الأصلي', price: 0, note: 'الكلاسيكي' },
      { id: 'gold', name: 'الهالة الذهبية', price: 80, note: 'لمعة ذهبية' },
      { id: 'ramadan', name: 'زي الفانوس', price: 120, note: 'نجوم رمضان' }
    ];
    txt(c, 'المظاهر الخاصة', VW / 2, 344, 18, '#f5c945');
    var sw = 194, sgx = 16, sx0 = VW / 2 - (3 * sw + 2 * sgx) / 2, sy = 362;
    for (var si = 0; si < SKINS.length; si++) {
      var sk = SKINS[si];
      var sx = sx0 + si * (sw + sgx);
      var owned = !!(G.save.skins && G.save.skins[sk.id]) || sk.price === 0;
      var eq = (G.save.skin || 'classic') === sk.id;
      panel(c, sx, sy, sw, 92, 14, eq ? 'rgba(20,66,54,0.95)' : 'rgba(10,36,32,0.9)', eq ? '#f5c945' : 'rgba(255,255,255,0.2)');
      txt(c, sk.name, sx + sw / 2, sy + 24, 16, '#ffe9a8');
      txt(c, sk.note, sx + sw / 2, sy + 44, 12, '#bfe6d8');
      if (eq) {
        txt(c, 'مُجهّز ✓', sx + sw / 2, sy + 70, 14, '#8bd450');
      } else if (owned) {
        drawButton(c, 'eq-' + sk.id, sx + sw / 2 - 54, sy + 58, 108, 26, 'اختار', {
          size: 13, gold: true,
          action: (function (id2) { return function () { G.save.skin = id2; H.saveGame(); Sfx.select(); }; })(sk.id)
        });
      } else {
        var canBuy = (G.save.coins || 0) >= sk.price;
        drawButton(c, 'sk-' + sk.id, sx + sw / 2 - 60, sy + 58, 120, 26, ar(sk.price) + ' عملة', {
          size: 13, gold: canBuy,
          action: (function (sk2) {
            return function () {
              if ((G.save.coins || 0) < sk2.price) { Sfx.hurt(); return; }
              G.save.coins -= sk2.price;
              G.save.skins = G.save.skins || { classic: 1 };
              G.save.skins[sk2.id] = 1;
              G.save.skin = sk2.id;
              H.saveGame(); Sfx.powerup();
            };
          })(sk)
        });
      }
    }
    drawButton(c, 'shopback', 40, VH - 72, 190, 50, 'رجوع', { action: function () { Sfx.click(); H.setScreen('map'); } });
  }

  function drawStats(c) {
    Art.drawSky(c, 'night', G.t * 0.25, VW, VH);
    dim(c, 0.78);
    txt(c, 'الإنجازات', VW / 2, 40, 28, '#f5c945');
    var stars = 0, done = 0;
    for (var k in G.save.stars) { stars += G.save.stars[k] || 0; done++; }
    var bestT = null;
    for (var b2 in (G.save.best || {})) if (bestT == null || G.save.best[b2] < bestT) bestT = G.save.best[b2];
    var lines = [
      ['النجوم', '\u200E' + stars + ' / 180'],
      ['مراحل خلصتها', '\u200E' + done + ' / 60'],
      ['أسرع مرحلة', bestT != null ? '\u200E' + bestT + ' ث' : '-'],
      ['عملات كسبتها', '\u200E' + (G.save.earned || 0)],
      ['أعداء قتلتهم', '\u200E' + (G.save.kills || 0)]
    ];
    var y0 = 78;
    for (var i2 = 0; i2 < lines.length; i2++) {
      txt(c, lines[i2][0], VW / 2 + 150, y0 + i2 * 26, 15, '#bfe6d8', 'right');
      txt(c, lines[i2][1], VW / 2 - 150, y0 + i2 * 26, 15, '#ffe9a8', 'left');
    }
    /* achievements, worked out from the save */
    var w1 = 0;
    for (var q = 0; q < 10; q++) if ((G.save.stars[q] || 0) > 0) w1++;
    var ach = [
      ['أول نجمة', (G.save.won || 0) >= 1],
      ['خلصت الحارة كلها', w1 >= 10],
      ['مرحلة بثلاث نجوم', stars >= 3 && Object.keys(G.save.stars).some(function (kk) { return G.save.stars[kk] === 3; })],
      ['من غير ما تتخبط', (G.save.noHit || 0) >= 1],
      ['٥٠ عدو', (G.save.kills || 0) >= 50],
      ['٥٠٠ عملة', (G.save.earned || 0) >= 500]
    ];
    var ay = y0 + lines.length * 26 + 16;
    txt(c, 'الإنجازات', VW / 2, ay, 18, '#f5c945');
    for (var a2 = 0; a2 < ach.length; a2++) {
      var on = ach[a2][1];
      txt(c, (on ? '✓ ' : '✗ ') + ach[a2][0], VW / 2, ay + 26 + a2 * 22, 15, on ? '#8bd450' : 'rgba(255,255,255,0.4)');
    }
    drawButton(c, 'statsback', 40, VH - 72, 190, 50, 'رجوع', { action: function () { Sfx.click(); H.setScreen('map'); } });
  }

  /* ---------------- level map ---------------- */
  function worldOf(levelIdx) { return Math.floor(levelIdx / 10); }

  function drawMap(c) {
    if (!Art.drawBgImage(c, 'bg_worlds', VW, VH, 1)) {
      Art.drawSky(c, 'sunset', G.t * 0.35, VW, VH);
      Art.drawParallax(c, 'sunset', G.t * 10, 0, VW, VH);
    }
    dim(c, 0.56);

    var unlocked = G.save.unlocked || 1;
    var worlds = window.WORLDS || [{ name: 'الحارة' }];
    if (G.mapWorld == null) G.mapWorld = Math.min(worlds.length - 1, worldOf(Math.min(unlocked - 1, window.LEVELS.length - 1)));
    if (G.mapWorld > worlds.length - 1) G.mapWorld = worlds.length - 1;
    var wsel = G.mapWorld;
    var wName = worlds[wsel].name;

    txt(c, 'خريطة العالم', VW / 2, 40, 30, '#f5c945');

    /* world chips */
    var cgap = 8;
    /* six worlds have to fit one row: size the chips from the screen, never overflow */
    var cw = Math.min(126, Math.floor((VW - 28 - (worlds.length - 1) * cgap) / worlds.length));
    var totalChips = worlds.length * cw + (worlds.length - 1) * cgap;
    var cx0 = VW / 2 - totalChips / 2;
    for (var wi = 0; wi < worlds.length; wi++) {
      var wx = cx0 + wi * (cw + cgap);
      var wy = 66;
      var wLocked = (unlocked - 1) < wi * 10;
      var sel = wi === wsel;
      panel(c, wx, wy, cw, 46, 12,
        sel ? 'rgba(245,201,69,0.92)' : (wLocked ? 'rgba(12,20,20,0.72)' : 'rgba(12,52,46,0.9)'),
        sel ? '#f5c945' : (wLocked ? 'rgba(255,255,255,0.14)' : 'rgba(245,201,69,0.45)'));
      txt(c, ar(wi + 1) + ' · ' + worlds[wi].name, wx + cw / 2, wy + 23, cw < 120 ? 12 : 14,
        sel ? '#2a1a06' : (wLocked ? 'rgba(255,255,255,0.35)' : '#eafff6'), 'center', 'bold');
      if (wLocked) {
        c.save();
        c.translate(wx + cw - 12, wy + 12);
        c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 2;
        c.beginPath(); c.arc(0, -3, 4.5, Math.PI, 0); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.4)';
        Art.roundRect(c, -6, -3, 12, 9, 2.5); c.fill();
        c.restore();
      }
      if (!wLocked) {
        addBtn('world-' + wi, wx, wy, cw, 46, (function (idx) {
          return function () { Sfx.click(); G.mapWorld = idx; };
        })(wi));
      }
    }

    /* the ten levels of the chosen world */
    var perRow = 5, bw = 140, bh = 88, gx = 18, gy = 22;
    var totalW = perRow * bw + (perRow - 1) * gx;
    var startX = VW / 2 - totalW / 2;
    var startY = 136;
    for (var i = 0; i < 10; i++) {
      var idx = wsel * 10 + i;
      if (idx >= window.LEVELS.length) break;
      var r = Math.floor(i / perRow), col = i % perRow;
      var x = startX + col * (bw + gx);
      var y = startY + r * (bh + gy);
      var locked = idx > unlocked - 1;
      var stars = G.save.stars[idx] || 0;
      var isBoss = window.LEVELS[idx].bossLevel;
      panel(c, x, y, bw, bh, 14,
        locked ? 'rgba(14,26,26,0.88)' : (isBoss ? 'rgba(58,16,16,0.92)' : 'rgba(12,52,46,0.95)'),
        locked ? 'rgba(255,255,255,0.16)' : (isBoss ? 'rgba(224,72,58,0.75)' : 'rgba(245,201,69,0.55)'));
      txt(c, ar(i + 1), x + bw / 2, y + 30, 28, locked ? 'rgba(255,255,255,0.5)' : '#ffe9a8');
      txt(c, window.LEVELS[idx].name, x + bw / 2, y + 56, 14,
        locked ? 'rgba(255,255,255,0.4)' : '#bfe6d8', 'center', 'normal');
      if (locked) {
        c.save();
        c.translate(x + bw / 2, y + 76);
        c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 2.4;
        c.beginPath(); c.arc(0, -4, 5.5, Math.PI, 0); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.4)';
        Art.roundRect(c, -7.5, -4, 15, 11, 3); c.fill();
        c.restore();
      } else {
        for (var s2 = 0; s2 < 3; s2++) drawStar(c, x + bw / 2 + (s2 - 1) * 19, y + 76, 7.5, s2 < stars);
        addBtn('lvl-' + idx, x, y, bw, bh, (function (levelIdx) {
          return function () { Sfx.click(); H.startLevel(levelIdx); };
        })(idx));
      }
    }

    /* how far he is in this world */
    var done = 0;
    for (var d = 0; d < 10; d++) if (G.save.stars[wsel * 10 + d]) done++;
    txt(c, 'خلصت ' + ar(done) + ' من ' + ar(10), VW / 2, startY + 2 * bh + gy + 14, 15, 'rgba(255,255,255,0.6)', 'center', 'normal');

    var ch = H.CHARS[G.charId];
    drawButton(c, 'mapback', 30, VH - 66, 150, 46, 'رجوع', { action: function () { Sfx.click(); H.setScreen('title'); } });
    drawButton(c, 'shop', 196, VH - 66, 150, 46, 'المتجر', { gold: (G.save.coins || 0) >= 25, action: function () { Sfx.click(); H.setScreen('shop'); } });
    drawButton(c, 'stats', VW - 530, VH - 66, 150, 46, 'الإنجازات', { action: function () { Sfx.click(); H.setScreen('stats'); } });
    drawButton(c, 'ctlset', VW - 700, VH - 66, 150, 46, 'الأزرار', { action: function () { Sfx.click(); H.setScreen('controls'); } });
    drawButton(c, 'mapchars', VW - 220, VH - 66, 190, 46, 'الشخصيات: ' + ch.name, { size: 19, action: function () { Sfx.click(); H.setScreen('chars'); } });
    Art.drawCoin(c, 44, 34, G.t, 0);
    txt(c, ar(G.save.coins || 0), 66, 35, 19, '#ffe9a8', 'left');
    /* total stars badge, top-right */
    var totStars = 0;
    for (var sk2 in G.save.stars) totStars += G.save.stars[sk2] || 0;
    panel(c, VW - 148, 18, 128, 32, 14, 'rgba(8,28,24,0.78)', 'rgba(245,201,69,0.45)');
    drawStar(c, VW - 128, 34, 9, true);
    c.direction = 'ltr';
    txt(c, ar(totStars) + ' / ' + ar(window.LEVELS.length * 3), VW - 112, 35, 15, '#ffe9a8', 'left');
    c.direction = 'rtl';
  }

  /* ---------------- render entry ---------------- */
  function render(c, g, vw, vh, tile, scl, offX, offY, dpr) {
    var canvas = c.canvas;
    VW = H.VIEW_W; VH = H.VIEW_H;
    view.scl = scl; view.offX = offX; view.offY = offY;
    var ds = G.paused && (G.screen === 'play') ? 'paused' : G.screen;
    if (document.body.getAttribute('data-screen') !== ds) document.body.setAttribute('data-screen', ds);
    /* the touch surface is hidden outside play, so nothing may stay pressed */
    if (ds !== 'play' && H.touchActive && H.touchActive()) H.clearTouch();
    buttons = [];
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#000';
    c.fillRect(0, 0, canvas.width, canvas.height);
    var k = scl * dpr;
    c.setTransform(k, 0, 0, k, offX * dpr, offY * dpr);
    c.save();
    if (G.shake > 0) c.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    if (G.screen === 'title') drawTitle(c);
    else if (G.screen === 'chars') drawChars(c);
    else if (G.screen === 'map') drawMap(c);
    else if (G.screen === 'shop') drawShop(c);
    else if (G.screen === 'stats') drawStats(c);
    else if (G.screen === 'controls') drawControlsScreen(c);
    else {
      drawWorld(c);
      if (G.paused) drawPaused(c);
      if (G.screen === 'win') drawWin(c);
      if (G.screen === 'over') drawOver(c);
    }
    c.restore();
    /* vignette */
    if (!vigGrad) {
      vigGrad = c.createRadialGradient(VW / 2, VH / 2, VH * 0.45, VW / 2, VH / 2, VH * 0.95);
      vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
      vigGrad.addColorStop(1, 'rgba(0,0,0,0.35)');
    }
    c.fillStyle = vigGrad;
    c.fillRect(0, 0, VW, VH);
  }

  function tapLogical(lx, ly) {
    for (var i = buttons.length - 1; i >= 0; i--) {
      var b = buttons[i];
      if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
        Sfx.unlock();
        b.action();
        return true;
      }
    }
    return false;
  }

  function onPointer(ev) {
    var rect = document.getElementById('game').getBoundingClientRect();
    var px = (ev.clientX - rect.left), py = (ev.clientY - rect.top);
    var lx = (px - view.offX) / view.scl;
    var ly = (py - view.offY) / view.scl;
    tapLogical(lx, ly);
  }

  function tapAt(cssX, cssY) {
    var lx = (cssX - view.offX) / view.scl;
    var ly = (cssY - view.offY) / view.scl;
    return tapLogical(lx, ly);
  }

  applyPads();
  window.__haraUI = {
    render: render, tap: function () { }, applyPads: applyPads, tapAt: tapAt,
    /* the test harness walks every button on every screen with these */
    list: function () { return buttons.map(function (b) { return { id: b.id, x: b.x, y: b.y, w: b.w, h: b.h }; }); },
    press: function (id) {
      for (var i = buttons.length - 1; i >= 0; i--) {
        if (buttons[i].id === id) { Sfx.unlock(); buttons[i].action(); return true; }
      }
      return false;
    }
  };
  document.getElementById('game').addEventListener('pointerdown', function (ev) {
    Sfx.unlock();
    onPointer(ev);
  });
})();
