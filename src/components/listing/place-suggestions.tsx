import { ScrollView, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui';
import { foldPlace, suggestPlaces, type CampusPlace } from '@/constants/places';
import { colors, layout, spacing } from '@/constants/theme';

const FADE = [0, 0.2, 0.4, 0.6, 0.8, 1];

function chipLabel(place: CampusPlace, aliases: boolean): string {
  if (!aliases) return place.name;
  const shorts = place.aliases.filter((alias) => alias.length <= 4);
  if (shorts.length === 0) return place.name;
  return `${place.name} · ${shorts.join(', ')}`;
}

export function PlaceSuggestions({
  query,
  onPick,
  bleed = false,
  aliases = false,
}: {
  query: string;
  onPick: (name: string) => void;
  bleed?: boolean;
  aliases?: boolean;
}) {
  const places = suggestPlaces(query, query.trim() ? 6 : 8);
  return (
    <View style={[styles.wrap, bleed ? styles.bleed : null]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {places.map((place) => (
          <Chip
            key={place.id}
            label={chipLabel(place, aliases)}
            selected={foldPlace(query) === foldPlace(place.name)}
            onPress={() => onPick(place.name)}
          />
        ))}
      </ScrollView>
      <View pointerEvents="none" style={styles.fade}>
        {FADE.map((opacity, index) => (
          <View key={index} style={[styles.fadeStep, { opacity }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
  },
  bleed: {
    marginHorizontal: -layout.screenPadding,
    paddingLeft: layout.screenPadding,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingRight: spacing[12] + spacing[2],
  },
  fade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: spacing[12] + spacing[2],
    flexDirection: 'row',
  },
  fadeStep: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
