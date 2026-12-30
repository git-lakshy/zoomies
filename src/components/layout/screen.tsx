import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { colors, layout, space } from '@/constants/theme';

export interface ScreenProps {
  children: ReactNode;
  header?: ReactNode;
  /** Pinned under the content and lifted above the keyboard. */
  footer?: ReactNode;
  /** Off for screens that bring their own list. */
  scroll?: boolean;
  edges?: Edge[];
  refreshing?: boolean;
  onRefresh?: () => void;
  color?: string;
  contentStyle?: StyleProp<ViewStyle>;
}

export function Screen({
  children,
  header,
  footer,
  scroll = true,
  edges = ['top'],
  refreshing = false,
  onRefresh,
  color = colors.page,
  contentStyle,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor: color }]}>
      <KeyboardAvoidingView
        behavior="padding"
        // The keyboard covers the navigation bar, and the footer already leaves room for that.
        keyboardVerticalOffset={-insets.bottom}
        style={styles.fill}
      >
        <View style={styles.column}>
          {header}
          {scroll ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              // Browsers scroll a field into view on focus, which would count as a drag.
              keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.content,
                { paddingBottom: footer ? space.xl : insets.bottom + space.xxl },
                contentStyle,
              ]}
              refreshControl={
                onRefresh ? (
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    colors={[colors.ink]}
                    tintColor={colors.ink}
                  />
                ) : undefined
              }
            >
              {children}
            </ScrollView>
          ) : (
            <View style={styles.fill}>{children}</View>
          )}
          {footer ? (
            <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>
              {footer}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { flex: 1, width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center' },
  content: { flexGrow: 1, paddingHorizontal: layout.gutter, gap: space.lg },
  footer: {
    paddingTop: space.md,
    paddingHorizontal: layout.gutter,
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
});
