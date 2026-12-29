// Fond réel : relief et couleurs (terre.webp), profondeurs (mer.webp), lumières des villes (nuit.webp), tirés de Natural Earth, domaine public.
const RK=1;let RX,RY,RW,RH,IMG_TERRE=null,IMG_MER=null,IMG_NUIT=null,pTerre2;
const cadreFond=T=>{const f=T.fond;RX=(f[0]-LON0)*KX;RY=(LAT0-f[1])*KY;RW=f[2]*KX;RH=f[3]*KY};cadreFond(THEATRES.med);
const chargerFond=(fini,T=TH)=>{T.im=T.im||[];const mettre=()=>{if(TH===T){[IMG_TERRE,IMG_MER,IMG_NUIT]=[0,1,2].map(i=>T.im[i]||null);fini()}};mettre();return Promise.all(T.img.map((f,k)=>T.im[k]?0:new Promise(ok=>{const i=new Image;i.onload=()=>{T.im[k]=i;mettre();ok()};i.onerror=ok;i.src=f})))};
function poserRelief(T){cadreFond(T);tracer();chargerFond(()=>UI.refaire&&UI.refaire(),T)}
// Tracés d'affichage : fins de près, allégés de loin
const trace=(pts,p=new Path2D())=>{pts.forEach((q,i)=>i?p.lineTo(...q):p.moveTo(...q));p.closePath();return p};
const tracer=()=>{pTerre2=new Path2D();TERRES2.forEach(i=>trace(i,pTerre2))};tracer();
