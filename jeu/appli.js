// Lien avec l'application Android : retour, sauvegarde avant mise à jour, voix, bouton de mise à jour.
(()=>{const A=self.TridentApp;if(!A)return;
 if(!self.speechSynthesis){self.SpeechSynthesisUtterance=class{constructor(t){this.text=t;this.rate=this.pitch=1}};Object.defineProperty(self,'speechSynthesis',{value:{speaking:false,getVoices:()=>[],cancel(){A.taire()},speak(u){A.parler(String(u.text),u.rate,u.pitch)}}})}
 self.SAUVER_APPLI=()=>{dispatchEvent(new Event('pagehide'))};
 self.RETOUR_APPLI=()=>{const v=s=>[...document.querySelectorAll(s)].find(b=>b.offsetParent!==null);const r=document.getElementById('ret3d');if(!document.getElementById('barre3d').hidden){r.click();return'ok'}if(!document.getElementById('accueil').hidden)return'quitter';const x=v('#feuille .x')||v('#feuille [data-a=fermer]');if(x)x.click();else document.getElementById('menu').click();return'ok'};
 const d=document.createElement('div');d.style.cssText='display:flex;gap:10px;align-items:center;flex-wrap:wrap';d.innerHTML='<button type="button">Chercher une mise à jour</button><span>Version '+A.version()+'</span>';d.firstChild.onclick=()=>A.verifier();document.querySelector('#accueil main').append(d);
 requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{if(typeof UI!=='undefined'&&document.querySelector('#pays button'))A.demarre()},1500)))})();
