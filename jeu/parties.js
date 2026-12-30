// Les parties enregistrées : huit emplacements, chacun avec sa campagne (et la bataille qu'elle livre) ou une bataille seule.
// Rien n'est partagé entre deux emplacements : on passe de l'un à l'autre sans rien écraser.
{
  const IDX = 'g1870-parties', VC = 'g1870-campagne', VB = 'g1870-bataille', MAX = 8, mem = {}; let cur = null, panne = false;
  const get = k => { if (k in mem) return mem[k]; try { return localStorage.getItem(k); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); delete mem[k]; return true; } catch (_) { mem[k] = v; panne = true; return false; } }; // mémoire pleine ou interdite : on garde la partie le temps de la visite
  const del = k => { delete mem[k]; try { localStorage.removeItem(k); } catch (_) { } }, cle = (id, k) => `g1870-p${id}-${k}`;
  const lis = t => { try { return JSON.parse(t); } catch (_) { return null; } };
  let L = lis(get(IDX)); const note = () => put(IDX, JSON.stringify(L));
  const libre = () => { for (let i = 1; i <= MAX; i++) if (!L[i]) return i; return null; };
  const P = {
    MAX, get cur() { return cur; }, get panne() { return panne; }, liste: () => Object.keys(L).map(id => ({ id: +id, ...L[id] })).sort((a, b) => b.t - a.t), info: id => L[id], libre,
    ouvre(id) { cur = id && L[id] ? +id : null; return cur; },
    neuve(k) { const i = libre(); if (!i) return null; L[i] = { k, t: Date.now() }; cur = i; note(); return i; },
    lire: k => cur ? lis(get(cle(cur, k))) : null,
    ecrire(k, v, m) { if (!cur || !L[cur]) return false; const ok = put(cle(cur, k), JSON.stringify(v)); Object.assign(L[cur], m, { t: Date.now() }); return note() && ok; },
    ote(k) { if (!cur) return; del(cle(cur, k)); if (k === 'b' && L[cur]) { delete L[cur].b; note(); } },
    efface(id) { del(cle(id, 'c')); del(cle(id, 'b')); delete L[id]; if (cur === +id) cur = null; note(); },
    copie(id, nom) { const i = libre(); if (!i || !L[id]) return null; for (const k of ['c', 'b']) { const v = get(cle(id, k)); if (v != null && !put(cle(i, k), v)) { del(cle(i, 'c')); del(cle(i, 'b')); return null; } } L[i] = { ...L[id], nom: (nom || 'Partie').replace(/ \(copie\)$/, '').slice(0, 30) + ' (copie)', t: L[id].t - 1 }; note(); return i; },
    nomme(id, n) { if (L[id]) { L[id].nom = n.trim().slice(0, 28); note(); } }
  };
  if (!L || typeof L !== 'object') { // première visite, ou parties d'avant les emplacements : chacune rejoint le sien
    L = {}; const c = lis(get(VC)), b = lis(get(VB)), bc = b && b.G && b.G.camp != null, N = { v: 1 }; let ok = true;
    if (c && c.v) { L[1] = { k: 'c', s: c.player, lv: c.level, ch: c.v === 2 ? c.ch : 0, t: Date.now(), ...(bc && c.cur ? { b: { sc: b.G.sc, h: b.G.t } } : {}) }; ok = put(cle(1, 'c'), get(VC)) && ok; if (bc) ok = put(cle(1, 'b'), get(VB)) && ok; }
    if (b && b.G && !bc && !b.G.over) { const i = libre(); L[i] = { k: 'b', s: b.G.player, lv: b.G.level, b: { sc: b.G.sc, h: b.G.t }, t: Date.now() + 1 }; ok = put(cle(i, 'b'), get(VB)) && ok; }
    if (note() && ok) { del(VC); del(VB); } // les anciennes sauvegardes ne partent qu'une fois recopiées
  }
  window.PARTIES = P;
}
