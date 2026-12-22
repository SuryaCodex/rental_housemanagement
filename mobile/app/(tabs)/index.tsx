import { Link, useFocusEffect } from 'expo-router';
import { AppIcon as SymbolView } from '@/components/AppIcon';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';
import { extractApiError } from '@/services/api';
import { fetchDashboardSummary } from '@/services/reportService';
import { useAuthStore } from '@/store/useAuthStore';
import { MONTH_NAMES, monthLabel } from '@/types/finance';
import { DashboardSummary } from '@/types/report';
import { formatINRFromPaise, formatShortDate } from '@/utils/format';

export default function DashboardScreen() {
  const { user, isAuthenticated, isConfigured, usingEmulator } = useAuthStore();
  const now = new Date();

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [selectedHouseId, setSelectedHouseId] = useState<string | undefined>(
    undefined,
  );

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      if (!isAuthenticated) {
        setSummary(null);
        setLoading(false);
        setRefreshing(false);
        setError(null);
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const data = await fetchDashboardSummary({
          month,
          year,
          ...(selectedHouseId ? { houseId: selectedHouseId } : {}),
        });
        setSummary(data);
      } catch (err) {
        setError(extractApiError(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAuthenticated, month, year, selectedHouseId],
  );

  useFocusEffect(
    useCallback(() => {
      void loadDashboard();
    }, [loadDashboard]),
  );

  const shiftMonth = (delta: number) => {
    let nextMonth = month + delta;
    let nextYear = year;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setMonth(nextMonth);
    setYear(nextYear);
  };

  const counts = summary?.counts;
  const financials = summary?.financials;

  const collectionRate =
    financials && financials.expectedMonthlyRentPaise > 0
      ? Math.min(
          100,
          Math.round(
            (financials.collectedThisMonthPaise /
              financials.expectedMonthlyRentPaise) *
              100,
          ),
        )
      : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadDashboard(true)}
            tintColor={Palette.navy}
          />
        }
      >
        {/* Header Bar */}
        <View style={styles.topBar}>
          <View>
            <Text style={styles.eyebrow}>RENTAL HOUSE MANAGER</Text>
            <Text style={styles.headline}>
              {user?.displayName
                ? `Hi, ${user.displayName.split(' ')[0]}`
                : 'Dashboard'}
            </Text>
          </View>

          <Link href="/settings" asChild>
            <Pressable
              style={({ pressed }) => [
                styles.accountButton,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Open account settings"
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: isAuthenticated
                      ? Palette.success
                      : isConfigured
                        ? Palette.warning
                        : Palette.blueAccent,
                  },
                ]}
              />
              <Text style={styles.accountButtonText}>
                {usingEmulator
                  ? 'Emulator'
                  : isAuthenticated
                    ? 'Account'
                    : 'Settings'}
              </Text>
            </Pressable>
          </Link>
        </View>

        {/* Month / Year Switcher Pill */}
        <View style={styles.monthBar}>
          <Pressable
            onPress={() => shiftMonth(-1)}
            style={styles.monthArrow}
            accessibilityRole="button"
            accessibilityLabel="Previous month"
          >
            <SymbolView
              name={{
                ios: 'chevron.left',
                android: 'chevron_left',
                web: 'chevron_left',
              }}
              size={20}
              tintColor={Palette.navy}
            />
          </Pressable>

          <View style={styles.monthCenter}>
            <Text style={styles.monthTitle}>
              {MONTH_NAMES[month - 1]} {year}
            </Text>
            <Text style={styles.monthSub}>Live Firebase summary</Text>
          </View>

          <Pressable
            onPress={() => shiftMonth(1)}
            style={styles.monthArrow}
            accessibilityRole="button"
            accessibilityLabel="Next month"
          >
            <SymbolView
              name={{
                ios: 'chevron.right',
                android: 'chevron_right',
                web: 'chevron_right',
              }}
              size={20}
              tintColor={Palette.navy}
            />
          </Pressable>
        </View>

        {/* House Filter Pills */}
        {summary && summary.houses.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <Pressable
              onPress={() => setSelectedHouseId(undefined)}
              style={[
                styles.chip,
                !selectedHouseId ? styles.chipActive : styles.chipInactive,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  !selectedHouseId
                    ? styles.chipTextActive
                    : styles.chipTextInactive,
                ]}
              >
                All Houses
              </Text>
            </Pressable>

            {summary.houses.map((h) => {
              const active = selectedHouseId === h.id;
              return (
                <Pressable
                  key={h.id}
                  onPress={() => setSelectedHouseId(h.id)}
                  style={[
                    styles.chip,
                    active ? styles.chipActive : styles.chipInactive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      active ? styles.chipTextActive : styles.chipTextInactive,
                    ]}
                  >
                    {h.houseCode}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Signed-out prompt */}
        {!isAuthenticated ? (
          <View style={styles.heroCard}>
            <Text style={styles.heroEyebrow}>LIVE FIREBASE DASHBOARD</Text>
            <Text style={styles.heroTitle}>Sign in to view real totals</Text>
            <Text style={styles.heroDesc}>
              No hardcoded production statistics are displayed. Connect Firebase
              in mobile/.env and sign in to track houses, tenants, rents, and
              advances.
            </Text>
            <View style={styles.heroActions}>
              <Link href="/(auth)/login" asChild>
                <Pressable style={styles.heroButton}>
                  <Text style={styles.heroButtonText}>Sign In</Text>
                </Pressable>
              </Link>
              <Link href="/modal" asChild>
                <Pressable style={styles.heroSecondaryButton}>
                  <Text style={styles.heroSecondaryText}>Setup Guide</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        ) : loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Palette.navy} />
            <Text style={styles.centerText}>Calculating live totals...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Unable to load dashboard</Text>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => loadDashboard()}
            >
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Dark Navy Income Hero Card */}
            <View style={styles.heroCard}>
              <View style={styles.heroHeaderRow}>
                <Text style={styles.heroEyebrow}>
                  RENT COLLECTED • {monthLabel(month, year).toUpperCase()}
                </Text>
                <View style={styles.rateBadge}>
                  <Text style={styles.rateBadgeText}>{collectionRate}%</Text>
                </View>
              </View>

              <Text style={styles.heroAmount}>
                {formatINRFromPaise(financials?.collectedThisMonthPaise ?? 0)}
              </Text>
              <Text style={styles.heroDesc}>
                of {formatINRFromPaise(financials?.expectedMonthlyRentPaise ?? 0)}{' '}
                expected monthly rent
              </Text>

              {/* Progress bar */}
              <View style={styles.progressTrack}>
                <View
                  style={[styles.progressFill, { width: `${collectionRate}%` }]}
                />
              </View>

              <View style={styles.heroStatsRow}>
                <View style={styles.heroMiniStat}>
                  <Text style={styles.heroMiniLabel}>Pending Rent</Text>
                  <Text style={styles.heroMiniValue}>
                    {formatINRFromPaise(financials?.pendingRentPaise ?? 0)}
                  </Text>
                </View>
                <View style={styles.heroStatDivider} />
                <View style={styles.heroMiniStat}>
                  <Text style={styles.heroMiniLabel}>Advance Held</Text>
                  <Text style={styles.heroMiniValue}>
                    {formatINRFromPaise(financials?.totalAdvanceHeldPaise ?? 0)}
                  </Text>
                </View>
              </View>
            </View>

            {/* 2x2 Property KPI Grid */}
            <View style={styles.kpiGrid}>
              <View style={styles.kpiCard}>
                <View style={[styles.kpiIcon, { backgroundColor: Palette.blueSoft }]}>
                  <SymbolView
                    name={{ ios: 'building.2.fill', android: 'apartment', web: 'apartment' }}
                    size={20}
                    tintColor={Palette.blueAccent}
                  />
                </View>
                <Text style={styles.kpiValue}>{counts?.totalHouses ?? 0}</Text>
                <Text style={styles.kpiLabel}>Total Houses</Text>
              </View>

              <View style={styles.kpiCard}>
                <View style={[styles.kpiIcon, { backgroundColor: Palette.successSoft }]}>
                  <SymbolView
                    name={{ ios: 'house.fill', android: 'home', web: 'home' }}
                    size={20}
                    tintColor={Palette.success}
                  />
                </View>
                <Text style={styles.kpiValue}>{counts?.occupiedHouses ?? 0}</Text>
                <Text style={styles.kpiLabel}>Occupied</Text>
              </View>

              <View style={styles.kpiCard}>
                <View style={[styles.kpiIcon, { backgroundColor: Palette.warningSoft }]}>
                  <SymbolView
                    name={{ ios: 'door.left.hand.open', android: 'meeting_room', web: 'meeting_room' }}
                    size={20}
                    tintColor={Palette.warning}
                  />
                </View>
                <Text style={styles.kpiValue}>{counts?.vacantHouses ?? 0}</Text>
                <Text style={styles.kpiLabel}>Vacant</Text>
              </View>

              <View style={styles.kpiCard}>
                <View style={[styles.kpiIcon, { backgroundColor: Palette.surfaceMuted }]}>
                  <SymbolView
                    name={{ ios: 'person.2.fill', android: 'group', web: 'group' }}
                    size={20}
                    tintColor={Palette.navy}
                  />
                </View>
                <Text style={styles.kpiValue}>{counts?.activeTenants ?? 0}</Text>
                <Text style={styles.kpiLabel}>Active Tenants</Text>
              </View>
            </View>

            {/* Quick Actions */}
            <View style={styles.quickRow}>
              <Link href="/houses/add" asChild>
                <Pressable style={styles.quickPill}>
                  <Text style={styles.quickPillText}>+ House</Text>
                </Pressable>
              </Link>
              <Link href="/tenants/add" asChild>
                <Pressable style={styles.quickPill}>
                  <Text style={styles.quickPillText}>+ Tenant</Text>
                </Pressable>
              </Link>
              <Link href="/rent/create" asChild>
                <Pressable style={styles.quickPill}>
                  <Text style={styles.quickPillText}>+ Rent</Text>
                </Pressable>
              </Link>
            </View>

            {/* Pending Payment Summary */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Pending Payments</Text>
              <Link href="/(tabs)/rent" asChild>
                <Pressable hitSlop={8}>
                  <Text style={styles.sectionAction}>View all</Text>
                </Pressable>
              </Link>
            </View>

            {summary && summary.pendingSummary.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>All caught up</Text>
                <Text style={styles.emptySubtitle}>
                  No pending or overdue rent balances for the current filter.
                </Text>
              </View>
            ) : (
              <View style={styles.listCard}>
                {summary?.pendingSummary.map((r, index) => (
                  <View
                    key={r.id}
                    style={[
                      styles.listRow,
                      index < summary.pendingSummary.length - 1 &&
                        styles.listDivider,
                    ]}
                  >
                    <View style={styles.listLeft}>
                      <View style={styles.codePill}>
                        <Text style={styles.codePillText}>{r.houseCode}</Text>
                      </View>
                      <View style={styles.listTextWrap}>
                        <Text style={styles.listTitle}>{r.tenantName}</Text>
                        <Text style={styles.listSub}>
                          {monthLabel(r.rentMonth, r.rentYear)} • {r.paymentStatus}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.pendingAmount}>
                      {formatINRFromPaise(r.remainingBalancePaise)}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* Recent Payment Activity */}
            <View style={[styles.sectionHeader, { marginTop: Spacing.xl }]}>
              <Text style={styles.sectionTitle}>Recent Payments</Text>
              <Link href="/(tabs)/rent" asChild>
                <Pressable hitSlop={8}>
                  <Text style={styles.sectionAction}>History</Text>
                </Pressable>
              </Link>
            </View>

            {summary && summary.recentPayments.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No payments recorded yet</Text>
                <Text style={styles.emptySubtitle}>
                  Recorded rent payments and reversals will appear here.
                </Text>
              </View>
            ) : (
              <View style={styles.listCard}>
                {summary?.recentPayments.map((p, index) => {
                  const isReversal = p.entryType === 'Reversal';
                  return (
                    <View
                      key={p.id}
                      style={[
                        styles.listRow,
                        index < summary.recentPayments.length - 1 &&
                          styles.listDivider,
                      ]}
                    >
                      <View style={styles.listLeft}>
                        <View
                          style={[
                            styles.codePill,
                            isReversal && { backgroundColor: Palette.danger },
                          ]}
                        >
                          <Text style={styles.codePillText}>{p.paymentCode}</Text>
                        </View>
                        <View style={styles.listTextWrap}>
                          <Text style={styles.listTitle}>
                            {p.houseCode} • {p.tenantName}
                          </Text>
                          <Text style={styles.listSub}>
                            {formatShortDate(p.paymentDate)} • {p.paymentMethod} •
                            For {monthLabel(p.rentMonth, p.rentYear)}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={[
                          styles.paidAmount,
                          isReversal && { color: Palette.danger },
                        ]}
                      >
                        {formatINRFromPaise(p.amountReceivedPaise)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Palette.background },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 120,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: Palette.textMuted,
    marginBottom: 2,
  },
  headline: {
    fontSize: 28,
    fontWeight: '800',
    color: Palette.textPrimary,
    letterSpacing: -0.6,
  },
  accountButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Palette.white,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadow.card,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
  },
  accountButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.navy,
  },
  pressed: { opacity: 0.85 },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.md,
    ...Shadow.card,
  },
  monthArrow: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Palette.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthCenter: { alignItems: 'center' },
  monthTitle: { fontSize: 16, fontWeight: '800', color: Palette.textPrimary },
  monthSub: { fontSize: 11, color: Palette.textMuted, marginTop: 1 },
  chipsRow: { gap: Spacing.sm, paddingBottom: Spacing.lg },
  chip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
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
  heroCard: {
    backgroundColor: Palette.navy,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadow.floatingBar,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  heroEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Palette.textOnDarkMuted,
  },
  rateBadge: {
    backgroundColor: Palette.navyMid,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  rateBadgeText: {
    color: Palette.blueHighlight,
    fontSize: 12,
    fontWeight: '800',
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.white,
    marginTop: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  heroAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: Palette.white,
    letterSpacing: -0.6,
  },
  heroDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textOnDarkMuted,
    marginTop: 2,
    marginBottom: Spacing.md,
  },
  heroActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  heroButton: {
    backgroundColor: Palette.white,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
  },
  heroButtonText: { color: Palette.navy, fontSize: 14, fontWeight: '700' },
  heroSecondaryButton: {
    backgroundColor: Palette.navyMid,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
  },
  heroSecondaryText: { color: Palette.white, fontSize: 14, fontWeight: '700' },
  progressTrack: {
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
    marginBottom: Spacing.lg,
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.pill,
    backgroundColor: Palette.blueHighlight,
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  heroMiniStat: { flex: 1 },
  heroStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.14)',
    marginHorizontal: Spacing.md,
  },
  heroMiniLabel: { fontSize: 11, color: Palette.textOnDarkMuted },
  heroMiniValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Palette.white,
    marginTop: 2,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  kpiCard: {
    width: '48%',
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadow.card,
  },
  kpiIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: '800',
    color: Palette.textPrimary,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
    marginTop: 2,
  },
  quickRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xxl,
  },
  quickPill: {
    flex: 1,
    backgroundColor: Palette.white,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.sm + 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadow.card,
  },
  quickPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.navy,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: Palette.textPrimary },
  sectionAction: { fontSize: 13, fontWeight: '700', color: Palette.blueAccent },
  listCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadow.card,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  listDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  listLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  listTextWrap: { flex: 1 },
  codePill: {
    backgroundColor: Palette.navy,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  codePillText: { color: Palette.white, fontSize: 11, fontWeight: '800' },
  listTitle: { fontSize: 14, fontWeight: '700', color: Palette.textPrimary },
  listSub: { fontSize: 12, color: Palette.textSecondary, marginTop: 1 },
  pendingAmount: { fontSize: 14, fontWeight: '800', color: Palette.danger },
  paidAmount: { fontSize: 14, fontWeight: '800', color: Palette.success },
  centerBox: { paddingVertical: 60, alignItems: 'center', gap: Spacing.md },
  centerText: { fontSize: 14, color: Palette.textSecondary },
  errorCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.sm,
  },
  errorTitle: { fontSize: 16, fontWeight: '800', color: Palette.textPrimary },
  errorText: { fontSize: 13, color: Palette.textSecondary, textAlign: 'center' },
  retryButton: {
    marginTop: Spacing.sm,
    backgroundColor: Palette.navy,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
  },
  retryText: { color: Palette.white, fontSize: 13, fontWeight: '700' },
  emptyCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: Palette.textPrimary },
  emptySubtitle: {
    fontSize: 13,
    color: Palette.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
});
