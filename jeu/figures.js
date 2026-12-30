// Figurines, chevaux, canons, fumées. Chaque planche est dessinée une fois puis réduite aux tailles utiles.
(function () {
  'use strict';
  const FWX = 36, FHY = 52, COL = 11, K = 4, cv = MAP.cv, sheets = {};
  // poses : 0 repos, 1-4 marche, 5 en joue, 6 recharge, 7 à genou en joue ; pour la cavalerie, 7-10 charge sabre haut
  const TEN = {
    F: { coat: '#344670', lit: '#4e6292', leg: '#9e2d33', hat: 'kepi', hc: '#ad353d', band: '#27375f', trim: '#d4b35a', pack: '#634830', belt: '#1a1917', ep: '#b1353d', gait: '#e6e1d0' },
    G: { coat: '#243559', lit: '#3b4e79', leg: '#9e2d33', hat: 'ours', hc: '#1a191d', band: '#e0dbce', trim: '#e8e2d4', pack: '#473625', belt: '#e8e2d4', ep: '#bf383e', gait: '#eae6da' },
    M: { coat: '#374157', lit: '#535e76', leg: '#4a5268', hat: 'kepi', hc: '#3a4768', band: '#9c343b', trim: '#c1bcaa', pack: '#624830', belt: '#1a1917', ep: '#9c343b', gait: '#655745' },
    Z: { coat: '#6d7a8b', lit: '#909cab', leg: '#7d8a9a', hat: 'chechia', hc: '#7d8a9a', band: '#b1353d', trim: '#b1353d', pack: '#624830', belt: '#9c343b', ep: '#6d7a8b', gait: '#e6e1d0' },
    T: { coat: '#5380ae', lit: '#78a0c6', leg: '#ded8c8', hat: 'chechia', hc: '#ad353d', band: '#eae6da', trim: '#e3c96e', pack: '#624830', belt: '#9c343b', ep: '#5380ae', gait: '#e6e1d0', skin: '#80583e' },
    P: { coat: '#233352', lit: '#3b4d74', leg: '#393e46', hat: 'casque', hc: '#16171b', band: '#cfae5b', trim: '#ad3e3e', pack: '#715237', belt: '#13130f', ep: '#ad3e3e', roll: '#6a6b6e' },
    S: { coat: '#2c463d', lit: '#466458', leg: '#40576f', hat: 'casque', hc: '#16171b', band: '#cfae5b', trim: '#ad3e3e', pack: '#715237', belt: '#13130f', ep: '#ad3e3e', roll: '#6a6b6e' },
    B: { coat: '#527eab', lit: '#789fc6', leg: '#4a6b91', hat: 'chenille', hc: '#17171b', band: '#cfae5b', trim: '#ad3e3e', pack: '#453426', belt: '#e0dbca', ep: '#ad3e3e', roll: '#6a6b6e' },
    K: { coat: '#e2e0d7', lit: '#f7f7f7', leg: '#d4d1c6', hat: 'acier', hc: '#bcc3ca', band: '#cfae5b', trim: '#ad3e3e', pack: '#bbc0c5', belt: '#13130f', ep: '#cfae5b' },
    U: { coat: '#233352', lit: '#3b4d74', leg: '#393e46', hat: 'chapska', hc: '#16171b', band: '#cfae5b', trim: '#e0dbca', pack: '#453426', belt: '#e0dbca', ep: '#cfae5b' }
  };
  // en hiver, les deux armées portent la capote
  for (const k of ['F', 'M', 'G']) TEN[k + 'h'] = { ...TEN[k], coat: '#5c6b82', lit: '#8191a8', long: 1 }; for (const k of ['P', 'S']) TEN[k + 'h'] = { ...TEN[k], coat: '#3d3f48', lit: '#5c5f6a', long: 1, roll: null }; TEN.Bh = { ...TEN.B, coat: '#59748f', lit: '#7f99b3', long: 1, roll: null };
  function kind(u) {
    const cold = MLT.SC.season === 'hiver' && u.type !== 'cav' && u.type !== 'gen' ? 'h' : '', n = u.name;
    if (u.side === 'F') { if (/algériens/.test(n)) return 'T'; if (/Zouaves/.test(n)) return 'Z'; if (/marins/.test(n)) return 'M' + cold; return (u.corps === 'G' && u.type !== 'art' ? 'G' : u.q < .84 || MLT.SC.start && /cham|coul|loig|mans|heri|chau|bour|vbre|bean|vlpn|josn|nuit|bapa|vers|buze/.test(MLT.SC.id) && u.type !== 'cav' && u.type !== 'gen' ? 'M' : 'F') + cold; }
    if (/bavaro/.test(n)) return 'B' + cold; if (u.type === 'cav') return /Bredow|uirass/.test(n) ? 'K' : /Redern|Rauch|Grüter|cavalerie/.test(n) ? 'U' : 'P'; return (/saxon/.test(n) ? 'S' : 'P') + cold;
  }
  const line = (g, p, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach((a, i) => i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); g.stroke(); }, poly = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach((a, i) => i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); g.closePath(); g.fill(); }, oval = (g, x, y, a, b, c, r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r || 0, 0, 7); g.fill(); };
  function head(g, T, x, y, d) { g.save(); g.translate(x, y + 3); g.scale(.8, .8); g.translate(-x, -y - 3); face(g, T, x, y, d); g.restore(); } // têtes à l'échelle du corps
  function face(g, T, x, y, d) { // d : 0 profil droit, 1 face, 3 dos
    const s = T.skin || '#dfab84'; oval(g, x, y, 2.9, 3.3, d === 3 ? '#5a3a22' : s); if (d === 3) { g.fillStyle = s; g.fillRect(x - 1.8, y + 1.4, 3.6, 1.8); }
    if (d === 0) { g.fillStyle = '#5a3a22'; g.fillRect(x - 2.9, y - 2, 2, 3.6); g.fillStyle = s; g.fillRect(x + 2.4, y - .2, 1.2, 1.2); g.fillStyle = '#4a2a16'; g.fillRect(x + .9, y + 1.1, 2.3, 1); g.fillStyle = '#1a120c'; g.fillRect(x + 1.2, y - .9, .8, .9); }
    if (d === 1) { g.fillStyle = '#4a2a16'; g.fillRect(x - 1.7, y + 1, 3.4, 1.1); g.fillStyle = '#1a120c'; g.fillRect(x - 1.5, y - .8, .8, .9); g.fillRect(x + .7, y - .8, .8, .9); }
    y -= 1.6; g.fillStyle = T.hc;
    if (T.hat === 'kepi') { const o = d === 0 ? .7 : 0; poly(g, [[x - 3.3, y], [x - 2.9 + o, y - 4.6], [x + 2.5 + o, y - 4.2], [x + 3.4, y]], T.hc); oval(g, x + o - .2, y - 4.4, 2.7, .8, T.hc); poly(g, [[x - 3.4, y + .5], [x - 3.2, y - 1.6], [x + 3.3, y - 1.6], [x + 3.4, y + .5]], T.band); line(g, [[x - 3.1, y - 1.7], [x + 3.2, y - 1.7]], .5, T.trim); if (d === 0) poly(g, [[x + 2.4, y - .2], [x + 6, y + .9], [x + 5.6, y + 1.5], [x + 2.4, y + .8]], '#131212'); if (d === 1) oval(g, x, y + .7, 3.2, 1, '#131212'); }
    else if (T.hat === 'ours') { oval(g, x, y - 3.6, 4, 5.5, T.hc); oval(g, x - 1, y - 5, 1.6, 2.6, 'rgba(255,255,255,.12)'); g.fillStyle = T.ep; g.fillRect(x - .9, y - 10.6, 1.8, 3); if (d === 1) { g.fillStyle = T.trim; g.fillRect(x - 2.6, y - 2, 5.2, .8); } }
    else if (T.hat === 'chechia') { poly(g, [[x - 3, y], [x - 2.4, y - 4.6], [x + 2.2, y - 4.8], [x + 3, y]], T.hc); g.fillStyle = T.band; g.fillRect(x - 3.3, y - 1.4, 6.6, 2); line(g, [[x - 1, y - 4.8], [x - 3.8, y - 1]], .7, '#26396a'); }
    else if (T.hat === 'chapska') { poly(g, [[x - 3.2, y + .4], [x - 3, y - 2.4], [x + 3, y - 2.4], [x + 3.4, y + .4]], T.hc); poly(g, [[x - 1.8, y - 2.4], [x - 3.6, y - 6.4], [x + 3.6, y - 6.4], [x + 1.8, y - 2.4]], T.hc); line(g, [[x - 3.6, y - 6.4], [x + 3.6, y - 6.4]], .9, T.band); }
    else { g.beginPath(); g.ellipse(x, y - .6, 3.8, 4.2, 0, Math.PI, 0); g.fill(); g.fillRect(x - 3.8, y - .8, 7.6, 1.5); if (d === 0) poly(g, [[x + 2.6, y - .4], [x + 5.6, y + 1], [x + 2.6, y + 1]], T.hc); if (d === 3 || d === 0) poly(g, [[x - 3.6, y], [x - 4.6, y + 1.8], [x - 1, y + .8]], T.hc);
      if (T.hat === 'chenille') { g.strokeStyle = '#0f0f13'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(x, y - 2, 3.4, 4.2, 0, Math.PI * (d ? 1.1 : 1), Math.PI * (d ? 1.9 : 1.75)); g.stroke(); } else { g.fillStyle = T.band; g.fillRect(x - .6, y - 8.4, 1.2, 4); oval(g, x, y - 4.7, 1.3, .8, T.band); }
      if (d === 1) { oval(g, x, y - 2.3, 1.5, 1.4, T.band); } line(g, [[x - 3.8, y + .5], [x + 3.8, y + .5]], .6, T.band); oval(g, x - 1.5, y - 2.8, .8, 1.4, 'rgba(255,255,255,.3)'); }
  }
  const gun = (g, a, b, bay) => { line(g, [a, b], 1.5, '#5b3a20'); const m = [a[0] + (b[0] - a[0]) * .45, a[1] + (b[1] - a[1]) * .45]; line(g, [m, b], .9, '#3a4046'); if (bay) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [b[0] + (b[0] - a[0]) / l * 5, b[1] + (b[1] - a[1]) / l * 5]; line(g, [b, e], .8, '#e8eef2'); } };
  function man(g, T, d, p, who) { // origine aux pieds, profil tourné vers la droite
    const m = d === 2; if (m) { g.save(); g.scale(-1, 1); } const v = d % 2 ? d : 0, w = p >= 1 && p <= 4 ? Math.sin((p - 1) * Math.PI / 2 + .6) : 0, up = p >= 1 && p <= 4 ? Math.abs(w) * .7 - .7 : 0, kn = p === 7, y = kn ? 6 : -up, coat = T.long ? -6 : -10.5, boot = '#17130f';
    const leg = (x, a, c, bend) => { const kx = x + Math.sin(a) * 6, ky = -13 + y + Math.cos(a) * 6, fx = kx + Math.sin(a - bend) * 6.6, fy = Math.min(0, ky + Math.cos(a - bend) * 6.8); line(g, [[x, -13 + y], [kx, ky], [fx, fy]], 3, c); if (T.gait) line(g, [[kx + (fx - kx) * .5, ky + (fy - ky) * .5], [fx, fy]], 2.7, T.gait); else line(g, [[kx + (fx - kx) * .25, ky + (fy - ky) * .25], [fx, fy]], 3, boot); line(g, [[fx - .6, fy], [fx + 1.9, fy + .1]], 1.7, boot); };
    if (v === 0) {
      if (kn) { line(g, [[0, -7], [5, -7], [5.2, -.6]], 3, T.leg); line(g, [[-.5, -7], [-2.500, -.8], [-7, -.6]], 3, T.leg); line(g, [[4.6, -.4], [7.4, -.4]], 1.7, boot); }
      else { leg(-.4, -w * .52, T.gait && T.hat !== 'chechia' && !/^#(3|4)/.test(T.leg) ? '#8e1f27' : T.leg, w > 0 ? .5 : 0); leg(.4, w * .52, T.leg, w < 0 ? .5 : 0); }
      // havresac et couverture roulée derrière, musette au côté
      if (who !== 'o') { poly(g, [[-7, -24.5 + y], [-2.6, -25 + y], [-2.6, -16.500 + y], [-7, -16.500 + y]], T.pack); line(g, [[-6.6, -25.4 + y], [-2.8, -25.8 + y]], 2.3, T.roll === undefined ? '#a59b86' : T.roll || '#7d7a72'); line(g, [[-4.8, -24 + y], [-4.8, -17 + y]], .6, 'rgba(20,10,5,.5)'); }
      poly(g, [[-3.4, -24.5 + y], [2.6, -25 + y], [3.4, -18 + y], [3 + w, coat + y + (kn ? 3 : 0)], [-4.4 - Math.abs(w), coat + y + (kn ? 3 : 0)], [-3.4, -17 + y]], T.coat); poly(g, [[.6, -24.6 + y], [2.6, -25 + y], [3.4, -18 + y], [2.8, -13 + y], [1, -13 + y]], T.lit);
      line(g, [[-3.6, -16.300 + y], [3.3, -16.300 + y]], 1.3, T.belt); if (T.roll) line(g, [[-2.500, -24 + y], [2.4, -16.8 + y]], 2, T.roll); if (who !== 'o') { oval(g, -2.4, -14 + y, 2, 2.3, '#cfc3a2'); }
      g.fillStyle = T.trim; g.fillRect(-1.2, -25.6 + y, 3.6, 1.1); oval(g, -.4, -24.3 + y, 2, 1, T.ep);
      head(g, T, .8, -28.6 + y, 0);
      if (who === 'o') { line(g, [[0, -23 + y], [3.6, -19 + y], [p === 5 || w ? 7 : 4, p === 5 || w ? -24 + y : -16 + y]], 2.3, T.coat); const a = p === 5 || w ? [7, -24 + y, 15, -36 + y] : [4, -16 + y, 9, -4 + y]; line(g, [[a[0], a[1]], [a[2], a[3]]], 1, '#eef3f6'); }
      else if (who === 't') { line(g, [[0, -23 + y], [4.6, -19 + y]], 2.3, T.coat); line(g, [[4.6, -10 + y], [4.6, -44 + y]], 1.3, '#6b4a26'); }
      else if (p === 5 || kn) { gun(g, [.5, -23.200 + y], [16.500, -24.2 + y], 1); line(g, [[-.4, -22.800 + y], [3.6, -20.4 + y], [6.6, -23 + y]], 2.2, T.coat); oval(g, 6.8, -23.3 + y, 1.1, 1.1, T.skin || '#dfab84'); }
      else if (p === 6) { gun(g, [2.6, -13 + y], [9, -28 + y], 1); line(g, [[-.4, -22.800 + y], [2.4, -18 + y], [5, -20 + y]], 2.2, T.coat); oval(g, 5, -20 + y, 1.1, 1.1, T.skin || '#dfab84'); }
      else if (w) { gun(g, [3.4, -17 + y], [-4.4, -33 + y], 1); line(g, [[-.4, -22.800 + y], [1.6 + w * 1.4, -18 + y], [4, -17.500 + y]], 2.2, T.coat); oval(g, 4, -17.500 + y, 1.1, 1.1, T.skin || '#dfab84'); }
      else { gun(g, [5, -1], [4.6, -26], 1); line(g, [[-.4, -22.800], [2.400, -18], [4.6, -18.500]], 2.2, T.coat); oval(g, 4.6, -18.6, 1.1, 1.1, T.skin || '#dfab84'); }
    } else {
      const f = v === 1; if (kn) { line(g, [[-2, -7], [-3.2, -.6]], 3.2, T.leg); line(g, [[2, -7], [3.6, -4], [3.2, -.6]], 3.2, T.leg); }
      else for (const e of [-1, 1]) { const u = Math.max(0, w * e) * 2.6; line(g, [[1.8 * e, -13 + y], [2 * e, -5 - u * .6], [2 * e, -.4 - u]], 3.1, T.leg); if (T.gait) line(g, [[2 * e, -4 - u], [2 * e, -.6 - u]], 2.8, T.gait); else line(g, [[2 * e, -5.4 - u], [2 * e, -.6 - u]], 3.1, boot); line(g, [[2 * e - .5, -.3 - u], [2 * e + .5, -.3 - u]], 2, boot); }
      poly(g, [[-4.3, -24.500 + y], [4.3, -24.500 + y], [4.2, -16 + y], [4.9, coat + y + (kn ? 3 : 0)], [-4.9, coat + y + (kn ? 3 : 0)], [-4.2, -16 + y]], T.coat); poly(g, [[-4.3, -24.500 + y], [-1.6, -24.500 + y], [-1.8, -13 + y], [-4.3, -12 + y]], T.lit); line(g, [[-4.2, -16.300 + y], [4.2, -16.300 + y]], 1.3, T.belt);
      for (const e of [-1, 1]) oval(g, 4.2 * e, -24 + y, 1.6, 1, T.ep); if (T.roll) line(g, [[-3.6, -23.500 + y], [3.6, -16.500 + y]], 2, T.roll);
      if (f) { g.fillStyle = T.trim; for (let i = 0; i < 3; i++) g.fillRect(-.5, -22.500 + i * 2.2 + y, 1, 1); g.fillRect(-2, -25.500 + y, 4, 1.1); g.fillStyle = '#d9b04a'; g.fillRect(-1, -17 + y, 2, 1.4); }
      else if (who !== 'o') { poly(g, [[-3.4, -24 + y], [3.4, -24 + y], [3.4, -16.8 + y], [-3.4, -16.8 + y]], T.pack); line(g, [[-3.6, -24.8 + y], [3.6, -24.8 + y]], 2.4, T.roll === undefined ? '#a59b86' : T.roll || '#7d7a72'); line(g, [[-1.8, -23.500 + y], [-1.8, -17 + y]], .6, 'rgba(20,10,5,.5)'); line(g, [[1.8, -23.500 + y], [1.8, -17 + y]], .6, 'rgba(20,10,5,.5)'); }
      if (who === 't') { line(g, [[4, -23 + y], [5, -19 + y]], 2.3, T.coat); line(g, [[5, -8 + y], [5, -44 + y]], 1.3, '#6b4a26'); }
      else if (who === 'o') { line(g, [[4, -23 + y], [5.6, -18 + y], [6, w || p === 5 ? -24 + y : -14 + y]], 2.2, T.coat); line(g, w || p === 5 ? [[6, -24 + y], [8, -37 + y]] : [[6, -14 + y], [7.500, -2 + y]], 1, '#eef3f6'); }
      else if (p === 5 || kn) { const Y = f ? 1 : -1; if (f) { line(g, [[-4, -23 + y], [-3, -20 + y], [1, -20.5 + y]], 2.2, T.coat); gun(g, [1.6, -24 + y], [1.8, -12.500 + y], 0); oval(g, 1.8, -12.500 + y, .9, .9, '#15181b'); } else { gun(g, [2.6, -24 + y], [2.6, -37 + y], 1); } line(g, [[4, -23 + y], [4.8, -20 + y], [2.2, (f ? -19.500 : -26) + y]], 2.2, T.coat); }
      else if (p === 6) { gun(g, [4.6, -12 + y], [2.6, -29 + y], 1); line(g, [[-4, -23 + y], [-3.4, -19 + y], [2.8, -20 + y]], 2.2, T.coat); }
      else if (w) { gun(g, [5, -16 + y], [3.4 + (f ? 1.4 : 0), -34 + y], 1); line(g, [[4, -23 + y], [5.2, -18.500 + y], [4.6, -16.500 + y]], 2.2, T.coat); line(g, [[-4, -23 + y], [-5.2, -18 + y], [-4.6 - w, -14 + y]], 2.2, T.coat); }
      else { gun(g, [6, -1], [5.6, -27], 1); line(g, [[4, -23], [5.4, -19], [5.6, -16.500]], 2.2, T.coat); line(g, [[-4, -23], [-5, -18], [-4.6, -14]], 2.2, T.coat); }
      head(g, T, 0, -28.6 + y, v);
    }
    if (m) g.restore();
  }
  const HC = [['#5f3d24', '#7f5636', '#2a1a10'], ['#7a5230', '#9a6e44', '#33200f'], ['#33241b', '#4d3829', '#15100c'], ['#8b8176', '#b0a698', '#5a5148']];
  function horse(g, H, p, v) { // cheval de profil, tête à droite ; v=1 face, 3 dos
    const [c, l, k] = H, t = p >= 1 && p <= 4 ? (p - 1) * Math.PI / 2 : p >= 7 ? (p - 7) * Math.PI / 2 + .4 : null;
    if (v) { const s = t == null ? 0 : Math.sin(t) * 2; for (const e of [-1, 1]) line(g, [[2.6 * e, -9], [2.8 * e, -.5 - Math.max(0, s * e)]], 2.2, c); oval(g, 0, -12, 4.8, 6, c); oval(g, -1.500, -13, 2, 3.6, l); if (v === 1) { poly(g, [[-2.4, -15], [-2, -22], [2, -22], [2.4, -15]], c); poly(g, [[-2, -23], [-1.500, -16], [0, -14.500], [1.500, -16], [2, -23]], l); poly(g, [[-2, -23], [-1.6, -25.500], [-.6, -23]], c); poly(g, [[2, -23], [1.6, -25.500], [.6, -23]], c); g.fillStyle = '#f0e8d8'; g.fillRect(-.5, -21.500, 1, 4); } else { line(g, [[0, -15], [.8, -9], [0, -4]], 2.4, k); } return; }
    const leg = (x, a, b, col) => { const kx = x + Math.sin(a) * 5, ky = -9 + Math.cos(a) * 4.6, fx = kx + Math.sin(a + b) * 4.6, fy = ky + Math.cos(a + b) * 4.6; line(g, [[x, -9], [kx, ky], [fx, Math.min(-.2, fy)]], 1.9, col); line(g, [[fx, Math.min(-.2, fy)], [fx + .8, Math.min(0, fy + .2)]], 1.8, '#17110c'); };
    const A = t == null ? [0, 0, 0, 0] : [Math.sin(t) * .9, Math.sin(t + .7) * .9, Math.sin(t + 3) * .9, Math.sin(t + 3.7) * .9]; leg(-7, A[0], -.5 * Math.max(0, -A[0]) * 2, k); leg(6.500, A[2], -Math.max(0, A[2]), k);
    poly(g, [[-10, -14], [-13.500, -13], [-15, -5], [-12.4, -6.500], [-10, -11]], k); oval(g, 0, -12, 10.500, 4.7, c); oval(g, -6, -12.800, 4.8, 4.8, c); oval(g, 6, -12.600, 4.4, 4.8, c); oval(g, -1, -14.200, 8.500, 2.1, l);
    poly(g, [[4.500, -15.500], [10.500, -24], [13.500, -24], [12.600, -19], [9.500, -9.500]], c); poly(g, [[4.500, -16], [10, -25], [11.500, -24], [7.500, -15]], k); poly(g, [[10.600, -24.500], [13.500, -25], [18.600, -19.500], [17.800, -17.300], [15.800, -17.300], [12, -19.500]], c); poly(g, [[11, -24], [11.600, -27], [13, -24.500]], c); line(g, [[13, -23.200], [17, -18.800]], .6, '#1c1510'); g.fillStyle = '#120c08'; g.fillRect(13.600, -22.600, 1, 1);
    leg(-5.500, A[1], -.5 * Math.max(0, -A[1]) * 2, c); leg(8, A[3], -Math.max(0, A[3]), c);
  }
  function rider(g, T, d, p, H, who) {
    const m = d === 2; if (m) { g.save(); g.scale(-1, 1); } const v = d % 2 ? d : 0, y = p >= 1 ? -Math.abs(Math.sin((p - 1) * Math.PI / 2)) * 1.2 : 0, cuir = T.hat === 'acier' || T.hat === 'ours', lance = T.hat === 'chapska', hi = p >= 7; g.translate(0, y); horse(g, H, p, v);
    if (!v) { poly(g, [[-6, -16.500], [3.500, -16.800], [3, -11], [-7, -10.500]], T.band === '#dcb44e' ? '#22355c' : T.ep); line(g, [[-1, -17], [2.600, -12.500], [1.800, -7]], 2.9, T.leg); line(g, [[2.300, -10.500], [1.800, -6.500], [3.600, -6.300]], 2.6, '#14110e'); poly(g, [[-3.600, -28], [2.400, -28.500], [3, -21], [2, -16], [-3.800, -16]], T.coat); if (cuir) { poly(g, [[-3.200, -27.500], [2.600, -28], [3.200, -21.500], [-3.200, -20.500]], '#b9c3cb'); poly(g, [[.2, -27.500], [2.400, -27.800], [2.800, -22], [1, -22]], '#f2f7fa'); } else poly(g, [[.4, -28], [2.400, -28.500], [3, -21], [1, -20]], T.lit); line(g, [[-3.600, -20], [3, -20]], 1, T.belt); oval(g, -.6, -27.800, 2, 1, T.ep); head(g, T, .6, -32, 0); line(g, [[-.6, -26.800], [2.600, -22.500], hi ? [6, -26] : [5, -20.500]], 2.2, T.coat); }
    else { line(g, [[-3.500, -17], [-4.900, -9]], 2.8, T.leg); line(g, [[3.500, -17], [4.900, -9]], 2.8, T.leg); line(g, [[-4.900, -10], [-4.900, -6.500]], 2.6, '#14110e'); line(g, [[4.900, -10], [4.900, -6.500]], 2.6, '#14110e'); poly(g, [[-4, -28], [4, -28], [3.600, -16], [-3.600, -16]], T.coat); if (cuir) { poly(g, [[-3.600, -27.500], [3.600, -27.500], [3, -20.500], [-3, -20.500]], '#b9c3cb'); g.fillStyle = '#f2f7fa'; g.fillRect(-2, -27, 1.6, 6); } else { g.fillStyle = T.lit; g.fillRect(-3.600, -27.500, 2, 9); } line(g, [[-3.700, -20], [3.700, -20]], 1, T.belt); for (const e of [-1, 1]) oval(g, 4 * e, -27.600, 1.6, 1, T.ep); head(g, T, 0, -32, v); line(g, [[4, -26.500], [5.600, -23], hi ? [6, -28] : [5, -20]], 2.2, T.coat); }
    const hx = v ? 5.500 : hi ? 6 : 5, hy = hi ? -27 : -20.500;
    if (lance) { const e = hi && !v ? [24, -17] : [hx + 1, -44], b = hi && !v ? [-8, -24] : [hx - 1, -10]; line(g, [b, e], 1, '#6b4a26'); poly(g, hi && !v ? [[19, -18.500], [12, -23], [12, -18.800]] : [[e[0], -43], [e[0] - 7, -41], [e[0], -39]], '#f6f3ea'); poly(g, hi && !v ? [[19, -18.500], [12, -18.800], [13, -16]] : [[e[0], -39], [e[0] - 7, -41], [e[0], -37]], '#17181d'); }
    else if (who === 't') { line(g, [[hx, -14], [hx, -45]], 1.2, '#6b4a26'); } else line(g, hi ? [[hx, hy], [hx + (v ? 2 : 11), hy - (v ? 13 : 9)]] : [[hx, hy], [hx - 1, hy - 13]], 1, '#eef3f6');
    g.translate(0, -y); if (m) g.restore();
  }
  function cannon(g, side, d, mit) {
    const tube = side === 'P' ? '#4a525a' : '#b98d3c', hi = side === 'P' ? '#8b959d' : '#ecca7c', wd = side === 'P' ? '#4b5f7c' : '#66704a', m = d === 2; if (m) { g.save(); g.scale(-1, 1); }
    const wheel = (x, y, rx) => { g.strokeStyle = '#2c1d10'; g.lineWidth = 1.9; g.beginPath(); g.ellipse(x, y, rx, 6.6, 0, 0, 7); g.stroke(); g.strokeStyle = wd; g.lineWidth = .9; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; g.moveTo(x - Math.cos(a) * rx, y - Math.sin(a) * 6.6); g.lineTo(x + Math.cos(a) * rx, y + Math.sin(a) * 6.6); } g.stroke(); oval(g, x, y, Math.min(1.5, rx), 1.500, '#3a2817'); };
    if (d % 2 === 0) { line(g, [[2, -8.500], [-14.500, -.8]], 3.2, wd); line(g, [[1, -9.600], [-10, -4.200]], .9, 'rgba(255,255,255,.25)'); wheel(2.500, -7.600, 5.900); if (mit) { line(g, [[-5, -10.500], [11, -12]], 5.6, tube); line(g, [[-5, -11.800], [11, -13.300]], 1.2, hi); g.fillStyle = '#2a2018'; oval(g, 11.500, -12, 1.4, 2.8, '#2a2018'); } else { poly(g, [[-6, -12.600], [6, -13.200], [17.500, -13.600], [17.500, -10.800], [6, -9.300], [-6, -8.800]], tube); line(g, [[-5, -11.900], [17, -12.900]], .9, hi); oval(g, 17.500, -12.200, .9, 1.4, '#17120c'); } wheel(.5, -6.800, 6.500); }
    else { const f = d === 1; if (!f) line(g, [[0, -8], [0, 1]], 3.4, wd); wheel(-7.500, -6.800, 1.8); wheel(7.500, -6.800, 1.8); line(g, [[-7.500, -7], [7.500, -7]], 2.8, wd); if (f) { line(g, [[0, -12], [0, -7]], mit ? 6.4 : 4.6, tube); oval(g, 0, -6.500, mit ? 3.2 : 2.4, mit ? 3 : 2.2, hi); oval(g, 0, -6.400, mit ? 2.4 : 1.3, mit ? 2.2 : 1.2, '#17120c'); } else { line(g, [[0, -8], [0, -20]], mit ? 6 : 4.4, tube); line(g, [[-1, -8], [-1, -20]], .9, hi); } }
    if (m) g.restore();
  }
  function team(g, side, d, p, H) { // avant-train : deux chevaux et un caisson
    const m = d === 2, wd = side === 'P' ? '#4b5f7c' : '#66704a'; if (m) { g.save(); g.scale(-1, 1); }
    if (d % 2 === 0) { g.save(); g.translate(3, 0); g.scale(.82, .82); horse(g, H, p, 0); g.restore(); g.fillStyle = wd; g.fillRect(-17, -11, 8, 6); g.strokeStyle = '#2c1d10'; g.lineWidth = 1.7; g.beginPath(); g.ellipse(-13, -5, 4.6, 5, 0, 0, 7); g.stroke(); line(g, [[-9, -7], [-2, -8]], 1, '#3b2a18'); } else { g.save(); g.scale(.85, .85); horse(g, H, p, d); g.restore(); }
    if (m) g.restore();
  }
  function cellFin(c, w, h) { // volume et contour, figurine par figurine
    const o = cv(w, h), g = o.getContext('2d'), s = cv(w, h), q = s.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; const l = g.createLinearGradient(w * .25, 0, w * .8, h); l.addColorStop(0, 'rgba(255,244,205,.24)'); l.addColorStop(.45, 'rgba(255,244,205,0)'); l.addColorStop(1, 'rgba(14,12,30,.36)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(24,18,12,.46)'; q.fillRect(0, 0, w, h); const r = cv(w, h), z = r.getContext('2d'); for (const [x, y] of [[-1.2, 0], [1.2, 0], [0, -1.2], [0, 1.2], [1, 1]]) z.drawImage(s, x, y); z.drawImage(o, 0, 0); return r;
  }
  const mip = c => { const L = [c]; for (let i = 0; i < 2; i++) { const a = L[i], b = cv(a.width / 2, a.height / 2), g = b.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, b.width, b.height); L.push(b); } return L; };
  function draw(g, k, what, d, p) { const T = TEN[k], P = !/^[FGMZT]/.test(k); if ('mot'.includes(what)) man(g, T, d, p, what); else if (what[0] === 'c') rider(g, T, d, p, HC[+what[1]], what[2]); else if (what[0] === 'l') team(g, P ? 'P' : 'F', d, p, HC[+what[1]]); else cannon(g, P ? 'P' : 'F', d, what === 'x'); }
  function sheet(k, what) { // planche en trois tailles : 4, 2 et 1 pixel par unité
    const key = k + what; if (sheets[key]) return sheets[key]; const W = FWX * K, H = FHY * K, c = cv(W * COL, H * 4), g = c.getContext('2d'), n = /^[gx]$/.test(what) ? 1 : what[0] === 'c' ? 11 : 8;
    for (let d = 0; d < 4; d++) for (let p = 0; p < n; p++) { const t = cv(W, H), q = t.getContext('2d'); q.setTransform(K, 0, 0, K, W / 2, H - 4 * K); q.lineCap = q.lineJoin = 'round'; draw(q, k, what, d, p); g.save(); g.setTransform(K, 0, 0, K, p * W + W / 2, d * H + H - 4 * K); oval(g, 3, .3, what[0] === 'c' ? 13 : what === 'm' ? 6.500 : 12, what[0] === 'c' ? 3 : 2.3, 'rgba(12,16,8,.34)'); g.restore(); g.drawImage(cellFin(t, W, H), p * W, d * H); }
    return sheets[key] = mip(c);
  }
  // corps tombés, réutilisés comme traces au sol
  const dead = {}; function body(k, horseToo) { const key = k + (horseToo ? 'h' : Math.random() * 2 | 0); if (dead[key]) return dead[key]; const w = 40, h = 34, c = cv(w * 2, h * 2), g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, w, h); g.lineCap = g.lineJoin = 'round'; const T = TEN[k]; oval(g, 2, 2, 16, 6, 'rgba(12,16,8,.25)'); if (horseToo) { g.translate(0, 8); g.rotate(.12); horse(g, HC[Math.random() * 3 | 0], 2, 0); } else { g.rotate(1.500); g.translate(0, 16); man(g, T, key.endsWith('1') ? 1 : 0, 2, 'o'); } return dead[key] = { s: cellFin(c, w * 2, h * 2), w, h }; }

  // ---------- Fumées et lueurs ----------
  const puffs = {}; function smoke(k) { // k : 'b' poudre blanche, 'n' incendie, 't' terre
    if (puffs[k]) return puffs[k]; const L = [], C = { b: [[255, 250, 236], [158, 160, 172]], n: [[74, 68, 64], [28, 25, 25]], t: [[132, 104, 66], [70, 52, 30]] }[k];
    for (let v = 0; v < 4; v++) { const c = cv(160, 160), g = c.getContext('2d'); g.scale(1.25, 1.25); const B = Array.from({ length: 46 }, (_, i) => { const a = Math.random() * 6.3, d = Math.sqrt(Math.random()) * 40; return [64 + Math.cos(a) * d, 64 + Math.sin(a) * d * .82, i < 14 ? 16 + Math.random() * 14 : 6 + Math.random() * 11]; }).sort((p, q) => q[1] - p[1]); /* volutes : grosses masses à l'ombre dessous, petites boules éclairées dessus */ for (const [x, y, r] of B) { const t = Math.max(0, Math.min(1, (y * .8 + x * .35 - 48) / 62)), q = C[0].map((n, j) => n + (C[1][j] - n) * t | 0).join(), f = g.createRadialGradient(x - r * .2, y - r * .25, 0, x, y, r); f.addColorStop(0, `rgba(${q},.44)`); f.addColorStop(.55, `rgba(${q},.26)`); f.addColorStop(1, `rgba(${q},0)`); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); } L.push(c); } return puffs[k] = L;
  }
  let gl = null; function glow() { if (gl) return gl; gl = cv(64, 64); const g = gl.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,252,225,1)'); f.addColorStop(.25, 'rgba(255,214,110,.85)'); f.addColorStop(.6, 'rgba(255,130,40,.3)'); f.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return gl; }
  Object.assign(MAP, { sheet, kind, TEN, FWX, FHY, K, COL, body, smoke, glow });
})();
