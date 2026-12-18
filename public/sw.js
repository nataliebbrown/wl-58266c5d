// Wholelicity's service worker.
//
// It makes the app installable, and it will deliver rhythm reminders once push is set up
// (docs/push-reminders-plan.md). It deliberately caches nothing: every page and file comes
// fresh from the network, so a new release is never hidden behind an old copy.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

// A tapped notification opens the app (or brings an open window forward) on Home
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url ?? '/dashboard', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const open = list.find(c => c.url.startsWith(self.location.origin));
      if (open) return open.focus().then(c => c?.navigate?.(url));
      return self.clients.openWindow(url);
    })
  );
});
