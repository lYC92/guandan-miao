const cacheName='guandanmiao-opening-v1'
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','game.js','coach-notes.js','app.js','memory.js','table-fx.js','audio-data.js','style.css','cat.svg','icon.svg','manifest.webmanifest'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET')e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{cacheName,ignoreSearch:true})))
})
