import { requireUser } from "@/lib/auth";
import { listEvents } from "@/lib/events";
import { statuses } from "@/lib/format";
import { AddLink, EventTable, Heading, ListPanel } from "@/components/views";

export const metadata = { title: "Event" };

export default async function EventsPage({ searchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const page = await listEvents(user, params);
  return (
    <>
      <Heading title="Event" action={<AddLink href="/events/new">Buat event</AddLink>} />
      <ListPanel path="/events" page={page} options={statuses} placeholder="Cari nama event">
        <EventTable rows={page.rows} />
      </ListPanel>
    </>
  );
}
