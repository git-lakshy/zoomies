import { Ionicons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  ConfirmDialog,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  InfoRow,
  Input,
  LoadingState,
  Logo,
  OptionGroup,
  QuantityStepper,
  ScreenHeader,
  SearchInput,
  Skeleton,
  Text,
  ToggleRow,
  VerificationBadge,
} from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import type { TextVariant } from '@/components/ui/text';

const swatches = [
  { label: 'Background', value: colors.background },
  { label: 'Surface', value: colors.surface },
  { label: 'Border', value: colors.border },
  { label: 'Accent', value: colors.accent },
  { label: 'Text', value: colors.text },
  { label: 'Secondary', value: colors.textSecondary },
  { label: 'Success', value: colors.success },
  { label: 'Danger', value: colors.danger },
] as const;

const typeSamples: { variant: TextVariant; sample: string; label: string }[] = [
  { variant: 'display', sample: 'Your journey', label: 'display · 40/800' },
  { variant: 'h1', sample: 'Find a ride', label: 'h1 · 30/700' },
  { variant: 'h2', sample: 'Kempegowda Airport', label: 'h2 · 24/700' },
  { variant: 'h3', sample: 'Today, 6:30 PM', label: 'h3 · 19/600' },
  { variant: 'body', sample: 'Two seats available from DSCE main gate.', label: 'body · 16/400' },
  { variant: 'bodySm', sample: 'Flexible by 20 minutes · Shared cab', label: 'bodySm · 14/400' },
  { variant: 'label', sample: 'Expected contribution', label: 'label · 14/600' },
  { variant: 'caption', sample: 'Posted 2 hours ago', label: 'caption · 12/500' },
  { variant: 'overline', sample: 'Ride offer', label: 'overline · 11/700' },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="overline" color="muted">
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function UiKitScreen() {
  const [dialogVisible, setDialogVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const [transportDemo, setTransportDemo] = useState<'ANY' | 'PERSONAL_VEHICLE' | 'SHARED_CAB'>(
    'ANY',
  );
  const [travellersDemo, setTravellersDemo] = useState(1);
  const [flexDemo, setFlexDemo] = useState(true);

  return (
    <Screen scroll>
      <ScreenHeader title="Design system" subtitle="Phase 1 · component preview" />

      <View style={styles.page}>
        <Section title="Brand">
          <Card>
            <View style={styles.brandLockup}>
              <Logo size={72} showWordmark wordmarkSize={34} showTagline />
            </View>
            <Divider />
            <View style={styles.logoRow}>
              <Logo size={44} />
              <Logo size={56} />
              <Logo size={72} />
            </View>
          </Card>
        </Section>

        <Section title="Color tokens">
          <View style={styles.swatchGrid}>
            {swatches.map((swatch) => (
              <View key={swatch.label} style={styles.swatch}>
                <View
                  style={[
                    styles.swatchChip,
                    { backgroundColor: swatch.value },
                    swatch.label === 'Text' ? { borderColor: colors.border } : null,
                  ]}
                />
                <Text variant="caption" color="secondary" numberOfLines={1}>
                  {swatch.label}
                </Text>
                <Text variant="caption" color="muted">
                  {swatch.value}
                </Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Typography">
          <Card>
            {typeSamples.map((item, index) => (
              <View
                key={item.variant}
                style={[styles.typeRow, index > 0 ? styles.typeRowBorder : null]}
              >
                <Text variant={item.variant} numberOfLines={1}>
                  {item.sample}
                </Text>
                <Text variant="caption" color="muted">
                  {item.label}
                </Text>
              </View>
            ))}
          </Card>
        </Section>

        <Section title="Buttons">
          <View style={styles.buttonStack}>
            <Button
              label="Offer a ride"
              icon={<Ionicons name="add" size={18} color={colors.textInverse} />}
            />
            <Button
              label="Find a ride"
              variant="secondary"
              icon={<Ionicons name="search" size={17} color={colors.text} />}
            />
            <Button
              label="Clear filters"
              variant="ghost"
              icon={<Ionicons name="refresh" size={16} color={colors.accent} />}
            />
            <Button
              label="Cancel journey"
              variant="danger"
              icon={<Ionicons name="close" size={17} color={colors.white} />}
            />
          </View>
          <View style={styles.row}>
            <Button label="Small" size="sm" fullWidth={false} />
            <Button label="Medium" size="md" fullWidth={false} />
            <Button label="Large" size="lg" fullWidth={false} />
          </View>
          <View style={styles.row}>
            <Button label="Loading" loading fullWidth={false} />
            <Button label="Disabled" disabled fullWidth={false} />
          </View>
          <View style={styles.row}>
            <IconButton name="notifications-outline" accessibilityLabel="Notifications" />
            <IconButton name="settings-outline" accessibilityLabel="Settings" variant="ghost" />
            <IconButton name="add" accessibilityLabel="Add" variant="accent" />
            <IconButton name="heart-outline" accessibilityLabel="Save" disabled />
          </View>
        </Section>

        <Section title="Inputs">
          <View style={styles.inputStack}>
            <Input
              label="College email"
              placeholder="you@dsce.edu.in"
              leftIcon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              hint="Only @dsce.edu.in addresses can join."
            />
            <Input
              label="Password"
              placeholder="At least 8 characters"
              leftIcon="lock-closed-outline"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              required
            />
            <Input
              label="Seats available"
              placeholder="3"
              leftIcon="people-outline"
              keyboardType="number-pad"
              error="Seats must be between 1 and 6."
            />
            <Input
              label="Notes for travellers"
              placeholder="Leaving from the main gate, luggage is fine."
              multiline
              value={notes}
              onChangeText={setNotes}
            />
            <SearchInput
              value={search}
              onChangeText={setSearch}
              placeholder="Try 'Kempegowda Airport'"
            />
          </View>
        </Section>

        <Section title="Badges & status">
          <View style={styles.wrap}>
            <Badge label="Ride offer" tone="accent" icon="car-sport-outline" />
            <Badge label="Looking for a ride" tone="info" icon="people-outline" />
            <Badge label="Open" tone="success" icon="checkmark-circle-outline" />
            <Badge label="Full" tone="accent" icon="people" />
            <Badge label="Closed" tone="neutral" icon="lock-closed-outline" />
            <Badge label="Cancelled" tone="danger" icon="close-circle-outline" />
            <Badge label="Completed" tone="info" icon="flag-outline" />
            <Badge label="Pending" tone="warning" icon="time-outline" />
          </View>
          <View style={styles.wrap}>
            <VerificationBadge status="VERIFIED" />
            <VerificationBadge status="PENDING" />
            <VerificationBadge status="UNVERIFIED" />
          </View>
        </Section>

        <Section title="Avatars & chips">
          <Card>
            <View style={styles.avatarRow}>
              <Avatar name="Ananya Rao" size={32} />
              <Avatar name="Rahul Menon" size={40} />
              <Avatar name="Priya Sharma" size={48} ring />
              <Avatar name="Karthik Iyer" size={64} />
              <Avatar name="Zoomies Student" size={44} />
            </View>
            <View style={[styles.wrap, styles.chipRow]}>
              <Chip label="Personal vehicle" icon="car-outline" />
              <Chip label="Shared cab" icon="car-sport-outline" selected />
              <Chip label="Either works" icon="swap-horizontal-outline" />
              <Chip label="Flexible ±30 min" icon="time-outline" selected />
            </View>
          </Card>
        </Section>

        <Section title="Form controls">
          <Card>
            <View style={styles.controlStack}>
              <OptionGroup
                label="Transport preference"
                hint="Chips wrap"
                options={[
                  { value: 'ANY', label: 'Any', icon: 'swap-horizontal-outline' },
                  { value: 'PERSONAL_VEHICLE', label: 'Personal vehicle', icon: 'car-outline' },
                  { value: 'SHARED_CAB', label: 'Shared cab', icon: 'car-sport-outline' },
                ]}
                value={transportDemo}
                onChange={setTransportDemo}
              />
              <QuantityStepper
                label="Travellers"
                hint="Including you"
                value={travellersDemo}
                onChange={setTravellersDemo}
                min={1}
                max={6}
              />
              <ToggleRow
                label="Flexible dates"
                description="Include rides one day either side."
                value={flexDemo}
                onValueChange={setFlexDemo}
              />
            </View>
          </Card>
        </Section>

        <Section title="Info rows">
          <Card padded={false}>
            <View style={styles.infoList}>
              <InfoRow icon="calendar-outline" label="Date" value="Today · Mon, 24 Nov" />
              <Divider />
              <InfoRow icon="time-outline" label="Departure" value="6:30 PM · ±20 min" />
              <Divider />
              <InfoRow
                icon="people-outline"
                label="Seats"
                value="2 of 4 seats available"
                tone="success"
                emphasize
              />
              <Divider />
              <InfoRow
                icon="cash-outline"
                label="Suggested contribution"
                value="₹250"
                tone="accent"
                emphasize
              />
            </View>
          </Card>
        </Section>

        <Section title="Listing card (composed)">
          <Card onPress={() => {}}>
            <View style={styles.rowBetween}>
              <View style={styles.row}>
                <Badge label="Ride offer" tone="accent" icon="car-sport-outline" />
                <Badge label="Open" tone="success" icon="checkmark-circle-outline" />
              </View>
              <Text variant="caption" color="accent">
                2 seats left
              </Text>
            </View>

            <Text variant="h3" style={styles.cardTitle}>
              DSCE → Kempegowda Airport
            </Text>
            <Text variant="bodySm" color="secondary" style={styles.cardMeta}>
              Today · 6:30 PM · Shared cab
            </Text>

            <View style={styles.routeRow}>
              <View style={styles.routeDot} />
              <Text variant="caption" color="secondary" numberOfLines={1} style={styles.routeText}>
                DSCE main gate, Banashankari
              </Text>
              <Text variant="caption" color="muted">
                34 km
              </Text>
            </View>

            <View style={styles.cardFooter}>
              <View style={styles.row}>
                <Avatar name="Ananya Rao" size={32} />
                <View>
                  <Text variant="label">Ananya Rao</Text>
                  <Text variant="caption" color="muted">
                    3rd year · CSE
                  </Text>
                </View>
              </View>
              <View style={styles.footerRight}>
                <Text variant="label" color="accent">
                  ₹250
                </Text>
                <Text variant="caption" color="muted">
                  suggested
                </Text>
              </View>
            </View>
          </Card>

          <Card tone="accent">
            <View style={styles.row}>
              <Badge label="Looking for a ride" tone="info" icon="people-outline" />
              <Badge
                label="Not a confirmed ride"
                tone="warning"
                icon="information-circle-outline"
              />
            </View>
            <Text variant="h3" style={styles.cardTitle}>
              2 students → Bengaluru City Railway
            </Text>
            <Text variant="bodySm" color="secondary" style={styles.cardMeta}>
              Tomorrow · 4:00 PM · prefer shared cab · budget ₹300
            </Text>
            <Text variant="caption" color="muted" style={styles.cardNote}>
              Coordinate together — transport is arranged between students, not by Zoomies.
            </Text>
          </Card>
        </Section>

        <Section title="Empty, loading & error states">
          <Card padded={false}>
            <EmptyState
              icon="compass-outline"
              title="No rides yet"
              message="When students post journeys that match your route, they will show up here."
              actionLabel="Post a ride"
              onAction={() => {}}
            />
          </Card>
          <Card padded={false}>
            <LoadingState label="Finding students on your route…" />
          </Card>
          <Card padded={false}>
            <ErrorState onRetry={() => {}} />
          </Card>
          <Card>
            <View style={styles.skeletonRow}>
              <Skeleton width={48} height={48} borderRadius={24} />
              <View style={styles.skeletonLines}>
                <Skeleton width="70%" height={14} />
                <Skeleton width="45%" height={12} />
                <Skeleton width="85%" height={12} />
              </View>
            </View>
          </Card>
        </Section>

        <Section title="Confirmation dialog">
          <Button
            label="Cancel a journey"
            variant="secondary"
            onPress={() => setDialogVisible(true)}
          />
        </Section>
      </View>

      <ConfirmDialog
        visible={dialogVisible}
        title="Cancel this journey?"
        message="Approved passengers will be notified and their seats will be released. This cannot be undone."
        confirmLabel="Cancel journey"
        cancelLabel="Keep journey"
        destructive
        onConfirm={() => setDialogVisible(false)}
        onCancel={() => setDialogVisible(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: {
    gap: spacing[8],
    paddingTop: spacing[5],
    paddingBottom: spacing[12],
  },
  section: {
    gap: spacing[3],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  brandLockup: {
    alignItems: 'center',
    paddingVertical: spacing[4],
    marginBottom: spacing[4],
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    marginTop: spacing[4],
  },
  swatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  swatch: {
    width: 78,
    gap: 2,
  },
  swatchChip: {
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[1],
  },
  typeRow: {
    paddingVertical: spacing[3],
    gap: 2,
  },
  typeRowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  buttonStack: {
    gap: spacing[3],
  },
  inputStack: {
    gap: spacing[4],
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    flexWrap: 'wrap',
  },
  chipRow: {
    marginTop: spacing[4],
  },
  controlStack: {
    gap: spacing[5],
  },
  infoList: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[1],
  },
  cardTitle: {
    marginTop: spacing[4],
  },
  cardMeta: {
    marginTop: spacing[1],
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginTop: spacing[3],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    backgroundColor: colors.input,
    borderRadius: radius.sm,
  },
  routeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  routeText: {
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing[4],
    paddingTop: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  footerRight: {
    alignItems: 'flex-end',
  },
  cardNote: {
    marginTop: spacing[3],
  },
  skeletonRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  skeletonLines: {
    flex: 1,
    gap: spacing[2],
  },
});
