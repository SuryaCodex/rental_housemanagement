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

export default function RegisterScreen() {
  const router = useRouter();
  const { register, isSubmitting, isConfigured, error, clearError } =
    useAuthStore();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleRegister = async () => {
    clearError();
    setLocalError(null);

    if (displayName.trim().length < 2) {
      setLocalError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    const ok = await register({ displayName, email, password });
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

          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>
            Your properties, tenants, and payment records stay private to your account.
          </Text>

          <View style={styles.card}>
            <AuthTextField
              label="Full Name"
              value={displayName}
              onChangeText={(value) => {
                setDisplayName(value);
                if (displayError) {
                  setLocalError(null);
                  clearError();
                }
              }}
              placeholder="e.g., Suresh Kumar"
              autoCapitalize="words"
              autoComplete="name"
            />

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
              placeholder="At least 6 characters"
              isPassword
              autoCapitalize="none"
              autoComplete="new-password"
            />

            <AuthTextField
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                if (displayError) {
                  setLocalError(null);
                  clearError();
                }
              }}
              placeholder="Re-enter your password"
              isPassword
              autoCapitalize="none"
              onSubmitEditing={handleRegister}
            />

            {displayError ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{displayError}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleRegister}
              disabled={isSubmitting || !isConfigured}
              style={({ pressed }) => [
                styles.primaryButton,
                (isSubmitting || !isConfigured) && styles.buttonDisabled,
                pressed && styles.buttonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Create account"
            >
              {isSubmitting ? (
                <ActivityIndicator color={Palette.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Create Account</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <Pressable hitSlop={8}>
                <Text style={styles.footerLink}>Sign in</Text>
              </Pressable>
            </Link>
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
    marginBottom: Spacing.xl,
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
  primaryButton: {
    backgroundColor: Palette.navy,
    borderRadius: Radius.pill,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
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
});
