// Il Lume di Pietrafonda: funziona anche offline
const C = 'lume-v1';
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable.png"];
const IMG = ["../classi5/Barbaro.jpg", "../classi5/Bardo.jpg", "../classi5/Chierico.jpg", "../classi5/Druido.jpg", "../classi5/Guerriero.jpg", "../classi5/Ladro.jpg", "../classi5/Mago.jpg", "../classi5/Monaco.jpg", "../classi5/Paladino.jpg", "../classi5/Ranger.jpg", "../classi5/Stregone.jpg", "../classi5/Warlock.jpg", "../classi5/Copertina.jpg", "../mimg/bandit.webp", "../mimg/scout.webp", "../mimg/bandit-captain.webp", "../mimg/boar.webp", "../mimg/animated-armor.webp", "../mimg/swarm-of-rats.webp", "../mimg/cultist.webp", "../mimg/cultist-fanatic.webp", "../mimg/death-dog.webp", "../mimg/will-o-wisp.webp", "../mimg/ghost.webp"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(async c => {
    await c.addAll(SHELL);
    await Promise.all(IMG.map(u => c.add(u).catch(() => {})));
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lume-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // pagina: prima la rete (così gli aggiornamenti arrivano), poi la copia salvata
  if (r.mode === 'navigate' || u.pathname.endsWith('.html')) {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; }).catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
    return;
  }
  // immagini, icone e caratteri: prima la copia salvata
  if (u.origin === location.origin || u.host.endsWith('gstatic.com') || u.host.endsWith('googleapis.com')) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })));
  }
});
