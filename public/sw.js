// Kilerim servis işçisi: uygulama internetsiz de açılsın.
// Sayfa: önce ağ, yoksa önbellek. Diğer dosyalar: önce önbellek.
const SURUM = new URL(self.location.href).searchParams.get('v') || '0';
const ONBELLEK = 'kilerim-' + SURUM;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(ONBELLEK).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest'])));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((adlar) => Promise.all(adlar.filter((a) => a.startsWith('kilerim-') && a !== ONBELLEK).map((a) => caches.delete(a))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const istek = e.request;
  if (istek.method !== 'GET') return;
  const url = new URL(istek.url);
  if (url.origin !== self.location.origin) return; // GitHub, Open Food Facts vb. önbelleğe alınmaz
  if (istek.mode === 'navigate') {
    e.respondWith(
      fetch(istek)
        .then((r) => {
          const kopya = r.clone();
          caches.open(ONBELLEK).then((c) => c.put('./index.html', kopya));
          return r;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }
  e.respondWith(
    caches.match(istek).then(
      (var_) =>
        var_ ||
        fetch(istek).then((r) => {
          if (r.ok) {
            const kopya = r.clone();
            caches.open(ONBELLEK).then((c) => c.put(istek, kopya));
          }
          return r;
        }),
    ),
  );
});
