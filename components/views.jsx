import Form from "next/form";
import Link from "next/link";
import { ArrowLeft, CircleCheck, CircleMinus, Info, Plus, Search, TriangleAlert } from "lucide-react";
import { PageSizeSelect } from "@/components/page-size-select";
import { Badge as BadgePrimitive } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { canManageEventTeam } from "@/lib/events";
import { dateLabel, eventTypes, statuses } from "@/lib/format";
import { defaultPageSize, visiblePageNumbers } from "@/lib/pagination.mjs";
import { cn } from "@/lib/utils";

const numberFormat = new Intl.NumberFormat("id-ID");

export function Heading({ title, subtitle, action, parent }) {
  return (
    <header className="page-heading">
      <div>
        {parent && (
          <Button variant="outline" size="sm" asChild className="mb-3">
            <Link href={parent.href} aria-label={`Kembali ke ${parent.label}`}><ArrowLeft aria-hidden="true" /> Kembali</Link>
          </Button>
        )}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function AddLink({ href, children }) {
  return <Button asChild><Link href={href}><Plus /> {children}</Link></Button>;
}

const eventStatusTone = { active: "info", completed: "success", draft: "warning", archived: "disabled" };
const statusIcons = { success: CircleCheck, warning: TriangleAlert, info: Info, disabled: CircleMinus };

export function Badge({ status, tone = eventStatusTone[status], children }) {
  const Icon = statusIcons[tone];
  return <BadgePrimitive variant="outline" data-tone={tone} className="status-surface">
    {Icon && <Icon aria-hidden="true" />}
    {children ?? statuses[status]}
  </BadgePrimitive>;
}

export function WhatsAppStatus({ sentAt }) {
  return sentAt
    ? <Badge tone="success">Sudah dikirim</Badge>
    : <span className="text-sm text-muted-foreground">Belum dikirim</span>;
}

export function EventHeader({ event, user, section, action }) {
  const base = `/events/${event.id}`;
  const items = [
    ["", "Ringkasan"], ["/participants", "Peserta"], ["/qr", "QR Peserta"], ["/attendance", "Presensi"],
    ["/whatsapp", "WhatsApp"],
  ];
  if (event.has_infaq) items.push(["/infaq", "Infaq"]);
  if (canManageEventTeam(event, user)) items.push(["/team", "Tim Admin"]);
  const parent = section ? { href: base, label: "ringkasan event" } : { href: "/events", label: "daftar event" };
  return (
    <>
      <header className="mb-4 space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href={parent.href}><ArrowLeft aria-hidden="true" /> Kembali ke {parent.label}</Link>
        </Button>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <h1 className="min-w-0 flex-1 basis-72 text-xl font-semibold tracking-tight break-words sm:text-2xl">{event.name}</h1>
          {action}
        </div>
      </header>
      <nav className="mb-5 overflow-x-auto border-b px-0.5" aria-label="Pengelolaan event">
        <div className="flex w-max min-w-full items-center gap-1">
          {items.map(([path, label]) => (
            <Button key={path} asChild variant="ghost" className={cn(
              "h-10 rounded-none border-b-2 border-transparent px-2.5 text-muted-foreground hover:bg-muted/50 sm:px-3",
              section === path && "border-primary font-semibold text-primary hover:text-primary",
            )}>
              <Link href={base + path} aria-current={section === path ? "page" : undefined}>{label}</Link>
            </Button>
          ))}
        </div>
      </nav>
    </>
  );
}

function FilterBar({ path, q, status, pageSize = defaultPageSize, options, placeholder = "Cari nama", statusLabel = "Status" }) {
  const sizeQuery = pageSize === defaultPageSize ? {} : { pageSize };
  return (
    <Form key={JSON.stringify([q, status])} action={path} prefetch={false} className="flex flex-wrap items-center gap-2">
      {pageSize !== defaultPageSize && <input name="pageSize" type="hidden" value={pageSize} />}
      <div className="relative w-full sm:w-72">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input className="pl-9" type="search" aria-label={placeholder} name="q" defaultValue={q} placeholder={placeholder} maxLength={100} />
      </div>
      {options && (
        <NativeSelect className="max-w-full" name="status" aria-label={statusLabel} defaultValue={status}>
          <option value="">Semua status</option>
          {Object.entries(options).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </NativeSelect>
      )}
      <Button variant="outline" type="submit">Terapkan</Button>
      {(q || status) && <Button variant="ghost" asChild>
        <Link href={{ pathname: path, query: sizeQuery }}>Reset</Link>
      </Button>}
    </Form>
  );
}

function PageLink({ href, children, label, disabled, current, numeric }) {
  const size = numeric ? "icon-sm" : "sm";
  if (current) return <Button variant="outline" size={size} asChild className="border-primary bg-accent text-primary">
    <span aria-current="page" aria-label={label}>{children}</span>
  </Button>;
  if (disabled) return <Button variant="ghost" size={size} type="button" disabled aria-label={label}>{children}</Button>;
  return <Button variant="ghost" size={size} asChild>
    <Link href={href} scroll={false} prefetch={false} aria-label={label}>{children}</Link>
  </Button>;
}

function Pagination({ path, page }) {
  const { q, status, pageSize, currentPage, totalPages, total, rows } = page;
  const filters = { ...(q && { q }), ...(status && { status }) };
  const href = (target) => ({
    pathname: path,
    query: { ...filters, ...(pageSize !== defaultPageSize && { pageSize }), ...(target > 1 && { page: target }) },
  });
  const firstRow = (currentPage - 1) * pageSize + 1;
  const range = total
    ? `${numberFormat.format(firstRow)}–${numberFormat.format(firstRow + rows.length - 1)}`
    : "0";
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-t px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <PageSizeSelect path={path} pageSize={pageSize} filters={filters} />
        <p className="text-sm text-muted-foreground">Menampilkan {range} dari {numberFormat.format(total)}</p>
      </div>
      {total > 0 && <nav aria-label="Halaman hasil">
        <ul className="flex flex-wrap items-center gap-1">
          <li><PageLink href={href(1)} disabled={currentPage === 1} label="First">First</PageLink></li>
          <li><PageLink href={href(currentPage - 1)} disabled={currentPage === 1} label="Previous">Previous</PageLink></li>
          {visiblePageNumbers(currentPage, totalPages).map((number) => typeof number === "number"
            ? <li key={number}><PageLink href={href(number)} current={number === currentPage} numeric label={`Halaman ${number}`}>{number}</PageLink></li>
            : <li key={number} className="grid size-8 place-items-center text-sm text-muted-foreground" aria-hidden="true">…</li>)}
          <li><PageLink href={href(currentPage + 1)} disabled={currentPage === totalPages} label="Next">Next</PageLink></li>
        </ul>
      </nav>}
    </div>
  );
}

export function ListPanel({ title, action, path, page, options, placeholder, statusLabel, children }) {
  return (
    <Card className="min-w-0 gap-0 overflow-hidden rounded-lg py-0 shadow-none">
      <CardHeader className="gap-3 border-b px-4 py-4 [.border-b]:pb-4">
        {(title || action) && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            {title && <CardTitle><h2>{title}</h2></CardTitle>}
            {action}
          </div>
        )}
        <FilterBar path={path} pageSize={page.pageSize} q={page.q} status={page.status}
          options={options} placeholder={placeholder} statusLabel={statusLabel} />
      </CardHeader>
      {children}
      <Pagination path={path} page={page} />
    </Card>
  );
}

export function GridTable({ columns, rows, empty, className, alignActions = false, mobileHiddenColumns = [] }) {
  return <Table className={className}>
    <TableHeader className="bg-muted/45">
      <TableRow className="hover:bg-transparent">{columns.map((title, index) => (
        <TableHead key={title} scope="col" className={cn("px-4 text-muted-foreground",
          mobileHiddenColumns.includes(index) && "hidden lg:table-cell",
          alignActions && index === columns.length - 1 && "text-right")}>{title}</TableHead>
      ))}</TableRow>
    </TableHeader>
    <TableBody>
      {rows.length ? rows.map(({ key, cells }) => (
        <TableRow key={key}>{cells.map((cell, index) => (
          <TableCell key={index} className={cn("px-4 py-2.5",
            mobileHiddenColumns.includes(index) && "hidden lg:table-cell",
            alignActions && index === columns.length - 1 && "text-right")}>{cell}</TableCell>
        ))}</TableRow>
      )) : <TableRow><TableCell colSpan={columns.length} className="h-24 px-4 text-center text-muted-foreground">{empty}</TableCell></TableRow>}
    </TableBody>
  </Table>;
}

export function EventTable({ rows }) {
  return <GridTable columns={["Event", "Mulai", "Tipe", "Status"]} empty="Belum ada event yang cocok." rows={rows.map((event) => ({
    key: event.id,
    cells: [<Link className="table-link" href={`/events/${event.id}`}>{event.name}<small>{event.location}</small></Link>,
      dateLabel(event.starts_at), eventTypes[event.type], <Badge status={event.status} />],
  }))} />;
}

export function Metric({ label, value, icon: Icon, tone, suffix = "" }) {
  return <Card className={tone ? "status-surface gap-2 py-4 sm:py-5" : "gap-2 py-4 sm:py-5"} data-tone={tone}>
    <CardHeader className="flex flex-row items-center justify-between gap-3 px-4 sm:px-5">
      <CardDescription>{label}</CardDescription>
      {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
    </CardHeader>
    <CardContent className="px-4 text-3xl font-semibold tracking-tight tabular-nums sm:px-5">
      {value == null ? "—" : `${numberFormat.format(value)}${suffix}`}
    </CardContent>
  </Card>;
}
