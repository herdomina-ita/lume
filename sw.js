// Il Lume di Pietrafonda: funziona anche offline
const C = 'lume-v15';
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable.png"];
const IMG = ["/tavolo/classi5/Barbaro.jpg", "/tavolo/classi5/Bardo.jpg", "/tavolo/classi5/Chierico.jpg", "/tavolo/classi5/Druido.jpg", "/tavolo/classi5/Guerriero.jpg", "/tavolo/classi5/Ladro.jpg", "/tavolo/classi5/Mago.jpg", "/tavolo/classi5/Monaco.jpg", "/tavolo/classi5/Paladino.jpg", "/tavolo/classi5/Ranger.jpg", "/tavolo/classi5/Stregone.jpg", "/tavolo/classi5/Warlock.jpg", "/tavolo/classi5/Copertina.jpg", "/tavolo/mimg/bandit.webp", "/tavolo/mimg/scout.webp", "/tavolo/mimg/bandit-captain.webp", "/tavolo/mimg/boar.webp", "/tavolo/mimg/animated-armor.webp", "/tavolo/mimg/swarm-of-rats.webp", "/tavolo/mimg/cultist.webp", "/tavolo/mimg/cultist-fanatic.webp", "/tavolo/mimg/death-dog.webp", "/tavolo/mimg/will-o-wisp.webp", "/tavolo/mimg/ghost.webp"];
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
  // mai la connessione di Firebase (deve restare in tempo reale)
  if (u.host.includes('firestore') || u.host.includes('identitytoolkit') || u.host.includes('securetoken')) return;
  if (u.origin === location.origin || u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com' || u.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })));
  }
});
