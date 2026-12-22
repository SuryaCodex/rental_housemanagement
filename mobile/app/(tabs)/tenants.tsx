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
import { fetchTenants } from '@/services/tenantService';
import { useAuthStore } from '@/store/useAuthStore';
import { OccupancyStatus, Tenant } from '@/types/tenant';
import { formatINRFromPaise, formatShortDate } from '@/utils/format';

type FilterTab = 'All' | OccupancyStatus;
const FILTERS: FilterTab[] = ['All', 'Active', 'Moved Out'];

export default function TenantsScreen() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [filter, setFilter] = useState<FilterTab>('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTenants = useCallback(async (isRefresh = false) => {
    if (!isAuthenticated) {
      setTenants([]);
      setLoading(false);
      setRefreshing(false);
      setError('Sign in to view and manage tenants.');
      return;
    }

    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const data = await fetchTenants();
      setTenants(data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      void loadTenants();
    }, [loadTenants]),
  );

  const counts = useMemo(() => {
    let active = 0;
    let movedOut = 0;
    for (const t of tenants) {
      if (t.occupancyStatus === 'Active') active += 1;
      else movedOut += 1;
    }
    return { active, movedOut };
  }, [tenants]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      const matchesFilter = filter === 'All' || t.occupancyStatus === filter;
      const matchesSearch =
        q.length === 0 ||
        t.tenantCode.toLowerCase().includes(q) ||
        t.fullName.toLowerCase().includes(q) ||
        t.mobile.toLowerCase().includes(q) ||
        t.houseCode.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [tenants, filter, search]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadTenants(true)}
            tintColor={Palette.navy}
          />
        }
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Tenants</Text>
            <Text style={styles.subtitle}>
              {counts.active} active • {counts.movedOut} moved out
            </Text>
          </View>

          <Link href="/tenants/add" asChild>
            <Pressable
              style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Add tenant"
            >
              <SymbolView
                name={{ ios: 'plus', android: 'add', web: 'add' }}
                size={22}
                tintColor={Palette.white}
              />
            </Pressable>
          </Link>
        </View>

        <View style={styles.searchWrap}>
          <SymbolView
            name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            size={20}
            tintColor={Palette.textMuted}
          />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search by ID, name, mobile, or house..."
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

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Palette.navy} />
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Unable to load tenants</Text>
            <Text style={styles.emptySubtitle}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={() => loadTenants()}>
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        ) : visible.length === 0 ? (
          <View style={styles.emptyCard}>
            <SymbolView
              name={{ ios: 'person.2', android: 'group', web: 'group' }}
              size={34}
              tintColor={Palette.textMuted}
            />
            <Text style={styles.emptyTitle}>No tenants found</Text>
            <Text style={styles.emptySubtitle}>
              {tenants.length === 0
                ? 'Tap the + button above to add a tenant and assign them to a vacant house.'
                : 'Try adjusting your search or filter.'}
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {visible.map((tenant) => {
              const isActive = tenant.occupancyStatus === 'Active';
              return (
                <Link key={tenant.id} href={`/tenants/${tenant.id}`} asChild>
                  <Pressable
                    style={({ pressed }) => [styles.card, pressed && styles.pressed]}
                  >
                    <View style={styles.cardTop}>
                      <View style={styles.codeRow}>
                        <View style={styles.codePill}>
                          <Text style={styles.codeText}>{tenant.tenantCode}</Text>
                        </View>
                        <View style={styles.housePill}>
                          <Text style={styles.housePillText}>{tenant.houseCode}</Text>
                        </View>
                      </View>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: isActive
                              ? Palette.successSoft
                              : Palette.surfaceMuted,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            { color: isActive ? '#166534' : Palette.textMuted },
                          ]}
                        >
                          {tenant.occupancyStatus}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.name}>{tenant.fullName}</Text>
                    <Text style={styles.metaLine}>
                      {tenant.mobile} • Joined {formatShortDate(tenant.joiningDate)}
                    </Text>

                    <View style={styles.cardFooter}>
                      <View>
                        <Text style={styles.metaLabel}>Agreed Rent</Text>
                        <Text style={styles.rentValue}>
                          {formatINRFromPaise(tenant.agreedMonthlyRentPaise)}
                        </Text>
                      </View>
                      <View style={styles.rightMeta}>
                        <Text style={styles.metaLabel}>Initial Advance</Text>
                        <Text style={styles.advanceValue}>
                          {formatINRFromPaise(tenant.advancePaidPaise)}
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
  safeArea: { flex: 1, backgroundColor: Palette.background },
  content: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: 120 },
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
  subtitle: { fontSize: 13, color: Palette.textSecondary, marginTop: 2 },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: Radius.lg,
    backgroundColor: Palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  pressed: { opacity: 0.86 },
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
  searchInput: { flex: 1, fontSize: 15, color: Palette.textPrimary },
  chipsRow: { gap: Spacing.sm, paddingBottom: Spacing.lg },
  chip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
  },
  chipActive: { backgroundColor: Palette.blueAccent },
  chipInactive: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  chipText: { fontSize: 13, fontWeight: '700' },
  chipTextActive: { color: Palette.white },
  chipTextInactive: { color: Palette.textSecondary },
  list: { gap: Spacing.md },
  card: {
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
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  codePill: {
    backgroundColor: Palette.navy,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  codeText: { fontSize: 12, fontWeight: '800', color: Palette.white },
  housePill: {
    backgroundColor: Palette.blueSoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  housePillText: { fontSize: 12, fontWeight: '700', color: Palette.blueAccent },
  statusBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  statusText: { fontSize: 12, fontWeight: '700' },
  name: { fontSize: 18, fontWeight: '800', color: Palette.textPrimary, marginBottom: 2 },
  metaLine: { fontSize: 13, color: Palette.textSecondary, marginBottom: Spacing.md },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  rightMeta: { alignItems: 'flex-end' },
  metaLabel: { fontSize: 11, color: Palette.textMuted, marginBottom: 2 },
  rentValue: { fontSize: 17, fontWeight: '800', color: Palette.navy },
  advanceValue: { fontSize: 15, fontWeight: '700', color: Palette.textPrimary },
  centerBox: { paddingVertical: 60, alignItems: 'center' },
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
  emptyTitle: { fontSize: 16, fontWeight: '800', color: Palette.textPrimary },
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
  retryText: { color: Palette.white, fontSize: 13, fontWeight: '700' },
});
