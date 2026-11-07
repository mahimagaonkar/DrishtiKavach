import { useEffect, useState } from "react";
import { Cpu, ShieldCheck } from "lucide-react";

import { SidebarTrigger } from "@/components/ui/sidebar";

export function TerminalHeader() {
  const [now, setNow] = useState<string | null>(null);

  useEffect(() => {
    const fmt = () =>
      new Date().toLocaleString(undefined, {
        weekday: "short",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    setNow(fmt());
    const id = window.setInterval(() => setNow(fmt()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/70 px-4 backdrop-blur-xl md:px-6">
      <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
      <div className="h-6 w-px bg-border" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-sm font-semibold md:text-base">
          <span className="text-gradient">RetinaGuard</span>
          <span className="text-muted-foreground"> · Clinical Retinal Disease &amp; 6-Month Risk Assessment Terminal</span>
        </p>
      </div>
      <div className="hidden items-center gap-2 lg:flex">
        <span className="glass-inset inline-flex items-center gap-2 px-3 py-1.5 font-mono text-[0.7rem] text-muted-foreground">
          <Cpu className="size-3.5 text-primary" /> GPU inference ready
        </span>
        <span className="glass-inset inline-flex items-center gap-2 px-3 py-1.5 font-mono text-[0.7rem] text-muted-foreground">
          <ShieldCheck className="size-3.5 text-risk-low" /> HIPAA session
        </span>
        <span className="glass-inset min-w-[11.5rem] px-3 py-1.5 text-center font-mono text-[0.7rem] text-foreground">
          {now ?? "—"}
        </span>
      </div>
    </header>
  );
}
