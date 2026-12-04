/* Khoroch Kori service worker — v26.
   index.html is NETWORK-FIRST (with cache fallback): a new version must
   reach the phone instead of a stale cached copy. The rest of the app
   shell stays cache-first; Google Fonts stay network-first.
   Also handles: SKIP_WAITING messages (update banner), notification
   clicks, and the daily reminder via Periodic Sync (best effort, local
   only — the browser decides when a sync runs, so it may fire late or
   not at all while the phone/browser is off). */
var CACHE = "khoroch-kori-v39";
/* Bela reminder copy (v3.9.8) — one line per bela, [Bengali, English];
   the page mirrors the user's language into IndexedDB ("kk-notif") so
   the service worker can pick the right one. The GitHub Action carries
   the same lines. */
var KK_BELA_MSGS = {
  1: ["সকালের খরচটা লিখে নাও ✍️", "Time to write down this morning's spending ✍️"],
  2: ["দুপুরের খরচটা লিখে নাও ✍️", "Time to write down this afternoon's spending ✍️"],
  3: ["রাতের খরচটা লিখে নাও ✍️", "Time to write down tonight's spending ✍️"]
};
var CORE = ["./", "index.html", "manifest.webmanifest",
            "icons/icon-192.png", "icons/icon-512.png", "icons/logo-transparent.png", "firebase-config.js",
            "icons/cat-food.png", "icons/cat-transport.png", "icons/cat-shopping.png",
            "icons/cat-bills.png", "icons/cat-education.png", "icons/cat-health.png",
            "icons/cat-entertainment.png", "icons/cat-personal.png",
            "icons/cat-others.png", "icons/cat-income.png"];


/* --- Firebase Cloud Messaging (v3.6): background push reminders.
   Only active when a real config is present (firebase-config.js on the
   live site has it) AND the compat scripts load. Any failure here is
   swallowed — the rest of the service worker keeps working. --- */
try {
  self.window = self;
  importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js",
    "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js",
    "firebase-config.js");
  if (self.FIREBASE_CONFIGURED && self.firebase && self.firebase.messaging) {
    self.firebase.initializeApp(self.FIREBASE_CONFIG);
    var kkMessaging = self.firebase.messaging();
    kkMessaging.onBackgroundMessage(function (payload) {
      var n = (payload && payload.notification) || {};
      var d = new Date();
      var body = n.body || kkBelaBody(kkBelaOfHour(d.getHours()) || 3, "bn");
      var title = n.title || "Khoroch Kori";
      var icon = n.icon || "icons/icon-192.png";
      return self.registration.showNotification(title, { body: body, icon: icon, badge: "icons/icon-192.png", tag: "khoroch-push" });
    });
  }
} catch (e) { /* FCM unavailable — in-app + Periodic Sync reminders still work */ }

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

/* Bela reminders (Periodic Sync, best effort): the page mirrors the
   bela times + per-bela done/fired flags for today into IndexedDB
   ("kk-notif"). When a sync fires after a bela's time and that bela
   still has no entry, show that bela's notification. Sync timing is
   decided by the browser. */
function kkLocalDate(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function kkBelaOfHour(hr) { if (hr >= 5 && hr < 12) return 1; if (hr >= 12 && hr < 18) return 2; if (hr >= 18) return 3; return 0; }
function kkBelaBody(b, lang) {
  var pair = KK_BELA_MSGS[b] || KK_BELA_MSGS[3];
  return lang === "en" ? pair[1] : pair[0];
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
        var now = new Date();
        var today = kkLocalDate(now);
        function due(tstr, defH) {
          var parts = String(tstr || "").split(":");
          var hh = parts.length === 2 && /^\d{2}$/.test(parts[0]) ? +parts[0] : defH;
          var mm = parts.length === 2 && /^\d{2}$/.test(parts[1]) ? +parts[1] : 0;
          var s = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
          return now.getTime() >= s.getTime();
        }
        var bela = 0;
        if (!c.done1 && c.fired1 !== today && due(c.bela1, 9)) bela = 1;
        else if (!c.done2 && c.fired2 !== today && due(c.bela2, 14)) bela = 2;
        else if (!c.done3 && c.fired3 !== today && due(c.bela3, 21)) bela = 3;
        if (!bela) { resolve(); return; }
        var body = kkBelaBody(bela, c.lang);
        self.registration.showNotification("Khoroch Kori", { body: body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: "khoroch-bela-" + bela }).then(function () {
          try {
            var tx2 = db.transaction("kv", "readwrite");
            var next = {
              enabled: c.enabled, bela1: c.bela1, bela2: c.bela2, bela3: c.bela3,
              lang: c.lang, todayTotal: c.todayTotal, date: today,
              done1: c.done1, done2: c.done2, done3: c.done3,
              fired1: bela === 1 ? today : (c.fired1 || ""),
              fired2: bela === 2 ? today : (c.fired2 || ""),
              fired3: bela === 3 ? today : (c.fired3 || "")
            };
            tx2.objectStore("kv").put(next, "cfg");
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
  if (url.pathname.endsWith("/apk-version.json") || url.pathname.endsWith(".apk")) {
    // v3.9.13: APK update manifest + APK file — always straight from the
    // network, never cached. A stale manifest would hide a new APK
    // release, and the 5 MB APK must never land in the SW cache.
    e.respondWith(fetch(e.request));
    return;
  }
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
