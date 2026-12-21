
import {
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import 'react-native-reanimated';

import { Palette, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/store/useAuthStore';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync().catch(console.warn);

const AppTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: Palette.background,
    card: Palette.white,
    text: Palette.textPrimary,
    primary: Palette.navy,
    border: Palette.border,
  },
};

function AuthRouteGuard() {
  const router = useRouter();
  const segments = useSegments();

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated,
  );
  const isInitialized = useAuthStore(
    (state) => state.isInitialized,
  );
  const isConfigured = useAuthStore(
    (state) => state.isConfigured,
  );

  useEffect(() => {
    if (!isInitialized) return;

    const firstSegment = segments[0];
    const inAuthGroup = firstSegment === '(auth)';

    if (isConfigured) {
      if (!isAuthenticated && !inAuthGroup) {
        router.replace('/(auth)/login');
      } else if (isAuthenticated && inAuthGroup) {
        router.replace('/(tabs)');
      }
    }
  }, [
    isAuthenticated,
    isInitialized,
    isConfigured,
    segments,
    router,
  ]);

  return null;
}

export default function RootLayout() {
  const initializeAuth = useAuthStore(
    (state) => state.initializeAuth,
  );

  const isInitialized = useAuthStore(
    (state) => state.isInitialized,
  );

  const authError = useAuthStore(
    (state) => state.error,
  );

  useEffect(() => {
    console.log('Starting Firebase authentication initialization');

    try {
      const unsubscribe = initializeAuth();

      console.log('Firebase initialization function completed');

      return unsubscribe;
    } catch (error) {
      console.error('RootLayout initialization error:', error);
    }
  }, [initializeAuth]);

  useEffect(() => {
    console.log('Authentication initialized:', isInitialized);

    if (isInitialized) {
      SplashScreen.hideAsync().catch(console.warn);
    }
  }, [isInitialized]);

  if (!isInitialized) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator
          size="large"
          color={Palette.white}
        />

        <Text style={styles.loadingText}>
          Rental House Manager
        </Text>

        <Text style={styles.debugText}>
          Initializing authentication...
        </Text>
      </View>
    );
  }

  return (
    <ThemeProvider value={AppTheme}>
      <StatusBar style="dark" />

      <AuthRouteGuard />

      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen
          name="(tabs)"
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="(auth)"
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="settings"
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="modal"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: 'Setup Checklist',
            headerTintColor: Palette.navy,
          }}
        />
      </Stack>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: Palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },

  loadingText: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.white,
  },

  debugText: {
    fontSize: 13,
    color: Palette.white,
  },
});
