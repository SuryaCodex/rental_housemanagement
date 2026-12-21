
import { onAuthStateChanged } from 'firebase/auth';
import { create } from 'zustand';

import {
  loginWithEmail,
  logoutUser,
  mapAuthError,
  registerWithEmail,
  sendResetEmail,
} from '@/services/authService';

import {
  getFirebaseAuth,
  isFirebaseConfigured,
  usingFirebaseEmulator,
} from '@/services/firebase';

import {
  clearSessionMetadata,
  saveSessionMetadata,
} from '@/services/sessionStorage';

import {
  AuthSession,
  LoginInput,
  RegisterInput,
} from '@/types/auth';

type AuthState = {
  user: AuthSession | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isSubmitting: boolean;
  isConfigured: boolean;
  usingEmulator: boolean;
  error: string | null;

  initializeAuth: () => () => void;
  login: (input: LoginInput) => Promise<boolean>;
  register: (input: RegisterInput) => Promise<boolean>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<boolean>;
  clearError: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isInitialized: false,
  isSubmitting: false,
  isConfigured: isFirebaseConfigured,
  usingEmulator: usingFirebaseEmulator,
  error: null,

  initializeAuth: () => {
    if (!isFirebaseConfigured) {
      set({
        user: null,
        isAuthenticated: false,
        isInitialized: true,
        isConfigured: false,
      });

      return () => undefined;
    }

    try {
      const auth = getFirebaseAuth();

      const unsubscribe = onAuthStateChanged(
        auth,
        (firebaseUser) => {
          if (firebaseUser) {
            const session: AuthSession = {
              uid: firebaseUser.uid,
              email: firebaseUser.email ?? '',
              displayName:
                firebaseUser.displayName?.trim() ||
                firebaseUser.email?.split('@')[0] ||
                'Owner',
            };

            void saveSessionMetadata(session);

            set({
              user: session,
              isAuthenticated: true,
              isInitialized: true,
              error: null,
            });
          } else {
            void clearSessionMetadata();

            set({
              user: null,
              isAuthenticated: false,
              isInitialized: true,
              error: null,
            });
          }
        },
        (error) => {
          console.error(
            'Firebase Auth initialization error:',
            error,
          );

          set({
            user: null,
            isAuthenticated: false,
            isInitialized: true,
            error: mapAuthError(error),
          });
        },
      );

      return unsubscribe;
    } catch (error) {
      console.error('Auth initialization failed:', error);

      set({
        user: null,
        isAuthenticated: false,
        isInitialized: true,
        error: mapAuthError(error),
      });

      return () => undefined;
    }
  },

  login: async (input) => {
    set({ isSubmitting: true, error: null });

    try {
      const session = await loginWithEmail(input);

      set({
        user: session,
        isAuthenticated: true,
        isSubmitting: false,
        error: null,
      });

      return true;
    } catch (err) {
      set({
        isSubmitting: false,
        error: mapAuthError(err),
      });

      return false;
    }
  },

  register: async (input) => {
    set({ isSubmitting: true, error: null });

    try {
      const session = await registerWithEmail(input);

      set({
        user: session,
        isAuthenticated: true,
        isSubmitting: false,
        error: null,
      });

      return true;
    } catch (err) {
      set({
        isSubmitting: false,
        error: mapAuthError(err),
      });

      return false;
    }
  },

  logout: async () => {
    set({ isSubmitting: true, error: null });

    try {
      await logoutUser();

      set({
        user: null,
        isAuthenticated: false,
        isSubmitting: false,
        error: null,
      });
    } catch (err) {
      set({
        isSubmitting: false,
        error: mapAuthError(err),
      });
    }
  },

  resetPassword: async (email) => {
    set({ isSubmitting: true, error: null });

    try {
      await sendResetEmail(email);

      set({
        isSubmitting: false,
        error: null,
      });

      return true;
    } catch (err) {
      set({
        isSubmitting: false,
        error: mapAuthError(err),
      });

      return false;
    }
  },

  clearError: () => set({ error: null }),
}));
