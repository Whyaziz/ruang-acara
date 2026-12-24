alter table events add column whatsapp_confirm_registration boolean not null default false;

create table participant_registration_confirmations (
  participant_id bigint primary key references participants(id) on delete cascade,
  recipient text not null check (recipient ~ '^[1-9][0-9]{6,14}$'),
  sender_phone text not null check (sender_phone ~ '^[1-9][0-9]{6,14}$'),
  status text not null check (status in ('processing', 'accepted', 'rejected', 'unknown', 'unavailable')),
  provider_message_id text,
  updated_at timestamptz not null default now()
);
