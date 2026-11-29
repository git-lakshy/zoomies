import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { EmptyState, ScreenHeader, Text } from '@/components/ui';
import { spacing } from '@/constants/theme';

export interface PhasePlaceholderProps {
  title: string;
  phase: string;
  description: string;
}

/**
 * Honest placeholder for screens whose UI is scheduled for a later phase.
 * Prevents dead-end buttons without pretending the feature works.
 */
export function PhasePlaceholder({ title, phase, description }: PhasePlaceholderProps) {
  const router = useRouter();

  return (
    <Screen scroll>
      <ScreenHeader title={title} />
      <View style={styles.body}>
        <EmptyState
          icon="construct-outline"
          title={`${title} arrives in ${phase}`}
          message={description}
          actionLabel="Back to welcome"
          onAction={() => router.replace('/(auth)/welcome')}
        />
        <Text variant="caption" color="muted" align="center" style={styles.note}>
          Phase 1 delivers the brand, design system and navigation shell. Screens are built in
          Phase 2, then connected to Supabase in Phase 3.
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
