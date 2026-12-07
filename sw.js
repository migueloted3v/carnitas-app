/* Carnitas App — service worker mínimo (v2.8).
   Solo sirve para mostrar el aviso de "prepara el pedido" como notificación
   del sistema. No guarda nada en caché: la app siempre se carga fresca. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow('./index.html');
  }));
});
