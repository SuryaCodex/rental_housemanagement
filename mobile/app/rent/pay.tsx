import { useLocalSearchParams, useRouter } from 'expo-router';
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
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';
import { extractApiError } from '@/services/api';
import { createPayment } from '@/services/financeService';
import { PaymentMethod } from '@/types/finance';

const METHODS: PaymentMethod[] = ['UPI', 'Cash', 'Bank transfer', 'Other'];

export default function RecordPaymentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    rentRecordId: string;
    houseCode: string;
    tenantName: string;
    period: string;
    remainingRupees: string;
  }>();

  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [amountReceived, setAmountReceived] = useState(params.remainingRupees ?? '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!params.rentRecordId) {
      setError('Missing rent record reference.');
      return;
    }
    const amt = Number(amountReceived);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Payment amount must be greater than 0.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate.trim())) {
      setError('Actual payment date must be YYYY-MM-DD.');
      return;
    }

    setSubmitting(true);
    try {
      await createPayment({
        rentRecordId: params.rentRecordId,
        paymentDate: paymentDate.trim(),
        amountReceived: amt,
        paymentMethod,
        referenceNumber: referenceNumber.trim(),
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
            <Text style={styles.headerTitle}>Record Payment</Text>
            <View style={styles.spacer} />
          </View>

          <View style={styles.summaryBanner}>
            <Text style={styles.summaryTitle}>
              {params.houseCode} • {params.tenantName}
            </Text>
            <Text style={styles.summarySub}>
              Allocated strictly to rent month: {params.period} (Balance ₹{params.remainingRupees})
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Actual Payment Date (YYYY-MM-DD) *</Text>
            <TextInput
              value={paymentDate}
              onChangeText={setPaymentDate}
              placeholder="2026-02-05"
              placeholderTextColor={Palette.textMuted}
              style={styles.input}
            />

            <Text style={styles.label}>Amount Received (₹) — Full or Partial *</Text>
            <TextInput
              value={amountReceived}
              onChangeText={setAmountReceived}
              keyboardType="decimal-pad"
              style={styles.input}
            />

            <Text style={styles.label}>Payment Method *</Text>
            <View style={styles.methodsGrid}>
              {METHODS.map((m) => {
                const active = paymentMethod === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => setPaymentMethod(m)}
                    style={[styles.methodChip, active && styles.methodChipActive]}
                  >
                    <Text style={[styles.methodText, active && styles.methodTextActive]}>
                      {m}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Transaction Reference (Optional)</Text>
            <TextInput
              value={referenceNumber}
              onChangeText={setReferenceNumber}
              placeholder="UPI Ref / UTR / Receipt no."
              placeholderTextColor={Palette.textMuted}
              style={styles.input}
            />

            <Text style={styles.label}>Notes (Optional)</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Partial payment / cash note..."
              placeholderTextColor={Palette.textMuted}
              style={styles.input}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={[styles.submitButton, submitting && styles.disabled]}
            >
              {submitting ? (
                <ActivityIndicator color={Palette.white} />
              ) : (
                <Text style={styles.submitText}>Save Payment Entry</Text>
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
  summaryBanner: {
    backgroundColor: Palette.navy, borderRadius: Radius.xl, padding: Spacing.lg, marginBottom: Spacing.lg,
  },
  summaryTitle: { color: Palette.white, fontSize: 16, fontWeight: '800', marginBottom: 4 },
  summarySub: { color: Palette.textOnDarkMuted, fontSize: 13 },
  card: {
    backgroundColor: Palette.white, borderRadius: Radius.xl, padding: Spacing.xl,
    borderWidth: 1, borderColor: Palette.border, ...Shadow.card,
  },
  label: { fontSize: 13, fontWeight: '700', color: Palette.textPrimary, marginBottom: Spacing.xs },
  input: {
    backgroundColor: Palette.surfaceMuted, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Palette.border, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    fontSize: 15, color: Palette.textPrimary, minHeight: 50, marginBottom: Spacing.lg,
  },
  methodsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.lg },
  methodChip: {
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm + 2, borderRadius: Radius.pill,
    backgroundColor: Palette.surfaceMuted, borderWidth: 1, borderColor: Palette.border,
  },
  methodChipActive: { backgroundColor: Palette.blueAccent, borderColor: Palette.blueAccent },
  methodText: { fontSize: 13, fontWeight: '700', color: Palette.textSecondary },
  methodTextActive: { color: Palette.white },
  errorText: { fontSize: 13, fontWeight: '600', color: Palette.danger, marginBottom: Spacing.md },
  submitButton: {
    backgroundColor: Palette.navy, borderRadius: Radius.pill, minHeight: 54,
    alignItems: 'center', justifyContent: 'center',
  },
  submitText: { color: Palette.white, fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});
