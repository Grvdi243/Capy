// Service worker de Capy : UNIQUEMENT les notifications (aucun cache, aucun gestionnaire fetch :
// l'app se charge toujours depuis le réseau, comme avant).
// Message envoyé par l'Edge Function `notify` : { title, body, tag, url }.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", e => {
  let msg = {};
  try { msg = e.data ? e.data.json() : {}; } catch { msg = { body: e.data?.text() }; }
  const base = self.registration.scope; // …/Capy/
  e.waitUntil(self.registration.showNotification(msg.title || "Capy", {
    body: msg.body || "",
    tag: msg.tag || "capy",          // même sorte : la nouvelle remplace l'ancienne
    renotify: Boolean(msg.tag),
    icon: base + "icons/carnet-192.png",
    badge: base + "icons/carnet-192.png",
    data: { url: msg.url || base },
  }));
});

// Toucher la notification : revenir sur l'app si elle est ouverte, sinon l'ouvrir
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = e.notification.data?.url || self.registration.scope;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const win = wins.find(w => w.url.startsWith(self.registration.scope));
    if (win) return win.focus();
    return self.clients.openWindow(url);
  })());
});
