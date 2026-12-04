import { requireUser } from "@/lib/auth";
import { listEvents } from "@/lib/events";
import { statuses } from "@/lib/format";
import { AddLink, EventTable, FilterBar, Heading, Pagination } from "@/components/views";

export const metadata = { title: "Event" };

export default async function EventsPage({ searchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const page = await listEvents(user, params);
  return (
    <>
      <Heading title="Event" action={user.role === "super_admin" && <AddLink href="/events/new">Buat event</AddLink>} />
      <section className="panel">
        <FilterBar path="/events" options={statuses} {...page} placeholder="Cari nama event" />
        <EventTable rows={page.rows} />
        <Pagination path="/events" page={page} />
      </section>
    </>
  );
}
