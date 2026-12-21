import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

// Load backend env regardless of the current working directory (root scripts,
// emulators, Render, direct `node dist/server.js`).
// The file is named `.env.dev` (not `.env`) because the Firebase CLI parses a
// functions-source `.env` file strictly and rejects reserved keys such as
// `PORT` / `FIREBASE_*` that the Express server uses. On Cloud Functions and
// Render the platform injects process.env directly; dotenv never overrides it.
dotenv.config({ path: path.resolve(__dirname, '../../.env.dev') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function readFirebaseConfigProjectId(): string {
  const raw = process.env.FIREBASE_CONFIG;
  if (!raw) return '';
  try {
    const parsed = JSON.parse(raw) as { projectId?: string };
    return typeof parsed.projectId === 'string' ? parsed.projectId : '';
  } catch {
    return '';
  }
}

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // Functions/emulators may inject a non-numeric PORT; fall back to 4000 so the
  // Express app still loads (the platform's own port is used for serving).
  PORT: z.coerce.number().int().min(1).max(65535).catch(4000),
  CORS_ORIGINS: z.string().default('http://localhost:8081,http://127.0.0.1:8081'),
  FIREBASE_PROJECT_ID: z.string().default(''),
  FIREBASE_SERVICE_ACCOUNT_JSON: z.string().default(''),
  FIREBASE_SERVICE_ACCOUNT_PATH: z.string().default(''),
  USE_FIREBASE_EMULATOR: z
    .string()
    .default('false')
    .transform((val) => val.toLowerCase() === 'true'),
  FIREBASE_AUTH_EMULATOR_HOST: z.string().default('127.0.0.1:9099'),
  FIRESTORE_EMULATOR_HOST: z.string().default('127.0.0.1:8080'),
  FIREBASE_STORAGE_EMULATOR_HOST: z.string().default('127.0.0.1:9199'),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const firebaseProjectId =
  parsed.data.FIREBASE_PROJECT_ID.trim() ||
  readFirebaseConfigProjectId() ||
  process.env.GCLOUD_PROJECT ||
  '';

export const env = {
  ...parsed.data,
  firebaseProjectId,
  corsOrigins: parsed.data.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  // True when running on Cloud Functions / Cloud Run (gen2) where Application
  // Default Credentials are provided automatically by the platform.
  isCloudRuntime: Boolean(
    process.env.K_SERVICE || process.env.GOOGLE_APPLICATION_CREDENTIALS,
  ),
};
