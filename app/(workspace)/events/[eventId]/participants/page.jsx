import Link from "next/link";
import { Download, Ellipsis, Pencil, QrCode } from "lucide-react";
import { markParticipantPresent } from "@/app/actions";
import { CancelAttendanceForm } from "@/components/cancel-attendance-form";
import { ActionForm } from "@/components/forms";
import { LiveAttendance } from "@/components/live-attendance";
import { Button } from "@/components/ui/button";
import { StatusNotice } from "@/components/ui/status-notice";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AddLink, Badge, EventHeader, GridTable, ListPanel, Metric, WhatsAppStatus } from "@/components/views";
import { eventCounts, listParticipants, loadEvent } from "@/lib/events";

const attendanceOptions = { present: "Hadir", absent: "Belum hadir" };
const confirmationMessages = {
  accepted: "Peserta tersimpan dan konfirmasi diterima oleh GOWA.",
  unavailable: "Peserta tersimpan. Konfirmasi belum dikirim. Periksa nomor peserta dan koneksi GOWA.",
  rejected: "Peserta tersimpan. GOWA menolak pengiriman konfirmasi.",
  unknown: "Peserta tersimpan. Hasil pengiriman konfirmasi belum diketahui.",
};

export default async function ParticipantsPage({ params, searchParams }) {
  const { eventId } = await params;
  const { event, user } = await loadEvent(eventId);
  const filters = await searchParams;
  const [page, counts] = await Promise.all([listParticipants(eventId, filters), eventCounts(eventId)]);
  const path = `/events/${eventId}/participants`;
  const editable = event.status !== "archived";
  const exportFilters = new URLSearchParams();
  if (page.q) exportFilters.set("q", page.q);
  if (page.status) exportFilters.set("status", page.status);
  const exportUrl = `/api/events/${eventId}/participants/export${exportFilters.size ? `?${exportFilters}` : ""}`;
  const confirmation = typeof filters.confirmation === "string" && Object.hasOwn(confirmationMessages, filters.confirmation)
    ? filters.confirmation : null;
  return <>
    <EventHeader event={event} user={user} section="/participants" />
    <section aria-label="Ringkasan kehadiran" className="mb-4 grid grid-cols-3 gap-2 sm:gap-4">
      <Metric label="Total peserta" value={counts.participants} />
      <Metric label="Sudah hadir" value={counts.attendance} tone="success" />
      <Metric label="Belum hadir" value={counts.participants - counts.attendance} />
    </section>
    <LiveAttendance key={eventId} eventId={eventId} />
    {confirmation && <StatusNotice className="mb-4" tone={confirmation === "accepted" ? "success" : "warning"}>
      {confirmationMessages[confirmation]}
    </StatusNotice>}
    <ListPanel title="Peserta" path={path} page={page} options={attendanceOptions}
      placeholder="Cari nama, email, atau referal" statusLabel="Status kehadiran"
      action={<div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="outline"><a href={exportUrl} download><Download aria-hidden="true" /> Export PDF</a></Button>
        {editable && <AddLink href={`${path}/new`}>Tambah peserta</AddLink>}
      </div>}>
      <GridTable className="table-fixed lg:min-w-[48rem] lg:table-auto" mobileHiddenColumns={[1, 2, 3, 4]} alignActions
        columns={["Nama", "No. WhatsApp", "Referal", "Status WhatsApp", "Kehadiran", "Aksi"]}
        empty="Belum ada peserta yang cocok." rows={page.rows.map((p) => ({
        key: p.id,
        cells: [
          <div className="max-w-64 lg:min-w-36">
            <span className="block font-medium wrap-anywhere whitespace-normal">{p.name}</span>
            {p.email && p.email !== "-" && <span className="block text-xs break-all text-muted-foreground">{p.email}</span>}
            <div className="mt-1 space-y-1 text-xs whitespace-normal text-muted-foreground lg:hidden">
              <span className="block tabular-nums">{p.phone}</span>
              {p.referral.trim() && p.referral.trim() !== "-" && <span className="block wrap-anywhere">Referal {p.referral}</span>}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {p.checked_in_at ? <Badge tone="success">Hadir</Badge> : <span>Belum hadir</span>}
                <span>{p.whatsapp_sent_at ? "WA terkirim" : "WA belum dikirim"}</span>
              </div>
            </div>
          </div>,
          <span className="tabular-nums">{p.phone}</span>,
          <span className="block max-w-48 whitespace-normal">{p.referral.trim() || "—"}</span>,
          <WhatsAppStatus sentAt={p.whatsapp_sent_at} />,
          p.checked_in_at ? <Badge tone="success">Hadir</Badge> : <span className="text-muted-foreground">Belum hadir</span>,
          <div className="flex items-center justify-end gap-1">
            {event.status === "active" && !p.checked_in_at && (
              <ActionForm action={markParticipantPresent.bind(null, eventId, p.id)}
                variant="outline" size="sm" label={<>
                  <span className="sr-only lg:not-sr-only">Tandai hadir</span>
                  <span className="lg:hidden" aria-hidden="true">Hadir</span>
                  <span className="sr-only"> {p.name}</span>
                </>} />
            )}
            {editable && p.checked_in_at && (
              <CancelAttendanceForm eventId={eventId} participantId={p.id} name={p.name}
                checkInVersion={p.check_in_version} compact />
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Aksi untuk ${p.name}`}>
                  <Ellipsis aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {editable && <DropdownMenuItem asChild>
                  <Link href={`${path}/${p.id}/edit`} prefetch={false}><Pencil aria-hidden="true" /> Edit peserta</Link>
                </DropdownMenuItem>}
                <DropdownMenuItem asChild>
                  <Link href={`/events/${eventId}/qr/${p.id}`} prefetch={false}><QrCode aria-hidden="true" /> Lihat QR</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>],
      }))} />
    </ListPanel>
  </>;
}
