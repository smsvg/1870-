// Équilibrage des 26 batailles. Chaque valeur a été réglée en faisant s'affronter deux armées dirigées
// par l'ordinateur, jusqu'à ce que chaque camp gagne à peu près une fois sur deux.
// x : avantage donné aux Français (négatif : aux Allemands), sur le feu et la solidité des troupes.
// n : effectifs français multipliés par n, allemands divisés par n (0 : inchangés).
// PLAN : manœuvres ajoutées pour l'ordinateur français (h : position à rejoindre, a : villages à prendre, t : heure).
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', B = node ? require('./missions.js') : root.BATAILLES;
  const T = {
    sarr: [-0.45], wiss: [0.82, 1.25], froe: [0.58, 1.05], spic: [0.8, 1.05], born: [0.56], mars: [0.14], hube: [0.62, 1.05], priv: [0.5, 1.08], beau: [0.5, 1.15], nois: [-0.57],
    seda: [0.96, 1.12], chau: [-0.23, 1.12], bour: [0.66, 1.1], coul: [-0.46, .95], vbre: [0.34], bean: [-0.23], cham: [0.09], vlpn: [-0.76, .92], loig: [0], josn: [0.86],
    nuit: [-0.16], bapa: [-0.52], vers: [0.19], mans: [0.98, 1.03], heri: [-0.43], buze: [-0.36, .93]
  };
  const PLAN = {
    beau: { 'De Fontanges': { h: [8350, 3500] }, 'Abbatucci': { h: [7750, 1500] } }, // le 5e corps se replie sur Mouzon
    mars: { 'Péchot': { a: ['vion'], t: 750 }, 'Brauer': { a: ['vion'], t: 780 }, 'Sanglé-Ferrière': { a: ['vion'], t: 780 }, 'Bellecourt': { a: ['mars'], t: 900 }, 'Pradier': { a: ['mars'], t: 900 }, 'Goldberg': { a: ['mars', 'vion'], t: 960 } } // les 3e et 4e corps attaquent vers l'ouest
  };
  function regle(s, x, n) {
    if (!s.brut) s.brut = { fire: s.fire || { F: 1, P: 1 }, men: s.oob.map(o => o[4]) };
    const r = v => Math.round(v * 100) / 100, k = Math.exp(.3 * x), q = Math.exp(.4 * x);
    s.fire = { F: r(s.brut.fire.F * k), P: r(s.brut.fire.P / k) }; s.val = { F: r(q), P: r(1 / q) };
    s.oob.forEach((o, i) => { o[4] = Math.round(s.brut.men[i] * (!n ? 1 : o[0] === 'F' ? n : 1 / n) / 50) * 50; const g = (PLAN[s.id] || {})[o[3]]; if (g) o[9] = { ...o[9], ...g }; });
  }
  for (const s of B) if (T[s.id]) regle(s, ...T[s.id]);
  // Sedan peut recevoir la Garde et le 6e corps si l'armée du Rhin a percé pendant la campagne
  const co = id => B.find(s => s.id === id).corps.F; for (const c of ['G', '6e']) if (!co('seda')[c]) co('seda')[c] = { ...co('mars')[c], lock: 0 };
  if (node) module.exports = Object.assign(B, { T, regle });
})(typeof self !== 'undefined' ? self : this);
