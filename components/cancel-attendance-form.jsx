import { cancelParticipantAttendance } from "@/app/actions";
import { ActionForm } from "@/components/forms";

export function CancelAttendanceForm({ eventId, participantId, name, checkInVersion, compact = false }) {
  return (
    <ActionForm action={cancelParticipantAttendance.bind(null, eventId, participantId, checkInVersion)}
      variant={compact ? "outline" : "destructive"} size={compact ? "sm" : undefined}
      confirmMessage={`Batalkan presensi ${name}?`}
      label={<>
        {compact ? <>
          <span className="sr-only lg:not-sr-only">Batalkan presensi</span>
          <span className="lg:hidden" aria-hidden="true">Batalkan</span>
        </> : "Batalkan presensi"}
        <span className="sr-only"> {name}</span>
      </>} />
  );
}
