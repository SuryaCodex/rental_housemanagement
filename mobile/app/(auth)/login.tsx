import { Link, useRouter } from 'expo-router';
import { AppIcon as SymbolView } from '@/components/AppIcon';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthTextField } from '@/components/AuthTextField';
import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/store/useAuthStore';

export default function LoginScreen() {
  const router = useRouter();
  const {
    login,
    isSubmitting,
    isConfigured,
    usingEmulator,
    error,
    clearError,
  } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleLogin = async () => {
    clearError();
    setLocalError(null);

    if (!email.trim() || !email.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    const ok = await login({ email, password });
    if (ok) {
      router.replace('/(tabs)');
    }
  };

  const displayError = localError ?? error;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand Header */}
          <View style={styles.brandRow}>
            <View style={styles.logoBadge}>
              <SymbolView
                name={{
                  ios: 'building.2.fill',
                  android: 'apartment',
                  web: 'apartment',
                }}
                size={26}
                tintColor={Palette.white}
              />
            </View>
            {usingEmulator && (
              <View style={styles.emulatorPill}>
                <Text style={styles.emulatorPillText}>Emulator Mode</Text>
              </View>
            )}
          </View>

          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>
            Sign in to manage your rental houses, tenants, monthly rents, and exports.
          </Text>

          {!isConfigured && (
            <View style={styles.configBanner}>
              <SymbolView
                name={{
                  ios: 'exclamationmark.triangle.fill',
                  android: 'warning',
                  web: 'warning',
                }}
                size={20}
                tintColor={Palette.warning}
              />
              <View style={styles.configTextWrap}>
                <Text style={styles.configTitle}>Firebase Not Configured Yet</Text>
                <Text style={styles.configBody}>
                  Copy mobile/.env.example to mobile/.env and add your Firebase Web App
                  keys to enable live login.
                </Text>
              </View>
            </View>
          )}

          {/* Form Card */}
          <View style={styles.card}>
            <AuthTextField
              label="Email Address"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                if (displayError) {
                  setLocalError(null);
                  clearError();
                }
              }}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />

            <AuthTextField
              label="Password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (displayError) {
                  setLocalError(null);
                  clearError();
                }
              }}
              placeholder="Enter your password"
              isPassword
              autoCapitalize="none"
              autoComplete="password"
              textContentType="password"
              onSubmitEditing={handleLogin}
            />

            <Link href="/(auth)/forgot-password" asChild>
              <Pressable style={styles.forgotLink} hitSlop={8}>
                <Text style={styles.forgotLinkText}>Forgot password?</Text>
              </Pressable>
            </Link>

            {displayError ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{displayError}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleLogin}
              disabled={isSubmitting || !isConfigured}
              style={({ pressed }) => [
                styles.primaryButton,
                (isSubmitting || !isConfigured) && styles.buttonDisabled,
                pressed && styles.buttonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
            >
              {isSubmitting ? (
                <ActivityIndicator color={Palette.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Sign In</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>New to Rental House Manager? </Text>
            <Link href="/(auth)/register" asChild>
              <Pressable hitSlop={8}>
                <Text style={styles.footerLink}>Create account</Text>
              </Pressable>
            </Link>
          </View>

          {!isConfigured && (
            <Pressable
              onPress={() => router.replace('/(tabs)')}
              style={styles.previewButton}
              accessibilityRole="button"
            >
              <Text style={styles.previewButtonText}>
                Preview UI Shell (No Live Data)
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xxxl,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xxl,
  },
  logoBadge: {
    width: 56,
    height: 56,
    borderRadius: Radius.lg,
    backgroundColor: Palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  emulatorPill: {
    backgroundColor: Palette.blueSoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
  },
  emulatorPillText: {
    color: Palette.blueAccent,
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: Palette.textPrimary,
    letterSpacing: -0.6,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.textSecondary,
    marginBottom: Spacing.xl,
  },
  configBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    backgroundColor: Palette.warningSoft,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  configTextWrap: {
    flex: 1,
  },
  configTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400E',
    marginBottom: 2,
  },
  configBody: {
    fontSize: 12,
    lineHeight: 18,
    color: '#92400E',
  },
  card: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.xl,
    ...Shadow.card,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: -Spacing.sm,
    marginBottom: Spacing.lg,
  },
  forgotLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.blueAccent,
  },
  errorBanner: {
    backgroundColor: Palette.dangerSoft,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  errorBannerText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.danger,
  },
  primaryButton: {
    backgroundColor: Palette.navy,
    borderRadius: Radius.pill,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  buttonPressed: {
    opacity: 0.88,
  },
  primaryButtonText: {
    color: Palette.white,
    fontSize: 16,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  footerText: {
    fontSize: 14,
    color: Palette.textSecondary,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.blueAccent,
  },
  previewButton: {
    alignSelf: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  previewButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
});
