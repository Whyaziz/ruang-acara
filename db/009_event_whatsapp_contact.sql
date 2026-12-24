alter table events add column whatsapp_contact_phone text
  check (whatsapp_contact_phone ~ '^[1-9][0-9]{6,14}$');

alter table event_whatsapp_reminders
  add column provider text not null default 'meta' check (provider in ('meta', 'gowa')),
  add column sender_phone text check (sender_phone ~ '^[1-9][0-9]{6,14}$');
