import { useRouter } from 'expo-router';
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

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { resetPassword, isSubmitting, isConfigured, error, clearError } =
    useAuthStore();

  const [email, setEmail] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleReset = async () => {
    clearError();
    setLocalError(null);
    setSent(false);

    if (!email.trim() || !email.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }

    const ok = await resetPassword(email);
    if (ok) {
      setSent(true);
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
        >
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <SymbolView
              name={{
                ios: 'chevron.left',
                android: 'arrow_back',
                web: 'arrow_back',
              }}
              size={22}
              tintColor={Palette.navy}
            />
          </Pressable>

          <Text style={styles.title}>Reset password</Text>
          <Text style={styles.subtitle}>
            Enter your registered email address and Firebase will send you a password
            reset link.
          </Text>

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
              onSubmitEditing={handleReset}
            />

            {displayError ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{displayError}</Text>
              </View>
            ) : null}

            {sent ? (
              <View style={styles.successBanner}>
                <SymbolView
                  name={{
                    ios: 'checkmark.circle.fill',
                    android: 'check_circle',
                    web: 'check_circle',
                  }}
                  size={20}
                  tintColor={Palette.success}
                />
                <Text style={styles.successBannerText}>
                  Password reset link sent to {email.trim()}. Check your inbox and spam
                  folder.
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleReset}
              disabled={isSubmitting || !isConfigured}
              style={({ pressed }) => [
                styles.primaryButton,
                (isSubmitting || !isConfigured) && styles.buttonDisabled,
                pressed && styles.buttonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Send reset link"
            >
              {isSubmitting ? (
                <ActivityIndicator color={Palette.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Send Reset Link</Text>
              )}
            </Pressable>
          </View>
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
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.xl,
    ...Shadow.card,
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
  card: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadow.card,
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
  successBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Palette.successSoft,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  successBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    color: '#166534',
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
});
