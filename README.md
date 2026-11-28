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

Open the site, tap **Install App** on the Home tab (or in Settings). The browser install prompt appears; after that the app opens standalone from the home-screen icon — no need to search for the website again. If no prompt appears, the button shows the manual steps (Android Chrome: Add to Home screen / Install app; iPhone Safari Share: Add to Home Screen).

## Run locally

```sh
cd khoroch-kori-web
python3 -m http.server 8000
# open http://localhost:8000/
```

(Service worker + install prompt need http://localhost or https — they do not run from `file://`.)

## Deploy on Render (Static Site)

1. Push this folder to a Git repo (GitHub/GitLab).
2. Render → New → Static Site → pick the repo.
3. **Publish directory:** `.` (the project root — this folder)
4. **Build command:** leave empty (no build step).
5. Deploy. The site is served over HTTPS, so the PWA install prompt and offline service worker work.
