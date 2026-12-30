import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, layout, radius, space, type } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { Tap } from './tap';
import { Text } from './text';

export interface FieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  /** Keep the label for screen readers but do not draw it. */
  hideLabel?: boolean;
  hint?: string;
  error?: string;
  icon?: IconName;
  right?: ReactNode;
  /** On a white card or sheet the box needs a grey face to be seen. */
  onCard?: boolean;
}

export function Field({
  label,
  hideLabel = false,
  hint,
  error,
  icon,
  right,
  onCard = false,
  secureTextEntry,
  multiline,
  onFocus,
  onBlur,
  ...rest
}: FieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  const edge = error ? colors.stop : focused ? colors.ink : 'transparent';
  return (
    <View style={styles.wrap}>
      {hideLabel ? null : <Text variant="label">{label}</Text>}
      <View
        style={[
          styles.box,
          { borderColor: edge, backgroundColor: onCard ? colors.well : colors.card },
          multiline ? styles.tall : null,
        ]}
      >
        {icon ? <Icon name={icon} size={20} color={colors.inkMuted} /> : null}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.inkMuted}
          selectionColor={colors.taxiDeep}
          cursorColor={colors.ink}
          maxFontSizeMultiplier={1.5}
          {...rest}
          multiline={multiline}
          secureTextEntry={hidden}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, multiline ? styles.multiline : null]}
        />
        {secureTextEntry ? (
          <Tap
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden((value) => !value)}
            hitSlop={12}
          >
            <Icon name={hidden ? 'eye-outline' : 'eye-off-outline'} color={colors.inkMuted} />
          </Tap>
        ) : (
          right
        )}
      </View>
      {error ? (
        <Text variant="tiny" color="stop" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="tiny" color="muted">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: layout.touch + 6,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 2,
  },
  tall: { alignItems: 'flex-start', paddingVertical: space.md },
  input: {
    ...type.body,
    lineHeight: undefined,
    flex: 1,
    minWidth: 0,
    paddingVertical: space.md,
    color: colors.ink,
    outlineColor: 'transparent',
  },
  multiline: { minHeight: 84, paddingVertical: 0, textAlignVertical: 'top' },
});
