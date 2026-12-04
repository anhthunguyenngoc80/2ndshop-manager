-- Nhóm sản phẩm để lên lịch đăng bán. Chạy 1 lần trong SQL Editor.
create table if not exists product_groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  note text,
  scheduled_date date,                      -- để trống = chưa lên lịch
  status text not null default 'planned' check (status in ('planned', 'posted', 'cancelled')),
  created_at timestamptz not null default now()
);
create table if not exists product_group_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  group_id uuid not null references product_groups(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  position int not null default 0,
  created_at timestamptz not null default now(),
  unique (group_id, product_id)
);
create index if not exists product_groups_date_idx on product_groups (user_id, scheduled_date);
create index if not exists product_group_items_group_idx on product_group_items (group_id);

alter table product_groups enable row level security;
alter table product_group_items enable row level security;
drop policy if exists "owner_all" on product_groups;
drop policy if exists "owner_all" on product_group_items;
create policy "owner_all" on product_groups for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner_all" on product_group_items for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Chuyển các lịch đăng cũ (mỗi lịch = 1 sản phẩm) thành nhóm 1 sản phẩm. Chỉ chạy khi chưa có nhóm nào.
-- Bảng "schedules" cũ được giữ nguyên (không xóa).
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'schedules')
     and not exists (select 1 from product_groups) then
    insert into product_groups (id, user_id, note, scheduled_date, status, created_at)
      select id, user_id, caption, scheduled_date, status, created_at from schedules;
    insert into product_group_items (user_id, group_id, product_id, position)
      select user_id, id, product_id, 0 from schedules;
  end if;
end $$;

notify pgrst, 'reload schema';
