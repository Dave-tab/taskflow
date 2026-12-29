import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  initializeAuth,
  inMemoryPersistence,
  type Auth,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCAe3NreZRRBuc8tXBlxajFAeBTnT8veBI',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'taskflow-aece5.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'taskflow-aece5',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'taskflow-aece5.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '713110832000',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:713110832000:web:9903364d38694b530d7765',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-K99MRYDZZ1',
};

const databaseId = import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID;
const resolvedDatabaseId =
  databaseId && databaseId !== '(default)' ? databaseId : undefined;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  const settings = { experimentalAutoDetectLongPolling: true };
  try {
    return resolvedDatabaseId
      ? initializeFirestore(app, settings, resolvedDatabaseId)
      : initializeFirestore(app, settings);
  } catch {
    return resolvedDatabaseId ? getFirestore(app, resolvedDatabaseId) : getFirestore(app);
  }
}

function createAuthInstance(): Auth {
  try {
    return initializeAuth(app, {
      persistence: [
        browserLocalPersistence,
        browserSessionPersistence,
        inMemoryPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(app);
  }
}

export const db = createFirestoreInstance();
export const auth = createAuthInstance();
