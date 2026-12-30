import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { Avatar, Button, Empty, ErrorNote, Header, RowSkeleton, Text } from '@/components/ui';
import { colors, radius, space } from '@/constants/theme';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { useLoad } from '@/lib/use-load';

export default function BlockedScreen() {
  const blocks = useLoad('blocks', () => api().loadBlocks());
  const { run, busy, error } = useAction();
  return (
    <Screen header={<Header title="Blocked students" />}>
      {blocks.loading ? <RowSkeleton count={2} /> : null}
      {blocks.error ? <ErrorNote message={blocks.error} onRetry={blocks.retry} /> : null}
      {error ? <ErrorNote message={error} /> : null}
      {blocks.data?.length === 0 ? (
        <Empty
          vehicle="scooter"
          title="Nobody is blocked"
          message="You can block someone from their profile, their post or a chat."
        />
      ) : null}
      {blocks.data && blocks.data.length > 0 ? (
        <View style={styles.group}>
          {blocks.data.map((row) => (
            <View key={row.id} style={styles.row}>
              <Avatar name={row.name} size={42} />
              <Text variant="strong" numberOfLines={1} style={styles.name}>
                {row.name}
              </Text>
              <Button
                label="Unblock"
                kind="soft"
                size="sm"
                busy={busy === row.id}
                onPress={async () => {
                  if (await run(row.id, () => api().unblockUser(row.id))) await blocks.reload();
                }}
              />
            </View>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: radius.xl, paddingVertical: space.xs, backgroundColor: colors.card },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    paddingHorizontal: space.lg,
  },
  name: { flex: 1 },
});
