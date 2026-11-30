import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { PixelRatio, Pressable, StyleSheet, View } from 'react-native';

import { TRANSPORT_OPTIONS } from '@/components/find-ride/transport-options';
import { Screen } from '@/components/layout/screen';
import {
  Button,
  Card,
  IconButton,
  Input,
  OptionGroup,
  QuantityStepper,
  ScreenHeader,
  Text,
  ToggleRow,
  type OptionGroupOption,
} from '@/components/ui';
import { PlaceSuggestions } from '@/components/listing/place-suggestions';
import { APP } from '@/constants/config';
import { colors, spacing, typography } from '@/constants/theme';
import { dateOnlyFromOffset, formatFullDate, formatJourneyDate } from '@/lib/format';
import {
  TIME_WINDOW_OPTIONS,
  timeWindowLabel,
  type RideSearchQuery,
  type TimeWindow,
  type TransportFilter,
} from '@/lib/search';
import type { IconName } from '@/types/ui';

const TIME_WINDOW_ICONS: Record<TimeWindow, IconName> = {
  ANY: 'time-outline',
  MORNING: 'sunny-outline',
  AFTERNOON: 'sunny-outline',
  EVENING: 'moon-outline',
  NIGHT: 'moon-outline',
};

const timeWindowOptions: OptionGroupOption<TimeWindow>[] = TIME_WINDOW_OPTIONS.map((option) => ({
  ...option,
  icon: TIME_WINDOW_ICONS[option.value],
}));

const dateOptions: OptionGroupOption<string>[] = Array.from({ length: 7 }, (_, index) => {
  const value = dateOnlyFromOffset(index);
  const label = index === 0 ? 'Today' : index === 1 ? 'Tomorrow' : formatJourneyDate(value);
  return { value, label };
});

export interface SearchFormProps {
  onSearch: (query: RideSearchQuery) => void;
}

/**
 * Find a Ride search form. All values are local state; the parent receives a
 * validated query and navigates to the mock results screen.
 */
export function SearchForm({ onSearch }: SearchFormProps) {
  const [origin, setOrigin] = useState('DSCE Main Gate');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState(() => dateOnlyFromOffset(0));
  const [flexible, setFlexible] = useState(false);
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('ANY');
  const [travellers, setTravellers] = useState(1);
  const [transport, setTransport] = useState<TransportFilter>('ANY');
  const [budget, setBudget] = useState('');
  const [touched, setTouched] = useState<{ origin?: boolean; destination?: boolean }>({});
  const [attempted, setAttempted] = useState(false);

  const originValue = origin.trim();
  const destinationValue = destination.trim();
  const sameRoute =
    originValue.length > 0 &&
    destinationValue.length > 0 &&
    originValue.toLowerCase() === destinationValue.toLowerCase();

  const budgetValue = budget.trim();
  const parsedBudget = budgetValue.length > 0 ? Number(budgetValue) : null;
  const budgetValid =
    parsedBudget == null ||
    (Number.isFinite(parsedBudget) && parsedBudget > 0 && parsedBudget <= 10000);

  const canSubmit =
    originValue.length > 0 && destinationValue.length > 0 && !sameRoute && budgetValid;

  const originError = touched.origin && !originValue ? 'Add a starting point.' : undefined;
  const destinationError = !destinationValue
    ? touched.destination || attempted
      ? 'Add a destination.'
      : undefined
    : sameRoute && (touched.destination || attempted)
      ? 'Choose a destination different from the origin.'
      : undefined;
  const budgetError = budgetValid ? undefined : 'Enter a whole number between 1 and 10000.';

  let submitHint =
    'We will show rides with seats, students looking, and potential shared-cab groups.';
  if (!originValue) submitHint = 'Add a starting point to search.';
  else if (!destinationValue) submitHint = 'Add a destination to search.';
  else if (sameRoute) submitHint = 'Origin and destination must be different.';
  else if (!budgetValid) submitHint = 'Fix the budget amount to continue.';

  function handleSwap() {
    setOrigin(destination);
    setDestination(origin);
    setTouched({});
    setAttempted(false);
  }

  function handleReset() {
    setOrigin('DSCE Main Gate');
    setDestination('');
    setDate(dateOnlyFromOffset(0));
    setFlexible(false);
    setTimeWindow('ANY');
    setTravellers(1);
    setTransport('ANY');
    setBudget('');
    setTouched({});
    setAttempted(false);
  }

  function handleSubmit() {
    setAttempted(true);
    setTouched({ origin: true, destination: true });
    if (!canSubmit) return;

    onSearch({
      origin: originValue,
      destination: destinationValue,
      date,
      flexDays: flexible ? 1 : 0,
      timeWindow,
      travellers,
      transport,
      maxBudget: parsedBudget != null ? Math.round(parsedBudget) : null,
    });
  }

  const dotOffset =
    PixelRatio.getFontScale() * (typography.label.lineHeight ?? 20) +
    spacing[2] +
    (spacing[3] * 2 + PixelRatio.getFontScale() * (typography.body.lineHeight ?? 24) - 10) / 2;

  return (
    <Screen
      scroll
      contentContainerStyle={styles.content}
      footer={
        <View style={styles.footer}>
          <Button
            label="Search rides"
            onPress={handleSubmit}
            disabled={!canSubmit}
            icon={<Ionicons name="search" size={18} color={colors.textInverse} />}
          />
          <Text variant="caption" color="muted" align="center" style={styles.footerHint}>
            {submitHint}
          </Text>
        </View>
      }
    >
      <ScreenHeader
        title="Find a ride"
        subtitle={`${APP.launchCollege.shortName} · Verified students`}
        right={
          <IconButton
            name="refresh"
            accessibilityLabel="Reset search"
            variant="ghost"
            onPress={handleReset}
          />
        }
      />

      <View style={styles.page}>
        <Text variant="bodySm" color="secondary">
          Search rides with spare seats, students heading the same way, or potential shared-cab
          groups.
        </Text>

        <Card>
          <View style={styles.cardHeader}>
            <Text variant="h3">Where</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Swap origin and destination"
              onPress={handleSwap}
              hitSlop={8}
              style={({ pressed }) => [styles.swap, pressed ? { opacity: 0.7 } : null]}
            >
              <Ionicons name="swap-vertical" size={16} color={colors.accent} />
              <Text variant="label" color="accent">
                Swap
              </Text>
            </Pressable>
          </View>

          <View style={styles.route}>
            <View style={styles.stop}>
              <View style={styles.rail}>
                <View style={[styles.dot, { marginTop: dotOffset }]} />
                <View style={[styles.connectorLine, { marginBottom: -(spacing[4] + dotOffset) }]} />
              </View>
              <View style={styles.inputStack}>
                <Input
                  label="From"
                  required
                  placeholder="e.g. DSCE Main Gate"
                  value={origin}
                  onChangeText={setOrigin}
                  onBlur={() => setTouched((current) => ({ ...current, origin: true }))}
                  error={originError}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
              </View>
            </View>
            <View style={styles.stop}>
              <View style={styles.rail}>
                <View style={[styles.dot, styles.dotEnd, { marginTop: dotOffset }]} />
              </View>
              <View style={styles.inputStack}>
                <Input
                  label="To"
                  required
                  placeholder="e.g. Kempegowda Airport"
                  value={destination}
                  onChangeText={setDestination}
                  onBlur={() => setTouched((current) => ({ ...current, destination: true }))}
                  error={destinationError}
                  autoCapitalize="words"
                  returnKeyType="done"
                />
                <PlaceSuggestions query={destination} onPick={setDestination} />
              </View>
            </View>
          </View>
        </Card>

        <Card style={styles.when}>
          <Text variant="h3">When</Text>

          <OptionGroup
            label="Date"
            options={dateOptions}
            value={date}
            onChange={setDate}
            hint={formatFullDate(date)}
          />

          <ToggleRow
            label="Flexible dates"
            description="Include rides one day either side."
            value={flexible}
            onValueChange={setFlexible}
          />

          <OptionGroup
            label="Time window"
            options={timeWindowOptions}
            value={timeWindow}
            onChange={setTimeWindow}
            hint={timeWindowLabel(timeWindow)}
          />
        </Card>

        <Card>
          <Text variant="h3">Who and how</Text>

          <QuantityStepper
            label="Travellers"
            hint="Including you"
            value={travellers}
            onChange={setTravellers}
            min={1}
            max={6}
          />

          <OptionGroup
            label="Transport preference"
            options={TRANSPORT_OPTIONS}
            value={transport}
            onChange={setTransport}
          />

          <Input
            label="Max contribution (optional)"
            placeholder="e.g. 300"
            leftIcon="cash-outline"
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={5}
            value={budget}
            onChangeText={(text) => setBudget(text.replace(/[^0-9]/g, ''))}
            error={budgetError}
            hint="Leave blank for any amount. Zoomies processes no payments."
          />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing[3],
    paddingBottom: spacing[8],
  },
  page: {
    gap: spacing[4],
    paddingTop: spacing[3],
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  swap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    minHeight: 44,
  },
  when: {
    gap: spacing[4],
  },
  route: {
    gap: spacing[4],
  },
  stop: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  rail: {
    width: 16,
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.surface,
  },
  dotEnd: {
    backgroundColor: colors.accent,
  },
  connectorLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.borderStrong,
    marginVertical: spacing[1],
  },
  inputStack: {
    flex: 1,
    gap: spacing[4],
  },
  spots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  footer: {
    gap: spacing[2],
    paddingBottom: spacing[2],
  },
  footerHint: {
    paddingHorizontal: spacing[2],
  },
  notice: {
    paddingHorizontal: spacing[4],
  },
});
