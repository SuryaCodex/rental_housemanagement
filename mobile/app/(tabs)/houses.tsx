import { Link, useFocusEffect } from 'expo-router';
import { AppIcon as SymbolView } from '@/components/AppIcon';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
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
import { useAuthStore } from '@/store/useAuthStore';
import { House, HouseStatus } from '@/types/house';
import { formatINRFromPaise } from '@/utils/format';

type FilterTab = 'All' | HouseStatus;

const FILTERS: FilterTab[] = ['All', 'Occupied', 'Vacant', 'Archived'];

function getStatusColors(status: HouseStatus) {
  switch (status) {
    case 'Occupied':
      return { bg: Palette.successSoft, text: '#166534' };
    case 'Vacant':
      return { bg: Palette.blueSoft, text: Palette.blueAccent };
    case 'Archived':
      return { bg: Palette.surfaceMuted, text: Palette.textMuted };
  }
}

export default function HousesScreen() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [houses, setHouses] = useState<House[]>([]);
  const [filter, setFilter] = useState<FilterTab>('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHouses = useCallback(async (isRefresh = false) => {
    if (!isAuthenticated) {
      setHouses([]);
      setLoading(false);
      setRefreshing(false);
      setError('Sign in to view and manage your rental houses.');
      return;
    }

    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const data = await fetchHouses();
      setHouses(data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      void loadHouses();
    }, [loadHouses]),
  );

  const counts = useMemo(() => {
    let occupied = 0;
    let vacant = 0;
    let archived = 0;
    for (const h of houses) {
      if (h.status === 'Occupied') occupied += 1;
      else if (h.status === 'Vacant') vacant += 1;
      else archived += 1;
    }
    return {
      total: houses.length - archived,
      occupied,
      vacant,
      archived,
    };
  }, [houses]);

  const visibleHouses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return houses.filter((h) => {
      const matchesFilter =
        filter === 'All' ? h.status !== 'Archived' : h.status === filter;
      const matchesSearch =
        q.length === 0 ||
        h.houseCode.toLowerCase().includes(q) ||
        h.houseName.toLowerCase().includes(q) ||
        h.location.toLowerCase().includes(q) ||
        h.address.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [houses, filter, search]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadHouses(true)}
            tintColor={Palette.navy}
          />
        }
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Houses</Text>
            <Text style={styles.subtitle}>
              {counts.total} active • {counts.occupied} occupied • {counts.vacant} vacant
            </Text>
          </View>

          <Link href="/houses/add" asChild>
            <Pressable
              style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Add house"
            >
              <SymbolView
                name={{ ios: 'plus', android: 'add', web: 'add' }}
                size={22}
                tintColor={Palette.white}
              />
            </Pressable>
          </Link>
        </View>

        {/* Search row */}
        <View style={styles.searchWrap}>
          <SymbolView
            name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            size={20}
            tintColor={Palette.textMuted}
          />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search by ID, name, or location..."
            placeholderTextColor={Palette.textMuted}
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <SymbolView
                name={{ ios: 'xmark.circle.fill', android: 'close', web: 'close' }}
                size={18}
                tintColor={Palette.textMuted}
              />
            </Pressable>
          )}
        </View>

        {/* Filter pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {FILTERS.map((tab) => {
            const active = filter === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setFilter(tab)}
                style={[styles.chip, active ? styles.chipActive : styles.chipInactive]}
              >
                <Text
                  style={[
                    styles.chipText,
                    active ? styles.chipTextActive : styles.chipTextInactive,
                  ]}
                >
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* States */}
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Palette.navy} />
            <Text style={styles.centerText}>Loading houses...</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Unable to load houses</Text>
            <Text style={styles.emptySubtitle}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={() => loadHouses()}>
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        ) : visibleHouses.length === 0 ? (
          <View style={styles.emptyCard}>
            <SymbolView
              name={{ ios: 'house', android: 'home', web: 'home' }}
              size={34}
              tintColor={Palette.textMuted}
            />
            <Text style={styles.emptyTitle}>No houses found</Text>
            <Text style={styles.emptySubtitle}>
              {houses.length === 0
                ? 'Tap the + button above to add your first rental house.'
                : 'Try adjusting your search or filter.'}
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {visibleHouses.map((house) => {
              const badge = getStatusColors(house.status);
              return (
                <Link
                  key={house.id}
                  href={`/houses/${house.id}`}
                  asChild
                >
                  <Pressable
                    style={({ pressed }) => [
                      styles.houseCard,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.cardTop}>
                      <View style={styles.codePill}>
                        <Text style={styles.codeText}>{house.houseCode}</Text>
                      </View>
                      <View
                        style={[styles.statusBadge, { backgroundColor: badge.bg }]}
                      >
                        <Text style={[styles.statusText, { color: badge.text }]}>
                          {house.status}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.houseName}>{house.houseName}</Text>
                    <Text style={styles.houseLocation} numberOfLines={1}>
                      {house.location} • {house.address}
                    </Text>

                    <View style={styles.cardFooter}>
                      <View>
                        <Text style={styles.metaLabel}>Monthly Rent</Text>
                        <Text style={styles.rentValue}>
                          {formatINRFromPaise(house.monthlyRentPaise)}
                        </Text>
                      </View>
                      <View style={styles.rightMeta}>
                        <Text style={styles.metaLabel}>Default Advance</Text>
                        <Text style={styles.advanceValue}>
                          {formatINRFromPaise(house.defaultAdvancePaise)}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                </Link>
              );
            })}
          </View>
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
    paddingBottom: 120,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: Palette.textPrimary,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 13,
    color: Palette.textSecondary,
    marginTop: 2,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: Radius.lg,
    backgroundColor: Palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  pressed: {
    opacity: 0.86,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    height: 50,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.lg,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Palette.textPrimary,
  },
  chipsRow: {
    gap: Spacing.sm,
    paddingBottom: Spacing.lg,
  },
  chip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
  },
  chipActive: {
    backgroundColor: Palette.blueAccent,
  },
  chipInactive: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  chipTextActive: {
    color: Palette.white,
  },
  chipTextInactive: {
    color: Palette.textSecondary,
  },
  list: {
    gap: Spacing.md,
  },
  houseCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadow.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  codePill: {
    backgroundColor: Palette.navy,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  codeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Palette.white,
  },
  statusBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  houseName: {
    fontSize: 18,
    fontWeight: '800',
    color: Palette.textPrimary,
    marginBottom: 2,
  },
  houseLocation: {
    fontSize: 13,
    color: Palette.textSecondary,
    marginBottom: Spacing.md,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  rightMeta: {
    alignItems: 'flex-end',
  },
  metaLabel: {
    fontSize: 11,
    color: Palette.textMuted,
    marginBottom: 2,
  },
  rentValue: {
    fontSize: 17,
    fontWeight: '800',
    color: Palette.navy,
  },
  advanceValue: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  centerBox: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: Spacing.md,
  },
  centerText: {
    fontSize: 14,
    color: Palette.textSecondary,
  },
  emptyCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.sm,
    ...Shadow.card,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Palette.textPrimary,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: Spacing.sm,
    backgroundColor: Palette.navy,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
  },
  retryText: {
    color: Palette.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
