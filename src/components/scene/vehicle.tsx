import { Image } from 'expo-image';
import type { StyleProp, ImageStyle } from 'react-native';

import { vehicles, type VehicleName } from './art';

export function Vehicle({
  name,
  width,
  style,
}: {
  name: VehicleName;
  width?: number;
  style?: StyleProp<ImageStyle>;
}) {
  const art = vehicles[name];
  const wide = width ?? art.width;
  return (
    <Image
      source={art.source}
      accessible={false}
      style={[{ width: wide, height: (wide * art.height) / art.width }, style]}
    />
  );
}
