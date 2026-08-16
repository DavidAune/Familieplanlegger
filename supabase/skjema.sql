-- ============================================================
-- Familieplanlegger – databaseoppsett for Supabase
--
-- Kjør hele denne fila én gang i Supabase → SQL Editor.
-- Den er trygg å kjøre flere ganger.
--
-- Modellen er enkel med vilje: én rad per familie, som holder
-- hele planen som JSON. Det er samme data som ellers ligger i
-- nettleseren, så synkroniseringen blir en ren utveksling av
-- dokumentet framfor en oversettelse fram og tilbake.
-- ============================================================

-- ---------- Tabeller ----------

create table if not exists public.familie (
  id           uuid primary key default gen_random_uuid(),
  navn         text not null default 'Familien',
  data         jsonb not null default '{}'::jsonb,
  versjon      bigint not null default 1,
  oppdatert    timestamptz not null default now(),
  oppdatert_av text
);

create table if not exists public.medlemskap (
  bruker  uuid not null references auth.users (id) on delete cascade,
  familie uuid not null references public.familie (id) on delete cascade,
  rolle   text not null default 'voksen',
  primary key (bruker, familie)
);

create index if not exists medlemskap_bruker_idx on public.medlemskap (bruker);

-- ---------- Radsikkerhet ----------
-- Uten dette ville hvem som helst med appadressen kunne lese og
-- endre planen. Med det ser man bare familien man er medlem av.

alter table public.familie enable row level security;
alter table public.medlemskap enable row level security;

-- Hjelpefunksjon: er den innloggede med i familien?
-- security definer gjør at funksjonen slipper å gå gjennom RLS på
-- medlemskap, som ellers ville gitt en evig løkke.
create or replace function public.er_medlem(fam uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.medlemskap
    where familie = fam and bruker = auth.uid()
  );
$$;

drop policy if exists "les egen familie" on public.familie;
create policy "les egen familie" on public.familie
  for select using (public.er_medlem(id));

drop policy if exists "endre egen familie" on public.familie;
create policy "endre egen familie" on public.familie
  for update using (public.er_medlem(id)) with check (public.er_medlem(id));

drop policy if exists "les eget medlemskap" on public.medlemskap;
create policy "les eget medlemskap" on public.medlemskap
  for select using (bruker = auth.uid());

-- ---------- Sanntid ----------
-- Gjør at endringer fra én enhet dukker opp på de andre med én gang.

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'familie'
  ) then
    alter publication supabase_realtime add table public.familie;
  end if;
end
$$;

alter table public.familie replica identity full;

-- ---------- Oppsett av familien ----------
-- Kjør dette ETTER at brukerne er opprettet under Authentication →
-- Users. Bytt ut e-postadressene med de faktiske.

-- 1) Opprett familien (kjør bare én gang):
--
--    insert into public.familie (navn) values ('Familien Aune');
--
-- 2) Knytt brukerne til familien:
--
--    insert into public.medlemskap (bruker, familie)
--    select u.id, f.id
--    from auth.users u
--    cross join (select id from public.familie limit 1) f
--    where u.email in ('david.e.aune@gmail.com', 'maria@example.com')
--    on conflict do nothing;
--
-- 3) Sjekk at det ble riktig:
--
--    select u.email, f.navn
--    from public.medlemskap m
--    join auth.users u on u.id = m.bruker
--    join public.familie f on f.id = m.familie;
