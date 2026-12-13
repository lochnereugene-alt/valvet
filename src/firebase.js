import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  // Firebase web-app settings are public client configuration, not private keys.
  // Netlify environment variables may override these values in future deployments.
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDTnvlWEGc8TAelfblQ2HxgKf__qsdJtIs",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "valvet-7efe4.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "valvet-7efe4",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "valvet-7efe4.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "432130836070",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:432130836070:web:c86e14bb382415135a4fa7"
};

const requiredConfig = ["apiKey", "authDomain", "projectId", "appId"];
const isConfigured = requiredConfig.every((key) =>
  typeof firebaseConfig[key] === "string" && firebaseConfig[key].trim().length > 0
);

let app = null;
let auth = null;
let db = null;

if (isConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} else {
  console.info("Valvet Firebase is not configured yet. Add VITE_FIREBASE_* values in Netlify.");
}

export { app, auth, db, isConfigured };
