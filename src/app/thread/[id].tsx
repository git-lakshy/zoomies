import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { Button, ErrorState, Input, LoadingState, ScreenHeader, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import { timeAgo } from '@/lib/format';
import {
  loadConversationMembers,
  loadMessages,
  loadStudents,
  markConversationRead,
  sendMessage,
  subscribeTable,
  type ChatMessage,
} from '@/lib/rides';

export default function ThreadScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const conversationId = typeof id === 'string' ? id : '';
  const { profile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [group, setGroup] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!conversationId || !profile) return;
    setError(null);
    try {
      const [thread, members] = await Promise.all([
        loadMessages(conversationId),
        loadConversationMembers(conversationId),
      ]);
      setMessages(thread);
      setGroup(members.length > 2);
      if (members.length > 2) {
        const students = await loadStudents(members);
        setNames(Object.fromEntries(students.map((person) => [person.id, person.fullName])));
      }
      await markConversationRead(conversationId, profile.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load this chat');
    } finally {
      setLoading(false);
    }
  }, [conversationId, profile]);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (!conversationId) return;
    return subscribeTable('messages', () => {
      load();
    }, `conversation_id=eq.${conversationId}`);
  }, [conversationId, load]);

  const send = async () => {
    const text = body.trim();
    if (!text || !profile) return;
    setSending(true);
    setError(null);
    try {
      await sendMessage(conversationId, profile.id, text);
      setBody('');
      await load();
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
          />
          <Button label="Send" size="sm" loading={sending} onPress={send} />
        </View>
      }
    >
      <ScreenHeader title="Chat" />
      {loading ? <LoadingState label="Loading messages…" /> : null}
      {error ? <ErrorState title="Chat unavailable" message={error} onRetry={load} /> : null}
      <View style={styles.list}>
        {messages.map((message) => {
          const mine = message.senderId === profile?.id;
          return (
            <View key={message.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              {group ? (
                <Text variant="caption" color={mine ? 'inverse' : 'muted'}>
                  {mine ? 'You' : names[message.senderId] ?? 'Student'}
                </Text>
              ) : null}
              <Text variant="bodySm" color={mine ? 'inverse' : 'primary'}>
                {message.body}
              </Text>
              <Text variant="caption" color={mine ? 'inverse' : 'muted'}>
                {timeAgo(message.createdAt)}
              </Text>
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
  bubble: {
    maxWidth: '85%',
    gap: spacing[1],
    padding: spacing[3],
    borderRadius: radius.md,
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
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing[2],
  },
  input: {
    flex: 1,
  },
});
