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
  apiKey: "PASTE_YOUR_API_KEY_HERE",
  authDomain: "PASTE_YOUR_PROJECT_ID_HERE.firebaseapp.com",
  projectId: "PASTE_YOUR_PROJECT_ID_HERE",
  storageBucket: "PASTE_YOUR_PROJECT_ID_HERE.appspot.com",
  messagingSenderId: "PASTE_YOUR_MESSAGING_SENDER_ID_HERE",
  appId: "PASTE_YOUR_APP_ID_HERE"
};

/* Config ashol na placeholder — eta app nije check kore. */
window.FIREBASE_CONFIGURED =
  typeof window.FIREBASE_CONFIG === "object" &&
  window.FIREBASE_CONFIG !== null &&
  String(window.FIREBASE_CONFIG.apiKey || "").indexOf("PASTE_YOUR") !== 0;
