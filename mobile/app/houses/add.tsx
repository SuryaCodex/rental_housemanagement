import { useRouter } from 'expo-router';
import { AppIcon as SymbolView } from '@/components/AppIcon';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HouseForm } from '@/components/HouseForm';
import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';
import { extractApiError } from '@/services/api';
import { createHouse } from '@/services/houseService';
import { HouseFormValues } from '@/types/house';

export default function AddHouseScreen() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const handleSubmit = async (values: HouseFormValues) => {
    setSubmitting(true);
    setApiError(null);
    try {
      const created = await createHouse({
        houseName: values.houseName.trim(),
        location: values.location.trim(),
        address: values.address.trim(),
        monthlyRent: Number(values.monthlyRent),
        defaultAdvance:
          values.defaultAdvance.trim() === '' ? 0 : Number(values.defaultAdvance),
        rooms: values.rooms.trim() === '' ? null : Number(values.rooms),
        description: values.description.trim(),
        ...(values.houseCode.trim() ? { houseCode: values.houseCode.trim() } : {}),
      });
      router.replace(`/houses/${created.id}`);
    } catch (err) {
      setApiError(extractApiError(err));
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
            <Text style={styles.headerTitle}>Add House</Text>
            <View style={styles.spacer} />
          </View>

          <HouseForm
            submitLabel="Save House"
            isSubmitting={submitting}
            apiError={apiError}
            onSubmit={handleSubmit}
          />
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
  spacer: {
    width: 44,
  },
});
