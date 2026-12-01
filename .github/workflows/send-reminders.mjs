// Daily reminder push — Khoroch Kori (v3.7).
// Runs from GitHub Actions every day at 21:00 Asia/Dhaka.
//
// What it reads: each user's FCM tokens + whether any expense has
// TODAY'S date. Nothing else is read, copied, logged or exported — no
// names, emails, amounts, notes or past expenses leave Firestore.
// What it writes: an FCM push (title + one rotating line) to users who
// did NOT add an expense today, plus deletion of dead FCM tokens
// (registration-token-not-registered) so future runs stay clean.
//
// Needs: FIREBASE_SERVICE_ACCOUNT env var = the Firebase service-account
// JSON (GitHub secret). Exits non-zero if the secret is missing/invalid.
import admin from 'firebase-admin';

const APP_URL = 'https://mahabubalammethu-step.github.io/khoroch-kori-web/';
const ICON = APP_URL + 'icons/icon-192.png';

// Same Bengali list as the app page (REMINDER_MSGS_BN) and the service
// worker (KK_PUSH_MSGS). One line per day, by day of year.
const MSGS = [
  'হাজার বার বললাম, তাও আজকের খরচ লিখলে না 🙏',
  'আমি এখানে অপেক্ষা করছি… আজকের টাকাটা লিখে নাও 😢',
  'তোমার টাকার হিসাবটা কে রাখবে, আমি ছাড়া? 💸',
  'আজকেও লিখলে না? কাল ভুলে যাবা কিন্তু! 📝',
  'এক মিনিট! খরচটা লিখে নাও, নাহলে হিসাব হারিয়ে যাবে ✍️',
  'তুমি আজকের টাকাটা অ্যাড করো নাই, দ্রুত করে নাও 😅',
  'হিসাব না লিখলে টাকা কোথায় যায়, জানবা কেমনে? 😄',
];

function dhakaParts() {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const parts = fmt.formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return { y: +get('year'), m: +get('month'), d: +get('day') };
}

function todayDhaka() {
  const { y, m, d } = dhakaParts();
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function dayOfYearDhaka() {
  const { y, m, d } = dhakaParts();
  const start = Date.UTC(y, 0, 0);
  const today = Date.UTC(y, m - 1, d);
  return Math.floor((today - start) / 86400000);
}

async function main() {
  let sa = null;
  try {
    sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || 'null');
  } catch (e) {
    sa = null;
  }
  if (!sa || !sa.project_id || !sa.private_key || !sa.client_email) {
    console.error('FIREBASE_SERVICE_ACCOUNT secret is missing or invalid — set it in the repo secrets.');
    process.exit(1);
  }
  admin.initializeApp({ credential: admin.credential.cert(sa) });
  const db = admin.firestore();

  const today = todayDhaka();
  const body = MSGS[(dayOfYearDhaka() - 1) % MSGS.length];

  const usersSnap = await db.collection('users').get();
  let checked = 0;
  let withTokens = 0;
  let skippedAlreadyTracked = 0;
  let sent = 0;
  let failed = 0;
  let deadTokensRemoved = 0;

  for (const u of usersSnap.docs) {
    checked += 1;
    const tokensSnap = await u.ref.collection('fcmTokens').get();
    const tokens = tokensSnap.docs.map((d) => d.id).filter(Boolean);
    if (!tokens.length) continue;
    withTokens += 1;

    // Today's-date check only: did this user add an EXPENSE dated today?
    const data = u.data() || {};
    const txns = Array.isArray(data.txns) ? data.txns : [];
    const hasToday = txns.some((t) => t && t.type === 'expense' && t.date === today);
    if (hasToday) {
      skippedAlreadyTracked += 1;
      continue;
    }

    const res = await admin.messaging().sendEachForMulticast({
      tokens,
      notification: { title: 'Khoroch Kori', body },
      webpush: { notification: { title: 'Khoroch Kori', body, icon: ICON, badge: ICON } },
      data: { kind: 'daily-reminder' },
    });
    sent += res.successCount;
    failed += res.failureCount;

    // Remove dead tokens so future runs stay clean (token hygiene only —
    // this never touches expense data).
    const dead = [];
    res.responses.forEach((r, i) => {
      if (!r.success && r.error && (
        r.error.code === 'messaging/registration-token-not-registered' ||
        r.error.code === 'messaging/invalid-registration-token'
      )) dead.push(tokens[i]);
    });
    for (const tok of dead) {
      try {
        await u.ref.collection('fcmTokens').doc(tok).delete();
        deadTokensRemoved += 1;
      } catch (e) { /* ignore */ }
    }
  }

  // Counts only — never names, emails, amounts or notes.
  console.log(JSON.stringify({
    today, checked, withTokens, skippedAlreadyTracked, sent, failed, deadTokensRemoved,
  }));
}

main().catch((e) => {
  console.error('reminder job failed:', e && e.message ? e.message : e);
  process.exit(1);
});
