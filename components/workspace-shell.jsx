"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, LayoutDashboard, LogOut, UsersRound } from "lucide-react";
import { logout } from "@/app/actions";
import { BrandLogo } from "@/components/brand-logo";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/events", label: "Event", icon: CalendarDays },
  { href: "/settings/admins", label: "Akun Admin", icon: UsersRound, superAdmin: true },
];

function WorkspaceSidebar({ name, isSuperAdmin, pathname }) {
  const { setOpenMobile } = useSidebar();
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join("").toUpperCase();

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="Ruang Acara" className="h-14 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!">
              <Link href="/dashboard" aria-label="Ruang Acara" onClick={() => setOpenMobile(false)}>
                <BrandLogo alt="" className="h-10 w-auto shrink-0 group-data-[collapsible=icon]:hidden" />
                <BrandLogo variant="symbol" alt="" className="hidden size-7 shrink-0 group-data-[collapsible=icon]:block" />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <nav aria-label="Navigasi utama">
            <SidebarMenu>
              {navigation.filter((item) => !item.superAdmin || isSuperAdmin).map(({ href, label, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(href + "/");
                return (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton asChild isActive={active} tooltip={label}>
                      <Link href={href} aria-current={active ? "page" : undefined} onClick={() => setOpenMobile(false)}>
                        <Icon aria-hidden="true" />
                        <span>{label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </nav>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <div className="flex min-h-12 min-w-0 items-center gap-2 rounded-lg p-1 group-data-[collapsible=icon]:hidden">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent text-xs font-medium" aria-hidden="true">{initials}</span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="truncate text-xs text-muted-foreground">{isSuperAdmin ? "Super Admin" : "Admin"}</p>
          </div>
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <form action={logout}>
              <SidebarMenuButton type="submit" tooltip="Keluar" aria-label="Keluar">
                <LogOut aria-hidden="true" /><span>Keluar</span>
              </SidebarMenuButton>
            </form>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function WorkspaceShell({ name, isSuperAdmin, children }) {
  const pathname = usePathname() ?? "/dashboard";
  const section = navigation.find(({ href }) => pathname === href || pathname.startsWith(href + "/"));

  return (
    <SidebarProvider>
      <WorkspaceSidebar name={name} isSuperAdmin={isSuperAdmin} pathname={pathname} />
      <SidebarInset id="main" className="min-w-0 border-border/70 md:border md:overflow-hidden">
        <header className="flex h-12 shrink-0 items-center gap-3 border-b px-4 lg:px-6">
          <SidebarTrigger className="-ml-1" aria-label="Buka atau tutup navigasi" />
          <div className="h-4 border-l" aria-hidden="true" />
          <span className="truncate text-sm font-medium">{section?.label ?? "Ruang Acara"}</span>
        </header>
        <div className="main">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
