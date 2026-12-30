// L'arsenal : armes et matériel de chaque brigade, arbre des technologies, appuis politiques et officiers.
// Données et calculs seulement, sans navigateur : tourne aussi dans Node. L'écran est dans campagne.js.
// Effets (fx) : p feu, r portée (multiplicateurs), rb portée en mètres pour une troupe qui ne tirait pas, sp vitesse, ml corps à corps,
// cv pertes subies, mo sang-froid, wd fatigue, rl ralliement, del délai des ordres, dig retranchement, am part des blessés qui reviennent, xpt apprentissage.
(function (root) {
  'use strict';
  const ADD = { am: 1, rb: 1 }; // ces deux effets ne se multiplient pas
  function mix(...l) { const o = {}; for (const f of l) if (f) for (const k in f) o[k] = k === 'rb' ? Math.max(o[k] || 0, f[k]) : ADD[k] ? (o[k] || 0) + f[k] : Math.round((o[k] || 1) * f[k] * 1e4) / 1e4; return o; }

  // ---------- Armes ----------
  // c : prix relatif, multiplié par homme ou par pièce dans campagne.js ; ch : chapitre à partir duquel l'arme est proposée (plus tôt qu'en vrai pour les achats à l'étranger) ; t : technologie requise ; pour / sauf : troupes concernées
  const MOB = /^(Mobiles|Garde nationale|Volontaires)/, MBS = /^Mobilisés/, BAV = /bavar/;
  const ARMES = {
    F: {
      inf: [
        { id: 'tab', n: 'Fusil à tabatière', c: 0, pour: MOB, fx: { r: .68, p: .95 }, h: 'Ancien fusil à percussion transformé en 1867, gros calibre et courte portée. La garde mobile l’a souvent reçu faute de Chassepot.' },
        { id: 'spr', n: 'Fusil Springfield', c: 0, pour: MBS, fx: { r: .75, p: .72 }, h: 'Surplus de la guerre de Sécession, chargé par la bouche. Les mobilisés bretons du camp de Conlie en ont touché, souvent en mauvais état.' },
        { id: 'cha', n: 'Chassepot modèle 1866', c: 0, cx: 1, fx: {}, h: 'Le meilleur fusil de la guerre : calibre 11 mm, hausse jusqu’à 1 200 m, contre 600 m pour le Dreyse.' },
        { id: 'rem', n: 'Remington égyptien', c: 2, fx: { r: .96, p: 1.2 }, h: 'Fusil américain à cartouche métallique, commandé par l’Égypte et cédé à la France. Les premiers sont arrivés à Brest en octobre 1870 ; ici, tu peux les commander dès l’été.' },
        { id: 'spe', n: 'Carabine Spencer', c: 3, t: 'arme', fx: { r: .62, p: 1.75, ml: 1.1 }, h: 'Arme à répétition de sept coups, achetée aux États-Unis. Redoutable de près, inutile de loin.' },
        { id: 'sha', n: 'Fusil Sharps', c: 2, t: 'cart', fx: { r: .87, p: 1.34 }, h: 'Fusil américain à culasse tombante, solide et rapide. Des cargaisons de Sharps partent de New York pour la France à l’automne 1870.' },
        { id: 'win', n: 'Winchester modèle 1866', c: 4, ch: 1, t: 'rep', fx: { r: .48, p: 2.1, ml: 1.12 }, h: 'Arme à répétition à levier. La France en achète 6 000, avec 4,5 millions de cartouches. Un déluge de feu à très courte portée.' },
        { id: 'sni', n: 'Fusil Snider-Enfield', c: 1, fx: { r: .8, p: 1.36 }, h: 'Le fusil réglementaire britannique, chargé par la culasse, dix coups par minute. La République en importe 24 732 pour ses unités nouvelles.' },
        { id: 'pea', n: 'Fusil Peabody', c: 2, fx: { r: .9, p: 1.28 }, h: 'Fusil américain à bloc basculant, simple et robuste. La France en reçoit 33 000.' },
        { id: 'all', n: 'Springfield modèle 1866', c: 1, t: 'tir', fx: { r: .83, p: 1.36 }, h: 'Ancien fusil de la guerre de Sécession, transformé par Allin : une trappe s’ouvre sur la culasse, et la cadence monte à huit ou dix coups par minute.' },
        { id: 'jos', n: 'Fusil Joslyn', c: 2, t: 'cart', fx: { r: .74, p: 1.52 }, h: 'Fabriqué à l’arsenal de Springfield. La France en achète 1 600, avec 6 600 carabines.' }],
      cav: [
        { id: 'sab', n: 'Sabre modèle 1822', c: 0, fx: {}, h: 'Le sabre de la cavalerie légère. Tout se joue au choc.' },
        { id: 'lan', n: 'Lance', c: 1, fx: { ml: 1.15, wd: 1.1 }, h: 'L’arme des lanciers de la ligne et de la Garde.' },
        { id: 'lat', n: 'Latte modèle 1854', c: 2, fx: { ml: 1.24, sp: .96 }, h: 'Le long sabre droit de la cavalerie lourde : 1,16 m avec la garde. Il frappe d’estoc, au galop.' },
        { id: 'csh', n: 'Carabine Sharps', c: 2, t: 'cart', fx: { rb: 540, p: 1.25 }, h: 'Carabine de cavalerie américaine à un coup, chargée par la culasse et simple à servir.' },
        { id: 'cca', n: 'Chassepot de cavalerie', c: 2, fx: { rb: 600 }, h: 'Version allégée du modèle 1866, portée par les hussards et les chasseurs. La troupe peut tirer à l’arrêt.' },
        { id: 'csp', n: 'Carabine Spencer', c: 3, t: 'arme', fx: { rb: 480, p: 1.6 }, h: 'La carabine à sept coups de la cavalerie nordiste, débarquée à Brest et au Havre à l’automne 1870.' },
        { id: 'cjo', n: 'Carabine Joslyn', c: 2, fx: { rb: 460, p: 1.3 }, h: 'Carabine de cavalerie américaine à un coup. La France en achète 6 600.' },
        { id: 'cge', n: 'Carabine Remington-Geiger', c: 2, t: 'tir', fx: { rb: 480, p: 1.4 }, h: 'Première carabine Remington à bloc roulant. La France en achète 21 120.' }],
      art: [
        { id: 'c4', n: 'Canon de 4 rayé', c: 0, fx: {}, h: 'Bronze, chargé par la bouche, système La Hitte de 1858. Léger, mais ses fusées éclatent à des distances fixes.' },
        { id: 'c4m', n: 'Canon de 4 de montagne', c: 1, fx: { sp: 1.35, r: .74, p: .95 }, h: 'Pièce courte et légère, portée à dos de mulet. Portée maximale de 2 000 m, mais elle passe partout.' },
        { id: 'c8', n: 'Canon de 8 rayé', c: 2, fx: { p: 1.12, r: 1.05, sp: .92 }, h: 'Ancienne pièce de campagne de 8 livres, rayée après coup. Un compromis entre le 4 et le 12.' },
        { id: 'c12', n: 'Canon de 12 rayé', c: 3, t: 'genie', fx: { p: 1.2, r: 1.1, sp: .85 }, h: 'La pièce lourde des réserves d’artillerie. Obus trois fois plus gros, attelages plus lents.' },
        { id: 'c7', n: 'Canon de 7 de Reffye', c: 4, ch: 1, t: 'lourd', fx: { p: 1.35, r: 1.35 }, h: 'Enfin un canon se chargeant par la culasse. Paris en fond pendant le siège, payés par souscription.' }],
      mit: [
        { id: 'ref', n: 'Mitrailleuse de Reffye', c: 0, fx: {}, h: '25 canons dans un fût de bronze, environ 100 coups par minute, efficace jusque vers 1 800 m.' },
        { id: 'bol', n: 'Mitrailleuse Bollée', c: 2, t: 'fuse', fx: { p: 1.15 }, h: 'Trente canons, construite au Mans pour l’armée de la Loire.' },
        { id: 'gat', n: 'Mitrailleuse Gatling', c: 3, t: 'arme', fx: { p: 1.3, sp: 1.15, r: .9 }, h: 'La mitrailleuse américaine à manivelle. Environ 25 pièces servent dans l’armée française, notamment au Mans.' }]
    },
    P: {
      inf: [
        { id: 'pod', n: 'Fusil Podewils', c: 0, pour: BAV, fx: { r: 1.2, p: .9 }, h: 'Le fusil de la plupart des Bavarois en 1870 : ancien modèle à percussion, transformé pour se charger par la culasse.' },
        { id: 'dre', n: 'Dreyse modèle 1862', c: 0, sauf: BAV, fx: {}, h: 'Le fusil à aiguille prussien, calibre 15,4 mm. Fiable, mais dépassé en portée par le Chassepot.' },
        { id: 'm65', n: 'Dreyse modèle 1865', c: 2, sauf: BAV, fx: { r: 1.27, p: 1.08 }, h: 'La version des chasseurs : canon soigné et hausse portée à 678 m, contre 527 m pour le fusil de ligne.' },
        { id: 'm60', n: 'Dreyse de fusilier modèle 1860', c: 1, sauf: BAV, fx: { r: 1.08, ml: 1.1 }, h: 'Le fusil à aiguille des régiments de fusiliers, avec son sabre-baïonnette.' },
        { id: 'wer', n: 'Fusil Werder modèle 1869', c: 3, t: 'tir', pour: BAV, fx: { r: 1.35, p: 1.18 }, h: 'Surnommé le fusil éclair. Quatre bataillons bavarois seulement l’ont reçu avant la guerre.' },
        { id: 'chp', n: 'Chassepot de prise', c: 3, ch: 1, t: 'arme', fx: { r: 1.7, p: .88 }, h: 'Sedan et Metz ont livré des centaines de milliers de Chassepots. Des troupes allemandes s’en servent dès l’automne.' },
        { id: 'pik', n: 'Dreyse à pique modèle 1854', c: 2, sauf: BAV, fx: { r: 1.14, ml: 1.22 }, h: 'La Pikenbüchse : une longue pique d’acier sort du fût et remplace la baïonnette.' },
        { id: 'pio', n: 'Dreyse de pionnier modèle U/M', c: 1, sauf: BAV, fx: { r: .94, sp: 1.05, dig: 1.6, ml: 1.08 }, h: 'Le fusil à aiguille court des pionniers, facile à porter pendant les travaux.' },
        { id: 'tbp', n: 'Fusil à tabatière de prise', c: 1, ch: 1, fx: { r: 1.3, p: .88 }, h: 'Pris en masse dans les places françaises. En 1873, l’Allemagne en revend 30 000 à la Perse.' },
        { id: 'jop', n: 'Fusil Joslyn de prise', c: 3, ch: 4, fx: { r: 1.3, p: 1.2 }, h: 'Les Allemands saisissent une bonne partie des Joslyn achetés par la France, puis les revendent en Belgique.' }],
      cav: [
        { id: 'sab', n: 'Sabre modèle 1852', c: 0, fx: {}, h: 'Le sabre réglementaire de la cavalerie prussienne.' },
        { id: 'lan', n: 'Lance de uhlan', c: 1, fx: { ml: 1.15, wd: 1.1 }, h: 'Hampe de bois et flamme noire et blanche, l’arme des régiments de uhlans.' },
        { id: 'pal', n: 'Pallasch de cuirassier', c: 2, fx: { ml: 1.24, sp: .96 }, h: 'La lourde épée droite des cuirassiers prussiens, celle de la charge de Bredow à Mars-la-Tour.' },
        { id: 'cm57', n: 'Carabine Dreyse modèle 1857', c: 2, fx: { rb: 420 }, h: 'La carabine à aiguille des hussards et des dragons. La troupe peut tirer à l’arrêt.' },
        { id: 'cwe', n: 'Carabine Werder', c: 3, t: 'cart', pour: BAV, fx: { rb: 480, p: 1.45 }, h: 'Version courte du fusil éclair, destinée aux chevau-légers bavarois. Les 600 premières sont transformées en 1870.' },
        { id: 'cch', n: 'Chassepot de cavalerie de prise', c: 3, ch: 1, t: 'arme', fx: { rb: 600, p: 1.05 }, h: 'Carabines françaises tirées des arsenaux capturés, utiles contre les francs-tireurs.' },
        { id: 'cjp', n: 'Carabine Joslyn de prise', c: 2, ch: 4, fx: { rb: 460, p: 1.3 }, h: 'Carabine américaine saisie sur les armées de la République.' }],
      art: [
        { id: 'k4', n: 'Krupp de 4 livres C/64', c: 0, fx: {}, h: 'Acier, chargé par la culasse, obus percutants, portée maximale 3 500 m. Le meilleur canon de campagne de 1870.' },
        { id: 'k67', n: 'Krupp de 4 livres C/67', c: 2, fx: { p: 1.08, r: 1.05 }, h: 'Le modèle 1867 du canon léger d’acier, dernier cri des batteries de campagne.' },
        { id: 'k6', n: 'Krupp de 6 livres C/61', c: 3, t: 'genie', fx: { p: 1.18, r: 1.06, sp: .85 }, h: 'La pièce lourde des batteries à pied, calibre 9 cm. Plus puissante et plus lente.' },
        { id: 'k12', n: 'Pièce de siège de 12 cm C/64', c: 4, ch: 1, t: 'lourd', fx: { p: 1.32, r: 1.3, sp: .6 }, h: 'Canon de siège. Sur la Lisaine, des pièces de ce type prises au siège de Belfort arrêtent Bourbaki.' }],
      mit: [
        { id: 'fel', n: 'Mitrailleuse Feldl', c: 0, fx: {}, h: 'Quatre canons, une manivelle, jusqu’à 300 coups par minute. À Coulmiers, 13 canons sur 16 se sont enrayés.' },
        { id: 'rpr', n: 'Mitrailleuse de Reffye de prise', c: 2, fx: { p: 1.2, r: 1.13 }, h: 'Des dizaines de pièces françaises tombent aux mains des Allemands dès Wissembourg.' }]
    }
  };
  const armes = (side, u) => ARMES[side][u.type].filter(a => (!a.pour || a.pour.test(u.name)) && (!a.sauf || !a.sauf.test(u.name)));
  const base = (side, u) => armes(side, u)[0], arme = (side, u, id) => armes(side, u).find(a => a.id === id) || base(side, u);
  const prix = (side, u, a) => !a ? 0 : a === base(side, u) ? 0 : a.cx || a.c; // l'arme d'origine est gratuite

  // ---------- Corps à corps : une seconde arme par brigade, en plus de l'arme principale et du matériel ----------
  const MELEES = {
    F: [
      { id: 'baio', ty: 'inf', n: 'Sabre-baïonnette modèle 1866', c: 1, fx: { ml: 1.18 }, h: 'La lame yatagan du Chassepot mesure plus de 57 cm. L’armurier du régiment la remet en état avant l’assaut.' },
      { id: 'bri', ty: 'inf', n: 'Sabre-briquet', c: 1, fx: { ml: 1.1, dig: 1.35 }, h: 'Le sabre court de l’ancienne infanterie. Il sert surtout à couper du bois et à préparer le bivouac.' },
      { id: 'cou', ty: 'inf', n: 'Couteaux de chasse', c: 1, fx: { ml: 1.1, mo: 1.05 }, h: 'L’arme personnelle des francs-tireurs et des gardes forestiers, pour les coups de main dans les bois.' },
      { id: 'hac', ty: 'inf', n: 'Haches de sapeur', c: 2, fx: { ml: 1.24, sp: .96 }, h: 'Pour enfoncer les portes et les barricades. Précieuses quand on se bat maison par maison.' },
      { id: 'rev', ty: 'inf', n: 'Revolvers Lefaucheux', c: 2, fx: { ml: 1.27, p: 1.03 }, h: 'Six coups à broche. La marine l’adopte en 1858, et officiers et volontaires en achètent beaucoup.' },
      { id: 'revo', ty: 'cav', n: 'Revolvers Lefaucheux', c: 2, fx: { ml: 1.14 }, h: 'Six coups pour la mêlée, comme le Lefaucheux à broche de 1858. Beaucoup d’officiers en achètent eux-mêmes.' },
      { id: 'pis', ty: 'cav', n: 'Pistolets modèle 1822', c: 1, fx: { ml: 1.07 }, h: 'Pistolet d’arçon à un coup, transformé à percussion puis rayé. On le tire au moment du choc.' },
      { id: 'gla', ty: 'art', n: 'Glaives modèle 1831', c: 1, fx: { ml: 1.35 }, h: 'Lame droite et courte à la romaine, au côté des servants à pied. Le dernier recours autour des pièces.' },
      { id: 'mou', ty: 'art', n: 'Mousquetons de servants', c: 2, fx: { ml: 1.6, mo: 1.06 }, h: 'Une arme à feu courte avec baïonnette pour chaque servant. La batterie se défend mieux quand on l’aborde.' }],
    P: [
      { id: 'pbaio', ty: 'inf', n: 'Sabre-baïonnette de fusilier', c: 1, fx: { ml: 1.18 }, h: 'La longue lame du fusil de fusilier modèle 1860, bien plus lourde que la baïonnette à douille de la ligne.' },
      { id: 'pbri', ty: 'inf', n: 'Coupe-fascines de pionnier', c: 1, fx: { ml: 1.1, dig: 1.35 }, h: 'Le Faschinenmesser : un couteau lourd à lame large, pour couper les fascines autant que pour se battre.' },
      { id: 'pcou', ty: 'inf', n: 'Hirschfänger de chasseur', c: 1, fx: { ml: 1.1, mo: 1.05 }, h: 'Le couteau de chasse des forestiers, devenu la baïonnette des bataillons de chasseurs.' },
      { id: 'phac', ty: 'inf', n: 'Haches de pionnier', c: 2, fx: { ml: 1.24, sp: .96 }, h: 'Les pionniers ouvrent les portes et les murs. À Bazeilles, on se bat maison par maison.' },
      { id: 'prev', ty: 'inf', n: 'Revolvers à broche', c: 2, fx: { ml: 1.27, p: 1.03 }, h: 'Achetés par les officiers eux-mêmes ou pris à l’ennemi. Six coups à bout portant.' },
      { id: 'previ', ty: 'cav', n: 'Revolvers à broche', c: 2, fx: { ml: 1.14 }, h: 'Achetés par les officiers eux-mêmes ou pris à l’ennemi. Six coups dans la mêlée.' },
      { id: 'ppis', ty: 'cav', n: 'Pistolets modèle 1850', c: 1, fx: { ml: 1.07 }, h: 'Le pistolet à percussion de la cavalerie prussienne, à un seul coup.' },
      { id: 'pgla', ty: 'art', n: 'Coupe-fascines d’artillerie', c: 1, fx: { ml: 1.35 }, h: 'La lame courte des artilleurs à pied, outil et arme de dernier recours.' },
      { id: 'pmou', ty: 'art', n: 'Carabines de servants', c: 2, fx: { ml: 1.6, mo: 1.06 }, h: 'Quelques armes à feu courtes par pièce. La batterie se défend mieux quand on l’aborde.' }]
  };
  const melees = (side, u) => MELEES[side].filter(k => k.ty === (u.type === 'mit' ? 'art' : u.type)), melee = id => MELEES.F.concat(MELEES.P).find(k => k.id === id);

  // ---------- Matériel ----------
  const KITS = [
    { id: 'sac', ty: 'inf', n: 'Sac allégé', c: 1, fx: { sp: 1.1, wd: .8 }, h: 'Les hommes déposent le havresac, près de 30 kg avec l’arme, et ne gardent que cartouches et biscuit.' },
    { id: 'outils', ty: 'inf', n: 'Outils portatifs', c: 2, fx: { dig: 2, cv: .94 }, h: 'Pelles et pioches portées par la troupe. Elle se retranche deux fois plus vite.' },
    { id: 'cart', ty: 'inf', n: 'Cartouches en réserve', c: 2, t: 'tir', fx: { p: 1.1 }, h: 'Des voitures de munitions suivent la brigade au lieu de rester au parc.' },
    { id: 'ambu', ty: 'inf', n: 'Ambulance divisionnaire', c: 2, fx: { am: .22 }, h: 'Chirurgiens, brancards et voitures, sous le brassard de la convention de Genève de 1864.' },
    { id: 'soul', ty: 'inf', n: 'Souliers et guêtres neufs', c: 1, fx: { wd: .7 }, h: 'En 1870, des colonnes entières se défont faute de chaussures. De bons souliers valent un régiment.' },
    { id: 'capo', ty: 'inf', n: 'Capotes et couvertures', c: 2, ch: 3, fx: { mo: 1.12, wd: .92 }, h: 'L’hiver 1870 est glacial. Une troupe au chaud tient plus longtemps.' },
    { id: 'clai', ty: 'inf', n: 'Clairons et tambours', c: 1, fx: { rl: 1.4, mo: 1.04 }, h: 'Les sonneries portent les ordres dans la fumée et rassemblent les fuyards.' },
    { id: 'ecl', ty: 'cav', n: 'Cartes et éclaireurs', c: 1, fx: { del: .55, sp: 1.05 }, h: 'Des patrouilles bien montées et de bonnes cartes. Les uhlans en ont fait une spécialité.' },
    { id: 'cuir', ty: 'cav', n: 'Cuirasse', c: 2, fx: { cv: .84, sp: .93 }, h: 'Plastron et dossière d’acier, encore portés par les cuirassiers des deux armées.' },
    { id: 'rem', ty: 'cav', n: 'Chevaux de remonte', c: 1, fx: { wd: .75, sp: 1.06 }, h: 'Des chevaux frais tirés des dépôts de remonte.' },
    { id: 'attel', ty: 'art', n: 'Attelages à huit chevaux', c: 1, fx: { sp: 1.28 }, h: 'Deux chevaux de plus par pièce, pour changer de position sans traîner.' },
    { id: 'gab', ty: 'art', n: 'Gabions et épaulements', c: 2, t: 'genie', fx: { cv: .8 }, h: 'Paniers d’osier remplis de terre et levées de terre devant les pièces.' },
    { id: 'cais', ty: 'art', n: 'Caissons supplémentaires', c: 2, t: 'fuse', fx: { p: 1.1 }, h: 'Des coups en plus sous la main : la batterie tire sans compter.' },
    { id: 'mitr', ty: 'art', n: 'Boîtes à mitraille', c: 1, fx: { p: 1.05, mo: 1.05 }, h: 'Une boîte de balles qui s’ouvre à la bouche du canon : la dernière défense de la batterie.' },
    { id: 'lun', ty: 'art', n: 'Lunettes et repérage', c: 2, t: 'genie', fx: { r: 1.08, p: 1.05 }, h: 'Un officier observe les coups à la longue-vue et corrige la hausse après chaque salve.' },
    { id: 'serv', ty: 'art', n: 'Servants de rechange', c: 1, fx: { rl: 1.3, mo: 1.08 }, h: 'Des équipes complètes en réserve remplacent les hommes tombés aux pièces.' }
  ];
  const kits = u => KITS.filter(k => k.ty === (u.type === 'mit' ? 'art' : u.type)), kit = id => KITS.find(k => k.id === id);

  // ---------- Technologies : trois branches de cinq, de haut en bas ----------
  // fx : effets pour toute l'armée, par type de troupe ('*' : toutes) ; g : effets de campagne
  const BRANCHES = ['Infanterie', 'Artillerie', 'État-major', 'Cavalerie'];
  const TECHS = [
    { id: 'tir', b: 0, l: 0, c: 2, r: [], n: ['Instruction du tir', 'École de tir'], fx: { inf: { p: 1.05 } }, x: ['Les bataillons s’exercent enfin à la hausse. Tir de l’infanterie plus juste.', 'Les recrues tirent sur cible toute l’année. Tir de l’infanterie plus juste.'] },
    { id: 'cart', b: 0, l: 1, c: 2, r: ['tir'], n: ['Parcs de munitions', 'Colonnes de munitions'], x: ['Les munitions rejoignent la ligne de feu.', 'Les munitions rejoignent la ligne de feu.'] },
    { id: 'ordre', b: 0, l: 2, c: 3, r: ['cart'], n: ['Ordre dispersé', 'Colonnes de compagnie'], fx: { inf: { cv: .94 } }, x: ['On avance en tirailleurs et non plus en ligne serrée.', 'Après Saint-Privat, la Garde renonce aux masses compactes.'] },
    { id: 'arme', b: 0, l: 3, c: 4, r: ['ordre'], n: ['Commission d’armement', 'Fusils de chasseurs'], x: ['La France achète des armes à l’étranger et chez ses constructeurs.', 'Les meilleurs fusils ne sont plus réservés aux chasseurs.'] },
    { id: 'rep', b: 0, l: 4, c: 5, ch: 1, fx: { inf: { p: 1.04 } }, r: ['arme'], n: ['Armes à répétition', 'Armes de prise'], x: ['Les cargaisons américaines débarquent à Brest et au Havre.', 'Les arsenaux français capturés arment les vainqueurs.'] },
    { id: 'fuse', b: 1, l: 0, c: 2, r: [], n: ['Fusées percutantes', 'Fusées améliorées'], fx: { art: { p: 1.06 }, mit: { p: 1.03 } }, x: ['L’obus éclate en touchant le sol, et non plus à deux distances fixes.', 'Moins d’obus ratés dans les terres molles.'] },
    { id: 'genie', b: 1, l: 1, c: 2, r: ['fuse'], n: ['Parcs du génie', 'Pionniers de division'], x: ['Pelles, pioches et gabions sortent des magasins.', 'Pelles, haches et gabions suivent les divisions.'] },
    { id: 'lourd', b: 1, l: 2, c: 3, r: ['genie'], n: ['Pièces de réserve', 'Batteries lourdes'], x: ['Le canon de 12 quitte la réserve pour la ligne.', 'Le 6 livres équipe davantage de batteries.'] },
    { id: 'batt', b: 1, l: 3, c: 4, r: ['lourd', 'tele'], n: ['Grande batterie', 'Masse d’artillerie'], fx: { art: { r: 1.07, p: 1.04 } }, x: ['Les batteries tirent ensemble sur un même but.', 'L’artillerie de corps ouvre le feu d’un seul bloc.'] },
    { id: 'siege', b: 1, l: 4, c: 5, ch: 3, fx: { art: { p: 1.08 } }, r: ['batt'], n: ['Culasse Reffye', 'Parc de siège'], x: ['Les fonderies de Paris coulent des canons se chargeant par la culasse.', 'Les grosses pièces des sièges rejoignent l’armée de campagne.'] },
    { id: 'sante', b: 2, l: 0, c: 2, r: [], n: ['Service de santé', 'Service de santé'], fx: { '*': { am: .06 } }, x: ['Une partie des blessés légers rejoint le rang après chaque combat.', 'Une partie des blessés légers rejoint le rang après chaque combat.'] },
    { id: 'tele', b: 2, l: 1, c: 2, r: ['sante'], n: ['Télégraphe de campagne', 'Télégraphe de campagne'], fx: { '*': { del: .65 } }, x: ['Les ordres arrivent plus vite aux brigades éloignées de leur général.', 'Les ordres arrivent plus vite aux brigades éloignées de leur général.'] },
    { id: 'rail', b: 2, l: 2, c: 3, r: ['tele'], n: ['Chemins de fer', 'Chemins de fer'], g: { rail: 15, rec: 1.15 }, x: ['Tes renforts arrivent 15 minutes plus tôt en bataille, et les combats rapportent 15 % de recrues en plus.', 'Tes renforts arrivent 15 minutes plus tôt en bataille, et les combats rapportent 15 % de recrues en plus.'] },
    { id: 'ecole', b: 2, l: 3, c: 4, r: ['rail'], n: ['École d’état-major', 'Académie de guerre'], g: { oxp: 1.4 }, x: ['Tes officiers gagnent 40 % d’expérience en plus.', 'Tes officiers gagnent 40 % d’expérience en plus.'] },
    { id: 'corps', b: 2, l: 4, c: 5, r: ['ecole'], n: ['Esprit de corps', 'Tactique d’initiative'], fx: { '*': { mo: 1.08, rl: 1.2 } }, x: ['Les régiments se connaissent et se soutiennent sous le feu.', 'L’Auftragstaktik : chaque chef sait quoi faire sans attendre l’ordre.'] },
    { id: 'feux', b: 0, l: 5, c: 5, r: ['rep'], n: ['Feux de salve', 'Feux de peloton'], fx: { inf: { p: 1.08 } }, x: ['Les officiers gardent la troupe en main et font tirer tout le rang ensemble.', 'Les chefs de peloton désignent le but et font tirer tout le rang ensemble.'] },
    { id: 'local', b: 0, l: 6, c: 6, r: ['feux'], n: ['Combat de village', 'Combat de village'], fx: { inf: { cv: .92, ml: 1.1 } }, x: ['Murs crénelés, rues barrées, maisons reliées entre elles : Bazeilles et Châteaudun ont fait école.', 'Bazeilles et Le Bourget ont appris à prendre les maisons une par une.'] },
    { id: 'obus', b: 1, l: 5, c: 5, r: ['siege'], n: ['Obus à balles', 'Obus incendiaires'], fx: { art: { p: 1.1 } }, x: ['L’obus éclate en l’air et crible la ligne ennemie.', 'Les batteries mettent le feu aux villages tenus par l’ennemi.'] },
    { id: 'obs', b: 1, l: 6, c: 6, r: ['obus'], n: ['Postes d’observation', 'Postes d’observation'], fx: { art: { r: 1.08, cv: .92 }, mit: { cv: .92 } }, x: ['Un officier monté au clocher corrige le tir, et les pièces restent derrière la crête.', 'Un officier monté au clocher corrige le tir, et les pièces restent derrière la crête.'] },
    { id: 'cartes', b: 2, l: 5, c: 5, r: ['corps'], n: ['Cartes d’état-major', 'Cartes d’état-major'], fx: { '*': { sp: 1.06, del: .85 } }, x: ['En août, les officiers ont reçu des cartes d’Allemagne. Ils ont enfin celles de France.', 'Chaque officier marche avec une bonne carte de France dans sa sacoche.'] },
    { id: 'depot', b: 2, l: 6, c: 6, r: ['cartes'], n: ['Camps d’instruction', 'Bataillons de dépôt'], fx: { '*': { xpt: 1.25 } }, g: { rec: 1.2 }, x: ['Conlie, Toulouse et d’autres camps rassemblent les mobilisés. Les combats rapportent 20 % de recrues en plus.', 'Chaque régiment instruit ses remplaçants au pays. Les combats rapportent 20 % de recrues en plus.'] },
    { id: 'remonte', b: 3, l: 0, c: 2, r: [], n: ['Dépôts de remonte', 'Haras de Trakehnen'], fx: { cav: { wd: .82 } }, x: ['Des chevaux mieux choisis, et mieux nourris en campagne.', 'Le haras de Prusse-Orientale fournit des chevaux endurants.'] },
    { id: 'patr', b: 3, l: 1, c: 2, r: ['remonte'], n: ['Service d’éclaireurs', 'Patrouilles d’officiers'], fx: { cav: { sp: 1.08, del: .8 } }, x: ['La cavalerie apprend à chercher l’ennemi au lieu de l’attendre.', 'De petits groupes bien montés percent loin devant l’armée.'] },
    { id: 'manege', b: 3, l: 2, c: 3, r: ['patr'], n: ['École de Saumur', 'École de Hanovre'], fx: { cav: { ml: 1.12 } }, x: ['Les écuyers de Saumur forment des sabreurs hors pair.', 'L’institut d’équitation militaire forme des cavaliers sûrs au choc.'] },
    { id: 'apied', b: 3, l: 3, c: 4, r: ['manege'], n: ['Combat à pied', 'Combat à pied'], fx: { cav: { p: 1.2, cv: .92 } }, x: ['On laisse les chevaux à l’abri et on tient un bois à la carabine.', 'On laisse les chevaux à l’abri et on tient un bois à la carabine.'] },
    { id: 'divcav', b: 3, l: 4, c: 4, r: ['apied'], n: ['Brigades de réserve', 'Divisions de cavalerie'], fx: { cav: { mo: 1.12, rl: 1.2 } }, x: ['Les escadrons gardés en réserve restent frais pour l’heure décisive.', 'La cavalerie est réunie en grandes divisions qui marchent seules.'] },
    { id: 'volant', b: 3, l: 5, c: 5, r: ['divcav'], n: ['Artillerie à cheval', 'Artillerie à cheval'], fx: { cav: { p: 1.1 }, art: { sp: 1.15 } }, x: ['Des batteries légères suivent la cavalerie au trot.', 'Des batteries légères suivent la cavalerie au trot.'] },
    { id: 'rideau', b: 3, l: 6, c: 6, r: ['volant'], n: ['Corps francs à cheval', 'Rideau de cavalerie'], fx: { cav: { sp: 1.08, ml: 1.12 }, '*': { del: .9 } }, x: ['Ils harcèlent les convois et rapportent des nouvelles de l’ennemi.', 'Les uhlans cachent la marche de l’armée et voient tout de l’ennemi.'] }
  ];
  const tech = id => TECHS.find(t => t.id === id);

  // ---------- Politique ----------
  const APPUIS = [
    { id: 'credits', c: 3, n: ['Crédits de guerre', 'Crédits du Landtag'], g: { mat: 1 }, e: '{1} après chaque combat', x: ['Les députés votent l’emprunt.', 'La Chambre vote l’emprunt de guerre.'] },
    { id: 'merite', c: 3, n: ['Avancement au mérite', 'Croix de fer'], g: { oxp: 1.25 }, e: '+25 % d’expérience pour les officiers', x: ['Les grades se gagnent au feu et non dans les salons.', 'Le roi Guillaume rétablit la Croix de fer le 19 juillet 1870.'] },
    { id: 'presse', c: 3, n: ['La presse avec toi', 'Dépêches de Bismarck'], g: { def: .5 }, e: 'Une défaite coûte deux fois moins de réputation', x: ['Les journaux excusent tes revers.', 'Les journaux n’impriment que ce qu’il faut.'] },
    { id: 'etude', c: 4, n: ['Comité de l’artillerie', 'Commission d’essai'], g: { sci: 1 }, e: '+1 étude après chaque grande bataille', x: ['Ingénieurs et officiers travaillent enfin ensemble.', 'L’Artillerie-Prüfungskommission teste tout ce que Krupp propose.'] },
    { id: 'levee', c: 4, n: ['Levée en masse', 'Appel de la landwehr'], g: { rec: 1.25 }, e: '+25 % de recrues après chaque combat', x: ['Tous les hommes valides sont appelés.', 'Les réservistes des provinces rejoignent les dépôts.'] },
    { id: 'patrie', c: 5, n: ['La patrie en danger', 'Dieu avec nous'], fx: { '*': { mo: 1.08 } }, e: '+8 % de sang-froid pour toute l’armée', x: ['Paris fait placarder l’appel dans chaque commune.', 'La devise est gravée sur chaque ceinturon.'] },
    { id: 'emprunt', c: 5, ch: 4, n: ['Emprunt Morgan', 'Contributions de guerre'], g: { mat: 2 }, e: '{2} après chaque combat', x: ['À l’automne 1870, la délégation de Tours emprunte 250 millions à Londres, chez le banquier Morgan.', 'Les villes occupées paient l’entretien de l’armée.'] },
    { id: 'secours', c: 3, n: ['Société de secours aux blessés', 'Chevaliers de Saint-Jean'], fx: { '*': { am: .08 } }, e: '8 % des pertes reviennent après chaque combat', x: ['Des volontaires ramassent les blessés sous le drapeau à croix rouge.', 'L’ordre de Saint-Jean ouvre des hôpitaux derrière l’armée.'] },
    { id: 'ballons', c: 3, ch: 4, n: ['Ballons de Paris', 'Chasse aux ballons'], fx: { '*': { del: .75 } }, e: 'Ordres 25 % plus rapides', x: ['Les dépêches quittent Paris en ballon et y rentrent par pigeon.', 'La cavalerie intercepte ballons et courriers, et lit les plans de l’ennemi.'] },
    { id: 'usines', c: 4, n: ['Usines Cail', 'Forges de la Ruhr'], fx: { art: { p: 1.08 }, mit: { p: 1.08 } }, e: '+8 % de feu pour l’artillerie', x: ['Les ateliers de Grenelle fondent des canons jour et nuit.', 'L’acier de la Ruhr alimente batteries et munitions.'] },
    { id: 'diplo', c: 4, n: ['Tournée de Thiers', 'Amitié du tsar'], g: { infl: 1 }, e: '+1 point politique à chaque chapitre', x: ['À l’automne 1870, Thiers plaide la cause française à Londres, Vienne, Saint-Pétersbourg et Florence.', 'La neutralité bienveillante d’Alexandre II couvre la frontière de l’Est.'] },
    { id: 'ministre', c: 3, n: ['Gambetta à Tours', 'Roon au ministère'], fx: { '*': { rl: 1.25, xpt: 1.25 } }, e: '+25 % de ralliement et d’apprentissage', x: ['Parti en ballon le 7 octobre 1870, il lève des armées nouvelles.', 'Le père de la réforme militaire remplit les rangs sans relâche.'] },
    { id: 'souscr', c: 4, ch: 4, n: ['Souscription des canons', 'Dons patriotiques'], fx: { art: { p: 1.04 }, mit: { p: 1.04 } }, g: { mat: 1 }, e: '{1} après chaque combat, +4 % de feu pour l’artillerie', x: ['À Paris, des lectures des Châtiments de Victor Hugo paient des canons.', 'Villes et associations collectent pour équiper l’armée.'] },
    { id: 'hiver', c: 3, n: ['Ateliers d’habillement', 'Colis des familles'], fx: { '*': { wd: .85 } }, e: '−15 % de fatigue', x: ['Couturières et tanneurs travaillent pour des soldats mal chaussés.', 'Laine, tabac et chaussettes partent chaque semaine vers le front.'] },
    { id: 'reserve', c: 3, n: ['Garde mobile instruite', 'Réserves instruites'], fx: { '*': { xpt: 1.35 } }, e: '+35 % d’apprentissage', x: ['Le maréchal Niel la voulait dès 1868. Elle s’exerce enfin.', 'Le service obligatoire donne des réservistes déjà formés.'] },
    { id: 'chefgen', c: 5, n: ['Freycinet à la Guerre', 'Moltke a carte blanche'], fx: { '*': { sp: 1.06, del: .8 } }, e: '+6 % de vitesse, ordres 20 % plus rapides', x: ['Un ingénieur prend en main les armées de province.', 'Marcher séparément, frapper ensemble.'], ch: 4 },
    { id: 'voies', c: 4, n: ['Accord des compagnies', 'Sections de chemin de fer'], g: { rail: 10 }, e: 'Renforts 10 min plus tôt en bataille', x: ['Est, Nord et Paris-Lyon mettent leurs wagons au service de l’armée.', 'Des troupes spéciales réparent les voies derrière l’armée.'] },
    { id: 'honneur', c: 3, n: ['Légion d’honneur', 'Pour le Mérite'], fx: { '*': { ml: 1.08 } }, g: { oxp: 1.1 }, e: '+8 % au corps à corps, +10 % d’expérience pour les officiers', x: ['La croix se remet sur le champ de bataille.', 'La plus haute distinction prussienne, pour les chefs qui forcent la décision.'] },
    { id: 'regime', c: 5, ch: 4, n: ['La République proclamée', 'L’unité allemande'], fx: { '*': { mo: 1.06 } }, g: { rec: 1.12 }, e: '+6 % de sang-froid, +12 % de recrues', x: ['Le 4 septembre 1870, Paris renverse l’Empire et veut continuer la guerre.', 'Les États du Sud négocient leur entrée dans la Confédération. L’Empire est proche.'] },
    { id: 'savants', c: 4, ch: 5, n: ['Pigeons et microfilms', 'Siemens et le télégraphe'], g: { sci: 1 }, fx: { '*': { del: .9 } }, e: '+1 étude après chaque grande bataille, ordres 10 % plus rapides', x: ['Le photographe Dagron réduit les dépêches, et des pigeons les portent à Paris.', 'Les ateliers de Berlin fournissent câbles et appareils aux armées.'] }
  ];
  // Coups : une carte jouée ne sert qu'à la prochaine bataille livrée. ret : retard des renforts ennemis, en minutes.
  const COUPS = [
    { id: 'reco', c: 2, n: ['Francs-tireurs', 'Uhlans en avant'], ret: 30, e: 'Renforts ennemis 30 min plus tard, ou ennemi réduit de 5 %', x: ['Ils coupent les voies et harcèlent les convois.', 'Quatre cavaliers suffisent à faire croire à toute une armée.'] },
    { id: 'vivres', c: 1, n: ['Double ration de vin', 'Colis de l’arrière'], fx: { '*': { mo: 1.15 } }, e: '+15 % de sang-froid', x: ['Un quart de vin et de la viande la veille du combat.', 'Cigares, lainages et saucisses arrivent des familles.'] },
    { id: 'munit', c: 2, n: ['Train de munitions', 'Train de munitions'], fx: { '*': { p: 1.12 } }, e: '+12 % de feu', x: ['Les voitures roulent toute la nuit vers la ligne de feu.', 'Les voitures roulent toute la nuit vers la ligne de feu.'] },
    { id: 'visite', c: 2, n: ['Le ministre au front', 'Le roi au front'], fx: { '*': { ml: 1.12, rl: 1.3 } }, e: '+12 % au corps à corps, +30 % de ralliement', x: ['Une revue, quelques croix remises, et la troupe repart avec du cœur.', 'Guillaume passe devant les régiments la veille du combat.'] },
    { id: 'espion', c: 1, n: ['Paysans et passeurs', 'Journaux ennemis'], fx: { '*': { del: .5, sp: 1.06 } }, e: 'Ordres deux fois plus rapides, +6 % de vitesse', x: ['Les gens du pays connaissent chaque chemin creux.', 'La presse étrangère révèle parfois la marche d’une armée entière, comme avant Sedan.'] },
    { id: 'treve', c: 1, n: ['Trêve des blessés', 'Trêve des blessés'], fx: { '*': { am: .2 } }, e: '20 % des pertes reviennent', x: ['Les deux camps relèvent leurs hommes avant la nuit.', 'Les deux camps relèvent leurs hommes avant la nuit.'] },
    { id: 'pioches', c: 2, n: ['Nuit de terrassement', 'Pionniers à l’ouvrage'], fx: { '*': { dig: 2, cv: .94 } }, e: 'Retranchement deux fois plus rapide, 6 % de pertes en moins', x: ['Pelles et pioches travaillent jusqu’à l’aube.', 'Pelles et pioches travaillent jusqu’à l’aube.'] },
    { id: 'reperes', c: 1, n: ['Distances repérées', 'Distances repérées'], fx: { '*': { r: 1.08 } }, e: '+8 % de portée', x: ['Un arbre, une ferme, une borne : chaque hausse est réglée d’avance.', 'Un arbre, une ferme, une borne : chaque hausse est réglée d’avance.'] },
    { id: 'repos', c: 1, n: ['Journée de repos', 'Journée de repos'], fx: { '*': { wd: .72 } }, e: '−28 % de fatigue', x: ['Une soupe chaude, une vraie nuit, et les jambes reviennent.', 'Une soupe chaude, une vraie nuit, et les jambes reviennent.'] },
    { id: 'chant', c: 2, n: ['La Marseillaise', 'La Garde au Rhin'], fx: { '*': { ml: 1.15, mo: 1.08 } }, e: '+15 % au corps à corps, +8 % de sang-froid', x: ['Interdite sous l’Empire, elle revient avec la guerre et donne du cœur aux colonnes.', 'Die Wacht am Rhein, le chant que toute l’armée allemande connaît.'] },
    { id: 'sentiers', c: 1, n: ['Chemins de traverse', 'Marche de nuit'], fx: { '*': { sp: 1.12 } }, e: '+12 % de vitesse', x: ['Un garde forestier guide la colonne.', 'Les colonnes partent avant l’aube.'] },
    { id: 'sabres', c: 2, n: ['Cavalerie rassemblée', 'Cavalerie rassemblée'], fx: { cav: { ml: 1.25, mo: 1.15, wd: .8 } }, e: 'Cavalerie : +25 % au corps à corps, +15 % de sang-froid, −20 % de fatigue', x: ['Tous les escadrons sont réunis pour un seul grand coup.', 'Tous les escadrons sont réunis pour un seul grand coup.'] },
    { id: 'hauteur', c: 2, n: ['Ballon captif', 'Guetteurs au clocher'], fx: { '*': { del: .7 }, art: { p: 1.1, r: 1.05 } }, e: 'Ordres 30 % plus rapides, artillerie : +10 % de feu et +5 % de portée', x: ['L’aérostier Tissandier observe pour l’armée de la Loire.', 'Un officier et sa longue-vue suivent chaque mouvement.'] }
  ];
  const coup = id => COUPS.find(q => q.id === id);
  // Renforts : ils rejoignent toutes les grandes batailles à venir et gardent leurs pertes, leurs armes et leur chef.
  const RENFORTS = {
    F: [
      { id: 'legion', n: 'Légion étrangère', ty: 'inf', men: 2600, q: 1.25, c: 4, ch: 4, x: 'Venue d’Algérie en octobre 1870, elle se bat à Orléans, à Coulmiers et dans l’Est.' },
      { id: 'chapied', n: 'Chasseurs à pied de réserve', ty: 'inf', men: 2400, q: 1.15, c: 4, x: 'Des bataillons d’élite tirés des dépôts.' },
      { id: 'marine', n: 'Batteries de marine', ty: 'art', men: 500, q: 1.15, c: 3, x: 'Des canonniers de la flotte envoyés à terre.' },
      { id: 'afrique', n: 'Chasseurs d’Afrique', ty: 'cav', men: 900, q: 1.25, c: 2, x: 'La cavalerie légère d’Algérie, sur ses chevaux barbes.' },
      { id: 'garib', n: 'Chemises rouges de Garibaldi', ty: 'inf', men: 3000, q: 1, c: 3, ch: 4, x: 'Le vieux général italien offre son épée à la République.' },
      { id: 'goum', n: 'Éclaireurs algériens', ty: 'cav', men: 700, q: 1.1, c: 2, ch: 4, x: 'Des cavaliers d’Algérie en burnous, envoyés à l’armée de la Loire.' },
      { id: 'marins', n: 'Fusiliers marins', ty: 'inf', men: 2200, q: 1.25, c: 4, ch: 4, x: 'Des marins à terre, parmi les troupes les plus solides de la Défense nationale.' },
      { id: 'zpont', n: 'Zouaves pontificaux', ty: 'inf', men: 1500, q: 1.35, c: 3, ch: 5, x: 'Rentrés de Rome avec Charette, ils deviennent les Volontaires de l’Ouest.' }],
    P: [
      { id: 'lauen', n: 'Chasseurs de Lauenbourg', ty: 'inf', men: 2400, q: 1.2, c: 4, x: 'Des tireurs forestiers du 9e bataillon.' },
      { id: 'krupp', n: 'Artillerie de réserve Krupp', ty: 'art', men: 500, q: 1.1, c: 3, x: 'Des batteries toutes neuves, livrées depuis Essen.' },
      { id: 'mort', n: 'Hussards de la Mort', ty: 'cav', men: 900, q: 1.2, c: 2, x: 'Dolman noir et tête de mort au bonnet.' },
      { id: 'landw', n: 'Landwehr de Poméranie', ty: 'inf', men: 3300, q: .95, c: 3, x: 'Des pères de famille solides, rappelés sous les drapeaux.' },
      { id: 'feldl', n: 'Batterie Feldl', ty: 'mit', men: 200, q: 1, c: 2, ch: 4, x: 'Les Bavarois alignent leurs premières mitrailleuses à l’automne 1870.' },
      { id: 'fgarde', n: 'Fusiliers de la Garde', ty: 'inf', men: 2600, q: 1.25, c: 4, x: 'L’élite de Berlin, armée du Dreyse de fusilier.' },
      { id: 'badois', n: 'Grenadiers badois', ty: 'inf', men: 2800, q: 1.1, c: 3, ch: 4, x: 'Les troupes de Bade se battent autour de Dijon et de Belfort.' },
      { id: 'uhlg', n: 'Uhlans de la Garde', ty: 'cav', men: 900, q: 1.2, c: 2, x: 'Des lanciers rapides, toujours en avant de l’armée.' }]
  };
  const FAVEURS = [{ id: 'rec', n: 'Recrues', v: 3000, c: 1 }, { id: 'mat', n: 'Matériel', v: 4, c: 1 }, { id: 'off', n: 'Officiers', v: 2, c: 1 }, { id: 'sci', n: 'Études', v: 2, c: 2 }];
  // points d'influence et d'études selon l'issue : victoire, indécis, défaite
  const butin = (big, i) => ({ pol: (big ? [3, 1, 0] : [1, 0, 0])[i], sci: (big ? [3, 2, 1] : [1, 1, 0])[i] });

  // ---------- Officiers ----------
  const SEUILS = [0, 60, 150, 270, 420], RANGS = ['Novice', 'Confirmé', 'Aguerri', 'Renommé', 'Illustre'];
  const DONS = [
    { id: 'tireur', n: 'Œil du tireur', ty: 'inf art mit', fx: { p: 1.07 } }, { id: 'assaut', n: 'Meneur d’assaut', ty: 'inf cav', fx: { ml: 1.18 } },
    { id: 'calme', n: 'Sang-froid', ty: 'inf cav art mit', fx: { mo: 1.12 } }, { id: 'marche', n: 'Marches forcées', ty: 'inf cav art mit', fx: { sp: 1.1 } },
    { id: 'abri', n: 'Coup d’œil du terrain', ty: 'inf art mit', fx: { cv: .93 } }, { id: 'souffle', n: 'Discipline de marche', ty: 'inf cav', fx: { wd: .78 } },
    { id: 'ralli', n: 'Aimé de ses hommes', ty: 'inf cav art mit', fx: { rl: 1.35 } }, { id: 'instr', n: 'Instructeur', ty: 'inf cav art mit', fx: { xpt: 1.6 } },
    { id: 'liaison', n: 'Esprit d’initiative', ty: 'inf cav art mit', fx: { del: .6 } }
  ];
  const don = id => DONS.find(d => d.id === id), hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; return Math.imul(h, 2654435761) >>> 0; };
  const niveau = o => { let l = 1; while (l < 5 && o.x >= SEUILS[l]) l++; return l; };
  const NOMS = {
    F: 'Aubert Barrois Carnel Delmas Fournier Garnier-Lacour Hautecourt Joubert Kerdrel Lambert Marchand Noiret Orsini Perrin Roussel Saint-Aubin Tardieu Vasseur Villeneuve Chabrier Morvan Lestrade Bertin Dufresne Rochebrune Castelnau Mercadier Pontac Grandjean Leclair'.split(' '),
    P: 'von Arnsberg Brandt von Dahlen Eckert von Falken Gerlach von Hagenow Jansen von Kessel Lindner von Massow Neumann von Oertzen Preuss von Quast Richter von Salden Thiele von Uslar Voigt von Wartenberg Zimmer von Bredenfeld Kramer von Ellern Schirmer'.replace(/von /g, 'von_').split(' ').map(s => s.replace('_', ' '))
  };
  const ANON = /\d|Artillerie|Mitrail|Franc|Garde|Volont|Mobil|Zouave|Fusilier|Légion|Cuirass|Dragon|Landwehr|Batterie|Tiraill|Chasseur|Hussard|Grenadier|Uhlan|Chemise|corps| II$/;
  // chef d'origine : le général dont la brigade porte le nom, sinon un officier imaginaire
  function officier(side, name, rang) { // rang : nombre de chefs déjà perdus
    if (!rang && !ANON.test(name)) return { n: name.replace(/^Div\. /, '').replace(/ I$/, ''), t: 1 }; const L = NOMS[side]; return { n: L[(hash(name) + (rang || 0) * 7) % L.length], t: 0 };
  }
  // trois dons proposés, toujours les mêmes pour un même chef et un même niveau
  function choix(o, type, name) { const L = DONS.filter(d => d.ty.includes(type) && !o.s.includes(d.id)); return L.map(d => [hash(name + d.id + o.s.length + (o.k || 0)), d]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(q => q[1]); }
  const attente = o => niveau(o) - 1 - o.s.length; // dons à choisir

  // ---------- Bilan d'une brigade ----------
  const parType = (f, type) => f ? mix(f['*'], f[type]) : null;
  function armee(side, type, C) { return mix(...(C.tech || []).map(id => parType((tech(id) || {}).fx, type)), ...(C.app || []).map(id => parType((APPUIS.find(a => a.id === id) || {}).fx, type)), ...(C.carte || []).map(id => parType((coup(id) || {}).fx, type))); }
  const PLUS = ['mat', 'sci', 'rail', 'infl'];
  const gen = (C, k) => { let v = PLUS.includes(k) ? 0 : 1; for (const q of [...(C.tech || []).map(tech), ...(C.app || []).map(id => APPUIS.find(a => a.id === id))]) if (q && q.g && q.g[k] != null) v = PLUS.includes(k) ? v + q.g[k] : v * q.g[k]; return v; };
  function effets(side, u, r, C) { const o = r.o || { s: [] }; return mix(arme(side, u, r.w).fx, r.k && (kit(r.k) || {}).fx, r.m && (melee(r.m) || {}).fx, ...o.s.map(id => (don(id) || {}).fx), armee(side, u.type, C)); }
  const pc = v => Math.abs(Math.round((v - 1) * 100));
  function dire(f) { // [texte, bon ou mauvais]
    const L = [], s = (k, t) => { if (f[k] && pc(f[k])) L.push([(f[k] > 1 ? '+' : '−') + pc(f[k]) + ' % ' + t, f[k] > 1]); }, i = (k, t) => { if (f[k] && pc(f[k])) L.push([(f[k] > 1 ? '+' : '−') + pc(f[k]) + ' % ' + t, f[k] < 1]); };
    if (f.rb) L.push(['tire jusqu’à ' + f.rb + ' m', true]); s('p', 'de feu'); s('r', 'de portée'); s('ml', 'au corps à corps'); i('cv', 'de pertes'); s('mo', 'de sang-froid'); s('sp', 'de vitesse'); i('wd', 'de fatigue'); s('rl', 'de ralliement');
    i('del', 'd’attente des ordres'); if (f.dig > 1) L.push(['se retranche 2 fois plus vite', true]); if (f.am) L.push([Math.round(f.am * 100) + ' % des pertes reviennent', true]); s('xpt', 'd’apprentissage'); return L;
  }

  // Valeur d'un équipement pour un type de troupe : sert au bouton « Équiper au mieux »
  const POIDS = { inf: { p: 1, r: 1.05, ml: .35, cv: -.7, mo: .35, sp: .15, wd: -.12, rl: .12, del: -.08, dig: .08 }, cav: { ml: 1, sp: .4, cv: -.7, mo: .35, wd: -.15, rl: .1, del: -.1 }, art: { p: 1, ml: .08, r: .9, sp: .2, cv: -.5, mo: .2, rl: .05 } };
  function valeur(type, f) { const W = POIDS[type === 'mit' ? 'art' : type]; let v = (f.am || 0) * .5 + (f.rb ? .22 * (f.p || 1) * f.rb / 600 : 0); for (const k in W) if (f[k]) v += W[k] * Math.log(f[k]); return v; }
  // Technologies à étudier pour en obtenir une, dans l'ordre, avec les précédentes
  function chemin(id, acquis) { const L = [], va = q => { if (acquis.includes(q) || L.some(t => t.id === q)) return; const t = tech(q); t.r.forEach(va); L.push(t); }; va(id); return L; }

  // ---------- Portrait d'officier ----------
  function portrait(side, o, name) {
    const h = hash(o.n + name + (o.k || 0)), F = side === 'F', hair = ['#3a2417', '#6b4425', '#8d8478', '#b98a45', '#1f1712', '#cfc8ba'][h % 6], skin = ['#eebb95', '#e6ac84', '#f0c6a5'][(h >>> 3) % 3], b = (h >>> 6) % 5, l = niveau(o), coat = F ? '#22365c' : '#1f3050';
    const barbe = ['<path d="M36 61c5-5 11-4 14-1 3-3 9-4 14 1-3 5-10 5-14 2-4 3-11 3-14-2z"/>', '<path d="M36 61c5-5 11-4 14-1 3-3 9-4 14 1-3 5-10 5-14 2-4 3-11 3-14-2zM46 67h8l-4 11z"/>', '<path d="M30 48c1 20 9 32 20 32s19-12 20-32c-4 8-8 11-12 11-5-3-11-3-16 0-4 0-8-3-12-11z"/>', '<path d="M36 61c5-5 11-4 14-1 3-3 9-4 14 1-3 4-10 4-14 2-4 2-11 2-14-2zM30 44v14l7 9 1-6-4-6-1-11zM70 44v14l-7 9-1-6 4-6 1-11z"/>', '<path d="M38 60c4-3 9-3 12 0 3-3 8-3 12 0-4 4-9 4-12 2-3 2-8 2-12-2z"/>'][b];
    return `<svg class="po" viewBox="0 0 100 100" aria-hidden="true"><path fill="${F ? '#4d3a2c' : '#39424c'}" d="M0 0h100v100H0z"/><path d="M6 100c2-20 16-27 32-29h24c16 2 30 9 32 29z" fill="${coat}"/><path d="M39 68h22v9c-6 5-16 5-22 0z" fill="${F ? '#f0c94f' : '#c8303a'}"/><path d="M8 86c5-9 14-13 23-14l2 8c-8 1-15 4-20 12zM92 86c-5-9-14-13-23-14l-2 8c8 1 15 4 20 12z" fill="#d8b04a"/>${Array.from({ length: l - 1 }, (_, i) => `<circle cx="${58 + i * 7}" cy="90" r="2.700" fill="#f2cf63" stroke="#7a5310"/>`).join('')}<path d="M31 36h38v18c0 12-9 20-19 20s-19-8-19-20z" fill="${skin}"/><path d="M56 36h13v18c0 12-8 20-17 20 5-8 6-24 4-38z" fill="#0002"/><g fill="${hair}">${barbe}<path d="M30 36h5v11l-5-2zM70 36h-5v11l5-2z"/></g><circle cx="42" cy="47" r="2" fill="#24150d"/><circle cx="58" cy="47" r="2" fill="#24150d"/><path d="M37 42h9M54 42h9" stroke="${hair}" stroke-width="2"/>${F ? '<path d="M31 35l5-23c9-5 21-5 29 0l4 23z" fill="#d43a3f"/><path d="M30 28h40l1 8H29z" fill="#22365c"/><path d="M34 22h32M35 17h30" stroke="#f2cf63" stroke-width="1.500"/><path d="M27 37c13-5 33-5 46 0 0 4-3 5-6 4-10-3-24-3-34 0-3 1-6 0-6-4z" fill="#15151b"/>' : '<path d="M29 35C28 17 37 9 50 9s22 8 21 26z" fill="#24262c"/><path d="M48 0h4l2 11h-8z" fill="#e9c659"/><path d="M25 37c15-6 35-6 50 0-1 4-5 4-8 4-10-3-24-3-34 0-3 0-7 0-8-4z" fill="#0d0e12"/><path d="M50 17l4 4 9-3-5 8 3 4-7-1-4 4-4-4-7 1 3-4-5-8 9 3z" fill="#e9c659"/>'}</svg>`;
  }

  const API = { ARMES, KITS, MELEES, melees, melee, TECHS, BRANCHES, APPUIS, COUPS, coup, RENFORTS, FAVEURS, DONS, SEUILS, RANGS, mix, armes, base, arme, prix, kits, kit, tech, don, butin, niveau, officier, choix, attente, effets, gen, dire, portrait, valeur, chemin, armee };
  if (typeof module !== 'undefined') module.exports = API; else root.ARS = API;
})(typeof self !== 'undefined' ? self : this);
