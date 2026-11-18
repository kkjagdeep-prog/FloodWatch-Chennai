-- FloodWatch Chennai: run this entire file in Supabase SQL Editor.
-- Create the single admin user first in Authentication > Users, then replace
-- ADMIN_USER_UUID below with that user's UUID and run the INSERT statement.
create extension if not exists pgcrypto;

create table if not exists public.floodwatch_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_floodwatch_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.floodwatch_admins where user_id = auth.uid()); $$;
revoke all on function public.is_floodwatch_admin() from public;
grant execute on function public.is_floodwatch_admin() to authenticated;

create table if not exists public.rainfall_records (
  id uuid primary key default gen_random_uuid(),
  year integer not null check (year between 1900 and 2100),
  month integer not null check (month between 1 and 12),
  rainfall_mm numeric(12,6) not null check (rainfall_mm >= 0 and rainfall_mm <= 10000),
  source text,
  notes text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(year, month)
);

create table if not exists public.flood_reports (
  id uuid primary key default gen_random_uuid(),
  location text not null check (char_length(location) between 2 and 160),
  zone text,
  report_type text not null check (report_type in ('waterlogging','drainage_blockage','overflow','other')),
  observed_at timestamptz not null,
  description text not null check (char_length(description) between 10 and 1200),
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.drainage_inspections (
  id uuid primary key default gen_random_uuid(),
  zone text not null,
  ward text,
  location text not null,
  condition text not null check (condition in ('good','needs_attention','blocked','unknown')),
  status text not null default 'recorded' check (status in ('recorded','inspection_required','maintenance_required','resolved')),
  inspected_on date not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  table_name text not null,
  record_id text,
  created_at timestamptz not null default now()
);

create index if not exists flood_reports_created_idx on public.flood_reports(created_at desc);
create index if not exists rainfall_year_month_idx on public.rainfall_records(year, month);
create index if not exists inspections_date_idx on public.drainage_inspections(inspected_on desc);

-- Audit trigger records admin changes without storing report descriptions or personal data.
create or replace function public.log_floodwatch_admin_change()
returns trigger language plpgsql security definer set search_path = public
as $$
declare rid text;
begin
  if (tg_op = 'DELETE') then rid := old.id::text; else rid := new.id::text; end if;
  insert into public.admin_activity_logs(actor_id, action, table_name, record_id)
  values (auth.uid(), lower(tg_op), tg_table_name, rid);
  if (tg_op = 'DELETE') then return old; else return new; end if;
end; $$;

drop trigger if exists rainfall_audit on public.rainfall_records;
create trigger rainfall_audit after insert or update or delete on public.rainfall_records for each row execute function public.log_floodwatch_admin_change();
drop trigger if exists reports_audit on public.flood_reports;
create trigger reports_audit after insert or update or delete on public.flood_reports for each row execute function public.log_floodwatch_admin_change();
drop trigger if exists inspections_audit on public.drainage_inspections;
create trigger inspections_audit after insert or update or delete on public.drainage_inspections for each row execute function public.log_floodwatch_admin_change();

alter table public.floodwatch_admins enable row level security;
alter table public.rainfall_records enable row level security;
alter table public.flood_reports enable row level security;
alter table public.drainage_inspections enable row level security;
alter table public.admin_activity_logs enable row level security;

-- Only the admin may read/change admin membership. There is intentionally no client insert policy.
create policy "admin can read admin membership" on public.floodwatch_admins for select to authenticated using (public.is_floodwatch_admin());

create policy "public read published rainfall" on public.rainfall_records for select to anon, authenticated using (is_published = true or public.is_floodwatch_admin());
create policy "admin insert rainfall" on public.rainfall_records for insert to authenticated with check (public.is_floodwatch_admin());
create policy "admin update rainfall" on public.rainfall_records for update to authenticated using (public.is_floodwatch_admin()) with check (public.is_floodwatch_admin());
create policy "admin delete rainfall" on public.rainfall_records for delete to authenticated using (public.is_floodwatch_admin());

-- Public can submit pending reports only. Only the administrator can read or moderate them.
create policy "public submit pending report" on public.flood_reports for insert to anon, authenticated with check (status = 'pending' and reviewed_at is null);
create policy "admin read reports" on public.flood_reports for select to authenticated using (public.is_floodwatch_admin());
create policy "admin update reports" on public.flood_reports for update to authenticated using (public.is_floodwatch_admin()) with check (public.is_floodwatch_admin());
create policy "admin delete reports" on public.flood_reports for delete to authenticated using (public.is_floodwatch_admin());

create policy "admin manage inspections" on public.drainage_inspections for all to authenticated using (public.is_floodwatch_admin()) with check (public.is_floodwatch_admin());
create policy "admin read activity" on public.admin_activity_logs for select to authenticated using (public.is_floodwatch_admin());

-- Enable API access for browser roles; RLS policies above still control every row.
grant select on public.rainfall_records to anon, authenticated;
grant insert on public.flood_reports to anon, authenticated;
grant select, insert, update, delete on public.rainfall_records, public.flood_reports, public.drainage_inspections, public.floodwatch_admins, public.admin_activity_logs to authenticated;
grant select on public.admin_activity_logs to authenticated;

-- OPTIONAL: Seed the 2017-2021 monthly dataset used by the original dashboard.
-- Run once only if rainfall_records is empty. Values are the project's existing reference values.
insert into public.rainfall_records(year,month,rainfall_mm,source,is_published) values
(2017,1,3.412927,'FloodWatch Chennai supplied reference dataset',true),(2017,2,0,'FloodWatch Chennai supplied reference dataset',true),(2017,3,0,'FloodWatch Chennai supplied reference dataset',true),(2017,4,0,'FloodWatch Chennai supplied reference dataset',true),(2017,5,14.09181,'FloodWatch Chennai supplied reference dataset',true),(2017,6,68.55056,'FloodWatch Chennai supplied reference dataset',true),(2017,7,110.6493,'FloodWatch Chennai supplied reference dataset',true),(2017,8,322.0586,'FloodWatch Chennai supplied reference dataset',true),(2017,9,121.9962,'FloodWatch Chennai supplied reference dataset',true),(2017,10,330.933,'FloodWatch Chennai supplied reference dataset',true),(2017,11,538.1987,'FloodWatch Chennai supplied reference dataset',true),(2017,12,61.70057,'FloodWatch Chennai supplied reference dataset',true),
(2018,1,0.541746,'FloodWatch Chennai supplied reference dataset',true),(2018,2,0,'FloodWatch Chennai supplied reference dataset',true),(2018,3,2.730167,'FloodWatch Chennai supplied reference dataset',true),(2018,4,0,'FloodWatch Chennai supplied reference dataset',true),(2018,5,0,'FloodWatch Chennai supplied reference dataset',true),(2018,6,27.99996,'FloodWatch Chennai supplied reference dataset',true),(2018,7,49.58506,'FloodWatch Chennai supplied reference dataset',true),(2018,8,136.171,'FloodWatch Chennai supplied reference dataset',true),(2018,9,26.48911,'FloodWatch Chennai supplied reference dataset',true),(2018,10,171.8234,'FloodWatch Chennai supplied reference dataset',true),(2018,11,167.701,'FloodWatch Chennai supplied reference dataset',true),(2018,12,23.98898,'FloodWatch Chennai supplied reference dataset',true),
(2019,1,0,'FloodWatch Chennai supplied reference dataset',true),(2019,2,1.052644,'FloodWatch Chennai supplied reference dataset',true),(2019,3,0,'FloodWatch Chennai supplied reference dataset',true),(2019,4,0.829021,'FloodWatch Chennai supplied reference dataset',true),(2019,5,0,'FloodWatch Chennai supplied reference dataset',true),(2019,6,18.96196,'FloodWatch Chennai supplied reference dataset',true),(2019,7,108.3682,'FloodWatch Chennai supplied reference dataset',true),(2019,8,170.4843,'FloodWatch Chennai supplied reference dataset',true),(2019,9,207.4862,'FloodWatch Chennai supplied reference dataset',true),(2019,10,369.6425,'FloodWatch Chennai supplied reference dataset',true),(2019,11,97.74127,'FloodWatch Chennai supplied reference dataset',true),(2019,12,208.6719,'FloodWatch Chennai supplied reference dataset',true),
(2020,1,44.87891,'FloodWatch Chennai supplied reference dataset',true),(2020,2,0.210529,'FloodWatch Chennai supplied reference dataset',true),(2020,3,0,'FloodWatch Chennai supplied reference dataset',true),(2020,4,16.30894,'FloodWatch Chennai supplied reference dataset',true),(2020,5,0,'FloodWatch Chennai supplied reference dataset',true),(2020,6,24.15142,'FloodWatch Chennai supplied reference dataset',true),(2020,7,87.04974,'FloodWatch Chennai supplied reference dataset',true),(2020,8,75.43734,'FloodWatch Chennai supplied reference dataset',true),(2020,9,162.2499,'FloodWatch Chennai supplied reference dataset',true),(2020,10,253.0013,'FloodWatch Chennai supplied reference dataset',true),(2020,11,438.801,'FloodWatch Chennai supplied reference dataset',true),(2020,12,208.7601,'FloodWatch Chennai supplied reference dataset',true),
(2021,1,122.1928,'FloodWatch Chennai supplied reference dataset',true),(2021,2,7.437156,'FloodWatch Chennai supplied reference dataset',true),(2021,3,0,'FloodWatch Chennai supplied reference dataset',true),(2021,4,19.37691,'FloodWatch Chennai supplied reference dataset',true),(2021,5,11.4843,'FloodWatch Chennai supplied reference dataset',true),(2021,6,43.40905,'FloodWatch Chennai supplied reference dataset',true),(2021,7,260.4402,'FloodWatch Chennai supplied reference dataset',true),(2021,8,185.4993,'FloodWatch Chennai supplied reference dataset',true),(2021,9,93.65756,'FloodWatch Chennai supplied reference dataset',true),(2021,10,228.6255,'FloodWatch Chennai supplied reference dataset',true),(2021,11,1061.642,'FloodWatch Chennai supplied reference dataset',true),(2021,12,123.6062,'FloodWatch Chennai supplied reference dataset',true)
on conflict (year,month) do nothing;

-- After creating your admin account in Authentication > Users, run this separately:
-- insert into public.floodwatch_admins(user_id) values ('ADMIN_USER_UUID');
