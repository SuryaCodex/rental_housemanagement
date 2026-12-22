import { Link, useFocusEffect } from 'expo-router';
import { AppIcon as SymbolView } from '@/components/AppIcon';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import {
  fetchAdvanceTransactions,
  fetchPayments,
  fetchRentRecords,
  reversePayment,
} from '@/services/financeService';
import { useAuthStore } from '@/store/useAuthStore';
import {
  AdvanceTransaction,
  PaymentRecord,
  RentPaymentStatus,
  RentRecord,
  monthLabel,
} from '@/types/finance';
import { formatINRFromPaise, formatShortDate } from '@/utils/format';

type LedgerTab = 'rent' | 'payments' | 'advance';

function statusBadgeColors(status: RentPaymentStatus) {
  switch (status) {
    case 'Paid':
      return { bg: Palette.successSoft, text: '#166534' };
    case 'Partially Paid':
      return { bg: Palette.warningSoft, text: '#92400E' };
    case 'Overdue':
      return { bg: Palette.dangerSoft, text: Palette.danger };
    default:
      return { bg: Palette.blueSoft, text: Palette.blueAccent };
  }
}

export default function RentHubScreen() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [tab, setTab] = useState<LedgerTab>('rent');
  const [rentRecords, setRentRecords] = useState<RentRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [advances, setAdvances] = useState<AdvanceTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (!isAuthenticated) {
      setLoading(false);
      setRefreshing(false);
      setError('Sign in to manage monthly rents, payments, and advances.');
      return;
    }

    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [rentData, paymentData, advanceData] = await Promise.all([
        fetchRentRecords(),
        fetchPayments(),
        fetchAdvanceTransactions(),
      ]);
      setRentRecords(rentData);
      setPayments(paymentData);
      setAdvances(advanceData);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      void loadAll();
    }, [loadAll]),
  );

  const handleReversePayment = (p: PaymentRecord) => {
    Alert.alert(
      'Reverse payment',
      `Create a reversal audit entry for ${p.paymentCode} (${formatINRFromPaise(p.amountReceivedPaise)})? Original payment is preserved in history.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reverse Entry',
          style: 'destructive',
          onPress: async () => {
            try {
              await reversePayment(p.id, {
                reason: 'Reversed from mobile Payment History screen',
              });
              await loadAll(true);
            } catch (err) {
              Alert.alert('Reversal Failed', extractApiError(err));
            }
          },
        },
      ],
    );
  };

  const primaryActionHref =
    tab === 'advance' ? '/rent/advance' : '/rent/create';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadAll(true)}
            tintColor={Palette.navy}
          />
        }
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Rent & Ledger</Text>
            <Text style={styles.subtitle}>Paise-safe monthly records & deposits</Text>
          </View>
          <Link href={primaryActionHref} asChild>
            <Pressable style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'plus', android: 'add', web: 'add' }}
                size={22}
                tintColor={Palette.white}
              />
            </Pressable>
          </Link>
        </View>

        {/* Segmented pill tabs matching the reference mockup */}
        <View style={styles.segmentedRow}>
          {(
            [
              { key: 'rent', label: 'Monthly Rent' },
              { key: 'payments', label: 'Payments' },
              { key: 'advance', label: 'Advance' },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setTab(item.key)}
                style={[styles.segment, active && styles.segmentActive]}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Palette.navy} />
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Unable to load ledger</Text>
            <Text style={styles.emptySubtitle}>{error}</Text>
            <Pressable style={styles.retryBtn} onPress={() => loadAll()}>
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        ) : tab === 'rent' ? (
          rentRecords.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No monthly rent records</Text>
              <Text style={styles.emptySubtitle}>
                Tap + above to generate a monthly rent record for an active tenant.
              </Text>
            </View>
          ) : (
            <View style={styles.list}>
              {rentRecords.map((r) => {
                const badge = statusBadgeColors(r.paymentStatus);
                return (
                  <View key={r.id} style={styles.card}>
                    <View style={styles.cardTop}>
                      <View style={styles.codeRow}>
                        <View style={styles.codePill}>
                          <Text style={styles.codeText}>{r.houseCode}</Text>
                        </View>
                        <Text style={styles.monthTag}>
                          {monthLabel(r.rentMonth, r.rentYear)}
                        </Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.statusText, { color: badge.text }]}>
                          {r.paymentStatus}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.cardTitle}>{r.tenantName}</Text>
                    <Text style={styles.cardSub}>
                      {r.rentRecordCode} • Due {formatShortDate(r.dueDate)}
                    </Text>

                    <View style={styles.amountGrid}>
                      <View>
                        <Text style={styles.metaLabel}>Due</Text>
                        <Text style={styles.metaVal}>
                          {formatINRFromPaise(r.rentAmountPaise)}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.metaLabel}>Paid</Text>
                        <Text style={[styles.metaVal, { color: Palette.success }]}>
                          {formatINRFromPaise(r.amountPaidPaise)}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.metaLabel}>Balance</Text>
                        <Text style={[styles.metaVal, { color: Palette.navy }]}>
                          {formatINRFromPaise(r.remainingBalancePaise)}
                        </Text>
                      </View>
                    </View>

                    {r.remainingBalancePaise > 0 && (
                      <Link
                        href={{
                          pathname: '/rent/pay',
                          params: {
                            rentRecordId: r.id,
                            houseCode: r.houseCode,
                            tenantName: r.tenantName,
                            period: monthLabel(r.rentMonth, r.rentYear),
                            remainingRupees: String(r.remainingBalance),
                          },
                        }}
                        asChild
                      >
                        <Pressable style={styles.payButton}>
                          <Text style={styles.payButtonText}>Record Payment</Text>
                        </Pressable>
                      </Link>
                    )}
                  </View>
                );
              })}
            </View>
          )
        ) : tab === 'payments' ? (
          payments.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No payment history yet</Text>
              <Text style={styles.emptySubtitle}>
                Payments recorded against monthly rent will appear here permanently.
              </Text>
            </View>
          ) : (
            <View style={styles.list}>
              {payments.map((p) => {
                const isReversal = p.entryType === 'Reversal';
                return (
                  <View key={p.id} style={styles.card}>
                    <View style={styles.cardTop}>
                      <View style={styles.codeRow}>
                        <View
                          style={[
                            styles.codePill,
                            isReversal && { backgroundColor: Palette.danger },
                          ]}
                        >
                          <Text style={styles.codeText}>{p.paymentCode}</Text>
                        </View>
                        <Text style={styles.monthTag}>
                          For {monthLabel(p.rentMonth, p.rentYear)}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.payAmount,
                          isReversal && { color: Palette.danger },
                        ]}
                      >
                        {formatINRFromPaise(p.amountReceivedPaise)}
                      </Text>
                    </View>

                    <Text style={styles.cardTitle}>
                      {p.houseCode} • {p.tenantName}
                    </Text>
                    <Text style={styles.cardSub}>
                      Paid on {formatShortDate(p.paymentDate)} • {p.paymentMethod}
                      {p.referenceNumber ? ` • ${p.referenceNumber}` : ''}
                    </Text>
                    {p.notes ? <Text style={styles.noteText}>{p.notes}</Text> : null}

                    {!isReversal && (
                      <Pressable
                        onPress={() => handleReversePayment(p)}
                        style={styles.reverseLink}
                      >
                        <Text style={styles.reverseLinkText}>Create Reversal Entry</Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>
          )
        ) : advances.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No advance transactions</Text>
            <Text style={styles.emptySubtitle}>
              Tap + above to record additional advance, refund, or explicit adjustment.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {advances.map((a) => (
              <View key={a.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.codeRow}>
                    <View style={styles.codePill}>
                      <Text style={styles.codeText}>{a.transactionCode}</Text>
                    </View>
                    <Text style={styles.monthTag}>{a.type}</Text>
                  </View>
                  <Text style={styles.payAmount}>
                    Bal: {formatINRFromPaise(a.balanceAfterPaise)}
                  </Text>
                </View>

                <Text style={styles.cardTitle}>
                  {a.houseCode} • {a.tenantName}
                </Text>
                <Text style={styles.cardSub}>
                  {formatShortDate(a.transactionDate)}
                  {a.advanceReceivedPaise > 0
                    ? ` • Received ${formatINRFromPaise(a.advanceReceivedPaise)}`
                    : ''}
                  {a.refundPaise > 0
                    ? ` • Refund ${formatINRFromPaise(a.refundPaise)}`
                    : ''}
                  {a.adjustmentPaise > 0
                    ? ` • Adjusted ${formatINRFromPaise(a.adjustmentPaise)}`
                    : ''}
                </Text>
                {a.notes ? <Text style={styles.noteText}>{a.notes}</Text> : null}
              </View>
            ))}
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
  title: { fontSize: 30, fontWeight: '800', color: Palette.textPrimary, letterSpacing: -0.6 },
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
  segmentedRow: {
    flexDirection: 'row',
    backgroundColor: Palette.white,
    borderRadius: Radius.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.xl,
  },
  segment: {
    flex: 1,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: Palette.navy },
  segmentText: { fontSize: 13, fontWeight: '700', color: Palette.textSecondary },
  segmentTextActive: { color: Palette.white },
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
    gap: Spacing.sm,
  },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexShrink: 1 },
  codePill: {
    backgroundColor: Palette.navy,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  codeText: { color: Palette.white, fontSize: 11, fontWeight: '800' },
  monthTag: { fontSize: 12, fontWeight: '700', color: Palette.blueAccent },
  statusBadge: { paddingHorizontal: Spacing.md, paddingVertical: 4, borderRadius: Radius.pill },
  statusText: { fontSize: 11, fontWeight: '700' },
  cardTitle: { fontSize: 17, fontWeight: '800', color: Palette.textPrimary },
  cardSub: { fontSize: 13, color: Palette.textSecondary, marginTop: 2 },
  noteText: { fontSize: 12, color: Palette.textMuted, marginTop: 6, fontStyle: 'italic' },
  amountGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  metaLabel: { fontSize: 11, color: Palette.textMuted },
  metaVal: { fontSize: 15, fontWeight: '800', color: Palette.textPrimary, marginTop: 2 },
  payButton: {
    marginTop: Spacing.md,
    backgroundColor: Palette.blueAccent,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.sm + 2,
    alignItems: 'center',
  },
  payButtonText: { color: Palette.white, fontSize: 13, fontWeight: '700' },
  payAmount: { fontSize: 15, fontWeight: '800', color: Palette.navy },
  reverseLink: { alignSelf: 'flex-start', marginTop: Spacing.sm },
  reverseLinkText: { fontSize: 12, fontWeight: '700', color: Palette.danger },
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
  emptySubtitle: { fontSize: 13, color: Palette.textSecondary, textAlign: 'center', lineHeight: 19 },
  retryBtn: {
    marginTop: Spacing.sm,
    backgroundColor: Palette.navy,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
  },
  retryText: { color: Palette.white, fontSize: 13, fontWeight: '700' },
});
