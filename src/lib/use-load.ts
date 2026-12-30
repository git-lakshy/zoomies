import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/components/auth/auth-provider';

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'That didn’t go through. Try again.';
}

interface Loaded<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/**
 * Loads data for a screen, again whenever `name` changes, and quietly when you come back to it.
 * Late answers to an old name are dropped. A screen opened straight from a link or an alert waits
 * for the saved login first, and loads again if the student changes.
 */
export function useLoad<T>(name: string, work: () => Promise<T>) {
  const { isLoading, isProfileLoading, profile, session } = useAuth();
  const ready = !isLoading && !isProfileLoading;
  const key = `${session ? 'live' : 'preview'} ${profile?.id} ${name}`;
  const [state, setState] = useState<Loaded<T>>({ data: null, error: null, loading: true });
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(work);
  const turn = useRef(0);
  const seen = useRef(false);

  useEffect(() => {
    latest.current = work;
  });

  const reload = useCallback(async () => {
    const mine = (turn.current += 1);
    try {
      const data = await latest.current();
      if (mine === turn.current) setState({ data, error: null, loading: false });
    } catch (caught) {
      if (mine === turn.current) {
        setState((old) => ({ ...old, error: messageOf(caught), loading: false }));
      }
    }
  }, []);

  const [lastKey, setLastKey] = useState(key);
  if (lastKey !== key) {
    setLastKey(key);
    setState({ data: null, error: null, loading: true });
  }

  useEffect(() => {
    if (ready) void reload();
  }, [key, ready, reload]);

  useFocusEffect(
    useCallback(() => {
      if (seen.current && ready) void reload();
      seen.current = true;
    }, [ready, reload]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };
  const retry = () => {
    setState({ data: null, error: null, loading: true });
    void reload();
  };
  const setData = (change: (data: T) => T) =>
    setState((old) => (old.data ? { ...old, data: change(old.data) } : old));

  return { ...state, refreshing, reload, refresh, retry, setData };
}
