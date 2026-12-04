self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async()=>{ const wins=await self.clients.matchAll({type:'window',includeUncontrolled:true}); for(const w of wins){ if(w.url.startsWith(self.location.origin)){ await w.focus(); return; } } await self.clients.openWindow('/'); })()); });
self.addEventListener('push', e => { if(!e.data)return; let p={}; try{p=e.data.json()}catch{p={body:e.data.text()}} e.waitUntil(self.registration.showNotification(p.title||'ImpoTech Admin',{body:p.body||'নতুন আপডেট',icon:'/favicon.svg',data:{url:p.url||'/'}})); });
