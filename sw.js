/* Khoroch Kori service worker — v9.
   index.html is NETWORK-FIRST (with cache fallback): a new version must
   reach the phone instead of a stale cached copy. The rest of the app
   shell stays cache-first; Google Fonts stay network-first.
   Also handles: SKIP_WAITING messages (update banner), notification
   clicks, and the daily reminder via Periodic Sync (best effort, local
   only — the browser decides when a sync runs, so it may fire late or
   not at all while the phone/browser is off). */
var CACHE = "khoroch-kori-v9";
var CORE = ["./", "index.html", "manifest.webmanifest",
            "icons/icon-192.png", "icons/icon-512.png", "firebase-config.js"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) { if ("focus" in list[i]) return list[i].focus(); }
      if (clients.openWindow) return clients.openWindow("./");
    })
  );
});

/* Daily reminder (Periodic Sync, best effort): the page mirrors the
   reminder settings + today's total into IndexedDB ("kk-notif"). When a
   sync fires after the scheduled time and no reminder went out today,
   show the notification. Sync timing is decided by the browser. */
function kkLocalDate(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
self.addEventListener("periodicsync", function (e) {
  if (e.tag !== "khoroch-daily") return;
  e.waitUntil(new Promise(function (resolve) {
    var open;
    try { open = indexedDB.open("kk-notif", 1); } catch (err) { resolve(); return; }
    open.onerror = function () { resolve(); };
    open.onsuccess = function () {
      var db = open.result, tx;
      try { tx = db.transaction("kv", "readonly"); } catch (err) { resolve(); return; }
      var get = tx.objectStore("kv").get("cfg");
      get.onerror = function () { resolve(); };
      get.onsuccess = function () {
        var c = get.result;
        if (!c || !c.enabled) { resolve(); return; }
        /* Smart reminder: if an expense was already added today, never remind. */
        if (c.hasExpense) { resolve(); return; }
        var now = new Date();
        var today = kkLocalDate(now);
        function due(tstr) {
          var parts = String(tstr || "21:00").split(":");
          var s = new Date(now.getFullYear(), now.getMonth(), now.getDate(), +parts[0] || 21, +parts[1] || 0, 0, 0);
          return now.getTime() >= s.getTime();
        }
        var which = null;
        if (c.lastFired !== today && due(c.time)) which = "first";
        else if (c.secondEnabled && c.lastFired2 !== today && due(c.secondTime || "22:00")) which = "second";
        if (!which) { resolve(); return; }
        var body = "তুমি আজকের টাকাটা অ্যাড করো নাই, দ্রুত করে নাও।";
        self.registration.showNotification("Khoroch kori", { body: body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: which === "first" ? "khoroch-daily" : "khoroch-daily-2" }).then(function () {
          try {
            var tx2 = db.transaction("kv", "readwrite");
            tx2.objectStore("kv").put({
              time: c.time, enabled: c.enabled,
              secondTime: c.secondTime, secondEnabled: c.secondEnabled,
              todayTotal: c.todayTotal, hasExpense: c.hasExpense, date: c.date,
              lastFired: which === "first" ? today : (c.lastFired || ""),
              lastFired2: which === "second" ? today : (c.lastFired2 || "")
            }, "cfg");
          } catch (err2) {}
          resolve();
        }).catch(function () { resolve(); });
      };
    };
  }));
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) {
    // Cross-origin (Google Fonts): network first, cached copy when offline.
    e.respondWith(
      fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      }).catch(function () { return caches.match(e.request); })
    );
    return;
  }
  var isPage = e.request.mode === "navigate" || url.pathname === "/" || url.pathname.endsWith("/index.html");
  if (isPage) {
    // The app page itself: network first so updates actually reach the
    // phone; fall back to the cached copy when offline.
    e.respondWith(
      fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      }).catch(function () { return caches.match(e.request).then(function (hit) { return hit || caches.match("index.html"); }); })
    );
    return;
  }
  // App shell assets: serve from cache, refresh in the background.
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      if (hit) return hit;
      return fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      }).catch(function () { return caches.match("index.html"); });
    })
  );
});
