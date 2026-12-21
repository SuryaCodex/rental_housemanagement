import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { AuthSession } from '@/types/auth';

const SESSION_KEY = 'rhm_auth_session_v1';

/**
 * Stores non-password session metadata securely on Android/iOS using Expo SecureStore.
 * Firebase Auth itself manages refresh tokens and authenticates every request.
 */
export async function saveSessionMetadata(session: AuthSession): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  try {
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Non-fatal: Firebase Auth persistence remains the source of truth
  }
}

export async function loadSessionMetadata(): Promise<AuthSession | null> {
  if (Platform.OS === 'web') {
    return null;
  }
  try {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export async function clearSessionMetadata(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  try {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch {
    // Non-fatal
  }
}
