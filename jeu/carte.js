// Cartes : repères, côtes réelles et recherche de route. Un théâtre à la fois, la Méditerranée au départ.
const IMC={};
let PORTS=[['Toulon',5.93,43.12,'FR'],['Gibraltar',-5.36,36.14,'GB'],['Marseille',5.37,43.33],['Naples',14.27,40.87],['La Valette',14.5,35.9],['Le Pirée',23.63,37.97],['Souda',24.12,35.5],['Akrotiri',32.95,34.62,'GB'],['Limassol',33.05,34.7],['Alexandrie',29.9,31.17],['Beyrouth',35.53,33.88],['Lattaquié',35.8,35.52],['Tartous',35.92,34.89],['Haïfa',35,32.8],['Port-Saïd',32.3,31.24],['Alger',3.08,36.75],['Tunis',10.2,36.78],['Tripoli',13.2,32.86],['Barcelone',2.15,41.4],['Gênes',8.93,44.43],['Tarente',17.25,40.5],['Oran',-.63,35.68],['Benghazi',20.1,32.1],['Izmir',27.15,38.42],['Antalya',30.7,36.9]];
let MERS=[['Mer Méditerranée',18,34.4,1],['Mer Tyrrhénienne',12,39.8],['Mer Ionienne',18.6,37.6],['Mer Égée',25.1,38.55],['Mer Adriatique',15.6,42.9],['Golfe du Lion',4.2,42.7],['Mer d’Alboran',-3.2,36],['Bassin levantin',32.2,33.3],['Golfe de Syrte',18,31.6],['Canal de Sicile',12.1,36.35]];
const KY=111.32;
let KX,LON0,LAT0,MW,MH,TERRES,TERRES2,CELL,GW,GH,MERG,PRES,_g,_f,_d;
const ll=(lon,lat)=>[(lon-LON0)*KX,(LAT0-lat)*KY];
const toLL=(x,y)=>[x/KX+LON0,LAT0-y/KY];
const anneau=d=>{let x=d[0],y=d[1];const o=[ll(x/1000,y/1000)];for(let i=2;i<d.length;i+=2){x+=d[i];y+=d[i+1];o.push(ll(x/1000,y/1000))}return o};
// lon0, lat0 : coin nord-ouest ; dl, dh : étendue en degrés ; ref : latitude où les distances sont justes ; cell : maille de navigation en km
const TRAFIC_MED=[[2,38.6,8,41],[17.8,34.6,26,33.4],[31,32.2,33.2,34],[11.6,36.6,18,35.2],[24.5,34.2,30,31.8],[-1,36.4,7,38],[28.5,33.6,34.2,35.7]];
const THEATRES={med:{id:'med',lon0:-7,lat0:46.2,dl:43.8,dh:16.2,ref:37.5,cell:5,graine:[18,35.5],passes:[[-6.2,35.93,-5,35.97],[15.63,38.3,15.6,38.1],[15.6,38.1,15.62,37.8],[9.0,41.31,9.6,41.31],[8.3,41.3,9.1,41.31]],img:['terre.webp','mer.webp','nuit.webp'],fond:[-15.6,50.8,61,26.6],trafic:TRAFIC_MED,large:[31.6,31.6],attente:70,donnees:{get fines(){return COTES_FINES},get larges(){return COTES_LARGES}}},
 atl:{id:'atl',lon0:-66,lat0:70.5,dl:80,dh:36.5,ref:52,cell:8,graine:[-30,50],passes:[[1,50.8,1.9,51.2]],img:['atl_terre.webp','atl_mer.webp','atl_nuit.webp'],fond:[-77,75,102,46]}};
let TH=THEATRES.med;
// Grille de navigation : seule la mer reliée au point de départ du théâtre est navigable
function poserCarte(T){TH=T;KX=111.32*Math.cos(T.ref*Math.PI/180);LON0=T.lon0;LAT0=T.lat0;MW=T.dl*KX;MH=T.dh*KY;TERRES=T.donnees.fines.map(anneau);TERRES2=T.donnees.larges.map(anneau);if(T.ports)PORTS=T.ports;if(T.mers)MERS=T.mers;
 CELL=T.cell;GW=Math.ceil(MW/CELL);GH=Math.ceil(MH/CELL);_g=new Float32Array(GW*GH);_f=new Int32Array(GW*GH);_d=new Uint8Array(GW*GH);if(T.grille){[MERG,PRES]=T.grille;return}MERG=new Uint8Array(GW*GH);PRES=new Uint8Array(GW*GH);
 MERG.fill(1);for(let j=0;j<GH;j++){const y=(j+.5)*CELL;for(const poly of TERRES){const xs=[];for(let i=0,n=poly.length;i<n;i++){const a=poly[i],b=poly[i+1===n?0:i+1];if((a[1]>y)!==(b[1]>y))xs.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]))}if(!xs.length)continue;xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2)for(let i=Math.max(0,Math.ceil(xs[k]/CELL-.5));i<GW&&(i+.5)*CELL<xs[k+1];i++)MERG[j*GW+i]=0}}
 // détroits plus étroits qu'une case : passages ouverts
 for(const [a,b,c,d] of T.passes){const p=ll(a,b),q=ll(c,d);for(let k=0;k<=60;k++){const i=(p[0]+(q[0]-p[0])*k/60)/CELL|0,j=(p[1]+(q[1]-p[1])*k/60)/CELL|0;MERG[j*GW+i]=1}}
 const vu=new Uint8Array(GW*GH),dep=ll(...T.graine),pile=[(dep[1]/CELL|0)*GW+(dep[0]/CELL|0)];vu[pile[0]]=1;while(pile.length){const c=pile.pop(),i=c%GW,j=c/GW|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+b,n=J*GW+I;if(I>=0&&J>=0&&I<GW&&J<GH&&MERG[n]&&!vu[n]){vu[n]=1;pile.push(n)}}}MERG.set(vu);
 for(let j=1;j<GH-1;j++)for(let i=1;i<GW-1;i++){if(!MERG[j*GW+i])continue;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(!MERG[(j+b)*GW+i+a])PRES[j*GW+i]=1}T.grille=[MERG,PRES]}
poserCarte(THEATRES.med);
const enMer=(x,y)=>{const i=x/CELL|0,j=y/CELL|0;return x>=0&&y>=0&&i<GW&&j<GH&&MERG[j*GW+i]===1};
function merProche(x,y){if(enMer(x,y))return[x,y];for(let r=CELL;r<500;r+=CELL)for(let a=0;a<24;a++){const X=x+r*Math.cos(a*.2618),Y=y+r*Math.sin(a*.2618);if(enMer(X,Y))return[X,Y]}return null}
function ligneLibre(a,b){const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/(CELL*.45));for(let i=1;i<n;i++)if(!enMer(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;return true}
// A* puis simplification : renvoie une liste de points de passage
let _hk=new Float64Array(65536),_hv=new Int32Array(65536);
function chemin(x0,y0,x1,y1){const s=merProche(x0,y0),e=merProche(x1,y1);if(!s||!e)return null;if(ligneLibre(s,e))return[e];
 const S0=(s[1]/CELL|0)*GW+(s[0]/CELL|0),E=(e[1]/CELL|0)*GW+(e[0]/CELL|0),ei=E%GW,ej=E/GW|0;_g.fill(1e9);_f.fill(-1);_g[S0]=0;
 let hn=0;const push=(k,v)=>{if(hn===_hk.length){const a=new Float64Array(2*hn),b=new Int32Array(2*hn);a.set(_hk);b.set(_hv);_hk=a;_hv=b}let i=hn++;while(i){const p=i-1>>1;if(_hk[p]<=k)break;_hk[i]=_hk[p];_hv[i]=_hv[p];i=p}_hk[i]=k;_hv[i]=v},pop=()=>{const r=_hv[0],k=_hk[--hn],v=_hv[hn];if(hn){let i=0;for(;;){let c=2*i+1;if(c>=hn)break;if(c+1<hn&&_hk[c+1]<_hk[c])c++;if(_hk[c]>=k)break;_hk[i]=_hk[c];_hv[i]=_hv[c];i=c}_hk[i]=k;_hv[i]=v}return r};push(0,S0);
 const done=_d;done.fill(0);let ok=false;while(hn){const c=pop();if(done[c])continue;done[c]=1;if(c===E){ok=true;break}const i=c%GW,j=c/GW|0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){if(!a&&!b)continue;const I=i+a,J=j+b;if(I<0||J<0||I>=GW||J>=GH)continue;const n=J*GW+I;if(!MERG[n]||done[n])continue;const g=_g[c]+(a&&b?Math.SQRT2:1)*(PRES[n]?1.8:1);if(g<_g[n]){_g[n]=g;_f[n]=c;push(g+Math.sqrt((I-ei)*(I-ei)+(J-ej)*(J-ej)),n)}}}
 if(!ok)return null;const P=[e];for(let c=_f[E];c!==-1&&c!==S0;c=_f[c])P.unshift([(c%GW+.5)*CELL,((c/GW|0)+.5)*CELL]);
 const out=[];let cur=s,i=0;while(i<P.length){let k=i;for(let q=Math.min(P.length-1,i+160);q>i;q=q>i+12?q-6:q-1)if(ligneLibre(cur,P[q])){k=q;break}out.push(P[k]);cur=P[k];i=k+1}return out}
