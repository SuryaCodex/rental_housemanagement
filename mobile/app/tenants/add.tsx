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
import { fetchHouses } from '@/services/houseService';
import { createTenant } from '@/services/tenantService';
import { House } from '@/types/house';

export default function AddTenantScreen() {
  const router = useRouter();
  const todayIso = new Date().toISOString().slice(0, 10);

  const [vacantHouses, setVacantHouses] = useState<House[]>([]);
  const [loadingHouses, setLoadingHouses] = useState(true);
  const [selectedHouseId, setSelectedHouseId] = useState('');

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [joiningDate, setJoiningDate] = useState(todayIso);
  const [agreedMonthlyRent, setAgreedMonthlyRent] = useState('');
  const [advancePaid, setAdvancePaid] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const houses = await fetchHouses({ status: 'Vacant' });
        if (!active) return;
        setVacantHouses(houses);
        if (houses.length > 0) {
          setSelectedHouseId(houses[0].id);
          setAgreedMonthlyRent(String(houses[0].monthlyRent));
          setAdvancePaid(String(houses[0].defaultAdvance));
        }
      } catch (err) {
        if (active) setError(extractApiError(err));
      } finally {
        if (active) setLoadingHouses(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const selectHouse = (house: House) => {
    setSelectedHouseId(house.id);
    setAgreedMonthlyRent(String(house.monthlyRent));
    setAdvancePaid(String(house.defaultAdvance));
  };

  const handleSubmit = async () => {
    setError(null);
    if (!selectedHouseId) {
      setError('Select a vacant house before adding a tenant.');
      return;
    }
    if (fullName.trim().length < 2) {
      setError('Tenant full name is required.');
      return;
    }
    if (!/^[0-9+\-\s]{7,15}$/.test(mobile.trim())) {
      setError('Enter a valid mobile number.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(joiningDate.trim())) {
      setError('Joining date must be YYYY-MM-DD.');
      return;
    }
    const rentNum = Number(agreedMonthlyRent);
    if (!Number.isFinite(rentNum) || rentNum <= 0) {
      setError('Agreed monthly rent must be greater than 0.');
      return;
    }
    const advNum = advancePaid.trim() === '' ? 0 : Number(advancePaid);
    if (!Number.isFinite(advNum) || advNum < 0) {
      setError('Advance paid must be 0 or greater.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createTenant({
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        houseId: selectedHouseId,
        joiningDate: joiningDate.trim(),
        agreedMonthlyRent: rentNum,
        advancePaid: advNum,
        notes: notes.trim(),
      });
      router.replace(`/tenants/${created.id}`);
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
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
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
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                size={22}
                tintColor={Palette.navy}
              />
            </Pressable>
            <Text style={styles.headerTitle}>Add Tenant</Text>
            <View style={styles.spacer} />
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Assign Vacant House *</Text>
            {loadingHouses ? (
              <ActivityIndicator color={Palette.navy} style={{ marginVertical: 12 }} />
            ) : vacantHouses.length === 0 ? (
              <View style={styles.warningBox}>
                <Text style={styles.warningText}>
                  No vacant houses available. Add a new house or move out an existing
                  tenant first.
                </Text>
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.houseChips}
              >
                {vacantHouses.map((house) => {
                  const active = selectedHouseId === house.id;
                  return (
                    <Pressable
                      key={house.id}
                      onPress={() => selectHouse(house)}
                      style={[
                        styles.houseChip,
                        active ? styles.houseChipActive : styles.houseChipInactive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.houseChipCode,
                          active && styles.houseChipTextActive,
                        ]}
                      >
                        {house.houseCode}
                      </Text>
                      <Text
                        style={[
                          styles.houseChipName,
                          active && styles.houseChipTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {house.houseName}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <View style={styles.field}>
              <Text style={styles.label}>Tenant Full Name *</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="e.g., Arun"
                placeholderTextColor={Palette.textMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Mobile Number *</Text>
              <TextInput
                value={mobile}
                onChangeText={setMobile}
                placeholder="9876543210"
                placeholderTextColor={Palette.textMuted}
                keyboardType="phone-pad"
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Email (Optional)</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="tenant@example.com"
                placeholderTextColor={Palette.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Joining Date (YYYY-MM-DD) *</Text>
              <TextInput
                value={joiningDate}
                onChangeText={setJoiningDate}
                placeholder="2026-01-01"
                placeholderTextColor={Palette.textMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.field, styles.half]}>
                <Text style={styles.label}>Agreed Rent (₹) *</Text>
                <TextInput
                  value={agreedMonthlyRent}
                  onChangeText={setAgreedMonthlyRent}
                  placeholder="8000"
                  placeholderTextColor={Palette.textMuted}
                  keyboardType="decimal-pad"
                  style={styles.input}
                />
              </View>
              <View style={[styles.field, styles.half]}>
                <Text style={styles.label}>Advance Paid (₹)</Text>
                <TextInput
                  value={advancePaid}
                  onChangeText={setAdvancePaid}
                  placeholder="50000"
                  placeholderTextColor={Palette.textMuted}
                  keyboardType="decimal-pad"
                  style={styles.input}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Notes (Optional)</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Agreement duration, ID proof note..."
                placeholderTextColor={Palette.textMuted}
                style={[styles.input, styles.multiline]}
                multiline
                numberOfLines={3}
              />
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleSubmit}
              disabled={submitting || vacantHouses.length === 0}
              style={({ pressed }) => [
                styles.submitButton,
                (submitting || vacantHouses.length === 0) && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              {submitting ? (
                <ActivityIndicator color={Palette.white} />
              ) : (
                <Text style={styles.submitText}>Save Tenant & Move In</Text>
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
  houseChips: { gap: Spacing.sm, paddingBottom: Spacing.lg },
  houseChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: 1,
    minWidth: 100,
  },
  houseChipActive: { backgroundColor: Palette.navy, borderColor: Palette.navy },
  houseChipInactive: { backgroundColor: Palette.surfaceMuted, borderColor: Palette.border },
  houseChipCode: { fontSize: 13, fontWeight: '800', color: Palette.navy },
  houseChipName: { fontSize: 12, color: Palette.textSecondary },
  houseChipTextActive: { color: Palette.white },
  warningBox: {
    backgroundColor: Palette.warningSoft,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: Spacing.lg,
  },
  warningText: { fontSize: 13, color: '#92400E', lineHeight: 19 },
  field: { marginBottom: Spacing.lg },
  row: { flexDirection: 'row', gap: Spacing.md },
  half: { flex: 1 },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: Spacing.sm,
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
  },
  multiline: { minHeight: 82, textAlignVertical: 'top' },
  errorBanner: {
    backgroundColor: Palette.dangerSoft,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  errorText: { fontSize: 13, fontWeight: '600', color: Palette.danger },
  submitButton: {
    backgroundColor: Palette.navy,
    borderRadius: Radius.pill,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { color: Palette.white, fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.88 },
});
