import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EventHeader, FilterBar, GridTable, Pagination, WhatsAppStatus } from "@/components/views";
import { listParticipants, loadEvent } from "@/lib/events";

const whatsappOptions = { sent: "Sudah dikirim", unsent: "Belum dikirim" };

export default async function QrListPage({ params, searchParams }) {
  const { eventId } = await params;
  const { event, user } = await loadEvent(eventId);
  const filters = await searchParams;
  const page = await listParticipants(eventId, filters, "whatsapp");
  const path = `/events/${eventId}/qr`;
  return <>
    <EventHeader event={event} user={user} section="/qr" action={<Button asChild variant="outline"><Link href={`${path}/reminders`}>Pengingat WhatsApp</Link></Button>} />
    <section className="panel">
      <FilterBar path={path} {...page} options={whatsappOptions} placeholder="Cari nama atau email" />
      <GridTable columns={["Peserta", "Status WhatsApp", "Kode QR"]} empty="Belum ada peserta yang cocok." rows={page.rows.map((p) => ({
        key: p.id,
        cells: [<span className="table-link">{p.name}<small>{p.email}</small></span>,
          <WhatsAppStatus sentAt={p.whatsapp_sent_at} />,
          <Button variant="outline" asChild><Link href={`${path}/${p.id}`}>Lihat QR<span className="sr-only"> {p.name}</span></Link></Button>],
      }))} />
      <Pagination path={path} page={page} />
    </section>
  </>;
}
