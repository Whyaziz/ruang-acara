create table event_logos (
  event_id bigint primary key references events(id) on delete cascade,
  image bytea not null check (octet_length(image) between 1 and 524288)
);
