create function participant_phone_key(phone text)
returns text
language sql
immutable
strict
parallel safe
as $$
  select case
    when digits like '00%' then substr(digits, 3)
    when digits like '0%' then '62' || substr(digits, 2)
    else digits
  end
  from (select regexp_replace(phone, '[^0-9]', '', 'g') as digits) normalized;
$$;

create unique index participants_event_phone_key
  on participants (event_id, participant_phone_key(phone));

alter table participants drop constraint participants_event_id_email_key;
