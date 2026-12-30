import { Image } from 'expo-image';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { colors } from '@/constants/theme';

import { art } from './art';

/** Artwork size, and where the two o's sit in it. Measured when the art is exported. */
const ART = { width: 296, height: 88, wheel: 43, top: 29, lefts: [41, 86] };

/** Turns the notch in the tyre upwards. Facing right, the o's read as c's. */
const REST = -90;

/** "zoomies" with wheels for o's. Give it the scene's distance and they roll with the cab. */
export function Wordmark({
  height = 30,
  color = colors.ink,
  distance,
}: {
  height?: number;
  color?: string;
  distance?: SharedValue<number>;
}) {
  const scale = height / ART.height;
  const size = ART.wheel * scale;
  const roll = useAnimatedStyle(() => ({
    transform: [{ rotate: `${REST + (distance ? (distance.get() * 3) % 360 : 0)}deg` }],
  }));
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Zoomies"
      style={{ width: ART.width * scale, height }}
    >
      <Image source={art.wordmark} tintColor={color} style={{ width: ART.width * scale, height }} />
      {ART.lefts.map((left) => (
        <Animated.View
          key={left}
          style={[{ position: 'absolute', left: left * scale, top: ART.top * scale }, roll]}
        >
          <Image
            source={art.wordmarkWheel}
            tintColor={color}
            style={{ width: size, height: size }}
          />
        </Animated.View>
      ))}
    </View>
  );
}
