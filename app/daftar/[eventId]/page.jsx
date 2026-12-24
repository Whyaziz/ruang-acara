import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusNotice } from "@/components/ui/status-notice";
import { legacyPublicEventSlug } from "@/lib/public-registration.mjs";

export default async function LegacyRegistrationPage({ params }) {
  const slug = await legacyPublicEventSlug((await params).eventId);
  if (slug) redirect(`/${slug}/registrasi`);
  return <main id="main" className="min-h-svh bg-muted/40 px-4 py-10">
    <Card className="mx-auto max-w-3xl">
      <CardHeader><CardTitle><h1>Pendaftaran event</h1></CardTitle></CardHeader>
      <CardContent><StatusNotice tone="info">Pendaftaran event ini belum tersedia atau sudah ditutup.</StatusNotice></CardContent>
    </Card>
  </main>;
}

