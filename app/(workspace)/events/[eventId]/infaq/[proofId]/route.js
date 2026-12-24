import { loadEvent } from "@/lib/events";
import { query } from "@/lib/db.mjs";

export async function GET(_, { params }) {
  const { eventId, proofId } = await params;
  const { event } = await loadEvent(eventId);
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(proofId)) return new Response(null, { status: 404 });
  const { rows: [proof] } = await query("select image from infaq_proofs where event_id=$1 and id=$2", [event.id, proofId]);
  if (!proof) return new Response(null, { status: 404 });
  return new Response(proof.image, { headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store" } });
}
