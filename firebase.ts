import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp, getApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { Auth, getAuth, initializeAuth } from "firebase/auth";
// Firebase 12 exposes this at runtime through its React Native entry point,
// but its shared TypeScript declarations currently omit the export.
// @ts-expect-error React Native-specific Firebase Auth export
import { getReactNativePersistence } from "firebase/auth";

// Public client configuration from the Firebase Android app registration.
// Access to user data is controlled by Firestore Security Rules and Firebase Auth.
const firebaseConfig = {
  apiKey: "AIzaSyCkiVnoNHpD1h2NktScCxtpx_gwrL4YTXw",
  projectId: "rafik-shorts",
  storageBucket: "rafik-shorts.firebasestorage.app",
  messagingSenderId: "518994586377",
  appId: "1:518994586377:android:0f547dec7564304d5f01d8"
};

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let authInstance: Auth;
try {
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch {
  authInstance = getAuth(app);
}

export const auth = authInstance;
export const db = getFirestore(app);
