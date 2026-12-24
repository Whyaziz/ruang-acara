import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusNotice } from "@/components/ui/status-notice";
import { EventFacts } from "../event-facts";
import { Info } from "lucide-react";
import { loadEventWebsite } from "../event-website";
import { registerParticipant } from "./actions";
import { RegistrationForm } from "./registration-form";

export const metadata = { title: "Registrasi event" };

export default async function EventRegistrationPage({ params }) {
  const event = await loadEventWebsite((await params).eventSlug);
  const root = `/${event.public_slug}`;
  const audience = event.public_slug === "ngopi-sukses-vol-2" && (
    <p className="flex items-center gap-3 rounded-xl border border-[#d19b28] bg-[#ffdf80] px-4 py-3 text-base font-bold leading-snug text-[#29170f]">
      <Info aria-hidden="true" className="size-5 shrink-0" />
      Acara ini khusus untuk ikhwan (laki-laki).
    </p>
  );
  return <div className={event.infaq ? "" : "mx-auto max-w-5xl"}>
    {audience && <div className="mb-4 lg:hidden">{audience}</div>}
    <div className={event.infaq ? "grid items-start gap-7 lg:grid-cols-[0.92fr_1.08fr] lg:gap-10" : "grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-7"}>
      {event.infaq ? <article className="overflow-hidden rounded-2xl bg-[#29170f] text-orange-50 shadow-md">
        <a href={`${root}/media/poster`} target="_blank" rel="noopener">
          <img src={`${root}/media/poster`} width="1122" height="1402" alt={`Poster ${event.name} — buka ukuran penuh`} className="w-full" />
        </a>
        <div className="space-y-5 p-6 sm:p-8">
          {event.registration_open && <a href="#daftar" className="block rounded-lg bg-amber-200 p-3 text-center font-semibold text-amber-950 lg:hidden">Daftar sekarang ↓</a>}
          <p className="text-xs font-semibold tracking-[.18em] text-amber-300 uppercase">{event.name}</p>
          {event.public_slug === "ngopi-sukses-vol-2" && <h2 className="font-serif text-3xl leading-tight">Sharing Session Pengusaha Inspiratif F&amp;B</h2>}
          <p className="text-sm leading-7 whitespace-pre-line text-orange-100">{event.description}</p>
        </div>
      </article> : <Card className="gap-0 overflow-hidden rounded-2xl border-slate-200 py-0 shadow-none">
        <CardHeader className="gap-2 bg-[#102b5c] px-5 py-5 text-white sm:px-6 sm:py-6">
          {event.has_logo && <div className="mb-2 w-fit max-w-full rounded-lg bg-white px-3 py-2">
            <img src={`${root}/logo`} alt="" width={160} height={56} className="h-11 w-auto max-w-40 object-contain" />
          </div>}
          <CardTitle><h2 className="text-lg leading-snug wrap-anywhere">{event.name}</h2></CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6"><EventFacts event={event} /></CardContent>
      </Card>}
      <Card id="daftar" className="scroll-mt-5 gap-0 rounded-2xl border-slate-200 py-0 shadow-sm">
        <CardHeader className="gap-2 border-b border-slate-200 p-5 sm:p-7">
          {event.infaq && <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">Registrasi peserta</p>}
          <CardTitle><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{event.infaq ? event.name : "Registrasi event"}</h1></CardTitle>
          {audience && <div className="mt-2">{audience}</div>}
          {event.infaq ? <div className="mt-3"><EventFacts event={event} /></div> : event.registration_open && <CardDescription>Isi data peserta untuk mendaftar.</CardDescription>}
        </CardHeader>
        <CardContent className="p-5 sm:p-7">{event.registration_open
          ? <RegistrationForm action={registerParticipant.bind(null, event.id)} />
          : <StatusNotice tone="info">Pendaftaran event ini belum dibuka atau sudah ditutup.</StatusNotice>}
        </CardContent>
      </Card>
    </div>
  </div>;
}

