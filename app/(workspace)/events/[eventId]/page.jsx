import Link from "next/link";
import { deleteEvent } from "@/app/actions";
import { ConfirmDelete } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { Badge, EventHeader, Metric } from "@/components/views";
import { eventCounts, loadEvent } from "@/lib/events";
import { dateLabel, eventTypes } from "@/lib/format";

export default async function EventPage({ params }) {
  const { eventId } = await params;
  const { event, user } = await loadEvent(eventId);
  const counts = await eventCounts(eventId);
  const canEdit = user.role === "super_admin" || event.status !== "archived";
  return <>
    <EventHeader event={event} user={user} section="" action={canEdit && <Button variant="outline" asChild><Link href={`/events/${eventId}/edit`}>Edit event</Link></Button>} />
    <section className="metrics two" aria-label="Ringkasan peserta">
      <Metric label="Peserta terdaftar" value={counts.participants} />
      <Metric label="Peserta hadir" value={counts.attendance} />
    </section>
    <section className="panel panel-form">
      <div className="detail-title"><h2>Detail event</h2><Badge status={event.status} /></div>
      <dl className="details">
        <div><dt>Mulai</dt><dd>{dateLabel(event.starts_at)}</dd></div>
        <div><dt>Selesai</dt><dd>{dateLabel(event.ends_at)}</dd></div>
        <div><dt>Lokasi</dt><dd>{event.location}</dd></div>
        <div><dt>Tipe</dt><dd>{eventTypes[event.type]}</dd></div>
      </dl>
      {event.description && <p className="description">{event.description}</p>}
      {user.role === "super_admin" && counts.participants === "0" && <ConfirmDelete action={deleteEvent.bind(null, eventId)}
        label="Hapus event" confirmation={`Saya ingin menghapus ${event.name} secara permanen.`} />}
    </section>
  </>;
}
