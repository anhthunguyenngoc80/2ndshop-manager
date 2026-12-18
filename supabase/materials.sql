-- Danh sách vật liệu (giá nhập) – tự cộng vào chi phí vốn ở trang Thống kê. Chạy 1 lần trong SQL Editor.
create table if not exists materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  quantity numeric(12,2) not null default 1 check (quantity > 0),
  unit text,
  unit_price numeric(14,0) not null default 0 check (unit_price >= 0),
  purchased_on date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists materials_user_date_idx on materials (user_id, purchased_on desc);

alter table materials enable row level security;
drop policy if exists "owner_all" on materials;
create policy "owner_all" on materials for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

notify pgrst, 'reload schema';
