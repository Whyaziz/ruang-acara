import { legacyPublicEventSlug } from "@/lib/public-registration.mjs";

export async function GET(request, { params }) {
  const slug = await legacyPublicEventSlug((await params).eventId);
  return slug ? Response.redirect(new URL(`/${slug}/logo`, request.url), 307) : new Response(null, { status: 404 });
}

