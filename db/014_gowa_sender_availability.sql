alter table participant_registration_confirmations
  alter column sender_phone drop not null,
  add constraint registration_confirmation_sender_required
    check (sender_phone is not null or status = 'unavailable');
