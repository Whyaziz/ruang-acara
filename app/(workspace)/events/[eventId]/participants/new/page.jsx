import { notFound } from "next/navigation";
import { ParticipantForm } from "@/components/event-forms";
import { Heading } from "@/components/views";
import { loadEvent } from "@/lib/events";

export default async function NewParticipantPage({ params }) {
  const { eventId } = await params;
  const { event } = await loadEvent(eventId);
  if (event.status === "archived") notFound();
  return <><Heading title="Tambah peserta" parent={{ href: `/events/${eventId}/participants`, label: "daftar peserta" }} /><ParticipantForm eventId={eventId} /></>;
}
