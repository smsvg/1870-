// Décor en volume de la vue inclinée : maisons, églises et murs sont de vrais solides, arbres et haies se dressent sur le relief.
// terrain.js décrit le décor (VOL.build), relief.js le dessine juste après le sol (VOL.draw). Le sol peint ne garde que les ombres.
(function () {
  'use strict';
  const M = MLT, NA = 12, NB = 9, G2 = 1024; let R0 = 1; const R = () => (R0 = R0 * 16807 % 2147483647) / 2147483647;
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  let A = null; // { planche, matieres, sprites, ys, solides, n, neige } ; g : objets de la carte graphique, refaits si elle les perd

  // ---------- Matières : façades, pignons, toits, pierre ----------
  const Z = {}; // nom : [u0, v0, u1, v1]
  function matieres(st, snow) {
    const c = cv(G2, G2), g = c.getContext('2d'); R0 = 4242; let X = 2, Y = 2, L = 0; g.lineCap = g.lineJoin = 'round';
    const zone = (n, w, h, f) => { if (X + w > G2) { X = 2; Y += L + 6; L = 0; } g.save(); g.translate(X, Y); g.save(); g.beginPath(); g.rect(-2, -2, w + 4, h + 4); g.clip(); f(w, h); g.restore(); g.restore(); Z[n] = [(X + .5) / G2, (Y + .5) / G2, (X + w - .5) / G2, (Y + h - .5) / G2]; X += w + 6; L = Math.max(L, h); };
    const mur = { alsace: '#efe5ce', lorraine: '#dccaa5', beauce: '#d5c9b1' }[st] || '#dccaa5', bois = st === 'alsace' ? '#5a3a22' : null;
    const enduit = (w, h, col) => { g.fillStyle = col; g.fillRect(-2, -2, w + 4, h + 4); for (let i = 0; i < w * h / 90; i++) { g.fillStyle = R() < .5 ? 'rgba(90,66,40,.09)' : 'rgba(255,250,235,.16)'; g.fillRect(R() * w, R() * h, 3 + R() * 9, 1.5 + R() * 3); } g.fillStyle = 'rgba(60,45,30,.28)'; g.fillRect(-2, h - 7, w + 4, 9); g.fillStyle = 'rgba(40,24,14,.3)'; g.fillRect(-2, -2, w + 4, 7); };
    const bord = (w, h) => { g.strokeStyle = 'rgba(44,28,16,.75)'; g.lineWidth = 2.6; g.strokeRect(.5, .5, w - 1, h - 1); };
    const fen = (x, y, k, vol) => { g.fillStyle = vol; g.fillRect(x - 11 * k, y, 22 * k, 19 * k); g.strokeStyle = 'rgba(30,20,12,.45)'; g.lineWidth = 1; g.strokeRect(x - 11 * k, y, 22 * k, 19 * k); g.fillStyle = '#2a2320'; g.fillRect(x - 5 * k, y, 10 * k, 19 * k); g.fillStyle = 'rgba(190,212,224,.6)'; g.fillRect(x - 5 * k, y + 1, 4 * k, 8 * k); g.fillStyle = 'rgba(255,248,230,.6)'; g.fillRect(x - .7 * k, y, 1.4 * k, 19 * k); if (snow) { g.fillStyle = '#f6f8f9'; g.fillRect(x - 11 * k, y + 18 * k, 22 * k, 3 * k); } };
    const porte = (x, h, k, col) => { g.fillStyle = '#c9b48a'; g.fillRect(x - 9 * k, h - 32 * k, 18 * k, 32 * k); g.fillStyle = col; g.fillRect(x - 7 * k, h - 29 * k, 14 * k, 29 * k); g.fillStyle = 'rgba(255,220,160,.3)'; g.fillRect(x - 5 * k, h - 26 * k, 4 * k, 22 * k); };
    const pans = (w, h, n) => { if (!bois) return; g.strokeStyle = bois; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= n; i++) { const x = 2 + (w - 4) * i / n; g.moveTo(x, 0); g.lineTo(x, h); if (i < n && i % 2 === 0) { g.moveTo(x, h * .52); g.lineTo(x + w / n, h); } } g.moveTo(0, h * .5); g.lineTo(w, h * .5); g.moveTo(0, 2); g.lineTo(w, 2); g.stroke(); };
    ['#5e7a63', '#7b4a34', '#6d7f8c', '#8b8468'].forEach((v, i) => zone('f' + i, 250, 72, (w, h) => { enduit(w, h, mur); pans(w, h, 8); const p = 1 + i % 4; for (let k = 0; k < 6; k++) { if (k !== p) fen(22 + k * 41, 40, .95, v); fen(22 + k * 41, 9, .95, v); } porte(22 + p * 41, h, 1, ['#4a2f1c', '#5b3a22', '#3b4a3a', '#6a4326'][i]); bord(w, h); }));
    zone('gr', 250, 72, (w, h) => { enduit(w, h, st === 'beauce' ? '#c6b691' : '#cbb48a'); pans(w, h, 5); g.fillStyle = '#4a2f1c'; g.fillRect(98, 16, 54, 56); g.strokeStyle = '#8a6540'; g.lineWidth = 3; g.strokeRect(98, 16, 54, 56); g.beginPath(); g.moveTo(125, 16); g.lineTo(125, 72); g.moveTo(98, 16); g.lineTo(125, 72); g.lineTo(152, 16); g.stroke(); for (const x of [40, 210]) { g.fillStyle = '#2a2320'; g.fillRect(x - 4, 22, 8, 16); } bord(w, h); });
    // pignon : le mur va jusqu'au faîte, le maillage ne garde que le triangle
    for (let i = 0; i < 2; i++) zone('p' + i, 130, 130, (w, h) => { enduit(w, h, mur); const y = h * .54; g.save(); g.translate(0, y); pans(w, h - y, 4); g.restore(); if (bois) { g.strokeStyle = bois; g.lineWidth = 4; g.beginPath(); g.moveTo(w * .22, y * .56); g.lineTo(w * .78, y * .56); g.moveTo(w / 2, 0); g.lineTo(w / 2, y); g.moveTo(w * .26, y); g.lineTo(w / 2, y * .3); g.lineTo(w * .74, y); g.moveTo(2, y); g.lineTo(w / 2, 2); g.lineTo(w - 2, y); g.stroke(); } fen(w * .3, y + 14, 1, i ? '#7b4a34' : '#5e7a63'); fen(w * .7, y + 14, 1, i ? '#7b4a34' : '#5e7a63'); fen(w / 2, y * .6, .8, i ? '#7b4a34' : '#5e7a63'); g.strokeStyle = 'rgba(44,28,16,.75)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(1, h); g.lineTo(1, y); g.lineTo(w / 2, 1); g.lineTo(w - 1, y); g.lineTo(w - 1, h); g.stroke(); });
    const toit = (n, col) => zone(n, 250, 84, (w, h) => { g.fillStyle = col; g.fillRect(-2, -2, w + 4, h + 4); for (let y = 0, j = 0; y < h; y += 7, j++) { for (let x = -(j % 2) * 5; x < w; x += 10) { const v = R(); g.fillStyle = v < .4 ? `rgba(255,214,160,${.06 + v * .3})` : `rgba(34,12,6,${(v - .4) * .3})`; g.fillRect(x, y, 9.4, 6.4); } g.fillStyle = 'rgba(30,12,6,.34)'; g.fillRect(-2, y + 6, w + 4, 1.4); }
      const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(255,232,190,.2)'); d.addColorStop(1, 'rgba(30,12,6,.2)'); g.fillStyle = d; g.fillRect(-2, -2, w + 4, h + 4); if (snow) { g.fillStyle = 'rgba(246,248,249,.94)'; g.beginPath(); g.moveTo(-2, -2); g.lineTo(w + 2, -2); g.lineTo(w + 2, h - 8); for (let x = w; x > -8; x -= 9) g.lineTo(x, h - 4 - R() * 12); g.fill(); } g.fillStyle = snow ? '#fff' : 'rgba(255,220,176,.4)'; g.fillRect(-2, -2, w + 4, 5); g.strokeStyle = 'rgba(44,20,10,.75)'; g.lineWidth = 2.6; g.strokeRect(.5, .5, w - 1, h - 1); });
    (st === 'beauce' ? ['#66717f', '#737d89', '#96614a', '#5d6877'] : ['#b05c40', '#bb6b48', '#a1563e', '#97533f']).forEach((q, i) => toit('t' + i, q)); toit('ar', '#566171');
    zone('eg', 250, 80, (w, h) => { enduit(w, h, '#ddd0b2'); for (let i = 0; i < 5; i++) { const x = 28 + i * 48; g.fillStyle = 'rgba(80,60,40,.3)'; g.fillRect(x + 20, 0, 8, h); g.fillStyle = '#e9dfc4'; g.beginPath(); g.arc(x, 26, 10, Math.PI, 0); g.lineTo(x + 10, 62); g.lineTo(x - 10, 62); g.fill(); g.fillStyle = '#2f3f50'; g.beginPath(); g.arc(x, 27, 7, Math.PI, 0); g.lineTo(x + 7, 59); g.lineTo(x - 7, 59); g.fill(); g.fillStyle = 'rgba(210,170,90,.5)'; g.fillRect(x - 1, 20, 2, 39); } bord(w, h); });
    zone('to', 90, 200, (w, h) => { enduit(w, h, '#e4d8bb'); for (const y of [64, 128]) { g.fillStyle = '#c4b590'; g.fillRect(0, y, w, 6); } g.fillStyle = '#2f3438'; for (const x of [28, 62]) { g.beginPath(); g.arc(x, 24, 8, Math.PI, 0); g.lineTo(x + 8, 52); g.lineTo(x - 8, 52); g.fill(); } g.fillStyle = '#f6f1e2'; g.beginPath(); g.arc(45, 98, 15, 0, 7); g.fill(); g.strokeStyle = '#3a2a1a'; g.lineWidth = 2.5; g.stroke(); g.beginPath(); g.moveTo(45, 98); g.lineTo(45, 87); g.moveTo(45, 98); g.lineTo(53, 101); g.stroke(); g.fillStyle = '#4a2f1c'; g.beginPath(); g.arc(45, 172, 12, Math.PI, 0); g.lineTo(57, 200); g.lineTo(33, 200); g.fill(); bord(w, h); });
    zone('ch', 250, 90, (w, h) => { enduit(w, h, '#e4d8bd'); for (const y of [8, 38]) for (let i = 0; i < 7; i++) fen(20 + i * 35, y, .9, '#f2ead6'); g.fillStyle = '#c3b592'; g.fillRect(0, 32, w, 3); porte(125, h, 1, '#4a2f1c'); bord(w, h); });
    zone('pi', 160, 24, (w, h) => { g.fillStyle = '#c3b794'; g.fillRect(-2, -2, w + 4, h + 4); for (let y = 0, j = 0; y < h; y += 6, j++) for (let x = -(j % 2) * 7; x < w; x += 14) { g.fillStyle = `rgba(${R() < .5 ? '70,56,36' : '255,246,220'},${R() * .3})`; g.fillRect(x, y, 13, 5.2); } });
    zone('te', 160, 24, (w, h) => { g.fillStyle = snow ? '#a8967a' : '#9a7a4a'; g.fillRect(-2, -2, w + 4, h + 4); for (let i = 0; i < 160; i++) { g.fillStyle = R() < .5 ? 'rgba(60,40,18,.35)' : 'rgba(222,196,140,.35)'; g.fillRect(R() * w, R() * h, 2 + R() * 7, 1.5 + R() * 3); } });
    zone('br', 40, 24, (w, h) => { g.fillStyle = '#9a6048'; g.fillRect(-2, -2, w + 4, h + 4); g.fillStyle = 'rgba(40,16,8,.4)'; for (let y = 5; y < h; y += 6) g.fillRect(-2, y, w + 4, 1.4); });
    zone('ne', 12, 12, (w, h) => { g.fillStyle = snow ? '#f6f8f9' : '#e2d8bc'; g.fillRect(-2, -2, w + 4, h + 4); });
    return c;
  }

  // ---------- Solides ----------
  let S = []; // sommets : x, y, sol, hauteur, normale (3), matière (2)
  const sommet = (p, n, u, v) => S.push(p[0], p[1], p[3], p[2], n[0], n[1], n[2], u, v);
  function face(a, b, c, d, z, k) { // quadrilatère : a et b en haut, c et d en bas ; k : part de la matière utilisée en largeur
    const t = Z[z], u1 = t[0] + (t[2] - t[0]) * (k || 1), X = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], Y = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    for (const [p, u, v] of [[a, t[0], t[1]], [b, u1, t[1]], [c, u1, t[3]], [a, t[0], t[1]], [c, u1, t[3]], [d, t[0], t[3]]]) sommet(p, n, u, v);
  }
  // repère d'un bâtiment : (long, travers, hauteur) vers le terrain
  const repere = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a), h = VUE.haut(x, y); return (l, t, up) => [x + c * l - s * t, y + s * l + c * t, up, h]; };
  function boite(q, x0, x1, y0, y1, z0, z1, m, dessus, k) { // les normales pointent dehors
    face(q(x0, y1, z1), q(x1, y1, z1), q(x1, y1, z0), q(x0, y1, z0), m, k); face(q(x1, y0, z1), q(x0, y0, z1), q(x0, y0, z0), q(x1, y0, z0), m, k); face(q(x1, y1, z1), q(x1, y0, z1), q(x1, y0, z0), q(x1, y1, z0), m, k); face(q(x0, y0, z1), q(x0, y1, z1), q(x0, y1, z0), q(x0, y0, z0), m, k);
    if (dessus) face(q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1), dessus);
  }
  function maison(q, w, d, H, F, fac, pig, toit, chem) {
    const a = w / 2, b = d / 2, o = 3, base = -9; face(q(-a, b, H), q(a, b, H), q(a, b, 0), q(-a, b, 0), fac); face(q(a, -b, H), q(-a, -b, H), q(-a, -b, 0), q(a, -b, 0), fac);
    boite(q, -a, a, -b, b, base, 0, 'pi'); // soubassement, pour les pentes
    const t = Z[pig], um = (t[0] + t[2]) / 2, vm = t[1] + (t[3] - t[1]) * .54; for (const e of [-1, 1]) { const n = [q(e, 0, 0)[0] - q(0, 0, 0)[0], q(e, 0, 0)[1] - q(0, 0, 0)[1], 0], P = [[0, H + F, um, t[1]], [b, H, t[2], vm], [b, 0, t[2], t[3]], [-b, 0, t[0], t[3]], [-b, H, t[0], vm]]; for (const [i, j, k] of [[0, 1, 4], [1, 2, 3], [1, 3, 4]]) for (const s of [P[i], P[j], P[k]]) sommet(q(e * a, s[0], s[1]), n, s[2], s[3]); }
    const g = F / b * o; for (const e of [1, -1]) face(q(-a * e - o * e, 0, H + F + 1), q(a * e + o * e, 0, H + F + 1), q(a * e + o * e, (b + o) * e, H - g + 1), q(-a * e - o * e, (b + o) * e, H - g + 1), toit);
    for (const x of chem) boite(q, a * x - 3, a * x + 3, -5, 2, H + F * .5, H + F + 8, 'br', 'ne');
  }
  function fleche(q, x, y, r, z0, h) { const P = [[-r, -r], [r, -r], [r, r], [-r, r]]; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; face(q(x, y, z0 + h), q(x, y, z0 + h), q(x + a[0], y + a[1], z0), q(x + b[0], y + b[1], z0), 'ar', .35); } }
  function eglise(q, k) {
    maison(q, 78 * k, 34 * k, 32 * k, 24 * k, 'eg', 'p1', A.st === 'beauce' ? 'ar' : 't1', []); const x = -52 * k, r = 14 * k, H = 74 * k; boite(q, x - r, x + r, -r, r, -9, H, 'to'); if (A.st === 'alsace') { boite(q, x - r * .8, x + r * .8, -r * .8, r * .8, H, H + 9 * k, 'ar', 'ar', .3); fleche(q, x, 0, r * 1.15, H, 24 * k); fleche(q, x, 0, r * .5, H + 14 * k, 34 * k); } else fleche(q, x, 0, r * 1.2, H, 58 * k);
  }
  function chateau(q, k) { maison(q, 130 * k, 44 * k, 42 * k, 28 * k, 'ch', 'p1', 'ar', [-.4, .4]); for (const x of [-70, 70]) { boite(q, (x - 15) * k, (x + 15) * k, -22 * k, 26 * k, -9, 50 * k, 'ch', null, .3); fleche(q, x * k, 2 * k, 26 * k, 50 * k, 40 * k); } }
  // mur ou talus le long d'une ligne, posé sur la pente
  function muret(p, ep, H, m, dessus) {
    for (let i = 1; i < p.length; i++) { const l0 = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.max(1, Math.ceil(l0 / 45)); for (let k = 0; k < n; k++) {
      const at = t => [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t], a = at(k / n), b = at((k + 1) / n), l = l0 / n, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, pt = (o, e, up) => { const x = o[0] + nx * e, y = o[1] + ny * e; return [x, y, up, VUE.haut(x, y)]; }, h = m === 'te' ? ep * .28 : ep, K = Math.min(1, l / 45);
      face(pt(a, h, H), pt(b, h, H), pt(b, ep, -2), pt(a, ep, -2), m, K); face(pt(b, -h, H), pt(a, -h, H), pt(a, -ep, -2), pt(b, -ep, -2), m, K); face(pt(a, -h, H), pt(b, -h, H), pt(b, h, H), pt(a, h, H), dessus || m, K); if (m !== 'te') { face(pt(b, h, H), pt(b, -h, H), pt(b, -h, -2), pt(b, h, -2), m, .1); face(pt(a, -h, H), pt(a, h, H), pt(a, h, -2), pt(a, -h, -2), m, .1); } } }
  }

  // ---------- Description ----------
  const emprise = o => { const b = o[2].bat, k = o[3], w = b.w * k, d = b.d * k; return [w, d]; };
  // ombre portée d'un bâtiment sur le sol peint : enveloppe de l'emprise et de l'emprise décalée
  function ombre(g, o) {
    const [w, d] = emprise(o), a = o[4] || 0, c = Math.cos(a), s = Math.sin(a), H = o[2].bat.o * o[3], P = []; for (const [l, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = o[1] + c * l * w / 2 - s * t * d / 2, y = o[0] + s * l * w / 2 + c * t * d / 2; P.push([x, y], [x + H * .62, y + H * .5]); }
    P.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const E = []; for (const L of [P, P.slice().reverse()]) { const s0 = E.length; for (const p of L) { while (E.length > s0 + 1 && (E[E.length - 1][0] - E[E.length - 2][0]) * (p[1] - E[E.length - 2][1]) - (E[E.length - 1][1] - E[E.length - 2][1]) * (p[0] - E[E.length - 2][0]) <= 0) E.pop(); E.push(p); } E.pop(); }
    g.beginPath(); E.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill();
  }
  function build(D) {
    A = { st: D.st, neige: D.snow, g: null }; if (VUE.F === 1) { A = null; return; } A.matieres = matieres(D.st, D.snow); S = [];
    const deb = [], pl = new Map(); let X = 4, Y = 4, L = 0; const c = cv(2048, 1024), g = c.getContext('2d');
    for (const o of D.items) { const s = o[2]; if (!s.bat) { if (!pl.has(s)) { const w = s.c.width, h = s.c.height; if (X + w > 2044) { X = 4; Y += L + 8; L = 0; } g.drawImage(s.c, X, Y); pl.set(s, [X / 2048, Y / 1024, (X + w) / 2048, (Y + h) / 1024]); X += w + 8; L = Math.max(L, h); } deb.push(o); continue; }
      const b = s.bat, k = o[3], q = repere(o[1], o[0], o[4] || 0); R0 = (Math.abs(o[1] * 131 + o[0] * 17) | 0) + 7; R(); const v = R() * 4 | 0;
      if (b.t === 'eglise') eglise(q, k / 1.6); else if (b.t === 'chateau') chateau(q, k / 1.84); else maison(q, b.w * k, b.d * k, b.h * k * 1.3, b.r * k * 1.3, b.t === 'grange' ? 'gr' : 'f' + v, 'p' + (v & 1), 't' + (R() * 4 | 0), b.t === 'grange' ? [] : v & 1 ? [.6] : [-.6, .55]); }
    for (const p of D.plots) if (p.wall) { const q = Math.cos(p.a), s = Math.sin(p.a), e = (u, v) => [p.x + q * u * p.w / 2 - s * v * p.h / 2, p.y + s * u * p.w / 2 + q * v * p.h / 2]; muret([e(-1, 1), e(-1, -1), e(1, -1), e(1, 1), e(.25, 1)], 2, 8, 'pi', 'ne'); }
    for (const t of D.sc.works || []) { if (t.k === 'mur') muret(t.p, 4, 15, 'pi', 'ne'); else { const f = t.f || 1, a = t.p[0], b = t.p[t.p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[1] - a[1]) / l * 13 * f, dy = -(b[0] - a[0]) / l * 13 * f; muret(t.p.map(p => [p[0] + dx, p[1] + dy]), 11, 9, 'te'); } }
    A.solides = new Float32Array(S); S = []; const N = deb.length, I = new Float32Array(N * NA), ys = A.ys = new Float32Array(N); A.n = N; // du nord au sud : le fond d'abord
    deb.forEach((o, i) => { const s = o[2], z = o[3], u = pl.get(s), m = s.w > 40 && s.h > 30; ys[i] = o[0]; I.set([o[1], o[0], VUE.haut(o[1], o[0]), s.w * z, s.h * z * (s.w > 25 && s.h < 32 ? 1.5 : 1), s.foot * z, /* buissons plus ronds */ u[0], u[1], u[2], u[3], (o[1] * 7.3 + o[0] * 3.1) % 6.28, m ? 1 : .35], i * NA); });
    A.debout = I; A.planche = c;
  }

  // ---------- Dessin ----------
  const TETE = `#version 300 es
  precision highp float; uniform vec4 cam; uniform vec4 v; uniform float S; uniform vec4 o;`, SORT = `uniform sampler2D T; uniform sampler2D N; uniform vec3 fog; in vec2 uv; in vec2 m; in float w0; in float e; out vec4 c; float b(vec2 p){ return texture(N,p/64.).r; }
  vec3 fin(vec3 k){ float nu=b(m/1500.+vec2(o.x*.012,0.))*.65+b(m/620.+vec2(o.x*.02,7.))*.35; k*=mix(vec3(1.),vec3(.72,.8,.95),o.y*smoothstep(.46,.72,nu)*1.5); float y=dot(k,vec3(.3,.59,.11)); k=mix(vec3(y),k,1.14); k=mix(k,k*k*(3.-2.*k),.28); return mix(k,fog,smoothstep(1.03,1.5,w0)*o.w); }`;
  const POS = `vec4 pose(vec2 P,float h,float up,float yd){ float q=(P.y-cam.y)*cam.z*v.z; float w=1.-v.w*q; float d=1.-v.w*cam.z*v.z*(yd-cam.y); w0=w; return vec4((P.x-cam.x)*cam.z/(v.x*.5),-(q-(h-cam.w)*cam.z*S-up*cam.z)/(v.y*.5),(d-.2)/d*w,w); }`;
  const V1 = TETE + `in vec4 a; in vec4 b0; in vec4 b1; out vec2 uv; out vec2 m; out float w0; out float e; ` + POS + `
  void main(){ vec2 s=vec2(gl_VertexID&1,gl_VertexID>>1); float H=b0.x; float up=(1.-s.y)*H-b0.y; float t=max(up,0.)/H; vec2 P=a.xy; P.x+=(s.x-.5)*a.w+(sin(o.x*1.1+b1.z)+.5*sin(o.x*2.3+b1.z*2.))*t*t*H*.016*b1.w; uv=mix(vec2(b0.z,b0.w),b1.xy,s); m=a.xy; e=t; gl_Position=pose(P,a.z,up,a.y+b0.y*2.); }`;
  const F1 = TETE + SORT + `void main(){ vec4 k=texture(T,uv); if(k.a<.08) discard; vec3 q=k.rgb/k.a; q*=.74+.36*e; q+=vec3(.05,.035,0.)*e; c=vec4(fin(q)*k.a,k.a); }`;
  const V2 = TETE + `in vec4 a; in vec3 n; in vec2 t; out vec2 uv; out vec2 m; out float w0; out float e; ` + POS + `
  void main(){ uv=t; m=a.xy; e=.9-n.x*.2-n.y*.05+n.z*.13; gl_Position=pose(a.xy,a.z,a.w*S,a.y+a.w*v.z/S); }`;
  const F2 = TETE + SORT + `void main(){ vec3 q=texture(T,uv).rgb*e; q=mix(q,q*vec3(.86,.94,1.12),clamp(.9-e,0.,.4)*1.6); c=vec4(fin(q),1.); }`;
  function prog(gl, a, b, noms) { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); } noms.forEach((n, i) => gl.bindAttribLocation(P, i, n)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); const u = {}; for (const n of ['cam', 'v', 'S', 'o', 'fog', 'T', 'N']) u[n] = gl.getUniformLocation(P, n); gl.useProgram(P); gl.uniform1i(u.N, 1); return { P, u }; }
  let J = null; // programmes et tampons
  function envoie(gl, gen) {
    if (!J || J.gen !== gen) J = { gen, d: prog(gl, V1, F1, ['a', 'b0', 'b1']), s: prog(gl, V2, F2, ['a', 'n', 't']), bd: gl.createBuffer(), bs: gl.createBuffer(), vd: gl.createVertexArray(), vs: gl.createVertexArray(), td: gl.createTexture(), ts: gl.createTexture() };
    const tex = (t, c) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 3); };
    tex(J.td, A.planche); tex(J.ts, A.matieres);
    gl.bindVertexArray(J.vs); gl.bindBuffer(gl.ARRAY_BUFFER, J.bs); gl.bufferData(gl.ARRAY_BUFFER, A.solides, gl.STATIC_DRAW); [[0, 4, 0], [1, 3, 16], [2, 2, 28]].forEach(([i, n, d]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, NB * 4, d); });
    gl.bindVertexArray(J.vd); gl.bindBuffer(gl.ARRAY_BUFFER, J.bd); gl.bufferData(gl.ARRAY_BUFFER, A.debout, gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } A.g = J;
  }
  const rang = y => { let a = 0, b = A.n; while (a < b) { const m = a + b >> 1; A.ys[m] < y ? a = m + 1 : b = m; } return a; };
  function draw(gl, gen, U, y0, y1) { // U : valeurs communes avec le sol
    if (!A) return; if (!A.g || A.g.gen !== gen) envoie(gl, gen);
    const pose = p => { gl.useProgram(p.P); gl.uniform4f(p.u.cam, ...U.cam); gl.uniform4f(p.u.v, ...U.v); gl.uniform1f(p.u.S, U.S); gl.uniform4f(p.u.o, ...U.o); gl.uniform3f(p.u.fog, ...U.fog); };
    if (A.solides.length) { pose(J.s); gl.bindVertexArray(J.vs); gl.bindTexture(gl.TEXTURE_2D, J.ts); gl.drawArrays(gl.TRIANGLES, 0, A.solides.length / NB); }
    const a = rang(y0 - 120), n = rang(y1 + 260) - a; if (n > 0) { pose(J.d); gl.bindVertexArray(J.vd); gl.bindBuffer(gl.ARRAY_BUFFER, J.bd); for (let i = 0; i < 3; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, NA * 4, a * NA * 4 + i * 16); gl.bindTexture(gl.TEXTURE_2D, J.td); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null);
  }
  window.VOL = { build, draw, ombre, get on() { return !!A && VUE.on; } };
})();
