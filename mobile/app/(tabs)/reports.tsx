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
import { fetchHouses } from '@/services/houseService';
import { fetchMonthlyReport } from '@/services/reportService';
import { useAuthStore } from '@/store/useAuthStore';
import { MONTH_NAMES, monthLabel } from '@/types/finance';
import { House } from '@/types/house';
import { MonthlyReportSummary } from '@/types/report';
import { formatINRFromPaise, formatShortDate } from '@/utils/format';

export default function ReportsScreen() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const now = new Date();

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [houseId, setHouseId] = useState<string | undefined>(undefined);
  const [houses, setHouses] = useState<House[]>([]);
  const [report, setReport] = useState<MonthlyReportSummary | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (isRefresh = false) => {
      if (!isAuthenticated) {
        setReport(null);
        setLoading(false);
        setRefreshing(false);
        setError('Sign in to view monthly financial reports.');
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const [reportData, houseList] = await Promise.all([
          fetchMonthlyReport({
            month,
            year,
            ...(houseId ? { houseId } : {}),
          }),
          fetchHouses(),
        ]);
        setReport(reportData);
        setHouses(houseList.filter((h) => h.status !== 'Archived'));
      } catch (err) {
        setError(extractApiError(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAuthenticated, month, year, houseId],
  );

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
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

  const totals = report?.totals;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={Palette.navy}
          />
        }
      >
        <Text style={styles.title}>Reports</Text>
        <Text style={styles.subtitle}>
          Monthly financial summaries calculated from live Firestore records
        </Text>

        {/* Month / Year Switcher */}
        <View style={styles.monthBar}>
          <Pressable onPress={() => shiftMonth(-1)} style={styles.monthArrow}>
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
          <Text style={styles.monthTitle}>
            {MONTH_NAMES[month - 1]} {year}
          </Text>
          <Pressable onPress={() => shiftMonth(1)} style={styles.monthArrow}>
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
        {houses.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <Pressable
              onPress={() => setHouseId(undefined)}
              style={[
                styles.chip,
                !houseId ? styles.chipActive : styles.chipInactive,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  !houseId ? styles.chipTextActive : styles.chipTextInactive,
                ]}
              >
                All Houses
              </Text>
            </Pressable>
            {houses.map((h) => {
              const active = houseId === h.id;
              return (
                <Pressable
                  key={h.id}
                  onPress={() => setHouseId(h.id)}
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

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Palette.navy} />
          </View>
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorTitle}>Unable to load report</Text>
            <Text style={styles.bodyText}>{error}</Text>
            <Pressable style={styles.retryBtn} onPress={() => load()}>
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Summary Card */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryHeading}>
                Summary • {monthLabel(month, year)}
              </Text>

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Total Rent Expected</Text>
                <Text style={styles.summaryVal}>
                  {formatINRFromPaise(totals?.totalExpectedPaise ?? 0)}
                </Text>
              </View>
              <View style={styles.divider} />

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Total Rent Collected</Text>
                <Text style={[styles.summaryVal, { color: Palette.success }]}>
                  {formatINRFromPaise(totals?.totalCollectedPaise ?? 0)}
                </Text>
              </View>
              <View style={styles.divider} />

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Pending Balance</Text>
                <Text style={[styles.summaryVal, { color: Palette.danger }]}>
                  {formatINRFromPaise(totals?.totalPendingPaise ?? 0)}
                </Text>
              </View>

              <View style={styles.statusCountsRow}>
                <CountPill label="Paid" count={totals?.paidCount ?? 0} bg={Palette.successSoft} color="#166534" />
                <CountPill label="Partial" count={totals?.partialCount ?? 0} bg={Palette.warningSoft} color="#92400E" />
                <CountPill label="Pending" count={totals?.pendingCount ?? 0} bg={Palette.blueSoft} color={Palette.blueAccent} />
                <CountPill label="Overdue" count={totals?.overdueCount ?? 0} bg={Palette.dangerSoft} color={Palette.danger} />
              </View>
            </View>

            {/* Export Centre Card */}
            <Link href="/exports" asChild>
              <Pressable style={styles.exportCard}>
                <View style={styles.exportIcon}>
                  <SymbolView
                    name={{
                      ios: 'doc.richtext.fill',
                      android: 'table_view',
                      web: 'table_view',
                    }}
                    size={24}
                    tintColor={Palette.blueHighlight}
                  />
                </View>
                <View style={styles.exportTextWrap}>
                  <Text style={styles.exportTitle}>Open Export Centre</Text>
                  <Text style={styles.exportSub}>
                    Download & share Excel (6 worksheets), A4 PDF, and Word (.docx)
                    reports on Android.
                  </Text>
                </View>
                <SymbolView
                  name={{
                    ios: 'chevron.right',
                    android: 'chevron_right',
                    web: 'chevron_right',
                  }}
                  size={20}
                  tintColor={Palette.white}
                />
              </Pressable>
            </Link>

            {/* Rent Records Breakdown */}
            <Text style={styles.sectionTitle}>Monthly Rent Records</Text>
            {report && report.rentRecords.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.bodyText}>
                  No rent records found for {monthLabel(month, year)}.
                </Text>
              </View>
            ) : (
              <View style={styles.list}>
                {report?.rentRecords.map((r) => (
                  <View key={r.id} style={styles.recordCard}>
                    <View style={styles.recordTop}>
                      <Text style={styles.recordTitle}>
                        {r.houseCode} • {r.tenantName}
                      </Text>
                      <Text style={styles.recordStatus}>{r.paymentStatus}</Text>
                    </View>
                    <Text style={styles.recordSub}>
                      Due {formatShortDate(r.dueDate)} • {r.rentRecordCode}
                    </Text>
                    <View style={styles.recordAmounts}>
                      <Text style={styles.metaText}>
                        Rent {formatINRFromPaise(r.rentAmountPaise)}
                      </Text>
                      <Text style={styles.metaText}>
                        Paid {formatINRFromPaise(r.amountPaidPaise)}
                      </Text>
                      <Text style={styles.balanceText}>
                        Bal {formatINRFromPaise(r.remainingBalancePaise)}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function CountPill({
  label,
  count,
  bg,
  color,
}: {
  label: string;
  count: number;
  bg: string;
  color: string;
}) {
  return (
    <View style={[styles.countPill, { backgroundColor: bg }]}>
      <Text style={[styles.countNum, { color }]}>{count}</Text>
      <Text style={[styles.countLabel, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Palette.background },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 120,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: Palette.textPrimary,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textSecondary,
    marginTop: 2,
    marginBottom: Spacing.lg,
  },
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
  monthTitle: { fontSize: 16, fontWeight: '800', color: Palette.textPrimary },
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
  summaryCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.lg,
    ...Shadow.card,
  },
  summaryHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: Palette.textPrimary,
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  summaryLabel: { fontSize: 14, color: Palette.textSecondary },
  summaryVal: { fontSize: 16, fontWeight: '800', color: Palette.navy },
  divider: { height: 1, backgroundColor: Palette.border },
  statusCountsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  countPill: {
    flex: 1,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  countNum: { fontSize: 16, fontWeight: '800' },
  countLabel: { fontSize: 11, fontWeight: '700', marginTop: 1 },
  exportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Palette.navy,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    ...Shadow.floatingBar,
  },
  exportIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.lg,
    backgroundColor: Palette.navyMid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportTextWrap: { flex: 1 },
  exportTitle: { fontSize: 15, fontWeight: '800', color: Palette.white },
  exportSub: {
    fontSize: 12,
    lineHeight: 17,
    color: Palette.textOnDarkMuted,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Palette.textPrimary,
    marginBottom: Spacing.md,
  },
  list: { gap: Spacing.md },
  recordCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadow.card,
  },
  recordTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  recordTitle: { fontSize: 15, fontWeight: '800', color: Palette.textPrimary },
  recordStatus: { fontSize: 12, fontWeight: '700', color: Palette.blueAccent },
  recordSub: { fontSize: 12, color: Palette.textSecondary, marginBottom: Spacing.sm },
  recordAmounts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  metaText: { fontSize: 12, fontWeight: '600', color: Palette.textSecondary },
  balanceText: { fontSize: 13, fontWeight: '800', color: Palette.navy },
  centerBox: { paddingVertical: 60, alignItems: 'center' },
  card: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  errorTitle: { fontSize: 16, fontWeight: '800', color: Palette.textPrimary },
  bodyText: { fontSize: 13, color: Palette.textSecondary, textAlign: 'center' },
  retryBtn: {
    marginTop: Spacing.sm,
    backgroundColor: Palette.navy,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
  },
  retryText: { color: Palette.white, fontSize: 13, fontWeight: '700' },
});
