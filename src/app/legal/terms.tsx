import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { ScreenHeader, Text } from '@/components/ui';
import { spacing } from '@/constants/theme';

export default function TermsScreen() {
  return (
    <Screen scroll>
      <ScreenHeader title="Terms" />
      <View style={styles.copy}>
        <Text variant="body">
          Zoomies is a board for students at the same college to offer a seat or say they need one.
          It does not sell tickets, take fares, or promise a ride.
        </Text>
        <Text variant="body">
          The host decides who sits. A LOOKING post is a request to coordinate, not a booked seat.
          Say so when you message someone from one.
        </Text>
        <Text variant="body">
          You are responsible for the fare you agree, the pickup you name, and how you travel. Do
          not post a private phone number, a fake route, or a seat you do not have.
        </Text>
        <Text variant="body">
          We can hide a post or an account that is reported for harassment, spam, or a safety
          problem. College email verification is how we keep the board to one campus.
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
