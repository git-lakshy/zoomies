import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { Text } from './text';

const looks = {
  taxi: { fill: colors.taxiSoft, text: colors.taxiInk },
  sign: { fill: colors.signSoft, text: colors.sign },
  go: { fill: colors.goSoft, text: colors.go },
  stop: { fill: colors.stopSoft, text: colors.stop },
  plain: { fill: colors.well, text: colors.inkSoft },
};

export type TagTone = keyof typeof looks;

export function Tag({
  label,
  tone = 'plain',
  icon,
}: {
  label: string;
  tone?: TagTone;
  icon?: IconName;
}) {
  const look = looks[tone];
  return (
    <View style={[styles.tag, { backgroundColor: look.fill }]}>
      {icon ? <Icon name={icon} size={14} color={look.text} /> : null}
      <Text variant="tiny" numberOfLines={1} style={[styles.text, { color: look.text }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 24,
    paddingHorizontal: 9,
    borderRadius: radius.full,
  },
  text: { flexShrink: 1 },
});
