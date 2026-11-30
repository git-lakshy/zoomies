import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { ErrorState, Input, LoadingState, ScreenHeader, Text } from '@/components/ui';
import { colors, layout, opacity, radius, spacing } from '@/constants/theme';
import { formatJourneyDate, formatMoney, timeAgo } from '@/lib/format';
import {
  loadConversationMembers,
  loadInbox,
  loadListing,
  loadMessages,
  loadStudents,
  markConversationRead,
  sendMessage,
  subscribeTable,
  type ChatMessage,
} from '@/lib/rides';

const NAME_COLORS = [colors.info, colors.success, colors.warning, colors.looking, colors.text];

function localDay(value: string): string {
  const date = new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function nameColor(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash + char.charCodeAt(0)) % NAME_COLORS.length;
  return NAME_COLORS[hash] ?? colors.text;
}

export default function ThreadScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const conversationId = typeof id === 'string' ? id : '';
  const { profile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const [pin, setPin] = useState<{ pickup: string; fare: string } | null>(null);

  const refreshMessages = useCallback(async () => {
    if (!conversationId || !profile) return;
    const thread = await loadMessages(conversationId);
    setMessages(thread);
    await markConversationRead(conversationId, profile.id);
  }, [conversationId, profile]);

  const load = useCallback(async () => {
    if (!conversationId || !profile) return;
    setError(null);
    try {
      const members = await loadConversationMembers(conversationId);
      const students = await loadStudents(members);
      setNames(Object.fromEntries(students.map((person) => [person.id, person.fullName])));
      const inbox = await loadInbox().catch(() => []);
      const match = inbox.find((item) => item.id === conversationId);
      if (match) {
        const detail = await loadListing(match.listingId).catch(() => null);
        const ride = detail?.listing;
        if (ride) {
          const offer = ride.listingType === 'OFFER';
          setPin({
            pickup: ride.originDetail?.trim() || ride.origin,
            fare: offer ? formatMoney(ride.expectedContribution) : `~ ${formatMoney(ride.budget)}`,
          });
        }
      }
      await refreshMessages();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load this chat');
    } finally {
      setLoading(false);
    }
  }, [conversationId, profile, refreshMessages]);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (!conversationId) return;
    return subscribeTable(
      'messages',
      () => {
        refreshMessages().catch(() => undefined);
      },
      `conversation_id=eq.${conversationId}`,
    );
  }, [conversationId, refreshMessages]);

  const send = async () => {
    const text = body.trim();
    if (!text || !profile) return;
    setSending(true);
    setError(null);
    try {
      await sendMessage(conversationId, profile.id, text);
      setBody('');
      await refreshMessages();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Message did not send');
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen
      scroll
      header={<ScreenHeader title="Chat" tone="brand" />}
      footer={
        <View style={styles.composer}>
          <Input
            value={body}
            onChangeText={setBody}
            placeholder="Message"
            containerStyle={styles.input}
            inputStyle={styles.field}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send"
            accessibilityState={{ disabled: sending || body.trim().length === 0, busy: sending }}
            disabled={sending || body.trim().length === 0}
            onPress={send}
            style={({ pressed }) => [
              styles.send,
              sending || body.trim().length === 0 ? styles.sendDisabled : null,
              pressed && body.trim().length > 0 && !sending ? styles.sendPressed : null,
            ]}
          >
            {sending ? (
              <ActivityIndicator color={colors.textInverse} />
            ) : (
              <Ionicons name="arrow-up" size={18} color={colors.textInverse} />
            )}
          </Pressable>
        </View>
      }
    >
      {pin ? (
        <View style={styles.pin}>
          <Text variant="caption" color="muted">
            Pickup
          </Text>
          <Text variant="label">{pin.pickup}</Text>
          <Text variant="meta">{pin.fare}</Text>
        </View>
      ) : null}
      {loading ? <LoadingState label="Loading messages…" /> : null}
      {error ? <ErrorState title="Chat unavailable" message={error} onRetry={load} /> : null}
      <View style={styles.list}>
        {messages.map((message, index) => {
          const mine = message.senderId === profile?.id;
          const day = localDay(message.createdAt);
          const previous = messages[index - 1]
            ? localDay(messages[index - 1].createdAt)
            : undefined;
          return (
            <View key={message.id} style={styles.message}>
              {day !== previous ? (
                <View style={styles.day}>
                  <Text variant="caption" color="secondary">
                    {formatJourneyDate(day)}
                  </Text>
                </View>
              ) : null}
              <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                {!mine ? (
                  <Text variant="caption" style={{ color: nameColor(message.senderId) }}>
                    {names[message.senderId] ?? 'Student'}
                  </Text>
                ) : null}
                <Text variant="bodySm" color={mine ? 'inverse' : 'primary'}>
                  {message.body}
                </Text>
                <Text variant="caption" color={mine ? 'inverse' : 'muted'}>
                  {timeAgo(message.createdAt)}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing[2],
    marginTop: spacing[3],
    paddingBottom: spacing[6],
  },
  message: {
    gap: spacing[2],
  },
  day: {
    alignSelf: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  bubble: {
    maxWidth: '85%',
    gap: spacing[1],
    padding: spacing[3],
    borderRadius: radius.lg,
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: colors.accent,
  },
  theirs: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendDisabled: {
    opacity: opacity.disabled,
  },
  send: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  sendPressed: {
    backgroundColor: colors.accentPressed,
  },
  pin: {
    gap: spacing[1],
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    minHeight: layout.minTouchTarget,
  },
  input: {
    flex: 1,
  },
  field: {
    minHeight: layout.minTouchTarget,
  },
});
