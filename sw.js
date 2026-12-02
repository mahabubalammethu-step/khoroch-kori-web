/* Khoroch Kori service worker — v20.
   index.html is NETWORK-FIRST (with cache fallback): a new version must
   reach the phone instead of a stale cached copy. The rest of the app
   shell stays cache-first; Google Fonts stay network-first.
   Also handles: SKIP_WAITING messages (update banner), notification
   clicks, and the daily reminder via Periodic Sync (best effort, local
   only — the browser decides when a sync runs, so it may fire late or
   not at all while the phone/browser is off). */
var CACHE = "khoroch-kori-v20";
/* Rotating reminder copy (v3.7, Duolingo-style) — same Bengali list as
   the app page (REMINDER_MSGS_BN) and the GitHub Action. One line per
   day, by day of year. */
var KK_PUSH_MSGS = ["হাজার বার বললাম, তাও আজকের খরচ লিখলে না 🙏","আমি এখানে অপেক্ষা করছি… আজকের টাকাটা লিখে নাও 😢","তোমার টাকার হিসাবটা কে রাখবে, আমি ছাড়া? 💸","আজকেও লিখলে না? কাল ভুলে যাবা কিন্তু! 📝","এক মিনিট! খরচটা লিখে নাও, নাহলে হিসাব হারিয়ে যাবে ✍️","তুমি আজকের টাকাটা অ্যাড করো নাই, দ্রুত করে নাও 😅","হিসাব না লিখলে টাকা কোথায় যায়, জানবা কেমনে? 😄"];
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
      var day = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
      var body = n.body || KK_PUSH_MSGS[day % KK_PUSH_MSGS.length];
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
        var day = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
        var body = KK_PUSH_MSGS[day % KK_PUSH_MSGS.length];
        self.registration.showNotification("Khoroch Kori", { body: body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: which === "first" ? "khoroch-daily" : "khoroch-daily-2" }).then(function () {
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
