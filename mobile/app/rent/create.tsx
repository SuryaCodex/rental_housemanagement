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
import { createRentRecord } from '@/services/financeService';
import { fetchTenants } from '@/services/tenantService';
import { Tenant } from '@/types/tenant';

export default function CreateRentScreen() {
  const router = useRouter();
  const now = new Date();

  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [rentMonth, setRentMonth] = useState(String(now.getMonth() + 1));
  const [rentYear, setRentYear] = useState(String(now.getFullYear()));
  const [dueDate, setDueDate] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-05`,
  );
  const [rentAmount, setRentAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const list = await fetchTenants({ status: 'Active' });
        if (!active) return;
        setTenants(list.filter((t) => t.activeTenancyId));
        if (list.length > 0 && list[0].activeTenancyId) {
          setSelectedTenantId(list[0].id);
          setRentAmount(String(list[0].agreedMonthlyRent));
        }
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

  const selectedTenant = tenants.find((t) => t.id === selectedTenantId);

  const handleSubmit = async () => {
    setError(null);
    if (!selectedTenant?.activeTenancyId) {
      setError('Select an active tenant first.');
      return;
    }
    const m = Number(rentMonth);
    const y = Number(rentYear);
    if (!Number.isInteger(m) || m < 1 || m > 12) {
      setError('Rent month must be between 1 and 12.');
      return;
    }
    if (!Number.isInteger(y) || y < 2000 || y > 2100) {
      setError('Enter a valid 4-digit year.');
      return;
    }

    setSubmitting(true);
    try {
      await createRentRecord({
        tenancyId: selectedTenant.activeTenancyId,
        rentMonth: m,
        rentYear: y,
        dueDate: dueDate.trim(),
        rentAmount: rentAmount.trim() ? Number(rentAmount) : undefined,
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
            <Text style={styles.headerTitle}>New Monthly Rent</Text>
            <View style={styles.spacer} />
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Select Active Tenant *</Text>
            {loading ? (
              <ActivityIndicator color={Palette.navy} style={{ marginVertical: 12 }} />
            ) : tenants.length === 0 ? (
              <Text style={styles.warnText}>
                No active tenants found. Add a tenant first in the Tenants tab.
              </Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {tenants.map((t) => {
                  const active = selectedTenantId === t.id;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => {
                        setSelectedTenantId(t.id);
                        setRentAmount(String(t.agreedMonthlyRent));
                      }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipTitle, active && styles.chipTextActive]}>
                        {t.houseCode}
                      </Text>
                      <Text style={[styles.chipSub, active && styles.chipTextActive]}>
                        {t.fullName}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <View style={styles.row}>
              <View style={[styles.field, styles.half]}>
                <Text style={styles.label}>Rent Month (1–12) *</Text>
                <TextInput
                  value={rentMonth}
                  onChangeText={setRentMonth}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
              <View style={[styles.field, styles.half]}>
                <Text style={styles.label}>Rent Year *</Text>
                <TextInput
                  value={rentYear}
                  onChangeText={setRentYear}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
            </View>

            <Text style={styles.label}>Rent Due Date (YYYY-MM-DD) *</Text>
            <TextInput value={dueDate} onChangeText={setDueDate} style={styles.input} />

            <Text style={styles.label}>Rent Amount (₹) *</Text>
            <TextInput
              value={rentAmount}
              onChangeText={setRentAmount}
              keyboardType="decimal-pad"
              style={styles.input}
            />

            <Text style={styles.label}>Notes (Optional)</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Optional rent note..."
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
                <Text style={styles.submitText}>Create Rent Record</Text>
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
  chipTitle: { fontSize: 13, fontWeight: '800', color: Palette.navy },
  chipSub: { fontSize: 12, color: Palette.textSecondary },
  chipTextActive: { color: Palette.white },
  row: { flexDirection: 'row', gap: Spacing.md },
  half: { flex: 1 },
  field: { marginBottom: Spacing.sm },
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
