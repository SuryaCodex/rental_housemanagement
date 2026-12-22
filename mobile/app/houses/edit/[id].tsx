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
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HouseForm } from '@/components/HouseForm';
import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';
import { extractApiError } from '@/services/api';
import { fetchHouseById, updateHouse } from '@/services/houseService';
import { House, HouseFormValues } from '@/types/house';

export default function EditHouseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [house, setHouse] = useState<House | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) return;
      try {
        const data = await fetchHouseById(id);
        if (active) setHouse(data);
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

  const handleSubmit = async (values: HouseFormValues) => {
    if (!id) return;
    setSubmitting(true);
    setError(null);
    try {
      await updateHouse(id, {
        houseName: values.houseName.trim(),
        location: values.location.trim(),
        address: values.address.trim(),
        monthlyRent: Number(values.monthlyRent),
        defaultAdvance:
          values.defaultAdvance.trim() === '' ? 0 : Number(values.defaultAdvance),
        rooms: values.rooms.trim() === '' ? null : Number(values.rooms),
        description: values.description.trim(),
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
            <Text style={styles.headerTitle}>
              Edit {house?.houseCode ?? 'House'}
            </Text>
            <View style={styles.spacer} />
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={Palette.navy} />
            </View>
          ) : house ? (
            <HouseForm
              initialValues={{
                houseCode: house.houseCode,
                houseName: house.houseName,
                location: house.location,
                address: house.address,
                monthlyRent: String(house.monthlyRent),
                defaultAdvance: String(house.defaultAdvance),
                rooms: house.rooms !== null ? String(house.rooms) : '',
                description: house.description,
              }}
              submitLabel="Update House"
              showHouseCodeInput={false}
              isSubmitting={submitting}
              apiError={error}
              onSubmit={handleSubmit}
            />
          ) : (
            <Text style={styles.errorText}>{error ?? 'House not found.'}</Text>
          )}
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
  centerBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 14,
    color: Palette.danger,
    fontWeight: '600',
  },
});
