# Rafik Shorts — Android social video app

## যুক্ত ফিচার
- Firebase Email/Password registration ও login
- Firestore থেকে live video feed
- Expo Video দিয়ে ভিডিও playback
- Cloudinary unsigned upload adapter (Cloudinary config না দিলে upload বন্ধ থাকবে)
- Firestore likes, comments ও follows
- Email দিয়ে অ্যাকাউন্ট খুঁজে direct message conversation
- Search, profile এবং logout

## Firebase সেটআপ
1. Firebase Authentication-এ Email/Password চালু রাখুন।
2. Firestore Database তৈরি করুন।
3. এই repository-র `firestore.rules` সম্পূর্ণ কপি করে Firebase Console → Firestore Database → Rules-এ Publish করুন।
4. পুরোনো rules রেখে দিলে feed/social/chat-এর permission denied হবে।
5. Firebase client config `firebase.ts`-এ আছে। Service-account/private key কখনো অ্যাপে রাখবেন না।

## ভিডিও স্টোরেজ সেটআপ (প্রয়োজনীয়)
Firebase Storage-এর পরিবর্তে এই পরীক্ষামূলক সংস্করণে Cloudinary unsigned video upload ব্যবহার করা হয়েছে।
1. Cloudinary-তে free account খুলুন।
2. Settings → Upload → Upload presets থেকে একটি **Unsigned** preset তৈরি করুন।
3. Cloudinary dashboard থেকে Cloud name নিন।
4. `cloudinary.ts`-এ `CLOUDINARY_CLOUD_NAME` এবং `CLOUDINARY_UPLOAD_PRESET` বসান।
5. GitHub-এ commit করুন, তারপর নতুন APK build হবে।

Cloudinary unsigned preset-এ upload size/format সীমা সেট করুন। Public client app-এ API secret বসাবেন না। Free quota সীমিত; এটি unlimited video hosting নয়।

## ব্যবহার
- Upload: Gallery থেকে ভিডিও নির্বাচন, caption লিখে Publish।
- Feed: নতুন ভিডিও live feed-এ আসবে।
- Like: প্রতিটি ভিডিওর নিজস্ব user like document।
- Comment: ভিডিওর comment panel।
- Follow: ভিডিওর creator follow/unfollow।
- Inbox: অপর ব্যবহারকারীর Rafik Shorts account email দিয়ে chat খুলুন।

## গুরুত্বপূর্ণ সীমাবদ্ধতা
এটি এখনো test build। এই সংস্করণে report/block/moderation dashboard, push notification, video transcoding/CDN optimization, rate limiting, email verification/password reset, account deletion, privacy/terms screens এবং production abuse controls সম্পূর্ণ নয়। Public launch-এর আগে এগুলো প্রয়োজন। Cash rewards, cash-out, betting বা cashable coins এই build-এ নেই।

## Build
GitHub Actions → Build Rafik Shorts APK workflow → successful run → Artifacts থেকে `rafik-shorts-debug-apk` download করুন।
