import { useRouter } from 'expo-router';
import { AppIcon as SymbolView } from '@/components/AppIcon';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';
import { extractApiError } from '@/services/api';
import {
  ExportFormat,
  ExportScope,
  PdfReportType,
  downloadAndShareExport,
} from '@/services/exportService';
import { fetchHouses } from '@/services/houseService';
import { useAuthStore } from '@/store/useAuthStore';
import { MONTH_NAMES } from '@/types/finance';
import { House } from '@/types/house';

const SCOPES: { key: ExportScope; label: string; desc: string }[] = [
  {
    key: 'complete',
    label: 'Complete DB',
    desc: 'All houses, tenants, rent, advance & payments (including history).',
  },
  {
    key: 'house',
    label: 'Single House',
    desc: 'Filtered strictly to one selected rental house.',
  },
  {
    key: 'month',
    label: 'Month-wise',
    desc: 'Records for the chosen rental month and year.',
  },
  {
    key: 'year',
    label: 'Year-wise',
    desc: 'All rental records and payments for the chosen year.',
  },
];

const PDF_TYPES: { key: PdfReportType; label: string }[] = [
  { key: 'complete', label: 'Complete Report' },
  { key: 'summary', label: 'Financial Summary' },
  { key: 'house', label: 'House Report' },
  { key: 'tenant', label: 'Tenant Report' },
  { key: 'monthly', label: 'Monthly Rent' },
  { key: 'payments', label: 'Payment History' },
  { key: 'advance', label: 'Advance Deposits' },
];

export default function ExportCentreScreen() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const now = new Date();

  const [scope, setScope] = useState<ExportScope>('complete');
  const [houses, setHouses] = useState<House[]>([]);
  const [houseId, setHouseId] = useState('');
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [pdfType, setPdfType] = useState<PdfReportType>('complete');

  const [busyFormat, setBusyFormat] = useState<ExportFormat | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!isAuthenticated) return;
      try {
        const list = await fetchHouses();
        if (!active) return;
        setHouses(list);
        if (list.length > 0) setHouseId(list[0].id);
      } catch {
        // Non-blocking: complete/month/year exports still work
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleExport = async (format: ExportFormat) => {
    if (!isAuthenticated) {
      Alert.alert('Sign In Required', 'Please sign in before exporting reports.');
      return;
    }
    if (scope === 'house' && !houseId) {
      Alert.alert('Select a House', 'Please choose a house for individual house export.');
      return;
    }

    setBusyFormat(format);
    setStatusMessage(null);
    try {
      const result = await downloadAndShareExport({
        format,
        scope,
        houseId: scope === 'house' ? houseId : undefined,
        month: scope === 'month' ? month : undefined,
        year: scope === 'month' || scope === 'year' ? year : undefined,
        reportType: format === 'pdf' ? pdfType : undefined,
      });
      setStatusMessage(
        Platform.OS === 'web'
          ? `Downloaded ${result.filename}`
          : result.shared
            ? `Saved & opened Android Share for ${result.filename}`
            : `Saved to device cache: ${result.filename}`,
      );
    } catch (err) {
      Alert.alert('Export Failed', extractApiError(err));
    } finally {
      setBusyFormat(null);
    }
  };

  const activeScopeDesc = SCOPES.find((s) => s.key === scope)?.desc ?? '';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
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
          <Text style={styles.headerTitle}>Export Centre</Text>
          <View style={styles.spacer} />
        </View>

        <Text style={styles.subtitle}>
          Generate professionally formatted Excel (6 separate worksheets), A4 PDF,
          and Word (.docx) reports ready to save or share on Android.
        </Text>

        {/* Scope selector */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>1. Select Export Scope</Text>
          <View style={styles.scopeGrid}>
            {SCOPES.map((item) => {
              const active = scope === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setScope(item.key)}
                  style={[styles.scopeChip, active && styles.scopeChipActive]}
                >
                  <Text style={[styles.scopeText, active && styles.scopeTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.helperText}>{activeScopeDesc}</Text>

          {scope === 'house' && (
            <View style={styles.filterBlock}>
              <Text style={styles.label}>Choose House</Text>
              {houses.length === 0 ? (
                <Text style={styles.helperText}>No houses available yet.</Text>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsRow}
                >
                  {houses.map((h) => {
                    const active = houseId === h.id;
                    return (
                      <Pressable
                        key={h.id}
                        onPress={() => setHouseId(h.id)}
                        style={[styles.miniChip, active && styles.miniChipActive]}
                      >
                        <Text
                          style={[
                            styles.miniChipText,
                            active && styles.miniChipTextActive,
                          ]}
                        >
                          {h.houseCode} • {h.houseName}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          )}

          {(scope === 'month' || scope === 'year') && (
            <View style={styles.filterBlock}>
              <Text style={styles.label}>Select Year</Text>
              <View style={styles.stepperRow}>
                <Pressable
                  onPress={() => setYear((y) => Math.max(2000, y - 1))}
                  style={styles.stepBtn}
                >
                  <Text style={styles.stepBtnText}>−</Text>
                </Pressable>
                <Text style={styles.stepValue}>{year}</Text>
                <Pressable
                  onPress={() => setYear((y) => Math.min(2100, y + 1))}
                  style={styles.stepBtn}
                >
                  <Text style={styles.stepBtnText}>+</Text>
                </Pressable>
              </View>
            </View>
          )}

          {scope === 'month' && (
            <View style={styles.filterBlock}>
              <Text style={styles.label}>Select Month</Text>
              <View style={styles.stepperRow}>
                <Pressable
                  onPress={() => setMonth((m) => (m === 1 ? 12 : m - 1))}
                  style={styles.stepBtn}
                >
                  <Text style={styles.stepBtnText}>−</Text>
                </Pressable>
                <Text style={styles.stepValue}>{MONTH_NAMES[month - 1]}</Text>
                <Pressable
                  onPress={() => setMonth((m) => (m === 12 ? 1 : m + 1))}
                  style={styles.stepBtn}
                >
                  <Text style={styles.stepBtnText}>+</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>

        {/* Format Actions */}
        <Text style={styles.sectionHeading}>2. Download & Share</Text>

        {/* Excel Card (Highest Priority) */}
        <View style={styles.excelCard}>
          <View style={styles.formatTop}>
            <View style={styles.formatIconDark}>
              <SymbolView
                name={{ ios: 'tablecells.fill', android: 'table_view', web: 'table_view' }}
                size={24}
                tintColor={Palette.blueHighlight}
              />
            </View>
            <View style={styles.formatInfo}>
              <Text style={styles.excelTitle}>Excel Workbook (.xlsx)</Text>
              <Text style={styles.excelSub}>
                6 separate worksheets: House Details, Tenant Details, Monthly Rent
                Records, Advance Details, Payment History & Summary Report.
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => handleExport('excel')}
            disabled={busyFormat !== null}
            style={[styles.excelBtn, busyFormat !== null && styles.disabled]}
          >
            {busyFormat === 'excel' ? (
              <ActivityIndicator color={Palette.navy} />
            ) : (
              <Text style={styles.excelBtnText}>Export Excel (.xlsx)</Text>
            )}
          </Pressable>
        </View>

        {/* PDF Card */}
        <View style={styles.card}>
          <View style={styles.formatTop}>
            <View style={[styles.formatIcon, { backgroundColor: Palette.dangerSoft }]}>
              <SymbolView
                name={{ ios: 'doc.fill', android: 'picture_as_pdf', web: 'picture_as_pdf' }}
                size={22}
                tintColor={Palette.danger}
              />
            </View>
            <View style={styles.formatInfo}>
              <Text style={styles.formatTitle}>PDF Report (A4)</Text>
              <Text style={styles.formatSub}>
                Structured tables, totals, generated date, and page numbers.
              </Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
            style={{ marginBottom: Spacing.md }}
          >
            {PDF_TYPES.map((item) => {
              const active = pdfType === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setPdfType(item.key)}
                  style={[styles.miniChip, active && styles.miniChipActive]}
                >
                  <Text
                    style={[
                      styles.miniChipText,
                      active && styles.miniChipTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            onPress={() => handleExport('pdf')}
            disabled={busyFormat !== null}
            style={[styles.secondaryBtn, busyFormat !== null && styles.disabled]}
          >
            {busyFormat === 'pdf' ? (
              <ActivityIndicator color={Palette.white} />
            ) : (
              <Text style={styles.secondaryBtnText}>Export PDF (.pdf)</Text>
            )}
          </Pressable>
        </View>

        {/* Word Card */}
        <View style={styles.card}>
          <View style={styles.formatTop}>
            <View style={[styles.formatIcon, { backgroundColor: Palette.blueSoft }]}>
              <SymbolView
                name={{ ios: 'doc.text.fill', android: 'description', web: 'description' }}
                size={22}
                tintColor={Palette.blueAccent}
              />
            </View>
            <View style={styles.formatInfo}>
              <Text style={styles.formatTitle}>Word Document (.docx)</Text>
              <Text style={styles.formatSub}>
                Editable report with headings, separated tables & financial totals.
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => handleExport('word')}
            disabled={busyFormat !== null}
            style={[styles.secondaryBtn, busyFormat !== null && styles.disabled]}
          >
            {busyFormat === 'word' ? (
              <ActivityIndicator color={Palette.white} />
            ) : (
              <Text style={styles.secondaryBtnText}>Export Word (.docx)</Text>
            )}
          </Pressable>
        </View>

        {statusMessage ? (
          <View style={styles.successBanner}>
            <Text style={styles.successText}>{statusMessage}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Palette.background },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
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
  headerTitle: { fontSize: 18, fontWeight: '800', color: Palette.textPrimary },
  spacer: { width: 44 },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textSecondary,
    marginBottom: Spacing.xl,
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
    fontSize: 16,
    fontWeight: '800',
    color: Palette.textPrimary,
    marginBottom: Spacing.md,
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: Palette.textPrimary,
    marginBottom: Spacing.md,
  },
  scopeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  scopeChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  scopeChipActive: { backgroundColor: Palette.navy, borderColor: Palette.navy },
  scopeText: { fontSize: 13, fontWeight: '700', color: Palette.textSecondary },
  scopeTextActive: { color: Palette.white },
  helperText: { fontSize: 12, lineHeight: 18, color: Palette.textMuted },
  filterBlock: { marginTop: Spacing.lg },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: Spacing.sm,
  },
  chipsRow: { gap: Spacing.sm },
  miniChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  miniChipActive: {
    backgroundColor: Palette.blueAccent,
    borderColor: Palette.blueAccent,
  },
  miniChipText: { fontSize: 12, fontWeight: '700', color: Palette.textSecondary },
  miniChipTextActive: { color: Palette.white },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radius.lg,
    padding: Spacing.xs,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  stepBtn: {
    width: 44,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 20, fontWeight: '700', color: Palette.navy },
  stepValue: { fontSize: 16, fontWeight: '800', color: Palette.textPrimary },
  excelCard: {
    backgroundColor: Palette.navy,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadow.floatingBar,
  },
  formatTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  formatIconDark: {
    width: 48,
    height: 48,
    borderRadius: Radius.lg,
    backgroundColor: Palette.navyMid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formatIcon: {
    width: 46,
    height: 46,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formatInfo: { flex: 1 },
  excelTitle: { fontSize: 17, fontWeight: '800', color: Palette.white },
  excelSub: {
    fontSize: 12,
    lineHeight: 18,
    color: Palette.textOnDarkMuted,
    marginTop: 2,
  },
  excelBtn: {
    backgroundColor: Palette.white,
    borderRadius: Radius.pill,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  excelBtnText: { fontSize: 15, fontWeight: '800', color: Palette.navy },
  formatTitle: { fontSize: 16, fontWeight: '800', color: Palette.textPrimary },
  formatSub: { fontSize: 12, lineHeight: 17, color: Palette.textSecondary, marginTop: 2 },
  secondaryBtn: {
    backgroundColor: Palette.navy,
    borderRadius: Radius.pill,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700', color: Palette.white },
  disabled: { opacity: 0.6 },
  successBanner: {
    backgroundColor: Palette.successSoft,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginTop: Spacing.sm,
  },
  successText: { fontSize: 13, fontWeight: '700', color: '#166534' },
});
