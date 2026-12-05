-- Reminders: meetings and payments the owner must make to a brand for her
-- orders. Neither table references another one and nothing references them,
-- so their rows can be deleted for good.
-- Deploy together with the app that has the Recordatorios pages.

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null check (btrim(title) <> '' and char_length(title) <= 120),
  -- Local calendar date and time (Chile); the weekday is derived in the app.
  meeting_date date not null,
  meeting_time time not null,
  -- Optional fields are null when empty, never blank text.
  note text check (btrim(note) <> '' and char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger meetings_set_updated_at
before update on public.meetings
for each row execute function public.set_updated_at();

create table public.payment_reminders (
  id uuid primary key default gen_random_uuid(),
  -- A fixed list, not the brands table: the brands the owner orders from.
  brand text not null check (brand in ('natura', 'esika')),
  -- Whole CLP.
  total integer not null check (total >= 0),
  due_date date not null,
  note text check (btrim(note) <> '' and char_length(note) <= 1000),
  -- Null while the payment is pending.
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger payment_reminders_set_updated_at
before update on public.payment_reminders
for each row execute function public.set_updated_at();

alter table public.meetings enable row level security;
alter table public.payment_reminders enable row level security;

revoke all on public.meetings from anon, authenticated;
grant select, delete on public.meetings to authenticated;
grant insert (title, meeting_date, meeting_time, note) on public.meetings to authenticated;
grant update (title, meeting_date, meeting_time, note) on public.meetings to authenticated;

create policy meetings_select on public.meetings
  for select to authenticated using (true);
create policy meetings_insert on public.meetings
  for insert to authenticated with check (true);
create policy meetings_update on public.meetings
  for update to authenticated using (true) with check (true);
create policy meetings_delete on public.meetings
  for delete to authenticated using (true);

revoke all on public.payment_reminders from anon, authenticated;
grant select, delete on public.payment_reminders to authenticated;
grant insert (brand, total, due_date, note, paid_at) on public.payment_reminders to authenticated;
grant update (brand, total, due_date, note, paid_at) on public.payment_reminders to authenticated;

create policy payment_reminders_select on public.payment_reminders
  for select to authenticated using (true);
create policy payment_reminders_insert on public.payment_reminders
  for insert to authenticated with check (true);
create policy payment_reminders_update on public.payment_reminders
  for update to authenticated using (true) with check (true);
create policy payment_reminders_delete on public.payment_reminders
  for delete to authenticated using (true);
