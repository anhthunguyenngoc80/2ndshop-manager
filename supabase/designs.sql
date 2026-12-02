-- Bản vẽ thiết kế (ảnh PNG/JPG/WebP/GIF hoặc PDF, tối đa 20MB). Chạy 1 lần trong SQL Editor.
-- Bucket "designs" là PRIVATE: chỉ admin xem được qua đường dẫn có chữ ký tạm thời.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('designs', 'designs', false, 20971520, array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'])
on conflict (id) do nothing;

create table if not exists designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  note text,
  storage_path text not null,
  file_type text not null check (file_type in ('image', 'pdf')),
  file_name text not null,
  size_bytes bigint not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists designs_user_idx on designs (user_id, created_at desc);

alter table designs enable row level security;
drop policy if exists "owner_all" on designs;
create policy "owner_all" on designs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "designs_owner_all" on storage.objects;
create policy "designs_owner_all" on storage.objects for all to authenticated
  using (bucket_id = 'designs' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'designs' and (storage.foldername(name))[1] = auth.uid()::text);

notify pgrst, 'reload schema';
