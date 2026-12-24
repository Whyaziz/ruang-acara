import Link from "next/link";
import { Badge, EventHeader } from "@/components/views";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusNotice } from "@/components/ui/status-notice";
import { loadEvent } from "@/lib/events";
import { reminderChannel, reminderRecipients } from "@/lib/whatsapp-reminders";
import { eventMapsLink } from "@/lib/whatsapp";
import { sendEventReminders } from "../../qr/reminders/actions";
import { ReminderForm } from "../../qr/reminders/reminder-form";

export default async function SendWhatsAppPage({ params }) {
  const { eventId } = await params;
  const { event, user } = await loadEvent(eventId);
  const active = event.status === "active" && new Date(event.starts_at).getTime() > Date.now();
  const [recipients, channel] = await Promise.all([reminderRecipients(eventId), active ? reminderChannel(event) : {}]);
  const sender = channel.config?.senderPhone;

  return <>
    <EventHeader event={event} user={user} section="/whatsapp"
      action={<Button variant="outline" asChild><Link href={`/events/${eventId}/whatsapp`}>Pengaturan WhatsApp</Link></Button>} />
    <Card>
      <CardHeader>
        <CardTitle>Kirim pengingat dan undangan</CardTitle>
        <CardDescription>{recipients.length} nomor terdaftar</CardDescription>
        {sender && <div><Badge tone="success">GOWA terhubung · +{sender}</Badge></div>}
      </CardHeader>
      <CardContent className="grid gap-4">
        {!active && <StatusNotice tone="info">Pengingat tersedia untuk acara aktif yang belum dimulai.</StatusNotice>}
        {active && channel.error && <StatusNotice tone="warning">{channel.error}</StatusNotice>}
        {active && <p className="text-sm text-muted-foreground">
          Pilih penerima untuk pengiriman lewat GOWA, atau klik Buka WhatsApp untuk mengirim draf secara manual.
        </p>}
        <ReminderForm action={sendEventReminders.bind(null, eventId)} recipients={recipients}
          active={active} automatic={Boolean(channel.config)} includesInvitation={Boolean(sender)} defaultMaps={eventMapsLink(event)}
          event={{ name: event.name, starts_at: new Date(event.starts_at).toISOString(), location: event.location,
            whatsapp_contact_phone: sender ?? (process.env.GOWA_URL ? null : event.whatsapp_contact_phone), whatsapp_reminder_template: event.whatsapp_reminder_template }} />
      </CardContent>
    </Card>
  </>;
}

