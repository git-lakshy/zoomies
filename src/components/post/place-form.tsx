import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Icon, IconButton, Tap, Text, type IconName } from '@/components/ui';
import { foldPlace, MORE_PLACES, PLACE_LOOK, suggestPlaces } from '@/constants/places';
import { colors, radius, space, type } from '@/constants/theme';
import { loadRecents } from '@/lib/recents';

export interface Route {
  origin: string;
  destination: string;
}

interface Option {
  name: string;
  detail: string;
  icon: IconName;
}

/** Known stops first, then other common places, then exactly what was typed. */
function optionsFor(query: string, other: string, recents: string[]): Option[] {
  const typed = foldPlace(query);
  const known: Option[] = suggestPlaces(query, 8).map((place) => ({
    name: place.name,
    detail: PLACE_LOOK[place.id]?.detail ?? '',
    icon: PLACE_LOOK[place.id]?.icon ?? 'location',
  }));
  const more: Option[] = MORE_PLACES.filter(
    (name) => !typed || foldPlace(name).includes(typed),
  ).map((name) => ({ name, detail: '', icon: 'location' }));
  const before: Option[] = typed
    ? []
    : recents.map((name) => ({ name, detail: 'You searched this', icon: 'time' }));
  const seen = new Set([other]);
  const options = [...before, ...known, ...more].filter((one) => {
    if (seen.has(one.name)) return false;
    seen.add(one.name);
    return true;
  });
  const exact = options.some((one) => foldPlace(one.name) === typed);
  if (typed.length >= 2 && !exact) {
    options.push({ name: query.trim(), detail: 'Use what you typed', icon: 'create' });
  }
  return options.slice(0, 9);
}

/** From and To with suggestions underneath. Picking a destination finishes the form. */
export function PlaceForm({
  value,
  onChange,
  onDone,
  error,
  autoFocus = false,
}: {
  value: Route;
  onChange: (route: Route) => void;
  onDone?: (route: Route) => void;
  error?: string;
  autoFocus?: boolean;
}) {
  const [active, setActive] = useState<keyof Route>('destination');
  // Opening a filled field shows every stop. Suggestions narrow only once you type.
  const [typing, setTyping] = useState(false);
  const [recents, setRecents] = useState<string[]>([]);
  const origin = useRef<ComponentRef<typeof TextInput>>(null);
  const destination = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    loadRecents()
      .then(setRecents)
      .catch(() => undefined);
  }, []);

  const pick = (name: string) => {
    const next = { ...value, [active]: name };
    onChange(next);
    setTyping(false);
    if (active === 'origin') {
      setActive('destination');
      destination.current?.focus();
      return;
    }
    destination.current?.blur();
    if (next.origin.trim()) onDone?.(next);
    else origin.current?.focus();
  };

  const field = (key: keyof Route, label: string, placeholder: string) => (
    <View style={styles.field}>
      <Text variant="tiny" color="muted">
        {label}
      </Text>
      <TextInput
        ref={key === 'origin' ? origin : destination}
        accessibilityLabel={label}
        value={value[key]}
        placeholder={placeholder}
        placeholderTextColor={colors.inkMuted}
        selectionColor={colors.taxiDeep}
        cursorColor={colors.ink}
        autoFocus={autoFocus && key === 'destination'}
        autoCapitalize="words"
        autoCorrect={false}
        selectTextOnFocus
        maxLength={160}
        maxFontSizeMultiplier={1.4}
        returnKeyType={key === 'origin' ? 'next' : 'search'}
        onFocus={() => {
          setActive(key);
          setTyping(false);
        }}
        onChangeText={(text) => {
          setTyping(true);
          onChange({ ...value, [key]: text });
        }}
        onSubmitEditing={() => {
          if (value[key].trim().length >= 2) pick(value[key].trim());
        }}
        style={styles.input}
      />
    </View>
  );

  const query = typing ? value[active] : '';
  const other = active === 'origin' ? value.destination : value.origin;
  return (
    <View style={styles.wrap}>
      <View style={styles.box}>
        <View style={styles.rail}>
          <View style={styles.start} />
          <View style={styles.line} />
          <View style={styles.end} />
        </View>
        <View style={styles.fields}>
          {field('origin', 'From', 'DSCE campus')}
          <View style={styles.rule} />
          {field('destination', 'To', 'Airport, Majestic, home')}
        </View>
        <IconButton
          name="swap-vertical"
          label="Swap from and to"
          fill={colors.well}
          onPress={() => onChange({ origin: value.destination, destination: value.origin })}
        />
      </View>
      {error ? (
        <Text variant="small" color="stop" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <View>
        <Text variant="label" color="soft" style={styles.title}>
          {active === 'origin' ? 'Leaving from' : 'Going to'}
        </Text>
        {optionsFor(query, other, active === 'destination' ? recents : []).map((one) => (
          <Tap
            key={one.name}
            accessibilityLabel={one.detail ? `${one.name}, ${one.detail}` : one.name}
            depth={0.985}
            onPress={() => pick(one.name)}
            style={styles.option}
          >
            <View style={styles.icon}>
              <Icon name={one.icon} size={19} />
            </View>
            <View style={styles.fields}>
              <Text variant="strong" numberOfLines={1}>
                {one.name}
              </Text>
              {one.detail ? (
                <Text variant="tiny" color="muted">
                  {one.detail}
                </Text>
              ) : null}
            </View>
          </Tap>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.lg },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingLeft: space.lg,
    paddingRight: space.md,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
  },
  rail: { alignItems: 'center', gap: 5 },
  start: { width: 14, height: 14, borderRadius: 7, borderWidth: 4, borderColor: colors.ink },
  line: { width: 2, height: 34, borderRadius: 1, backgroundColor: colors.line },
  end: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 4,
    borderColor: colors.ink,
    backgroundColor: colors.taxi,
  },
  fields: { flex: 1, minWidth: 0 },
  field: { paddingTop: 11, paddingBottom: 9 },
  input: {
    ...type.strong,
    lineHeight: undefined,
    padding: 0,
    minHeight: 27,
    color: colors.ink,
    outlineColor: 'transparent',
  },
  rule: { height: 1, backgroundColor: colors.line },
  title: { paddingBottom: space.xs, paddingLeft: 4 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 58,
    paddingHorizontal: 4,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
});
