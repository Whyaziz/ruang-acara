import { loadEvent } from "@/lib/events";
import { getEventLogo } from "@/lib/event-logo.mjs";

export async function GET(_request, { params }) {
  const { eventId } = await params;
  const { event } = await loadEvent(eventId);
  const image = event.has_logo ? await getEventLogo(event.id) : null;
  if (!image) return new Response(null, { status: 404 });

  return new Response(image, {
    headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" },
  });
}
