// Service worker do app COLAB: abre sem internet com a última versão baixada.
const CACHE='colab-202612291401';
const BASE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png','./favicon-32.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('colab-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const FONTES=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 // Página: tenta a internet primeiro (pega a versão nova), sem internet usa a guardada.
 // Outras páginas do site (ex.: pecas.html): só internet, sem guardar como app.
 if(r.mode==='navigate'&&u.origin===location.origin&&!/\/(index\.html)?$/.test(u.pathname)){
  e.respondWith(fetch(r).catch(async()=>(await caches.match(r))||Response.error()));return}
 if(r.mode==='navigate'&&u.origin===location.origin){
  e.respondWith((async()=>{
   try{const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),5000);
    const res=await fetch(r,{signal:ctl.signal});clearTimeout(t);
    if(res.ok){const c=await caches.open(CACHE);c.put('./index.html',res.clone())}return res}
   catch(err){return (await caches.match('./index.html'))||(await caches.match('./'))||Response.error()}})());
  return}
 // Fontes do Google: usa a guardada e atualiza por trás.
 if(FONTES.test(r.url)){
  e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(r);
   const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}).catch(()=>hit);
   return hit||net}));
  return}
 // Ícones e arquivos do próprio app: guardados primeiro.
 if(u.origin===location.origin){
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok)caches.open(CACHE).then(c=>c.put(r,res.clone()));return res})))}
});
