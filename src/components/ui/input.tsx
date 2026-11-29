import { Ionicons } from '@expo/vector-icons';
import { forwardRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';
import type { IconName } from '@/types/ui';

import { Text } from './text';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  leftIcon?: IconName;
  rightAccessory?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
}

export const Input = forwardRef<ComponentRef<typeof TextInput>, InputProps>(function Input(
  {
    label,
    hint,
    error,
    required = false,
    leftIcon,
    rightAccessory,
    containerStyle,
    inputStyle,
    onFocus,
    onBlur,
    secureTextEntry,
    multiline,
    editable = true,
    ...rest
  },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const [obscured, setObscured] = useState(Boolean(secureTextEntry));

  const borderColor = error
    ? colors.danger
    : focused
      ? colors.accent
      : colors.border;

  return (
    <View style={containerStyle}>
      {label ? (
        <View style={styles.labelRow}>
          <Text variant="label" color="secondary">
            {label}
            {required ? <Text color="accent"> *</Text> : null}
          </Text>
        </View>
      ) : null}

      <View
        style={[
          styles.field,
          {
            borderColor,
            alignItems: multiline ? 'flex-start' : 'center',
            minHeight: multiline ? 112 : 52,
            opacity: editable ? 1 : 0.6,
          },
        ]}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={18}
            color={focused ? colors.accent : colors.textMuted}
            style={styles.leftIcon}
          />
        ) : null}

        <TextInput
          ref={ref}
          {...rest}
          multiline={multiline}
          editable={editable}
          secureTextEntry={obscured}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.accent}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            typography.body,
            styles.input,
            { color: colors.text },
            multiline ? styles.inputMultiline : null,
            inputStyle,
          ]}
        />

        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={obscured ? 'Show password' : 'Hide password'}
            onPress={() => setObscured((value) => !value)}
            hitSlop={8}
            style={styles.accessory}
          >
            <Ionicons
              name={obscured ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={colors.textMuted}
            />
          </Pressable>
        ) : (
          rightAccessory
        )}
      </View>

      {error ? (
        <Text variant="caption" color="danger" style={styles.helper}>
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" color="muted" style={styles.helper}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  field: {
    flexDirection: 'row',
    backgroundColor: colors.input,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3] + 2,
    paddingVertical: spacing[3],
  },
  leftIcon: {
    marginRight: spacing[2] + 2,
    marginTop: 1,
  },
  input: {
    flex: 1,
    padding: 0,
    margin: 0,
  },
  inputMultiline: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  accessory: {
    marginLeft: spacing[2],
    alignSelf: 'center',
  },
  helper: {
    marginTop: spacing[1] + 2,
  },
});
