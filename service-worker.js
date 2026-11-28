/* Temporary cache retirement. No fetch interception. */
self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('sanza-app-shell-')) await caches.delete(key);
  await self.clients.claim();
  const windows = await self.clients.matchAll({type:'window'});
  await self.registration.unregister();
  for (const client of windows) {
    const u = new URL(client.url);
    if ((u.pathname === '/' || u.pathname === '/index.html') && !u.searchParams.has('v')) {
      u.searchParams.set('v','20261128');
      client.navigate(u.href).catch(()=>{});
    }
  }
})()));