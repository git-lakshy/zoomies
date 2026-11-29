import { ScrollView, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui';
import { foldPlace, suggestPlaces } from '@/constants/places';
import { colors, spacing } from '@/constants/theme';

const FADE = [0.15, 0.4, 0.7, 1];

export function PlaceSuggestions({
  query,
  onPick,
}: {
  query: string;
  onPick: (name: string) => void;
}) {
  const places = suggestPlaces(query, query.trim() ? 6 : 8);
  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {places.map((place) => (
          <Chip
            key={place.id}
            label={place.name}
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingRight: spacing[8],
  },
  fade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: spacing[8],
    flexDirection: 'row',
  },
  fadeStep: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
