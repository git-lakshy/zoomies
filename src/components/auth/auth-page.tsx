import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { Vehicle } from '@/components/scene/vehicle';
import type { VehicleName } from '@/components/scene/art';
import { Header, Text } from '@/components/ui';
import { colors, space } from '@/constants/theme';

/** Shared frame for logging in, signing up and passwords. */
export function AuthPage({
  title,
  lead,
  vehicle = 'cab',
  back = true,
  footer,
  children,
}: {
  title: string;
  lead?: string;
  vehicle?: VehicleName;
  back?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Screen header={back ? <Header /> : undefined} footer={footer}>
      <View style={styles.head}>
        <View style={styles.kerb}>
          <Vehicle name={vehicle} width={vehicle === 'waver' ? 36 : 84} />
          <View style={styles.road} />
        </View>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {lead ? <Text color="soft">{lead}</Text> : null}
      </View>
      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: 6, paddingTop: space.sm },
  kerb: { alignSelf: 'flex-start', alignItems: 'center', marginBottom: space.md },
  road: { width: 128, height: 4, borderRadius: 2, backgroundColor: colors.ink },
});
