import { query, withTransaction } from "./db.mjs";
import { isId } from "./format.js";

const registrationScope = "type='free' and status='active' and public_registration_enabled and starts_at > now()";
const websiteScope = "public_website_enabled and status in ('active', 'completed')";
const validSlug = (value) => typeof value === "string" && value.length <= 101 &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*(?:--[1-9][0-9]*)?$/.test(value);

export async function publicEvent(slug) {
  if (!validSlug(slug)) return null;
  const { rows: [event] } = await query(`select id, public_slug, name, location, description, starts_at, ends_at,
    (select json_build_object('bank',bank,'number',account_number,'name',account_name)
      from event_infaq where event_id=events.id) as infaq,
    (${registrationScope}) as registration_open, exists (
      select 1 from event_logos l where l.event_id=events.id
    ) as has_logo from events where public_slug=$1 and ${websiteScope}`, [slug]);
  return event ?? null;
}

export async function legacyPublicEventSlug(eventId) {
  if (!isId(eventId)) return null;
  const { rows: [event] } = await query(
    `select public_slug from events where id=$1 and ${websiteScope}`, [eventId]);
  return event?.public_slug ?? null;
}

export async function addPublicRegistration(eventId, data) {
  if (!isId(eventId)) return { error: "Pendaftaran untuk event ini sudah ditutup." };
  return withTransaction(async (client) => {
    // Serialize with event edits and admin participant writes, including shared legacy numbers.
    const { rows: [event] } = await client.query(
      `select * from events where id=$1 and ${websiteScope} and ${registrationScope} for update`, [eventId]);
    if (!event) return { error: "Pendaftaran untuk event ini sudah ditutup." };

    const duplicate = await client.query(
      "select 1 from participants where event_id=$1 and participant_phone_key(phone)=$2 limit 1", [eventId, data.phone]);
    if (duplicate.rowCount) return { error: "Nomor WhatsApp ini sudah digunakan untuk mendaftar di event ini." };

    const allowed = await client.query(`insert into public_registration_limits (event_id, attempts, reset_at)
      values ($1, 1, now() + interval '1 minute')
      on conflict (event_id) do update set
        attempts=case when public_registration_limits.reset_at <= now() then 1 else public_registration_limits.attempts + 1 end,
        reset_at=case when public_registration_limits.reset_at <= now() then excluded.reset_at else public_registration_limits.reset_at end
      where public_registration_limits.reset_at <= now() or public_registration_limits.attempts < 40
      returning event_id`, [eventId]);
    if (!allowed.rowCount) return { error: "Pendaftaran sedang ramai. Silakan coba lagi dalam satu menit." };

    const { rows: [participant] } = await client.query(`insert into participants (event_id, name, email, phone, address, referral)
      values ($1,$2,$3,$4,$5,$6) on conflict do nothing returning id`,
    [eventId, data.name, data.email, data.phone, data.address, data.referral]);
    return participant ? { event, participantId: participant.id }
      : { error: "Nomor WhatsApp ini sudah digunakan untuk mendaftar di event ini." };
  });
}

