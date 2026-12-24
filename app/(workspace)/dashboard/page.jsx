import Form from "next/form";
import Link from "next/link";
import { CalendarDays, CircleCheck, CircleMinus, MapPin, Percent, ScanLine, UserRoundPlus, UsersRound } from "lucide-react";
import { AttendanceChart } from "@/components/attendance-chart";
import { CompleteEventForm } from "@/components/event-forms";
import { LiveAttendance } from "@/components/live-attendance";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { AddLink, Badge, Heading, Metric } from "@/components/views";
import { requireUser } from "@/lib/auth";
import { dashboardEvents, eventDashboard } from "@/lib/events";
import { dateLabel } from "@/lib/format";

export const metadata = { title: "Dashboard" };

const metricLink = "rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover:[&>[data-slot=card]]:border-primary/55";

export default async function DashboardPage({ searchParams }) {
  const user = await requireUser();
  const { eventId } = await searchParams;
  const events = await dashboardEvents(user, eventId);
  const event = events[0];
  const snapshot = event && await eventDashboard(event.id, user);

  if (!snapshot) {
    return <>
      <Heading title="Dashboard" action={<AddLink href="/events/new">Buat event</AddLink>} />
      <Card className="border-dashed shadow-none">
        <CardHeader>
          <CardTitle><h2>Belum ada event yang bisa diakses</h2></CardTitle>
          <CardDescription>Buat event atau minta pembuat event menambahkan Anda ke timnya.</CardDescription>
        </CardHeader>
      </Card>
    </>;
  }

  const path = `/events/${event.id}`;
  const participants = Number(snapshot.participants);
  const present = Number(snapshot.attendance);
  const percentage = participants ? Math.round(present / participants * 100) : null;

  return <>
    <Heading title="Dashboard" action={<div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" asChild><Link href="/events">Lihat semua event</Link></Button>
      <AddLink href="/events/new">Buat event</AddLink>
    </div>} />
    <Card className="mb-5 gap-4 py-4 sm:py-5">
      <CardHeader className="gap-4 px-4 sm:px-5 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,26rem)] xl:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle><h2 className="text-lg leading-snug wrap-anywhere">{event.name}</h2></CardTitle>
            <Badge status={event.status} />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><CalendarDays aria-hidden="true" className="size-4 shrink-0" />{dateLabel(event.starts_at)}</span>
            <span className="inline-flex min-w-0 items-center gap-1.5 wrap-anywhere"><MapPin aria-hidden="true" className="size-4 shrink-0" />{event.location}</span>
          </div>
        </div>
        {events.length > 1 && <Form action="/dashboard" className="space-y-1.5" key={event.id}>
          <label htmlFor="dashboard-event" className="text-sm font-medium">Pilih event</label>
          <div className="flex items-center gap-2">
            <NativeSelect id="dashboard-event" name="eventId" defaultValue={event.id} className="flex-1">
              {events.map((item) => <option key={item.id} value={item.id}>{item.name} · {dateLabel(item.starts_at)}</option>)}
            </NativeSelect>
            <Button type="submit" size="sm" variant="outline">Tampilkan</Button>
          </div>
        </Form>}
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2 border-t px-4 pt-3 sm:px-5">
        <Button asChild size="sm" variant={event.status === "active" ? "default" : "outline"}>
          <Link href={`${path}/attendance`}><ScanLine aria-hidden="true" />{event.status === "active" ? "Mulai scan QR" : "Lihat presensi"}</Link>
        </Button>
        <Button asChild variant="outline" size="sm"><Link href={`${path}/participants`}><UsersRound aria-hidden="true" />Daftar peserta</Link></Button>
        {event.status !== "archived" && <Button asChild variant="outline" size="sm">
          <Link href={`${path}/participants/new`}><UserRoundPlus aria-hidden="true" />Tambah peserta</Link>
        </Button>}
        {event.status === "active" && <CompleteEventForm eventId={event.id} returnToDashboard />}
      </CardContent>
    </Card>

    <LiveAttendance key={event.id} eventId={event.id} showNotifications={false} />
    <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Ringkasan kehadiran event">
      <Link className={metricLink} href={`${path}/participants`}><Metric label="Terdaftar" value={participants} icon={UsersRound} /></Link>
      <Link className={metricLink} href={`${path}/participants?status=present`}><Metric label="Sudah hadir" value={present} icon={CircleCheck} tone="success" /></Link>
      <Link className={metricLink} href={`${path}/participants?status=absent`}><Metric label="Belum hadir" value={participants - present} icon={CircleMinus} /></Link>
      <Metric label="Tingkat kehadiran" value={percentage} suffix="%" icon={Percent} />
    </section>
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <Card className="min-w-0 gap-4 py-5">
        <CardHeader className="px-4 sm:px-5">
          <CardTitle><h2>Check-in per jam</h2></CardTitle>
          <CardDescription>Pada tanggal event (WIB)</CardDescription>
        </CardHeader>
        <CardContent className="px-4 sm:px-5"><AttendanceChart data={snapshot.hourly} /></CardContent>
      </Card>
      <Card className="min-w-0 gap-3 py-5">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5">
          <CardTitle><h2>Presensi terbaru</h2></CardTitle>
          <Button variant="ghost" size="sm" asChild><Link href={`${path}/attendance`}>Lihat riwayat</Link></Button>
        </CardHeader>
        <CardContent className="px-4 sm:px-5">
          {snapshot.recent.length ? <ol className="divide-y" aria-label="Lima check-in terakhir">
            {snapshot.recent.map((record) => <li key={record.participant_id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3 text-sm">
              <span className="font-medium wrap-anywhere">{record.name}</span>
              <time dateTime={record.checked_in_at} className="text-xs tabular-nums text-muted-foreground">{dateLabel(record.checked_in_at)}</time>
            </li>)}
          </ol> : <p className="py-3 text-sm text-muted-foreground">Belum ada peserta yang tercatat hadir.</p>}
        </CardContent>
      </Card>
    </div>
  </>;
}
