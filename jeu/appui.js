// Avions d'appui et missions modifiables en vol : emports au choix, bouées acoustiques, radar coupé, guidage de la chasse, ravitaillement sur ordre.
// Emports d'après des sources ouvertes : Atlantique 2 (defense.gouv.fr : MU90, AM39, GBU-12, bouées ; seaforces.org : 6 MU90 ou 2 AM39), P-8A (boeing.com : 129 bouées, Mk 54, Harpoon), E-2C (fas.org : radar et détection passive).
// Une « dose » de bouées est un champ de plusieurs bouées. Durées, portées acoustiques et nombre de champs : estimations de jeu.
// emp : [nom, torpilles, arme, nombre, champs de bouées, autonomie]
for(const c in AVIONS)AVIONS[c].m=AVIONS[c].m.filter(m=>m!=='chasse'||AVIONS[c].bo||AVIONS[c].solB);
Object.assign(AVIONS.atl2,{mer:['am39',2],bo:[['gbu12',4]],emp:[['Anti-sous-marin',6,0,0,8,1],['Antinavire',2,'am39',2,4,1],['Appui au sol',0,'gbu12',4,4,1],['Longue surveillance',0,0,0,8,1.25]]});
Object.assign(AVIONS.p8,{mer:['harp',4],emp:[['Anti-sous-marin',5,0,0,12,1],['Antinavire',2,'harp',4,6,1],['Longue surveillance',0,0,0,12,1.2]]});
Object.assign(AVIONS.kq200,{emp:[['Anti-sous-marin',4,0,0,8,1],['Longue surveillance',0,0,0,8,1.25]]});Object.assign(AVIONS.il38,{emp:[['Anti-sous-marin',4,0,0,8,1],['Longue surveillance',0,0,0,8,1.25]]});
for(const [c,t,b] of [['p72',2,6],['c295',2,5],['p3',4,7]])AVIONS[c].emp=[['Anti-sous-marin',t,0,0,b,1],['Longue surveillance',0,0,0,b,1.25]];
for(const [c,b] of [['nh90',2],['merlin',3],['mh60',2],['ka27',2],['z20',2]]){AVIONS[c].emp=[['Anti-sous-marin',AVIONS[c].torp[1],0,0,b,1]];AVIONS[c].m.push('patmar')}
Object.assign(AVIONS.mh60,{bo:[['hell',4]]});AVIONS.mh60.emp.push(['Hellfire',0,'hell',4,1,1]);
for(const c of ['mq9','tb2','tb3','wl2']){const q=AVIONS[c].bo[0];AVIONS[c].emp=[['Armé',0,q[0],q[1],0,1],...(c==='mq9'?[['Bombes guidées',0,'gbu12',2,0,1]]:[]),['Observation',0,0,0,0,1.3]]}
for(const c of ['atl2','p8','mh60'])if(!AVIONS[c].m.includes('chasse'))AVIONS[c].m.push('chasse');
// guet aérien basé à terre, silhouette empruntée au Hawkeye
const GA={v:.21,end:34000,radar:540,rcs:1.3,m:['guet'],gr:1,im:'e2c'};
Object.assign(AVIONS,{e3:{...GA,n:'E-3 AWACS'},g550:{...GA,n:'G550 CAEW',radar:460},erieye:{...GA,n:'EMB-145 Erieye',radar:430,end:28000},e7t:{...GA,n:'E-7T',radar:500},a50:{...GA,n:'A-50U',radar:500},kj500:{...GA,n:'KJ-500',radar:500}});
for(const c of ['e3','g550','erieye','e7t','a50','kj500'])IMC[c]='e2c';
for(const [n,c] of [['FR','e3'],['US','e3'],['IT','g550'],['GR','erieye'],['TR','e7t'],['RU','a50'],['CN','kj500']])AEROS[n][c]=1;
const estGuet=K=>K.m[0]==='guet',emport=(t,u)=>{const l=AVIONS[t].emp;return l?l[Math.min(l.length-1,u&&!estMoi(u)?0:(S.emp||{})[t]||0)]:null};
// équipement au départ
function equiperAvion(u,K,mis,arme){const e=emport(u.c,u);if(e&&(!arme||mis==='frappe'&&e[2]===arme||mis==='chasse')){const i=mis==='chasse'&&!e[2]?K.emp.find(q=>q[2]):e;u.emp=i[0];u.tp=i[1]*u.n;u.arme=i[2]||null;u.muns=i[3]*u.n;u.bou=i[4];u.fuel*=i[5];u.gr=i[6]||0;return}if(e&&K.torp){u.bou=2;if(arme)u.tp=Math.min(u.tp,2)}
 if(mis==='cap'&&estMoi(u)&&S.cha==='mixte'){const q=boAir(K)[0]||K.sol;if(q){u.aam=Math.round(u.aam*.65);u.arme=q[0];u.muns=q[1]*u.n;u.emp='Polyvalent'}}if(u.c==='ea18'&&!u.arme){u.arme='arm';u.muns=2*u.n}}
// cible compatible avec ce qui reste à bord
const peutFrapper=(u,k)=>{const e=U(k.id);if(!e||e.side!==autre(u.side)||cls(e).f==='bou')return false;if(k.k==='sub')return u.tp>0||u.gr>0;if(!u.arme||!(u.muns>0))return false;const A=ARMES[u.arme];return k.k==='site'?k.etat>0&&(A.t==='lacm'||A.t==='arm'&&cls(e).radar>0):k.k==='ship'&&(A.t==='asm'||!!A.nav)};
const missionsVol=u=>{const K=cls(u),A=u.muns>0&&u.arme?ARMES[u.arme]:null,l=[];if(K.aam&&u.aam>0&&K.m.includes('cap'))l.push('cap');if(K.aam&&u.aam>0)l.push('escorte');for(const m of ['guet','asm','patmar','veille','ravit','brouil','reco'])if(K.m.includes(m))l.push(m);if(A){if(A.t==='asm'||A.nav||A.t==='lacm'&&!/scalp|jsow|kd88/.test(u.arme))l.push('chasse');if(A.t==='arm'||K.sd&&K.sd[0]===u.arme)l.push('sead');l.push('frappe')}return l};
function changerMission(u,m,x,y,id){if(u.raid)return;u.att=0;u.mis=m;u.cib=u.suit=u.pour=u.but=0;u.rdv=0;u.tz=0;u.z0=null;if(m==='frappe')u.cib=id;if(m==='escorte')u.suit=id;if(x!==undefined){u.cx=x;u.cy=y}if(u.etat!=='pont')u.etat='route'}
// avions déjà en vol capables de traiter un contact, du plus proche au plus lointain
const volPour=k=>S.units.filter(u=>estMoi(u)&&u.k==='air'&&u.pv>0&&u.etat!=='pont'&&peutFrapper(u,k)&&u.cib!==k.id).map(u=>({u,d:D(u,posC(k)),ok:u.fuel*cls(u).v>(D(u,posC(k))+D(posC(k),U(u.base)||u))*1.12})).sort((a,b)=>b.ok-a.ok||a.d-b.d);
// ---------- bouées ----------
function poserBouees(u,act){if(!(u.bou>0)||u.etat==='pont'||!enMer(u.x,u.y))return false;u.bou--;(S.bou=S.bou||[]).push({x:u.x,y:u.y,s:u.side,a:act?1:0,t:S.t,f:S.t+(act?3600:4*3600)});return true}
function ecouterBouees(side,eux){if(!S.bou)return;const fs=fSonar(),C=S.ct[side];for(const b of S.bou){if(b.s!==side||S.t>b.f)continue;for(const e of eux){if(e.k!=='sub')continue;const d=Math.hypot(b.x-e.x,b.y-e.y);if(d>30)continue;const E=cls(e),co=e.prof===2?.75:1;
  if(b.a){if(d<11*co*fs){contact(side,e,{err:.6,q:2});if(!estMoi(e)){const o=S.ia[e.id]||(S.ia[e.id]={});if(!(o.fuite>S.t))o.fuite=S.t+2400}else if(!b.dit){b.dit=1;journal(e.side,'Bouées actives ennemies près de '+e.nom,2,e.x,e.y,'torpille')}}}
  else{const Rp=26*E.bruit*[.4,.5,1,2.1][e.all??2]*(e.v<.001?.7:1)*co*fs;if(d<Rp){const k=C[e.id],suivi=k?Math.min(1,(S.t-k.t1)/1200):0;contact(side,e,{err:Math.max(1.4,d*(.3-.2*suivi)),q:suivi>.7?2:1})}}}}}
// ---------- une fois par minute : guidage de la chasse, premier champ de bouées, réserve de bouées ----------
function appuis(){if(S.bou&&S.bou.length)S.bou=S.bou.filter(b=>b.f>S.t);const air=S.units.filter(u=>u.k==='air'&&u.pv>0);
 for(const u of air){const K=cls(u);if(u.mis==='asm'&&u.etat==='zone'&&u.bou>0&&!u.pose){u.pose=1;poserBouees(u)}
  if(u.mis!=='cap'||u.etat==='pont'||u.etat==='retour'||!(u.aam>0))continue;if(u.guide){const k=S.ct[u.side][u.pour];if(!k||Math.hypot(k.x-u.z0[0],k.y-u.z0[1])>190){u.pour=0;u.guide=0;u.cx=u.z0[0];u.cy=u.z0[1];u.etat='route'}continue}
  if(u.pour||u.etat!=='zone'||u.fuel<K.end*.35)continue;const g=air.find(a=>a.side===u.side&&estGuet(cls(a))&&a.etat==='zone'&&!a.muet&&!a.sansG&&D(a,u)<400);if(!g)continue;let m=null,d0=140;for(const id in S.ct[u.side]){const k=S.ct[u.side][id];if(!k||k.k!=='air'||S.t-k.t>120)continue;const e=U(+id);if(!e||e.side!==autre(u.side))continue;const d=D(u,k);if(d<d0&&!air.some(a=>a!==u&&a.side===u.side&&a.pour===+id)){d0=d;m=+id}}if(m){u.z0=[u.cx,u.cy];u.pour=m;u.guide=1}}
 // l'ordinateur tient un guet aérien au-dessus de sa flotte
 if(S.n%900===0)for(const b of S.units){if(b.c!=='aero'||b.pv<=0||estMoi(b)||!b.air)continue;const t=Object.keys(b.air).find(t=>estGuet(AVIONS[t])&&b.air[t].pret>0);if(!t||air.some(a=>a.base===b.id&&estGuet(cls(a))))continue;const f=S.units.filter(u=>u.side===b.side&&u.k==='ship'&&u.pv>0&&!u.lead).sort((p,q)=>D(b,p)-D(b,q))[0];if(f&&D(b,f)<1500)decoller(b,t,'guet',f.x+(b.x-f.x)*.2,f.y+(b.y-f.y)*.2)}}
// ---------- ravitaillement sur ordre ----------
const avecPerche=K=>!K.son&&!K.dr&&!K.rv||K.mpa&&K.n==='P-8A Poseidon',ravitDe=u=>avecPerche(cls(u))?S.units.filter(a=>a.k==='air'&&a.side===u.side&&a.pv>0&&cls(a).rv&&a.etat==='zone'&&(a.dons??cls(a).rv)>0&&D(a,u)*1.1<u.fuel*cls(u).v).sort((a,b)=>D(a,u)-D(b,u))[0]:null;
function versRavit(u){const v=U(u.rdv);if(!v||v.pv<=0||v.etat!=='zone'){u.rdv=0;return null}if(D(u,v)<14){v.dons=(v.dons??cls(v).rv)-1;u.fuel=Math.min(cls(u).end*1.1,u.fuel+cls(u).end*.7);u.rdv=0;if(u.etat==='retour')u.etat='route';if(estMoi(u))journal(u.side,u.nom+' : ravitaillé en vol.',0,u.x,u.y);return null}return[v.x,v.y]}
