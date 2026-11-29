import { requireSupabaseClient } from '@/lib/supabase';

export function db() {
  return requireSupabaseClient();
}

type DbError = { message?: string; hint?: string | null };

export function throwDb(error: DbError): never {
  if (error.hint === 'user' && error.message) {
    throw new Error(error.message);
  }
  throw new Error('Something went wrong. Try again.');
}

export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  if (error) throwDb(error);
  return data as T;
}
