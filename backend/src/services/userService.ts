import { FieldValue } from 'firebase-admin/firestore';

import { getAdminDb } from '../config/firebase';
import { AuthenticatedUser } from '../types/express';

export async function ensureAndGetUserProfile(authUser: AuthenticatedUser) {
  const db = getAdminDb();
  const userRef = db.collection('users').doc(authUser.uid);
  const snapshot = await userRef.get();

  if (!snapshot.exists) {
    const nowIso = new Date().toISOString();
    await userRef.set({
      uid: authUser.uid,
      email: authUser.email,
      displayName: authUser.displayName,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    });
    return {
      uid: authUser.uid,
      email: authUser.email,
      displayName: authUser.displayName,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };
  }

  const data = snapshot.data() ?? {};
  return {
    uid: authUser.uid,
    email: typeof data.email === 'string' ? data.email : authUser.email,
    displayName:
      typeof data.displayName === 'string' && data.displayName.length > 0
        ? data.displayName
        : authUser.displayName,
    createdAtIso: typeof data.createdAtIso === 'string' ? data.createdAtIso : '',
    updatedAtIso: typeof data.updatedAtIso === 'string' ? data.updatedAtIso : '',
  };
}
