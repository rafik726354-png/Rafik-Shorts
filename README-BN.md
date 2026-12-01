# Rafik Shorts — Android Starter

## এই কমিটে যুক্ত হয়েছে
- Firebase Authentication: ইমেইল/পাসওয়ার্ডে Sign up ও Login
- AsyncStorage-এ লগইন সেশন ধরে রাখা
- Firestore `users/{uid}`-এ প্রাথমিক প্রোফাইল সংরক্ষণ
- Profile থেকে Logout
- Firebase Android app configuration যুক্ত করা হয়েছে

## Firebase সেটআপ
1. Firebase Console-এ `rafik-shorts` project খুলুন।
2. Authentication → Sign-in method → Email/Password চালু করুন।
3. Firestore Database তৈরি করুন।
4. `firestore.rules` Firebase Console → Firestore → Rules-এ publish করুন।
5. `npm install` চালিয়ে Expo চালু করুন: `npx expo start -c`।

## নিরাপত্তা
- Firebase client API key অ্যাপের configuration-এর অংশ; এটি server secret নয়।
- Firestore Security Rules এবং Firebase Authentication দিয়ে ডেটা access নিয়ন্ত্রণ করুন।
- Service-account JSON, private key বা server secret কখনো অ্যাপে বা GitHub-এ রাখবেন না।
- Email verification, password reset, abuse protection এবং production rules পরের hardening ধাপে প্রয়োজন।

## বর্তমান সীমাবদ্ধতা
ভিডিও ফিড, ভিডিও upload/storage, বাস্তব likes/comments/follows, messaging, calls, moderation dashboard, push notifications এবং APK build এখনো সম্পন্ন নয়। Firebase Console-এ Email/Password sign-in এবং Firestore চালু না করলে login/register কাজ করবে না।
