/* Service Worker — تحميل فوري + عمل الواجهة بدون إنترنت.
   (بيانات Firestore نفسها تُخزَّن محلياً عبر enablePersistence) */
const VERSION = "v2027.4";
const SHELL = `shell-${VERSION}`;
const RUNTIME = `runtime-${VERSION}`;
const FILES = [
  "./", "./index.html", "./manifest.json",
  "./assets/style.css", "./assets/config.js", "./assets/demo.js",
  "./assets/core.js", "./assets/views-main.js", "./assets/views-more.js", "./assets/app.js",
  "./icons/icon-192.png", "./icons/icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.allSettled(FILES.map(f => c.add(f)))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => ![SHELL, RUNTIME].includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // لا نعترض اتصالات قاعدة البيانات والمصادقة أبداً
  if (/firestore\.googleapis|identitytoolkit|securetoken|googleapis\.com\/(v1|v2)|firebaseinstallations/.test(url.href)) return;

  // مكتبات Firebase والخطوط: كاش أولاً (ثابتة بإصدار محدد)
  if (/gstatic\.com|fonts\.googleapis\.com/.test(url.host)) {
    e.respondWith(
      caches.open(RUNTIME).then(async c => {
        const hit = await c.match(req);
        if (hit) return hit;
        try { const res = await fetch(req); if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; }
        catch (err) { return hit || Response.error(); }
      })
    );
    return;
  }

  // ملفات التطبيق: نعرض الكاش فوراً ونحدّثه بالخلفية (Stale-While-Revalidate)
  if (url.origin === location.origin) {
    e.respondWith(
      caches.open(SHELL).then(async c => {
        const hit = await c.match(req, { ignoreSearch: true });
        const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
        return hit || net;
      })
    );
  }
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(list => {
    for (const c of list) if ("focus" in c) return c.focus();
    return self.clients.openWindow("./index.html");
  }));
});
