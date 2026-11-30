-- Thương hiệu (brand) và tag cho sản phẩm. Chạy 1 lần trong SQL Editor.
alter table products add column if not exists brand text;

create table if not exists tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);
create unique index if not exists tags_user_name_idx on tags (user_id, lower(name));

create table if not exists product_tags (
  product_id uuid not null references products(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  primary key (product_id, tag_id)
);
create index if not exists product_tags_tag_idx on product_tags (tag_id);

alter table tags enable row level security;
alter table product_tags enable row level security;
create policy "owner_all" on tags for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner_all" on product_tags for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

notify pgrst, 'reload schema';
