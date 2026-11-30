/* Khoroch Kori — Firebase config.
   ---------------------------------------------------------------
   HOW TO FILL THIS IN (Bangla steps: FIREBASE_SETUP_BN.md):
   1. Firebase Console (console.firebase.google.com) e free project banao.
   2. Authentication > Sign-in method > Google ON koro.
   3. Firestore Database create koro (production mode, test rules diye shuru).
   4. Project settings > "Your apps" > Web app (</>) add kore config copy koro.
   5. Niche "PASTE_YOUR_..._HERE" jaigagulo te tomar ashol value boshao.
   6. Authentication > Settings > Authorized domains e
      mahabubalammethu-step.github.io add koro.
   UNTIL THEN: config placeholder thakle Google login button e chap
   dile app ekta Bangla message dekhabe, ar Guest mode puropuri cholbe.
   --------------------------------------------------------------- */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyDFOBA95LpCPjyBo4e3G5O7P2Im0E47DlA",
  authDomain: "khoroch-kori.firebaseapp.com",
  projectId: "khoroch-kori",
  storageBucket: "khoroch-kori.firebasestorage.app",
  messagingSenderId: "966284022895",
  appId: "1:966284022895:web:01195e2a7f506f3049e99a"
};

/* Config ashol na placeholder — eta app nije check kore. */
window.FIREBASE_CONFIGURED =
  typeof window.FIREBASE_CONFIG === "object" &&
  window.FIREBASE_CONFIG !== null &&
  String(window.FIREBASE_CONFIG.apiKey || "").indexOf("PASTE_YOUR") !== 0;
