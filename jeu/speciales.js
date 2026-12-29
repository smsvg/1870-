// Forces spéciales : observation, guidage au sol, sabotage, nageurs de combat, déminage discret, sauvetage de pilotes.
// Équipes, délais, distances et chances sont des règles du jeu ; aucun mode opératoire réel n'est décrit.
const OPS=[
 {k:'obs',b:'zone',p:1,h:8,n:'Observation',t:'Une équipe cachée signale pendant 8 h tout ce qui bouge dans 45 km.'},
 {k:'gui',b:'site',p:1,h:6,n:'Guidage au sol',t:'Pendant 6 h, vos frappes sur ce site font moitié plus de dégâts et menacent bien moins les civils.'},
 {k:'sab',b:'site',p:2,h:1.5,n:'Sabotage',t:'Un site est gravement endommagé et ses radars se taisent 8 h.',ok:()=>corne()?'Pas dans cette mission':''},
 {k:'nag',b:'navire',p:2,h:1,n:'Nageurs de combat',t:'Contre un navire ennemi arrêté ou presque. Réussite incertaine, dégâts lourds.'},
 {k:'dem',b:'zone',p:1,h:2,n:'Déminage discret',t:'Des plongeurs neutralisent le champ de mines connu le plus proche.',ok:()=>S.mines.some(m=>m.side!==S.cote&&m.vu[S.cote])?'':'Aucun champ de mines ennemi repéré'}];
const NOM_OP=k=>k==='pil'?'Sauvetage':OPS.find(o=>o.k===k).n,HELO=t=>/^(nh90|merlin|crow|mh60|ka27|z20|tigre|cobra|ka52|ah1|ah64|apache|wildcat|ab212|z9|ka29)$/.test(t)||AVIONS[t].v<=.085&&!AVIONS[t].dr;
const VEC={sub:{n:'Sous-marin',r:55,v:.0045,f:1800,q:.05},hel:{n:'Hélicoptère',r:260,v:.065,f:900,q:.09},avi:{n:'Parachutage',r:1100,v:.13,f:3600,q:.075}};
function osp(){if(!S.os){const n=S.L||scen().duree>72?3:2;S.os={eq:Array.from({length:n},(_,i)=>({n:'Équipe '+(i+1),t:0,ok:1})),m:[],pil:[],i:1}}return S.os}
const libreEq=()=>osp().eq.find(e=>e.ok&&S.t>=e.t&&!S.os.m.some(m=>m.eq===e.n));
// menace locale : sites ennemis proches, plus forte de jour
const menaceOs=(x,y,s=S.cote)=>{let n=0;for(const e of S.units)if(e.side===autre(s)&&e.pv>0&&e.k==='site'&&Math.hypot(e.x-x,e.y-y)<40)n+=/pc|base|pan|camp/.test(cls(e).f)?1.4:1;return(1+Math.min(2.4,n*.22))*(1.25-.65*nuitS(S.t,x))};
function moyensOs(k,x,y){const l=[],mer=enMer(x,y);for(const u of S.units){if(!estMoi(u)||u.pv<=0||u.k==='air')continue;const d=Math.hypot(u.x-x,u.y-y);
  if(u.k==='sub'&&d<VEC.sub.r&&k!=='pil')l.push({v:'sub',u,d});
  if(u.air&&u.pv/cls(u).pv>.4&&d<VEC.hel.r){const t=Object.keys(u.air).find(t=>HELO(t)&&u.air[t].pret>0);if(t)l.push({v:'hel',u,d,t})}
  if(u.c==='aero'&&d<VEC.avi.r&&!mer&&/obs|gui|sab/.test(k))l.push({v:'avi',u,d})}
 const best={};for(const q of l){const V=VEC[q.v];q.tps=V.f+q.d/V.v;q.q=Math.min(.75,V.q*(k==='pil'?.6:1)*menaceOs(x,y)*(k==='sab'||k==='nag'?1.25:1));if(!best[q.v]||q.d<best[q.v].d)best[q.v]=q}return Object.values(best).sort((a,b)=>a.q-b.q)}
const motRisque=q=>q<.12?'faible':q<.25?'moyen':q<.42?'élevé':'très élevé';
function refusOs(k){const o=OPS.find(o=>o.k===k);if(o.ok&&o.ok())return o.ok();if(!libreEq())return'Aucune équipe disponible';if(ptsAp()<o.p)return'Il manque '+(o.p-ptsAp())+' point'+(o.p-ptsAp()>1?'s':'');return''}
function cibleOs(k,x,y,c){// vérifie et recale la cible ; rend {x,y,c} ou un texte de refus
 const e=c&&U(c);if(k==='gui'||k==='sab'){if(!e||e.pv<=0)return'Cette cible n’existe plus';return{x:e.x,y:e.y,c}}if(k==='nag'){if(!e||e.pv<=0)return'Cette cible n’existe plus';if(e.v>4*KN)return'Ce navire va trop vite : il doit être presque arrêté';return{x:e.x,y:e.y,c}}
 if(k==='dem'){const m=S.mines.filter(m=>m.side!==S.cote&&m.vu[S.cote]).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];return m&&Math.hypot(m.x-x,m.y-y)<60?{x:m.x,y:m.y}:'Aucun champ de mines repéré par ici'}
 return enMer(x,y)?'L’équipe s’installe à terre : touchez la côte':{x,y}}
function envoyerOs(k,z,v){const O=osp(),o=OPS.find(o=>o.k===k),pil=k==='pil'&&O.pil.find(p=>p.i===z.p);if(k!=='pil'){const r=refusOs(k);if(r)return[0,r]}else if(!pil)return[0,'Pilote introuvable'];const w=moyensOs(k,z.x,z.y).find(q=>q.v===v);if(!w)return[0,'Ce transport n’est plus disponible'];const eq=k==='pil'?null:libreEq();if(eq)prixAp(o.p);if(w.t)w.u.air[w.t].pret--;
 O.m.push({i:O.i++,k,eq:eq?eq.n:'Hélicoptère de sauvetage',c:z.c||0,p:z.p||0,x:z.x,y:z.y,b:w.u.id,bx:w.u.x,by:w.u.y,v,ty:w.t||0,st:'aller',t0:S.t,t:S.t+w.tps,q:w.q});if(pil)pil.m=1;return[1,(eq?eq.n+' part : ':'Hélicoptère en route : ')+'sur place dans '+duree0(w.tps)]}
const etatOs=m=>m.st==='aller'?'en route, '+duree0(m.t-S.t):m.st==='place'?(m.k==='obs'?'observe':m.k==='gui'?'guide vos tirs':'en action')+', encore '+duree0(m.t-S.t):m.st==='retour'?'rentre, '+duree0(m.t-S.t):'attend un transport';
// position affichée : sur le trajet, puis sur place
function posOs(m){const b=U(m.b),B=b||{x:m.bx,y:m.by},f=Math.max(0,Math.min(1,(S.t-m.t0)/Math.max(1,m.t-m.t0)));return m.st==='aller'?[m.bx+(m.x-m.bx)*f,m.by+(m.y-m.by)*f]:m.st==='retour'?[m.x+(B.x-m.x)*f,m.y+(B.y-m.y)*f]:[m.x,m.y]}
const rendreHel=(m,perdu)=>{const b=U(m.b);if(m.ty&&b&&b.air&&b.air[m.ty]&&!perdu)b.air[m.ty].ret.push([S.t+2700,1]);m.ty=0};
function finOs(m){S.os.m=S.os.m.filter(q=>q!==m)}
function decouverte(m,ou){const s=S.cote,e=S.os.eq.find(e=>e.n===m.eq),pris=R()<.45;if(m.k==='pil'){const p=S.os.pil.find(p=>p.i===m.p);if(p)p.m=0;rendreHel(m,R()<.4);journal(s,'Sauvetage repoussé par la défense ennemie. Le pilote attend toujours.',2,m.x,m.y,'zone');finOs(m);return}
 if(pris){if(e){e.ok=0;e.t=S.t+24*3600}rendreHel(m,m.st==='aller'&&R()<.5);journal(s,m.eq+' est perdue. Une relève sera prête dans 24 h.',2,m.x,m.y,'zone');finOs(m)}else{journal(s,m.eq+' est repérée et se replie.',2,m.x,m.y,'zone');if(m.st==='aller'){if(e)e.t=S.t+4*3600;rendreHel(m);finOs(m)}else m.st='attend'}}
function agirOs(m){const s=S.cote,e=m.c?U(m.c):null,dit=(t,g=1)=>journal(s,t,g,m.x,m.y,'ordre');
 if(m.k==='sab'){if(e&&e.pv>0){if(R()<.8){contact(s,e,{err:.05,q:2,etat:1});blesser(e,cls(e).pv*(.55+R()*.4),{t:'sab',src:m.b});e.sil=S.t+8*3600;contact(s,e,{err:.05,q:2,etat:1});dit('Sabotage réussi : '+e.nom+(e.pv<=0?' est détruit.':' est gravement endommagé.'))}else dit('Sabotage manqué contre '+e.nom+'.',2)}}
 else if(m.k==='nag'){if(!e||e.pv<=0||Math.hypot(e.x-m.x,e.y-m.y)>14)dit('Les nageurs n’ont pas trouvé leur cible : elle a bougé.',2);else if(R()<.7){contact(s,e,{err:.1,q:2});blesser(e,70+R()*70,{t:'torp',src:m.b});dit('Nageurs de combat : '+cls(e).n+(e.pv<=0?' coulé.':' gravement touché.'))}else dit('Les nageurs ont dû renoncer.',2)}
 else if(m.k==='dem'){const q=S.mines.filter(q=>q.side!==s).sort((a,b)=>Math.hypot(a.x-m.x,a.y-m.y)-Math.hypot(b.x-m.x,b.y-m.y))[0];if(q&&Math.hypot(q.x-m.x,q.y-m.y)<20){S.mines=S.mines.filter(z=>z!==q);dit('Déminage discret réussi : le chenal est libre.')}}}
function observerOs(m){const s=S.cote;for(const e of S.units){if(e.side===s||e.side==='N'||e.pv<=0&&e.k!=='site')continue;const d=Math.hypot(e.x-m.x,e.y-m.y);if(m.k==='gui'){if(e.id===m.c){contact(s,e,{err:.03,q:2,etat:1});m.x=e.x;m.y=e.y}continue}if(d>45||e.k==='sub')continue;if(e.k==='air'){if(d<30)contact(s,e,{err:2,q:1})}else{contact(s,e,{err:.1,q:2,etat:1});if(cls(e).f==='bou'&&d<25)e.sus=1}}}
const guidePar=(e,s)=>!!(S.os&&s===S.cote&&S.os.m.some(m=>m.k==='gui'&&m.st==='place'&&m.c===e.id));
function recuperer(m){const w=moyensOs('ret',m.x,m.y).filter(q=>q.v!=='avi')[0];if(!w)return false;m.b=w.u.id;m.bx=w.u.x;m.by=w.u.y;m.v=w.v;m.ty=w.t||0;if(w.t)w.u.air[w.t].pret--;m.st='retour';m.t0=S.t;m.t=S.t+w.tps;m.q=w.q*.7;m.dit=0;return true}
// avion abattu : l'équipage peut s'être éjecté
function ejection(u){if(!S||S.auto||S.ecole||!estMoi(u)||AVIONS[u.c].dr||HELO(u.c)||R()>.35)return;const O=osp();if(O.pil.length>=6)return;const mer=enMer(u.x,u.y),p={i:O.i++,x:u.x+(R()-.5)*3,y:u.y+(R()-.5)*3,mer:mer?1:0,t:S.t,fin:S.t+(mer?9:16)*3600};O.pil.push(p);journal(S.cote,'Pilote éjecté '+(mer?'en mer':'à terre')+'. Balise reçue : lancez un sauvetage dans Appuis, Équipes.',2,p.x,p.y,'zone')}
function sauve(p){S.pilS=(S.pilS||0)+1;S.os.pil=S.os.pil.filter(q=>q!==p);if(S.L)S.L.pc++;else AP().p=Math.min(8,AP().p+1);journal(S.cote,'Pilote récupéré sain et sauf. Un point d’appui de plus.',1,p.x,p.y,'arrivee')}
// une fois par minute
function speciales(){const O=S.os;if(!O||S.fin)return;for(const e of O.eq)if(!e.ok&&S.t>=e.t){e.ok=1;journal(S.cote,e.n+' : relève prête.',1)}
 for(const p of [...O.pil]){for(const u of S.units)if(p.mer&&u.side===S.cote&&u.pv>0&&u.k==='ship'&&Math.hypot(u.x-p.x,u.y-p.y)<4){sauve(p);break}if(!O.pil.includes(p))continue;if(S.t>p.fin){O.pil=O.pil.filter(q=>q!==p);journal(S.cote,p.mer?'Le signal du pilote en mer s’est éteint.':'Le pilote à terre a été capturé.',2,p.x,p.y,'zone')}else if(!p.mer&&S.n%1800===0&&R()<.05*menaceOs(p.x,p.y)){O.pil=O.pil.filter(q=>q!==p);journal(S.cote,'Le pilote à terre a été capturé.',2,p.x,p.y,'zone')}}
 for(const m of [...O.m]){const b=U(m.b),V=VEC[m.v];if(m.st==='aller'){if(m.v!=='avi'&&(!b||b.pv<=0)){const e=O.eq.find(e=>e.n===m.eq);if(e)if(m.v==='sub'){e.ok=0;e.t=S.t+24*3600}else e.t=S.t+4*3600;const p=O.pil.find(p=>p.i===m.p);if(p)p.m=0;journal(S.cote,m.eq+' : opération annulée, le transport a disparu.',2,m.x,m.y,'zone');finOs(m);continue}
   if(S.t<m.t)continue;if(R()<m.q){decouverte(m);continue}if(m.k==='pil'){const p=O.pil.find(p=>p.i===m.p);if(p)sauve(p);rendreHel(m);finOs(m);continue}rendreHel(m);m.st='place';m.t0=S.t;m.t=S.t+OPS.find(o=>o.k===m.k).h*3600;journal(S.cote,m.eq+' est en place : '+NOM_OP(m.k).toLowerCase()+'.',1,m.x,m.y,'ordre')}
  if(m.st==='place'){if(/obs|gui/.test(m.k)&&S.n%150===0)observerOs(m);if(S.n%1800===0&&R()<.022*menaceOs(m.x,m.y)){decouverte(m);continue}const e=m.c&&U(m.c);if(S.t>=m.t||m.k==='gui'&&(!e||e.pv<=0)){agirOs(m);m.st='attend'}}
  if(m.st==='attend'&&S.n%150===0){if(!recuperer(m)){if(!m.dit){m.dit=1;journal(S.cote,m.eq+' attend un transport. Approchez un sous-marin à 55 km ou un porte-hélicoptères à 260 km.',2,m.x,m.y,'zone')}if(S.n%1800===0&&R()<.03*menaceOs(m.x,m.y)){const e=O.eq.find(e=>e.n===m.eq);if(e){e.ok=0;e.t=S.t+24*3600}journal(S.cote,m.eq+' est perdue. Une relève sera prête dans 24 h.',2,m.x,m.y,'zone');finOs(m)}}}
  else if(m.st==='retour'&&S.t>=m.t){const e=O.eq.find(e=>e.n===m.eq);if(R()<m.q*.5){rendreHel(m,1);if(e){e.ok=0;e.t=S.t+24*3600}journal(S.cote,m.eq+' est perdue pendant le retour. Une relève sera prête dans 24 h.',2,m.x,m.y,'zone')}else{rendreHel(m);if(e)e.t=S.t+3*3600;journal(S.cote,m.eq+' est rentrée. Repos de 3 h.',1,m.x,m.y,'arrivee')}finOs(m)}}}
