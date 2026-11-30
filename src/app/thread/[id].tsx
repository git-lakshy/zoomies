import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { ErrorState, Input, LoadingState, ScreenHeader, Text } from '@/components/ui';
import { colors, layout, radius, spacing } from '@/constants/theme';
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
    return subscribeTable('messages', () => {
      refreshMessages().catch(() => undefined);
    }, `conversation_id=eq.${conversationId}`);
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
            disabled={sending || body.trim().length === 0}
            onPress={send}
            style={({ pressed }) => [styles.send, pressed ? styles.sendPressed : null]}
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
      <ScreenHeader title="Chat" />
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
          const day = message.createdAt.slice(0, 10);
          const previous = messages[index - 1]?.createdAt.slice(0, 10);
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
    backgroundColor: colors.background,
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
    backgroundColor: colors.background,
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
