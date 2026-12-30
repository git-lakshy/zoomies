import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Street } from '@/components/scene/street';
import { useDrive } from '@/components/scene/use-drive';
import { Wordmark } from '@/components/scene/wordmark';
import { colors } from '@/constants/theme';
import { hourNow, skyAt } from '@/lib/sky';

/** Cold start, while the saved session is checked. */
export function Starting() {
  const { height } = useWindowDimensions();
  const distance = useDrive(true);
  const hour = hourNow();
  return (
    <Street height={height} distance={distance} hour={hour} riders={2} cabLeft={96} traffic>
      <View accessible accessibilityLabel="Opening Zoomies" style={styles.middle}>
        <Wordmark
          height={64}
          distance={distance}
          color={skyAt(hour).text === 'ink' ? colors.ink : colors.white}
        />
      </View>
    </Street>
  );
}

const styles = StyleSheet.create({
  middle: { position: 'absolute', top: '32%', left: 0, right: 0, alignItems: 'center' },
});
