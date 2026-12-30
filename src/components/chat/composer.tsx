import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import { Chip, ChipRow, IconButton } from '@/components/ui';
import { colors, layout, space, type } from '@/constants/theme';

/** What people actually send while finding each other at a gate. */
const QUICK = [
  'I’m at the gate',
  'On my way',
  'Running 5 min late',
  'Where are you?',
  'How many bags?',
];

export function Composer({
  onSend,
  onTyping,
}: {
  onSend: (body: string) => void;
  onTyping: () => void;
}) {
  const [body, setBody] = useState('');
  const ready = body.trim().length > 0;
  const send = () => {
    if (!ready) return;
    onSend(body.trim());
    setBody('');
  };
  return (
    <View style={styles.wrap}>
      {ready ? null : (
        <ChipRow>
          {QUICK.map((line) => (
            <Chip key={line} label={line} quiet onPress={() => onSend(line)} />
          ))}
        </ChipRow>
      )}
      <View style={styles.row}>
        <TextInput
          accessibilityLabel="Message"
          value={body}
          onChangeText={(next) => {
            setBody(next);
            if (next) onTyping();
          }}
          placeholder="Message"
          placeholderTextColor={colors.inkMuted}
          selectionColor={colors.taxiDeep}
          cursorColor={colors.ink}
          multiline
          {...(Platform.OS === 'web' ? { rows: 1 } : null)}
          maxLength={2000}
          maxFontSizeMultiplier={1.4}
          style={styles.input}
        />
        <IconButton
          name="arrow-up"
          label="Send"
          fill={ready ? colors.taxi : colors.well}
          disabled={!ready}
          onPress={send}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  input: {
    ...type.body,
    lineHeight: 22,
    flex: 1,
    minHeight: layout.touch,
    maxHeight: 124,
    paddingHorizontal: space.lg,
    paddingTop: 13,
    paddingBottom: 12,
    borderRadius: 24,
    color: colors.ink,
    backgroundColor: colors.well,
    outlineColor: 'transparent',
  },
});
