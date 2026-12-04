create table event_whatsapp_reminders (
  event_id bigint not null references events(id) on delete cascade,
  recipient text not null check (recipient ~ '^[1-9][0-9]{6,14}$'),
  requested_by bigint not null references accounts(id),
  requested_at timestamptz not null default now(),
  status text not null check (status in ('processing', 'accepted', 'rejected', 'unknown')),
  provider_message_id text,
  provider_error_code integer,
  primary key (event_id, recipient)
);

