import Link from "next/link";
import { Badge, EventHeader, GridTable, ListPanel } from "@/components/views";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { query } from "@/lib/db.mjs";
import { listWhatsAppHistory, loadEvent } from "@/lib/events";
import { dateLabel } from "@/lib/format";
import { resolveGowaSender } from "@/lib/gowa.mjs";
import { eventInfaqLink, eventMapsLink } from "@/lib/whatsapp";
import { checkWhatsAppConnection, chooseWhatsAppSender, pairWhatsApp, saveWhatsAppSettings } from "./actions";
import { WhatsAppConnection } from "./connection";
import { WhatsAppSettings } from "./settings";

const labels = {
  processing: "Diproses",
  accepted: "Diterima",
  rejected: "Ditolak",
  unknown: "Hasil belum diketahui",
  unavailable: "Pengirim tidak tersedia",
};
const tones = { processing: "info", accepted: "success", rejected: "danger", unknown: "warning", unavailable: "warning" };

export default async function WhatsAppPage({ params, searchParams }) {
  const { eventId } = await params;
  const { event, user } = await loadEvent(eventId);
  const [history, connection, { rows: [participant] }] = await Promise.all([
    listWhatsAppHistory(eventId, await searchParams),
    resolveGowaSender(event.whatsapp_contact_phone),
    query("select id, name from participants where event_id=$1 order by id limit 1", [eventId]),
  ]);
  const path = `/events/${eventId}/whatsapp`;
  const admin = user.role === "super_admin";
  const editable = admin || event.status !== "archived";
  const senderPhone = connection.config?.senderPhone;
  const settings = {
    name: event.name, location: event.location, starts_at: new Date(event.starts_at).toISOString(),
    whatsapp_contact_phone: senderPhone, whatsapp_confirm_registration: event.whatsapp_confirm_registration,
    whatsapp_registration_template: event.whatsapp_registration_template, whatsapp_reminder_template: event.whatsapp_reminder_template,
    whatsapp_infaq_url: eventInfaqLink(event), whatsapp_maps_url: eventMapsLink(event),
  };

  return <>
    <EventHeader event={event} user={user} section="/whatsapp" />
    <div className="grid min-w-0 gap-4">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <WhatsAppSettings event={settings} action={saveWhatsAppSettings.bind(null, eventId)}
          editable={editable} previewName="Budi Santoso" />
        <div className="grid min-w-0 gap-4">
          <WhatsAppConnection key={JSON.stringify([senderPhone, connection.numbers])}
            initial={{ numbers: connection.numbers, senderPhone, error: connection.error }} canPair={admin}
            checkConnection={checkWhatsAppConnection.bind(null, eventId)}
            chooseSender={editable ? chooseWhatsAppSender.bind(null, eventId) : undefined}
            pair={admin ? pairWhatsApp.bind(null, eventId) : undefined} />
          <Card>
            <CardHeader>
              <CardTitle>Undangan peserta</CardTitle>
              <CardDescription>Pilih penerima untuk mengirim pengingat dan gambar QR presensi.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button asChild><Link href={`${path}/send`}>Pilih penerima</Link></Button>
              {participant && <Button asChild variant="outline">
                <a href={`/events/${eventId}/qr/${participant.id}/card`} target="_blank" rel="noopener noreferrer">Pratinjau kartu QR</a>
              </Button>}
              {!participant && <p className="w-full text-sm text-muted-foreground">Pratinjau kartu tersedia setelah ada peserta.</p>}
            </CardContent>
          </Card>
        </div>
      </div>
      <ListPanel title="Riwayat pengiriman" path={path} page={history} options={labels} placeholder="Cari nomor penerima">
        <GridTable columns={["Jenis pesan", "Penerima", "Waktu (WIB)", "Status"]} empty="Belum ada pengiriman yang cocok."
          rows={history.rows.map((item) => {
            const provider = item.provider === "gowa" ? "GOWA" : item.provider === "meta" ? "Meta" : "";
            const received = item.status === "accepted" && provider ? `Diterima ${provider}` : labels[item.status];
            return { key: item.id, cells: [
              item.kind === "registration" ? "Konfirmasi pendaftaran" : "Pengingat dan undangan",
              `+${item.recipient}`, dateLabel(item.sent_at), <Badge tone={tones[item.status]}>{received}</Badge>,
            ] };
          })} />
      </ListPanel>
      <p className="text-sm text-muted-foreground">Status diterima berarti layanan sudah menerima permintaan pengiriman.</p>
    </div>
  </>;
}

