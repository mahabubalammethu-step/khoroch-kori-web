# Khoroch Kori — Web App (PWA)

Bengali/English everyday expense tracker as an installable web app.
No APK, no server login — entries are saved on the phone with
localStorage, and JSON/CSV backup + restore still works in Settings.

## What's inside

- `index.html` — the whole app (single file, ~5 MB, wallet logo embedded)
- `manifest.webmanifest` — PWA manifest (standalone, teal `#0b6b4f`)
- `sw.js` — service worker: the app works offline after the first visit
- `icons/icon-192.png`, `icons/icon-512.png` — home-screen icons,
  made from the app's own wallet logo on the app teal

## Install (on a phone)

Open the site, tap **⬇ অ্যাপ ডাউনলোড করো · Install App** on the Home
tab (or in Settings → ফোনে ইনস্টল করো). The browser install prompt
appears; after that the app opens standalone from the home-screen
icon — no need to search for the website again. If no prompt appears,
the button shows the manual steps (Android Chrome ⋮ → Add to Home
screen / Install app; iPhone Safari Share → Add to Home Screen).

## Run locally

```sh
cd khoroch-kori-web
python3 -m http.server 8000
# open http://localhost:8000/
```

(Service worker + install prompt need http://localhost or https —
they do not run from `file://`.)

## Deploy on Render (Static Site)

1. Push this folder to a Git repo (GitHub/GitLab).
2. Render → New → Static Site → pick the repo.
3. **Publish directory:** `.` (the project root — this folder)
4. **Build command:** leave empty (no build step).
5. Deploy. The site is served over HTTPS, so the PWA install
   prompt and offline service worker work.

## What's new (v2 — 2026-11-28)

- **কাস্টম বাজেট · Custom Budget** (Home tab): set any amount + period
  (rest of month / N days / date range). Shows days left, money left,
  spent so far and per-day allowance.
- **টাকা কয়দিন চলবে?** (Home tab): enter money in hand + daily spend
  (auto-filled from the last 7 days). Shows how many days it lasts,
  the run-out date, and per-day allowance to last until a chosen date.
- **Google লগইন (Firebase)** — optional (v2.1 থেকে: লগইন গেট নেই,
  হেডারে ছোট লগইন বাটন; Guest হিসেবেই অ্যাপ খোলে)। Signed-in
  users see their photo/name/email in Settings and sync entries to
  Firestore (`users/{uid}`); Guest mode keeps working fully offline
  with localStorage. See `firebase-config.js` (placeholders — fill
  in your own config) and `FIREBASE_SETUP_BN.md` (Bangla setup
  steps).
- Service worker cache bumped to `khoroch-kori-v2` so installed
  phones pick up the update.

## What's new (v3 — 2026-11-30, full rebuild)

- **লগইন/রেজিস্টার স্ক্রিন** — Email + password (নাম + ইমেইল +
  পাসওয়ার্ড, কমপক্ষে ৬ অক্ষর), Google বাটন, পাসওয়ার্ড দেখাও/
  লুকাও, পাসওয়ার্ড ভুলে গেলে রিসেট লিংক। Firebase সেটআপ না
  থাকলে স্ক্রিনে setup notice + Guest বাটন দেখায়, অ্যাপ ক্র্যাশ
  করে না; সেটআপ হয়ে গেলে লগইন ছাড়া ভেতরে ঢোকা যায় না।
  (v2.1-এর no-gate স্টাইল বদলে গেছে — মালিকের অনুমোদিত rebuild
  spec অনুযায়ী protected routes।)
- **Firestore backend (per-user)** — হিসাব এখন `users/{uid}`
  ডকুমেন্টে সেভ হয়; ফোনের লোকাল ক্যাশ এখন প্রতি ইউজারের আলাদা
  (`khoroch-kori-v1:{uid}`), লগআউট/অ্যাকাউন্ট বদলে মুছে যায়।
  অফলাইনে লোকাল ক্যাশ থেকে চলে, অনলাইনে হলে cloud-first লোড
  আর সেভের ~৮০০ মিলিসেকেন্ড পরে cloud-এ পুশ হয়। প্রথম লগইনে
  পুরোনো Guest হিসাব (id মিলিয়ে) অ্যাকাউন্টে merge হয়।
- **Profile / Account** (Settings) — ছবি, নাম, ইমেইল দেখায়;
  নাম ও প্রোফাইল ছবির URL বদলানো যায়, পাসওয়ার্ড বদলানো যায়
  (Google-only অ্যাকাউন্টে পাসওয়ার্ড বদল হয় না), লগআউট করলে
  আগের ইউজারের ডেটা আর দেখায় না, অন্য অ্যাকাউন্টে লগইন করা যায়।
- **History ট্যাব (নতুন)** — খরচ খোঁজা (নোট/ক্যাটাগরি), ক্যাটাগরি
  ফিল্টার, তারিখের range ফিল্টার, পুরো হিস্টরি লিস্ট। মুছতে
  গেলে আগে confirm চায়।
- **Reports ট্যাব (নতুন)** — মাসিক রিপোর্ট, বার্ষিক রিপোর্ট,
  ১২ মাসের বার চার্ট, মাস-টু-মাস তুলনা, যেকোনো তারিখের range
  রিপোর্ট। ড্যাশবোর্ডে এখন আজ / এই সপ্তাহ / এই মাস / **এই বছর** /
  **মোট** — পাঁচটা হিসাবই দেখায়।
- **নতুন ক্যাটাগরি** — বিনোদন (Entertainment), ব্যক্তিগত
  (Personal) যোগ হয়েছে (মোট ৯টা)।
- **Desktop layout** — বড় স্ক্রিনে কনটেন্ট মাঝখানে চওড়া হয়
  (১০২০px), Home আর Reports দুই কলামে দেখায়; মোবাইলে আগের
  মতোই।
- Manifest `short_name` এখন **"Khoroch"**; service worker cache
  `khoroch-kori-v4`।
