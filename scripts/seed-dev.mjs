import fs from 'node:fs';
import pg from 'pg';

const url = process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

function hostOf(value) {
  try {
    return new URL(value).hostname.replace(/^\[|\]$/g, '').toLowerCase();
  } catch {
    return '';
  }
}

const host = hostOf(url);
const local = host === 'localhost' || host === '127.0.0.1' || host === '::1';

if (!local || /supabase\.co|wvcocqtfwdsljxclutjd/i.test(url)) {
  console.error('seed:dev refused: DATABASE_URL is not a local database');
  process.exit(1);
}

const sql = fs.readFileSync(new URL('../supabase/seed.dev.sql', import.meta.url), 'utf8');
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("select set_config('zoomies.local_seed', 'on', false)");
  await client.query('set search_path to public, extensions');
  await client.query(sql);
} finally {
  await client.end();
}

console.log('local seed loaded');
