import { useRouter } from 'expo-router';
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
import { createAdvanceTransaction } from '@/services/financeService';
import { fetchTenants } from '@/services/tenantService';
import { AdvanceType } from '@/types/finance';
import { Tenant } from '@/types/tenant';

const TYPES: AdvanceType[] = [
  'Additional Advance',
  'Partial Refund',
  'Full Refund',
  'Adjustment',
];

export default function AdvanceEntryScreen() {
  const router = useRouter();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [tenantId, setTenantId] = useState('');
  const [type, setType] = useState<AdvanceType>('Additional Advance');
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const list = await fetchTenants();
        if (!active) return;
        setTenants(list);
        if (list.length > 0) setTenantId(list[0].id);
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
  }, []);

  const handleSubmit = async () => {
    setError(null);
    if (!tenantId) {
      setError('Please select a tenant.');
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }

    setSubmitting(true);
    try {
      await createAdvanceTransaction({
        tenantId,
        transactionDate: transactionDate.trim(),
        type,
        amount: amt,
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
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backButton}>
              <SymbolView
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                size={22}
                tintColor={Palette.navy}
              />
            </Pressable>
            <Text style={styles.headerTitle}>Advance Entry</Text>
            <View style={styles.spacer} />
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Select Tenant *</Text>
            {loading ? (
              <ActivityIndicator color={Palette.navy} style={{ marginVertical: 12 }} />
            ) : tenants.length === 0 ? (
              <Text style={styles.warnText}>No tenants found.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {tenants.map((t) => {
                  const active = tenantId === t.id;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => setTenantId(t.id)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipTitle, active && styles.chipTextActive]}>
                        {t.houseCode} • {t.tenantCode}
                      </Text>
                      <Text style={[styles.chipSub, active && styles.chipTextActive]}>
                        {t.fullName}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <Text style={styles.label}>Transaction Type *</Text>
            <View style={styles.typeGrid}>
              {TYPES.map((item) => {
                const active = type === item;
                return (
                  <Pressable
                    key={item}
                    onPress={() => setType(item)}
                    style={[styles.typeChip, active && styles.typeChipActive]}
                  >
                    <Text style={[styles.typeText, active && styles.typeTextActive]}>
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Transaction Date (YYYY-MM-DD) *</Text>
            <TextInput value={transactionDate} onChangeText={setTransactionDate} style={styles.input} />

            <Text style={styles.label}>Amount (₹) *</Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="e.g., 10000"
              placeholderTextColor={Palette.textMuted}
              style={styles.input}
            />

            <Text style={styles.label}>Notes / Reason (Optional)</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Reason for refund or adjustment..."
              placeholderTextColor={Palette.textMuted}
              style={styles.input}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Pressable
              onPress={handleSubmit}
              disabled={submitting || tenants.length === 0}
              style={[styles.submitButton, (submitting || tenants.length === 0) && styles.disabled]}
            >
              {submitting ? (
                <ActivityIndicator color={Palette.white} />
              ) : (
                <Text style={styles.submitText}>Save Advance Transaction</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Palette.background },
  flex: { flex: 1 },
  content: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.xxxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xl },
  backButton: {
    width: 44, height: 44, borderRadius: Radius.md, backgroundColor: Palette.white,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Palette.border, ...Shadow.card,
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: Palette.textPrimary },
  spacer: { width: 44 },
  card: {
    backgroundColor: Palette.white, borderRadius: Radius.xl, padding: Spacing.xl,
    borderWidth: 1, borderColor: Palette.border, ...Shadow.card,
  },
  chips: { gap: Spacing.sm, paddingBottom: Spacing.lg },
  chip: {
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, borderRadius: Radius.lg,
    backgroundColor: Palette.surfaceMuted, borderWidth: 1, borderColor: Palette.border,
  },
  chipActive: { backgroundColor: Palette.navy, borderColor: Palette.navy },
  chipTitle: { fontSize: 12, fontWeight: '800', color: Palette.navy },
  chipSub: { fontSize: 12, color: Palette.textSecondary },
  chipTextActive: { color: Palette.white },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.lg },
  typeChip: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.pill,
    backgroundColor: Palette.surfaceMuted, borderWidth: 1, borderColor: Palette.border,
  },
  typeChipActive: { backgroundColor: Palette.blueAccent, borderColor: Palette.blueAccent },
  typeText: { fontSize: 12, fontWeight: '700', color: Palette.textSecondary },
  typeTextActive: { color: Palette.white },
  label: { fontSize: 13, fontWeight: '700', color: Palette.textPrimary, marginBottom: Spacing.xs },
  input: {
    backgroundColor: Palette.surfaceMuted, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Palette.border, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    fontSize: 15, color: Palette.textPrimary, minHeight: 50, marginBottom: Spacing.lg,
  },
  warnText: { fontSize: 13, color: '#92400E', marginBottom: Spacing.lg },
  errorText: { fontSize: 13, fontWeight: '600', color: Palette.danger, marginBottom: Spacing.md },
  submitButton: {
    backgroundColor: Palette.navy, borderRadius: Radius.pill, minHeight: 54,
    alignItems: 'center', justifyContent: 'center',
  },
  submitText: { color: Palette.white, fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.55 },
});
