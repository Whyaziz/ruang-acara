"use server";

import { revalidatePath } from "next/cache";
import { query } from "@/lib/db.mjs";
import { loadEvent } from "@/lib/events";
import { reminderConfig, reminderRecipients, submitReminder } from "@/lib/whatsapp-reminders";
import { mapsLink, reminderParameters } from "@/lib/whatsapp";

export async function sendEventReminders(eventId, _, form) {
  const { event, user } = await loadEvent(eventId);
  const config = reminderConfig();
  if (!config) return { error: "Sambungkan WhatsApp Cloud API dan template pengingat terlebih dahulu." };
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

  const counts = { accepted: 0, rejected: 0, unknown: 0, skipped: 0 };
  for (let offset = 0; offset < recipients.length; offset += 5) {
    await Promise.all(recipients.slice(offset, offset + 5).map(async ({ recipient, names }) => {
      const claim = await query(
        `insert into event_whatsapp_reminders (event_id, recipient, requested_by, status)
         select e.id, $2, $3, 'processing' from events e
         where e.id=$1 and e.status='active' and e.starts_at > now()
           and exists (select 1 from participants p where p.event_id=e.id and participant_phone_key(p.phone)=$2)
           and ($4::boolean or exists (select 1 from event_admins a where a.event_id=e.id and a.admin_id=$3))
         on conflict (event_id, recipient) do update
           set requested_by=excluded.requested_by, requested_at=excluded.requested_at, status='processing',
               provider_error_code=null
           where event_whatsapp_reminders.status='rejected'
         returning recipient`, [eventId, recipient, user.id, user.role === "super_admin"],
      );
      if (!claim.rowCount) {
        counts.skipped++;
        return;
      }

      const result = await submitReminder(config, recipient, reminderParameters(event, names, locationLink));
      await query(
        `update event_whatsapp_reminders set status=$3, provider_message_id=$4, provider_error_code=$5
         where event_id=$1 and recipient=$2 and status='processing'`,
        [eventId, recipient, result.status, result.id ?? null, result.code ?? null],
      );
      counts[result.status]++;
    }));
  }
  revalidatePath(`/events/${eventId}/qr/reminders`);
  return { counts };
}

