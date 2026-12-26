-- NEON LIVE — Datenbank und Zugriffsschutz
-- Im Supabase Dashboard unter SQL Editor vollständig ausführen.

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  roblox_name text not null check (char_length(roblox_name) between 3 and 32),
  discord_name text,
  motivation text,
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  created_at timestamptz not null default now()
);

-- Admins werden ausschließlich über ihre Supabase-Auth-User-ID freigeschaltet.
create table if not exists public.event_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.applications enable row level security;
alter table public.event_admins enable row level security;

-- Besucher dürfen eine Bewerbung senden, aber KEINE Bewerbungen lesen.
create policy "Visitors can submit applications"
on public.applications for insert
to anon, authenticated
with check (
  status = 'pending'
  and char_length(roblox_name) between 3 and 32
);

-- Nur angemeldete, ausdrücklich freigeschaltete Admins dürfen Bewerbungen sehen.
create policy "Admins can read applications"
on public.applications for select
to authenticated
using (exists (
  select 1 from public.event_admins a where a.user_id = auth.uid()
));

create policy "Admins can update applications"
on public.applications for update
to authenticated
using (exists (
  select 1 from public.event_admins a where a.user_id = auth.uid()
))
with check (exists (
  select 1 from public.event_admins a where a.user_id = auth.uid()
));

-- Ein Admin kann nur den eigenen Admin-Eintrag lesen.
create policy "Admins can read own admin record"
on public.event_admins for select
to authenticated
using (user_id = auth.uid());

-- Keine öffentlichen SELECT-/UPDATE-/DELETE-Rechte vergeben.
grant insert on public.applications to anon, authenticated;
grant select, update on public.applications to authenticated;
grant select on public.event_admins to authenticated;

-- WICHTIG: Nach dem Anlegen deines Admin-Benutzers in Authentication > Users
-- dessen UUID hier einsetzen und diese Zeile separat ausführen:
-- insert into public.event_admins (user_id) values ('DEINE-AUTH-USER-UUID');
