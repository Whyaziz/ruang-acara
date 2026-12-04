alter table participants
  add column phone_slot smallint not null default 1 check (phone_slot >= 1);

drop index participants_event_phone_key;
create unique index participants_event_phone_key
  on participants (event_id, participant_phone_key(phone), phone_slot);
