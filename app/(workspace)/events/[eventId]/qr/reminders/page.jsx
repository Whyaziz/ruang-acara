import { redirect } from "next/navigation";

export default async function ReminderPage({ params }) {
  const { eventId } = await params;
  redirect(`/events/${eventId}/whatsapp/send`);
}

