-- Jalankan sekali di Supabase: SQL Editor > New query > paste > Run.
-- Satu baris per akun. Row Level Security memastikan setiap orang
-- hanya bisa membaca dan mengubah baris miliknya sendiri.

create table if not exists public.keuangan_user (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.keuangan_user enable row level security;

drop policy if exists "baca data sendiri"   on public.keuangan_user;
drop policy if exists "tambah data sendiri" on public.keuangan_user;
drop policy if exists "ubah data sendiri"   on public.keuangan_user;
drop policy if exists "hapus data sendiri"  on public.keuangan_user;

create policy "baca data sendiri"   on public.keuangan_user for select using (auth.uid() = user_id);
create policy "tambah data sendiri" on public.keuangan_user for insert with check (auth.uid() = user_id);
create policy "ubah data sendiri"   on public.keuangan_user for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "hapus data sendiri"  on public.keuangan_user for delete using (auth.uid() = user_id);
