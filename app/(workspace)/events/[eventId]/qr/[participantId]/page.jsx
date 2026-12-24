import { Download, MessageCircle } from "lucide-react";
import { setWhatsAppSent } from "@/app/actions";
import { ActionForm } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusNotice } from "@/components/ui/status-notice";
import { Heading, WhatsAppStatus } from "@/components/views";
import { attendanceCardHeight, attendanceCardWidth, attendanceQrImage } from "@/lib/attendance-card.mjs";
import { loadEvent, loadParticipant } from "@/lib/events";
import { dateLabel } from "@/lib/format";
import { eventWhatsAppContact } from "@/lib/gowa.mjs";
import { whatsappInvitationLink } from "@/lib/whatsapp";

export default async function QrPage({ params }) {
  const { eventId, participantId } = await params;
  const { event } = await loadEvent(eventId);
  const [participant, contact] = await Promise.all([loadParticipant(eventId, participantId), eventWhatsAppContact(event)]);
  const rawQr = await attendanceQrImage(participant.qr_token);
  const card = `/events/${eventId}/qr/${participantId}/card`;
  const filename = `ruang-acara-${eventId}-peserta-${participantId}`;
  const whatsapp = whatsappInvitationLink({ ...event, whatsapp_contact_phone: contact }, participant);
  const sent = Boolean(participant.whatsapp_sent_at);
  const canSend = whatsapp && event.status !== "archived";
  return <>
    <Heading title="QR presensi" parent={{ href: `/events/${eventId}/qr`, label: "daftar QR peserta" }} />
    <Card className="qr-card rounded-lg shadow-none">
      <img src={card} alt={`Kartu presensi ${participant.name} untuk ${event.name}`}
        width={attendanceCardWidth} height={attendanceCardHeight} className="mb-2 h-auto w-full max-w-sm rounded-xl border shadow-sm" />
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild><a href={card} download={`${filename}-kartu.png`}><Download /> Unduh kartu PNG</a></Button>
        {canSend && <Button asChild variant="outline">
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-describedby="whatsapp-instructions">
            <MessageCircle aria-hidden="true" /> Buka WhatsApp
          </a>
        </Button>}
        <Button asChild variant="outline"><a href={rawQr} download={`${filename}.png`}>Unduh QR saja</a></Button>
      </div>
      <div className="mt-2 grid w-full justify-items-center gap-2 border-t pt-3">
        <h2 className="text-sm font-semibold">Pengiriman WhatsApp</h2>
        <WhatsAppStatus sentAt={participant.whatsapp_sent_at} />
        {sent && <p>Ditandai oleh {participant.whatsapp_sent_by} pada {dateLabel(participant.whatsapp_sent_at)}.</p>}
        {canSend && <>
          <p id="whatsapp-instructions">Lampirkan kartu PNG di chat. Setelah menekan Kirim, tandai statusnya di sini.</p>
          <ActionForm key={String(sent)} action={setWhatsAppSent.bind(null, eventId, participantId, participant.normalized_phone, !sent)}
            variant={sent ? "warning" : "success"} label={sent ? "Batalkan tanda kirim" : "Tandai sudah dikirim"} />
        </>}
        {!whatsapp && <StatusNotice tone="warning">Perbarui nomor WhatsApp peserta untuk membuka chat.</StatusNotice>}
      </div>
      <p>Kode untuk input manual</p><code>{participant.qr_token}</code>
    </Card>
  </>;
}
