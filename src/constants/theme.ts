import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Zoomies design tokens.
 *
 * Every screen and component must pull color, spacing, radius and type from
 * here. No hard-coded hex values outside this file (except white/transparent
 * overlays that are intentionally scoped).
 */

export const colors = {
  /** App background — deep navy. */
  background: '#101827',
  /** Cards, sheets, elevated content. */
  surface: '#172235',
  /** Slightly lifted surface for nested elements. */
  surfaceRaised: '#1C2A40',
  /** Input fields sit a touch darker than cards. */
  input: '#131E30',
  /** Hairline borders and dividers. */
  border: '#2A374B',
  /** Emphasised border (focus, selected). */
  borderStrong: '#3D4F6B',

  /** Brand orange. */
  accent: '#F5A623',
  /** Pressed / darker orange. */
  accentPressed: '#D98F14',
  /** 12% orange — tinted chips, icon wells. */
  accentSoft: 'rgba(245, 166, 35, 0.12)',

  /** Primary text. */
  text: '#FFFFFF',
  /** Supporting text. */
  textSecondary: '#AAB4C3',
  /** Placeholders, timestamps, de-emphasised meta. */
  textMuted: '#7C8798',
  /** Text on orange / light surfaces. */
  textInverse: '#101827',

  success: '#3CCB8B',
  successSoft: 'rgba(60, 203, 139, 0.12)',
  danger: '#F26D6D',
  dangerSoft: 'rgba(242, 109, 109, 0.12)',
  info: '#5B9DFF',
  infoSoft: 'rgba(91, 157, 255, 0.12)',
  neutralSoft: 'rgba(170, 180, 195, 0.12)',

  /** Modal backdrops. */
  overlay: 'rgba(6, 10, 18, 0.72)',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

/** 4pt spacing scale. Use `spacing[4]`, never raw numbers. */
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
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 999,
} as const;

export const typography = {
  display: {
    fontFamily: fonts.extrabold,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -1.4,
  },
  h1: {
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 38,
    letterSpacing: -0.8,
  },
  h2: {
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  h3: {
    fontFamily: fonts.semibold,
    fontSize: 19,
    lineHeight: 26,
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
    fontSize: 14,
    lineHeight: 21,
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
  overline: {
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
} satisfies Record<string, TextStyle>;

export const shadows = {
  card: (Platform.select({
    ios: {
      shadowColor: colors.black,
      shadowOpacity: 0.22,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 3 },
    default: {},
  }) ?? {}) as ViewStyle,
  floating: (Platform.select({
    ios: {
      shadowColor: colors.black,
      shadowOpacity: 0.35,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 12 },
    },
    android: { elevation: 8 },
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
  disabled: 0.45,
  pressed: 0.82,
} as const;

export const duration = {
  fast: 120,
  normal: 200,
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
