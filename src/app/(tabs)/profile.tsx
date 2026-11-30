import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { authErrorMessage } from '@/lib/auth';
import { departureHasPassed } from '@/lib/format';
import { groupNotes } from '@/lib/notes';
import {
  loadListingsByIds,
  loadMyMemberships,
  loadNotifications,
  loadOwnedListings,
  type NoteRow,
} from '@/lib/rides';

export default function ProfileScreen() {
  const router = useRouter();
  const { session, profile, signOut } = useAuth();

  const [confirmVisible, setConfirmVisible] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [given, setGiven] = useState(0);
  const [taken, setTaken] = useState(0);
  const [posts, setPosts] = useState(0);
  const [activity, setActivity] = useState<{ note: NoteRow; count: number }[]>([]);

  const loadStats = useCallback(async () => {
    if (!profile) return;
    const [owned, memberships, notes] = await Promise.all([
      loadOwnedListings(profile.id),
      loadMyMemberships(profile.id),
      loadNotifications(),
    ]);
    setGiven(
      owned.filter((listing) => {
        if (listing.listingType !== 'OFFER' || listing.status === 'CANCELLED') return false;
        const happened =
          listing.status === 'COMPLETED' ||
          departureHasPassed(listing.departureDate, listing.departureTime);
        return happened && listing.seatsAvailable < listing.totalSeats;
      }).length,
    );
    const active = memberships.filter((row) => row.status === 'ACTIVE');
    const joined = await loadListingsByIds(active.map((row) => row.listingId));
    setTaken(
      joined.filter(
        (listing) =>
          listing.status === 'COMPLETED' ||
          departureHasPassed(listing.departureDate, listing.departureTime),
      ).length,
    );
    setPosts(owned.length);
    setActivity(groupNotes(notes).slice(0, 4));
  }, [profile]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadStats().catch(() => undefined);
    }, 0);
    return () => clearTimeout(timer);
  }, [loadStats]);

  const displayName = profile?.fullName ?? session?.user.email?.split('@')[0] ?? 'Student';
  const email = profile?.email ?? session?.user.email ?? '';
  const isVerified = profile?.verificationStatus === 'VERIFIED';

  const handleSignOut = async () => {
    setSigningOut(true);
    setError(null);

    try {
      await signOut();
      setConfirmVisible(false);
      router.replace('/(auth)/welcome');
    } catch (caught) {
      setError(authErrorMessage(caught));
      setConfirmVisible(false);
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <Screen scroll edges={['top']}>
      <ScreenHeader title="Profile" showBack={false} />

      {session ? (
        <Card style={styles.accountCard}>
          <View style={styles.identityRow}>
            <Avatar name={displayName} size={56} ring />
            <View style={styles.identityCopy}>
              <Text variant="h3" numberOfLines={1}>
                {displayName}
              </Text>
              <Text variant="caption" color="muted" numberOfLines={1}>
                {email}
              </Text>
              {profile?.course || profile?.year != null ? (
                <Text variant="caption" color="secondary" numberOfLines={1}>
                  {[profile.course, profile.year != null ? `Year ${profile.year}` : null]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              ) : null}
            </View>
          </View>

          <Badge
            label={isVerified ? 'Verified student' : 'Verification pending'}
            tone={isVerified ? 'success' : 'warning'}
            icon="shield-checkmark-outline"
            style={styles.badge}
          />

          <View style={styles.stats}>
            <Stat value={String(given)} label="Rides given" />
            <Stat value={String(taken)} label="Rides taken" />
            <Stat value={String(posts)} label="Posts" />
          </View>

          {activity.length > 0 ? (
            <View style={styles.activity}>
              <Text variant="label">Recent</Text>
              {activity.map(({ note, count }) => (
                <View key={note.id}>
                  <Text variant="bodySm">
                    {note.title}
                    {count > 1 ? ` · ${count}` : ''}
                  </Text>
                  <Text variant="caption" color="muted" numberOfLines={1}>
                    {note.body}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {error ? (
            <Text variant="caption" color="danger" style={styles.error}>
              {error}
            </Text>
          ) : null}

          <Button
            label="Sign out"
            variant="secondary"
            size="sm"
            onPress={() => setConfirmVisible(true)}
            style={styles.signOut}
          />
        </Card>
      ) : (
        <Card style={styles.accountCard}>
          <Text variant="bodyStrong">Demo mode</Text>
          <Text variant="caption" color="muted" style={styles.demoCopy}>
            You are browsing sample data. Log in with a verified DSCE account to use your real
            profile.
          </Text>
          <Button
            label="Back to welcome"
            variant="secondary"
            size="sm"
            onPress={() => router.replace('/(auth)/welcome')}
            style={styles.signOut}
          />
        </Card>
      )}

      {session ? (
        <View style={styles.menu}>
          {(
            [
              ['Edit profile', '/edit-profile'],
              ['Privacy', '/privacy'],
              ['Blocked students', '/blocked'],
              ['Change password', '/change-password'],
              ['Terms', '/legal/terms'],
              ['Font licences', '/legal/licences'],
              ['Privacy policy', '/legal/privacy'],
            ] as const
          ).map(([label, href]) => (
            <Pressable
              key={href}
              accessibilityRole="button"
              onPress={() => router.push(href)}
              style={({ pressed }) => [styles.menuRow, pressed ? { opacity: 0.6 } : null]}
            >
              <Text variant="body">{label}</Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <EmptyState
          title="Preview profile"
          message="Log in to edit your name, course, and who can see them."
          actionLabel="Log in"
          onAction={() => router.push('/(auth)/login')}
        />
      )}

      <ConfirmDialog
        visible={confirmVisible}
        title="Sign out of Zoomies?"
        message="Your saved session will be cleared on this device."
        confirmLabel="Sign out"
        loading={signingOut}
        onConfirm={handleSignOut}
        onCancel={() => setConfirmVisible(false)}
      />
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text variant="h3">{value}</Text>
      <Text variant="caption" color="muted">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  accountCard: {
    gap: spacing[3],
    marginTop: spacing[4],
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  identityCopy: {
    flex: 1,
    gap: spacing[1],
  },
  badge: {
    alignSelf: 'flex-start',
  },
  error: {
    maxWidth: 320,
  },
  signOut: {
    alignSelf: 'flex-start',
    marginTop: spacing[1],
  },
  demoCopy: {
    maxWidth: 340,
  },
  stats: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  stat: {
    flex: 1,
    gap: spacing[1],
    paddingVertical: spacing[3],
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.border,
  },
  activity: {
    gap: spacing[2],
  },
  menu: {
    marginTop: spacing[5],
  },
  menuRow: {
    minHeight: 48,
    justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
