/**
 * Centralized Design Tokens for Rental House Manager.
 *
 * Palette follows Section 16 of the Master Prompt:
 * - Navy Blue primary surfaces & active elements
 * - White cards and clean high-contrast typography
 * - Light Grey soft canvas background
 * - Subtle Blue highlights & interactive accents
 *
 * Layout rhythm (floating pill tab bar, dark hero card, rounded search + filter
 * button, pill category chips, 2-column feature cards) is inspired by the
 * provided UI reference mockup.
 *
 * To switch palettes later, update only this file.
 */

export const Palette = {
  // Primary Navy & Accents
  navy: '#0B1F3A',
  navyDark: '#071528',
  navyMid: '#153156',
  blueAccent: '#2563EB',
  blueSoft: '#DBEAFE',
  blueHighlight: '#60A5FA',

  // Neutrals
  white: '#FFFFFF',
  background: '#F4F6FA',
  surface: '#FFFFFF',
  surfaceMuted: '#EDF1F7',
  border: '#E2E8F0',

  // Text
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textOnDark: '#FFFFFF',
  textOnDarkMuted: '#CBD5E1',

  // Status
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const Shadow = {
  card: {
    shadowColor: '#0B1F3A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  floatingBar: {
    shadowColor: '#0B1F3A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 10,
  },
} as const;
