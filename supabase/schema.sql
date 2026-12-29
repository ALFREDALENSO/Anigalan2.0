create table admins (user_id uuid primary key references auth.users on delete cascade);
alter table admins enable row level security;

create function is_admin() returns boolean language sql security definer
set search_path = public as $$ select exists(select 1 from admins where user_id = auth.uid()) $$;

create table products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null check (length(trim(name)) > 0),
  description text not null default '',
  category text not null default '',
  mrp numeric(10,2) not null check (mrp > 0),
  price numeric(10,2) not null check (price > 0 and price <= mrp),
  stock int not null default 0 check (stock >= 0),
  images text[] not null default '{}',
  featured boolean not null default false,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);
alter table products enable row level security;
grant select on products to anon, authenticated;
grant insert, update, delete on products to authenticated;
create policy "read visible" on products for select using (visible or is_admin());
create policy "admin writes" on products for all using (is_admin()) with check (is_admin());

insert into storage.buckets (id, name, public) values ('products','products',true);
create policy "admin uploads" on storage.objects for insert
  with check (bucket_id = 'products' and is_admin());
