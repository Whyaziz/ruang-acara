import Link from "next/link";
import { deleteEvent, setPublicRegistration, setPublicWebsite } from "@/app/actions";
import { CompleteEventForm } from "@/components/event-forms";
import { ActionForm, ConfirmDelete } from "@/components/forms";
import { PublicPageSettings } from "@/components/public-page-settings";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, EventHeader, Metric } from "@/components/views";
import { eventCounts, loadEvent } from "@/lib/events";
import { dateLabel, eventTypes } from "@/lib/format";
import { eventWhatsAppContact } from "@/lib/gowa.mjs";

export default async function EventPage({ params }) {
  const { eventId } = await params;
  const { event, user } = await loadEvent(eventId);
  const [counts, contact] = await Promise.all([eventCounts(eventId), eventWhatsAppContact(event)]);
  const canEdit = user.role === "super_admin" || event.status !== "archived";
  const registrationEligible = event.type === "free" && event.status === "active" && new Date(event.starts_at).getTime() > Date.now();
  const websiteEligible = event.status === "active" || event.status === "completed";
  const websiteOpen = websiteEligible && event.public_website_enabled;
  const registrationOpen = websiteOpen && registrationEligible && event.public_registration_enabled;
  const canManagePublicPages = canEdit && (websiteEligible || event.public_website_enabled || event.public_registration_enabled);
  const publicPath = `/${event.public_slug}`;
  return <>
    <EventHeader event={event} user={user} section="" action={<div className="flex flex-wrap items-start gap-2">
      <Button variant="outline" asChild><Link href={`/dashboard?eventId=${eventId}`}>Dashboard event</Link></Button>
      {canEdit && <Button variant="outline" asChild><Link href={`/events/${eventId}/edit`}>Edit event</Link></Button>}
      {event.status === "active" && <CompleteEventForm eventId={eventId} />}
    </div>} />
    <section className="metrics two" aria-label="Ringkasan peserta">
      <Metric label="Peserta terdaftar" value={counts.participants} />
      <Metric label="Peserta hadir" value={counts.attendance} />
    </section>
    <Card className="mb-4 max-w-3xl gap-3 rounded-lg py-4 shadow-none">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-4">
        <CardTitle><h2>Registrasi dan infaq</h2></CardTitle>
        {event.has_infaq && <Link className="text-sm font-medium text-primary underline" href={`/events/${event.id}/infaq`}>Lihat bukti infaq</Link>}
        <Badge tone={registrationOpen ? "success" : "disabled"}>
          {registrationOpen ? "Pendaftaran dibuka" : websiteOpen ? "Pendaftaran ditutup" : "Belum dipublikasikan"}
        </Badge>
      </CardHeader>
      {(websiteOpen || canManagePublicPages) && <CardContent className="grid gap-3 px-4">
        {websiteOpen && <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link href={`${publicPath}/registrasi`} target="_blank" rel="noopener">Lihat registrasi</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`${publicPath}/infaq`} target="_blank" rel="noopener">Lihat infaq</Link>
          </Button>
        </div>}
        {canManagePublicPages && <PublicPageSettings>
          <div className="flex flex-wrap gap-2 border-t px-3 py-3">
            {(registrationEligible || event.public_registration_enabled) &&
              <ActionForm action={setPublicRegistration.bind(null, eventId)}
                label={event.public_registration_enabled ? "Tutup pendaftaran" : "Buka pendaftaran"} size="sm"
                variant={event.public_registration_enabled ? "outline" : "default"}>
                <input type="hidden" name="enabled" value={event.public_registration_enabled ? "no" : "yes"} />
              </ActionForm>}
            {(websiteEligible || event.public_website_enabled) &&
              <ActionForm action={setPublicWebsite.bind(null, eventId)}
                label={event.public_website_enabled ? "Sembunyikan halaman publik" : "Publikasikan halaman publik"}
                variant="outline" size="sm"
                confirmMessage={event.public_website_enabled ? "Sembunyikan registrasi dan infaq, serta tutup pendaftaran?" : undefined}>
                <input type="hidden" name="enabled" value={event.public_website_enabled ? "no" : "yes"} />
              </ActionForm>}
          </div>
        </PublicPageSettings>}
      </CardContent>}
    </Card>
    <Card className="max-w-3xl gap-4 rounded-lg py-4 shadow-none">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 px-4">
        <CardTitle><h2>Detail event</h2></CardTitle><Badge status={event.status} />
      </CardHeader>
      <CardContent className="px-4">
        <dl className="details">
          <div><dt>Mulai</dt><dd>{dateLabel(event.starts_at)}</dd></div>
          <div><dt>Selesai</dt><dd>{dateLabel(event.ends_at)}</dd></div>
          <div><dt>Lokasi</dt><dd>{event.location}</dd></div>
          <div><dt>Tipe</dt><dd>{eventTypes[event.type]}</dd></div>
          <div><dt>Narahubung WhatsApp</dt><dd>{contact
            ? <a className="underline underline-offset-4" href={`https://wa.me/${contact}`} target="_blank" rel="noopener noreferrer">+{contact}</a>
            : "Belum diisi"}</dd></div>
        </dl>
        {event.description && <p className="description">{event.description}</p>}
        {user.role === "super_admin" && counts.participants === "0" && <ConfirmDelete action={deleteEvent.bind(null, eventId)}
          label="Hapus event" confirmation={`Saya ingin menghapus ${event.name} secara permanen.`} />}
      </CardContent>
    </Card>
  </>;
}
