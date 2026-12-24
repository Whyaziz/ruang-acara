"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PublicPageSettings({ children }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return <div className="rounded-md border border-border">
    <Button type="button" variant="ghost" size="sm"
      aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((value) => !value)}
      className="w-full justify-between px-3">
      Pengaturan
      <ChevronDown aria-hidden="true" className={open ? "rotate-180 text-muted-foreground" : "text-muted-foreground"} />
    </Button>
    <div id={panelId} hidden={!open}>{children}</div>
  </div>;
}
