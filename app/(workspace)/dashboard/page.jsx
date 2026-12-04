import Link from "next/link";
import { CalendarDays, ScanLine, UsersRound } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { dashboard, recentAttendance, recentEvents } from "@/lib/events";
import { AttendanceChart } from "@/components/attendance-chart";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AddLink, EventTable, Heading, Metric } from "@/components/views";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const [stats, latest, attendance] = await Promise.all([dashboard(user), recentEvents(user), recentAttendance(user)]);
  return (
    <>
      <Heading title="Dashboard"
        action={user.role === "super_admin" && <AddLink href="/events/new">Buat event</AddLink>} />
      <section className="metrics" aria-label="Ringkasan event">
        <Metric label="Event aktif" value={stats.active} icon={CalendarDays} />
        <Metric label="Peserta terdaftar" value={stats.participants} icon={UsersRound} />
        <Metric label="Kehadiran tercatat" value={stats.attendance} icon={ScanLine} />
      </section>
      <Card className="mb-6 gap-4">
        <CardHeader>
          <CardTitle><h2>Presensi harian</h2></CardTitle>
          <CardDescription>Check-in dalam 14 hari terakhir (WIB)</CardDescription>
        </CardHeader>
        <CardContent><AttendanceChart data={attendance} /></CardContent>
      </Card>
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 px-4 py-4">
          <CardTitle><h2>Event terbaru</h2></CardTitle>
          <Button variant="outline" asChild><Link href="/events">Lihat semua event</Link></Button>
        </CardHeader>
        <EventTable rows={latest} />
      </Card>
    </>
  );
}
