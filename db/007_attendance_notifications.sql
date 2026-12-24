create function notify_attendance_change() returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if tg_op = 'INSERT' then
    perform pg_notify('ruang_acara_attendance', json_build_object(
      'kind', 'present', 'eventId', new.event_id::text,
      'participantId', new.participant_id::text, 'checkedInAt', new.checked_in_at
    )::text);
  else
    perform pg_notify('ruang_acara_attendance', json_build_object(
      'kind', 'cancelled', 'eventId', old.event_id::text
    )::text);
  end if;
  return null;
end;
$$;

create trigger attendance_notify_change
after insert or delete on attendance
for each row execute function notify_attendance_change();
