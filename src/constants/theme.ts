import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Zoomies tokens. Screens pull colour, type, spacing and radius from here.
 */

export const colors = {
  background: '#F3EEE6',
  surface: '#FFFCF8',
  surfaceRaised: '#FFFCF8',
  input: '#FFFCF8',
  border: '#E0D5C6',
  borderStrong: '#C9B8A4',

  accent: '#C43222',
  accentPressed: '#A3281C',
  accentSoft: 'rgba(210, 59, 42, 0.10)',

  text: '#1C1612',
  textSecondary: '#5E554C',
  textMuted: '#6B5F54',
  textInverse: '#FFFCF8',

  success: '#1F7A4D',
  successSoft: 'rgba(31, 122, 77, 0.12)',
  danger: '#7A1F16',
  dangerSoft: 'rgba(122, 31, 22, 0.10)',
  info: '#24557A',
  infoSoft: 'rgba(36, 85, 122, 0.12)',
  warning: '#8A5A12',
  warningSoft: 'rgba(138, 90, 18, 0.12)',
  neutralSoft: 'rgba(94, 85, 76, 0.08)',

  offer: '#1F7A4D',
  looking: '#24557A',

  overlay: 'rgba(28, 22, 18, 0.46)',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#1C1612',
} as const;

export const fonts = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  extrabold: 'Figtree_700Bold',
  serif: 'Fraunces_600SemiBold',
  serifBold: 'Fraunces_700Bold',
  mono: 'IBMPlexMono_500Medium',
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
  xs: 2,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 20,
  full: 999,
} as const;

export const typography = {
  display: {
    fontFamily: fonts.serifBold,
    fontSize: 44,
    lineHeight: 52,
    letterSpacing: -0.8,
  },
  h1: {
    fontFamily: fonts.serifBold,
    fontSize: 34,
    lineHeight: 42,
    letterSpacing: -0.6,
  },
  h2: {
    fontFamily: fonts.serif,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.4,
  },
  h3: {
    fontFamily: fonts.semibold,
    fontSize: 20,
    lineHeight: 28,
  },
  route: {
    fontFamily: fonts.serif,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  routeSm: {
    fontFamily: fonts.serif,
    fontSize: 17,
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
    lineHeight: 18,
  },
  meta: {
    fontFamily: fonts.mono,
    fontSize: 13,
    lineHeight: 18,
  },
  overline: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
} satisfies Record<string, TextStyle>;

export const shadows = {
  card: {} as ViewStyle,
  floating: (Platform.select({
    ios: {
      shadowColor: colors.black,
      shadowOpacity: 0.12,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 6 },
    default: {},
  }) ?? {}) as ViewStyle,
} as const;

export const layout = {
  screenPadding: spacing[5],
  maxContentWidth: 560,
  tabBarHeight: 64,
  minTouchTarget: 44,
} as const;

export const opacity = {
  disabled: 0.4,
  pressed: 0.6,
} as const;

export const duration = {
  fast: 160,
  normal: 240,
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
