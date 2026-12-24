alter table events add column created_by bigint references accounts(id) on delete set null;
create index events_created_by_idx on events (created_by) where created_by is not null;
