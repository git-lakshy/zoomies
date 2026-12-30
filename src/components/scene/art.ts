/** Flat art, drawn in assets/art/src and exported at 1x, 2x and 3x. */

export const art = {
  cab: require('@/assets/art/cab.png'),
  car: require('@/assets/art/car.png'),
  riderA: require('@/assets/art/rider-1.png'),
  riderB: require('@/assets/art/rider-2.png'),
  wheel: require('@/assets/art/wheel.png'),
  street: require('@/assets/art/street.png'),
  skyline: require('@/assets/art/skyline.png'),
  skylineLit: require('@/assets/art/skyline-lit.png'),
  kerb: require('@/assets/art/kerb.png'),
  lane: require('@/assets/art/lane.png'),
  wordmark: require('@/assets/art/wordmark.png'),
  wordmarkWheel: require('@/assets/art/wordmark-o.png'),
  mark: require('@/assets/art/mark.png'),
};

/** Whole vehicles, wheels included, for tiles and small loaders. */
export const vehicles = {
  cab: { source: require('@/assets/art/cab-full.png'), width: 132, height: 62 },
  car: { source: require('@/assets/art/car-full.png'), width: 132, height: 62 },
  auto: { source: require('@/assets/art/auto.png'), width: 92, height: 70 },
  scooter: { source: require('@/assets/art/scooter.png'), width: 74, height: 70 },
  bus: { source: require('@/assets/art/bus.png'), width: 196, height: 86 },
  waver: { source: require('@/assets/art/waver.png'), width: 34, height: 48 },
} as const;

export type VehicleName = keyof typeof vehicles;
