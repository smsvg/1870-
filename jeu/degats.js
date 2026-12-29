// Dégâts par zone : chaque impact a un point sur la coque, et ce point décide de ce qui cesse de fonctionner.
// Découpage et probabilités : règles de jeu, pas des données réelles.
POSTES.push(['pont','Pont d’envol']);
const sysP=u=>u.sys&&u.sys.pont!==undefined?u.sys.pont:1,pontOk=u=>sysP(u)>=.3;
// zones de l'étrave (0) à la poupe (1) : début, fin, système, nom court, nom dans une phrase
const ZD={esc:[[0,.3,'arm','Armes avant','armes avant'],[.3,.52,'radar','Passerelle','passerelle et radars'],[.52,.78,'prop','Machines','machines'],[.78,1.01,'pont','Hélico','plate-forme hélicoptère']],
 pa:[[0,.3,'pont','Pont avant','pont d’envol, à l’avant'],[.3,.55,'radar','Îlot','îlot et radars'],[.55,.78,'prop','Machines','machines'],[.78,1.01,'pont','Pont arrière','pont d’envol, à l’arrière']],
 sub:[[0,.3,'arm','Torpilles','compartiment des torpilles'],[.3,.6,'radar','Central','central et sonar'],[.6,1.01,'prop','Machines','machines']],
 civ:[[0,.75,'arm','Cales','cales'],[.75,1.01,'prop','Machines','machines']]};
const zonesDe=u=>u.k==='sub'?ZD.sub:u.side==='N'||!cls(u).f||u.c==='cargo'||u.c==='petro'?ZD.civ:/^(pa|amph)$/.test(cls(u).f)?ZD.pa:u.air||cls(u).air?ZD.esc:[...ZD.esc.slice(0,3),[.78,1.01,'prop','Arrière','arrière et gouvernail']];
const zoneA=(u,t)=>zonesDe(u).find(z=>t<z[1])||zonesDe(u)[0];
function impactSur(u,src){const ty=src&&src.mod==='min'?'min':src&&src.t||'asm',k=ty==='torp'?'torp':ty==='min'?'min':ty==='gren'?'gren':ty==='bal'||/gbu|aasm|pav|ham|sdb|ls6/.test(src&&src.w||'')?'pont':'mis',tri=()=>(R()+R()-1)*.42;
 let t=ty==='arm'?.41+R()*.08:k==='torp'?.32+R()*.6:k==='min'?.15+R()*.7:.5+tri(),s=R()<.5?-1:1;if(src&&src.h!==undefined&&src.t){const e=Math.sin((src.h-u.h)*Math.PI/180),c=Math.cos((src.h-u.h)*Math.PI/180);if(Math.abs(e)>.12)s=e>0?-1:1;if(Math.abs(e)<.35&&k==='mis')t=c>0?Math.min(.97,t+.24):Math.max(.03,t-.24)}
 t=Math.round(Math.max(.03,Math.min(.97,t))*100)/100;const o=[t,s,k,Math.round(S.t)];u.imp=(u.imp||[]).concat([o]).slice(-8);const f=S.fx&&S.fx[S.fx.length-1];if(f&&f.t===S.t&&Math.abs(f.x-u.x)+Math.abs(f.y-u.y)<.5&&!f.z)f.z=o;if(RJ){const r=rejeuDe(RJ);if(r)(r.im=r.im||[]).push(o)}return o}
// effets d'un coup au but ; rend la zone
function zoneTouchee(u,src){const o=impactSur(u,src),z=zoneA(u,o[0]),s=z[2],y=u.sys,sous=/torp|min|gren/.test(o[2]);
 if(s==='arm'){if(R()<.92)y.arm*=.38}else if(s==='radar'){if(R()<.62)y.radar*=.25;if(R()<.26)y.arm*=.45}else if(s==='prop'){if(R()<.78)y.prop*=.45}else{if(R()<.9)y.pont=sysP(u)*.3;if(R()<(cls(u).f==='pa'?.2:.4))y.prop*=.6}
 if(R()<(s==='pont'&&!sous?.55:.33))u.feu+=1;const st=src&&src.t;if(st==='torp'||st==='gren'||R()<.3)u.eau=Math.min(1,(u.eau||0)+(st==='torp'?.4:st==='gren'?.25:.15));
 const k=S.ct[autre(u.side)]&&S.ct[autre(u.side)][u.id];if(k)(k.zo=k.zo||{})[z[3]]=Math.round(S.t);return z}
// marques effacées une fois le navire remis en état
function cicatrices(){if(S.n%150)return;for(const u of S.units)if(u.imp&&u.imp.length&&u.pv>=cls(u).pv*.985)u.imp=[]}
// schéma du navire, étrave à gauche ; sans ordre du joueur, seules les zones vues touchées sont connues
function schemaD(u,k){const Z=zonesDe(u),L=300,x=t=>8+t*(L-16),sm=u.k==='sub',c=v=>v>.85?'#2c7a62':v>.45?'#b98a2a':'#b63f37',id='sd'+u.id+(k?'c':''),co=sm?`M8 32C10 20 26 17 44 17H236C262 17 282 26 292 32C282 38 262 47 236 47H44C26 47 10 44 8 32Z`:/^(pa|amph)$/.test(cls(u).f)?'M8 32L30 15H284Q292 15 292 22V42Q292 49 284 49H30Z':'M8 32C34 20 62 16 96 16H280Q292 16 292 24V40Q292 48 280 48H96C62 48 34 44 8 32Z';
 const et=z=>k?(k.zo&&k.zo[z[3]]!==undefined?'#b63f37':'#38535e'):c(z[2]==='pont'?sysP(u):u.sys[z[2]]),im=k?[]:u.imp||[];
 return`<svg class="schd" viewBox="0 0 ${L} 74" role="img" aria-label="${k?'Dégâts observés : '+(k.zo?Object.keys(k.zo).join(', '):'aucun'):Z.map(z=>z[3]+' '+Math.round((z[2]==='pont'?sysP(u):u.sys[z[2]])*100)+' %').join(', ')}"><defs><clipPath id="${id}"><path d="${co}"/></clipPath></defs><g clip-path="url(#${id})">${Z.map(z=>`<rect x="${x(z[0])}" y="10" width="${x(Math.min(1,z[1]))-x(z[0])+.5}" height="44" fill="${et(z)}"/>`).join('')}${Z.slice(1).map(z=>`<path d="M${x(z[0])} 10V54" stroke="#0b2430" stroke-width="2"/>`).join('')}</g><path d="${co}" fill="none" stroke="#dfeef0" stroke-width="1.6"/>${im.map(o=>`<g transform="translate(${x(o[0])} ${o[2]==='pont'?32:32-o[1]*(sm?10:12)})"><path d="M0-7L2-2.200L7-3L3.200 1L6 6L.6 3.600L-3 7L-2.800 2L-7 .6L-2.800-1.600Z" fill="#ffe07a" stroke="#3a1108" stroke-width="1"/></g>`).join('')}${Z.map(z=>`<text x="${(x(z[0])+x(Math.min(1,z[1])))/2}" y="68" text-anchor="middle">${z[3]}</text>`).join('')}</svg>`.replace(/(\.\d)00/g,'$1')}
