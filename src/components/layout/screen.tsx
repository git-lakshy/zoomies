import { useEffect, useRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { setMotion, timeMotion } from '@/components/motion/spring';
import { colors, layout, spacing } from '@/constants/theme';

export interface ScreenProps {
  children: ReactNode;
  /** Wrap content in a ScrollView (use for any screen that can overflow). */
  scroll?: boolean;
  /** Apply the standard horizontal screen padding. */
  padded?: boolean;
  /** Safe-area edges to respect. Defaults to top + bottom. */
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Full-width bar above the scroll area. */
  header?: ReactNode;
  /** Pinned footer, rendered outside the scroll area (above the keyboard). */
  footer?: ReactNode;
  footerStyle?: StyleProp<ViewStyle>;
  refreshing?: boolean;
  onRefresh?: () => void;
}

const DEFAULT_EDGES: Edge[] = ['top', 'bottom'];

function WebPull({
  refreshing,
  onRefresh,
  children,
  contentContainerStyle,
}: {
  refreshing: boolean;
  onRefresh: () => void;
  children: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const pull = useSharedValue(0);
  const atTop = useRef(true);
  const startY = useRef<number | null>(null);
  const armed = useRef(true);
  const lastWheelAt = useRef(0);
  const gestureAtTop = useRef(false);
  const indicatorStyle = useAnimatedStyle(() => ({
    height: pull.value,
    opacity: pull.value > 8 ? 1 : 0,
  }));

  useEffect(() => {
    if (refreshing) {
      setMotion(pull, 36);
      return;
    }
    if (startY.current == null) {
      timeMotion(pull, 0, reduced ? 1 : 160);
      armed.current = true;
    }
  }, [pull, reduced, refreshing]);

  const release = (distance: number) => {
    startY.current = null;
    if (distance > 56 && armed.current) {
      armed.current = false;
      onRefresh();
    }
    if (!refreshing) timeMotion(pull, 0, reduced ? 1 : 160);
  };

  return (
    <ScrollView
      contentContainerStyle={contentContainerStyle}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => {
        atTop.current = event.nativeEvent.contentOffset.y <= 0;
      }}
      onTouchStart={(event) => {
        if (!atTop.current) return;
        startY.current = event.nativeEvent.touches[0]?.pageY ?? null;
      }}
      onTouchMove={(event) => {
        if (startY.current == null || !atTop.current) return;
        const y = event.nativeEvent.touches[0]?.pageY;
        if (y == null) return;
        setMotion(pull, Math.max(0, Math.min(72, y - startY.current)));
      }}
      onTouchEnd={() => {
        release(pull.value);
      }}
      onTouchCancel={() => {
        release(0);
      }}
      {...(Platform.OS === 'web'
        ? {
            onWheel: (event: { nativeEvent: { deltaY?: number } }) => {
              const now = Date.now();
              const fresh = now - lastWheelAt.current > 150;
              lastWheelAt.current = now;
              if (fresh) gestureAtTop.current = atTop.current;
              if (!gestureAtTop.current || !atTop.current) return;
              const delta = event.nativeEvent.deltaY ?? 0;
              if (delta < -8) {
                const next = Math.min(72, pull.value + 16);
                setMotion(pull, next);
                if (next > 56) release(next);
              } else if (delta > 0) {
                setMotion(pull, 0);
              }
            },
          }
        : null)}
    >
      <Animated.View style={[styles.pull, indicatorStyle]} pointerEvents="none">
        <ActivityIndicator color={colors.accent} />
      </Animated.View>
      {children}
    </ScrollView>
  );
}

const styles = {
  pull: {
    alignItems: 'center' as const,
    justifyContent: 'flex-end' as const,
    overflow: 'hidden' as const,
  },
};

export function Screen({
  children,
  scroll = false,
  padded = true,
  edges = DEFAULT_EDGES,
  style,
  contentContainerStyle,
  header,
  footer,
  footerStyle,
  refreshing = false,
  onRefresh,
}: ScreenProps) {
  const webRefresh = Platform.OS === 'web' && onRefresh != null;
  const contentStyle = [
    { flexGrow: 1 },
    padded ? { paddingHorizontal: layout.screenPadding } : null,
    contentContainerStyle,
  ];

  const body = scroll ? (
    webRefresh && onRefresh ? (
      <WebPull refreshing={refreshing} onRefresh={onRefresh} contentContainerStyle={contentStyle}>
        {children}
      </WebPull>
    ) : (
      <ScrollView
        contentContainerStyle={contentStyle}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    )
  ) : (
    <View
      style={[
        { flex: 1 },
        padded ? { paddingHorizontal: layout.screenPadding } : null,
        contentContainerStyle,
      ]}
    >
      {children}
    </View>
  );

  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: colors.background }, style]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {header}
        {body}
        {footer ? (
          <View
            style={[
              {
                paddingHorizontal: layout.screenPadding,
                paddingTop: spacing[3],
                paddingBottom: spacing[4],
              },
              footerStyle,
            ]}
          >
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
