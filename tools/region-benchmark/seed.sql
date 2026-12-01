-- TEMPORARY BENCHMARK PROJECT ONLY. Synthetic data; never run on a project holding real data.
create table if not exists public.bench_items (id bigint generated always as identity primary key, label text not null, payload jsonb not null);
create table if not exists public.bench_writes (id bigint generated always as identity primary key, at timestamptz default now(), note text);
insert into public.bench_items (label, payload)
  select 'synthetic item ' || g, jsonb_build_object('qty', g % 7, 'unit', 'kg', 'note', repeat('x', 40)) from generate_series(1, 1000) g;
alter table public.bench_items enable row level security;
alter table public.bench_writes enable row level security;
create policy bench_read on public.bench_items for select to anon, authenticated using (true);
create policy bench_write on public.bench_writes for insert to authenticated with check (true);
grant select on public.bench_items to anon, authenticated;
grant insert on public.bench_writes to authenticated;
