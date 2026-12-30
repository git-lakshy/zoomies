import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';

import { Text } from './text';

const FACES = ['#FFDD7A', '#FFC4D7', '#BDE4FA', '#BFE6C9', '#FFCBAE', '#D5DBE8'];

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (
    (words[0]?.[0] ?? '') + (words.length > 1 ? (words.at(-1)?.[0] ?? '') : '')
  ).toUpperCase();
}

/** The same student always gets the same colour. */
function faceFor(name: string): string {
  let sum = 0;
  for (const letter of name) sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
  return FACES[sum % FACES.length] ?? colors.line;
}

export function Avatar({
  name,
  uri,
  size = 44,
}: {
  name: string;
  uri?: string | null;
  size?: number;
}) {
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (uri) {
    return (
      <Image
        source={{ uri }}
        contentFit="cover"
        transition={120}
        accessibilityLabel={`Photo of ${name}`}
        style={[round, { backgroundColor: colors.line }]}
      />
    );
  }
  return (
    <View accessible={false} style={[styles.face, round, { backgroundColor: faceFor(name) }]}>
      <Text
        maxFontSizeMultiplier={1}
        style={{ fontFamily: fonts.bold, fontSize: size * 0.39, lineHeight: size * 0.5 }}
      >
        {initials(name) || '?'}
      </Text>
    </View>
  );
}

/** A few faces overlapping, for a ride with several people in it. */
export function AvatarStack({
  names,
  size = 30,
  max = 4,
}: {
  names: string[];
  size?: number;
  max?: number;
}) {
  const shown = names.slice(0, max);
  return (
    <View style={styles.stack} accessibilityLabel={names.join(', ')}>
      {shown.map((name, index) => (
        <View
          key={`${name}-${index}`}
          style={[styles.ring, { marginLeft: index ? -size * 0.32 : 0 }]}
        >
          <Avatar name={name} size={size} />
        </View>
      ))}
      {names.length > max ? (
        <Text variant="tiny" color="soft" style={styles.more}>
          +{names.length - max}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { alignItems: 'center', justifyContent: 'center' },
  stack: { flexDirection: 'row', alignItems: 'center' },
  ring: { borderRadius: 999, borderWidth: 2, borderColor: colors.card },
  more: { marginLeft: 5 },
});
