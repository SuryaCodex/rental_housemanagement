import { Tabs } from 'expo-router';
import { AppIcon as SymbolView } from '@/components/AppIcon';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Palette, Radius, Shadow, Spacing } from '@/constants/theme';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

type TabIconConfig = {
  ios: string;
  android: string;
  web: string;
  label: string;
};

const TAB_ICONS: Record<string, TabIconConfig> = {
  index: {
    ios: 'square.grid.2x2.fill',
    android: 'dashboard',
    web: 'dashboard',
    label: 'Dashboard',
  },
  houses: {
    ios: 'house.fill',
    android: 'home',
    web: 'home',
    label: 'Houses',
  },
  tenants: {
    ios: 'person.2.fill',
    android: 'group',
    web: 'group',
    label: 'Tenants',
  },
  rent: {
    ios: 'indianrupeesign.circle.fill',
    android: 'payments',
    web: 'payments',
    label: 'Rent',
  },
  reports: {
    ios: 'doc.text.fill',
    android: 'assessment',
    web: 'assessment',
    label: 'Reports',
  },
};

export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: TabBarProps) {
  const safeInsets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom || safeInsets.bottom, Spacing.md);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: bottomOffset }]}
    >
      <View style={styles.pillContainer}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const config = TAB_ICONS[route.name] ?? {
            ios: 'circle.fill',
            android: 'circle',
            web: 'circle',
            label: route.name,
          };

          const { options } = descriptors[route.key];

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? config.label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [
                styles.tabButton,
                isFocused && styles.tabButtonActive,
                pressed && !isFocused && styles.tabButtonPressed,
              ]}
            >
              <SymbolView
                name={{
                  ios: config.ios as 'circle.fill',
                  android: config.android as 'circle',
                  web: config.web as 'circle',
                }}
                size={22}
                tintColor={isFocused ? Palette.white : Palette.textMuted}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: Spacing.xl,
    right: Spacing.xl,
    alignItems: 'center',
  },
  pillContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Palette.white,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Palette.border,
    width: '100%',
    maxWidth: 360,
    ...Shadow.floatingBar,
    ...(Platform.OS === 'android' ? { elevation: 12 } : null),
  },
  tabButton: {
    width: 48,
    height: 48,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabButtonActive: {
    backgroundColor: Palette.navy,
  },
  tabButtonPressed: {
    backgroundColor: Palette.surfaceMuted,
  },
});
