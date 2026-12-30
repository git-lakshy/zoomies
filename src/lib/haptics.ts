import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const quiet = Platform.OS === 'web';

/** One notch on a dial. */
export function tick(): void {
  if (!quiet) Haptics.selectionAsync().catch(() => undefined);
}

/** Something that matters went through: a ride posted, a seat given. */
export function confirm(): void {
  if (!quiet)
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}
