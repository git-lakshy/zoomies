import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { Button, Logo, Text } from '@/components/ui';
import { APP } from '@/constants/config';
import { colors, fonts, spacing } from '@/constants/theme';

export default function WelcomeScreen() {
  const router = useRouter();
  const { launchCollege } = APP;

  return (
    <Screen
      scroll
      padded={false}
      edges={['top', 'bottom']}
      contentContainerStyle={styles.content}
    >
      <View style={styles.hero}>
        <View style={styles.collegePill}>
          <Ionicons name="school-outline" size={13} color={colors.textSecondary} />
          <Text variant="caption" color="secondary">
            {launchCollege.shortName} · {launchCollege.city}
          </Text>
        </View>

        <Logo size={84} />

        <Text style={styles.wordmark}>{APP.name}</Text>
        <Text style={styles.tagline}>{APP.tagline}</Text>

        <Text variant="bodySm" color="secondary" align="center" style={styles.description}>
          {APP.description}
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

        <View style={styles.trustRow}>
          <Ionicons name="shield-checkmark-outline" size={14} color={colors.textMuted} />
          <Text variant="caption" color="muted">
            For verified {launchCollege.shortName} students
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Preview the app with demo data"
          onPress={() => router.push('/(tabs)/home')}
          hitSlop={10}
          style={({ pressed }) => [styles.devLink, pressed ? { opacity: 0.6 } : null]}
        >
          <View style={styles.previewRow}>
            <Ionicons name="play-circle-outline" size={15} color={colors.accent} />
            <Text variant="caption" color="accent">
              Preview app with demo data (dev)
            </Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open design system preview"
          onPress={() => router.push('/(dev)/ui-kit')}
          hitSlop={10}
          style={({ pressed }) => [styles.devLink, pressed ? { opacity: 0.6 } : null]}
        >
          <Text variant="caption" color="muted">
            View design system (dev)
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing[6],
    paddingTop: spacing[5],
    paddingBottom: spacing[2],
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing[6],
  },
  collegePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1] + 2,
    height: 30,
    paddingHorizontal: spacing[3],
    marginBottom: spacing[8],
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
  },
  wordmark: {
    marginTop: spacing[5],
    fontFamily: fonts.extrabold,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -2.2,
    color: colors.text,
    includeFontPadding: false,
  },
  tagline: {
    marginTop: spacing[1],
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  description: {
    marginTop: spacing[6],
    maxWidth: 300,
  },
  actions: {
    paddingTop: spacing[8],
  },
  secondaryButton: {
    marginTop: spacing[3],
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[1] + 2,
    marginTop: spacing[5],
  },
  devLink: {
    alignSelf: 'center',
    marginTop: spacing[4],
    paddingVertical: spacing[1],
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1] + 2,
  },
});
