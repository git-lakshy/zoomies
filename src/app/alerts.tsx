import { useCallback, useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { useAlerts } from '@/components/alerts/alerts-provider';
import { Screen } from '@/components/layout/screen';
import { Button, Group, Header, Icon, SwitchRow, Text, type IconName } from '@/components/ui';
import { colors, radius, space } from '@/constants/theme';
import {
  alertAccess,
  alertsSupported,
  remindersOn,
  setReminders,
  showAlert,
  type AlertAccess,
} from '@/lib/notify';

const reasons: { icon: IconName; text: string }[] = [
  { icon: 'hand-left-outline', text: 'Someone asks for a seat in your ride' },
  { icon: 'checkmark-circle-outline', text: 'A host answers you' },
  { icon: 'chatbubble-outline', text: 'A new message in a ride chat' },
  { icon: 'car-outline', text: 'A ride you’re in changes or is cancelled' },
];

export default function AlertSettingsScreen() {
  const { offer } = useAlerts();
  const [access, setAccess] = useState<AlertAccess | null>(null);
  const [reminders, setRemindersState] = useState(true);
  const [tested, setTested] = useState(false);

  const read = useCallback(
    () =>
      Promise.all([alertAccess(), remindersOn()]).then(([nextAccess, nextReminders]) => {
        setAccess(nextAccess);
        setRemindersState(nextReminders);
      }),
    [],
  );
  useEffect(() => {
    read().catch(() => undefined);
  }, [read]);

  const on = access === 'on';
  return (
    <Screen header={<Header title="Alerts and reminders" />}>
      <View style={[styles.state, { backgroundColor: on ? colors.goSoft : colors.taxiSoft }]}>
        <View style={styles.line}>
          <Icon
            name={on ? 'notifications' : 'notifications-off-outline'}
            size={24}
            color={on ? colors.go : colors.taxiInk}
          />
          <Text variant="strong" style={styles.grow}>
            {!alertsSupported
              ? 'Alerts show inside the app here'
              : on
                ? 'Alerts are on'
                : 'Alerts are off'}
          </Text>
        </View>
        <Text variant="small" color="soft">
          {!alertsSupported
            ? 'A browser can’t show phone notifications. On a phone, they arrive even when Zoomies is closed.'
            : on
              ? 'You hear from Zoomies about your own rides and nothing else.'
              : access === 'blocked'
                ? 'They’re turned off in your phone settings.'
                : 'Turn them on so you don’t miss an answer.'}
        </Text>
        {alertsSupported && access === 'ask' ? (
          <Button label="Turn on alerts" kind="ink" size="md" onPress={() => offer().then(read)} />
        ) : null}
        {alertsSupported && access === 'blocked' ? (
          <Button
            label="Open phone settings"
            kind="ink"
            size="md"
            onPress={() => Linking.openSettings()}
          />
        ) : null}
        {on ? (
          <Button
            label={tested ? 'Sent. Look at the top of your screen' : 'Send me a test alert'}
            kind="ink"
            size="md"
            onPress={async () => {
              setTested(
                await showAlert({
                  title: 'This is what an alert looks like',
                  body: 'Tap it to open your alerts.',
                  url: '/notifications',
                }),
              );
            }}
          />
        ) : null}
      </View>

      <Group title="Reminders">
        <SwitchRow
          icon="alarm-outline"
          label="Before you leave"
          detail="30 minutes ahead of every ride you’re in. Works without internet."
          value={reminders && on}
          disabled={!on}
          onChange={(value) => {
            setRemindersState(value);
            setReminders(value).catch(() => setRemindersState(!value));
          }}
        />
      </Group>

      <View style={styles.list}>
        <Text variant="label" color="soft">
          You get an alert when
        </Text>
        {reasons.map((one) => (
          <View key={one.text} style={styles.line}>
            <Icon name={one.icon} size={20} color={colors.inkSoft} />
            <Text variant="small" style={styles.grow}>
              {one.text}
            </Text>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  state: { gap: space.md, padding: space.lg, borderRadius: radius.xl },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  grow: { flex: 1 },
  list: { gap: space.md, paddingHorizontal: 4 },
});
