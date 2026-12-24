"use server";

import { revalidatePath } from "next/cache";
import { renderInvitationImage } from "@/lib/attendance-card-image";
import { query } from "@/lib/db.mjs";
import { loadEvent } from "@/lib/events";
import { reminderChannel, reminderRecipients, submitReminder } from "@/lib/whatsapp-reminders";
import { mapsLink } from "@/lib/whatsapp";

export async function sendEventReminders(eventId, _, form) {
  const { event, user } = await loadEvent(eventId);
  if (event.status !== "active" || new Date(event.starts_at).getTime() <= Date.now()) {
    return { error: "Pengingat tersedia untuk acara aktif yang belum dimulai." };
  }

  const locationLink = mapsLink(form.get("maps"));
  if (!locationLink) return { error: "Masukkan tautan Google Maps yang valid." };
  if (form.get("consent") !== "on") return { error: "Konfirmasikan bahwa penerima sudah menyetujui pengingat melalui WhatsApp." };

  const selected = new Set(form.getAll("recipient"));
  const recipients = (await reminderRecipients(eventId)).filter(({ recipient, status, valid }) =>
    valid && (status === "pending" || status === "rejected") && selected.has(recipient),
  );
  if (!recipients.length) return { error: "Pilih minimal satu nomor yang tersedia." };
  const { config, error } = await reminderChannel(event);
  if (!config) return { error };

  const counts = { accepted: 0, rejected: 0, unknown: 0, skipped: 0 };
  const batchSize = config.provider === "gowa" ? 2 : 5;
  for (let offset = 0; offset < recipients.length; offset += batchSize) {
    await Promise.all(recipients.slice(offset, offset + batchSize).map(async ({ recipient, names }) => {
      const claim = await query(
        `insert into event_whatsapp_reminders (event_id, recipient, requested_by, status, provider, sender_phone)
         select e.id, $2, $3, 'processing', $6, $5 from events e
         where e.id=$1 and e.status='active' and e.starts_at > now()
           and e.whatsapp_contact_phone is not distinct from $7::text
           and exists (select 1 from participants p where p.event_id=e.id and participant_phone_key(p.phone)=$2)
           and ($4::boolean or exists (select 1 from event_admins a where a.event_id=e.id and a.admin_id=$3))
         on conflict (event_id, recipient) do update
           set requested_by=excluded.requested_by, requested_at=excluded.requested_at, status='processing',
               provider=excluded.provider, sender_phone=excluded.sender_phone, provider_error_code=null
           where event_whatsapp_reminders.status='rejected'
         returning recipient`, [eventId, recipient, user.id, user.role === "super_admin", config.senderPhone ?? null, config.provider, event.whatsapp_contact_phone],
      );
      if (!claim.rowCount) {
        counts.skipped++;
        return;
      }

      let image;
      let recipientNames = names;
      if (config.provider === "gowa") {
        try {
          const { rows } = await query(`select p.id, p.name, p.qr_token from participants p join events e on e.id=p.event_id
            where e.id=$1 and participant_phone_key(p.phone)=$2 and e.status='active' and e.starts_at > now()
              and e.whatsapp_contact_phone is not distinct from $3::text and ($4::boolean or exists (
                select 1 from event_admins m where m.event_id=e.id and m.admin_id=$5)) order by p.id`,
          [eventId, recipient, event.whatsapp_contact_phone, user.role === "super_admin", user.id]);
          if (rows.length) {
            image = await renderInvitationImage(event, rows);
            recipientNames = rows.map(({ name }) => name);
          }
        } catch (error) {
          console.error("Gagal menyiapkan gambar undangan WhatsApp", error);
        }
      }
      const result = config.provider === "gowa" && !image ? { status: "rejected" }
        : await submitReminder(config, recipient,
          { ...event, whatsapp_contact_phone: config.senderPhone ?? event.whatsapp_contact_phone },
          recipientNames, locationLink, image);
      await query(
        `update event_whatsapp_reminders set status=$3, provider_message_id=$4, provider_error_code=$5
         where event_id=$1 and recipient=$2 and status='processing'`,
        [eventId, recipient, result.status, result.id ?? null, result.code ?? null],
      );
      counts[result.status]++;
    }));
  }
  revalidatePath(`/events/${eventId}/whatsapp`);
  revalidatePath(`/events/${eventId}/whatsapp/send`);
  return { counts, provider: config.provider };
}

