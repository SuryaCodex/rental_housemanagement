import { AppIcon as SymbolView } from '@/components/AppIcon';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';

const CHECKLIST_ITEMS = [
  { label: 'Phase 1: Folder structure, Expo Router & initial Android screen', done: true },
  { label: 'Phase 2: Firestore rules, indexes, storage rules & emulator config', done: true },
  { label: 'Phase 2: Firebase SDK, Zustand, Axios & Expo SecureStore installed', done: true },
  { label: 'Phase 2: Login, Register, Forgot Password, Settings & route guard', done: true },
  { label: 'Copy mobile/.env.example to mobile/.env and paste Firebase keys', done: false },
  { label: 'Install firebase-tools globally & verify Auth flow on Android', done: false },
  { label: 'Confirm Phase 2 to start Phase 3 (Express.js Backend API)', done: false },
];

export default function ChecklistModalScreen() {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.heading}>Phase 1 Setup Status</Text>
      <Text style={styles.subtext}>
        Verify the app loads cleanly in Expo Go on your Android phone before we begin
        Phase 2 (Firebase & Authentication).
      </Text>

      <View style={styles.card}>
        {CHECKLIST_ITEMS.map((item) => (
          <View key={item.label} style={styles.row}>
            <SymbolView
              name={{
                ios: item.done ? 'checkmark.circle.fill' : 'circle',
                android: item.done ? 'check_circle' : 'radio_button_unchecked',
                web: item.done ? 'check_circle' : 'radio_button_unchecked',
              }}
              size={22}
              tintColor={item.done ? Palette.success : Palette.textMuted}
            />
            <Text style={styles.itemText}>{item.label}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.background,
  },
  content: {
    padding: Spacing.xl,
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.textPrimary,
    marginBottom: Spacing.xs,
  },
  subtext: {
    fontSize: 14,
    lineHeight: 20,
    color: Palette.textSecondary,
    marginBottom: Spacing.xl,
  },
  card: {
    backgroundColor: Palette.white,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    ...Shadow.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  itemText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: Palette.textPrimary,
  },
});
