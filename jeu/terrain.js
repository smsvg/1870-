// Terrain peint. Tout le décor est décrit une fois en mètres, puis dessiné par carreaux à la finesse que demande le zoom.
(function () {
  'use strict';
  const M = MLT, S0 = .25, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let seed = 1; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = l => l[R() * l.length | 0];
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  // crops : [couleur, sillons, gerbes]
  const PAL = {
    ete: { base: '#747b38', blot: ['#666f30', '#7f8640', '#5d6a2d', '#8a8a48'], crops: [['#d8b02c', 1, 1, 1], ['#cf9f24', 1, 0, 1], ['#6f7a34', 1, 0], ['#5c6a2c', 1, 0], ['#7c8038', 1, 0], ['#5a4b2b', 2, 0], ['#665430', 2, 0], ['#828a3c', 1, 0], ['#65702f', 0, 0], ['#a9a032', 1, 0, 1]], tree: [['#232f12', '#3a4a1c', '#5b6c2b', '#87923f'], ['#2a3013', '#4a4f20', '#73702e', '#a59a48'], ['#1c2b14', '#2f4720', '#4c682f', '#75893f']], wood: '#2f3a18', grass: 'rgba(40,50,16,.34)', road: '#c7a873', rut: 'rgba(104,74,38,.42)', light: [255, 232, 160], dark: [18, 24, 14] },
    automne: { base: '#6c6636', blot: ['#5f5e2e', '#79703c', '#665b30', '#847a45'], crops: [['#5a4527', 2, 0], ['#66502d', 2, 0], ['#8a7434', 1, 0, 1], ['#656a30', 1, 0], ['#737036', 0, 0], ['#4f3e24', 2, 0], ['#9c8338', 1, 0, 1], ['#5d6530', 1, 0]], tree: [['#3a2810', '#6a4417', '#96661f', '#bf8c33'], ['#33240f', '#5c3315', '#87491c', '#ad692a'], ['#2a2f14', '#454b20', '#686a2d', '#8f8740']], wood: '#42361a', grass: 'rgba(56,50,20,.36)', road: '#a98c5e', rut: 'rgba(72,50,26,.5)', light: [255, 224, 160], dark: [26, 22, 14] },
    hiver: { base: '#dcdfde', blot: ['#cfd5d7', '#eceeee', '#d6d6cd', '#e4e8e8'], crops: [['#e8ebeb', 1, 0], ['#d3d4cc', 2, 0], ['#dcd8ca', 1, 0], ['#eff1f1', 0, 0], ['#cbcfcc', 2, 0], ['#e2e5e4', 1, 0]], tree: [['#4b463c', '#6a6355', '#8b8474', '#f4f6f6']], wood: '#a3a295', grass: 'rgba(120,112,84,.42)', road: '#c3b79c', rut: 'rgba(98,82,58,.45)', light: [255, 252, 240], dark: [62, 76, 98] }
  };

  // ---------- Images du décor ----------
  const K = 1.8; // pixels par mètre des images
  const lib = {};
  function finish(c, line) { // ombre du côté sud-est et contour fin
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; const q = g.createLinearGradient(0, 0, c.width, c.height); q.addColorStop(0, 'rgba(255,240,190,.2)'); q.addColorStop(.5, 'rgba(255,240,190,0)'); q.addColorStop(1, 'rgba(20,18,30,.3)'); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over';
    if (!line) return c; const s = cv(c.width, c.height), h = s.getContext('2d'); h.drawImage(c, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = line; h.fillRect(0, 0, s.width, s.height);
    const o = cv(c.width, c.height), p = o.getContext('2d'); for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.drawImage(s, x, y); p.drawImage(c, 0, 0); return o;
  }
  function sprite(w, h, foot, draw, line) { const c = cv(w * K, h * K), g = c.getContext('2d'); g.setTransform(K, 0, 0, K, w / 2 * K, (h - foot) * K); g.lineCap = g.lineJoin = 'round'; draw(g); return { c: finish(c, line), w, h, foot }; }
  function shadow(sp, len) { // l'ombre portée est la silhouette couchée vers le sud-est
    const c = sp.c, s = cv(c.width, c.height), h = s.getContext('2d'); h.drawImage(c, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = 'rgba(18,24,20,.36)'; h.fillRect(0, 0, s.width, s.height); sp.s = s; sp.len = len; return sp;
  }
  function oak(T, r, snow) {
    return shadow(sprite(r * 2.9, r * 3.1, r * .35, g => {
      g.strokeStyle = '#3c2c1a'; g.lineWidth = r * .2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * .9); g.stroke();
      const b = []; for (let i = 0; i < 17; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * r * .8; b.push([Math.cos(a) * d, -r * 1.35 + Math.sin(a) * d * .82, r * (.34 + R() * .2)]); }
      for (const [k, c] of T.entries()) { g.fillStyle = c; for (const [x, y, q] of b) { if (k > 1 && x * .6 + y + r * 1.35 > r * (k === 2 ? .35 : -.12)) continue; g.beginPath(); g.arc(x - k * r * .05, y - k * r * .06, q * (1.06 - k * .22), 0, 7); g.fill(); } }
      for (let i = 0; i < 230; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * r * .98, x = Math.cos(a) * d, y = -r * 1.35 + Math.sin(a) * d * .85; const e = x + y + r * 1.35; g.fillStyle = e < -r * .35 ? T[3] : e < r * .2 ? T[2] : T[0]; g.globalAlpha = e < -r * .55 ? .8 : .5; g.beginPath(); g.ellipse(x, y, r * .045 + R() * r * .05, r * .03 + R() * r * .035, R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
    }, 'rgba(24,30,12,.55)'), .5);
  }
  function bare(T, r) {
    return shadow(sprite(r * 2.8, r * 3, r * .35, g => {
      const br = (x, y, a, l, w) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; g.strokeStyle = w > r * .05 ? T[0] : T[1]; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (R() < .75) { g.strokeStyle = 'rgba(246,248,248,.85)'; g.lineWidth = w * .5; g.beginPath(); g.moveTo(x, y - w * .45); g.lineTo(X, Y - w * .45); g.stroke(); } if (l > r * .16) for (let i = 0; i < 3; i++) br(X, Y, a + (R() - .5) * 1.7, l * (.58 + R() * .2), w * .6); };
      br(0, 0, -1.57 + (R() - .5) * .2, r * .85, r * .15);
    }, 'rgba(50,46,40,.35)'), .5);
  }
  function fir(T, r, snow) {
    return shadow(sprite(r * 2.2, r * 3.5, r * .3, g => {
      g.fillStyle = '#3c2c1a'; g.fillRect(-r * .08, -r * .4, r * .16, r * .4);
      for (let i = 0; i < 5; i++) { const y = -r * .3 - i * r * .52, w = r * (.92 - i * .165); for (const [c, o] of [[T[0], 0], [T[1], -.1]]) { g.fillStyle = c; g.beginPath(); g.moveTo(o * w, y - r * .95); for (let k = 0; k <= 6; k++) g.lineTo(-w + k * w / 3 + o * w, y + (k % 2 ? -r * .1 : r * .06)); g.fill(); } g.fillStyle = snow ? 'rgba(248,250,250,.92)' : T[2]; g.globalAlpha = snow ? .95 : .55; g.beginPath(); g.moveTo(-w * .05, y - r * .92); g.lineTo(-w * .9, y - r * .02); g.lineTo(-w * .25, y - r * .2); g.fill(); g.globalAlpha = 1; }
    }, 'rgba(20,28,16,.5)'), .5);
  }
  function poplar(T, r) {
    return shadow(sprite(r * 1.6, r * 4, r * .3, g => { g.fillStyle = '#3c2c1a'; g.fillRect(-r * .07, -r * .6, r * .14, r * .6); for (const [k, c] of T.entries()) { g.fillStyle = c; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse((R() - .5) * r * .3 - k * r * .07, -r * .6 - i * r * .33 - k * r * .05, r * (.4 - i * .022) * (1 - k * .22), r * .33 * (1 - k * .15), 0, 0, 7); g.fill(); } } }, 'rgba(24,30,12,.5)'), .5);
  }
  const bush = (T, r) => shadow(sprite(r * 2.8, r * 2.2, r * .4, g => { for (const [k, c] of T.entries()) { g.fillStyle = c; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc((i - 2.5) * r * .3 - k * r * .08, -r * .55 - R() * r * .3 - k * r * .08, r * (.48 - k * .1), 0, 7); g.fill(); } } }, 'rgba(24,30,12,.5)'), .4);
  const MUR = { alsace: ['#ece2cb', '#5a3a22'], lorraine: ['#d9c7a2', null], beauce: ['#cfc3ab', null] };
  function windows(g, x0, x1, y, n, shut) { for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * (x1 - x0) / n; g.fillStyle = shut; g.fillRect(x - 3.4, y - 5, 6.8, 6); g.fillStyle = '#2a2320'; g.fillRect(x - 1.7, y - 5, 3.4, 6); g.fillStyle = 'rgba(190,210,220,.5)'; g.fillRect(x - 1.7, y - 5, 1.4, 2.6); } }
  function tiles(g, p, c, snow) { // toit : versant vu de face, rangs de tuiles
    g.fillStyle = c; g.beginPath(); p.forEach((a, i) => i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); g.closePath(); g.fill(); g.save(); g.clip(); const y0 = Math.min(...p.map(a => a[1])), y1 = Math.max(...p.map(a => a[1])), x0 = Math.min(...p.map(a => a[0])), x1 = Math.max(...p.map(a => a[0]));
    g.lineWidth = .7; g.strokeStyle = 'rgba(30,12,6,.33)'; g.beginPath(); for (let y = y0 + 2; y < y1; y += 2.4) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke(); for (let i = 0; i < 26; i++) { g.fillStyle = R() < .5 ? 'rgba(255,220,170,.16)' : 'rgba(30,10,5,.16)'; g.fillRect(x0 + R() * (x1 - x0), y0 + (R() * (y1 - y0) / 2.4 | 0) * 2.4, 4, 2.4); }
    if (snow) { g.fillStyle = 'rgba(246,248,249,.93)'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x1, y1 - 3); for (let x = x1; x > x0; x -= 5) g.lineTo(x, y1 - 1.5 - R() * 4); g.fill(); } g.restore();
  }
  function house(st, snow, w, kind) {
    const wall = MUR[st], roofs = st === 'beauce' ? ['#5d6877', '#6a7480', '#8d5a43'] : ['#a4553a', '#b0623f', '#96503a', '#8c4c39'], rf = pick(roofs), sh = pick(['#5e7a63', '#6d7f8c', '#7b4a34', '#8b8468']);
    let H = 0, F = 0; const sp = shadow(sprite(w + 22, 58, 6, g => {
      const h = kind === 2 ? 12 : 13 + R() * 3, r = 14 + R() * 4; H = h; F = r;
      if (kind === 1) { // pignon de face
        const v = w * .3; g.fillStyle = wall[0]; g.beginPath(); g.moveTo(-v, 0); g.lineTo(-v, -h); g.lineTo(0, -h - r); g.lineTo(v, -h); g.lineTo(v, 0); g.fill();
        if (wall[1]) { g.strokeStyle = wall[1]; g.lineWidth = 1.3; g.beginPath(); for (const x of [-v + .8, -v * .33, v * .33, v - .8]) { g.moveTo(x, 0); g.lineTo(x, -h); } g.moveTo(-v, -h); g.lineTo(v, -h); g.moveTo(-v, -h * .5); g.lineTo(v, -h * .5); g.moveTo(-v, -h * .5); g.lineTo(-v * .33, 0); g.moveTo(v, -h * .5); g.lineTo(v * .33, 0); g.moveTo(-v * .5, -h - r * .5); g.lineTo(v * .5, -h - r * .5); g.stroke(); }
        windows(g, -v + 1, v - 1, -h + 4.5, 2, sh); g.fillStyle = '#4a2f1c'; g.fillRect(-2.5, -8, 5, 8); g.fillStyle = '#2a2320'; g.fillRect(-1.5, -h - r * .45, 3, 4);
        tiles(g, [[-v - 2, -h + 1], [0, -h - r], [4, -h - r - 7], [-v + 3, -h - 7]], rf, snow); tiles(g, [[v + 2, -h + 1], [0, -h - r], [4, -h - r - 7], [v + 6, -h - 7]], '#7c3c2a', snow);
      } else {
        g.fillStyle = wall[0]; g.fillRect(-w / 2, -h, w, h); g.fillStyle = 'rgba(60,45,30,.25)'; g.fillRect(-w / 2, -2.2, w, 2.2);
        if (wall[1]) { g.strokeStyle = wall[1]; g.lineWidth = 1.2; g.beginPath(); for (let x = -w / 2 + .8; x < w / 2; x += w / 5) { g.moveTo(x, 0); g.lineTo(x, -h); g.moveTo(x, -h * .5); g.lineTo(x + w / 10, 0); } g.moveTo(-w / 2, -h * .5); g.lineTo(w / 2, -h * .5); g.stroke(); }
        if (kind === 2) { g.fillStyle = '#4a2f1c'; g.fillRect(-6, -10, 12, 10); g.strokeStyle = '#7a5836'; g.lineWidth = .8; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 0); g.moveTo(-6, -10); g.lineTo(6, 0); g.stroke(); } else { windows(g, -w / 2 + 2, w / 2 - 2, -h + 6.5, Math.max(3, w / 13 | 0), sh); g.fillStyle = '#4a2f1c'; g.fillRect(-w * .12, -7.5, 4.5, 7.5); }
        tiles(g, [[-w / 2 - 2, -h + 1], [-w / 2 + 5, -h - r], [w / 2 - 5, -h - r], [w / 2 + 2, -h + 1]], rf, snow); g.fillStyle = 'rgba(30,18,10,.35)'; g.fillRect(-w / 2, -h + .8, w, 1.4);
        if (kind !== 2) for (const x of R() < .5 ? [w * .28] : [-w * .3, w * .28]) { g.fillStyle = '#8f5b45'; g.fillRect(x, -h - r - 5, 4, 8); g.fillStyle = snow ? '#f6f8f9' : '#5a3a2c'; g.fillRect(x - .6, -h - r - 6, 5.2, 1.6); }
      }
    }, 'rgba(40,26,14,.65)'), .55); sp.bat = { t: kind === 2 ? 'grange' : 'maison', w, d: kind === 2 ? 26 : 23, h: H, r: F, o: (H + F * .7) * 1.1 }; return sp;
  }
  function church(st, snow) {
    return shadow(sprite(92, 104, 7, g => {
      const w = '#d8cbad'; g.fillStyle = w; g.fillRect(-10, -20, 48, 20); g.fillStyle = 'rgba(60,45,30,.25)'; for (let i = 0; i < 4; i++) g.fillRect(-4 + i * 12, -20, 2.4, 20); g.fillStyle = '#33404c'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(2.5 + i * 12, -13, 2.3, Math.PI, 0); g.lineTo(4.8 + i * 12, -5); g.lineTo(.2 + i * 12, -5); g.fill(); }
      tiles(g, [[-12, -19], [-6, -37], [33, -37], [40, -19]], st === 'beauce' ? '#5d6877' : '#9a523a', snow);
      g.fillStyle = '#e2d6b9'; g.fillRect(-29, -46, 20, 46); g.fillStyle = 'rgba(60,45,30,.2)'; g.fillRect(-14, -46, 5, 46); g.fillStyle = '#2f3438'; g.fillRect(-23, -41, 3, 7); g.fillRect(-18, -41, 3, 7); g.fillStyle = '#4a2f1c'; g.beginPath(); g.arc(-19, -7, 3.4, Math.PI, 0); g.lineTo(-15.6, 0); g.lineTo(-22.4, 0); g.fill(); g.fillStyle = '#f4efe0'; g.beginPath(); g.arc(-19, -29, 3, 0, 7); g.fill();
      if (st === 'alsace') { g.fillStyle = '#4d5665'; g.beginPath(); g.moveTo(-31, -46); g.quadraticCurveTo(-29, -62, -19, -64); g.quadraticCurveTo(-9, -62, -7, -46); g.fill(); g.fillRect(-21, -76, 4, 14); g.beginPath(); g.moveTo(-23, -74); g.lineTo(-19, -86); g.lineTo(-15, -74); g.fill(); } else tiles(g, [[-31, -46], [-19, -84], [-7, -46]], '#4d5665', snow);
      g.strokeStyle = '#c9a544'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-19, -84); g.lineTo(-19, -92); g.moveTo(-21.5, -89.500); g.lineTo(-16.5, -89.500); g.stroke();
    }, 'rgba(40,26,14,.65)'), .5);
  }
  function castle(snow) {
    return shadow(sprite(112, 74, 6, g => {
      g.fillStyle = '#ded2b6'; g.fillRect(-40, -24, 80, 24); g.fillStyle = '#c3b592'; g.fillRect(-40, -25, 80, 2); windows(g, -28, 28, -14, 6, '#efe6cf'); windows(g, -28, 28, -4, 6, '#efe6cf'); tiles(g, [[-42, -24], [-34, -42], [34, -42], [42, -24]], '#566171', snow);
      for (const x of [-44, 44]) { g.fillStyle = '#e4d9bf'; g.fillRect(x - 9, -30, 18, 30); windows(g, x - 5, x + 5, -18, 1, '#efe6cf'); windows(g, x - 5, x + 5, -7, 1, '#efe6cf'); tiles(g, [[x - 11, -29], [x, -56], [x + 11, -29]], '#4d5767', snow); }
      g.fillStyle = '#4a2f1c'; g.fillRect(-3, -9, 6, 9); g.fillStyle = '#8f5b45'; g.fillRect(-18, -50, 5, 10); g.fillRect(14, -50, 5, 10);
    }, 'rgba(40,26,14,.65)'), .45);
  }
  const small = {
    gerbe: () => shadow(sprite(13, 14, 2, g => { g.fillStyle = '#b8923f'; g.beginPath(); g.moveTo(-4, 0); g.lineTo(0, -10); g.lineTo(4, 0); g.fill(); g.fillStyle = '#e2c26c'; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-.6, -10); g.lineTo(1, 0); g.fill(); }, 'rgba(70,45,10,.6)'), .4),
    meule: snow => shadow(sprite(34, 34, 4, g => { g.fillStyle = '#b8954c'; g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-14, -14, 0, -24); g.quadraticCurveTo(14, -14, 12, 0); g.fill(); g.strokeStyle = 'rgba(90,62,20,.4)'; g.lineWidth = .8; for (let i = -9; i < 10; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i * .3, -22); g.stroke(); } if (snow) { g.fillStyle = '#f6f8f9'; g.beginPath(); g.moveTo(-8, -13); g.lineTo(0, -25); g.lineTo(8, -13); g.fill(); } }, 'rgba(60,40,10,.6)'), .45),
    croix: () => shadow(sprite(14, 24, 3, g => { g.strokeStyle = '#b9b09a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -18); g.moveTo(-5, -13); g.lineTo(5, -13); g.stroke(); g.fillStyle = '#a79d86'; g.fillRect(-4, -3, 8, 3); }, 'rgba(40,30,20,.6)'), .5),
    pont: () => null
  };

  // ---------- Description du champ de bataille ----------
  let D = null; // { P, sc, strips, hedges, plots, contours, items, cells, decals, ground, relief, hh }
  const split = (p, x, y, nx, ny) => { // coupe un polygone convexe par une droite
    const A = [], B = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = (a[0] - x) * nx + (a[1] - y) * ny, db = (b[0] - x) * nx + (b[1] - y) * ny; (da >= 0 ? A : B).push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; A.push(q); B.push(q); } } return [A, B];
  };
  const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
  const box = p => [Math.min(...p.map(a => a[0])), Math.min(...p.map(a => a[1])), Math.max(...p.map(a => a[0])), Math.max(...p.map(a => a[1]))];
  const longest = p => { let m = 0, r = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > m) { m = l; r = Math.atan2(b[1] - a[1], b[0] - a[0]); } } return r; };
  const STYLE = { wiss: ['alsace', .2, .1], froe: ['alsace', .25, .5], spic: ['lorraine', .15, .25], mars: ['lorraine', .1, 0], priv: ['lorraine', .08, 0], seda: ['lorraine', .3, .25], coul: ['beauce', .06, 0], cham: ['beauce', .2, 0], loig: ['beauce', .04, 0], mans: ['beauce', .85, 0], heri: ['lorraine', .3, .55], sarr: ['lorraine', .15, .3], born: ['lorraine', .15, 0], hube: ['lorraine', .1, .05], nois: ['lorraine', .1, 0], beau: ['lorraine', .25, .25], chau: ['beauce', .08, 0], bour: ['beauce', .1, 0], vbre: ['beauce', .05, 0], bean: ['beauce', .15, 0], vlpn: ['beauce', .04, 0], josn: ['beauce', .1, 0], nuit: ['beauce', .2, .1], bapa: ['beauce', .06, 0], vers: ['lorraine', .3, .4], buze: ['beauce', .3, 0] }; // maisons, part de haies, part de sapins

  function describe() {
    const sc = M.SC, P = PAL[sc.season] || PAL.ete, [st, hedge, firs] = STYLE[sc.id] || STYLE.mars, snow = sc.season === 'hiver'; seed = 1870 + sc.id.charCodeAt(0) * 91 + sc.id.charCodeAt(1) * 7;
    const L = { oak: [], fir: [], bush: [], pop: [], house: [], barn: [] };
    for (let i = 0; i < 7; i++) L.oak.push(snow ? bare(P.tree[0], 28 + i * 2) : oak(pick(P.tree), 25 + i * 2.2)); for (let i = 0; i < 4; i++) { L.fir.push(fir([['#1f3224', '#304a34', '#53704c'], ['#24361f', '#3a5230', '#5f7848']][i % 2], 25 + i * 2.6, snow)); L.bush.push(snow ? bush(['#6b665a', '#8a8576', '#c9ccca', '#f3f5f5'], 11 + i) : bush(pick(P.tree), 11 + i)); L.pop.push(snow ? bare(P.tree[0], 17 + i) : poplar(pick(P.tree), 17 + i)); }
    for (let i = 0; i < 10; i++) L.house.push(house(st, snow, 38 + (i % 4) * 8, i % 5 === 1 || st === 'alsace' && i % 2 ? 1 : 0)); for (let i = 0; i < 3; i++) L.barn.push(house(st, snow, 56 + i * 9, 2));
    L.church = church(st, snow); L.castle = castle(snow); L.church.bat = { t: 'eglise', w: 66, d: 22, o: 38 }; L.castle.bat = { t: 'chateau', w: 88, d: 27, o: 34 }; /* les bâtiments ont aussi un volume */ L.gerbe = small.gerbe(); L.meule = small.meule(snow); L.croix = small.croix();
    const items = [], put = (x, y, s, z, a) => { if (x > -40 && y > -10 && x < M.W + 40 && y < M.H + 90) items.push([y, x, s, z || 1, a]); };
    const inX = (x, y) => clamp(x, 0, M.W - 1), T = (x, y) => M.terr(clamp(x, 0, M.W - 1), clamp(y, 0, M.H - 1)), road = (x, y, d) => M.ROADS.some(r => M.lineD(x, y, r.p) < d), river = (x, y, d) => M.RIVERS.some(r => M.lineD(x, y, r.p) < d + r.w / 2);
    // parcellaire : la plaine est coupée en quartiers, chaque quartier en lanières parallèles
    const strips = [], hedges = [], quart = [], cut = (p, t, d) => { const a = area(p); if (a < 420000 + R() * 760000 || d > 11) { quart.push(p); return; } const b = box(p), w = b[2] - b[0], h = b[3] - b[1], k = (w > h ? 0 : 1.57) + (R() - .5) * .5 + t, q = split(p, b[0] + w * (.35 + R() * .3), b[1] + h * (.35 + R() * .3), Math.cos(k), Math.sin(k)); for (const s of q) if (s.length > 2) cut(s, t + (R() - .5) * .12, d + 1); };
    cut([[-200, -200], [M.W + 200, -200], [M.W + 200, M.H + 200], [-200, M.H + 200]], .12, 0);
    for (const p of quart) {
      const a = longest(p) + (R() < .22 ? 1.57 : 0), nx = -Math.sin(a), ny = Math.cos(a), pr = p.map(q => q[0] * nx + q[1] * ny), lo = Math.min(...pr), hi = Math.max(...pr), prairie = R() < (st === 'beauce' && hedge < .1 ? .14 : .36);
      if (prairie) { strips.push({ p, a, c: [P.blot[R() * 4 | 0], 0, 0], b: box(p) }); } else { let rest = p, d = lo; while (d < hi - 20) { d += 170 + R() * 330; const [far, near] = split(rest, nx * d, ny * d, nx, ny); if (near.length > 2) strips.push({ p: near, a, c: pick(P.crops), b: box(near) }); rest = far; if (rest.length < 3) break; } }
      if (R() < hedge) for (let i = 0; i < p.length; i++) if (R() < .7) hedges.push([p[i], p[(i + 1) % p.length]]);
      if (!prairie && !snow && R() < .16) { const b = box(p), x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; if (!T(x, y) && !road(x, y, 40)) for (let k = 0; k < 1 + R() * 2; k++) put(x + k * 46, y + R() * 20, L.meule); }
    }
    for (const [a, b] of hedges) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < l; d += 15) { const x = a[0] + (b[0] - a[0]) * d / l + (R() - .5) * 6, y = a[1] + (b[1] - a[1]) * d / l + (R() - .5) * 5; if (R() < .9 && !T(x, y) && !road(x, y, 22)) put(x, y, R() < .06 ? pick(L.oak) : pick(L.bush), .8 + R() * .5); } }
    for (const s of strips) if (s.c[2] && R() < .5) { const nx = -Math.sin(s.a), ny = Math.cos(s.a), cx = (s.b[0] + s.b[2]) / 2, cy = (s.b[1] + s.b[3]) / 2, l = Math.hypot(s.b[2] - s.b[0], s.b[3] - s.b[1]) / 2; for (let u = -l; u < l; u += 34) for (let v = -60; v < 61; v += 40) { const x = cx - ny * -u * 1 + nx * v, y = cy + nx * -u + ny * v; if (M.inPoly(x, y, s.p) && !T(x, y) && !road(x, y, 24)) put(x + R() * 5, y + R() * 5, L.gerbe); } }
    // bois : lisière d'arbustes, futaie serrée, chemins dégagés
    for (const wd of M.WOODS) {
      const b = box(wd.p), park = /Parc|Mont/.test(wd.name || ''), fi = st !== 'beauce' ? firs + (R() - .5) * .3 : 0;
      for (let y = b[1] - 10; y < b[3] + 10; y += 37) for (let x = b[0]; x < b[2]; x += 47) { const X = x + R() * 40 + (y / 37 & 1) * 23, Y = y + R() * 32, j = 22 * Math.sin(X * .021) * Math.cos(Y * .027); if (M.inPoly(X + j, Y + j, wd.p) && !road(X, Y, 34) && !river(X, Y, 24)) put(X, Y, R() < fi ? pick(L.fir) : pick(L.oak), .82 + R() * .36); }
      wd.p.forEach((a, i) => { const z = wd.p[(i + 1) % wd.p.length], l = Math.hypot(z[0] - a[0], z[1] - a[1]); for (let d = 0; d < l; d += 24) { const x = a[0] + (z[0] - a[0]) * d / l + (R() - .5) * 26, y = a[1] + (z[1] - a[1]) * d / l + (R() - .5) * 26; if (!road(x, y, 24) && T(x, y) !== 2) put(x, y + 8, pick(L.bush), 1 + R() * .6); } });
    }
    for (let i = 0; i < 420; i++) { const x = R() * M.W, y = R() * M.H; if (T(x, y) || road(x, y, 30)) continue; const n = R() < .6 ? 1 : 2 + (R() * 5 | 0); for (let k = 0; k < n; k++) put(x + (R() - .5) * 90, y + (R() - .5) * 60, R() < .35 ? pick(L.bush) : pick(L.oak), .75 + R() * .4); }
    for (const r of M.RIVERS) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], z = r.p[i], l = Math.hypot(z[0] - a[0], z[1] - a[1]); for (let d = 0; d < l; d += 34) for (const e of [-1, 1]) if (R() < .5) { const q = r.w / 2 + 16 + R() * 26, x = a[0] + (z[0] - a[0]) * d / l - (z[1] - a[1]) / l * q * e, y = a[1] + (z[1] - a[1]) * d / l + (z[0] - a[0]) / l * q * e; if (!road(x, y, 34) && T(x, y) !== 2) put(x, y, R() < .3 ? pick(L.pop) : pick(L.bush), .8 + R() * .4); } }
    for (const r of M.ROADS) if (r.main) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], z = r.p[i], l = Math.hypot(z[0] - a[0], z[1] - a[1]); for (let d = 20; d < l; d += 74) for (const e of [-1, 1]) { const t = d / l, x = a[0] + (z[0] - a[0]) * t - (z[1] - a[1]) / l * 27 * e, y = a[1] + (z[1] - a[1]) * t + (z[0] - a[0]) / l * 27 * e; if (R() < .86 && T(x, y) !== 2 && !river(x, y, 6)) put(x, y, pick(L.pop), .8); } }
    // villages : maisons le long des rues, puis granges, église, jardins clos et vergers
    const plots = [], bridges = [], bat = [];
    for (const v of M.VILLAGES) {
      const h = [], ok = (x, y, w) => !h.some(q => Math.abs(q[0] - x) < 52 + w && Math.abs(q[1] - y) < 46) && !river(x, y, 26), rds = M.ROADS.filter(r => M.lineD(v.x, v.y, r.p) < v.r), solo = v.r < 140 || /Rotherberg|Calvaire|Plateau/.test(v.name), bare0 = /Rotherberg|Calvaire/.test(v.name);
      const add = (x, y, s, z, a) => { h.push([x, y]); const q = Math.sin(x * 1.7 + y * 2.9); put(x, y, s, (z || 1) * 1.6, a != null ? a + q * .06 : s === L.church || s === L.castle ? .16 : q * .55 + (Math.sin(x * 5.1) > .4 ? 1.57 : 0)); bat.push([x, y]); };
      if (/Château|Cœuilly|Villiers|Renardière|Villepion/.test(v.name)) add(v.x, v.y + 6, L.castle, 1.15); else if (!solo) add(v.x + 6, v.y + 24, L.church, 1);
      if (/Calvaire/.test(v.name)) { put(v.x, v.y, L.croix, 1.6); for (let i = 0; i < 5; i++) put(v.x - 60 + i * 30, v.y - 40 + (i % 2) * 14, pick(L.oak), .8); }
      if (!bare0) {
        for (const r of rds) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], z = r.p[i], l = Math.hypot(z[0] - a[0], z[1] - a[1]); for (let d = 0; d < l; d += 30) for (const e of [-1, 1]) { const x = a[0] + (z[0] - a[0]) * d / l - (z[1] - a[1]) / l * 44 * e, y = a[1] + (z[1] - a[1]) * d / l + (z[0] - a[0]) / l * 44 * e + 10; if (Math.hypot(x - v.x, y - v.y) < v.r * 1.02 && ok(x, y, 12)) add(x, y, pick(L.house), 1, Math.atan2(z[1] - a[1], z[0] - a[0])); } }
        for (let i = 0; i < v.r * 1.1; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * v.r * .92, x = v.x + Math.cos(a) * d, y = v.y + Math.sin(a) * d * .9; if (ok(x, y, 22) && !road(x, y, 26)) add(x, y, R() < .3 ? pick(L.barn) : pick(L.house)); }
      }
      // jardins et vergers en couronne
      for (let i = 0; i < 5 + v.r / 22; i++) { const a = R() * 6.28, d = v.r * (.95 + R() * .45) + 20, x = v.x + Math.cos(a) * d, y = v.y + Math.sin(a) * d, w = 60 + R() * 80, q = 50 + R() * 60; if (T(x, y) === 1 || T(x, y) === 3 || road(x, y, 46) || plots.some(o => Math.hypot(o.x - x, o.y - y) < 95)) continue; const orch = R() < .5; plots.push({ x, y, w, h: q, a: (R() - .5) * .5, k: orch ? 1 : 0, wall: R() < .75 }); if (orch) for (let u = -w / 2 + 14; u < w / 2 - 6; u += 24) for (let n = -q / 2 + 14; n < q / 2 - 4; n += 24) put(x + u, y + n, pick(L.oak), .42); }
      if (!bare0 && v.r > 180) for (let i = 0; i < v.r / 14; i++) { const a = R() * 6.28, d = R() * v.r, x = v.x + Math.cos(a) * d, y = v.y + Math.sin(a) * d; if (ok(x, y, 0) && !road(x, y, 18)) put(x, y, pick(L.oak), .6); }
    }
    for (const r of M.RIVERS) for (const w of M.ROADS) for (let i = 1; i < r.p.length; i++) for (let k = 1; k < w.p.length; k++) { const a = r.p[i - 1], b = r.p[i], c = w.p[k - 1], d = w.p[k], den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (!den) continue; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) bridges.push({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, a: Math.atan2(d[1] - c[1], d[0] - c[0]), w: r.w, m: w.main }); }
    items.sort((a, b) => a[0] - b[0]);
    // relief : pentes éclairées du nord-ouest, courbes tous les 10 m, hachures sur les pentes raides
    const q = 40, w = M.W / q, h = M.H / q, H = new Float32Array((w + 1) * (h + 1)); let lo = 1e9, hi = -1e9;
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const z = M.rawHeight(i * q, j * q); H[j * (w + 1) + i] = z; lo = Math.min(lo, z); hi = Math.max(hi, z); }
    const relief = cv(w, h), rg = relief.getContext('2d'), im = rg.createImageData(w, h), hach = [], cont = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = j * (w + 1) + i, gx = (H[k + 1] - H[k] + H[k + w + 2] - H[k + w + 1]) / 2 / q, gy = (H[k + w + 1] - H[k] + H[k + w + 2] - H[k + 1]) / 2 / q, a = clamp((gx + gy) * 5.4, -1, 1), t = (H[k] - lo) / (hi - lo + 1), o = (j * w + i) * 4, c = a > 0 ? P.light : P.dark;
      im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = a > 0 ? a * 125 + t * 20 : Math.min(180, -a * 158 + (1 - t) * 24);
      const sl = Math.hypot(gx, gy); if (sl > .055) for (let n = 0; n < Math.min(5, sl * 32); n++) hach.push([(i + R()) * q, (j + R()) * q, gx / sl, gy / sl, Math.min(1, sl * 6)]);
    }
    rg.putImageData(im, 0, 0);
    for (let z = Math.ceil(lo / 10) * 10; z < hi; z += 10) for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) {
      const i2 = Math.min(w, i + 2), j2 = Math.min(h, j + 2), A = H[j * (w + 1) + i], B = H[j * (w + 1) + i2], C = H[j2 * (w + 1) + i2], E = H[j2 * (w + 1) + i], p = [], e = (a, b, x1, y1, x2, y2) => { if ((a < z) !== (b < z)) { const t = (z - a) / (b - a); p.push((x1 + (x2 - x1) * t) * q, (y1 + (y2 - y1) * t) * q); } };
      e(A, B, i, j, i2, j); e(B, C, i2, j, i2, j2); e(E, C, i, j2, i2, j2); e(A, E, i, j, i, j2); for (let n = 0; n + 3 < p.length; n += 4) cont.push([p[n], p[n + 1], p[n + 2], p[n + 3], z % 50 ? 0 : 1]);
    }
    // sol : taches floues
    const gr = cv(M.W / 32, M.H / 32), gg = gr.getContext('2d'); gg.fillStyle = P.base; gg.fillRect(0, 0, gr.width, gr.height); for (let i = 0; i < 700; i++) { gg.globalAlpha = .1 + R() * .22; gg.fillStyle = pick(P.blot); gg.beginPath(); gg.ellipse(R() * gr.width, R() * gr.height, 4 + R() * 26, 4 + R() * 14, R() * 3, 0, 7); gg.fill(); }
    // rangement par kilomètre carré
    const cells = {}, cell = (n, x, y, o) => { const k = n + (x / 1000 | 0) + ',' + (y / 1000 | 0); (cells[k] || (cells[k] = [])).push(o); };
    items.forEach(o => cell('i', Math.max(0, o[1]), Math.max(0, o[0]), o)); hach.forEach(o => cell('h', o[0], o[1], o)); cont.forEach(o => cell('c', o[0], o[1], o));
    D = { P, sc, st, snow, strips, plots, bridges, items, cells, relief, ground: gr, dec: {}, bat, craters: 0 }; VOL.build(D);
  }
  // grain du papier et brins d'herbe
  let grain = null; function mkGrain() { grain = cv(256, 256); const g = grain.getContext('2d'), im = g.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = Math.random() < .5 ? 0 : 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = Math.random() * 20; } g.putImageData(im, 0, 0); }
  const near = (n, x0, y0, x1, y1) => { const o = []; for (let j = Math.max(0, Math.floor(y0 / 1000)); j <= Math.min(9, Math.floor(y1 / 1000)); j++) for (let i = Math.max(0, Math.floor(x0 / 1000)); i <= Math.min(12, Math.floor(x1 / 1000)); i++) { const c = D.cells[n + i + ',' + j]; if (c) for (const k of c) o.push(k); } return o; };
  const trace = (g, p) => { g.beginPath(); p.forEach((a, i) => i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); };
  // courbe douce pour routes et rivières
  const bend = (g, p) => { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1], b = p[i], c = p[i + 1], k = Math.min(.5, 130 / Math.hypot(b[0] - a[0], b[1] - a[1])), n = Math.min(.5, 130 / Math.hypot(c[0] - b[0], c[1] - b[1])); g.lineTo(b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k); g.quadraticCurveTo(b[0], b[1], b[0] + (c[0] - b[0]) * n, b[1] + (c[1] - b[1]) * n); } g.lineTo(p[p.length - 1][0], p[p.length - 1][1]); };

  function paint(g, x0, y0, w, h, s) { // dessine le rectangle demandé, en mètres, à s pixels par mètre
    const P = D.P, x1 = x0 + w, y1 = y0 + h, hit = (b, m) => b[0] < x1 + m && b[2] > x0 - m && b[1] < y1 + m && b[3] > y0 - m; g.setTransform(s, 0, 0, s, -x0 * s, -y0 * s); g.lineJoin = g.lineCap = 'round'; g.imageSmoothingQuality = 'high';
    g.drawImage(D.ground, 0, 0, M.W, M.H);
    for (const t of D.strips) if (hit(t.b, 4)) { trace(g, t.p); g.closePath(); g.globalAlpha = D.snow ? .6 : t.c[3] ? .92 : .74; g.fillStyle = t.c[0]; g.fill(); if (t.c[3]) { g.save(); g.clip(); g.strokeStyle = 'rgba(92,56,10,.4)'; g.lineWidth = 12; g.stroke(); g.restore(); } // blés mûrs : bord dans l'ombre
      g.globalAlpha = 1; g.strokeStyle = D.snow ? 'rgba(110,105,90,.16)' : 'rgba(78,74,34,.17)'; g.lineWidth = 2.2; g.stroke(); }
    if (s >= .5) for (const t of D.strips) if (hit(t.b, 4)) matiere(g, t, x0, y0, x1, y1, s);
    // sillons, calculés parallèles à chaque lanière
    const ink = [[], []]; for (const t of D.strips) if (t.c[1] && hit(t.b, 0)) {
      const c = Math.cos(t.a), n = Math.sin(t.a), pr = t.p.map(a => -a[0] * n + a[1] * c), step = (t.c[1] === 2 ? 6.5 : 9) * (s < .3 ? 2 : 1); g.strokeStyle = t.c[1] === 2 ? (D.snow ? 'rgba(92,80,60,.36)' : 'rgba(66,44,22,.2)') : D.snow ? 'rgba(150,140,110,.26)' : 'rgba(96,80,34,.12)'; g.lineWidth = t.c[1] === 2 ? 2.4 : 1.8; g.beginPath();
      for (let d = Math.ceil(Math.min(...pr) / step) * step; d < Math.max(...pr); d += step) { let a = -1e9, b = 1e9; const ox = -n * d, oy = c * d; const P4 = [...t.p.map((p, i) => [p, t.p[(i + 1) % t.p.length]])]; const cx = (t.b[0] + t.b[2]) / 2, cy = (t.b[1] + t.b[3]) / 2;
        for (const [p, q] of P4) { let ex = -(q[1] - p[1]), ey = q[0] - p[0]; if ((cx - p[0]) * ex + (cy - p[1]) * ey < 0) { ex = -ex; ey = -ey; } const den = c * ex + n * ey, num = (p[0] - ox) * ex + (p[1] - oy) * ey; if (Math.abs(den) < 1e-6) { if (num > 0) { b = -1e9; } continue; } const u = num / den; if (den > 0) a = Math.max(a, u); else b = Math.min(b, u); }
        if (b > a) { g.moveTo(ox + c * a, oy + n * a); g.lineTo(ox + c * b, oy + n * b); } } g.stroke(); if (s >= .5) { g.save(); g.translate(-1.6, -1.8); g.strokeStyle = D.snow ? 'rgba(255,255,255,.4)' : t.c[3] ? 'rgba(255,232,140,.3)' : 'rgba(236,214,150,.13)'; g.lineWidth = 1.5; g.stroke(); g.restore(); } }
    // touffes d'herbe, reproductibles d'un carreau à l'autre
    if (s > .3) { g.strokeStyle = P.grass; g.lineWidth = 1.3; g.beginPath(); for (let j = Math.floor(y0 / 13); j < y1 / 13; j++) for (let i = Math.floor(x0 / 15); i < x1 / 15; i++) { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; const f = v - Math.floor(v); if (f > .5) continue; const x = i * 15 + f * 26, y = j * 13 + (f * 97 % 1) * 13; g.moveTo(x, y); g.lineTo(x - 1.6, y - 4.5 - f * 4); g.moveTo(x + 1, y); g.lineTo(x + 2.6, y - 4 - f * 5); } g.stroke(); }
    for (const wd of M.WOODS) { g.save(); g.translate(16, 14); trace(g, wd.p); g.closePath(); for (const [l, a] of [[74, .05], [48, .07], [24, .1]]) { g.strokeStyle = D.snow ? `rgba(70,84,110,${a})` : `rgba(20,24,8,${a * 1.5})`; g.lineWidth = l; g.stroke(); } g.restore(); trace(g, wd.p); g.closePath(); g.fillStyle = P.wood; g.globalAlpha = .7; g.fill(); g.globalAlpha = 1; }
    for (const v of M.VILLAGES) if (hit([v.x - v.r * 1.3, v.y - v.r * 1.3, v.x + v.r * 1.3, v.y + v.r * 1.3], 0)) { const q = g.createRadialGradient(v.x, v.y, v.r * .3, v.x, v.y, v.r * 1.2); q.addColorStop(0, D.snow ? 'rgba(178,166,142,.75)' : 'rgba(188,168,118,.75)'); q.addColorStop(1, 'rgba(150,150,90,0)'); g.fillStyle = q; g.beginPath(); g.arc(v.x, v.y, v.r * 1.2, 0, 7); g.fill(); }
    for (const p of D.plots) if (hit([p.x - 90, p.y - 90, p.x + 90, p.y + 90], 0)) { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.k ? (D.snow ? '#dfe3e2' : '#8d9b55') : D.snow ? '#cfccc0' : '#8f7a4c'; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); if (!p.k) { for (let u = -p.h / 2 + 5; u < p.h / 2 - 2; u += 7) { g.fillStyle = D.snow ? 'rgba(245,247,247,.7)' : ['#7f9a4a', '#a0a452', '#6f8a45'][Math.abs(u | 0) % 3]; g.fillRect(-p.w / 2 + 4, u, p.w - 8, 3.4); } } if (p.wall) { g.strokeStyle = 'rgba(30,26,18,.35)'; g.lineWidth = 5; g.strokeRect(-p.w / 2 + 2.5, -p.h / 2 + 2.5, p.w, p.h); g.strokeStyle = '#cbbf9f'; g.lineWidth = 3.6; g.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h); g.strokeStyle = D.snow ? '#f7f9f9' : '#e6dcc0'; g.lineWidth = 1.4; g.strokeRect(-p.w / 2, -p.h / 2 - .8, p.w, p.h); } g.restore(); }
    g.save(); g.scale(6, 6); g.fillStyle = g.createPattern(wash || mkWash(), 'repeat'); g.fillRect(x0 / 6, y0 / 6, w / 6, h / 6); g.restore();
    g.drawImage(D.relief, 0, 0, M.W, M.H);
    if (s > .3) { g.strokeStyle = D.snow ? 'rgba(60,72,92,.2)' : 'rgba(64,48,22,.2)'; g.lineWidth = 1.5; g.beginPath(); for (const o of near('h', x0 - 30, y0 - 30, x1 + 30, y1 + 30)) { const l = 9 + 12 * o[4]; g.moveTo(o[0], o[1]); g.lineTo(o[0] - o[2] * l, o[1] - o[3] * l); } g.stroke(); }
    if (VUE.F === 1) for (const b of [0, 1]) { g.strokeStyle = b ? 'rgba(98,62,26,.42)' : 'rgba(98,62,26,.24)'; g.lineWidth = b ? 3 : 2; g.beginPath(); for (const o of near('c', x0 - 90, y0 - 90, x1 + 90, y1 + 90)) if (o[4] === b) { g.moveTo(o[0], o[1]); g.lineTo(o[2], o[3]); } g.stroke(); }
    // cours d'eau : berge, eau profonde, reflets
    for (const r of M.RIVERS) for (const [c, l] of D.snow ? [['rgba(96,88,70,.5)', 26], ['#f2f4f4', 15], ['#7d97a6', 0], ['#93acb8', -r.w * .35], ['rgba(232,243,246,.55)', -r.w * .8]] : [['rgba(66,72,34,.55)', 26], ['#b9ab7a', 9], ['#3a5f6c', 0], ['#45727f', -r.w * .28], ['#528492', -r.w * .55], ['#629aa6', -r.w * .82]]) { bend(g, r.p); g.strokeStyle = c; g.lineWidth = Math.max(3, r.w + l); g.stroke(); }
    if (s >= 1) for (const r of M.RIVERS) rive(g, r, x0, y0, x1, y1);
    for (const r of M.ROADS) { bend(g, r.p); g.strokeStyle = 'rgba(74,58,28,.42)'; g.lineWidth = r.main ? 34 : 20; g.stroke(); }
    for (const r of M.ROADS) { bend(g, r.p); g.strokeStyle = P.road; g.lineWidth = r.main ? 26 : 14; g.stroke(); }
    for (const r of M.ROADS) { bend(g, r.p); g.strokeStyle = P.rut; g.lineWidth = r.main ? 15 : 8; g.stroke(); g.strokeStyle = P.road; g.lineWidth = r.main ? 11 : 5; g.stroke(); }
    if (s >= 1) for (const r of M.ROADS) chemin(g, r, x0, y0, x1, y1);
    for (const b of D.bridges) if (hit([b.x, b.y, b.x, b.y], 160)) { const l = b.w / 2 + 22, q = b.m ? 17 : 11; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = 'rgba(20,30,35,.4)'; g.fillRect(-l, -q + 5, l * 2, q * 2 + 5); g.fillStyle = '#c9bb98'; g.fillRect(-l, -q, l * 2, q * 2); g.fillStyle = P.road; g.fillRect(-l - 10, -q + 5, l * 2 + 20, q * 2 - 10); g.fillStyle = '#e8dcbd'; g.fillRect(-l, -q, l * 2, 3.5); g.fillRect(-l, q - 3.5, l * 2, 3.5); g.fillStyle = 'rgba(60,46,28,.5)'; for (let u = -l; u < l; u += 11) { g.fillRect(u, -q, 1.2, 3.5); g.fillRect(u, q - 3.5, 1.2, 3.5); } g.restore(); }
    for (const t of M.SC.works || []) works(g, t);
    for (const k in D.dec) if (k[0] === 'k') { const [i, j] = k.slice(1).split(',').map(Number); if (hit([i * 500, j * 500, i * 500 + 500, j * 500 + 500], 40)) for (const d of D.dec[k]) stamp(g, d); }
    // décor debout, du fond vers l'avant
    const it = near('i', x0 - 95, y0 - 25, x1 + 95, y1 + 280).filter(o => o[1] > x0 - 95 && o[1] < x1 + 95 && o[0] > y0 - 25 && o[0] < y1 + 280).sort((a, b) => a[0] - b[0]);
    const nu = VOL.on && s > S0; // en vue inclinée, le décor est dressé par volumes.js : le sol ne garde que les ombres
    if (nu) { g.fillStyle = 'rgba(18,24,20,.36)'; for (const o of it) if (o[2].bat) VOL.ombre(g, o); }
    for (const [y, x, p, z] of it) if (p.s && !(nu && p.bat)) { g.save(); g.transform(z, 0, -.62 * z, -p.len * z, x, y); g.drawImage(p.s, 0, 0, p.s.width, p.s.height, -p.w / 2, -(p.h - p.foot), p.w, p.h); g.restore(); }
    if (!nu) for (const [y, x, p, z] of it) g.drawImage(p.c, x - p.w / 2 * z, y - (p.h - p.foot) * z / VUE.F, p.w * z, p.h * z / VUE.F); // debout : allongés pour paraître droits une fois la vue inclinée
    g.setTransform(1, 0, 0, 1, 0, 0); if (!grain) mkGrain(); g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, w * s, h * s);
  }
  // Tirages reproductibles d'un carreau à l'autre : la même graine donne toujours le même brin au même endroit
  const tir = n => { let q = Math.floor(Math.abs(Math.sin(n) * 43758.5453) % 1 * 2147483000) + 1; return () => (q = q * 16807 % 2147483647) / 2147483647; };
  function matiere(g, t, x0, y0, x1, y1, s) { // épis, chaume, mottes ou fleurs selon la culture, puis un liseré d'herbe autour du champ
    const pas = 46, a = Math.max(t.b[0], x0 - pas), b = Math.min(t.b[2], x1 + pas), c = Math.max(t.b[1], y0 - pas), d = Math.min(t.b[3], y1 + pas), ble = t.c[3], lab = t.c[1] === 2, pre = !t.c[1];
    const C = D.snow ? [['rgba(120,112,92,.3)', 1], ['rgba(255,255,255,.55)', 2]] : ble ? [['rgba(120,76,14,.3)', 1], ['rgba(255,226,120,.42)', 1], ['rgba(166,116,24,.28)', 2]] : lab ? [['rgba(44,28,12,.3)', 2], ['rgba(190,154,104,.22)', 2]] : pre ? [['rgba(40,56,18,.3)', 1], ['rgba(190,200,96,.3)', 1], ['rgba(250,240,200,.65)', 3], ['rgba(214,84,52,.6)', 3]] : [['rgba(44,56,18,.28)', 1], ['rgba(178,184,84,.28)', 1]];
    g.save(); trace(g, t.p); g.closePath(); g.clip(); const co = Math.cos(t.a), si = Math.sin(t.a);
    for (const [k, [col, sorte]] of C.entries()) { if (s < 1 && sorte === 1) continue; /* de loin, les brins ne se voient pas */ g.fillStyle = g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath();
      for (let j = Math.floor(c / pas); j * pas < d; j++) for (let i = Math.floor(a / pas); i * pas < b; i++) { const q = tir(i * 12.9898 + j * 78.233 + k * 37.7), n = sorte === 3 ? (q() < .3 ? 7 : 0) : s < 1 ? 4 : ble ? 9 : 6; for (let m = 0; m < n; m++) { const x = (i + q()) * pas, y = (j + q()) * pas, l = 2.4 + q() * 4.5; if (sorte === 1) { g.moveTo(x, y); g.lineTo(x + co * l * .5 - si * l * .4, y - l); } else { const r = sorte === 3 ? 1.6 : 1 + q() * 1.7; g.moveTo(x + r, y); g.ellipse(x, y, r * 1.4, r, 0, 0, 7); } } }
      sorte === 1 ? g.stroke() : g.fill(); }
    trace(g, t.p); g.closePath(); g.strokeStyle = D.snow ? 'rgba(130,124,104,.22)' : 'rgba(74,86,32,.5)'; g.lineWidth = 9; g.stroke(); g.strokeStyle = D.snow ? 'rgba(255,255,255,.4)' : 'rgba(150,158,70,.4)'; g.lineWidth = 3.5; g.stroke(); g.restore();
  }
  // semis le long d'une ligne : f(x, y, tangente, tirage)
  function semis(p, pas, x0, y0, x1, y1, f) { for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / l, n = (b[1] - a[1]) / l; for (let d = Math.min(70, l / 3); d < l - Math.min(70, l / 3); d += pas) { const x = a[0] + c * d, y = a[1] + n * d; if (x > x0 - 50 && x < x1 + 50 && y > y0 - 50 && y < y1 + 50) f(x, y, c, n, tir(x * .71 + y * 1.37)); } } }
  function chemin(g, r, x0, y0, x1, y1) { // herbe au milieu, cailloux, flaques et bas-côtés irréguliers
    const w = r.main ? 13 : 7; semis(r.p, 11, x0, y0, x1, y1, (x, y, c, n, q) => {
      for (const e of [-1, 1]) { const o = (w + 1 + q() * 5) * e; g.fillStyle = D.snow ? 'rgba(236,240,240,.8)' : q() < .5 ? 'rgba(96,104,42,.55)' : 'rgba(128,132,60,.5)'; g.beginPath(); g.ellipse(x - n * o + q() * 6, y + c * o, 3 + q() * 4, 2 + q() * 2.6, Math.atan2(n, c), 0, 7); g.fill(); }
      if (!r.main && q() < .75) { g.fillStyle = D.snow ? 'rgba(240,243,243,.7)' : 'rgba(112,116,52,.5)'; g.beginPath(); g.ellipse(x, y, 5, 1.4, Math.atan2(n, c), 0, 7); g.fill(); }
      for (let i = 0; i < 2; i++) { const o = (q() - .5) * w * 1.7, u = q() * 10; g.fillStyle = q() < .5 ? 'rgba(70,50,26,.3)' : 'rgba(255,240,205,.4)'; g.fillRect(x + c * u - n * o, y + n * u + c * o, 1.6, 1.2); }
      if (D.sc.meteo !== 'clair' && q() < .06) { g.save(); g.translate(x - n * w * .35, y + c * w * .35); g.rotate(Math.atan2(n, c)); g.fillStyle = 'rgba(66,60,48,.55)'; g.beginPath(); g.ellipse(0, 0, 10, 3, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(196,212,220,.6)'; g.beginPath(); g.ellipse(-1, -.6, 7, 1.7, 0, 0, 7); g.fill(); g.restore(); } });
  }
  function rive(g, r, x0, y0, x1, y1) { // courant, rides claires, roseaux et grève
    semis(r.p, 15, x0, y0, x1, y1, (x, y, c, n, q) => { const h = r.w / 2, t = Math.atan2(n, c);
      for (let i = 0; i < 2; i++) { const o = (q() - .5) * r.w * .78, l = 7 + q() * 13; g.strokeStyle = q() < .5 ? 'rgba(214,236,238,.34)' : 'rgba(20,46,56,.26)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - n * o, y + c * o); g.quadraticCurveTo(x - n * o + c * l * .5 - n * 1.6, y + c * o + n * l * .5 + c * 1.6, x - n * o + c * l, y + c * o + n * l); g.stroke(); }
      for (const e of [-1, 1]) { if (q() < .5) { g.fillStyle = D.snow ? 'rgba(250,252,252,.85)' : 'rgba(206,190,140,.6)'; g.beginPath(); g.ellipse(x - n * (h + 3) * e, y + c * (h + 3) * e, 6 + q() * 5, 2.4, t, 0, 7); g.fill(); }
        if (q() < .42) { const X = x - n * (h - 1) * e, Y = y + c * (h - 1) * e; g.strokeStyle = D.snow ? 'rgba(134,120,84,.8)' : q() < .5 ? 'rgba(70,92,36,.9)' : 'rgba(134,146,62,.9)'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < 5; i++) { const u = X + (q() - .5) * 11, v = Y + (q() - .5) * 4; g.moveTo(u, v); g.lineTo(u + (q() - .5) * 3, v - 7 - q() * 7); } g.stroke(); } } });
  }
  let wash = null; function mkWash() { // touches de pinceau larges, sans couture, qui fondent les champs entre eux
    const N = 320, c = cv(N, N), g = c.getContext('2d'); let s = 77; const Q = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { const x = Q() * N, y = Q() * N, a = 3 + Q() * 16, b = 1.5 + Q() * 5, t = -.5 + Q() * .9; g.fillStyle = Q() < .5 ? `rgba(58,52,26,${.02 + Q() * .055})` : `rgba(246,232,186,${.02 + Q() * .06})`; for (const u of [-N, 0, N]) for (const v of [-N, 0, N]) if (x + u > -20 && x + u < N + 20 && y + v > -20 && y + v < N + 20) { g.beginPath(); g.ellipse(x + u, y + v, a, b, t, 0, 7); g.fill(); } } return wash = c;
  }
  function works(g, t) { // retranchements : tranchée et parapet de terre, ou mur crénelé
    const p = t.p; if (t.k === 'mur') { trace(g, p); g.strokeStyle = 'rgba(25,22,16,.4)'; g.lineWidth = 13; g.save(); g.translate(5, 5); g.stroke(); g.restore(); g.strokeStyle = '#a99c7c'; g.lineWidth = 11; g.stroke(); g.strokeStyle = D.snow ? '#f6f8f9' : '#ddd1b0'; g.lineWidth = 5.5; g.stroke(); g.setLineDash([3, 15]); g.lineCap = 'butt'; g.strokeStyle = '#4a4032'; g.lineWidth = 9; g.stroke(); g.setLineDash([]); g.lineCap = 'round'; return; }
    trace(g, p); g.strokeStyle = 'rgba(40,30,16,.3)'; g.lineWidth = 34; g.stroke(); g.strokeStyle = D.snow ? '#a08f72' : '#a98a58'; g.lineWidth = 24; g.stroke(); g.strokeStyle = '#4c3820'; g.lineWidth = 9; g.stroke(); g.strokeStyle = 'rgba(224,200,140,.8)'; g.lineWidth = 5; g.setLineDash([4, 9]); g.save(); const a = p[0], b = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = t.f || 1; g.translate((b[1] - a[1]) / l * 9 * s, -(b[0] - a[0]) / l * 9 * s); g.stroke(); g.restore(); g.setLineDash([]);
  }
  // traces laissées par le combat
  function stamp(g, d) {
    g.save(); g.translate(d.x, d.y);
    if (d.k === 'trou') { const r = d.r; g.fillStyle = 'rgba(70,50,26,.35)'; g.beginPath(); g.ellipse(0, 0, r * 1.7, r * 1.1, 0, 0, 7); g.fill(); g.fillStyle = '#4a3820'; g.beginPath(); g.ellipse(0, 0, r, r * .62, 0, 0, 7); g.fill(); g.fillStyle = '#2c2012'; g.beginPath(); g.ellipse(r * .1, -r * .08, r * .66, r * .36, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(214,190,140,.45)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, r * .04, r * 1.02, r * .64, 0, .3, 2.6); g.stroke(); }
    else if (d.s) { g.rotate(d.a); g.drawImage(d.s, -d.w / 2, -d.h / 2, d.w, d.h); }
    g.restore();
  }

  // ---------- Carreaux ----------
  const LV = [{ s: .5, m: 1000 }, { s: 1, m: 500 }, { s: 1.7, m: 500 }]; let tiles0 = new Map(), base = null, tick = 0;
  function build() { VUE.build(); describe(); for (const t of tiles0.values()) VUE.free(t); tiles0 = new Map(); VUE.cultures(cultures()); base = cv(M.W * S0, M.H * S0); paint(base.getContext('2d'), 0, 0, M.W, M.H, S0); return base; }
  function cultures() { // hauteur des récoltes, sur un plan au 1/8 : blé haut, cultures basses, rien sur les routes, les eaux, les bois et les villages
    const c = cv(M.W / 8, M.H / 8), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); if (D.snow) return c; g.setTransform(1 / 8, 0, 0, 1 / 8, 0, 0); g.lineJoin = g.lineCap = 'round';
    for (const t of D.strips) { trace(g, t.p); g.closePath(); g.fillStyle = t.c[3] ? '#fff' : '#000'; g.fill(); g.strokeStyle = '#000'; g.lineWidth = 14; g.stroke(); }
    g.fillStyle = g.strokeStyle = '#000'; for (const w of M.WOODS) { trace(g, w.p); g.closePath(); g.lineWidth = 70; g.fill(); g.stroke(); } for (const v of M.VILLAGES) { g.beginPath(); g.arc(v.x, v.y, v.r * 1.12, 0, 7); g.fill(); } for (const p of D.plots) { g.beginPath(); g.arc(p.x, p.y, Math.hypot(p.w, p.h) / 2 + 8, 0, 7); g.fill(); }
    for (const r of M.ROADS) { bend(g, r.p); g.lineWidth = r.main ? 58 : 34; g.stroke(); } for (const r of M.RIVERS) { bend(g, r.p); g.lineWidth = r.w + 60; g.stroke(); } for (const t of M.SC.works || []) { trace(g, t.p); g.lineWidth = 70; g.stroke(); } return c;
  }
  function decal(d) { // ajoute la trace aux carreaux déjà peints et la garde pour les suivants
    if (!D) return; const k = 'k' + (d.x / 500 | 0) + ',' + (d.y / 500 | 0), l = D.dec[k] || (D.dec[k] = []); if (l.length > 160) return; l.push(d);
    const on = (c, x, y, s) => { const g = c.getContext('2d'); g.setTransform(s, 0, 0, s, -x * s, -y * s); stamp(g, d); c.sale = 1; }; on(base, 0, 0, S0);
    for (const t of tiles0.values()) if (d.x > t.x - 20 && d.y > t.y - 20 && d.x < t.x + t.m + 20 && d.y < t.y + t.m + 20) on(t.c, t.x, t.y, t.s);
  }
  let gen = 0; function draw3(g, cam, vw, vh, dpr, A) { // vue inclinée : choisit et peint les carreaux visibles, puis les pose sur le relief
    const need = cam.z * dpr, L = need > 1 && !VUE.lent ? LV[2] : need > .5 ? LV[1] : need > .27 || cam.z > .1 && vw * vh / cam.z / cam.z < 5e7 ? LV[0] : null; tick++; if (gen !== VUE.gen) { gen = VUE.gen; tiles0 = new Map(); }
    if (!L) return VUE.draw(g, base, S0, null, dpr, A);
    const c = [[0, 60], [vw, 60], [0, vh], [vw, vh], [vw / 2, 60], [vw / 2, vh]].map(p => VUE.inv(p[0], p[1])), X = c.map(p => p[0]), Y = c.map(p => p[1]), at = (v, m) => clamp(Math.floor(v / L.m), 0, Math.ceil(m / L.m) - 1), x0 = at(Math.min(...X) - 60, M.W), x1 = at(Math.max(...X) + 60, M.W), y0 = at(Math.min(...Y) - 120, M.H), y1 = at(Math.max(...Y) + 160, M.H), vis = [], todo = [], t0 = performance.now();
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const k = L.s + ':' + i + ',' + j, t = tiles0.get(k), x = i * L.m, y = j * L.m; if (t) { t.t = tick; vis.push(t); } else todo.push([Math.hypot(x + L.m / 2 - cam.x, y + L.m / 2 - cam.y), k, x, y]); }
    todo.sort((a, b) => a[0] - b[0]); for (const [, k, x, y] of todo) { const w = Math.min(L.m, M.W - x), h = Math.min(L.m, M.H - y), q = cv(w * L.s, h * L.s), t = { c: q, x, y, w, h, m: L.m, s: L.s, t: tick }; paint(q.getContext('2d'), x, y, w, h, L.s); tiles0.set(k, t); vis.push(t); if (performance.now() - t0 > 7) break; }
    VUE.draw(g, base, S0, vis, dpr, A);
    const gros = [...tiles0.values()].filter(t => t.s > 1.5).length, max = 84 - gros; if (tiles0.size > max) { const o = [...tiles0].sort((a, b) => a[1].t - b[1].t); for (let i = 0; i < o.length - max + 10; i++) { if (o[i][1].t === tick) break; VUE.free(o[i][1]); tiles0.delete(o[i][0]); } }
  }
  function draw(g, cam, vw, vh, dpr, A) {
    if (VUE.on) return draw3(g, cam, vw, vh, dpr, A);
    const X = x => Math.round(((x - cam.x) * cam.z + vw / 2) * dpr) / dpr, Y = y => Math.round(((y - cam.y) * cam.z + vh / 2) * dpr) / dpr, need = cam.z * dpr, L = need > .6 ? LV[1] : need > .29 ? LV[0] : null; g.imageSmoothingQuality = 'medium'; tick++;
    if (!L) { g.drawImage(base, X(0), Y(0), M.W * cam.z, M.H * cam.z); return; }
    const x0 = Math.max(0, Math.floor((cam.x - vw / 2 / cam.z) / L.m)), x1 = Math.min(Math.ceil(M.W / L.m) - 1, Math.floor((cam.x + vw / 2 / cam.z) / L.m)), y0 = Math.max(0, Math.floor((cam.y - vh / 2 / cam.z) / L.m)), y1 = Math.min(Math.ceil(M.H / L.m) - 1, Math.floor((cam.y + vh / 2 / cam.z) / L.m)); const t0 = performance.now(), todo = [];
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const k = L.s + ':' + i + ',' + j, t = tiles0.get(k), x = i * L.m, y = j * L.m, a = X(x), b = Y(y), w = X(Math.min(M.W, x + L.m)) - a, h = Y(Math.min(M.H, y + L.m)) - b;
      if (t) { t.t = tick; g.drawImage(t.c, a, b, w, h); } else { g.drawImage(base, x * S0, y * S0, Math.min(L.m, M.W - x) * S0, Math.min(L.m, M.H - y) * S0, a, b, w, h); todo.push([Math.hypot(x + L.m / 2 - cam.x, y + L.m / 2 - cam.y), k, x, y]); }
    }
    todo.sort((a, b) => a[0] - b[0]); for (const [, k, x, y] of todo) { const w = Math.min(L.m, M.W - x), h = Math.min(L.m, M.H - y), c = cv(w * L.s, h * L.s); paint(c.getContext('2d'), x, y, w, h, L.s); tiles0.set(k, { c, x, y, m: L.m, s: L.s, t: tick }); if (performance.now() - t0 > 7) break; }
    if (tiles0.size > 70) { const o = [...tiles0].sort((a, b) => a[1].t - b[1].t); for (let i = 0; i < o.length - 60; i++) { if (o[i][1].t === tick) break; tiles0.delete(o[i][0]); } }
    return todo.length;
  }
  window.MAP = { build, draw, decal, get base() { return base; }, S0, get houses() { return D ? D.bat : []; }, cv };
})();
