import { requireUser } from "@/lib/auth";
import { WorkspaceShell } from "@/components/workspace-shell";

export default async function WorkspaceLayout({ children }) {
  const user = await requireUser();
  return <WorkspaceShell name={user.name} isSuperAdmin={user.role === "super_admin"}>{children}</WorkspaceShell>;
}
