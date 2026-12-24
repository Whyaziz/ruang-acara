"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { Button } from "@/components/ui/button";

const routes = [["registrasi", "Registrasi"], ["infaq", "Infaq"]];

export function EventNavigation({ root }) {
  const section = useSelectedLayoutSegment();
  return <nav className="flex items-center gap-1" aria-label="Situs event">
    {routes.map(([segment, label]) => {
      const active = section === segment;
      return <Button key={label} variant={active ? "secondary" : "ghost"} asChild size="sm"
        className={active ? "bg-accent font-semibold text-primary" : "text-slate-600"}>
        <Link href={`${root}/${segment}`} aria-current={active ? "page" : undefined}>{label}</Link>
      </Button>;
    })}
  </nav>;
}

