-- Zoomies — initial college seed (DRAFT)
--
-- Apply after `0001_core_schema.sql`, once the owner has created the Supabase
-- project. This is real reference data, not fictional mock data.

insert into public.colleges (name, city, email_domains)
values (
  'Dayananda Sagar College of Engineering',
  'Bengaluru',
  array['dsce.edu.in']
)
on conflict (name, city) do nothing;
