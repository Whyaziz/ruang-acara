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
    select p.id,p.name,p.event_id from participants p join eligible_event e on e.id=p.event_id
    where ${participantMatch}
  ), recorded as (
    insert into attendance (event_id,participant_id,checked_in_by)
    select event_id,id,$3 from matched on conflict (event_id,participant_id) do nothing returning participant_id
  )
  select exists (select 1 from eligible_event) as eligible,
         (select name from matched) as name,
         exists (select 1 from recorded) as recorded`, [eventId, value, user.id, user.role === "super_admin"]);
  return rows[0];
}

export function checkIn(eventId, user, token) {
  return recordCheckIn(eventId, user, token, "p.qr_token=$2");
}

export function checkInParticipant(eventId, user, participantId) {
  return recordCheckIn(eventId, user, participantId, "p.id=$2");
}
