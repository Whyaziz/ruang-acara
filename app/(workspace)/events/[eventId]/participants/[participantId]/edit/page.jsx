import { notFound } from "next/navigation";
import { deleteParticipant } from "@/app/actions";
import { ParticipantForm } from "@/components/event-forms";
import { ConfirmDelete } from "@/components/forms";
import { Heading } from "@/components/views";
import { loadEvent, loadParticipant } from "@/lib/events";

export default async function EditParticipantPage({ params }) {
  const { eventId, participantId } = await params;
  const { event } = await loadEvent(eventId);
  if (event.status === "archived") notFound();
  const participant = await loadParticipant(eventId, participantId);
  return <>
    <Heading title="Edit peserta" parent={{ href: `/events/${eventId}/participants`, label: "daftar peserta" }} />
    <ParticipantForm eventId={eventId} participant={participant} />
    <ConfirmDelete action={deleteParticipant.bind(null, eventId, participantId)} label="Hapus peserta"
      confirmation={`Saya ingin menghapus ${participant.name} dari event ini.`} />
  </>;
}
