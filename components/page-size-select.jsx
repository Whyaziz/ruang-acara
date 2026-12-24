"use client";

import Form from "next/form";
import { NativeSelect } from "@/components/ui/native-select";
import { pageSizes } from "@/lib/pagination.mjs";

export function PageSizeSelect({ path, pageSize, filters }) {
  return (
    <Form action={path} scroll={false} prefetch={false}>
      {Object.entries(filters).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      <label className="flex items-center gap-2 text-sm">
        Tampilkan
        <NativeSelect key={pageSize} name="pageSize" aria-label="Jumlah baris per halaman" defaultValue={pageSize}
          onChange={(event) => event.currentTarget.form.requestSubmit()}>
          {pageSizes.map((size) => <option key={size} value={size}>{size}</option>)}
        </NativeSelect>
      </label>
      <noscript><button type="submit" className="mt-2 rounded-md border px-2 py-1 text-sm">Terapkan</button></noscript>
    </Form>
  );
}
