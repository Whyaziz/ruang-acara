import { query } from "./db.mjs";
import { resolveGowaSender, submitGowaMessage } from "./gowa.mjs";
import { whatsappRegistrationMessage } from "./whatsapp.js";

export async function confirmRegistration(event, participantId, user) {
  const { config } = await resolveGowaSender(event.whatsapp_contact_phone);
  const { rows: [participant] } = await query(`with target as (
    select p.id, p.name, participant_phone_key(p.phone) as recipient
    from participants p join events e on e.id = p.event_id
    where p.id=$1 and e.id=$2 and e.status='active' and e.ends_at > now()
      and e.whatsapp_confirm_registration and e.whatsapp_contact_phone is not distinct from $3::text
      and participant_phone_key(p.phone) ~ '^[1-9][0-9]{6,14}$'
      and ($4::boolean or exists (select 1 from event_admins m where m.event_id=e.id and m.admin_id=$5)
        or ($5::bigint is null and e.public_website_enabled and e.public_registration_enabled and e.type='free' and e.starts_at > now()))
    ), claimed as (
      insert into participant_registration_confirmations (participant_id,recipient,sender_phone,status)
      select id,recipient,$6,case when $6::text is null then 'unavailable' else 'processing' end
      from target on conflict (participant_id) do nothing returning participant_id
    ) select t.name, t.recipient from target t join claimed c on c.participant_id=t.id`,
  [participantId, event.id, event.whatsapp_contact_phone, user?.role === "super_admin", user?.id ?? null,
    config?.senderPhone ?? null]);
  if (!participant || !config) return "unavailable";

  const result = await submitGowaMessage(config, participant.recipient, whatsappRegistrationMessage(event, participant.name));
  await query(`update participant_registration_confirmations
    set status=$2, provider_message_id=$3, updated_at=now() where participant_id=$1 and status='processing'`,
  [participantId, result.status, result.id ?? null]);
  return result.status;
}
