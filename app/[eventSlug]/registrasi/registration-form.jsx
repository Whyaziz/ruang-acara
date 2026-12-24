"use client";

import { startTransition, useActionState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Field as FormField } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { StatusNotice } from "@/components/ui/status-notice";

function Field({ label, required, ...props }) {
  return <FormField {...props} required={required} label={<>{label}{required &&
    <span aria-hidden="true" className="font-semibold text-red-600"> *</span>}</>} />;
}

export function RegistrationForm({ action }) {
  const [state, submit, pending] = useActionState(action, null);
  if (state?.success) return <StatusNotice tone="success">
    Pendaftaran berhasil. Data Anda sudah tercatat sebagai peserta.
  </StatusNotice>;

  return <form action={submit} aria-busy={pending} className="grid gap-5" onSubmit={(event) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => submit(data));
  }}>
    <fieldset disabled={pending} className="grid min-w-0 gap-4 [&_input]:min-h-11 [&_textarea]:min-h-20">
      <Field label="Nama lengkap" name="name" autoComplete="name" required minLength={2} maxLength={120} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nomor WhatsApp" name="phone" type="tel" autoComplete="tel" placeholder="Contoh: 0812 3456 7890" required maxLength={32} />
        <Field label="Email (opsional)" name="email" type="email" autoComplete="email" maxLength={254} />
      </div>
      <Field label="Alamat lengkap" name="address" autoComplete="street-address" multiline rows={3} required minLength={3} maxLength={800} />
      <Field label="Nama lengkap orang yang mengajak" name="referral" required minLength={2} maxLength={120} />
      <div hidden><label>Situs web<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    </fieldset>
    {state?.error && <StatusNotice tone="danger">{state.error}</StatusNotice>}
    <Button className="h-11 w-full sm:w-fit" size="lg" type="submit" disabled={pending}>
      {pending ? <><LoaderCircle className="animate-spin" aria-hidden="true" /> Mendaftarkan…</>
        : <>Daftar sekarang <ArrowRight aria-hidden="true" /></>}
    </Button>
  </form>;
}

