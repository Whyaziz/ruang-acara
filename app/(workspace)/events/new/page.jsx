import { requireSuperAdmin } from "@/lib/auth";
import { Heading } from "@/components/views";
import { EventForm } from "@/components/event-forms";

export default async function NewEventPage() {
  await requireSuperAdmin();
  return <><Heading title="Buat event" parent={{ href: "/events", label: "daftar event" }} /><EventForm /></>;
}
