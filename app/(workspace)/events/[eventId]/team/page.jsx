import { assignAdmin } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Badge, EventHeader, FilterBar, GridTable, Pagination } from "@/components/views";
import { requireSuperAdmin } from "@/lib/auth";
import { listAdmins, loadEvent } from "@/lib/events";

export default async function TeamPage({ params, searchParams }) {
  const { eventId } = await params;
  await requireSuperAdmin();
  const { event, user } = await loadEvent(eventId);
  const filters = await searchParams;
  const page = await listAdmins(filters, eventId);
  const path = `/events/${eventId}/team`;
  return <>
    <EventHeader event={event} user={user} section="/team" />
    <section className="panel">
      <FilterBar path={path} {...page} placeholder="Cari nama atau email" />
      <GridTable columns={["Admin", "Penugasan", "Aksi"]} empty="Belum ada akun Admin yang cocok." rows={page.rows.map((admin) => ({
        key: admin.id,
        cells: [
          <span className="table-link">{admin.name}<small>{admin.email}</small></span>,
          !admin.active ? <Badge tone="disabled">Akun nonaktif</Badge> : admin.assigned ? <Badge tone="success">Ditugaskan</Badge> : "Belum ditugaskan",
          <form action={assignAdmin.bind(null, eventId, admin.id, !admin.assigned)}>
            <Button type="submit" variant={admin.assigned ? "warning" : "outline"} disabled={!admin.assigned && !admin.active}>
              {admin.assigned ? "Cabut akses" : "Tugaskan"}<span className="sr-only"> {admin.name}</span>
            </Button>
          </form>,
        ],
      }))} />
      <Pagination path={path} page={page} />
    </section>
  </>;
}
