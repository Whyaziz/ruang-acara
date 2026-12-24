import { notFound } from "next/navigation";
import { cache } from "react";
import { publicEvent } from "@/lib/public-registration.mjs";

export const loadEventWebsite = cache(async (slug) => {
  const event = await publicEvent(slug);
  if (!event) notFound();
  return event;
});

