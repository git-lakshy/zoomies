import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { Button, Text } from '@/components/ui';
import { APP } from '@/constants/config';
import { colors, fonts, spacing } from '@/constants/theme';

export default function WelcomeScreen() {
  const router = useRouter();
  const { launchCollege } = APP;

  return (
    <Screen scroll edges={['top', 'bottom']} contentContainerStyle={styles.content}>
      <View style={styles.poster}>
        <Text variant="overline" color="muted">
          {launchCollege.shortName} · {launchCollege.city}
        </Text>
        <Text style={styles.wordmark}>{APP.name}</Text>
        <Text style={styles.tagline}>{APP.tagline}</Text>
        <Text variant="body" color="secondary" style={styles.blurb}>
          Airport, Majestic, Electronic City, the overnight bus home. Post the seat you have, or say
          you need one. The host picks who sits. You split the fare yourselves.
        </Text>
      </View>

      <View style={styles.actions}>
        <Button
          label="Get started"
          size="lg"
          onPress={() => router.push('/(auth)/sign-up')}
          accessibilityLabel="Get started with Zoomies"
        />
        <Button
          label="Log in"
          variant="secondary"
          size="lg"
          onPress={() => router.push('/(auth)/login')}
          style={styles.secondaryButton}
        />
        <Text variant="caption" color="muted" style={styles.trust}>
          Verified @{launchCollege.emailDomain} only
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Preview the app with demo data"
          onPress={() => router.push('/(tabs)/home')}
          hitSlop={10}
          style={({ pressed }) => [styles.link, pressed ? { opacity: 0.6 } : null]}
        >
          <Text variant="label" color="accent">
            Preview the board
          </Text>
        </Pressable>
        {__DEV__ ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open design system preview"
            onPress={() => router.push('/(dev)/ui-kit')}
            hitSlop={10}
            style={({ pressed }) => [styles.link, pressed ? { opacity: 0.6 } : null]}
          >
            <Text variant="caption" color="muted">
              Design system
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingTop: spacing[8],
    paddingBottom: spacing[4],
  },
  poster: {
    gap: spacing[3],
    paddingTop: spacing[6],
  },
  wordmark: {
    fontFamily: fonts.serifBold,
    fontSize: 64,
    lineHeight: 64,
    letterSpacing: -1.5,
    color: colors.text,
    includeFontPadding: false,
  },
  tagline: {
    fontFamily: fonts.serif,
    fontSize: 22,
    lineHeight: 28,
    color: colors.text,
  },
  blurb: {
    marginTop: spacing[3],
    maxWidth: 340,
  },
  actions: {
    paddingTop: spacing[8],
  },
  secondaryButton: {
    marginTop: spacing[3],
  },
  trust: {
    marginTop: spacing[4],
  },
  link: {
    alignSelf: 'flex-start',
    marginTop: spacing[3],
    minHeight: 44,
    justifyContent: 'center',
  },
});
