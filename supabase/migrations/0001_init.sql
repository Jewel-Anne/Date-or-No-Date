-- Date or No Date: initial schema
-- Run in the Supabase SQL editor or with `supabase db push`.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profiles: one row per auth user, created automatically on sign-up.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  email        text not null,
  created_at   timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, email)
  values (
    new.id,
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 60), ''), split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Games: created and edited by a game master.
-- `ideas` holds exactly ten date ideas; index 0 is envelope 1.
-- ---------------------------------------------------------------------------
create table public.games (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references public.profiles (id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 80),
  message         text check (char_length(message) <= 280),
  ideas           text[] not null check (array_length(ideas, 1) = 10),
  assignment_mode text not null default 'fixed' check (assignment_mode in ('fixed', 'random')),
  choose_seconds  int  not null default 10 check (choose_seconds between 3 and 120),
  swap_seconds    int  not null default 30 check (swap_seconds between 5 and 300),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index games_owner_id_idx on public.games (owner_id);

-- ---------------------------------------------------------------------------
-- Plays: one per (game, player). Written only by the server (service role).
-- ---------------------------------------------------------------------------
create table public.plays (
  id             uuid primary key default gen_random_uuid(),
  game_id        uuid not null references public.games (id) on delete cascade,
  player_id      uuid not null references public.profiles (id) on delete cascade,
  status         text not null default 'choosing'
                 check (status in ('choosing', 'eliminating', 'deciding', 'finished')),
  chosen_number  int check (chosen_number between 1 and 10),
  eliminated     int[] not null default '{}',
  final_pair     text[],
  swapped        boolean,
  final_number   int check (final_number between 1 and 10),
  result_idea    text,
  other_idea     text,
  events         jsonb not null default '[]'::jsonb,
  step           int  not null default 0, -- optimistic concurrency guard
  started_at     timestamptz not null default now(),
  finished_at    timestamptz,
  unique (game_id, player_id)
);

create index plays_game_id_idx on public.plays (game_id);
create index plays_player_id_idx on public.plays (player_id);

-- Envelope layout for a play. Never readable by clients: no RLS policies exist,
-- so only the service role (server) can access it.
create table public.play_secrets (
  play_id uuid primary key references public.plays (id) on delete cascade,
  layout  text[] not null check (array_length(layout, 1) = 10)
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles     enable row level security;
alter table public.games        enable row level security;
alter table public.plays        enable row level security;
alter table public.play_secrets enable row level security;

-- Profiles: read your own, or the profile of someone who played your game.
create policy "profiles: read own"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: game owners read their players"
  on public.profiles for select to authenticated
  using (exists (
    select 1 from public.plays p
    join public.games g on g.id = p.game_id
    where p.player_id = profiles.id and g.owner_id = (select auth.uid())
  ));

create policy "profiles: update own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Games: owners have full control. Players never read this table directly.
create policy "games: owner select" on public.games for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "games: owner insert" on public.games for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "games: owner update" on public.games for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "games: owner delete" on public.games for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Plays: the player and the game's owner can read. No client writes.
create policy "plays: player select" on public.plays for select to authenticated
  using (player_id = (select auth.uid()));
create policy "plays: owner select" on public.plays for select to authenticated
  using (exists (
    select 1 from public.games g
    where g.id = plays.game_id and g.owner_id = (select auth.uid())
  ));

-- Keep updated_at current.
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger games_touch_updated_at
  before update on public.games
  for each row execute function public.touch_updated_at();
