import Link from "next/link";
import { ArrowLeft, CircleCheck, CircleMinus, Info, Plus, Search, TriangleAlert } from "lucide-react";
import { PageSizeSelect } from "@/components/page-size-select";
import { Badge as BadgePrimitive } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dateLabel, eventTypes, statuses } from "@/lib/format";
import { defaultPageSize, visiblePageNumbers } from "@/lib/pagination.mjs";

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
  return <Badge tone={sentAt ? "success" : "warning"}>{sentAt ? "Sudah dikirim" : "Belum dikirim"}</Badge>;
}

export function EventHeader({ event, user, section, action }) {
  const base = `/events/${event.id}`;
  const items = [
    ["", "Ringkasan"], ["/participants", "Peserta"], ["/qr", "QR Peserta"], ["/attendance", "Presensi"],
  ];
  if (user.role === "super_admin") items.push(["/team", "Tim Admin"]);
  const parent = section ? { href: base, label: "ringkasan event" } : { href: "/events", label: "daftar event" };
  return (
    <>
      <Heading title={event.name} parent={parent} action={action} />
      <nav className="tabs" aria-label="Pengelolaan event">
        {items.map(([path, label]) => <Link key={path} href={base + path} aria-current={section === path ? "page" : undefined}>{label}</Link>)}
      </nav>
    </>
  );
}

export function FilterBar({ path, q, status, pageSize = defaultPageSize, options, placeholder = "Cari nama" }) {
  const sizeQuery = pageSize === defaultPageSize ? {} : { pageSize };
  return (
    <form key={JSON.stringify([q, status])} action={path} method="get" className="filters">
      {pageSize !== defaultPageSize && <input name="pageSize" type="hidden" value={pageSize} />}
      <label className="search"><Search size={17} aria-hidden="true" /><Input aria-label={placeholder} name="q" defaultValue={q} placeholder={placeholder} maxLength={100} /></label>
      {options && <select className="control" name="status" aria-label="Status" defaultValue={status}><option value="">Semua status</option>{Object.entries(options).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>}
      <Button variant="outline" type="submit">Terapkan</Button>
      {(q || status) && <Link className="text-link" href={{ pathname: path, query: sizeQuery }}>Reset</Link>}
    </form>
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

export function Pagination({ path, page }) {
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
    <div className="pagination">
      <div className="pagination-info">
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

export function GridTable({ columns, rows, empty }) {
  return <Table>
    <TableHeader className="bg-muted">
      <TableRow>{columns.map((title) => <TableHead key={title} scope="col" className="px-4">{title}</TableHead>)}</TableRow>
    </TableHeader>
    <TableBody>
      {rows.length ? rows.map(({ key, cells }) => (
        <TableRow key={key}>{cells.map((cell, index) => <TableCell key={index} className="px-4 py-3">{cell}</TableCell>)}</TableRow>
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

export function Metric({ label, value, icon: Icon }) {
  return <Card className="gap-2 py-4 sm:py-5">
    <CardHeader className="flex flex-row items-center justify-between gap-3 px-4 sm:px-5">
      <CardDescription>{label}</CardDescription>
      {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
    </CardHeader>
    <CardContent className="px-4 text-3xl font-semibold tracking-tight tabular-nums sm:px-5">
      {numberFormat.format(value)}
    </CardContent>
  </Card>;
}
