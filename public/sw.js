/* Selorg customer web push. Served from /sw.js (site origin). */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }
  const title = typeof payload.title === "string" && payload.title.trim() ? payload.title : "Selorg";
  const body = typeof payload.body === "string" ? payload.body : "";
  const data = payload.data && typeof payload.data === "object" ? payload.data : {};
  const orderId = typeof data.orderId === "string" ? data.orderId : "";
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: typeof payload.icon === "string" ? payload.icon : "/icons/icon-192.png",
      badge: typeof payload.badge === "string" ? payload.badge : "/icons/badge-72.png",
      data,
      tag: orderId ? `order-${orderId}` : "selorg",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const orderId = typeof data.orderId === "string" ? data.orderId : "";
  const path = /^[a-zA-Z0-9_-]{6,80}$/.test(orderId) ? `/orders/${orderId}` : "/account/notifications";
  const target = new URL(path, self.location.origin).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if (!client.url.startsWith(self.location.origin)) continue;
        if (typeof client.navigate === "function") {
          try {
            await client.navigate(target);
          } catch {
            /* focus the existing tab even if navigation is blocked */
          }
        }
        return client.focus();
      }
      await self.clients.openWindow(target);
    })(),
  );
});
