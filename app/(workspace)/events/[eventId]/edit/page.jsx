import { notFound } from "next/navigation";
import { EventForm } from "@/components/event-forms";
import { Heading } from "@/components/views";
import { loadEvent } from "@/lib/events";

export default async function EditEventPage({ params }) {
  const { eventId } = await params;
  const { event, user } = await loadEvent(eventId);
  const canArchive = user.role === "super_admin";
  if (!canArchive && event.status === "archived") notFound();
  return <><Heading title="Edit event" parent={{ href: `/events/${eventId}`, label: event.name }} /><EventForm event={event} canArchive={canArchive} /></>;
}
