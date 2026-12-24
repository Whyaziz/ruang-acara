import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { EventHeader, ListPanel, Badge } from "@/components/views";
import { Card } from "@/components/ui/card";
import { loadEvent } from "@/lib/events";
import { dateLabel } from "@/lib/format";
import { dashboard, labels, reviewProof } from "@/lib/infaq.mjs";
import { Review } from "./review";

const money = value => "Rp" + BigInt(value).toLocaleString("id-ID");
const colors = { verified:"text-emerald-700", pending:"text-amber-700", rejected:"text-red-700" };

async function decide(id, proof, revision, _, form) {
  "use server";
  const { user } = await loadEvent(id);
  const result = await reviewProof(id,user.id,proof,revision,form.get("decision"),form.get("note"));
  revalidatePath(`/events/${id}/infaq`);
  return result;
}

export default async function InfaqDashboard({ params, searchParams }) {
  const { event, user } = await loadEvent((await params).eventId);
  if (!event.has_infaq) notFound();
  const path = `/events/${event.id}/infaq`;
  const page = await dashboard(event.id,await searchParams);
  return <>
    <EventHeader event={event} user={user} section="/infaq" />
    <div className="mb-5 grid gap-3 md:grid-cols-3">
      {["verified","pending","rejected"].map(status=>{
        const group = page.groups.find(g=>g.status===status);
        return <Card key={status} className="gap-2 rounded-lg p-5 shadow-none">
          <div className="flex items-center justify-between text-sm">
            <h2 className={colors[status]}>{labels[status]}</h2>
            <span className="text-muted-foreground">{group?.count || 0} bukti</span>
          </div>
          <p className="text-2xl font-semibold tracking-tight tabular-nums wrap-anywhere">{money(group?.amount || 0)}</p>
        </Card>;
      })}
    </div>
    <ListPanel title="Bukti infaq" path={path} page={page} options={labels} placeholder="Cari nama pengirim">
      <p className="bg-muted/40 px-4 py-3 text-sm text-muted-foreground">Cocokkan nominal dan referensi dengan mutasi rekening atau QRIS sebelum verifikasi. Ringkasan mencakup seluruh event ini.</p>
      {!page.rows.length && <p className="p-10 text-center text-sm text-muted-foreground">{page.groups.length ? "Tidak ada bukti yang sesuai filter." : "Belum ada bukti infaq masuk."}</p>}
      <ul className="divide-y">
        {page.rows.map(row=><li key={row.id} className="flex flex-wrap items-start gap-4 p-4 text-sm">
          <div className="min-w-0 flex-1 basis-52 space-y-1 wrap-anywhere">
            <strong>{row.donor}</strong>
            <p className="text-muted-foreground">{dateLabel(row.created_at)}</p>
            {row.reviewer && <p className="text-xs text-muted-foreground">{row.reviewer} · {dateLabel(row.reviewed_at)} · {row.note}</p>}
          </div>
          <strong className="sm:w-40">{money(row.amount)}</strong>
          <Badge tone={row.status==="verified"?"success":row.status==="pending"?"warning":"danger"}>{labels[row.status]}</Badge>
          <a className="text-primary underline" href={`${path}/${row.id}`} target="_blank" rel="noopener">Lihat bukti</a>
          <Review key={row.revision} pending={row.status==="pending"} action={decide.bind(null,event.id,row.id,row.revision)} />
        </li>)}
      </ul>
    </ListPanel>
  </>;
}
