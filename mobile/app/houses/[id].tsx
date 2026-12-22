import { Link, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { AppIcon as SymbolView } from '@/components/AppIcon';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';
import { extractApiError } from '@/services/api';
import { archiveHouse, fetchHouseById } from '@/services/houseService';
import { House } from '@/types/house';
import { formatINRFromPaise, formatShortDate } from '@/utils/format';

export default function HouseDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [house, setHouse] = useState<House | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [archiving, setArchiving] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHouseById(id);
      setHouse(data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const handleArchive = () => {
    if (!house) return;
    Alert.alert(
      'Archive house',
      `Archive ${house.houseCode} (${house.houseName})? All historical tenant, rent, and payment records will be preserved.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Archive',
          style: 'destructive',
          onPress: async () => {
            setArchiving(true);
            try {
              const updated = await archiveHouse(house.id);
              setHouse(updated);
            } catch (err) {
              Alert.alert('Cannot Archive', extractApiError(err));
            } finally {
              setArchiving(false);
            }
          },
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
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              size={22}
              tintColor={Palette.navy}
            />
          </Pressable>
          <Text style={styles.headerTitle}>House Details</Text>
          {house ? (
            <Link href={`/houses/edit/${house.id}`} asChild>
              <Pressable
                style={styles.iconButton}
                accessibilityRole="button"
                accessibilityLabel="Edit house"
              >
                <SymbolView
                  name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                  size={20}
                  tintColor={Palette.navy}
                />
              </Pressable>
            </Link>
          ) : (
            <View style={styles.spacer} />
          )}
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Palette.navy} />
          </View>
        ) : error || !house ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error ?? 'House not found.'}</Text>
          </View>
        ) : (
          <>
            {/* Rounded visual hero block (inspired by detail mockup) */}
            <View style={styles.heroBox}>
              <View style={styles.heroIconWrap}>
                <SymbolView
                  name={{ ios: 'house.fill', android: 'home', web: 'home' }}
                  size={44}
                  tintColor={Palette.navy}
                />
              </View>
              <View style={styles.codePill}>
                <Text style={styles.codeText}>{house.houseCode}</Text>
              </View>
            </View>

            {/* Title + right-aligned bold rent figure */}
            <View style={styles.titleRow}>
              <View style={styles.titleWrap}>
                <Text style={styles.houseName}>{house.houseName}</Text>
                <Text style={styles.locationText}>{house.location}</Text>
              </View>
              <View style={styles.priceWrap}>
                <Text style={styles.priceValue}>
                  {formatINRFromPaise(house.monthlyRentPaise)}
                </Text>
                <Text style={styles.priceCaption}>per month</Text>
              </View>
            </View>

            {/* Summary Card */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Property Summary</Text>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Status</Text>
                <Text style={styles.infoValue}>{house.status}</Text>
              </View>
              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Default Advance</Text>
                <Text style={styles.infoValue}>
                  {formatINRFromPaise(house.defaultAdvancePaise)}
                </Text>
              </View>
              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Rooms</Text>
                <Text style={styles.infoValue}>
                  {house.rooms !== null ? `${house.rooms}` : 'Not specified'}
                </Text>
              </View>
              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Created Date</Text>
                <Text style={styles.infoValue}>
                  {formatShortDate(house.createdAt)}
                </Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Complete Address</Text>
              <Text style={styles.bodyText}>{house.address}</Text>
              {house.description ? (
                <>
                  <Text style={[styles.sectionTitle, { marginTop: Spacing.lg }]}>
                    Notes
                  </Text>
                  <Text style={styles.bodyText}>{house.description}</Text>
                </>
              ) : null}
            </View>

            <View style={styles.actions}>
              <Link href={`/houses/edit/${house.id}`} asChild>
                <Pressable style={styles.primaryButton}>
                  <Text style={styles.primaryButtonText}>Edit House</Text>
                </Pressable>
              </Link>

              {house.status !== 'Archived' && (
                <Pressable
                  onPress={handleArchive}
                  disabled={archiving}
                  style={[styles.archiveButton, archiving && styles.disabled]}
                >
                  {archiving ? (
                    <ActivityIndicator color={Palette.danger} />
                  ) : (
                    <Text style={styles.archiveButtonText}>Archive House</Text>
                  )}
                </Pressable>
              )}
            </View>
          </>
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
  iconButton: {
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
  heroBox: {
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radius.xl,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  heroIconWrap: {
    width: 82,
    height: 82,
    borderRadius: Radius.xl,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  codePill: {
    position: 'absolute',
    top: Spacing.md,
    left: Spacing.md,
    backgroundColor: Palette.navy,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  codeText: {
    color: Palette.white,
    fontSize: 12,
    fontWeight: '800',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
    gap: Spacing.md,
  },
  titleWrap: {
    flex: 1,
  },
  houseName: {
    fontSize: 24,
    fontWeight: '800',
    color: Palette.textPrimary,
    marginBottom: 2,
  },
  locationText: {
    fontSize: 14,
    color: Palette.textSecondary,
  },
  priceWrap: {
    alignItems: 'flex-end',
  },
  priceValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.navy,
  },
  priceCaption: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  card: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.lg,
    ...Shadow.card,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Palette.textPrimary,
    marginBottom: Spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  infoLabel: {
    fontSize: 14,
    color: Palette.textSecondary,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.navy,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.textSecondary,
  },
  actions: {
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  primaryButton: {
    backgroundColor: Palette.navy,
    borderRadius: Radius.pill,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  primaryButtonText: {
    color: Palette.white,
    fontSize: 16,
    fontWeight: '700',
  },
  archiveButton: {
    backgroundColor: Palette.dangerSoft,
    borderRadius: Radius.pill,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  archiveButtonText: {
    color: Palette.danger,
    fontSize: 15,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.6,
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
