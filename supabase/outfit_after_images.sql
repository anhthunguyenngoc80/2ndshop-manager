-- Nhiều ảnh "sau biến đổi" cho mỗi sản phẩm trong set. Chạy 1 lần trong SQL Editor (sau outfits.sql).
create table if not exists outfit_item_images (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_id uuid not null references outfit_items(id) on delete cascade,
  url text not null,
  storage_path text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists outfit_item_images_item_idx on outfit_item_images (item_id);

alter table outfit_item_images enable row level security;
drop policy if exists "owner_all" on outfit_item_images;
create policy "owner_all" on outfit_item_images for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Chuyển ảnh sau biến đổi cũ (1 ảnh/sản phẩm) sang bảng mới rồi bỏ 2 cột cũ
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'outfit_items' and column_name = 'after_url') then
    insert into outfit_item_images (user_id, item_id, url, storage_path, position)
      select user_id, id, after_url, coalesce(after_storage_path, ''), 0 from outfit_items where after_url is not null;
    alter table outfit_items drop column after_url, drop column after_storage_path;
  end if;
end $$;

notify pgrst, 'reload schema';
