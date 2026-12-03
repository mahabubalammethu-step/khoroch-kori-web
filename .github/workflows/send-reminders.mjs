// Bela reminder push — Khoroch Kori (v3.9.8).
// Runs from GitHub Actions at 09:00, 14:00 and 21:00 Asia/Dhaka
// (03:00, 08:00, 15:00 UTC).
//
// What it reads: each user's FCM tokens, their reminder setting
// (notif.enabled) + language (lang), and whether any entry falls in the
// CURRENT bela's window (entry time from txn.ts, or txn.id when it is a
// plausible creation timestamp). Nothing else is read, copied, logged
// or exported — no names, emails, amounts, notes or past expenses
// leave Firestore.
// What it writes: an FCM push (title + the current bela's line) to users
// who have a token, have reminders enabled, and did NOT add an entry in
// the current bela, plus deletion of dead FCM tokens
// (registration-token-not-registered) so future runs stay clean.
//
// Bela windows (Dhaka time): morning 05:00-11:59, afternoon 12:00-17:59,
// night 18:00-23:59. Between 00:00 and 04:59 there is no bela — the job
// exits without sending.
//
// Needs: FIREBASE_SERVICE_ACCOUNT env var = the Firebase service-account
// JSON (GitHub secret). Exits non-zero if the secret is missing/invalid.
// NOTE: the secret is still missing (2026-12-03) — until the owner pastes
// it into the repo secrets, this job cannot run.
import admin from 'firebase-admin';

const APP_URL = 'https://mahabubalammethu-step.github.io/khoroch-kori-web/';
const ICON = APP_URL + 'icons/icon-192.png';

// One line per bela, [Bengali, English] — same lines as the app page
// (belaNotif1/2/3) and the service worker (KK_BELA_MSGS).
const BELA_MSGS = {
  1: ['সকালের খরচটা লিখে নাও ✍️', "Time to write down this morning's spending ✍️"],
  2: ['দুপুরের খরচটা লিখে নাও ✍️', "Time to write down this afternoon's spending ✍️"],
  3: ['রাতের খরচটা লিখে নাও ✍️', "Time to write down tonight's spending ✍️"],
};

function dhakaParts() {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const parts = fmt.formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return { y: +get('year'), m: +get('month'), d: +get('day'), h: +get('hour') };
}

function todayDhaka() {
  const { y, m, d } = dhakaParts();
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function belaOfHour(h) {
  if (h >= 5 && h < 12) return 1;
  if (h >= 12 && h < 18) return 2;
  if (h >= 18) return 3;
  return 0;
}

// The runner's local clock is UTC, so a txn timestamp's Dhaka hour must
// be computed with Intl, not getHours().
const dhakaHourFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Dhaka', hour: '2-digit', hourCycle: 'h23',
});
function dhakaHour(ts) {
  return +dhakaHourFmt.format(new Date(ts));
}

function entryTs(t) {
  if (t && typeof t.ts === 'number' && t.ts > 0) return t.ts;
  if (t && typeof t.id === 'number' && t.id > 1e12 && t.id < 9e15) return t.id;
  return null;
}

function hasBelaEntry(txns, today, bela) {
  return txns.some((t) => {
    if (!t || t.date !== today) return false;
    const ts = entryTs(t);
    if (!ts) return false;
    return belaOfHour(dhakaHour(ts)) === bela;
  });
}

async function main() {
  let sa = null;
  try { sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || 'null'); } catch (e) { sa = null; }
  if (!sa || !sa.project_id || !sa.private_key || !sa.client_email) {
    console.error('FIREBASE_SERVICE_ACCOUNT secret is missing or invalid — set it in the repo secrets.');
    process.exit(1);
  }
  admin.initializeApp({ credential: admin.credential.cert(sa) });
  const db = admin.firestore();

  const today = todayDhaka();
  const { h } = dhakaParts();
  const bela = belaOfHour(h);
  if (!bela) {
    console.log(JSON.stringify({ today, bela: 0, note: 'no bela at this hour — nothing to send' }));
    return;
  }

  const usersSnap = await db.collection('users').get();
  let checked = 0, withTokens = 0, skippedAlreadyTracked = 0, skippedDisabled = 0, sent = 0, failed = 0, deadTokensRemoved = 0;

  for (const u of usersSnap.docs) {
    checked += 1;
    const data = u.data() || {};
    if (data.notif && data.notif.enabled === false) { skippedDisabled += 1; continue; }
    const tokensSnap = await u.ref.collection('fcmTokens').get();
    const tokens = tokensSnap.docs.map((d) => d.id).filter(Boolean);
    if (!tokens.length) continue;
    withTokens += 1;

    const txns = Array.isArray(data.txns) ? data.txns : [];
    if (hasBelaEntry(txns, today, bela)) { skippedAlreadyTracked += 1; continue; }

    const body = data.lang === 'en' ? BELA_MSGS[bela][1] : BELA_MSGS[bela][0];
    const res = await admin.messaging().sendEachForMulticast({
      tokens,
      notification: { title: 'Khoroch Kori', body },
      webpush: { notification: { title: 'Khoroch Kori', body, icon: ICON, badge: ICON } },
      data: { kind: 'bela-reminder', bela: String(bela) },
    });
    sent += res.successCount;
    failed += res.failureCount;

    const dead = [];
    res.responses.forEach((r, i) => {
      if (!r.success && r.error && (
        r.error.code === 'messaging/registration-token-not-registered' ||
        r.error.code === 'messaging/invalid-registration-token'
      )) dead.push(tokens[i]);
    });
    for (const tok of dead) {
      try { await u.ref.collection('fcmTokens').doc(tok).delete(); deadTokensRemoved += 1; } catch (e) { /* ignore */ }
    }
  }

  console.log(JSON.stringify({ today, bela, checked, withTokens, skippedAlreadyTracked, skippedDisabled, sent, failed, deadTokensRemoved }));
}

main().catch((e) => {
  console.error('reminder job failed:', e && e.message ? e.message : e);
  process.exit(1);
});
