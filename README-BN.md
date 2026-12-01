# Rafik Shorts — Android Starter

এটি Rafik Shorts-এর প্রথম Expo/React Native starter UI। এটি সম্পূর্ণ সামাজিক ভিডিও অ্যাপ নয়।

## এখন যা আছে
- Dark + electric blue UI
- Home, Explore, Upload, Inbox ও Profile tab
- বাংলা/English toggle
- Demo video cards এবং local like toggle
- ফোনের Gallery থেকে ভিডিও বাছাই

## এখনো যা তৈরি হয়নি
- Firebase Authentication ও user profile database
- ভিডিও সার্ভারে upload, transcoding, streaming ও CDN
- বাস্তব likes/comments/follows এবং search
- রিপোর্ট, ব্লক, moderation ও admin dashboard
- Push notification, messaging, calls ও live streaming
- Coins, gifts, creator payouts বা withdrawals
- Android release APK signing এবং Play Store publishing

## চালানোর জন্য
Node.js LTS এবং Android/Expo development environment প্রয়োজন।

```bash
npm install
npx expo start
```

Expo Go দিয়ে development preview পরীক্ষা করা যায়। Android APK build-এর জন্য EAS Build account/configuration এবং signing setup প্রয়োজন হতে পারে।

## Firebase
Firebase project তৈরি করে Authentication, Firestore ও Storage configure করার পর `firebase.example.ts` কপি করে `firebase.ts` বানাতে হবে এবং প্রকৃত config বসাতে হবে। কোনো service-account private key বা server secret GitHub-এ commit করবেন না।

## নিরাপত্তা ও নীতিমালা
- UGC প্রকাশের আগে report/block/moderation এবং Terms/Privacy দরকার।
- Rewarded ad-এর বিনিময়ে cash, crypto, gift card বা transferable reward দেবেন না।
- Cash-out, paid coins বা betting/casino mechanics আইনগত ও payment-provider approval ছাড়া চালু করবেন না।
- বাস্তব production-এ ভিডিও storage, processing ও bandwidth-এর খরচ হবে।
