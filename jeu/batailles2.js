// Les dix autres batailles, dans l'ordre chronologique. Villages placés d'après leurs coordonnées ; bois, rivières, effectifs et horaires approchés.
(function (root) {
  'use strict';
  const S = typeof module !== 'undefined' ? require('./scenarios.js') : root.BATAILLES;
  const h = (a, b) => a * 60 + (b || 0);
  // o = coin nord-ouest [lat, lon], k = échelle (1 = grandeur réelle)
  const geo = (lat0, lon0, k) => (lat, lon) => [Math.round((lon - lon0) * 111320 * Math.cos(lat0 * Math.PI / 180) * k), Math.round((lat0 - lat) * 111200 * k)];
  const vil = (P, l) => l.map(([id, name, lat, lon, r, owner]) => { const [x, y] = P(lat, lon); return { id, name, x, y, r: r || 200, ...(owner ? { vp: 1, owner } : {}) }; });
  // routes : suite d'identifiants de villages ou de points
  const roads = (V, l) => l.map(([main, ...p]) => ({ main, p: p.map(q => typeof q === 'string' ? (v => [v.x, v.y])(V.find(v => v.id === q)) : q) }));
  const W = Math.PI, C = (name, chief, delay, lock) => ({ name, chief, delay, ...(lock ? { lock } : {}) });
  const F = 'F', P = 'P', FD = 3, PD = .8;
  const add = (o, P0, V, rd) => { const vs = vil(P0, V); S.push({ chef: 'Le commandement', power: 0, dec: { F: [], P: [] }, season: 'ete', ravines: [], rivers: [], hills: [], ...o, villages: vs, roads: roads(vs, rd) }); };
  const A = (a, t) => ({ a, t }), Hd = (x, y, t) => ({ h: [x, y], t });
  const canon = (corps, t) => ({ power: 1, d: { key: 'canon', dt: 45, corps, tired: 1, n: 'Marcher au canon', t, log: 'Les renforts marchent au canon' } });

  // 1. Wissembourg
  add({
    id: 'wiss', name: 'Wissembourg', date: '4 août 1870', start: h(8), end: h(14), att: P, home: { F: [3000, 9800], P: [9000, 0] }, face: { F: -W / 2 + .3, P: W / 2 },
    hills: [{ x: 5900, y: 5500, h: 45, r: 1300 }, { x: 1500, y: 1500, h: 110, r: 2600 }, { x: 3500, y: 4700, h: 40, r: 1500 }],
    rivers: [{ name: 'La Lauter', w: 60, p: [[0, 2500], [3600, 2450], [6200, 2850], [8200, 3850], [12000, 4350]] }],
    woods: [{ name: 'Forêt du Mundat', p: [[0, 0], [4600, 0], [4200, 1500], [2200, 2000], [0, 1900]] }, { name: 'Bienwald', p: [[9300, 4900], [12100, 4800], [12100, 8300], [10300, 8000], [9500, 6600]] }],
    corps: { F: { D: C('Division Douay', 'Douay', FD) }, P: { BII: C('IIe corps bavarois', 'Hartmann', PD), V: C('Ve corps', 'Kirchbach', PD), XI: C('XIe corps', 'Bose', PD) } },
    oob: [
      [F, 'D', 'inf', '1er tirailleurs algériens', 2300, 6900, 3500, 0, 1.25], [F, 'D', 'inf', '74e de ligne', 2200, 6250, 3650, 0, 1.05], [F, 'D', 'inf', '50e de ligne', 1900, 6200, 5000, 0, 1.05], [F, 'D', 'inf', '78e de ligne', 1500, 5100, 4300, 0, 1.05],
      [F, 'D', 'art', 'Artillerie Douay', 420, 5700, 5000, 0, 1], [F, 'D', 'mit', 'Mitrailleuses Douay', 200, 5900, 4400, 0, 1], [F, 'D', 'cav', '3e hussards', 800, 5000, 6200, 0, 1],
      [P, 'BII', 'inf', '7e brigade bavaroise', 4700, 6700, 900, 0, 1, A(['wsb'])], [P, 'BII', 'inf', '8e brigade bavaroise', 4700, 4900, 700, h(9), 1, A(['wsb'])], [P, 'BII', 'art', 'Artillerie bavaroise', 700, 7300, 1300, 0, 1, A(['wsb'])],
      [P, 'V', 'inf', '17e brigade', 5000, 11700, 3200, h(9, 45), 1.15, A(['alte', 'geis'])], [P, 'V', 'inf', '18e brigade', 5000, 11700, 2300, h(10, 15), 1.15, A(['wsb', 'geis'])], [P, 'V', 'art', 'Artillerie Ve corps', 900, 11700, 2800, h(9, 30), 1.2, A(['geis'])],
      [P, 'XI', 'inf', '41e brigade', 5000, 11700, 4700, h(10), 1.15, A(['geis'])], [P, 'XI', 'art', 'Artillerie XIe corps', 700, 11700, 4500, h(10, 30), 1.2, A(['geis'])]
    ],
    sudden: { P: { keys: ['wsb', 'geis'] } }, fire: { F: 1.3, P: 0.8 }, bold: { F: .6, P: .4 },
    goals: { F: 'Tenir encore Wissembourg et le Geisberg à 14 h.', P: 'Prendre Wissembourg et le Geisberg.' },
    tip: { F: 'Ta division est seule sur la frontière, à un contre quatre.', P: 'Les Bavarois ouvrent le feu, les Ve et XIe corps arrivent par l’est.' },
    ends: { F: ['La frontière tient', 'Douay a gagné une journée. Mac-Mahon peut rassembler son corps.'], P: ['Wissembourg est tombée', 'La route de l’Alsace est ouverte.'], N: ['Un repli en bon ordre', 'La ville ou le plateau tient encore. La division Douay se retire sans être détruite.'] },
    hist: { w: P, F: 2300, P: 1551 }
  }, geo(49.065, 7.86, 1), [['wsb', 'Wissembourg', 49.037, 7.945, 330, F], ['alte', 'Altenstadt', 49.028, 7.972, 200, F], ['geis', 'Le Geisberg', 49.018, 7.945, 130, F], ['schw', 'Schweigen', 49.053, 7.955, 200], ['weil', 'Weiler', 49.046, 7.91, 150], ['rott', 'Rott', 49.017, 7.908, 180], ['stei', 'Steinseltz', 49.004, 7.928, 200], ['ried', 'Riedseltz', 48.989, 7.948, 220]],
  [[1, [7500, 0], 'schw', 'wsb', 'geis', 'ried', [6200, 9800]], [0, 'wsb', 'alte', [12000, 3900]], [0, [0, 2900], 'weil', 'wsb'], [0, 'wsb', 'rott', [0, 6600]], [0, 'rott', 'stei', 'ried', [12000, 9000]]]);

  // 2. Frœschwiller
  add({
    id: 'froe', name: 'Frœschwiller', date: '6 août 1870', start: h(8), end: h(17), att: P, home: { F: [0, 5600], P: [12000, 4800] }, power: 1,
    base: (x, y, sm) => 200 + 50 * sm(1 - Math.abs(x - 3800) / 3600), rivers: [{ name: 'La Sauer', w: 60, p: [[6500, 0], [6900, 2600], [7000, 4700], [7350, 6300], [7450, 7800], [7700, 9800]] }],
    woods: [{ name: 'Bois de Frœschwiller', p: [[3900, 1700], [5700, 1900], [6200, 3300], [5300, 3900], [4000, 3300]] }, { name: 'Le Niederwald', p: [[4700, 6700], [6000, 6350], [6500, 7300], [5600, 8000], [4700, 7700]] }, { name: 'Le Grosswald', p: [[900, 7000], [3300, 6600], [3600, 8500], [1300, 8900]] }],
    corps: { F: { '1er': C('1er corps', 'Mac-Mahon', FD), '7e': C('Division Conseil-Dumesnil', 'Conseil-Dumesnil', FD), R: C('Cavalerie de réserve', 'Bonnemains', FD) }, P: { BII: C('IIe corps bavarois', 'Hartmann', PD), V: C('Ve corps', 'Kirchbach', PD), XI: C('XIe corps', 'Bose', PD), BI: C('Ier corps bavarois', 'Von der Tann', PD), WU: C('Division wurtembergeoise', 'Obernitz', PD) } },
    oob: [
      [F, '1er', 'inf', 'Wolff', 3800, 4400, 3900, 0, 1.1], [F, '1er', 'inf', 'Postis du Houlbec', 4200, 5500, 3950, 0, 1.15], [F, '1er', 'inf', 'L’Hériller', 4300, 5900, 4700, 0, 1.15], [F, '1er', 'inf', 'Lefèbvre', 4400, 6000, 5500, 0, 1.15],
      [F, '1er', 'inf', 'Fraboulet', 3600, 6300, 7300, 0, 1.1], [F, '1er', 'inf', 'Lacretelle', 4200, 5900, 8200, 0, 1.15], [F, '1er', 'inf', '1er tirailleurs algériens', 1600, 4500, 5600, 0, 1.2], [F, '1er', 'inf', '74e de ligne', 1700, 4200, 5000, 0, 1.05],
      [F, '1er', 'art', 'Artillerie 1er corps', 1200, 5300, 4900, 0, 1.05], [F, '1er', 'art', 'Artillerie de réserve', 900, 5200, 6200, 0, 1.05], [F, '1er', 'mit', 'Mitrailleuses 1er c.', 400, 5600, 5400, 0, 1], [F, '1er', 'cav', 'Michel', 1200, 4500, 7900, 0, 1.2],
      [F, '7e', 'inf', 'Nicolaï', 3400, 4800, 6600, 0, 1], [F, '7e', 'inf', 'Maire', 3600, 4400, 6200, 0, 1], [F, 'R', 'cav', 'Bonnemains', 1900, 3500, 5500, 0, 1.15],
      [P, 'BII', 'inf', '7e brigade bavaroise', 4500, 5200, 600, h(8), 1, A(['froe'])], [P, 'BII', 'inf', '8e brigade bavaroise', 4500, 7000, 700, h(8, 15), 1, A(['froe'])], [P, 'BII', 'art', 'Artillerie bavaroise', 700, 6600, 400, h(8, 30), 1, A(['froe'])],
      [P, 'V', 'art', 'Artillerie Ve corps', 1100, 9200, 4700, 0, 1.2, Hd(8300, 4800, h(8, 30))], [P, 'V', 'inf', '20e brigade', 5000, 9300, 5300, 0, 1.15, A(['woer', 'elsa', 'froe'], h(9))], [P, 'V', 'inf', '17e brigade', 4800, 11700, 4200, h(10), 1.15, A(['woer', 'elsa', 'froe'])], [P, 'V', 'inf', '18e brigade', 4800, 11700, 5000, h(11), 1.15, A(['woer', 'elsa'])], [P, 'V', 'inf', '19e brigade', 5000, 11700, 5700, h(11, 30), 1.15, A(['elsa', 'froe'])],
      [P, 'XI', 'art', 'Artillerie XIe corps', 1100, 11700, 7600, h(9), 1.2, A(['mors'])], [P, 'XI', 'inf', '41e brigade', 4800, 11700, 7000, h(9, 15), 1.15, A(['elsa'], h(11))], [P, 'XI', 'inf', '42e brigade', 5000, 11700, 7900, h(9, 45), 1.15, A(['mors', 'elsa'], h(11))], [P, 'XI', 'inf', '43e brigade', 5000, 11700, 8700, h(11), 1.15, A(['mors', 'elsa', 'froe'])], [P, 'XI', 'inf', '44e brigade', 5000, 11700, 7400, h(11, 45), 1.15, A(['elsa', 'froe'])],
      [P, 'BI', 'inf', '1re brigade bavaroise', 4500, 9500, 300, h(12), 1, A(['froe'])], [P, 'BI', 'inf', '2e brigade bavaroise', 4500, 10500, 300, h(12, 45), 1, A(['froe'])], [P, 'BI', 'art', '1re artillerie bavaroise', 700, 10000, 300, h(12, 30), 1, A(['froe'])],
      [P, 'WU', 'inf', '1re brigade wurtembergeoise', 4500, 11700, 9200, h(13, 30), 1.05, A(['mors', 'elsa', 'froe'])]
    ],
    sudden: { P: { keys: ['froe', 'elsa'] } }, fire: { F: 1, P: .82 }, bold: { F: .7, P: .45 },
    dec: { F: [], P: [canon(['XI', 'BI', 'WU'], 'Le XIe corps, les Bavarois et les Wurtembergeois arrivent 45 minutes plus tôt, mais fatigués.').d] },
    goals: { F: 'Tenir encore Frœschwiller et Elsasshausen à 17 h.', P: 'Prendre Elsasshausen et Frœschwiller.' },
    tip: { F: 'Tu tiens les hauteurs à l’ouest de la Sauer. L’ennemi grossit d’heure en heure.', P: 'Le Ve corps tient Wœrth sous ses canons. Attends le XIe corps pour déborder par le sud.' },
    ends: { F: ['L’Alsace tient', 'Mac-Mahon a repoussé la IIIe armée. Strasbourg n’est pas isolée.'], P: ['L’Alsace est perdue', 'Mac-Mahon se replie vers Châlons. Strasbourg va être assiégée.'], N: ['Une retraite disputée', 'Mac-Mahon recule, mais son corps reste une armée.'] },
    hist: { w: P, F: 15096, P: 10549 }
  }, geo(48.985, 7.655, 1), [['froe', 'Frœschwiller', 48.941, 7.72, 230, F], ['elsa', 'Elsasshausen', 48.932, 7.726, 130, F], ['woer', 'Wœrth', 48.941, 7.746, 260, F], ['mors', 'Morsbronn', 48.905, 7.742, 200, F], ['guns', 'Gunstett', 48.915, 7.765, 200], ['spac', 'Spachbach', 48.927, 7.762, 160], ['goer', 'Gœrsdorf', 48.956, 7.765, 190], ['dief', 'Dieffenbach', 48.942, 7.79, 190], ['lang', 'Langensoultzbach', 48.973, 7.735, 190], ['reic', 'Reichshoffen', 48.934, 7.664, 280], ['eber', 'Eberbach', 48.915, 7.712, 160]],
  [[1, [0, 5600], 'reic', 'froe', 'woer', 'dief', [12000, 4800]], [0, 'lang', [6500, 3000], 'woer', 'spac', 'guns', [8300, 9800]], [0, 'froe', 'elsa', 'eber', 'mors', 'guns', [12000, 7600]], [0, 'woer', 'goer', [12000, 2300]], [0, 'froe', [5000, 3000], 'lang', [6000, 0]]]);

  // 3. Spicheren
  add({
    id: 'spic', name: 'Spicheren', date: '6 août 1870', start: h(11, 30), end: h(20), att: P, home: { F: [3000, 9800], P: [8000, 0] }, face: { F: -W / 2, P: W / 2 }, power: 1,
    base: () => 210, hills: [{ x: 6200, y: 6700, h: 85, r: 1900 }, { x: 5650, y: 5000, h: 40, r: 700 }, { x: 8300, y: 7000, h: 60, r: 1500 }], rivers: [{ name: 'La Sarre', w: 130, p: [[4800, 0], [6300, 900], [7700, 1300], [9500, 1700], [12000, 3200]] }],
    woods: [{ name: 'Forêt de Stiring', p: [[500, 3200], [2900, 2900], [3000, 4300], [1700, 5600], [500, 5100]] }, { name: 'Giffertwald', p: [[6300, 4500], [7800, 4400], [8000, 5700], [6700, 5700]] }, { name: 'Pfaffenwald', p: [[8400, 5000], [9900, 5100], [9700, 6500], [8500, 6200]] }],
    corps: { F: { '2e': C('2e corps', 'Frossard', FD) }, P: { VII: C('VIIe corps', 'Kameke', PD), VIII: C('VIIIe corps', 'Goeben', PD), III: C('IIIe corps', 'Alvensleben', PD) } },
    oob: [
      [F, '2e', 'inf', 'Doëns', 3900, 5700, 5200, 0, 1.05], [F, '2e', 'inf', 'Micheler', 4200, 7000, 5900, 0, 1.05], [F, '2e', 'inf', 'Jolivet', 3700, 3700, 5000, 0, 1], [F, '2e', 'inf', 'Valazé', 3700, 1900, 6500, 0, 1], [F, '2e', 'inf', 'Pouget', 3600, 5200, 7200, h(13), 1], [F, '2e', 'inf', 'Fauvart-Bastoul', 3400, 4000, 9500, h(13, 30), 1],
      [F, '2e', 'art', 'Artillerie 2e corps', 900, 5900, 6000, 0, 1], [F, '2e', 'mit', 'Mitrailleuses 2e c.', 350, 4100, 5500, 0, 1], [F, '2e', 'cav', 'Valabrègue', 1000, 3600, 6900, 0, 1],
      [P, 'VII', 'inf', '27e brigade', 5800, 5600, 2300, 0, 1.15, A(['roth'])], [P, 'VII', 'art', 'Artillerie 14e div.', 700, 6300, 2700, 0, 1.2, A(['roth'])], [P, 'VII', 'inf', '28e brigade', 5800, 5000, 300, h(12, 45), 1.15, A(['stir'])], [P, 'III', 'cav', 'Redern', 1500, 7900, 2300, 0, 1.1],
      [P, 'VIII', 'inf', 'Rex', 5200, 7600, 300, h(15), 1.15, A(['roth', 'spid'])], [P, 'III', 'inf', 'Döring', 5600, 9000, 300, h(15, 15), 1.2, A(['roth', 'spid'])], [P, 'III', 'art', 'Bülow', 950, 8400, 300, h(15, 15), 1.2, A(['roth'])], [P, 'III', 'inf', 'Schwerin', 5600, 7000, 300, h(16, 15), 1.2, A(['stir', 'spid'])], [P, 'VII', 'inf', '25e brigade', 5200, 300, 4300, h(17, 30), 1.1, A(['forb', 'stir'])]
    ],
    sudden: { P: { keys: ['roth', 'stir'] } }, bold: { F: .7, P: .42 }, fire: { F: 1, P: .85 },
    dec: { F: [], P: [canon(['VIII', 'III'], 'La brigade Rex et le IIIe corps arrivent 45 minutes plus tôt, mais fatigués.').d] },
    goals: { F: 'Garder le Rotherberg et Stiring à 20 h.', P: 'Prendre le Rotherberg et Stiring-Wendel.' },
    tip: { F: 'Tu tiens le plateau. Les Prussiens attaquent sans attendre leurs renforts.', P: 'Kameke attaque trop tôt. Tiens jusqu’à l’arrivée des autres divisions.' },
    ends: { F: ['Le plateau tient', 'Frossard garde la Lorraine et l’élan prussien est brisé.'], P: ['Le plateau est pris', 'Frossard se replie sur Metz. La Lorraine est ouverte.'], N: ['La nuit sépare les adversaires', 'Frossard se replie dans l’ordre.'] },
    hist: { w: P, F: 4078, P: 4871 }
  }, geo(49.25, 6.885, 1), [['roth', 'Rotherberg', 49.2085, 6.962, 90, F], ['stir', 'Stiring-Wendel', 49.204, 6.932, 250, F], ['spid', 'Spicheren', 49.193, 6.966, 220, F], ['forb', 'Forbach', 49.188, 6.9, 330, F], ['sarr', 'Sarrebruck', 49.235, 6.99, 420], ['etzl', 'Etzling', 49.178, 6.958, 160], ['alst', 'Alsting', 49.18, 7.0, 180], ['brem', 'La Brême d’Or', 49.2135, 6.948, 90]],
  [[1, 'sarr', 'brem', 'stir', 'forb', [0, 8000]], [0, 'brem', 'roth', 'spid', 'etzl', [4800, 9800]], [0, 'sarr', 'alst', [8800, 9800]], [0, 'spid', 'alst', [12000, 7300]], [0, 'forb', 'etzl'], [0, 'sarr', [8200, 0]]]);

  // 5. Saint-Privat
  add({
    id: 'priv', name: 'Saint-Privat', date: '18 août 1870', start: h(11, 45), end: h(20, 30), att: P, home: { F: [12000, 6500], P: [0, 6500] }, chef: 'Bourbaki', power: 1,
    base: (x, y, sm) => 230 + 85 * sm((x - 3600) / 3600), ravines: [{ d: 30, w: 300, p: [[1500, 0], [2300, 1500], [1500, 3500], [500, 5000]] }],
    woods: [{ name: 'Bois de la Cusse', p: [[5000, 6300], [6000, 6100], [6100, 7000], [5200, 7300]] }, { name: 'Forêt de Jaumont', p: [[8300, 1400], [10500, 900], [10900, 3000], [8900, 3000]] }, { name: 'Bois de Saulny', p: [[9400, 5200], [11600, 4800], [12100, 8000], [9900, 8200]] }, { name: 'Bois des Génivaux', p: [[5600, 8900], [7000, 8700], [7000, 9900], [5700, 9900]] }],
    corps: { F: { '6e': C('6e corps', 'Canrobert', FD), '4e': C('4e corps', 'Ladmirault', FD), G: C('Garde impériale', 'Picard', FD, h(18, 30)) }, P: { IX: C('IXe corps', 'Manstein', PD), GP: C('Garde prussienne', 'Auguste de Wurtemberg', PD), XII: C('XIIe corps saxon', 'Albert de Saxe', PD), X: C('Xe corps', 'Voigts-Rhetz', PD) } },
    oob: [
      [F, '6e', 'inf', 'Péchot', 3500, 6500, 1900, 0, 1.1], [F, '6e', 'inf', 'Leroy de Dais', 3500, 7300, 2400, 0, 1.1], [F, '6e', 'inf', 'Sonnay', 3200, 6200, 2900, 0, 1.1], [F, '6e', 'inf', 'Colin', 3000, 4700, 3200, 0, 1.1], [F, '6e', 'inf', 'Marguenat', 3400, 6250, 3800, 0, 1.1], [F, '6e', 'inf', 'Chanaleilles', 3300, 6500, 4500, 0, 1.1], [F, '6e', 'art', 'Artillerie 6e corps', 900, 6900, 3200, 0, 1], [F, '6e', 'cav', 'Du Barail', 1200, 8000, 3700, 0, 1.05],
      [F, '4e', 'inf', 'Brayer', 3600, 6500, 5300, 0, 1.1], [F, '4e', 'inf', 'Goldberg', 3600, 7100, 5000, 0, 1.1], [F, '4e', 'inf', 'Bellecourt', 3400, 6700, 6400, 0, 1.1], [F, '4e', 'inf', 'Pradier', 3400, 6900, 7300, 0, 1.1], [F, '4e', 'inf', 'Pajol', 3700, 7800, 6300, 0, 1.05], [F, '4e', 'art', 'Artillerie 4e corps', 1000, 7400, 6800, 0, 1], [F, '4e', 'mit', 'Mitrailleuses 4e c.', 350, 7000, 5800, 0, 1],
      [F, 'G', 'inf', 'Jeanningros', 3000, 11500, 6100, 0, 1.35], [F, 'G', 'inf', 'Lacroix', 3000, 11500, 5300, 0, 1.35], [F, 'G', 'art', 'Artillerie de la Garde', 900, 11300, 6700, 0, 1.2],
      [P, 'IX', 'art', 'Artillerie IXe corps', 1300, 4300, 7000, 0, 1.2, Hd(4900, 6600, 0)], [P, 'IX', 'inf', '49e brigade hessoise', 4800, 3300, 6500, 0, 1.1, A(['aman'], h(15))], [P, 'IX', 'inf', '50e brigade hessoise', 4800, 3500, 7300, 0, 1.1, A(['aman'], h(16))], [P, 'IX', 'inf', '36e brigade', 5000, 3000, 8200, h(12), 1.15, A(['aman'], h(15))],
      [P, 'GP', 'art', 'Artillerie de la Garde pr.', 1200, 300, 5200, h(12, 45), 1.25, A(['priv'])], [P, 'GP', 'inf', '1re brigade de la Garde', 5000, 300, 4300, h(13), 1.35, A(['stma', 'priv'])], [P, 'GP', 'inf', '4e brigade de la Garde', 5000, 300, 4900, h(13, 45), 1.35, A(['stma', 'priv'], h(16, 45))], [P, 'GP', 'inf', '2e brigade de la Garde', 5000, 300, 5600, h(14, 30), 1.35, A(['priv'], h(17))], [P, 'GP', 'inf', '3e brigade de la Garde', 5000, 300, 6400, h(14), 1.35, A(['aman'], h(16, 45))],
      [P, 'XII', 'inf', '47e brigade saxonne', 5200, 300, 3400, h(13, 30), 1.15, A(['stma', 'priv'])], [P, 'XII', 'inf', '48e brigade saxonne', 5200, 900, 300, h(15), 1.15, A(['ronc', 'priv'])], [P, 'XII', 'inf', '45e brigade saxonne', 5200, 1500, 300, h(15, 30), 1.15, A(['ronc', 'priv'])], [P, 'XII', 'inf', '46e brigade saxonne', 5200, 2100, 300, h(16), 1.15, A(['ronc', 'priv'])], [P, 'XII', 'art', 'Artillerie saxonne', 1300, 300, 2500, h(14), 1.2, A(['ronc'])],
      [P, 'X', 'inf', 'Diringshofen', 4000, 300, 5000, h(17, 30), 1.1, A(['priv'])], [P, 'X', 'art', 'Artillerie Xe corps', 900, 300, 5600, h(17), 1.2, A(['priv'])]
    ],
    sudden: { P: { keys: ['priv', 'ronc'] } }, bold: { F: .7, P: .42 }, fire: { F: 1.45, P: 0.75 },
    dec: { F: [{ key: 'G', lock: 'G', n: 'Engager les grenadiers de la Garde', t: 'Bourbaki attend un ordre de Bazaine qui ne viendra qu’au soir.', log: 'Les grenadiers de la Garde marchent vers Amanvillers' }], P: [canon(['XII', 'X'], 'Les Saxons et le Xe corps arrivent 45 minutes plus tôt, mais fatigués.').d] },
    decT: ['Appeler la Garde', 'Les grenadiers sont tout près, mais personne n’ose les engager.'],
    goals: { F: 'Garder Saint-Privat et Roncourt à 20 h 30.', P: 'Prendre Roncourt et Saint-Privat.' },
    tip: { F: 'Ton glacis est nu et le Chassepot porte loin. Surveille ta droite, vers Roncourt.', P: 'N’attaque pas le glacis de face. Attends les Saxons, qui débordent par le nord.' },
    ends: { F: ['Le glacis tient', 'La Garde prussienne est brisée. L’armée du Rhin peut quitter Metz.'], P: ['Metz est encerclée', 'L’armée du Rhin est enfermée. Il ne reste que l’armée de Châlons.'], N: ['La nuit tombe sur le glacis', 'La ligne a plié sans rompre, mais Bazaine rentre sous Metz.'] },
    hist: { w: P, F: 12275, P: 20163 }
  }, geo(49.222, 5.945, 1), [['priv', 'Saint-Privat', 49.189, 6.038, 260, F], ['ronc', 'Roncourt', 49.206, 6.04, 200, F], ['stma', 'Sainte-Marie', 49.193, 6.006, 230, F], ['aman', 'Amanvillers', 49.168, 6.047, 220, F], ['stai', 'Saint-Ail', 49.178, 6.003, 150], ['habo', 'Habonville', 49.169, 6.01, 160], ['vern', 'Vernéville', 49.147, 6.008, 190], ['mont', 'Montigny', 49.155, 6.047, 110], ['aubo', 'Auboué', 49.212, 5.975, 190], ['bati', 'Batilly', 49.176, 5.97, 180]],
  [[1, [0, 1800], 'aubo', 'stma', 'priv', [9300, 4000], [12000, 4600]], [0, 'priv', 'aman', 'mont', [7800, 9800]], [0, 'ronc', 'priv'], [0, 'stma', 'stai', 'habo', 'vern', [4300, 9800]], [0, 'bati', 'stai'], [0, 'habo', 'aman', [12000, 7600]], [0, 'aubo', 'ronc', [9000, 0]]]);

  // 6. Sedan
  add({
    id: 'seda', name: 'Sedan', date: '1er septembre 1870', start: h(5), end: h(17), att: P, home: { F: [5600, 6100], P: [6500, 9800] }, power: 1,
    base: (x, y, sm) => 165 + 95 * sm((y < 6300 ? 6300 - y : 0) / 4200) * sm((x - 3000) / 2500),
    rivers: [{ name: 'La Meuse', w: 190, d: 8, p: [[12000, 9600], [9300, 9500], [7200, 8500], [5900, 7400], [4900, 6500], [4000, 5500], [3500, 4200], [2400, 3500], [1700, 4000], [1900, 5300], [2500, 6600], [1400, 7300], [0, 7300]] }],
    ravines: [{ name: 'La Givonne', d: 35, w: 260, p: [[8500, 2400], [8650, 4500], [9250, 6300], [8800, 7700], [8300, 9000]] }, { d: 28, w: 260, p: [[4300, 2400], [4900, 3000], [5700, 2200]] }],
    woods: [{ name: 'Bois de la Garenne', p: [[5900, 3500], [7100, 3300], [7300, 4600], [6400, 4900], [5800, 4300]] }, { name: 'Bois Chevalier', p: [[10300, 4800], [11700, 4500], [11900, 6700], [10600, 6900]] }, { name: 'La Falizette', p: [[0, 0], [2600, 0], [2300, 900], [0, 1500]] }],
    corps: { F: { '12e': C('12e corps', 'Lebrun', FD), '1er': C('1er corps', 'Ducrot', FD), '7e': C('7e corps', 'Douay', FD), '5e': C('5e corps', 'Wimpffen', FD) }, P: { BI: C('Ier corps bavarois', 'Von der Tann', PD), XII: C('XIIe corps saxon', 'Georges de Saxe', PD), GP: C('Garde prussienne', 'Auguste de Wurtemberg', PD), XI: C('XIe corps', 'Gersdorff', PD), V: C('Ve corps', 'Kirchbach', PD) } },
    oob: [
      [F, '12e', 'inf', 'Martin des Pallières', 4500, 8200, 8500, 0, 1.25], [F, '12e', 'inf', 'Reboul', 4500, 7600, 7900, 0, 1.25], [F, '12e', 'inf', 'Cambriels', 3800, 8500, 7300, 0, .9], [F, '12e', 'art', 'Artillerie 12e corps', 1100, 7700, 7300, 0, 1],
      [F, '1er', 'inf', 'Wolff', 3000, 8500, 4700, 0, 1.05], [F, '1er', 'inf', 'Postis du Houlbec', 3000, 8600, 3900, 0, 1.05], [F, '1er', 'inf', 'Lefèbvre', 3200, 8800, 6300, 0, 1.05], [F, '1er', 'inf', 'Lacretelle', 3200, 8700, 5500, 0, 1.05], [F, '1er', 'inf', 'L’Hériller', 3000, 7800, 5700, 0, 1.05], [F, '1er', 'art', 'Artillerie 1er corps', 1000, 8000, 5000, 0, 1], [F, '1er', 'cav', 'Michel', 900, 7300, 5600, 0, 1.05],
      [F, '7e', 'inf', 'Guiomar', 3700, 4900, 3400, 0, 1], [F, '7e', 'inf', 'La Bastide', 3700, 4800, 4200, 0, 1], [F, '7e', 'inf', 'Bordas', 3300, 5900, 2700, 0, .95], [F, '7e', 'inf', 'Nicolaï', 2800, 5700, 3700, 0, .95], [F, '7e', 'art', 'Artillerie 7e corps', 1000, 5300, 3900, 0, 1], [F, '7e', 'mit', 'Mitrailleuses 7e c.', 300, 5100, 3600, 0, 1], [F, '7e', 'cav', 'Margueritte', 1900, 5900, 3300, 0, 1.35],
      [F, '5e', 'inf', 'Saurin', 3000, 6000, 5300, 0, .9], [F, '5e', 'inf', 'Abbatucci', 3000, 6600, 5600, 0, .9],
      [P, 'BI', 'inf', '1re brigade bavaroise', 4300, 8700, 9600, 0, 1.05, A(['baze', 'bala'])], [P, 'BI', 'inf', '2e brigade bavaroise', 4300, 9500, 9200, 0, 1.05, A(['baze', 'bala'])], [P, 'BI', 'art', '1re artillerie bavaroise', 1000, 10300, 8900, 0, 1.1, A(['baze'])], [P, 'BI', 'inf', '3e brigade bavaroise', 4300, 11700, 9000, h(6, 30), 1.05, A(['baze', 'bala'])],
      [P, 'XII', 'inf', '47e brigade saxonne', 4600, 11700, 7800, h(6), 1.15, A(['daig', 'bala'])], [P, 'XII', 'inf', '48e brigade saxonne', 4600, 11700, 7200, h(7), 1.15, A(['daig'])], [P, 'XII', 'art', 'Artillerie saxonne', 1300, 11700, 7500, h(6, 15), 1.2, A(['daig'])],
      [P, 'GP', 'inf', '1re brigade de la Garde', 3600, 11700, 3800, h(8, 30), 1.3, A(['givo', 'calv'])], [P, 'GP', 'inf', '2e brigade de la Garde', 3600, 11700, 3000, h(9), 1.3, A(['givo', 'calv'])], [P, 'GP', 'art', 'Artillerie de la Garde pr.', 1200, 11700, 3400, h(8, 30), 1.25, A(['givo'])],
      [P, 'XI', 'inf', '43e brigade', 4300, 300, 2700, h(8), 1.15, A(['floi', 'calv'])], [P, 'XI', 'inf', '41e brigade', 4300, 300, 2000, h(8, 30), 1.15, A(['floi', 'calv'])], [P, 'XI', 'inf', '44e brigade', 4300, 300, 2400, h(9, 30), 1.15, A(['floi', 'calv'])], [P, 'XI', 'art', 'Artillerie XIe corps', 1200, 300, 2300, h(7, 45), 1.2, A(['floi'])],
      [P, 'V', 'inf', '19e brigade', 4300, 3300, 300, h(9), 1.15, A(['calv'], h(10))], [P, 'V', 'inf', '20e brigade', 4300, 4000, 300, h(9, 45), 1.15, A(['calv'], h(10))], [P, 'V', 'inf', '17e brigade', 4300, 4700, 300, h(11), 1.15, A(['calv', 'floi'])], [P, 'V', 'art', 'Artillerie Ve corps', 1200, 3700, 300, h(8, 45), 1.2, A(['calv'])]
    ],
    sudden: { P: { keys: ['floi', 'calv'] } }, bold: { F: .75, P: .42 }, fire: { F: 0.9, P: 0.9 },
    dec: { F: [], P: [canon(['XI', 'V', 'GP'], 'Les deux ailes de l’encerclement arrivent 45 minutes plus tôt, mais fatiguées.').d] },
    goals: { F: 'Garder Floing et le Calvaire d’Illy à 17 h, pour sauver la route du nord.', P: 'Fermer le cercle en prenant Floing et le Calvaire d’Illy.' },
    tip: { F: 'Les Bavarois attaquent Bazeilles, mais le vrai danger vient du nord-ouest, par Saint-Menges.', P: 'Fixe-les à Bazeilles. Les Ve et XIe corps ferment le cercle au nord.' },
    ends: { F: ['L’armée de Châlons s’échappe', 'L’empereur n’est pas pris. Des milliers de soldats aguerris rejoignent l’intérieur du pays.'], P: ['L’armée de Châlons est prise', 'Napoléon III est prisonnier. Le 4 septembre, la République est proclamée à Paris.'], N: ['Le cercle n’est pas fermé', 'Une partie de l’armée passe par le nord à la faveur de la nuit.'] },
    hist: { w: P, F: 18031, P: 9860 }
  }, geo(49.757, 4.865, 1), [['baze', 'Bazeilles', 49.677, 4.982, 250, F], ['bala', 'Balan', 49.691, 4.96, 190, F], ['daig', 'Daigny', 49.701, 4.996, 160, F], ['givo', 'Givonne', 49.716, 4.986, 190, F], ['calv', 'Calvaire d’Illy', 49.7335, 4.948, 60, F], ['floi', 'Floing', 49.722, 4.925, 220, F], ['seda', 'Sedan', 49.7025, 4.943, 400], ['stme', 'Saint-Menges', 49.739, 4.91, 200], ['illy', 'Illy', 49.741, 4.957, 150], ['donc', 'Donchery', 49.695, 4.876, 240]],
  [[1, [12000, 9000], 'baze', 'bala', 'seda', 'floi', 'stme', [2400, 1300], [0, 1800]], [0, 'seda', 'givo', [8900, 0]], [0, 'daig', 'givo', 'illy', 'calv', 'floi'], [0, 'baze', [8900, 7700], 'daig', [12000, 5600]], [0, 'seda', [4300, 6700], 'donc', [0, 6800]]]);

  // 7. Coulmiers
  add({
    id: 'coul', name: 'Coulmiers', date: '9 novembre 1870', start: h(8), end: h(17), season: 'automne', att: F, home: { F: [0, 6000], P: [12000, 2500] }, face: { F: 0, P: W }, power: 1,
    base: (x, y) => 115 + 6 * Math.sin(x / 1500) * Math.cos(y / 1700),
    woods: [{ name: 'Bois de Montpipeau', p: [[8700, 5000], [10700, 4500], [10900, 7300], [8900, 7500]] }, { name: 'Parc de la Renardière', p: [[5600, 6700], [6200, 6650], [6200, 7100], [5650, 7100]] }, { name: 'Parc', p: [[5700, 4400], [6050, 4350], [6050, 4900], [5700, 4900]] }],
    corps: { F: { '15e': C('15e corps', 'D’Aurelle', FD), '16e': C('16e corps', 'Chanzy', 2.4) }, P: { BI: C('Ier corps bavarois', 'Von der Tann', PD), CAV: C('Cavalerie allemande', 'Stolberg', PD) } },
    oob: [
      [F, '15e', 'inf', 'Peytavin I', 4500, 1900, 8400, 0, .92, A(['bacc', 'rena', 'coul'])], [F, '15e', 'inf', 'Peytavin II', 4500, 1500, 7500, 0, .92, A(['bacc', 'rena', 'coul'])], [F, '15e', 'inf', 'Dariès', 3500, 700, 8000, 0, .92, A(['rena', 'coul'], h(10))], [F, '15e', 'art', 'Artillerie 15e corps', 1300, 1300, 8000, 0, 1.05, A(['bacc', 'rena'])],
      [F, '16e', 'inf', 'Barry I', 4500, 1200, 5900, 0, .9, A(['coul'], h(9, 30))], [F, '16e', 'inf', 'Barry II', 4500, 900, 5200, 0, .9, A(['coul'], h(9, 30))], [F, '16e', 'inf', 'Bourdillon', 4500, 2100, 3300, 0, .95, A(['cham', 'coul'], h(9, 30))], [F, '16e', 'inf', 'Deplanque', 4500, 1700, 2500, 0, .95, A(['cham', 'gemi'], h(9, 30))], [F, '16e', 'art', 'Artillerie 16e corps', 1300, 1700, 4400, 0, 1.05, A(['coul'], h(9))],
      [F, '16e', 'cav', 'Reyau', 2600, 1600, 1300, 0, .85], [F, '16e', 'inf', 'Francs-tireurs de Lipowski', 1300, 2500, 1300, 0, 1, A(['gemi'], h(9))],
      [P, 'BI', 'inf', '3e brigade bavaroise', 3700, 3900, 7900, 0, 1.1, Hd(6000, 6500, h(11))], [P, 'BI', 'inf', '1re brigade bavaroise', 3900, 6000, 6300, 0, 1.1], [P, 'BI', 'inf', '4e brigade bavaroise', 3900, 6050, 4300, 0, 1.1], [P, 'BI', 'inf', '2e brigade bavaroise', 3900, 5800, 3000, 0, 1.1], [P, 'BI', 'art', '1re artillerie bavaroise', 1200, 6700, 4000, 0, 1.15], [P, 'BI', 'art', 'Artillerie bavaroise', 1100, 6700, 5400, 0, 1.15],
      [P, 'BI', 'cav', 'Cuirassiers bavarois', 1000, 7500, 2600, 0, 1.1], [P, 'CAV', 'cav', '4e brigade de cavalerie', 1500, 5600, 1300, 0, 1.1]
    ],
    sudden: { F: { keys: ['coul', 'rena'] } }, bold: { F: .75, P: .5 }, fire: { F: 0.75, P: 0.8 },
    dec: { F: [], P: [] },
    goals: { F: 'Prendre la Renardière et Coulmiers.', P: 'Garder Coulmiers et la Renardière à 17 h.' },
    tip: { F: 'Tes soldats sont jeunes, mais trois fois plus nombreux. Use l’ennemi au canon avant l’assaut.', P: 'Une armée française que tu croyais morte sort de la Loire. Tu es seul devant Orléans.' },
    ends: { F: ['Orléans est libérée', 'La première victoire de la République. Le pays reprend espoir.'], P: ['L’armée de la Loire est repoussée', 'Orléans reste bavaroise et l’espoir de débloquer Paris s’éloigne.'], N: ['Von der Tann se dérobe', 'Les Bavarois quittent Orléans en bon ordre.'] },
    hist: { w: F, F: 1500, P: 2166 }
  }, geo(47.975, 1.575, .9), [['coul', 'Coulmiers', 47.932, 1.668, 200, P], ['rena', 'La Renardière', 47.911, 1.655, 100, P], ['bacc', 'Baccon', 47.8925, 1.632, 200, P], ['cham', 'Champs', 47.946, 1.66, 110, P], ['gemi', 'Gémigny', 47.963, 1.693, 170, P], ['epie', 'Épieds', 47.951, 1.617, 190], ['chas', 'Charsonville', 47.93, 1.582, 180], ['huis', 'Huisseau', 47.893, 1.7, 200], ['rosi', 'Rozières', 47.939, 1.705, 160]],
  [[1, [0, 4900], 'chas', 'coul', 'rosi', [12000, 5400]], [0, [0, 9300], 'bacc', 'rena', 'coul'], [0, 'bacc', 'huis', [12000, 7900]], [0, 'chas', 'epie', 'cham', 'gemi', [12000, 600]], [0, 'cham', 'coul'], [0, 'epie', 'bacc']]);

  // 8. Champigny
  add({
    id: 'cham', name: 'Champigny', date: '30 novembre 1870', start: h(8), end: h(17), season: 'hiver', att: F, home: { F: [1200, 3800], P: [12000, 5000] }, face: { F: 0, P: W }, power: 1,
    base: (x, y, sm) => 40 + 62 * sm((x - 4300) / 1900),
    rivers: [{ name: 'La Marne', w: 150, d: 5, p: [[12000, 600], [8500, 700], [6300, 1500], [4500, 2700], [3400, 3900], [2200, 4300], [2500, 5300], [3600, 6000], [4600, 6800], [4800, 7900], [3800, 8800], [2200, 9200], [400, 8300]] }],
    woods: [{ name: 'Bois du Plant', p: [[3400, 4500], [3900, 4350], [4000, 4750], [3500, 4900]] }, { name: 'Parc de Villiers', p: [[5900, 3900], [6400, 3800], [6500, 4500], [6000, 4600]] }, { name: 'Parc de Cœuilly', p: [[6500, 5800], [7200, 5700], [7300, 6400], [6600, 6500]] }, { name: 'Bois de la Grange', p: [[8800, 6500], [10900, 6100], [11300, 8500], [9100, 8800]] }],
    corps: { F: { '1c': C('1er corps de Paris', 'Blanchard', 2.6), '2c': C('2e corps de Paris', 'Ducrot', 2.2), '3c': C('3e corps de Paris', 'D’Exéa', 3) }, P: { WU: C('Division wurtembergeoise', 'Obernitz', PD), XII: C('XIIe corps saxon', 'Georges de Saxe', PD), II: C('IIe corps', 'Fransecky', PD) } },
    oob: [
      [F, '1c', 'inf', 'Comte', 4600, 3900, 5300, 0, .92, A(['cypr', 'coeu'])], [F, '1c', 'inf', 'La Mariouse', 4600, 3100, 4900, 0, 1, A(['coeu'], h(9))], [F, '2c', 'inf', 'Courty', 4500, 3900, 4300, 0, .9, A(['vill'])], [F, '2c', 'inf', 'Avril de Lenclos', 4500, 4500, 3500, 0, .9, A(['bry', 'vill'])], [F, '2c', 'inf', 'Bocher', 4300, 2700, 4600, 0, .95, A(['vill'], h(10))], [F, '2c', 'inf', 'Miribel', 4300, 2900, 4300, 0, .9, A(['vill'], h(10))],
      [F, '1c', 'art', 'Artillerie de Paris', 1300, 3500, 5000, 0, 1.1, A(['coeu'])], [F, '2c', 'art', 'Artillerie de Ducrot', 1300, 3500, 4100, 0, 1.1, A(['vill'])], [F, '2c', 'mit', 'Mitrailleuses de Paris', 400, 3700, 4600, 0, 1, A(['vill'])],
      [F, '3c', 'inf', 'Fournès', 4600, 3300, 300, h(12, 30), 1, A(['nois', 'vill'])], [F, '3c', 'inf', 'Colonieu', 4600, 2600, 300, h(13), .95, A(['bry', 'vill'])],
      [P, 'WU', 'inf', '1re brigade wurtembergeoise', 4700, 6300, 4400, 0, 1.2, { fix: 1 }], [P, 'WU', 'inf', '2e brigade wurtembergeoise', 4700, 6900, 6100, 0, 1.2, { fix: 1 }], [P, 'WU', 'inf', '3e brigade wurtembergeoise', 3600, 6200, 7500, 0, 1.15], [P, 'WU', 'art', 'Artillerie wurtembergeoise', 1200, 7100, 5100, 0, 1.2],
      [P, 'XII', 'inf', '48e brigade saxonne', 4600, 7000, 2500, 0, 1.15], [P, 'XII', 'inf', '47e brigade saxonne', 4600, 11700, 2200, h(10), 1.15, Hd(6700, 3300, 0)], [P, 'XII', 'art', 'Artillerie saxonne', 1100, 7500, 3300, 0, 1.2],
      [P, 'II', 'inf', '5e brigade poméranienne', 4600, 11700, 5000, h(13), 1.15, Hd(6600, 5100, 0)], [P, 'II', 'inf', '6e brigade poméranienne', 4600, 11700, 6000, h(14), 1.15, A(['coeu', 'cypr'])], [P, 'II', 'art', 'Artillerie IIe corps', 900, 11700, 5500, h(13), 1.2, Hd(7300, 5700, 0)]
    ],
    sudden: { F: { keys: ['vill', 'coeu'] } }, bold: { F: 0.75, P: 0.7 }, fire: { F: 0.72, P: 1.25 },
    dec: { F: [{ key: '3c', dt: 90, corps: ['3c'], n: 'Presser d’Exéa', t: 'Le 3e corps passe la Marne une heure et demie plus tôt.', log: 'D’Exéa presse le passage de la Marne' }], P: [canon(['XII', 'II'], 'Saxons et Poméraniens arrivent 45 minutes plus tôt, mais fatigués.').d] },
    decT: ['Presser le 3e corps', 'D’Exéa hésite devant les ponts de la Marne.'],
    goals: { F: 'Prendre les parcs de Villiers et de Cœuilly pour ouvrir la route de l’est.', P: 'Garder les parcs de Villiers et de Cœuilly à 17 h.' },
    tip: { F: 'Paris tente sa grande sortie. Les murs de Villiers et de Cœuilly barrent le plateau.', P: 'Tiens les murs des parcs. Les renforts arrivent l’après-midi.' },
    ends: { F: ['Le blocus est rompu', 'Ducrot débouche sur le plateau. Paris n’est plus coupée du monde.'], P: ['La sortie échoue', 'Ducrot repasse la Marne. Paris reste assiégée et a faim.'], N: ['Un plateau disputé', 'Les Parisiens dorment sur le terrain, sans pouvoir aller plus loin.'] },
    hist: { w: P, F: 5000, P: 3500 }
  }, geo(48.865, 2.455, 1), [['vill', 'Villiers', 48.827, 2.545, 230, P], ['coeu', 'Cœuilly', 48.811, 2.548, 120, P], ['cypr', 'Champigny', 48.817, 2.515, 270, P], ['bry', 'Bry', 48.839, 2.5225, 190, P], ['nois', 'Noisy-le-Grand', 48.848, 2.553, 210, P], ['chen', 'Chennevières', 48.798, 2.532, 190], ['join', 'Joinville', 48.82, 2.47, 260], ['noge', 'Nogent', 48.838, 2.482, 260], ['orme', 'Ormesson', 48.786, 2.541, 150]],
  [[1, [0, 4600], 'join', [2300, 4800], 'cypr', 'coeu', [12000, 7000]], [0, 'cypr', 'vill', [12000, 3600]], [0, 'noge', [4450, 2800], 'bry', 'vill'], [0, 'bry', 'nois', [12000, 1600]], [0, 'cypr', 'chen', 'orme', [7600, 9800]], [0, 'join', 'noge', [2900, 0]], [0, 'vill', 'coeu', 'chen']]);

  // 9. Loigny
  add({
    id: 'loig', name: 'Loigny', date: '2 décembre 1870', start: h(9), end: h(18), season: 'hiver', att: F, home: { F: [2500, 9800], P: [8000, 0] }, face: { F: -W / 2, P: W / 2 }, power: 1,
    base: (x, y) => 125 + 6 * Math.sin(x / 1300 + 1) * Math.cos(y / 1500), woods: [{ name: 'Parc de Goury', p: [[4600, 3800], [5100, 3750], [5150, 4250], [4650, 4300]] }, { name: 'Bois Bourgeon', p: [[2900, 5500], [3500, 5400], [3550, 5750], [2950, 5850]] }, { name: 'Parc de Villepion', p: [[1700, 6200], [2250, 6150], [2300, 6650], [1750, 6700]] }, { p: [[9800, 5900], [10900, 5700], [11100, 6500], [10000, 6700]] }],
    corps: { F: { '16e': C('16e corps', 'Chanzy', 2.2), '17e': C('17e corps', 'Sonis', 2.6), '15e': C('15e corps', 'Peytavin', 3) }, P: { BI: C('Ier corps bavarois', 'Von der Tann', PD), XIII: C('Détachement de Mecklembourg', 'Mecklembourg', PD), CAV: C('4e div. de cavalerie', 'Albrecht', PD) } },
    oob: [
      [F, '16e', 'inf', 'Barry I', 4000, 3600, 7300, 0, .92, A(['loig', 'gour'])], [F, '16e', 'inf', 'Barry II', 4000, 2800, 7000, 0, .92, A(['loig', 'gour'])], [F, '16e', 'inf', 'Bourdillon', 4200, 1900, 7200, 0, .97, A(['loig', 'gour'], h(10))], [F, '16e', 'inf', 'Deplanque', 4200, 2200, 8000, 0, .97, A(['loig', 'gour'], h(10, 30))], [F, '16e', 'inf', 'Maurandy I', 3900, 5000, 8000, 0, .85, A(['lume'])], [F, '16e', 'inf', 'Maurandy II', 3900, 5900, 8400, 0, .85, A(['lume'])], [F, '16e', 'art', 'Artillerie 16e corps', 1300, 3500, 8000, 0, 1.05, A(['gour'])], [F, '16e', 'cav', 'Michel', 1800, 900, 6500, 0, .9],
      [F, '17e', 'inf', 'Zouaves pontificaux', 1500, 2500, 9600, h(14), 1.4, A(['loig', 'gour'])], [F, '17e', 'inf', 'Deflandre', 4500, 1200, 9600, h(14, 15), .88, A(['loig', 'gour'])], [F, '17e', 'art', 'Artillerie 17e corps', 900, 2000, 9600, h(14), 1.05, A(['loig'])], [F, '15e', 'inf', 'Peytavin I', 4300, 11000, 9600, h(12, 30), .95, A(['poup', 'lume'])], [F, '15e', 'inf', 'Peytavin II', 4300, 10300, 9600, h(13, 15), .95, A(['lume'])],
      [P, 'BI', 'inf', '1re brigade bavaroise', 3300, 4800, 4300, 0, 1.1], [P, 'BI', 'inf', '4e brigade bavaroise', 3300, 3900, 4000, 0, 1.1, A(['loig'], h(9, 30))], [P, 'BI', 'inf', '2e brigade bavaroise', 3300, 3600, 2900, 0, 1.1], [P, 'BI', 'art', '1re artillerie bavaroise', 1200, 4500, 3200, 0, 1.15],
      [P, 'XIII', 'inf', '33e brigade hanséatique', 5200, 8300, 3200, 0, 1.15, Hd(6500, 5700, 0)], [P, 'XIII', 'inf', '34e brigade', 5200, 7700, 2700, 0, 1.15, A(['loig'], h(11))], [P, 'XIII', 'art', 'Artillerie 17e div.', 900, 7600, 3700, 0, 1.2, Hd(6700, 4500, 0)], [P, 'XIII', 'inf', '44e brigade', 4500, 11700, 3000, h(10), 1.15, Hd(7300, 5800, 0)], [P, 'XIII', 'inf', '43e brigade', 4500, 11700, 4200, h(11, 30), 1.15, Hd(10500, 7000, 0)], [P, 'XIII', 'art', 'Artillerie XIe corps', 900, 11700, 3600, h(10, 30), 1.2, Hd(8300, 5000, 0)],
      [P, 'CAV', 'cav', 'Prince Albrecht', 2200, 900, 3300, 0, 1.15]
    ],
    sudden: { F: { keys: ['gour', 'lume'] } }, bold: { F: 0.8, P: 0.55 }, fire: { F: 0.7, P: 1.2 },
    dec: { F: [{ key: '17e', dt: 90, corps: ['17e'], n: 'Appeler Sonis', t: 'Le 17e corps et les zouaves pontificaux arrivent une heure et demie plus tôt.', log: 'Sonis accourt au canon avec les zouaves' }], P: [canon(['XIII'], 'La 22e division arrive 45 minutes plus tôt, mais fatiguée.').d] },
    decT: ['Appeler Sonis', 'Le 17e corps est encore en marche autour de Patay.'],
    goals: { F: 'Prendre le château de Goury et Lumeau pour ouvrir la route de Paris.', P: 'Garder Goury et Lumeau à 18 h.' },
    tip: { F: 'La plaine est nue et gelée. Le château de Goury commande tout le champ de bataille.', P: 'Les Bavarois tiennent Goury. La 17e division arrive à temps pour contre-attaquer.' },
    ends: { F: ['La route de Paris s’ouvre', 'Chanzy perce la plaine de Beauce. Orléans est sauvée.'], P: ['L’armée de la Loire est coupée en deux', 'Orléans retombe le 4 décembre. Chanzy se replie vers Le Mans.'], N: ['Une nuit glaciale', 'Aucun camp ne tient toute la plaine. Orléans reste menacée.'] },
    hist: { w: P, F: 6500, P: 4139 }
  }, geo(48.165, 1.69, 1), [['loig', 'Loigny', 48.123, 1.733, 200, F], ['gour', 'Château de Goury', 48.1285, 1.755, 90, P], ['lume', 'Lumeau', 48.11, 1.778, 180, P], ['poup', 'Poupry', 48.099, 1.835, 160, P], ['vlpn', 'Villepion', 48.107, 1.717, 110, F], ['term', 'Terminiers', 48.092, 1.735, 190], ['foug', 'Fougeu', 48.123, 1.767, 90], ['baig', 'Baigneaux', 48.131, 1.805, 170], ['till', 'Tillay', 48.159, 1.765, 180], ['bazo', 'Bazoches', 48.157, 1.81, 190]],
  [[1, [900, 9800], 'term', 'lume', 'baig', 'bazo', [9500, 0]], [0, 'term', 'vlpn', 'loig', 'gour', 'till', [5700, 0]], [0, 'loig', 'foug', 'lume', 'poup', [12000, 8200]], [0, 'bazo', 'till', [0, 2500]], [0, 'poup', 'baig'], [0, [0, 5200], 'loig']]);

  // 10. Le Mans
  add({
    id: 'mans', name: 'Le Mans', date: '11 janvier 1871', start: h(9), end: h(20), season: 'hiver', att: P, home: { F: [0, 5000], P: [12000, 7500] }, power: 0,
    base: (x, y) => 60 + 8 * Math.sin(x / 1100), hills: [{ x: 9400, y: 5150, h: 50, r: 1200 }, { x: 5600, y: 7300, h: 45, r: 1400 }, { x: 5600, y: 2600, h: 50, r: 1500 }, { x: 3300, y: 8700, h: 30, r: 900 }],
    rivers: [{ name: 'L’Huisne', w: 110, d: 6, p: [[12000, 2600], [10400, 3400], [8300, 3700], [6400, 4300], [4600, 5700], [2700, 6700], [900, 8200], [0, 8700]] }],
    woods: [{ name: 'Bois de Changé', p: [[7900, 7900], [9500, 7400], [10300, 8600], [8800, 9400]] }, { name: 'Bois de Pontlieue', p: [[3500, 7300], [4500, 7000], [4700, 7900], [3700, 8100]] }, { p: [[7500, 1200], [9300, 800], [9700, 2100], [8000, 2300]] }],
    corps: { F: { '16e': C('16e corps', 'Jauréguiberry', 2.4), '17e': C('17e corps', 'Colomb', 2.6), '21e': C('21e corps', 'Jaurès', 2.6) }, P: { III: C('IIIe corps', 'Alvensleben', PD), IX: C('IXe corps', 'Manstein', PD), X: C('Xe corps', 'Voigts-Rhetz', PD), XIII: C('XIIIe corps', 'Mecklembourg', PD) } },
    oob: [
      [F, '17e', 'inf', 'Pâris', 4500, 9300, 5000, 0, .85], [F, '17e', 'inf', 'Gougeard', 4200, 6600, 4900, 0, .95, A(['auvo'], h(12))], [F, '17e', 'inf', 'Zouaves pontificaux', 1300, 5800, 5200, 0, 1.35, A(['auvo'], h(12))], [F, '17e', 'art', 'Artillerie 17e corps', 900, 5900, 4000, 0, 1.05],
      [F, '16e', 'inf', 'Bourdillon', 3600, 6300, 6500, 0, .95], [F, '16e', 'inf', 'Deplanque', 3600, 5700, 7500, 0, .95], [F, '16e', 'inf', 'Barry I', 3300, 5000, 8300, 0, .85], [F, '16e', 'inf', 'Mobilisés de Bretagne', 4800, 3400, 8900, 0, .55, { fix: 1 }], [F, '16e', 'art', 'Artillerie 16e corps', 1200, 5000, 7300, 0, 1.05], [F, '16e', 'mit', 'Mitrailleuses de Chanzy', 350, 5600, 6800, 0, 1],
      [F, '21e', 'inf', 'Rousseau', 4300, 7200, 2900, 0, .9], [F, '21e', 'inf', 'Collin', 4300, 6300, 1700, 0, .9], [F, '21e', 'art', 'Artillerie 21e corps', 900, 6200, 2500, 0, 1.05], [F, '16e', 'cav', 'Michel', 1200, 3300, 5000, 0, .9],
      [P, 'III', 'inf', 'Döring', 3500, 9000, 7600, 0, 1.2, A(['chan', 'pont'])], [P, 'III', 'inf', 'Schwerin', 3500, 11700, 7000, h(9, 30), 1.2, A(['chan', 'pont'])], [P, 'III', 'inf', 'Rothmaler', 3500, 11000, 5900, 0, 1.2, A(['auvo', 'yvre'])], [P, 'III', 'inf', 'Bismarck', 3500, 11700, 6500, h(10), 1.2, A(['chan', 'yvre'])], [P, 'III', 'art', 'Bülow', 950, 10300, 7000, 0, 1.2, A(['chan'])],
      [P, 'IX', 'inf', '36e brigade', 4000, 11700, 4900, h(12), 1.15, A(['auvo', 'yvre'])], [P, 'IX', 'inf', '35e brigade', 4000, 11700, 5400, h(12, 45), 1.15, A(['auvo', 'yvre'])], [P, 'IX', 'art', 'Artillerie IXe corps', 1000, 11700, 5100, h(12), 1.2, A(['auvo'])],
      [P, 'XIII', 'inf', '34e brigade', 4200, 11700, 1700, h(10), 1.15, A(['yvre'], h(11))], [P, 'XIII', 'inf', '33e brigade hanséatique', 4200, 11700, 1100, h(11), 1.15, A(['yvre'], h(12))], [P, 'XIII', 'art', 'Artillerie 17e div.', 800, 11700, 1400, h(10, 30), 1.2, A(['yvre'])],
      [P, 'X', 'inf', 'Lehmann', 3700, 4600, 9700, h(16), 1.15, A(['tuil', 'pont'])], [P, 'X', 'inf', 'Diringshofen', 3700, 3700, 9700, h(16, 30), 1.15, A(['tuil', 'pont'])]
    ],
    sudden: { P: { keys: ['auvo', 'tuil'] } }, bold: { F: .7, P: .45 }, fire: { F: 0.8, P: 0.85 },
    dec: { F: [], P: [] },
    goals: { F: 'Garder le plateau d’Auvours et la Tuilerie à 20 h.', P: 'Prendre le plateau d’Auvours et la Tuilerie.' },
    tip: { F: 'Le Mans est la dernière base de la Loire. Ne laisse pas les mobilisés seuls à la Tuilerie : le Xe corps viendra par là.', P: 'Le IIIe corps est usé. Le Xe corps arrive au soir par le sud.' },
    ends: { F: ['Chanzy tient Le Mans', 'L’armée de la Loire reste une menace pour les assiégeants de Paris.'], P: ['Le Mans est perdu', 'L’armée de Chanzy se débande vers Laval. L’ouest n’a plus d’armée.'], N: ['Une ligne ébréchée', 'Chanzy doit reculer sur la Mayenne, avec une armée encore debout.'] },
    hist: { w: P, F: 26000, P: 3500 }
  }, geo(48.055, .19, 1), [['auvo', 'Plateau d’Auvours', 48.0085, .317, 90, F], ['chan', 'Changé', 47.988, .287, 220, F], ['yvre', 'Yvré-l’Évêque', 48.013, .27, 220, F], ['tuil', 'La Tuilerie', 47.974, .236, 90, F], ['pont', 'Pontlieue', 47.987, .212, 240, F], ['lema', 'Le Mans', 48.006, .2, 520], ['cpne', 'Champagné', 48.022, .333, 180], ['sarg', 'Sargé', 48.041, .24, 170]],
  [[1, 'lema', 'yvre', 'auvo', [12000, 5600]], [0, 'lema', 'pont', 'chan', [12000, 8700]], [0, 'pont', 'tuil', [4300, 9800]], [0, 'yvre', 'cpne', [12000, 3000]], [0, 'lema', 'sarg', [7600, 0]], [0, 'yvre', 'chan'], [0, 'sarg', 'yvre']]);

  // 11. Héricourt
  add({
    id: 'heri', name: 'Héricourt', date: '15-17 janvier 1871', start: h(8), end: h(18), season: 'hiver', att: F, home: { F: [0, 7000], P: [12000, 2000] }, face: { F: 0, P: W }, power: 1,
    base: (x, y) => 330 + 25 * Math.sin(x / 1200) * Math.cos(y / 1300), hills: [{ x: 6300, y: 4600, h: 60, r: 900 }, { x: 5200, y: 2100, h: 55, r: 900 }, { x: 8300, y: 7200, h: 50, r: 1000 }],
    rivers: [{ name: 'La Lisaine', w: 80, d: 22, p: [[3300, 0], [3900, 1400], [4350, 2300], [4500, 3500], [5500, 5000], [6450, 6200], [7250, 7500], [7000, 8700], [7400, 9800]] }],
    woods: [{ name: 'Bois du Mont-Vaudois', p: [[6200, 2900], [7500, 2700], [7700, 3900], [6400, 4000]] }, { name: 'Bois de Tavey', p: [[2900, 6500], [4000, 6300], [4100, 7400], [3000, 7500]] }, { name: 'Bois de la Thure', p: [[1800, 1900], [3100, 1700], [3200, 2900], [2000, 3100]] }, { name: 'Bois Bourgeois', p: [[5100, 7600], [6200, 7400], [6200, 8700], [5200, 8800]] }],
    corps: { F: { '15e': C('15e corps', 'Martineau', 3), '24e': C('24e corps', 'Bressolles', 3), '20e': C('20e corps', 'Clinchant', 2.6), '18e': C('18e corps', 'Billot', 2.6), CR: C('Division Cremer', 'Cremer', 2.2) }, P: { XIV: C('XIVe corps', 'Werder', PD), LW: C('Landwehr', 'Schmeling', PD) } },
    oob: [
      [F, '15e', 'inf', 'Peytavin I', 4000, 5300, 9300, 0, .85, A(['beth'])], [F, '15e', 'inf', 'Peytavin II', 4000, 4700, 8600, 0, .85, A(['beth'], h(9, 30))], [F, '15e', 'art', 'Artillerie 15e corps', 800, 4800, 9000, 0, 1, A(['beth'])], [F, '24e', 'inf', 'Div. d’Ariès', 4300, 4000, 7900, 0, .78, A(['buss', 'beth'], h(10))], [F, '24e', 'inf', 'Div. Comagny', 4300, 2500, 8000, 0, .78, A(['buss', 'heri'], h(11))],
      [F, '20e', 'inf', 'Div. Polignac', 4600, 2700, 6000, 0, .85, A(['heri'], h(9))], [F, '20e', 'inf', 'Div. Thornton', 4600, 2100, 5300, 0, .85, A(['heri'], h(10))], [F, '20e', 'art', 'Artillerie 20e corps', 900, 2300, 5700, 0, 1, A(['heri'])], [F, '18e', 'inf', 'Div. Pilatrie', 4400, 1700, 4000, 0, .85, A(['luze', 'chag'], h(10))], [F, '18e', 'inf', 'Div. Penhoat', 4600, 300, 1400, h(11), .9, A(['chen', 'chag'])], [F, '18e', 'art', 'Artillerie 18e corps', 900, 1300, 3600, 0, 1, A(['chag'])], [F, 'CR', 'inf', 'Div. Cremer', 4500, 300, 700, h(12), .95, A(['chen'])],
      [P, 'XIV', 'inf', '1re brigade badoise', 4300, 6100, 4900, 0, 1.15, { fix: 1 }], [P, 'XIV', 'inf', '2e brigade badoise', 4300, 3500, 1000, 0, 1.15], [P, 'XIV', 'inf', '3e brigade badoise', 4300, 7700, 3300, 0, 1.15, A(['heri', 'beth'], h(13))], [P, 'XIV', 'inf', 'Goltz', 4300, 4800, 2600, 0, 1.2, { fix: 1 }], [P, 'LW', 'inf', '1re brigade de landwehr', 4000, 6900, 5900, 0, 1, { fix: 1 }], [P, 'LW', 'inf', '2e brigade de landwehr', 4000, 7600, 7400, 0, 1, { fix: 1 }],
      [P, 'XIV', 'art', 'Artillerie badoise', 1200, 6400, 4400, 0, 1.2], [P, 'LW', 'art', 'Artillerie de siège', 900, 7100, 6700, 0, 1.2], [P, 'XIV', 'cav', '1re brigade de cavalerie', 900, 8300, 5200, 0, 1.05]
    ],
    sudden: { F: { keys: ['heri', 'beth'] } }, bold: { F: 0.75, P: 0.7 }, fire: { F: 0.7, P: 1.45 },
    dec: { F: [{ key: 'CR', dt: 90, corps: ['CR', '18e'], n: 'Presser l’aile gauche', t: 'Billot et Cremer arrivent une heure et demie plus tôt devant Chenebier.', log: 'Billot et Cremer forcent la marche dans la neige' }], P: [] },
    decT: ['Presser l’aile gauche', 'Les colonnes de Billot et Cremer s’embrouillent sur les chemins gelés.'],
    goals: { F: 'Prendre Héricourt et Béthoncourt pour débloquer Belfort.', P: 'Garder Héricourt et Béthoncourt à 18 h.' },
    tip: { F: 'Belfort résiste à quelques kilomètres. La Lisaine est gelée par endroits, mais chaque pont est battu par le canon.', P: 'Tu couvres le siège de Belfort à un contre deux. Garde la ligne de la Lisaine.' },
    ends: { F: ['Belfort est débloquée', 'Bourbaki menace les lignes allemandes jusqu’au Rhin.'], P: ['L’armée de l’Est est perdue', 'Bourbaki recule vers la Suisse, où ses soldats seront internés.'], N: ['La Lisaine a failli céder', 'Belfort entend le canon, sans être délivrée.'] },
    hist: { w: P, F: 4500, P: 2200 }
  }, geo(47.655, 6.64, .58), [['heri', 'Héricourt', 47.577, 6.762, 260, P], ['beth', 'Béthoncourt', 47.538, 6.805, 170, P], ['chen', 'Chenebier', 47.642, 6.712, 170, P], ['chag', 'Chagey', 47.62, 6.735, 160, P], ['luze', 'Luze', 47.606, 6.728, 150, P], ['buss', 'Bussurel', 47.557, 6.787, 150, P], ['mont', 'Montbéliard', 47.511, 6.798, 340], ['tave', 'Tavey', 47.561, 6.742, 150], ['cout', 'Couthenans', 47.592, 6.722, 140], ['belf', 'Belfort', 47.637, 6.862, 380]],
  [[1, [0, 7600], 'tave', 'heri', [7600, 2300], 'belf', [12000, 600]], [0, 'chen', 'chag', 'luze', 'heri', 'buss', 'beth', 'mont'], [0, [0, 4500], 'cout', 'luze'], [0, [0, 1500], 'chen', [4500, 0]], [0, 'tave', [3500, 8600], 'mont'], [0, 'beth', [12000, 5200]], [0, 'cout', 'tave']]);

  const ORD = ['wiss', 'froe', 'spic', 'mars', 'priv', 'seda', 'coul', 'cham', 'loig', 'mans', 'heri'];
  S.sort((a, b) => ORD.indexOf(a.id) - ORD.indexOf(b.id));
  globalThis.FAB = { add, geo, A, Hd, C, h }; // réutilisé par les missions
  if (typeof module !== 'undefined') module.exports = S;
})(typeof self !== 'undefined' ? self : this);
