// Obavestenja na telefonu vlasnika. Poruka stize prazna, a tekst se cita sa servera (samo ako je vlasnik prijavljen).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil((async () => {
  let v = null; try { const r = await fetch('/api/admin/vest', { credentials: 'same-origin', cache: 'no-store' }); if (r.ok) v = await r.json(); } catch { }
  const nov = v?.naslov && Date.now() - Date.parse(v.vreme) < 864e5; if (navigator.setAppBadge && v) (v.nove ? navigator.setAppBadge(v.nove) : navigator.clearAppBadge()).catch(() => { });
  await self.registration.showNotification(nov ? v.naslov : 'Novo u LuxLight panelu', { body: nov ? v.tekst : 'Otvori panel i pogledaj porudžbine.', icon: '/apple-touch-icon.png', badge: '/admin/znacka.png', tag: nov ? v.url + v.vreme : 'novo', lang: 'sr-Latn', data: { url: nov ? v.url : '/admin#porudzbine' } });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); const u = new URL(e.notification.data?.url || '/admin', location.origin).href; e.waitUntil((async () => { const l = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => new URL(c.url).pathname.startsWith('/admin')); if (l) { await l.focus(); l.postMessage({ idi: new URL(u).hash }); } else await self.clients.openWindow(u); })()); });
