import { getEventLogo } from "@/lib/event-logo.mjs";
import { publicEvent } from "@/lib/public-registration.mjs";

export async function GET(_request, { params }) {
  const event = await publicEvent((await params).eventSlug);
  if (!event?.has_logo) return new Response(null, { status: 404 });
  const image = await getEventLogo(event.id);
  return image ? new Response(image, { headers: { "Content-Type": "image/png", "Cache-Control": "no-store" } })
    : new Response(null, { status: 404 });
}

