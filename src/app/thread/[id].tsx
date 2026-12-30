import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useAlerts } from '@/components/alerts/alerts-provider';
import { useAuth } from '@/components/auth/auth-provider';
import { Bubble, type Sent } from '@/components/chat/bubble';
import { Composer } from '@/components/chat/composer';
import { countReactions, EMOJI, toggleReaction } from '@/components/chat/reactions';
import { RideBar } from '@/components/chat/ride-bar';
import { Typing } from '@/components/chat/typing';
import { Screen } from '@/components/layout/screen';
import { SafetySheet } from '@/components/ride/safety-sheet';
import { Loader } from '@/components/scene/loader';
import {
  Empty,
  ErrorNote,
  Header,
  IconButton,
  PersonRow,
  Row,
  Sheet,
  Tap,
  Text,
} from '@/components/ui';
import { shortPlace } from '@/constants/places';
import { colors, layout, radius, space } from '@/constants/theme';
import { api } from '@/lib/api';
import { dateOnly, dayLabel, firstName, listNames } from '@/lib/format';
import { loadChat } from '@/lib/pages';
import { useLoad } from '@/lib/use-load';
import type { Reaction, StudentProfile } from '@/types/domain';

const dayOf = (iso: string) => dateOnly(new Date(iso));

export default function ThreadScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const { lookAt, refresh: refreshCounts } = useAlerts();
  const me = profile?.id ?? '';

  const chat = useLoad(`chat ${id} ${me}`, async () => (profile ? loadChat(id, profile) : null));
  const [messages, setMessages] = useState<Sent[] | null>(null);
  const [reactions, setReactions] = useState<Reaction[] | null>(null);
  const [unreadFrom, setUnreadFrom] = useState<string | null>(null);
  const [typing, setTyping] = useState<string | null>(null);
  const [picked, setPicked] = useState<Sent | null>(null);
  const [people, setPeople] = useState(false);
  const [reporting, setReporting] = useState<StudentProfile | null>(null);
  const list = useRef<FlatList<Sent>>(null);
  const watcher = useRef<{ typing: (userId: string) => void } | null>(null);
  const lastTyped = useRef(0);
  const opened = useRef(new Date().toISOString());

  const pull = useCallback(
    () =>
      api()
        .loadMessages(id)
        .then((rows) => {
          setMessages((old) => [...rows, ...(old ?? []).filter((one) => one.state === 'failed')]);
          return api().markConversationRead(id, me);
        })
        .then(refreshCounts),
    [id, me, refreshCounts],
  );
  const pullReactions = useCallback(() => api().loadReactions(id).then(setReactions), [id]);

  useEffect(() => {
    if (!me) return;
    lookAt(id);
    pull().catch(() => setMessages((old) => old ?? []));
    pullReactions().catch(() => undefined);
    let quiet: ReturnType<typeof setTimeout> | undefined;
    const watch = api().watchChat(id, {
      onMessage: () => {
        setTyping(null);
        pull().catch(() => undefined);
      },
      onReaction: () => {
        pullReactions().catch(() => undefined);
      },
      onTyping: (userId) => {
        if (userId === me) return;
        setTyping(userId);
        clearTimeout(quiet);
        quiet = setTimeout(() => setTyping(null), 3000);
      },
    });
    watcher.current = watch;
    return () => {
      lookAt(null);
      clearTimeout(quiet);
      watch.stop();
    };
  }, [id, lookAt, me, pull, pullReactions]);

  // Marks where you stopped reading, once, from the count the inbox had when this opened.
  const unread = chat.data?.thread.unread ?? 0;
  if (messages && unread > 0 && unreadFrom === null) {
    const theirs = messages.filter((one) => one.senderId !== me);
    setUnreadFrom(theirs.at(-unread)?.id ?? '');
  }

  const deliver = async (draft: Sent) => {
    try {
      await api().sendMessage(id, me, draft.body);
      setMessages((old) => (old ?? []).filter((one) => one.id !== draft.id));
      await pull();
    } catch {
      setMessages((old) =>
        (old ?? []).map((one) =>
          one.id === draft.id ? { ...one, state: 'failed' as const } : one,
        ),
      );
    }
  };
  const send = (body: string) => {
    const now = new Date().toISOString();
    const draft: Sent = {
      id: `draft-${now}`,
      conversationId: id,
      senderId: me,
      body,
      createdAt: now,
      state: 'sending',
    };
    setMessages((old) => [...(old ?? []), draft]);
    list.current?.scrollToOffset({ offset: 0, animated: true });
    void deliver(draft);
  };
  const retry = (draft: Sent) => {
    setMessages((old) =>
      (old ?? []).map((one) => (one.id === draft.id ? { ...one, state: 'sending' as const } : one)),
    );
    void deliver(draft);
  };
  const tellTyping = () => {
    const now = Date.now();
    if (now - lastTyped.current < 2000) return;
    lastTyped.current = now;
    watcher.current?.typing(me);
  };
  const react = (messageId: string, emoji: string) => {
    if (!reactions) return;
    const reaction = { messageId, userId: me, emoji };
    const { next, on } = toggleReaction(reactions, reaction);
    setReactions(next);
    api()
      .setReaction(id, reaction, on)
      .catch(() => setReactions(reactions));
  };

  const rows = useMemo(() => [...(messages ?? [])].reverse(), [messages]);
  const lastFromThem = rows.find((one) => one.senderId !== me)?.id;
  const { data } = chat;
  const names = listNames((data?.others ?? []).map((person) => firstName(person.fullName)));

  if (!chat.loading && !chat.error && !data) {
    return (
      <Screen header={<Header title="Chat" />}>
        <Empty
          vehicle="scooter"
          title="This chat has closed"
          message="Chats close when someone leaves the ride, or when the host cancels it."
          action="Back to chats"
          onAction={() => router.replace('/(tabs)/chats')}
        />
      </Screen>
    );
  }

  return (
    <Screen
      scroll={false}
      header={
        <Header
          title={data ? shortPlace(data.thread.destination) : 'Chat'}
          detail={names || undefined}
          right={
            data && data.others.length > 0 ? (
              <IconButton
                name="people-outline"
                label="People in this chat"
                onPress={() => setPeople(true)}
              />
            ) : null
          }
        />
      }
      footer={data ? <Composer onSend={send} onTyping={tellTyping} /> : undefined}
    >
      {data?.listing ? (
        <RideBar listing={data.listing} suggestion={data.thread.isSuggestion} />
      ) : null}
      {chat.error ? (
        <View style={styles.pad}>
          <ErrorNote message={chat.error} onRetry={chat.retry} />
        </View>
      ) : null}
      {messages === null || chat.loading ? (
        <Loader vehicle="scooter" label="Opening the chat" />
      ) : null}
      {messages && data ? (
        <FlatList
          ref={list}
          inverted
          data={rows}
          keyExtractor={(one) => one.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          initialNumToRender={16}
          ListHeaderComponent={
            typing ? <Typing name={data.people.get(typing)?.fullName ?? 'Someone'} /> : undefined
          }
          ListFooterComponent={
            rows.length === 0 ? (
              <Text variant="small" color="soft" align="center" style={styles.hello}>
                {names ? `Say hello to ${names}.` : 'Say hello.'} Agree on the exact pickup spot
                first.
              </Text>
            ) : undefined
          }
          renderItem={({ item, index }) => {
            const older = rows[index + 1];
            const newer = rows[index - 1];
            const newDay = !older || dayOf(older.createdAt) !== dayOf(item.createdAt);
            const mark = item.id === unreadFrom;
            const opens = newDay || mark || older.senderId !== item.senderId;
            const closes =
              !newer ||
              newer.senderId !== item.senderId ||
              newer.id === unreadFrom ||
              dayOf(newer.createdAt) !== dayOf(item.createdAt);
            const mine = item.senderId === me;
            return (
              <View>
                {newDay ? (
                  <Text variant="tiny" color="muted" align="center" style={styles.day}>
                    {dayLabel(dayOf(item.createdAt))}
                  </Text>
                ) : null}
                {mark ? (
                  <View style={styles.mark}>
                    <View style={styles.rule} />
                    <Text variant="tiny" color="taxi">
                      New
                    </Text>
                    <View style={styles.rule} />
                  </View>
                ) : null}
                <Bubble
                  message={item}
                  mine={mine}
                  person={data.people.get(item.senderId)}
                  opens={opens}
                  closes={closes}
                  reactions={reactions ? countReactions(reactions, item.id, me) : []}
                  canReact={reactions !== null && !item.state}
                  nudge={reactions !== null && item.id === lastFromThem && !item.state}
                  fresh={item.createdAt > opened.current}
                  onReact={(emoji) => react(item.id, emoji)}
                  onMenu={() => reactions && setPicked(item)}
                  onRetry={() => retry(item)}
                />
              </View>
            );
          }}
        />
      ) : null}

      <Sheet visible={picked !== null} title="React" onClose={() => setPicked(null)}>
        <View style={styles.emojis}>
          {EMOJI.map((emoji) => {
            const on = Boolean(
              picked &&
              reactions?.some(
                (one) => one.messageId === picked.id && one.userId === me && one.emoji === emoji,
              ),
            );
            return (
              <Tap
                key={emoji}
                accessibilityLabel={`React with ${emoji}`}
                accessibilityState={{ selected: on }}
                depth={0.85}
                onPress={() => {
                  if (picked) react(picked.id, emoji);
                  setPicked(null);
                }}
                style={[styles.emoji, on ? styles.emojiOn : null]}
              >
                <Text style={styles.glyph}>{emoji}</Text>
              </Tap>
            );
          })}
        </View>
        <Text variant="small" color="soft" numberOfLines={3}>
          {picked?.body}
        </Text>
      </Sheet>

      <Sheet visible={people} title="In this chat" onClose={() => setPeople(false)}>
        {(data?.others ?? []).map((person) => (
          <View key={person.id} style={styles.person}>
            <PersonRow
              person={person}
              onPress={() => {
                setPeople(false);
                router.push({ pathname: '/student/[id]', params: { id: person.id } });
              }}
            />
            <Row
              icon="flag-outline"
              label={`Report or block ${firstName(person.fullName)}`}
              danger
              onPress={() => {
                setPeople(false);
                setReporting(person);
              }}
            />
          </View>
        ))}
      </Sheet>
      {reporting ? (
        <SafetySheet
          person={reporting}
          listingId={data?.thread.listingId}
          visible
          onClose={() => setReporting(null)}
          onBlocked={() => router.replace('/(tabs)/chats')}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: layout.gutter },
  list: { paddingHorizontal: layout.gutter, paddingBottom: space.md, paddingTop: space.md },
  day: { marginTop: space.lg, marginBottom: 2 },
  mark: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md },
  rule: { flex: 1, height: 1, backgroundColor: colors.taxiDeep },
  hello: { paddingVertical: space.xxl, paddingHorizontal: space.xl },
  emojis: { flexDirection: 'row', justifyContent: 'space-between' },
  emoji: {
    width: 50,
    height: 50,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.well,
  },
  emojiOn: { backgroundColor: colors.taxi },
  glyph: { fontSize: 25, lineHeight: 32 },
  person: { gap: 2 },
});
