alter table orders add column method text not null default 'COD', add column paid boolean not null default false,
  add column rzp_order_id text unique, add column notified boolean not null default false;
