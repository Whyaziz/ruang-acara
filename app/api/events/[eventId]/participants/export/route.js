import { loadEvent, participantExportBatch } from "@/lib/events";
import { participantPdf } from "@/lib/participant-pdf.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const { eventId } = await params;
  const { event } = await loadEvent(eventId);
  const search = new URL(request.url).searchParams;
  const filters = { q: search.get("q") || "", status: search.get("status") || "" };
  const firstBatch = await participantExportBatch(eventId, filters);
  const name = event.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || eventId;
  return new Response(participantPdf(event, filters, firstBatch, participantExportBatch), { headers: {
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="peserta-${name}.pdf"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  } });
}
