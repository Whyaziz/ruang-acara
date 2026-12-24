import Link from "next/link";
import { AddLink, Badge, GridTable, Heading, ListPanel } from "@/components/views";
import { requireSuperAdmin } from "@/lib/auth";
import { listAdmins } from "@/lib/events";

export default async function AdminsPage({ searchParams }) {
  await requireSuperAdmin();
  const filters = await searchParams;
  const page = await listAdmins(filters);
  const path = "/settings/admins";
  return <>
    <Heading title="Akun Admin" action={<AddLink href={`${path}/new`}>Tambah Admin</AddLink>} />
    <ListPanel path={path} page={page} placeholder="Cari nama atau email">
      <GridTable alignActions columns={["Nama", "Email", "Status", "Aksi"]} empty="Belum ada akun Admin yang cocok." rows={page.rows.map((admin) => ({
        key: admin.id,
        cells: [admin.name, admin.email, <Badge tone={admin.active ? "success" : "disabled"}>{admin.active ? "Aktif" : "Nonaktif"}</Badge>,
          <Link className="text-link" href={`${path}/${admin.id}/edit`}>Edit<span className="sr-only"> {admin.name}</span></Link>],
      }))} />
    </ListPanel>
  </>;
}
