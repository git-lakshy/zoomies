import { StyleSheet, Text as RNText, View } from 'react-native';

import { APP } from '@/constants/config';
import { colors, fonts } from '@/constants/theme';

export interface LogoProps {
  /** Size of the orange square mark in px. */
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
  wordmarkSize?: number;
}

/**
 * Brand mark: orange rounded square with a bold Z.
 * Wordmark and tagline are opt-in so the mark can be used alone (splash, header).
 */
export function Logo({
  size = 80,
  showWordmark = false,
  showTagline = false,
  wordmarkSize = 40,
}: LogoProps) {
  const mark = (
    <View
      style={[
        styles.mark,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
        },
      ]}
      accessibilityLabel="Zoomies logo"
    >
      <RNText
        allowFontScaling={false}
        style={{
          fontFamily: fonts.extrabold,
          fontSize: Math.round(size * 0.6),
          lineHeight: Math.round(size * 0.7),
          color: colors.textInverse,
          letterSpacing: -2,
          includeFontPadding: false,
        }}
      >
        Z
      </RNText>
    </View>
  );

  if (!showWordmark && !showTagline) {
    return mark;
  }

  return (
    <View style={styles.lockup}>
      {mark}
      {showWordmark ? (
        <RNText
          allowFontScaling={false}
          style={[
            styles.wordmark,
            { fontSize: wordmarkSize, lineHeight: Math.round(wordmarkSize * 1.12) },
          ]}
        >
          {APP.name}
        </RNText>
      ) : null}
      {showTagline ? (
        <RNText style={styles.tagline}>{APP.tagline}</RNText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockup: {
    alignItems: 'center',
  },
  wordmark: {
    marginTop: 18,
    fontFamily: fonts.extrabold,
    letterSpacing: -1.8,
    color: colors.text,
    includeFontPadding: false,
  },
  tagline: {
    marginTop: 8,
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
