import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Tap } from '@/components/ui/tap';
import { Text } from '@/components/ui/text';
import { colors, radius } from '@/constants/theme';
import { count } from '@/lib/format';

type SeatLook = 'free' | 'taken' | 'wanted';

const looks: Record<SeatLook, { fill: string; edge: string; dash: 'solid' | 'dashed' }> = {
  free: { fill: colors.taxi, edge: colors.ink, dash: 'solid' },
  taken: { fill: '#D3D8E1', edge: '#D3D8E1', dash: 'solid' },
  wanted: { fill: colors.signSoft, edge: colors.sign, dash: 'dashed' },
};

function Seat({ look }: { look: SeatLook }) {
  const { fill, edge, dash } = looks[look];
  const paint = { backgroundColor: fill, borderColor: edge, borderStyle: dash };
  return (
    <View style={styles.seat}>
      <View style={[styles.back, paint]} />
      <View style={[styles.cushion, paint]} />
    </View>
  );
}

/** A row of seats: yellow ones are free, grey ones are gone, dashed ones are wanted. */
export function SeatRow({
  total,
  free,
  wanted = false,
}: {
  total: number;
  free: number;
  wanted?: boolean;
}) {
  const label = wanted
    ? `Needs ${count(total, 'seat')}`
    : `${free} of ${count(total, 'seat')} free`;
  return (
    <View accessible accessibilityLabel={label} style={styles.row}>
      {Array.from({ length: total }, (_, index) => (
        <Seat key={index} look={wanted ? 'wanted' : index < total - free ? 'taken' : 'free'} />
      ))}
    </View>
  );
}

/** Where seats go in a car seen from above, nose to the right. Column 0 is the back row. */
function plan(total: number): { x: number; y: number }[] {
  const front = { x: 184, y: 20 };
  const row = (x: number, seats: number) =>
    seats === 3
      ? [20, 66, 112].map((y) => ({ x, y }))
      : seats === 2
        ? [30, 102].map((y) => ({ x, y }))
        : [];
  if (total <= 1) return [front];
  if (total === 2) return row(112, 2);
  if (total === 3) return row(112, 3);
  if (total === 4) return [...row(112, 3), front];
  if (total === 5) return [...row(118, 2), ...row(60, 2), front];
  return [...row(118, 3), ...row(60, 2), front];
}

/**
 * The car from above. Tap free seats to pick how many you need. Only the number is sent,
 * so the picked seats fill in order.
 */
export function SeatMap({
  total,
  taken = 0,
  picked,
  onPick,
  cab,
  driver,
  min = 0,
}: {
  total: number;
  taken?: number;
  picked: number;
  onPick: (seats: number) => void;
  cab: boolean;
  /** Shown on the driver's seat. */
  driver: string;
  min?: number;
}) {
  return (
    <View style={styles.garage}>
      <View style={[styles.car, { backgroundColor: cab ? colors.taxi : '#DDE3EC' }]}>
        <View style={[styles.bonnet, { backgroundColor: cab ? colors.taxiDeep : '#C9D1DE' }]} />
        <View style={styles.cabin} />
        <View style={styles.windscreen} />
        <View style={styles.rearGlass} />
        <View style={[styles.place, styles.driver]}>
          <Text variant="tiny" color="white" numberOfLines={1}>
            {driver}
          </Text>
        </View>
        {plan(total).map((spot, index) => {
          const gone = index < taken;
          const mine = !gone && index < taken + picked;
          return (
            <Tap
              key={`${spot.x}-${spot.y}`}
              depth={0.88}
              disabled={gone}
              accessibilityLabel={
                gone
                  ? 'Seat taken'
                  : mine
                    ? 'Seat picked, tap to drop it'
                    : 'Free seat, tap to pick it'
              }
              accessibilityState={{ disabled: gone, selected: mine }}
              onPress={() => onPick(mine ? Math.max(min, picked - 1) : picked + 1)}
              hitSlop={5}
              style={[
                styles.place,
                { left: spot.x, top: spot.y },
                gone ? styles.gone : mine ? styles.mine : styles.open,
              ]}
            >
              <View
                style={[
                  styles.rest,
                  { backgroundColor: gone ? '#B9C0CC' : mine ? colors.taxiDeep : '#D3D8E1' },
                ]}
              />
              {gone ? <Icon name="person" size={17} color="#8D95A3" /> : null}
              {mine ? <Icon name="checkmark" size={21} color={colors.ink} /> : null}
              {!gone && !mine ? <Icon name="add" size={19} color={colors.inkMuted} /> : null}
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  seat: { width: 19, alignItems: 'center' },
  back: {
    width: 13,
    height: 11,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  cushion: { width: 19, height: 8, borderWidth: 1.5, borderRadius: 3.5 },
  garage: { alignItems: 'center' },
  car: {
    width: 296,
    height: 172,
    borderRadius: 52,
    borderTopLeftRadius: 38,
    borderBottomLeftRadius: 38,
  },
  bonnet: { position: 'absolute', right: 0, top: 16, bottom: 16, width: 44, borderRadius: 26 },
  cabin: {
    position: 'absolute',
    left: 34,
    right: 58,
    top: 11,
    bottom: 11,
    borderRadius: 26,
    backgroundColor: colors.road,
  },
  windscreen: {
    position: 'absolute',
    right: 42,
    top: 18,
    bottom: 18,
    width: 20,
    borderRadius: 12,
    backgroundColor: '#BFE3F7',
  },
  rearGlass: {
    position: 'absolute',
    left: 24,
    top: 28,
    bottom: 28,
    width: 13,
    borderRadius: 8,
    backgroundColor: '#BFE3F7',
  },
  place: {
    position: 'absolute',
    width: 42,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 6,
  },
  rest: { position: 'absolute', left: 0, top: 3, bottom: 3, width: 9, borderRadius: 5 },
  open: { backgroundColor: colors.white },
  mine: { backgroundColor: colors.taxi },
  gone: { backgroundColor: '#D3D8E1' },
  driver: {
    left: 184,
    top: 112,
    width: 48,
    paddingHorizontal: 3,
    paddingLeft: 3,
    borderRadius: radius.sm,
    backgroundColor: '#4B5160',
  },
});
