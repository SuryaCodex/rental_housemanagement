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
import { fetchTenantById, moveOutTenant } from '@/services/tenantService';
import { Tenancy, Tenant } from '@/types/tenant';
import { formatINRFromPaise, formatShortDate } from '@/utils/format';

export default function TenantDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [tenancies, setTenancies] = useState<Tenancy[]>([]);
  const [loading, setLoading] = useState(true);
  const [movingOut, setMovingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTenantById(id);
      setTenant(data.tenant);
      setTenancies(data.tenancies);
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

  const handleMoveOut = () => {
    if (!tenant) return;
    Alert.alert(
      'Move out tenant',
      `Mark ${tenant.fullName} (${tenant.tenantCode}) as moved out from ${tenant.houseCode}? House ${tenant.houseCode} will become Vacant, and all rental & payment history will be preserved.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Move Out',
          style: 'destructive',
          onPress: async () => {
            setMovingOut(true);
            try {
              await moveOutTenant(tenant.id, {
                moveOutDate: new Date().toISOString().slice(0, 10),
              });
              await load();
            } catch (err) {
              Alert.alert('Move Out Failed', extractApiError(err));
            } finally {
              setMovingOut(false);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.iconButton}>
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              size={22}
              tintColor={Palette.navy}
            />
          </Pressable>
          <Text style={styles.headerTitle}>Tenant Details</Text>
          {tenant ? (
            <Link href={`/tenants/edit/${tenant.id}`} asChild>
              <Pressable style={styles.iconButton}>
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
        ) : error || !tenant ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error ?? 'Tenant not found.'}</Text>
          </View>
        ) : (
          <>
            <View style={styles.heroCard}>
              <View style={styles.heroBadges}>
                <View style={styles.codePill}>
                  <Text style={styles.codeText}>{tenant.tenantCode}</Text>
                </View>
                <View style={styles.statusPill}>
                  <Text style={styles.statusPillText}>{tenant.occupancyStatus}</Text>
                </View>
              </View>
              <Text style={styles.heroName}>{tenant.fullName}</Text>
              <Text style={styles.heroSub}>
                {tenant.mobile}
                {tenant.email ? ` • ${tenant.email}` : ''}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Tenancy Summary</Text>
              <InfoRow label="House" value={`${tenant.houseCode} • ${tenant.houseName}`} />
              <InfoRow
                label="Agreed Monthly Rent"
                value={formatINRFromPaise(tenant.agreedMonthlyRentPaise)}
              />
              <InfoRow
                label="Initial Advance Paid"
                value={formatINRFromPaise(tenant.advancePaidPaise)}
              />
              <InfoRow label="Joining Date" value={formatShortDate(tenant.joiningDate)} />
              <InfoRow
                label="Move-Out Date"
                value={tenant.moveOutDate ? formatShortDate(tenant.moveOutDate) : 'Active'}
                last
              />
            </View>

            {tenant.notes ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Notes</Text>
                <Text style={styles.bodyText}>{tenant.notes}</Text>
              </View>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Tenancy History</Text>
              {tenancies.length === 0 ? (
                <Text style={styles.bodyText}>No tenancy history recorded.</Text>
              ) : (
                tenancies.map((item, idx) => (
                  <View
                    key={item.id}
                    style={[
                      styles.historyItem,
                      idx < tenancies.length - 1 && styles.historyBorder,
                    ]}
                  >
                    <View style={styles.historyTop}>
                      <Text style={styles.historyHouse}>
                        {item.houseCode} • {item.houseName}
                      </Text>
                      <Text style={styles.historyStatus}>{item.status}</Text>
                    </View>
                    <Text style={styles.historyMeta}>
                      {formatShortDate(item.joiningDate)} →{' '}
                      {item.moveOutDate ? formatShortDate(item.moveOutDate) : 'Present'} •{' '}
                      {formatINRFromPaise(item.agreedMonthlyRentPaise)}/mo
                    </Text>
                  </View>
                ))
              )}
            </View>

            {tenant.occupancyStatus === 'Active' && (
              <Pressable
                onPress={handleMoveOut}
                disabled={movingOut}
                style={[styles.moveOutButton, movingOut && styles.disabled]}
              >
                {movingOut ? (
                  <ActivityIndicator color={Palette.danger} />
                ) : (
                  <Text style={styles.moveOutText}>Record Move-Out</Text>
                )}
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <>
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
      {!last && <View style={styles.divider} />}
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Palette.background },
  content: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.xxxl },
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
  headerTitle: { fontSize: 18, fontWeight: '800', color: Palette.textPrimary },
  spacer: { width: 44 },
  heroCard: {
    backgroundColor: Palette.navy,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadow.floatingBar,
  },
  heroBadges: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  codePill: {
    backgroundColor: Palette.navyMid,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  codeText: { color: Palette.blueHighlight, fontSize: 12, fontWeight: '800' },
  statusPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  statusPillText: { color: Palette.white, fontSize: 12, fontWeight: '700' },
  heroName: { fontSize: 24, fontWeight: '800', color: Palette.white, marginBottom: 4 },
  heroSub: { fontSize: 14, color: Palette.textOnDarkMuted },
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
    gap: Spacing.md,
  },
  infoLabel: { fontSize: 14, color: Palette.textSecondary },
  infoValue: { fontSize: 14, fontWeight: '700', color: Palette.navy, flexShrink: 1, textAlign: 'right' },
  divider: { height: 1, backgroundColor: Palette.border },
  bodyText: { fontSize: 14, lineHeight: 20, color: Palette.textSecondary },
  historyItem: { paddingVertical: Spacing.sm },
  historyBorder: { borderBottomWidth: 1, borderBottomColor: Palette.border },
  historyTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  historyHouse: { fontSize: 14, fontWeight: '700', color: Palette.textPrimary },
  historyStatus: { fontSize: 12, fontWeight: '700', color: Palette.blueAccent },
  historyMeta: { fontSize: 13, color: Palette.textSecondary },
  moveOutButton: {
    backgroundColor: Palette.dangerSoft,
    borderRadius: Radius.pill,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moveOutText: { color: Palette.danger, fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  centerBox: { paddingVertical: 60, alignItems: 'center' },
  errorText: { fontSize: 14, color: Palette.danger, fontWeight: '600' },
});
