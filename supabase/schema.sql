create extension if not exists "pgcrypto";

create table if not exists public.titles (
  id uuid primary key default gen_random_uuid(),
  tmdb_id bigint unique,
  type text not null default 'movie',
  title text not null,
  original_title text,
  alternate_titles text[] default '{}',
  tagline text,
  synopsis text,
  release_date text,
  end_date text,
  release_status text,
  origin_countries text[] default '{}',
  original_language text,
  spoken_languages text[] default '{}',
  runtime_minutes integer,
  genres text[] default '{}',
  keywords text[] default '{}',
  age_rating text,
  directors text[] default '{}',
  creators text[] default '{}',
  "cast" jsonb default '[]',
  composer text,
  studio text,
  network text,
  franchise text,
  franchise_order integer,
  based_on text,
  poster_url text,
  backdrop_url text,
  trailer_url text,
  external_ratings jsonb default '{}',
  created_at timestamptz default now()
);

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  title_id uuid references public.titles(id) on delete cascade,
  status text not null default 'watchlist',
  status_before_archive text,
  status_reason text,
  rating decimal(3,1),
  rating_breakdown jsonb,
  is_favorite boolean default false,
  close_to_heart boolean not null default false,
  close_to_heart_reason text,
  close_to_heart_added_at timestamptz,
  heart_rank integer,
  queue_rank integer,
  priority text,
  added_at timestamptz default now(),
  added_from text,
  recommended_by text,
  recommended_why text,
  why_i_want_to_watch text,
  expectations integer,
  started_at date,
  finished_at date,
  watched_date_precision text,
  watched_with text[] default '{}',
  watched_where text,
  watched_format text,
  moods text[] default '{}',
  rewatch_count integer default 0,
  rewatch_dates text[] default '{}',
  favorite_thoughts text,
  notes text,
  random_thoughts text,
  highlights text[] default '{}',
  favorite_quotes text[] default '{}',
  favorite_characters text[] default '{}',
  favorite_scenes jsonb default '[]',
  lowlights text[] default '{}',
  spoiler_notes text,
  tags text[] default '{}',
  custom_fields jsonb default '{}',
  dropped_at_episode jsonb,
  dropped_reason text,
  progress jsonb,
  episode_progress jsonb default '[]',
  unique(user_id, title_id)
);

create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  title_id uuid references public.titles(id) on delete cascade,
  number integer not null,
  name text,
  air_date text,
  unique(title_id, number)
);

create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  season_id uuid references public.seasons(id) on delete cascade,
  number integer not null,
  title text,
  air_date text,
  runtime_minutes integer,
  synopsis text,
  unique(season_id, number)
);

create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  name text not null,
  description text,
  private boolean default true,
  cover_posters text[] default '{}'
);

create table if not exists public.list_items (
  list_id uuid references public.lists(id) on delete cascade,
  title_id uuid references public.titles(id) on delete cascade,
  rank integer,
  primary key(list_id, title_id)
);

create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  name text not null
);

create table if not exists public.status_history (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid references public.entries(id) on delete cascade,
  status text not null,
  previous_status text,
  new_status text not null,
  reason text,
  changed_at timestamptz default now()
);

create table if not exists public.watch_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  entry_id uuid not null references public.entries(id) on delete cascade,
  session_type text not null default 'initial' check (session_type in ('initial', 'rewatch')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  watched_on date,
  watched_date_precision text not null default 'exact'
    check (watched_date_precision in ('exact', 'month', 'year', 'unknown')),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists watch_sessions_user_completed_idx
  on public.watch_sessions(user_id, completed_at desc);
create index if not exists watch_sessions_entry_started_idx
  on public.watch_sessions(entry_id, started_at desc);

create or replace function public.transition_entry_status(
  p_user_id uuid,
  p_entry_id uuid,
  p_new_status text,
  p_reason text default null,
  p_watched_on date default null,
  p_watched_date_precision text default 'exact'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_entry public.entries%rowtype;
  active_session_id uuid;
  active_session_type text;
  next_session_type text;
  completed_sessions integer;
  new_watched_on date;
  date_precision text := coalesce(p_watched_date_precision, 'exact');
  recorded_at timestamptz := now();
begin
  if p_new_status not in (
    'want_to_watch', 'watchlist', 'queued', 'watching', 'rewatching',
    'on_hold', 'completed', 'dropped', 'archived', 'unsorted'
  ) then
    raise exception 'Unsupported title status';
  end if;
  if date_precision not in ('exact', 'month', 'year', 'unknown') then
    raise exception 'Unsupported watched-date precision';
  end if;

  select * into current_entry
  from public.entries
  where id = p_entry_id and user_id = p_user_id
  for update;
  if not found then
    raise exception 'Entry not found';
  end if;
  if current_entry.status = p_new_status then
    if p_new_status = 'completed' and (p_watched_on is not null or date_precision = 'unknown') then
      new_watched_on := case when date_precision = 'unknown' then null else coalesce(p_watched_on, current_date) end;
      select id into active_session_id
      from public.watch_sessions
      where entry_id = p_entry_id and completed_at is not null
      order by completed_at desc
      limit 1
      for update;
      if active_session_id is null then
        insert into public.watch_sessions(
          user_id, entry_id, session_type, started_at, completed_at, watched_on, watched_date_precision
        )
        values (
          p_user_id, p_entry_id, 'initial',
          coalesce(current_entry.started_at::timestamptz, recorded_at),
          recorded_at, new_watched_on, date_precision
        );
      else
        update public.watch_sessions
        set watched_on = new_watched_on, watched_date_precision = date_precision
        where id = active_session_id;
      end if;
      update public.entries
      set finished_at = new_watched_on, watched_date_precision = date_precision
      where id = p_entry_id;
      select * into current_entry from public.entries where id = p_entry_id;
    end if;
    return to_jsonb(current_entry);
  end if;

  new_watched_on := case
    when date_precision = 'unknown' then null
    else coalesce(p_watched_on, current_date)
  end;
  select count(*) into completed_sessions
  from public.watch_sessions
  where entry_id = p_entry_id and completed_at is not null;

  if p_new_status in ('watching', 'rewatching') then
    select id, session_type into active_session_id, active_session_type
    from public.watch_sessions
    where entry_id = p_entry_id and completed_at is null
    order by started_at desc
    limit 1
    for update;
    if active_session_id is null then
      next_session_type := case
        when p_new_status = 'rewatching' or completed_sessions > 0 then 'rewatch'
        else 'initial'
      end;
      insert into public.watch_sessions(user_id, entry_id, session_type, started_at)
      values (p_user_id, p_entry_id, next_session_type, recorded_at);
      update public.entries set started_at = current_date where id = p_entry_id;
    elsif p_new_status = 'rewatching' and completed_sessions > 0 and active_session_type <> 'rewatch' then
      update public.watch_sessions set session_type = 'rewatch' where id = active_session_id;
    end if;
  elsif p_new_status = 'completed' then
    select id, session_type into active_session_id, active_session_type
    from public.watch_sessions
    where entry_id = p_entry_id and completed_at is null
    order by started_at desc
    limit 1
    for update;

    if active_session_id is null then
      next_session_type := case when completed_sessions > 0 then 'rewatch' else 'initial' end;
      insert into public.watch_sessions(
        user_id, entry_id, session_type, started_at, completed_at, watched_on, watched_date_precision
      )
      values (
        p_user_id,
        p_entry_id,
        next_session_type,
        coalesce(current_entry.started_at::timestamptz, recorded_at),
        recorded_at,
        new_watched_on,
        date_precision
      );
      active_session_type := next_session_type;
    else
      update public.watch_sessions
      set completed_at = recorded_at, watched_on = new_watched_on, watched_date_precision = date_precision
      where id = active_session_id;
      active_session_type := coalesce(active_session_type, 'initial');
    end if;
  end if;

  update public.entries
  set
    status = p_new_status,
    status_before_archive = case
      when p_new_status = 'archived' then current_entry.status
      when current_entry.status = 'archived' then null
      else current_entry.status_before_archive
    end,
    status_reason = case when p_new_status in ('on_hold', 'dropped') then nullif(trim(p_reason), '') else null end,
    dropped_reason = case
      when p_new_status = 'dropped' and nullif(trim(p_reason), '') is not null then trim(p_reason)
      else dropped_reason
    end,
    finished_at = case when p_new_status = 'completed' then new_watched_on else finished_at end,
    watched_date_precision = case when p_new_status = 'completed' then date_precision else watched_date_precision end,
    rewatch_count = case
      when p_new_status = 'completed' and active_session_type = 'rewatch' then coalesce(rewatch_count, 0) + 1
      else rewatch_count
    end,
    rewatch_dates = case
      when p_new_status = 'completed' and active_session_type = 'rewatch' and new_watched_on is not null
        then array_append(coalesce(rewatch_dates, '{}'::text[]), new_watched_on::text)
      else rewatch_dates
    end
  where id = p_entry_id;

  insert into public.status_history(entry_id, status, previous_status, new_status, reason, changed_at)
  values (
    p_entry_id,
    p_new_status,
    case
      when current_entry.status = 'unsorted'
        and not exists (select 1 from public.status_history where entry_id = p_entry_id)
      then null
      else current_entry.status
    end,
    p_new_status,
    nullif(trim(p_reason), ''),
    recorded_at
  );

  select * into current_entry from public.entries where id = p_entry_id;
  return to_jsonb(current_entry);
end;
$$;

create or replace function public.bulk_transition_entry_status(
  p_user_id uuid,
  p_entry_ids uuid[],
  p_new_status text,
  p_reason text default null
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  entry_id uuid;
  changed_count integer := 0;
  requested_count integer := coalesce(cardinality(p_entry_ids), 0);
  owned_count integer;
begin
  if requested_count = 0 or requested_count > 100 then
    raise exception 'Select between 1 and 100 titles';
  end if;
  select count(distinct id) into owned_count
  from public.entries
  where user_id = p_user_id and id = any(p_entry_ids);
  if owned_count <> requested_count then
    raise exception 'One or more selected entries are missing';
  end if;

  foreach entry_id in array p_entry_ids loop
    perform public.transition_entry_status(p_user_id, entry_id, p_new_status, p_reason, null, 'exact');
    changed_count := changed_count + 1;
  end loop;
  return changed_count;
end;
$$;

revoke all on function public.transition_entry_status(uuid, uuid, text, text, date, text) from public, anon, authenticated;
revoke all on function public.bulk_transition_entry_status(uuid, uuid[], text, text) from public, anon, authenticated;
grant execute on function public.transition_entry_status(uuid, uuid, text, text, date, text) to service_role;
grant execute on function public.bulk_transition_entry_status(uuid, uuid[], text, text) to service_role;

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  year integer,
  target_titles integer,
  target_hours integer,
  progress jsonb default '{}'
  , unique(user_id, year)
);

create table if not exists public.settings (
  user_id uuid primary key default auth.uid(),
  theme text default 'dark',
  accent text default '#ffb454',
  rating_system text default '10',
  reduce_transparency boolean default false,
  default_status text default 'watchlist',
  data jsonb default '{}'
);

create table if not exists public.ranking_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  ranking_type text not null,
  title_id uuid references public.titles(id) on delete cascade,
  rank integer not null,
  recorded_at timestamptz default now()
);

create index if not exists ranking_history_user_type_idx
  on public.ranking_history(user_id, ranking_type, recorded_at desc);

alter table public.titles enable row level security;
alter table public.entries enable row level security;
alter table public.seasons enable row level security;
alter table public.episodes enable row level security;
alter table public.lists enable row level security;
alter table public.list_items enable row level security;
alter table public.people enable row level security;
alter table public.status_history enable row level security;
alter table public.watch_sessions enable row level security;
alter table public.goals enable row level security;
alter table public.settings enable row level security;
