import Link from "next/link";
import { markParticipantPresent } from "@/app/actions";
import { ActionForm } from "@/components/forms";
import { AddLink, Badge, EventHeader, FilterBar, GridTable, Pagination, WhatsAppStatus } from "@/components/views";
import { listParticipants, loadEvent } from "@/lib/events";

const attendanceOptions = { present: "Hadir", absent: "Belum hadir" };

export default async function ParticipantsPage({ params, searchParams }) {
  const { eventId } = await params;
  const { event, user } = await loadEvent(eventId);
  const filters = await searchParams;
  const page = await listParticipants(eventId, filters);
  const path = `/events/${eventId}/participants`;
  const editable = event.status !== "archived";
  return <>
    <EventHeader event={event} user={user} section="/participants"
      action={editable && <AddLink href={`${path}/new`}>Tambah peserta</AddLink>} />
    <section className="panel">
      <FilterBar path={path} options={attendanceOptions} {...page} placeholder="Cari nama, email, atau referal" />
      <GridTable columns={["Peserta", "WhatsApp", "Nama Referal", "Status WhatsApp", "Kehadiran", "Aksi"]} empty="Belum ada peserta yang cocok." rows={page.rows.map((p) => ({
        key: p.id,
        cells: [<span className="table-link">{p.name}<small>{p.email}</small></span>, p.phone, p.referral.trim() || "—",
          <WhatsAppStatus sentAt={p.whatsapp_sent_at} />,
          <Badge tone={p.checked_in_at ? "success" : "warning"}>{p.checked_in_at ? "Hadir" : "Belum hadir"}</Badge>,
          <div className="table-actions flex-wrap items-center">
            {event.status === "active" && !p.checked_in_at && (
              <ActionForm action={markParticipantPresent.bind(null, eventId, p.id)}
                variant="success" label={<>Tandai sebagai hadir<span className="sr-only"> {p.name}</span></>} />
            )}
            {editable && <Link href={`${path}/${p.id}/edit`}>Edit<span className="sr-only"> {p.name}</span></Link>}
            <Link href={`/events/${eventId}/qr/${p.id}`}>Lihat QR<span className="sr-only"> {p.name}</span></Link>
          </div>],
      }))} />
      <Pagination path={path} page={page} />
    </section>
  </>;
}
