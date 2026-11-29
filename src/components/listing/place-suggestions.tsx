import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui';
import { foldPlace, suggestPlaces } from '@/constants/places';
import { spacing } from '@/constants/theme';

export function PlaceSuggestions({
  query,
  onPick,
}: {
  query: string;
  onPick: (name: string) => void;
}) {
  const places = suggestPlaces(query, query.trim() ? 6 : 8);
  return (
    <View style={styles.row}>
      {places.map((place) => (
        <Chip
          key={place.id}
          label={place.name}
          selected={foldPlace(query) === foldPlace(place.name)}
          onPress={() => onPick(place.name)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
});
