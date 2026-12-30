import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Text } from '@/components/ui';
import { shortPlace } from '@/constants/places';
import { colors, radius, space } from '@/constants/theme';
import { clock, dayLabel, firstName, leavesIn } from '@/lib/format';
import type { Trip } from '@/lib/pages';

/** The ride you are about to take. Dark, so it is the first thing you see on the page. */
export function NextRide({ trip, chatId }: { trip: Trip; chatId: string | null }) {
  const router = useRouter();
  const { listing, role, host } = trip;
  const soon = leavesIn(listing);
  const who =
    role === 'HOSTING'
      ? 'You’re driving'
      : role === 'RIDING'
        ? `With ${firstName(host.fullName)}`
        : `Waiting for ${firstName(host.fullName)} to answer`;
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Text variant="label" color="white" style={styles.grow}>
          {who}
        </Text>
        <Text variant="label" style={styles.soon}>
          {soon ? `Leaves ${soon}` : dayLabel(listing.departureDate)}
        </Text>
      </View>
      <Text variant="title" color="white" numberOfLines={2}>
        {shortPlace(listing.destination)}
      </Text>
      <Text variant="small" style={styles.quiet}>
        {clock(listing.departureTime)} from {listing.pickup ?? listing.origin}
      </Text>
      <View style={styles.actions}>
        {chatId ? (
          <Button
            label="Open chat"
            size="md"
            icon="chatbubble-outline"
            grow
            onPress={() => router.push({ pathname: '/thread/[id]', params: { id: chatId } })}
          />
        ) : null}
        <Button
          label="Details"
          kind="ink"
          size="md"
          grow
          style={styles.second}
          onPress={() => router.push({ pathname: '/listing/[id]', params: { id: listing.id } })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4, padding: space.xl, borderRadius: radius.xl, backgroundColor: colors.ink },
  top: { flexDirection: 'row', gap: space.md, marginBottom: space.xs },
  grow: { flex: 1 },
  soon: { color: colors.taxi },
  quiet: { color: '#C9CED8' },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.md },
  second: { backgroundColor: '#2E323D' },
});
