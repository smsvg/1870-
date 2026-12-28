// Les batailles : terrain, ordres de bataille, objectifs. Villages d'après leurs coordonnées réelles, bois, ravins et effectifs approchés.
(function (root) {
  'use strict';
  const h = (a, b) => a * 60 + (b || 0);
  const S = [];
  S.push({
    id: 'mars', name: 'Mars-la-Tour', date: '16 août 1870', start: h(9), end: h(21), season: 'ete', att: 'P', chef: 'Bazaine', power: 2, wary: 1, bold: { F: .95, P: .5 },
    home: { F: [12000, 2600], P: [4500, 9800] },
    base: (x, y, sm) => 240 + 55 * sm((x - 1200) / 6500),
    villages: [
    { id: 'mars', name: 'Mars-la-Tour', x: 1582, y: 4480, r: 330, vp: 1, owner: 'P' },
    { id: 'tron', name: 'Tronville', x: 4053, y: 6027, r: 230, vp: 1, owner: 'P' },
    { id: 'vion', name: 'Vionville', x: 6094, y: 5250, r: 260, vp: 1, owner: 'F' },
    { id: 'flav', name: 'Flavigny', x: 6750, y: 6120, r: 170, vp: 1, owner: 'F' },
    { id: 'rezo', name: 'Rezonville', x: 9193, y: 4637, r: 300, vp: 1, owner: 'F' },
    { id: 'grav', name: 'Gravelotte', x: 11600, y: 3500, r: 280 },
    { id: 'marc', name: 'Saint-Marcel', x: 5600, y: 2900, r: 220 },
    { id: 'brux', name: 'Bruville', x: 2650, y: 1250, r: 230 },
    { id: 'vill', name: 'Villers-aux-Bois', x: 7250, y: 2350, r: 160 },
    { id: 'gorz', name: 'Gorze', x: 9769, y: 9450, r: 300 },
    { id: 'puxi', name: 'Puxieux', x: 1500, y: 6700, r: 170 }
  ],
    woods: [
    { name: 'Bois de Tronville', p: [[3750, 4250], [4300, 3650], [5150, 3700], [5300, 4300], [4850, 4800], [4000, 4850]] },
    { name: 'Bois de Vionville', p: [[7550, 6900], [8250, 6500], [8900, 6700], [9000, 7600], [8500, 8300], [7600, 8000]] },
    { name: 'Bois de Saint-Arnould', p: [[9150, 6500], [9800, 6050], [10200, 6500], [10000, 8200], [9250, 8300]] },
    { name: 'Bois des Ognons', p: [[10650, 5300], [11600, 5000], [12100, 5400], [12100, 8300], [10800, 8100], [10500, 6500]] },
    { name: 'Bois de Gaumont', p: [[5700, 7700], [6700, 7500], [7000, 8300], [6400, 9100], [5600, 8700]] },
    { name: 'Bois Pierrot', p: [[6100, 3250], [6900, 2950], [7300, 3250], [6700, 3550]] },
    { name: 'Bois Leprince', p: [[7900, 2600], [8900, 2300], [9500, 2700], [9000, 3150], [8100, 3100]] },
    { name: 'Bois de Greyère', p: [[2850, 2350], [3400, 2150], [3650, 2650], [3150, 2850]] }
  ],
    roads: [
    { name: 'Route de Verdun', main: 1, p: [[0, 4350], [1582, 4480], [3500, 4980], [6094, 5250], [7600, 4950], [9193, 4637], [10500, 4050], [11600, 3500], [12000, 3350]] },
    { name: 'Voie romaine', p: [[3600, 3300], [5300, 3560], [7500, 3650], [9600, 3500], [11600, 3500]] },
    { p: [[1582, 4480], [1500, 6700], [1200, 9800]] },
    { p: [[1582, 4480], [2100, 3000], [2650, 1250], [2900, 0]] },
    { p: [[6094, 5250], [4053, 6027], [1500, 6700]] },
    { p: [[4053, 6027], [4700, 7600], [4900, 9800]] },
    { p: [[6094, 5250], [6750, 6120], [7300, 6750], [7400, 8200], [8600, 9000], [9769, 9450]] },
    { p: [[9193, 4637], [9050, 6200], [9150, 8000], [9769, 9450]] },
    { p: [[6094, 5250], [5600, 2900], [4200, 1600], [2650, 1250]] },
    { p: [[5600, 2900], [7250, 2350], [9700, 2000], [11600, 3500]] }
  ],
    ravines: [
    { name: 'Fond de la Cuve', d: 30, w: 230, p: [[4700, 3350], [3700, 3450], [2700, 3250], [1500, 2900], [0, 2500]] },
    { name: 'La Jurée', d: 55, w: 300, p: [[9350, 5350], [9950, 5900], [10350, 7200], [10250, 8600], [9769, 9450]] },
    { d: 65, w: 330, p: [[7250, 7000], [7450, 8300], [8500, 9200], [9769, 9450]] },
    { d: 13, w: 280, p: [[6250, 4750], [7050, 4400], [7600, 3950]] },
    { d: 35, w: 400, p: [[3500, 7300], [2600, 8200], [1600, 9800]] },
    { d: 40, w: 350, p: [[12000, 4100], [11700, 4700], [11900, 6500]] }
  ],
    corps: {
    F: {
      '2e': { name: '2e corps', chief: 'Frossard', delay: 3 },
      '6e': { name: '6e corps', chief: 'Canrobert', delay: 3 },
      G: { name: 'Garde impériale', chief: 'Bourbaki', delay: 3, lock: 15 * 60 + 30 },
      '3e': { name: '3e corps', chief: 'Le Bœuf', delay: 3, lock: 14 * 60 + 30 },
      '4e': { name: '4e corps', chief: 'Ladmirault', delay: 3 }
    },
    P: {
      III: { name: 'IIIe corps', chief: 'Alvensleben', delay: .8 },
      X: { name: 'Xe corps', chief: 'Voigts-Rhetz', delay: .8 },
      VIII: { name: 'VIIIe corps', chief: 'Rex', delay: .8 },
      Cav: { name: 'Cavalerie', chief: 'Rheinbaben', delay: .8 }
    }
  },
    // [camp, corps, type, nom, hommes, x, y, heure d'arrivée, qualité]
    oob: [
    ['P', 'Cav', 'cav', 'Redern', 1500, 4700, 5650, 0, 1.1], ['P', 'Cav', 'cav', 'Bredow', 1250, 3600, 5900, 0, 1.35],
    ['P', 'Cav', 'cav', 'Barby', 1500, 2100, 5000, 0, 1.1], ['P', 'Cav', 'cav', 'Rauch', 1200, 6700, 8900, h(9, 30), 1.1],
    ['P', 'Cav', 'cav', 'Grüter', 1200, 5500, 8900, h(9, 30), 1.1],
    ['P', 'III', 'art', 'Körber', 600, 4500, 5250, 0, 1.2],
    ['P', 'III', 'inf', 'Döring', 5600, 7700, 9600, h(9, 15), 1.2], ['P', 'III', 'inf', 'Schwerin', 5600, 6700, 9700, h(9, 45), 1.2],
    ['P', 'III', 'inf', 'Rothmaler', 5600, 4500, 9500, h(9, 20), 1.2], ['P', 'III', 'inf', 'Bismarck', 5600, 3900, 9500, h(9, 30), 1.2],
    ['P', 'III', 'art', 'Artillerie 5e div.', 650, 7200, 9600, h(9, 15), 1.2], ['P', 'III', 'art', 'Artillerie 6e div.', 650, 4700, 9600, h(9, 20), 1.2],
    ['P', 'III', 'art', 'Bülow', 950, 5600, 9700, h(9, 50), 1.2],
    ['P', 'X', 'inf', 'Lehmann', 4600, 2900, 9700, h(11, 45), 1.15],
    ['P', 'X', 'art', 'Artillerie Xe corps', 1000, 3300, 9700, h(12, 45), 1.2],
    ['P', 'X', 'inf', 'Diringshofen', 5200, 3300, 9700, h(15, 0), 1.15], ['P', 'X', 'inf', 'Woyna', 5200, 2800, 9700, h(15, 10), 1.15],
    ['P', 'X', 'art', 'Artillerie 20e div.', 700, 3000, 9700, h(14, 50), 1.2],
    ['P', 'X', 'inf', 'Wedell', 4600, 200, 4700, h(16, 0), 1.15], ['P', 'X', 'cav', 'Dragons de la Garde', 1000, 200, 5000, h(15, 40), 1.3],
    ['P', 'VIII', 'inf', 'Rex', 5400, 9000, 9700, h(15, 45), 1.15], ['P', 'VIII', 'art', 'Artillerie 16e div.', 550, 9200, 9700, h(15, 45), 1.2],

    ['F', '2e', 'cav', 'Murat', 1200, 5700, 5250, 0, .85], ['F', '2e', 'cav', 'Gramont', 1200, 7000, 4750, 0, 1],
    ['F', '2e', 'inf', 'Pouget', 3600, 7050, 5550, 0, 1], ['F', '2e', 'inf', 'Fauvart-Bastoul', 3400, 7250, 6100, 0, 1],
    ['F', '2e', 'inf', 'Valazé', 3700, 8000, 5850, 0, 1], ['F', '2e', 'inf', 'Jolivet', 3700, 8350, 5450, 0, 1],
    ['F', '2e', 'inf', 'Lapasset', 3300, 9200, 5600, 0, 1.1],
    ['F', '2e', 'art', 'Artillerie 2e corps', 900, 7900, 5250, 0, 1], ['F', '2e', 'mit', 'Mitrailleuses 2e c.', 350, 7650, 5700, 0, 1],
    ['F', '2e', 'cav', 'Valabrègue', 1000, 8600, 5000, 0, 1],
    ['F', '6e', 'inf', 'Sonnay', 3700, 7900, 4450, 0, 1.05], ['F', '6e', 'inf', 'Colin', 3700, 8000, 3950, 0, 1.05],
    ['F', '6e', 'inf', 'Péchot', 3900, 6600, 3750, 0, 1.05], ['F', '6e', 'inf', 'Leroy de Dais', 3900, 7200, 3350, 0, 1.05],
    ['F', '6e', 'inf', 'Marguenat', 3800, 9400, 4150, 0, 1.05], ['F', '6e', 'inf', 'Chanaleilles', 3600, 9900, 4400, 0, 1.05],
    ['F', '6e', 'art', 'Artillerie 6e corps', 900, 8300, 4200, 0, 1],
    ['F', 'G', 'inf', 'Jeanningros', 3300, 10600, 4500, 0, 1.35], ['F', 'G', 'inf', 'Lacroix', 3200, 10700, 4050, 0, 1.35],
    ['F', 'G', 'inf', 'Brincourt', 3800, 11300, 4350, 0, 1.35], ['F', 'G', 'inf', 'Garnier', 3700, 11400, 3900, 0, 1.35],
    ['F', 'G', 'art', 'Artillerie de la Garde', 1300, 10900, 3700, 0, 1.2], ['F', 'G', 'cav', 'Cuirassiers de la Garde', 1100, 10300, 3850, 0, 1.35],
    ['F', '3e', 'inf', 'Brauer', 3800, 7300, 200, h(12, 0), 1], ['F', '3e', 'inf', 'Sanglé-Ferrière', 3800, 6800, 200, h(12, 15), 1],
    ['F', '3e', 'inf', 'Nayral', 3700, 7800, 200, h(12, 40), 1], ['F', '3e', 'inf', 'Duplessis', 3700, 8200, 200, h(12, 50), 1],
    ['F', '3e', 'art', 'Artillerie 3e corps', 900, 7000, 200, h(12, 20), 1], ['F', '3e', 'mit', 'Mitrailleuses 3e c.', 350, 7500, 200, h(12, 20), 1],
    ['F', '3e', 'cav', 'Clérembault', 1300, 6300, 200, h(12, 30), 1],
    ['F', '4e', 'inf', 'Bellecourt', 3700, 4300, 200, h(14, 0), 1.1], ['F', '4e', 'inf', 'Pradier', 3700, 3800, 200, h(14, 15), 1.1],
    ['F', '4e', 'art', 'Artillerie 4e corps', 900, 4100, 200, h(14, 20), 1], ['F', '4e', 'cav', 'Legrand', 1200, 2600, 200, h(14, 30), 1.05],
    ['F', '4e', 'inf', 'Brayer', 3800, 3300, 200, h(15, 40), 1.1], ['F', '4e', 'inf', 'Goldberg', 3800, 2900, 200, h(15, 50), 1.1],
    ['F', '4e', 'mit', 'Mitrailleuses 4e c.', 350, 3500, 200, h(15, 45), 1]
  ],
    sudden: { F: { keys: ['vion', 'mars'], say: 'La route de Verdun est ouverte' }, P: { keys: ['rezo'], say: 'Rezonville est aux Prussiens' } },
    stars: { F: ['vion', 'mars'], P: ['vion', 'rezo'] },
    final: own => own('vion') === 'P' ? 'P' : own('mars') === 'F' ? 'F' : 'N',
    dec: {
      F: [{ key: '3e', lock: '3e', dt: 45, corps: ['3e'], n: 'Engager le 3e corps', t: 'Quatre brigades de Le Bœuf, au nord. Elles arrivent aussi plus tôt.', log: 'Bazaine cède et engage le 3e corps' },
        { key: 'G', lock: 'G', n: 'Engager la Garde', t: 'Quatre brigades d’élite et l’artillerie, près de Gravelotte.', log: 'Bazaine cède et engage la Garde impériale' },
        { key: '4e', dt: 60, corps: ['4e'], n: 'Presser le 4e corps', t: 'Ladmirault arrive une heure plus tôt vers Bruville, face à Mars-la-Tour.', log: 'Ladmirault presse le pas vers Bruville' }],
      P: [{ key: 'krupp', dt: 60, corps: ['X', 'VIII'], tired: 1, n: 'Marcher au canon', t: 'Les Xe et VIIIe corps arrivent une heure plus tôt, mais fatigués.', log: 'Les Xe et VIIIe corps marchent au canon' }]
    },
    decT: ['Insister auprès de Bazaine', 'Le maréchal craint d’être coupé de Metz et retient ses réserves.'],
    goals: { F: 'Tenir Vionville et Mars-la-Tour ensemble pendant une heure, ou les tenir à 21 h.', P: 'Tenir Vionville à 21 h, ou Rezonville pendant une heure.' },
    tip: { F: 'L’avant-garde prussienne arrive à l’ouest de Vionville.', P: 'Le IIIe corps débouche du sud dans quelques minutes.' },
    ends: {
      F: ['La route de Verdun est ouverte', 'L’armée du Rhin échappe au piège de Metz.'],
      P: ['La route de Verdun est coupée', 'Comme en 1870, Bazaine va se replier sous Metz et ne plus en sortir.'],
      N: ['La nuit tombe sans vainqueur', 'Les Français gardent Vionville, mais Mars-la-Tour barre toujours la route.']
    },
    hist: { w: 'P', F: 17007, P: 15799 },
    goal(G, u, POS) {
      const t = G.t, own = id => G.vps.find(v => v.id === id).owner, bold = G.level * .5;
    if (u.side === 'P') {
      const n = u.name;
      if (own('mars') === 'F' && (n === 'Woyna' || n === 'Diringshofen' || n === 'Lehmann' && G.level > 0)) return [...POS('mars'), 1];
      if (n === 'Döring') return [7700, 6350, 1];
      if (n === 'Schwerin') return own('flav') === 'F' ? [...POS('flav'), 1] : [7000, 5900, 1];
      if (n === 'Rothmaler') return own('vion') === 'F' ? [...POS('vion'), 1] : [6350, 5250, 0];
      if (n === 'Bismarck') return own('vion') === 'F' ? [5800, 4900, 1] : [5850, 4750, 0];
      if (n === 'Lehmann') return [4650, 4350, 0];
      if (n === 'Diringshofen') return own('vion') === 'F' ? [...POS('vion'), 1] : [4900, 4150, 0];
      if (n === 'Woyna') return own('tron') === 'F' ? [...POS('tron'), 1] : [4100, 4200, 0];
      if (n === 'Wedell') return own('mars') === 'F' ? [...POS('mars'), 1] : [2300, 4050, 0];
      if (n === 'Rex') return [8900, 5900, 1];
      if (u.type === 'art') return ({ 'Körber': [5000, 5250, 0], 'Artillerie 5e div.': [6900, 7000, 0], 'Artillerie 6e div.': [5300, 5650, 0], 'Bülow': [6100, 6450, 0], 'Artillerie Xe corps': [3900, 5250, 0], 'Artillerie 20e div.': [3000, 4900, 0], 'Artillerie 16e div.': [8300, 6600, 0] })[n];
      return ({ Redern: [4300, 5600, 0], Bredow: [5000, 5500, 0], Barby: [2700, 4700, 0], Rauch: [6900, 7300, 0], 'Grüter': [6000, 6900, 0], 'Dragons de la Garde': [1300, 4700, 0] })[n];
    }
    const c = u.corps, n = u.name;
    // si les Prussiens n'ont pas pris Vionville, l'armée française finit par comprendre qu'ils bluffent
    if (own('vion') === 'F' && t > h(14, 30) - G.level * 45) {
      const s = own('tron') === 'P' ? POS('tron') : POS('mars');
      if (n === 'Sonnay' || n === 'Colin' || n === 'Pouget') return [s[0], s[1], 1];
      if (n === 'Brauer' || n === 'Sanglé-Ferrière' || n === 'Bellecourt' || n === 'Pradier') return [...POS('mars'), 1];
      if (n === 'Artillerie 6e corps' || n === 'Artillerie 3e corps') return [n[11] === '6' ? 5900 : 5000, 5000, 0];
    }
    if (c === '2e') return ({ Pouget: [7100, 5500, 0], 'Fauvart-Bastoul': own('flav') === 'F' ? [6950, 6050, 0] : [7700, 5700, 0], 'Valazé': [8000, 5950, 0], Jolivet: [8400, 5500, 0], Lapasset: [9200, 5700, 0], 'Artillerie 2e corps': [8000, 5150, 0], 'Mitrailleuses 2e c.': [7800, 5700, 0], Murat: [8700, 4300, 0], Gramont: [8900, 4000, 0], 'Valabrègue': [9000, 4900, 0] })[n];
    if (c === '6e') {
      const push = t > h(13, 45) && t < h(17) && own('vion') === 'P' && G.level > 0;
      return ({ Sonnay: push ? [6700, 4950, 1] : [7400, 4600, 0], Colin: push ? [6600, 4450, 1] : [7300, 4150, 0], 'Péchot': push ? [6200, 4200, 1] : [6500, 3850, 0], 'Leroy de Dais': [6900, 3700, 0], Marguenat: [8600, 4600, 0], Chanaleilles: [9000, 5000, 0], 'Artillerie 6e corps': [7900, 3950, 0] })[n];
    }
    if (c === 'G') return ({ Jeanningros: [9000, 5250, 0], Lacroix: [8700, 5000, 0], Brincourt: [9700, 5100, 0], Garnier: [9600, 4600, 0], 'Artillerie de la Garde': [9000, 4400, 0], 'Cuirassiers de la Garde': [9300, 4100, 0] })[n];
    const late = t > h(15) - bold * 60, vion = own('vion') === 'P';
    if (c === '3e') return ({ Brauer: late ? [4800, 4000, 1] : [5300, 3300, 0], 'Sanglé-Ferrière': late ? [5400, 4200, 1] : [5900, 3500, 0], Nayral: late && vion ? [5900, 4400, 1] : [6300, 3500, 0], Duplessis: [6700, 3300, 0], 'Artillerie 3e corps': [5800, 3300, 0], 'Mitrailleuses 3e c.': [5500, 3500, 0], 'Clérembault': [4600, 2300, 0] })[n];
    const go = t > h(16, 30) && G.level > 0;
    return ({ Bellecourt: late ? [4200, 3900, 1] : [4100, 2900, 0], Pradier: late ? [3600, 3700, 1] : [3500, 2800, 0], Brayer: go ? [...POS('mars'), 1] : [2800, 2700, 0], Goldberg: go ? [2200, 3900, 1] : [2400, 2600, 0], 'Artillerie 4e corps': [3500, 2750, 0], 'Mitrailleuses 4e c.': [2900, 2900, 0], Legrand: [1900, 2500, 0] })[n];
    }
  });
  if (typeof module !== 'undefined') module.exports = S; else root.BATAILLES = S;
})(typeof self !== 'undefined' ? self : this);
