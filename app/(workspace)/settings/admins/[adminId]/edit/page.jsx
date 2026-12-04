import { notFound } from "next/navigation";
import { deleteAdmin } from "@/app/actions";
import { AdminForm } from "@/components/event-forms";
import { ConfirmDelete } from "@/components/forms";
import { Heading } from "@/components/views";
import { requireSuperAdmin } from "@/lib/auth";
import { query } from "@/lib/db.mjs";
import { isId } from "@/lib/format";

export default async function EditAdminPage({ params }) {
  await requireSuperAdmin();
  const { adminId } = await params;
  if (!isId(adminId)) notFound();
  const { rows } = await query("select id,name,email,active from accounts where id=$1 and role='admin' and deleted_at is null", [adminId]);
  if (!rows[0]) notFound();
  return <>
    <Heading title="Edit Admin" parent={{ href: "/settings/admins", label: "Akun Admin" }} />
    <AdminForm admin={rows[0]} />
    <ConfirmDelete action={deleteAdmin.bind(null, adminId)} label="Hapus akun"
      confirmation={`Saya ingin mencabut seluruh akses ${rows[0].name} dan menghapus akunnya.`} />
  </>;
}
