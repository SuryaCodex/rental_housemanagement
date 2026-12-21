import fs from 'fs';
import admin from 'firebase-admin';
import { Auth, getAuth } from 'firebase-admin/auth';
import { Firestore, getFirestore } from 'firebase-admin/firestore';

import { env } from './env';

let adminAuthInstance: Auth | null = null;
let adminDbInstance: Firestore | null = null;
let initializedMode: 'service-account' | 'emulator' | 'adc' | 'unconfigured' =
  'unconfigured';

function parseServiceAccountFromJson(raw: string): admin.ServiceAccount {
  const parsed = JSON.parse(raw) as admin.ServiceAccount & {
    private_key?: string;
  };
  if (typeof parsed.private_key === 'string') {
    parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
  }
  return parsed;
}

function initFirebaseAdmin(): void {
  if (env.USE_FIREBASE_EMULATOR) {
    process.env.FIREBASE_AUTH_EMULATOR_HOST = env.FIREBASE_AUTH_EMULATOR_HOST;
    process.env.FIRESTORE_EMULATOR_HOST = env.FIRESTORE_EMULATOR_HOST;
    process.env.FIREBASE_STORAGE_EMULATOR_HOST = env.FIREBASE_STORAGE_EMULATOR_HOST;
  } else {
    delete process.env.FIREBASE_AUTH_EMULATOR_HOST;
    delete process.env.FIRESTORE_EMULATOR_HOST;
    delete process.env.FIREBASE_STORAGE_EMULATOR_HOST;
  }

  if (admin.apps.length > 0) {
    adminAuthInstance = getAuth();
    adminDbInstance = getFirestore();
    return;
  }

  // Option C: Local Firebase Emulator Suite (no service account key required)
  if (env.USE_FIREBASE_EMULATOR) {
    const projectId = env.FIREBASE_PROJECT_ID || 'demo-rental-house-manager';
    admin.initializeApp({ projectId });
    adminAuthInstance = getAuth();
    adminDbInstance = getFirestore();
    initializedMode = 'emulator';
    console.log(`[Firebase Admin] Connected to Emulator Suite (project: ${projectId})`);
    return;
  }

  // Option A: Service Account JSON string (recommended for Render / production)
  if (env.FIREBASE_SERVICE_ACCOUNT_JSON.trim().length > 0) {
    const serviceAccount = parseServiceAccountFromJson(
      env.FIREBASE_SERVICE_ACCOUNT_JSON,
    );
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: env.FIREBASE_PROJECT_ID || serviceAccount.projectId,
    });
    adminAuthInstance = getAuth();
    adminDbInstance = getFirestore();
    initializedMode = 'service-account';
    console.log('[Firebase Admin] Initialized via FIREBASE_SERVICE_ACCOUNT_JSON');
    return;
  }

  // Option B: Service Account JSON file path (local dev, stored outside repo)
  if (env.FIREBASE_SERVICE_ACCOUNT_PATH.trim().length > 0) {
    if (!fs.existsSync(env.FIREBASE_SERVICE_ACCOUNT_PATH)) {
      throw new Error(
        `FIREBASE_SERVICE_ACCOUNT_PATH file not found: ${env.FIREBASE_SERVICE_ACCOUNT_PATH}`,
      );
    }
    const raw = fs.readFileSync(env.FIREBASE_SERVICE_ACCOUNT_PATH, 'utf8');
    const serviceAccount = parseServiceAccountFromJson(raw);
   admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: env.FIREBASE_PROJECT_ID || serviceAccount.projectId,
});

adminAuthInstance = getAuth();

console.log(
  '[Firebase Admin Debug] Project ID:',
  adminAuthInstance.app.options.projectId
);

adminDbInstance = getFirestore();
initializedMode = 'service-account';

console.log('[Firebase Admin] Initialized via FIREBASE_SERVICE_ACCOUNT_PATH');
return;
  }

  // Option C: Application Default Credentials (Cloud Functions / Cloud Run).
  // No key file is needed: the platform attaches the function's service account.
  if (env.isCloudRuntime) {
    try {
      admin.initializeApp({
        projectId: env.firebaseProjectId || undefined,
      });
      adminAuthInstance = getAuth();
      adminDbInstance = getFirestore();
      initializedMode = 'adc';
      console.log('[Firebase Admin] Initialized via Application Default Credentials');
      return;
    } catch (err) {
      console.warn(
        '[Firebase Admin] Failed to initialize via Application Default Credentials:',
        (err as Error).message,
      );
    }
  }

  // Fallback: unconfigured (server still boots for /api/health, protected APIs return 503)
  console.warn(
    '[Firebase Admin] Not configured yet. Configure FIREBASE_SERVICE_ACCOUNT_JSON, FIREBASE_SERVICE_ACCOUNT_PATH (backend/.env.dev), or USE_FIREBASE_EMULATOR=true.',
  );
}

initFirebaseAdmin();

export function getAdminAuth(): Auth {
  if (!adminAuthInstance) {
    throw new Error('Firebase Admin Auth is not configured on this server.');
  }
  return adminAuthInstance;
}

export function getAdminDb(): Firestore {
  if (!adminDbInstance) {
    throw new Error('Firebase Admin Firestore is not configured on this server.');
  }
  return adminDbInstance;
}

export function isFirebaseAdminReady(): boolean {
  return adminAuthInstance !== null && adminDbInstance !== null;
}

export function getFirebaseAdminMode(): string {
  return initializedMode;
}
