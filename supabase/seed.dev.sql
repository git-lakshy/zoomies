-- Local fixtures. Password for every account: campus-ride.
-- Example: aanya.rao.dev@students.zoomies.test
-- Load with npm run seed:dev. This file is not part of sql_paths.

begin;

do $$
begin
  if current_setting('zoomies.local_seed', true) is distinct from 'on' then
    raise exception 'seed.dev.sql refused: local seed setting is not on';
  end if;
  if exists (
    select 1
    from auth.users
    where split_part(lower(email), '@', 2) is distinct from 'students.zoomies.test'
  ) then
    raise exception 'seed.dev.sql refused: auth.users already has a non-fixture email';
  end if;
end $$;

insert into public.colleges (name, city, email_domains)
values (
  'DSCE local board',
  'Bengaluru',
  array['students.zoomies.test']
)
on conflict (name, city) do nothing;

do $$
declare
  v_college uuid;
  person record;
  i int;
begin
  select id into v_college
  from public.colleges
  where name = 'DSCE local board'
    and 'students.zoomies.test' = any (email_domains)
  limit 1;


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000001',
    'authenticated',
    'authenticated',
    'aanya.rao.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Aanya Rao', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000001',
    '00000000-0000-4000-a000-000000000001',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000001', 'email', 'aanya.rao.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Computer Science',
      year = 3,
      bio = 'Friday airport runs. One cabin bag.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000001';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000002',
    'authenticated',
    'authenticated',
    'kabir.menon.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Kabir Menon', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000002',
    '00000000-0000-4000-a000-000000000002',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000002', 'email', 'kabir.menon.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Electronics',
      year = 2,
      bio = 'Drives to Electronic City most mornings.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000002';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000003',
    'authenticated',
    'authenticated',
    'meher.iyer.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Meher Iyer', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000003',
    '00000000-0000-4000-a000-000000000003',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000003', 'email', 'meher.iyer.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Information Science',
      year = 4,
      bio = 'Final year. Quiet, splits the fare exactly.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000003';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000004',
    'authenticated',
    'authenticated',
    'rohan.deshpande.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Rohan Deshpande', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000004',
    '00000000-0000-4000-a000-000000000004',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000004', 'email', 'rohan.deshpande.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Mechanical',
      year = 3,
      bio = 'Mysuru on long weekends. Two friends sometimes.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000004';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000005',
    'authenticated',
    'authenticated',
    'sara.khan.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Sara Khan', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000005',
    '00000000-0000-4000-a000-000000000005',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000005', 'email', 'sara.khan.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Civil',
      year = 1,
      bio = 'First year. Still figuring out Majestic.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000005';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000006',
    'authenticated',
    'authenticated',
    'vikram.bhat.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Vikram Bhat', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000006',
    '00000000-0000-4000-a000-000000000006',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000006', 'email', 'vikram.bhat.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Computer Science',
      year = 2,
      bio = 'Early class. Leaves the hostel by 7.',
      show_course = false,
      show_year = false
  where id = '00000000-0000-4000-a000-000000000006';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000007',
    'authenticated',
    'authenticated',
    'nisha.pillai.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Nisha Pillai', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000007',
    '00000000-0000-4000-a000-000000000007',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000007', 'email', 'nisha.pillai.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Electronics',
      year = 3,
      bio = 'Whitefield internship three days a week.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000007';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000008',
    'authenticated',
    'authenticated',
    'arjun.reddy.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Arjun Reddy', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000008',
    '00000000-0000-4000-a000-000000000008',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000008', 'email', 'arjun.reddy.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Information Science',
      year = 1,
      bio = 'Happy in the back seat with headphones.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000008';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000009',
    'authenticated',
    'authenticated',
    'diya.nair.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Diya Nair', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000009',
    '00000000-0000-4000-a000-000000000009',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000009', 'email', 'diya.nair.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Mechanical',
      year = 4,
      bio = 'One suitcase when the term ends.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000009';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000010',
    'authenticated',
    'authenticated',
    'harsh.sharma.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Harsh Sharma', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000010',
    '00000000-0000-4000-a000-000000000010',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000010', 'email', 'harsh.sharma.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Computer Science',
      year = 3,
      bio = 'Can take the airport at short notice.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000010';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000011',
    'authenticated',
    'authenticated',
    'ishita.kulkarni.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Ishita Kulkarni', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000011',
    '00000000-0000-4000-a000-000000000011',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000011', 'email', 'ishita.kulkarni.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Electronics',
      year = 2,
      bio = 'Prefers a shared cab after 8.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000011';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000012',
    'authenticated',
    'authenticated',
    'nikhil.gowda.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Nikhil Gowda', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000012',
    '00000000-0000-4000-a000-000000000012',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000012', 'email', 'nikhil.gowda.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Information Science',
      year = 3,
      bio = 'Knows the Banashankari shortcuts.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000012';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000013',
    'authenticated',
    'authenticated',
    'pooja.shenoy.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Pooja Shenoy', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000013',
    '00000000-0000-4000-a000-000000000013',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000013', 'email', 'pooja.shenoy.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Civil',
      year = 2,
      bio = 'Travelling with a classmate this month.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000013';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000014',
    'authenticated',
    'authenticated',
    'rahul.jain.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Rahul Jain', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000014',
    '00000000-0000-4000-a000-000000000014',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000014', 'email', 'rahul.jain.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Computer Science',
      year = 4,
      bio = 'Placement season. Lots of MG Road runs.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000014';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000015',
    'authenticated',
    'authenticated',
    'sana.qureshi.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Sana Qureshi', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000015',
    '00000000-0000-4000-a000-000000000015',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000015', 'email', 'sana.qureshi.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Electronics',
      year = 1,
      bio = 'New to the city. Appreciate a clear pickup.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000015';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000016',
    'authenticated',
    'authenticated',
    'tarun.shetty.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Tarun Shetty', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000016',
    '00000000-0000-4000-a000-000000000016',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000016', 'email', 'tarun.shetty.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Mechanical',
      year = 2,
      bio = 'Bike is in the shop, so I am posting rides.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000016';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000017',
    'authenticated',
    'authenticated',
    'anika.bose.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Anika Bose', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000017',
    '00000000-0000-4000-a000-000000000017',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000017', 'email', 'anika.bose.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Information Science',
      year = 3,
      bio = 'Usually two of us, both with laptop bags.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000017';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000018',
    'authenticated',
    'authenticated',
    'dev.kulkarni.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Dev Kulkarni', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000018',
    '00000000-0000-4000-a000-000000000018',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000018', 'email', 'dev.kulkarni.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Computer Science',
      year = 1,
      bio = 'Hostel block C. I can walk to the gate.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000018';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000019',
    'authenticated',
    'authenticated',
    'fatima.syed.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Fatima Syed', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000019',
    '00000000-0000-4000-a000-000000000019',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000019', 'email', 'fatima.syed.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Civil',
      year = 3,
      bio = 'Night buses home. I book the seat the day before.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000019';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000020',
    'authenticated',
    'authenticated',
    'gautam.rao.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Gautam Rao', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000020',
    '00000000-0000-4000-a000-000000000020',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000020', 'email', 'gautam.rao.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Electronics',
      year = 4,
      bio = 'Leaving campus after lab, around 6.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000020';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000021',
    'authenticated',
    'authenticated',
    'harini.das.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Harini Das', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000021',
    '00000000-0000-4000-a000-000000000021',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000021', 'email', 'harini.das.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Mechanical',
      year = 1,
      bio = 'Small bag only. I do not mind the middle.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000021';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000022',
    'authenticated',
    'authenticated',
    'imran.ali.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Imran Ali', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000022',
    '00000000-0000-4000-a000-000000000022',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000022', 'email', 'imran.ali.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Computer Science',
      year = 2,
      bio = 'Yeshwanthpur trains. Timing has to be exact.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000022';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000023',
    'authenticated',
    'authenticated',
    'juhi.kapoor.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Juhi Kapoor', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000023',
    '00000000-0000-4000-a000-000000000023',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000023', 'email', 'juhi.kapoor.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Information Science',
      year = 4,
      bio = 'Sharing a cab to the airport with anyone verified.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000023';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000024',
    'authenticated',
    'authenticated',
    'karan.malhotra.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Karan Malhotra', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000024',
    '00000000-0000-4000-a000-000000000024',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000024', 'email', 'karan.malhotra.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Electronics',
      year = 3,
      bio = 'I drive. Three seats, no smoking.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000024';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000025',
    'authenticated',
    'authenticated',
    'lavanya.urs.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Lavanya Urs', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000025',
    '00000000-0000-4000-a000-000000000025',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000025', 'email', 'lavanya.urs.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Civil',
      year = 2,
      bio = 'Jayanagar on Sundays.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000025';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000026',
    'authenticated',
    'authenticated',
    'manav.chopra.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Manav Chopra', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000026',
    '00000000-0000-4000-a000-000000000026',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000026', 'email', 'manav.chopra.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Computer Science',
      year = 3,
      bio = 'Can leave right after the 4 PM class.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000026';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000027',
    'authenticated',
    'authenticated',
    'oviya.krishnan.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Oviya Krishnan', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000027',
    '00000000-0000-4000-a000-000000000027',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000027', 'email', 'oviya.krishnan.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Mechanical',
      year = 2,
      bio = 'Two of us going home for the long weekend.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000027';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000028',
    'authenticated',
    'authenticated',
    'pranav.kamat.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Pranav Kamat', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000028',
    '00000000-0000-4000-a000-000000000028',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000028', 'email', 'pranav.kamat.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Information Science',
      year = 1,
      bio = 'First time posting. Flexible by 20 minutes.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000028';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000029',
    'authenticated',
    'authenticated',
    'rhea.dsouza.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Rhea Dsouza', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000029',
    '00000000-0000-4000-a000-000000000029',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000029', 'email', 'rhea.dsouza.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Computer Science',
      year = 4,
      bio = 'Airport drop, then I am free.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000029';


  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-4000-a000-000000000030',
    'authenticated',
    'authenticated',
    'yash.oberoi.dev@students.zoomies.test',
    crypt('campus-ride', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', 'Yash Oberoi', 'college_id', v_college),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    '00000000-0000-4000-a000-000000000030',
    '00000000-0000-4000-a000-000000000030',
    jsonb_build_object('sub', '00000000-0000-4000-a000-000000000030', 'email', 'yash.oberoi.dev@students.zoomies.test'),
    'email', now(), now(), now()
  );
  update public.profiles
  set course = 'Electronics',
      year = 2,
      bio = 'Electronic City and back. Weekdays.',
      show_course = true,
      show_year = true
  where id = '00000000-0000-4000-a000-000000000030';

end $$;
insert into public.travel_listings (
  id, creator_id, college_id, listing_type, transport_type,
  origin_label, destination_label, departure_date, departure_time, flexibility_minutes,
  total_seats, seats_available, expected_contribution, traveller_count, budget,
  pickup_notes, notes, status
) values
(
    '00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000001', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE Main Gate', 'Kempegowda Airport T1', current_date + 1, '06:15', 10,
    3, 3, 220, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-000000000002', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE Main Gate', 'KSR Bengaluru Station', current_date + 2, '07:40', 10,
    4, 4, 250, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000003', '00000000-0000-4000-a000-000000000003', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'SHARED_CAB',
    'DSCE Hostel', 'Electronic City Phase 1', current_date + 3, '09:05', 20,
    null, null, null, 2, 300,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000004', '00000000-0000-4000-a000-000000000004', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE Main Gate', 'Mysuru bus stand', current_date + 4, '13:20', 10,
    3, 3, 350, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000005', '00000000-0000-4000-a000-000000000005', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'Banashankari', 'Whitefield Hope Farm', current_date + 5, '16:45', 10,
    4, 4, null, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000006', '00000000-0000-4000-a000-000000000006', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'EITHER',
    'DSCE Main Gate', 'Yeshwanthpur Junction', current_date + 0, '18:30', 20,
    null, null, null, 1, 180,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000007', '00000000-0000-4000-a000-000000000007', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE', 'Tumakuru Ring Road', current_date + 1, '21:10', 10,
    3, 3, 220, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000008', '00000000-0000-4000-a000-000000000008', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'College circle', 'Palace Grounds', current_date + 2, '22:40', 10,
    4, 4, 250, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000009', '00000000-0000-4000-a000-000000000009', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'SHARED_CAB',
    'DSCE Main Gate', 'Jayanagar 4th Block', current_date + 3, '06:15', 20,
    null, null, null, 2, 300,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000010', '00000000-0000-4000-a000-000000000010', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE', 'Majestic interstate buses', current_date + 4, '07:40', 10,
    3, 3, null, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000011', '00000000-0000-4000-a000-000000000011', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE library', 'MG Road metro', current_date + 5, '09:05', 10,
    4, 4, 400, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000012', '00000000-0000-4000-a000-000000000012', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'EITHER',
    'Kumaraswamy Layout', 'Airport T2', current_date + 0, '13:20', 20,
    null, null, null, 1, null,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000013', '00000000-0000-4000-a000-000000000013', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE Main Gate', 'Kempegowda Airport T1', current_date + 1, '16:45', 10,
    3, 3, 220, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000014', '00000000-0000-4000-a000-000000000014', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE Main Gate', 'KSR Bengaluru Station', current_date + 2, '18:30', 10,
    4, 4, 250, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000015', '00000000-0000-4000-a000-000000000015', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'SHARED_CAB',
    'DSCE Hostel', 'Electronic City Phase 1', current_date + 3, '21:10', 20,
    null, null, null, 2, 300,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000016', '00000000-0000-4000-a000-000000000016', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE Main Gate', 'Mysuru bus stand', current_date + 4, '22:40', 10,
    3, 3, 350, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000017', '00000000-0000-4000-a000-000000000017', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'Banashankari', 'Whitefield Hope Farm', current_date + 5, '06:15', 10,
    4, 4, 400, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000018', '00000000-0000-4000-a000-000000000018', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'EITHER',
    'DSCE Main Gate', 'Yeshwanthpur Junction', current_date + 0, '07:40', 20,
    null, null, null, 1, 180,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000019', '00000000-0000-4000-a000-000000000019', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE', 'Tumakuru Ring Road', current_date + 1, '09:05', 10,
    3, 3, 220, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000020', '00000000-0000-4000-a000-000000000020', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'College circle', 'Palace Grounds', current_date + 2, '13:20', 10,
    4, 4, null, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000021', '00000000-0000-4000-a000-000000000021', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'SHARED_CAB',
    'DSCE Main Gate', 'Jayanagar 4th Block', current_date + 3, '16:45', 20,
    null, null, null, 2, 300,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000022', '00000000-0000-4000-a000-000000000022', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE', 'Majestic interstate buses', current_date + 4, '18:30', 10,
    3, 3, 350, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000023', '00000000-0000-4000-a000-000000000023', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE library', 'MG Road metro', current_date + 5, '21:10', 10,
    4, 4, 400, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000024', '00000000-0000-4000-a000-000000000024', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'EITHER',
    'Kumaraswamy Layout', 'Airport T2', current_date + 0, '22:40', 20,
    null, null, null, 1, null,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000025', '00000000-0000-4000-a000-000000000025', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE Main Gate', 'Kempegowda Airport T1', current_date + 1, '06:15', 10,
    3, 3, null, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000026', '00000000-0000-4000-a000-000000000026', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE Main Gate', 'KSR Bengaluru Station', current_date + 2, '07:40', 10,
    4, 4, 250, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000027', '00000000-0000-4000-a000-000000000027', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'SHARED_CAB',
    'DSCE Hostel', 'Electronic City Phase 1', current_date + 3, '09:05', 20,
    null, null, null, 2, 300,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000028', '00000000-0000-4000-a000-000000000028', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE Main Gate', 'Mysuru bus stand', current_date + 4, '13:20', 10,
    3, 3, 350, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000029', '00000000-0000-4000-a000-000000000029', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'Banashankari', 'Whitefield Hope Farm', current_date + 5, '16:45', 10,
    4, 4, 400, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000030', '00000000-0000-4000-a000-000000000030', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'EITHER',
    'DSCE Main Gate', 'Yeshwanthpur Junction', current_date + 0, '18:30', 20,
    null, null, null, 1, 180,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000031', '00000000-0000-4000-a000-000000000001', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE', 'Tumakuru Ring Road', current_date + 1, '21:10', 10,
    3, 3, 220, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000032', '00000000-0000-4000-a000-000000000002', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'College circle', 'Palace Grounds', current_date + 2, '22:40', 10,
    4, 4, 250, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000033', '00000000-0000-4000-a000-000000000003', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'SHARED_CAB',
    'DSCE Main Gate', 'Jayanagar 4th Block', current_date + 3, '06:15', 20,
    null, null, null, 2, 300,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000034', '00000000-0000-4000-a000-000000000004', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE', 'Majestic interstate buses', current_date + 4, '07:40', 10,
    3, 3, 350, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000035', '00000000-0000-4000-a000-000000000005', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE library', 'MG Road metro', current_date + 5, '09:05', 10,
    4, 4, null, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000036', '00000000-0000-4000-a000-000000000006', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'EITHER',
    'Kumaraswamy Layout', 'Airport T2', current_date + 0, '13:20', 20,
    null, null, null, 1, null,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000037', '00000000-0000-4000-a000-000000000007', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE Main Gate', 'Kempegowda Airport T1', current_date + 1, '16:45', 10,
    3, 3, 220, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000038', '00000000-0000-4000-a000-000000000008', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE Main Gate', 'KSR Bengaluru Station', current_date + 2, '18:30', 10,
    4, 4, 250, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000039', '00000000-0000-4000-a000-000000000009', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'SHARED_CAB',
    'DSCE Hostel', 'Electronic City Phase 1', current_date + 3, '21:10', 20,
    null, null, null, 2, 300,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000040', '00000000-0000-4000-a000-000000000010', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE Main Gate', 'Mysuru bus stand', current_date + 4, '22:40', 10,
    3, 3, null, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000041', '00000000-0000-4000-a000-000000000011', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'Banashankari', 'Whitefield Hope Farm', current_date + 5, '06:15', 10,
    4, 4, 400, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000042', '00000000-0000-4000-a000-000000000012', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'EITHER',
    'DSCE Main Gate', 'Yeshwanthpur Junction', current_date + 0, '07:40', 20,
    null, null, null, 1, 180,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000043', '00000000-0000-4000-a000-000000000013', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE', 'Tumakuru Ring Road', current_date + 1, '09:05', 10,
    3, 3, 220, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000044', '00000000-0000-4000-a000-000000000014', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'College circle', 'Palace Grounds', current_date + 2, '13:20', 10,
    4, 4, 250, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000045', '00000000-0000-4000-a000-000000000015', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'SHARED_CAB',
    'DSCE Main Gate', 'Jayanagar 4th Block', current_date + 3, '16:45', 20,
    null, null, null, 2, 300,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000046', '00000000-0000-4000-a000-000000000016', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE', 'Majestic interstate buses', current_date + 4, '18:30', 10,
    3, 3, 350, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000047', '00000000-0000-4000-a000-000000000017', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE library', 'MG Road metro', current_date + 5, '21:10', 10,
    4, 4, 400, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000048', '00000000-0000-4000-a000-000000000018', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'EITHER',
    'Kumaraswamy Layout', 'Airport T2', current_date + 0, '22:40', 20,
    null, null, null, 1, null,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000049', '00000000-0000-4000-a000-000000000019', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE Main Gate', 'Kempegowda Airport T1', current_date + 1, '06:15', 10,
    3, 3, 220, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000050', '00000000-0000-4000-a000-000000000020', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE Main Gate', 'KSR Bengaluru Station', current_date + 2, '07:40', 10,
    4, 4, null, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000051', '00000000-0000-4000-a000-000000000021', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'SHARED_CAB',
    'DSCE Hostel', 'Electronic City Phase 1', current_date + 3, '09:05', 20,
    null, null, null, 2, 300,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000052', '00000000-0000-4000-a000-000000000022', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE Main Gate', 'Mysuru bus stand', current_date + 4, '13:20', 10,
    3, 3, 350, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000053', '00000000-0000-4000-a000-000000000023', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'Banashankari', 'Whitefield Hope Farm', current_date + 5, '16:45', 10,
    4, 4, 400, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000054', '00000000-0000-4000-a000-000000000024', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'EITHER',
    'DSCE Main Gate', 'Yeshwanthpur Junction', current_date + 0, '18:30', 20,
    null, null, null, 1, 180,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000055', '00000000-0000-4000-a000-000000000025', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE', 'Tumakuru Ring Road', current_date + 1, '21:10', 10,
    3, 3, null, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000056', '00000000-0000-4000-a000-000000000026', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'College circle', 'Palace Grounds', current_date + 2, '22:40', 10,
    4, 4, 250, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000057', '00000000-0000-4000-a000-000000000027', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'SHARED_CAB',
    'DSCE Main Gate', 'Jayanagar 4th Block', current_date + 3, '06:15', 20,
    null, null, null, 2, 300,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000058', '00000000-0000-4000-a000-000000000028', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'PERSONAL_VEHICLE',
    'DSCE', 'Majestic interstate buses', current_date + -1, '07:40', 10,
    3, 3, 350, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000059', '00000000-0000-4000-a000-000000000029', (select id from public.colleges where name = 'DSCE local board'),
    'OFFER', 'SHARED_CAB',
    'DSCE library', 'MG Road metro', current_date + -1, '09:05', 10,
    4, 4, 400, null, null,
    'Main gate, near the security booth', 'Split the fare in cash or UPI. I leave on time.', 'OPEN'
  ),
(
    '00000000-0000-4000-b000-000000000060', '00000000-0000-4000-a000-000000000030', (select id from public.colleges where name = 'DSCE local board'),
    'LOOKING', 'EITHER',
    'Kumaraswamy Layout', 'Airport T2', current_date + -1, '13:20', 20,
    null, null, null, 1, null,
    'Message when you are at the gate', 'Not a confirmed ride. Happy to share a cab if the time works.', 'OPEN'
  );
insert into public.ride_members (listing_id, user_id, seats_reserved, membership_status) values
('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000004', 1, 'ACTIVE'),
('00000000-0000-4000-b000-000000000005', '00000000-0000-4000-a000-000000000001', 1, 'ACTIVE'),
('00000000-0000-4000-b000-000000000008', '00000000-0000-4000-a000-000000000003', 1, 'ACTIVE'),
('00000000-0000-4000-b000-000000000011', '00000000-0000-4000-a000-000000000006', 2, 'ACTIVE'),
('00000000-0000-4000-b000-000000000014', '00000000-0000-4000-a000-000000000002', 1, 'ACTIVE'),
('00000000-0000-4000-b000-000000000017', '00000000-0000-4000-a000-000000000009', 1, 'ACTIVE'),
('00000000-0000-4000-b000-000000000020', '00000000-0000-4000-a000-000000000001', 1, 'ACTIVE');
insert into public.join_requests (listing_id, requester_id, passenger_count, message, status) values
('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000002', 1, 'Can I take the front? One backpack.', 'PENDING'),
('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000003', 1, 'Just me. I can chip in for the toll.', 'PENDING'),
('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-000000000001', 1, 'I can be at the gate ten minutes early.', 'PENDING'),
('00000000-0000-4000-b000-000000000007', '00000000-0000-4000-a000-000000000005', 1, 'Going the same way after lab.', 'PENDING'),
('00000000-0000-4000-b000-000000000010', '00000000-0000-4000-a000-000000000008', 2, 'Me and a friend, if two seats are open.', 'PENDING'),
('00000000-0000-4000-b000-000000000016', '00000000-0000-4000-a000-000000000012', 1, 'Flexible by half an hour.', 'PENDING'),
('00000000-0000-4000-b000-000000000022', '00000000-0000-4000-a000-000000000015', 1, 'Night bus, so the timing matters.', 'PENDING'),
('00000000-0000-4000-b000-000000000028', '00000000-0000-4000-a000-000000000019', 1, 'I am already at college.', 'PENDING'),
('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000004', 1, 'See you at the gate.', 'APPROVED'),
('00000000-0000-4000-b000-000000000005', '00000000-0000-4000-a000-000000000001', 1, 'See you at the gate.', 'APPROVED'),
('00000000-0000-4000-b000-000000000008', '00000000-0000-4000-a000-000000000003', 1, 'See you at the gate.', 'APPROVED'),
('00000000-0000-4000-b000-000000000011', '00000000-0000-4000-a000-000000000006', 2, 'See you at the gate.', 'APPROVED'),
('00000000-0000-4000-b000-000000000014', '00000000-0000-4000-a000-000000000002', 1, 'See you at the gate.', 'APPROVED'),
('00000000-0000-4000-b000-000000000017', '00000000-0000-4000-a000-000000000009', 1, 'See you at the gate.', 'APPROVED'),
('00000000-0000-4000-b000-000000000020', '00000000-0000-4000-a000-000000000001', 1, 'See you at the gate.', 'APPROVED');

update public.travel_listings
set status = 'COMPLETED'
where id in ('00000000-0000-4000-b000-000000000055', '00000000-0000-4000-b000-000000000056');

update public.travel_listings
set status = 'CANCELLED'
where id in ('00000000-0000-4000-b000-000000000058', '00000000-0000-4000-b000-000000000059');

update public.travel_listings
set status = 'CLOSED'
where id = '00000000-0000-4000-b000-000000000060';

select public.recompute_seats(id) from public.travel_listings where listing_type = 'OFFER';


insert into public.conversations (id, listing_id, kind, created_by)
values ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-b000-000000000001', 'RIDE', '00000000-0000-4000-a000-000000000001');
insert into public.conversation_members (conversation_id, user_id) values
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-a000-000000000001'),
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-a000-000000000004');
insert into public.messages (conversation_id, sender_id, body, created_at) values
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-a000-000000000004', 'I am in. Where exactly at the gate?', now() - interval '2 hours'),
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-a000-000000000001', 'Security booth, left of the main arch.', now() - interval '90 minutes');


insert into public.conversations (id, listing_id, kind, created_by)
values ('00000000-0000-4000-c000-000000000005', '00000000-0000-4000-b000-000000000005', 'RIDE', '00000000-0000-4000-a000-000000000005');
insert into public.conversation_members (conversation_id, user_id) values
  ('00000000-0000-4000-c000-000000000005', '00000000-0000-4000-a000-000000000005'),
  ('00000000-0000-4000-c000-000000000005', '00000000-0000-4000-a000-000000000001');
insert into public.messages (conversation_id, sender_id, body, created_at) values
  ('00000000-0000-4000-c000-000000000005', '00000000-0000-4000-a000-000000000001', 'I am in. Where exactly at the gate?', now() - interval '2 hours'),
  ('00000000-0000-4000-c000-000000000005', '00000000-0000-4000-a000-000000000005', 'Security booth, left of the main arch.', now() - interval '90 minutes');


insert into public.conversations (id, listing_id, kind, created_by)
values ('00000000-0000-4000-c000-000000000008', '00000000-0000-4000-b000-000000000008', 'RIDE', '00000000-0000-4000-a000-000000000008');
insert into public.conversation_members (conversation_id, user_id) values
  ('00000000-0000-4000-c000-000000000008', '00000000-0000-4000-a000-000000000008'),
  ('00000000-0000-4000-c000-000000000008', '00000000-0000-4000-a000-000000000003');
insert into public.messages (conversation_id, sender_id, body, created_at) values
  ('00000000-0000-4000-c000-000000000008', '00000000-0000-4000-a000-000000000003', 'I am in. Where exactly at the gate?', now() - interval '2 hours'),
  ('00000000-0000-4000-c000-000000000008', '00000000-0000-4000-a000-000000000008', 'Security booth, left of the main arch.', now() - interval '90 minutes');


insert into public.conversations (id, listing_id, kind, created_by)
values ('00000000-0000-4000-c000-000000000011', '00000000-0000-4000-b000-000000000011', 'RIDE', '00000000-0000-4000-a000-000000000011');
insert into public.conversation_members (conversation_id, user_id) values
  ('00000000-0000-4000-c000-000000000011', '00000000-0000-4000-a000-000000000011'),
  ('00000000-0000-4000-c000-000000000011', '00000000-0000-4000-a000-000000000006');
insert into public.messages (conversation_id, sender_id, body, created_at) values
  ('00000000-0000-4000-c000-000000000011', '00000000-0000-4000-a000-000000000006', 'I am in. Where exactly at the gate?', now() - interval '2 hours'),
  ('00000000-0000-4000-c000-000000000011', '00000000-0000-4000-a000-000000000011', 'Security booth, left of the main arch.', now() - interval '90 minutes');


insert into public.conversations (id, listing_id, kind, created_by)
values ('00000000-0000-4000-c000-000000000014', '00000000-0000-4000-b000-000000000014', 'RIDE', '00000000-0000-4000-a000-000000000014');
insert into public.conversation_members (conversation_id, user_id) values
  ('00000000-0000-4000-c000-000000000014', '00000000-0000-4000-a000-000000000014'),
  ('00000000-0000-4000-c000-000000000014', '00000000-0000-4000-a000-000000000002');
insert into public.messages (conversation_id, sender_id, body, created_at) values
  ('00000000-0000-4000-c000-000000000014', '00000000-0000-4000-a000-000000000002', 'I am in. Where exactly at the gate?', now() - interval '2 hours'),
  ('00000000-0000-4000-c000-000000000014', '00000000-0000-4000-a000-000000000014', 'Security booth, left of the main arch.', now() - interval '90 minutes');


insert into public.conversations (id, listing_id, kind, created_by)
values ('00000000-0000-4000-c000-000000000017', '00000000-0000-4000-b000-000000000017', 'RIDE', '00000000-0000-4000-a000-000000000017');
insert into public.conversation_members (conversation_id, user_id) values
  ('00000000-0000-4000-c000-000000000017', '00000000-0000-4000-a000-000000000017'),
  ('00000000-0000-4000-c000-000000000017', '00000000-0000-4000-a000-000000000009');
insert into public.messages (conversation_id, sender_id, body, created_at) values
  ('00000000-0000-4000-c000-000000000017', '00000000-0000-4000-a000-000000000009', 'I am in. Where exactly at the gate?', now() - interval '2 hours'),
  ('00000000-0000-4000-c000-000000000017', '00000000-0000-4000-a000-000000000017', 'Security booth, left of the main arch.', now() - interval '90 minutes');


insert into public.conversations (id, listing_id, kind, created_by)
values ('00000000-0000-4000-c000-000000000020', '00000000-0000-4000-b000-000000000020', 'RIDE', '00000000-0000-4000-a000-000000000020');
insert into public.conversation_members (conversation_id, user_id) values
  ('00000000-0000-4000-c000-000000000020', '00000000-0000-4000-a000-000000000020'),
  ('00000000-0000-4000-c000-000000000020', '00000000-0000-4000-a000-000000000001');
insert into public.messages (conversation_id, sender_id, body, created_at) values
  ('00000000-0000-4000-c000-000000000020', '00000000-0000-4000-a000-000000000001', 'I am in. Where exactly at the gate?', now() - interval '2 hours'),
  ('00000000-0000-4000-c000-000000000020', '00000000-0000-4000-a000-000000000020', 'Security booth, left of the main arch.', now() - interval '90 minutes');


insert into public.conversations (id, listing_id, kind, created_by)
values ('00000000-0000-4000-c000-000000000099', '00000000-0000-4000-b000-000000000003', 'SUGGESTION', '00000000-0000-4000-a000-000000000001');
insert into public.conversation_members (conversation_id, user_id) values
  ('00000000-0000-4000-c000-000000000099', '00000000-0000-4000-a000-000000000001'),
  ('00000000-0000-4000-c000-000000000099', '00000000-0000-4000-a000-000000000003');
insert into public.messages (conversation_id, sender_id, body, created_at) values
  ('00000000-0000-4000-c000-000000000099', '00000000-0000-4000-a000-000000000001', 'Want to split a cab? Not a booked seat yet.', now() - interval '30 minutes');

insert into public.listing_comments (listing_id, author_id, body, created_at) values
('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000002', 'I can leave ten minutes either side.', now() - interval '1 hours'),
('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-000000000003', 'Is the pickup still the main gate?', now() - interval '2 hours'),
('00000000-0000-4000-b000-000000000003', '00000000-0000-4000-a000-000000000004', 'I can leave ten minutes either side.', now() - interval '3 hours'),
('00000000-0000-4000-b000-000000000004', '00000000-0000-4000-a000-000000000005', 'Is the pickup still the main gate?', now() - interval '4 hours'),
('00000000-0000-4000-b000-000000000005', '00000000-0000-4000-a000-000000000006', 'I can leave ten minutes either side.', now() - interval '5 hours'),
('00000000-0000-4000-b000-000000000006', '00000000-0000-4000-a000-000000000007', 'Is the pickup still the main gate?', now() - interval '6 hours'),
('00000000-0000-4000-b000-000000000007', '00000000-0000-4000-a000-000000000008', 'I can leave ten minutes either side.', now() - interval '7 hours'),
('00000000-0000-4000-b000-000000000008', '00000000-0000-4000-a000-000000000009', 'Is the pickup still the main gate?', now() - interval '8 hours'),
('00000000-0000-4000-b000-000000000009', '00000000-0000-4000-a000-000000000010', 'I can leave ten minutes either side.', now() - interval '9 hours'),
('00000000-0000-4000-b000-000000000010', '00000000-0000-4000-a000-000000000011', 'Is the pickup still the main gate?', now() - interval '10 hours'),
('00000000-0000-4000-b000-000000000011', '00000000-0000-4000-a000-000000000012', 'I can leave ten minutes either side.', now() - interval '11 hours'),
('00000000-0000-4000-b000-000000000012', '00000000-0000-4000-a000-000000000013', 'Is the pickup still the main gate?', now() - interval '12 hours'),
('00000000-0000-4000-b000-000000000013', '00000000-0000-4000-a000-000000000014', 'I can leave ten minutes either side.', now() - interval '13 hours'),
('00000000-0000-4000-b000-000000000014', '00000000-0000-4000-a000-000000000015', 'Is the pickup still the main gate?', now() - interval '14 hours'),
('00000000-0000-4000-b000-000000000015', '00000000-0000-4000-a000-000000000016', 'I can leave ten minutes either side.', now() - interval '15 hours'),
('00000000-0000-4000-b000-000000000016', '00000000-0000-4000-a000-000000000017', 'Is the pickup still the main gate?', now() - interval '16 hours'),
('00000000-0000-4000-b000-000000000017', '00000000-0000-4000-a000-000000000018', 'I can leave ten minutes either side.', now() - interval '17 hours'),
('00000000-0000-4000-b000-000000000018', '00000000-0000-4000-a000-000000000019', 'Is the pickup still the main gate?', now() - interval '18 hours');
insert into public.listing_interest (listing_id, user_id) values
('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000002'),
('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000005'),
('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-000000000003'),
('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-000000000006'),
('00000000-0000-4000-b000-000000000003', '00000000-0000-4000-a000-000000000004'),
('00000000-0000-4000-b000-000000000003', '00000000-0000-4000-a000-000000000007'),
('00000000-0000-4000-b000-000000000004', '00000000-0000-4000-a000-000000000005'),
('00000000-0000-4000-b000-000000000004', '00000000-0000-4000-a000-000000000008'),
('00000000-0000-4000-b000-000000000005', '00000000-0000-4000-a000-000000000006'),
('00000000-0000-4000-b000-000000000005', '00000000-0000-4000-a000-000000000009'),
('00000000-0000-4000-b000-000000000006', '00000000-0000-4000-a000-000000000007'),
('00000000-0000-4000-b000-000000000006', '00000000-0000-4000-a000-000000000010'),
('00000000-0000-4000-b000-000000000007', '00000000-0000-4000-a000-000000000008'),
('00000000-0000-4000-b000-000000000007', '00000000-0000-4000-a000-000000000011'),
('00000000-0000-4000-b000-000000000008', '00000000-0000-4000-a000-000000000009'),
('00000000-0000-4000-b000-000000000008', '00000000-0000-4000-a000-000000000012'),
('00000000-0000-4000-b000-000000000009', '00000000-0000-4000-a000-000000000010'),
('00000000-0000-4000-b000-000000000009', '00000000-0000-4000-a000-000000000013'),
('00000000-0000-4000-b000-000000000010', '00000000-0000-4000-a000-000000000011'),
('00000000-0000-4000-b000-000000000010', '00000000-0000-4000-a000-000000000014'),
('00000000-0000-4000-b000-000000000011', '00000000-0000-4000-a000-000000000012'),
('00000000-0000-4000-b000-000000000011', '00000000-0000-4000-a000-000000000015'),
('00000000-0000-4000-b000-000000000012', '00000000-0000-4000-a000-000000000013'),
('00000000-0000-4000-b000-000000000012', '00000000-0000-4000-a000-000000000016'),
('00000000-0000-4000-b000-000000000013', '00000000-0000-4000-a000-000000000014'),
('00000000-0000-4000-b000-000000000013', '00000000-0000-4000-a000-000000000017'),
('00000000-0000-4000-b000-000000000014', '00000000-0000-4000-a000-000000000015'),
('00000000-0000-4000-b000-000000000014', '00000000-0000-4000-a000-000000000018'),
('00000000-0000-4000-b000-000000000015', '00000000-0000-4000-a000-000000000016'),
('00000000-0000-4000-b000-000000000015', '00000000-0000-4000-a000-000000000019'),
('00000000-0000-4000-b000-000000000016', '00000000-0000-4000-a000-000000000017'),
('00000000-0000-4000-b000-000000000016', '00000000-0000-4000-a000-000000000020'),
('00000000-0000-4000-b000-000000000017', '00000000-0000-4000-a000-000000000018'),
('00000000-0000-4000-b000-000000000017', '00000000-0000-4000-a000-000000000021'),
('00000000-0000-4000-b000-000000000018', '00000000-0000-4000-a000-000000000019'),
('00000000-0000-4000-b000-000000000018', '00000000-0000-4000-a000-000000000022'),
('00000000-0000-4000-b000-000000000019', '00000000-0000-4000-a000-000000000020'),
('00000000-0000-4000-b000-000000000019', '00000000-0000-4000-a000-000000000023'),
('00000000-0000-4000-b000-000000000020', '00000000-0000-4000-a000-000000000021'),
('00000000-0000-4000-b000-000000000020', '00000000-0000-4000-a000-000000000024'),
('00000000-0000-4000-b000-000000000021', '00000000-0000-4000-a000-000000000022'),
('00000000-0000-4000-b000-000000000021', '00000000-0000-4000-a000-000000000025'),
('00000000-0000-4000-b000-000000000022', '00000000-0000-4000-a000-000000000023'),
('00000000-0000-4000-b000-000000000022', '00000000-0000-4000-a000-000000000026'),
('00000000-0000-4000-b000-000000000023', '00000000-0000-4000-a000-000000000024'),
('00000000-0000-4000-b000-000000000023', '00000000-0000-4000-a000-000000000027'),
('00000000-0000-4000-b000-000000000024', '00000000-0000-4000-a000-000000000025'),
('00000000-0000-4000-b000-000000000024', '00000000-0000-4000-a000-000000000028');

insert into public.blocks (blocker_id, blocked_id)
values ('00000000-0000-4000-a000-000000000001', '00000000-0000-4000-a000-000000000030');

insert into public.notifications (user_id, type, title, body, related_listing_id, created_at)
values
  ('00000000-0000-4000-a000-000000000001', 'REQUEST_RECEIVED', 'Seat request', 'Kabir asked for 1 seat.', '00000000-0000-4000-b000-000000000001', now() - interval '3 hours'),
  ('00000000-0000-4000-a000-000000000001', 'REQUEST_RECEIVED', 'Seat request', 'Meher asked for 1 seat.', '00000000-0000-4000-b000-000000000001', now() - interval '2 hours'),
  ('00000000-0000-4000-a000-000000000001', 'MATCH_SUGGESTION', 'Not a confirmed ride', 'A student wants to coordinate a cab.', '00000000-0000-4000-b000-000000000003', now() - interval '40 minutes');

commit;

