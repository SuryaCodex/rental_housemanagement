import { AppIcon as SymbolView } from '@/components/AppIcon';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';

type ModulePreviewScreenProps = {
  title: string;
  phaseLabel: string;
  description: string;
  iconAndroid: string;
  iconIos: string;
  plannedFeatures: string[];
};

export function ModulePreviewScreen({
  title,
  phaseLabel,
  description,
  iconAndroid,
  iconIos,
  plannedFeatures,
}: ModulePreviewScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View style={styles.iconBadge}>
            <SymbolView
              name={{
                ios: iconIos as 'house.fill',
                android: iconAndroid as 'home',
                web: iconAndroid as 'home',
              }}
              size={24}
              tintColor={Palette.white}
            />
          </View>
          <View style={styles.phasePill}>
            <Text style={styles.phasePillText}>{phaseLabel}</Text>
          </View>
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>

        <View style={styles.card}>
          <Text style={styles.cardHeading}>Planned Scope</Text>
          {plannedFeatures.map((item) => (
            <View key={item} style={styles.featureRow}>
              <View style={styles.bullet} />
              <Text style={styles.featureText}>{item}</Text>
            </View>
          ))}
        </View>

        <View style={styles.noticeCard}>
          <SymbolView
            name={{
              ios: 'info.circle.fill',
              android: 'info',
              web: 'info',
            }}
            size={20}
            tintColor={Palette.blueAccent}
          />
          <Text style={styles.noticeText}>
            No hardcoded sample data is shown here. Real records from Firebase Cloud Firestore
            will populate this screen when {phaseLabel} is built.
          </Text>
        </View>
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
    paddingTop: Spacing.lg,
    paddingBottom: 120,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: Palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phasePill: {
    backgroundColor: Palette.blueSoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
  },
  phasePillText: {
    color: Palette.blueAccent,
    fontSize: 13,
    fontWeight: '700',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Palette.textPrimary,
    letterSpacing: -0.5,
    marginBottom: Spacing.sm,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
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
  cardHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: Spacing.md,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  bullet: {
    width: 7,
    height: 7,
    borderRadius: Radius.pill,
    backgroundColor: Palette.blueAccent,
    marginTop: 7,
    marginRight: Spacing.md,
  },
  featureText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: Palette.textSecondary,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    backgroundColor: Palette.blueSoft,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: Palette.navyMid,
    fontWeight: '500',
  },
});
