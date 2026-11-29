import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { Button, EmptyState, ErrorState, LoadingState, ScreenHeader, Text } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { loadBlocks, unblockUser } from '@/lib/rides';

export default function BlockedScreen() {
  const [rows, setRows] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await loadBlocks());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load blocks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  return (
    <Screen scroll>
      <ScreenHeader title="Blocked" />
      {loading ? <LoadingState label="Loading…" /> : null}
      {error ? <ErrorState title="Could not load blocks" message={error} onRetry={load} /> : null}
      {!loading && !error && rows.length === 0 ? (
        <EmptyState
          title="No one blocked"
          message="Block someone from their ride if you do not want to see them."
        />
      ) : null}
      {rows.map((row) => (
        <View key={row.id} style={styles.row}>
          <Text variant="body" style={styles.name}>
            {row.name}
          </Text>
          <Button
            label="Unblock"
            size="sm"
            variant="secondary"
            onPress={async () => {
              await unblockUser(row.id);
              load();
            }}
          />
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  name: {
    flex: 1,
  },
});
