// Lets the compartment open with no connection. Pages come from the network first,
// so a new version is always picked up; built files carry a hash and never change.
const CACHE = 'monsoon-window-1';
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE), page = await fetch('./', { cache: 'no-cache' }), html = await page.clone().text();
    await cache.put('./', page);
    const first = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1]);
    await cache.addAll(first);
    // Typefaces are named inside the stylesheet.
    for (const css of first.filter((f) => f.endsWith('.css'))) {
      const url = new URL(css, self.registration.scope), text = await (await cache.match(css, { ignoreVary: true })).text();
      await cache.addAll([...text.matchAll(/url\(([^)"']+\.woff2)\)/g)].map((m) => new URL(m[1], url).href));
    }
    // The journey pictures and the commonest voices are named inside the script; other voices are kept once heard.
    for (const js of first.filter((f) => f.endsWith('.js'))) {
      const url = new URL(js, self.registration.scope), text = await (await cache.match(js, { ignoreVary: true })).text();
      // One missing picture must not stop the rest from working offline.
      await Promise.all([...new Set(text.match(/\w+-[\w-]{8}\.webp|(?:chai\d|crowd|attention|leaving)-[\w-]+\.mp3/g))].map((m) => cache.add(new URL(m, url).href).catch(() => undefined)));
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname === '/mcp' || url.pathname.startsWith('/api/')) return;
  // Only the train itself is kept. The small pages that links open go to the network, or offline to the train.
  const home = new URL(self.registration.scope).pathname, isHome = url.pathname === home || url.pathname === `${home}index.html`;
  if (e.request.mode === 'navigate') {
    e.respondWith((async () => {
      try { const res = await fetch(e.request); if (res.ok && isHome) { const c = await caches.open(CACHE); e.waitUntil(c.put('./', res.clone())); } return res; }
      catch {
        // Offline, a sent link still finds its view: these small pages hold nothing but the way to it.
        if (!isHome) { const m = url.pathname.match(/\/ride\/(\w+)\//); return Response.redirect(`${self.registration.scope}${m ? `#mood=${m[1]}` : ''}`); }
        return (await caches.match('./', { ignoreVary: true })) ?? Response.error();
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(e.request, { ignoreVary: true }); if (hit) return hit;
    const res = await fetch(e.request); if (res.ok && url.pathname.includes('/assets/')) { const c = await caches.open(CACHE); e.waitUntil(c.put(e.request, res.clone())); } return res;
  })());
});
