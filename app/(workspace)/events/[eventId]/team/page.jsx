import { assignAdmin } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Badge, EventHeader, GridTable, ListPanel } from "@/components/views";
import { listAdmins, loadEventTeam } from "@/lib/events";

export default async function TeamPage({ params, searchParams }) {
  const { eventId } = await params;
  const { event, user } = await loadEventTeam(eventId);
  const filters = await searchParams;
  const page = await listAdmins(filters, eventId);
  const path = `/events/${eventId}/team`;
  return <>
    <EventHeader event={event} user={user} section="/team" />
    <ListPanel title="Tim Admin" path={path} page={page} placeholder="Cari nama atau email">
      <GridTable alignActions columns={["Admin", "Penugasan", "Aksi"]} empty="Belum ada akun Admin yang cocok." rows={page.rows.map((admin) => ({
        key: admin.id,
        cells: [
          <span className="table-link">{admin.name}<small>{admin.email}</small>
            {admin.id === event.created_by && <small>Pembuat event</small>}
          </span>,
          !admin.active ? <Badge tone="disabled">Akun nonaktif</Badge> : admin.assigned ? <Badge tone="success">Ditugaskan</Badge> : "Belum ditugaskan",
          admin.id === user.id ? null : <form action={assignAdmin.bind(null, eventId, admin.id, !admin.assigned)}>
            <Button type="submit" size="sm" variant={admin.assigned ? "warning" : "outline"} disabled={!admin.assigned && !admin.active}>
              {admin.assigned ? "Cabut akses" : "Tugaskan"}<span className="sr-only"> {admin.name}</span>
            </Button>
          </form>,
        ],
      }))} />
    </ListPanel>
  </>;
}
