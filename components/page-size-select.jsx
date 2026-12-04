"use client";

import Form from "next/form";
import { pageSizes } from "@/lib/pagination.mjs";

export function PageSizeSelect({ path, pageSize, filters }) {
  return (
    <Form action={path} scroll={false} prefetch={false}>
      {Object.entries(filters).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      <label className="flex items-center gap-2 text-sm">
        Tampilkan
        <select key={pageSize} className="control w-auto" name="pageSize" defaultValue={pageSize}
          onChange={(event) => event.currentTarget.form.requestSubmit()}>
          {pageSizes.map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
      <noscript><button type="submit" className="mt-2 rounded-md border px-2 py-1 text-sm">Terapkan</button></noscript>
    </Form>
  );
}
