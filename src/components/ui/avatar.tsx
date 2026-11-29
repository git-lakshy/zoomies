import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';

import { Text } from './text';

const PALETTES = [
  { background: colors.accentSoft, foreground: colors.accent },
  { background: colors.infoSoft, foreground: colors.info },
  { background: colors.successSoft, foreground: colors.success },
  { background: colors.dangerSoft, foreground: colors.danger },
] as const;

export interface AvatarProps {
  name?: string;
  uri?: string | null;
  size?: number;
  /** Orange ring — used for the current user or highlighted hosts. */
  ring?: boolean;
}

function initialsOf(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (parts.length === 0) return '?';
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('');
}

function paletteFor(name?: string) {
  const source = name ?? '';
  let hash = 0;
  for (let index = 0; index < source.length; index += 1) {
    hash = (hash * 31 + source.charCodeAt(index)) % 997;
  }
  return PALETTES[hash % PALETTES.length] ?? PALETTES[0];
}

export function Avatar({ name, uri, size = 44, ring = false }: AvatarProps) {
  const palette = paletteFor(name);
  const ringStyle = ring
    ? { borderWidth: 2, borderColor: colors.accent }
    : { borderWidth: 1, borderColor: colors.border };

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.surfaceRaised,
          },
          ringStyle,
        ]}
        contentFit="cover"
        transition={150}
        accessibilityLabel={name ? `${name} profile photo` : 'Profile photo'}
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.background,
        },
        ringStyle,
      ]}
      accessibilityLabel={name ? `${name} profile photo` : 'Profile photo'}
    >
      <Text
        style={{
          fontFamily: fonts.bold,
          fontSize: Math.round(size * 0.36),
          color: palette.foreground,
        }}
      >
        {initialsOf(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
