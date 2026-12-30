import type { Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { VehicleName } from '@/components/scene/art';
import { Vehicle } from '@/components/scene/vehicle';
import { Icon, Sheet, Tap, Text } from '@/components/ui';
import { colors, radius, space } from '@/constants/theme';
import { SKIES } from '@/lib/sky';

/** Which side of the ride are you on? */
export function PostSheet({
  visible,
  onClose,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (href: Href) => void;
}) {
  return (
    <Sheet visible={visible} title="What are you posting?" onClose={onClose}>
      <Choice
        vehicle="cab"
        sky={SKIES.day.color}
        title="I have seats"
        detail="You’re driving, or a cab is booked."
        onPress={() => onPick('/offer-ride')}
      />
      <Choice
        vehicle="waver"
        sky={SKIES.dusk.color}
        title="I need a seat"
        detail="Tell people where you’re headed."
        onPress={() => onPick('/looking-for-ride')}
      />
    </Sheet>
  );
}

function Choice({
  vehicle,
  sky,
  title,
  detail,
  onPress,
}: {
  vehicle: VehicleName;
  sky: string;
  title: string;
  detail: string;
  onPress: () => void;
}) {
  return (
    <Tap accessibilityLabel={`${title}. ${detail}`} onPress={onPress} style={styles.choice}>
      <View style={[styles.scene, { backgroundColor: sky }]}>
        <View style={styles.road} />
        <Vehicle name={vehicle} width={vehicle === 'waver' ? 38 : 90} style={styles.vehicle} />
      </View>
      <View style={styles.copy}>
        <Text variant="heading">{title}</Text>
        <Text variant="small" color="soft">
          {detail}
        </Text>
      </View>
      <Icon name="arrow-forward" size={20} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingRight: space.lg,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.well,
  },
  scene: { width: 112, height: 96, alignItems: 'center', justifyContent: 'flex-end' },
  road: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 16,
    backgroundColor: colors.road,
  },
  vehicle: { marginBottom: 7 },
  copy: { flex: 1, gap: 2 },
});
