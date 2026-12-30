import { useRef, useState } from 'react';

import { messageOf } from './use-load';

/** Runs one tap at a time and keeps the failure, so a double tap cannot send twice. */
export function useAction() {
  const running = useRef(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (name: string, work: () => Promise<unknown>): Promise<boolean> => {
    if (running.current) return false;
    running.current = true;
    setBusy(name);
    setError(null);
    try {
      await work();
      return true;
    } catch (caught) {
      setError(messageOf(caught));
      return false;
    } finally {
      running.current = false;
      setBusy(null);
    }
  };
  return { run, busy, error, setError };
}
