import { useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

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
  /** Pinned footer, rendered outside the scroll area (above the keyboard). */
  footer?: ReactNode;
  footerStyle?: StyleProp<ViewStyle>;
  refreshing?: boolean;
  onRefresh?: () => void;
}

const DEFAULT_EDGES: Edge[] = ['top', 'bottom'];

export function Screen({
  children,
  scroll = false,
  padded = true,
  edges = DEFAULT_EDGES,
  style,
  contentContainerStyle,
  footer,
  footerStyle,
  refreshing = false,
  onRefresh,
}: ScreenProps) {
  const atTop = useRef(true);
  const startY = useRef<number | null>(null);
  const pulled = useRef(0);
  const [pull, setPull] = useState(0);
  const webRefresh = Platform.OS === 'web' && onRefresh != null;

  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[
        { flexGrow: 1 },
        padded ? { paddingHorizontal: layout.screenPadding } : null,
        contentContainerStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={(event) => {
        atTop.current = event.nativeEvent.contentOffset.y <= 0;
      }}
      onTouchStart={(event) => {
        if (!webRefresh || !atTop.current) return;
        startY.current = event.nativeEvent.touches[0]?.pageY ?? null;
      }}
      onTouchMove={(event) => {
        if (!webRefresh || startY.current == null || !atTop.current) return;
        const y = event.nativeEvent.touches[0]?.pageY;
        if (y == null) return;
        const next = Math.max(0, Math.min(72, y - startY.current));
        pulled.current = next;
        setPull(next);
      }}
      onTouchEnd={() => {
        if (webRefresh && pulled.current > 56) onRefresh();
        startY.current = null;
        pulled.current = 0;
        setPull(0);
      }}
      refreshControl={
        onRefresh && !webRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        ) : undefined
      }
    >
      {webRefresh && (pull > 8 || refreshing) ? (
        <ActivityIndicator color={colors.accent} style={{ height: Math.max(pull, refreshing ? 36 : 0) }} />
      ) : null}
      {children}
    </ScrollView>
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
