import { StyleSheet, View } from 'react-native';
import { type Edge } from 'react-native-safe-area-context';

import { Screen } from '@/components/layout/screen';
import { EmptyState, ScreenHeader, Text } from '@/components/ui';
import { spacing } from '@/constants/theme';
import type { IconName } from '@/types/ui';

export interface ComingSoonProps {
  title: string;
  /** Batch label, e.g. "Batch B". */
  batch: string;
  description: string;
  icon?: IconName;
  showBack?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * Honest placeholder for screens scheduled for a later Phase 2 batch.
 * It never pretends the feature exists.
 */
export function ComingSoon({
  title,
  batch,
  description,
  icon = 'construct-outline',
  showBack = true,
  actionLabel,
  onAction,
}: ComingSoonProps) {
  const edges: Edge[] = showBack ? ['top', 'bottom'] : ['top'];

  return (
    <Screen scroll edges={edges}>
      <ScreenHeader title={title} showBack={showBack} />
      <View style={styles.body}>
        <EmptyState
          icon={icon}
          title={`${title} arrives in ${batch}`}
          message={description}
          actionLabel={actionLabel}
          onAction={onAction}
        />
        <Text variant="caption" color="muted" align="center" style={styles.note}>
          Phase 2 · UI placeholder. Mock data only — no backend is connected.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: spacing[10],
  },
  note: {
    maxWidth: 300,
    alignSelf: 'center',
  },
});
