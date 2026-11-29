import { requireSupabaseClient } from '@/lib/supabase';

export function db() {
  return requireSupabaseClient();
}

export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  if (error) {
    throw new Error(error.message);
  }
  return data as T;
}
