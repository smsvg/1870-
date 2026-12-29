// Enregistrement des frappes, pour les revoir en 3D depuis le journal.
let RJ=0,RT='';// frappe en cours d'écriture, issue du missile traité
const depuis=u=>[u.c,u.k,u.nom,u.nat,u.k==='air'?u.n:1,Math.round(u.h||0),u.id,Math.round(u.x),Math.round(u.y)];
// p : missile, e : cible, ty : h touche, c abattu de près, s intercepté, l leurré, m manqué, o obus
function rejeu(p,e,ty){if(S.auto||S.ecole||!e||e.c==='leurre'||e.k==='civ')return null;const T=S.rj||(S.rj=[]);let r=null;for(let i=T.length;i--;)if(T[i].e===e.id&&S.t-T[i].tf<300&&T[i].s!==p.side){r=T[i];break}
 if(!r){r={i:S.nrj=(S.nrj||0)+1,e:e.id,t:Math.round(S.t),x:Math.round(e.x),y:Math.round(e.y),h:Math.round(e.h||0),v:e.v||0,c:e.c,k:e.k,nom:e.nom,nat:e.nat,s:e.side,de:p.side,n:e.k==='air'?e.n:1,pv0:Math.max(0,e.pv),pv1:Math.max(0,e.pv),l:p.l||null,ev:[],mer:+S.met.mer.toFixed(1),nu:+S.met.nu.toFixed(2)};T.push(r);
  if(T.length>36){const lies=new Set(S.log.map(l=>l.r));const i=T.findIndex(q=>!lies.has(q.i));T.splice(i<0||i>24?0:i,1)}
  if(p.l)for(let i=S.log.length,n=0;i--&&n<60;n++){const l=S.log[i];if(l.s===p.l[6]&&!l.r&&S.t-l.t<7200){l.r=r.i;break}}}
 r.tf=Math.round(S.t);if(r.ev.length<30)r.ev.push([r.tf-r.t,ty,Math.round(p.h||0),p.w]);return r}
const rejeuDe=i=>(S.rj||[]).find(r=>r.i===i);
function impact(p,e){const r=rejeu(p,e,'h'),pv=e.pv;RJ=r?r.i:0;RT='';impact0(p,e);if(r){const q=r.ev[r.ev.length-1];if(e.pv>=pv)q[1]=RT||'m';r.pv1=Math.max(0,e.pv)}RJ=0}
function abattu(p,e){const r=rejeu(p,e,'h');RJ=r?r.i:0;blesser(e,1,p);if(r)r.pv1=e.pv;RJ=0}
function intercepte(m){const e=U(m.v||m.c);if(e&&e.pv>0&&(e.k==='ship'||e.k==='site'))rejeu(m,e,'s')}
const nbRejeu=(r,t)=>r.ev.filter(e=>t.includes(e[1])).length;
// bilan en une ligne, selon ce que le camp du joueur a pu voir
function bilanRejeu(r){const f={},c=r.s===S.cote;for(const e of r.ev)f[e[3]]=(f[e[3]]||0)+1;const o=nbRejeu(r,'o'),h=nbRejeu(r,'h'),q=nbRejeu(r,'scl'),l=Object.entries(f).map(([w,n])=>ARMES[w].t==='obus'?n*10+' obus':n+' '+(c&&ARMES[w].t!=='torp'&&r.de!==S.cote?'missile'+(n>1?'s':''):ARMES[w].n)).join(', ');return l+(o?'':' : '+(h?h+' au but':'aucun au but')+(q?', '+q+' arrêté'+(q>1?'s':''):''))}
const etatVu=r=>{if(r.s===S.cote||r.k!=='site')return r.pv1<=0;const k=S.ct[S.cote][r.e];return!!k&&k.etat<=0&&r.pv1<=0};
