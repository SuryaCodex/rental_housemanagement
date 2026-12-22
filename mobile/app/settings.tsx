import { useRouter } from 'expo-router';
import { AppIcon as SymbolView } from '@/components/AppIcon';
import React from 'react';
import {
  Alert,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';
import { firebaseProjectId } from '@/services/firebase';
import { useAuthStore } from '@/store/useAuthStore';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, isAuthenticated, isConfigured, usingEmulator, logout } =
    useAuthStore();

  const handleLogout = () => {
    const signOut = async () => {
      await logout();
      router.replace('/(auth)/login');
    };

    if (Platform.OS === 'web') {
      void signOut();
      return;
    }

    Alert.alert(
      'Sign out',
      'Are you sure you want to sign out of Rental House Manager?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: () => void signOut(),
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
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
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <SymbolView
              name={{
                ios: 'person.fill',
                android: 'person',
                web: 'person',
              }}
              size={28}
              tintColor={Palette.white}
            />
          </View>
          <View style={styles.profileText}>
            <Text style={styles.profileName}>
              {user?.displayName ?? 'Not signed in'}
            </Text>
            <Text style={styles.profileEmail}>
              {user?.email ?? 'Configure Firebase in mobile/.env'}
            </Text>
          </View>
        </View>

        {/* Connection Status Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeading}>Firebase Status</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Authentication</Text>
            <Text style={styles.infoValue}>
              {isAuthenticated
                ? 'Signed In'
                : isConfigured
                  ? 'Signed Out'
                  : 'Not Configured'}
            </Text>
          </View>
          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Project ID</Text>
            <Text style={styles.infoValue} numberOfLines={1}>
              {firebaseProjectId}
            </Text>
          </View>
          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Environment</Text>
            <Text style={styles.infoValue}>
              {usingEmulator ? 'Local Emulator' : 'Live Cloud'}
            </Text>
          </View>
        </View>

        {isAuthenticated ? (
          <Pressable
            onPress={handleLogout}
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && styles.buttonPressed,
            ]}
            accessibilityRole="button"
          >
            <SymbolView
              name={{
                ios: 'rectangle.portrait.and.arrow.right',
                android: 'logout',
                web: 'logout',
              }}
              size={20}
              tintColor={Palette.danger}
            />
            <Text style={styles.logoutText}>Sign Out</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => router.replace('/(auth)/login')}
            style={({ pressed }) => [
              styles.loginButton,
              pressed && styles.buttonPressed,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.loginText}>Go to Sign In</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.background,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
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
    ...Shadow.card,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Palette.textPrimary,
  },
  headerSpacer: {
    width: 44,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    backgroundColor: Palette.navy,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
    ...Shadow.floatingBar,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    backgroundColor: Palette.navyMid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileText: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '800',
    color: Palette.white,
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 13,
    color: Palette.textOnDarkMuted,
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
  cardHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: Spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  infoLabel: {
    fontSize: 14,
    color: Palette.textSecondary,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.navy,
    maxWidth: '60%',
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Palette.dangerSoft,
    borderRadius: Radius.pill,
    minHeight: 52,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.danger,
  },
  loginButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.navy,
    borderRadius: Radius.pill,
    minHeight: 52,
  },
  loginText: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.white,
  },
  buttonPressed: {
    opacity: 0.85,
  },
});
