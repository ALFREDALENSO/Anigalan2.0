alter table orders add column user_id uuid default auth.uid() references auth.users on delete set null;
create policy "own orders" on orders for select using (user_id = auth.uid());

create table reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  rating int not null check (rating between 1 and 5),
  body text not null default '' check (length(body) <= 1000),
  created_at timestamptz not null default now(),
  unique (product_id, user_id));
alter table reviews enable row level security;
grant select on reviews to anon, authenticated;
grant insert, delete on reviews to authenticated;
create policy "read reviews" on reviews for select using (true);
create policy "verified buyers" on reviews for insert with check (user_id = auth.uid() and exists (
  select 1 from orders o where o.user_id = auth.uid() and o.status = 'Delivered'
  and o.items @> jsonb_build_array(jsonb_build_object('id', reviews.product_id))));
create policy "remove review" on reviews for delete using (user_id = auth.uid() or is_admin());
