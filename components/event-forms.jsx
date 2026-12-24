import { ActionForm, Field } from "@/components/forms";
import { completeEvent, saveAdmin, saveEvent, saveParticipant } from "@/app/actions";
import { eventTypes, localInput, statuses } from "@/lib/format";

export function EventForm({ event, canArchive = true }) {
  const statusOptions = canArchive ? statuses : { draft: statuses.draft, active: statuses.active, completed: statuses.completed };
  return (
    <section className="panel panel-form">
      <ActionForm action={saveEvent.bind(null, event?.id ?? null)} label={event ? "Simpan perubahan" : "Buat event"}>
        <Field label="Nama event" name="name" defaultValue={event?.name} required maxLength={120} />
        <Field label="Lokasi" name="location" defaultValue={event?.location} required maxLength={240} />
        <div className="grid gap-2">
          <Field label="Logo event" name="logo" type="file" accept="image/png,image/jpeg,image/webp"
            maxFileBytes={2 * 1024 * 1024} aria-describedby="event-logo-help" />
          <p id="event-logo-help" className="text-sm text-muted-foreground">Opsional · PNG, JPG, atau WebP, maksimal 2 MB.</p>
          {event?.has_logo && (
            <>
              <img src={`/events/${event.id}/logo`} alt="Logo event saat ini" width={440} height={132} className="h-auto w-full max-w-52 rounded-md border bg-muted/40" />
              <label className="check text-sm"><input type="checkbox" name="removeLogo" value="yes" /> Hapus logo saat ini</label>
            </>
          )}
        </div>
        <div className="form-grid">
          <Field label="Mulai (WIB)" name="startsAt" type="datetime-local" defaultValue={localInput(event?.starts_at)} required />
          <Field label="Selesai (WIB)" name="endsAt" type="datetime-local" defaultValue={localInput(event?.ends_at)} required />
          <Field label="Tipe" name="type" defaultValue={event?.type ?? "free"} options={eventTypes} />
          <Field label="Status" name="status" defaultValue={event?.status ?? "draft"} options={statusOptions} />
        </div>
        <Field label="Deskripsi" name="description" defaultValue={event?.description} rows={4} maxLength={4000} multiline />
      </ActionForm>
    </section>
  );
}

export function CompleteEventForm({ eventId, returnToDashboard = false }) {
  return <ActionForm action={completeEvent.bind(null, eventId, returnToDashboard)} variant="warning" size="sm" label="Selesaikan event"
    confirmMessage="Selesaikan event ini? Check-in baru akan ditutup. Data peserta masih bisa diedit." />;
}

export function ParticipantForm({ eventId, participant }) {
  return (
    <section className="panel panel-form">
      <ActionForm action={saveParticipant.bind(null, eventId, participant?.id ?? null)} label={participant ? "Simpan perubahan" : "Tambah peserta"}>
        <Field label="Nama lengkap" name="name" defaultValue={participant?.name} required maxLength={120} />
        <div className="form-grid">
          <Field label="Nomor WhatsApp" name="phone" type="tel" defaultValue={participant?.phone} required maxLength={25} />
          <Field label="Email (opsional)" name="email" type="email" defaultValue={participant?.email === "-" ? "" : participant?.email} maxLength={254} />
        </div>
        <Field label="Alamat lengkap (opsional)" name="address" rows={3}
          defaultValue={participant?.address === "-" ? "" : participant?.address} maxLength={800} multiline />
        <Field label="Nama lengkap pemberi referal" name="referral" defaultValue={participant?.referral} required maxLength={120} />
      </ActionForm>
    </section>
  );
}

export function AdminForm({ admin }) {
  return (
    <section className="panel panel-form">
      <ActionForm action={saveAdmin.bind(null, admin?.id ?? null)} label={admin ? "Simpan perubahan" : "Tambah Admin"}>
        <Field label="Nama lengkap" name="name" defaultValue={admin?.name} required maxLength={120} />
        <Field label="Email" name="email" type="email" defaultValue={admin?.email} required maxLength={254} />
        <Field label={admin ? "Kata sandi baru (opsional)" : "Kata sandi"} name="password" type="password"
          autoComplete="new-password" minLength={12} maxLength={128} required={!admin} placeholder="Minimal 12 karakter" />
        <Field label="Status" name="active" defaultValue={admin?.active === false ? "no" : "yes"}
          options={{ yes: "Aktif", no: "Nonaktif" }} />
      </ActionForm>
    </section>
  );
}
