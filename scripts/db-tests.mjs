import pg from 'pg';

const url = process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const id = (n) => `00000000-0000-4000-a000-${String(n).padStart(12, '0')}`;

const failures = [];

function check(name, condition, detail = '') {
  if (!condition) failures.push(`${name}${detail ? `: ${detail}` : ''}`);
  else console.log(`ok ${name}`);
}

async function admin(sql, params = []) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    return await client.query(sql, params);
  } finally {
    await client.end();
  }
}

async function withUser(userId) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  await client.query('begin');
  await client.query(`select set_config('request.jwt.claims', $1, true)`, [
    JSON.stringify({ sub: userId, role: 'authenticated' }),
  ]);
  await client.query('set local role authenticated');
  return client;
}

async function finish(client, commit) {
  await client.query(commit ? 'commit' : 'rollback');
  await client.end();
}

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const date = tomorrow.toISOString().slice(0, 10);

const anon = new pg.Client({ connectionString: url });
await anon.connect();
await anon.query('begin');
await anon.query('set local role anon');
const anonListings = await anon.query('select count(*)::int as n from public.travel_listings');
check('anon cannot read listings', anonListings.rows[0].n === 0, String(anonListings.rows[0].n));
await finish(anon, false);

const reader = await withUser(id(1));
const ownProfile = await reader.query('select count(*)::int as n from public.profiles');
check('profile select is owner only', ownProfile.rows[0].n === 1, String(ownProfile.rows[0].n));
const cards = await reader.query('select count(*)::int as n from public.student_cards');
check('student cards hide a blocked classmate', cards.rows[0].n === 29, String(cards.rows[0].n));
const blockedListing = await reader.query(
  `select count(*)::int as n from public.travel_listings where creator_id = $1`,
  [id(30)],
);
check(
  'blocked host listings are hidden',
  blockedListing.rows[0].n === 0,
  String(blockedListing.rows[0].n),
);
const browse = await reader.query(
  `select count(*)::int as n from public.browse_listings('HOT', 'ALL', 'airport')`,
);
check('browse returns airport rows', browse.rows[0].n > 0, String(browse.rows[0].n));
await finish(reader, false);

const host = await withUser(id(1));
const published = await host.query(
  `select public.publish_offer(
     'PERSONAL_VEHICLE'::public.transport_type,
     'DSCE Main Gate',
     'Race last seat',
     $1::date,
     '18:30'::time,
     10::smallint,
     1::smallint,
     100::numeric,
     'Gate',
     'One seat'
   )`,
  [date],
);
const listingId = published.rows[0].publish_offer;
await finish(host, true);
check('host can publish an offer', Boolean(listingId));

const requests = [];
for (const student of [2, 3]) {
  const rider = await withUser(id(student));
  const row = await rider.query(
    `select public.request_to_join($1::uuid, 1::smallint, 'Last seat') as id`,
    [listingId],
  );
  requests.push(row.rows[0].id);
  await finish(rider, true);
}
check('two students can request the last seat', requests.length === 2);

const duplicate = await withUser(id(2));
let duplicateMessage = '';
try {
  await duplicate.query(`select public.request_to_join($1::uuid, 1::smallint, 'Again')`, [
    listingId,
  ]);
  await finish(duplicate, true);
  duplicateMessage = 'allowed';
} catch (error) {
  duplicateMessage = error instanceof Error ? error.message : String(error);
  await finish(duplicate, false);
}
check(
  'a second live request is rejected',
  /already have a request/i.test(duplicateMessage),
  duplicateMessage,
);

const approvers = [0, 1].map(async (index) => {
  const client = await withUser(id(1));
  try {
    await client.query(`select public.respond_to_request($1, true)`, [requests[index]]);
    await finish(client, true);
    return 'approved';
  } catch (error) {
    await finish(client, false);
    return error instanceof Error ? error.message : String(error);
  }
});
const outcomes = await Promise.all(approvers);
const approved = outcomes.filter((item) => item === 'approved');
const rejected = outcomes.filter((item) => item !== 'approved');
check('one approval wins the last seat', approved.length === 1, outcomes.join(' | '));
check(
  'the other approval is refused',
  rejected.length === 1 && /not enough seats|not open/i.test(rejected[0]),
  rejected.join(' | '),
);

const seats = await admin(
  `select seats_available, status, (select count(*) from public.ride_members where listing_id = $1 and membership_status = 'ACTIVE')::int as members from public.travel_listings where id = $1`,
  [listingId],
);
check(
  'ledger matches one active member',
  seats.rows[0].members === 1 && seats.rows[0].seats_available === 0,
  JSON.stringify(seats.rows[0]),
);
check('full ride is not open', seats.rows[0].status === 'FULL', seats.rows[0].status);

const outsider = await withUser(id(29));
const leaked = await outsider.query(`select count(*)::int as n from public.messages`);
check('messages stay inside the conversation', leaked.rows[0].n === 0, String(leaked.rows[0].n));
await finish(outsider, false);

const member = await withUser(id(4));
const visible = await member.query(`select count(*)::int as n from public.messages`);
check('a ride member can read their messages', visible.rows[0].n > 0, String(visible.rows[0].n));
await finish(member, false);

if (failures.length > 0) {
  console.error(failures.map((item) => `FAIL ${item}`).join('\n'));
  process.exit(1);
}

console.log('db tests passed');
