import { Scanner } from "@/components/scanner";
import { CancelAttendanceForm } from "@/components/cancel-attendance-form";
import { StatusNotice } from "@/components/ui/status-notice";
import { EventHeader, GridTable, ListPanel } from "@/components/views";
import { listAttendance, loadEvent } from "@/lib/events";
import { dateLabel } from "@/lib/format";

export default async function AttendancePage({ params, searchParams }) {
  const { eventId } = await params;
  const { event, user } = await loadEvent(eventId);
  const filters = await searchParams;
  const page = await listAttendance(eventId, filters);
  const path = `/events/${eventId}/attendance`;
  const editable = event.status !== "archived";
  return <>
    <EventHeader event={event} user={user} section="/attendance" />
    {event.status === "active" ? <Scanner eventId={eventId} /> : (
      <StatusNotice className="notice" tone={event.status === "completed" ? "info" : "warning"}>
        {event.status === "completed" ? "Event selesai. Check-in baru ditutup." : "Ubah status event menjadi Aktif untuk membuka check-in."}
      </StatusNotice>
    )}
    <ListPanel title="Riwayat presensi" path={path} page={page} placeholder="Cari nama peserta">
      <GridTable alignActions={editable} columns={["Peserta", "Waktu check-in", "Dicatat oleh", ...(editable ? ["Aksi"] : [])]} empty="Belum ada presensi yang cocok." rows={page.rows.map((record) => ({
        key: record.participant_id,
        cells: [record.name, dateLabel(record.checked_in_at), record.operator, ...(editable ? [
          <CancelAttendanceForm eventId={eventId} participantId={record.participant_id} name={record.name}
            checkInVersion={record.check_in_version} compact />,
        ] : [])],
      }))} />
    </ListPanel>
  </>;
}
