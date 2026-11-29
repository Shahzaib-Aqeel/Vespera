-- Authenticated Reel Glass policies.
-- Titles are shared metadata; private relationships remain in entries.

grant usage on schema public to anon, authenticated, service_role;
grant select on public.titles, public.seasons, public.episodes to anon, authenticated;
revoke insert, update, delete on public.titles from anon, authenticated;
grant select on public.entries to authenticated;
grant all privileges on public.lists, public.list_items, public.people,
  public.goals, public.settings to authenticated;
grant select on public.status_history, public.watch_sessions to authenticated;
revoke insert, update, delete on public.entries from authenticated;
revoke insert, update, delete on public.status_history, public.watch_sessions from authenticated;
grant all privileges on all sequences in schema public to authenticated, service_role;

drop policy if exists "titles_allow_anon_read" on public.titles;
drop policy if exists "titles_allow_anon_insert" on public.titles;
drop policy if exists "titles_allow_anon_update" on public.titles;
drop policy if exists "titles_allow_anon_delete" on public.titles;
drop policy if exists "titles_allow_read" on public.titles;
drop policy if exists "titles_allow_authenticated_insert" on public.titles;
drop policy if exists "titles_allow_authenticated_update" on public.titles;
drop policy if exists "titles_allow_authenticated_delete" on public.titles;
drop policy if exists "entries_allow_anon_read" on public.entries;
drop policy if exists "entries_allow_anon_insert" on public.entries;
drop policy if exists "entries_allow_anon_update" on public.entries;
drop policy if exists "entries_allow_anon_delete" on public.entries;
drop policy if exists "entries_owner_select" on public.entries;
drop policy if exists "entries_owner_insert" on public.entries;
drop policy if exists "entries_owner_update" on public.entries;
drop policy if exists "entries_owner_delete" on public.entries;
drop policy if exists "seasons_allow_read" on public.seasons;
drop policy if exists "episodes_allow_read" on public.episodes;
drop policy if exists "lists_allow_all" on public.lists;
drop policy if exists "lists_owner_select" on public.lists;
drop policy if exists "lists_owner_insert" on public.lists;
drop policy if exists "lists_owner_update" on public.lists;
drop policy if exists "lists_owner_delete" on public.lists;
drop policy if exists "list_items_allow_all" on public.list_items;
drop policy if exists "people_allow_all" on public.people;
drop policy if exists "status_history_allow_all" on public.status_history;
drop policy if exists "status_history_owner_all" on public.status_history;
drop policy if exists "status_history_owner_select" on public.status_history;
drop policy if exists "watch_sessions_owner_all" on public.watch_sessions;
drop policy if exists "watch_sessions_owner_select" on public.watch_sessions;
drop policy if exists "goals_allow_all" on public.goals;
drop policy if exists "settings_allow_all" on public.settings;
drop policy if exists "ranking_history_owner_all" on public.ranking_history;

create policy "titles_allow_read" on public.titles
  for select to anon, authenticated using (true);

create policy "entries_owner_select" on public.entries
  for select to authenticated using (auth.uid() = user_id);
create policy "entries_owner_insert" on public.entries
  for insert to authenticated with check (auth.uid() = user_id);
create policy "entries_owner_update" on public.entries
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "entries_owner_delete" on public.entries
  for delete to authenticated using (auth.uid() = user_id);

create policy "seasons_allow_read" on public.seasons
  for select to anon, authenticated using (true);
create policy "episodes_allow_read" on public.episodes
  for select to anon, authenticated using (true);

create policy "lists_owner_select" on public.lists
  for select to authenticated using (auth.uid() = user_id);
create policy "lists_owner_insert" on public.lists
  for insert to authenticated with check (auth.uid() = user_id);
create policy "lists_owner_update" on public.lists
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "lists_owner_delete" on public.lists
  for delete to authenticated using (auth.uid() = user_id);

create policy "list_items_allow_all" on public.list_items
  for all to authenticated using (
    exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid())
  );

create policy "people_owner_all" on public.people
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "status_history_owner_select" on public.status_history
  for select to authenticated using (
    exists (select 1 from public.entries e where e.id = entry_id and e.user_id = auth.uid())
  );
alter table public.watch_sessions enable row level security;
create policy "watch_sessions_owner_select" on public.watch_sessions
  for select to authenticated using (auth.uid() = user_id);
create policy "goals_owner_all" on public.goals
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "settings_owner_all" on public.settings
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.ranking_history enable row level security;
create policy "ranking_history_owner_all" on public.ranking_history
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant all privileges on public.ranking_history to authenticated;
