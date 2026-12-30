// Interface : caméra, gestes tactiles, ordres, affichage, son.
{
  const M = MLT, $ = i => document.getElementById(i), cvs = $('c'), g = cvs.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NOM = { gen: 'Général', inf: 'Infanterie', cav: 'Cavalerie', art: 'Artillerie', mit: 'Mitrailleuses' };
  const nf = n => Math.round(n).toLocaleString('fr-FR'), hm = t => (t / 60 | 0) + '\u00a0h\u00a0' + String((t | 0) % 60).padStart(2, '0');
  let G = null, sel = new Set(), mode = '', paused = false, speed = 1, level = 1, sound = true;
  let vw = 1, vh = 1, dpr = 1, acc = 0, last = 0, drag = null, fx = [], feed = [], seenLog = 0, saveT = 0, tip = 0, panelKey = '';
  const cam = { x: 6500, y: 5200, z: .09 };
  let men = new Map(), sc = BATAILLES[0];

  // ---------- Caméra ----------
  const vue = () => VUE.set(cam, vw, vh), pr = VUE.pr, sx = (x, y) => pr(x, y)[0], sy = (x, y) => pr(x, y)[1], inv = VUE.inv;
  const zmin = () => Math.max(.026, Math.min(vw / (M.W + 300), (vh - 190) / (M.H * (VUE.F === 1 ? 1 : .95)))); // tout le champ de bataille tient à l'écran
  let haut = 0, plie = false; // hauteur du panneau du bas, et panneau replié ou non
  function fix() {
    cam.z = Math.max(zmin(), Math.min(.55, cam.z)); vue(); const F = VUE.f;
    const hw = vw / 2 / cam.z, Y = t => t / (1 + VUE.K * t) / cam.z / F, a = -Y((vh < 521 ? 134 : 90) - vh / 2), b = M.H - Y(vh / 2 - 150), bp = M.H - Y(vh / 2 - Math.max(150, haut + 40)), dr = vh < 521 ? 0 : 60 / cam.z; // on peut toujours amener un bord de la carte hors des boutons et du panneau
    cam.x = hw * 2 >= M.W ? M.W / 2 : Math.max(hw, Math.min(M.W - hw + dr, cam.x)); { const lo = a > b ? (a + b) / 2 : a; cam.y = Math.max(lo, Math.min(Math.max(lo, b, bp), cam.y)); } vue();
  }
  function size() { dpr = Math.min(2.5, devicePixelRatio || 1); vw = innerWidth; vh = innerHeight; cvs.width = vw * dpr; cvs.height = vh * dpr; fix(); }
  addEventListener('resize', size);
  function zoom(f, px, py) { const a = inv(px, py); cam.z *= f; fix(); const b = inv(px, py); cam.x += a[0] - b[0]; cam.y += a[1] - b[1]; fix(); }
  let avant = null; // vue d'ensemble, puis retour où l'on était
  $('tout').onclick = () => { if (cam.z > zmin() * 1.2) { avant = { x: cam.x, y: cam.y, z: cam.z }; cam.z = 0; } else if (avant) { Object.assign(cam, avant); avant = null; } else { cam.z = .15; const u = chosen()[0] || G.units.find(mine); if (u) { cam.x = u.x; cam.y = u.y; } } fix(); };
  $('zin').onclick = () => zoom(1.4, vw / 2, vh / 2); $('zout').onclick = () => zoom(1 / 1.4, vw / 2, vh / 2);

  // ---------- Sélection et ordres ----------
  const U = id => G.units[id], mine = u => u.side === G.player && M.act(u);
  const chosen = () => [...sel].map(U).filter(mine);
  const brig = u => u.type === 'gen' || u.sk != null ? [u] : M.soeurs(G, u).filter(q => M.act(q) && (mine(u) ? q.st !== 'rout' || u.st === 'rout' : q.vis)); // les bataillons d'une même brigade
  const ids = l => l.map(u => u.id), entiere = l => l.length > 1 && l[0].type !== 'gen' && l.every(u => u.side === l[0].side && u.name === l[0].name && u.sk == null);
  // chacun prend pour cible le bataillon ennemi le plus proche dans la brigade visée
  const cible = (u, e) => { let b = e, m = M.dist(u, e); for (const q of brig(e)) { const d = M.dist(u, q); if (d < m && q.st !== 'rout') { m = d; b = q; } } return b; };
  function assaut(e) { let n = 0, lk = 0; for (const u of chosen()) if (u.type !== 'gen') { if (M.locked(G, u)) lk++; else if (M.issue(G, u, { k: 'attack', id: cible(u, e).id })) n++; } if (lk) say(sc.chef + ' retient ce corps. Le bouton doré permet de l\u2019engager.'); if (n) blip(); mode = ''; draw1(); }
  // Unités sous le doigt, de la plus probable à la moins probable : on peut toucher la troupe, son écusson ou son étiquette.
  let boites = {}, ecus = {};
  // net = 1 : le nom ne compte pas ; net = 2 : seule la troupe compte (et l'écusson ennemi), pour laisser la carte libre aux ordres.
  function hits(px, py, tol, net = 0) {
    const l = [], grand = cam.z > .1;
    for (const u of G.units) {
      if (!M.act(u) || !(u.vis || u.side === G.player)) continue;
      const p = pr(u.x, u.y), k = cam.z * p[2], dx = px - p[0], dy = py - p[1] + 6, F = VUE.f, ex = -Math.sin(u.dir), ey = Math.cos(u.dir) * F, el = Math.hypot(ex, ey) || 1, w = u.type === 'gen' ? 8 : M.width(u) * k / 2 * el; // la ligne vue en perspective
      const a = Math.max(0, Math.abs(dx * ey - dy * ex) / el - 10), t = Math.max(0, Math.abs(dx * ex + dy * ey) / el - w), corps = Math.hypot(a, t);
      const h = u.type === 'gen' ? 34 : grand ? 47 : 28, E = u.type === 'gen' ? [p[0] + 8, p[1] - h] : ecus[u.id], b = boites[u.id]; let ec = E ? Math.hypot(Math.max(0, Math.abs(px - E[0]) - 10), Math.max(0, Math.abs(py - E[1]) - 13)) : 1e9, et = b && px > b[0] && px < b[2] && py > b[1] - 3 && py < b[3] + 3 ? 0 : 1e9;
      if (net) et = 1e9; if (net > 1 && (u.type === 'gen' || u.side === G.player || ec > 0)) ec = 1e9;
      const d = Math.min(ec, et, corps); if (d <= tol) l.push([d * 3 + Math.min(E ? Math.hypot(px - E[0], py - E[1]) : 1e9, Math.hypot(dx, dy) + 4) * .2 + (ec && et ? 3 : 0), u]);
    }
    return l.sort((a, b) => a[0] - b[0]).map(q => q[1]);
  }
  function give(o) { let n = 0, lk = 0; for (const u of chosen()) { if (M.locked(G, u)) lk++; else if (M.issue(G, u, { ...o })) n++; } if (lk) say(sc.chef + ' retient ce corps. Le bouton doré permet de l\u2019engager.'); if (n) blip(); mode = ''; draw1(); return n; }
  // Charge : un premier appui montre les cibles, un second lance chaque unité sur la meilleure
  const NON = { wind: 'Trop essoufflés pour charger. Laisse-les reprendre leur souffle.', moral: 'Le moral est trop bas pour charger.', melee: 'Déjà au corps à corps.', rout: 'Cette troupe est en déroute.', lock: 'Ce corps est encore retenu.' };
  const chargers = () => chosen().filter(u => u.type === 'inf' || u.type === 'cav');
  function charge(id) {
    const us = chargers(), why = us.map(u => M.noCharge(G, u)); let n = 0;
    us.forEach((u, i) => { const e = why[i] ? null : id != null ? cible(u, U(id)) : M.prey(G, u); if (e && M.issue(G, u, { k: 'charge', id: e.id })) { n++; fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, max: .7, c: '#ff7a2e' }); } });
    if (n) { mode = ''; clairon(); } else say(NON[why.find(Boolean)] || 'Aucun ennemi à portée de charge. Touche une cible plus lointaine ou rapproche-toi.'); panelKey = ''; draw1();
  }
  function chargeKey() { if (!chargers().length) return; if (mode === 'charge') charge(); else { const w = chargers().map(u => M.noCharge(G, u)); if (w.every(Boolean)) say(NON[w[0]]); else mode = 'charge'; } panelKey = ''; }
  function route(path) {
    const us = chosen().filter(u => u.st !== 'rout'); if (!us.length) return;
    const free = us.filter(u => !M.locked(G, u)); if (!free.length) { give({ k: 'halt' }); return; }
    const end = path[path.length - 1], cx = free.reduce((a, u) => a + u.x, 0) / free.length, cy = free.reduce((a, u) => a + u.y, 0) / free.length;
    // le front d'arrivée suit la fin du trait ; pour un simple appui, il regarde l'ennemi proche, sinon la direction de marche
    let a; if (path.length > 1) { let i = path.length - 2; while (i > 0 && Math.hypot(end[0] - path[i][0], end[1] - path[i][1]) < 260) i--; a = Math.atan2(end[1] - path[i][1], end[0] - path[i][0]); }
    else { let b = null, m = 1600; for (const e of G.units) if (e.side !== G.player && e.type !== 'gen' && M.act(e) && e.vis && e.st !== 'rout') { const d = Math.hypot(e.x - end[0], e.y - end[1]); if (d < m && d > 150) { m = d; b = e; } } a = b ? Math.atan2(b.y - end[1], b.x - end[0]) : Math.atan2(end[1] - cy, end[0] - cx); }
    const L = free.length > 1 ? M.lineup(free, end[0], end[1], a) : { [free[0].id]: end };
    for (const u of free) { const e = L[u.id], ox = e[0] - end[0], oy = e[1] - end[1]; M.issue(G, u, { k: 'move', face: a, path: [...path.slice(0, -1).filter((_, i) => i % 3 === 2).map(p => [Math.max(60, Math.min(M.W - 60, p[0] + ox)), Math.max(60, Math.min(M.H - 60, p[1] + oy))]), e] }); }
    but = { ids: free.map(u => u.id), x: end[0], y: end[1], a };
    blip(); fx.push({ k: 'ring', x: end[0], y: end[1], t: 0, max: .5 }); if (tip === 2) nextTip();
  }
  // ---------- Poignée d'orientation ----------
  // Une poignée dorée devant le front : on la fait tourner autour de la troupe, ou de son point d'arrivée si elle marche.
  let but = null;
  const ordreDe = u => { const o = (u.pend && u.pend.o) || u.order; return o && o.k === 'move' && !o.back && o.face != null && o.path.length ? o : null; };
  function poignee() {
    const us = chosen().filter(u => u.type !== 'gen' && u.st !== 'rout' && u.st !== 'melee' && !M.locked(G, u)); if (!us.length || mode === 'charge') return null;
    const os = us.map(ordreDe); let x, y, a, dest = false;
    if (us.length === 1 && os[0]) { const e = os[0].path[os[0].path.length - 1]; x = e[0]; y = e[1]; a = os[0].face; dest = true; }
    else if (us.length > 1 && but && os.every(Boolean) && us.every(u => but.ids.includes(u.id))) { x = but.x; y = but.y; a = but.a; dest = true; }
    else { x = us.reduce((s, u) => s + u.x, 0) / us.length; y = us.reduce((s, u) => s + u.y, 0) / us.length; const w = u => u.piv && u.want != null ? u.want : u.dir; a = Math.atan2(us.reduce((s, u) => s + Math.sin(w(u)), 0), us.reduce((s, u) => s + Math.cos(w(u)), 0)); }
    if (drag && drag.rot) a = drag.a; const p = pr(x, y), c = Math.cos(a), s = Math.sin(a) * VUE.f, l = Math.hypot(c, s) || 1, R = s < -.35 ? 92 : 74;
    const haut = $('hud').getBoundingClientRect().bottom + 22, bas = $('panel').getBoundingClientRect().top - 22, vu = p[0] > 0 && p[0] < vw && p[1] > haut - 22 && p[1] < bas + 22, h = [p[0] + c / l * R, p[1] + s / l * R];
    if (vu) { h[0] = Math.max(22, Math.min(vw - 22, h[0])); h[1] = Math.max(haut, Math.min(bas, h[1])); } // toujours à portée de doigt, même en paysage
    return { us, x, y, a, dest, p, h };
  }
  const surPoignee = (px, py) => { const q = poignee(); return q && Math.hypot(px - q.h[0], py - q.h[1]) < 27 ? q : null; };
  function tourner(q, a) { // applique la nouvelle direction, sans refaire partir d'estafette pour une troupe déjà en route
    if (q.dest) {
      const L = q.us.length > 1 ? M.lineup(q.us, q.x, q.y, a) : null; for (const u of q.us) { const o = ordreDe(u); if (!o) { M.issue(G, u, { k: 'face', a }); continue; } o.face = a; if (L) o.path[o.path.length - 1] = L[u.id]; } if (but) but.a = a;
    } else for (const u of q.us) { const o = ordreDe(u); if (o) o.face = a; else M.issue(G, u, { k: 'face', a }); }
    blip(); mode = ''; panelKey = ''; draw1();
  }
  function peindrePoignee() {
    const q = poignee(); if (!q) return; const [x, y] = q.h, tourne = drag && drag.rot, r = tourne ? 19 : 16;
    if (tourne || q.dest) for (const u of q.us) { const o = q.dest && ordreDe(u), e = o ? o.path[o.path.length - 1] : [u.x, u.y]; if (!(q.dest && q.us.length > 1 && tourne)) ghost(u, e[0], e[1], q.a); } if (q.dest && q.us.length > 1 && tourne) { const L = M.lineup(q.us, q.x, q.y, q.a); for (const u of q.us) ghost(u, L[u.id][0], L[u.id][1], q.a); }
    if (tourne && q.us.length === 1) sector(q.us[0], q.x, q.y, q.a);
    g.strokeStyle = 'rgba(30,18,6,.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(q.p[0], q.p[1]); g.lineTo(x, y); g.stroke(); g.strokeStyle = '#f2cf63'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = 'rgba(20,12,4,.4)'; g.beginPath(); g.arc(x + 1, y + 3, r + 1, 0, 7); g.fill(); g.fillStyle = tourne ? '#ffe08a' : '#e2b448'; g.strokeStyle = '#2b1c0b'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
    g.save(); g.translate(x, y); g.rotate(Math.atan2(y - q.p[1], x - q.p[0])); g.fillStyle = '#2b1c0b'; g.beginPath(); g.moveTo(9, 0); g.lineTo(0, -8); g.lineTo(0, -3); g.lineTo(-8, -3); g.lineTo(-8, 3); g.lineTo(0, 3); g.lineTo(0, 8); g.closePath(); g.fill(); g.restore();
  }
  function pick(ids, add) { if (!add) sel.clear(); const ote = add && ids.every(i => sel.has(i)); for (const i of ids) ote ? sel.delete(i) : sel.add(i); mode = ''; formes = false; panelKey = ''; if (sel.size && tip === 1) nextTip(); }
  let formes = false; // choix de la formation ouvert dans le panneau
  let pile = null; // dernier appui et troupes déjà proposées à cet endroit
  function tap(px, py, shift) {
    const redit = pile && performance.now() - pile.t < 5000 && Math.hypot(px - pile.x, py - pile.y) < 18 && sel.has(pile.id), ordre = !mode && !shift && !redit && chosen().length > 0;
    const l = ordre ? hits(px, py, 8, 2) : hits(px, py, 20); let u = l[0] || null; // troupe choisie : un appui sur un nom ou un écusson ami vaut pour le terrain dessous
    if (mode === 'charge') { u = l.find(e => !mine(e) && e.type !== 'gen'); if (u) charge(u.id); else { mode = ''; say('Charge annulée.'); } return; }
    if (mode === 'face') { const q = poignee(), t = inv(px, py); if (q) tourner(q, Math.atan2(t[1] - q.y, t[0] - q.x)); mode = ''; return; }
    // troupes superposées : toucher encore au même endroit passe à la suivante
    const m = l.filter(mine), now = performance.now(), encore = pile && now - pile.t < 5000 && Math.hypot(px - pile.x, py - pile.y) < 18 && sel.has(pile.id);
    if (u && mine(u) && mode !== 'multi' && !shift) { const nb = new Set(m.map(q => q.type + q.name)).size;
      if (encore && sel.size === 1 && nb > 1) { const o = pile.vus.length >= nb ? [pile.vus[pile.vus.length - 1]] : pile.vus; u = m.find(q => !o.includes(q.type + q.name)) || u; pile = { ...pile, t: now, id: u.id, vus: [...o, u.type + u.name] }; } else { const suite = encore && pile.vus; pile = { x: px, y: py, t: now, id: u.id, vus: suite || [u.type + u.name] }; } } else pile = null;
    if (u && mine(u)) { const add = shift || mode === 'multi'; const B = brig(u), tous = B.length > 1 && sel.size === B.length && B.every(q => sel.has(q.id)); pick(!add && tous ? [u.id] : ids(B), add); if (add) mode = 'multi'; else if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) { } return; }
    if (mode === 'multi') { mode = ''; }
    if (u && u.type !== 'gen') { if (chosen().some(q => q.type !== 'gen')) { assaut(u); fx.push({ k: 'ring', x: u.x, y: u.y, t: 0, max: .5, c: '#d5343c' }); } else { pick(ids(brig(u))); } return; }
    if (chosen().length) { const q = inv(px, py); route([[Math.max(60, Math.min(M.W - 60, q[0])), Math.max(60, Math.min(M.H - 60, q[1]))]]); } else sel.clear();
  }

  // ---------- Gestes ----------
  const P = new Map(); let pinch = 0, long = 0;
  cvs.addEventListener('pointerdown', e => {
    if (!G) return; try { cvs.setPointerCapture(e.pointerId); } catch (_) { }
    P.set(e.pointerId, [e.clientX, e.clientY]); clearTimeout(long);
    if (P.size === 2) { drag = null; const [a, b] = [...P.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); return; }
    if (P.size > 2) return;
    const poi = cadre ? null : mode === 'face' ? poignee() : mode ? null : surPoignee(e.clientX, e.clientY);
    if (poi) { drag = { x: e.clientX, y: e.clientY, rot: poi, a: poi.a, moved: false, path: [], cx: cam.x, cy: cam.y }; return; }
    if (cadre) { drag = { x: e.clientX, y: e.clientY, cad: [e.clientX, e.clientY], moved: false, path: [], cx: cam.x, cy: cam.y }; return; }
    const pres = hits(e.clientX, e.clientY, 9, 1).filter(mine), u = pres.find(q => sel.has(q.id)) || pres[0]; // glisser déplace d'abord la troupe déjà choisie
    drag = { x: e.clientX, y: e.clientY, u: u && mine(u) && mode !== 'charge' && mode !== 'face' ? u : null, moved: false, path: [], btn: e.button, shift: e.shiftKey, cx: cam.x, cy: cam.y };
    if (drag.u) long = setTimeout(() => { if (drag && !drag.moved) { corps(drag.u.corps); drag = null; if (navigator.vibrate) try { navigator.vibrate(20); } catch (_) { } } }, 480);
  });
  cvs.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 2) {
      const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      if (pinch) zoom(d / pinch, mx, my); if (P.mx != null) { cam.x -= (mx - P.mx) / cam.z; cam.y -= (my - P.my) / cam.z / VUE.f; fix(); }
      pinch = d; P.mx = mx; P.my = my; return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 9) { drag.moved = true; clearTimeout(long); if (drag.u && !sel.has(drag.u.id)) pick(ids(brig(drag.u))); }
    if (!drag.moved) return;
    if (drag.rot) { const q = inv(e.clientX, e.clientY); if (Math.hypot(e.clientX - drag.rot.p[0], e.clientY - drag.rot.p[1]) > 14) drag.a = Math.atan2(q[1] - drag.rot.y, q[0] - drag.rot.x); return; }
    if (drag.cad) { drag.cad = [e.clientX, e.clientY]; return; }
    if (drag.u) { const q = inv(e.clientX, e.clientY), p = [Math.max(60, Math.min(M.W - 60, q[0])), Math.max(60, Math.min(M.H - 60, q[1]))], l = drag.path[drag.path.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 90) drag.path.push(p); }
    else { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z / VUE.f; fix(); }
  });
  const up = e => {
    if (!P.delete(e.pointerId)) return; clearTimeout(long); P.mx = null; pinch = 0;
    if (drag && P.size === 0) {
      const d = drag; drag = null; if (e.type === 'pointercancel') return;
      if (d.rot && d.moved) { tourner(d.rot, d.a); return; } if (d.rot && mode !== 'face' && !hits(d.x, d.y, 9, 2).some(u => !sel.has(u.id))) return; // un simple appui sur la poignée touche la troupe cachée dessous
      if (d.cad && d.moved) { encadrer(d); return; }
      if (!d.moved) tap(d.x, d.y, d.shift);
      else if (d.u && d.path.length) { const t = hits(e.clientX, e.clientY, 10, 2)[0]; if (t && !mine(t)) assaut(t); else route(d.path); }
    }
  };
  // Cadre : un doigt trace un rectangle, tout ce qui s'y trouve est choisi
  let cadre = false; const montreCadre = () => { $('cadre').classList.toggle('on', cadre); $('feed').classList.toggle('libre', cadre); }; // les messages ne gênent pas le tracé
  $('cadre').onclick = () => { cadre = !cadre; mode = ''; montreCadre(); if (cadre) say('Trace un cadre autour des troupes à prendre.'); };
  function encadrer(d) {
    const [x0, x1] = [d.x, d.cad[0]].sort((a, b) => a - b), [y0, y1] = [d.y, d.cad[1]].sort((a, b) => a - b), pris = G.units.filter(u => mine(u) && u.type !== 'gen' && u.st !== 'rout').filter(u => { const p = pr(u.x, u.y); return p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] - (cam.z > .1 ? 47 : 28) < y1; }).map(u => u.id);
    cadre = false; montreCadre(); if (pris.length) { pick(pris); blip(); } else say('Aucune de tes troupes dans le cadre.'); draw1();
  }
  cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
  cvs.addEventListener('contextmenu', e => e.preventDefault());
  cvs.addEventListener('wheel', e => { e.preventDefault(); if (G) zoom(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false });
  addEventListener('keydown', e => { if (!G || /menu|camp/.test(document.body.className)) return; if (e.key === ' ') { e.preventDefault(); $('pause').click(); } if (e.key === 'Escape') { sel.clear(); mode = ''; cadre = false; montreCadre(); $('sheet').hidden = true; } if (e.key === 'h') give({ k: 'halt' }); if (e.key === 'c') chargeKey(); });

  function corps(c) { const l = G.units.filter(u => mine(u) && u.corps === c && u.st !== 'rout'); pick(ids(l)); if (l.length) { cam.x = l.reduce((a, u) => a + u.x, 0) / l.length; cam.y = l.reduce((a, u) => a + u.y, 0) / l.length; fix(); } }

  // ---------- Panneau du bas ----------
  const est = u => { const n = u.near < 900 ? .1 : .7, k = ((u.id * 37) % 17) / 17 - .5; const p = u.bt ? 100 : 500; return Math.max(p, Math.round(u.men * (1 + k * n) / p) * p); };
  function doing(u) {
    if (u.ft && u.st !== 'rout' && u.st !== 'melee') return 'Passe en ' + { ligne: 'ligne', col: 'colonne', disp: 'ordre dispersé', carre: 'carré' }[u.fn];
    if (u.tr && !M.abrite(u) && u.st !== 'melee' && u.st !== 'rout') return 'Se retranche, ' + Math.round(100 * u.tr / M.TRAVAIL) + ' %';
    if (u.type === 'gen') return u.moving ? 'En route' : 'Près de lui, ordres immédiats et moral soutenu';
    if (M.locked(G, u)) return 'Retenu par ' + sc.chef + ' jusqu\u2019à ' + hm(G.lock[u.corps]);
    if (u.el && u.st !== 'rout') return { elan: 'Élan irrésistible', tenir: 'Tient jusqu\u2019au bout', feu: 'Feu à volonté', charge: 'Charge héroïque' }[u.el.k] + ', encore ' + Math.ceil(u.el.to - G.t) + ' min';
    if (u.st === 'rout') return 'En déroute, se ralliera loin du feu'; if (u.st === 'melee') return 'Au corps à corps';
    if (u.pend && u.pend.at - u.pend.from > 2) return 'Estafette en route, encore ' + Math.ceil(u.pend.at - G.t) + ' min';
    if (u.order && u.order.k === 'charge') return u.type === 'cav' ? 'Charge, sabre au clair !' : 'Charge à la baïonnette !';
    if (u.tgt >= 0) return (u.moving ? 'Avance en tirant sur ' : 'Tire sur ') + U(u.tgt).name;
    if (u.moving) return u.order && u.order.back ? 'Se replie' : 'En marche'; if (u.still > 20 && u.type === 'inf') return M.abrite(u) ? 'En position dans sa tranchée' : 'En position, couchée'; if (u.want != null && Math.abs(Math.sin(u.want - u.dir)) > .1) return 'Change de front'; return u.wind < 40 ? 'À bout de souffle' : M.seul(G, u) ? 'Sans ordre de toi, suit son plan' : 'Attend tes ordres';
  }
  function panel() {
    const us = [...sel].map(U).filter(u => M.act(u) && (u.vis || mine(u))); if (us.length !== sel.size) sel = new Set(us.map(u => u.id));
    const p = $('panel'); let k, h;
    if (!us.length) {
      const cs = Object.keys(M.CORPS[G.player]).filter(c => G.units.some(u => u.side === G.player && u.corps === c)).map(c => [c, G.units.filter(u => mine(u) && u.corps === c).length, G.units.filter(u => u.side === G.player && u.corps === c && u.st === 'off').reduce((m, u) => Math.min(m, u.at), 1e9), G.lock[c]]);
      k = 'n' + JSON.stringify(cs) + G.power + JSON.stringify(G.used);
      h = '<div class="btns corps">' + cs.map(([c, n, at, l]) => `<button data-corps="${c}" ${n ? '' : 'disabled'}>${sc.id === 'mars' && c === 'Cav' ? 'Cavalerie' : M.CORPS[G.player][c].name.replace(' impériale', '').replace(' prussienne', '').replace('Division ', 'Div. ').replace(' bavarois', ' bav.').replace(' de Paris', '').replace(' saxon', ' sax.').replace('Détachement de ', '').replace('wurtembergeoise', 'wurt.').replace(' de réserve', '').replace('Cavalerie allemande', 'Cavalerie')}<small>${l ? 'retenu ' + hm(l) : n ? n + (n > 1 ? ' unités' : ' unité') : at < 1e9 ? 'vers ' + hm(at) : 'perdu'}</small></button>`).join('') +
        (!sc.dec[G.player].length ? '' : G.player === 'F' ? `<button class="go" data-do="dec" ${G.power ? '' : 'disabled'}>Insister<small>${G.power} fois</small></button>` : `<button class="go" data-do="dec" ${sc.dec.P.some(d => M.open(G, d)) ? '' : 'disabled'}>Au canon !<small>hâter les renforts</small></button>`) + '</div>';
    } else {
      const own = mine(us[0]), one = us.length === 1, bri = entiere(us), u = (bri && us.find(q => q.st === 'melee' || q.tgt >= 0 || q.moving)) || us[0], C = M.CORPS[u.side][u.corps];
      const men = us.reduce((a, q) => a + q.men, 0), mx = us.reduce((a, q) => a + q.max, 0), mo = us.reduce((a, q) => a + q.morale, 0) / us.length;
      const allC = us.every(q => q.corps === u.corps);
      const noms = { inf: 'bataillons', cav: 'régiments', art: 'groupes', mit: 'groupes' }, title = one || bri ? (u.type === 'gen' ? 'Général ' : u.sk != null ? 'Tirailleurs, ' : (u.type === 'inf' || u.type === 'cav') && /^[A-ZÉ]/.test(u.name) && M.label(u).startsWith('la brigade') ? 'Brigade ' : '') + u.name + (one && u.bt ? ', ' + u.bt : '') : allC ? C.name + ', ' + us.length + ' unités' : us.length + ' unités';
      const val = q => q.type === 'art' || q.type === 'mit' ? Math.round(q.men / 25) + ' pièces' : nf(q.men) + ' h.';
      const wd = us.reduce((a, q) => a + q.wind, 0) / us.length, cov = M.terr(u.x, u.y), cvr = Math.round((1 - M.terrain(u)) * 100), eff = !own || u.type === 'gen' || !cvr ? '' : cvr > 0 ? ' −' + cvr + ' % de pertes' : ' +' + -cvr + ' % de pertes', abr = M.work(u.x, u.y) ? (M.work(u.x, u.y) === 2 ? 'mur crénelé' : 'tranchée') : (cov === 2 ? 'village' : cov === 1 ? 'bois' : cov ? 'à découvert' : M.abrite(u) ? 'tranchée' : 'plaine') + eff + (M.abrite(u) && cov ? ', retranché' : ''), flk = u.flk > G.t - 6;
      const genre = NOM[u.type] + (bri ? ', ' + us.length + ' ' + (u.type === 'inf' && !/taillon/.test(u.bt) ? 'régiments' : noms[u.type]) : '') + (C.name === NOM[u.type] ? '' : ', ' + C.name);
      const sub = one || bri ? (own ? (flk ? 'Pris de flanc ! ' : '') + doing(u) + (u.type === 'gen' ? '' : ' · ' + abr) + (u.xp >= 1 ? ' · ' + '★'.repeat(u.xp | 0) : '') + (u.wp ? ' · ' + u.wp : '') + (u.ch ? ' · ' + u.ch : '') + ' · ' + genre : genre + ' (' + C.chief + ')') : mode === 'multi' ? 'Touche d\u2019autres unités pour les ajouter' : 'Touche la carte pour les déplacer en ligne';
      const fos = us.filter(q => q.type !== 'gen' && q.sk == null), fo1 = fos.length && fos.every(q => (q.fn || q.fo || 'ligne') === (fos[0].fn || fos[0].fo || 'ligne')) ? fos[0].fn || fos[0].fo || 'ligne' : '', dg = us.filter(M.creuse), dg1 = dg.length && dg.every(q => q.tr);
      const EF = { ligne: 'feu', col: 'vitesse', disp: 'moins de pertes', carre: 'anti-cavalerie' };
      k = us.map(q => q.id).join() + mode + formes + fo1 + dg1 + (own && G.init && us.some(q => !M.seul(G, q))) + (one || bri ? u.run + '' + (own && us.some(M.canSk)) : ''); const st = own ? (one ? val(u) : nf(men) + ' h.') : (u.type === 'art' || u.type === 'mit' ? 'Batteries' : '≈ ' + nf(us.reduce((a, q) => a + est(q), 0)) + ' h.');
      const qs = own ? us.filter(q => q.type === 'inf' || q.type === 'cav') : [], can = qs.filter(q => !M.noCharge(G, q)), pr = can.map(q => [q, M.prey(G, q)]).filter(q => q[1]).map(([q, e]) => [e, Math.round(M.gap(q, e) / 50) * 50]).sort((a, b) => a[1] - b[1])[0];
      const cs = !can.length ? (qs.some(q => q.st === 'melee') ? 'au contact' : qs.some(q => q.wind < 40) ? 'essoufflés' : 'impossible') : mode === 'charge' ? (pr ? 'foncer !' : 'choisis') : pr ? 'à ' + Math.max(50, pr[1]) + ' m' : 'trop loin'; k += can.length + (mode === 'charge' && !!pr);
      const T = mode === 'charge' ? (pr ? 'Touche une cible, ou encore « Charge ! » pour foncer sur ' + M.label(pr[0]) + '.' : 'Aucun ennemi à portée. Touche une cible plus lointaine : ils marcheront, puis chargeront.') : mode === 'face' ? 'Fais glisser le doigt autour de la troupe, ou touche la direction à regarder' : sub;
      if (k === panelKey) { const c = $('cs'); if (c) c.textContent = cs; $('ps').textContent = T; $('pm').textContent = st; $('b1').style.width = 100 * men / mx + '%'; $('b2').style.width = mo + '%'; $('b3').style.width = wd + '%'; return; }
      h = `<div class="head"><div><h2>${title}</h2><p id="ps">${T}</p></div><button class="x pl" data-do="plie" aria-label="${plie ? 'Montrer les ordres' : 'Réduire le panneau'}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${plie ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'}" fill="none" stroke="currentColor" stroke-width="2.5"/></svg></button><button class="x" data-do="x" aria-label="Désélectionner">×</button></div>
        <div class="bars"><span id="pm">${st}</span><div class="bar"><i id="b1" style="width:${100 * men / mx}%"></i></div><span>Moral</span><div class="bar m"><i id="b2" style="width:${mo}%"></i></div><span>Forme</span><div class="bar c"><i id="b3" style="width:${wd}%"></i></div></div>` +
        (own && formes && fos.length ? '<div class="btns ord fos">' + Object.keys(M.FORMES).filter(f => fos.some(q => M.peutForme(q, f))).map(f => `<button data-forme="${f}" class="${fo1 === f ? 'on' : ''}">${M.FORMES[f].n}<small>${EF[f]}</small></button>`).join('') + ((one || bri) && us.some(M.canSk) ? '<button data-do="sk">Tirailleurs<small>éclairer</small></button>' : '') + '<button data-do="formes">Retour</button></div>' : own ? '<div class="btns ord">' + (qs.length ? `<button data-do="charge" class="chg ${mode === 'charge' ? 'on' : ''}" ${can.length ? '' : 'aria-disabled="true"'}>Charge !<small id="cs">${cs}</small></button>` : '') + (u.type === 'gen' && one ? [['corps', 'Son corps']] : [['halt', 'Halte'], us.some(q => q.type === 'inf') && ['run', (one || bri) && u.run ? 'Au pas' : 'Courir', (one || bri) && u.run], ['back', 'Repli'], ['face', 'Pivoter', mode === 'face'],
          u.sk != null && one ? ['join', 'Rentrer'] : fos.length && ['formes', 'Formation'], dg.length && ['dig', dg1 ? 'Combler' : 'Retrancher', dg1], ['multi', 'Ajouter', mode === 'multi'], (one || bri) && ['corps', 'Corps'], G.init && us.some(q => !M.seul(G, q)) && ['libre', 'Autonome']].filter(Boolean)).map(([d, t, o]) => `<button data-do="${d}" class="${o ? 'on' : ''}">${t}</button>`).join('') + '</div>' : '');
    }
    if (k !== panelKey) { panelKey = k; p.innerHTML = h; p.classList.toggle('plie', plie && us.length > 0); p.classList.toggle('dit', !!mode); haut = p.offsetHeight; }
  }
  $('panel').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.corps) return corps(d.corps);
    if (d.do === 'plie') plie = !plie;
    if (d.do === 'formes') { formes = !formes; mode = ''; }
    if (d.forme) { if (give({ k: 'form', f: d.forme })) formes = false; }
    if (d.do === 'dig') { const n = chosen().filter(q => M.creuse(q) && q.st !== 'rout'), v = n.length && n.every(q => q.tr); if (v) { for (const q of n) q.tr = 0; say('Le travail est abandonné.'); } else if (give({ k: 'dig' })) say('Les pioches sortent. Compte une vingtaine de minutes sans bouger.'); else say('Ces troupes ne peuvent pas se retrancher maintenant.'); }
    if (d.do === 'x') { formes = false; sel.clear(); mode = ''; } if (d.do === 'halt') give({ k: 'halt' }); if (d.do === 'back') give({ k: 'back' });
    if (d.do === 'charge') { chargeKey(); draw1(); return; } if (d.do === 'multi') mode = mode === 'multi' ? '' : 'multi';
    if (d.do === 'libre') { for (const q of chosen()) { q.main = 0; q.order = q.pend = null; } say('Ces troupes suivent de nouveau leur plan.'); blip(); panelKey = ''; }
    if (d.do === 'corps') corps(U([...sel][0]).corps); if (d.do === 'dec') decisions(); if (d.do === 'run') { const l = chosen(), v = !(l[0] && l[0].run); for (const q of l) if (!!q.run !== v) M.issue(G, q, { k: 'run' }); blip(); } if (d.do === 'face') mode = mode === 'face' ? '' : 'face';
    if (d.do === 'sk') { const v = chosen().filter(M.canSk).sort((a, b) => a.near - b.near)[0], k = v && M.detach(G, v); if (k) { pick([k.id]); blip(); } }
    if (d.do === 'join') { const k = chosen()[0], u = U(k.sk); if (M.rejoin(G, k)) { pick([u.id]); blip(); } else if (M.act(u)) { M.issue(G, k, { k: 'move', path: [[u.x, u.y]] }); say('Les tirailleurs sont trop loin. Ils se rapprochent de leur brigade.'); } }
    panelKey = ''; draw1();
  });
  function sheet(html) { $('sheet').innerHTML = '<div role="dialog" aria-modal="true">' + html + '</div>'; $('sheet').hidden = false; }
  const wait = () => !$('sheet').hidden;
  function decisions() {
    const o = sc.dec[G.player].filter(d => M.open(G, d)).map(d => `<h3>${d.n}</h3><p>${d.t}</p><div class="btns" style="margin-top:0"><button data-b="${d.key}">${d.n}</button></div>`);
    sheet(`<h2>${G.player === 'F' ? sc.decT[0] : 'Hâter les renforts'}</h2><p>${G.player === 'F' ? sc.decT[1] : 'Les corps voisins entendent le canon.'} Il te reste ${G.power} ${G.power > 1 ? 'tentatives' : 'tentative'}.</p>` + (o.join('') || '<p>Tous les corps sont déjà en route.</p>') + '<div class="btns"><button data-close>Retour</button></div>');
  }
  const HELP = () => `<h2>Comment jouer</h2><ul>
    <li><b>Donner un ordre :</b> pose le doigt sur une ligne et trace sa route. Elle arrive face à la fin du trait.</li>
    <li><b>Orienter :</b> fais tourner la poignée dorée devant la troupe. Si elle marche, la poignée est au point d\u2019arrivée. « Pivoter » laisse tourner depuis n\u2019importe où sur la carte.</li>
    <li><b>Troupes superposées :</b> touche encore au même endroit pour passer à la suivante. Sans troupe choisie, l\u2019écusson et le nom se touchent aussi. Avec une troupe choisie, ils laissent passer l\u2019ordre vers le terrain.</li>
    <li><b>Brigades et bataillons :</b> un appui prend toute la brigade. Un second appui prend un seul de ses bataillons.</li>
    <li><b>Attaquer :</b> sélectionne, puis touche un ennemi. La troupe s\u2019arrête à bonne portée et tire.</li>
    <li><b>Formation :</b> la ligne tire le mieux. La colonne marche vite, mais tire peu et souffre sous le feu. L\u2019ordre dispersé perd moins d\u2019hommes, mais craint le corps à corps. Le carré arrête la cavalerie et n\u2019a pas de flanc, mais il avance à peine et craint le canon. Changer prend quatre minutes.</li>
    <li><b>Se retrancher :</b> après une vingtaine de minutes sans bouger, l\u2019infanterie et l\u2019artillerie ont une tranchée qui réduit nettement leurs pertes. Elles tirent moins pendant le travail, gardent le même front, et perdent la tranchée dès qu\u2019elles bougent.</li>
    <li><b>Charger :</b> « Charge ! » montre les cibles. Touche un ennemi, ou « Charge ! » une seconde fois pour foncer sur la meilleure.</li>
    <li><b>Plusieurs unités :</b> le bouton en pointillés trace un cadre autour d\u2019elles. Un appui long prend tout un corps. « Ajouter » les prend une par une.</li>
    <li><b>Carte :</b> un doigt pour glisser, deux pour zoomer. Le bouton aux quatre flèches montre tout le champ de bataille, puis te ramène. On peut donner des ordres en pause. Si l\u2019image rame, coupe le relief en bas de ce menu.</li></ul>
    <h3>Ce qui fait gagner</h3><ul>
    <li><b>Les flancs :</b> une ligne ne tire que devant elle et pivote lentement. Prise de côté ou de dos, elle perd son moral deux à trois fois plus vite.</li>
    <li><b>La charge :</b> elle brise un ennemi ébranlé, pris de flanc ou des canons. De face contre une ligne fraîche, elle échoue souvent : use-la d\u2019abord par le feu. Une troupe qui charge ne tire pas, s\u2019essouffle vite et se replie après vingt minutes sans décision. L\u2019infanterie charge à moins de 900 m, la cavalerie à moins de 2 300 m.</li>
    <li><b>La forme :</b> courir et charger épuise. Une troupe fatiguée tire moins, avance moins et cède plus tôt.</li>
    <li><b>Le terrain :</b> bois, villages et positions tenues protègent. Les hauteurs aident à voir et à tirer. L\u2019infanterie perd moitié moins d\u2019hommes en forêt, et encore moins dans un village. Les canons et les cavaliers y gagnent un peu. En plaine, tout le monde perd 15 % d\u2019hommes en plus, sauf dans une tranchée ou derrière un mur crénelé. En normal et en difficile, l\u2019ennemi change aussi de formation et se retranche.</li>
    <li><b>Les faits d\u2019armes :</b> à certaines heures, un bouton doré ★ propose un épisode célèbre. Il ne sert qu\u2019une fois. L\u2019adversaire a les siens.</li>
    <li><b>Les tirailleurs :</b> détache-les pour éclairer et user l\u2019ennemi. Ils craignent peu le feu.</li>
    <li><b>Le général :</b> dans son cercle, les ordres sont immédiats et le moral remonte. Loin de lui, il faut attendre l\u2019estafette, surtout côté français.</li></ul>
    <h3>Troupes sans ordre</h3><p>En facile et en normal, les brigades que tu ne commandes pas suivent seules le plan de la bataille. Dès que tu donnes un ordre, elles t’obéissent. « Halte » les garde sur place, « Autonome » les rend à leur plan.</p><h3>Les deux armées</h3><ul>
    <li><b>Français :</b> le Chassepot tire à 1 200 m, le double du Dreyse, mais les estafettes sont lentes.</li>
    <li><b>Prussiens :</b> canons Krupp à 3 700 m et ordres rapides. L\u2019infanterie doit s\u2019approcher à 600 m sous le feu.</li></ul>
    <h3>Victoire</h3><ul><li><b>Français :</b> ${sc.goals.F}</li><li><b>Prussiens :</b> ${sc.goals.P}</li></ul>`;
  $('more').onclick = () => sheet(HELP() + journal() + `<div class="btns"><button data-close class="go" style="color:#1c1a17">Continuer</button><button data-brief>Exposé</button><button data-snd>Son : ${sound ? 'oui' : 'non'}</button>${VUE.dispo ? `<button data-relief>Relief : ${VUE.F === 1 ? 'non' : 'oui'}</button>` : ''}<button data-init>Troupes sans ordre : ${G.init ? 'autonomes' : 'attendent'}</button><button data-parties>Mes parties</button><button data-quit>Quitter</button></div>`);
  $('sheet').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.act) return; if (window.CAMP && document.body.classList.contains('camp') && CAMP.click(d)) return;
    if (d.pa) return gerer(d.pa, +d.pi); if ('parties' in d) { if (G && !G.over) save(); $('sheet').hidden = true; menu(); detail = null; parties(); return; }
    if (d.b) { M.decide(G, d.b); panelKey = ''; } if (d.fa) { G.ev = []; M.feat(G, d.fa); const v = G.ev; delete G.ev; events(v); blip(); } if ('brief' in d) { brief(); return; } if ('snd' in d) { sound = !sound; b.textContent = 'Son : ' + (sound ? 'oui' : 'non'); return; }
    if ('relief' in d) { VUE.regler(VUE.F === 1); b.textContent = 'Relief : ' + (VUE.F === 1 ? 'non' : 'oui'); setTimeout(() => { MAP.build(); fix(); }, 30); return; }
    if (d.ann) { annonces = (annonces + 1) % 3; try { localStorage.setItem('g1870-annonces', annonces); } catch (_) { } b.textContent = 'Annonces : ' + NA[annonces]; return; }
    if (d.ou) { const l = G.log[d.ou]; cam.x = l.x; cam.y = l.y; cam.z = Math.max(cam.z, .09); fix(); }
    if ('init' in d) { G.init = !G.init; panelKey = ''; b.textContent = 'Troupes sans ordre : ' + (G.init ? 'autonomes' : 'attendent'); return; }
    if ('quit' in d) { const c = G && G.camp != null; if (!G.over) save(); if (c) { G = null; $('sheet').hidden = true; CAMP.restore(); return; } menu(); }
    if ('camp' in d) { const g0 = G; G = null; $('sheet').hidden = true; CAMP.done(g0); return; } if ('look' in d) { $('sheet').hidden = true; return; }
    if (d.again) { begin(d.again); return; } $('sheet').hidden = true;
  });
  $('pause').onclick = () => { paused = !paused; hud(); };
  $('speed').onclick = () => { speed = speed === 4 ? 1 : speed * 2; hud(); };

  // ---------- Exposé, récit, faits d'armes, bilan ----------
  const METEO = { clair: 'Ciel clair', nuages: 'Ciel chargé, sol détrempé', pluie: 'Pluie fine et froide', froid: 'Gel vif', neige: 'Neige' }, COUL = { F: '#c2303a', P: '#2d5a9c' };
  const FX = { elan: 'Ces troupes avancent plus vite et frappent bien plus fort au contact pendant 50 minutes.', tenir: 'Ces troupes perdent un quart d\u2019hommes en moins et gardent leur moral pendant 50 minutes.', feu: 'Leur puissance de feu augmente d\u2019un tiers pendant 50 minutes.', charge: 'Les chevaux repartent frais et la charge part aussitôt sur la cible la plus proche.' };
  let banT = 0; function banner(n, x, side, when) { const b = $('phase'); b.className = side || ''; b.innerHTML = `${when ? '<i>' + when + '</i>' : ''}<b>${n}</b><span>${x}</span>`; b.hidden = false; banT = performance.now() + 5000 + x.length * 45; }
  $('phase').onclick = () => { $('phase').hidden = true; };
  let faKey = ''; function faits() { const l = M.feats(G, G.player), k = l.map(f => f.k).join(); if (k === faKey) return; faKey = k; $('faits').innerHTML = l.map(f => `<button data-f="${f.k}">★ ${f.n}</button>`).join(''); }
  $('faits').onclick = e => { const b = e.target.closest('button'), f = b && sc.fa.find(q => q.k === b.dataset.f); if (!f) return; const us = M.team(G, f); if (us[0]) { cam.x = us[0].x; cam.y = us[0].y; fix(); } sheet(`<h2>${f.n}</h2><p>${f.x}</p><p><b>${[...new Set(us.map(u => u.name))].join(', ')}.</b> ${FX[f.type]} Une seule fois dans la bataille, avant ${hm(f.t2)}.</p><div class="btns"><button data-fa="${f.k}" class="go">Donner l\u2019ordre</button><button data-close>Plus tard</button></div>`); };
  function forces(s) { const us = G.units.filter(u => u.side === s && u.type !== 'gen'), n = us.filter(u => u.type === 'inf' || u.type === 'cav').reduce((a, u) => a + u.max, 0), c = us.filter(u => u.type === 'art' || u.type === 'mit').reduce((a, u) => a + u.max / 25, 0);
    return `<h3 class="${s}">${s === 'F' ? 'Français' : 'Allemands'} : ${nf(Math.round(n / 100) * 100)} hommes, ${Math.round(c)} pièces</h3><ul class="corpsl">` + Object.keys(M.CORPS[s]).map(k => { const q = us.filter(u => u.corps === k); if (!q.length) return ''; const at = Math.min(...q.map(u => u.at)), late = at > M.START; return `<li><b>${M.CORPS[s][k].name}</b>, ${M.CORPS[s][k].chief}<i>${nf(Math.round(q.filter(u => u.type === 'inf' || u.type === 'cav').reduce((a, u) => a + u.max, 0) / 100) * 100)} h.${late ? ', vers ' + hm(at) : ''}</i></li>`; }).join('') + '</ul>'; }
  function brief() {
    sheet(`<h2>${sc.name}</h2><p class="dt">${sc.date}, ${hm(M.START)} à ${hm(M.END)}. ${METEO[sc.meteo]}${sc.mist ? ', brouillard jusqu\u2019à ' + hm(sc.mist) : ''}.</p><canvas id="plan" width="960" height="784" aria-label="Plan des positions de départ"></canvas><p>${sc.ctx}</p><p><b>Le terrain.</b> ${sc.sol}</p><p><b>Ton objectif.</b> ${sc.goals[G.player]}</p>${forces(G.player)}${forces(M.foe(G.player))}<div class="btns stick"><button data-close class="go">Au combat</button></div>`);
    const c = $('plan'), q = c.getContext('2d'), k = c.width / M.W, F = '"Archivo",Arial,sans-serif'; q.imageSmoothingQuality = 'high'; q.drawImage(MAP.base, 0, 0, c.width, c.height); q.textAlign = 'center'; q.lineJoin = 'round';
    const lab = (t, x, y, f, col, h) => { q.font = f; q.lineWidth = 7; q.strokeStyle = h; q.strokeText(t, x, y); q.fillStyle = col; q.fillText(t, x, y); }, gone = {};
    for (const u of G.units) { if (u.type === 'gen' || !(u.side === G.player || u.at <= M.START)) continue; const x = u.x * k, y = u.y * k; q.fillStyle = COUL[u.side]; q.strokeStyle = '#fffdf5'; q.lineWidth = 2;
      if (u.at <= M.START) { q.save(); q.translate(x, y); q.rotate(u.dir); const w = M.width(u) * k; q.beginPath(); q.rect(-6, -w / 2, 12, w); q.fill(); q.stroke(); if (u.type === 'art' || u.type === 'mit') { q.fillStyle = '#fffdf5'; q.beginPath(); q.arc(0, 0, 3.5, 0, 7); q.fill(); } q.restore(); }
      else if (!gone[u.corps] || u.at < gone[u.corps][0]) gone[u.corps] = [u.at, x, y]; }
    for (const n in gone) { const [t, x, y] = gone[n], a = Math.atan2(c.height / 2 - y, c.width / 2 - x), X = Math.max(26, Math.min(c.width - 26, x)), Y = Math.max(26, Math.min(c.height - 26, y)); q.save(); q.translate(X, Y); q.rotate(a); q.fillStyle = COUL[G.player]; q.strokeStyle = '#fffdf5'; q.lineWidth = 2.5; q.beginPath(); q.moveTo(-14, -9); q.lineTo(16, -9); q.lineTo(16, -19); q.lineTo(42, 0); q.lineTo(16, 19); q.lineTo(16, 9); q.lineTo(-14, 9); q.closePath(); q.fill(); q.stroke(); q.restore(); lab(hm(t), Math.max(60, Math.min(c.width - 60, X + Math.cos(a) * 20)), Y + (Y > c.height - 80 ? -30 : 46), '700 26px ' + F, COUL[G.player], 'rgba(255,253,240,.9)'); }
    for (const v of M.VILLAGES) if (v.vp) lab(v.name, Math.max(90, Math.min(c.width - 90, v.x * k)), v.y * k + 34, '700 28px ' + F, '#201a10', 'rgba(255,250,228,.9)');
  }
  const journal = () => `<details><summary>Journal de la bataille</summary><ol class="jrn">${G.log.map(l => `<li class="${l.kind}"><b>${hm(l.t)}</b> ${l.txt}</li>`).join('')}</ol></details>`;
  function bilan() { // tout ce que chaque brigade a donné et reçu
    const B = new Map(); for (const u of G.units) if (u.type !== 'gen' && u.st !== 'off') { const k = u.side + u.name; B.has(k) ? B.get(k).push(u) : B.set(k, [u]); }
    const us = [...B.values()].map(l => { const v = l.filter(q => !q.merged), n = f => v.filter(q => q.sk == null && q.st === f).length, t = v.filter(q => q.sk == null).length; return { ...l[0], lost: v.reduce((a, q) => a + q.max - q.men, 0), full: v.reduce((a, q) => a + q.max, 0), kills: l.reduce((a, q) => a + (q.kills || 0), 0), st: n('gone') === t ? 'gone' : n('gone') + n('rout') > t / 2 ? 'rout' : '' }; });
    if (!us.length) return ''; const best = s => us.filter(u => u.side === s).sort((a, b) => b.kills - a.kills)[0], hurt = us.filter(u => u.lost > 100).sort((a, b) => b.lost / b.full - a.lost / a.full)[0], tab = s => `<h3 class="${s}">${s === 'F' ? 'Français' : 'Allemands'}</h3><table><tr><th>Unité</th><th>Effectif</th><th>Pertes</th><th>Infligées</th></tr>${us.filter(u => u.side === s).sort((a, b) => b.lost - a.lost).map(u => `<tr><td>${u.name}${u.st === 'gone' ? ' <em>détruite</em>' : u.st === 'rout' ? ' <em>en déroute</em>' : ''}</td><td>${nf(u.full)}</td><td>${nf(u.lost)}</td><td>${nf(u.kills)}</td></tr>`).join('')}</table>`;
    const b = best(G.player), e = best(M.foe(G.player)), fa = (sc.fa || []).filter(f => G.fa && G.fa[f.k]);
    return `<h3>À l\u2019ordre de l\u2019armée</h3><ul>${b && b.kills > 50 ? `<li><b>${b.name}</b> a fait le plus de mal à l\u2019ennemi : ${nf(b.kills)} hommes hors de combat.</li>` : ''}${e && e.kills > 50 ? `<li>Votre adversaire le plus dur : <b>${e.name}</b>, ${nf(e.kills)} hommes touchés.</li>`.replace('Votre', 'Ton') : ''}${hurt ? `<li><b>${hurt.name}</b> a payé le prix fort : ${Math.round(100 * hurt.lost / hurt.full)} % de pertes.</li>` : ''}${fa.length ? `<li>Faits d\u2019armes : ${fa.map(f => f.n + ' (' + hm(G.fa[f.k]) + ')').join(', ')}.</li>` : ''}</ul><details><summary>Bilan par brigade</summary>${tab(G.player)}${tab(M.foe(G.player))}</details>${journal()}`;
  }

  // ---------- Bandeau, messages, conseils ----------
  let vpKey = '';
  function hud() {
    faits(); $('faits').style.bottom = $('panel').offsetHeight + 10 + 'px'; if (!$('phase').hidden && performance.now() > banT) $('phase').hidden = true; $('clock').textContent = hm(G.t); $('day').firstChild.style.width = 100 * (G.t - M.START) / (M.END - M.START) + '%';
    $('pause').classList.toggle('on', paused); $('pause').textContent = paused ? 'Jouer' : 'Pause'; $('speed').textContent = '×' + speed;
    const l = M.losses(G), a = l.Ft - l.F, b = l.Pt - l.P; $('bal').style.width = 100 * a / (a + b || 1) + '%';
    const hold = G.hold.F || G.hold.P, k = JSON.stringify([G.vps.map(v => v.owner + !!v.prog), hold]);
    if (k !== vpKey) {
      vpKey = k; const key = sc.stars ? sc.stars[G.player] : sc.sudden[sc.att].keys;
      $('vps').innerHTML = G.vps.map(v => { const p = M.VILLAGES.find(q => q.id === v.id), t = ['F', 'P'].some(s => G.hold[s] && sc.sudden[s].keys.includes(v.id)) ? ' ' + (60 - hold) + '′' : ''; return `<button data-v="${v.id}" class="${v.owner} ${key.includes(v.id) ? 'key' : ''} ${v.prog ? 'prog' : ''}">${p.name}${t}</button>`; }).join('');
    }
  }
  $('vps').onclick = e => { const b = e.target.closest('button'); if (!b) return; const p = M.VILLAGES.find(q => q.id === b.dataset.v); cam.x = p.x; cam.y = p.y; fix(); };
  // annonces : une seule ligne fine et brève ; tout le reste est dans le journal, qu'on ouvre d'un geste
  const NA = ['aucune', 'importantes', 'toutes']; let annonces = 1, lus = null; try { const v = localStorage.getItem('g1870-annonces'); if (v != null) annonces = +v; } catch (_) { }
  const grave = l => l.kind === 'info' || / passe aux | tiennent leurs |Fait d’armes|Il faut les garder/.test(l.txt) || l.kind === G.player && /hors de combat/.test(l.txt);
  const compte = () => $('jrn').classList.toggle('neuf', G.log.length > 0 && G.log[G.log.length - 1] !== lus);
  $('jrn').onclick = () => { lus = G.log[G.log.length - 1]; compte(); paused = true; hud(); sheet(`<h2>Journal</h2><p>Touche une ligne pour aller voir sur la carte.</p><ol class="jrn vif">${G.log.map((l, i) => [l, i]).reverse().slice(0, 80).map(([l, i]) => `<li class="${l.kind}"><button data-ou="${i}" ${l.x == null ? 'disabled' : ''}><b>${hm(l.t)}</b> ${l.txt}</button></li>`).join('') || '<li>Rien à signaler.</li>'}</ol><div class="btns"><button data-close class="go">Continuer</button><button data-ann="1">Annonces : ${NA[annonces]}</button></div>`); };
  function say(txt, kind, x, y) { feed.push({ txt, kind, x, y, until: performance.now() + 3600 }); if (feed.length > 1) feed.shift(); drawFeed(); }
  function drawFeed() { $('feed').innerHTML = feed.map((f, i) => `<button data-i="${i}" class="${f.kind === 'F' || f.kind === 'P' ? f.kind : ''}">${f.txt}</button>`).join(''); }
  $('feed').onclick = e => { const b = e.target.closest('button'), f = b && feed[b.dataset.i]; if (f && f.x != null) { cam.x = f.x; cam.y = f.y; fix(); } };
  const TIPS = () => ['', (G.player === 'F' ? 'Tu commandes les Français, sous le drapeau tricolore. ' : 'Tu commandes les Prussiens, sous le drapeau noir et blanc. ') + sc.tip[G.player] + ' Touche une de tes lignes.',
    'Trace sa route avec le doigt, comme une flèche. Le secteur clair montre où elle peut tirer : garde l\u2019ennemi devant elle.',
    G.player === 'F' ? 'Reste à longue portée, où le Chassepot domine, et garde tes généraux près des troupes. Objectif : ' + sc.goals.F : 'Écrase-les d\u2019obus, puis déborde un flanc. Objectif : ' + sc.goals.P];
  function showTip() { const t = tip && TIPS()[tip]; $('tip').hidden = !t; if (t) { $('tip').innerHTML = '<button>' + (tip === 3 ? 'Compris' : 'Passer') + '</button>' + t; $('tip').firstChild.onclick = () => { tip = 0; paused = false; hud(); showTip(); }; } }
  function nextTip() { tip++; if (tip === 3) { paused = false; hud(); } if (tip > 3) tip = 0; showTip(); }

  // ---------- Son ----------
  let AC = null, noise = null, lastB = 0, lastR = 0;
  function audio() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); noise = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (_) { AC = null; } }
  function burst(freq, len, vol) { if (!AC || !sound) return; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(), t = AC.currentTime; s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq / 5, t + len); a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(a).connect(AC.destination); s.start(t, Math.random() * .3, len); }
  const near = (x, y) => { const d = Math.hypot(sx(x, y) - vw / 2, sy(x, y) - vh / 2) / Math.max(vw, vh); return Math.max(.12, 1 - d); };
  const boom = (x, y) => { const n = performance.now(); if (n - lastB < 130) return; lastB = n; burst(260, 1, .4 * near(x, y)); };
  const rattle = (x, y) => { const n = performance.now(); if (n - lastR < 90) return; lastR = n; const v = .1 * near(x, y); for (let i = 0; i < 3; i++) setTimeout(() => burst(3200, .07, v), i * 38 + Math.random() * 25); };
  const blip = () => burst(900, .06, .12);
  function clairon() { if (!AC || !sound) return; const t = AC.currentTime; [[392, 0, .11], [392, .13, .11], [523, .26, .11], [523, .39, .11], [659, .52, .34]].forEach(([f, d, l]) => { const o = AC.createOscillator(), q = AC.createBiquadFilter(), a = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; q.type = 'lowpass'; q.frequency.value = 1700; a.gain.setValueAtTime(.0001, t + d); a.gain.linearRampToValueAtTime(.07, t + d + .02); a.gain.linearRampToValueAtTime(.0001, t + d + l); o.connect(q).connect(a).connect(AC.destination); o.start(t + d); o.stop(t + d + l + .02); }); }

  // ---------- Effets ----------
  const rn = n => (Math.random() - .5) * n;
  function puff(x, y, r, max, a, c, z) { if (fx.length < 620) fx.push({ k: 'puff', c: c || 'b', v: Math.random() * 4 | 0, x, y, z, r, t: -Math.random() * .4, max: max * (calm ? .5 : 1), a: a || .8 }); }
  const aim = {}, burn = {}; // villages touchés par les obus : ils finissent par brûler
  function impact(x, y, air) {
    fx.push({ k: 'glow', x, y, z: air ? 60 : 0, t: 0, max: .22, r: 90 }); if (air) { puff(x, y, 34, 2.6, .9, 'b', 60); for (let i = 0; i < 6; i++) fx.push({ k: 'grain', x, y, z: 60, t: 0, max: .5, vx: rn(260), vy: rn(120), vz: -60 }); return; }
    for (let i = 0; i < 3; i++) puff(x + rn(40), y + rn(24), 30, 1.7, .9, 't'); puff(x, y, 34, 3.2, .5); for (let i = 0; i < 4; i++) puff(x, y, 16 + i * 5, 1.1 + i * .25, .85, sc.season === 'hiver' ? 'b' : 't', 26 + i * 30); if (cam.z > .11) for (let i = 0; i < 7; i++) { const a = i * .9; puff(x + Math.cos(a) * 58, y + Math.sin(a) * 40, 15, 1.4, .4, sc.season === 'hiver' ? 'b' : 't'); } for (let i = 0; i < 9; i++) fx.push({ k: 'grain', x, y, z: 0, t: 0, max: .7, vx: rn(230), vy: rn(110), vz: 130 + Math.random() * 150 });
    if (Math.random() < .5) MAP.decal({ k: 'trou', x, y, r: 9 + Math.random() * 7 }); for (const v of M.VILLAGES) if (Math.hypot(v.x - x, v.y - y) < v.r * 1.15) burn[v.id] = (burn[v.id] || 0) + 1;
  }
  let vieT = 0; function vie(dt) { // cheminées des villages épargnés, poussière des colonnes en marche
    vieT += dt; if (vieT < .5 || calm || cam.z < .085 || fx.length > 380) return; vieT = 0; const L = MAP.houses; for (let i = 0; i < 3 && L.length; i++) { const b = L[Math.random() * L.length | 0], p = pr(b[0], b[1]); if (p[0] < 0 || p[1] < 60 || p[0] > vw || p[1] > vh) continue; fx.push({ k: 'puff', up: 1, c: 'b', v: i, x: b[0] + rn(20), y: b[1] - 6, z: 62, r: 7, t: 0, max: 5, a: .3 }); }
    if (sc.season === 'ete' && sc.meteo !== 'pluie') for (const u of G.units) if (u.moving && u.type === 'inf' && M.act(u) && (u.vis || u.side === G.player) && Math.random() < (u.fo === 'col' || u.run ? .7 : .25)) puff(u.x - Math.cos(u.dir) * 60 + rn(80), u.y - Math.sin(u.dir) * 60 + rn(60), 22, 2.6, .24, 't');
  }
  let fireT = 0; function fires(dt) { // colonnes de fumée noire au-dessus des villages bombardés
    fireT += dt; if (fireT < .16) return; fireT = 0; for (const v of M.VILLAGES) { const n = Math.min(6, ((burn[v.id] || 0) - 10) / 9 | 0); for (let i = 0; i < n; i++) if (Math.random() < .55) { const a = i * 2.4 + v.x, d = v.r * (.25 + i * .1), x = v.x + Math.cos(a) * d, y = v.y + Math.sin(a) * d * .8; if (fx.length < 520) { fx.push({ k: 'puff', up: 1, c: 'n', v: Math.random() * 4 | 0, x: x + rn(14), y, z: 24, r: 26, t: 0, max: 5.5, a: .62 }); fx.push({ k: 'flame', x: x + rn(26), y: y + rn(8), z: 14, t: 0, max: .45, r: 26 + Math.random() * 22 }); } } }
  }
  function events(ev) {
    for (const e of ev) {
      if (e.k === 'fire') {
        const u = U(e.u), t = U(e.e), L = men.get(u.id) || [], c = Math.cos(u.dir), s = Math.sin(u.dir); aim[u.id] = G.t + 1.6;
        if (u.type === 'art') {
          const m = L.length ? L[Math.random() * L.length | 0] : u, x = (m.x || u.x) + c * 60, y = (m.y || u.y) + s * 60; m.rec = 1;
          fx.push({ k: 'glow', x, y, z: 34, t: 0, max: .16, r: 95 }); for (let i = 0; i < 4; i++) puff(x + c * i * 26, y + s * i * 26, 30 + i * 6, 6, .85, 'b', 30);
          fx.push({ k: 'shell', x, y, x2: t.x + rn(340), y2: t.y + rn(340), t: 0, max: .6, air: u.side === 'F' && sc.id !== 'coul' }); boom(u.x, u.y);
        } else {
          const n = u.type === 'mit' ? 5 : u.sk != null ? 3 : 10;
          for (let i = 0; i < n && L.length; i++) { const m = L[Math.random() * L.length | 0], d = -Math.random() * .9; if (m.x == null) continue; fx.push({ k: 'glow', x: m.x + c * 48, y: m.y + s * 48, z: 62, t: d, max: .1, r: 34 }); if (fx.length < 560) fx.push({ k: 'puff', c: 'b', v: i & 3, x: m.x + c * 62, y: m.y + s * 62, z: 58, r: 17, t: d, max: 4 + Math.random() * 2, a: .7 }); }
          rattle(u.x, u.y);
        }
      } else if (e.k === 'melee') { for (let i = 0; i < 3; i++) puff(e.x + rn(300), e.y + rn(300), 30, 2, .5, 't'); rattle(e.x, e.y); }
      else if (e.k === 'choc') { fx.push({ k: 'mot', x: e.x, y: e.y, t: 0, max: 1.6 }, { k: 'ring', x: e.x, y: e.y, t: 0, max: .6, c: '#ffd98a' }); for (let i = 0; i < 12; i++) puff(e.x + rn(420), e.y + rn(420), 34, 2.4, .6, 't'); burst(420, .5, .35 * near(e.x, e.y)); rattle(e.x, e.y); }
      else if (e.k === 'phase') { if (annonces === 2) banner(e.p.n, e.p.x, '', 'Ce jour-là, à ' + hm(e.p.t)); } else if (e.k === 'feat' && (e.f.s === G.player || U(M.team(G, e.f)[0]?.id ?? 0).vis)) { fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, max: 1.2, c: '#f2cf63' }); if (e.f.s !== G.player) annonces === 2 ? banner(e.f.n, e.f.x, e.f.s) : annonces && say(hm(G.t) + '. ' + e.f.n, e.f.s, e.x, e.y); }
    }
  }

  // ---------- Soldats : chacun rejoint sa place dans la ligne ----------
  const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v) - .5; };
  function slots(u) { // la formation change le nombre de rangs et l'écart entre les hommes
    const s = slots0(u); if (u.fo === 'col') return [s[0], Math.min(s[0], u.type === 'cav' ? 5 : 8), u.type === 'cav' ? 330 : 190, s[3] * .6]; if (u.fo === 'disp') return u.type === 'inf' ? [s[0], 2, 120, 38] : [s[0], s[1], s[2] * 1.5, s[3] * 2.5]; if (u.fo === 'carre') return [s[0], Math.max(2, Math.round(Math.sqrt(s[0]))), M.width(u), 4]; return s;
  }
  function slots0(u) {
    if (u.type === 'gen') return [4, 1, 60, 0]; if (u.type === 'inf') return u.sk != null ? [Math.max(4, Math.round(u.men / 42)), 1, 0, 80] : [Math.max(8, Math.round(u.men / 40)), 4, 36, 7];
    if (u.type === 'cav') return [Math.max(5, Math.round(u.men / 62)), 2, 95, 18]; return [Math.max(2, Math.round(u.men / (u.type === 'mit' ? 110 : 150))), 1, 0, 10];
  }
  function troops(dt, run) {
    for (const u of G.units) {
      let L = men.get(u.id); if (!M.act(u) || !(u.vis || u.side === G.player)) { if (L && !M.act(u)) { if (!u.merged) for (const m of L) if (Math.random() < .4) corpse(m, u); } men.delete(u.id); continue; }
      const [n, rows, dep, jit] = slots(u), w = M.width(u), c = Math.cos(u.dir), s = Math.sin(u.dir), per = Math.ceil(n / rows);
      const fresh = !L; if (!L) men.set(u.id, L = []);
      while (L.length > n) { const i = Math.random() * L.length | 0; if (!fresh) corpse(L[i], u); L[i] = L[L.length - 1]; L.pop(); }
      while (L.length < n) L.push({ x: null, k: Math.random() * 9 });
      const rout = u.st === 'rout' ? 130 : 0, sp = (u.type === 'inf' ? 150 : 420) * dt * (run ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const m = L[i], r = i % rows, col = (i / rows | 0), J = jit + rout, ly = per > 1 ? (col / (per - 1) - .5) * w : 0, lx = (rows > 1 ? (.5 - r) * dep : 0) + hash(u.id, i) * J * 2, oy = ly + hash(i, u.id) * J + (r ? w / per / 2 : 0);
        const X = u.x + c * lx - s * oy, Y = u.y + s * lx + c * oy;
        if (m.x == null || Math.abs(m.x - X) > 900 || Math.abs(m.y - Y) > 900) { m.x = X; m.y = Y; m.go = 0; continue; }
        const dx = X - m.x, dy = Y - m.y, d = Math.hypot(dx, dy); if (d > 6 && sp) { const q = Math.min(1, sp / d); m.x += dx * q; m.y += dy * q; m.go = 1; m.a = Math.atan2(dy, dx); } else if (sp) m.go = 0;
      }
    }
  }
  const UM = 2.2; // mètres de terrain par unité de dessin, pour les traces au sol
  function corpse(m, u) { if (m.x == null || !MAP.base) return; const cav = u.type === 'cav' && Math.random() < .6, b = MAP.body(MAP.kind(u), cav); MAP.decal({ s: b.s, x: m.x + rn(20), y: m.y + rn(16), a: cav ? rn(.8) : rn(6.3), w: b.w * UM * (cav ? 1 : .8), h: b.h * UM * (cav ? 1 : .8) }); }

  // ---------- Rendu ----------
  const smooth = p => { if (p.length < 3) return p; const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let t = .25; t <= 1; t += .25) o.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } return o; };
  // écusson sur une hampe fine : arme, effectif, nom, moral
  function ecu(u, x, y) {
    if (cam.z < .1 && !u.s) { const e = cam.z < .05 ? .72 : .85; g.save(); g.translate(x, y); g.scale(e, e); const t = ecu0(u, 0, 0); g.restore(); return y + t * e; } return ecu0(u, x, y);
  }
  // étiquettes : la première posée garde sa place, les suivantes s'effacent
  let pris = []; const libre = (x, y, w, h) => { for (const b of pris) if (x < b[2] && x + w > b[0] && y < b[3] && y + h > b[1]) return false; pris.push([x, y, x + w, y + h]); return true; };
  function ecu0(u, x, y) {
    const s = u.s != null ? u.s : sel.has(u.id), h = cam.z > .1 ? 40 : 30, t = y - h - 14, big = cam.z > .1 || s, a = 9; g.strokeStyle = 'rgba(236,228,204,.75)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x, t + 16); g.stroke();
    if (big) { g.font = '700 14px "Old Standard TT",Georgia,serif'; const n = nf(u.men), tw = g.measureText(n).width + 8, nw = (g.font = '13px "Old Standard TT",Georgia,serif', Math.max(tw, g.measureText(u.name).width + 8)), named = (sel.size ? s && cam.z > .1 && !entiere([...sel].map(U)) && sel.size > 1 : cam.z > .17) && libre(x + a, t - 1, nw, 29), w = named ? nw : tw; if (named || s && sel.size === 1 || libre(x + a, t - 1, tw, 16)) { boites[u.id] = [x + a, t - 1, x + a + w, t + (named ? 28 : 15)]; g.fillStyle = s ? 'rgba(74,48,16,.9)' : 'rgba(18,16,13,.66)'; g.fillRect(x + a, t - 1, w, named ? 29 : 16); g.textAlign = 'left'; g.fillStyle = '#f5edd8'; g.font = '700 14px "Old Standard TT",Georgia,serif'; g.fillText(n, x + a + 3, t + 11); if (named) { g.fillStyle = '#d8ccae'; g.font = '13px "Old Standard TT",Georgia,serif'; g.fillText(u.name, x + a + 3, t + 24); } g.textAlign = 'center'; } }
    const f = () => { g.beginPath(); g.moveTo(x - a, t - 2); g.lineTo(x + a, t - 2); g.lineTo(x + a, t + 9); g.quadraticCurveTo(x + a - 1, t + 15, x, t + 19); g.quadraticCurveTo(x - a + 1, t + 15, x - a, t + 9); g.closePath(); }; f(); const q = g.createLinearGradient(x - a, t, x + a, t + 18), F = u.side === 'F'; q.addColorStop(0, F ? '#d2473f' : '#5b86c4'); q.addColorStop(1, F ? '#7a1716' : '#1d3c6e'); g.fillStyle = q; g.fill(); g.strokeStyle = s ? '#ffd873' : '#e6dcc0'; g.lineWidth = s ? 2.4 : 1.3; g.stroke();
    g.strokeStyle = g.fillStyle = '#f7efda'; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); if (u.type === 'inf') { g.moveTo(x - 4.5, t + 12); g.lineTo(x + 4.5, t + 1.500); if (u.sk != null) { g.moveTo(x - 4.5, t + 1.5); g.lineTo(x + 4.5, t + 12); } g.stroke(); } else if (u.type === 'cav') { g.arc(x - 1, t + 7, 5, -1.9, 1.3); g.stroke(); } else { g.moveTo(x - 5, t + 5); g.lineTo(x + 5, t + 2.5); g.stroke(); g.beginPath(); g.arc(x - 1.5, t + 9, 3, 0, 7); g.stroke(); }
    const m = Math.max(0, Math.min(1, u.morale / 100)); g.fillStyle = '#14100b'; g.fillRect(x - a, t - 7, a * 2, 3.4); g.fillStyle = m > .55 ? '#86b85a' : m > .3 ? '#e0a83a' : '#d2473f'; g.fillRect(x - a, t - 7, a * 2 * m, 3.4); return t - 6;
  }
  // lumière d'orage : le centre éclairé, les bords dans l'ombre
  let lum = null; function lumiere() { if (!lum || lum.w !== vw || lum.h !== vh) { const q = g.createRadialGradient(vw * .52, vh * .45, Math.min(vw, vh) * .3, vw * .5, vh * .5, Math.max(vw, vh) * .72), w = sc.season === 'hiver' ? .3 : .5; q.addColorStop(0, 'rgba(255,226,150,.05)'); q.addColorStop(.5, 'rgba(20,16,20,.08)'); q.addColorStop(1, `rgba(10,8,14,${w})`); lum = { w: vw, h: vh, q }; } g.fillStyle = lum.q; g.fillRect(0, 0, vw, vh); }
  // flèche d'état-major : ruban qui s'élargit, pointe large
  function arrow(pts, col, wait) {
    const p = smooth(pts), n = p.length; if (n < 2 || Math.hypot(p[n - 1][0] - p[0][0], p[n - 1][1] - p[0][1]) < 6) return;
    let k = n - 2; while (k > 0 && Math.hypot(p[n - 1][0] - p[k][0], p[n - 1][1] - p[k][1]) < 16) k--;
    const a = Math.atan2(p[n - 1][1] - p[k][1], p[n - 1][0] - p[k][0]), body = p.slice(0, k + 1), e = p[n - 1], nx = [Math.cos(a), Math.sin(a)]; body.push([e[0] - nx[0] * 14, e[1] - nx[1] * 14]);
    const L = [], Q = []; body.forEach((q, i) => { const b = body[Math.min(body.length - 1, i + 1)], z = body[Math.max(0, i - 1)], t = Math.atan2(b[1] - z[1], b[0] - z[0]), w = 2 + 5 * i / (body.length - 1); L.push([q[0] - Math.sin(t) * w, q[1] + Math.cos(t) * w]); Q.unshift([q[0] + Math.sin(t) * w, q[1] - Math.cos(t) * w]); });
    const b = body[body.length - 1], O = [...L, [b[0] - nx[1] * 14, b[1] + nx[0] * 14], [e[0] + nx[0] * 6, e[1] + nx[1] * 6], [b[0] + nx[1] * 14, b[1] - nx[0] * 14], ...Q];
    g.beginPath(); O.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.globalAlpha = wait ? .45 : .78; g.fillStyle = col; g.fill(); g.globalAlpha = 1; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,250,230,.9)'; g.lineWidth = 1.5; g.setLineDash(wait ? [6, 5] : []); g.stroke(); g.setLineDash([]);
  }
  const poser = (x, y, i) => { const p = pr(x, y); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); };
  function cercle(x, y, r, a, b) { a = a || 0; const e = b == null ? a + 6.2832 : b, n = Math.max(3, Math.ceil((e - a) * 9)); g.beginPath(); for (let i = 0; i <= n; i++) { const t = a + (e - a) * i / n; poser(x + Math.cos(t) * r, y + Math.sin(t) * r, i); } } // posé sur le relief
  function front(x, y, w, a) { g.beginPath(); for (let i = 0; i <= 4; i++) { const t = (i / 2 - 1) * w; poser(x - Math.sin(a) * t, y + Math.cos(a) * t, i); } }
  function ghost(u, x, y, a) { g.strokeStyle = 'rgba(255,250,230,.9)'; g.lineWidth = 5; g.lineCap = 'round'; g.globalAlpha = .75; front(x, y, M.width(u) / 2, a); g.stroke(); g.globalAlpha = 1; }
  function sector(u, X, Y, D) { // secteur de tir : la ligne et son arc
    const r = M.range(u); if (!r) return; if (X == null) { X = u.x; Y = u.y; D = u.dir; } const w = M.width(u) * .42, c = Math.cos(D), s = Math.sin(D), A = [X + s * w, Y - c * w], B = [X - s * w, Y + c * w];
    g.beginPath(); poser(A[0], A[1], 0); for (const [o, a, b] of [[A, D - M.ARC, D], [B, D, D + M.ARC]]) for (let i = 0; i <= 10; i++) { const t = a + (b - a) * i / 10; poser(o[0] + Math.cos(t) * r, o[1] + Math.sin(t) * r, 1); } poser(B[0], B[1], 1); g.closePath(); g.fillStyle = 'rgba(255,248,215,.16)'; g.fill(); g.strokeStyle = 'rgba(255,248,215,.75)'; g.lineWidth = 1.5; g.stroke();
  }
  function flag(u, x, y, big) {
    const f = u.side === 'F' ? ['#2b4c93', '#f6f3ea', '#c8303a'] : /bavaro/.test(u.name) ? ['#4a86bd', '#f6f3ea', '#4a86bd'] : ['#141418', '#f6f3ea', '#141418'], w = big ? 21 : 17, h = big ? 14 : 11, wv = Math.sin(performance.now() / 260 + u.id) * (calm ? 0 : 1.3), t = y - (big ? 40 : 33);
    g.fillStyle = '#2a1c0c'; g.fillRect(x - 1, t, 2, y - t); const pan = (x0, y0, w0, h0, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + w0 / 2, y0 + wv, x0 + w0, y0); g.lineTo(x0 + w0, y0 + h0); g.quadraticCurveTo(x0 + w0 / 2, y0 + h0 + wv, x0, y0 + h0); g.fill(); };
    if (u.st === 'rout') pan(x + 1, t, w, h, '#fff'); else if (u.side === 'F') f.forEach((c, i) => pan(x + 1 + i * w / 3, t, w / 3 + .4, h, c)); else f.forEach((c, i) => pan(x + 1, t + i * h / 3, w, h / 3 + .4, c));
    g.fillStyle = 'rgba(15,12,8,.8)'; g.fillRect(x, t + h + 2, w + 2, 5); g.fillStyle = u.morale > 55 ? '#8fd14f' : u.morale > 30 ? '#f2b63c' : '#ee4b3a'; g.fillRect(x + 1, t + h + 3, w * u.morale / 100, 3); return t;
  }
  // Ombres de nuages, heure du jour, brume, neige et pluie
  function clouds() { if (sc.season === 'hiver' && sc.meteo !== 'froid') return; const t = calm ? 0 : performance.now() / 1000, im = MAP.smoke('n'); g.globalAlpha = sc.meteo === 'clair' ? .13 : .22; for (let i = 0; i < 5; i++) { const w = 3400 + i * 500, x = (i * 3100 + t * 38) % (M.W + 5000) - 3800, y = (i * 4300) % M.H - 1400; g.drawImage(im[i & 3], sx(x, y), sy(x, y), w * cam.z, w * .7 * cam.z); } g.globalAlpha = 1; }
  function air() { const h = G.t / 60, [a, b] = SUN[sc.season], bas = Math.max(0, 1 - Math.min(h - a, b - h) / 4.5), hiv = sc.season === 'hiver'; return { season: sc.season, calm, rase: (hiv ? 1.5 : 2.3) + bas * 1.6, nuages: sc.meteo === 'clair' ? .2 : hiv ? .1 : .3, loin: sc.meteo === 'clair' ? .42 : .62 }; } // soleil rasant matin et soir, ombres de nuages, lointains voilés
  const SUN = { ete: [4.9, 19.6], automne: [7, 16.9], hiver: [7.8, 16.6] };
  function light() { const h = G.t / 60, [a, b] = SUN[sc.season], K = [[a - 1, 96, 108, 160], [a, 232, 176, 150], [a + 1, 255, 226, 186], [a + 2.4, 255, 255, 255], [b - 2.6, 255, 252, 244], [b - 1, 255, 222, 172], [b, 244, 190, 156], [b + .7, 158, 148, 192], [b + 1.6, 92, 102, 156]]; if (h <= K[0][0]) return K[0].slice(1); for (let i = 1; i < K.length; i++) if (h < K[i][0]) { const p = K[i - 1], q = K[i], t = (h - p[0]) / (q[0] - p[0]); return [1, 2, 3].map(j => p[j] + (q[j] - p[j]) * t); } return K[K.length - 1].slice(1); }
  function sky() {
    const c = light(), t = calm ? 0 : performance.now() / 1000; if (sc.season === 'hiver') [226, 228, 240].forEach((v, i) => { c[i] = Math.min(255, c[i] * .5 + v * .5 + 8); }); if (c[0] + c[1] + c[2] < 755) { g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${c.map(v => v | 0).join()})`; g.fillRect(0, 0, vw, vh); g.globalCompositeOperation = 'source-over'; if (c[2] > c[0]) for (const v of M.VILLAGES) if ((burn[v.id] || 0) > 18) { const r = v.r * 2.2 * cam.z; g.globalCompositeOperation = 'lighter'; g.globalAlpha = .4; g.drawImage(MAP.glow(), sx(v.x, v.y) - r, sy(v.x, v.y) - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
    if (sc.mist && G.t < sc.mist + 40) { const a = Math.min(1, (sc.mist + 40 - G.t) / 80), im = MAP.smoke('b'); g.globalAlpha = .24 * a; g.fillStyle = '#e4e8e6'; g.fillRect(0, 0, vw, vh); g.globalAlpha = .5 * a; for (let i = 0; i < 26; i++) { const w = 3000 + i % 3 * 700, x = (i * 1130 + t * 22) % (M.W + 4000) - 2800, y = 1800 + (i * 1730) % 8000 - 900; if (sx(x, y) > vw || sx(x + w, y) < 0) continue; g.drawImage(im[i & 3], sx(x, y), sy(x, y), w * cam.z, w * .5 * cam.z); } g.globalAlpha = 1; }
    if (calm) return; if (sc.meteo === 'neige') { g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 130; i++) { const s = 1 + (i % 4) * .55, x = ((i * 137.5 + t * 16 * s + Math.sin(t + i) * 12 - cam.x * cam.z * .6) % (vw + 20) + vw + 20) % (vw + 20) - 10, y = ((i * 91.3 + t * 42 * s - cam.y * cam.z * .6) % (vh + 20) + vh + 20) % (vh + 20) - 10; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } }
    if (sc.meteo === 'pluie') { g.strokeStyle = 'rgba(225,235,240,.32)'; g.lineWidth = 1.1; g.beginPath(); for (let i = 0; i < 110; i++) { const x = (i * 97.3 + t * 90) % (vw + 40), y = (i * 61.7 + t * 620 * (1 + (i % 3) * .2)) % (vh + 40); g.moveTo(x, y); g.lineTo(x - 3, y - 15); } g.stroke(); }
  }
  // Un écusson par brigade tant que ses bataillons sont proches ; de près, ou pour un bataillon choisi seul, un écusson chacun.
  function marques(us) {
    const out = [], M1 = new Map();
    for (const u of us) {
      if (u.type === 'gen') { out.push(u); continue; } const s = sel.has(u.id), seul = u.sk != null || !u.bt || cam.z > .24;
      if (seul) { out.push({ ...u, s, name: u.bt ? u.bt.replace(/ bataillons?/, ' bat.').replace(/ régiment/, ' rég.') + ' ' + u.name : u.name }); continue; }
      const k = u.side + u.name + s, l = M1.get(k) || []; if (!l.length) M1.set(k, l); const t = l.find(q => M.dist(q[0], u) < 1300); t ? t.push(u) : l.push([u]);
    }
    for (const l of M1.values()) for (const t of l) {
      const a = t[0], n = t.length, moy = f => t.reduce((x, u) => x + f(u), 0), men = moy(u => u.men); if (n < 2) { out.push({ ...a, s: sel.has(a.id) }); continue; }
      const o = t.find(u => u.order && u.order.k === 'charge') || t.find(u => u.pend) || a;
      out.push({ ...a, s: sel.has(a.id), x: moy(u => u.x) / n, y: moy(u => u.y) / n, men, morale: moy(u => u.morale * u.men) / Math.max(1, men), st: t.filter(u => u.st === 'rout').length > n / 2 ? 'rout' : t.some(u => u.st === 'melee') ? 'melee' : 'idle', flk: Math.max(...t.map(u => u.flk || -99)), order: o.order, pend: o.pend });
    }
    return out;
  }
  // de très loin, chaque bataillon devient une barre de couleur, comme sur une carte d'état-major
  function barre(u) {
    const S = sel.has(u.id), e = Math.max(7, Math.min(10, 190 * cam.z)), w = Math.max(M.width(u) * .92, 13 / cam.z) / 2, p = pr(u.x, u.y), a = Math.atan2(Math.cos(u.dir) * VUE.f, -Math.sin(u.dir)), W = w * cam.z * p[2] * Math.hypot(Math.sin(u.dir), Math.cos(u.dir) * VUE.f);
    g.save(); g.translate(p[0], p[1]); g.rotate(a); if (u.st === 'rout') g.globalAlpha = .55; const L = Math.max(6, W);
    g.fillStyle = S ? '#ffe27a' : '#14100c'; g.fillRect(-L - 3, -e / 2 - 3, 2 * L + 6, e + 6); g.fillStyle = '#fffaf0'; g.fillRect(-L - 1.5, -e / 2 - 1.5, 2 * L + 3, e + 3); g.fillStyle = CAMPC[u.side]; g.fillRect(-L, -e / 2, 2 * L, e);
    g.fillStyle = g.strokeStyle = '#fffaf0'; g.lineWidth = 1.6; if (u.type === 'cav') { g.beginPath(); g.moveTo(-3.5, e / 2); g.lineTo(3.5, -e / 2); g.stroke(); } else if (u.type !== 'inf') { g.beginPath(); g.arc(0, 0, 2.2, 0, 7); g.fill(); }
    g.restore();
  }
  // de plus près, un socle à la couleur du camp sous chaque bataillon
  const CAMPC = { F: '#d8232f', P: '#1f63c8' };
  function socle(u, s) { // tapis de couleur en perspective : ombre portée, dégradé de l'avant vers l'arrière, filet clair, galon doré si choisi
    const w = M.width(u) * .94 / 2 + 6, h = Math.max(7 / cam.z, Math.min(13 / cam.z, 78)), c = Math.cos(u.dir), n = Math.sin(u.dir), q = (a, b) => pr(u.x + c * a - n * b, u.y + n * a + c * b);
    const P = [q(h, -w), q(h, w), q(-h, w), q(-h, -w)], tr = (dx, dy) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)); g.closePath(); };
    const a = q(h, 0), b = q(-h, 0), [vif, fonce] = TAPIS[u.side], al = u.st === 'rout' ? .5 : 1; g.lineJoin = 'round'; g.setLineDash([]);
    g.globalAlpha = .34 * al; g.fillStyle = '#0c0a08'; tr(3.5, 4.5); g.fill();
    const d = g.createLinearGradient(a[0], a[1], b[0], b[1]); d.addColorStop(0, vif); d.addColorStop(1, fonce); g.globalAlpha = .9 * al; g.fillStyle = d; tr(0, 0); g.fill();
    g.globalAlpha = al; g.strokeStyle = s ? '#ffe27a' : 'rgba(16,12,9,.85)'; g.lineWidth = s ? 5.5 : 3.6; g.stroke(); g.strokeStyle = s ? '#fff8dc' : '#fbf4e2'; g.lineWidth = s ? 2 : 1.5; g.stroke();
    // le côté de l'ennemi porte un galon plus clair : on voit d'un coup d'œil où regarde la troupe
    g.strokeStyle = s ? '#fff' : 'rgba(255,240,196,.95)'; g.lineWidth = 3; g.beginPath(); g.moveTo(P[0][0], P[0][1]); g.lineTo(P[1][0], P[1][1]); g.stroke(); g.globalAlpha = 1;
  }
  const TAPIS = { F: ['#ff4650', '#c41c28'], P: ['#4690ff', '#1a52ae'] };
  // drapeau du bataillon, planté au milieu des hommes et visible d'assez près
  function drapeau(u, k) {
    const e = M.width(u) * .4 * (Math.sin(u.dir) > 0 ? -1 : 1), p = pr(u.x + Math.sin(u.dir) * e, u.y - Math.cos(u.dir) * e), t = performance.now() / 230 + u.id, H = 58 * k, w = 25 * k, h = 16 * k, x = p[0], y = p[1] - H; if (x < -30 || x > vw + 30) return;
    const C = u.side === 'F' ? ['#27468f', '#f4efe2', '#c62b36'] : /bavaro/.test(u.name) ? ['#4a86bd', '#f4efe2', '#4a86bd'] : ['#17171b', '#f4efe2', '#17171b'], o = i => (calm ? 0 : Math.sin(t - i * 1.1) * 1.7 * k * (i / 4 + .15)), N = 6;
    g.lineCap = 'round'; g.strokeStyle = '#2a1c0c'; g.lineWidth = Math.max(1.2, 1.9 * k); g.beginPath(); g.moveTo(x, p[1]); g.lineTo(x, y - 3 * k); g.stroke(); g.fillStyle = '#e8c45a'; g.beginPath(); g.arc(x, y - 4 * k, 1.7 * k, 0, 7); g.fill();
    for (let i = 0; i < N; i++) { const a = x + w * i / N, b = w / N + .5, y0 = y + o(i), y1 = y + o(i + 1); if (u.side === 'F') { g.fillStyle = C[i * 3 / N | 0]; g.beginPath(); g.moveTo(a, y0); g.lineTo(a + b, y1); g.lineTo(a + b, y1 + h); g.lineTo(a, y0 + h); g.fill(); } else C.forEach((c, n) => { g.fillStyle = c; g.beginPath(); g.moveTo(a, y0 + n * h / 3); g.lineTo(a + b, y1 + n * h / 3); g.lineTo(a + b, y1 + (n + 1) * h / 3 + .3); g.lineTo(a, y0 + (n + 1) * h / 3 + .3); g.fill(); });
      const l = o(i + 1) - o(i); g.fillStyle = l > 0 ? `rgba(10,8,20,${Math.min(.35, l * .5 / k)})` : `rgba(255,250,225,${Math.min(.35, -l * .5 / k)})`; g.beginPath(); g.moveTo(a, y0); g.lineTo(a + b, y1); g.lineTo(a + b, y1 + h); g.lineTo(a, y0 + h); g.fill(); }
  }
  // levée de terre devant une troupe qui se retranche ; elle s'allonge avec le travail
  function tranchee(u) {
    const f = Math.min(1, u.tr / M.TRAVAIL), d = u.fo === 'carre' || u.fo === 'col' ? 125 : 95, c = Math.cos(u.dir), n = Math.sin(u.dir), w = Math.max(45, M.width(u) * .6 * f), x = u.x + c * d, y = u.y + n * d; g.lineCap = 'round'; g.setLineDash([]);
    for (const [q, l] of [['#2a1c0e', Math.max(6, 82 * cam.z)], ['#8a6238', Math.max(3.5, 56 * cam.z)], ['#c39a62', Math.max(1.5, 20 * cam.z)]]) { g.strokeStyle = q; g.lineWidth = l; const a = pr(x + n * w - c * 45, y - c * w - n * 45), b = pr(x + n * w * .8, y - c * w * .8), e = pr(x - n * w * .8, y + c * w * .8), h = pr(x - n * w - c * 45, y + c * w - n * 45); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(e[0], e[1]); g.lineTo(h[0], h[1]); g.stroke(); }
  }
  function render(dt) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = cam.z < .07 ? '#201c17' : '#77754a'; g.fillRect(0, 0, vw, vh);
    if (!G || !MAP.base) return; vue();
    if (VUE.trop) { VUE.regler(false, true); MAP.build(); fix(); say('Ce téléphone peine avec le relief : retour à la vue de dessus. Tu peux le remettre dans le menu.'); } MAP.draw(g, cam, vw, vh, dpr, air()); if (!VUE.on) clouds();
    const F = '"Archivo","Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
    const text = (s, x, y, f, c, h) => { g.font = f; g.lineWidth = 3.5; g.strokeStyle = h; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
    if (cam.z > .055) for (const w of M.WOODS) if (w.name) { const x = w.p.reduce((a, p) => a + p[0], 0) / w.p.length, y = w.p.reduce((a, p) => a + p[1], 0) / w.p.length; text(w.name, sx(x, y), sy(x, y), 'italic 600 13px ' + F, '#f0f2d8', 'rgba(35,48,20,.8)'); }
    if (cam.z > .07) for (const r of [...M.RAVINES, ...M.RIVERS]) if (r.name) { const p = r.p[r.p.length / 2 | 0]; text(r.name, sx(p[0], p[1]), sy(p[0], p[1]), 'italic 500 13px ' + F, '#fff8dc', 'rgba(50,60,50,.7)'); }
    for (const v of G.vps) { const p = M.VILLAGES.find(q => q.id === v.id); g.strokeStyle = v.owner === 'F' ? '#c8303a' : '#2c5596'; g.globalAlpha = .75; g.lineWidth = 2.5; g.setLineDash([3, 7]); cercle(p.x, p.y, 480); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; if (v.prog) { g.strokeStyle = v.owner === 'F' ? '#2c5596' : '#c8303a'; g.lineWidth = 5; cercle(p.x, p.y, 480, -1.57, -1.57 + 6.28 * v.prog / 8); g.stroke(); } }
    if (cam.z > .085) for (const l of sc.lieux || []) if (!M.WOODS.some(w => w.name === l[0]) && !M.VILLAGES.some(v => { const p = pr(v.x, v.y + v.r), q = pr(l[1], l[2]); return Math.abs(p[1] + 14 - q[1]) < 17 && Math.abs(p[0] - q[0]) < (v.name.length + l[0].length) * 4; })) text(l[0], sx(l[1], l[2]), sy(l[1], l[2]), 'italic 600 13px ' + F, '#33270f', 'rgba(250,240,205,.8)');
    const us = G.units.filter(u => M.act(u) && (u.vis || u.side === G.player)), ch = chosen(), one = ch.length === 1 ? ch[0] : entiere(ch) && (() => { const x = ch.reduce((a, u) => a + u.x + Math.cos(u.dir) * 300, 0) / ch.length, y = ch.reduce((a, u) => a + u.y + Math.sin(u.dir) * 300, 0) / ch.length; return ch.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; })(), on = u => { const x = sx(u.x, u.y), y = sy(u.x, u.y); return x > -90 && y > -60 && x < vw + 90 && y < vh + 60; };
    if (one && !(drag && drag.rot)) sector(one);
    for (const c of ch.length ? us.filter(u => u.type === 'gen' && u.side === G.player && ch.some(q => q.corps === u.corps)) : []) { cercle(c.x, c.y, M.AURA); g.strokeStyle = 'rgba(242,207,99,.9)'; g.lineWidth = 1.5; g.setLineDash([2, 5]); g.stroke(); g.setLineDash([]); }
    const col = G.player === 'F' ? '#c2303a' : '#2d5a9c';
    for (const u of ch) for (const [o, w] of [[u.order, 0], [u.pend && u.pend.o, 1]]) {
      if (!o) continue; const P0 = [sx(u.x, u.y), sy(u.x, u.y)];
      if (o.k === 'move' && o.path.length) { const e = o.path[o.path.length - 1]; arrow([P0, ...o.path.map(p => [sx(p[0], p[1]), sy(p[0], p[1])])], col, w); if (o.face != null && u.type !== 'gen') ghost(u, e[0], e[1], o.face); }
      else if (o.id != null && (U(o.id).vis || o.last)) { const e = U(o.id), q = e.vis ? [e.x, e.y] : o.last; arrow([P0, [sx(q[0], q[1]), sy(q[0], q[1])]], '#e2762c', w); }
    }
    if (drag && drag.u && drag.path.length) { const p = drag.path, e = p[p.length - 1], z = (() => { let i = p.length - 2; while (i > 0 && Math.hypot(e[0] - p[i][0], e[1] - p[i][1]) < 260) i--; return i < 0 ? [drag.u.x, drag.u.y] : p[i]; })(); arrow([[sx(drag.u.x, drag.u.y), sy(drag.u.x, drag.u.y)], ...p.map(q => [sx(q[0], q[1]), sy(q[0], q[1])])], col, 0); if (ch.length < 2 && drag.u.type !== 'gen') ghost(drag.u, e[0], e[1], Math.atan2(e[1] - z[1], e[0] - z[0])); }
    // soldats, triés du fond vers l'avant ; la planche est choisie selon la taille à l'écran
    const hp = Math.max(13, Math.min(36, 62 * cam.z)), k = hp / 32, W = MAP.FWX * k, H = MAP.FHY * k, need = k * dpr, lv = need > 2.3 ? 0 : need > 1.05 ? 1 : 2, ss = MAP.K >> lv, SW = MAP.FWX * ss, SH = MAP.FHY * ss, D = [], ms = performance.now(), now = ms / 130, live = !paused && !wait();
    let kz = 1; const push = (y, x, sh, d, p, z, dim) => D.push([y, x, sh[lv], d, p, z * kz, dim]);
    for (const u of us) {
      if (!on(u)) continue; if (cam.z < .085 && u.type !== 'gen') continue; const L = men.get(u.id); if (!L) continue; const s = sel.has(u.id), el = u.el;
      if (u.type !== 'gen') socle(u, s); if (u.tr) tranchee(u);
      if (u.type === 'gen' && s || el) { g.lineCap = 'round'; g.strokeStyle = s ? 'rgba(255,240,170,.5)' : 'rgba(242,190,60,.32)'; g.lineWidth = 16; front(u.x, u.y, M.width(u) / 2 + 20, u.dir); g.stroke(); }
      const kd = MAP.kind(u), d0 = Math.round(u.dir / 1.5708) & 3, aiming = aim[u.id] > G.t && !u.moving, dim = M.locked(G, u), inf = u.type === 'inf', guns = u.type === 'art' || u.type === 'mit', rush = u.order && u.order.k === 'charge', cu = Math.cos(u.dir), su = Math.sin(u.dir);
      for (let i = 0; i < L.length; i++) {
        const m = L[i]; if (m.x == null) continue; const pp = pr(m.x, m.y), x = pp[0], y = pp[1]; kz = pp[2]; if (x < -40 || y < -10 || x > vw + 40 || y > vh + 50) continue;
        const d = m.go || u.st === 'rout' ? Math.round((m.a || 0) / 1.5708) & 3 : d0, f = live ? now + m.k * 4 | 0 : m.k * 4 | 0;
        if (guns) {
          if (m.go) { const c = Math.cos(m.a || 0), t = Math.sin(m.a || 0), z = 40 * k / cam.z / 2; push(y, x, MAP.sheet(kd, u.type === 'art' ? 'g' : 'x'), d + 2 & 3, 0, 1); push(y + t * z * cam.z + .1, x + c * z * cam.z * 1.15, MAP.sheet(kd, 'l' + (i % 3)), d, 1 + (f & 3), 1, dim); continue; }
          m.rec = (m.rec || 0) * .86; const back = m.rec * 5 * k; push(y - su * back, x - cu * back, MAP.sheet(kd, u.type === 'art' ? 'g' : 'x'), d0, 0, 1);
          for (const [a, b, q] of [[-13, 9, aiming ? 6 : 0], [-15, -8, 0], [3, -11, aiming ? 6 : 0]]) push(y + (su * a + cu * b * .8) * k, x + (cu * a - su * b) * k, MAP.sheet(kd, a === -15 && i === 0 ? 'o' : 'm'), d0, q, .86);
          if (i % 2 === 0) push(y - su * 46 * k - 3, x - cu * 46 * k - (Math.abs(su) > .7 ? 14 * k : 0), MAP.sheet(kd, 'l' + (i % 3)), d0, 0, .95, dim); continue;
        }
        const run = 1 + (f & 3); let p = 0;
        if (inf) p = m.go || u.st === 'rout' ? run : u.st === 'melee' ? [5, 1, 3, 6][(f >> 1) & 3] : aiming ? (i % 2 === 0 ? 7 : [5, 5, 6][((ms / 900 | 0) + i) % 3]) : 0; else p = rush || u.st === 'melee' ? 7 + (f & 3) : m.go || u.st === 'rout' ? run : 0;
        const o = inf && i === (L.length >> 2) * 2 && u.sk == null; push(y, x, MAP.sheet(kd, inf ? (o ? 'o' : 'm') : u.type === 'gen' ? 'c' + (i & 3) : 'c' + (u.id + (i % 5 ? 0 : 1) & 3)), d, o && p > 5 ? 5 : p, inf ? 1 : 1.12, dim);
        if (!inf && m.go && live && sc.season === 'ete' && Math.random() < .012) puff(m.x, m.y, 26, 2.4, .28, 't');
      }
    }
    D.sort((a, b) => a[0] - b[0]); g.imageSmoothingQuality = 'high';
    for (const q of D) { const z = q[5]; if (q[6]) g.globalAlpha = .62; g.drawImage(q[2], q[4] * SW, q[3] * SH, SW, SH, q[1] - W * z / 2, q[0] - (H - 4 * k) * z, W * z, H * z); if (q[6]) g.globalAlpha = 1; }
    if (cam.z > .15) for (const u of us) if (on(u) && u.type !== 'gen' && u.sk == null && u.st !== 'rout' && u.type !== 'art') drapeau(u, Math.min(1.05, k));
    // fumée, éclairs, obus
    const wind = sc.id.charCodeAt(0) % 2 ? 1 : -1;
    for (const f of fx) {
      f.t += dt; if (f.t < 0) continue; const q = f.t / f.max; if (q >= 1) continue; const x = sx(f.x, f.y), y = sy(f.x, f.y) - (f.z || 0) / 100 * hp * 1.25; if (x < -200 || x > vw + 200 || y < -200 || y > vh + 260) continue;
      if (f.k === 'puff') { const r = (f.r * cam.z * (1 + Math.sqrt(q) * 2.6) + 3) * 1.6, im = MAP.smoke(f.c)[f.v]; g.globalAlpha = f.a * Math.min(1, q * 12) * Math.pow(1 - q, 1.25); g.drawImage(im, x - r + wind * q * f.max * 9 * (.5 + cam.z * 3), y - r - q * (f.up ? 300 * cam.z + 24 : 60 * cam.z + 6), r * 2, r * 2); }
      else if (f.k === 'glow' || f.k === 'flame') { const r = Math.max(5, f.r * cam.z * (f.k === 'flame' ? 1.5 - q : 1.7)); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - q; g.drawImage(MAP.glow(), x - r, y - r * (f.k === 'flame' ? 1.5 : 1), r * 2, r * (f.k === 'flame' ? 2.6 : 2)); if (f.r > 60) { const Y = sy(f.x, f.y), R = r * 2.6; g.globalAlpha = (1 - q) * .16; g.drawImage(MAP.glow(), x - R, Y - R * .4, R * 2, R * .8); } g.globalCompositeOperation = 'source-over'; }
      else if (f.k === 'grain') { const z = f.vz * f.t - 210 * f.t * f.t; if (z > -4) { g.fillStyle = f.vz < 0 ? '#2b2620' : '#4d3a20'; const r = Math.max(1.2, 5 * cam.z); const gx = f.x + f.vx * f.t, gy = f.y + f.vy * f.t; g.fillRect(sx(gx, gy), sy(gx, gy) - (f.z + z) * cam.z - (f.vz < 0 ? 0 : 0), r, r); } }
      else if (f.k === 'shell') { const vol = t => { const a = pr(f.x, f.y), b = pr(f.x2, f.y2); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * 3.14) * 60]; }, [X, Y] = vol(q); g.strokeStyle = 'rgba(40,34,26,.35)'; g.lineWidth = 1.4; const p = Math.max(0, q - .08); g.beginPath(); g.moveTo(...vol(p)); g.lineTo(X, Y); g.stroke(); g.fillStyle = '#17140f'; g.beginPath(); g.arc(X, Y, 2, 0, 7); g.fill(); }
      else if (f.k === 'mot') { g.globalAlpha = Math.min(1, 2 - q * 2); text('Choc !', x, y - 78 - q * 22, '700 22px "Old Standard TT",Georgia,serif', '#ffe6a8', '#5a1408'); }
      else if (f.k === 'ring') { g.globalAlpha = 1 - q; g.strokeStyle = f.c || '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, sy(f.x, f.y), 6 + q * 22, 0, 7); g.stroke(); }
      g.globalAlpha = 1;
    }
    for (const f of [...fx]) if (f.k === 'shell' && f.t >= f.max) impact(f.x2, f.y2, f.air);
    if (live) { fires(dt); vie(dt); } sky(dt); if (cam.z < .085) for (const u of us) if (on(u) && u.type !== 'gen') { if (u.tr) tranchee(u); barre(u); } // par-dessus la brume et la fumée
    fx = fx.filter(f => f.t < f.max);
    if (mode === 'charge') { // cibles possibles et cible proposée
      const qs = chargers().filter(u => !M.noCharge(G, u)), bob = calm ? 0 : Math.sin(performance.now() / 180) * 2;
      for (const e of us) if (e.side !== G.player && e.type !== 'gen' && qs.some(u => M.gap(u, e) < M.REACH[u.type])) { cercle(e.x, e.y, Math.max(20 / cam.z, M.width(e) * .55) + bob / cam.z); g.fillStyle = 'rgba(226,98,30,.2)'; g.fill(); g.strokeStyle = '#ff8a3a'; g.lineWidth = 2.5; g.stroke(); }
      for (const u of qs) { const e = M.prey(G, u); if (e) arrow([[sx(u.x, u.y), sy(u.x, u.y)], [sx(e.x, e.y), sy(e.x, e.y)]], '#f0702e', 0); }
    }
    const mk = marques(us); pris = []; boites = {}; ecus = {}; const dit = (s, x, y, f, c, h) => { if (libre(x - 26, y - 11, 52, 13)) text(s, x, y, f, c, h); };
    const nu = u => cam.z < .06 && u.type !== 'gen' && !(u.s != null ? u.s : sel.has(u.id)); // de très loin, les blocs suffisent
    for (const u of mk) if (on(u) && u.type !== 'gen' && !nu(u)) { const p = pr(u.x, u.y), h = cam.z > .1 ? 54 : 35; ecus[u.id] = [p[0], p[1] - (cam.z > .1 ? 47 : 28)]; pris.push([p[0] - 8, p[1] - h, p[0] + 8, p[1] - h + 18]); }
    const rang = u => (u.s != null ? u.s : sel.has(u.id)) ? 3 : u.type === 'gen' ? 2 : u.st === 'melee' || u.st === 'rout' ? 1 : 0;
    for (const u of mk.slice().sort((a, b) => rang(b) - rang(a) || b.y - a.y)) {
      if (!on(u)) continue; const x = sx(u.x, u.y), y = sy(u.x, u.y), t = u.type === 'gen' ? flag(u, x, y, 1) : nu(u) ? y - 12 : ecu(u, x, y);
      if (u.st === 'rout') dit('Déroute', x + 8, t - 5, '700 13px ' + F, '#fff', '#a01c1c');
      else if (u.flk > G.t - 5) dit('Flanc !', x + 8, t - 5, '700 13px ' + F, '#ffe27a', '#6b1212');
      else if (u.order && u.order.k === 'charge' && u.st !== 'melee') dit('Charge !', x + 8, t - 5, '700 14px ' + F, '#ffd27a', '#6b1d08');
      else if (u.pend && u.side === G.player && u.pend.at - u.pend.from > 2) { g.fillStyle = '#fffdf5'; g.beginPath(); g.arc(x - 9, t + 6, 7, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(x - 9, t + 6); g.arc(x - 9, t + 6, 5.5, -1.57, -1.57 + 6.28 * Math.min(1, (G.t - u.pend.from) / (u.pend.at - u.pend.from))); g.fill(); }
      else if (u.type === 'gen' && sel.has(u.id)) text(u.name, x + 8, t - 5, '600 13px ' + F, '#fff', 'rgba(20,16,10,.9)');
    }
    lumiere(); peindrePoignee();
    if (drag && drag.cad && drag.moved) { const x = Math.min(drag.x, drag.cad[0]), y = Math.min(drag.y, drag.cad[1]), w = Math.abs(drag.x - drag.cad[0]), h = Math.abs(drag.y - drag.cad[1]); g.fillStyle = 'rgba(242,207,99,.16)'; g.fillRect(x, y, w, h); g.strokeStyle = '#f2cf63'; g.lineWidth = 2; g.setLineDash([7, 5]); g.strokeRect(x, y, w, h); g.setLineDash([]); }
    for (const v of M.VILLAGES) if (v.vp || cam.z > .062) { const x = sx(v.x, v.y + v.r), y = sy(v.x, v.y + v.r) + 14, w = v.name.length * 7; if (cam.z > .1 || [0, 16, -40].some(d => libre(x - w / 2, y + d - 11, w, 13) && (text(v.name, x, y + d, (v.vp ? `700 ${cam.z < .062 ? 13 : 15}px ` : '600 13px ') + F, '#201a10', 'rgba(255,250,228,.85)'), 1))) { if (cam.z > .1) text(v.name, x, y, (v.vp ? '700 15px ' : '600 13px ') + F, '#201a10', 'rgba(255,250,228,.85)'); } }
  }
  function draw1() { hud(); panel(); }

  // ---------- Partie ----------
  function save() { if (!G || G.over && G.camp == null) return; try { const s = { G: { ...G, ev: undefined }, cam, level }; PARTIES.ecrire('b', s, { b: { sc: G.sc, h: G.t }, ...(G.camp == null ? { k: 'b', s: G.player, lv: level } : {}) }); } catch (_) { } }
  const load = () => { try { const s = PARTIES.lire('b'); return s && s.G && s.G.v === 2 && (!s.G.over || s.G.camp != null) ? s : null; } catch (_) { return null; } };
  function enter() { sc = BATAILLES.find(s => s.id === G.sc) || BATAILLES[0]; M.load(sc); if (mapId !== sc.id || freshMap) { MAP.build(); mapId = sc.id; freshMap = false; } for (const k in burn) delete burn[k]; $('phase').hidden = true; men = new Map(); document.body.className = G.player; fx = []; feed = []; drawFeed(); sel.clear(); mode = ''; but = pile = drag = null; cadre = false; montreCadre(); seenLog = G.log.length; lus = G.log[G.log.length - 1]; compte(); vpKey = panelKey = faKey = ''; $('faits').innerHTML = ''; last = 0; acc = 0; size(); draw1(); showTip(); }
  let mapId = '', freshMap = false;
  function begin(...a) { audio(); if (a[2] == null && !PARTIES.cur && !PARTIES.neuve('b')) return parties(PLEIN); $('load').hidden = false; setTimeout(() => { try { begin0(...a); } finally { $('load').hidden = true; } }, 40); } // laisse le temps d'afficher l'attente
  function begin0(side, mod, camp) { M.load(sc); freshMap = true; G = M.newGame({ player: side, level, mod }); if (camp != null) G.camp = camp; paused = true; speed = 1; tip = camp > 2 ? 0 : 1; { const a = G.units.filter(u => M.act(u) && u.type !== 'gen' && (u.side === side || G.units.some(e => e.side === side && M.act(e) && M.dist(u, e) < 3500))), X = a.map(u => u.x), Y = a.map(u => u.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); cam.x = (x0 + x1) / 2; cam.y = (y0 + y1) / 2; cam.z = Math.max(.05, Math.min(.13, vw / (x1 - x0 + 1100), (vh - 260) / ((y1 - y0 + 900) * VUE.F))); } ended = false; enter(); save(); brief(); }
  function restore(s) { if (window.CAMP) CAMP.leave(); G = s.G; level = G.level; if (G.init == null) G.init = level !== 2; Object.assign(cam, s.cam); paused = true; tip = 0; ended = false; enter(); }
  function menu() { G = null; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cvs.width, cvs.height); document.body.className = 'menu'; PARTIES.ouvre(null); CAMP.oublie(); accueil(); niveau(); $('tip').hidden = true; }

  // ---------- Mes parties : huit emplacements ----------
  const esc = t => String(t).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), PLEIN = `Les ${PARTIES.MAX} emplacements sont pris. Efface une partie pour en commencer une autre.`;
  const nomBat = p => { const b = p.b && BATAILLES.find(q => q.id === p.b.sc); return b ? b.name : 'Bataille'; };
  const brut = p => p.nom || (p.k === 'c' ? `Campagne ${p.s === 'P' ? 'prussienne' : 'française'}` : `${nomBat(p)}, camp ${p.s === 'P' ? 'prussien' : 'français'}`), nomme = p => esc(brut(p));
  const ou = p => { const h = p.b ? hm(p.b.h) : ''; if (p.k === 'b') return `Bataille seule${h ? ', il est ' + h : ''}`; const c = CAMP.chap(p.ch); return p.fin ? 'Campagne terminée' : `Chapitre ${(p.ch || 0) + 1}, ${c.t}${p.b ? `. Bataille en cours : ${nomBat(p)}, ${h}` : ''}`; };
  const quand = t => { const d = new Date(t), j = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5), h = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); return j < 1 ? 'aujourd\u2019hui à ' + h : j < 2 ? 'hier à ' + h : 'le ' + d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); };
  const niveau = () => document.querySelectorAll('#start [data-l]').forEach(b => b.classList.toggle('on', +b.dataset.l === level)); // la difficulté affichée est celle qui servira
  function accueil() { const L = PARTIES.liste(); $('resume').hidden = $('mes').hidden = !L.length; if (L.length) { $('resume').innerHTML = `Reprendre<small>${nomme(L[0])}</small>`; $('mes').innerHTML = `Mes parties<small>${L.length} sur ${PARTIES.MAX}</small>`; } }
  let detail = null; // partie dont on montre les réglages : { id, a } ; a : 'ef' avant d'effacer
  function parties(msg) {
    const L = PARTIES.liste(), plein = L.length >= PARTIES.MAX;
    sheet(`<h2>Mes parties</h2><p>${msg || 'Chaque partie a son emplacement. Tu passes de l\u2019une à l\u2019autre sans rien perdre, même au milieu d\u2019une bataille.'}</p>${PARTIES.panne ? '<p class="wa">La mémoire de cet appareil est pleine ou bloquée. Efface une partie, sinon les dernières actions seront perdues à la fermeture.</p>' : ''}<div class="pts">${L.map(p => { const o = detail && detail.id === p.id; return `<div class="pt ${p.s === 'P' ? 'p' : 'f'}"><button class="po1" data-pa="jouer" data-pi="${p.id}"><b>${nomme(p)}</b><span>${ou(p)}</span><small>${NIVO[p.lv] || ''}, ${quand(p.t)}</small><em>Reprendre</em></button><button class="pp" data-pa="plus" data-pi="${p.id}" aria-expanded="${!!o}" aria-label="Réglages de ${nomme(p)}">⋯</button>${o ? detail.a === 'ef' ? `<div class="pr"><p>Effacer cette partie pour de bon ?</p><div class="btns"><button data-pa="oui" data-pi="${p.id}">Oui, effacer</button><button data-pa="plus" data-pi="${p.id}">Non, garder</button></div></div>` : `<div class="pr"><label>Nom de la partie<input id="pnom" maxlength="28" value="${esc(p.nom || '')}" placeholder="${nomme({ ...p, nom: '' })}"></label><div class="btns"><button data-pa="nom" data-pi="${p.id}">Renommer</button><button data-pa="copie" data-pi="${p.id}" ${plein ? 'disabled' : ''}>Copier</button><button data-pa="ef" data-pi="${p.id}">Effacer</button></div></div>` : ''}</div>`; }).join('')}</div><p>${plein ? 'Tous les emplacements sont pris.' : `${PARTIES.MAX - L.length} ${PARTIES.MAX - L.length > 1 ? 'emplacements libres' : 'emplacement libre'}.`}</p><div class="btns"><button data-close>${plein ? 'Fermer' : 'Commencer une nouvelle partie'}</button></div>`);
  }
  const NIVO = ['Facile', 'Normal', 'Difficile'];
  function jouer(id) { // ouvre un emplacement et reprend là où il en était
    $('sheet').hidden = true; CAMP.oublie(); if (!PARTIES.ouvre(id)) return; const p = PARTIES.info(id); audio();
    if (p.k === 'c') { if (CAMP.restore()) { const s = load(); if (s && s.G.camp != null && CAMP.state().cur === s.G.sc) restore(s); return; } } else { const s = load(); if (s) { restore(s); return; } }
    PARTIES.ouvre(null); parties('Cette partie est illisible sur cet appareil.');
  }
  function gerer(a, id) { // boutons de l'écran des parties
    if (a === 'jouer') return jouer(id); let m = '';
    if (a === 'plus') detail = detail && detail.id === id && !detail.a ? null : { id }; else if (a === 'ef') detail = { id, a };
    else { if (a === 'oui') { PARTIES.efface(id); m = 'Partie effacée.'; } if (a === 'nom') { PARTIES.nomme(id, $('pnom').value); m = 'Partie renommée.'; } if (a === 'copie') m = PARTIES.copie(id, brut(PARTIES.info(id))) ? 'Copie faite. Tu peux tenter autre chose dans l\u2019une et garder l\u2019autre.' : 'La copie n\u2019a pas pu être faite : la mémoire est pleine.'; detail = null; }
    const y = $('sheet').firstChild.scrollTop; parties(m); $('sheet').firstChild.scrollTop = y; accueil();
  }
  let single = false;
  $('one').innerHTML = BATAILLES.map(b => `<option value="${b.id}">${b.name}, ${b.date}</option>`).join('');
  document.querySelectorAll('.side').forEach(b => b.onclick = () => { if (!PARTIES.libre()) { parties(PLEIN); return; } PARTIES.neuve(single ? 'b' : 'c'); if (single) { sc = BATAILLES.find(q => q.id === $('one').value); begin(b.dataset.side); } else { audio(); CAMP.start(b.dataset.side, level); } });
  document.querySelectorAll('#start .seg button').forEach(b => b.onclick = () => { if (b.dataset.m) { single = b.dataset.m === '1'; $('one').hidden = !single; document.querySelectorAll('.side em').forEach(e => e.textContent = single ? 'Jouer cette bataille' : 'Commencer la campagne'); } else level = +b.dataset.l; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
  $('resume').onclick = () => { const p = PARTIES.liste()[0]; if (p) jouer(p.id); }; $('mes').onclick = () => { detail = null; parties(); };
  window.GAME = { play(id, side, lv, mod, camp) { sc = BATAILLES.find(b => b.id === id); level = lv; begin(side, mod, camp); }, resume() { const s = load(); if (s) { audio(); restore(s); } }, saved: load, sheet, close() { $('sheet').hidden = true; }, menu: () => menu() };
  let ended = false;
  function end() {
    ended = true; if (G.camp != null) save(); else PARTIES.efface(PARTIES.cur); const o = G.over, win = o.w === G.player;
    const T = sc.ends[o.w], mx = Math.max(o.F, o.P, sc.hist.F, sc.hist.P);
    const bar = (n, v, c, h) => `<span>${n}</span><div><i style="width:${100 * v / mx}%;background:${c}"></i></div><b>${nf(v)}</b>`;
    sheet(`<h2>${o.w === 'N' ? 'Match nul' : win ? 'Victoire' : 'Défaite'} : ${/^(L[ae]s? |L\u2019|Une? |Comme )/.test(T[0]) ? T[0][0].toLowerCase() + T[0].slice(1) : T[0]}</h2><p>${T[1]}</p><h3>Pertes dans ta bataille</h3><div class="loss">${bar('Français', o.F, '#a3202c')}${bar('Allemands', o.P, '#1f3f6b')}</div>
      <p>Le ${sc.date} : environ ${nf(Math.round(sc.hist.F / 100) * 100)} Français et ${nf(Math.round(sc.hist.P / 100) * 100)} Allemands.</p>${bilan()}${G.camp != null ? '<div class="btns stick"><button data-camp class="go">Suite de la guerre</button></div>' : `<div class="btns stick"><button data-again="${G.player}">Rejouer</button><button data-again="${G.player === 'F' ? 'P' : 'F'}">Autre camp</button><button data-look>Voir la carte</button><button data-quit>Accueil</button></div>`}`);
  }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
    if (!G) return;
    const run = !paused && !wait() && !G.over;
    if (run) {
      acc += dt * speed * .9; G.ev = []; let n = 0; while (acc >= .1 && n++ < 8) { M.step(G, .1); acc -= .1; } if (n >= 8) acc = 0;
      const ev = G.ev; delete G.ev; events(ev);
      if (ev.some(e => e.k === 'log')) { const n = ev.filter(e => e.k === 'log').length; compte(); for (const l of G.log.slice(-n)) if ((annonces === 2 || annonces && grave(l)) && l.kind !== 'phase' && !/^Fait d/.test(l.txt) && (l.kind === 'info' || l.kind === G.player || l.x == null || !G.units.some(u => u.side !== G.player && !u.vis && u.x === l.x && u.y === l.y))) say(hm(l.t) + '. ' + l.txt, l.kind, l.x, l.y); }
      if (now - saveT > 8000) { saveT = now; save(); }
    }
    if (feed.length && feed[0].until < now) { feed.shift(); drawFeed(); }
    troops(run ? dt * speed : 0, run); render(paused || wait() ? 0 : dt); if (now - uiT > 140) { uiT = now; draw1(); }
    if (G.over && !ended) end();
  }
  let uiT = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden && G) { save(); if (!G.over) paused = true; } });
  // une nouvelle version de la page reprend la partie là où elle en était
  addEventListener('DOMContentLoaded', () => {
    { const p = PARTIES.liste()[0]; if (p && NIVO[p.lv]) level = p.lv; } size(); menu(); requestAnimationFrame(frame);
    const hot = window.claude && window.claude.hot;
    if (hot && hot.snapshot) hot.snapshot(() => { const c = CAMP.state(); return { p: PARTIES.cur, s: G && !G.over ? { G: { ...G, ev: undefined }, cam: { ...cam } } : null, c: c || null, w: document.body.classList.contains('camp') }; });
    const boot = d => {
      if (d && (d.s || d.c)) { const seule = d.s && d.s.G && d.s.G.camp == null, k = seule ? 'b' : 'c', q = PARTIES.liste().find(p => p.k === k); if (!d.s && !d.w) return; // à l'accueil
        if (!(d.p && PARTIES.info(d.p) ? PARTIES.ouvre(d.p) : q ? PARTIES.ouvre(q.id) : PARTIES.neuve(k))) return; if (seule) d.c = null; }
      if (d && d.c && d.c.v) { CAMP.set(d.c); CAMP._.store(); } if (d && d.s && d.s.G && d.s.G.v === 2) { restore(d.s); save(); } else if (d && d.w && d.c) CAMP.restore(); };
    if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
  });
  window.__mlt = { get G() { return G; }, cam, sx, sy, sel, poignee };
}
