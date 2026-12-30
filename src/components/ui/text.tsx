import {
  Text as NativeText,
  type TextProps as NativeTextProps,
  type TextStyle,
} from 'react-native';

import { colors, type } from '@/constants/theme';

const tones = {
  ink: colors.ink,
  soft: colors.inkSoft,
  muted: colors.inkMuted,
  white: colors.white,
  go: colors.go,
  stop: colors.stop,
  sign: colors.sign,
  taxi: colors.taxiInk,
};

export type TextTone = keyof typeof tones;

export interface TextProps extends NativeTextProps {
  variant?: keyof typeof type;
  color?: TextTone;
  align?: TextStyle['textAlign'];
}

export function Text({ variant = 'body', color = 'ink', align, style, ...rest }: TextProps) {
  return (
    <NativeText
      maxFontSizeMultiplier={1.5}
      {...rest}
      style={[
        type[variant],
        { color: tones[color], includeFontPadding: false },
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}
