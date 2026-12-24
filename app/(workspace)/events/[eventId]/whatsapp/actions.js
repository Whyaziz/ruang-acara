"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { query } from "@/lib/db.mjs";
import { loadEvent } from "@/lib/events";
import { pairGowaSender, resolveGowaSender } from "@/lib/gowa.mjs";
import { defaultRegistrationTemplate, defaultReminderTemplate, httpsLink, mapsLink, registrationTokens, reminderTokens, validWhatsAppTemplate } from "@/lib/whatsapp";

export async function saveWhatsAppSettings(eventId, _, form) {
  const { user } = await loadEvent(eventId);
  const registration = String(form.get("registration") ?? "").replace(/\r\n?/g, "\n").trim();
  const reminder = String(form.get("reminder") ?? "").replace(/\r\n?/g, "\n").trim();
  const infaq = String(form.get("infaq") ?? "").trim();
  const maps = String(form.get("maps") ?? "").trim();
  const infaqUrl = infaq ? httpsLink(infaq) : "";
  const mapsUrl = maps ? mapsLink(maps) : "";
  if ((maps && (!mapsUrl || mapsUrl.length > 512)) || (infaq && !infaqUrl)) {
    return { error: "Periksa tautan infaq HTTPS dan tautan Google Maps." };
  }
  if (registration.length > 2000 || reminder.length > 1024 ||
      !validWhatsAppTemplate(registration, registrationTokens) || !validWhatsAppTemplate(reminder, reminderTokens)) {
    return { error: "Periksa panjang dan variabel pada template pesan." };
  }

  const result = await query(`update events e
    set whatsapp_confirm_registration=$2, whatsapp_registration_template=$3, whatsapp_reminder_template=$4,
        whatsapp_infaq_url=$5, whatsapp_maps_url=$6
    where e.id=$1 and ($7::boolean or (e.status <> 'archived' and exists (
      select 1 from event_admins a where a.event_id=e.id and a.admin_id=$8
    )))`, [eventId, form.get("confirmRegistration") === "on", registration === defaultRegistrationTemplate ? null : registration || null,
    reminder === defaultReminderTemplate ? null : reminder || null,
    infaqUrl, mapsUrl, user.role === "super_admin", user.id]);
  if (!result.rowCount) return { error: "Pengaturan WhatsApp event ini tidak dapat diubah." };

  revalidatePath(`/events/${eventId}/whatsapp`, "layout");
  return { saved: true };
}

export async function chooseWhatsAppSender(eventId, _, form) {
  const { event, user } = await loadEvent(eventId);
  const phone = form.get("sender");
  if (typeof phone !== "string") return { error: "Pilih nomor pengirim." };
  const { numbers } = await resolveGowaSender(event.whatsapp_contact_phone);
  if (!numbers.includes(phone)) return { error: "Nomor tersebut sudah tidak terhubung. Cek status lalu pilih lagi." };

  const result = await query(`update events e set whatsapp_contact_phone=$2
    where e.id=$1 and ($3::boolean or (e.status <> 'archived' and exists (
      select 1 from event_admins a where a.event_id=e.id and a.admin_id=$4
    )))`, [eventId, phone, user.role === "super_admin", user.id]);
  if (!result.rowCount) return { error: "Pengirim untuk event ini tidak dapat diubah." };
  revalidatePath(`/events/${eventId}`, "layout");
}

export async function pairWhatsApp(eventId) {
  const { user, event } = await loadEvent(eventId);
  if (user.role !== "super_admin") notFound();
  return pairGowaSender(event.whatsapp_contact_phone);
}

export async function checkWhatsAppConnection(eventId) {
  const { event } = await loadEvent(eventId);
  const { numbers, config, error } = await resolveGowaSender(event.whatsapp_contact_phone);
  return { numbers, senderPhone: config?.senderPhone, error };
}
