// La campagne : une carte peinte où les missions apparaissent au fil de la guerre, chapitre par chapitre, avant chaque grande bataille.
{
  const $ = i => document.getElementById(i), nf = n => Math.round(n).toLocaleString('fr-FR');
  const SC = id => BATAILLES.find(b => b.id === id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let C = null, sel = null, notes = null;

  // ---------- Chapitres ----------
  const won = b => C.res[b] && C.res[b].w === 'F', lost = b => C.res[b] && C.res[b].w === 'P', rhin = () => won('mars') || won('priv');
  const CH = [
    { t: 'La frontière', d: '2 août 1870', m: ['sarr', 'wiss'], g: 'froe', n: ['L’armée est en marche', () => 'La guerre est déclarée depuis le 19 juillet. Les corps français s’étirent de Thionville à Strasbourg. Moltke amène trois armées par le chemin de fer. Le grand choc aura lieu en Alsace, au-dessus de la Sauer.'] },
    { t: 'La Lorraine', d: '6 août 1870', m: ['spic', 'born'], g: 'mars', n: ['On se bat partout à la fois', () => (won('froe') ? 'L’Alsace a tenu bon, mais l’armée du Rhin reste dispersée. ' : 'Mac-Mahon est en retraite vers Châlons. L’Alsace est perdue. ') + 'En Lorraine, les colonnes prussiennes cherchent à couper Bazaine de la route de Verdun.'] },
    { t: 'Autour de Metz', d: '18 août 1870', m: ['hube'], g: 'priv', n: ['L’armée du Rhin fait face à l’ouest', () => won('mars') ? 'La route de Verdun était ouverte. Bazaine a pourtant fait demi-tour pour se recompléter sous Metz. Deux armées allemandes arrivent sur lui.' : 'Bazaine s’est replié sur les plateaux, le dos à Metz. Deux armées allemandes arrivent sur lui.'] },
    { t: 'La route de Sedan', d: '30 août 1870', m: ['beau', 'nois'], g: 'seda', n: ['Mac-Mahon marche vers la Meuse', () => (rhin() ? 'L’armée du Rhin n’est qu’à moitié enfermée. ' : 'L’armée du Rhin est enfermée dans Metz. ') + 'L’armée de Châlons part la délivrer, avec l’empereur dans ses bagages. Moltke a deviné la manœuvre.'] },
    { t: 'La République en armes', d: '18 octobre 1870', m: ['chau', 'bour'], g: 'coul', n: ['La République continue la guerre', () => (won('seda') ? 'L’armée de Châlons s’est échappée de Sedan, mais Paris ne veut plus de l’Empire. ' : 'L’empereur a été pris à Sedan avec toute son armée. ') + 'La République est proclamée le 4 septembre, Paris est assiégée le 19. Gambetta quitte la ville en ballon et lève des armées en province. ' + (rhin() ? 'Metz, elle, résiste encore.' : 'Le 27 octobre, Bazaine livre Metz et 170 000 hommes.')] },
    { t: 'La grande sortie', d: '27 novembre 1870', m: ['vbre', 'bean'], g: 'cham', n: ['Paris va sortir', () => (won('coul') ? 'La nouvelle de Coulmiers est arrivée par pigeon et enflamme la capitale. ' : 'Malgré Coulmiers, la capitale veut se battre. ') + 'Ducrot prépare le passage de la Marne. Au nord et sur la Loire, les armées de province cherchent à attirer l’ennemi.'] },
    { t: 'La plaine de Beauce', d: '1er décembre 1870', m: ['vlpn'], g: 'loig', n: ['En avant vers Paris', () => 'Un ballon apporte la nouvelle de la sortie. L’armée de la Loire part à sa rencontre, par moins dix degrés, sur une plaine sans un arbre.'] },
    { t: 'L’hiver terrible', d: '8 décembre 1870', m: ['josn', 'nuit', 'bapa'], g: 'mans', n: ['La guerre des trois armées', () => (lost('loig') ? 'Orléans est reprise et l’armée de la Loire est coupée en deux. ' : 'Orléans tient, mais les Allemands reviennent en force. ') + 'Chanzy se bat à l’ouest, Faidherbe au nord, Cremer en Bourgogne. Les canons Krupp tirent sur Paris.'] },
    { t: 'La marche vers Belfort', d: '9 janvier 1871', m: ['vers'], g: 'heri', n: ['Bourbaki à l’est', () => 'Belfort résiste depuis novembre. Une armée transie traverse la Franche-Comté dans la neige pour la délivrer et couper les Allemands du Rhin.'] },
    { t: 'La dernière sortie', d: '19 janvier 1871', m: ['buze'], g: null, n: ['Paris n’a plus de pain', () => 'Le roi de Prusse vient d’être proclamé empereur à Versailles. La garde nationale exige une dernière bataille avant l’armistice.'] }
  ];
  // recrues, matériel, officiers, effet sur la grande bataille du chapitre
  const GAIN = { sarr: [1500, 2, 0, 'shift', 20], wiss: [2000, 2, 1, 'shift', 35], spic: [2500, 3, 1, 'shift', 35], born: [2500, 3, 1, 'men', .94], hube: [3000, 4, 1, 'men', .93], beau: [3500, 3, 1, 'men', .92], nois: [3000, 3, 2, 'shift', 45], chau: [2000, 2, 2, 'q', .05], bour: [2000, 3, 1, 'shift', 25], vbre: [3000, 2, 1, 'men', .95], bean: [3500, 3, 1, 'shift', 30], vlpn: [2500, 2, 1, 'q', .05], josn: [3500, 3, 1, 'men', .93], nuit: [2500, 2, 2, 'q', .04], bapa: [3000, 3, 1, 'men', .95], vers: [3500, 3, 1, 'shift', 60], buze: [0, 0, 0] };
  const POIDS = { froe: 9, mars: 9, priv: 11, seda: 26, coul: 8, cham: 9, loig: 9, mans: 10, heri: 12 }, W = b => POIDS[b] || 3;
  const POS = { sarr: [49.24, 6.99], wiss: [49.03, 7.95], froe: [48.94, 7.7], spic: [49.17, 6.9], born: [49.1, 6.3], mars: [49.07, 5.83], hube: [49.08, 6.02], priv: [49.22, 6.03], beau: [49.54, 5.05], nois: [49.15, 6.33], seda: [49.71, 4.94], chau: [48.07, 1.33], bour: [48.94, 2.43], coul: [47.93, 1.67], vbre: [49.87, 2.52], bean: [48.07, 2.43], cham: [48.82, 2.55], vlpn: [48.1, 1.62], loig: [48.14, 1.78], josn: [47.8, 1.6], nuit: [47.14, 4.95], bapa: [50.1, 2.85], mans: [48, .25], vers: [47.55, 6.43], heri: [47.6, 6.76], buze: [48.86, 2.17] };
  const ch = () => CH[Math.min(C.ch, CH.length - 1)], list = () => { const c = ch(); return [...c.m, ...(c.g ? [c.g] : [])]; }, open = b => !C.res[b], grand = b => CH.some(c => c.g === b), chOf = b => CH.find(c => c.g === b || c.m.includes(b));

  // ---------- Conséquences ----------
  const other = s => s === 'F' ? 'P' : 'F', noms = { F: 'français', P: 'allemands' };
  function fxText(b, s) { // ce que gagne le camp s s'il l'emporte
    const g = GAIN[b], G = chOf(b).g && SC(chOf(b).g); if (!g || !g[3] || !G) return ''; const k = g[3] === 'shift' && !G.oob.some(o => o[0] === other(s) && o[7] > G.start) ? ['men', .95] : [g[3], g[4]];
    return k[0] === 'shift' ? `les renforts ${noms[other(s)]} arrivent ${k[1]} minutes plus tard à ${G.name}` : k[0] === 'men' ? `l’armée ${s === 'F' ? 'allemande' : 'française'} perd ${Math.round(100 - k[1] * 100)} % de ses effectifs à ${G.name}` : `des troupes plus sûres d’elles à ${G.name}`;
  }
  function effects(b) {
    const n = [], e = { shift: {}, q: { F: 0, P: 0 }, men: { F: 1, P: 1 }, add: [], n }, c = CH.find(c => c.g === b), add = (s, t) => n.push([s, t]);
    if (c) for (const m of c.m) { const r = C.res[m], g = GAIN[m]; if (!r || r.w === 'N' || !g[3]) continue; const s = r.w, o = other(s), sh = g[3] === 'shift' && SC(b).oob.some(q => q[0] === o && q[7] > SC(b).start); if (sh) e.shift[o] = (e.shift[o] || 0) + g[4]; else if (g[3] === 'q') e.q[s] += g[4]; else e.men[o] *= g[3] === 'men' ? g[4] : .95; const t = fxText(m, s); add(s, `${SC(m).name} : ${t.replace(/ à [^à]*$/, '')}.`); }
    if (b === 'mars' && won('froe')) { e.men.P *= .95; add('F', 'Victoire en Alsace : Moltke a dû y envoyer des troupes.'); }
    if (b === 'priv' && won('mars')) { e.men.P *= .92; add('F', 'Mars-la-Tour a saigné la IIe armée allemande.'); }
    if (b === 'seda') { if (won('froe')) { e.men.F *= 1.12; add('F', 'Le 1er corps, vainqueur en Alsace, arrive plus nombreux.'); } if (rhin()) { e.add = [['F', 'G', 'inf', 'Jeanningros', 3000, 7200, 1700, 420, 1.35], ['F', 'G', 'inf', 'Lacroix', 3000, 6400, 1200, 420, 1.35], ['F', '6e', 'inf', 'Péchot', 3200, 5400, 1500, 390, 1.1], ['F', '6e', 'inf', 'Sonnay', 3000, 7600, 2600, 390, 1.1]]; add('F', 'Une partie de l’armée du Rhin a percé : la Garde et le 6e corps rejoignent Sedan.'); } }
    if (CH.indexOf(chOf(b)) > 3) { if (won('seda')) { e.q.F += .08; add('F', 'Les soldats sauvés à Sedan encadrent les recrues.'); } if (rhin() && ['loig', 'mans', 'josn'].includes(b)) { e.men.P *= .92; add('F', 'Metz n’a pas capitulé : une partie de l’armée allemande y reste.'); } }
    if (b === 'cham' && won('coul')) { e.q.F += .04; add('F', 'Coulmiers a rendu confiance à Paris.'); }
    if (b === 'loig' && won('cham')) { e.men.P *= .92; add('F', 'La sortie de Paris retient des troupes allemandes.'); }
    if (b === 'mans') { if (won('loig')) { e.men.P *= .93; add('F', 'Loigny a usé l’armée allemande.'); } else if (lost('loig')) { e.men.F *= .95; add('P', 'La retraite depuis Orléans a semé des traînards.'); } }
    if (b === 'heri' && won('mans')) { e.men.P *= .93; add('F', 'Chanzy tient au Mans : aucun renfort allemand ne part vers Belfort.'); }
    const me = C.player, ra = ARS.gen(C, 'rail'); if (ra && SC(b).oob.some(q => q[0] === me && q[7] > SC(b).start)) { e.shift[me] = (e.shift[me] || 0) - ra; add(me, `Chemins de fer : tes renforts arrivent ${ra} minutes plus tôt.`); }
    if (c) { const L = renforts(b); if (L.length) { e.add = [...e.add, ...L]; add(me, `Renforts obtenus à ${me === 'F' ? 'Paris' : 'Berlin'} : ${L.map(q => q[3]).join(', ')}.`); } }
    for (const id of C.carte || []) { const q = ARS.coup(id); if (!q) continue; if (q.ret) { const o = other(me); if (SC(b).oob.some(z => z[0] === o && z[7] > SC(b).start)) { e.shift[o] = (e.shift[o] || 0) + q.ret; add(me, `${q.n[me === 'F' ? 0 : 1]} : les renforts ennemis arrivent ${q.ret} minutes plus tard.`); } else { e.men[o] *= .95; add(me, `${q.n[me === 'F' ? 0 : 1]} : l’ennemi perd 5 % de ses hommes en route.`); } } else add(me, `${q.n[me === 'F' ? 0 : 1]} : ${q.e[0].toLowerCase() + q.e.slice(1)}.`); }
    if (C.rep >= 70) { e.q[C.player] += .03; add(C.player, 'Ta réputation galvanise les hommes.'); } else if (C.rep < 25) { e.q[C.player] -= .03; add(other(C.player), 'Tes hommes doutent de toi.'); }
    return e;
  }

  // Les renforts politiques se placent en réserve, derrière l'infanterie présente au début de la bataille.
  function renforts(b) {
    const s = C.player, sc = SC(b), [hx, hy] = sc.home[s], L = ARS.RENFORTS[s].filter(q => (C.renf || []).includes(q.n)); if (!L.length) return [];
    const I = sc.oob.filter(q => q[0] === s && q[2] === 'inf' && !(q[7] > sc.start)), D = q => Math.hypot(q[5] - hx, q[6] - hy), ok = I.filter(q => !sc.corps[s][q[1]].lock), a = (ok.length ? ok : I).sort((p, q) => D(p) - D(q))[0] || sc.oob.find(q => q[0] === s);
    const t = Math.atan2(hy - a[6], hx - a[5]), c = Math.cos(t), n = Math.sin(t);
    return L.map((q, i) => { const o = (i - (L.length - 1) / 2) * 750; return [s, a[1], q.ty, q.n, q.men, clamp(a[5] + c * 450 - n * o, 200, 11800), clamp(a[6] + n * 450 + c * o, 200, 9600), 0, q.q, ...(a[9] ? [a[9]] : [])]; });
  }

  // ---------- Armée persistante ----------
  const key = (s, n) => s + ':' + n, rec = (s, n) => C.units[key(s, n)] || { r: 1, xp: 0, arm: 0 };
  const neuf = () => ({ x: 0, s: [], k: 0 }), chef = (s, n) => { const o = rec(s, n).o || neuf(); return { ...o, ...ARS.officier(s, n, o.k) }; }, titre = o => (o.t ? 'Général ' : 'Colonel ') + o.n;
  const TY = {}, MX = {}; for (const b of BATAILLES) for (const o of b.oob) { const k = key(o[0], o[3]); TY[k] = o[2]; MX[k] = Math.max(MX[k] || 0, o[4]); } for (const s of ['F', 'P']) for (const q of ARS.RENFORTS[s]) { TY[key(s, q.n)] = q.ty; MX[key(s, q.n)] = q.men; }
  const uni = n => ({ name: n, type: TY[key(C.player, n)] });
  // L'adversaire progresse aussi, au rythme de l'arsenal du joueur : canons et cadres s'améliorent au fil des chapitres, et il oppose ses meilleures troupes à un chef réputé.
  const rival = () => ({ q: (C.player === 'F' ? .032 : .022) * C.ch + clamp((C.rep - 60) / 40, -1, 1) * .07, arm: C.ch > 6 ? 2 : C.ch > 2 ? 1 : 0 });
  function modFor(b) { const e = effects(b), R = rival(); return { shift: e.shift, add: e.add, unit: (s, n, ty, h) => { const u = rec(s, n), me = s === C.player, U = uni(n), o = me && chef(s, n); return { ...(me ? { fx: ARS.effets(s, U, u, C), wp: ARS.arme(s, U, u.w).n, ch: titre(o) } : {}), n: me && u.n, men: (me && u.n && h ? u.n / h : 1) * clamp(u.r, .3, 1) * e.men[s], q: e.q[s] + u.xp * .05 + (me ? .015 * (ARS.niveau(o) - 1) : R.q), arm: me ? 0 : Math.max(u.arm, R.arm), xp: u.xp }; } }; }
  // ---------- Argent, réserve d'armes et effectifs ----------
  // Une arme se paie par homme, ou par pièce pour les canons. Ce qu'une brigade rend part en réserve et ressert sans payer. Un thaler vaut environ quatre francs.
  const fr = () => C.player === 'F', M = () => fr() ? 90000 : 22500, somme = v => nf(v) + (fr() ? ' F' : ' th'), PU = { F: { inf: 25, cav: 60, art: 2400, mit: 2400 }, P: { inf: 6, cav: 15, art: 600, mit: 600 } };
  const can = u => u.type === 'art' || u.type === 'mit', nbU = (u, h) => Math.round(can(u) ? h / 25 : h), pres = u => u.full * clamp(rec(C.player, u.name).r, .3, 1);
  const pu = (u, a, kit) => !a ? 0 : Math.max(kit ? a.c : ARS.prix(C.player, u, a), can(u) && !kit ? 1 : 0) * PU[C.player][u.type], PX = ['a-', 'k-', 'm-'], EM = p => Math.max(0, PX.indexOf(p.slice(0, 2))), ck = (a, kit) => PX[+kit || 0] + a.id, dispo = (a, kit) => C.stk[ck(a, kit)] || 0;
  const frais = (u, a, kit, n, st) => Math.max(0, (n == null ? nbU(u, pres(u)) : n) - (st == null ? dispo(a, kit) : st)) * pu(u, a, kit); // prix à payer, réserve déduite
  const prendre = (u, a, kit, n) => { if (!a || !pu(u, a, kit)) return; C.arg -= frais(u, a, kit, n); C.stk[ck(a, kit)] = Math.max(0, dispo(a, kit) - n); }, rendre = (u, a, kit, n) => { if (a && n > 0 && pu(u, a, kit)) C.stk[ck(a, kit)] = dispo(a, kit) + n; };
  // trois emplacements par brigade : 0 l'arme, 1 le matériel, 2 le corps à corps
  const SL = ['w', 'k', 'm'], mis = (u, e, r) => { r = r || rec(C.player, u.name); return e === 1 ? r.k && ARS.kit(r.k) : e === 2 ? r.m && ARS.melee(r.m) : ARS.arme(C.player, u, r.w); }, offre = (u, e) => e === 1 ? ARS.kits(u) : e === 2 ? ARS.melees(C.player, u) : ARS.armes(C.player, u);
  const porte = u => { return [0, 1, 2].map(e => [mis(u, e), e]).filter(q => q[0]); }; // arme et matériel en service
  const cout = (u, d) => { const n = nbU(u, pres(u) + d) - nbU(u, pres(u)); return porte(u).reduce((t, [a, k]) => t + frais(u, a, k, n), 0); }; // armes de d hommes en plus
  function maxi(u, d) { d = Math.floor(Math.min(d, C.rec)); if (d < 1) return 0; if (cout(u, d) > C.arg) { let a = 0, b = d; while (b - a > 1) { const m = (a + b) >> 1; if (cout(u, m) <= C.arg) a = m; else b = m; } d = a; } return d; }
  const LIM = { inf: [1000, 5000, 100], cav: [250, 1500, 50], art: [10, 100, 1], mit: [10, 100, 1] }, limites = u => { const [a, b, p] = LIM[u.type], h = Math.min(nbU(u, u.base), nbU(u, u.full)), H = nbU(u, u.base); return [Math.min(a, Math.floor(h / p) * p), Math.max(b, Math.ceil(H / p) * p), p]; };
  // Change l'effectif d'une brigade : les recrues et leurs armes sont payées, les hommes en trop repartent au camp avec les leurs en réserve.
  function effectif(u, h) {
    const p = pres(u); if (h > p) { const d = maxi(u, h - p); if (d < 1) return 0; ajouter(u, d); h = Math.min(h, p + d); if (can(u)) h = Math.round(h / 25) * 25; }
    else { const n = nbU(u, p) - nbU(u, h); C.rec += Math.round(p - h); for (const [a, k] of porte(u)) rendre(u, a, k, n); }
    const k = key(C.player, u.name); C.units[k] = { ...rec(C.player, u.name), n: Math.round(h), r: 1 }; return 1;
  }
  function ajouter(u, d) { // d recrues rejoignent la brigade et diluent un peu son expérience
    const k = key(C.player, u.name), p = pres(u), n = nbU(u, p + d) - nbU(u, p); for (const [a, q] of porte(u)) prendre(u, a, q, n); C.rec -= d; const r = { ...rec(C.player, u.name) }; r.r = Math.min(1, (p + d) / u.full); r.xp *= p / (p + d) * .5 + .5; C.units[k] = r;
  }
  const homme = (s, o) => { const u = rec(s, o[3]); return (s === C.player && u.n || o[4]) * clamp(u.r, .3, 1); };
  function roster() { // toutes les troupes du chapitre, chacune une fois
    const R = new Map(); for (const b of list()) if (open(b)) for (const o of [...SC(b).oob, ...effects(b).add]) if (o[0] === C.player && (!R.has(o[3]) || R.get(o[3]).full < o[4])) R.set(o[3], { corps: (C.renf || []).includes(o[3]) ? 'Renforts' : SC(b).corps[o[0]][o[1]].name, chief: (C.renf || []).includes(o[3]) ? '' : SC(b).corps[o[0]][o[1]].chief, type: o[2], name: o[3], full: o[4] });
    for (const u of R.values()) { u.base = u.full; u.full = rec(C.player, u.name).n || u.base; } return [...R.values()];
  }
  const cost = u => Math.round(u.full * (1 - clamp(rec(C.player, u.name).r, .3, 1)));
  function recruit(u) { const d = maxi(u, cost(u)); if (d > 0) ajouter(u, d); }

  // Un chef apprend à chaque combat ; dans une brigade décimée, il peut être mis hors de combat.
  function promo(r, name, x, risk, out) {
    const o = { ...(r.o || neuf()) }; o.s = [...o.s]; const l = ARS.niveau(o), c0 = chef(C.player, name), was = titre(c0), de = c0.t ? '' : ` (${name})`; if (Math.random() < risk) { r.o = { x: 0, s: [], k: o.k + 1 }; out.o.push(`<li class="dn"><b>${was}</b>${de} est hors de combat. Un nouvel officier prend sa place.</li>`); return; }
    o.x = Math.round(o.x + x * ARS.gen(C, 'oxp')); r.o = o; const n = ARS.niveau(o); if (n > l) out.o.push(`<li class="up"><b>${was}</b>${de} passe niveau ${n}.</li>`);
  }
  // Une brigade qui ne combattra plus laisse ses armes en réserve, les recrues en plus rentrent au camp, et ses meilleurs chefs restent disponibles.
  function depot() {
    const me = C.player, L = new Set(); for (const c of CH.slice(C.ch)) for (const b of [...c.m, c.g]) if (b) for (const o of [...SC(b).oob, ...effects(b).add]) if (o[0] === me) L.add(o[3]);
    let m = 0, f = 0, n = 0, q0 = 0; for (const k in C.units) { const [s, name] = [k[0], k.slice(2)], r = C.units[k]; if (s !== me || L.has(name) || !(r.w || r.k || r.m || r.o || r.n)) continue; const U = { ...uni(name), base: MX[k] || 0 }; U.full = r.n || U.base; const h = pres(U), nu = nbU(U, h); if (r.w || r.k || r.m || r.n) for (const [a, kt] of porte(U)) if (kt || ARS.prix(me, U, a)) { rendre(U, a, kt, nu); m += nu; } if (r.n && h > U.base) { const p = Math.round(h - U.base); C.rec += p; q0 += p; } if (r.o && ARS.niveau(r.o) > 2) f++; n++; const q = { ...r }; delete q.w; delete q.k; delete q.m; delete q.o; delete q.n; C.units[k] = q; }
    C.off += f; C.dep = m || f || q0 ? { m, f, r: q0 } : null;
  }
  function settle(b, w, F, P, G, skipped) { // skipped : mission laissée à l'histoire
    const me = C.player, ai = other(me), big = grand(b), out = { b, w, F, P, l: [], o: [] }; C.res[b] = { w, F, P, played: !!G, skipped: !!skipped };
    if (skipped) { C.will[w === 'P' ? 'F' : 'P'] -= w === 'N' ? 0 : 2; return out; }
    C.loss.F += F; C.loss.P += P;
    let ram = 0; if (G) { // armes des hommes perdus : toutes ramassées après une victoire, la moitié sinon
      const B = new Map(); for (const u of G.units) if (u.type !== 'gen' && !u.merged && u.st !== 'off') { const k = key(u.side, u.name); B.has(k) ? B.get(k).push(u) : B.set(k, [u]); } // les bataillons d'une brigade comptent ensemble
      for (const [k, m] of B) {
        const u = m[0], o = { ...rec(u.side, u.name) }, tot = m.reduce((a, q) => a + q.max, 0), left = m.reduce((a, q) => a + q.men, 0) / Math.max(1, tot), kill = G.units.filter(q => q.side === u.side && q.name === u.name && q.type !== 'gen').reduce((a, q) => a + (q.kills || 0), 0);
        const mine = u.side === me, f = mine ? ARS.effets(me, u, o, C) : {}, part = kill / (u.type === 'inf' ? tot : tot * 3), pris = m.filter(q => q.st === 'gone').length / m.length;
        o.r = clamp(clamp(o.r, .3, 1) * (left + (f.am || 0) * (1 - left)), .3, 1); o.xp = clamp(o.xp + (.25 + 1.6 * part) * (f.xpt || 1), 0, 3); if (mine) { const U = uni(u.name), per = nbU(U, tot * (1 - left) * (1 - (f.am || 0)) * (w === me ? 1 : .5)); for (const [a, kt] of porte(U)) if (pu(U, a, kt)) { rendre(U, a, kt, per); ram += per; } } if (mine) promo(o, u.name, 30 + Math.min(130, 120 * part) + (w === me ? 15 : 0), Math.max(0, 1 - left - .25) * .6 + pris * .25, out); C.units[k] = o;
      }
    } else for (const s of ['F', 'P']) {
      const us = SC(b).oob.filter(o => o[0] === s), tot = us.reduce((a, o) => a + o[4], 0), f = clamp(1 - (s === 'F' ? F : P) / tot, .4, 1);
      for (const o of us) { const r = { ...rec(s, o[3]) }; r.r = clamp(clamp(r.r, .3, 1) * f, .3, 1); r.xp = Math.min(3, r.xp + .3); if (s === me) promo(r, o[3], 30, 0, out); C.units[key(s, o[3])] = r; }
    }
    if (G) C.carte = []; // les coups joués ont servi
    const p = W(b); if (w === 'P') { C.will.F -= p; C.will.P += p * .3; } else if (w === 'F') { C.will.P -= p * 1.6; C.will.F += p * .6; } else { C.will.F -= p * .4; C.will.P -= p * .4; } for (const s of ['F', 'P']) C.will[s] = clamp(C.will[s], 0, 100);
    for (const k in C.units) if (k[0] === ai) C.units[k].r = Math.min(1, C.units[k].r + (1 - C.units[k].r) * .6); // l'adversaire comble plus de la moitié de ses pertes
    const good = w === me, draw = w === 'N', back = Math.round((me === 'F' ? F * .15 : P * .35) / 50) * 50;
    const { rec: R, arg: sol, off: o, pol, sci } = gain(b, good ? 0 : draw ? 1 : 2), pr = G ? Math.round((me === 'F' ? P * 12 : F * 3) / 100) * 100 : 0, m = sol + pr; let dr = b === 'buze' && good ? 20 : big ? (good ? 14 : draw ? -2 : -7) : good ? 7 : draw ? 0 : -3; if (dr < 0) dr = Math.round(dr * ARS.gen(C, 'def'));
    C.rec += R + back; C.arg += m; C.off += o; C.pol += pol; C.sci += sci; const r0 = C.rep; C.rep = clamp(C.rep + dr, 0, 100);
    out.l = dr ? [`<b>${dr > 0 ? '+' : '−'}${Math.abs(C.rep - r0)}</b> réputation`] : []; if (m) out.l.push(`<b>+${nf(m)}</b> ${fr() ? 'francs' : 'thalers'}`); if (R + back) out.l.push(`<b>+${nf(R + back)}</b> recrues`); if (o) out.l.push(`<b>+${o}</b> ${o > 1 ? 'officiers' : 'officier'}`); if (pol) out.l.push(`<b>+${pol}</b> politique`); if (sci) out.l.push(`<b>+${sci}</b> ${sci > 1 ? 'études' : 'étude'}`); if (pr) out.t = `Solde et crédits : ${somme(sol)}. Prises de guerre : ${somme(pr)}.`; if (ram) out.t = (out.t || '') + ` ${nf(ram)} armes et équipements ramassés vont en réserve.`; return out;
  }
  // en facile : 7 points de chaque sorte au départ, puis des gains bien plus rapides, même sans gagner
  const PLUS8 = c => { if (c && !c.m8) { c.m8 = 1; c.mat += c.level === 0 ? 10 : 3; } return c; }; // supplément de matériel des campagnes déjà commencées
  const facile = () => C.level === 0, DEP = { mat: [16, 5], off: [7, 2], pol: [7, 2], sci: [7, 2], rec: [7000, 2000] }, coup = c => { if (c && c.level === 0 && !c.f7) { c.f7 = 1; for (const k in DEP) if (k !== 'mat' || c.arg == null) c[k] += DEP[k][0] - DEP[k][1]; else c.arg += (DEP.mat[0] - DEP.mat[1]) * (c.player === 'F' ? 90000 : 22500); } return c; };
  function gain(b, i) { // recrues, matériel, officiers, politique et études ; i : 0 victoire, 1 indécis, 2 défaite
    const f = [1, .5, .2][i], F = facile(), [r, m, o] = grand(b) ? [4500, 4, 2] : GAIN[b], q = lot(b, i), z = b === 'buze', k = (v, x, min) => F && !z ? Math.max(v * x, min[i]) : v;
    return { rec: Math.round(r * f * ARS.gen(C, 'rec') * (F ? 2 : 1) / 50) * 50, arg: M() * (k(Math.round(m * f), 3, [9, 6, 4]) + (F || z ? 0 : [2, 1, 1][i]) + ARS.gen(C, 'mat')), off: k(i ? 0 : o, 2, [2, 1, 1]), pol: k(q.pol, 3, [3, 2, 1]), sci: k(q.sci, 3, [4, 3, 2]) };
  }
  const lot = (b, i) => { if (b === 'buze') return { pol: 0, sci: 0 }; const q = ARS.butin(grand(b), i); if (grand(b)) q.sci += ARS.gen(C, 'sci'); return q; };
  function chapitre() { C.ch++; C.infl = (C.rep >= 60 ? 1 : 0) + ARS.gen(C, 'infl'); C.pol += C.infl; depot(); }
  function next(b) { const c = ch(); if (b === c.g || (!c.g && !c.m.some(open))) { for (const m of c.m) if (open(m)) { const h = SC(m).hist; settle(m, h.w, h.F, h.P, null, true); } chapitre(); } }
  const ended = () => C.rep <= 0 || C.ch >= CH.length;
  function store() { if (C) PARTIES.ecrire('c', C, { k: 'c', s: C.player, lv: C.level, ch: C.ch, fin: ended() }); }
  function up(c) { // reprend une campagne commencée avec l'ancienne carte
    if (!c) return c; if (c.v === 2) return caisse(c.arg != null ? coup(c) : PLUS8(coup(ars(c)))); if (c.v !== 1) return null; const n = { v: 2, player: c.player, level: c.level, ch: 0, res: c.res || {}, units: c.units || {}, will: c.will, loss: c.loss, rec: c.rec, mat: c.mat, off: c.off, rep: 50, seen: -1, cur: null };
    while (n.ch < CH.length - 1 && CH[n.ch].g && n.res[CH[n.ch].g]) n.ch++; return caisse(PLUS8(coup(ars(n))));
  }
  // l'ancien matériel devient de l'argent, au prix d'une brigade équipée ; les armes en service restent en place
  const caisse = c => { if (c && c.arg == null) { c.arg = Math.max(0, c.mat || 0) * (c.player === 'F' ? 90000 : 22500); delete c.mat; } if (c && !c.stk) c.stk = {}; if (c && !c.mel) { c.mel = 1; const T = { baio: c.player === 'F' ? 'baio' : 'pbaio', revo: c.player === 'F' ? 'revo' : 'previ' }; for (const k in c.units) if (k[0] === c.player && T[c.units[k].k]) { c.units[k].m = T[c.units[k].k]; delete c.units[k].k; } for (const k in T) if (c.stk['k-' + k]) { c.stk['m-' + T[k]] = c.stk['k-' + k]; delete c.stk['k-' + k]; } } return c; };
  function ars(c) { // campagne commencée avant l'arsenal : le matériel déjà dépensé est rendu, les officiers nommés deviennent expérimentés
    if (c.tech) return c; c.tech = []; c.app = []; c.renf = []; c.pol = 2 + 2 * c.ch; c.sci = 2 + 2 * c.ch;
    for (const k in c.units) if (k[0] === c.player) { const r = c.units[k]; c.mat += [0, 1, 3][r.arm || 0]; r.arm = 0; if (r.off) { r.o = { x: 60, s: [], k: 0 }; r.off = 0; } } return c;
  }
  const load = () => { try { return up(PARTIES.lire('c')); } catch (_) { return null; } };

  // ---------- Carte ----------
  const px = (lat, lon) => [(lon + 2) * 66.3, (51.2 - lat) * 100];
  const V = [['Paris', 48.86, 2.35, 3, 1], ['Metz', 49.12, 6.18, 2, 1], ['Strasbourg', 48.58, 7.75, 2, 1], ['Lille', 50.63, 3.06, 2, 1], ['Orléans', 47.9, 1.91, 2], ['Le Mans', 48.01, .2, 2], ['Tours', 47.39, .69, 2], ['Nancy', 48.69, 6.18, 2], ['Reims', 49.25, 4.03, 2], ['Rouen', 49.44, 1.1, 2], ['Dijon', 47.32, 5.04, 2], ['Belfort', 47.64, 6.86, 2, 1], ['Besançon', 47.24, 6.02, 1, 1], ['Verdun', 49.16, 5.38, 1, 1], ['Sedan', 49.7, 4.94, 1, 1], ['Châlons', 48.96, 4.36, 1], ['Troyes', 48.3, 4.07, 1], ['Amiens', 49.89, 2.3, 1], ['Chartres', 48.45, 1.49, 1], ['Angers', 47.47, -.55, 1], ['Rennes', 48.11, -1.68, 1], ['Laval', 48.07, -.77, 1], ['Caen', 49.18, -.37, 1], ['Le Havre', 49.49, .11, 1], ['Bourges', 47.08, 2.4, 1], ['Poitiers', 46.58, .34, 1], ['Nantes', 47.22, -1.55, 1], ['Trèves', 49.76, 6.64, 1], ['Mayence', 50, 8.27, 1, 1], ['Cologne', 50.94, 6.96, 1], ['Bruxelles', 50.85, 4.35, 1], ['Bâle', 47.56, 7.59, 1], ['Londres', 51.5, -.12, 1], ['Francfort', 50.11, 8.68, 1], ['Stuttgart', 48.78, 9.18, 1], ['Luxembourg', 49.61, 6.13, 1, 1],
    ['Thionville', 49.36, 6.17, 0, 1], ['Forbach', 49.19, 6.9, 0], ['Haguenau', 48.82, 7.79, 0], ['Saverne', 48.74, 7.36, 0], ['Colmar', 48.08, 7.36, 0], ['Mulhouse', 47.75, 7.34, 0], ['Épinal', 48.17, 6.45, 0], ['Toul', 48.67, 5.89, 0, 1], ['Bar-le-Duc', 48.77, 5.16, 0], ['Mézières', 49.76, 4.72, 0, 1], ['Laon', 49.56, 3.62, 0], ['Soissons', 49.38, 3.32, 0], ['Compiègne', 49.42, 2.83, 0], ['Saint-Quentin', 49.85, 3.29, 0], ['Arras', 50.29, 2.78, 0, 1], ['Péronne', 49.93, 2.93, 0, 1], ['Beauvais', 49.43, 2.08, 0], ['Meaux', 48.96, 2.88, 0], ['Melun', 48.54, 2.66, 0], ['Versailles', 48.8, 2.02, 0], ['Étampes', 48.43, 2.16, 0], ['Vendôme', 47.79, 1.07, 0], ['Montargis', 47.99, 2.73, 0], ['Blois', 47.59, 1.33, 0], ['Beaune', 47.02, 4.84, 0], ['Vesoul', 47.62, 6.15, 0], ['Montbéliard', 47.51, 6.8, 0], ['Dole', 47.09, 5.49, 0], ['Alençon', 48.43, .09, 0], ['Auxerre', 47.8, 3.57, 0], ['Nevers', 46.99, 3.16, 0], ['Chaumont', 48.11, 5.14, 0], ['Sarreguemines', 49.11, 7.07, 0], ['Landau', 49.2, 8.12, 0, 1], ['Lunéville', 48.59, 6.5, 0]];
  const PAYS = [['FRANCE', 47.55, 3.0, 26], ['BELGIQUE', 50.55, 4.7, 15], ['PRUSSE', 50.35, 7.6, 17], ['BAVIÈRE', 49.4, 8.15, 11], ['BADE', 48.35, 8.35, 12], ['SUISSE', 47.0, 7.4, 14], ['La Manche', 50.0, -.6, 17, 1], ['Mer du Nord', 51.45, 2.6, 13, 1], ['Océan Atlantique', 46.5, -2.1, 14, 1]];
  const cv = $('wmap'), g = cv.getContext('2d'), cam = { x: 420, y: 230, z: 1 }, goal = { x: 420, y: 230, z: 1 }, img = new Image(); let vw = 1, vh = 1, dpr = 1, P2 = {}, on = false, spots = [], born = 0, snow = null, towns = null, inset = 0, tick = 0, top = 78; const cy = () => (vh - inset + top) / 2;  img.src = 'carte.webp';
  const PA = l => { const p = new Path2D(); for (const q of l) q.forEach((a, i) => i ? p.lineTo(a[0], a[1]) : p.moveTo(a[0], a[1])); return p; };
  function size() { const r = cv.getBoundingClientRect(); dpr = Math.min(2.5, devicePixelRatio || 1); vw = r.width; vh = r.height; cv.width = vw * dpr; cv.height = vh * dpr; }
  const X0 = -80, Y0 = -120, MW = 980, MH = 760;
  function winter() { // neige sur les terres, plus épaisse vers l'est
    const K = 1, c = document.createElement('canvas'), q = c.getContext('2d'); c.width = MW * K; c.height = MH * K; q.scale(K, K); q.translate(-X0, -Y0); const L = new Path2D(); L.addPath(P2.nb); L.addPath(P2.fr); q.filter = 'blur(1px)'; const G = q.createLinearGradient(0, 0, 720, 0); G.addColorStop(0, 'rgba(236,240,244,.2)'); G.addColorStop(1, 'rgba(240,243,248,.46)'); q.fillStyle = G; q.fill(L); q.globalCompositeOperation = 'destination-out'; let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; q.filter = 'blur(2px)';
    for (let i = 0; i < 2600; i++) { q.fillStyle = `rgba(0,0,0,${.12 + R() * .3})`; q.beginPath(); q.ellipse(X0 + R() * MW, Y0 + R() * MH, 2 + R() * 9, 1 + R() * 4, R() * 3, 0, 7); q.fill(); } return c;
  }
  // villes dessinées une fois à grande échelle : maisons, clochers, remparts en étoile
  function paintTowns() {
    towns = V.map((v, n) => {
      const K = 3, r = [11, 17, 24, 36][v[3]], S = r * 2 + 14, c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = S * K; q.scale(K, K); q.translate(S / 2, S / 2); let s = 97 + n * 131; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
      q.fillStyle = 'rgba(38,28,10,.3)'; q.beginPath(); q.ellipse(2, 3, r, r * .62, 0, 0, 7); q.fill();
      if (v[4]) { const N = v[3] > 2 ? 12 : v[3] ? 8 : 6; for (const [k, col] of [[1, '#4e5a35'], [.9, '#a59a78'], [.8, '#8b8a55']]) { q.fillStyle = col; q.beginPath(); for (let i = 0; i < N * 2; i++) { const a = i * Math.PI / N, m = r * k * (i & 1 ? .76 : 1); q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * m, Math.sin(a) * m * .66); } q.closePath(); q.fill(); } }
      const m = r * (v[4] ? .66 : .8), H = []; for (let i = 0; i < [6, 14, 30, 74][v[3]]; i++) { const a = R() * 6.3, d = Math.sqrt(R()) * m; H.push([Math.cos(a) * d, Math.sin(a) * d * .6, 2 + R() * 1.6, R()]); } H.sort((a, b) => a[1] - b[1]);
      const house = (x, y, w, t) => { q.fillStyle = 'rgba(30,20,8,.35)'; q.fillRect(x - w / 2 + 1, y - .6, w + 1, 1.6); q.fillStyle = '#d9ccaa'; q.fillRect(x - w / 2, y - w * .75, w * .6, w * .75); q.fillStyle = '#a8977099'; q.fillRect(x + w * .1, y - w * .75, w * .45, w * .75); q.fillStyle = t > .55 ? '#8d4a34' : t > .25 ? '#6f5548' : '#59636b'; q.beginPath(); q.moveTo(x - w * .62, y - w * .7); q.lineTo(x - w * .3, y - w * 1.3); q.lineTo(x + w * .45, y - w * 1.3); q.lineTo(x + w * .66, y - w * .7); q.fill(); };
      const spire = (x, y, h) => { q.fillStyle = '#cdbf9d'; q.fillRect(x - 1.5, y - h * .55, 3, h * .55); q.fillStyle = '#978661'; q.fillRect(x + .3, y - h * .55, 1.2, h * .55); q.fillStyle = '#4c555d'; q.beginPath(); q.moveTo(x - 2, y - h * .55); q.lineTo(x, y - h); q.lineTo(x + 2, y - h * .55); q.fill(); };
      let sp = [[0], [0], [-m * .3, m * .35], [-m * .5, -m * .06, m * .1, m * .55]][v[3]].map((x, i) => [x, (i % 2 ? 1 : -1) * m * .12, [8, 11, 14, 17][v[3]]]); for (const h of H) { for (const p of sp.filter(p => p[1] < h[1])) spire(...p); sp = sp.filter(p => p[1] >= h[1]); house(...h); } for (const p of sp) spire(...p);
      return { c, S };
    });
  }
  let tex = null, tsea = ''; function texture() { // fond peint, saison, frontière et noms des pays, assemblés une fois
    const k = C.ch >= 6 ? 'h' : C.ch >= 4 ? 'a' : 'e'; if (tex && tsea === k || !img.complete || !img.naturalWidth) return; tsea = k; tex = tex || document.createElement('canvas'); tex.width = img.naturalWidth; tex.height = img.naturalHeight; const q = tex.getContext('2d'), T = tex.width / MW; q.drawImage(img, 0, 0); q.scale(T, T); q.translate(-X0, -Y0);
    if (k === 'h') q.drawImage(winter(), X0, Y0, MW, MH); if (k === 'a') { q.fillStyle = 'rgba(150,72,20,.13)'; q.fillRect(X0, Y0, MW, MH); }
    q.lineJoin = q.lineCap = 'round'; q.strokeStyle = 'rgba(140,30,24,.22)'; q.lineWidth = 4; q.stroke(P2.fr); q.strokeStyle = 'rgba(120,22,20,.8)'; q.setLineDash([2.6, 1.8]); q.lineWidth = .8; q.stroke(P2.fr); q.setLineDash([]); q.textAlign = 'center';
    for (const [n, la, lo, f, sea] of PAYS) { const p = px(la, lo), z = f * .62; if ('letterSpacing' in q) q.letterSpacing = z * .75 + 'px'; q.font = (sea ? 'italic ' : '700 ') + z + 'px "Old Standard TT",Georgia,serif'; q.fillStyle = sea ? 'rgba(40,44,48,.62)' : 'rgba(30,18,10,.66)'; q.fillText(n, p[0], p[1]); }
    q.setTransform(1, 0, 0, 1, 0, 0); for (const [x1, y1, x2, y2, l] of [[0, 0, 1, 0, .1], [1, 0, 0, 0, .1], [0, 0, 0, 1, .1], [0, 1, 0, 0, .1]]) { const w = tex.width, h = tex.height, G = q.createLinearGradient(x1 * w, y1 * h, x2 * w, y2 * h); G.addColorStop(0, '#0d090b'); G.addColorStop(l, 'rgba(13,9,11,0)'); q.fillStyle = G; q.fillRect(0, 0, w, h); }
  }
  let glow = null; function lueur() { // obscurité autour de la carte, lueur rouge d'un côté et bleue de l'autre
    const h = vh - inset, w = vw; if (!glow || glow.w !== w || glow.h !== h) { const G = g.createRadialGradient(w / 2, h * .56, Math.min(w, h) * .36, w / 2, h * .56, Math.max(w, h) * .74); G.addColorStop(0, 'rgba(10,6,8,0)'); G.addColorStop(.6, 'rgba(10,6,8,.42)'); G.addColorStop(1, 'rgba(8,5,8,.86)'); const T = g.createLinearGradient(0, top, 0, top + (h - top) * .34); T.addColorStop(0, 'rgba(10,6,8,.88)'); T.addColorStop(1, 'rgba(10,6,8,0)'); const L = g.createLinearGradient(0, 0, w, 0); L.addColorStop(0, 'rgba(150,18,14,.24)'); L.addColorStop(.24, 'rgba(150,18,14,0)'); L.addColorStop(.76, 'rgba(24,44,120,0)'); L.addColorStop(1, 'rgba(24,44,120,.28)'); glow = { w, h, G, T, L }; }
    for (const k of ['G', 'T', 'L']) { g.fillStyle = glow[k]; g.fillRect(0, 0, vw, vh); }
  }
  function layout() { // les médaillons s'écartent les uns des autres et restent attachés à leur lieu
    spots = list().map((b, i) => { const p = px(...POS[b]); return { b, p, x: p[0], y: p[1], big: grand(b), done: !open(b), t: i }; });
  }
  const past = () => CH.slice(0, C.ch).flatMap(c => [...c.m, ...(c.g ? [c.g] : [])]).filter(b => C.res[b]);
  const flag = (s, x, y, w, h) => { const c = s === 'F' ? ['#2b4c93', '#f3efe2', '#b52f36'] : ['#1a1a1e', '#f3efe2', '#1a1a1e']; g.strokeStyle = '#2a1c0c'; g.lineWidth = 1; g.strokeRect(x, y, w, h); if (s === 'N') { g.fillStyle = '#d9cfae'; g.fillRect(x, y, w, h); return; } c.forEach((k, i) => { g.fillStyle = k; s === 'F' ? g.fillRect(x + i * w / 3, y, w / 3 + .3, h) : g.fillRect(x, y + i * h / 3, w, h / 3 + .3); }); };
  function sword(x, y, r, a) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#e9e6da'; g.strokeStyle = '#2a2118'; g.lineWidth = 1; g.beginPath(); g.moveTo(-1.7, r * .35); g.lineTo(-1.5, -r * .72); g.lineTo(0, -r); g.lineTo(1.5, -r * .72); g.lineTo(1.7, r * .35); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#b98a2c'; g.fillRect(-r * .28, r * .35, r * .56, 2.6); g.strokeRect(-r * .28, r * .35, r * .56, 2.6); g.fillStyle = '#4a2f1c'; g.fillRect(-1.6, r * .35 + 2.6, 3.2, r * .4); g.restore(); }
  function draw() {
    if (!on) return; if (!$('sheet').hidden && document.querySelector('.camp3') && vw === innerWidth) return void setTimeout(draw, 150); // carte figée sous l'écran d'armée
    requestAnimationFrame(draw); const now = performance.now(), ez = 1 - Math.exp(-Math.min(200, now - tick) / 150); tick = now; for (const k of ['x', 'y', 'z']) cam[k] += (goal[k] - cam[k]) * ez;
    const S = cam.z, F = .86, H = vh - inset - top, K = .64 / H, C0 = cy(), end = Math.min(vh, vh - inset + 8); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#0d090b'; g.fillRect(0, 0, vw, vh); g.imageSmoothingQuality = 'medium';
    // plan incliné : la carte est tirée ligne par ligne, plus serrée vers l'horizon
    texture(); if (tex) { const T = tex.width / MW, st = 2; for (let y = 0; y < end; y += st) { const k = 1 + K * (y - C0), k2 = 1 + K * (y + st - C0); if (k < .1) continue; const a = cam.y + (y - C0) / (k * S * F), b = cam.y + (y + st - C0) / (k2 * S * F); if (b < Y0 || a > Y0 + MH) continue; const w = vw / (S * k), x = cam.x - w / 2; const x1 = Math.max(X0, x), x2 = Math.min(X0 + MW, x + w), y1 = Math.max(Y0, a); if (x2 <= x1) continue; g.drawImage(tex, (x1 - X0) * T, (y1 - Y0) * T, (x2 - x1) * T, Math.max(.5, (Math.min(b, Y0 + MH) - y1) * T), (x1 - x) * S * k, y, (x2 - x1) * S * k, st + .6); } }
    const pr = p => { const q = (p[1] - cam.y) * S * F, t = q / Math.max(.15, 1 - K * q), k = 1 + K * t; return [vw / 2 + (p[0] - cam.x) * S * k, C0 + t, k]; }, X = p => pr(p)[0], Y = p => pr(p)[1], SF = '"Old Standard TT",Georgia,serif', hits = []; g.textAlign = 'center'; g.lineJoin = 'round';
    const free = (x, y, w, h) => { const b = [x - w / 2, y - h, x + w / 2, y]; if (hits.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) return false; hits.push(b); return true; }, text = (s, x, y, f, c, h, w) => { g.font = f; g.lineWidth = w; g.strokeStyle = h; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
    // médaillons : placement à l'écran, écartés s'ils se touchent
    for (const s of spots) { s.r = s.big ? 31 : 24; s.X = X(s.p); s.Y = Y(s.p) - s.r - 12; } for (let k = 0; k < 14; k++) for (const a of spots) for (const b of spots) if (a !== b) { const dx = b.X - a.X || .5, dy = b.Y - a.Y || .5, L = s => Math.max(s.r + 8, SC(s.b).name.length * (s.big ? 5.4 : 4.6) + (s.big ? 16 : 4)), ex = L(a) + L(b) - Math.abs(dx), ey = a.r + b.r + ((dy > 0 ? a : b).big ? 42 : 30) - Math.abs(dy); if (ex > 0 && ey > 0) { if (ey < ex * 1.3) { const q = Math.sign(dy) * ey * .26; a.Y -= q; b.Y += q; } else { const q = Math.sign(dx) * ex * .26; a.X -= q; b.X += q; } } }
    for (const s of spots) { hits.push([s.X - s.r - 2, s.Y - s.r - 2, s.X + s.r + 2, s.Y + s.r + 24]); const w = SC(s.b).name.length * (s.big ? 10 : 8.4); hits.push([s.X - w / 2, s.Y + s.r, s.X + w / 2, s.Y + s.r + (s.big ? 40 : 24)]); }
    // villes
    const big = Math.min(1.25, .46 + S * .22); V.forEach((v, i) => { if (S < [2.3, 1.25, 0, 0][v[3]]) return; const p = px(v[1], v[2]), x = X(p), y = Y(p); if (x < -50 || y < -50 || x > vw + 50 || y > vh + 50) return; const t = towns[i], z = t.S * big * pr(p)[2]; g.drawImage(t.c, x - z / 2, y - z / 2, z, z); v.n = [x, y + z * .36 + 13]; });
    for (const v of V) if (v.n) { const f = [14, 15, 17, 21][v[3]], [x, y] = v.n; v.n = null; if (free(x, y + 4, v[0].length * f * .5 + 4, f + 2)) text(v[0], x, y, (v[3] > 1 ? '700 ' : '') + f + 'px ' + SF, '#1a110a', 'rgba(226,200,154,.85)', 3); }
    // batailles passées : un petit drapeau planté
    for (const b of past()) { const p = px(...POS[b]), x = X(p), y = Y(p), r = C.res[b], k = grand(b) ? 1.25 : 1; if (hits.slice(0, spots.length * 2).some(q => x > q[0] - 6 && x < q[2] && y > q[1] && y - 20 < q[3])) continue; g.fillStyle = 'rgba(20,12,4,.35)'; g.beginPath(); g.ellipse(x + 2, y + 1, 7 * k, 2.6 * k, 0, 0, 7); g.fill(); g.fillStyle = '#3a2815'; g.fillRect(x - 1, y - 24 * k, 2, 24 * k); g.globalAlpha = r.skipped ? .6 : 1; flag(r.w, x + 1, y - 24 * k, 15 * k, 10 * k); g.globalAlpha = 1; }
    // petits nuages et leur ombre
    for (let i = 0; i < 6; i++) { const q = pr([(i * 197 + now * .0035 * (1 + i % 3 * .3)) % 900 - 60, 30 + i * 97 % 460]), w = (26 + i * 11 % 16) * S * q[2]; if (q[0] < -w || q[0] > vw + w || q[1] < 0) continue; const im = MAP.smoke('b')[i & 3]; g.globalAlpha = .16; g.drawImage(MAP.smoke('n')[i & 3], q[0] - w * .4, q[1], w, w * .34); g.globalAlpha = .62; g.drawImage(im, q[0] - w / 2, q[1] - 34 - w * .2, w, w * .42); g.globalAlpha = 1; }
    lueur();
    // missions
    for (const s of spots) {
      const a = clamp((now - born - s.t * 420) / 480, 0, 1); s.a = a; if (!a) continue; const e = a === 1 ? 1 : 1 + 2.2 * (a - 1) ** 3 + 1.2 * (a - 1) ** 2, r = s.r * e, x = s.X, y = s.Y, gx = X(s.p), gy = Y(s.p), on = sel === s.b, dn = s.done;
      g.strokeStyle = '#2b1c0b'; g.lineWidth = 2; g.beginPath(); g.moveTo(gx, gy); g.lineTo(x, y); g.stroke(); g.fillStyle = '#2b1c0b'; g.beginPath(); g.ellipse(gx, gy, 5, 3, 0, 0, 7); g.fill();
      if (!dn) for (let i = 0; i < 3; i++) { const t = (now / 2600 + i / 3) % 1; g.fillStyle = `rgba(70,62,52,${.3 * (1 - t)})`; g.beginPath(); g.arc(gx + 6 + t * 10 + i * 3, gy - t * 34, 3 + t * 9, 0, 7); g.fill(); }
      g.globalAlpha = dn ? .82 : 1; if (!dn) { const q = 1 + Math.sin(now / 340 + s.t) * .5; g.fillStyle = `rgba(255,214,110,${on ? .5 : .13 + q * .12})`; g.beginPath(); g.arc(x, y, r + 7 + q * 3, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(18,10,2,.45)'; g.beginPath(); g.arc(x + 2, y + 4, r, 0, 7); g.fill(); const G = g.createLinearGradient(x, y - r, x, y + r); G.addColorStop(0, '#e2bd62'); G.addColorStop(1, '#8a5f1c'); g.fillStyle = dn ? '#8d8263' : G; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#2b1c0b'; g.lineWidth = 1.4; g.stroke();
      g.fillStyle = dn ? '#cfc4a2' : s.big ? '#5e1a1c' : '#efe2bb'; g.beginPath(); g.arc(x, y, r * .82, 0, 7); g.fill(); g.lineWidth = 1; g.stroke();
      if (dn) flag(C.res[s.b].w, x - 11, y - 7.5, 22, 15); else { if (s.big) { g.fillStyle = '#2b1c0b'; for (const k of [-1, 1]) { g.save(); g.translate(x, y + r * .5); g.rotate(k * .55); g.fillStyle = '#d8c089'; g.fillRect(-1, -r * 1.25, 2, r * 1.3); g.restore(); } g.save(); g.translate(x, y + r * .5); g.rotate(-.55); flag('F', -13, -r * 1.22, 13, 9); g.restore(); g.save(); g.translate(x, y + r * .5); g.rotate(.55); flag('P', 0, -r * 1.22, 13, 9); g.restore(); } const q = r * (s.big ? .52 : .62); sword(x, y + (s.big ? 5 : 1), q, -.75); sword(x, y + (s.big ? 5 : 1), q, .75); }
      const n = SC(s.b).name, f = s.big ? 20 : 17; if (s.big && !dn) { g.font = `${f}px "Abril Fatface",${SF}`; const w = g.measureText(n).width / 2 + 13, yy = y + r + 3; g.fillStyle = '#5e1a1c'; g.beginPath(); g.moveTo(x - w - 9, yy + 5); g.lineTo(x - w, yy); g.lineTo(x + w, yy); g.lineTo(x + w + 9, yy + 5); g.lineTo(x + w + 3, yy + 14); g.lineTo(x + w + 9, yy + 26); g.lineTo(x + w, yy + 27); g.lineTo(x - w, yy + 27); g.lineTo(x - w - 9, yy + 26); g.lineTo(x - w - 3, yy + 14); g.closePath(); g.fill(); g.strokeStyle = '#d3a74a'; g.stroke(); g.fillStyle = '#f7ecc9'; g.fillText(n, x, yy + 20); } else { g.font = `${f}px "Abril Fatface",${SF}`; const w = g.measureText(n).width / 2 + 9, yy = y + r + 3; g.fillStyle = 'rgba(18,14,11,.82)'; g.fillRect(x - w, yy, w * 2, 23); g.fillStyle = '#b9834a'; g.fillRect(x - w, yy, w * 2, 1.5); g.fillStyle = dn ? '#a89c80' : '#f0dfb2'; g.fillText(n, x, yy + 18); }
      g.globalAlpha = 1;
    }
  }
  // gestes
  const Pt = new Map(); let pin = 0, moved = 0;
  const lim = () => { goal.z = clamp(goal.z, Math.min(vw / 620, (vh - inset - top) / 420), 5); goal.x = clamp(goal.x, 20, 720); goal.y = clamp(goal.y, 10, 500); };
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (_) { } Pt.set(e.pointerId, [e.clientX, e.clientY]); pin = 0; if (Pt.size === 1) moved = 0; else moved = 99; });
  cv.addEventListener('pointermove', e => { const o = Pt.get(e.pointerId); if (!o) return; const n = [e.clientX, e.clientY]; moved += Math.hypot(n[0] - o[0], n[1] - o[1]); Pt.set(e.pointerId, n); if (Pt.size === 1 && moved > 8) { goal.x -= (n[0] - o[0]) / cam.z; goal.y -= (n[1] - o[1]) / cam.z; lim(); cam.x = goal.x; cam.y = goal.y; } else if (Pt.size === 2) { const [a, b] = [...Pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) { goal.z *= d / pin; lim(); cam.z = goal.z; } pin = d; } });
  cv.addEventListener('pointerup', e => { if (Pt.size === 1 && moved < 9) { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = spots.filter(s => s.a).map(s => [Math.hypot(s.X - x, s.Y + 8 - y) - s.r, s]).sort((a, b) => a[0] - b[0])[0]; pick(s && s[0] < 22 ? s[1].b : null); } Pt.delete(e.pointerId); pin = 0; }); cv.addEventListener('pointercancel', e => { Pt.delete(e.pointerId); pin = 0; });
  cv.addEventListener('wheel', e => { e.preventDefault(); goal.z *= Math.exp(-e.deltaY * .0015); lim(); }, { passive: false });
  function focus() { const c = $('wcard'), wide = innerWidth >= 900 || innerHeight <= 520; inset = wide ? 0 : c.offsetHeight + $('wnav').offsetHeight; top = document.querySelector('#world header').offsetHeight; const L = (sel ? [sel] : list()).map(b => px(...POS[b])), a = L.map(p => p[0]), b = L.map(p => p[1]), w = Math.max(...a) - Math.min(...a), h = Math.max(...b) - Math.min(...b); goal.z = clamp(Math.min((vw - 150) / (w || 1), (vh - inset - top - 135) / (h || 1)), .6, sel ? Math.max(2.6, Math.min(cam.z, 3.6)) : 3.3); goal.x = (Math.max(...a) + Math.min(...a)) / 2; goal.y = (Math.max(...b) + Math.min(...b)) / 2 - 12 / goal.z; lim(); }

  // ---------- Écran ----------
  const stars = x => '★'.repeat(Math.floor(x + .01)) + '☆'.repeat(3 - Math.floor(x + .01));
  const art = (b, c) => { const a = window.TABLEAUX && TABLEAUX[b]; return a ? `<figure class="${c || ''}"><img src="tableaux/${b}.webp" alt="${a[0]}" loading="lazy"><figcaption>${a[1]}</figcaption></figure>` : ''; };
  function show(fresh) {
    document.body.className = 'camp ' + C.player; if (!on) { on = true; P2.fr || (P2 = { fr: PA(GEO.fr), nb: PA(GEO.nb) }); towns || paintTowns(); requestAnimationFrame(draw); } sel = null; layout(); size(); panel(); focus(); born = performance.now() - (fresh ? 0 : 9999); if (fresh) { const z = goal.z; cam.x = goal.x; cam.y = goal.y; cam.z = z * .72; } else Object.assign(cam, goal);
    if (ended()) return; if (notes) { after(); return; } if (C.seen < C.ch) dispatch();
  }
  const hide = () => { on = false; };
  function dispatch() { const c = ch(); C.seen = C.ch; store(); GAME.sheet(`<div class="dep"><small>Dépêche du ${c.d}</small><h2>${c.n[0]}</h2><p>${c.n[1]()}</p></div>${C.infl ? `<p>Ta réputation et tes appuis t’ouvrent des portes : <b>+${C.infl}</b> ${C.infl > 1 ? 'points politiques' : 'point politique'}.</p>` : ''}${C.dep ? `<p>Des brigades quittent la campagne. Tu récupères : ${[C.dep.m && `<b>${nf(C.dep.m)}</b> armes et équipements en réserve`, C.dep.r && `<b>${nf(C.dep.r)}</b> recrues`, C.dep.f && `<b>${C.dep.f}</b> ${C.dep.f > 1 ? 'officiers' : 'officier'}`].filter(Boolean).join(', ')}.</p>` : ''}<p><b>${c.t}</b> : ${c.m.length > 1 ? c.m.length + ' missions s’ouvrent' : 'une mission s’ouvre'} sur la carte.${c.g ? ` Chacune prépare la grande bataille du chapitre, ${SC(c.g).name}.` : ' Ensuite viendra l’armistice.'}</p><div class="btns"><button class="go" data-go="1">Voir la carte</button></div>`); }
  function after() { const o = notes, sc = SC(o.b), me = o.w === C.player, t = fxText(o.b, o.w); notes = null; GAME.sheet(`${art(o.b)}<h2>${sc.name} : ${o.w === 'N' ? 'indécis' : me ? 'victoire' : 'défaite'}</h2><div class="res">${o.l.map(x => `<span>${x}</span>`).join('')}</div>${o.t ? `<p>${o.t}</p>` : ''}${t && o.w !== 'N' ? `<p>Conséquence : ${t}.</p>` : ''}${o.o && o.o.length ? `<h3>Tes officiers</h3><ul class="ofl">${o.o.slice(0, 6).join('')}${o.o.length > 6 ? `<li>Et ${o.o.length - 6} ${o.o.length > 7 ? 'autres' : 'autre'}.</li>` : ''}</ul>` : ''}<p>${C.rep <= 0 ? 'Ta réputation est ruinée. Le ministère te retire ton commandement.' : C.rep < 25 ? 'Attention : à zéro de réputation, tu perds ton commandement.' : 'Les recrues attendent au camp. Complète tes unités avant le prochain combat.'}</p><div class="btns"><button data-army="army">Mon armée</button><button data-army="armes">Armes</button><button class="go" data-go="1">Suite</button></div>`); }
  function pick(b) { if (ended()) return; sel = b && open(b) ? b : null; if (b && !open(b)) { const r = C.res[b]; GAME.sheet(`${art(b)}<h2>${SC(b).name}</h2><p>${SC(b).ends[r.w][1]}</p><p>Pertes : ${nf(r.F)} Français et ${nf(r.P)} Allemands.</p><div class="btns"><button class="go" data-close>Fermer</button></div>`); } panel(); focus(); $('wcard').scrollTop = 0; }
  const men = (b, s) => { const e = effects(b); return [...SC(b).oob, ...e.add].filter(o => o[0] === s).reduce((a, o) => a + homme(s, o) * e.men[s], 0); };
  const avoir = () => [[Math.round(C.rep), 'réputation'], [nf(C.rec), 'recrues'], [nf(C.arg), fr() ? 'francs' : 'thalers'], [C.off, C.off > 1 ? 'officiers' : 'officier'], [C.pol, 'politique'], [C.sci, C.sci > 1 ? 'études' : 'étude']].map(([v, n]) => `<span><b>${v}</b>${n}</span>`).join('');
  // les quatre entrées du camp, toujours sous le pouce : sur la carte, devant une mission et dans le camp
  const NAV = [['army', 'Armée', '<path d="M4 3h16v10c0 5-4 7-8 9-4-2-8-4-8-9z"/><path d="M7 15L17 6"/>'], ['armes', 'Armes', '<path d="M4 20l5-5M8 16L20 4M13 11l2 3M20 4v3"/><path d="M4 4l16 16"/>'], ['tec', 'Techno', '<path d="M12 5C9 3 6 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1zM12 5v15"/>'], ['pol', 'Politique', '<path d="M3 9l9-6 9 6zM5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>']];
  const alerte = k => k === 'army' ? dons() : k === 'tec' ? ARS.TECHS.filter(t => etat(t) === 'pos' && C.sci >= t.c).length : k === 'pol' ? ARS.APPUIS.filter(a => !C.app.includes(a.id) && !(a.ch > C.ch) && C.pol >= a.c).length + ARS.RENFORTS[C.player].filter(q => !C.renf.includes(q.n) && !(q.ch > C.ch) && C.pol >= q.c).length : 0;
  const nav = (at, cur) => NAV.map(([k, n, p]) => { const w = alerte(k); return `<button data-${at}="${k}" class="${cur === k ? 'on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${n}${w ? `<i aria-label="${w} à voir">${w}</i>` : ''}</button>`; }).join('');
  const dons = () => roster().filter(u => ARS.attente(rec(C.player, u.name).o || neuf()) > 0).length;
  function panel() {
    const c = ch(), me = C.player; $('wdate').textContent = ended() && C.rep > 0 ? '28 janvier 1871' : sel ? SC(sel).date : c.d; $('wres').innerHTML = avoir(); $('wnav').innerHTML = nav('w', ''); $('wnav').hidden = ended();
    document.body.classList.toggle('sel', !!sel); if (ended()) return finale(); const left = c.m.filter(open).length;
    if (!sel) { $('wcard').innerHTML = `<small>Chapitre ${C.ch + 1} sur ${CH.length}</small><h2>${c.t}</h2><div class="ml">${list().map(b => `<button data-pick="${b}" class="${grand(b) ? 'gr' : ''} ${open(b) ? '' : 'ok'}"><b>${SC(b).name}</b><small>${open(b) ? (grand(b) ? 'Grande bataille' : 'Mission') + ', ' + SC(b).date.replace(/ 187\d/, '') : C.res[b].w === 'N' ? 'Indécis' : C.res[b].w === me ? 'Victoire' : 'Défaite'}</small></button>`).join('')}</div><div class="btns">${c.g ? '' : '<button data-w="end">Attendre l’armistice</button>'}</div>`; return; }
    const sc = SC(sel), e = effects(sel), G = GAIN[sel], s = GAME.saved(), re = s && s.G.camp != null && C.cur === sel, big = grand(sel), t = !big && fxText(sel, me);
    $('wcard').innerHTML = `${art(sel)}<button class="x" data-w="back" aria-label="Fermer">×</button><small>${big ? 'Grande bataille' : 'Mission'}, ${sc.date}</small><h2>${sc.name}</h2><p>${sc.ctx || ''}</p>
      <div class="fo"><span class="F"><b>${nf(Math.round(men(sel, 'F') / 100) * 100)}</b> Français</span><span class="P"><b>${nf(Math.round(men(sel, 'P') / 100) * 100)}</b> Allemands</span></div>
      <p><b>Objectif :</b> ${sc.goals[me]}</p>${e.n.length ? '<ul>' + e.n.map(([k, x]) => `<li class="${k === me ? 'up' : 'dn'}">${x}</li>`).join('') + '</ul>' : ''}
      ${issues(sel, G, big)}${t ? `<p><b>Avantage :</b> ${t}.</p>` : ''}${big && left ? `<p class="wa">${left > 1 ? left + ' missions restent ouvertes. Elles disparaîtront' : 'Une mission reste ouverte. Elle disparaîtra'} si tu livres cette bataille.</p>` : ''}
      <div class="btns"><button class="go" data-w="${re ? 'resume' : 'fight'}">${re ? 'Reprendre la bataille' : 'Livrer bataille'}</button>${big ? '<button data-w="hist">Suivre l’histoire<small>sans combattre</small></button>' : ''}</div>`;
  }
  function issues(b, G, big) { // ce que rapporte chaque issue, sur trois colonnes
    const u = b === 'buze' ? 20 : big ? 14 : 7, L = [['Victoire', 1, u], ['Indécis', .5, big ? -2 : 0], ['Défaite', .2, big ? -7 : -3]]; for (const l of L) if (l[2] < 0) l[2] = Math.round(l[2] * ARS.gen(C, 'def'));
    return `<div class="iss">${L.map(([n, f, d], i) => `<div><b>${n}</b><span>${nf(gain(b, i).rec)}<small>recrues</small></span><span>${nf(gain(b, i).arg)}<small>${fr() ? 'francs' : 'thalers'}</small></span><span>${gain(b, i).off}<small>officiers</small></span>${b === 'buze' ? '' : `<span>${gain(b, i).pol}<small>politique</small></span><span>${gain(b, i).sci}<small>études</small></span>`}<span class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}<small>réputation</small></span></div>`).join('')}</div>`;
  }
  function finale() {
    const f = C.will.F, p = C.will.P, w = f <= 0 ? 'P' : p <= 0 ? 'F' : f > p + 12 ? 'F' : f < 25 || p > f + 12 ? 'P' : 'N', me = w === C.player; let h;
    if (C.rep <= 0) h = '<h2>Relevé de ton commandement</h2><p>Trop de défaites. Un autre général prend ta place, et la guerre continue sans toi.</p>';
    else { const X = { F: ['La France impose la paix', 'Les armées de la République tiennent encore. Bismarck préfère négocier : la France garde l’Alsace et la Lorraine.'], P: ['L’Empire allemand est né', 'Paris a faim et les armées de secours sont battues. La France cède l’Alsace et une partie de la Lorraine, et paie cinq milliards de francs.'], N: ['Une paix sans vainqueur', 'Les deux pays sont épuisés. Un congrès européen fixe la frontière, et chacun prépare déjà la revanche.'] }[w]; h = `<h2>${w === 'N' ? '' : me ? 'Victoire : ' : 'Défaite : '}${X[0]}</h2><p>${X[1]}</p>`; }
    const R = Object.values(C.res).filter(r => !r.skipped); $('wcard').innerHTML = h + `<p>${R.filter(r => r.w === C.player).length} victoires en ${R.length} combats. Pertes : ${nf(C.loss.F)} Français et ${nf(C.loss.P)} Allemands.</p><div class="btns"><button class="go" data-w="home">Nouvelle campagne</button></div>`;
  }
  const finish = o => { C.cur = null; next(o.b); store(); PARTIES.ote('b'); notes = o; const k = C.seen < C.ch; show(k); };
  $('wcard').onclick = $('wnav').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.pick) return pick(b.dataset.pick); const a = b.dataset.w;
    if (a === 'back') pick(null); if (NAV.some(n => n[0] === a)) { vue.v = a; vue.u = null; army(); } if (a === 'end') { const m = ch().m.find(open); if (m) { const h = SC(m).hist; settle(m, h.w, h.F, h.P, null, true); } chapitre(); store(); show(); }
    if (a === 'fight') { hide(); C.cur = sel; store(); GAME.play(sel, C.player, C.level, modFor(sel), Object.values(C.res).filter(r => r.played).length); } if (a === 'resume') { hide(); GAME.resume(); }
    if (a === 'hist') { const sc = SC(sel); GAME.sheet(`<h2>Laisser l’histoire décider ?</h2><p>${sc.name} se terminera comme le ${sc.date} : ${sc.hist.w === 'F' ? 'victoire française' : sc.hist.w === 'P' ? 'victoire allemande' : 'combat indécis'}, environ ${nf(sc.hist.F)} pertes françaises et ${nf(sc.hist.P)} allemandes.</p><div class="btns"><button data-h="1" class="go">Oui, avancer</button><button data-close>Non</button></div>`); }
    if (a === 'home') { PARTIES.efface(PARTIES.cur); C = null; hide(); GAME.menu(); }
  };
  $('wmenu').onclick = () => GAME.sheet('<h2>La guerre de 1870</h2><p>Touche un médaillon sur la carte pour voir une mission. Les missions rapportent des renforts et préparent la grande bataille du chapitre, le médaillon rouge.</p><p>Ta réputation monte avec les victoires et baisse avec les défaites. À 60 ou plus, elle rapporte un point politique par chapitre. À zéro, tu perds ton commandement.</p><p>Les quatre boutons du bas restent toujours là. <b>Armée :</b> touche une brigade pour choisir son effectif, son chef et ses armes. <b>Armes :</b> achète les armes débloquées pour toute l’armée d’un geste, ou brigade par brigade. L’argent vient de chaque bataille, avec une prime pour les pertes ennemies. <b>Techno :</b> les études débloquent de nouvelles armes. <b>Politique :</b> les points gagnés au combat achètent appuis, renforts et faveurs.</p><p>La partie est enregistrée sur cet appareil à chaque étape, dans son propre emplacement.</p><div class="btns"><button data-close class="go">Continuer</button><button data-parties="1">Mes parties</button><button data-home="1">Accueil</button></div>' + (facile() ? '<p>Difficulté : <b>facile</b>.</p>' : '<div class="btns"><button data-facile="1">Passer cette campagne en facile<small>points offerts tout de suite, gains bien plus rapides</small></button></div>'));
  // ---------- Le camp : armée, technologies, politique ----------
  const vue = { f: {}, s: 'a', msg: '', av: null, p: 'app', a: 'inf', o: '', v: 'army', c: '', u: null, t: 'tir', y: 0 }, ico = { inf: 'Infanterie', cav: 'Cavalerie', art: 'Artillerie', mit: 'Mitrailleuses' }, SI = () => C.player === 'F' ? 0 : 1;
  const puces = f => { const L = ARS.dire(f); return L.length ? `<span class="pu">${L.map(([t, ok]) => `<i class="${ok ? 'up' : 'dn'}">${t}</i>`).join('')}</span>` : ''; };
  const verrou = a => a.t && !C.tech.includes(a.t) ? 'Technologie : ' + ARS.tech(a.t).n[SI()] : a.ch > C.ch ? 'À partir du ' + CH[a.ch].d : '';
  const avenir = n => CH.slice(C.ch).flatMap(c => [...c.m, c.g]).filter(b => b && open(b) && [...SC(b).oob, ...effects(b).add].some(o => o[0] === C.player && o[3] === n)).length;
  const barreX = o => { const l = ARS.niveau(o), a = ARS.SEUILS[l - 1], b = ARS.SEUILS[l]; return `<div class="bar x2"><i style="width:${b ? 100 * (o.x - a) / (b - a) : 100}%"></i></div>`; };
  const dz = () => document.querySelector('#sheet .cs') || $('sheet').firstChild; // zone qui défile
  // images d'époque : im('a-cha') ; rien si l'image n'existe pas
  const im = (k, c) => { const I = window.IMAGES && IMAGES[k]; return I ? `<img class="im ${c || ''} ${I[2] || 'ob'}" src="img/${I[3] || k}.webp" alt="${I[0]}" loading="lazy">` : ''; };
  const imCote = (k, c) => im(k + '-' + C.player, c) || im(k, c);
  function army() {
    const v = vue.v;
    GAME.sheet(`<div class="camp3 ${C.player}"><header><button class="x" data-close aria-label="Fermer">×</button><h2>${{ army: 'Mon armée', armes: 'Armes et matériel', tec: 'Technologies', pol: 'Politique' }[v]}</h2><div class="res">${avoir()}</div></header><div class="cs">${v === 'armes' ? armurerie() : v === 'tec' ? techno() : v === 'pol' ? politique() : vue.u ? brigade() : liste()}</div><nav>${nav('v', v)}</nav></div>`);
    const o = document.querySelector('.cl .on'); if (o) { const l = o.parentNode; l.scrollLeft = o.offsetLeft - l.offsetLeft - (l.clientWidth - o.offsetWidth) / 2; }
  }
  // ---------- Écran d'armée : corps à gauche, brigades en cartes, fiche du corps ----------
  const PATCH = { inf: '<path d="M7 27L25 7M10 30l4-4M20 6l7 0 0 7"/>', cav: '<path d="M8 28C20 26 27 18 26 6M8 28l-2-4M6 24l6 6"/>', art: '<path d="M5 22L25 11l3 5L9 27z"/><circle cx="14" cy="26" r="6"/>', mit: '<path d="M6 20l20-9M7 23l20-9M8 26l20-9"/><circle cx="13" cy="27" r="5"/>' };
  const ecu = (t, xp) => `<span class="ecu"><svg viewBox="0 0 34 40" aria-hidden="true"><path d="M2 3h30v22c0 7-8 11-15 13C10 36 2 32 2 25z" class="f"/><g>${PATCH[t]}</g></svg><i>${'★'.repeat(Math.floor(xp + .01))}</i></span>`;
  const galon = l => `<span class="gal" aria-label="Officier niveau ${l}">${l < 3 ? '<b></b>'.repeat(l) : '★'.repeat(l - 2)}</span>`, pieces = (u, k) => can(u) ? [nbU(u, u.full * k), 'pièces'] : [nf(u.full * k), 'hommes'];
  const generalCorps = q => ARS.portrait(C.player, { n: q.chief || q.corps, x: 999, s: [], k: 0 }, 'corps');
  function liste() {
    const me = C.player, R = roster(), cs = [...new Map(R.map(u => [u.corps, u])).values()]; if (!cs.some(q => q.corps === vue.c)) vue.c = cs[0].corps;
    const U = R.filter(u => u.corps === vue.c), fo = u => clamp(rec(me, u.name).r, .3, 1), som = t => U.filter(u => t.includes(u.type)).reduce((a, u) => a + u.full * fo(u), 0), q = cs.find(z => z.corps === vue.c), bas = U.filter(u => fo(u) < .85), ncc = U.reduce((a, u) => a + cost(u), 0);
    const carte = u => { const r = rec(me, u.name), k = fo(u), o = chef(me, u.name), [n, m] = pieces(u, k), A = ARS.arme(me, u, r.w); return `<button class="bc ${k < .6 ? 'bas' : ''}" data-u="${u.name}">${ecu(u.type, r.xp)}<span class="bn"><small>${u.name}</small><b>${n}</b><em>${m}</em></span>${galon(ARS.niveau(o))}<span class="bar"><i style="width:${k * 100}%"></i></span><span class="bw">${imCote('a-' + A.id)}<small>${A.n}${[1, 2].map(e => mis(u, e, r)).filter(Boolean).map(a => ' + ' + a.n).join('')}</small></span>${ARS.attente(o) > 0 ? '<span class="don">Don à choisir</span>' : ''}</button>`; };
    const div = [['inf', 'Infanterie'], ['cav', 'Cavalerie'], ['art mit', 'Artillerie']].map(([t, n]) => { const L = U.filter(u => t.split(' ').includes(u.type)); return L.length ? `<h3><span>${n}</span><small>${t === 'art mit' ? Math.round(som('art mit'.split(' ')) / 25) + ' pièces' : nf(som([t])) + ' hommes'}</small></h3><div class="bg">${L.map(carte).join('')}</div>` : ''; }).join('');
    return `<div class="org"><div class="cl">${cs.map((z, i) => `<button data-tab="${i}" class="${z.corps === vue.c ? 'on' : ''}">${generalCorps(z)}<span><b>${z.corps}</b><small>${z.chief || 'Appuis politiques'}</small></span></button>`).join('')}</div>
      <aside class="fc"><div class="ft">${generalCorps(q)}<div><h2>${q.corps}</h2><small>${q.chief ? 'Commandé par ' + q.chief : 'Obtenus par tes points politiques'}</small></div></div>
        <div class="fs"><span><b>${nf(som(['inf', 'cav']))}</b><small>hommes</small></span><span><b>${Math.round(som(['art', 'mit']) / 25)}</b><small>pièces</small></span><span><b>${U.length}</b><small>${U.length > 1 ? 'unités' : 'unité'}</small></span></div>
        <div class="rc"><h4>À recompléter</h4>${bas.length ? `<p>${bas.map(u => `${u.name} <b>${Math.round(fo(u) * 100)} %</b>`).join(', ')}</p>` : '<p>Aucune unité affaiblie.</p>'}</div>
        <div class="btns"><button data-cc="1" ${ncc < 20 || C.rec < 1 ? 'disabled' : ''}>Compléter ce corps<small>${ncc < 20 ? 'au complet' : nf(Math.min(ncc, C.rec)) + ' recrues, armes en plus'}</small></button><button data-all="1" ${C.rec < 1 ? 'disabled' : ''}>Toute l’armée<small>les plus faibles d’abord</small></button></div></aside>
      <div class="dv">${div}</div></div>`;
  }
  // barres comparatives d'une arme, comme à l'armurerie
  function mesures(u, f, g) { // g : arme de comparaison, marquée d'un trait
    const b = MLT.RANGE[C.player][u.type], R = f.rb || b * (f.r || 1), mx = { inf: 1250, cav: 700, art: 4900, mit: 1900 }[u.type], P = u.type === 'cav' && !f.rb ? 0 : (f.p || 1) / 1.8, choc = u.type === 'inf' || u.type === 'cav', L = [['Portée', R / mx, R ? nf(Math.round(R / 10) * 10) + ' m' : 'aucune', g && (g.rb || b * (g.r || 1)) / mx], ['Feu', P, '', g && (u.type === 'cav' && !g.rb ? 0 : (g.p || 1) / 1.8)], [choc ? 'Choc' : 'Mobilité', (choc ? f.ml || 1 : f.sp || 1) / 1.35, '', g && (choc ? g.ml || 1 : g.sp || 1) / 1.35]];
    return `<span class="ms">${L.map(([n, v, t, z]) => `<span><small>${n}</small><i><u style="width:${clamp(v * 100, 0, 100)}%"></u>${z ? `<s style="left:${clamp(z * 100, 0, 100)}%"></s>` : ''}</i>${t ? `<em>${t}</em>` : ''}</span>`).join('')}</span>`;
  }
  // ---------- Effectif d'une brigade, au doigt ----------
  const vise = u => { const [a, b] = limites(u); return clamp(vue.n == null ? nbU(u, u.full) : vue.n, a, b); }, mot = u => can(u) ? 'pièces' : 'hommes';
  function choix(u) { // bouton qui applique l'effectif choisi, avec son prix
    const v = vise(u), n = nbU(u, pres(u)), h = can(u) ? v * 25 : v, d = Math.round(h - pres(u)); if (v === n) return `<button disabled>${nf(n)} ${mot(u)}<small>effectif actuel</small></button>`;
    if (v < n) return `<button class="go" data-eff="1">Réduire à ${nf(v)} ${mot(u)}<small>${nf(-d)} recrues rentrent au camp</small></button>`;
    let m = maxi(u, d); if (can(u) && m < d) m = Math.floor(m / 25) * 25; if (m < 1) return `<button disabled>Porter à ${nf(v)} ${mot(u)}<small>${C.rec < (can(u) ? 25 : 1) ? 'plus de recrues' : 'pas assez d’argent pour leurs armes'}</small></button>`; const c = cout(u, m);
    return `<button class="go" data-eff="1">Porter à ${nf(m < d ? nbU(u, pres(u) + m) : v)} ${mot(u)}<small>${nf(m)} recrues${c ? ', ' + somme(c) + ' d’armes' : ''}${m < d ? ', ton maximum' : ''}</small></button>`;
  }
  const reglage = (u, same) => { const [a, b, p] = limites(u), v = vise(u), n = nbU(u, pres(u)); return `<h3>Effectif</h3><div class="eff"><div class="ev"><button data-pas="-1" aria-label="Moins">−</button><span><b id="effv">${nf(v)}</b> ${mot(u)}<small>${nf(n)} ${can(u) ? 'présentes' : 'présents'}${n < nbU(u, u.full) ? ' sur ' + nf(nbU(u, u.full)) : ''}</small></span><button data-pas="1" aria-label="Plus">+</button></div><input id="effr" type="range" min="${a}" max="${b}" step="${p}" value="${v}" aria-label="Effectif"><div class="li"><small>${nf(a)}</small><small>${nf(b)}</small></div><div class="btns" id="effb">${choix(u)}</div>${same ? `<div class="btns"><button data-effc="1">Même effectif pour ${same > 1 ? `les ${same} autres unités` : 'l’autre unité'} du corps<small>${ico[u.type].toLowerCase()}, tant qu’il reste des recrues</small></button></div>` : ''}</div>`; };
  document.addEventListener('input', e => { if (e.target.id !== 'effr') return; vue.n = +e.target.value; const u = roster().find(q => q.name === vue.u); if (u) { $('effv').textContent = nf(vise(u)); $('effb').innerHTML = choix(u); } });
  function brigade() {
    const me = C.player, u = roster().find(q => q.name === vue.u); if (!u) { vue.u = null; return liste(); } const r = rec(me, u.name), o = chef(me, u.name), l = ARS.niveau(o), w = ARS.attente(o), A = ARS.arme(me, u, r.w), b = ARS.SEUILS[l], av = avenir(u.name), tot = puces(ARS.effets(me, u, r, C)), same = roster().filter(q => q.corps === u.corps && q.type === u.type && q.name !== u.name).length;
    const seul = kit => { // vignettes et fiche d'une seule brigade
      const L = offre(u, kit), cur = mis(u, kit), prixA = a => a === cur ? 0 : frais(u, a, kit), p = PX[kit], v = vue.f[p] && L.find(a => p + a.id === vue.f[p]) || cur || L[0], c = prixA(v), why = v === cur ? '' : verrou(v);
      return `<div class="tuiles">${L.map(a => tuile(p + a.id, a, a === cur ? 'en service' : verrou(a) ? '' : prixTxt(prixA(a), a, kit), a === v, a === cur, verrou(a), prixA(a) > C.arg)).join('')}</div>
        <div class="fic">${fiche(p, v, u, kit ? null : A, kit)}<div class="btns">${v === cur ? kit ? `<button data-ote="${u.name}" data-em="${kit}">Retirer<small>part en réserve</small></button>` : '<button disabled>En service</button>' : why ? deblo(v) : `<button class="go" data-met="${p + v.id}" ${c > C.arg ? 'disabled' : ''}>${c ? 'Acheter pour' : 'Équiper'} ${u.name}<small>${c > C.arg ? 'il manque ' + somme(c - C.arg) : prixTxt(c, v, kit)}</small></button>`}</div></div>`; };
    return `<div class="fbr"><button class="ret" data-u="">‹ ${u.corps}</button><div class="ht">${ecu(u.type, r.xp)}<h2>${u.name}</h2></div><p>${ico[u.type]}, ${u.corps}. ${av > 1 ? `Encore ${av} combats possibles.` : 'Son dernier combat possible.'}</p>
      ${vue.msg ? `<p class="up">${vue.msg}</p>` : ''}${reglage(u, same)}
      <div class="of">${ARS.portrait(me, o, u.name)}<div><b>${titre(o)}</b><small>${ARS.RANGS[l - 1]}, niveau ${l}${b ? `. ${o.x} / ${b} d’expérience` : '. Niveau maximal'}</small>${barreX(o)}${o.s.length ? `<div class="dn3">${o.s.map(id => `<span><b>${ARS.don(id).n}</b>${puces(ARS.don(id).fx)}</span>`).join('')}</div>` : ''}</div></div>
      ${w > 0 ? `<h3>Choisis un don pour ${titre(o)}</h3><div class="its">${ARS.choix(o, u.type, u.name).map(d => `<button class="it neuf" data-don="${d.id}"><b>${d.n}</b>${puces(d.fx)}</button>`).join('')}</div>` : ''}
      ${b ? `<div class="btns c1"><button data-etm="1" ${C.off < 1 ? 'disabled' : ''}>Renforcer son état-major<small>1 officier : +80 d’expérience</small></button></div>` : ''}
      <h3>Arme</h3>${seul(0)}
      <h3>Corps à corps</h3>${seul(2)}
      <h3>Matériel, un seul à la fois</h3>${seul(1)}
      ${tot ? `<h3>Au combat, en tout</h3><p>${tot}</p>` : ''}${same ? `<div class="btns c1"><button data-same="1">Équiper de même tout le corps<small>${same} ${same > 1 ? 'autres unités' : 'autre unité'}, ${ico[u.type].toLowerCase()}</small></button></div>` : ''}</div>`;
  }
  // ---------- Armurerie : on choisit une arme, puis on la donne à toute l'armée ou brigade par brigade ----------
  const stock = kit => { // armes ou matériels possibles pour le type choisi, avec les brigades concernées
    const me = C.player, M = new Map(); for (const u of roster()) if (u.type === vue.a) for (const a of offre(u, kit)) { const q = M.get(a.id) || { a, kit, L: [] }; M.set(a.id, q); const K = mis(u, kit); q.L.push({ u, on: K === a, c: K === a ? 0 : frais(u, a, kit), n: nbU(u, pres(u)), pris: kit && K && K.id !== a.id }); }
    return [...M.values()];
  };
  // brigades à équiper, dans la limite de l'argent : d'abord les moins chères, puis celles qui ont le plus de combats devant elles
  const lot2 = (q, corps) => { const kit = q.kit; let m = C.arg, st = dispo(q.a, kit), L = []; for (const z of q.L.filter(z => !z.on && !z.pris && (!corps || z.u.corps === corps)).sort((a, b) => a.c - b.c || avenir(b.u.name) - avenir(a.u.name))) { const c = frais(z.u, q.a, kit, z.n, st); if (c <= m) { m -= c; st = Math.max(0, st - z.n); L.push(z); } } return { L, c: C.arg - m }; };
  const prixTxt = (c, a, kit) => c > 0 ? somme(c) : a && dispo(a, kit) ? 'en réserve' : 'gratuit';
  // vignette : image, nom, prix ; un toucher ouvre la fiche, rien n'est dépensé
  const tuile = (id, a, sous, sel, on, why, cher) => `<button data-f="${id}" class="tu ${sel ? 'sel' : ''} ${on ? 'on' : ''} ${why && !on ? 'fer' : ''} ${cher && !on ? 'cher' : ''}">${imCote(id)}<b>${a.n}</b><small>${why && !on ? '<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M1 6h10v7H1zM3 6V4a3 3 0 0 1 6 0v2" /></svg>' + (a.ch > C.ch ? 'chapitre ' + (a.ch + 1) : 'à étudier') : sous}</small></button>`;
  const fiche = (p, a, u, cur, kit) => `<h2>${a.n}</h2>${p === 'a-' ? mesures(u, a.fx, cur && cur !== a ? cur.fx : null) : ''}${puces(a.fx) || (p === 'a-' ? '<span class="pu"><i class="nu">arme de référence</i></span>' : '')}${pu(u, a, kit) ? `<p class="px">${somme(pu(u, a, kit))} ${can(u) ? 'la pièce' : 'par homme'}${dispo(a, kit) ? `. <b>${nf(dispo(a, kit))}</b> en réserve, à prendre sans payer` : ''}.</p>` : ''}<details><summary>Son histoire</summary><p>${a.h}</p></details>`;
  // bouton qui débloque une arme : étudie d'un coup toutes les technologies qui manquent
  function deblo(a) {
    const L = a.t ? ARS.chemin(a.t, C.tech) : [], c = L.reduce((n, t) => n + t.c, 0), tard = Math.max(a.ch || 0, ...L.map(t => t.ch || 0)), tout = C.sci >= c && !L.some(t => t.ch > C.ch);
    return `${L.length ? `<button class="${tout ? 'go' : ''}" data-chaine="${a.t}" ${tout ? '' : 'disabled'}>Étudier ${L.map(t => t.n[SI()]).join(', ')}<small>${c} études, tu en as ${C.sci}</small></button>` : ''}${tard > C.ch ? `<p class="ver">Disponible à partir du ${CH[tard].d}, chapitre ${tard + 1}.</p>` : ''}`;
  }
  // meilleur achat possible, encore et encore, jusqu'à épuiser l'argent
  function mieux(type) {
    const me = C.player, U = roster().filter(u => !type || u.type === type); let n = 0; const faits = new Set();
    for (let g = 0; g < 300; g++) {
      let best = null; for (const u of U) { const poids = pres(u) * (u.type === 'inf' ? 1 : u.type === 'cav' ? 1 : 3) * Math.min(3, avenir(u.name)); if (!poids) continue;
        for (const k of [0, 1, 2]) for (const a of offre(u, k)) { const cur = mis(u, k); if (a === cur || verrou(a)) continue; const c = frais(u, a, k), v = ARS.valeur(u.type, a.fx) - (cur ? ARS.valeur(u.type, cur.fx) : 0); if (v < .012 || c > C.arg) continue; const s = poids * v / Math.max(.3 * M(), c); if (!best || s > best.s) best = { s, u, a, k }; } }
      if (!best || !equiper(best.u, best.k, best.a.id)) break; n++; faits.add(best.u.name);
    } return faits.size;
  }
  const geste = (f, t) => { const av = { arg: C.arg, rec: C.rec, stk: JSON.stringify(C.stk), units: JSON.stringify(C.units) }, n = f(); vue.av = n ? av : null; vue.msg = n ? `${n} ${t || (n > 1 ? 'brigades équipées' : 'brigade équipée')}, ${C.arg < av.arg ? somme(av.arg - C.arg) + ' dépensés' : 'sans rien dépenser'}.` : 'Rien à améliorer avec ce qu’il te reste.'; };
  function armurerie() {
    const me = C.player, R = roster(), T = ['inf', 'cav', 'art', 'mit'].filter(t => R.some(u => u.type === t)); if (!T.includes(vue.a)) vue.a = T[0]; const kit = EM(vue.s + '-'), p = PX[kit], S = stock(kit), dis = q => !verrou(q.a);
    const q = S.find(z => p + z.a.id === vue.f[p]) || S.find(z => dis(z) && lot2(z).L.length && ARS.valeur(vue.a, z.a.fx) > .012) || S[0], a = q.a, why = verrou(a), l = lot2(q), n = q.L.filter(z => z.on).length, cs = [...new Set(q.L.map(z => z.u.corps))];
    const tri = [...S].sort((x, y) => !dis(x) - !dis(y)), pr = z => { const L = z.L.filter(b => !b.on), P = L.map(b => b.c), T = c => prixTxt(c, z.a, kit), nb = z.L.length - L.length; return nb ? `${nb} sur ${z.L.length}` : !P.length ? '' : Math.min(...P) === Math.max(...P) ? T(P[0]) : Math.min(...P) ? `dès ${T(Math.min(...P))}` : T(0); };
    const brig = z => { const K = mis(z.u, kit); const rend = z.on && (kit || a !== ARS.base(me, z.u)), px = prixTxt(z.c, a, kit); return `<button data-eq="${p + a.id}" data-br="${z.u.name}" class="${z.on ? 'on' : ''}" ${z.on ? rend ? '' : 'disabled' : why || z.c > C.arg ? 'disabled' : ''}><b>${z.u.name}</b><small>${z.on ? rend ? 'équipée, toucher pour retirer' : 'équipée' : kit ? K ? K.n + ' en place, ' + px : px : `${K.n}, ${px}`}</small></button>`; };
    return `<div class="fbr arm"><div class="ty">${T.map(t => `<button data-ty="${t}" class="${t === vue.a ? 'on' : ''}">${ico[t]}</button>`).join('')}</div>
      <div class="mx"><div class="btns"><button class="go" data-mieux="1" ${C.arg >= M() / 20 ? '' : 'disabled'}>Équiper toute l’armée au mieux<small>${C.arg >= M() / 20 ? `le jeu achète pour toi, jusqu’à ${somme(C.arg)}` : 'plus d’argent : chaque bataille en rapporte'}</small></button></div>${vue.msg ? `<p>${vue.msg}${vue.av ? ' <button data-undo="1">Annuler</button>' : ''}</p>` : ''}</div>
      <div class="seg">${[['a', 'Armes'], ['m', 'Corps à corps'], ['k', 'Matériel']].map(([k, n]) => `<button data-s="${k}" class="${PX[kit] === k + '-' ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="deux"><div class="tuiles">${tri.map(z => tuile(p + z.a.id, z.a, pr(z), z === q, z.L.some(b => b.on), verrou(z.a), !lot2(z).L.length)).join('')}</div>
      <div><div class="fic">${fiche(p, a, q.L[0].u, kit ? null : ARS.base(me, q.L[0].u), kit)}<div class="btns">${why ? deblo(a) : n === q.L.length ? '<button disabled>Toutes les brigades l’ont</button>' : `<button class="go" data-lot="${p + a.id}" ${l.L.length ? '' : 'disabled'}>${l.L.length ? `${l.c ? 'Acheter pour' : 'Donner à'} ${l.L.length > 1 ? l.L.length + ' brigades' : '1 brigade'}<small>${prixTxt(l.c, a, kit)}${l.L.length < q.L.length - n ? ', le reste attendra' : ''}</small>` : `Donner<small>${q.L.some(z => !z.on && !z.pris) ? 'pas assez d’argent' : kit === 2 ? 'une autre arme est en place' : 'autre matériel en place'}</small>`}</button>`}</div></div>
      ${dispo(a, kit) && !why ? `<div class="btns c1"><button data-vend="${p + a.id}">Vendre la réserve<small>${nf(dispo(a, kit))} à moitié prix : +${somme(dispo(a, kit) * pu(q.L[0].u, a, kit) / 2)}</small></button></div>` : ''}${why ? '' : `<h3>Ou choisis les brigades</h3>${cs.map(c => { const L = q.L.filter(z => z.u.corps === c), m = lot2(q, c).L.length; return `<div class="cph"><b>${c}</b>${L.length > 1 && m ? `<button data-lot="${p + a.id}" data-co="${c}">Tout le corps</button>` : ''}</div><div class="brs">${L.map(brig).join('')}</div>`; }).join('')}`}</div></div></div>`;
  }
  const etat = t => C.tech.includes(t.id) ? 'ok' : t.r.every(q => C.tech.includes(q)) && !(t.ch > C.ch) ? 'pos' : 'non';
  function techno() {
    const s = SI(), T = ARS.TECHS, t = ARS.tech(vue.t), e = etat(t), L = T.flatMap(a => a.r.map(q => [ARS.tech(q), a])), neuf = [...new Map(Object.values(ARS.ARMES[C.player]).flat().concat(ARS.KITS).filter(a => a.t === t.id).map(a => [a.n, a])).values()], miss = t.r.filter(q => !C.tech.includes(q)).map(q => ARS.tech(q).n[s]);
    const fx = t.fx ? Object.entries(t.fx).map(([k, f]) => `<p>${{ inf: 'Infanterie', cav: 'Cavalerie', art: 'Artillerie', mit: 'Mitrailleuses', '*': 'Toute l’armée' }[k]} ${puces(f)}</p>`).join('') : '';
    return `<div class="tk"><div class="tr"><svg viewBox="0 0 4 7" preserveAspectRatio="none" aria-hidden="true">${L.map(([a, b]) => `<path d="M${a.b + .5} ${a.l + .5}L${b.b + .5} ${b.l + .5}" class="${C.tech.includes(a.id) ? 'ok' : ''}"/>`).join('')}</svg>${T.map(a => { const q = etat(a); return `<button data-tec="${a.id}" style="grid-area:${a.l + 2}/${a.b + 1}" class="${q} ${a.id === vue.t ? 'on' : ''}">${imCote('t-' + a.id)}<b>${a.n[s]}</b><small>${q === 'ok' ? 'Acquise' : a.ch > C.ch ? 'Chapitre ' + (a.ch + 1) : a.c + ' études'}</small></button>`; }).join('')}${ARS.BRANCHES.map((b, i) => `<h3 style="grid-area:1/${i + 1}">${b}</h3>`).join('')}</div>
      <div class="det">${imCote('t-' + t.id, 'gd')}<div><h2>${t.n[s]}</h2><p>${t.x[s]}</p>${fx}${neuf.length ? `<p>Débloque : <b>${neuf.map(a => a.n).join(', ')}</b>.</p>` : ''}${e === 'non' ? `<p class="ver">${miss.length ? 'Il faut d’abord : ' + miss.join(', ') + '.' : 'Disponible à partir du ' + CH[t.ch].d + '.'}</p>` : ''}
      <div class="btns">${e === 'ok' ? '' : `<button class="go" data-buyt="${t.id}" ${e === 'pos' && C.sci >= t.c ? '' : 'disabled'}>Étudier<small>${t.c} études, tu en as ${C.sci}</small></button>`}</div></div></div></div>`;
  }
  const credits = () => window.IMAGES ? `<details class="cr"><summary>Origine des images</summary><ul>${[...new Set(Object.values(IMAGES).map(q => q[1]))].map(t => `<li>${t}</li>`).join('')}</ul></details>` : '';
  function politique() {
    const s = SI(), nom = { rec: 'recrues', off: 'officiers', sci: 'études' }, pt = c => c + (c > 1 ? ' points' : ' point');
    const tot = q => q.ch > C.ch ? 'À partir du ' + CH[q.ch].d : '', act = roster(), gn = (k, t) => { const v = ARS.gen(C, k); return v && v !== 1 ? [`${t(v)}`] : []; };
    // total des bonus de toute l'armée : technologies, appuis et coups
    const actifs = [...new Set(act.map(u => u.type))].map(t => [ico[t], puces(ARS.armee(C.player, t, C))]).filter(z => z[1]), camp = [...gn('mat', v => `+${somme(v * M())} par combat`), ...gn('sci', v => `+${v} étude par grande bataille`), ...gn('rec', v => `+${Math.round(v * 100 - 100)} % de recrues`), ...gn('rail', v => `renforts ${v} min plus tôt`), ...gn('oxp', v => `+${Math.round(v * 100 - 100)} % d’expérience des officiers`)];
    const cartes = (L, vu) => { const s0 = L.find(q => q.k === vue.f[vue.p]); return `<div class="tuiles c3">${L.sort((a, b) => !!a.why - !!b.why).map(q => `<button data-f="${q.k}" class="tu ca ${q === s0 ? 'sel' : ''} ${q.on ? 'on' : ''} ${q.why && !q.on ? 'fer' : ''} ${!q.on && C.pol < q.c ? 'cher' : ''}">${q.img}<b>${q.n}</b><small>${q.on ? vu : q.why ? 'chapitre ' + (q.ch + 1) : pt(q.c)}</small></button>`).join('')}</div>${s0 ? `<div class="fic bas">${s0.img}<div><h2>${s0.n}</h2><p><b>${s0.e}</b></p><p>${s0.x}</p></div><div class="btns">${s0.why && !s0.on ? `<p class="ver">${s0.why}</p>` : s0.on && !s0.rep ? `<button disabled>${vu}</button>` : `<button class="${s0.on ? '' : 'go'}" ${s0.at} ${!s0.on && C.pol < s0.c ? 'disabled' : ''}>${s0.on ? 'Reprendre la carte' : s0.verbe}<small>${s0.on ? 'rend ' + pt(s0.c) : C.pol < s0.c ? `${pt(s0.c)}, tu en as ${C.pol}` : pt(s0.c)}</small></button>`}</div></div>` : '<p class="aide">Touche une carte pour voir son effet. Rien n’est dépensé avant que tu confirmes.</p>'}`; };
    const ONG = [['app', 'Appuis'], ['coup', 'Coups'], ['renf', 'Renforts'], ['fav', 'Faveurs']], L = C.carte || [], cote = k => imCote(k, 'gd');
    const corps = {
      app: () => `<p>Ces bonus durent toute la guerre.</p>${cartes(ARS.APPUIS.map(a => ({ k: 'p-' + a.id, img: cote('p-' + a.id), n: a.n[s], c: a.c, ch: a.ch, e: a.e.replace(/\{(\d)\}/, (_, n) => '+' + somme(n * M())), x: a.x[s], on: C.app.includes(a.id), why: tot(a), at: `data-app="${a.id}"`, verbe: 'Obtenir cet appui' })), 'Obtenu')}`,
      coup: () => `<p>Ces bonus servent à ta <b>prochaine bataille</b>, puis disparaissent.</p>${cartes(ARS.COUPS.map(q => ({ k: 'c-' + q.id, img: cote('c-' + q.id), n: q.n[s], c: q.c, e: q.e, x: q.x[s], on: L.includes(q.id), rep: 1, why: '', at: `data-coup="${q.id}"`, verbe: 'Jouer cette carte' })), 'Jouée')}`,
      renf: () => `<p>Ils se battent dans toutes les grandes batailles. Ils gardent leurs pertes, leurs armes et leur chef.</p>${cartes(ARS.RENFORTS[C.player].map(q => ({ k: 'r-' + q.id, img: im('r-' + q.id, 'gd'), n: q.n, c: q.c, ch: q.ch, e: `${ico[q.ty]}, ${q.ty === 'art' || q.ty === 'mit' ? q.men / 25 + ' pièces' : nf(q.men) + ' hommes'}${q.q >= 1.15 ? ', élite' : ''}`, x: q.x, on: C.renf.includes(q.n), why: tot(q), at: `data-renf="${q.n}"`, verbe: 'Appeler ce renfort' })), 'Dans l’armée')}`,
      fav: () => `<p>Autant de fois que tu veux.</p><div class="un shop">${ARS.FAVEURS.map(f => `<button data-fav="${f.id}" ${C.pol < f.c ? 'disabled' : ''}>+${f.id === 'mat' ? somme(f.v * M()) : nf(f.v) + ' ' + nom[f.id]}<small>${pt(f.c)}</small></button>`).join('')}</div>${credits()}`
    };
    return `<div class="fbr"><div class="ty">${ONG.map(([k, n]) => `<button data-py="${k}" class="${vue.p === k ? 'on' : ''}">${n}</button>`).join('')}</div><p>Tu as <b>${pt(C.pol)}</b> à dépenser à ${s ? 'Berlin' : 'Paris'}. Les victoires en rapportent.</p><details class="act" ${vue.bo ? 'open' : ''}><summary>Tes bonus en vigueur<small>${actifs.length || camp.length ? 'toute l’armée' : 'aucun pour l’instant'}</small></summary>${actifs.map(([n, h]) => `<p><b>${n}</b> ${h}</p>`).join('')}${camp.length ? `<p><b>Campagne</b> <span class="pu">${camp.map(t => `<i>${t}</i>`).join('')}</span></p>` : ''}</details>${corps[vue.p]()}</div>`;
  }
  // Équipe une brigade ; rend faux si l'arme est verrouillée ou trop chère.
  function equiper(u, e, id) { // e : emplacement
    const me = C.player, r = { ...rec(me, u.name) }, A = mis(u, e, r), a = offre(u, e).find(q => q.id === id); if (!a) return false; if (a === A) return true; if (verrou(a)) return false;
    const n = nbU(u, pres(u)); if (frais(u, a, e) > C.arg) return false; prendre(u, a, e, n); rendre(u, A, e, n); r[SL[e]] = a.id; C.units[key(me, u.name)] = r; return true;
  }
  function retirer(u, e) { // l'arme ou le matériel part en réserve
    if (!u) return; const me = C.player; if (!e) { equiper(u, 0, ARS.base(me, u).id); return; } const r = { ...rec(me, u.name) }, K = mis(u, e, r); if (!K) return; rendre(u, K, e, nbU(u, pres(u))); delete r[SL[e]]; C.units[key(me, u.name)] = r;
  }
  function agir(d) { // boutons du camp ; rend faux si le bouton n'est pas à lui
    const me = C.player, u = n => roster().find(q => q.name === n), B = vue.u && u(vue.u);
    if (!d.mieux && !d.lot) { vue.msg = ''; if (!d.undo) vue.av = null; }
    if (d.v) { vue.v = d.v; vue.u = null; } else if (d.ty) { vue.a = d.ty; vue.f = {}; } else if (d.s) vue.s = d.s; else if (d.f) vue.f[vue.v === 'pol' ? vue.p : d.f.slice(0, 2)] = d.f; else if (d.vt) { vue.v = 'tec'; vue.t = d.vt; }
    else if (d.mieux) geste(() => mieux()); else if (d.undo) { if (vue.av) { C.arg = vue.av.arg; C.rec = vue.av.rec; C.stk = JSON.parse(vue.av.stk); C.units = JSON.parse(vue.av.units); vue.av = null; } }
    else if (d.chaine) { const L = ARS.chemin(d.chaine, C.tech), c = L.reduce((n, t) => n + t.c, 0); if (C.sci >= c && !L.some(t => t.ch > C.ch)) { C.sci -= c; C.tech.push(...L.map(t => t.id)); } }
    else if (d.pas && B) { const [a, b, p] = limites(B); vue.n = clamp(vise(B) + d.pas * p, a, b); }
    else if (d.eff && B) { effectif(B, vise(B) * (can(B) ? 25 : 1)); vue.n = null; }
    else if (d.effc && B) { const v = vise(B) * (can(B) ? 25 : 1); geste(() => roster().filter(q => q.corps === B.corps && q.type === B.type).filter(q => Math.abs(pres(q) - v) > 1 && effectif(q, v)).length, 'effectifs changés'); vue.n = null; }
    else if (d.vend) { const kit = EM(d.vend), q = stock(kit).find(z => z.a.id === d.vend.slice(2)); if (q) { C.arg += Math.round(dispo(q.a, kit) * pu(q.L[0].u, q.a, kit) / 2); delete C.stk[d.vend]; } }
    else if (d.ote) retirer(u(d.ote), +d.em);
    else if (d.eq || d.lot) { const id = d.eq || d.lot, kit = EM(id), q = stock(kit).find(z => z.a.id === id.slice(2)); if (q && !d.lot) { const z = q.L.find(z => z.u.name === d.br); if (z) z.on ? retirer(z.u, kit) : equiper(z.u, kit, q.a.id); } else if (q) geste(() => lot2(q, d.co).L.filter(z => equiper(z.u, kit, q.a.id)).length); }
    else if ('u' in d) { if (d.u) vue.y = dz().scrollTop; vue.u = d.u || null; vue.n = null; } else if (d.tab) vue.c = [...new Set(roster().map(q => q.corps))][+d.tab];
    else if (d.rec) recruit(u(d.rec)); else if (d.cc) { for (const q of roster().filter(q => q.corps === vue.c).sort((a, b) => rec(me, a.name).r - rec(me, b.name).r)) recruit(q); } else if (d.all) { for (const q of roster().sort((a, b) => rec(me, a.name).r - rec(me, b.name).r)) recruit(q); }
    else if (d.met && B) equiper(B, EM(d.met), d.met.slice(2)); else if (d.same && B) { const r = rec(me, B.name); for (const q of roster()) if (q.corps === B.corps && q.type === B.type && q.name !== B.name) { for (const e of [0, 2, 1]) if (r[SL[e]]) equiper(q, e, r[SL[e]]); } }
    else if ((d.don || d.etm) && B) { const r = { ...rec(me, B.name) }, o = { ...(r.o || neuf()) }; if (d.don) { if (ARS.attente(o) < 1) return true; o.s = [...o.s, d.don]; } else { if (C.off < 1) return true; C.off--; o.x += 80; } r.o = o; C.units[key(me, B.name)] = r; }
    else if (d.tec) vue.t = d.tec; else if (d.buyt) { const t = ARS.tech(d.buyt); if (etat(t) === 'pos' && C.sci >= t.c) { C.sci -= t.c; C.tech.push(t.id); } }
    else if (d.app) { const a = ARS.APPUIS.find(q => q.id === d.app); if (!C.app.includes(a.id) && !(a.ch > C.ch) && C.pol >= a.c) { C.pol -= a.c; C.app.push(a.id); } } else if (d.renf) { const q = ARS.RENFORTS[me].find(z => z.n === d.renf); if (!C.renf.includes(q.n) && C.pol >= q.c && !(q.ch > C.ch)) { C.pol -= q.c; C.renf.push(q.n); } }
    else if (d.py) vue.p = d.py; else if (d.coup) { const q = ARS.coup(d.coup), L = C.carte || []; if (L.includes(q.id)) { C.pol += q.c; C.carte = L.filter(z => z !== q.id); } else if (C.pol >= q.c) { C.pol -= q.c; C.carte = [...L, q.id]; } }
    else if (d.fav) { const f = ARS.FAVEURS.find(q => q.id === d.fav); if (C.pol >= f.c) { C.pol -= f.c; if (f.id === 'mat') C.arg += f.v * M(); else C[f.id] += f.v; } } else return false;
    return true;
  }
  window.CAMP = {
    start(side, level) { C = { v: 2, player: side, level, ch: 0, res: {}, units: {}, will: { F: 100, P: 100 }, loss: { F: 0, P: 0 }, rec: 2000, mat: 5, off: 2, pol: 2, sci: 2, m8: 1, tech: [], app: [], renf: [], rep: [70, 60, 50][level], seen: -1, cur: null }; coup(C); caisse(C); notes = null; store(); show(true); },
    chap: i => CH[Math.min(i || 0, CH.length - 1)], oublie() { C = null; sel = null; notes = null; on = false; },
    restore() { C = C || load(); if (C) show(); return !!C; }, leave: hide, state: () => C, set(c) { C = up(c); },
    done(G) { C = C || load(); const b = C.cur || list().find(open); finish(settle(b, G.over.w, G.over.F, G.over.P, G)); },
    click(d) { // boutons posés dans une fenêtre de la campagne
            if (d.go) { GAME.close(); if (!ended() && C.seen < C.ch) { dispatch(); } else born = Math.max(born, performance.now() - 9999); return true; }
      if (d.facile) { C.level = 0; coup(C); store(); GAME.close(); panel(); return true; }
      if (d.army) { vue.v = d.army; vue.u = null; army(); return true; }
      if (d.h) { const sc = SC(sel); GAME.close(); finish(settle(sc.id, sc.hist.w, sc.hist.F, sc.hist.P, null)); return true; } if (d.home) { GAME.close(); hide(); GAME.menu(); return true; }
      if (!agir(d)) { if ('close' in d && C && !ended() && C.seen < C.ch) { GAME.close(); dispatch(); return true; } return false; }
      store(); const s = dz().scrollTop, top = d.v || d.vt || d.ty || d.py || d.s || 'u' in d; army(); dz().scrollTop = 'u' in d && !d.u ? vue.y : top ? 0 : s; if (d.f && vue.v !== 'pol') { const t = document.querySelector(`#sheet [data-f="${d.f}"]`), f = t && t.closest('.tuiles').parentNode.classList.contains('deux') ? document.querySelector('#sheet .deux .fic') : t && t.closest('.tuiles').nextElementSibling; if (f) f.scrollIntoView({ block: 'nearest' }); } panel(); return true;
    },
    _: { nav, get C() { return C; }, modFor, list, next, recruit, roster, ended, CH, effects, settle, rec, pick, vue, agir, army, store, spots: () => spots, cam }
  };
  addEventListener('resize', () => { if (on) { size(); focus(); } });
}
