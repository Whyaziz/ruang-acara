create table participant_whatsapp_sends (
  participant_id bigint not null references participants(id) on delete cascade,
  recipient text not null check (recipient ~ '^[1-9][0-9]{6,14}$'),
  marked_by bigint not null references accounts(id) on delete restrict,
  marked_at timestamptz not null default now(),
  primary key (participant_id, recipient)
);

create index participant_whatsapp_sends_marked_by_idx on participant_whatsapp_sends (marked_by);
