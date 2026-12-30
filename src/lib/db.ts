import { requireSupabaseClient } from '@/lib/supabase';

export function db() {
  return requireSupabaseClient();
}

type DbError = { message?: string; hint?: string | null; code?: string };

/** The table or function is not in this project yet, so the feature behind it stays off. */
export function isNotInstalled(error: DbError): boolean {
  return ['PGRST202', 'PGRST205', '42P01', '42883'].includes(error.code ?? '');
}

export function throwDb(error: DbError): never {
  if (error.hint === 'user' && error.message) {
    throw new Error(error.message);
  }
  throw new Error('That didn’t go through. Check your connection and try again.');
}

export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  if (error) throwDb(error);
  return data as T;
}
