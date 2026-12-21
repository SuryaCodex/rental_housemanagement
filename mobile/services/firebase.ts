import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  Persistence,
  connectAuthEmulator,
  getAuth,
  initializeAuth,
} from 'firebase/auth';
import {
  Firestore,
  connectFirestoreEmulator,
  getFirestore,
} from 'firebase/firestore';
import {
  FirebaseStorage,
  connectStorageEmulator,
  getStorage,
} from 'firebase/storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
);

export const usingFirebaseEmulator =
  process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATOR === 'true';

const emulatorHost =
  process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST?.trim() || '127.0.0.1';

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;
let emulatorsConnected = false;

type FirebaseAuthRNModule = {
  getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
};

function createNativeAuth(app: FirebaseApp): Auth {
  if (Platform.OS === 'web') {
    return getAuth(app);
  }

  try {
    // Metro resolves the React Native build of firebase/auth which provides
    // getReactNativePersistence; TypeScript reads web typings, so we guard cleanly.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const rnAuth = require('firebase/auth') as FirebaseAuthRNModule;
    if (typeof rnAuth.getReactNativePersistence === 'function') {
      return initializeAuth(app, {
        persistence: rnAuth.getReactNativePersistence(AsyncStorage),
      });
    }
  } catch (err) {
    // Hot reload can throw auth/already-initialized; reuse existing instance.
    if ((err as { code?: string })?.code === 'auth/already-initialized') {
      return getAuth(app);
    }
  }

  return getAuth(app);
}

function initializeFirebaseServices(): void {
  if (!isFirebaseConfigured) {
    return;
  }

  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }

  if (!authInstance) {
    authInstance = createNativeAuth(appInstance);
  }

  if (!dbInstance) {
    dbInstance = getFirestore(appInstance);
  }

  if (!storageInstance) {
    storageInstance = getStorage(appInstance);
  }

  if (usingFirebaseEmulator && !emulatorsConnected) {
    try {
      connectAuthEmulator(authInstance, `http://${emulatorHost}:9099`, {
        disableWarnings: true,
      });
      connectFirestoreEmulator(dbInstance, emulatorHost, 8080);
      connectStorageEmulator(storageInstance, emulatorHost, 9199);
      emulatorsConnected = true;
    } catch {
      // Ignore if already connected during Fast Refresh
      emulatorsConnected = true;
    }
  }
}

initializeFirebaseServices();

export function getFirebaseAuth(): Auth {
  if (!authInstance) {
    throw new Error(
      'Firebase is not configured yet. Copy mobile/.env.example to mobile/.env and add your Firebase Web App keys.',
    );
  }
  return authInstance;
}

export function getFirebaseDb(): Firestore {
  if (!dbInstance) {
    throw new Error(
      'Firebase Cloud Firestore is not configured yet. Add your Firebase keys to mobile/.env.',
    );
  }
  return dbInstance;
}

export function getFirebaseStorage(): FirebaseStorage {
  if (!storageInstance) {
    throw new Error(
      'Firebase Storage is not configured yet. Add your Firebase keys to mobile/.env.',
    );
  }
  return storageInstance;
}

export const firebaseProjectId = firebaseConfig.projectId || 'Not configured';
