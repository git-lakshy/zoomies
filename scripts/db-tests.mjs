import fs from 'node:fs';
import pg from 'pg';

const { FONT_LICENSES } = await import('../src/constants/font-licenses.ts');
const { PLACE_RULES, placesInsertValues } = await import('../src/constants/places.ts');

const url = process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

function hostOf(value) {
  try {
    return new URL(value).hostname.replace(/^\[|\]$/g, '').toLowerCase();
  } catch {
    return '';
  }
}

const databaseHost = hostOf(url);
if (
  (databaseHost !== 'localhost' && databaseHost !== '127.0.0.1' && databaseHost !== '::1') ||
  /supabase\.co/i.test(url)
) {
  console.error('db tests refused: DATABASE_URL is not a local database');
  process.exit(1);
}

const collegeId = '00000000-0000-4000-f000-0000000000c0';
const ids = {
  host: '00000000-0000-4000-f000-000000000001',
  riderA: '00000000-0000-4000-f000-000000000002',
  riderB: '00000000-0000-4000-f000-000000000003',
  outsider: '00000000-0000-4000-f000-000000000004',
};

const migrationSql = fs.readFileSync(
  new URL('../supabase/migrations/0001_initial.sql', import.meta.url),
  'utf8',
);
const failures = [];
check(
  'the client place list matches the migration',
  migrationSql.includes(placesInsertValues()) &&
    migrationSql.includes(`char_length(q) < ${PLACE_RULES.minQueryLength}`) &&
    migrationSql.includes(
      `char_length(public.fold_place(candidate)) >= ${PLACE_RULES.minCandidateLength}`,
    ) &&
    migrationSql.includes(`char_length(q)) <= ${PLACE_RULES.maxLengthGap}`) &&
    migrationSql.includes(`score >= ${PLACE_RULES.minScore}`) &&
    migrationSql.includes(`left(word, ${PLACE_RULES.prefix})`) &&
    migrationSql.includes(`extensions.similarity(word, other) >= ${PLACE_RULES.minScore}`) &&
    PLACE_RULES.skip.every((word) => migrationSql.includes(`'${word}'`)),
);
const licenceFiles = [['Anek Latin', 'anek-latin-OFL.txt']];
for (const [name, file] of licenceFiles) {
  const text = fs.readFileSync(new URL(`../assets/licenses/${file}`, import.meta.url), 'utf8');
  const bundled = FONT_LICENSES.find((license) => license.name === name);
  check(
    `${name} ships its OFL text`,
    bundled?.text === text && text.includes('SIL OPEN FONT LICENSE'),
  );
}
check(
  'Anek Latin names its authors',
  FONT_LICENSES.some((license) => license.text.includes('Anek Project Authors')),
);

function check(name, condition, detail = '') {
  if (!condition) failures.push(`${name}${detail ? `: ${detail}` : ''}`);
  else console.log(`ok ${name}`);
}

async function admin(sql, params = []) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('set search_path to public, extensions');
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

await admin(
  `insert into public.colleges (id, name, city, email_domains)
   values ($1, 'Zoomies Test College', 'Testville', array['students.zoomies.test'])
   on conflict (id) do nothing`,
  [collegeId],
);

for (const [name, id] of Object.entries(ids)) {
  const email = `${name}@students.zoomies.test`;
  await admin(
    `insert into auth.users (
       instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
       raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
       confirmation_token, recovery_token, email_change_token_new, email_change
     ) values (
       '00000000-0000-0000-0000-000000000000',
       $1, 'authenticated', 'authenticated', $2,
       crypt('campus-ride', gen_salt('bf')),
       now(),
       '{"provider":"email","providers":["email"]}'::jsonb,
       jsonb_build_object('full_name', $3::text, 'college_id', $4::text),
       now(), now(), '', '', '', ''
     )
     on conflict (id) do nothing`,
    [id, email, name, collegeId],
  );
  await admin(
    `insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
     values ($1::text, $2::uuid, jsonb_build_object('sub', $1::text, 'email', $3::text), 'email', now(), now(), now())
     on conflict do nothing`,
    [id, id, email],
  );
  await admin(
    `update public.profiles
     set college_id = $2, verification_status = 'VERIFIED', email = $3
     where id = $1`,
    [id, collegeId, email],
  );
}

const anon = new pg.Client({ connectionString: url });
await anon.connect();
await anon.query('begin');
await anon.query('set local role anon');
const anonListings = await anon.query('select count(*)::int as n from public.travel_listings');
check('anon cannot read listings', anonListings.rows[0].n === 0, String(anonListings.rows[0].n));
await finish(anon, false);

const reader = await withUser(ids.host);
const ownProfile = await reader.query('select count(*)::int as n from public.profiles');
check('profile select is owner only', ownProfile.rows[0].n === 1, String(ownProfile.rows[0].n));
await finish(reader, false);

async function publish(userId, destination, seats = 2) {
  const client = await withUser(userId);
  const row = await client.query(
    `select public.publish_offer(
       'PERSONAL_VEHICLE'::public.transport_type,
       'DSCE Main Gate',
       $2,
       $1::date,
       '18:30'::time,
       10::smallint,
       $3::smallint,
       100::numeric,
       'Gate',
       'Fixture'
     ) as id`,
    [date, destination, seats],
  );
  await finish(client, true);
  return row.rows[0].id;
}

const commentListing = await publish(ids.riderA, 'Comment board');
const otherListing = await publish(ids.riderB, 'Other board');

const commenter = await withUser(ids.host);
const top = await commenter.query(
  `insert into public.listing_comments (listing_id, author_id, body)
   values ($1, $2, 'Still on?') returning id`,
  [commentListing, ids.host],
);
const parentId = top.rows[0].id;
await finish(commenter, true);
check('a signed-in student can comment', Boolean(parentId));

const replier = await withUser(ids.riderA);
const reply = await replier.query(
  `insert into public.listing_comments (listing_id, author_id, parent_id, body)
   values ($1, $2, $3, 'Yes') returning id`,
  [commentListing, ids.riderA, parentId],
);
check('a reply on the same listing inserts', Boolean(reply.rows[0].id));
await replier.query('savepoint cross_listing');
let crossMessage = '';
try {
  await replier.query(
    `insert into public.listing_comments (listing_id, author_id, parent_id, body)
     values ($1, $2, $3, 'Wrong parent')`,
    [otherListing, ids.riderA, parentId],
  );
  crossMessage = 'allowed';
} catch (error) {
  crossMessage = error instanceof Error ? error.message : String(error);
  await replier.query('rollback to savepoint cross_listing');
}
await finish(replier, true);
check(
  'a reply cannot use a parent from another listing',
  /parent|comment|check|violat|policy|false/i.test(crossMessage),
  crossMessage,
);

const interested = await withUser(ids.riderB);
const before = await interested.query(
  `select payload->>'id' as id, (payload->>'viewerInterested')::boolean as marked
   from public.browse_listings('NEW', 'ALL', '', 50, null, 0, null, null) payload`,
);
const untouched = before.rows.find((row) => row.id !== commentListing && row.marked === false);
const interest = await interested.query(
  `insert into public.listing_interest (listing_id, user_id) values ($1, $2) returning listing_id`,
  [commentListing, ids.riderB],
);
check('interest inserts for the signed-in student', interest.rowCount === 1);
const marked = await interested.query(
  `select payload->>'id' as id, (payload->>'viewerInterested')::boolean as marked
   from public.browse_listings('NEW', 'ALL', '', 50, null, 0, null, null) payload
   where payload->>'id' = any($1::text[])`,
  [[commentListing, untouched?.id].filter(Boolean)],
);
const markedIds = new Set(marked.rows.filter((row) => row.marked).map((row) => row.id));
check(
  'interest shows only on the ride that student marked',
  markedIds.has(commentListing) && (untouched == null || !markedIds.has(untouched.id)),
  [...markedIds].join(','),
);
await finish(interested, true);

const unmarked = await withUser(ids.host);
const theirs = await unmarked.query(
  `select (payload->>'viewerInterested')::boolean as marked
   from public.browse_listings('NEW', 'ALL', '', 50, null, 0, null, null) payload
   where payload->>'id' = $1`,
  [commentListing],
);
check('another student does not see that interest as theirs', theirs.rows[0]?.marked === false);
await finish(unmarked, false);

const reporter = await withUser(ids.riderA);
const report = await reporter.query(
  `insert into public.reports (reporter_id, reported_user_id, listing_id, reason, description)
   values ($1, $2, $3, 'SPAM', 'Fixture report') returning id`,
  [ids.riderA, ids.outsider, commentListing],
);
const seen = await reporter.query('select count(*)::int as n from public.reports where id = $1', [
  report.rows[0].id,
]);
await finish(reporter, true);
check('the reporter can read their report', seen.rows[0].n === 1);

const reported = await withUser(ids.outsider);
const hidden = await reported.query('select count(*)::int as n from public.reports where id = $1', [
  report.rows[0].id,
]);
check('the reported student cannot read the report', hidden.rows[0].n === 0);
await finish(reported, false);

const airport = await publish(ids.outsider, 'Kempegowda Airport');
const blocker = await withUser(ids.host);
await blocker.query(
  `insert into public.blocks (blocker_id, blocked_id) values ($1, $2) on conflict do nothing`,
  [ids.host, ids.outsider],
);
await finish(blocker, true);

const blockedView = await withUser(ids.host);
const hiddenListing = await blockedView.query(
  `select count(*)::int as n from public.travel_listings where creator_id = $1`,
  [ids.outsider],
);
const hiddenCard = await blockedView.query(
  `select count(*)::int as n from public.student_cards where id = $1`,
  [ids.outsider],
);
const visibleCard = await blockedView.query(
  `select count(*)::int as n from public.student_cards where id = $1`,
  [ids.riderA],
);
await blockedView.query('savepoint blocked_fn');
let blockedFn = '';
try {
  await blockedView.query('select public.users_blocked($1, $2)', [ids.host, ids.outsider]);
  blockedFn = 'allowed';
} catch (error) {
  blockedFn = error instanceof Error ? error.message : String(error);
  await blockedView.query('rollback to savepoint blocked_fn');
}
const viewer = await blockedView.query('select public.viewer_blocked($1) as blocked', [
  ids.outsider,
]);
const browse = await blockedView.query(
  `select count(*)::int as n from public.browse_listings('HOT', 'ALL', 'airport') row
   where row->>'id' = $1`,
  [airport],
);
await finish(blockedView, false);
check('a block hides that student listings', hiddenListing.rows[0].n === 0);
check('a block hides that student card', hiddenCard.rows[0].n === 0 && visibleCard.rows[0].n === 1);
check(
  'users_blocked is not granted to authenticated',
  /permission denied/i.test(blockedFn),
  blockedFn,
);
check('viewer_blocked uses the signed-in user', viewer.rows[0].blocked === true);
check('browse hides a blocked airport post', browse.rows[0].n === 0);

const listingId = await publish(ids.host, 'Race last seat', 1);
const requests = [];
for (const student of [ids.riderA, ids.riderB]) {
  const rider = await withUser(student);
  const row = await rider.query(
    `select public.request_to_join($1::uuid, 1::smallint, 'Last seat') as id`,
    [listingId],
  );
  requests.push(row.rows[0].id);
  await finish(rider, true);
}
check('two students can request the last seat', requests.length === 2);

const direct = await withUser(ids.riderA);
const updated = await direct.query(
  `update public.join_requests set status = 'CANCELLED' where id = $1`,
  [requests[0]],
);
const stillPending = await direct.query(`select status from public.join_requests where id = $1`, [
  requests[0],
]);
await finish(direct, true);
check(
  'a direct request update changes nothing',
  updated.rowCount === 0 && stillPending.rows[0].status === 'PENDING',
);

const approvers = [0, 1].map(async (index) => {
  const client = await withUser(ids.host);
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
  `select seats_available, status,
     (select count(*) from public.ride_members where listing_id = $1 and membership_status = 'ACTIVE')::int as members
   from public.travel_listings where id = $1`,
  [listingId],
);
check(
  'ledger matches one active member',
  seats.rows[0].members === 1 && seats.rows[0].seats_available === 0,
  JSON.stringify(seats.rows[0]),
);

const winnerId = approved[0] === outcomes[0] ? ids.riderA : ids.riderB;
const member = await withUser(winnerId);
const thread = await member.query(
  `select c.id from public.conversations c
   join public.conversation_members m on m.conversation_id = c.id
   where c.listing_id = $1 and c.kind = 'RIDE' and m.user_id = $2`,
  [listingId, winnerId],
);
const conversationId = thread.rows[0]?.id;
const sent = await member.query(
  `insert into public.messages (conversation_id, sender_id, body) values ($1, $2, 'On my way') returning id`,
  [conversationId, winnerId],
);
check('a ride member can send', Boolean(sent.rows[0]?.id));
const read = await member.query(
  `update public.conversation_members set last_read_at = now()
   where conversation_id = $1 and user_id = $2`,
  [conversationId, winnerId],
);
check('a member can update the read marker', read.rowCount === 1);
await member.query('savepoint column_grant');
let columnMessage = '';
try {
  await member.query(
    `update public.conversation_members set user_id = $1 where conversation_id = $2 and user_id = $3`,
    [ids.host, conversationId, winnerId],
  );
  columnMessage = 'allowed';
} catch (error) {
  columnMessage = error instanceof Error ? error.message : String(error);
  await member.query('rollback to savepoint column_grant');
}
await finish(member, true);
check(
  'membership columns other than last_read_at stay locked',
  /permission denied/i.test(columnMessage),
  columnMessage,
);

const outsider = await withUser(ids.outsider);
const leaked = await outsider.query(
  `select count(*)::int as n from public.messages where conversation_id = $1`,
  [conversationId],
);
let outsiderSend = '';
try {
  await outsider.query(
    `insert into public.messages (conversation_id, sender_id, body) values ($1, $2, 'Nope')`,
    [conversationId, ids.outsider],
  );
  outsiderSend = 'allowed';
  await finish(outsider, true);
} catch (error) {
  outsiderSend = error instanceof Error ? error.message : String(error);
  await finish(outsider, false);
}
check('an outsider cannot read the ride chat', leaked.rows[0].n === 0);
check('an outsider cannot send', outsiderSend !== 'allowed', outsiderSend);

const leaver = await withUser(winnerId);
await leaver.query('select public.leave_ride($1)', [listingId]);
const afterLeave = await leaver.query(
  `select count(*)::int as n from public.messages where conversation_id = $1`,
  [conversationId],
);
let leaveSend = '';
try {
  await leaver.query(
    `insert into public.messages (conversation_id, sender_id, body) values ($1, $2, 'Still here')`,
    [conversationId, winnerId],
  );
  leaveSend = 'allowed';
} catch (error) {
  leaveSend = error instanceof Error ? error.message : String(error);
}
await finish(leaver, true);
check('leaving removes chat reads', afterLeave.rows[0].n === 0);
check('leaving removes chat sends', leaveSend !== 'allowed', leaveSend);

const cancelListing = await publish(ids.host, 'Cancel chat', 2);
const passenger = await withUser(ids.riderB);
const cancelRequest = await passenger.query(
  `select public.request_to_join($1::uuid, 1::smallint, 'Seat') as id`,
  [cancelListing],
);
await finish(passenger, true);
const host = await withUser(ids.host);
await host.query(`select public.respond_to_request($1, true)`, [cancelRequest.rows[0].id]);
await host.query(`select public.set_listing_status($1, 'CANCELLED')`, [cancelListing]);
await finish(host, true);
const dropped = await withUser(ids.riderB);
const cancelThread = await admin(
  `select id from public.conversations where listing_id = $1 and kind = 'RIDE'`,
  [cancelListing],
);
const cancelChat = cancelThread.rows[0]?.id;
const afterCancel = await dropped.query(
  `select count(*)::int as n from public.messages where conversation_id = $1`,
  [cancelChat],
);
const stillHost = await admin(
  `select count(*)::int as n from public.conversation_members where conversation_id = $1 and user_id = $2`,
  [cancelChat, ids.host],
);
await finish(dropped, false);
check('cancel removes the passenger from the ride chat', afterCancel.rows[0].n === 0);
check('cancel keeps the host in the ride chat', stillHost.rows[0].n === 1);

const page = await withUser(ids.host);
const firstPage = await page.query(
  `select browse_listings->>'id' as id from public.browse_listings('NEW', 'ALL', '', 1, null, 0)`,
);
const secondPage = await page.query(
  `select browse_listings->>'id' as id from public.browse_listings('NEW', 'ALL', '', 1, null, 1)`,
);
check(
  'browse offset returns the next row',
  Boolean(firstPage.rows[0]?.id) && firstPage.rows[0].id !== secondPage.rows[0]?.id,
  `${firstPage.rows[0]?.id} ${secondPage.rows[0]?.id}`,
);
await finish(page, false);

const hotListing = await publish(ids.riderA, 'Hot older');
await admin(
  `update public.travel_listings set created_at = now() - interval '1 hour' where id = $1`,
  [hotListing],
);
const marker = await withUser(ids.riderB);
await marker.query(`insert into public.listing_interest (listing_id, user_id) values ($1, $2)`, [
  hotListing,
  ids.riderB,
]);
await finish(marker, true);
await publish(ids.riderA, 'Quiet newer');
const hotReader = await withUser(ids.host);
const hotPage = await hotReader.query(
  `select browse_listings->>'id' as id,
          browse_listings->>'hot' as hot,
          browse_listings->>'createdAt' as created_at
   from public.browse_listings('HOT', 'ALL', '', 1)`,
);
const hotId = hotPage.rows[0].id;
const ignoredCursor = await hotReader.query(
  `select browse_listings->>'id' as id
   from public.browse_listings('HOT', 'ALL', '', 1, $1::timestamptz, 0)`,
  [hotPage.rows[0].created_at],
);
const nextHot = await hotReader.query(
  `select browse_listings->>'id' as id
   from public.browse_listings('HOT', 'ALL', '', 1, $1::timestamptz, 0, $2::numeric, $3::uuid)`,
  [hotPage.rows[0].created_at, hotPage.rows[0].hot, hotId],
);
await finish(hotReader, false);
check(
  'a created_at cursor does not page the hot feed',
  ignoredCursor.rows[0]?.id === hotId,
  ignoredCursor.rows[0]?.id,
);
check(
  'the hot cursor walks score order',
  nextHot.rows[0]?.id && nextHot.rows[0].id !== hotId,
  nextHot.rows[0]?.id,
);

const placeCases = [
  ['dsce', 'dsce'],
  ['dayananda sagar', 'dsce'],
  ['DS college', 'dsce'],
  ['college', 'dsce'],
  ['campus', 'dsce'],
  ['dayanand sagr', 'dsce'],
  ['DSCE Main Gate', 'dsce'],
  ['kempegowda', 'airport'],
  ['KIA', 'airport'],
  ['BLR', 'airport'],
  ['airport', 'airport'],
  ['bengaluru airport', 'airport'],
  ['airprot', 'airport'],
  ['Kempegowda Airport T1', 'airport'],
  ['majestic', 'majestic'],
  ['ksr', 'majestic'],
  ['bengaluru city station', 'majestic'],
  ['KSR Bengaluru Station', 'majestic'],
  ['yeshwantpur', 'yeshwantpur'],
  ['Yeshwanthpur Junction', 'yeshwantpur'],
  ['kr puram', 'kr-puram'],
  ['kumaraswamy layout metro', 'kumaraswamy'],
  ['Kumaraswamy Layout', 'kumaraswamy'],
  ['banashankari', 'banashankari'],
  ['hostel', 'hostel'],
  ['DSCE Hostel', 'hostel'],
];
for (const [query, id] of placeCases) {
  const row = await admin('select public.resolve_place($1) as id', [query]);
  check(`place ${query}`, row.rows[0].id === id, String(row.rows[0].id));
}
const unresolved = ['Airport Road', 'hotel', 'college road'];
for (const query of unresolved) {
  const row = await admin('select public.resolve_place($1) as id', [query]);
  check(`place ${query} stays unresolved`, row.rows[0].id == null, String(row.rows[0].id));
}
const hostelGate = await admin(`select public.resolve_place('DSCE hostel gate') as id`);
check('place DSCE hostel gate', hostelGate.rows[0].id === 'hostel', String(hostelGate.rows[0].id));
const placePriv = await admin(`
  select
    has_table_privilege('anon', 'public.places', 'insert') as anon_insert,
    has_table_privilege('anon', 'public.places', 'truncate') as anon_truncate,
    has_table_privilege('authenticated', 'public.places', 'update') as auth_update,
    has_table_privilege('authenticated', 'public.places', 'delete') as auth_delete,
    has_table_privilege('authenticated', 'public.places', 'truncate') as auth_truncate,
    has_table_privilege('authenticated', 'public.places', 'select') as auth_select
`);
check(
  'places rejects writes from anon and authenticated',
  placePriv.rows[0].anon_insert === false &&
    placePriv.rows[0].anon_truncate === false &&
    placePriv.rows[0].auth_update === false &&
    placePriv.rows[0].auth_delete === false &&
    placePriv.rows[0].auth_truncate === false &&
    placePriv.rows[0].auth_select === true,
  JSON.stringify(placePriv.rows[0]),
);
const extSchema = await admin(`
  select e.extname, n.nspname
  from pg_extension e
  join pg_namespace n on n.oid = e.extnamespace
  where e.extname in ('pg_trgm', 'unaccent')
`);
check(
  'pg_trgm and unaccent live in extensions',
  extSchema.rows.length === 2 && extSchema.rows.every((row) => row.nspname === 'extensions'),
  extSchema.rows.map((row) => `${row.extname}:${row.nspname}`).join(','),
);
const airportRide = await publish(ids.riderA, 'Kempegowda Airport T1');
const otherRide = await publish(ids.riderA, 'Jayanagar 4th Block');
const seeker = await withUser(ids.riderB);
const found = await seeker.query(
  `select search_listings->>'id' as id
   from public.search_listings('college', 'airprot', $1::date, 7, 'ANY', 1, 'ANY', null, 50, 0)`,
  [date],
);
await finish(seeker, false);
check(
  'a typo for the airport finds that ride',
  found.rows.some((row) => row.id === airportRide),
  found.rows.map((row) => row.id).join(','),
);
check(
  'an unrelated stop stays out of an airport search',
  !found.rows.some((row) => row.id === otherRide),
);
const storedPlace = await admin(
  `select origin_place, destination_place from public.travel_listings where id = $1`,
  [airportRide],
);
check(
  'a listing stores the resolved places',
  storedPlace.rows[0]?.origin_place === 'dsce' &&
    storedPlace.rows[0]?.destination_place === 'airport',
  JSON.stringify(storedPlace.rows[0]),
);
const foldedRide = await publish(ids.riderA, 'Kempegowda Airport T1');
const foldedOnInsert = await admin(
  `select
     origin_folded = public.fold_place(origin_label) as origin_ok,
     destination_folded = public.fold_place(destination_label) as destination_ok
   from public.travel_listings
   where id = $1`,
  [foldedRide],
);
check(
  'a new listing stores the folded labels',
  foldedOnInsert.rows[0]?.origin_ok === true && foldedOnInsert.rows[0]?.destination_ok === true,
  JSON.stringify(foldedOnInsert.rows[0]),
);
const editor = await withUser(ids.riderA);
await editor.query(
  `select public.update_listing(
     $1,
     'PERSONAL_VEHICLE'::public.transport_type,
     'DSCE Hostel',
     'Majestic',
     $2::date,
     '18:30'::time,
     10::smallint,
     2::smallint,
     null::smallint,
     100::numeric,
     null::numeric,
     'Gate',
     'Fixture'
   )`,
  [foldedRide, date],
);
await finish(editor, true);
const foldedOnEdit = await admin(
  `select origin_place, destination_place, origin_folded, destination_folded
   from public.travel_listings
   where id = $1`,
  [foldedRide],
);
const foldedExpected = await admin(
  `select public.fold_place('DSCE Hostel') as origin_folded, public.fold_place('Majestic') as destination_folded`,
);
check(
  'editing a label recomputes the folded place',
  foldedOnEdit.rows[0]?.origin_place === 'hostel' &&
    foldedOnEdit.rows[0]?.destination_place === 'majestic' &&
    foldedOnEdit.rows[0]?.origin_folded === foldedExpected.rows[0]?.origin_folded &&
    foldedOnEdit.rows[0]?.destination_folded === foldedExpected.rows[0]?.destination_folded,
  JSON.stringify(foldedOnEdit.rows[0]),
);
const foldedRequired = await admin(`
  select attname, attnotnull
  from pg_attribute
  where attrelid = 'public.travel_listings'::regclass
    and attname in ('origin_folded', 'destination_folded')
    and not attisdropped
`);
check(
  'folded labels are required',
  foldedRequired.rows.length === 2 && foldedRequired.rows.every((row) => row.attnotnull === true),
  JSON.stringify(foldedRequired.rows),
);
const roadSearch = await withUser(ids.riderB);
const roadRows = await roadSearch.query(
  `select search_listings->>'id' as id
   from public.search_listings('college', 'Airport Road', $1::date, 7, 'ANY', 1, 'ANY', null, 10, 0)`,
  [date],
);
await finish(roadSearch, false);
check(
  'Airport Road does not return the airport ride',
  !roadRows.rows.some((row) => row.id === airportRide),
  roadRows.rows.map((row) => row.id).join(','),
);

const helperPriv = await admin(`
  select
    has_function_privilege('public', 'public.resolve_place(text)', 'execute') as public_resolve,
    has_function_privilege('anon', 'public.resolve_place(text)', 'execute') as anon_resolve,
    has_function_privilege('authenticated', 'public.resolve_place(text)', 'execute') as auth_resolve,
    has_function_privilege('authenticated', 'public.fold_place(text)', 'execute') as auth_fold,
    has_function_privilege('authenticated', 'public.place_words_align(text, text)', 'execute') as auth_align
`);
check(
  'place helpers are not executable by anon or authenticated',
  helperPriv.rows[0].public_resolve === false &&
    helperPriv.rows[0].anon_resolve === false &&
    helperPriv.rows[0].auth_resolve === false &&
    helperPriv.rows[0].auth_fold === false &&
    helperPriv.rows[0].auth_align === false,
  JSON.stringify(helperPriv.rows[0]),
);

async function publishRoute(userId, origin, destination) {
  const client = await withUser(userId);
  const row = await client.query(
    `select public.publish_offer(
       'PERSONAL_VEHICLE'::public.transport_type,
       $1,
       $2,
       $3::date,
       '18:30'::time,
       10::smallint,
       2::smallint,
       100::numeric,
       'Gate',
       'Fixture'
     ) as id`,
    [origin, destination, date],
  );
  await finish(client, true);
  return row.rows[0].id;
}

const looseLabels = [
  ['Majestic bus stand', 'majestic'],
  ['KIA Terminal 1', 'kia'],
  ['DSCE back gate', 'dsce'],
  ['Banashankari metro', 'banashankari'],
];
const looseIds = [];
for (const [label, query] of looseLabels) {
  const unresolved = await admin(`select public.resolve_place($1) as id`, [label]);
  check(`${label} does not resolve`, unresolved.rows[0].id == null, String(unresolved.rows[0].id));
  looseIds.push([query, await publishRoute(ids.riderA, 'Jayanagar 4th Block', label)]);
}
const browser = await withUser(ids.riderB);
for (const [query, id] of looseIds) {
  const foundIds = [];
  for (let offset = 0; offset <= 500; offset += 50) {
    const page = await browser.query(
      `select browse_listings->>'id' as id
       from public.browse_listings('NEW', 'ALL', $1, 50, null, $2)`,
      [query, offset],
    );
    foundIds.push(...page.rows.map((row) => row.id));
    if (page.rows.length < 50) break;
  }
  check(
    `${query} still finds an unresolved label`,
    foundIds.includes(id),
    `${foundIds.length} rows`,
  );
}

async function searchIds(client, destination, offset) {
  const page = await client.query(
    `select search_listings->>'id' as id,
            (search_listings->>'score')::int as score,
            search_listings->'reasons' as reasons
     from public.search_listings('Jayanagar 4th Block', $1, $2::date, 3, 'ANY', 1, 'ANY', null, 50, $3)`,
    [destination, date, offset],
  );
  return page.rows;
}

for (const [query, id] of looseIds) {
  const rows = [];
  for (let offset = 0; offset <= 500; offset += 50) {
    const page = await searchIds(browser, query, offset);
    rows.push(...page);
    if (page.length < 50) break;
  }
  const hit = rows.find((row) => row.id === id);
  const reasons = hit ? hit.reasons : [];
  check(
    `find keeps ${query} when the label does not resolve`,
    hit != null && hit.score >= 40 && reasons[0] === 'Same destination',
    hit ? `${hit.score} ${JSON.stringify(reasons)}` : `${rows.length} rows`,
  );
}

const hostelRide = await publishRoute(ids.riderA, 'Jayanagar 4th Block', 'DSCE Hostel');
const campusRide = await publishRoute(ids.riderA, 'Jayanagar 4th Block', 'DSCE campus');
const gateRide = await publishRoute(ids.riderA, 'DSCE back gate', 'Majestic');
for (const [destination, absent] of [
  ['Airport Road', airportRide],
  ['hotel', hostelRide],
  ['college road', campusRide],
  ['airport road junction', airportRide],
]) {
  const rows = [];
  for (let offset = 0; offset <= 500; offset += 50) {
    const page = await searchIds(browser, destination, offset);
    rows.push(...page);
    if (page.length < 50) break;
  }
  check(
    `find for ${destination} leaves the other place out`,
    !rows.some((row) => row.id === absent),
    `${rows.length} rows`,
  );
}
const hostelRows = [];
for (let offset = 0; offset <= 500; offset += 50) {
  const page = await searchIds(browser, 'DSCE hostel gate', offset);
  hostelRows.push(...page);
  if (page.length < 50) break;
}
check(
  'DSCE hostel gate finds the hostel only',
  hostelRows.some((row) => row.id === hostelRide) &&
    !hostelRows.some((row) => row.id === campusRide),
  hostelRows.map((row) => row.id).join(','),
);
const pickupRows = [];
for (let offset = 0; offset <= 500; offset += 50) {
  const page = await browser.query(
    `select search_listings->>'id' as id, search_listings->'reasons' as reasons
     from public.search_listings('dsce', 'majestic', $1::date, 3, 'ANY', 1, 'ANY', null, 50, $2)`,
    [date, offset],
  );
  pickupRows.push(...page.rows);
  if (page.rows.length < 50) break;
}
const pickup = pickupRows.find((row) => row.id === gateRide);
check(
  'a loose pickup still scores as the same point',
  pickup != null && pickup.reasons.includes('Same pickup point'),
  pickup ? JSON.stringify(pickup.reasons) : `${pickupRows.length} rows`,
);

const lookingClient = await withUser(ids.riderA);
const lookingPost = await lookingClient.query(
  `select public.publish_looking(
     'EITHER'::public.transport_type,
     'DSCE Main Gate',
     'Majestic',
     $1::date,
     '18:30'::time,
     30::smallint,
     3::smallint,
     50::numeric,
     'Gate',
     'Fixture'
   ) as id`,
  [date],
);
await finish(lookingClient, true);
const smallOfferClient = await withUser(ids.riderB);
const smallOffer = await smallOfferClient.query(
  `select public.publish_offer(
     'PERSONAL_VEHICLE'::public.transport_type,
     'DSCE Main Gate',
     'Majestic bus stand',
     $1::date,
     '19:00'::time,
     30::smallint,
     1::smallint,
     100::numeric,
     'Gate',
     'Fixture'
   ) as id`,
  [date],
);
await finish(smallOfferClient, true);
const fittingOfferClient = await withUser(ids.riderB);
const fittingOffer = await fittingOfferClient.query(
  `select public.publish_offer(
     'PERSONAL_VEHICLE'::public.transport_type,
     'DSCE Main Gate',
     'Majestic',
     $1::date,
     '18:30'::time,
     30::smallint,
     3::smallint,
     40::numeric,
     'Gate',
     'Fixture'
   ) as id`,
  [date],
);
await finish(fittingOfferClient, true);
const suggestionClient = await withUser(ids.riderA);
const suggestions = await suggestionClient.query(
  `select suggest_matches->>'id' as id, suggest_matches->'reasons' as reasons
   from public.suggest_matches($1)`,
  [lookingPost.rows[0].id],
);
await finish(suggestionClient, false);
const fitting = suggestions.rows.find((row) => row.id === fittingOffer.rows[0].id);
const fittingReasons = Array.isArray(fitting?.reasons)
  ? fitting.reasons
  : typeof fitting?.reasons === 'string'
    ? JSON.parse(fitting.reasons)
    : [];
check(
  'a looking post skips an offer that is too small or too expensive',
  !suggestions.rows.some((row) => row.id === smallOffer.rows[0].id) &&
    fittingReasons.includes('Within your budget') &&
    fittingReasons.includes('3 seats left'),
  suggestions.rows.map((row) => row.id).join(','),
);
await finish(browser, false);

const extProbeName = 'zoomies_ext_probe';
const extProbeUrl = new URL(url);
extProbeUrl.pathname = `/${extProbeName}`;
await admin(`drop database if exists ${extProbeName} with (force)`);
await admin(`create database ${extProbeName} template template0`);
const extProbe = new pg.Client({ connectionString: extProbeUrl.toString() });
let extProbeOpen = false;
try {
  await extProbe.connect();
  extProbeOpen = true;
  await extProbe.query(`
    create schema extensions;
    create extension pg_trgm with schema extensions;
    create extension unaccent with schema extensions;
    create schema auth;
    create table auth.users (
      id uuid primary key,
      email text,
      email_confirmed_at timestamptz,
      raw_user_meta_data jsonb
    );
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
  `);
  await extProbe.query(
    fs.readFileSync(new URL('../supabase/migrations/0001_initial.sql', import.meta.url), 'utf8'),
  );
  const where = await extProbe.query(`
    select e.extname, n.nspname
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
    where e.extname in ('pg_trgm', 'unaccent')
  `);
  const resolved = await extProbe.query(`select public.resolve_place('airprot') as id`);
  check(
    'migrations run when extensions already live in the extensions schema',
    where.rows.length === 2 &&
      where.rows.every((row) => row.nspname === 'extensions') &&
      resolved.rows[0].id === 'airport',
    `${where.rows.map((row) => row.nspname).join(',')} ${resolved.rows[0]?.id}`,
  );
} catch (error) {
  failures.push(
    `migrations run when extensions already live in the extensions schema: ${error instanceof Error ? error.message : error}`,
  );
} finally {
  if (extProbeOpen) await extProbe.end();
  await admin(`drop database if exists ${extProbeName} with (force)`);
}

// Reactions and push alerts (migration 0002).
async function refused(client, sql, params) {
  await client.query('savepoint attempt');
  try {
    await client.query(sql, params);
    await client.query('release savepoint attempt');
    return '';
  } catch (error) {
    await client.query('rollback to savepoint attempt');
    return error instanceof Error ? error.message : String(error);
  }
}

const reactListing = await publish(ids.host, 'Reaction ride', 2);
const reactAsker = await withUser(ids.riderA);
const reactAsk = await reactAsker.query(
  `select public.request_to_join($1::uuid, 1::smallint, 'Hi') as id`,
  [reactListing],
);
await finish(reactAsker, true);
const reactHost = await withUser(ids.host);
await reactHost.query('select public.respond_to_request($1, true)', [reactAsk.rows[0].id]);
await finish(reactHost, true);
const reactChat = (
  await admin(`select id from public.conversations where listing_id = $1 and kind = 'RIDE'`, [
    reactListing,
  ])
).rows[0].id;
const reactSpeaker = await withUser(ids.riderA);
const reactMessage = (
  await reactSpeaker.query(
    `insert into public.messages (conversation_id, sender_id, body)
     values ($1, $2, 'At the gate') returning id`,
    [reactChat, ids.riderA],
  )
).rows[0].id;
await finish(reactSpeaker, true);

const addReaction = `insert into public.message_reactions (message_id, conversation_id, user_id, emoji)
  values ($1, $2, $3, $4) on conflict do nothing`;
const reactor = await withUser(ids.host);
await reactor.query(addReaction, [reactMessage, reactChat, ids.host, '👍']);
const reactAgain = await reactor.query(addReaction, [reactMessage, reactChat, ids.host, '👍']);
const reactAsOther = await refused(reactor, addReaction, [
  reactMessage,
  reactChat,
  ids.riderA,
  '👍',
]);
const reactWrongChat = await refused(reactor, addReaction, [
  reactMessage,
  conversationId,
  ids.host,
  '✅',
]);
await finish(reactor, true);
check('the same reaction twice stays one', reactAgain.rowCount === 0);
check('nobody can react as someone else', /row-level security/i.test(reactAsOther), reactAsOther);
check(
  'a reaction has to match its chat',
  /row-level security/i.test(reactWrongChat),
  reactWrongChat,
);

const reactReader = await withUser(ids.riderA);
const reactSeen = await reactReader.query(
  'select emoji from public.message_reactions where conversation_id = $1',
  [reactChat],
);
const reactStolen = await reactReader.query(
  'delete from public.message_reactions where user_id = $1',
  [ids.host],
);
await finish(reactReader, false);
check('people in the chat see reactions', reactSeen.rows[0]?.emoji === '👍');
check('only the owner removes a reaction', reactStolen.rowCount === 0);

const reactOutsider = await withUser(ids.riderB);
const reactLeak = await reactOutsider.query(
  'select 1 from public.message_reactions where conversation_id = $1',
  [reactChat],
);
const reactIntrude = await refused(reactOutsider, addReaction, [
  reactMessage,
  reactChat,
  ids.riderB,
  '👍',
]);
await finish(reactOutsider, false);
check(
  'reactions are private to the chat',
  reactLeak.rowCount === 0 && /row-level security/i.test(reactIntrude),
  reactIntrude,
);

const phone = 'ExponentPushToken[zoomies-db-test]';
for (const owner of [ids.riderA, ids.host]) {
  const client = await withUser(owner);
  await client.query('select public.save_push_token($1)', [phone]);
  await finish(client, true);
}
const phoneOwner = await admin('select user_id from public.push_tokens where token = $1', [phone]);
check(
  'a phone follows the last student who signed in on it',
  phoneOwner.rows.length === 1 && phoneOwner.rows[0].user_id === ids.host,
);
const phoneReader = await withUser(ids.host);
const phoneLeak = await refused(phoneReader, 'select * from public.push_tokens', []);
const phoneJunk = await refused(phoneReader, 'select public.save_push_token($1)', ['not a token']);
await finish(phoneReader, false);
check('the app cannot read phone addresses', /permission denied/i.test(phoneLeak), phoneLeak);
check('only Expo addresses are kept', /check constraint/i.test(phoneJunk), phoneJunk);

// Rolled back, so the queued request never leaves this machine.
const pusher = new pg.Client({ connectionString: url });
await pusher.connect();
await pusher.query('begin');
const queued = `select count(*)::int as n from net.http_request_queue where url like 'https://exp.host/%'`;
const queuedBefore = (await pusher.query(queued)).rows[0].n;
const notify = `insert into public.notifications (user_id, type, title, body) values ($1, 'NEW_MESSAGE', 'New message', 'Hi')`;
await pusher.query(notify, [ids.host]);
const queuedForPhone = (await pusher.query(queued)).rows[0].n - queuedBefore;
await pusher.query(notify, [ids.riderB]);
const queuedInAll = (await pusher.query(queued)).rows[0].n - queuedBefore;
await pusher.query('rollback');
await pusher.end();
check('an alert is pushed to a student with a phone', queuedForPhone === 1, String(queuedForPhone));
check('nothing is pushed without a phone', queuedInAll === 1, String(queuedInAll));

const phoneLeaver = await withUser(ids.host);
await phoneLeaver.query('select public.drop_push_token($1)', [phone]);
await finish(phoneLeaver, true);
const phoneGone = await admin('select 1 from public.push_tokens where token = $1', [phone]);
check('signing out forgets the phone', phoneGone.rowCount === 0);

if (failures.length > 0) {
  console.error(failures.map((item) => `FAIL ${item}`).join('\n'));
  process.exit(1);
}

console.log('db tests passed');
