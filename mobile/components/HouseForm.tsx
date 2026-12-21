import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';
import { HouseFormValues } from '@/types/house';

type HouseFormProps = {
  initialValues?: Partial<HouseFormValues>;
  submitLabel: string;
  isSubmitting: boolean;
  showHouseCodeInput?: boolean;
  apiError?: string | null;
  onSubmit: (values: HouseFormValues) => void;
};

export function HouseForm({
  initialValues,
  submitLabel,
  isSubmitting,
  showHouseCodeInput = true,
  apiError,
  onSubmit,
}: HouseFormProps) {
  const [values, setValues] = useState<HouseFormValues>({
    houseCode: initialValues?.houseCode ?? '',
    houseName: initialValues?.houseName ?? '',
    location: initialValues?.location ?? '',
    address: initialValues?.address ?? '',
    monthlyRent: initialValues?.monthlyRent ?? '',
    defaultAdvance: initialValues?.defaultAdvance ?? '',
    rooms: initialValues?.rooms ?? '',
    description: initialValues?.description ?? '',
  });
  const [localError, setLocalError] = useState<string | null>(null);

  const setField = (key: keyof HouseFormValues, val: string) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    if (localError) setLocalError(null);
  };

  const handlePress = () => {
    if (values.houseName.trim().length < 2) {
      setLocalError('House name must be at least 2 characters.');
      return;
    }
    if (values.location.trim().length < 2) {
      setLocalError('Location is required (e.g., Chennai).');
      return;
    }
    if (values.address.trim().length < 4) {
      setLocalError('Complete address is required.');
      return;
    }
    const rentNum = Number(values.monthlyRent);
    if (!Number.isFinite(rentNum) || rentNum <= 0) {
      setLocalError('Enter a valid monthly rent greater than 0.');
      return;
    }
    const advanceNum =
      values.defaultAdvance.trim() === '' ? 0 : Number(values.defaultAdvance);
    if (!Number.isFinite(advanceNum) || advanceNum < 0) {
      setLocalError('Default advance must be 0 or greater.');
      return;
    }
    if (values.rooms.trim() !== '') {
      const roomsNum = Number(values.rooms);
      if (!Number.isInteger(roomsNum) || roomsNum < 1) {
        setLocalError('Number of rooms must be a whole number (1 or more).');
        return;
      }
    }
    setLocalError(null);
    onSubmit(values);
  };

  const errorText = localError ?? apiError;

  return (
    <View style={styles.card}>
      {showHouseCodeInput && (
        <View style={styles.field}>
          <Text style={styles.label}>House ID (Optional — auto-generated if blank)</Text>
          <TextInput
            value={values.houseCode}
            onChangeText={(t) => setField('houseCode', t.toUpperCase())}
            placeholder="Auto: H001, H002..."
            placeholderTextColor={Palette.textMuted}
            autoCapitalize="characters"
            style={styles.input}
          />
        </View>
      )}

      <View style={styles.field}>
        <Text style={styles.label}>House Name *</Text>
        <TextInput
          value={values.houseName}
          onChangeText={(t) => setField('houseName', t)}
          placeholder="e.g., House A"
          placeholderTextColor={Palette.textMuted}
          style={styles.input}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Location / City *</Text>
        <TextInput
          value={values.location}
          onChangeText={(t) => setField('location', t)}
          placeholder="e.g., Chennai"
          placeholderTextColor={Palette.textMuted}
          style={styles.input}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Complete Address *</Text>
        <TextInput
          value={values.address}
          onChangeText={(t) => setField('address', t)}
          placeholder="Door no., street, area, pincode"
          placeholderTextColor={Palette.textMuted}
          style={[styles.input, styles.multiline]}
          multiline
          numberOfLines={3}
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.field, styles.half]}>
          <Text style={styles.label}>Monthly Rent (₹) *</Text>
          <TextInput
            value={values.monthlyRent}
            onChangeText={(t) => setField('monthlyRent', t)}
            placeholder="8000"
            placeholderTextColor={Palette.textMuted}
            keyboardType="decimal-pad"
            style={styles.input}
          />
        </View>
        <View style={[styles.field, styles.half]}>
          <Text style={styles.label}>Default Advance (₹)</Text>
          <TextInput
            value={values.defaultAdvance}
            onChangeText={(t) => setField('defaultAdvance', t)}
            placeholder="50000"
            placeholderTextColor={Palette.textMuted}
            keyboardType="decimal-pad"
            style={styles.input}
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Number of Rooms (Optional)</Text>
        <TextInput
          value={values.rooms}
          onChangeText={(t) => setField('rooms', t)}
          placeholder="e.g., 2"
          placeholderTextColor={Palette.textMuted}
          keyboardType="number-pad"
          style={styles.input}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Description / Notes (Optional)</Text>
        <TextInput
          value={values.description}
          onChangeText={(t) => setField('description', t)}
          placeholder="EB meter number, parking, floor details..."
          placeholderTextColor={Palette.textMuted}
          style={[styles.input, styles.multiline]}
          multiline
          numberOfLines={3}
        />
      </View>

      {errorText ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{errorText}</Text>
        </View>
      ) : null}

      <Pressable
        onPress={handlePress}
        disabled={isSubmitting}
        style={({ pressed }) => [
          styles.submitButton,
          isSubmitting && styles.disabled,
          pressed && styles.pressed,
        ]}
        accessibilityRole="button"
      >
        {isSubmitting ? (
          <ActivityIndicator color={Palette.white} />
        ) : (
          <Text style={styles.submitText}>{submitLabel}</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadow.card,
  },
  field: {
    marginBottom: Spacing.lg,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  half: {
    flex: 1,
  },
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
  multiline: {
    minHeight: 86,
    textAlignVertical: 'top',
  },
  errorBanner: {
    backgroundColor: Palette.dangerSoft,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.danger,
  },
  submitButton: {
    backgroundColor: Palette.navy,
    borderRadius: Radius.pill,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
    ...Shadow.card,
  },
  submitText: {
    color: Palette.white,
    fontSize: 16,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.88,
  },
});
