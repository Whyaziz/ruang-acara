"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Review({ action, pending }) {
  const [decision, setDecision] = useState(pending ? "verified" : "pending");
  const [state, send, busy] = useActionState(action, {});
  return <details className="w-full sm:w-auto">
    <summary className="cursor-pointer text-sm font-medium text-primary">{pending ? "Periksa" : "Koreksi"}</summary>
    <form action={send} className="mt-3 grid gap-3 text-sm sm:max-w-72">
      {pending ? <select name="decision" aria-label="Keputusan" className="rounded-md border bg-background p-2" value={decision} onChange={e=>setDecision(e.target.value)}>
        <option value="verified">Verifikasi</option><option value="rejected">Tolak</option>
      </select> : <input type="hidden" name="decision" value="pending" />}
      <label className="grid gap-1">{decision==="verified" ? "Referensi transaksi bank / QRIS" : "Alasan"}
        <Input key={decision} name="note" required maxLength={100} /></label>
      {state.error && <p role="alert" className="text-red-700">{state.error}</p>}
      <Button disabled={busy} variant={decision==="rejected" ? "destructive" : "default"}>{busy ? "Menyimpan…" : pending ? "Simpan keputusan" : "Kembalikan ke menunggu"}</Button>
    </form>
  </details>;
}
