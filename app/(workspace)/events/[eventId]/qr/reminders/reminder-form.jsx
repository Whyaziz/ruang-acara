"use client";

import { useActionState, useState } from "react";
import { Field } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { StatusNotice } from "@/components/ui/status-notice";
import { mapsLink, whatsappReminderLink } from "@/lib/whatsapp";

const labels = {
  pending: "Belum dikirim via API",
  processing: "Diproses atau perlu diperiksa",
  accepted: "Diterima",
  rejected: "Ditolak",
  unknown: "Hasil belum diketahui",
};
const providerNames = { meta: "Meta", gowa: "GOWA" };

export function ReminderForm({ action, recipients, active, automatic, includesInvitation, defaultMaps, event }) {
  const [state, submit, pending] = useActionState(action, null);
  const [maps, setMaps] = useState(defaultMaps);
  const [selected, setSelected] = useState([]);
  const validMaps = mapsLink(maps);
  const eligible = recipients.filter(({ status, valid }) => valid && (status === "pending" || status === "rejected"));
  const selectedCount = eligible.filter(({ recipient }) => selected.includes(recipient)).length;

  return <form action={submit} className="grid gap-4">
    <Field label="Tautan lokasi Google Maps" name="maps" type="url" value={maps}
      onChange={(event) => setMaps(event.target.value)} required disabled={!active || pending} />
    {active && !validMaps && <StatusNotice tone="info">Isi tautan Google Maps untuk membuka draf pengingat.</StatusNotice>}
    {automatic && <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" disabled={pending || !eligible.length}
        onClick={() => setSelected(selectedCount === eligible.length ? [] : eligible.map(({ recipient }) => recipient))}>
        {eligible.length > 0 && selectedCount === eligible.length ? "Hapus pilihan" : "Pilih semua nomor yang tersedia"}
      </Button>
      <span>{selectedCount} nomor dipilih</span>
    </div>}
    <div className="max-h-96 overflow-y-auto rounded-md border">
      {recipients.length ? <ul className="divide-y">{recipients.map(({ recipient, names, status, valid, provider }) => {
        const available = valid && (status === "pending" || status === "rejected");
        const href = active && !pending && available && validMaps
          ? whatsappReminderLink(event, recipient, names, validMaps) : null;
        const name = names.join(", ");
        const label = [labels[status], status === "accepted" || status === "rejected" ? providerNames[provider] : null].filter(Boolean).join(" ");
        return <li key={recipient} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          <label className="flex min-w-0 flex-1 items-center gap-3">
            {automatic && <input type="checkbox" name="recipient" value={recipient}
              checked={available && selected.includes(recipient)} disabled={pending || !available}
              onChange={(event) => {
                const checked = event.target.checked;
                setSelected((current) => checked ? [...current, recipient] : current.filter((value) => value !== recipient));
              }} />}
            <span>{name} <small>{recipient}</small></span>
          </label>
          {(!valid || status !== "pending" || automatic) && <span className="text-sm">{valid ? label : "Nomor tidak valid"}</span>}
          {href && <Button asChild variant="outline" size="sm">
            <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Buka WhatsApp untuk ${name}`}>Buka WhatsApp</a>
          </Button>}
        </li>;
      })}</ul> : <p className="p-3">Belum ada peserta.</p>}
    </div>
    {automatic && <>
      <label className="check">
        <input type="checkbox" name="consent" required disabled={pending} />
        Saya memastikan semua penerima yang dipilih menyetujui pengingat lewat WhatsApp.
      </label>
      {state?.error && <StatusNotice tone="danger">{state.error}</StatusNotice>}
      {state?.counts && <StatusNotice tone={state.counts.rejected || state.counts.unknown ? "warning" : "info"}>
        {state.counts.accepted} diterima {providerNames[state.provider]}, {state.counts.rejected} ditolak, {state.counts.unknown} belum pasti,
        dan {state.counts.skipped} dilewati.
      </StatusNotice>}
      <div><Button type="submit" disabled={pending || !selectedCount || !validMaps}>
        {pending ? "Memproses pengiriman…" : includesInvitation ? "Kirim pengingat dan undangan" : "Kirim pengingat WhatsApp"}
      </Button></div>
    </>}
  </form>;
}
