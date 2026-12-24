"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ActionForm, Field } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusNotice } from "@/components/ui/status-notice";

export function WhatsAppConnection({ initial, canPair, checkConnection, pair, chooseSender }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [expired, setExpired] = useState(false);
  const { numbers, senderPhone, error } = status ?? initial;
  const expiresAt = feedback?.expiresAt;

  useEffect(() => {
    if (!expiresAt) return;
    const timer = setTimeout(() => setExpired(true), Math.max(0, expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [expiresAt]);

  function check() {
    startTransition(async () => {
      try {
        const next = await checkConnection();
        setStatus(next);
        if (next.numbers.length) setFeedback(null);
        router.refresh();
      } catch {
        setFeedback({ error: "Pemeriksaan koneksi gagal. Coba lagi." });
      }
    });
  }

  function startPairing() {
    startTransition(async () => {
      setFeedback(null);
      setExpired(false);
      try {
        setFeedback(await pair());
      } catch {
        setFeedback({ error: "Permintaan penautan gagal. Coba lagi." });
      }
    });
  }

  return <Card>
    <CardHeader><CardTitle>Nomor WhatsApp</CardTitle></CardHeader>
    <CardContent className="grid gap-3">
      <StatusNotice tone={senderPhone ? "success" : "warning"}>
        {senderPhone ? `Terhubung ke GOWA · +${senderPhone}` : error}
      </StatusNotice>
      {senderPhone && numbers.length === 1 && <p className="text-sm text-muted-foreground">
        Nomor ini otomatis dipakai sebagai narahubung dan pengirim.
      </p>}
      {chooseSender && numbers.length > 1 && <ActionForm key={numbers.join(",")} action={chooseSender} label="Gunakan nomor ini" size="sm">
        <Field label="Pengirim event" name="sender" defaultValue={senderPhone ?? ""} required
          options={{ "": "Pilih nomor", ...Object.fromEntries(numbers.map((phone) => [phone, `+${phone}`])) }} />
      </ActionForm>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" disabled={pending} onClick={check}>Cek koneksi</Button>
        {canPair && numbers.length === 0 && <Button type="button" size="sm" disabled={pending} onClick={startPairing}>
          {feedback?.qrImage && expired ? "Buat QR baru" : "Tautkan WhatsApp"}
        </Button>}
      </div>
      {pending && <p className="text-sm text-muted-foreground" role="status">Menghubungi GOWA…</p>}
      {feedback?.error && <StatusNotice tone="danger">{feedback.error}</StatusNotice>}
      {feedback?.message && <StatusNotice tone="info">{feedback.message}</StatusNotice>}
      {feedback?.qrImage && !expired && <div className="grid gap-2 rounded-md border p-3 text-sm">
        <p>Buka WhatsApp → Perangkat tertaut → Tautkan perangkat, lalu pindai QR.</p>
        <img src={feedback.qrImage} alt="QR penautan WhatsApp" width={256} height={256} className="size-56 max-w-full bg-white object-contain" />
        <p className="text-muted-foreground">Setelah memindai, klik Cek koneksi.</p>
      </div>}
      {feedback?.qrImage && expired && <StatusNotice tone="info">QR kedaluwarsa. Buat QR baru jika belum berhasil menautkan.</StatusNotice>}
    </CardContent>
  </Card>;
}
