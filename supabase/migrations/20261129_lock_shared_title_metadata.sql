alter table public.titles enable row level security;
drop policy if exists "titles_allow_anon_insert" on public.titles;
drop policy if exists "titles_allow_anon_update" on public.titles;
drop policy if exists "titles_allow_anon_delete" on public.titles;
drop policy if exists "titles_allow_authenticated_insert" on public.titles;
drop policy if exists "titles_allow_authenticated_update" on public.titles;
drop policy if exists "titles_allow_authenticated_delete" on public.titles;
revoke insert, update, delete on public.titles from anon, authenticated;
