import fs from 'node:fs';
import pg from 'pg';

const url = process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const host = url.match(/@([^/:]+)/)?.[1] ?? '';
const local = host === 'localhost' || host === '127.0.0.1' || host === '::1';

if (!local || /supabase\.co|wvcocqtfwdsljxclutjd/i.test(url)) {
  console.error('seed:dev refused: DATABASE_URL is not a local database');
  process.exit(1);
}

const sql = fs.readFileSync(new URL('../supabase/seed.dev.sql', import.meta.url), 'utf8');
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(sql);
} finally {
  await client.end();
}

console.log('local seed loaded');
