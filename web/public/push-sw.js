/* Notificaciones push (Firebase Cloud Messaging) para la web instalada.
   Lo carga el service worker de la web (importScripts en vite.config.js). */

self.addEventListener('push', (event) => {
  let payload;
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { notification: { body: event.data ? event.data.text() : '' } };
  }
  const notification = payload.notification || {};
  const data = payload.data || {};
  const title = notification.title || 'Roadsafe';
  const options = {
    body: notification.body || '',
    icon: 'pwa-192x192.png',
    badge: 'pwa-64x64.png',
    tag: data.eventId ? `event-${data.eventId}` : undefined,
    data: { eventId: data.eventId },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const eventId = event.notification.data && event.notification.data.eventId;
  const url = new URL(eventId ? `event/${eventId}` : './', self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const client = list.find((it) => it.url.startsWith(self.registration.scope));
      if (client) {
        return client
          .focus()
          .then((focused) => (focused && 'navigate' in focused ? focused.navigate(url) : focused));
      }
      return self.clients.openWindow(url);
    }),
  );
});
