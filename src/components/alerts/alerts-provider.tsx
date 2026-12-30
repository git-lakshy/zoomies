import { useRouter, type Href } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from '@/components/auth/auth-provider';
import { api } from '@/lib/api';
import {
  alertAccess,
  askForAlerts,
  pushToken,
  setOnScreen,
  setUpAlerts,
  showAlert,
  useAlertTaps,
} from '@/lib/notify';
import type { Note } from '@/types/domain';

import { Banner } from './banner';
import { noteTitle } from './note-look';

interface Alerts {
  /** Unread chat messages. */
  messages: number;
  /** Unread alerts. */
  notes: number;
  refresh: () => void;
  /** The last alert to arrive, so an open screen can update itself. */
  latest: Note | null;
  /** The chat on screen. Its messages do not raise an alert. */
  lookAt: (conversationId: string | null) => void;
  /** Asks for permission the first time alerts would be useful. Never asks twice. */
  offer: () => Promise<void>;
}

const AlertsContext = createContext<Alerts | null>(null);

export function useAlerts(): Alerts {
  const value = useContext(AlertsContext);
  if (!value) throw new Error('useAlerts needs <AlertsProvider>');
  return value;
}

export function noteUrl(note: Pick<Note, 'conversationId' | 'listingId'>): string {
  if (note.conversationId) return `/thread/${note.conversationId}`;
  return note.listingId ? `/listing/${note.listingId}` : '/notifications';
}

/** Listens for new alerts everywhere in the app, shows them, and keeps the unread counts. */
export function AlertsProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { profile, session, isPreview } = useAuth();
  const [counts, setCounts] = useState({ messages: 0, notes: 0 });
  const [latest, setLatest] = useState<Note | null>(null);
  const [banner, setBanner] = useState<Note | null>(null);
  const looking = useRef<string | null>(null);
  /** The server pushes to this phone, so the app must not raise the same alert again. */
  const pushed = useRef(false);
  const userId = profile?.id;
  const ready = Boolean(userId) && (isPreview || profile?.verificationStatus === 'VERIFIED');

  useEffect(setUpAlerts, []);

  const open = useCallback((url: string) => router.push(url as Href), [router]);
  useAlertTaps(open);

  const refresh = useCallback(() => {
    if (!ready) return;
    api()
      .unreadCounts()
      .then(setCounts)
      .catch(() => undefined);
  }, [ready]);

  useEffect(() => {
    if (!ready || !userId) return;
    refresh();
    return api().watchNotes(userId, (note) => {
      refresh();
      setLatest(note);
      if (note.conversationId && note.conversationId === looking.current) return;
      if (pushed.current) return;
      const alert = { title: noteTitle(note), body: note.body, url: noteUrl(note) };
      showAlert(alert)
        .catch(() => false)
        .then((shown) => {
          if (!shown) setBanner(note);
        });
    });
  }, [ready, refresh, session, userId]);

  const register = useCallback(async () => {
    pushed.current = false;
    if (!session || !ready) return;
    const token = await pushToken();
    if (token) pushed.current = await api().savePushToken(token);
  }, [ready, session]);

  useEffect(() => {
    register().catch(() => undefined);
  }, [register]);

  const offer = useCallback(async () => {
    if ((await alertAccess()) !== 'ask') return;
    if ((await askForAlerts()) === 'on') await register();
  }, [register]);

  const lookAt = useCallback((conversationId: string | null) => {
    looking.current = conversationId;
    setOnScreen(conversationId ? `/thread/${conversationId}` : null);
  }, []);

  const value = useMemo(
    () => ({ ...counts, latest, refresh, lookAt, offer }),
    [counts, latest, lookAt, offer, refresh],
  );
  return (
    <AlertsContext.Provider value={value}>
      {children}
      <Banner
        note={banner}
        onClose={() => setBanner(null)}
        onOpen={(note) => {
          setBanner(null);
          open(noteUrl(note));
        }}
      />
    </AlertsContext.Provider>
  );
}

/** Reloads an open screen when an alert about it comes in. */
export function useLiveReload(reload: () => Promise<void>, about?: string): void {
  const { latest } = useAlerts();
  useEffect(() => {
    if (latest && (!about || latest.listingId === about)) void reload();
  }, [about, latest, reload]);
}
