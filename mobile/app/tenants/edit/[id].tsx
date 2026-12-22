import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppIcon as SymbolView } from '@/components/AppIcon';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';
import { extractApiError } from '@/services/api';
import { fetchTenantById, updateTenant } from '@/services/tenantService';

export default function EditTenantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [code, setCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [agreedMonthlyRent, setAgreedMonthlyRent] = useState('');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) return;
      try {
        const { tenant } = await fetchTenantById(id);
        if (!active) return;
        setCode(tenant.tenantCode);
        setFullName(tenant.fullName);
        setMobile(tenant.mobile);
        setEmail(tenant.email);
        setAgreedMonthlyRent(String(tenant.agreedMonthlyRent));
        setNotes(tenant.notes);
      } catch (err) {
        if (active) setError(extractApiError(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSave = async () => {
    if (!id) return;
    setError(null);
    if (fullName.trim().length < 2) {
      setError('Full name is required.');
      return;
    }
    const rentNum = Number(agreedMonthlyRent);
    if (!Number.isFinite(rentNum) || rentNum <= 0) {
      setError('Agreed rent must be greater than 0.');
      return;
    }

    setSubmitting(true);
    try {
      await updateTenant(id, {
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        agreedMonthlyRent: rentNum,
        notes: notes.trim(),
      });
      router.back();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backButton}>
              <SymbolView
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                size={22}
                tintColor={Palette.navy}
              />
            </Pressable>
            <Text style={styles.headerTitle}>Edit {code || 'Tenant'}</Text>
            <View style={styles.spacer} />
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={Palette.navy} style={{ marginTop: 60 }} />
          ) : (
            <View style={styles.card}>
              <Text style={styles.label}>Full Name *</Text>
              <TextInput value={fullName} onChangeText={setFullName} style={styles.input} />

              <Text style={styles.label}>Mobile Number *</Text>
              <TextInput
                value={mobile}
                onChangeText={setMobile}
                keyboardType="phone-pad"
                style={styles.input}
              />

              <Text style={styles.label}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
              />

              <Text style={styles.label}>Agreed Monthly Rent (₹) *</Text>
              <TextInput
                value={agreedMonthlyRent}
                onChangeText={setAgreedMonthlyRent}
                keyboardType="decimal-pad"
                style={styles.input}
              />

              <Text style={styles.label}>Notes</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
                style={[styles.input, styles.multiline]}
              />

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Pressable
                onPress={handleSave}
                disabled={submitting}
                style={[styles.submitButton, submitting && styles.disabled]}
              >
                {submitting ? (
                  <ActivityIndicator color={Palette.white} />
                ) : (
                  <Text style={styles.submitText}>Update Tenant</Text>
                )}
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Palette.background },
  flex: { flex: 1 },
  content: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.xxxl },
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
  headerTitle: { fontSize: 18, fontWeight: '800', color: Palette.textPrimary },
  spacer: { width: 44 },
  card: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadow.card,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: Spacing.xs,
  },
  input: {
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontSize: 15,
    color: Palette.textPrimary,
    minHeight: 50,
    marginBottom: Spacing.lg,
  },
  multiline: { minHeight: 82, textAlignVertical: 'top' },
  errorText: { fontSize: 13, fontWeight: '600', color: Palette.danger, marginBottom: Spacing.md },
  submitButton: {
    backgroundColor: Palette.navy,
    borderRadius: Radius.pill,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { color: Palette.white, fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});
