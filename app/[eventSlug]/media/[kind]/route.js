import { publicEvent } from "@/lib/public-registration.mjs";
import { query } from "@/lib/db.mjs";

export async function GET(_, { params }) {
  const { eventSlug, kind } = await params;
  const event = await publicEvent(eventSlug);
  if (!event?.infaq || !["poster", "qris"].includes(kind)) return new Response(null, { status: 404 });
  const { rows: [row] } = await query("select case when $2='poster' then poster else qris end as image from event_infaq where event_id=$1", [event.id, kind]);
  return new Response(row.image, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-store" } });
}
