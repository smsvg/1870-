// Moteur de simulation des batailles de 1870-1871. Aucune dépendance au navigateur : tourne aussi dans Node.
// Unités : mètres et minutes de jeu (0 = minuit). L'état G est du JSON pur, donc sauvegardable tel quel.
(function (root) {
  'use strict';
  const W = 12000, H = 9800, CELL = 100, GW = W / CELL, GH = H / CELL;
  // Données de la bataille en cours, remplies par load()
  let SC = null, START, END, VILLAGES, WOODS, ROADS, RAVINES, RIVERS, HILLS, CORPS, OOB;
  const segD = (px, py, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  };
  const lineD = (x, y, p) => { let m = 1e9; for (let i = 1; i < p.length; i++) m = Math.min(m, segD(x, y, p[i - 1], p[i])); return m; };
  const inPoly = (x, y, p) => {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++)
      if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    return c;
  };
  const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  function rawHeight(x, y) {
    let h = SC.base ? SC.base(x, y, smooth) : 240;
    for (const b of HILLS) { const d = Math.hypot(x - b.x, y - b.y) / b.r; if (d < 3) h += b.h * Math.exp(-d * d); }
    h += 7 * Math.sin(x / 900 + 1.3) * Math.cos(y / 1100) + 4 * Math.sin(x / 420 + y / 610);
    for (const r of RIVERS) { const d = lineD(x, y, r.p) / 420; if (d < 3) h -= (r.d || 14) * Math.exp(-d * d); }
    for (const r of RAVINES) { const d = lineD(x, y, r.p) / r.w; if (d < 3) h -= r.d * Math.exp(-d * d); }
    return h;
  }
  const T = new Uint8Array(GW * GH), HG = new Float32Array(GW * GH), RD = new Uint8Array(GW * GH), WK = new Uint8Array(GW * GH);
  function load(sc) {
    if (SC === sc) return; SC = sc;
    START = sc.start; END = sc.end; VILLAGES = sc.villages; WOODS = sc.woods; ROADS = sc.roads; RAVINES = sc.ravines || []; RIVERS = sc.rivers || []; HILLS = sc.hills || []; CORPS = sc.corps; OOB = sc.oob;
    T.fill(0); RD.fill(0); WK.fill(0);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = (i + .5) * CELL, y = (j + .5) * CELL, k = j * GW + i;
    HG[k] = rawHeight(x, y);
    if (WOODS.some(w => inPoly(x, y, w.p))) T[k] = 1;
    for (const v of VILLAGES) if (Math.hypot(x - v.x, y - v.y) < v.r) T[k] = 2;
    if (ROADS.some(r => lineD(x, y, r.p) < 110)) RD[k] = 1;
    for (const w of sc.works || []) if (lineD(x, y, w.p) < 105) WK[k] = w.k === 'mur' ? 2 : 1;
    if (!RD[k] && RIVERS.some(r => lineD(x, y, r.p) < Math.max(75, r.w / 2))) T[k] = 3;
  }
  }
  const idx = (x, y) => Math.max(0, Math.min(GH - 1, y / CELL | 0)) * GW + Math.max(0, Math.min(GW - 1, x / CELL | 0));
  const terr = (x, y) => T[idx(x, y)], height = (x, y) => HG[idx(x, y)], work = (x, y) => WK[idx(x, y)];

  function los(a, b) {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d < 350) return true;
    const n = Math.ceil(d / 120), ha = height(a.x, a.y) + 9, hb = height(b.x, b.y) + 9;
    let wood = 0;
    for (let i = 1; i < n; i++) {
      const t = i / n, k = idx(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
      if (HG[k] > ha + (hb - ha) * t) return false;
      if (T[k] === 1 && ++wood * d / n > 260) return false;
    }
    return true;
  }

  // ---------- Unités ----------
  const SPEED = { gen: 260, inf: 72, cav: 190, art: 95, mit: 95 };
  const RANGE = { F: { inf: 1200, cav: 0, art: 2700, mit: 1700 }, P: { inf: 600, cav: 0, art: 3700, mit: 1500 } };
  const fx = (u, k) => u.fx && u.fx[k] || 1; // effets de l'équipement, du chef et des technologies (voir arsenal.js)
  const range = u => u.fx && u.fx.rb && !RANGE[u.side][u.type] ? u.fx.rb : RANGE[u.side][u.type] * fx(u, 'r');
  const foe = s => s === 'F' ? 'P' : 'F';
  const dist = (a, b) => { const x = a.x - b.x, y = a.y - b.y; return Math.sqrt(x * x + y * y); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Bataillons ----------
  // Chaque brigade est découpée en bataillons (cavalerie : régiments ; artillerie : groupes de batteries).
  // Toutes les pièces gardent le nom de la brigade ; bt est leur numéro, px et py leur place dans la formation.
  const nieme = (n, f) => n === 1 ? (f ? '1re' : '1er') : n + 'e';
  function decoupe(type, name, men, total) {
    const a = clamp(110 / total, 2, 6), nb = Math.max(1, Math.round(men / 680));
    let k = type === 'inf' ? Math.min(nb, Math.max(2, Math.round(a * men / 4000))) : type === 'mit' ? men >= 300 ? 2 : 1 : Math.min(4, Math.ceil(a), Math.max(1, Math.round(men / (type === 'cav' ? 500 : 290))));
    if (k < 2) return [''];
    return Array.from({ length: k }, (_, i) => {
      if (type !== 'inf') return nieme(i + 1) + (type === 'cav' ? /^\d/.test(name) ? ' groupe d’escadrons' : ' régiment' : ' groupe');
      if (k === 2 && nb >= 5 && !/^\d.*(ligne|tirailleurs|fusiliers|zouaves|marche)/.test(name)) return nieme(i + 1) + ' régiment';
      const p = Math.round(i * nb / k) + 1, q = Math.round((i + 1) * nb / k); return p >= q ? nieme(q) + ' bataillon' : nieme(p) + (q - p > 1 ? ' à ' : ' et ') + nieme(q) + ' bataillons';
    });
  }
  // place de n pièces de largeur w : deux lignes pour l'infanterie, une seule pour les autres
  const LIGNE2 = 260;
  function bloc(n, type, w) { const rg = type === 'inf' && n > 2 ? 2 : 1, c = Math.ceil(n / rg); return Array.from({ length: n }, (_, i) => { const l = i / c | 0, m = l ? n - c : c; return [((i % c) - (m - 1) / 2) * (w + 40), l * LIGNE2]; }); }
  const soeurs = (G, u) => G.units.filter(q => q.side === u.side && q.name === u.name && q.type !== 'gen' && q.sk == null);
  // une seule dépêche pour toute la brigade
  function dit(G, u, k, n) { const S = G.dits || (G.dits = {}); k += u.side + u.name; if (S[k] != null && G.t - S[k] < n) return false; S[k] = G.t; return true; }

  // force de l'adversaire du joueur en facile, normal et difficile : solidité, puissance de feu
  const NIV = { q: [0.67, .94, 1.07], p: [0.5, .9, 1.12] };
  function newGame(opt) {
    const G = {
      v: 2, sc: SC.id, t: START, player: opt.player || 'F', level: opt.level == null ? 1 : opt.level, seed: opt.seed || (Math.random() * 1e9 | 0),
      init: opt.init != null ? opt.init : !opt.auto && opt.level !== 2, auto: !!opt.auto, essai: opt.essai, // essai : deux armées de l'ordinateur, avec le réglage de difficulté
       units: [], vps: [], log: [], power: SC.power || 0, used: {}, lock: {}, hold: { F: 0, P: 0 }, over: null
    };
    const mod = opt.mod || {}, nob = OOB.length + (mod.add || []).length;
    OOB.concat(mod.add || []).forEach((o, i) => {
      let [side, corps, type, name, men, x, y, at, q, g] = o;
      const m = (mod.unit && mod.unit(side, name, type, men)) || {}; men = Math.round(men * (m.men || 1)); q = (q + (m.q || 0)) * (SC.val ? SC.val[side] : 1) * (side !== G.player && (!G.auto || G.essai) ? NIV.q[G.level] : 1); if (men < (m.n ? 50 : 200)) return; const bts = decoupe(type, name, men, nob), W1 = width({ type, men: men / bts.length, bt: 1 }), B = bloc(bts.length, type, W1);
      if (at > START && mod.shift) at = Math.max(START, at + (mod.shift[side] || 0)); const ib = i;
      const d0 = SC.face ? SC.face[side] : side === 'F' ? Math.PI : 0;
      bts.forEach((bt, j) => { const [px, py] = B[j], id = G.units.length, n = Math.round(men / bts.length), X = clamp(x - Math.sin(d0) * px - Math.cos(d0) * py, 60, W - 60), Y = clamp(y + Math.cos(d0) * px - Math.sin(d0) * py, 60, H - 60); G.units.push({
        id, side, corps, type, name, bt, pi: j, bi: ib, px, py, bx: x, by: y, men: n, max: n, x: X, y: Y, at, q, morale: 100, dir: d0,
        st: at > START ? 'off' : 'idle', still: at ? 0 : 20, wind: 100, hit: -99, vis: side === G.player, near: 1e9, fireT: -99, tgt: -1, arm: m.arm || 0, xp: m.xp || 0, fx: m.fx || null, wp: m.wp, ch: m.ch, kills: 0, seen: -99, flk: -99, want: null, keep: 0, piv: 0, run: false, moving: false, el: null, sk: null, order: null, pend: null, imp: -99, shk: -99, cd: 0, skT: 0, routT: -99, merged: 0, ai: id % 5, g: g || null, hx: X, hy: Y
      }); });
    });
    // un général par corps, avec l'escorte
    for (const s of ['F', 'P']) for (const c in CORPS[s]) {
      const us = G.units.filter(u => u.side === s && u.corps === c); if (!us.length) continue;
      const at = Math.min(...us.map(u => u.at)), f = us.filter(u => u.at === at), hm = SC.home[s]; let x = f.reduce((a, u) => a + u.x, 0) / f.length, y = f.reduce((a, u) => a + u.y, 0) / f.length;
      if (at <= START) { const a = Math.atan2(hm[1] - y, hm[0] - x); x = clamp(x + Math.cos(a) * 500, 100, W - 100); y = clamp(y + Math.sin(a) * 500, 100, H - 100); }
      G.units.push({ ...us[0], id: G.units.length, type: 'gen', name: CORPS[s][c].chief, men: 40, max: 40, q: 2, bt: '', bi: null, px: 0, py: 0, fx: null, wp: null, ch: null, x, y, at, hx: x, hy: y, st: at > START ? 'off' : 'idle', g: null, ai: G.units.length % 5 });
    }
    for (const v of VILLAGES) if (v.vp) G.vps.push({ id: v.id, owner: v.owner, first: v.owner, prog: 0 });
    for (const s of ['F', 'P']) for (const c in CORPS[s]) if (CORPS[s][c].lock) G.lock[c] = CORPS[s][c].lock - (G.init && !G.level ? 150 : 0); // en facile, les corps retenus sont libérés deux heures et demie plus tôt
    return G;
  }
  // générateur aléatoire à graine, gardé dans l'état
  function rnd(G) { G.seed = (G.seed * 1664525 + 1013904223) >>> 0; return G.seed / 4294967296; }
  function log(G, txt, kind, u) { G.log.push({ t: G.t | 0, txt, kind, x: u ? u.x : null, y: u ? u.y : null }); if (G.log.length > 260) G.log.shift(); if (G.ev) G.ev.push({ k: 'log' }); }
  const act = u => u.st !== 'off' && u.st !== 'gone';
  const PL = /^(Mit|Dra|Cui|Zou|Piè|Mob|Fra|Chasseurs|Hussards|Chemises|Batteries)/, pl = (u, a, b) => PL.test(u.name) ? b : a;
  function label(u) {
    const n = u.name;
    if (PL.test(n)) return 'les ' + n[0].toLowerCase() + n.slice(1);
    if (/^Art/.test(n)) return "l'a" + n.slice(1);
    if (/^(Légion |Landwehr)/.test(n)) return 'la ' + n[0].toLowerCase() + n.slice(1);
    if (/^Div\. /.test(n)) return 'la division ' + n.slice(5);
    if (/^\d/.test(n)) return (/ligne|tirailleurs|hussards/.test(n) ? 'le ' : 'la ') + n;
    return u.type === 'art' ? "l'artillerie " + n : 'la brigade ' + n;
  }
  const of = u => ('de ' + label(u)).replace(/^de les /, 'des ').replace(/^de le /, 'du ');
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const locked = (G, u) => G.lock[u.corps] && G.t < G.lock[u.corps] && u.side === 'F';
  // Une estafette part du général : près de lui l'ordre est immédiat, loin de lui il faut attendre.
  function delayOf(G, u) {
    if (u.type === 'gen') return .5; const c = chief(G, u), d = c ? dist(c, u) : 6000, k = CORPS[u.side][u.corps].delay * fx(u, 'del');
    return d < AURA ? 1 : Math.min(u.side === 'F' ? 16 : 5, 1 + (d - AURA) / 1000 * k);
  }

  // Front d'une unité déployée en ligne, en mètres ; il se resserre avec les pertes.
  // ---------- Formations ----------
  // Chaque formation change le front (w), la vitesse (s), le feu (p), les pertes subies (c) et le corps à corps (m).
  const FORMES = {
    ligne: { n: 'Ligne', ty: 'inf cav art mit', w: 1, s: 1, p: 1, c: 1, m: 1 },
    col: { n: 'Colonne', ty: 'inf cav', w: .38, s: 1.35, p: .4, c: 1.3, m: 1.12 },
    disp: { n: 'Dispersé', ty: 'inf cav art mit', w: 1.3, s: 1.05, p: .92, c: .76, m: .72 },
    carre: { n: 'Carré', ty: 'inf', w: .5, s: .3, p: .55, c: 1.3, m: 1 }
  };
  const forme = u => u.fo && FORMES[u.fo] || FORMES.ligne, peutForme = (u, k) => !!FORMES[k] && u.sk == null && FORMES[k].ty.split(' ').includes(u.type);
  // retranchement : tr compte les minutes de travail, la tranchée protège de face et se perd dès qu'on bouge
  const TRAVAIL = 20, creuse = u => u.type !== 'cav' && u.type !== 'gen', abrite = u => u.tr >= TRAVAIL;
  const width = u => width0(u) * forme(u).w;
  const width0 = u => u.type === 'gen' ? 60 : u.type === 'inf' ? (u.sk != null ? 130 + u.men * .5 : u.bt ? 60 + u.men * .16 : 180 + u.men * .125) : u.type === 'cav' ? (u.bt ? 50 : 160) + u.men * .24 : u.type === 'mit' ? (u.bt ? 130 : 260) : (u.bt ? 60 : 220) + u.men * .28;
  const ends = u => { const w = width(u) * .42, px = -Math.sin(u.dir) * w, py = Math.cos(u.dir) * w; return [[u.x, u.y], [u.x + px, u.y + py], [u.x - px, u.y - py]]; };
  // distance entre deux lignes (centre et ailes)
  function gap(a, b) { let m = 1e18; const A = ends(a), B = ends(b); for (const p of A) for (const q of B) { const x = p[0] - q[0], y = p[1] - q[1], d = x * x + y * y; if (d < m) m = d; } return Math.sqrt(m); }
  const ARC = .95; // demi-arc de tir
  const chief = (G, u) => G.units.find(c => c.type === 'gen' && c.side === u.side && c.corps === u.corps && act(c));
  const led = (G, u) => { const c = chief(G, u); return !!c && dist(c, u) < AURA; };
  const AURA = 1300;
  // ---------- Ordres ----------
  // o = {k:'move',path:[[x,y]..]} | {k:'attack',id} | {k:'charge',id} | {k:'halt'} | {k:'back'}
  // initiative : les troupes du joueur restées sans ordre suivent leur plan, comme celles de l'ordinateur
  let parIA = false;
  const seul = (G, u) => !!G.init && u.side === G.player && (!u.main || u.main < 1e8 && G.t - u.main > 60 && !u.order && !u.pend && u.tgt < 0 && !(u.near < 1500)), mienne = (G, u) => u.side === G.player && !G.auto && !seul(G, u);
  function issue(G, u, o) {
    if (!act(u) || u.st === 'rout') return false;
    if (locked(G, u)) return false;
    if (!parIA && u.side === G.player) u.main = o.k === 'halt' ? 1e9 : G.t;
    if (o.k === 'form') { if (!peutForme(u, o.f) || u.st === 'melee') return false; if ((u.fn || u.fo || 'ligne') !== o.f) { u.fn = o.f; u.ft = G.t + 4; } return true; }
    if (o.k === 'dig') { if (!creuse(u) || u.st === 'melee') return false; u.order = u.pend = null; u.st = 'idle'; u.run = false; if (!u.tr) u.tr = .01; u.main = 1e9; return true; }
    if (o.k === 'run') { u.run = !u.run; return true; }
    if (o.k === 'face') { u.tr = 0; u.order = null; u.pend = null; u.want = o.a != null ? o.a : Math.atan2(o.y - u.y, o.x - u.x); u.keep = G.t + 40; u.piv = 1; return true; }
    if (o.k === 'halt') { u.order = null; u.pend = null; if (u.st !== 'melee') u.st = 'idle'; return true; }
    if (o.k === 'back') {
      const e = nearest(G, u, x => x.vis || x.near < 1500), a = e ? Math.atan2(u.y - e.y, u.x - e.x) : Math.atan2(SC.home[u.side][1] - u.y, SC.home[u.side][0] - u.x);
      u.pend = null; u.order = { k: 'move', back: 1, path: [[clamp(u.x + Math.cos(a) * 900, 100, W - 100), clamp(u.y + Math.sin(a) * 900, 100, H - 100)]] };
      return true;
    }
    if (o.k === 'charge' && noCharge(G, u)) return false;
    if (o.k === 'charge' && u.fo === 'carre') { u.fo = u.fn = null; u.ft = 0; }
    const d = o.k === 'charge' ? Math.min(2, delayOf(G, u)) : delayOf(G, u); // le clairon porte plus vite qu'une estafette
    // les ordres prussiens partent tout de suite ; côté français, une estafette doit d'abord arriver
    u.pend = { o, at: G.t + d, from: G.t };
    return true;
  }
  // ---------- Charge ----------
  // L'infanterie s'élance à la baïonnette sur les 600 derniers mètres, la cavalerie prend le galop à 1 500 m.
  const REACH = { inf: 900, cav: 2300 }, SPRINT = { inf: 600, cav: 1500 };
  // Raison pour laquelle une unité ne peut pas charger, ou '' si elle le peut.
  function noCharge(G, u) {
    if (u.type !== 'inf' && u.type !== 'cav') return 'type'; if (u.st === 'rout') return 'rout'; if (u.st === 'melee') return 'melee'; if (locked(G, u)) return 'lock';
    if (u.wind < 40) return 'wind'; if (u.morale < 35) return 'moral'; return '';
  }
  // Meilleure cible à portée de charge : proche, isolée, ébranlée, prise de flanc, ou des canons.
  function prey(G, u) {
    let b = null, bs = 0; const R = REACH[u.type]; if (!R) return null;
    for (const e of G.units) {
      if (e.side === u.side || !act(e) || e.type === 'gen' || e.st === 'rout' || !(e.seen > G.t - 6)) continue;
      const d = gap(u, e); if (d > R) continue;
      const s = (1.3 - d / R) * (e.type === 'art' || e.type === 'mit' ? 1.5 : 1) * (1.6 - e.morale / 100) * (flankOf(u, e) ? 1.4 : 1) * (Math.abs(ang(Math.atan2(e.y - u.y, e.x - u.x) - u.dir)) > 1.6 ? .5 : 1);
      if (s > bs) { bs = s; b = e; }
    }
    return b;
  }
  const flankOf = (u, e) => e.sk == null && e.fo !== 'carre' && Math.abs(ang(Math.atan2(u.y - e.y, u.x - e.x) - e.dir)) > 1.05;
  // Le choc, une seule fois par charge : l'élan ébranle l'adversaire, sauf la cavalerie lancée de face sur une infanterie solide.
  function shock(G, u, e) {
    u.order.hit = 1; u.imp = G.t; const fl = flankOf(u, e), w = u.wind / 100, ratio = clamp(u.men * (u.type === 'cav' ? 2.6 : 1) / Math.max(200, e.men), .4, 1.6);
    const wall = u.type === 'cav' && e.type === 'inf' && !fl && e.morale > (e.fo === 'carre' ? 25 : 55) && e.sk == null;
    e.morale = Math.max(0, e.morale - (wall ? 4 : 20) * ratio * (.35 + .65 * w) * (fl ? 1.7 : 1) * (cover(e) < .7 ? .6 : 1) / e.q); if (wall) u.morale = Math.max(0, u.morale - 12); if (fl) e.shk = G.t;
    if (G.ev && (u.vis || e.vis)) G.ev.push({ k: 'choc', x: (u.x + e.x) / 2, y: (u.y + e.y) / 2, u: u.id });
    if ((u.side === G.player || e.side === G.player || G.auto) && dit(G, u, 'a', 15)) log(G, wall ? 'La charge se brise sur ' + label(e) : cap(label(u)) + pl(u, ' aborde ', ' abordent ') + label(e) + (fl ? ' de flanc' : ''), u.side, u);
    hurt(G, e, 0, u); if (wall) hurt(G, u, 0, e);
  }
  function nearest(G, u, f) { let b = null, m = 1e9; for (const e of G.units) if (e.side !== u.side && e.type !== 'gen' && act(e) && e.st !== 'rout' && f(e)) { const d = dist(u, e); if (d < m) { m = d; b = e; } } return b; }

  // Place un groupe en ligne face à la direction d'arrivée : infanterie devant, canons puis cavalerie derrière.
  function lineup(us, tx, ty, a) {
    const rows = [us.filter(u => u.sk), us.filter(u => u.type === 'inf' && !u.sk), us.filter(u => u.type === 'art' || u.type === 'mit'), us.filter(u => u.type === 'cav'), us.filter(u => u.type === 'gen')].filter(r => r.length);
    const out = {}, px = -Math.sin(a), py = Math.cos(a); let back = 0;
    for (const row of rows) { // chaque brigade reste groupée ; quatre brigades de front au plus
      const R = new Map(); for (const u of row) { const k = u.type === 'gen' ? u.id : u.name + (u.sk != null); R.has(k) ? R.get(k).push(u) : R.set(k, [u]); }
      let B = [...R.values()].map(l => { l.sort((p, q) => (p.x * px + p.y * py) - (q.x * px + q.y * py)); const w = Math.max(...l.map(width)), P = bloc(l.length, l[0].sk != null ? '' : l[0].type, w); return { l, P, w: (Math.max(...P.map(p => p[0])) + w / 2) * 2, m: l.reduce((s, u) => s + u.x * px + u.y * py, 0) / l.length, d: Math.max(...P.map(p => p[1])) }; });
      B.sort((p, q) => p.m - q.m);
      while (B.length) {
        const part = B.slice(0, 4); B = B.slice(4); let c = -part.reduce((s, b) => s + b.w + 70, 0) / 2;
        for (const b of part) { const o = c + (b.w + 70) / 2; c += b.w + 70; if (b.P.length > 2 && b.d) { const n = Math.ceil(b.l.length / 2), V = b.l.slice().sort((p, q) => (q.x * Math.cos(a) + q.y * Math.sin(a)) - (p.x * Math.cos(a) + p.y * Math.sin(a))), f = V.slice(0, n), z = V.slice(n), s = (p, q) => (p.x * px + p.y * py) - (q.x * px + q.y * py); b.l = [...f.sort(s), ...z.sort(s)]; }
          b.l.forEach((u, i) => { const L = o + b.P[i][0], K = back + b.P[i][1]; out[u.id] = [clamp(tx + px * L - Math.cos(a) * K, 80, W - 80), clamp(ty + py * L - Math.sin(a) * K, 80, H - 80)]; }); }
        back += 450 + Math.max(...part.map(b => b.d));
      }
    }
    return out;
  }

  const canSk = u => u.type === 'inf' && u.sk == null && u.men >= (u.bt ? 420 : 1500);
  function detach(G, u) {
    if (!canSk(u) || u.st === 'rout' || locked(G, u)) return null;
    const n = Math.round(u.men * (u.bt ? .35 : .16)); u.men -= n; u.max -= n;
    const k = { ...u, id: G.units.length, men: n, max: n, sk: u.id, fo: null, fn: null, ft: 0, tr: 0, bt: '', kills: 0, order: null, pend: null, st: 'idle', tgt: -1, still: 0, x: clamp(u.x + Math.cos(u.dir) * 380, 60, W - 60), y: clamp(u.y + Math.sin(u.dir) * 380, 60, H - 60), g: null, ai: G.units.length % 5 };
    G.units.push(k); return k;
  }
  function rejoin(G, k) { const u = k.sk != null && G.units[k.sk]; if (!u || !act(u) || dist(u, k) > 1100) return false; u.men += k.men; u.max += k.max; k.men = 0; k.st = 'gone'; k.merged = 1; return true; }

  // ---------- Combat ----------
  const LETHAL = .37;
  const elan = (u, k) => u.el && u.el.k === k; // fait d'armes en cours
  // Terrain : part des pertes subies en village, en bois et en plaine. La plaine ne pénalise plus une troupe dans une tranchée.
  const ABRI = { inf: { 2: .42, 1: .5 }, art: { 2: .72, 1: .78 }, sk: { 2: .32, 1: .3 } }, PLAINE = 1.15;
  const terrain = u => { const t = terr(u.x, u.y); if (t === 1 || t === 2) return ABRI[u.sk != null ? 'sk' : u.type === 'inf' ? 'inf' : 'art'][t]; return (t || abrite(u) || work(u.x, u.y) && !u.moving ? 1 : PLAINE) * (u.sk != null ? .5 : 1); };
  function cover(u) {
    if (u.sk != null) return terrain(u) * fx(u, 'cv');
    let c = terrain(u);
    const dig = clamp((u.still * fx(u, 'dig') - 10) / 40, 0, 1);
    if (u.type === 'inf') c *= 1 - dig * (u.side === 'F' ? .3 : .15);
    const w = work(u.x, u.y); if (w && !u.moving) c = Math.min(c, u.type === 'inf' ? (w === 2 ? .56 : .62) : .85); // mur crénelé ou tranchée
    if (abrite(u)) c = Math.min(c * .75, u.type === 'inf' ? .56 : .68);
    c *= forme(u).c;
    if (elan(u, 'tenir')) c *= .78;
    return c * fx(u, 'cv');
  }
  function firepower(G, u, e, d) {
    const R = range(u); if (!R || d > R) return 0;
    const m = (.45 + .55 * u.morale / 100) * (.6 + .4 * u.wind / 100);
    let p;
    if (u.type === 'inf') p = u.men * (u.side === 'F' ? .0056 * Math.pow(1 - d / R, 1.25) + .0003 : .0066 * Math.pow(1 - d / R, .8) + .0002);
    else if (u.type === 'cav') p = u.men * .0042 * Math.pow(1 - d / R, .9); // carabines, à pied ou à l'arrêt
    else if (u.type === 'mit') p = u.men / 25 * 2.1 * (d < 350 ? .8 : 1 - Math.pow(d / R, 2) * .8);
    // obus percutants Krupp : réguliers ; fusées fusantes françaises : bien moins fiables
    else p = u.men / 25 * (u.side === 'P' ? .74 * (1 - .5 * d / R) : .52 * (1 - .65 * d / R));
    if (e.type === 'art' || e.type === 'mit') p *= u.type === 'inf' || u.type === 'cav' ? .32 : .28;
    if (e.type === 'cav') p *= 1.15;
    if (u.type !== 'inf' && u.type !== 'cav' && terr(e.x, e.y) === 2) p *= 1.25;
    p *= LETHAL * fx(u, 'p') * (1 + .09 * (u.arm || 0)) * (SC.fire ? SC.fire[u.side] : 1) * cover(e) * m * (1 + clamp((height(u.x, u.y) - height(e.x, e.y)) / 150, -.12, .15));
    p *= forme(u).p * (u.ft ? .6 : 1) * (u.tr && !abrite(u) ? .5 : 1);
    if (elan(u, 'feu')) p *= 1.3;
    if (u.moving) p *= u.type === 'inf' ? .35 : 0;
    if (u.side !== G.player && (!G.auto || G.essai)) p *= NIV.p[G.level];
    return p;
  }
  function hurt(G, e, n, by, k) {
    if (e.type === 'gen') return;
    n = Math.min(n, e.men); e.men -= n; if (by) by.kills = (by.kills || 0) + n; e.hit = G.t;
    e.morale = clamp(e.morale - 100 * n / e.max * (k || 1.75) / e.q / fx(e, 'mo') * (e.el && e.el.k !== 'feu' ? .6 : 1), 0, 100);
    if (e.men < e.max * .28) { e.st = 'gone'; e.order = e.pend = null; const S = soeurs(G, e); if (e.sk == null && S.filter(q => q.st === 'gone').length >= S.length * .6 && dit(G, e, 'g', 1e4)) log(G, cap(label(e)) + pl(e, ' est hors de combat', ' sont hors de combat'), e.side, e); return; }
    if (e.morale < 14 && e.st !== 'rout') { e.st = 'rout'; e.order = e.pend = null; e.routT = G.t; const S = soeurs(G, e); if (e.sk == null && S.filter(q => q.st === 'rout' || q.st === 'gone').length >= S.length / 2 && dit(G, e, 'r', 45)) log(G, cap(label(e)) + pl(e, ' lâche pied', ' lâchent pied'), e.side, e); }
  }
  function volley(G, u) {
    const R = range(u);
    if (!R || u.st === 'rout' || u.type === 'gen' || u.st === 'melee' || (u.order && u.order.k === 'charge')) { u.tgt = -1; return; }
    let best = null, bs = 0, bd = 0, near = null, nd = 1e9;
    for (const e of G.units) {
      if (e.side === u.side || !act(e) || e.type === 'gen' || !(e.seen > G.t - 6)) continue;
      if (dist(u, e) > R + (width(u) + width(e)) * .43) continue; const d = gap(u, e); if (d > R) continue;
      const off = Math.abs(ang(Math.atan2(e.y - u.y, e.x - u.x) - u.dir));
      if (off > ARC && d > 200) { if (d < nd) { nd = d; near = e; } continue; }
      let s = firepower(G, u, e, d); if (e.st === 'rout') s *= .3;
      if (e.type === 'art' && u.type === 'art') s *= 2.2;
      if (u.order && u.order.id === e.id) s *= 4;
      if (e.order && e.order.k === 'charge' && d < 900) s *= 3;
      if (s > bs && los(u, e)) { bs = s; best = e; bd = d; }
    }
    // personne dans l'arc de tir : la ligne pivote, lentement, vers la menace
    if (!best) { u.tgt = -1; if (near && !u.moving && !(u.keep > G.t)) u.want = Math.atan2(near.y - u.y, near.x - u.x); return; }
    u.tgt = best.id; u.fireT = G.t;
    const p = firepower(G, u, best, bd) * (.7 + .6 * rnd(G));
    const a = Math.atan2(u.y - best.y, u.x - best.x), fa = Math.abs(ang(a - best.dir)), flank = fa > 1.05 && bd < 1500 && best.sk == null && best.fo !== 'carre' ? (fa > 2.1 ? 2 : 1) : 0;
    if (flank) best.flk = G.t; u.wind = Math.max(0, u.wind - .1);
    if (!u.moving && u.st !== 'melee' && !(u.keep > G.t) && Math.abs(ang(a + Math.PI - u.dir)) > .3) u.want = a + Math.PI;
    if (G.ev && (u.vis || best.vis)) G.ev.push({ k: 'fire', u: u.id, e: best.id, p });
    hurt(G, best, p * [1, 1.3, 1.45][flank], u, [1.75, 3.4, 4.4][flank]);
  }
  const ang = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

  function melee(G, a, b, dt) {
    for (const [u, e] of [[a, b], [b, a]]) if (u.order && u.order.k === 'charge' && !u.order.hit) { shock(G, u, e); if (a.st === 'rout' || b.st === 'rout') return; }
    const pow = (u, e) => {
      const ch = u.imp > G.t - 12; let p = u.type === 'inf' ? u.men * (ch ? 1.1 + .5 * u.wind / 100 : 1) : u.type === 'cav' ? u.men * 2.4 * (.35 + .65 * u.wind / 100) : u.men * .35;
      if (u.type === 'cav') {
        if (ch) p *= 1.7;
        if (e.type === 'art' || e.type === 'mit') p *= 2.2;
        if (e.type === 'inf') { const f = Math.abs(ang(Math.atan2(u.y - e.y, u.x - e.x) - e.dir)) > 1.6; p *= e.fo === 'carre' && e.morale > 25 ? .3 : e.morale > 45 && !f ? .5 : 1.7; }
      }
      if (u.fo === 'carre' && e.type === 'cav') p *= 1.6;
      if (e.type === 'inf' || e.fx) p *= .5 + .5 * cover(e); if (elan(u, 'elan') || elan(u, 'charge')) p *= 1.45;
      return p * forme(u).m * fx(u, 'ml') * (.4 + .6 * u.morale / 100) * u.q * (u.shk > G.t - 21 ? .5 : 1); // abordé de flanc, on se bat en désordre
    };
    const pa = pow(a, b), pb = pow(b, a);
    hurt(G, b, pa * .0065 * dt * (.7 + .6 * rnd(G)), a, b.shk > G.t - 21 ? 5 : 2.6);
    hurt(G, a, pb * .0065 * dt * (.7 + .6 * rnd(G)), b, a.shk > G.t - 21 ? 5 : 2.6);
    for (const [u, e] of [[a, b], [b, a]]) if (act(u) && u.st !== 'rout') { u.st = act(e) && e.st !== 'rout' ? 'melee' : 'idle'; u.want = Math.atan2(e.y - u.y, e.x - u.x); if (u.type === 'cav') u.wind = Math.max(0, u.wind - 5 * dt); }
    // vingt minutes sans décision : la charge est repoussée
    for (const u of [a, b]) if (u.st === 'melee' && u.order && u.order.k === 'charge' && u.order.hit && G.t - u.imp > 20) { u.st = 'idle'; u.imp = -99; issue(G, u, { k: 'back' }); if ((u.side === G.player || u.vis) && dit(G, u, 'b', 15)) log(G, 'La charge ' + of(u) + ' est repoussée', u.side, u); }
    if (G.ev && rnd(G) < .12) G.ev.push({ k: 'melee', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  }

  // ---------- Pas de simulation ----------
  function step(G, dt) {
    if (G.over) return;
    const t0 = G.t; G.t += dt;
    const minute = (G.t | 0) !== (t0 | 0), U = G.units;
    for (const u of U) {
      if (u.st === 'off') {
        if (G.t >= u.at) {
          u.st = 'idle';
          if (!G.used['arr' + u.corps + (u.at / 90 | 0)]) { G.used['arr' + u.corps + (u.at / 90 | 0)] = 1; if (u.side === G.player || G.auto) log(G, 'Renforts : ' + CORPS[u.side][u.corps].name + ' (' + CORPS[u.side][u.corps].chief + ')', 'info', u); }
          // les renforts dégagent le bord de carte tout seuls
          const a = u.x < 400 ? [1500, 0] : u.x > W - 400 ? [-1500, 0] : u.y > 9000 ? [0, -1500] : [0, 1500];
          u.order = { k: 'move', path: [[u.x + a[0], u.y + a[1]]] };
        }
        continue;
      }
      if (u.st === 'gone') continue;
      if (u.pend && G.t >= u.pend.at) { u.order = u.pend.o; u.pend = null; if (u.st === 'idle') u.st = 'idle'; if (u.order.k === 'charge' && (u.vis || u.side === G.player) && dit(G, u, 'c', 15)) log(G, cap(label(u)) + (u.type === 'cav' ? pl(u, ' charge !', ' chargent !') : pl(u, ' charge à la baïonnette !', ' chargent à la baïonnette !')), u.side, u); }
      if (u.ft && G.t >= u.ft) { u.fo = u.fn === 'ligne' ? null : u.fn; u.fn = null; u.ft = 0; if (u.st === 'rout') u.fo = null; }
      moveUnit(G, u, dt); if (u.moving || u.st === 'rout') u.tr = 0;
      if (u.want != null && !u.moving) { const w = (u.type === 'cav' || u.type === 'gen' || u.sk != null ? .35 : u.piv ? .32 : u.type === 'inf' ? .13 : .1) * dt; // un pivot ordonné va plus vite qu'une ligne surprise
        if (u.piv && Math.abs(ang(u.want - u.dir)) < .02) u.piv = 0; u.dir = ang(u.dir + clamp(ang(u.want - u.dir), -w, w)); }
    }
    // contacts et écartement
    for (let i = 0; i < U.length; i++) {
      const a = U[i]; if (!act(a)) continue;
      for (let j = i + 1; j < U.length; j++) {
        const b = U[j]; if (!act(b)) continue;
        const dx = b.x - a.x, dy = b.y - a.y; if (dx > 900 || dx < -900 || dy > 900 || dy < -900) continue;
        if (a.type === 'gen' || b.type === 'gen') continue;
        const d = Math.sqrt(dx * dx + dy * dy) || 1; if (a.side !== b.side && d > 260 + (width(a) + width(b)) * .43) continue;
        const gp = a.side !== b.side ? gap(a, b) : 0, need = a.side === b.side ? (width(a) + width(b)) * .3 * Math.abs(Math.sin(Math.atan2(dy, dx) - a.dir)) + 110 : 0;
        if (a.side !== b.side) { if ((gp < 150 || gp < 240 && a.st === 'melee' && b.st === 'melee') && a.st !== 'rout' && b.st !== 'rout') melee(G, a, b, dt); else if (gp < 150) hurt(G, a.st === 'rout' ? a : b, 6 * dt, null, .5); }
        else if (d < need && !a.moving && !b.moving && a.st !== 'rout' && b.st !== 'rout') { const f = Math.min(.2, (need - d) / d * .05) * dt; a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f; }
      }
    }
    if (minute) {
      spot(G); story(G);
      for (const u of U) if (act(u)) {
        if (u.st === 'melee' && !U.some(e => e.side !== u.side && act(e) && e.st !== 'rout' && e.type !== 'gen' && gap(u, e) < 240)) u.st = 'idle';
        volley(G, u);
        if (u.st === 'rout') u.fo = null;
        if (u.tr) { u.keep = G.t + 2; if (u.st !== 'melee' && !abrite(u)) { u.tr = Math.min(TRAVAIL, u.tr + Math.max(1, fx(u, 'dig')) * (work(u.x, u.y) ? 2 : 1)); u.wind = Math.max(0, u.wind - .8); if (abrite(u) && u.side === G.player && dit(G, u, 't', 30)) log(G, cap(label(u)) + pl(u, ' est retranchée', ' sont retranchées').replace(/ée(s?)$/, (m, s) => /^la /.test(label(u)) ? m : 'é' + s), 'info', u); } }
        const quiet = G.t - u.hit;
        const top = 100 - 45 * (1 - u.men / u.max);
        if (u.st === 'rout') { if (quiet > 8 && u.near > 1300) u.morale += 1.1 * u.q * fx(u, 'rl'); if (u.morale > 42) { u.st = 'idle'; u.order = null; if (u.side === G.player && u.sk == null && dit(G, u, 'l', 45)) log(G, cap(label(u)) + pl(u, ' se rallie', ' se rallient'), 'info', u); } }
        else if (quiet > 3) u.morale += .45 * u.q * fx(u, 'rl'); else u.morale += .12 * u.q * fx(u, 'rl');
        u.morale = Math.min(top, u.morale);
        const g = led(G, u);
        if (!u.moving) { u.still++; if (u.st !== 'melee') u.wind = Math.min(100, u.wind + (u.type === 'cav' ? 1.3 : .55) * (g ? 1.6 : 1)); }
        else { u.still = 0; u.wind = Math.max(0, u.wind - (u.type === 'cav' ? .15 : u.run ? 1.7 : .22) * fx(u, 'wd')); if (u.wind < 12) u.run = false; }
        if (g && u.st !== 'rout') u.morale = Math.min(top, u.morale + .3);
      }
      capture(G);
      for (const c in G.lock) if (G.t >= G.lock[c]) { delete G.lock[c]; if (G.player === 'F' && !G.auto) log(G, SC.chef + ' libère ' + (c === 'G' ? 'la Garde impériale' : 'le ' + CORPS.F[c].name), 'info', U.find(u => u.corps === c && act(u))); }
      parIA = true; try { ai(G); } finally { parIA = false; }
      if (G.t >= END) finish(G);
    }
  }

  function moveUnit(G, u, dt) {
    u.moving = false;
    if (u.st === 'melee' ) { if (u.order && u.order.k === 'move' && u.order.back) u.st = 'idle'; else return; }
    let tx, ty, sp = SPEED[u.type] * fx(u, 'sp') * (u.st === 'rout' ? 1 : forme(u).s * (u.ft ? .5 : 1)); if (u.type === 'inf') sp *= (u.run ? 1.75 : 1) * (u.sk != null ? 1.35 : 1) * (.7 + .3 * u.wind / 100);
    if (u.st === 'rout') {
      const e = nearest(G, u, () => true), [hx, hy] = SC.home[u.side];
      if (u.near > 2600) return;
      let ax = hx - u.x, ay = hy - u.y; const n = Math.hypot(ax, ay) || 1; ax /= n; ay /= n;
      if (e) { const d = dist(u, e) || 1; ax += (u.x - e.x) / d * 1.2; ay += (u.y - e.y) / d * 1.2; }
      tx = u.x + ax * 500; ty = u.y + ay * 500; sp *= 1.35;
      if (tx < 0 || ty < 0 || tx > W || ty > H) { tx = clamp(tx, 60, W - 60); ty = clamp(ty, 60, H - 60); }
    } else if (!u.order) return;
    else if (u.order.k === 'move') {
      const p = u.order.path[0]; if (!p) { u.order = null; return; }
      tx = p[0]; ty = p[1];
      if (Math.hypot(tx - u.x, ty - u.y) < 25) { u.order.path.shift(); if (!u.order.path.length) { if (u.order.face != null) { u.want = u.order.face; u.keep = G.t + 40; u.piv = 1; } u.order = null; } return; }
    } else {
      const e = G.units[u.order.id];
      if (!act(e) || (e.st === 'rout' && u.order.k === 'charge' && u.wind < 40)) { u.order = null; return; }
      const known = e.seen > G.t - 6; if (known) u.order.last = [e.x, e.y];
      if (!u.order.last) u.order.last = [e.x, e.y];
      [tx, ty] = u.order.last;
      const d = Math.hypot(tx - u.x, ty - u.y);
      if (u.order.k === 'attack') {
        const pref = u.type === 'inf' ? (u.side === 'F' ? 800 : 380) * fx(u, 'r') : u.type === 'cav' ? (u.fx && u.fx.rb ? u.fx.rb * .75 : 900) : (u.type === 'mit' ? 1100 : u.side === 'P' ? 2300 : 1900) * fx(u, 'r');
        if (d < pref && known && los(u, e)) { u.want = Math.atan2(ty - u.y, tx - u.x); return; }
        if (d < 60) { u.order = null; return; }
      } else {
        if (e.st === 'gone' || (e.st === 'rout' && d > 900)) { u.order = null; return; }
        if (d < 60) { if (!known) u.order = null; return; }
        if (u.morale < 28 && !u.order.hit) { u.order = null; if (dit(G, u, 'b', 15)) log(G, 'La charge ' + of(u) + ' se brise sous le feu', u.side, u); return; }
        if (d < SPRINT[u.type] && u.wind > 5) { sp *= 1.9; u.wind -= (u.type === 'cav' ? 3.2 : 5) * fx(u, 'wd') * dt; } else if (u.type === 'inf') sp *= 1.25;
      }
    }
    if (elan(u, 'elan')) sp *= 1.25;
    const t = terr(u.x, u.y), k = idx(u.x, u.y);
    if (t === 1) sp *= u.type === 'inf' ? .6 : .35;
    else if (t === 3) sp *= u.type === 'inf' ? .3 : .2;
    else if (RD[k]) sp *= 1.25;
    const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy) || 1;
    const sl = Math.abs(height(u.x + dx / d * 150, u.y + dy / d * 150) - HG[k]) / 150; sp *= clamp(1.05 - sl * 1.6, .5, 1);
    if (!(u.order && u.order.back)) sp *= .35 + .65 * Math.max(0, Math.cos(Math.atan2(dy, dx) - u.dir)); // on ralentit pour changer de front
    const m = Math.min(d, sp * dt);
    u.x = clamp(u.x + dx / d * m, 40, W - 40); u.y = clamp(u.y + dy / d * m, 40, H - 40);
    u.moving = true; u.want = null; u.piv = 0;
    const a = Math.atan2(dy, dx) + (u.order && u.order.back ? Math.PI : 0);
    const tw = (u.type === 'inf' && u.sk == null ? .22 : .5) * dt; u.dir = ang(u.dir + clamp(ang(a - u.dir), -tw, tw));
  }

  function spot(G) {
    for (const u of G.units) u.near = 1e9;
    for (const a of G.units) if (act(a) && a.side === 'F') for (const b of G.units) if (act(b) && b.side === 'P') {
      const d = dist(a, b); if (b.type !== 'gen' && d < a.near) a.near = d; if (a.type !== 'gen' && d < b.near) b.near = d;
      if (d > (SC.mist > G.t ? 1300 : 4000)) continue; // brouillard du matin
      const la = d < 4000 && (a.seen !== G.t || b.seen !== G.t) && los(a, b); if (!la) continue;
      const hid = u => (terr(u.x, u.y) % 3 ? .4 : 1) * (u.sk != null || u.type === 'gen' ? .6 : 1), loud = u => G.t - u.fireT < 5 ? 1.5 : 1;
      if (d < 2700 * hid(a) * loud(a) || d < 600) a.seen = G.t;
      if (d < 2700 * hid(b) * loud(b) || d < 600) b.seen = G.t;
    }
    for (const u of G.units) u.vis = act(u) && (G.auto || u.side === G.player || u.seen > G.t - 6);
  }

  // ---------- Récit : phases historiques et faits d'armes ----------
  function story(G) {
    for (const p of SC.ph || []) if ((G.t | 0) === p.t) { log(G, p.n + ' (récit historique). ' + p.x, 'phase'); if (G.ev) G.ev.push({ k: 'phase', p }); }
    for (const u of G.units) if (u.el && G.t > u.el.to) u.el = null;
    for (const f of SC.fa || []) if (f.s !== G.player || G.auto) { if (!feats(G, f.s).includes(f)) continue; const us = team(G, f), ok = f.type === 'charge' ? us.some(u => u.near < 2300) : f.type === 'feu' ? us.some(u => u.tgt >= 0) : us.some(u => u.near < 1500); if (ok) feat(G, f.k); }
  }
  const team = (G, f) => G.units.filter(u => u.side === f.s && u.type !== 'gen' && u.sk == null && f.u.includes(u.name) && act(u) && u.st !== 'rout' && !locked(G, u));
  const feats = (G, s) => (SC.fa || []).filter(f => f.s === s && G.t >= f.t && G.t < f.t2 && !(G.fa && G.fa[f.k]) && team(G, f).length);
  function feat(G, k) {
    const f = (SC.fa || []).find(q => q.k === k); if (!f || !feats(G, f.s).includes(f)) return false; const us = team(G, f); (G.fa || (G.fa = {}))[k] = G.t | 0;
    for (const u of us) {
      u.el = { k: f.type, to: G.t + (f.type === 'charge' ? 30 : 50) }; u.morale = Math.min(100, u.morale + 25); if (f.type !== 'feu') u.wind = 100;
      if (f.type === 'charge') { let b = null, m = 1e9; for (const e of G.units) if (e.side !== u.side && act(e) && e.type !== 'gen' && e.st !== 'rout' && e.seen > G.t - 8) { const d = dist(u, e) * (e.type === 'art' || e.type === 'mit' ? .6 : 1); if (d < m) { m = d; b = e; } } if (b && m < 3200) { u.pend = null; u.order = { k: 'charge', id: b.id }; u.cd = G.t + 60; } }
    }
    log(G, 'Fait d’armes : ' + f.n, f.s, us[0]); if (G.ev) G.ev.push({ k: 'feat', f, x: us[0].x, y: us[0].y }); return true;
  }

  function capture(G) {
    for (const v of G.vps) {
      const p = VILLAGES.find(q => q.id === v.id), n = { F: 0, P: 0 };
      for (const u of G.units) if (act(u) && u.st !== 'rout' && u.type !== 'art' && u.type !== 'mit' && u.type !== 'gen' && Math.min(...ends(u).map(q => Math.hypot(q[0] - p.x, q[1] - p.y))) < 480) n[u.side] += u.type === 'cav' ? u.men * .5 : u.men;
      const o = foe(v.owner);
      if (n[o] > 0 && n[o] > n[v.owner] * 3) { if (++v.prog >= 8) { v.owner = o; v.prog = 0; log(G, p.name + (o === 'F' ? ' passe aux Français' : ' passe aux Prussiens'), o, p); } }
      else v.prog = Math.max(0, v.prog - 1);
    }
    const has = (s, ks) => ks && ks.every(id => G.vps.find(v => v.id === id).owner === s);
    for (const s of ['F', 'P']) {
      const w = SC.sudden[s]; G.hold[s] = w && has(s, w.keys) ? G.hold[s] + 1 : 0;
      if (G.hold[s] === 1) log(G, w.say || (s === 'F' ? 'Les Français tiennent leurs objectifs' : 'Les Prussiens tiennent leurs objectifs') + ' ! Il faut les garder une heure', s, VILLAGES.find(v => v.id === w.keys[0]));
      if (w && G.hold[s] >= 60) return finish(G);
    }
    // une armée qui n'a plus assez de troupes en ligne quitte le champ de bataille
    if ((G.t | 0) % 10 === 0) for (const s of ['F', 'P']) {
      let all = 0, on = 0; for (const u of G.units) if (u.side === s && u.type === 'inf') { all += u.max; if (u.st === 'off' || (act(u) && u.st !== 'rout')) on += u.men; }
      if (on < all * .22) { G.broken = s; return finish(G); }
    }
  }
  function losses(G) { const r = { F: 0, P: 0, Ft: 0, Pt: 0 }; for (const u of G.units) { if (u.st === 'off' || u.type === 'gen' || u.merged) continue; r[u.side] += u.max - u.men; r[u.side + 't'] += u.max; } return r; }
  function finish(G) {
    const own = id => G.vps.find(v => v.id === id).owner, l = losses(G); let w;
    if (G.broken) w = foe(G.broken); else if (G.hold.F >= 60) w = 'F'; else if (G.hold.P >= 60) w = 'P';
    else if (SC.final) w = SC.final(own);
    else { const k = SC.sudden[SC.att].keys, n = k.filter(id => own(id) === SC.att).length; w = n === k.length ? SC.att : n === 0 ? foe(SC.att) : 'N'; }
    G.over = { w, sudden: G.t < END - 1, F: Math.round(l.F), P: Math.round(l.P), t: G.t };
  }

  // ---------- Décisions propres à chaque camp ----------
  function decide(G, key) {
    const d = (SC.dec[G.player] || []).find(q => q.key === key); if (!d || G.used[key] || G.power < 1) return false;
    if (d.lock) delete G.lock[d.lock];
    if (d.dt) for (const u of G.units) if (u.st === 'off' && u.side === G.player && (!d.corps || d.corps.includes(u.corps))) { u.at = Math.max(G.t + 5, u.at - d.dt); if (d.tired) { u.morale = 80; u.wind = 60; } }
    G.used[key] = 1; G.power--; log(G, d.log, 'info', d.lock ? G.units.find(u => u.corps === d.lock && act(u)) : null); return true;
  }
  const open = (G, d) => !G.used[d.key] && (d.lock ? !!G.lock[d.lock] : G.units.some(u => u.st === 'off' && u.side === G.player && (!d.corps || d.corps.includes(u.corps))));

  // ---------- Intelligence artificielle ----------
  const POS = id => { const v = VILLAGES.find(q => q.id === id); return [v.x, v.y]; };
  // Objectif d'une unité : [x, y, offensif]. u.g.a = villages à prendre dans l'ordre, u.g.t = heure de départ, u.g.h = position à rejoindre.
  function goalFor(G, u) { // la brigade a un objectif, chaque bataillon y garde sa place
    const g = goal0(G, u); if (!g || !u.bt) return g; const dx = g[0] - u.bx, dy = g[1] - u.by, a = Math.hypot(dx, dy) > 400 ? Math.atan2(dy, dx) : SC.face ? SC.face[u.side] : u.side === 'F' ? Math.PI : 0;
    return [clamp(g[0] - Math.sin(a) * u.px - Math.cos(a) * u.py, 60, W - 60), clamp(g[1] + Math.cos(a) * u.px - Math.sin(a) * u.py, 60, H - 60), g[2]];
  }
  function goal0(G, u) {
    if (SC.goal) return SC.goal(G, u, POS); const ib = u.bi != null ? u.bi : u.id, hx = u.bx != null ? u.bx : u.hx, hy = u.by != null ? u.by : u.hy;
    const own = id => G.vps.find(v => v.id === id).owner, g = u.g || {}, home = g.h || [hx, hy];
    const off = ((ib * 7) % 5 - 2) * 170, gun = u.type === 'art' || u.type === 'mit';
    if (g.a && G.t >= (g.t || 0)) {
      const id = g.a.find(v => own(v) !== u.side), p = POS(id || g.a[g.a.length - 1]), dx = p[0] - hx, dy = p[1] - hy, d = Math.hypot(dx, dy) || 1;
      const back = gun ? (u.type === 'mit' ? 1000 : u.side === 'P' ? 2000 : 1600) : u.type === 'cav' ? 1900 : 0, b = Math.min(back, d * .9);
      return [p[0] - dx / d * b - dy / d * off, p[1] - dy / d * b + dx / d * off, id && !back ? 1 : 0];
    }
    if (u.type === 'inf' && ib % 2 && !g.fix) { // contre-attaque locale sur un village perdu
      for (const v of G.vps) if (v.owner !== u.side && v.first === u.side) { const p = POS(v.id); if (Math.hypot(p[0] - hx, p[1] - hy) < 2300) return [p[0], p[1], 1]; }
    }
    return [home[0], home[1], 0];
  }
  function leadAI(G, c) { // le général suit le centre de son corps, un peu en arrière
    let x = 0, y = 0, n = 0; for (const u of G.units) if (u !== c && act(u) && u.side === c.side && u.corps === c.corps && u.type === 'inf') { x += u.x; y += u.y; n++; }
    if (!n) return; const h = SC.home[c.side], a = Math.atan2(h[1] - y / n, h[0] - x / n); x = clamp(x / n + Math.cos(a) * 700, 80, W - 80); y = clamp(y / n + Math.sin(a) * 700, 80, H - 80);
    if (Math.hypot(x - c.x, y - c.y) > 500) issue(G, c, { k: 'move', path: [[x, y]] });
  }
  // Formations et tranchées de l'ennemi, en normal et en difficile seulement
  function manoeuvre(G, u, g, cd, gd) {
    if (u.side === G.player || G.level < 1 || u.sk != null || u.ft || u.st === 'melee') return false;
    const f = u.fo || 'ligne', veut = k => { if (f !== k && peutForme(u, k)) issue(G, u, { k: 'form', f: k }); };
    if (u.type === 'inf') {
      const cav = G.units.some(e => e.side !== u.side && e.type === 'cav' && act(e) && e.st !== 'rout' && e.seen > G.t - 6 && dist(u, e) < 1300 && e.order && e.order.k === 'charge'), pres = G.units.some(e => e.side !== u.side && e.type === 'inf' && act(e) && e.st !== 'rout' && e.seen > G.t - 6 && dist(u, e) < 900);
      if (cav && !pres) { veut('carre'); return f === 'carre'; }
      const loin = cd > 3200 && u.near > 3000 && G.t - u.hit > 20;
      if (loin && u.order && u.order.k === 'move' && gd > 1500) veut('col');
      else if (g[2] && cd > 650 && cd < 1900 && G.t - u.hit < 12 && !u.tr) veut('disp');
      else if (f === 'carre' || f === 'col' && !(loin && u.moving) || f === 'disp' && (cd < 550 || G.t - u.hit > 40)) veut('ligne');
    }
    if (u.tr && u.flk > G.t - 4) { u.tr = 0; u.keep = 0; return false; }
    // une troupe qui tient une position en plaine creuse dès qu'elle en a le temps
    if (!u.tr && creuse(u) && !g[2] && !u.order && u.still > 20 && gd < 500 && cd > 1100 && u.near < 5000 && !terr(u.x, u.y) && !work(u.x, u.y)) { issue(G, u, { k: 'dig' }); return true; }
    return !!u.tr && !g[2] && cd > 700 && u.morale > 40; // elle ne quitte pas sa tranchée sans raison
  }
  function ai(G) {
    const m = G.t | 0;
    for (const u of G.units) {
      if (act(u) && u.type === 'gen' && !mienne(G, u) && m % 5 === u.ai) { leadAI(G, u); continue; }
      if (!act(u) || u.sk != null && !act(G.units[u.sk]) || mienne(G, u) || u.st === 'rout' || u.st === 'melee' || m % 5 !== u.ai || locked(G, u) || u.pend) continue;
      if (u.order && u.order.k === 'charge') continue;
      const g = goalFor(G, u); if (!g) continue;
      let fr = 0, en = 0, close = null, cd = 1e9;
      for (const o of G.units) { if (!act(o) || o.st === 'rout') continue; if (o.type === 'gen') continue; const d = o.side === u.side ? dist(u, o) : gap(u, o); if (o.side === u.side) { if (d < 1300) fr += o.men * (o.type === 'art' ? 3 : 1) * o.morale / 100; } else if (o.seen > G.t - 20) { if (d < 1300) en += o.men * (o.type === 'art' ? 3 : 1) * o.morale / 100; if (d < cd) { cd = d; close = o; } } }
      const gd0 = Math.hypot(g[0] - u.x, g[1] - u.y); if (manoeuvre(G, u, g, cd, gd0)) continue;
      const gd = gd0, go = () => { if (gd > 160) issue(G, u, { k: 'move', path: [[g[0], g[1]]] }); };
      if (u.type === 'cav') {
        const ready = u.wind > 85 && u.morale > 60 && G.t > (u.cd || 0) && !(SC.fa || []).some(f => f.type === 'charge' && G.t < f.t && f.s === u.side && f.u.includes(u.name)); // la cavalerie des grandes charges se garde pour son heure
        if (ready) {
          let b = null, bs = 0;
          for (const e of G.units) {
            if (e.side === u.side || !act(e) || e.type === 'gen' || e.st === 'rout' || !(e.seen > G.t - 5)) continue;
            const d = dist(u, e); if (d > 2300) continue;
            let s = e.type === 'art' || e.type === 'mit' ? 2.2 : e.type === 'cav' ? 1.5 * u.men / e.men : e.morale < 42 ? 2.2 : .35;
            let guard = 0; for (const o of G.units) if (o.side === e.side && o !== e && act(o) && o.type === 'inf' && o.morale > 45 && dist(o, e) < 700) guard += Math.min(1, o.men / 2800);
            s *= 1 - Math.min(.9, guard * .32); s *= 1 - d / 5000; if (s > bs) { bs = s; b = e; }
          }
          if (b && bs > 1.05) { issue(G, u, { k: 'charge', id: b.id }); u.cd = G.t + 100; continue; }
        }
        if (close && cd < 1200 && close.type !== 'cav') { issue(G, u, { k: 'back' }); continue; }
        if (!u.order && gd > 400 && (cd > 1300 || gd < cd)) go();
        continue;
      }
      if (u.type !== 'inf') {
        const min = u.type === 'mit' ? 650 : u.side === 'P' ? 1000 : 1100;
        if (close && cd < min && close.type !== 'art' && (u.side === 'F' || fr < en * 1.2)) { issue(G, u, { k: 'back' }); continue; }
        if (u.tgt >= 0 && u.order && gd < 1500) { issue(G, u, { k: 'halt' }); continue; }
        if (u.tgt < 0 && !u.order) go();
        continue;
      }
      // infanterie
      if (u.sk != null) { // les tirailleurs restent devant leur brigade et y rentrent s'ils s'usent
        const p = G.units[u.sk], fx = p.x + Math.cos(p.dir) * 420, fy = p.y + Math.sin(p.dir) * 420;
        if (u.men < u.max * .5 || u.morale < 35 || G.t - p.fireT > 60 && p.near > 2200) { if (!rejoin(G, u)) issue(G, u, { k: 'move', path: [[p.x, p.y]] }); }
        else if (Math.hypot(fx - u.x, fy - u.y) > 260) issue(G, u, { k: 'move', path: [[clamp(fx, 60, W - 60), clamp(fy, 60, H - 60)]] });
        continue;
      }
      if (cd < 1500 && u.morale > 60 && (u.bt ? u.pi === 0 && canSk(u) : u.men > 2500) && !G.units.some(k => k.sk === u.id && act(k)) && !(u.skT > G.t)) { u.skT = G.t + 180; if (rnd(G) < .5) detach(G, u); }
      // un ennemi déborde le flanc : on lui fait face
      if (u.flk > G.t - 4 && close && cd < 900 && u.order && u.order.k === 'move') { issue(G, u, { k: 'halt' }); continue; }
      const R = range(u);
      if (u.morale < 34 && cd < 1300) { issue(G, u, { k: 'back' }); continue; }
      if (g[2]) {
        const ok = fr > en * (SC.bold ? SC.bold[u.side] : .55);
        if (SC.wary && u.side === 'F' && u.tgt >= 0 && cd < 750 && !(fr > en * 1.6)) { if (u.order) issue(G, u, { k: 'halt' }); continue; }
        if (ok) { if (!u.order) go(); if (close && cd < 600 && u.wind > 55 && u.morale > 55 && fr > en * 1.2 && close.morale < (flankOf(u, close) ? 75 : 58)) issue(G, u, { k: 'charge', id: close.id }); }
        else if (u.order && u.tgt >= 0) issue(G, u, { k: 'halt' });
      } else {
        if (u.order && u.tgt >= 0 && cd < R * .7) { issue(G, u, { k: 'halt' }); continue; }
        if (!u.order && gd > 350 && (cd > R || fr > en)) go();
      }
    }
  }

  const API = {
    W, H, CELL, GW, GH, RANGE, range, T, HG, terr, height, rawHeight, inPoly, lineD, los, load, newGame, step, issue, lineup, gap, decide, open, losses, act, locked, delayOf, label, cap, dist, foe, pl, width, terrain, FORMES, forme, peutForme, creuse, abrite, TRAVAIL, detach, canSk, soeurs, rejoin, seul, led, AURA, ARC, work, feats, feat, team, noCharge, prey, REACH,
    get SC() { return SC; }, get START() { return START; }, get END() { return END; }, get VILLAGES() { return VILLAGES; }, get WOODS() { return WOODS; }, get ROADS() { return ROADS; }, get RAVINES() { return RAVINES; }, get RIVERS() { return RIVERS; }, get CORPS() { return CORPS; }
  };
  if (typeof module !== 'undefined') module.exports = API; else root.MLT = API;
})(typeof self !== 'undefined' ? self : this);
