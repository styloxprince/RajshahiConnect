/* Dedicated background Web Push service worker (registered under /firebase-cloud-messaging-push-scope) */
/* Zero external CDN dependencies so push alerts work reliably without conflicting with /sw.js */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function sanitizeRelativeUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '/connect';
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed, self.location.origin);
    if (parsed.origin === self.location.origin) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    // Fallback below
  }
  return '/connect';
}

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json() || {};
  } catch {
    return;
  }

  const notif = payload.notification || {};
  const data = payload.data || {};
  const title = notif.title || data.title || 'RajshahiConnect';
  const body = notif.body || data.body || 'নতুন একটি নোটিফিকেশন এসেছে।';
  const tag = notif.tag || data.tag || 'rc-connect-push';
  const targetUrl = sanitizeRelativeUrl(
    data.url || (payload.fcmOptions && payload.fcmOptions.link) || '/connect',
  );

  // If browser/FCM automatically displayed a notification object, do not duplicate it here.
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      icon: notif.icon || '/pwa-192x192.png',
      badge: notif.badge || '/pwa-192x192.png',
      data: { url: targetUrl },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawUrl = event.notification && event.notification.data && event.notification.data.url;
  const targetUrl = sanitizeRelativeUrl(rawUrl);

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          if (client.url.startsWith(self.location.origin) && 'navigate' in client) {
            return client.navigate(targetUrl).then((navigated) => (navigated || client).focus());
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});
