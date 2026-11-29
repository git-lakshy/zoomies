import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { ScreenHeader, Text } from '@/components/ui';
import { spacing } from '@/constants/theme';

export default function PrivacyPolicyScreen() {
  return (
    <Screen scroll>
      <ScreenHeader title="Privacy" />
      <View style={styles.copy}>
        <Text variant="body">
          Your name, college, and the rides you post are visible to verified students at that
          college. Your email is not shown to other students.
        </Text>
        <Text variant="body">
          Course and year are visible unless you turn them off in Privacy. A block hides both of you
          from listings, search, replies, and new messages.
        </Text>
        <Text variant="body">
          Reports are stored so a person can review them. We do not sell the board. Messages stay in
          the ride thread they were sent in.
        </Text>
        <Text variant="body">
          Password reset emails go to the address on the account. Sign out on a shared phone when
          you are done.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  copy: {
    gap: spacing[4],
    marginTop: spacing[4],
    paddingBottom: spacing[8],
  },
});
