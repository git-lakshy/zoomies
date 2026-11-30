-- Launch college. Local fixtures for development live in seed.dev.sql.

insert into public.colleges (name, city, email_domains)
values (
  'Dayananda Sagar College of Engineering',
  'Bengaluru',
  array['dsce.edu.in']
)
on conflict (name, city) do nothing;
