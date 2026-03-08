import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase
// Default config to prevent Next.js build errors when env vars are missing
const defaultConfig = {
  apiKey: "dummy-api-key-for-build",
  authDomain: "dummy-auth-domain.firebaseapp.com",
  projectId: "dummy-project-id",
  storageBucket: "dummy-project-id.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:1234567890",
};

const app = !getApps().length ? initializeApp(
  firebaseConfig.apiKey ? firebaseConfig : defaultConfig
) : getApp();

// Initialize Auth
export const auth = getAuth(app);

// Initialize Realtime Database
let database: ReturnType<typeof getDatabase> | undefined;
try {
  database = getDatabase(app);
} catch (error) {
  console.warn('Firebase database failed to initialize. Check environment variables.', error);
}

// Initialize Firestore
let firestore: ReturnType<typeof getFirestore> | undefined;
try {
  firestore = getFirestore(app);
} catch (error) {
  console.warn('Firebase Firestore failed to initialize. Check environment variables.', error);
}

export { app, database, firestore };
