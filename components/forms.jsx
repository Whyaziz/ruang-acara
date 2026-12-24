"use client";

import { startTransition, useActionState, useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusNotice } from "@/components/ui/status-notice";

export function ActionForm({ action, children, label = "Simpan", variant, size, className, confirmMessage }) {
  const [state, submit, pending] = useActionState(action, null);
  return (
    <form action={submit} className={className ?? "action-form"} onSubmit={(event) => {
      event.preventDefault();
      if (pending) return;
      if (confirmMessage && !window.confirm(confirmMessage)) return;
      const data = new FormData(event.currentTarget);
      startTransition(() => submit(data));
    }}>
      {children}
      {state?.error && <StatusNotice tone="danger">{state.error}</StatusNotice>}
      <div><Button type="submit" variant={variant} size={size} disabled={pending}>{pending ? "Memproses…" : label}</Button></div>
    </form>
  );
}

export function Field({ label, options, multiline, maxFileBytes, ...props }) {
  const id = useId();
  const attributes = { ...props, id };
  let control = <Input {...attributes} />;
  if (options) {
    control = <select className="control" {...attributes}>
      {Object.entries(options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>;
  } else if (multiline) {
    control = <textarea className="control" {...attributes} />;
  } else if (maxFileBytes) {
    control = <Input {...attributes} onChange={(event) => {
      const input = event.currentTarget;
      const file = input.files?.[0];
      if (!file) input.setCustomValidity("");
      else if (file.size === 0) input.setCustomValidity("File logo kosong.");
      else input.setCustomValidity(file.size > maxFileBytes ? "Ukuran logo maksimal 2 MB." : "");
    }} />;
  }
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    {control}
  </div>;
}

export function ConfirmDelete({ action, label, confirmation }) {
  return (
    <details data-tone="danger" className="status-surface danger-zone">
      <summary>{label}</summary>
      <ActionForm action={action} variant="destructive" label={label}>
        <label className="check"><input name="confirm" type="checkbox" value="yes" required />{confirmation}</label>
      </ActionForm>
    </details>
  );
}
