import { HeartHandshake } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { StatusNotice } from "@/components/ui/status-notice";
import { loadEventWebsite } from "../event-website";
import { ProofForm } from "./proof-form";
import { submitProof } from "./actions";

export const metadata = { title: "Infaq event" };

export default async function EventInfaqPage({ params }) {
  const event = await loadEventWebsite((await params).eventSlug);
  if (event.infaq) {
    const url = `/${event.public_slug}/media/qris`;
    return <div className="mx-auto grid max-w-4xl items-start gap-6 md:grid-cols-2">
      <div className="grid gap-3 text-center">
        <a href={url} target="_blank" rel="noopener"><img src={url} alt={`QRIS ${event.name}`} width="1129" height="1600" className="w-full rounded-2xl shadow-sm" /></a>
        <a className="text-sm font-semibold text-primary underline underline-offset-4" href={url} download="QRIS.jpg">Unduh QRIS</a>
      </div>
      <Card className="min-w-0 gap-5 rounded-2xl p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Infaq {event.name}</h1>
        <div className="space-y-1 rounded-xl bg-slate-100 p-5">
          <p className="text-sm">Transfer ke {event.infaq.bank}</p>
          <p className="select-all text-2xl font-semibold tracking-wide tabular-nums">{event.infaq.number}</p>
          <p className="text-sm">a.n. {event.infaq.name}</p>
        </div>
        <p className="text-sm text-slate-600">Infaq bersifat sukarela. Setelah membayar melalui QRIS atau transfer, kirim bukti di bawah ini.</p>
        <ProofForm action={submitProof.bind(null, event.public_slug)} />
      </Card>
    </div>;
  }
  return <div className="mx-auto max-w-4xl">
    <Card className="gap-0 overflow-hidden rounded-2xl border-slate-200 py-0 shadow-sm">
      <CardContent className="grid p-0 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col items-start justify-center gap-4 bg-linear-to-br from-[#0d2148] to-[#123b7e] p-6 text-white sm:p-9">
          <span className="grid size-11 place-items-center rounded-xl bg-white/15">
            <HeartHandshake className="size-6" aria-hidden="true" />
          </span>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Infaq</h1>
          <p className="text-sm leading-relaxed wrap-anywhere text-blue-100 sm:text-base">{event.name}</p>
        </div>
        <div className="flex flex-col justify-center gap-4 p-6 sm:p-9">
          <p className="text-sm leading-relaxed text-slate-700">Infaq bersifat sukarela dan terpisah dari registrasi event.</p>
          <StatusNotice tone="info">Pembayaran infaq online belum tersedia.</StatusNotice>
        </div>
      </CardContent>
    </Card>
  </div>;
}

