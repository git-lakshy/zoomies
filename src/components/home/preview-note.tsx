import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Button, Text } from '@/components/ui';
import { colors, radius, space } from '@/constants/theme';

/** Says plainly that these rides are samples. Shown on the main tabs while signed out. */
export function PreviewNote() {
  const router = useRouter();
  const { isPreview } = useAuth();
  if (!isPreview) return null;
  return (
    <View style={styles.note}>
      <Text variant="small" style={styles.copy}>
        These are sample rides. Nothing you do here is sent.
      </Text>
      <Button label="Log in" kind="ink" size="sm" onPress={() => router.push('/(auth)/login')} />
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    paddingVertical: space.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.taxiSoft,
  },
  copy: { flex: 1, color: colors.taxiInk },
});
