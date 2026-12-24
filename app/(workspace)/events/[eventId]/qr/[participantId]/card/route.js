import { renderAttendanceCard } from "@/lib/attendance-card-image";
import { loadEvent, loadParticipant } from "@/lib/events";

export async function GET(_request, { params }) {
  const { eventId, participantId } = await params;
  const { event } = await loadEvent(eventId);
  const participant = await loadParticipant(event.id, participantId);
  return renderAttendanceCard(event, participant);
}
