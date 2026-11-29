import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

/** Icon names are restricted to the Ionicons glyph map. */
export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Semantic tones shared by badges, chips and states. */
export type Tone = 'accent' | 'success' | 'danger' | 'info' | 'warning' | 'neutral';
