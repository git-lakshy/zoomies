import { useEffect, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, layout, motion, radius, space } from '@/constants/theme';

import { Button } from './button';
import { IconButton } from './icon-button';
import { Text } from './text';

/** Panel from the bottom edge. Tapping outside, the close button and Android back all dismiss it. */
export function Sheet({
  visible,
  title,
  onClose,
  children,
  footer,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const still = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  const open = useSharedValue(0);
  useEffect(() => {
    open.set(
      withTiming(visible ? 1 : 0, {
        duration: still ? 0 : visible ? motion.sheet : motion.quick,
        easing: visible ? Easing.bezier(0.23, 1, 0.32, 1) : Easing.in(Easing.quad),
      }),
    );
    if (visible) return;
    const gone = setTimeout(() => setMounted(false), motion.quick + 20);
    return () => clearTimeout(gone);
  }, [open, still, visible]);

  const shade = useAnimatedStyle(() => ({ opacity: open.get() }));
  const rise = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(open.get(), [0, 1], [height * 0.6, 0]) }],
  }));

  if (!mounted) return null;
  return (
    <Modal
      transparent
      visible
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.shade, shade]}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={-insets.bottom}
        pointerEvents="box-none"
        style={styles.dock}
      >
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { maxHeight: height * 0.88, paddingBottom: insets.bottom + space.lg },
            rise,
          ]}
        >
          <View style={styles.head}>
            <Text variant="heading" accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
            <IconButton name="close" label="Close" fill={colors.well} onPress={onClose} />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={styles.scroll}
            contentContainerStyle={styles.body}
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.foot}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Asks before something that cannot be taken back. */
export function Confirm({
  visible,
  title,
  message,
  action,
  keep = 'Go back',
  danger = false,
  busy = false,
  error,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  message: string;
  action: string;
  keep?: string;
  danger?: boolean;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet
      visible={visible}
      title={title}
      onClose={busy ? () => undefined : onClose}
      footer={
        <View style={styles.pair}>
          <Button label={keep} kind="soft" disabled={busy} onPress={onClose} grow />
          <Button
            label={action}
            kind={danger ? 'danger' : 'main'}
            busy={busy}
            onPress={onConfirm}
            grow
          />
        </View>
      }
    >
      <Text color="soft">{message}</Text>
      {error ? (
        <Text variant="small" color="stop">
          {error}
        </Text>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  shade: { backgroundColor: colors.scrim },
  dock: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    width: '100%',
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    paddingTop: space.lg,
    borderTopLeftRadius: radius.xl + 4,
    borderTopRightRadius: radius.xl + 4,
    backgroundColor: colors.card,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xl },
  title: { flex: 1 },
  scroll: { flexGrow: 0 },
  body: {
    gap: space.lg,
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
    paddingBottom: space.lg,
  },
  foot: { paddingHorizontal: space.xl, paddingTop: space.sm, gap: space.sm },
  pair: { flexDirection: 'row', gap: space.sm },
});
