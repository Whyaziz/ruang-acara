import { redirect } from "next/navigation";
import { loadEventWebsite } from "./event-website";

export default async function OldEventLanding({ params }) {
  const event = await loadEventWebsite((await params).eventSlug);
  redirect(`/${event.public_slug}/registrasi`);
}
