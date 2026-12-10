/* Rasel Top-Up BD offline/PWA worker */
const CACHE_NAME = "rasel-topup-static-v3";
const CORE = ["/", "/index.html", "/admin.html", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png", "/admin-icon-192.png", "/admin-icon-512.png", "/admin-apple-touch-icon.png", "/images/mo.jpg", "/images/lite.jpg", "/images/lv.jpg", "/images/wk.jpg", "/images/lp.jpg", "/images/lk.jpg", "/images/fri.jpg", "/images/cb.jpg", "/images/ff.jpg"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(CORE.map(path => new Request(path, {cache:"reload"}))).catch(() => Promise.all(CORE.map(path => cache.add(path).catch(() => {}))))));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("rasel-topup-") && k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).then(response => {
      if (response && response.ok) { const copy=response.clone(); caches.open(CACHE_NAME).then(c=>c.put(req,copy)); }
      return response;
    }).catch(async () => (await caches.match(req)) || (await caches.match(url.pathname === "/admin.html" ? "/admin.html" : "/index.html")) || new Response("ইন্টারনেট সংযোগ নেই।", {status:503,headers:{"Content-Type":"text/plain;charset=utf-8"}})));
    return;
  }
  if (/[.](?:html|css|js|png|jpg|jpeg|webp|svg|json|woff2?)$/i.test(url.pathname)) {
    event.respondWith(caches.match(req).then(cached => {
      const fresh = fetch(req).then(response => { if (response && response.ok) { const copy=response.clone(); caches.open(CACHE_NAME).then(c=>c.put(req,copy)); } return response; }).catch(() => cached);
      return cached || fresh;
    }));
  }
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/admin.html", self.location.origin).href;
  event.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(list => {
    for (const client of list) if (client.url.startsWith(self.location.origin) && "focus" in client) { client.navigate(target); return client.focus(); }
    return self.clients.openWindow(target);
  }));
});
self.addEventListener("push", event => {
  let data={}; try { data=event.data ? event.data.json() : {}; } catch (_) {}
  event.waitUntil(self.registration.showNotification(data.title || "🔔 নতুন অর্ডার এসেছে", {
    body:data.body || "অ্যাডমিন প্যানেল খুলে দেখুন", icon:"/admin-icon-192.png", badge:"/admin-icon-192.png",
    tag:data.tag || "new-order", renotify:true, requireInteraction:true, silent:false,
    vibrate:[400,150,400,150,400], data:{url:data.url || "/admin.html"}
  }));
});
