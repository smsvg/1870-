// Volet aérien : armement au choix, suppression des défenses, reconnaissance armée, raids groupés, vol à basse altitude.
// Armes d'après des sources ouvertes (portées publiées) ; dégâts, probabilités et emports simplifiés : estimations de jeu.
// nav : utilisable contre un navire ; bas : garde sa portée en vol à basse altitude ; mem : part de réussite si le radar visé se tait
Object.assign(ARMES,{
 arm:{n:'AGM-88E AARGM',t:'arm',r:130,v:.68,d:26,ev:.6,pk:.8,mem:.7,nav:1},yj91:{n:'YJ-91 antiradar',t:'arm',r:110,v:.9,d:28,ev:.6,pk:.7,mem:.35,nav:1},
 ham1:{n:'AASM Hammer 1000 kg',t:'lacm',r:60,v:.28,d:68,ev:.45,prec:1,nav:1,bas:1},gbu24:{n:'GBU-24 (1 000 kg, laser)',t:'lacm',r:20,v:.28,d:78,ev:.3,prec:1},gbu12:{n:'GBU-12 (250 kg, laser)',t:'lacm',r:12,v:.28,d:28,ev:.3,prec:1,nav:1},
 sdb2:{n:'GBU-53 StormBreaker',t:'lacm',r:72,v:.24,d:13,ev:.6,prec:1,nav:1},ls6:{n:'Bombe planante LS-6',t:'lacm',r:55,v:.26,d:34,ev:.45,prec:1},hell:{n:'Hellfire',t:'lacm',r:9,v:.35,d:9,ev:.7,prec:1,nav:1},mam:{n:'MAM-L',t:'lacm',r:14,v:.2,d:8,ev:.5,prec:1,nav:1},kd10:{n:'AKD-10',t:'lacm',r:8,v:.33,d:9,ev:.7,prec:1,nav:1}});
Object.assign(ARMES.aasm,{n:'AASM Hammer 250 kg',r:70,bas:1});ARMES.scalp.bas=1;ARMES.kd88.bas=1;
// bo : charges supplémentaires [arme, nombre par avion] ; sd : charge de suppression des défenses
Object.assign(AVIONS.rafale,{bo:[['ham1',2],['gbu24',2],['gbu12',4]],sd:['aasm',3]});Object.assign(AVIONS.fa18,{bo:[['sdb2',6],['gbu12',4]],sd:['arm',2]});Object.assign(AVIONS.ea18,{sd:['arm',2]});
Object.assign(AVIONS.f35b,{sd:['pav',4]});Object.assign(AVIONS.av8b,{bo:[['gbu',2],['gbu12',4]]});Object.assign(AVIONS.j15,{bo:[['ls6',2]],sd:['yj91',2]});Object.assign(AVIONS.j35,{bo:[['ls6',2]]});
for(const c of ['mq9'])AVIONS[c].bo=[['hell',4],['gbu12',2]];for(const c of ['tb2','tb3'])AVIONS[c].bo=[['mam',4]];AVIONS.wl2.bo=[['kd10',4]];
Object.assign(MISSIONS_AIR,{sead:'Suppression des défenses',chasse:'Reconnaissance armée',escorte:'Escorte'});
for(const c in AVIONS){const K=AVIONS[c];if(K.sd&&!K.m.includes('sead'))K.m.push('sead');if(K.bo&&!K.m.includes('chasse'))K.m.push('chasse')}
// une mission historique exclut les armes entrées en service plus tard
const epoque=w=>!((S&&scen()&&scen().sans)||[]).includes(w),boAir=K=>[...(K.bo||[]),...(K.solB?[K.solB]:[])].filter(q=>epoque(q[0]));
const chargesAir=K=>[K.sol,K.solB,K.mer,...(K.bo||[]),K.sd].filter((q,i,l)=>q&&epoque(q[0])&&l.findIndex(o=>o&&o[0]===q[0])===i);
// armes d'un avion utilisables contre un contact
const armesAir=(K,k)=>chargesAir(K).filter(([w])=>{const A=ARMES[w];if(k.k==='site')return A.t==='lacm'||A.t==='arm'&&cls(U(k.id)).radar>0;return k.k==='ship'&&(A.t==='asm'||A.nav)});
const armeMission=(t,m)=>{const K=AVIONS[t];if(m==='sead')return K.sd[0];const l=boAir(K).map(q=>q[0]);return l.includes((S.ach||{})[t])?S.ach[t]:l[0]};
const porteeAir=u=>{const A=ARMES[u.arme];return A.r*(u.bas&&!A.bas?.5:1)};
// un radar émet s'il est allumé, en état, et si l'équipe ne l'a pas coupé sous la menace
const emet=u=>u.em&&u.sys.radar>.3&&!(u.sil>S.t);
const enVolVers=(id,s,t)=>S.projs.reduce((n,p)=>n+(p.side===s&&p.c===id&&(!t||p.t===t)?1:0),0);
const civPres=k=>S.units.some(c=>c.k==='civ'&&D(c,k)<4.5);
// conduite des missions nouvelles : renvoie le point à rejoindre, ou rien
function missionAir(u,K,b){
 if(u.mis==='escorte'){const v=U(u.suit);if(!v||v.pv<=0||v.etat==='retour'&&D(v,b)<60){if(u.aam>0&&estMoi(u)&&u.fuel>K.end*.35)changerMission(u,'cap',u.x,u.y);else u.etat='retour';return}if(v.etat==='pont')return;const a=(v.h+90)*Math.PI/180;return[v.x+Math.sin(a)*6+Math.sin(v.h*Math.PI/180)*8,v.y-Math.cos(a)*6-Math.cos(v.h*Math.PI/180)*8]}
 if(u.muns<=0){if(K.mpa||K.dr||K.son)changerMission(u,K.dr?'veille':'patmar');else u.etat='retour';return}const A=ARMES[u.arme],r=porteeAir(u),C=S.ct[u.side],sead=u.mis==='sead',ar=A.t==='arm';
 if((S.n+u.id)%5===0||u.but&&!C[u.but]){let m=null,s0=1e9;for(const id in C){const k=C[id];if(!k||!k.k||k.k!=='site'&&k.k!=='ship')continue;const e=U(+id);if(!e||e.side!==autre(u.side)||e.pv<=0||cls(e).f==='bou'||k.k==='site'&&k.etat<=0)continue;const p=posC(k),q=Math.hypot(p.x-u.cx,p.y-u.cy),E=cls(e);if(q>(sead?Math.max(90,r):70))continue;
   if(sead){if(!(E.radar>0)||(ar?!emet(e):k.k==='ship'&&!A.nav||!/sam|rad/.test(E.f)&&k.k==='site'))continue}else if(k.k==='ship'&&(!A.nav&&A.t!=='asm'||k.q<2||S.t-k.t>900||p.err>4)||k.k==='site'&&(A.t==='asm'||civPres(k)))continue;
   if(k.k==='ship'&&k.q<1||enVolVers(e.id,u.side)>=(ar?2:k.k==='site'?Math.ceil(cls(e).pv*1.6/A.d):4))continue;const s=D(u,p)+(E.f==='sam'?-60:0)+(sead&&k.k==='ship'?15:0);if(s<s0){s0=s;m=id}}u.but=m?+m:0}
 const k=u.but&&C[u.but];if(!k)return;const p=posC(k),d=D(u,p);if(d<r*.88){const n=Math.min(u.muns,ar?1:Math.max(1,Math.min(6,Math.ceil(cls(U(u.but)).pv*1.4/A.d))));for(let i=0;i<n;i++)lancer(u,u.arme,u.side,u.but);u.muns-=n;if(!u.dit||S.t-u.dit>600){u.dit=S.t;journal(u.side,u.nom+' : tir sur '+(k.k==='site'?U(u.but).nom:cls(U(u.but)).n),1,u.x,u.y);S.log[S.log.length-1].s=u.id}u.but=0;return}
 if(S.units.some(e=>e.side!==u.side&&e.id===u.but)&&d<r+90)return[p.x,p.y]}
// missile antiradar en route : l'équipe visée peut couper son radar, et ne tire plus tant qu'il se tait
function guiderArm(p){const e=U(p.c);if(!e||e.pv<=0)return null;const d=Math.hypot(e.x-p.x,e.y-p.y);if(!p.al&&d<70){p.al=1;if(estMoi(e)){if(e.em)journal(e.side,'Missile antiradar vers '+e.nom+' : coupez son radar.',2,e.x,e.y,'missile')}else if(emet(e)&&R()<(e.k==='site'?.55:.35)){e.sil=S.t+480+R()*720;if(p.side===S.cote&&S.ct[p.side][e.id])journal(p.side,(e.k==='site'?e.nom:cls(e).n)+' coupe son radar.',1,e.x,e.y)}}if(emet(e)){p.tx=e.x;p.ty=e.y}return e}
function impactArm(p,e){const A=ARMES[p.w];if(!e||e.pv<=0||D(e,p)>2.5||R()>A.pk*(emet(e)?1:A.mem)){S.fx.push({x:p.x,y:p.y,t:S.t});return}impact(p,e);if(e.pv>0){e.sys.radar=Math.min(e.sys.radar,.25);if(e.k==='site'){e.sil=S.t+3600*(1+R()*1.5);const k=S.ct[p.side][e.id];if(k)journal(p.side,e.nom+' : radar aveuglé.',1,e.x,e.y)}}}
// ---------- raid groupé ----------
const seadDe=b=>['ea18',...Object.keys(b.air)].find(t=>b.air[t]&&AVIONS[t].sd&&b.air[t].pret>=2),chasseDe=b=>Object.keys(b.air).filter(t=>AVIONS[t].aam&&AVIONS[t].m.includes('cap')&&b.air[t].pret>=2).sort((x,y)=>b.air[y].pret-b.air[x].pret)[0],brouilDe=b=>Object.keys(b.air).find(t=>AVIONS[t].br&&b.air[t].pret>=1),recoDe=b=>Object.keys(b.air).find(t=>AVIONS[t].m.includes('reco')&&b.air[t].pret>=2);
function lancerRaid(b,k,o){const p=posC(k),K=AVIONS[o.t],d=D(b,p)||1,ux=(b.x-p.x)/d,uy=(b.y-p.y)/d,L=[],bas=u=>{if(u&&o.bas)u.bas=1;return u};let sd=null,br=null,es=null;
 if(o.sead){const t=seadDe(b);if(t){const q=ARMES[AVIONS[t].sd[0]].r*.7,m=Math.min(q,d*.6);sd=decoller(b,t,'sead',p.x+ux*m,p.y+uy*m,0,2,AVIONS[t].sd[0])}}
 if(o.br){const t=brouilDe(b),m=Math.min(110,d*.7);if(t)br=decoller(b,t,'brouil',p.x+ux*m,p.y+uy*m,0,1)}
 for(let q=o.av||o.n*K.gr;q>0;q-=K.gr){const u=bas(decoller(b,o.t,'frappe',p.x,p.y,k.id,Math.min(K.gr,q),o.w));if(u)L.push(u)}if(!L.length){for(const u of [sd,br])if(u){b.air[u.c].pret+=u.n;u.pv=0}return null}
 if(o.esc){const t=chasseDe(b);if(t){es=decoller(b,t,'escorte',p.x,p.y,0,K.gr>1?4:2);if(es){es.suit=L[0].id;bas(es)}}}
 const T=Math.max(...L.map(u=>u.t0),es?es.t0:0,sd?sd.t0+150:0);for(const u of L)u.t0=T;if(es)es.t0=T;
 if(o.bda){const t=recoDe(b);if(t){const u=decoller(b,t,'reco',p.x,p.y,0,2);if(u)u.t0=Math.max(u.t0,T+900)}}
 S.t_raid=S.t;return{l:L,sd,br,es,t:T-S.t+Math.max(0,d-ARMES[o.w].r*.8)/K.v}}
// chasseurs envoyés sur un contact aérien : une patrouille déjà en vol, sinon un décollage
function intercepter(k){const p=posC(k),v=S.units.filter(u=>estMoi(u)&&u.k==='air'&&u.pv>0&&u.mis==='cap'&&u.etat!=='pont'&&u.etat!=='retour'&&u.aam>0&&u.fuel*AVIONS[u.c].v>D(u,p)*2.2).sort((a,b)=>D(a,p)-D(b,p))[0];if(v&&D(v,p)<400){v.cx=p.x;v.cy=p.y;v.pour=k.id;v.etat='route';return v}
 for(const b of S.units.filter(u=>estMoi(u)&&u.air&&u.pv>0).sort((a,b)=>D(a,p)-D(b,p))){const t=chasseDe(b);if(t&&D(b,p)<AVIONS[t].v*AVIONS[t].end*.35){const u=decoller(b,t,'cap',p.x,p.y,0,2);if(u){u.pour=k.id;return u}}}return null}
// l'ordinateur accompagne ses raids : antiradar en avant de la frappe
function iaAir(){for(const b of S.units){if(!b.air||b.pv<=0||aMoi(b)||b.side==='N'||b.k!=='ship')continue;const o=S.ia[b.id]||(S.ia[b.id]={});if(S.t-(o.sead||-9e9)<9000)continue;const f=S.units.find(u=>u.k==='air'&&u.base===b.id&&u.mis==='frappe'&&u.etat==='pont'&&u.pv>0),k=f&&S.ct[b.side][f.cib];if(!k)continue;const t=seadDe(b);if(!t||ARMES[AVIONS[t].sd[0]].t!=='arm'||b.air[t].pret<4||b.side!==S.cote&&S.diff<1)continue;o.sead=S.t;const p=posC(k),d=D(b,p)||1,m=Math.min(80,d*.6);decoller(b,t,'sead',p.x+(b.x-p.x)/d*m,p.y+(b.y-p.y)/d*m,0,2,AVIONS[t].sd[0])}}

const nbDep=(t,pret,mis)=>Math.max(1,Math.min(pret,(S.nbA||{})[t]||(mis==='sead'?2:AVIONS[t].gr)));
function decollerN(b,t,mis,x,y,arme){const K=AVIONS[t],a=b.air[t];if(!a)return null;const L=[];let q=nbDep(t,a.pret,mis),i=0;if(a.pret<1)return null;while(q>0){const m=Math.min(K.gr,q),e=i?(i%2?1:-1)*Math.ceil(i/2)*14:0,u=decoller(b,t,mis,x+e,y+e*.4,0,m,arme);if(!u)break;L.push(u);q-=m;i++}return L.length?L:null}
