import { Scanner } from "@/components/scanner";
import { StatusNotice } from "@/components/ui/status-notice";
import { EventHeader, FilterBar, GridTable, Pagination } from "@/components/views";
import { listAttendance, loadEvent } from "@/lib/events";
import { dateLabel } from "@/lib/format";

export default async function AttendancePage({ params, searchParams }) {
  const { eventId } = await params;
  const { event, user } = await loadEvent(eventId);
  const filters = await searchParams;
  const page = await listAttendance(eventId, filters);
  const path = `/events/${eventId}/attendance`;
  return <>
    <EventHeader event={event} user={user} section="/attendance" />
    {event.status === "active" ? <Scanner eventId={eventId} /> : (
      <StatusNotice className="notice" tone="warning">Ubah status event menjadi Aktif untuk membuka check-in.</StatusNotice>
    )}
    <section className="panel">
      <div className="panel-heading"><h2>Riwayat presensi</h2></div>
      <FilterBar path={path} {...page} placeholder="Cari nama peserta" />
      <GridTable columns={["Peserta", "Waktu check-in", "Dicatat oleh"]} empty="Belum ada presensi yang cocok." rows={page.rows.map((record) => ({
        key: record.participant_id,
        cells: [record.name, dateLabel(record.checked_in_at), record.operator],
      }))} />
      <Pagination path={path} page={page} />
    </section>
  </>;
}
