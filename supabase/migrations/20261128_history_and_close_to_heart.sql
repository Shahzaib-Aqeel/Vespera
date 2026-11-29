alter table public.entries
  add column if not exists status_before_archive text,
  add column if not exists status_reason text,
  add column if not exists close_to_heart boolean not null default false,
  add column if not exists close_to_heart_reason text,
  add column if not exists close_to_heart_added_at timestamptz;

alter table public.status_history
  add column if not exists previous_status text,
  add column if not exists new_status text,
  add column if not exists reason text;

with ordered_history as (
  select
    id,
    lag(case when status = 'watched' then 'completed' else status end)
      over (partition by entry_id order by changed_at nulls first, id) as previous_status
  from public.status_history
)
update public.status_history history
set
  previous_status = coalesce(history.previous_status, ordered_history.previous_status),
  new_status = coalesce(history.new_status, case when history.status = 'watched' then 'completed' else history.status end)
from ordered_history
where history.id = ordered_history.id
  and (history.new_status is null or history.previous_status is null);

alter table public.status_history alter column new_status set not null;

update public.entries
set status = 'completed'
where status = 'watched';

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

alter table public.watch_sessions enable row level security;
drop policy if exists "watch_sessions_owner_all" on public.watch_sessions;
drop policy if exists "watch_sessions_owner_select" on public.watch_sessions;
create policy "watch_sessions_owner_select" on public.watch_sessions
  for select to authenticated using (auth.uid() = user_id);
revoke all privileges on public.watch_sessions from authenticated;
grant select on public.watch_sessions to authenticated;
grant all privileges on public.watch_sessions to service_role;

drop policy if exists "status_history_owner_all" on public.status_history;
drop policy if exists "status_history_owner_select" on public.status_history;
create policy "status_history_owner_select" on public.status_history
  for select to authenticated using (
    exists (select 1 from public.entries e where e.id = entry_id and e.user_id = auth.uid())
  );
revoke all privileges on public.status_history from authenticated;
grant select on public.status_history to authenticated;

revoke insert, update, delete on public.entries from authenticated;

update public.status_history
set new_status = case when status = 'watched' then 'completed' else status end
where new_status is null;

insert into public.status_history(entry_id, status, previous_status, new_status, changed_at)
select e.id, e.status, null, e.status, coalesce(e.added_at, now())
from public.entries e
where not exists (
  select 1 from public.status_history h where h.entry_id = e.id
);

with completion_events as (
  select
    e.user_id,
    e.id as entry_id,
    e.started_at,
    e.added_at,
    e.finished_at,
    e.watched_date_precision,
    h.id as history_id,
    h.changed_at,
    row_number() over (partition by e.id order by h.changed_at nulls first, h.id) as completion_number,
    count(*) over (partition by e.id) as completion_count
  from public.entries e
  join public.status_history h on h.entry_id = e.id
  where coalesce(h.new_status, case when h.status = 'watched' then 'completed' else h.status end) = 'completed'
)
insert into public.watch_sessions(
  user_id, entry_id, session_type, started_at, completed_at, watched_on, watched_date_precision
)
select
  event.user_id,
  event.entry_id,
  case when event.completion_number = 1 then 'initial' else 'rewatch' end,
  coalesce(
    case when event.completion_number = 1 then event.started_at::timestamptz end,
    event.changed_at,
    event.added_at,
    now()
  ),
  coalesce(event.changed_at, event.added_at, now()),
  case when event.completion_number = event.completion_count then event.finished_at else null end,
  case
    when event.completion_number = event.completion_count
      and event.watched_date_precision in ('exact', 'month', 'year', 'unknown')
      then event.watched_date_precision
    else 'unknown'
  end
from completion_events event
where not exists (
  select 1
  from public.watch_sessions session
  where session.entry_id = event.entry_id
    and session.completed_at = coalesce(event.changed_at, event.added_at, now())
);

insert into public.watch_sessions(user_id, entry_id, session_type, started_at)
select
  e.user_id,
  e.id,
  case when e.status = 'rewatching' or exists (
    select 1 from public.watch_sessions completed
    where completed.entry_id = e.id and completed.completed_at is not null
  ) then 'rewatch' else 'initial' end,
  coalesce(e.started_at::timestamptz, e.added_at, now())
from public.entries e
where e.status in ('watching', 'rewatching')
  and not exists (
    select 1 from public.watch_sessions active
    where active.entry_id = e.id and active.completed_at is null
  );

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
      active_session_type := 'rewatch';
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
