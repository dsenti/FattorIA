-- FattorIA: Supabase schema for Student Accounts (Animal Name + 4-digit PIN),
-- Full Progress Cloud Sync, Online Class Ranking, and Password-Protected Admin Page.
--
-- HOW TO USE:
-- 1. Create a free Supabase project at https://supabase.com (EU region recommended).
-- 2. Open SQL Editor -> New query, paste this entire file.
-- 3. Change 'CAMBIA-QUESTA-PASSWORD' below to your secret teacher admin password.
-- 4. Click "Run".
-- 5. Copy your Project URL and anon public key into js/config.js (SUPABASE_URL & SUPABASE_ANON_KEY).

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------ 1. Admin secret config
create table if not exists public.admin_config (
  id         smallint primary key default 1 check (id = 1),
  pass_hash  text not null
);
alter table public.admin_config enable row level security;
revoke all on public.admin_config from public, anon, authenticated;

-- >>> CHANGE THIS PASSWORD BEFORE RUNNING <<<
insert into public.admin_config (id, pass_hash)
values (1, crypt('CAMBIA-QUESTA-PASSWORD', gen_salt('bf')))
on conflict (id) do update set pass_hash = excluded.pass_hash;

-- ------------------------------------------------------------------ 2. Players table
create table if not exists public.players (
  player_id    uuid primary key,
  emoji        smallint not null check (emoji between 0 and 30),
  noun         smallint not null check (noun between 0 and 60),
  adj          smallint not null check (adj between 0 and 60),
  number       smallint not null check (number between 10 and 99),
  name_label   text not null,
  name_key     text not null unique,
  pin_hash     text not null,
  coins        integer not null default 0 check (coins >= 0 and coins <= 1000000),
  total_coins  integer not null default 0 check (total_coins >= 0 and total_coins <= 1000000),
  farmers      integer not null default 0 check (farmers >= 0),
  valley       text[]  not null default '{}',
  state_json   jsonb   not null default '{}'::jsonb,
  admin_rev    integer not null default 0,
  updated_at   timestamptz not null default now()
);

alter table public.players enable row level security;
revoke all on public.players from public, anon, authenticated;

-- Public leaderboard view (NO pin_hash, NO state_json, NO player_id exposed!)
create or replace view public.board as
  select
    emoji, noun, adj, number, name_label, name_key,
    coins, total_coins, valley, updated_at
  from public.players
  order by total_coins desc, coins desc, updated_at asc;

grant select on public.board to anon;

-- Helper to validate teacher admin password inside SECURITY DEFINER functions
create or replace function public._check_admin(p_pass text)
returns boolean
language sql security definer set search_path = public, extensions as $$
  select exists (
    select 1 from public.admin_config
    where id = 1 and pass_hash = crypt(coalesce(p_pass, ''), pass_hash)
  );
$$;
revoke all on function public._check_admin(text) from public, anon, authenticated;

-- ------------------------------------------------------------------ 3. Student Account RPCs

-- Register a new account with animal name + 4-digit PIN
create or replace function public.register_player(
  p_id         uuid,
  p_emoji      int,
  p_noun       int,
  p_adj        int,
  p_number     int,
  p_name_label text,
  p_name_key   text,
  p_pin        text,
  p_state      jsonb
) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_key text := lower(trim(p_name_key));
begin
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then
    return jsonb_build_object('ok', false, 'error', 'Il codice deve essere di 4 cifre.');
  end if;
  if exists (select 1 from public.players where name_key = v_key) then
    return jsonb_build_object('ok', false, 'error', 'Questo nome è già stato scelto: provane un altro!');
  end if;

  insert into public.players (
    player_id, emoji, noun, adj, number, name_label, name_key, pin_hash,
    coins, total_coins, farmers, valley, state_json, admin_rev, updated_at
  ) values (
    p_id, p_emoji, p_noun, p_adj, p_number, trim(p_name_label), v_key,
    crypt(p_pin, gen_salt('bf')),
    greatest(0, coalesce((p_state->>'coins')::int, 0)),
    greatest(0, coalesce((p_state->>'totalEarned')::int, 0)),
    greatest(0, coalesce((p_state->>'farmersServed')::int, 0)),
    coalesce(array(select jsonb_array_elements_text(coalesce(p_state->'valley', '[]'::jsonb))), '{}'),
    coalesce(p_state, '{}'::jsonb),
    0,
    now()
  );

  return jsonb_build_object('ok', true, 'playerId', p_id, 'adminRev', 0);
end;
$$;
revoke all on function public.register_player(uuid,int,int,int,int,text,text,text,jsonb) from public;
grant execute on function public.register_player(uuid,int,int,int,int,text,text,text,jsonb) to anon;

-- Log in on a different device with animal name + 4-digit PIN -> returns full saved state!
create or replace function public.login_player(
  p_name_key text,
  p_pin      text
) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_row public.players%rowtype;
begin
  select * into v_row
  from public.players
  where name_key = lower(trim(p_name_key));

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Nome non trovato. Controlla di aver scelto il nome giusto.');
  end if;

  if v_row.pin_hash <> crypt(coalesce(p_pin, ''), v_row.pin_hash) then
    return jsonb_build_object('ok', false, 'error', 'Codice di 4 cifre errato!');
  end if;

  return jsonb_build_object(
    'ok', true,
    'playerId', v_row.player_id,
    'coins', v_row.coins,
    'totalEarned', v_row.total_coins,
    'valley', to_jsonb(v_row.valley),
    'adminRev', v_row.admin_rev,
    'state', v_row.state_json
  );
end;
$$;
revoke all on function public.login_player(text,text) from public;
grant execute on function public.login_player(text,text) to anon;

-- Sync progress from a logged-in device (identified by secret player_id UUID).
-- If the teacher edited this player's coins or valley items in admin.html (admin_rev > p_admin_rev),
-- the admin's updated coins/total/valley take precedence and are returned to the phone!
create or replace function public.sync_player(
  p_id        uuid,
  p_state     jsonb,
  p_admin_rev int default 0
) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_row        public.players%rowtype;
  v_new_coins  int;
  v_new_total  int;
  v_new_valley text[];
  v_merged     jsonb;
begin
  select * into v_row from public.players where player_id = p_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if v_row.admin_rev > coalesce(p_admin_rev, 0) then
    -- Teacher edited coins/valley since this phone last synced -> keep teacher values, save other game progress!
    v_new_coins := v_row.coins;
    v_new_total := v_row.total_coins;
    v_new_valley := v_row.valley;
    v_merged := coalesce(p_state, '{}'::jsonb)
      || jsonb_build_object('coins', v_new_coins, 'totalEarned', v_new_total, 'valley', to_jsonb(v_new_valley));

    update public.players
    set farmers    = greatest(0, coalesce((p_state->>'farmersServed')::int, farmers)),
        state_json = v_merged,
        updated_at = now()
    where player_id = p_id;

    return jsonb_build_object(
      'ok', true,
      'adminUpdated', true,
      'adminRev', v_row.admin_rev,
      'coins', v_new_coins,
      'totalEarned', v_new_total,
      'valley', to_jsonb(v_new_valley)
    );
  end if;

  v_new_coins  := greatest(0, least(1000000, coalesce((p_state->>'coins')::int, v_row.coins)));
  v_new_total  := greatest(0, least(1000000, coalesce((p_state->>'totalEarned')::int, v_row.total_coins)));
  v_new_valley := coalesce(array(select jsonb_array_elements_text(coalesce(p_state->'valley', '[]'::jsonb))), '{}');

  update public.players
  set coins       = v_new_coins,
      total_coins = v_new_total,
      farmers     = greatest(0, coalesce((p_state->>'farmersServed')::int, farmers)),
      valley      = v_new_valley,
      state_json  = coalesce(p_state, '{}'::jsonb),
      updated_at  = now()
  where player_id = p_id;

  return jsonb_build_object(
    'ok', true,
    'adminUpdated', false,
    'adminRev', v_row.admin_rev
  );
end;
$$;
revoke all on function public.sync_player(uuid,jsonb,int) from public;
grant execute on function public.sync_player(uuid,jsonb,int) to anon;

-- ------------------------------------------------------------------ 4. Teacher Admin RPCs

-- List all players with IDs and full ranking info (requires admin password)
create or replace function public.admin_list_players(p_pass text)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public._check_admin(p_pass) then
    return jsonb_build_object('ok', false, 'error', 'Password amministratore errata.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'players', coalesce((
      select jsonb_agg(jsonb_build_object(
        'playerId', p.player_id,
        'name', jsonb_build_object('e', p.emoji, 'n', p.noun, 'a', p.adj, 'num', p.number),
        'nameLabel', p.name_label,
        'nameKey', p.name_key,
        'coins', p.coins,
        'totalEarned', p.total_coins,
        'farmers', p.farmers,
        'valley', to_jsonb(p.valley),
        'ethicsData', p.state_json->'profile'->'ethicsData',
        'adminRev', p.admin_rev,
        'updatedAt', p.updated_at
      ) order by p.total_coins desc, p.coins desc, p.updated_at asc)
      from public.players p
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.admin_list_players(text) from public;
grant execute on function public.admin_list_players(text) to anon;

-- Edit a player's coins, totalEarned, and valley achievements (requires admin password)
create or replace function public.admin_update_player(
  p_pass        text,
  p_id          uuid,
  p_coins       int,
  p_total_coins int,
  p_valley      text[]
) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_coins  int := greatest(0, least(1000000, coalesce(p_coins, 0)));
  v_total  int := greatest(0, least(1000000, coalesce(p_total_coins, 0)));
  v_valley text[] := coalesce(p_valley, '{}');
  v_rev    int;
begin
  if not public._check_admin(p_pass) then
    return jsonb_build_object('ok', false, 'error', 'Password amministratore errata.');
  end if;

  update public.players
  set coins       = v_coins,
      total_coins = v_total,
      valley      = v_valley,
      state_json  = coalesce(state_json, '{}'::jsonb)
                    || jsonb_build_object('coins', v_coins, 'totalEarned', v_total, 'valley', to_jsonb(v_valley)),
      admin_rev   = admin_rev + 1,
      updated_at  = now()
  where player_id = p_id
  returning admin_rev into v_rev;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Giocatore non trovato.');
  end if;

  return jsonb_build_object('ok', true, 'adminRev', v_rev);
end;
$$;
revoke all on function public.admin_update_player(text,uuid,int,int,text[]) from public;
grant execute on function public.admin_update_player(text,uuid,int,int,text[]) to anon;

-- Delete a player account (e.g. test accounts; requires admin password)
create or replace function public.admin_delete_player(
  p_pass text,
  p_id   uuid
) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public._check_admin(p_pass) then
    return jsonb_build_object('ok', false, 'error', 'Password amministratore errata.');
  end if;

  delete from public.players where player_id = p_id;
  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.admin_delete_player(text,uuid) from public;
grant execute on function public.admin_delete_player(text,uuid) to anon;

-- ------------------------------------------------------------------ 5. Inspecting AI Ethics Spiders & Answers (Final Lecture)
-- Ready-to-run query in Supabase SQL Editor to inspect every student's 19 answers,
-- 8 spider dimensions, and personality archetype stored in state_json->'profile'->'ethicsData',
-- linked directly to their player account:
--
-- select player_id, name_label, name_key, state_json->'profile'->'ethicsData' as ethics_spider
-- from public.players
-- where (state_json->'profile'->>'quizDone')::boolean is true;
--
-- Note: The game also syncs compact "__eth:<19digits>|<isoTimestamp>" tags in valley
-- automatically, so existing Supabase deployments work with zero manual SQL migration.
