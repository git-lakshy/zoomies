import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { ScreenHeader, Text } from '@/components/ui';
import { FONT_LICENSES } from '@/constants/font-licenses';
import { spacing } from '@/constants/theme';

export default function FontLicencesScreen() {
  return (
    <Screen scroll>
      <ScreenHeader title="Font licences" />
      <View style={styles.copy}>
        <Text variant="body">
          Fraunces, Figtree, and IBM Plex Mono ship with this app under the SIL Open Font License
          1.1. IBM Plex Mono keeps the reserved font name Plex.
        </Text>
        {FONT_LICENSES.map((license) => (
          <View key={license.name} style={styles.block}>
            <Text variant="h3">{license.name}</Text>
            <Text variant="caption" color="secondary">
              {license.text}
            </Text>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  copy: {
    gap: spacing[5],
    marginTop: spacing[4],
    paddingBottom: spacing[8],
  },
  block: {
    gap: spacing[2],
  },
});
