import type { TextStyle } from 'react-native';

/** Every colour, size and typeface in the app comes from this file. See docs/design.md. */

export const colors = {
  page: '#F1F2F5',
  card: '#FFFFFF',
  well: '#F1F2F5',
  line: '#E2E5EB',
  field: '#8A91A0',

  ink: '#15171C',
  inkSoft: '#4B515E',
  inkMuted: '#636A78',
  white: '#FFFFFF',

  taxi: '#FFC727',
  taxiDeep: '#F0B400',
  taxiSoft: '#FFF1C6',
  taxiInk: '#745200',

  sign: '#1E4BB0',
  signSoft: '#E6EDFB',
  go: '#127545',
  goSoft: '#DFF3E7',
  stop: '#C2302A',
  stopSoft: '#FDE9E7',

  road: '#2A2D36',
  scrim: 'rgba(21, 23, 28, 0.52)',
} as const;

export const fonts = {
  regular: 'AnekLatin_400Regular',
  medium: 'AnekLatin_500Medium',
  semibold: 'AnekLatin_600SemiBold',
  bold: 'AnekLatin_700Bold',
  heavy: 'AnekLatin_800ExtraBold',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, huge: 40 } as const;

export const radius = { sm: 10, md: 14, lg: 18, xl: 24, full: 999 } as const;

const figures: TextStyle = { fontVariant: ['tabular-nums'] };

export const type = {
  hero: { fontFamily: fonts.heavy, fontSize: 42, lineHeight: 48, letterSpacing: -1 },
  title: { fontFamily: fonts.heavy, fontSize: 31, lineHeight: 37, letterSpacing: -0.6 },
  heading: { fontFamily: fonts.bold, fontSize: 21, lineHeight: 26, letterSpacing: -0.2 },
  place: { fontFamily: fonts.bold, fontSize: 21, lineHeight: 24, letterSpacing: -0.2 },
  time: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 30, letterSpacing: -0.6, ...figures },
  price: { fontFamily: fonts.bold, fontSize: 21, lineHeight: 24, ...figures },
  body: { fontFamily: fonts.regular, fontSize: 16.5, lineHeight: 24 },
  strong: { fontFamily: fonts.semibold, fontSize: 16.5, lineHeight: 23 },
  label: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  small: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  tiny: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, ...figures },
} satisfies Record<string, TextStyle>;

/** Side gutter, tap target, and how wide content may grow on a tablet. */
export const layout = { gutter: 16, touch: 48, maxWidth: 600 } as const;

export const motion = { press: 110, quick: 180, sheet: 260 } as const;
