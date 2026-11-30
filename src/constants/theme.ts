import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Zoomies tokens. Screens pull colour, type, spacing and radius from here.
 */

export const colors = {
  background: '#F5F7FB',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  input: '#FFFFFF',
  border: '#E3E7EF',
  borderStrong: '#C5CEDD',

  accent: '#2251E8',
  accentPressed: '#1A3FB8',
  accentSoft: '#EAF0FF',

  yellow: '#FFC629',
  yellowPressed: '#E0A800',
  yellowInk: '#8A6400',
  yellowSoft: '#FFF6D6',

  text: '#13161F',
  textSecondary: '#5F6675',
  textMuted: '#5F6675',
  textInverse: '#FFFFFF',

  success: '#8A6400',
  successSoft: '#FFF6D6',
  danger: '#D93636',
  dangerSoft: '#FDECEC',
  info: '#2251E8',
  infoSoft: '#EAF0FF',
  warning: '#8A6400',
  warningSoft: '#FFF6D6',
  neutralSoft: 'rgba(19, 22, 31, 0.06)',

  offer: '#2251E8',
  looking: '#8A6400',

  overlay: 'rgba(19, 22, 31, 0.46)',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#13161F',
} as const;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;

export const typography = {
  display: {
    fontFamily: fonts.extrabold,
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -0.8,
  },
  h1: {
    fontFamily: fonts.extrabold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.6,
  },
  h2: {
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.4,
  },
  h3: {
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  route: {
    fontFamily: fonts.semibold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  routeSm: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 24,
  },
  bodyStrong: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 24,
  },
  bodySm: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 16,
  },
  meta: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
  },
  overline: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
} satisfies Record<string, TextStyle>;

const cardShadow = (Platform.select({
  ios: {
    shadowColor: colors.black,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  android: { elevation: 2 },
  default: {
    boxShadow: '0 4px 12px rgba(19, 22, 31, 0.06)',
  },
}) ?? {}) as ViewStyle;

export const shadows = {
  card: cardShadow,
  floating: (Platform.select({
    ios: {
      shadowColor: colors.black,
      shadowOpacity: 0.12,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 6 },
    default: {
      boxShadow: '0 8px 24px rgba(19, 22, 31, 0.12)',
    },
  }) ?? {}) as ViewStyle,
} as const;

export const layout = {
  screenPadding: spacing[5],
  maxContentWidth: 560,
  tabBarHeight: 56,
  minTouchTarget: 44,
} as const;

export const opacity = {
  disabled: 0.4,
  pressed: 0.6,
} as const;

export const duration = {
  fast: 120,
  normal: 180,
} as const;

export const theme = {
  colors,
  fonts,
  spacing,
  radius,
  typography,
  shadows,
  layout,
  opacity,
  duration,
} as const;
