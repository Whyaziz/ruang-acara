import { Heading } from "@/components/views";
import { StatusNotice } from "@/components/ui/status-notice";
import { loadEvent } from "@/lib/events";
import { reminderConfig, reminderRecipients } from "@/lib/whatsapp-reminders";
import { sendEventReminders } from "./actions";
import { ReminderForm } from "./reminder-form";

export default async function ReminderPage({ params }) {
  const { eventId } = await params;
  const { event } = await loadEvent(eventId);
  const recipients = await reminderRecipients(eventId);
  const configured = Boolean(reminderConfig());
  const active = event.status === "active" && new Date(event.starts_at).getTime() > Date.now();
  const defaultMaps = event.name === "Ngopi Sukses: Billionaire Mindset in This Economy"
    ? "https://maps.app.goo.gl/LTjdq1j8G2TG1bvy8"
    : "";

  return <>
    <Heading title="Pengingat WhatsApp" parent={{ href: `/events/${eventId}/qr`, label: "daftar QR peserta" }} />
    <section className="panel grid gap-4">
      <p>{event.name} · {recipients.length} nomor terdaftar</p>
      <p>Pesan memuat waktu dan lokasi acara, permintaan hadir 15 menit lebih awal, serta pengingat QR presensi.</p>
      <p>Klik Buka WhatsApp di baris penerima, lalu tekan Kirim di chat. Status di halaman ini mencatat pengiriman lewat API.</p>
      {!active && <StatusNotice tone="info">Pengingat tersedia untuk acara aktif yang belum dimulai.</StatusNotice>}
      <ReminderForm action={sendEventReminders.bind(null, eventId)} recipients={recipients}
        active={active} automatic={configured && active} defaultMaps={defaultMaps}
        event={{ name: event.name, starts_at: new Date(event.starts_at).toISOString(), location: event.location }} />
    </section>
  </>;
}

