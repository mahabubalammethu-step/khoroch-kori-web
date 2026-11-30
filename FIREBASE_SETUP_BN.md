# Khoroch Kori — Firebase সেটআপ (Google লগইন চালু করতে)

Google দিয়ে লগইন চালু করতে একবার এই সেটআপটা করতে হবে। পুরোটাই
ফ্রি (Firebase Spark plan)। সময় লাগবে ~১০ মিনিট।

## ১. Firebase প্রজেক্ট বানাও

1. ফোন/PC থেকে যাও: https://console.firebase.google.com
2. তোমার Gmail (যেটা দিয়ে GitHub/Render আছে) দিয়ে লগইন করো।
3. **Add project** / **Create a project** চাপ দাও।
4. প্রজেক্টের নাম দাও: `khoroch-kori` (যেকোনো নাম চলবে)।
5. Google Analytics চাইলে ON রাখো, না চাইলেও চলবে → **Create project**।

## ২. Google + Email/Password সাইন-ইন চালু করো

1. বাম মেনু থেকে **Build → Authentication** খোলো।
2. **Get started** চাপ দাও (প্রথমবার)।
3. **Sign-in method** ট্যাবে যাও।
4. **Google** লাইনে চাপ দাও → **Enable** ON করো।
5. Support email এ তোমার Gmail বাছো → **Save**।
6. একই ট্যাবে **Email/Password** লাইনে চাপ দাও → **Enable** ON করো
   → **Save**। (এটা না করলে ইমেইল+পাসওয়ার্ড দিয়ে রেজিস্টার/
   লগইন কাজ করবে না — Google লগইন আলাদাভাবে চলবে।)

## ৩. Firestore ডেটাবেস বানাও (হিসাব সেভ থাকবে এখানে)

1. বাম মেনু থেকে **Build → Firestore Database** খোলো।
2. **Create database** চাপ দাও।
3. Location: `asia-south1 (Mumbai)` বা `asia-southeast1` বাছো → **Next**।
4. **Start in production mode** বাছো → **Create**।
5. **Rules** ট্যাবে গিয়ে নিচের rule টা বসিয়ে **Publish** করো
   (প্রত্যেকে শুধু নিজের হিসাব দেখতে/বদলাতে পারবে):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId;
    }
  }
}
```

## ৪. Web app এর config নাও

1. বাম উপরে ⚙️ **Project settings** খোলো।
2. নিচে **Your apps** → `</>` (Web) আইকনে চাপ দাও।
3. App nickname: `khoroch-kori-web` → **Register app**।
4. **Firebase hosting সেটআপ দরকার নেই** — শুধু নিচের মতো একটা
   config দেখাবে, ওটা কপি করো:

```js
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "khoroch-kori.firebaseapp.com",
  projectId: "khoroch-kori",
  storageBucket: "khoroch-kori.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef..."
};
```

## ৫. `firebase-config.js` এ বসাও

1. GitHub repo `mahabubalammethu-step/khoroch-kori-web` এ
   `firebase-config.js` ফাইলটা খোলো (Edit ✏️)।
2. `PASTE_YOUR_API_KEY_HERE` জায়গায় তোমার `apiKey`,
   `PASTE_YOUR_PROJECT_ID_HERE` জায়গায় তোমার `projectId`,
   এভাবে সবগুলো value বসাও।
3. **Commit changes** দাও। ১–২ মিনিটে সাইট আপডেট হবে।

## ৬. Authorized domain যোগ করো (না করলে Google লগইন আটকাবে)

1. Firebase Console → **Authentication → Settings** ট্যাব।
2. **Authorized domains** এ **Add domain** চাপ দাও।
3. লেখো: `mahabubalammethu-step.github.io` → **Add**।

## চেক করো

সাইট খুলে লগইন স্ক্রিন আসবে — **Google দিয়ে ঢুকো** বা
**ইমেইল + পাসওয়ার্ড** দিয়ে রেজিস্টার করো (নাম + ইমেইল +
পাসওয়ার্ড, কমপক্ষে ৬ অক্ষর)। ঢুকে গেলে উপরে তোমার ছবি+নাম
দেখাবে। একটা খরচ যোগ করে অন্য ফোন/PC থেকে লগইন করে দেখো —
একই হিসাব দেখাবে।

**সেটআপ না করা পর্যন্ত কী হবে?** লগইন স্ক্রিনে একটা Bangla
message দেখাবে ("Firebase সেটআপ বাকি আছে") আর **Guest হিসেবে
চালিয়ে যাও** বাটন থাকবে — Guest হিসেবে অ্যাপ পুরোপুরি চলবে,
হিসাব ফোনেই সেভ থাকবে। সেটআপ হয়ে গেলে Guest বাটন থাকবে না,
লগইন করতেই হবে।
