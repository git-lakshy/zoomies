import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'zoomies.recents';
const KEEP = 3;

/** Places searched on this phone, newest first. */
export async function loadRecents(): Promise<string[]> {
  try {
    const saved: unknown = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]');
    return Array.isArray(saved)
      ? saved.filter((one) => typeof one === 'string').slice(0, KEEP)
      : [];
  } catch {
    return [];
  }
}

export async function saveRecent(place: string): Promise<void> {
  const rest = (await loadRecents()).filter((one) => one !== place);
  await AsyncStorage.setItem(KEY, JSON.stringify([place, ...rest].slice(0, KEEP))).catch(
    () => undefined,
  );
}
