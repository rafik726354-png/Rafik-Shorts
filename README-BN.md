# Rafik Shorts — Android Starter

## এই কমিটে যুক্ত হয়েছে
- Firebase Authentication: ইমেইল/পাসওয়ার্ডে Sign up ও Login
- AsyncStorage-এ লগইন সেশন ধরে রাখা
- Firestore `users/{uid}`-এ প্রাথমিক প্রোফাইল সংরক্ষণ
- Profile থেকে Logout

## Firebase সেটআপ
1. https://console.firebase.google.com/ খুলে একটি Firebase project তৈরি করুন।
2. Authentication → Sign-in method → Email/Password চালু করুন।
3. Firestore Database তৈরি করুন।
4. Project settings → General → Your apps → Web app থেকে Firebase config কপি করুন।
5. প্রজেক্টের root-এ `.env` ফাইল তৈরি করে `.env.example`-এর মতো মান বসান। `.env` কখনো GitHub-এ commit করবেন না।
6. `firestore.rules` Firebase Console → Firestore → Rules-এ publish করুন।
7. `npm install` চালিয়ে Expo পুনরায় চালু করুন: `npx expo start -c`।

## নিরাপত্তা
- Firebase client config অ্যাপে ব্যবহার করা হয়; Firestore Security Rules ডেটা access নিয়ন্ত্রণ করে।
- Service-account JSON, private key বা server secret কখনো অ্যাপে বা GitHub-এ রাখবেন না।
- Email verification, password reset, abuse protection এবং আরও শক্ত production rules পরের hardening ধাপে প্রয়োজন।

## বর্তমান সীমাবদ্ধতা
ভিডিও ফিড, ভিডিও upload/storage, বাস্তব likes/comments/follows, messaging, calls, moderation dashboard, push notifications এবং APK build এখনো সম্পন্ন নয়। Firebase config না বসানো পর্যন্ত login/register কাজ করবে না।