-- Trang Phối đồ: set, sản phẩm trong set, ảnh mẫu và ảnh "sau biến đổi". Chạy 1 lần trong SQL Editor.
create table if not exists outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  note text,
  discount_type text not null default 'percent' check (discount_type in ('percent', 'amount')),
  discount_value numeric(14,2) not null default 0 check (discount_value >= 0),
  created_at timestamptz not null default now(),
  check (discount_type <> 'percent' or discount_value <= 100)
);

create table if not exists outfit_images (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  outfit_id uuid not null references outfits(id) on delete cascade,
  url text not null,
  storage_path text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- Giá set luôn tính từ products.sale_price hiện tại nên sửa giá sản phẩm là cập nhật đồng bộ mọi nơi.
create table if not exists outfit_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  outfit_id uuid not null references outfits(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  position int not null default 0,
  after_url text,
  after_storage_path text,
  after_note text,
  created_at timestamptz not null default now(),
  unique (outfit_id, product_id)
);
create index if not exists outfit_items_outfit_idx on outfit_items (outfit_id);
create index if not exists outfit_images_outfit_idx on outfit_images (outfit_id);

alter table outfits enable row level security;
alter table outfit_images enable row level security;
alter table outfit_items enable row level security;
create policy "owner_all" on outfits for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner_all" on outfit_images for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner_all" on outfit_items for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

notify pgrst, 'reload schema';
