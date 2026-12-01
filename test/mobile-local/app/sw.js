// Each document remains on the package it actually opened. A later import in
// another tab changes only future navigations, never this document's modules.
// Persist the binding because an idle Service Worker may be stopped at any time.
const root = new URL(self.registration.scope);
const META = 'allmiibo-mobile-local-pointer-v1';
const CLIENTS = 'allmiibo-mobile-local-clients-v1';
const validCache = name => /^allmiibo-mobile-local-app-[a-f0-9]{64}-[a-f0-9-]{36}$/.test(name);
const clientKey = id => new URL('__local_client__/' + encodeURIComponent(id), root).href;
const text = (message, status = 503) => new Response(message, {status, headers: {
  'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff'
}});
const missing = () => text('Handy-Datei fehlt. Öffne die Allmiibo-Handy-Startseite erneut. / Local package missing. Reopen the Allmiibo phone start page.');
const unbound = () => text('Dieser ältere Tab hat noch keine feste Paketbindung. Dateimanager nach dem laufenden Vorgang einmal neu laden. / This older tab has no package binding. Reload the file manager after the current operation.', 409);

self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
  e.respondWith((async () => {
    if (e.request.method !== 'GET' && e.request.method !== 'HEAD') return text('', 405);
    url.search = ''; url.hash = '';
    if (url.pathname.endsWith('/')) url.pathname += 'index.html';
    if (url.pathname.includes('/__local_client__/') || url.pathname.endsWith('/__local_active__')) return missing();
    // Guides, DFU and licence pages also create documents with their own clients.
    const navigation = e.request.mode === 'navigate';
    const worker = ['worker', 'sharedworker'].includes(e.request.destination);
    const id = navigation ? e.resultingClientId : e.clientId;
    // Never infer an old document's version from the new global pointer or
    // search other application caches: either choice can mix working versions.
    if (!id) return unbound();
    let name;
    const bindings = await caches.open(CLIENTS);
    if (navigation) {
      const marker = await (await caches.open(META)).match(new URL('__local_active__', root).href);
      name = marker ? await marker.text() : '';
    } else {
      const entry = await bindings.match(clientKey(id));
      if (!entry) return unbound();
      name = await entry.text();
    }
    if (!validCache(name) || !(await caches.has(name))) return missing();
    const cache = await caches.open(name);
    const match = await cache.match(url.href);
    if (!match) return missing();
    // The persistent pin must commit before any document bytes are served.
    // Quota/IO failures keep the old active pointer and all package caches.
    if (navigation) await bindings.put(clientKey(id), new Response(name));
    // Capacity simulation runs in a module Worker. Its later WASM/import
    // requests have their own clientId and inherit this parent's package pin.
    if (worker && e.resultingClientId) {
      await bindings.put(clientKey(e.resultingClientId), new Response(name));
    }
    // Older Chromium uses the parent's clientId for Worker script and later
    // subresource requests, with no resultingClientId. That existing pin was
    // already required above; do not invent a child or consult the active cache.
    return e.request.method === 'HEAD' ? new Response(null, {headers: match.headers}) : match;
  })().catch(() => text('Lokaler Browserspeicher nicht verfügbar. / Local browser storage is unavailable.')));
});
