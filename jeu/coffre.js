// Sauvegarde de la campagne longue : dans ce navigateur, et dans l'espace privé du compte quand la page y a accès.
const COFFRE=(()=>{const CLL='trident-longue';let col=null,encours=false,attente=null,etat='local';
 const enB64=b=>{let s='';const u=new Uint8Array(b);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
 const serrer=async t=>{if(!self.CompressionStream)return{v:0,z:t};const r=new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip')));return{v:1,z:enB64(await r.arrayBuffer())}};
 const ouvrir=async d=>{if(!d||typeof d.z!=='string')return null;if(!d.v)return d.z;const b=Uint8Array.from(atob(d.z),c=>c.charCodeAt(0));return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text()};
 const pret=(async()=>{try{if(!self.claude||!self.claude.use)return;const [db,us]=await Promise.all([self.claude.use('db'),self.claude.use('user')]);if(!db||!us)return;const id=await us.id();if(id){col=db.doc('data/users/'+id+'/longue')}}catch{}})();
 const mort=()=>{try{return Math.max(morte,+localStorage.getItem(CLL+'-fin')||0)}catch{return morte}};let morte=0;
 const valide=s=>s&&s.L&&s.perso&&s.perso.long&&CAMP[s.moi]&&Array.isArray(s.units)&&!s.fin?s:null,
 local=()=>{try{const o=JSON.parse(localStorage.getItem(CLL));return o&&o.maj>mort()&&valide(o.S)?o:null}catch{return null}};
 async function nuage(){if(!col)return null;try{const q=await Promise.race([col.get(),new Promise(k=>setTimeout(()=>k(null),10000))]);if(q)etat='compte';if(!q||!q.exists)return null;const d=q.data(),t=await ouvrir(d),S=t&&valide(JSON.parse(t));return S&&+d.maj>mort()?{maj:+d.maj||0,S}:null}catch{return null}}
 async function pousser(){if(!col||encours||attente===null)return;encours=true;const a=attente;attente=null;try{if(a.vide)await col.delete();else{const p=await serrer(JSON.stringify(a.S));await col.set({...p,maj:a.maj})}etat='compte'}catch{etat='local'}encours=false;if(attente!==null)setTimeout(pousser,4000)}
 let der=0;return{pret,local,etat:()=>col?etat:'local',
  async lire(){await pret;const a=local(),b=await nuage();return a&&b?(b.maj>a.maj+1000?b:a):a||b},
  ecrire(S,force){const o={maj:Date.now(),S};try{localStorage.setItem(CLL,JSON.stringify(o))}catch{}if(col&&(force||o.maj-der>90000)){der=o.maj;attente={maj:o.maj,S:JSON.parse(JSON.stringify(S))};pousser()}},
  effacer(){morte=Date.now();try{localStorage.setItem(CLL+'-fin',morte);localStorage.removeItem(CLL)}catch{}if(col){attente={vide:1};pousser()}}}})();
