create table if not exists public.ranking_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  ranking_type text not null,
  title_id uuid references public.titles(id) on delete cascade,
  rank integer not null,
  recorded_at timestamptz not null default now()
);

create index if not exists ranking_history_user_type_idx
  on public.ranking_history(user_id, ranking_type, recorded_at desc);

alter table public.ranking_history enable row level security;

drop policy if exists "ranking_history_owner_all" on public.ranking_history;
create policy "ranking_history_owner_all" on public.ranking_history
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant all privileges on public.ranking_history to authenticated;
