"use client";

import { useRef, useState, useEffect } from "react";
import { Camera, ScanLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { CheckInSuccessDialog } from "@/components/check-in-success-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatusNotice } from "@/components/ui/status-notice";

export function Scanner({ eventId }) {
  const router = useRouter();
  const video = useRef(null);
  const cameraButton = useRef(null);
  const controls = useRef(null);
  const generation = useRef(0);
  const submitting = useRef(false);
  const [camera, setCamera] = useState("off");
  const [pending, setPending] = useState(false);
  const [token, setToken] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => () => {
    generation.current += 1;
    controls.current?.stop();
  }, []);

  function stopCamera() {
    generation.current += 1;
    controls.current?.stop();
    controls.current = null;
    setCamera("off");
  }

  async function submitToken(code) {
    if (!code.trim() || submitting.current) return;
    submitting.current = true;
    setPending(true);
    stopCamera();
    setFeedback(null);
    try {
      const response = await fetch(`/api/events/${eventId}/attendance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: code }),
      });
      const result = await response.json();
      if (response.ok && result.kind === "success" && result.participant) {
        setSuccess(result.participant);
      } else {
        setFeedback(result);
      }
      if (response.ok) {
        setToken("");
        router.refresh();
      }
    } catch {
      setFeedback({ kind: "error", message: "Presensi gagal dikirim. Periksa koneksi, lalu coba lagi." });
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setFeedback({ kind: "error", message: "Kamera memerlukan HTTPS atau localhost. Anda dapat memasukkan kode QR secara manual." });
      return;
    }
    const attempt = ++generation.current;
    setCamera("starting");
    setFeedback(null);
    try {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (attempt !== generation.current) return;
      const reader = new BrowserQRCodeReader();
      const handle = await reader.decodeFromConstraints({ video: { facingMode: { ideal: "environment" } }, audio: false }, video.current,
        (result, _error, activeControls) => {
          if (!result || attempt !== generation.current) return;
          controls.current = activeControls;
          void submitToken(result.getText());
        });
      if (attempt !== generation.current) {
        handle.stop();
        return;
      }
      controls.current = handle;
      setCamera("on");
    } catch {
      if (attempt !== generation.current) return;
      stopCamera();
      setFeedback({ kind: "error", message: "Kamera gagal dibuka. Periksa izin kamera atau masukkan kode QR secara manual." });
    }
  }

  return (
    <Card className="scanner mb-5 max-w-3xl gap-0 rounded-lg py-4 shadow-none">
      <CardHeader className="px-4">
        <CardTitle className="flex items-center gap-2">
          <ScanLine className="size-4 text-muted-foreground" aria-hidden="true" /><h2>Check-in peserta</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4">
      <video ref={video} hidden={camera === "off"} muted playsInline aria-label="Pratinjau kamera" />
      <div className="scanner-controls">
        {camera === "off"
          ? <Button ref={cameraButton} type="button" onClick={startCamera} disabled={pending}><Camera /> Buka kamera</Button>
          : <Button ref={cameraButton} type="button" variant="outline" onClick={stopCamera}>{camera === "starting" ? "Batalkan pembukaan kamera" : "Tutup kamera"}</Button>}
      </div>
      <form className="manual-check" onSubmit={(event) => { event.preventDefault(); void submitToken(token); }}>
        <label className="field"><span>Kode QR manual</span><Input name="token" value={token}
          onChange={(event) => setToken(event.target.value)} autoComplete="off" autoCapitalize="none" maxLength={50} required /></label>
        <Button type="submit" variant="outline" disabled={pending}>{pending ? "Mencatat…" : "Catat presensi"}</Button>
      </form>
      {feedback && <StatusNotice className="mt-3" tone={{ success: "success", duplicate: "warning", error: "danger" }[feedback.kind]}>
        {feedback.message}
      </StatusNotice>}
      {success && (
        <CheckInSuccessDialog participant={success} onClose={() => setSuccess(null)}
          restoreFocus={() => cameraButton.current?.focus()}
          onNextScan={() => { setSuccess(null); void startCamera(); }} />
      )}
      </CardContent>
    </Card>
  );
}
