import { AdminForm } from "@/components/event-forms";
import { Heading } from "@/components/views";
import { requireSuperAdmin } from "@/lib/auth";

export default async function NewAdminPage() {
  await requireSuperAdmin();
  return <><Heading title="Tambah Admin" parent={{ href: "/settings/admins", label: "Akun Admin" }} /><AdminForm /></>;
}
