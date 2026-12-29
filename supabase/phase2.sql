create table settings (id int primary key default 1 check (id = 1),
  shipping_fee numeric not null default 0, free_above numeric not null default 0, cod_enabled boolean not null default true);
insert into settings default values;
create table orders (
  id uuid primary key default gen_random_uuid(),
  code text unique not null default 'AN-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),
  name text not null, phone text not null, email text not null, address text not null, pincode text not null, note text,
  items jsonb not null default '[]', shipping numeric not null default 0, total numeric not null default 0,
  status text not null default 'Order Placed' check (status in ('Order Placed','Order Confirmed','Processing','Packed','Shipped','Out for Delivery','Delivered','Cancelled')),
  tracking text, created_at timestamptz not null default now());
alter table settings enable row level security;
alter table orders enable row level security;
grant select on settings to anon, authenticated;
grant update on settings to authenticated;
grant select, update on orders to authenticated;
create policy "read settings" on settings for select using (true);
create policy "admin settings" on settings for update using (is_admin());
create policy "admin orders" on orders for all using (is_admin()) with check (is_admin());

-- Prices and stock are decided here, never by the browser
create function place_order(c jsonb, cart jsonb) returns text language plpgsql security definer set search_path = public as $$
declare i record; p products; s settings; lines jsonb := '[]'; sub numeric := 0; fee numeric; result text;
begin
  select * into s from settings;
  if not s.cod_enabled then raise exception 'Cash on Delivery is not available right now'; end if;
  if coalesce(c->>'phone','') !~ '^[6-9][0-9]{9}$' or coalesce(c->>'pincode','') !~ '^[1-9][0-9]{5}$' then raise exception 'Check your mobile number and PIN code'; end if;
  if length(trim(coalesce(c->>'name',''))) = 0 or length(trim(coalesce(c->>'address',''))) < 10 or coalesce(c->>'email','') not like '%@%' then raise exception 'Fill in your name, email and full address'; end if;
  if (select count(*) from orders where phone = c->>'phone' and status = 'Order Placed') >= 3 then raise exception 'You have orders awaiting confirmation. Please contact us.'; end if;
  if coalesce(jsonb_array_length(cart),0) not between 1 and 20 then raise exception 'Your cart is empty or too large'; end if;
  for i in select (x->>'id')::uuid id, sum((x->>'qty')::int) qty, bool_and((x->>'qty')::int > 0) good from jsonb_array_elements(cart) x group by 1 order by 1 loop
    select * into p from products where id = i.id and visible for update;
    if not found or i.good is not true or i.qty > 10 or p.stock < i.qty then raise exception 'An item is unavailable in that quantity'; end if;
    update products set stock = stock - i.qty where id = p.id;
    sub := sub + p.price * i.qty;
    lines := lines || jsonb_build_object('id',p.id,'name',p.name,'price',p.price,'qty',i.qty);
  end loop;
  fee := case when s.free_above > 0 and sub >= s.free_above then 0 else s.shipping_fee end;
  insert into orders(name,phone,email,address,pincode,note,items,shipping,total)
  values (c->>'name',c->>'phone',c->>'email',c->>'address',c->>'pincode',c->>'note',lines,fee,sub+fee) returning code into result;
  return result;
end $$;

create function track_order(p_code text, p_phone text) returns json language sql security definer set search_path = public as
$$ select json_build_object('status',status,'total',total,'tracking',tracking) from orders where code = upper(trim(p_code)) and phone = trim(p_phone) $$;

create function set_status(p_id uuid, p_status text, p_tracking text) returns void language plpgsql security definer set search_path = public as $$
declare o orders; x jsonb;
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  select * into o from orders where id = p_id for update;
  if o.status = 'Cancelled' then raise exception 'Cancelled orders cannot be reopened'; end if;
  if p_status = 'Cancelled' then
    for x in select * from jsonb_array_elements(o.items) loop
      update products set stock = stock + (x->>'qty')::int where id = (x->>'id')::uuid;
    end loop;
  end if;
  update orders set status = p_status, tracking = p_tracking where id = p_id;
end $$;
