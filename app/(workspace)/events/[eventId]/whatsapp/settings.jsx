"use client";

import { useActionState, useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Field } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusNotice } from "@/components/ui/status-notice";
import { defaultRegistrationTemplate, defaultReminderTemplate, registrationTokens, reminderTokens, whatsappRegistrationMessage, whatsappReminderMessage } from "@/lib/whatsapp";

function TemplateField({ label, tokens, preview, ...props }) {
  return <div className="grid gap-2">
    <Field label={label} multiline rows={3} {...props} />
    <p className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
      Variabel {tokens.map((token) => <code className="rounded bg-muted px-1" key={token}>{`{{${token}}}`}</code>)}
    </p>
    <div className="rounded-md border bg-muted/30 p-3 text-sm">
      <p className="mb-1 text-xs font-medium">Pratinjau</p>
      <p className="break-words whitespace-pre-wrap text-muted-foreground">{preview}</p>
    </div>
  </div>;
}

export function WhatsAppSettings({ event, action, editable, previewName }) {
  const [result, submit, pending] = useActionState(action, null);
  const [customize, setCustomize] = useState(false);
  const templatesId = useId();
  const [values, setValues] = useState({
    maps: event.whatsapp_maps_url,
    infaq: event.whatsapp_infaq_url,
    registration: event.whatsapp_registration_template ?? defaultRegistrationTemplate,
    reminder: event.whatsapp_reminder_template ?? defaultReminderTemplate,
    confirmRegistration: event.whatsapp_confirm_registration,
  });
  const edit = (key) => ({ target }) => {
    setValues((current) => ({ ...current, [key]: target.type === "checkbox" ? target.checked : target.value }));
  };
  const preview = { ...event, whatsapp_infaq_url: values.infaq,
    whatsapp_registration_template: values.registration.trim(), whatsapp_reminder_template: values.reminder.trim() };

  return <Card>
    <CardHeader><CardTitle>Pengaturan pesan</CardTitle></CardHeader>
    <CardContent>
      <form action={submit} className="grid gap-4">
        <fieldset disabled={!editable || pending} className="grid min-w-0 gap-4">
          <label className="check rounded-lg border bg-muted/30 px-3 py-2.5 text-sm font-medium">
            <input name="confirmRegistration" type="checkbox" checked={values.confirmRegistration} onChange={edit("confirmRegistration")} />
            Kirim konfirmasi otomatis setelah pendaftaran
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tautan infaq (opsional)" name="infaq" type="url" maxLength={512} value={values.infaq} onChange={edit("infaq")} />
            <Field label="Google Maps untuk pengingat" name="maps" type="url" maxLength={512} value={values.maps} onChange={edit("maps")} />
          </div>
          <div className="rounded-lg border">
            <Button type="button" variant="ghost" size="sm" className="w-full justify-between px-3"
              aria-expanded={customize} aria-controls={templatesId} onClick={() => setCustomize(!customize)}>
              Sesuaikan isi pesan <ChevronDown className={customize ? "rotate-180" : undefined} aria-hidden="true" />
            </Button>
            <div id={templatesId} hidden={!customize}>
              <div className="grid gap-4 border-t p-3">
                <TemplateField label="Pesan konfirmasi" name="registration" maxLength={2000}
                  value={values.registration} onChange={edit("registration")} tokens={registrationTokens}
                  preview={whatsappRegistrationMessage(preview, previewName)} />
                <TemplateField label="Pesan pengingat" name="reminder" maxLength={1024}
                  value={values.reminder} onChange={edit("reminder")} tokens={reminderTokens}
                  preview={whatsappReminderMessage(preview, [previewName], values.maps, true)} />
              </div>
            </div>
          </div>
        </fieldset>
        {result?.error && <StatusNotice tone="danger">{result.error}</StatusNotice>}
        {result?.saved && <StatusNotice tone="success">Pengaturan WhatsApp tersimpan.</StatusNotice>}
        {editable && <div><Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan pengaturan"}</Button></div>}
      </form>
    </CardContent>
  </Card>;
}
