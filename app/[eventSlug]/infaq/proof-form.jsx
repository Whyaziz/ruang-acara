"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function ProofForm({ action }) {
  const [state, send, pending] = useActionState(action, {});
  if (state.success) return <p role="status" className="rounded-xl bg-emerald-50 p-4 text-emerald-900">Terima kasih. Bukti infaq telah diterima dan akan diperiksa panitia.</p>;
  return <form action={send} className="grid min-w-0 gap-5 text-sm font-medium">
    <label className="grid gap-2">Nama pengirim<Input name="donor" autoComplete="name" maxLength={100} required /></label>
    <label className="grid gap-2">Nomor WhatsApp (opsional)
      <Input name="phone" type="tel" autoComplete="tel" placeholder="08…" maxLength={32} />
      <span className="text-xs font-normal text-slate-600">Isi untuk menerima konfirmasi unggahan bukti melalui WhatsApp.</span>
    </label>
    <label className="grid gap-2">Nominal infaq (Rp)<Input name="amount" type="number" min="1" max="999999999999" inputMode="numeric" placeholder="Contoh 50000" required /></label>
    <label className="grid min-w-0 gap-2">Bukti pembayaran<Input name="proof" type="file" accept="image/png,image/jpeg,image/webp" required
      onChange={({ target }) => {
        target.setCustomValidity(target.files[0]?.size > 2097152 ? "Ukuran maksimal 2 MB." : "");
        target.reportValidity();
      }} /><span className="text-xs font-normal text-slate-500">JPG, PNG, atau WebP hingga 2 MB</span></label>
    {state.error && <p role="alert" className="text-red-700">{state.error}</p>}
    <Button disabled={pending}>{pending ? "Mengirim…" : "Kirim bukti infaq"}</Button>
  </form>;
}
