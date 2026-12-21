import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

import {
  getFirebaseAuth,
  getFirebaseDb,
} from '@/services/firebase';
import {
  clearSessionMetadata,
  saveSessionMetadata,
} from '@/services/sessionStorage';
import { AuthSession, LoginInput, RegisterInput, UserProfile } from '@/types/auth';

export function mapAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection or emulator host.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Authentication failed. Please try again.';
  }
}

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName: string,
): Promise<UserProfile> {
  const db = getFirebaseDb();
  const userRef = doc(db, 'users', uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    const nowIso = new Date().toISOString();
    await setDoc(userRef, {
      uid,
      email,
      displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdAtIso: nowIso,
    });
    return {
      uid,
      email,
      displayName,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  }

  const data = snapshot.data();
  return {
    uid,
    email: typeof data.email === 'string' ? data.email : email,
    displayName:
      typeof data.displayName === 'string' && data.displayName.length > 0
        ? data.displayName
        : displayName,
    createdAt: typeof data.createdAtIso === 'string' ? data.createdAtIso : '',
    updatedAt: typeof data.updatedAtIso === 'string' ? data.updatedAtIso : '',
  };
}

export async function registerWithEmail(input: RegisterInput): Promise<AuthSession> {
  const auth = getFirebaseAuth();
  const trimmedEmail = input.email.trim().toLowerCase();
  const trimmedName = input.displayName.trim();

  const credential = await createUserWithEmailAndPassword(
    auth,
    trimmedEmail,
    input.password,
  );

  await updateProfile(credential.user, { displayName: trimmedName });
  await ensureUserProfile(credential.user.uid, trimmedEmail, trimmedName);

  const session: AuthSession = {
    uid: credential.user.uid,
    email: trimmedEmail,
    displayName: trimmedName,
  };
  await saveSessionMetadata(session);
  return session;
}

export async function loginWithEmail(input: LoginInput): Promise<AuthSession> {
  const auth = getFirebaseAuth();
  const trimmedEmail = input.email.trim().toLowerCase();

  const credential = await signInWithEmailAndPassword(
    auth,
    trimmedEmail,
    input.password,
  );

  const fallbackName =
    credential.user.displayName?.trim() ||
    trimmedEmail.split('@')[0] ||
    'Landlord';

  await ensureUserProfile(credential.user.uid, trimmedEmail, fallbackName);

  const session: AuthSession = {
    uid: credential.user.uid,
    email: credential.user.email ?? trimmedEmail,
    displayName: fallbackName,
  };
  await saveSessionMetadata(session);
  return session;
}

export async function logoutUser(): Promise<void> {
  const auth = getFirebaseAuth();
  await signOut(auth);
  await clearSessionMetadata();
}

export async function sendResetEmail(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

/**
 * Returns a fresh Firebase ID token for Express backend Bearer auth (Phase 3+).
 */
export async function getCurrentIdToken(forceRefresh = false): Promise<string | null> {
  const auth = getFirebaseAuth();
  if (!auth.currentUser) {
    return null;
  }
  return auth.currentUser.getIdToken(forceRefresh);
}
