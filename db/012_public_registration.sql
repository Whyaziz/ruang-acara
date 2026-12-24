alter table events add column public_registration_enabled boolean not null default false;

create table public_registration_limits (
  event_id bigint primary key references events(id) on delete cascade,
  attempts smallint not null,
  reset_at timestamptz not null
);
