import { query } from "./db.mjs";

export const validQr = (token) =>
  typeof token === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token);

async function recordCheckIn(eventId, user, value, participantMatch) {
  const { rows } = await query(`with eligible_event as (
    select e.id from events e
    where e.id=$1 and e.status='active' and ($4::boolean or exists (
      select 1 from event_admins m where m.event_id=e.id and m.admin_id=$3
    )) for share
  ), matched as (
    select p.id,p.name,p.phone,p.email,p.address,p.referral,p.event_id
    from participants p join eligible_event e on e.id=p.event_id
    where ${participantMatch}
  ), recorded as (
    insert into attendance (event_id,participant_id,checked_in_by)
    select event_id,id,$3 from matched on conflict (event_id,participant_id) do nothing returning checked_in_at
  )
  select exists (select 1 from eligible_event) as eligible,
         (select name from matched) as name,
         exists (select 1 from recorded) as recorded,
         (select jsonb_build_object(
           'name', m.name, 'phone', m.phone, 'email', m.email, 'address', m.address,
           'referral', m.referral, 'checkedInAt', r.checked_in_at
         ) from matched m cross join recorded r) as participant`, [eventId, value, user.id, user.role === "super_admin"]);
  return rows[0];
}

export function checkIn(eventId, user, token) {
  return recordCheckIn(eventId, user, token, "p.qr_token=$2");
}

export function checkInParticipant(eventId, user, participantId) {
  return recordCheckIn(eventId, user, participantId, "p.id=$2");
}

export async function cancelCheckIn(eventId, user, participantId, checkedInAt) {
  const result = await query(`with eligible_event as (
    select e.id from events e where e.id=$1 and e.status <> 'archived'
      and ($4::boolean or exists (
        select 1 from event_admins m where m.event_id=e.id and m.admin_id=$3
      )) for share
  )
  delete from attendance a using eligible_event e
  where a.event_id=e.id and a.participant_id=$2 and a.checked_in_at::text=$5`,
  [eventId, participantId, user.id, user.role === "super_admin", checkedInAt]);
  return result.rowCount > 0;
}
