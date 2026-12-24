create table event_infaq (
  event_id bigint primary key references events(id) on delete cascade,
  poster bytea not null,
  qris bytea not null,
  bank text not null,
  account_number text not null,
  account_name text not null
);
create table infaq_proofs (
  id uuid primary key default gen_random_uuid(),
  event_id bigint not null references event_infaq(event_id) on delete restrict,
  donor text not null,
  amount bigint not null check (amount > 0),
  image bytea not null check (octet_length(image) <= 2097152),
  digest text not null,
  created_at timestamptz not null default now(),
  unique(event_id,digest)
);
create index proofs_event_time on infaq_proofs(event_id,created_at desc,id desc);
