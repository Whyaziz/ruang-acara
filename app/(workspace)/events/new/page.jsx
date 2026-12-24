import { requireUser } from "@/lib/auth";
import { Heading } from "@/components/views";
import { EventForm } from "@/components/event-forms";

export default async function NewEventPage() {
  const user = await requireUser();
  return <><Heading title="Buat event" parent={{ href: "/events", label: "daftar event" }} /><EventForm canArchive={user.role === "super_admin"} /></>;
}
