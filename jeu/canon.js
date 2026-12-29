// Canons de marine et appui-feu vers la terre. Un tir « ob » vaut une salve de dix obus.
// Portées : ordre de grandeur des sources ouvertes (127/54 : 24 km ; 127/64 : 30 km ; 130 russe : 23 km ; 130 chinois : 29 km). Précision, dégâts et dotations sont des estimations de jeu.
Object.assign(ARMES,{ob76:{n:'Canon de 76 mm',t:'obus',r:17,v:.6,d:1.4},ob100:{n:'Canon de 100 mm',t:'obus',r:17,v:.6,d:2},ob114:{n:'Canon de 114 mm',t:'obus',r:24,v:.6,d:2.5},ob127:{n:'Canon de 127 mm',t:'obus',r:24,v:.6,d:2.8},ob127l:{n:'Canon de 127/64 mm',t:'obus',r:30,v:.6,d:2.8},ob130:{n:'Canon de 130 mm',t:'obus',r:23,v:.6,d:3},ob130c:{n:'Canon de 130 mm',t:'obus',r:29,v:.6,d:3}});
const CANONS={horizon:['ob76',30],fremm:['ob76',28],fremmda:['ob76',28],fdi:['ob76',28],t45:['ob114',24],t23:['ob114',24],burke:['ob127',50],tico:['ob127',90],gorsh:['ob130',40],t055:['ob130c',34],t052d:['ob130c',34],t054a:['ob76',28],berg:['ob127l',40],baz:['ob127',44],kimon:['ob76',28],hydra:['ob127',40],yavuz:['ob127',40],istif:['ob76',28],t42:['ob114',24],cassard:['ob100',30],gley:['ob100',30],nanu:['ob76',12]};
const canonDe=u=>u&&u.k==='ship'&&CANONS[u.c]||null,obusDe=u=>u.ob??(canonDe(u)||[0,0])[1];
const canonOk=u=>canonDe(u)&&u.pv>0&&u.sys.arm>=.3&&obusDe(u)>0;
// point de mer d'où le navire peut battre la cible, le plus proche de lui
function posteTir(u,p,r){let m=null,s=1e9;for(const f of [.9,.75,.55,.35])for(let i=0;i<40;i++){const a=i/40*2*Math.PI,x=p.x+r*f*Math.cos(a),y=p.y+r*f*Math.sin(a);if(!enMer(x,y))continue;const d=Math.hypot(x-u.x,y-u.y);if(d<s){s=d;m=[x,y]}}return m}
// navires du joueur capables de battre un site au canon : à portée, ou après une approche
function canonniers(k){const p=posC(k);return S.units.filter(u=>estMoi(u)&&canonOk(u)).map(u=>{const w=canonDe(u)[0],r=ARMES[w].r*.95,d=D(u,p),ok=d<=r,q=ok?null:posteTir(u,p,r);return{u,w,d,ok,q,rt:q?Math.hypot(q[0]-u.x,q[1]-u.y):0}}).filter(o=>o.ok||o.q).sort((a,b)=>b.ok-a.ok||a.rt-b.rt||a.d-b.d)}
function appuiFeu(u,k,n){const o=canonniers(k).find(o=>o.u===u);if(!o)return false;if(!o.ok){if(!ordre(u,...o.q))return false;u.lead=0;if(!u.all)u.all=2}u.can={c:k.id,n:Math.min(n,obusDe(u)),v:o.ok?0:1};return true}
function canons(){for(const u of S.units){const K=canonDe(u);if(!K||u.pv<=0||u.side==='N')continue;const A=ARMES[K[0]];
 // l'ordinateur ouvre le feu sur ce qui passe à portée ; le joueur décide pour les siens
 if(!u.can&&!estMoi(u)&&S.n%150===0&&canonOk(u)&&!(S.treve>S.t)){const C=S.ct[u.side];let m=null,s=A.r*.95;for(const id in C){const k=C[id];if(!k||k.k!=='site'||!(k.etat>0)||!U(+id)||U(+id).side!==autre(u.side))continue;const p=posC(k),d=D(u,p);if(d<s&&!S.units.some(c=>c.k==='civ'&&D(c,p)<4)){s=d;m=k}}if(m)u.can={c:m.id,n:6}}
 const o=u.can;if(!o)continue;const k=S.ct[u.side][o.c],e=U(o.c),fin=t=>{u.can=null;if(t&&estMoi(u))journal(u.side,u.nom+' : '+t,1,u.x,u.y)};
 if(!k||!e||!(k.etat>0)){fin(k&&o.t?'cible détruite, tir terminé.':'');continue}if(!canonOk(u)){fin('canon hors d’état ou soutes vides.');continue}
 const p=posC(k);if(D(u,p)>A.r){if(!o.v||!u.path.length)fin('cible hors de portée du canon.');continue}
 if(o.v){o.v=0;u.path=[]}if(!o.t){o.t=S.t;journal(u.side,u.nom+' ouvre le feu au canon sur '+e.nom+'.',1,p.x,p.y);S.log[S.log.length-1].s=u.id}
 u.ob=obusDe(u)-1;o.n--;ajouter({proj:1,side:u.side,w:K[0],t:'obus',x:u.x,y:u.y,tx:p.x,ty:p.y,c:e.id,kc:'site',src:u.id,d:0,alt:3000,h:0,inb:0,vu:S.t,l:depuis(u)});if(o.n<=0)fin('appui-feu terminé.')}}
function impactObus(p){const e=U(p.c),A=ARMES[p.w],u=U(p.src);S.fx.push({x:p.x,y:p.y,t:S.t});if(!e||e.pv<=0||D(e,p)>1.5)return;let n=0;const pr=.27*(1-.35*p.d/A.r)*(1-.07*Math.max(0,S.met.mer-3))*(1+.08*nivX(u||{}));for(let i=0;i<10;i++)if(R()<pr)n++;
 const r=rejeu(p,e,'o');RJ=r?r.i:0;if(r)r.ev[r.ev.length-1][4]=n;if(n){const a=e.pv;blesser(e,n*A.d,p);if(e.pv<=0&&a>0){gagner(u,12);journal(p.side,e.nom+' détruit au canon'+(u?' par '+u.nom:'')+'.',1,e.x,e.y)}else gagner(u,.3);if(e.side==='N'){S.civ[p.side]++;journal(p.side,e.nom+' : des pêcheurs sont touchés par vos obus.',2,e.x,e.y,'civil')}}if(r)r.pv1=Math.max(0,e.pv);
 // le navire observe la chute des obus
 contact(p.side,e,{err:.3,q:2,etat:1});for(const c of S.units)if(c.k==='civ'&&D(c,e)<4&&R()<(e.att?.06:.02)){S.civ[p.side]++;if(S.L)pts(autre(p.side),6,'civ');journal(p.side,'Dommages au site civil : '+c.nom,2,c.x,c.y,'civil')}RJ=0}
