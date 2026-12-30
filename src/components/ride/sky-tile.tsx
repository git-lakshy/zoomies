import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { art, type VehicleName } from '@/components/scene/art';
import { Vehicle } from '@/components/scene/vehicle';
import { Text } from '@/components/ui/text';
import { colors, radius } from '@/constants/theme';
import { clockParts } from '@/lib/format';
import { hourOf, skyAt, sunHeight } from '@/lib/sky';
import type { TravelListing } from '@/types/domain';

const ROAD = 13;

export function vehicleFor(listing: TravelListing): VehicleName {
  if (listing.listingType === 'LOOKING') return 'waver';
  return listing.transportType === 'SHARED_CAB' ? 'cab' : 'car';
}

/**
 * When a ride leaves, drawn: the colour is the hour, and what stands on the road says whether it
 * is a cab, someone's own car, or a student who still needs a seat.
 */
export function SkyTile({
  time,
  day,
  vehicle,
  seed = 0,
  width = 102,
}: {
  time: string;
  day?: string;
  vehicle: VehicleName;
  /** Shifts the skyline so neighbours in a list differ. */
  seed?: number;
  width?: number;
}) {
  const hour = hourOf(time);
  const sky = skyAt(hour);
  const { clock, period } = clockParts(time);
  const ink = sky.text === 'ink' ? colors.ink : colors.white;
  const night = sky.name === 'night';
  const height = Math.max(0, sunHeight(hour));
  return (
    <View style={[styles.tile, { width, backgroundColor: sky.color }]}>
      <View
        style={[
          styles.disc,
          night ? styles.moon : styles.sun,
          { bottom: ROAD + (night ? 58 : 16 + height * 52) },
        ]}
      />
      <Image
        source={art.skyline}
        accessible={false}
        tintColor={sky.far}
        style={[styles.skyline, { left: -((seed * 67) % 180) }]}
      />
      <View style={styles.road} />
      <Vehicle
        name={vehicle}
        width={vehicle === 'waver' ? 33 : width * 0.78}
        style={vehicle === 'waver' ? styles.waver : styles.vehicle}
      />
      <Text variant="time" style={{ color: ink }}>
        {clock}
        <Text variant="tiny" style={{ color: ink }}>
          {' '}
          {period}
        </Text>
      </Text>
      {day ? (
        <Text variant="tiny" numberOfLines={1} style={{ color: ink }}>
          {day}
        </Text>
      ) : null}
    </View>
  );
}

/** The sky and vehicle alone, for rows in the inbox. */
export function SkyBadge({
  time,
  vehicle,
  size = 54,
}: {
  time: string;
  vehicle: VehicleName;
  size?: number;
}) {
  const sky = skyAt(hourOf(time));
  return (
    <View style={[styles.badge, { width: size, height: size, backgroundColor: sky.color }]}>
      <View style={[styles.road, { height: 9 }]} />
      <Vehicle
        name={vehicle}
        width={vehicle === 'waver' ? 25 : size * 0.86}
        style={{ marginBottom: vehicle === 'waver' ? 6 : 3 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { overflow: 'hidden', paddingTop: 13, paddingLeft: 12, paddingRight: 6 },
  disc: { position: 'absolute', right: 11, width: 24, height: 24, borderRadius: 12 },
  sun: { backgroundColor: '#FFF3C4' },
  moon: { backgroundColor: '#F6EBCB', width: 17, height: 17 },
  skyline: { position: 'absolute', bottom: ROAD, width: 293, height: 55 },
  road: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: ROAD,
    backgroundColor: colors.road,
  },
  vehicle: { position: 'absolute', left: 9, bottom: 4 },
  waver: { position: 'absolute', left: 32, bottom: ROAD - 3 },
  badge: {
    overflow: 'hidden',
    borderRadius: radius.md + 2,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
});
