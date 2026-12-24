import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EventHeader, GridTable, ListPanel, WhatsAppStatus } from "@/components/views";
import { listParticipants, loadEvent } from "@/lib/events";

const whatsappOptions = { sent: "Sudah dikirim", unsent: "Belum dikirim" };

export default async function QrListPage({ params, searchParams }) {
  const { eventId } = await params;
  const { event, user } = await loadEvent(eventId);
  const filters = await searchParams;
  const page = await listParticipants(eventId, filters, "whatsapp");
  const path = `/events/${eventId}/qr`;
  return <>
    <EventHeader event={event} user={user} section="/qr" />
    <ListPanel title="QR Peserta" path={path} page={page} options={whatsappOptions} statusLabel="Status WhatsApp"
      placeholder="Cari nama atau email" action={<Button asChild variant="outline"><Link href={`/events/${eventId}/whatsapp/send`}>Pengingat WhatsApp</Link></Button>}>
      <GridTable alignActions columns={["Peserta", "Status WhatsApp", "Kode QR"]} empty="Belum ada peserta yang cocok." rows={page.rows.map((p) => ({
        key: p.id,
        cells: [<span className="table-link">{p.name}<small>{p.email}</small></span>,
          <WhatsAppStatus sentAt={p.whatsapp_sent_at} />,
          <Button variant="outline" size="sm" asChild><Link href={`${path}/${p.id}`} prefetch={false}>Lihat QR<span className="sr-only"> {p.name}</span></Link></Button>],
      }))} />
    </ListPanel>
  </>;
}
